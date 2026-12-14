/* 集成：把 hero_model_data.js（HERO_MESH）+ heroGeometry() 注入 HTML 主脚本，
   并把 buildTurretFor 的炮台几何替换为主角角色模型 */
const fs = require('fs');
const HTML = 'C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
const DATA = 'C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/hero_model_data.js';

let html = fs.readFileSync(HTML, 'utf8');
const data = fs.readFileSync(DATA, 'utf8');

if (html.includes('const HERO_MESH=')) {
  console.log('HERO_MESH 已存在，跳过注入');
} else {
  const anchor = 'function buildTurretFor(p){';
  const i = html.indexOf(anchor);
  if (i < 0) throw new Error('未找到 buildTurretFor 锚点');
  const decoder = `
/* ---- 主角角色模型：主角骨架.FBX 绑定姿势网格（Z-up cm → Y-up 游戏单位，面朝 -Z） ---- */
let _heroGeo=null;
function heroGeometry(){
  if(_heroGeo)return _heroGeo;
  const dec=b64=>{const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;};
  const H=HERO_MESH;
  const posQ=new Int16Array(dec(H.pos)),nrmQ=new Int8Array(dec(H.nrm)),idxA=new Uint16Array(dec(H.idx));
  const n=H.count;
  const pos=new Float32Array(n*3),nrm=new Float32Array(n*3);
  for(let i=0;i<n*3;i++){pos[i]=posQ[i]*H.posScale;nrm[i]=nrmQ[i]/127;}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));
  g.setIndex(new THREE.Uint16BufferAttribute(idxA,1));
  _heroGeo=g;return g;
}
`;
  html = html.slice(0, i) + data + decoder + '\n' + html.slice(i);
  console.log('HERO_MESH + heroGeometry 注入完成');
}

/* 旧 buildTurretFor 整体替换（保留契约字段） */
const startMark = 'function buildTurretFor(p){';
const endMark = 'function applySkinFor(p){';
const s = html.indexOf(startMark), e = html.indexOf(endMark);
if (s < 0 || e < 0 || e < s) throw new Error('未找到 buildTurretFor/applySkinFor 边界');
if (html.indexOf(startMark, s + 1) >= 0) throw new Error('buildTurretFor 锚点不唯一');

const newFn = `function buildTurretFor(p){
  const root=new THREE.Group(); root.position.set(0,.5,CFG.turretZ);
  const head=new THREE.Group(); root.add(head);
  /* 角色本体（主角骨架.FBX 绑定姿势）：几何共享、材质按玩家独立（换肤/联机分身） */
  const baseMat=M.turretBase.clone();
  const body=new THREE.Mesh(heroGeometry(),baseMat);
  body.castShadow=true; head.add(body);
  /* 胸口能量核（皮肤 accent 色） */
  const glowMat=M.glow.clone();
  const core=new THREE.Mesh(new THREE.SphereGeometry(.13,10,10),glowMat);
  core.position.set(0,1.22,-.3); head.add(core);
  /* 炮口锚点：胸前略前，随 head 转向目标 */
  const barrelTip=new THREE.Object3D(); barrelTip.position.set(0,1.24,-.52); head.add(barrelTip);
  /* 角色专属装饰：肩甲（堡垒）/ 背部推进器（游侠） */
  const headMat=M.turretHead.clone();
  const fortressDeco=new THREE.Group();
  for(const s of [-1,1]){
    const plate=new THREE.Mesh(new THREE.BoxGeometry(.18,.42,.62),headMat);
    plate.position.set(s*.34,1.5,.02); plate.rotation.z=s*-.16; plate.castShadow=true; fortressDeco.add(plate);
  }
  head.add(fortressDeco);

  const rangerDeco=new THREE.Group();
  for(const s of [-1,1]){
    const ant=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.5,6),
      new THREE.MeshBasicMaterial({color:0x4fc3ff}));
    ant.position.set(s*.16,1.86,.1); ant.rotation.z=s*.22; rangerDeco.add(ant);
  }
  const thr=new THREE.Mesh(new THREE.ConeGeometry(.14,.34,10),
    new THREE.MeshBasicMaterial({color:0x8ff0a4,transparent:true,opacity:.8}));
  thr.rotation.x=Math.PI/2; thr.position.set(0,1.28,.28); rangerDeco.add(thr);
  head.add(rangerDeco);

  scene.add(root);
  // 大招持续期间的角色光环（每位玩家独立）
  const aura=new THREE.Mesh(new THREE.TorusGeometry(2.2,.12,8,48),
    new THREE.MeshBasicMaterial({color:0x4fc3ff,transparent:true,opacity:.8,
      blending:THREE.AdditiveBlending,depthWrite:false}));
  aura.rotation.x=-Math.PI/2;aura.position.set(0,.1,CFG.turretZ);
  aura.visible=false;scene.add(aura);

  p.turret={root,head,body,barrelTip,fortressDeco,rangerDeco,baseMat,headMat,glowMat,aura};
  p.ultAura=aura;
  applySkinFor(p);
  return p.turret;
}
`;

const before = html.slice(s, e);
const oldSig = before.slice(0, before.indexOf('\n') + 1);
if (!oldSig.includes('buildTurretFor')) throw new Error('边界校验失败');
html = html.slice(0, s) + newFn + html.slice(e);
console.log('buildTurretFor 替换完成（旧函数', before.length, '字节 → 新函数', newFn.length, '字节）');

fs.writeFileSync(HTML, html);
console.log('HTML 写入完成，总字节', Buffer.byteLength(html, 'utf8'));

/* 同步提取 zd_game.js 供 node --check */
const re = /<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi;
let m, blocks = [];
while ((m = re.exec(html))) blocks.push(m[1]);
fs.writeFileSync('C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/zd_game.js', blocks[2]);
console.log('zd_game.js 同步完成', Buffer.byteLength(blocks[2], 'utf8'), '字节');
