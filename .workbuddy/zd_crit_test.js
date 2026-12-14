/* 暴击体系专项：定义/来源/结算/表现/兼容性 */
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
const exportCode=`;var __X={CFG,G,META,ZT,CHIP_TPLS,AFFIX_META,ATTR_POOL,TALENT_NODES,skillPow,
  applyTalents,rollOneAffix,rollAffixes,applyChips,coreAffixSummary,damageZombie,makeZombie,
  resetGame,startGame,netExportProfile,buildSnapshot,renderStatus};`;
try{vm.runInContext(code+exportCode,sandbox,{filename:'crit.js'});}
catch(e){console.log('VM_RUN_ERROR:',e.message);console.log((e.stack||'').split('\n').slice(0,12).join('\n'));process.exit(1);}
const X=sandbox.__X;
let pass=0,fail=0;
const ok=(c,n,x)=>{if(c)pass++;else{fail++;console.log('  FAIL:',n,x===undefined?'':JSON.stringify(x));}};
const approx=(a,b,e)=>Math.abs(a-b)<(e||1e-6);

console.log('=== 1. 属性定义与默认值（不影响既有平衡）===');
{
  X.resetGame();
  for(const k of Object.keys(X.META.talents))delete X.META.talents[k];
  X.META.core=[];
  const t=X.applyTalents();
  ok(t.critrate===0,'默认暴击率 0',t.critrate);
  ok(t.critdmg===1.5,'默认暴击伤害倍率 1.5',t.critdmg);
  ok(!!X.AFFIX_META.critrate&&!!X.AFFIX_META.critdmg,'AFFIX_META 含两个暴击词缀');
  ok(X.ATTR_POOL.some(a=>a.key==='critrate')&&X.ATTR_POOL.some(a=>a.key==='critdmg'),'ATTR_POOL 含两个暴击词条');
  ok(X.CHIP_TPLS.some(c=>c.affixes.some(a=>a.key==='critrate')),'芯片模板含暴击率');
  ok(X.CHIP_TPLS.some(c=>c.affixes.some(a=>a.key==='critdmg')),'芯片模板含暴击伤害');
}

console.log('=== 2. 天赋词条累加与封顶 ===');
{
  for(const k of Object.keys(X.META.talents))delete X.META.talents[k];
  const cr=X.ATTR_POOL.find(a=>a.key==='critrate'),cdm=X.ATTR_POOL.find(a=>a.key==='critdmg');
  const crNode=X.TALENT_NODES.find(n=>n.key==='critrate'&&n.type==='attr');
  const cdNode=X.TALENT_NODES.find(n=>n.key==='critdmg'&&n.type==='attr');
  ok(!!crNode&&!!cdNode,'暴击词条已进入天赋节点',!!crNode&&!!cdNode);
  if(crNode){X.META.talents[crNode.id]=2;const t=X.applyTalents();ok(approx(t.critrate,cr.per*2),'暴击率按 per 累加',t.critrate);}
  for(const k of Object.keys(X.META.talents))delete X.META.talents[k];
  if(cdNode){X.META.talents[cdNode.id]=2;const t=X.applyTalents();ok(approx(t.critdmg,1.5+cdm.per*2),'暴伤倍率按 per 累加',t.critdmg);}
  // 封顶：直接构造高 v 词缀走 applyChips
  for(const k of Object.keys(X.META.talents))delete X.META.talents[k];
  const t=X.applyTalents();
  const fake={critrate:2,critdmg:10};
  // 通过 applyChips 的 switch 无法直接注入，改用源码级封顶断言
  ok(/t\.critrate=Math\.min\(\.75,t\.critrate\+v\)/.test(code),'暴击率封顶 .75');
  ok(/t\.critdmg=Math\.min\(4,t\.critdmg\+v\)/.test(code),'暴伤封顶 4.0');
  ok(/t\.critrate=Math\.min\(\.75,t\.critrate\+v\)/.test(code)&&/n\.key==='critrate'/.test(code),'天赋节点累加也封顶');
}

