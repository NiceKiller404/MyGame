/* 补丁组：天赋界面优化（需求1）
   目标：①连线不重叠——每个技能扇区的三条前置链各走固定角度轨道，半径单调递增，
        形成互不交叉的径向直线；中枢属性点角度对齐技能起点，减少中心连线发散。
        ②缩小大节点 Icon 字号，缓解拥挤。
   保持全部节点 id / 数量 / 前置关系不变（旧存档兼容），仅调整角度位置。 */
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

/* 1) 中枢属性点角度对齐技能起点：core→hub→start 形成同一条径向线，中心连线由 17 条视觉减为 9 条 */
rep(`  const a=ATTR_POOL[i%ATTR_POOL.length],p=talentPolar(TALENT_RINGS.hub,i*45);`,
`  const a=ATTR_POOL[i%ATTR_POOL.length],p=talentPolar(TALENT_RINGS.hub,-90+i*(360/SKILL_IDS.length));`,
'hub角度对齐起点');

/* 2) 数值链 n_sid 与属性链 A 同轨（-13°），消除末段与形态链的交叉 */
rep(`  mk('n_'+sid,'num',def.num.name,def.num.icon,d.color,0,TALENT_RINGS.outer,2,['p_'+sid+'_0_2'],def.num.desc);`,
`  mk('n_'+sid,'num',def.num.name,def.num.icon,d.color,-13,TALENT_RINGS.outer,2,['p_'+sid+'_0_2'],def.num.desc);`,
'数值节点轨道-13');

/* 3) 属性星链角度固定为 ±13°（原 ±11°），与末端节点同轨 */
rep(`  [-11,11].forEach((side,si)=>{`,
`  [-13,13].forEach((side,si)=>{`,'属性星链轨道±13');

/* 4) 形态A / 终极A 走 0° 轨道（与 a_sid 同轨），形成径向直线 */
rep(`  mk('f_'+sid,'shape',def.shape.name,def.shape.icon,'#c896ff',-13,TALENT_RINGS.outer,1,['a_'+sid],def.shape.desc);`,
`  mk('f_'+sid,'shape',def.shape.name,def.shape.icon,'#c896ff',0,TALENT_RINGS.outer,1,['a_'+sid],def.shape.desc);`,
'形态A轨道0');

rep(`  mk('u_'+sid,'ultimate',def.ult.name,def.ult.icon,'#ff9b42',-12,TALENT_RINGS.far,1,['f_'+sid],def.ult.desc);`,
`  mk('u_'+sid,'ultimate',def.ult.name,def.ult.icon,'#ff9b42',0,TALENT_RINGS.far,1,['f_'+sid],def.ult.desc);`,
'终极A轨道0');

/* 5) 终极B 走 +13° 轨道（与 f2 同轨） */
rep(`  mk('u2_'+sid,'ultimateB',bb.u,bb.ui,'#ffc45c',12,TALENT_RINGS.far,1,['f2_'+sid],`,
`  mk('u2_'+sid,'ultimateB',bb.u,bb.ui,'#ffc45c',13,TALENT_RINGS.far,1,['f2_'+sid],`,
'终极B轨道+13');

/* 6) 缩小大节点 Icon 字号 */
rep(`.tnode .ic{font-size:23px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6))}`,
    `.tnode .ic{font-size:19px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,.6))}`,
'普通节点Icon缩至19px');
rep(`.tnode.start .ic{font-size:27px}`,
    `.tnode.start .ic{font-size:21px}`,
'起点Icon缩至21px');

/* 7) 说明文案同步：标注"三链径向不交叉" */
rep(`x:0,y:0,max:0,need:[],desc:'环形天赋树以九个技能为起点。小圆点是属性节点（无图标），作为通往重要节点的路过点；带图标的技能数值 / 形态 / 终极节点位于树的末端。点击节点投入天赋点，拖动空白处平移，滚轮缩放。'`,
`x:0,y:0,max:0,need:[],desc:'环形天赋树以九个技能为起点。每个技能分三条径向轨道：属性星链（数值）、主属性→形态A→终极A、B分支→终极B，各自独立不交叉。小圆点为路过属性节点，带图标的重要节点位于末端。点击加点，拖动平移，滚轮缩放。'`,
'核心说明文案');

rep(`    \`可用天赋点 <b style="color:#c8b6ff;font-size:18px">\${META.points}</b> · 属性小点为路过节点 · 数值/形态/终极在末端 · 拖动平移 · 滚轮缩放\``,
`    \`可用天赋点 <b style="color:#c8b6ff;font-size:18px">\${META.points}</b> · 三链径向不交叉 · 属性小点为路过节点 · 重要节点在末端 · 拖动平移 · 滚轮缩放\``,
'副标题文案');

if(h===orig)throw new Error('没有任何改动');
fs.writeFileSync(HTML,h);
extract();
console.log('DONE 天赋界面优化完成，HTML',Buffer.byteLength(h,'utf8'),'字节');
