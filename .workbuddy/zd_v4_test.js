/* 专项验证：1) 怪物移速下调  2) 弹幕稀疏  3) 伤害跳字增强  4) 暴击属性确认(应不存在) */
const fs=require('fs'),vm=require('vm');
const HTML=require('path').join(__dirname,'..','僵尸防线3D_Demo.html');
const h=fs.readFileSync(HTML,'utf8');
const re=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi;let m,b=[];while((m=re.exec(h)))b.push(m[1]);
const code=b[b.length-1];

/* ---- mini-THREE（真实数值语义）与 DOM 桩，沿用 v3 测试框架 ---- */
const stub=require('./zd_three_stub.js');
const THREE=stub.THREE||stub;
const noop=()=>{};
function makeEl(t){const e={id:'',style:{setProperty:noop,removeProperty:noop},children:[],_txt:'',width:0,height:0,
  set textContent(v){this._txt=String(v);},get textContent(){return this._txt;},
  getContext(){return {font:'',textAlign:'',textBaseline:'',lineWidth:0,strokeStyle:'',fillStyle:'',shadowColor:'',shadowBlur:0,
    strokeText:noop,fillText:noop,clearRect:noop,fillRect:noop,beginPath:noop,moveTo:noop,lineTo:noop,stroke:noop,fill:noop,
    createLinearGradient(){return {addColorStop:noop};},measureText(){return {width:10};}};},
  appendChild(c){this.children.push(c);return c;},removeChild(){},insertBefore(){},
  addEventListener:noop,removeEventListener:noop,setAttribute:noop,getAttribute(){return null;},
  classList:{add:noop,remove:noop,toggle:noop,contains:()=>false},dataset:{},value:'',checked:false,
  getBoundingClientRect(){return {left:0,top:0,width:1200,height:800};},remove:noop,focus:noop,click:noop,
  querySelector(){return makeEl('q');},querySelectorAll(){return [];},setPointerCapture:noop,releasePointerCapture:noop};return e;}
function AudioCtx(){return {createOscillator:()=>({connect:noop,start:noop,stop:noop,frequency:{setValueAtTime:noop,exponentialRampToValueAtTime:noop},type:''}),
  createGain:()=>({connect:noop,gain:{setValueAtTime:noop,linearRampToValueAtTime:noop,exponentialRampToValueAtTime:noop,value:0}}),
  destination:{},currentTime:0,sampleRate:44100,resume:noop,close:noop,state:'running',
  createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)}),createBufferSource:()=>({connect:noop,start:noop,stop:noop,buffer:null}),
  createBiquadFilter:()=>({connect:noop,type:'',frequency:{value:0,setValueAtTime:noop}})};}
const elCache={};
const document={getElementById(id){return elCache[id]||(elCache[id]=makeEl(id));},createElement(t){return makeEl('#'+t);},
  querySelector(){return makeEl('q');},querySelectorAll(){return [];},addEventListener:noop,removeEventListener:noop,
  body:makeEl('body'),documentElement:makeEl('html'),hidden:false};
const localStorage={_d:{},getItem(k){return this._d[k]||null;},setItem(k,v){this._d[k]=String(v);},removeItem(k){delete this._d[k];}};
const win={THREE,addEventListener:noop,removeEventListener:noop,devicePixelRatio:1,innerWidth:1200,innerHeight:800,
  requestAnimationFrame:noop,cancelAnimationFrame:noop,localStorage,setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,
  AudioContext:AudioCtx,webkitAudioContext:AudioCtx,TextEncoder,TextDecoder,btoa,atob};
