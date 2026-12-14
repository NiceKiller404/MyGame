/* 补丁 tune：
   1) 怪物移速：spdM 基数 0.80 → 0.72（缓坡/卡点跃升保留）
   2) 弹幕稀疏：CFG 新增 enemyFireGap=1.15 / enemyRangedMul=0.85；
      - 远程射击间隔 d.shotCd * enemyFireGap
      - 远程怪占比 rangedRate / rangedMin * enemyRangedMul
   3) 伤害跳字更明显：重写 numberFX（更大字号/精灵/外发光/弹出回弹/更长停留），
      伤害显示阈值 15→8，大伤害(>=60)亮金色强调大号。
   注意：模板字面量中的 ${ 需写成 \${ 以避免被本脚本插值。 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');const orig=h;
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}

/* ============ 1. 怪物移速 ============ */
rep(`  const spdM=+(0.80+i*.0025+(isGate?.012:0)).toFixed(3);  // 怪物移速整体下调约 20%（缓坡/卡点跃升保留）`,
    `  const spdM=+(0.72+i*.0022+(isGate?.012:0)).toFixed(3);  // 怪物移速整体下调约 28%（缓坡/卡点跃升保留）`,
    '移速基数 0.80→0.72');

/* ============ 2. 弹幕稀疏：新增全局系数 ============ */
rep(`  moveRange: 6.5, moveSpeed: 7,  // 扩大横移空间（战场半宽 8，留 1.5 边距），便于横向躲弹`,
    `  moveRange: 6.5, moveSpeed: 7,  // 扩大横移空间（战场半宽 8，留 1.5 边距），便于横向躲弹
  enemyFireGap: 1.15, enemyRangedMul: 0.85,  // 弹幕稀疏：射击间隔×1.15、远程怪占比×0.85`,
    'CFG 弹幕稀疏系数');

rep(`        if(z.aimT<=0){fireEnemyShot(z);z.aiming=false;z.shotTimer=d.shotCd;}`,
    `        if(z.aimT<=0){fireEnemyShot(z);z.aiming=false;z.shotTimer=d.shotCd*CFG.enemyFireGap;}`,
    '射击间隔乘系数');

rep(`  const rangedRate=Math.min(.34,rangedBase*guard*tp.ranged);
  const rangedMin=n===1?0:Math.min(count,Math.round((1+Math.floor(n/4))*guard*(tp.tier===0?.55:1)));`,
    `  const rangedRate=Math.min(.34,rangedBase*guard*tp.ranged*CFG.enemyRangedMul);
  const rangedMin=n===1?0:Math.min(count,Math.round((1+Math.floor(n/4))*guard*(tp.tier===0?.55:1)*CFG.enemyRangedMul));`,
    '远程怪占比乘系数');

/* ============ 3a. 重写 numberFX ============ */
rep(`function numberFX(pos,text,color='#ffd27a'){
  if(G.nums.length>36)return;
  const c=document.createElement('canvas');c.width=128;c.height=64;const x=c.getContext('2d');
  x.font='bold 40px sans-serif';x.textAlign='center';x.textBaseline='middle';
  x.lineWidth=6;x.strokeStyle='rgba(0,0,0,.75)';x.strokeText(text,64,32);
  x.fillStyle=color;x.fillText(text,64,32);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));
  sp.position.copy(pos);sp.scale.set(2.2,1.1,1);scene.add(sp);
  G.nums.push({sp,life:.7,max:.7});
}`,
`function numberFX(pos,text,color='#ffd27a',emphasis=false){
  if(G.nums.length>36)return;
  const c=document.createElement('canvas');c.width=192;c.height=96;const x=c.getContext('2d');
  x.font=\`900 \${emphasis?62:50}px "Arial Black",sans-serif\`;x.textAlign='center';x.textBaseline='middle';
  x.shadowColor=color;x.shadowBlur=emphasis?18:10;
  x.lineWidth=emphasis?10:8;x.strokeStyle='rgba(0,0,0,.85)';x.strokeText(text,96,48);
  x.shadowBlur=0;x.fillStyle=color;x.fillText(text,96,48);
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));
  sp.position.copy(pos);
  const bs=emphasis?3.3:2.6;
  sp.scale.set(bs,bs/2,1);scene.add(sp);
  G.nums.push({sp,life:emphasis?1:.85,max:emphasis?1:.85,base:bs});
}`,
    'numberFX 重写');

/* ============ 3b. 跳字动画：弹出回弹 + 上飘 ============ */
rep(`  for(let i=G.nums.length-1;i>=0;i--){
    const n=G.nums[i];n.life-=dt;n.sp.position.y+=dt*2.2;n.sp.material.opacity=Math.max(0,n.life/n.max);
    if(n.life<=0){scene.remove(n.sp);n.sp.material.map.dispose();n.sp.material.dispose();G.nums.splice(i,1);}
  }`,
`  for(let i=G.nums.length-1;i>=0;i--){
    const n=G.nums[i];n.life-=dt;
    const age=n.max-n.life;
    let k=1;  // 弹入 overshoot：0.55→1.25→1.0，让数字"跳"出来
    if(age<.12)k=.55+.70*(age/.12);
    else if(age<.28)k=1.25-.25*((age-.12)/.16);
    n.sp.scale.set(n.base*k,n.base*k/2,1);
    n.sp.position.y+=dt*(1.7+1.3*Math.max(0,n.life/n.max));
    n.sp.material.opacity=Math.min(1,Math.max(0,n.life/n.max)*3);
    if(n.life<=0){scene.remove(n.sp);n.sp.material.map.dispose();n.sp.material.dispose();G.nums.splice(i,1);}
  }`,
    '跳字动画');

/* ============ 3c. 伤害跳字阈值 + 大伤害强调 ============ */
rep(`  if(dmg>=15||acts.length)numberFX(tmpV.copy(z.grp.position).add(new THREE.Vector3(0,2.2,0)),Math.round(dmg),acts.length?'#ff9bd0':color);`,
`  if(dmg>=8||acts.length){
    const big=dmg>=60;
    const col=acts.length?'#ff9bd0':(big?'#fff3b0':color);
    numberFX(tmpV.copy(z.grp.position).add(new THREE.Vector3(0,2.2,0)),Math.round(dmg),col,big||acts.length);
  }`,
    '伤害跳字阈值/强调');

fs.writeFileSync(HTML,h);
console.log('\n写入完成 HTML 字节:',Buffer.byteLength(h),'（原',Buffer.byteLength(orig),'）');
fs.writeFileSync('C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/zd_game.js',
  (h.match(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)||[]).map(m=>m.replace(/^<script[^>]*>|<\/script>$/g,'')).pop());
console.log('zd_game.js 已同步');
