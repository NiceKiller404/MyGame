/* 补丁组：需求2 —— 怪物体型差距拉大
   目标：小型怪更小、重型怪更大、精英/Boss 显著压迫，极差从 4.5 倍拉到约 8.4 倍。
   配套修复：血条/光环原先重复乘 d.scale（子节点已继承 grp.scale），
   拉大后会导致血条飞出视野、地面环铺满战场——改回局部坐标。 */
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

/* ===== 1. ZT 体型分层（逐行精确匹配，避免重复数值误替换）===== */
const S={
  // 小型 / 高速怪：更小巧灵活
  '  spawn:  { hp:18,   speed:4, dmg:4,  exp:5,   color:0x8fd0b8, scale:0.60, name:\'分裂体\' },':0.45,
  '  crawler:{ hp:28,  speed:4.2, dmg:6,  exp:9,  color:0x8a9b58, scale:.68, name:\'爬行僵尸\',':0.52,
  '  fast:   { hp:20,   speed:4.8, dmg:5,  exp:8,   color:0xb6d36b, scale:0.82, name:\'疾行僵尸\' },':0.62,
  '  stalker:{ hp:105, speed:5.2, dmg:16, exp:24, color:0x4f536e, scale:.88, name:\'潜行猎手\',':0.66,
  '  spitter:{ hp:130,  speed:3.3, dmg:0,  exp:20,  color:0x62c9a8, scale:0.92, name:\'腐蚀喷吐者\',':0.70,
  '  bone:{ hp:75,   speed:2.4, dmg:11, exp:16, color:0xd7d0ae, scale:.95, name:\'骸骨僵尸\',':0.78,
  '  ghoul:{ hp:90,   speed:3.6, dmg:14, exp:20, color:0xb65f6d, scale:.98, name:\'食尸鬼\',':0.85,
  '  normal: { hp:40,   speed:2, dmg:8,  exp:10,  color:0x7fae63, scale:1.00, name:\'普通僵尸\' },':0.95,
  // 中型怪
  '  soldier:{ hp:120, speed:1.85, dmg:15, exp:20, color:0x5d7482, scale:1.10, name:\'感染士兵\',':1.15,
  '  bomber: { hp:50,   speed:3.8, dmg:0,  exp:18,  color:0xe08b3a, scale:1.10, name:\'自爆僵尸\',':1.05,
  '  splitter:{hp:90,  speed:1.9, dmg:9,  exp:22,  color:0x5fa89b, scale:1.15, name:\'分裂僵尸\',':1.10,
  '  sniper: { hp:210,  speed:1.4, dmg:0,  exp:34,  color:0x8a6fd0, scale:1.18, name:\'暗影狙击手\',':1.20,
  '  frost:{ hp:180,  speed:1.2, dmg:18, exp:28, color:0x7bb3c9, scale:1.20, name:\'冻土僵尸\',':1.25,
  '  berserker:{ hp:210, speed:2.6, dmg:26, exp:32, color:0xb84e3c, scale:1.28, name:\'暴虐僵尸\',':1.35,
  // 大型 / 重装怪：明显壮硕
  '  brute:{ hp:160,  speed:0.95, dmg:22, exp:26, color:0x9a664e, scale:1.35, name:\'蛮力僵尸\',':1.55,
  '  husk:{ hp:340,  speed:0.8, dmg:30, exp:42, color:0x8b7358, scale:1.48, name:\'荒芜尸壳\',':1.70,
  '  tank:   { hp:200,  speed:0.7, dmg:20, exp:30,  color:0x63757e, scale:1.55, name:\'装甲僵尸\' },':1.85,
  '  bloated:{ hp:280, speed:0.55, dmg:26, exp:36, color:0x879553, scale:1.62, name:\'臃肿僵尸\',':2.00,
  // 精英：压迫感强于重装
  '  elite3:{ hp:700,  speed:2.8, dmg:0,  exp:160, color:0xff6a2a, scale:1.45, name:\'熔火自爆者\', elite:true,':1.95,
  '  elite5:{ hp:1000, speed:3.4, dmg:44, exp:180, color:0xffd166, scale:1.55, name:\'狂血撕裂者\', elite:true,':2.05,
  '  elite2:{ hp:1050, speed:0.85, dmg:30, exp:170, color:0x8fd07a, scale:1.60, name:\'腐囊母体\', elite:true,':2.10,
  '  elite4:{ hp:1150, speed:1.25, dmg:0,  exp:190, color:0x9fe8ff, scale:1.65, name:\'霜弹术士\', elite:true,':2.15,
  '  elite7:{ hp:1300, speed:1.1, dmg:38, exp:210, color:0x7ee0c0, scale:1.65, name:\'腐化医官\', elite:true,':2.15,
  '  elite1:{ hp:1300, speed:1, dmg:42, exp:180, color:0xff8a5c, scale:1.70, name:\'铁幕督军\', elite:true,':2.20,
  '  elite8:{ hp:1400, speed:1, dmg:40, exp:230, color:0x8ab4ff, scale:1.70, name:\'磁暴装甲\', elite:true,':2.20,
  '  elite9:{ hp:1250, speed:1, dmg:0,  exp:240, color:0xd0a0ff, scale:1.70, name:\'蚀骨狙击手\', elite:true,':2.20,
  '  elite6:{ hp:1600, speed:0.8, dmg:36, exp:220, color:0xb6e36b, scale:1.75, name:\'蜂巢母虫\', elite:true,':2.30,
  '  elite10:{hp:1450, speed:1.3, dmg:48, exp:250, color:0xff9bd0, scale:1.75, name:\'哀嚎亡魂\', elite:true,':2.35,
  // Boss：巨型压迫
  '  boss2:{ hp:5200, speed:1.1, dmg:0, exp:420, color:0x6fd8ff, scale:2.20, name:\'霜寒女妖\', boss:true,':3.00,
  '  boss3:{ hp:5800, speed:5, dmg:85, exp:450, color:0xffc23a, scale:2.20, name:\'雷影疾王\', boss:true,':3.00,
  '  boss5:{ hp:5600, speed:0.85, dmg:0, exp:520, color:0xb07fff, scale:2.30, name:\'暗影狙神\', boss:true,':3.20,
  '  boss4:{ hp:6800, speed:0.6, dmg:70, exp:480, color:0x6fd88f, scale:2.35, name:\'腐化母巢\', boss:true,':3.30,
  '  boss1:{ hp:6000, speed:0.55, dmg:110, exp:400, color:0x9b3b57, scale:2.50, name:\'熔骸巨兽\', boss:true,':3.50,
  '  boss6:{ hp:9500, speed:0.9, dmg:140, exp:900, color:0xff5b3b, scale:2.70, name:\'终焉尸王\', boss:true,':3.80,
};
for(const [line,val] of Object.entries(S)){
  const scaleM=line.match(/scale:([0-9.]+)/);
  const newLine=line.replace(/scale:([0-9.]+)/,'scale:'+val);
  rep(line,newLine,'体型 '+scaleM[1]+'→'+val);
}

