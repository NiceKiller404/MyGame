/* 补丁：
   A. 修复「场上仅剩一只驻足远程怪时普通攻击停火」：
      远程怪驻足线 stopZ=-30~-36，距炮台(z=2)为32~38，超出索敌射程34，
      nearestZombie 返回 null → 炮台不开火。新增 acquireRange=44 覆盖到出生点(-40)，
      索敌与子弹寿命同时改用该射程，保证锁得到也打得到。
   B. 降低远程弹幕密度、增加躲避容错：
      命中半径 2.0→1.35、连发扇形角 .16→.28（拉开弹道间隙）、
      连发数 3→2 / 4→3、射击间隔与预警时间普遍拉长、
      远程怪占比上限 .46→.34 且各档下调。 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');const orig=h;
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}

/* ================= A. 修复停火 ================= */
rep(`bulletDamage: 18, fireInterval: 0.25, bulletSpeed: 26, bulletRange: 34, bulletSplash: 1.6,`,
    `bulletDamage: 18, fireInterval: 0.25, bulletSpeed: 26, bulletRange: 34, acquireRange: 44, bulletSplash: 1.6,`,
    '新增 acquireRange=44');
rep(`life:CFG.bulletRange/speed,pierce,hitSet`,
    `life:CFG.acquireRange/speed,pierce,hitSet`,'子弹寿命覆盖全场');
rep(`  if(!target)target=nearestZombie(origin,CFG.bulletRange);`,
    `  if(!target)target=nearestZombie(origin,CFG.acquireRange);`,'炮台索敌改用 acquireRange');

/* ================= B. 弹幕容错 ================= */
// 命中判定半径收窄
rep(`if(dx*dx+dz*dz<2.0*2.0){`,`if(dx*dx+dz*dz<1.35*1.35){`,'敌方弹丸命中半径 2.0→1.35');
// 连发扇形角拉大，弹道之间留出可穿越间隙
rep(`const ang=(k-(burst-1)/2)*.16;`,`const ang=(k-(burst-1)/2)*.28;`,'连发扇形角 .16→.28');
// 默认预警时间拉长
rep(`z.aimT=d.aimT||0.9;showAimLine(z);`,`z.aimT=d.aimT||1.15;showAimLine(z);`,'默认预警 0.9→1.15s');
rep(`life:d.aimT||.9,max:d.aimT||.9`,`life:d.aimT||1.15,max:d.aimT||1.15`,'预警线存活同步拉长');

// 各远程怪：拉长射击间隔、降弹速、延长预警、减少连发
rep(`ranged:true, stopZ:-30, shotCd:1.2, shotDmg:30, projSpeed:11, projColor:0x9fe8ff, projSize:.44, burst:3, firstDelay:.4,`,
    `ranged:true, stopZ:-30, shotCd:2.0, shotDmg:30, projSpeed:10, projColor:0x9fe8ff, projSize:.44, burst:2, aimT:1.15, firstDelay:.4,`,
    'boss2 霜寒女妖 三连→双连/间隔拉长');
rep(`trait:'冰弹三连 · 密集压制', desc:'远程连发三枚高伤冰蓝弹，弹幕更密，横移为主要规避手段。'`,
    `trait:'冰弹双连 · 间隔压制', desc:'远程连发两枚高伤冰蓝弹，弹道间留有可穿越的空隙，横移即可规避。'`,
    'boss2 文案同步');
rep(`ranged:true, stopZ:-35, shotCd:1.8, shotDmg:130, projSpeed:19, projColor:0xd0a0ff, projSize:.64, aimT:1.3, firstDelay:.6,`,
    `ranged:true, stopZ:-35, shotCd:2.4, shotDmg:130, projSpeed:17, projColor:0xd0a0ff, projSize:.64, aimT:1.6, firstDelay:.6,`,
    'boss5 暗影狙神 预警/间隔拉长');
