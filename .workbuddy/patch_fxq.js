/* 特效节奏补丁：
   1) 闪电链跳间加间隔（首跳立即，后续逐跳延迟结算，总伤害不变）
   2) 全局特效寿命倍率 CFG.fxLifeMul，延长各技能特效播放时间
   3) 清场后先播完特效再结算/开下一波（CFG.clearHold，且闪电链未放完时顺延）
   4) 升级特效更显著：LV1 完全不变，LV2+ 尺寸/粒子/锯齿成长斜率加大 */
const fs=require('fs');
const H='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let html=fs.readFileSync(H,'utf8');
let n=0;
const rep=(oldS,newS,tag)=>{
  const i=html.indexOf(oldS);
  if(i<0){console.log('MISS #'+(++n)+':',tag);process.exitCode=1;return;}
  html=html.slice(0,i)+newS+html.slice(i+oldS.length);
  console.log('ok #'+(++n)+':',tag);
};

/* 1. CFG 新增三个常量 */
rep(`  enemyFireGap: 1.15, enemyRangedMul: 0.85,  // 弹幕稀疏：射击间隔×1.15、远程怪占比×0.85`,
`  enemyFireGap: 1.15, enemyRangedMul: 0.85,  // 弹幕稀疏：射击间隔×1.15、远程怪占比×0.85
  chainGap:.18, fxLifeMul:1.3, clearHold:1.5,  // 闪电链跳间间隔 / 全局特效寿命倍率 / 清场结算缓冲`,
'CFG 常量');

/* 2. fxOf：LV1 不变，LV2+ 成长更显著 */
rep(`     scale = 特效尺寸倍率 1 → 1.36`,
`     scale = 特效尺寸倍率 1 → 1.72（LV1 恒为 1，升级后更显著）`,'注释 scale');
rep(`     parts = 粒子密度倍率 1 → 2.2`,
`     parts = 粒子密度倍率 1 → 3.0`,'注释 parts');
rep(`     seg   = 锯齿段数 7 → 15`,
`     seg   = 锯齿段数 7 → 19`,'注释 seg');
rep(`    scale:1+t*.09, parts:1+t*.30, seg:7+t*2, rings:t>=4?2:(t>=2?1:0)};`,
`    scale:1+(t?t*.18:0), parts:1+(t?t*.5:0), seg:7+(t?t*3:0), rings:t>=4?2:(t>=2?1:0)};`,
'fxOf 成长斜率');

/* 3. 各特效原语寿命 × fxLifeMul */
rep(`    G.effects.push({type:'spark',mesh:m,life:.28+Math.random()*.24,max:.52,`,
`    G.effects.push({type:'spark',mesh:m,life:(.28+Math.random()*.24)*CFG.fxLifeMul,max:.52*CFG.fxLifeMul,`,
'spark 寿命');
rep(`    G.effects.push({type:'ring',mesh:m,life:dur*(layer?1.18:1),max:dur*(layer?1.18:1),radius:radius*(layer?.72:1)});`,
`    G.effects.push({type:'ring',mesh:m,life:dur*(layer?1.18:1)*CFG.fxLifeMul,max:dur*(layer?1.18:1)*CFG.fxLifeMul,radius:radius*(layer?.72:1)});`,
'ring 寿命');
rep(`    G.effects.push({type:'sphere',mesh:outer,life:dur,max:dur,radius});`,
`    G.effects.push({type:'sphere',mesh:outer,life:dur*CFG.fxLifeMul,max:dur*CFG.fxLifeMul,radius});`,
'sphere 外层寿命');
rep(`    G.effects.push({type:'sphere',mesh:inner,life:dur*.6,max:dur*.6,radius:radius*.45});`,
`    G.effects.push({type:'sphere',mesh:inner,life:dur*.6*CFG.fxLifeMul,max:dur*.6*CFG.fxLifeMul,radius:radius*.45});`,
'sphere 内核寿命');
rep(`    G.effects.push({type:'zigzag',mesh:line,life:.3,max:.3,op:layer?1:.8,`,
`    G.effects.push({type:'zigzag',mesh:line,life:.3*CFG.fxLifeMul,max:.3*CFG.fxLifeMul,op:layer?1:.8,`,
'zigzag 寿命');
rep(`    G.effects.push({type:'fade',mesh:m,life:.22,max:.22,op:layer?.32:.95});`,
`    G.effects.push({type:'fade',mesh:m,life:.22*CFG.fxLifeMul,max:.22*CFG.fxLifeMul,op:layer?.32:.95});`,
'beam 寿命');
rep(`    G.effects.push({type:'rise',mesh:pillar,life:.4,max:.4});`,
`    G.effects.push({type:'rise',mesh:pillar,life:.4*CFG.fxLifeMul,max:.4*CFG.fxLifeMul});`,
'impact 寿命');

