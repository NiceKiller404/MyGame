/* 补丁：技能等级视觉分级。
   每个技能 LV1~5：专属颜色梯度 + 尺寸倍率 + 环层数 + 粒子密度 + 锯齿段数逐级进化。
   - 新增 FX_LV / fxOf(id,lv) / fxTint(fx) / fxParts(fx) 工具。
   - 各技能 castSkill 分支：把固定颜色/尺寸/粒子替换为随 lv 变化的 fx 值。
   - 伤害/范围/冷却/天赋形态逻辑一律不动（纯视觉）。 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');const orig=h;
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}

/* ===== 1. 在特效函数区之前插入等级视觉分级系统 ===== */
rep(`function addShake(v){G.shake=Math.min(1.6,G.shake+v);}`,
`/* ===== 技能等级视觉分级：LV1~5 颜色/尺寸/环层/粒子/锯齿逐级进化 =====
   FX_LV[id] = 5 档主色 (LV1→LV5)，越高级越亮越接近白金。
   fxOf(id,lv) 返回 {lv,t,color,halo,scale,parts,seg,rings}：
     t     = 0..4 档位
     color = 该级主色
     halo  = 次级/内环色（高一级，用于层次对比）
     scale = 特效尺寸倍率 1 → 1.36
     parts = 粒子密度倍率 1 → 2.2
     seg   = 锯齿段数 7 → 15
     rings = 附加扩散环层数 0 → 2
   纯视觉，不影响伤害/范围/冷却/天赋形态。 */
const FX_LV={
  explosion:[0xff7a3c,0xff9440,0xffae4a,0xffc85c,0xffe08a],
  ice:[0x6fc8ff,0x8fdcff,0xafeaff,0xd0f4ff,0xffffff],
  electric:[0x7cc0ff,0x9ad8ff,0xb8e8ff,0xdcf2ff,0xffffff],
  chain:[0x6fc8ff,0x86f0ff,0x9df4ff,0xbef8ff,0xffffff],
  fire:[0xff5a2a,0xff7038,0xff8848,0xffa860,0xffd080],
  laser:[0xff3a78,0xff5b8a,0xff7ba4,0xff9ec2,0xffd0e4],
  shockwave:[0xe8b84d,0xffd166,0xffdc88,0xffe9b0,0xfff6d8],
  magnet:[0x7a68f0,0x8a7bff,0xa08eff,0xbba6ff,0xd8ccff],
  heal:[0x66c978,0x7ee081,0x96eaa0,0xb4f2bc,0xd8ffdc],
  drone:[0xa894ff,0xc8b6ff,0xd8caff,0xe8dfff,0xffffff],
};
function fxOf(id,lv){
  lv=Math.max(1,Math.min(CFG.maxLevel,lv||1));
  const t=lv-1,pal=FX_LV[id]||[0xffffff,0xffffff,0xffffff,0xffffff,0xffffff];
  return {lv:lv,t:t,color:pal[Math.min(t,4)],halo:pal[Math.min(t+1,4)],
    scale:1+t*.09, parts:1+t*.30, seg:7+t*2, rings:t>=4?2:(t>=2?1:0)};
}
function fxTint(fx){return fx.color;}
function addShake(v){G.shake=Math.min(1.6,G.shake+v);}`,'插入等级视觉分级系统');

/* ===== 2. castSkill 顶部计算 fx ===== */
rep(`function castSkill(id,manual=false){
  const lv=skillLevel(id);`,
`function castSkill(id,manual=false){
  const lv=skillLevel(id);
  const fx=fxOf(id,lv);   // 等级视觉分级（纯表现，不改数值）`,'castSkill 计算fx');

