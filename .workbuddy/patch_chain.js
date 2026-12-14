/* 补丁组：需求3 —— 新增闪电链技能（chain），并补足天赋 / 芯片词条
   技能：主动，锁定最密集处目标，在多个怪物间跳跃传导，每跳衰减伤害。
   接入：SKILLS / 地形 mods / SYNERGIES / castSkill 分支 / TALENT_DEFS / BRANCH_B /
        芯片模板 CHIP_TPLS / 数字键 0 映射 / 说明文案。 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');const orig=h;
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}
function extract(){
  const re=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi;let m,b=[];
  while((m=re.exec(h)))b.push(m[1]);
  fs.writeFileSync('C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/zd_game.js',b[2]);
}

/* ===== 1. SKILLS 新增 chain（放在 electric 之后）===== */
rep(`  electric: { name:'电磁穿刺', icon:'⚡', color:'#9ad8ff', kind:'电磁',
    desc:(l)=>\`直线穿透 \${3+(l-1)} 个目标，每个 \${60+(l-1)*30} 伤害\` },`,
`  electric: { name:'电磁穿刺', icon:'⚡', color:'#9ad8ff', kind:'电磁',
    desc:(l)=>\`直线穿透 \${3+(l-1)} 个目标，每个 \${60+(l-1)*30} 伤害\` },
  chain:    { name:'闪电链', icon:'🌩️', color:'#7ce8ff', kind:'连锁',
    desc:(l)=>\`电弧在 \${3+(l-1)} 个目标间跳跃，首击 \${52+(l-1)*26} 伤害，每跳衰减 18%\` },`,
'SKILLS 新增 chain');

/* ===== 2. 地形 mods 增加 chain 系数（雷暴/极寒增强，熔岩削弱）===== */
rep(`mods:{bullet:1,explosion:1.45,fire:1.45,ice:.55,electric:1,laser:1,shockwave:1,magnet:1,drone:1,cd:1,speed:1,rate:1}`,
`mods:{bullet:1,explosion:1.45,fire:1.45,ice:.55,electric:1,chain:.8,laser:1,shockwave:1,magnet:1,drone:1,cd:1,speed:1,rate:1}`,
'熔岩 chain 系数');
rep(`mods:{bullet:1,explosion:1,fire:.7,ice:1.5,electric:1.1,laser:1,shockwave:1,magnet:1,drone:1,cd:1,speed:.9,rate:1}`,
`mods:{bullet:1,explosion:1,fire:.7,ice:1.5,electric:1.1,chain:1.3,laser:1,shockwave:1,magnet:1,drone:1,cd:1,speed:.9,rate:1}`,
'极寒 chain 系数');
rep(`mods:{bullet:.85,explosion:1,fire:1,ice:1,electric:1.45,laser:1.45,shockwave:1,magnet:1.15,drone:1,cd:.82,speed:1,rate:1}`,
`mods:{bullet:.85,explosion:1,fire:1,ice:1,electric:1.45,chain:1.5,laser:1.45,shockwave:1,magnet:1.15,drone:1,cd:.82,speed:1,rate:1}`,
'雷暴 chain 系数');
rep(`mods:{bullet:1,explosion:1,fire:1,ice:1,electric:1,laser:1,shockwave:1.4,magnet:1.35,drone:1,cd:1,speed:.78,rate:.85}`,
`mods:{bullet:1,explosion:1,fire:1,ice:1,electric:1,chain:1,laser:1,shockwave:1.4,magnet:1.35,drone:1,cd:1,speed:.78,rate:.85}`,
'沼泽 chain 系数');
rep(`mods:{bullet:1.3,explosion:.8,fire:1,ice:1,electric:1,laser:1,shockwave:1,magnet:1,drone:1.4,cd:1.12,speed:1,rate:1}`,
`mods:{bullet:1.3,explosion:.8,fire:1,ice:1,electric:1,chain:1,laser:1,shockwave:1,magnet:1,drone:1.4,cd:1.12,speed:1,rate:1}`,
'废墟 chain 系数');