rep(`ranged:true, stopZ:-32, shotCd:2.8, shotDmg:16, projSpeed:10, projColor:0xa6ff5c, projSize:.34, firstDelay:.35 },`,
    `ranged:true, stopZ:-32, shotCd:3.6, shotDmg:16, projSpeed:9, projColor:0xa6ff5c, projSize:.34, firstDelay:.35 },`,
    'shooter 吐酸僵尸 间隔拉长/降速');
rep(`ranged:true, stopZ:-30, shotCd:2.2, shotDmg:10, projSpeed:12, projColor:0x7dffb0, projSize:.26, firstDelay:.25 },`,
    `ranged:true, stopZ:-30, shotCd:3.0, shotDmg:10, projSpeed:10, projColor:0x7dffb0, projSize:.26, firstDelay:.25 },`,
    'spitter 腐蚀喷吐者 间隔拉长/降速');
rep(`ranged:true, stopZ:-34, shotCd:3.4, shotDmg:32, projSpeed:15, projColor:0xd0a0ff, projSize:.42, aimT:1.0, firstDelay:.5 },`,
    `ranged:true, stopZ:-34, shotCd:4.0, shotDmg:32, projSpeed:13, projColor:0xd0a0ff, projSize:.42, aimT:1.4, firstDelay:.5 },`,
    'sniper 暗影狙击手 预警拉长');
rep(`ranged:true, stopZ:-29, shotCd:1.5, shotDmg:26, projSpeed:10, projColor:0x9fe8ff, projSize:.38, burst:4, aimT:.8, firstDelay:.3,`,
    `ranged:true, stopZ:-29, shotCd:2.3, shotDmg:26, projSpeed:9, projColor:0x9fe8ff, projSize:.38, burst:3, aimT:1.15, firstDelay:.3,`,
    'elite4 霜弹术士 四连→三连/预警拉长');
rep(`trait:'四连发冰弹', desc:'一次喷出四枚扇形冰弹，弹速慢但覆盖更宽、伤害更高。'`,
    `trait:'三连发冰弹', desc:'一次喷出三枚扇形冰弹，弹道间留有空隙，弹速慢但单点伤害更高。'`,
    'elite4 文案同步');
rep(`ranged:true, stopZ:-36, shotCd:2.4, shotDmg:112, projSpeed:17, projColor:0xd0a0ff, projSize:.54, aimT:1.4, firstDelay:.6,`,
    `ranged:true, stopZ:-36, shotCd:3.0, shotDmg:112, projSpeed:15, projColor:0xd0a0ff, projSize:.54, aimT:1.7, firstDelay:.6,`,
    'elite9 蚀骨狙击手 预警拉长');

// 远程怪占比下调
rep(`const rangedBase=n===1?0:(n>=8?.34:n>=6?.30:n>=4?.26:n>=2?.22:.18);`,
    `const rangedBase=n===1?0:(n>=8?.26:n>=6?.23:n>=4?.20:n>=2?.16:.12);`,
    '远程占比各档下调');
rep(`const rangedRate=Math.min(.46,rangedBase*guard*tp.ranged);`,
    `const rangedRate=Math.min(.34,rangedBase*guard*tp.ranged);`,
    '远程占比上限 .46→.34');
rep(`const rangedMin=n===1?0:Math.min(count,Math.round((2+Math.floor(n/3))*guard*(tp.tier===0?.55:1)));`,
    `const rangedMin=n===1?0:Math.min(count,Math.round((1+Math.floor(n/4))*guard*(tp.tier===0?.55:1)));`,
    '远程保底数量下调');

if(h===orig)throw new Error('没有任何改动');
fs.writeFileSync(HTML,h);
const re=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi;let m,b=[];
while((m=re.exec(h)))b.push(m[1]);
fs.writeFileSync('C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/zd_game.js',b[2]);
console.log('DONE 停火修复+弹幕容错，HTML',Buffer.byteLength(h,'utf8'),'字节');