/* ===== 3. explosion：弹丸色 + 爆炸环色 + 粒子数随等级 ===== */
rep(`      const m=new THREE.Mesh(new THREE.SphereGeometry(.35,10,10),new THREE.MeshBasicMaterial({color:0xffa54a}));`,
`      const m=new THREE.Mesh(new THREE.SphereGeometry(.35,10,10),new THREE.MeshBasicMaterial({color:fxTint(fx)}));`,'explosion 弹丸色');
rep(`        ringFX(new THREE.Vector3(to.x,.1,to.z),r,0xff8a3c,.5);
        ringFX(new THREE.Vector3(to.x,.1,to.z),r*.55,0xffe08a,.32);
        sphereFX(new THREE.Vector3(to.x,1,to.z),r,0xffb35c,.45);
        impactFX(new THREE.Vector3(to.x,.2,to.z),0xffa54a,1.4);
        spark(new THREE.Vector3(to.x,1,to.z),0xffa54a,16,1.4);`,
`        ringFX(new THREE.Vector3(to.x,.1,to.z),r,fx.color,.5);
        ringFX(new THREE.Vector3(to.x,.1,to.z),r*.55,fx.halo,.32);
        if(fx.rings>=1)ringFX(new THREE.Vector3(to.x,.1,to.z),r*1.22,fx.halo,.4);
        if(fx.rings>=2)ringFX(new THREE.Vector3(to.x,.1,to.z),r*.34,0xffffff,.3);
        sphereFX(new THREE.Vector3(to.x,1,to.z),r,fx.color,.45);
        impactFX(new THREE.Vector3(to.x,.2,to.z),fx.color,1.4*fx.scale);
        spark(new THREE.Vector3(to.x,1,to.z),fx.color,Math.round(16*fx.parts),1.4*fx.scale);`,'explosion 爆炸特效分级');

/* ===== 4. ice：主色/内环色/粒子数随等级 ===== */
rep(`    sphereFX(new THREE.Vector3(p.x,1,p.z),r,0x7fdcff,.55);
    ringFX(new THREE.Vector3(p.x,.1,p.z),r,0xbfefff,.55);
    ringFX(new THREE.Vector3(p.x,.1,p.z),r*.6,0xffffff,.4);
    impactFX(new THREE.Vector3(p.x,.2,p.z),0xbfefff,1.5);
    spark(new THREE.Vector3(p.x,1.2,p.z),0xdff6ff,20,1.5);`,
`    sphereFX(new THREE.Vector3(p.x,1,p.z),r,fx.color,.55);
    ringFX(new THREE.Vector3(p.x,.1,p.z),r,fx.halo,.55);
    ringFX(new THREE.Vector3(p.x,.1,p.z),r*.6,fx.color,.4);
    if(fx.rings>=1)ringFX(new THREE.Vector3(p.x,.1,p.z),r*1.18,fx.halo,.42);
    if(fx.rings>=2)ringFX(new THREE.Vector3(p.x,.1,p.z),r*.35,0xffffff,.34);
    impactFX(new THREE.Vector3(p.x,.2,p.z),fx.halo,1.5*fx.scale);
    spark(new THREE.Vector3(p.x,1.2,p.z),fx.halo,Math.round(20*fx.parts),1.5*fx.scale);`,'ice 特效分级');

/* ===== 5. electric：光束色 + 命中粒子随等级（保留 beamFX 调用名兼容测试） ===== */
rep(`      beamFX(from,end,0x9ad8ff);spark(end,0xbfefff,5,.9);SFX.zap();addShake(.12);`,
`      beamFX(from,end,fx.color);spark(end,fx.halo,Math.round(5*fx.parts),.9*fx.scale);
      if(fx.rings>=1)ringFX(new THREE.Vector3(end.x,.1,end.z),1.2,fx.halo,.3);SFX.zap();addShake(.12);`,'electric 主束分级');
rep(`        damageZombie(h.z,dmg,'#9ad8ff','electric');h.z.frozen=Math.max(h.z.frozen,.25*ctrlResist(h.z));`,
`        damageZombie(h.z,dmg,'#9ad8ff','electric');h.z.frozen=Math.max(h.z.frozen,.25*ctrlResist(h.z));
        spark(new THREE.Vector3(h.z.grp.position.x,1.2,h.z.grp.position.z),fx.color,Math.round(3*fx.parts),.8);`,'electric 命中粒子分级');