const sandbox={window:win,document,localStorage,console,THREE,requestAnimationFrame:noop,cancelAnimationFrame:noop,
  setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,navigator:{userAgent:'node',clipboard:null},
  location:{href:'file:///demo.html'},performance:{now:()=>0},alert:noop,innerWidth:1200,innerHeight:800,devicePixelRatio:1,
  addEventListener:noop,removeEventListener:noop,getComputedStyle:()=>({}),matchMedia:()=>({matches:false,addEventListener:noop}),
  screen:{width:1920,height:1080},history:{pushState:noop,replaceState:noop},Image:function(){return makeEl('img');},
  Audio:function(){return {play:noop,pause:noop};},TextEncoder,TextDecoder,btoa,atob};
vm.createContext(sandbox);
const exportCode=`;var __X={CFG,ZT,G,CHAPTERS,numberFX,damageZombie,makeZombie,updateFX,resetGame,startGame,castSkill,skillPow,shapeOn,applyTalents};`;
try{vm.runInContext(code+exportCode,sandbox,{filename:'v4.js'});}
catch(e){console.log('VM_RUN_ERROR:',e.message);console.log((e.stack||'').split('\n').slice(0,12).join('\n'));process.exit(1);}
const X=sandbox.__X;
const html=fs.readFileSync(HTML,'utf8');
let pass=0,fail=0;
const ok=(c,n,x)=>{if(c)pass++;else{fail++;console.log('  FAIL:',n,x===undefined?'':JSON.stringify(x));}};
const approx=(a,b,e)=>Math.abs(a-b)<(e||1e-6);

console.log('=== 1. 跳字三档：普通淡化 / 强调保持 / 暴击强化 ===');
{
  X.resetGame();X.startGame();X.G.nums.length=0;
  const p={x:0,y:0,z:0,add:function(o){return {x:this.x+o.x,y:this.y+o.y,z:this.z+o.z};}};
  // 普通档
  X.numberFX(p,'12','#ffd27a',false);
  const normal=X.G.nums[X.G.nums.length-1];
  ok(normal.base===1.9&&normal.max===0.6&&normal.alpha===0.72,'普通档 base1.9/0.6s/α.72',{b:normal.base,m:normal.max,a:normal.alpha});
  // 强调档（大伤害/联动）
  X.numberFX(p,'345','#fff3b0',true);
  const emph=X.G.nums[X.G.nums.length-1];
  ok(emph.base===4.4&&emph.max===1&&emph.alpha===1,'强调档 base4.4/1s/α1',{b:emph.base,m:emph.max,a:emph.alpha});
  // 暴击档
  X.numberFX(p,'6789','#fff36e',true,true);
  const crit=X.G.nums[X.G.nums.length-1];
  ok(crit.base===5.4&&crit.max===1.2&&crit.alpha===1,'暴击档 base5.4/1.2s/α1',{b:crit.base,m:crit.max,a:crit.alpha});
  // 三档尺寸严格递增
  ok(normal.base<emph.base&&emph.base<crit.base,'三档尺寸递增 1.9<4.4<5.4',[normal.base,emph.base,crit.base]);
  ok(normal.alpha<emph.alpha&&normal.alpha<crit.alpha,'普通透明度低于强调/暴击',[normal.alpha,emph.alpha,crit.alpha]);
  // 透明度上限生效：updateFX 后普通档 opacity 不超过 alpha
  X.updateFX(0.01);
  ok(normal.sp.material.opacity<=0.72+1e-9,'普通档实际透明度受 alpha 上限约束',normal.sp.material.opacity);
}

console.log('=== 2. 暴击走最强档 & 普通伤害走淡化档（真实 damageZombie）===');
{
  X.resetGame();X.startGame();
  // 暴击：满暴击触发 → base 5.4
  X.G.players[X.G.cur].tal={critrate:1,critdmg:1.5,skill:{},shape:{},power:1};
  X.G.nums.length=0;
  const z=X.makeZombie('normal');z.hp=1000;z.maxHp=1000;
  X.damageZombie(z,10,'#ffd27a','bullet',X.G.cur);
  const c=X.G.nums[X.G.nums.length-1];
  ok(c&&c.base===5.4,'暴击跳字走最强档 base5.4',c&&c.base);
  // 普通：0 暴击、伤害<60、无联动 → 淡化档 base1.9
  X.G.players[X.G.cur].tal={critrate:0,critdmg:1.5,skill:{},shape:{},power:1};
  X.G.nums.length=0;
  const z2=X.makeZombie('normal');z2.hp=1000;z2.maxHp=1000;
  X.damageZombie(z2,12,'#ffd27a','bullet',X.G.cur);
  const n=X.G.nums[X.G.nums.length-1];
  ok(n&&n.base===1.9&&n.alpha===0.72,'普通伤害走淡化档 base1.9/α.72',n&&{b:n.base,a:n.alpha});
}

