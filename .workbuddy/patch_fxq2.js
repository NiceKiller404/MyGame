/* 修正：闪电链首跳（k=0）应立即结算伤害与特效，队列只承载后续跳；
   抽取 chainHitZombie / pickChainNext 两个帮助函数，castSkill 与 updateChainQ 共用 */
const fs=require('fs');
const H='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let html=fs.readFileSync(H,'utf8');
let n=0;
const rep=(oldS,newS,tag)=>{
  const i=html.indexOf(oldS);
  if(i<0){console.log('MISS:',tag);process.exitCode=1;return;}
  html=html.slice(0,i)+newS+html.slice(i+oldS.length);
  console.log('ok:',tag);n++;
};

/* 1. castSkill chain 分支：首跳立即结算 */
rep(`    if(start){
      const chainColor=fx.color,seen=new Set(),seenB=new Set();
      const from=new THREE.Vector3(G.turretX,2.2,CFG.turretZ);
      // 炮口→首目标：双股粗主弧（首跳立即播放）
      zigzagFX(from,new THREE.Vector3(start.grp.position.x,1.4,start.grp.position.z),chainColor,fx.seg+2,.8*fx.scale);
      zigzagFX(from,new THREE.Vector3(start.grp.position.x,1.4,start.grp.position.z),0xffffff,fx.seg+2,.4);
      sphereFX(from,.9,chainColor,.3);
      // 首跳立即播放（炮口主弧 + 命中特效 + 伤害），后续跳入 G.chainQ 按 CFG.chainGap 逐跳结算，
      // 便于看清每一次跳跃的特效；伤害公式与跳数不变 → 总伤害不变
      seen.add(start.id);
      G.chainQ.push({delay:CFG.chainGap,k:1,jumps,radius,baseDmg,
        from:new THREE.Vector3(start.grp.position.x,1.4,start.grp.position.z),
        target:start,seen,seenB,color:chainColor,fx,owner,
        u:shapeOn('chain','u'),b2:shapeOn('chain','b2')});
      SFX.zap();addShake(.28);screenFlash('rgba(134,240,255,.22)');
    }`,
`    if(start){
      const chainColor=fx.color,seen=new Set(),seenB=new Set();
      const muzzle=new THREE.Vector3(G.turretX,2.2,CFG.turretZ);
      sphereFX(muzzle,.9,chainColor,.3);
      const s={k:0,jumps,radius,baseDmg,seen,seenB,color:chainColor,fx,owner,
        u:shapeOn('chain','u'),b2:shapeOn('chain','b2')};
      // 首跳立即结算：炮口→首目标主弧 + 命中特效 + 伤害（k=0，伤害=baseDmg）
      seen.add(start.id);
      const pos0=chainHitZombie(start,muzzle,s);
      SFX.zap();addShake(.28);screenFlash('rgba(134,240,255,.22)');
      // 后续跳入 G.chainQ，按 CFG.chainGap 逐跳结算，便于看清每一次跳跃特效；
      // 伤害公式与跳数不变 → 总伤害不变
      if(1<jumps){
        const nx=pickChainNext(radius,s.b2,seen,seenB,pos0);
        if(nx){seenB.add(nx.id);
          G.chainQ.push({delay:CFG.chainGap,k:1,jumps,radius,baseDmg,
            from:pos0.clone(),target:nx,seen,seenB,color:chainColor,fx,owner,u:s.u,b2:s.b2});}
      }
    }`,
'chain 首跳立即结算');

/* 2. updateChainQ 重构为帮助函数版 */
rep(`/* 闪电链逐跳结算：每 CFG.chainGap 秒跳一次，每跳独立结算伤害与特效（总伤害不变）。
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
}`,
`/* 闪电链单跳结算：弧线（上一落点→目标）+ 命中特效 + 伤害（k 从 0 起，总伤害不变），返回落点 */
function chainHitZombie(t,prevPos,s){
  const pos=new THREE.Vector3(t.grp.position.x,1.4,t.grp.position.z);
  zigzagFX(prevPos,pos,s.color,s.fx.seg,.6*s.fx.scale);zigzagFX(prevPos,pos,0xffffff,s.fx.seg,.28);
  // 命中：上升光柱 + 双层扩散环 + 明亮迸射，落点一眼可见
  impactFX(pos,s.color,1.05);
  ringFX(new THREE.Vector3(pos.x,.1,pos.z),1.5,s.color,.34);
  spark(pos,s.color,Math.round(10*s.fx.parts),1.2*s.fx.scale);spark(pos,0xffffff,Math.round(5*s.fx.parts),.8);
  if(s.fx.rings>=1)ringFX(new THREE.Vector3(pos.x,.1,pos.z),1.9,s.fx.halo,.3);
  sphereFX(pos,1.1,s.color,.28);
  const k=s.k;
  const dmg=Math.round(s.baseDmg*Math.pow(.82,k));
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
  return pos;
}
/* 下一跳目标：未命中目标中随机取一个；优先半径内，不足则全场兜底（保证跳满、维持总伤害） */
function pickChainNext(radius,b2,seen,seenB,fromPos){
  const cand=[...G.zombies].filter(z=>!z.dead&&(b2?!seenB.has(z.id):!seen.has(z.id)));
  let near=cand.filter(z=>{const dx=z.grp.position.x-fromPos.x,dz=z.grp.position.z-fromPos.z;return dx*dx+dz*dz<=radius*radius;});
  if(!near.length)near=cand;
  return near.length?near[Math.floor(Math.random()*near.length)]:null;
}
/* 闪电链逐跳结算：每 CFG.chainGap 秒跳一次，每跳独立结算伤害与特效（总伤害不变）。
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
    const pos=chainHitZombie(t,s.from,s);
    // 排下一跳
    if(s.k+1<s.jumps){
      const nx=pickChainNext(s.radius,s.b2,s.seen,s.seenB,pos);
      if(nx){s.seenB.add(nx.id);
        G.chainQ.push({delay:CFG.chainGap,k:s.k+1,jumps:s.jumps,radius:s.radius,baseDmg:s.baseDmg,
          from:pos.clone(),target:nx,seen:s.seen,seenB:s.seenB,color:s.color,fx:s.fx,owner:s.owner,u:s.u,b2:s.b2});}
    }
  }
}`,
'updateChainQ 重构');

fs.writeFileSync(H,html);
console.log('done, anchors:',n);
