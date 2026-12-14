/* 补丁：新增第10技能后扇区从40°收窄到36°，原±13°轨道导致相邻技能末端节点
   距离59.8px < 节点直径62px。收窄为±11°：同技能轨道间距65px、相邻技能间隙83px。 */
const fs=require('fs');
const HTML='C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/僵尸防线3D_Demo.html';
let h=fs.readFileSync(HTML,'utf8');const orig=h;
function rep(oldS,newS,tag){
  const n=h.split(oldS).length-1;
  if(n!==1)throw new Error('['+tag+'] 锚点数量='+n+'（应为1）');
  h=h.replace(oldS,newS);console.log('OK',tag);
}
rep(`  [-13,13].forEach((side,si)=>{`,
    `  [-11,11].forEach((side,si)=>{`,'属性星链轨道±11');
rep(`d.color,-13,TALENT_RINGS.outer,2,['p_'+sid+'_0_2']`,
    `d.color,-11,TALENT_RINGS.outer,2,['p_'+sid+'_0_2']`,'数值节点轨道-11');
rep(`'#5ee0be',13,TALENT_RINGS.outer,1,['p_'+sid+'_1_2']`,
    `'#5ee0be',11,TALENT_RINGS.outer,1,['p_'+sid+'_1_2']`,'形态B轨道+11');
rep(`'#ffc45c',13,TALENT_RINGS.far,1,['f2_'+sid]`,
    `'#ffc45c',11,TALENT_RINGS.far,1,['f2_'+sid]`,'终极B轨道+11');
if(h===orig)throw new Error('没有任何改动');
fs.writeFileSync(HTML,h);
const re=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi;let m,b=[];
while((m=re.exec(h)))b.push(m[1]);
fs.writeFileSync('C:/Users/Administrator/WorkBuddy/2026-12-08-16-05-08/.workbuddy/zd_game.js',b[2]);
console.log('DONE 第10技能天赋布局修复，HTML',Buffer.byteLength(h,'utf8'),'字节');