/* 4. 闪电链：首跳立即 + 后续逐跳入队 */
rep(`      for(let k=0;k<jumps&&cur;k++){
        seen.add(cur.id);hit.push(cur);
        const dmg=Math.round(baseDmg*Math.pow(.82,k));
        const pos=new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z);
        // 命中：上升光柱 + 双层扩散环 + 明亮迸射，落点一眼可见
        impactFX(pos,chainColor,1.05);
        ringFX(new THREE.Vector3(pos.x,.1,pos.z),1.5,chainColor,.34);
        spark(pos,chainColor,Math.round(10*fx.parts),1.2*fx.scale);spark(pos,0xffffff,Math.round(5*fx.parts),.8);
        if(fx.rings>=1)ringFX(new THREE.Vector3(pos.x,.1,pos.z),1.9,fx.halo,.3);
        sphereFX(pos,1.1,chainColor,.28);
        const superC=synergyActive(SYNERGIES[6])&&cur.frozen>0;
        damageZombie(cur,Math.round(dmg*(superC?1.6:1)),'#7ce8ff','chain',owner);
        if(!cur.dead&&(shapeOn('chain','u')||superC))cur.frozen=Math.max(cur.frozen,(shapeOn('chain','u')?.3:.4)*ctrlResist(cur));
        // 终极A「雷暴链」：命中溅射周围；终极B「万雷归宗」：允许回跳（放宽 seen 限制）
        if(shapeOn('chain','u')){
          for(const o of G.zombies){
            if(o.dead||o===cur||seen.has(o.id))continue;
            const dx=o.grp.position.x-cur.grp.position.x,dz=o.grp.position.z-cur.grp.position.z;
            if(dx*dx+dz*dz<=9)damageZombie(o,Math.round(dmg*.35),'#7ce8ff','chain',owner);
          }
        }
        // 寻找下一跳：未命中目标中随机取一个；优先半径内，不足则全场兜底（保证跳满、维持总伤害）
        // 终极B 允许回跳已命中目标（但降低重复命中）
        const prev=cur;
        const cand=[...G.zombies].filter(z=>!z.dead&&(shapeOn('chain','b2')?!seen.has(z.id+'b'):!seen.has(z.id)));
        let near=cand.filter(z=>{const dx=z.grp.position.x-prev.grp.position.x,dz=z.grp.position.z-prev.grp.position.z;return dx*dx+dz*dz<=radius*radius;});
        if(!near.length)near=cand;
        cur=near.length?near[Math.floor(Math.random()*near.length)]:null;
        if(cur){seen.add(cur.id+'b');
          const a=new THREE.Vector3(prev.grp.position.x,1.4,prev.grp.position.z);
          const b=new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z);
          zigzagFX(a,b,chainColor,fx.seg,.6*fx.scale);zigzagFX(a,b,0xffffff,fx.seg,.28);}
      }
      SFX.zap();addShake(.28);screenFlash('rgba(134,240,255,.22)');`,
`      // 首跳立即播放（炮口主弧 + 命中特效 + 伤害），后续跳入 G.chainQ 按 CFG.chainGap 逐跳结算，
      // 便于看清每一次跳跃的特效；伤害公式与跳数不变 → 总伤害不变
      seen.add(start.id);
      G.chainQ.push({delay:CFG.chainGap,k:1,jumps,radius,baseDmg,
        from:new THREE.Vector3(start.grp.position.x,1.4,start.grp.position.z),
        target:start,seen,seenB,color:chainColor,fx,owner,
        u:shapeOn('chain','u'),b2:shapeOn('chain','b2')});
      SFX.zap();addShake(.28);screenFlash('rgba(134,240,255,.22)');`,
'chain 主体改为逐跳队列');

