/* 补丁组3：需求5 —— 天赋树优化
   重要节点（技能数值/形态/终极）放末端；属性节点全部变成"路过节点"（成为重要节点的前置）
   保持全部节点 id 与数量不变（旧存档兼容），仅调整半径层级与前置关系 */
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

/* 新增"路过层"半径：属性点位于起点与重要节点之间 */
rep(`const TALENT_RINGS={hub:95,start:155,inner:250,outer:340,far:470};`,
`const TALENT_RINGS={hub:95,start:155,pass:205,inner:250,outer:340,far:470};`,'新增 pass 路过层半径');

/* 技能数值节点：移出到 outer 末端层，前置改为属性星链 A 的末端（属性作为路过点） */
rep(`  // 初级：技能数值强化（保留 Icon）
  mk('n_'+sid,'num',def.num.name,def.num.icon,d.color,0,TALENT_RINGS.inner,2,[sid],def.num.desc);`,
`  // 技能数值强化（重要节点）：置于 outer 末端层，需先走完一条属性星链（属性作为路过点）
  mk('n_'+sid,'num',def.num.name,def.num.icon,d.color,0,TALENT_RINGS.outer,2,['p_'+sid+'_0_2'],def.num.desc);`,'数值节点移到末端+属性前置');

/* 形态 A：前置由技能起点改为中枢外属性点 a_（属性作为路过点） */
rep(`  mk('f_'+sid,'shape',def.shape.name,def.shape.icon,'#c896ff',-13,TALENT_RINGS.outer,1,[sid],def.shape.desc);`,
`  mk('f_'+sid,'shape',def.shape.name,def.shape.icon,'#c896ff',-13,TALENT_RINGS.outer,1,['a_'+sid],def.shape.desc);`,'形态A前置改为属性点');

/* 形态 B：前置由技能起点改为属性星链 B 的末端 */
rep(`  mk('f2_'+sid,'shapeB',bb.s,bb.si,'#5ee0be',13,TALENT_RINGS.outer,1,[sid],`,
`  mk('f2_'+sid,'shapeB',bb.s,bb.si,'#5ee0be',13,TALENT_RINGS.outer,1,['p_'+sid+'_1_2'],`,'形态B前置改为属性星链');

/* 主属性点 a_：从 outer 移到 pass 路过层，仍挂在技能起点下 */
rep(`  // 外环主属性小点：沿用旧 id，兼容既有存档
  const am=def.attr;
  mk('a_'+sid,'attr',am.name,'','#5ad2e1',0,TALENT_RINGS.outer,2,[sid],am.desc,
     {minor:true,key:am.key,per:am.per});`,
`  // 主属性小点（路过节点）：置于起点与重要节点之间的 pass 层，是形态 A 的前置
  const am=def.attr;
  mk('a_'+sid,'attr',am.name,'','#5ad2e1',0,TALENT_RINGS.pass,2,[sid],am.desc,
     {minor:true,key:am.key,per:am.per});`,'主属性点移到路过层');

/* 说明文案同步 */
rep(`x:0,y:0,max:0,need:[],desc:'环形天赋树以九个技能为起点。小圆点是属性节点（无图标），带图标的节点改变技能效果；点击节点投入天赋点，拖动空白处平移，滚轮缩放。'`,
`x:0,y:0,max:0,need:[],desc:'环形天赋树以九个技能为起点。小圆点是属性节点（无图标），作为通往重要节点的路过点；带图标的技能数值 / 形态 / 终极节点位于树的末端。点击节点投入天赋点，拖动空白处平移，滚轮缩放。'`,'天赋核心说明文案');

rep(`    \`可用天赋点 <b style="color:#c8b6ff;font-size:18px">\${META.points}</b> · 拖动平移 · 滚轮缩放 · 点击节点加点 · 形态节点带来质变\``,
`    \`可用天赋点 <b style="color:#c8b6ff;font-size:18px">\${META.points}</b> · 属性小点为路过节点 · 数值/形态/终极在末端 · 拖动平移 · 滚轮缩放\``,'天赋树副标题文案');

if(h===orig)throw new Error('没有任何改动');
fs.writeFileSync(HTML,h);
extract();
console.log('DONE 天赋树组完成，HTML',Buffer.byteLength(h,'utf8'),'字节');
