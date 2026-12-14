/* 补丁组2：需求2 —— 减弱控制技能，体型越大受影响越小
   引力波拉力 / 冰冻时长按体型 scale^1.5 衰减，封顶 1（小体型不增强） */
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

/* 新增通用控制抗性函数，放在 frozenOf 旁 */
rep(`function frozenOf(z){return z.frozen>0;}`,
`/* 控制抗性：体型越大越难被控制。以模型 scale 做 1.5 次方衰减，返回 (0,1] 系数；
   普通怪 scale=1 → 1.0，装甲/首领 scale 2+ → 约 0.35 及以下，小型分裂体不额外增强 */
function ctrlResist(z){
  const s=Math.max(.6,(z&&z.grp&&z.grp.scale&&z.grp.scale.x)||1);
  return Math.min(1,1/Math.pow(s,1.5));
}
function frozenOf(z){return z.frozen>0;}`,'新增 ctrlResist');

/* 引力场拉力：3.2 → 3.2 * ctrlResist */
rep(`        z.inMagnet=Math.max(z.inMagnet,.35);
        z.grp.position.x+=dx/dist*dt*3.2;
        z.grp.position.z+=dz/dist*dt*3.2;`,
`        z.inMagnet=Math.max(z.inMagnet,.35);
        const pull=3.2*ctrlResist(z);   // 体型越大，被拉动的位移越小
        z.grp.position.x+=dx/dist*dt*pull;
        z.grp.position.z+=dz/dist*dt*pull;`,'引力场拉力按体型衰减');

/* 冰冻：技能冰暴 */
rep(`      if(dx*dx+dz*dz<=r*r){z.frozen=Math.max(z.frozen,durF);`,
`      if(dx*dx+dz*dz<=r*r){z.frozen=Math.max(z.frozen,durF*ctrlResist(z));`,'冰暴冻结按体型衰减');

/* 冰冻：电磁命中 */
rep(`        damageZombie(h.z,dmg,'#9ad8ff','electric');h.z.frozen=Math.max(h.z.frozen,.25);`,
`        damageZombie(h.z,dmg,'#9ad8ff','electric');h.z.frozen=Math.max(h.z.frozen,.25*ctrlResist(h.z));`,'电磁冻结按体型衰减');

/* 冰冻：冲击冰封联动 */
rep(`            z.frozen=Math.max(z.frozen,1);`,
`            z.frozen=Math.max(z.frozen,1*ctrlResist(z));`,'冲击冰封冻结按体型衰减');

if(h===orig)throw new Error('没有任何改动');
fs.writeFileSync(HTML,h);
extract();
console.log('DONE 控制衰减组完成，HTML',Buffer.byteLength(h,'utf8'),'字节');