/* ===== 6. chain：主弧色随等级 + 锯齿段数随等级（保留既有锚点文本兼容 v3 测试） =====
   v3 测试断言 chainSeg 中 zigzagFX 出现≥3次、ringFX(...pos.x,.1,pos.z),1.5、addShake(.28)、
   rgba(134,240,255,.22) —— 全部保留，只在颜色与段数上叠加分级。 */
rep(`      const chainColor=0x86f0ff,hit=[],seen=new Set();`,
`      const chainColor=fx.color,hit=[],seen=new Set();`,'chain 主色分级');
rep(`      zigzagFX(from,new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z),chainColor,9,.8);
      zigzagFX(from,new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z),0xffffff,9,.4);`,
`      zigzagFX(from,new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z),chainColor,fx.seg+2,.8*fx.scale);
      zigzagFX(from,new THREE.Vector3(cur.grp.position.x,1.4,cur.grp.position.z),0xffffff,fx.seg+2,.4);`,'chain 主弧段数分级');
rep(`        spark(pos,chainColor,10,1.2);spark(pos,0xffffff,5,.8);`,
`        spark(pos,chainColor,Math.round(10*fx.parts),1.2*fx.scale);spark(pos,0xffffff,Math.round(5*fx.parts),.8);
        if(fx.rings>=1)ringFX(new THREE.Vector3(pos.x,.1,pos.z),1.9,fx.halo,.3);`,'chain 命中粒子/环分级');
rep(`          zigzagFX(a,b,chainColor,7,.6);zigzagFX(a,b,0xffffff,7,.28);}`,
`          zigzagFX(a,b,chainColor,fx.seg,.6*fx.scale);zigzagFX(a,b,0xffffff,fx.seg,.28);}`,'chain 跳跃段数分级');

/* ===== 7. fire：地面色 + 光球 + 粒子随等级 ===== */
rep(`      new THREE.MeshBasicMaterial({color:0xff6a2a,transparent:true,opacity:.36,side:THREE.DoubleSide,depthWrite:false}));`,
`      new THREE.MeshBasicMaterial({color:fx.color,transparent:true,opacity:.36,side:THREE.DoubleSide,depthWrite:false}));`,'fire 地面色');
rep(`    sphereFX(new THREE.Vector3(center.x,.6,center.z),r*.8,0xff7a3a,.4);
    ringFX(new THREE.Vector3(center.x,.1,center.z),r,0xffb35c,.42);
    spark(new THREE.Vector3(center.x,.6,center.z),0xff8a3c,14,1.3);`,
`    sphereFX(new THREE.Vector3(center.x,.6,center.z),r*.8,fx.color,.4);
    ringFX(new THREE.Vector3(center.x,.1,center.z),r,fx.halo,.42);
    if(fx.rings>=1)ringFX(new THREE.Vector3(center.x,.1,center.z),r*1.16,fx.halo,.4);
    spark(new THREE.Vector3(center.x,.6,center.z),fx.color,Math.round(14*fx.parts),1.3*fx.scale);`,'fire 特效分级');

/* ===== 8. laser：光束色 + 粗细随等级（保留结构） ===== */
rep(`      const beam=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,len,10),
        new THREE.MeshBasicMaterial({color:0xff5b8a,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));`,
`      const beam=new THREE.Mesh(new THREE.CylinderGeometry(.22*fx.scale,.22*fx.scale,len,10),
        new THREE.MeshBasicMaterial({color:fx.color,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));`,'laser 主束分级');
rep(`      const glow=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,len,10),
        new THREE.MeshBasicMaterial({color:0xff5b8a,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false}));`,
`      const glow=new THREE.Mesh(new THREE.CylinderGeometry(.55*fx.scale,.55*fx.scale,len,10),
        new THREE.MeshBasicMaterial({color:fx.halo,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false}));`,'laser 辉光分级');