/* chain 分支头部：hit 数组不再需要 */
rep(`      const chainColor=fx.color,hit=[],seen=new Set();
      let cur=start;
      const from=new THREE.Vector3(G.turretX,2.2,CFG.turretZ);
      // 炮口→首目标：双股粗主弧
      zigzagFX(from,new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z),chainColor,fx.seg+2,.8*fx.scale);
      zigzagFX(from,new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z),0xffffff,fx.seg+2,.4);
      sphereFX(from,.9,chainColor,.3);`,
`      const chainColor=fx.color,seen=new Set(),seenB=new Set();
      const from=new THREE.Vector3(G.turretX,2.2,CFG.turretZ);
      // 炮口→首目标：双股粗主弧（首跳立即播放）
      zigzagFX(from,new THREE.Vector3(start.grp.position.x,1.4,start.grp.position.z),chainColor,fx.seg+2,.8*fx.scale);
      zigzagFX(from,new THREE.Vector3(start.grp.position.x,1.4,start.grp.position.z),0xffffff,fx.seg+2,.4);
      sphereFX(from,.9,chainColor,.3);`,
'chain 首跳立即播放');

/* 5. 新增逐跳结算函数 */
rep(`function updateSkills(dt){
  // 每位玩家各自的技能冷却、自动释放与无人机`,
`/* 闪电链逐跳结算：每 CFG.chainGap 秒跳一次，每跳独立结算伤害与特效（总伤害不变）。
   目标死亡时随机替换为未命中目标，尽量跳满；场上无怪则剩余跳作废。 */
function updateChainQ(dt){
  for(let i=G.chainQ.length-1;i>=0;i--){
    const s=G.chainQ[i];s.delay-=dt;
    if(s.delay>0)continue;
    G.chainQ.splice(i,1);
    let t=s.target&&!s.target.dead?s.target:null;
    if(!t){
      const rc=[...G.zombies].filter(z=>!z.dead&&!s.seen.has(z.id));
      if(rc.length)t=rc[Math.floor(Math.random()*rc.length)];
    }
    if(!t)continue;
    s.seen.add(t.id);
    const pos=new THREE.Vector3(t.grp.position.x,1.4,t.grp.position.z);
    // 跳跃弧线：双股折线（上一落点 → 新目标）
    zigzagFX(s.from,pos,s.color,s.fx.seg,.6*s.fx.scale);zigzagFX(s.from,pos,0xffffff,s.fx.seg,.28);
    // 命中：上升光柱 + 双层扩散环 + 明亮迸射，落点一眼可见
    impactFX(pos,s.color,1.05);
    ringFX(new THREE.Vector3(pos.x,.1,pos.z),1.5,s.color,.34);
    spark(pos,s.color,Math.round(10*s.fx.parts),1.2*s.fx.scale);spark(pos,0xffffff,Math.round(5*s.fx.parts),.8);
    if(s.fx.rings>=1)ringFX(new THREE.Vector3(pos.x,.1,pos.z),1.9,s.fx.halo,.3);
    sphereFX(pos,1.1,s.color,.28);
    const dmg=Math.round(s.baseDmg*Math.pow(.82,s.k));
    const superC=synergyActive(SYNERGIES[6])&&t.frozen>0;
    damageZombie(t,Math.round(dmg*(superC?1.6:1)),'#7ce8ff','chain',s.owner);
    if(!t.dead&&(s.u||superC))t.frozen=Math.max(t.frozen,(s.u?.3:.4)*ctrlResist(t));
    // 终极A「雷暴链」：命中溅射周围
    if(s.u){
      for(const o of G.zombies){
        if(o.dead||o===t||s.seen.has(o.id))continue;
        const dx=o.grp.position.x-t.grp.position.x,dz=o.grp.position.z-t.grp.position.z;
        if(dx*dx+dz*dz<=9)damageZombie(o,Math.round(dmg*.35),'#7ce8ff','chain',s.owner);
      }
    }
    // 排下一跳：未命中目标中随机取一个；优先半径内，不足则全场兜底（保证跳满、维持总伤害）
    if(s.k+1<s.jumps){
      const cand=[...G.zombies].filter(z=>!z.dead&&(s.b2?!s.seenB.has(z.id):!s.seen.has(z.id)));
      let near=cand.filter(z=>{const dx=z.grp.position.x-pos.x,dz=z.grp.position.z-pos.z;return dx*dx+dz*dz<=s.radius*s.radius;});
      if(!near.length)near=cand;
      const nx=near.length?near[Math.floor(Math.random()*near.length)]:null;
      if(nx){s.seenB.add(nx.id);
        G.chainQ.push({delay:CFG.chainGap,k:s.k+1,jumps:s.jumps,radius:s.radius,baseDmg:s.baseDmg,
          from:pos.clone(),target:nx,seen:s.seen,seenB:s.seenB,color:s.color,fx:s.fx,owner:s.owner,u:s.u,b2:s.b2});}
    }
  }
}
function updateSkills(dt){
  // 每位玩家各自的技能冷却、自动释放与无人机`,
'updateChainQ 函数');

