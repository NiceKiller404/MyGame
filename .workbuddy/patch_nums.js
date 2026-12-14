/* 补丁组1：需求1角色放大 / 需求3移速分层 / 需求4射速-20%
   带锚点唯一性校验，重复执行会安全跳过 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');
const orig=h;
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

/* ---- 需求4：射速降低 20%（射击间隔 ×1.25）---- */
rep('bulletDamage: 18, fireInterval: 0.20,','bulletDamage: 18, fireInterval: 0.25,','CFG.fireInterval 0.20→0.25');
rep('hp:140, damage:32, fireInterval:.28,','hp:140, damage:32, fireInterval:.35,','堡垒 fireInterval .28→.35');
rep('hp:85, damage:17, fireInterval:.12,','hp:85, damage:17, fireInterval:.15,','游侠 fireInterval .12→.15');

/* ---- 需求3：怪物移速重新分层，拉开差距（0.55 ~ 5.2，约 9.5 倍）---- */
const SPD={
  normal:2.0,fast:4.8,tank:.7,crawler:4.2,brute:.95,bone:2.4,soldier:1.85,
  ghoul:3.6,bloated:.55,stalker:5.2,frost:1.2,berserker:2.6,husk:.8,
  boss1:.55,boss2:1.1,boss3:5.0,boss4:.6,boss5:.85,boss6:.9,
  shooter:1.8,spitter:3.3,sniper:1.4,bomber:3.8,splitter:1.9,spawn:4.0,
  elite1:1.0,elite2:.85,elite3:2.8,elite4:1.25,elite5:3.4,elite6:.8,
  elite7:1.1,elite8:1.0,elite9:1.0,elite10:1.3,
};
for(const id of Object.keys(SPD)){
  const re=new RegExp('(\\b'+id+':\\s*\\{[^\n]*?speed:)[0-9.]+');
  const m=h.match(re);
  if(!m)throw new Error('[speed '+id+'] 未找到锚点');
  const oldFull=m[0],prefix=m[1];
  const newFull=prefix+SPD[id];
  h=h.replace(oldFull,newFull);
  console.log('OK speed',id,'→',SPD[id]);
}

/* ---- 需求1：角色模型放大 1.25 倍（本体+装饰+炮口锚点等比放大）---- */
rep(`  const body=new THREE.Mesh(heroGeometry(),baseMat);
  body.castShadow=true; head.add(body);`,
`  /* 角色放大系数：本体与全部装饰等比放大，炮口锚点同步上移 */
  const HS=1.25;
  const body=new THREE.Mesh(heroGeometry(),baseMat);
  body.scale.setScalar(HS);
  body.castShadow=true; head.add(body);`,'角色本体放大 HS=1.25');
rep('const core=new THREE.Mesh(new THREE.SphereGeometry(.13,10,10),glowMat);',
    'const core=new THREE.Mesh(new THREE.SphereGeometry(.13*HS,10,10),glowMat);','能量核尺寸');
rep('core.position.set(0,1.22,-.3); head.add(core);',
    'core.position.set(0,1.22*HS,-.3*HS); head.add(core);','能量核位置');
rep('const barrelTip=new THREE.Object3D(); barrelTip.position.set(0,1.24,-.52); head.add(barrelTip);',
    'const barrelTip=new THREE.Object3D(); barrelTip.position.set(0,1.24*HS,-.52*HS); head.add(barrelTip);','炮口锚点');
rep('const plate=new THREE.Mesh(new THREE.BoxGeometry(.18,.42,.62),headMat);',
    'const plate=new THREE.Mesh(new THREE.BoxGeometry(.18*HS,.42*HS,.62*HS),headMat);','肩甲尺寸');
rep('plate.position.set(s*.34,1.5,.02);',
    'plate.position.set(s*.34*HS,1.5*HS,.02*HS);','肩甲位置');
rep('const ant=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.5,6),',
    'const ant=new THREE.Mesh(new THREE.CylinderGeometry(.022*HS,.022*HS,.5*HS,6),','天线尺寸');
rep('ant.position.set(s*.16,1.86,.1); ant.rotation.z=s*.22;',
    'ant.position.set(s*.16*HS,1.86*HS,.1*HS); ant.rotation.z=s*.22;','天线位置');
rep('const thr=new THREE.Mesh(new THREE.ConeGeometry(.14,.34,10),',
    'const thr=new THREE.Mesh(new THREE.ConeGeometry(.14*HS,.34*HS,10),','推进器尺寸');
rep('thr.rotation.x=Math.PI/2; thr.position.set(0,1.28,.28);',
    'thr.rotation.x=Math.PI/2; thr.position.set(0,1.28*HS,.28*HS);','推进器位置');

if(h===orig)throw new Error('没有任何改动');
fs.writeFileSync(HTML,h);
extract();
console.log('DONE 引用组1完成，HTML',Buffer.byteLength(h,'utf8'),'字节');