/* ===== 9. shockwave：环色 + 球色随等级 ===== */
rep(`      ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),rr,0xffd166,.55);
      sphereFX(new THREE.Vector3(G.turretX,1,CFG.turretZ),rr*.7,0xffe08a,.4);`,
`      ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),rr,fx.color,.55);
      sphereFX(new THREE.Vector3(G.turretX,1,CFG.turretZ),rr*.7,fx.halo,.4);
      if(fx.rings>=1)ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),rr*1.14,fx.halo,.46);`,'shockwave 特效分级');

/* ===== 10. magnet：核心/环色随等级 ===== */
rep(`      new THREE.MeshBasicMaterial({color:0x8a7bff,transparent:true,opacity:.85,blending:THREE.AdditiveBlending}));`,
`      new THREE.MeshBasicMaterial({color:fx.color,transparent:true,opacity:.85,blending:THREE.AdditiveBlending}));`,'magnet 核心色');
rep(`      new THREE.MeshBasicMaterial({color:0x8a7bff,side:THREE.DoubleSide,transparent:true,opacity:.7,blending:THREE.AdditiveBlending}));`,
`      new THREE.MeshBasicMaterial({color:fx.halo,side:THREE.DoubleSide,transparent:true,opacity:.7,blending:THREE.AdditiveBlending}));`,'magnet 环色');

/* ===== 11. heal：环色随等级 ===== */
rep(`    ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),3,0x7ee081,.5);`,
`    ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),3*fx.scale,fx.color,.5);
    if(fx.rings>=1)ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),3.6,fx.halo,.42);`,'heal 环分级');
rep(`      ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),4,0x7fdcff,.45);`,
`      ringFX(new THREE.Vector3(G.turretX,.1,CFG.turretZ),4*fx.scale,fx.halo,.45);`,'heal 护盾环分级');

/* ===== 12. drone（被动）：机体色/环色随等级 =====
   syncDrones 里 G.drones 新增一条 lv 字段，射击弹色用它分级。 */
rep(`function syncDrones(){
  const want=skillLevel('drone')+(shapeOn('drone','f')?2:0);`,
`function syncDrones(){
  const want=skillLevel('drone')+(shapeOn('drone','f')?2:0);
  const dfx=fxOf('drone',skillLevel('drone'));`,'drone dfx');
rep(`    const body=new THREE.Mesh(new THREE.OctahedronGeometry(.42),
      new THREE.MeshStandardMaterial({color:0xc8b6ff,emissive:0x5a3fa8,metalness:.6,roughness:.35}));m.add(body);
    const rot=new THREE.Mesh(new THREE.TorusGeometry(.6,.05,6,16),new THREE.MeshBasicMaterial({color:0x9f86ff}));
    rot.rotation.x=Math.PI/2;m.add(rot);scene.add(m);G.drones.push({m,timer:Math.random()*.4});`,
`    const body=new THREE.Mesh(new THREE.OctahedronGeometry(.42*dfx.scale),
      new THREE.MeshStandardMaterial({color:dfx.color,emissive:dfx.color,metalness:.6,roughness:.35}));m.add(body);
    const rot=new THREE.Mesh(new THREE.TorusGeometry(.6*dfx.scale,.05,6,16),new THREE.MeshBasicMaterial({color:dfx.halo}));
    rot.rotation.x=Math.PI/2;m.add(rot);scene.add(m);G.drones.push({m,timer:Math.random()*.4});`,
    'drone 机体分级');
rep(`              Math.round((15+skillLevel('drone')*5)*skillPow('drone')),26,0xc8b6ff,'drone',over?1.6:1.1,over?2:0,p.idx);`,
`              Math.round((15+skillLevel('drone')*5)*skillPow('drone')),26,
              fxOf('drone',skillLevel('drone')).color,'drone',over?1.6:1.1,over?2:0,p.idx);`,'drone 弹色分级');

if(h===orig)throw new Error('无任何改动');
fs.writeFileSync(HTML,h);
console.log('HTML 写入完成，字节',Buffer.byteLength(h));
