/* 本轮专项：降速 / 暴击跳字放大与震屏 / 卡点结构核验与难度平衡 */
const fs=require('fs'),vm=require('vm');
const HTML=require('path').join(__dirname,'..','僵尸防线3D_Demo.html');
const h=fs.readFileSync(HTML,'utf8');
const re=/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi;let m,b=[];while((m=re.exec(h)))b.push(m[1]);
const code=b[b.length-1];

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
const exportCode=`;var __X={CFG,G,META,CHAPTERS,GATE_EVERY,numberFX,updateFX,resetGame,startGame,addShake,damageZombie,makeZombie};`;
try{vm.runInContext(code+exportCode,sandbox,{filename:'balance.js'});}
catch(e){console.log('VM_RUN_ERROR:',e.message);console.log((e.stack||'').split('\n').slice(0,12).join('\n'));process.exit(1);}
const X=sandbox.__X;
let pass=0,fail=0;
const ok=(c,n,x)=>{if(c)pass++;else{fail++;console.log('  FAIL:',n,x===undefined?'':JSON.stringify(x));}};
const approx=(a,b,e)=>Math.abs(a-b)<(e||1e-6);

console.log('=== 1. 怪物移速再降 0.72→0.66 ===');
{
  ok(X.CHAPTERS[0].spdM===0.66,'第1关移速基数 0.66',X.CHAPTERS[0].spdM);
  ok(/0\.66\+i\*\.0022\+\(isGate\?\.012:0\)/.test(code),'源码公式 0.66+i*.0022');
  ok(X.CHAPTERS[4].spdM>X.CHAPTERS[3].spdM,'卡点关移速跃升保留',[X.CHAPTERS[3].spdM,X.CHAPTERS[4].spdM]);
  ok(X.CHAPTERS[29].spdM>X.CHAPTERS[0].spdM,'随关卡缓坡上升',[X.CHAPTERS[0].spdM,X.CHAPTERS[29].spdM]);
  ok(X.CHAPTERS[29].spdM<0.75,'末关移速仍 <0.75（整体降速）',X.CHAPTERS[29].spdM);
}

console.log('=== 2. 卡点结构核验（每5关一个）===');
{
  ok(X.GATE_EVERY===5,'卡点间隔常量 =5',X.GATE_EVERY);
  const gates=X.CHAPTERS.filter(c=>c.gate).map((c,i)=>c); // 保留对象
  ok(X.CHAPTERS.filter(c=>c.gate).length===6,'共 6 个卡点',X.CHAPTERS.filter(c=>c.gate).length);
  const gateIdx=X.CHAPTERS.map((c,i)=>c.gate?i+1:0).filter(Boolean);
  ok(JSON.stringify(gateIdx)==='[5,10,15,20,25,30]','卡点在第5/10/15/20/25/30关',gateIdx);
  // 非卡点关不出 gate 标记
  ok(X.CHAPTERS[3].gate===false,'第4关非卡点',X.CHAPTERS[3].gate);
  ok(X.CHAPTERS[4].gate===true,'第5关是卡点',X.CHAPTERS[4].gate);
}

console.log('=== 3. 难度平衡：首卡点削峰 ===');
{
  ok(/tier===0\?\.30:\.55/.test(code),'首卡点跃升 .30、后续 .55 分支存在');
  const hp=l=>X.CHAPTERS[l-1].hpM;
  const r5=hp(5)/hp(4), r10=hp(10)/hp(9);
  ok(r5<1.55,'首卡点血倍 <1.55（削峰后约1.48）',r5);
  ok(r5>r10-0.15&&r5<1.55,'首卡点与次卡点跳变平滑衔接',{r5,r10});
  // 后续卡点频率与峰值仍在
  for(const g of [10,15,20,25,30])ok(hp(g)>hp(g-1),`第${g}关卡点血仍高于前关`,{cur:hp(g),prev:hp(g-1)});
  // 整体曲线单调基底（非卡点关逐级递增）
  ok(hp(6)>hp(1)&&hp(29)>hp(6),'非卡点基底随关卡递增',{c1:hp(1),c6:hp(6),c29:hp(29)});
}

console.log('=== 4. 暴击跳字最强档 / 普通淡化 ===');
{
  ok(/900 \$\{crit\?92:\(emphasis\?76:38\)\}px "Arial Black"/.test(code),'三档字号 普通38/强调76/暴击92');
  ok(/x\.shadowBlur=crit\?34:\(emphasis\?26:4\)/.test(code),'三档发光 普通4/强调26/暴击34');
  ok(/x\.lineWidth=crit\?14:\(emphasis\?12:5\)/.test(code),'三档描边 普通5/强调12/暴击14');
  ok(/Math\.min\(n\.alpha\|\|1,/.test(code),'透明度按 alpha 上限（普通淡化）');
  X.resetGame();X.startGame();X.G.nums.length=0;
  const p={x:0,y:0,z:0,add:function(o){return {x:this.x+o.x,y:this.y+o.y,z:this.z+o.z};}};
  X.numberFX(p,'9999','#fff36e',true,true);  // 暴击档
  const n=X.G.nums[X.G.nums.length-1];
  ok(n&&n.base===5.4&&n.max===1.2&&n.alpha===1,'暴击跳字最强档 base5.4 / 1.2s / alpha1',n&&{b:n.base,m:n.max,a:n.alpha});
  // 普通跳字淡化
  X.numberFX(p,'50','#ffd27a',false);
  const n2=X.G.nums[X.G.nums.length-1];
  ok(n2&&n2.base===1.9&&n2.max===0.6&&n2.alpha===0.72,'普通跳字淡化 base1.9 / 0.6s / alpha.72',n2&&{b:n2.base,m:n2.max,a:n2.alpha});
  // 强调档（大伤害/联动）保持原尺寸
  X.numberFX(p,'999','#fff3b0',true);
  const n3=X.G.nums[X.G.nums.length-1];
  ok(n3&&n3.base===4.4&&n3.alpha===1,'强调档保持 base4.4 / alpha1',n3&&{b:n3.base,a:n3.alpha});
}

console.log('=== 5. 暴击震屏加强 ===');
{
  ok(/G\.time-\(G\.critFx\|\|-99\)>\.16\)/.test(code),'暴击震屏节流 .12→.16');
  ok(/addShake\(\.30\);G\.critFx=G\.time/.test(code),'暴击震屏幅度 .10→.30');
  // 运行时：满暴击触发后 G.shake 被抬升
  X.resetGame();X.startGame();
  X.G.players[X.G.cur].tal={critrate:1,critdmg:1.5,skill:{},shape:{},power:1};
  X.G.shake=0;X.G.time=10;X.G.critFx=-99;
  const z=X.makeZombie('normal');z.hp=1000;z.maxHp=1000;
  X.damageZombie(z,10,'#ffd27a','bullet',X.G.cur);
  ok(X.G.shake>=0.30-1e-6,'满暴击触发震屏 >=0.30',X.G.shake);
  // 节流内连续暴击不再叠加（G.time 未推进）
  X.G.shake=0;X.damageZombie(z,10,'#ffd27a','bullet',X.G.cur);
  ok(X.G.shake===0,'节流期内第二次暴击不重复震屏',X.G.shake);
}

console.log(`\nRESULT: 通过 ${pass} / 失败 ${fail}`);
process.exit(fail?1:0);