/* ===== 3. SYNERGIES 新增闪电链联动（与冰系形成"超导冻结"）===== */
rep(`  {id:'frostwave', name:'冲击冰封', icon:'💫❄️', need:['shockwave','ice'],
    desc:'冲击波推开的僵尸被附加 1 秒冰冻，控制链延长。'},`,
`  {id:'frostwave', name:'冲击冰封', icon:'💫❄️', need:['shockwave','ice'],
    desc:'冲击波推开的僵尸被附加 1 秒冰冻，控制链延长。'},
  {id:'superconduct', name:'超导冻结', icon:'🌩️❄️', need:['chain','ice'],
    desc:'闪电链命中冰冻目标时伤害 ×1.6，并沿链传导 0.4 秒冻结。'},`,
'SYNERGIES 新增超导冻结');

/* ===== 4. castSkill 新增 chain 分支（插在 electric 分支之后、fire 之前）===== */
rep(`  }else if(id==='fire'){
    const r=(3+(lv-1)*.4)*Math.sqrt(tmod('fire'))*skillArea('fire')*(shapeOn('fire','f')?1.5:1);`,
`  }else if(id==='chain'){
    // 闪电链：从密集点锁定首目标，在附近未命中目标间跳跃传导，每跳伤害衰减
    const pow=skillPow('chain')*tmod('chain');
    const jumps=Math.round((3+(lv-1)+ (shapeOn('chain','f')?2:0))*skillArea('chain'));
    const radius=(7*(shapeOn('chain','b')?1.5:1));
    const baseDmg=Math.round((52+(lv-1)*26)*pow*(shapeOn('chain','b2')?1.45:1));
    const start=[...G.zombies].filter(z=>!z.dead)
      .sort((a,b)=>{const da=Math.hypot(a.grp.position.x-p.x,a.grp.position.z-p.z),db=Math.hypot(b.grp.position.x-p.x,b.grp.position.z-p.z);return da-db;})[0];
    if(start){
      const chainColor=0x7ce8ff,hit=[],seen=new Set();
      let cur=start;
      const from=new THREE.Vector3(G.turretX,2.2,CFG.turretZ);
      beamFX(from,new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z),chainColor);
      for(let k=0;k<jumps&&cur;k++){
        seen.add(cur.id);hit.push(cur);
        const dmg=Math.round(baseDmg*Math.pow(.82,k));
        const pos=new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z);
        spark(pos,chainColor,5,.9);impactFX(pos,chainColor,.7);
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
        // 寻找下一跳：最近未命中目标；终极B 允许回跳已命中目标（但降低重复命中）
        const near=[...G.zombies].filter(z=>!z.dead&&(shapeOn('chain','b2')?!seen.has(z.id+'b'):!seen.has(z.id)))
          .map(z=>{const dx=z.grp.position.x-cur.grp.position.x,dz=z.grp.position.z-cur.grp.position.z;return {z,d:Math.hypot(dx,dz)};})
          .filter(o=>o.d<=radius).sort((a,b)=>a.d-b.d);
        const prev=cur;
        cur=near.length?near[0].z:null;
        if(cur){seen.add(cur.id+'b');beamFX(new THREE.Vector3(prev.grp.position.x,1.4,prev.grp.position.z),
          new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z),chainColor);}
      }
      SFX.zap();addShake(.16);screenFlash('rgba(124,232,255,.12)');
    }
  }else if(id==='fire'){
    const r=(3+(lv-1)*.4)*Math.sqrt(tmod('fire'))*skillArea('fire')*(shapeOn('fire','f')?1.5:1);`,
'castSkill 新增 chain 分支');