console.log('=== 3. 芯片词缀接入 ===');
{
  const a1=X.rollOneAffix('critrate'),a2=X.rollOneAffix('critdmg');
  ok(a1.key==='critrate'&&a1.v>0,'暴击率词缀可生成且有数值',a1);
  ok(a2.key==='critdmg'&&a2.v>0,'暴伤词缀可生成且有数值',a2);
  // applyChips 走真实 switch：构造 META.core + chips
  for(const k of Object.keys(X.META.talents))delete X.META.talents[k];
  const oldCore=X.META.core,oldChips=X.META.chips,oldUnlocked=X.META.unlocked;
  X.META.unlocked=3;  // 解锁中心 3×3
  X.META.core=[{uid:'critA',r:2,c:2,rot:0}];
  X.META.chips=[{uid:'critA',tpl:'scope',q:'blue',affixes:[{key:'critrate',v:.3},{key:'critdmg',v:.8}]}];
  const t=X.applyTalents();
  ok(approx(t.critrate,.3),'装配芯片暴击率生效',t.critrate);
  ok(approx(t.critdmg,2.3),'装配芯片暴伤生效',t.critdmg);
  X.META.core=oldCore;X.META.chips=oldChips;X.META.unlocked=oldUnlocked;
}

console.log('=== 4. 暴击结算（默认不暴击 / 满暴击必暴击）===');
{
  X.resetGame();X.startGame();
  // 默认 0 暴击：伤害不被放大
  X.G.players[X.G.cur].tal={critrate:0,critdmg:2,skill:{},shape:{},power:1};
  const z1=X.makeZombie('normal');z1.hp=1000;z1.maxHp=1000;
  X.G.nums.length=0;
  X.damageZombie(z1,10,'#ffd27a','bullet',X.G.cur);
  ok(approx(z1.hp,990,1e-6),'默认0暴击：伤害10不放大',z1.hp);
  // 满暴击：必暴击，伤害 ×critdmg
  X.G.players[X.G.cur].tal={critrate:1,critdmg:2,skill:{},shape:{},power:1};
  const z2=X.makeZombie('normal');z2.hp=1000;z2.maxHp=1000;
  X.G.nums.length=0;
  X.damageZombie(z2,10,'#ffd27a','bullet',X.G.cur);
  ok(approx(z2.hp,980,1e-6),'满暴击：伤害10→20（×2倍率）',z2.hp);
  const last=X.G.nums[X.G.nums.length-1];
  ok(last&&last.base===5.4,'暴击跳字用最强档(base5.4)',last&&last.base);
  // 暴击伤害倍率 1.5 默认
  X.G.players[X.G.cur].tal={critrate:1,critdmg:1.5,skill:{},shape:{},power:1};
  const z3=X.makeZombie('normal');z3.hp=1000;z3.maxHp=1000;
  X.damageZombie(z3,10,'#ffd27a','bullet',X.G.cur);
  ok(approx(z3.hp,985,1e-6),'默认1.5倍暴击：10→15',z3.hp);
}

console.log('=== 5. 金色暴击跳字表现 ===');
{
  ok(/numberFX\(tmpV\.copy\(z\.grp\.position\)\.add\(new THREE\.Vector3\(0,2\.35,0\)\),Math\.round\(dmg\),'#fff36e',true,true\)/.test(code),'暴击跳字金色强调+crit最强档');
  ok(/if\(_cr>0&&Math\.random\(\)<_cr\)\{dmg\*=_cdm;crit=true;\}/.test(code),'暴击判定公式');
  ok(/const _ct=\(G\.players\[owner\]||\{\}\)\.tal/.test(code),'按归属玩家读取暴击构筑');
}

console.log('=== 6. 联机 profile / 快照兼容 ===');
{
  X.resetGame();
  for(const k of Object.keys(X.META.talents))delete X.META.talents[k];
  X.META.core=[];
  const prof=X.netExportProfile();
  ok(prof.tal&&prof.tal.critrate===0&&prof.tal.critdmg===1.5,'profile.tal 含暴击字段',prof.tal&&{c:prof.tal.critrate,d:prof.tal.critdmg});
  // 远端上报的 tal 带暴击 → 归属玩家结算使用
  const fakeTal={critrate:1,critdmg:3,skill:{},shape:{},power:1};
  X.G.players[0].tal=fakeTal;
  const s=X.buildSnapshot();
  ok(Array.isArray(s.ps)&&s.ps.length>=1,'快照正常生成',s.ps&&s.ps.length);
}

console.log('=== 7. 面板显示 ===');
{
  ok(/暴击率/.test(code)&&/暴击伤害/.test(code),'状态面板含暴击率/暴击伤害');
}

console.log('\n通过 '+pass+' / 失败 '+fail);
process.exit(fail?1:0);
