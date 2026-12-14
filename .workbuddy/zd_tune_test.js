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
const exportCode=`;var __X={CFG,ZT,G,CHAPTERS,numberFX,damageZombie,makeZombie,updateFX,resetGame,startGame,buildWave};`;
try{vm.runInContext(code+exportCode,sandbox,{filename:'tune.js'});}
catch(e){console.log('VM_RUN_ERROR:',e.message);console.log((e.stack||'').split('\n').slice(0,12).join('\n'));process.exit(1);}
const X=sandbox.__X;
let pass=0,fail=0;
const ok=(c,n,x)=>{if(c)pass++;else{fail++;console.log('  FAIL:',n,x===undefined?'':JSON.stringify(x));}};

console.log('=== 1. 怪物移速下调 ===');
{
  ok(X.CHAPTERS[0].spdM===0.66,'第1关移速基数 0.66',X.CHAPTERS[0].spdM);
  ok(X.CHAPTERS[0].spdM<0.72,'低于上一版 0.72',X.CHAPTERS[0].spdM);
  ok(X.CHAPTERS[4].spdM>X.CHAPTERS[3].spdM,'卡点关移速跃升保留');
  ok(X.CHAPTERS[29].spdM>X.CHAPTERS[0].spdM,'随关卡缓坡上升');
  ok(/0\.66\+i\*\.0022/.test(code),'源码公式已更新为 0.66+i*.0022');
}

console.log('=== 2. 弹幕稀疏 ===');
{
  ok(X.CFG.enemyFireGap===1.15,'射击间隔系数 1.15',X.CFG.enemyFireGap);
  ok(X.CFG.enemyRangedMul===0.85,'远程怪占比系数 0.85',X.CFG.enemyRangedMul);
  ok(/d\.shotCd\*CFG\.enemyFireGap/.test(code),'射击间隔已乘系数');
  ok(/rangedBase\*guard\*tp\.ranged\*CFG\.enemyRangedMul/.test(code),'远程占比已乘系数');
  ok(/1\+Math\.floor\(n\/4\)\)\*guard\*\(tp\.tier===0\?\.55:1\)\*CFG\.enemyRangedMul/.test(code),'远程保底已乘系数');
}

console.log('=== 3. 伤害跳字增强 ===');
{
  ok(/c\.width=192;c\.height=96/.test(code),'画布 128x64→192x96');
  ok(/900 \$\{crit\?92:\(emphasis\?76:38\)\}px "Arial Black"/.test(code),'三档字号 普通38/强调76/暴击92');
  ok(/x\.shadowBlur=crit\?34:\(emphasis\?26:4\)/.test(code),'三档发光 普通4/强调26/暴击34');
  ok(/emphasis=false,crit=false/.test(code)&&/function numberFX\(pos,text,color='#ffd27a',emphasis/.test(code),'numberFX 新增 crit 参数');
  ok(/dmg>=8\|\|acts\.length/.test(code),'显示阈值 15→8');
  ok(/const big=dmg>=60/.test(code)&&/big\?'#fff3b0':color/.test(code),'大伤害亮金色强调');
  ok(/age<\.12/.test(code)&&/\.55\+\.70\*\(age\/\.12\)/.test(code),'弹出回弹动画');
  // 运行时：普通跳字
  X.resetGame();X.startGame();X.G.nums.length=0;
  const p={x:0,y:2,z:0};
  if(!p.add) p.add=function(o){return {x:this.x+o.x,y:this.y+o.y,z:this.z+o.z};};
  X.numberFX(p,'100','#ffd27a',false);
  ok(X.G.nums.length===1,'numberFX 写入一条跳字',X.G.nums.length);
  const n=X.G.nums[0];
  ok(n.base===1.9&&n.max===0.6&&n.alpha===0.72,'普通跳字淡化 base1.9 / 0.6s / alpha.72',{base:n.base,max:n.max,alpha:n.alpha});
  X.numberFX(p,'9999','#fff3b0',true);
  const n2=X.G.nums[X.G.nums.length-1];
  ok(n2.base===4.4&&n2.max===1,'强调跳字 base4.4 / 1.0s',{base:n2.base,max:n2.max});
  // 弹出动画：0.06s 时应放大到 base*0.9
  const before=n.sp.scale.x;X.updateFX(0.06);
  ok(n.sp.scale.x>before*1.2,'弹入阶段放大',{before,after:n.sp.scale.x});
}

console.log('=== 4. 暴击属性（已按需求 A 新增，详见 zd_crit_test.js）===');
{
  ok(/critrate/.test(code)&&/critdmg/.test(code),'代码含暴击率/暴击伤害字段');
  ok(/暴击率/.test(code)&&/暴击伤害/.test(code),'设定/UI 含暴击文案');
}

console.log('\n通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