/* 6. 主循环接入逐跳结算 */
rep(`      updateFX(dt);renderSkillBar();`,
`      updateFX(dt);updateChainQ(dt);renderSkillBar();`,
'主循环接入 updateChainQ');

/* 7. 清场结算缓冲 */
rep(`  }else if(G.zombies.length===0){
    if(G.wave>=waveTotal()){endGame(true);return;}
    startWave(G.wave+1);
  }`,
`  }else if(G.zombies.length===0){
    // 清场后先播完技能特效再结算/开下一波：至少等待 CFG.clearHold；闪电链逐跳未放完时顺延
    if(!G.clearHoldAt)G.clearHoldAt=G.time+CFG.clearHold;
    if(G.chainQ.length)G.clearHoldAt=Math.max(G.clearHoldAt,G.time+CFG.chainGap*(G.chainQ.length+.5));
    if(G.time>=G.clearHoldAt){
      G.clearHoldAt=0;
      if(G.wave>=waveTotal()){endGame(true);return;}
      startWave(G.wave+1);
    }
  }`,
'清场结算缓冲');

/* 8. G 状态新增字段 */
rep(`  terrain:'lava', terrainReturn:null, skillReturn:null, skillView:null,`,
`  clearHoldAt:0, chainQ:[],             // 清场结算缓冲计时 / 闪电链逐跳队列
  terrain:'lava', terrainReturn:null, skillReturn:null, skillView:null,`,
'G 状态字段');

/* 9. resetGame 清理 */
rep(`  G.wave=0;G.shake=0;G.ultShowUntil=0;`,
`  G.wave=0;G.shake=0;G.ultShowUntil=0;G.clearHoldAt=0;G.chainQ.length=0;`,
'resetGame 清理');

/* 10. 大招表现期延长 */
rep(`  G.ultShowUntil=G.time+(G.hero==='fortress'?1.4:.9);`,
`  G.ultShowUntil=G.time+(G.hero==='fortress'?1.8:1.2);`,
'大招表现期延长');

fs.writeFileSync(H,html);
console.log('done, anchors:',n,'新字节:',html.length);