/* ===== 2. 修复血条/光环重复乘 scale（子节点已继承 grp.scale）===== */
rep(`    eliteRing=new THREE.Mesh(new THREE.TorusGeometry(.55*d.scale,.06*d.scale,6,16),`,
    `    eliteRing=new THREE.Mesh(new THREE.TorusGeometry(.55,.06,6,16),`,'精英光环半径改局部坐标');
rep(`    eliteRing.rotation.x=Math.PI/2;eliteRing.position.y=2.75*d.scale;grp.add(eliteRing);`,
    `    eliteRing.rotation.x=Math.PI/2;eliteRing.position.y=2.75;grp.add(eliteRing);`,'精英光环高度改局部坐标');
rep(`    const rr=(d.boss?1.25:.85)*d.scale;`,
    `    const rr=(d.boss?1.25:.85);`,'地面威胁环半径改局部坐标');
rep(`  const hpG=new THREE.Group();hpG.position.y=2.55*d.scale;`,
    `  const hpG=new THREE.Group();hpG.position.y=2.55;`,'血条高度改局部坐标');

if(h===orig)throw new Error('没有任何改动');
fs.writeFileSync(HTML,h);
extract();
console.log('DONE 体型分层完成，HTML',Buffer.byteLength(h,'utf8'),'字节');