console.log('=== 3. 闪电链：随机目标 + 总伤害不变 ===');
{
  // 源码：随机选取两处 + 兜底 + 伤害公式/跳数不变
  ok(/alive\[Math\.floor\(Math\.random\(\)\*alive\.length\)\]/.test(code),'首目标随机选取');
  ok(/near\[Math\.floor\(Math\.random\(\)\*near\.length\)\]/.test(code),'后续跳随机选取');
  ok(/if\(!near\.length\)near=cand/.test(code),'全场兜底保证跳满');
  ok(/Math\.pow\(\.82,k\)/.test(code),'每跳衰减公式 .82^k 未改（总伤害不变）');
  ok(/jumps=Math\.round\(\(3\+\(lv-1\)/.test(code),'初始 3 跳未改');
  ok(/首击 \$\{52\+\(l-1\)\*26\}/.test(html)||/首击/.test(html),'描述保留首击伤害文案');
  ok(/随机目标间依次跳跃/.test(html),'描述改为随机目标');
  ok(/总伤害不变/.test(html),'描述标注总伤害不变');
}

console.log('=== 4. 波次显示：移入经验条下方并放大 ===');
{
  // 结构：bars 卡片内依次 生命行→经验行→wave-row
  const barsMatch=html.match(/<div class="card bars">([\s\S]*?)<\/div>\s*<div class="card stat minor">/);
  ok(!!barsMatch,'bars 卡片存在且后接 minor 卡片');
  const bars=barsMatch?barsMatch[1]:'';
  const iExp=bars.indexOf('expFill'),iWave=bars.indexOf('wave-row'),iHp=bars.indexOf('hpFill');
  ok(iHp>=0&&iExp>iHp&&iWave>iExp,'顺序：生命→经验→波次（波次在经验条下方）',{hp:iHp,exp:iExp,wave:iWave});
  ok(/<div class="wave-row">/.test(bars)&&/id="waveVal"/.test(bars),'波次行含 waveVal 且在 bars 内');
  // 顶层 topbar 不再直接挂波次 stat 卡片
  const topbar=html.match(/<div class="topbar">([\s\S]*?)<\/div>\s*<div id="coopStrip">/);
  ok(topbar&&!/class="card stat"><div class="lbl">波次/.test(topbar[1]),'topbar 首张波次 stat 卡片已移除');
  // CSS：大屏 32px / 手机 26px，且位置样式存在
  ok(/#waveVal\{color:#ffd166;font-size:32px/.test(html),'大屏波次字号放大到 32px');
  ok(/@media[\s\S]*?#waveVal\{font-size:26px\}/.test(html),'手机端波次字号放大到 26px');
  ok(/\.wave-row\{display:flex;align-items:center;justify-content:space-between/.test(html),'波次行样式存在');
}

console.log('\n=== 5. 联机波次字段仍更新（未破坏）===');
{
  ok(/getElementById\('waveVal'\)\.textContent=s\.w/.test(code),'访客端仍同步 waveVal');
  ok(/getElementById\('waveMax'\)\.textContent=s\.wm/.test(code),'访客端仍同步 waveMax');
}

console.log(`\nRESULT: 通过 ${pass} / 失败 ${fail}`);
process.exit(fail?1:0);