/* ===== 5. TALENT_DEFS 新增 chain（含 attr 输入）===== */
rep(`  electric:{num:{name:'高压线圈',icon:'🔌',per:.18,desc:'电磁穿刺伤害 +18% / 点。'},
    attr:{key:'cd',per:-.07,name:'能量回路',icon:'🔋',desc:'全部技能冷却 -7% / 点。'},
    shape:{name:'多向电弧',icon:'⚡',desc:'形态变化：额外发射 2 道电弧，向不同方向扫射。'},
    ult:{name:'雷链过载',icon:'🌩️',desc:'终极形态：每道电弧命中后跳跃至附近 2 个目标。'}},`,
`  electric:{num:{name:'高压线圈',icon:'🔌',per:.18,desc:'电磁穿刺伤害 +18% / 点。'},
     attr:{key:'cd',per:-.07,name:'能量回路',icon:'🔋',desc:'全部技能冷却 -7% / 点。'},
     shape:{name:'多向电弧',icon:'⚡',desc:'形态变化：额外发射 2 道电弧，向不同方向扫射。'},
     ult:{name:'雷链过载',icon:'🌩️',desc:'终极形态：每道电弧命中后跳跃至附近 2 个目标。'}},
  chain:{num:{name:'连锁电解',icon:'🔗',per:.18,desc:'闪电链伤害 +18% / 点。'},
    attr:{key:'cd',per:-.06,name:'导电回路',icon:'🔋',desc:'全部技能冷却 -6% / 点。'},
    shape:{name:'雷暴链',icon:'🌩️',desc:'形态变化：跳跃次数 +2，命中附带 0.3 秒冻结并溅射周围。'},
    ult:{name:'万雷归宗',icon:'⚡',desc:'终极形态：伤害 +45%，电弧可回跳已命中目标。'}},`,
'TALENT_DEFS 新增 chain');

/* ===== 6. BRANCH_B 新增 chain ===== */
rep(`  electric:{s:'扩散电场',si:'🔷',u:'雷暴穹顶',ui:'🌩️'},`,
`  electric:{s:'扩散电场',si:'🔷',u:'雷暴穹顶',ui:'🌩️'},
  chain:{s:'广域电网',si:'🕸️',u:'万雷归宗',ui:'⚡'},`,
'BRANCH_B 新增 chain');

/* ===== 7. 芯片模板新增 chain 专属 2×2 ===== */
rep(`  {id:'storm', name:'雷暴中枢',icon:'🌩️',size:[2,2],tier:3,color:'#9ad8ff',affixes:[{key:'skill',v:.20,skill:'electric'},{key:'rate',v:.08}]},`,
`  {id:'storm', name:'雷暴中枢',icon:'🌩️',size:[2,2],tier:3,color:'#9ad8ff',affixes:[{key:'skill',v:.20,skill:'electric'},{key:'rate',v:.08}]},
  {id:'chaincore',name:'雷链核心',icon:'🔗',size:[2,2],tier:3,color:'#7ce8ff',affixes:[{key:'skill',v:.22,skill:'chain'},{key:'shape',v:1,skill:'chain'}]},`,
'芯片模板新增雷链核心');

/* ===== 8. 数字键 0 映射第 10 技能 ===== */
rep(`  const n=parseInt(e.key,10);
  if(n>=1&&n<=SKILL_IDS.length&&G.state==='playing'){
    if(NET.role==='guest')netCmd({type:'skill',id:SKILL_IDS[n-1]});
    else castSkill(SKILL_IDS[n-1],true);
  }`,
`  let n=parseInt(e.key,10);
  if(e.code==='Digit0'||e.key==='0')n=10;   // 0 键映射第 10 技能（闪电链）
  if(n>=1&&n<=SKILL_IDS.length&&G.state==='playing'){
    if(NET.role==='guest')netCmd({type:'skill',id:SKILL_IDS[n-1]});
    else castSkill(SKILL_IDS[n-1],true);
  }`,
'数字键0映射第10技能');

/* ===== 9. 说明文案：九→十 ===== */
rep('环形天赋树以九个技能为起点','环形天赋树以十个技能为起点','天赋说明十个技能');
rep(`<b>1–9</b> 手动释放技能`,`<b>1–9 / 0</b> 手动释放技能`,'HUD 提示数字键0');

if(h===orig)throw new Error('没有任何改动');
fs.writeFileSync(HTML,h);
extract();
console.log('DONE 闪电链技能完成，HTML',Buffer.byteLength(h,'utf8'),'字节');
