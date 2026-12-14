/* 补丁 balance（本轮三项）：
   1) 降低怪物移速：spdM 基数 0.72 → 0.66（缓坡/卡点跃升保留）
   2) 暴击跳字放大 + 震屏加强：
      - numberFX emphasis 字号 62→76、base 3.3→4.4、发光 18→26、描边 10→12
      - 暴击震屏 addShake(.10)→(.30)，节流 .12→.16（更明显但避免连暴击眩晕）
   3) 难度平衡：削平首卡点（第5关）异常尖峰
      - 首卡点 hp 跃升 .55 → .30（首卡点血倍由 1.72 降到约 1.47，与后续卡点 1.42~1.24 衔接）
      - 卡点结构/频率/波次/首领/掉落均不变
   注意：模板字面量中的 ${ 需写成 \${ 以避免被本脚本插值。 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');const orig=h;
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}

/* ============ 1. 降低怪物移速 0.72 → 0.66 ============ */
rep(`  const spdM=+(0.72+i*.0022+(isGate?.012:0)).toFixed(3);  // 怪物移速整体下调约 28%（缓坡/卡点跃升保留）`,
    `  const spdM=+(0.66+i*.0022+(isGate?.012:0)).toFixed(3);  // 怪物移速整体下调约 34%（缓坡/卡点跃升保留）`,
    '移速基数 0.72→0.66');

/* ============ 3. 难度平衡：削平首卡点异常尖峰 ============ */
rep(`  const earlyRelief=i<GATE_EVERY-1?(0.30-i*.055):0;
  const hpM=+(1+i*.055+(isGate?.55:0)-earlyRelief).toFixed(2);`,
    `  const earlyRelief=i<GATE_EVERY-1?(0.30-i*.055):0;
  // 首卡点（第5关）跃升由 .55 削至 .30：前4关递减降血压低了基数，若不削峰首卡点血倍达 1.72，
  // 远高于后续卡点（1.42~1.24）。削峰后约 1.47，与锯齿曲线衔接更平滑；卡点频率/首领/波次不变。
  const hpM=+(1+i*.055+(isGate?(tier===0?.30:.55):0)-earlyRelief).toFixed(2);`,
    '首卡点削峰 .55→.30');

/* ============ 2a. 暴击跳字放大 ============ */
rep(`  x.font=\`900 \${emphasis?62:50}px "Arial Black",sans-serif\`;x.textAlign='center';x.textBaseline='middle';
  x.shadowColor=color;x.shadowBlur=emphasis?18:10;
  x.lineWidth=emphasis?10:8;x.strokeStyle='rgba(0,0,0,.85)';x.strokeText(text,96,48);`,
    `  x.font=\`900 \${emphasis?76:50}px "Arial Black",sans-serif\`;x.textAlign='center';x.textBaseline='middle';
  x.shadowColor=color;x.shadowBlur=emphasis?26:10;
  x.lineWidth=emphasis?12:8;x.strokeStyle='rgba(0,0,0,.85)';x.strokeText(text,96,48);`,
    '暴击跳字 字号/发光/描边');

rep(`  const bs=emphasis?3.3:2.6;`,
    `  const bs=emphasis?4.4:2.6;`,
    '暴击跳字精灵 base 3.3→4.4');

/* ============ 2b. 暴击震屏加强 ============ */
rep(`    if(G.time-(G.critFx||-99)>.12){addShake(.10);G.critFx=G.time;}`,
    `    if(G.time-(G.critFx||-99)>.16){addShake(.30);G.critFx=G.time;}`,
    '暴击震屏 .10→.30，节流 .12→.16');

fs.writeFileSync(HTML,h);
console.log('\n写入完成 HTML 字节:',Buffer.byteLength(h),'（原',Buffer.byteLength(orig),'）');
fs.writeFileSync('C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/zd_game.js',
  (h.match(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)||[]).map(m=>m.replace(/^<script[^>]*>|<\/script>$/g,'')).pop());
console.log('zd_game.js 已同步');
