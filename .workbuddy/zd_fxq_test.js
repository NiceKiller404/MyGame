/* 特效节奏专项：跳间间隔 / 特效寿命延长 / 清场结算缓冲 / 升级特效增强（LV1 不变） */
const fs=require('fs'),vm=require('vm');
const HTML=require('path').join(__dirname,'..','僵尸防线3D_Demo.html');
const html=fs.readFileSync(HTML,'utf8');
const code=(html.match(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)||[]).map(m=>m.replace(/^<script[^>]*>|<\/script>$/g,'')).pop();

/* ---- 最小浏览器桩（参考 zd_tune_test 框架）---- */
function makeCtx(){const c=document.createElement('canvas');return c.getContext('2d');}
function makeEl(t){const e={id:'',style:{setProperty:()=>{},removeProperty:()=>{}},children:[],_txt:'',width:0,height:0,className:'',classList:{add(){},remove(){},toggle(){},contains(){return false}},addEventListener(){},removeEventListener(){},appendChild(c){this.children.push(c);return c;},querySelector(sel){if(!this._q)this._q={};if(!this._q[sel])this._q[sel]=makeEl('div');return this._q[sel];},querySelectorAll(sel){if(!this._qa)this._qa={};if(!this._qa[sel])this._qa[sel]=[];return this._qa[sel];},setAttribute(){},getAttribute(){return null;},getBoundingClientRect(){return{left:0,top:0,width:e.width,height:e.height}},set innerText(v){this._txt=v;},get innerText(){return this._txt;},set textContent(v){this._txt=v;},get textContent(){return this._txt;},innerHTML:''};e.dataset={};return e;}
const els={};const documentStub={getElementById(id){return els[id]||(els[id]=makeEl());},createElement(t){if(t==='canvas'){const cv={width:0,height:0,getContext(){return ctx2d();},style:{}};return cv;}return makeEl(t);},addEventListener(){},removeEventListener(){},querySelector(){return null;},querySelectorAll(){return[];},body:makeEl('body'),documentElement:makeEl('html'),visibilityState:'visible'};
function ctx2d(){const f=()=>{};return new Proxy({},{get:(t,k)=>{if(k==='canvas')return{width:192,height:96};if(k==='measureText')return()=>({width:10});if(k==='createLinearGradient'||k==='createRadialGradient')return()=>({addColorStop:f});if(k==='getImageData')return()=>({data:new Uint8ClampedArray(4)});if(k==='createImageData')return()=>({data:new Uint8ClampedArray(4),width:1,height:1});return f;},set:()=>true});}
const noop=()=>{};
function mat(){return new Proxy({},{get:(t,k)=>{if(k==='clone')return()=>mat();if(k==='uniforms')return{};if(k==='color')return{setHex:noop,set:noop,clone:()=>({setHex:noop})};if(k==='opacity')return 1;if(k==='setValues'||k==='dispose')return noop;return noop;},set:()=>true});}
function geo(){return new Proxy({attributes:{position:{array:new Float32Array(99),needsUpdate:false}},computeBoundingSphere:noop,dispose:noop,clone(){return geo();}},{get:(t,k)=>{if(k in t)return t[k];if(k==='vertices')return[];if(k==='position')return t.attributes.position;return noop;},set:()=>true});}
function obj3d(){const o={position:{x:0,y:0,z:0,set(x,y,z){o.position.x=x;o.position.y=y;o.position.z=z;return o;},copy(){return o;},add(){return o;},addScaledVector(){return o;},clone(){return Object.assign({},o.position);},distanceTo(){return 1;},distanceToSquared(){return 1;},subVectors(){return o;},setScalar(s){o.position.x=o.position.y=o.position.z=s;},setFromPoints:noop},rotation:{x:0,y:0,z:0,set(){},copy(){}},scale:{x:1,y:1,z:1,set(){return o;},setScalar(){return o;},copy(){}},quaternion:{setFromUnitVectors(){}},shadow:{mapSize:{set(){},width:1024,height:1024},camera:{}},children:[],material:mat(),geometry:geo(),visible:true,traverse(fn){fn(o);},add(c){o.children.push(c);},remove(){},lookAt(){},dispose(){},updateMatrixWorld(){},castShadow:false,renderOrder:0,clone(){return obj3d();},__isObj:true};
return new Proxy(o,{get:(t,k)=>{if(k in t)return t[k];if(k==='attributes')return t.geometry.attributes;if(k==='setFromPoints')return noop;return noop;},set:(t,k,v)=>{t[k]=v;return true;}});}
const sceneStub=obj3d();
const threeBase={
  Scene:class{constructor(){return obj3d();}},
  Object3D:class{constructor(){return obj3d();}},
  Group:class{constructor(){return obj3d();}},
  Mesh:class{constructor(g,m){return obj3d();}},
  Line:class{constructor(g,m){return obj3d();}},
  Sprite:class{constructor(m){const o=obj3d();o.material=m;return o;}},
  CanvasTexture:class{constructor(){this.needsUpdate=true;this.dispose=noop;}},
  BufferGeometry:class{constructor(){return geo();}},
  SphereGeometry:class{constructor(){return geo();}},
  CylinderGeometry:class{constructor(){return geo();}},
  RingGeometry:class{constructor(){return geo();}},
  CircleGeometry:class{constructor(){return geo();}},
  PlaneGeometry:class{constructor(){return geo();}},
  BoxGeometry:class{constructor(){return geo();}},
  ConeGeometry:class{constructor(){return geo();}},
  TorusGeometry:class{constructor(){return geo();}},
  IcosahedronGeometry:class{constructor(){return geo();}},
  Points:class{constructor(){return obj3d();}},
  BufferAttribute:class{constructor(){this.needsUpdate=false;}},
  MeshBasicMaterial:class{constructor(p){Object.assign(this,{opacity:1,color:{setHex:noop,set:noop,clone:()=>({setHex:noop,set:noop})}},p);this.dispose=noop;if(typeof this.color!=='object'||!this.color)this.color={setHex(){return this;},set(){return this;},lerp(){return this;},clone(){return this;}};this.clone=()=>new threeBase.MeshBasicMaterial(p);}},
  LineBasicMaterial:class{constructor(p){Object.assign(this,{opacity:.9},p);this.dispose=noop;if(typeof this.color!=='object'||!this.color)this.color={setHex(){return this;},set(){return this;},lerp(){return this;},clone(){return this;}};this.clone=()=>new threeBase.LineBasicMaterial(p);}},
  SpriteMaterial:class{constructor(p){Object.assign(this,{opacity:1},p);this.dispose=noop;if(typeof this.color!=='object'||!this.color)this.color={setHex(){return this;},set(){return this;},lerp(){return this;},clone(){return this;}};this.clone=()=>new threeBase.SpriteMaterial(p);}},
  PointsMaterial:class{constructor(p){Object.assign(this,{},p);this.dispose=noop;if(typeof this.color!=='object'||!this.color)this.color={setHex(){return this;},set(){return this;},lerp(){return this;},clone(){return this;}};this.clone=()=>new threeBase.PointsMaterial(p);}},
  MeshStandardMaterial:class{constructor(p){Object.assign(this,{},p);this.dispose=noop;if(typeof this.color!=='object'||!this.color)this.color={setHex(){return this;},set(){return this;},lerp(){return this;},clone(){return this;}};this.clone=()=>new threeBase.MeshStandardMaterial(p);}},
  MeshLambertMaterial:class{constructor(p){Object.assign(this,{},p);this.dispose=noop;if(typeof this.color!=='object'||!this.color)this.color={setHex(){return this;},set(){return this;},lerp(){return this;},clone(){return this;}};this.clone=()=>new threeBase.MeshLambertMaterial(p);}},
  AmbientLight:class{constructor(){return obj3d();}},
  DirectionalLight:class{constructor(){return obj3d();}},
  HemisphereLight:class{constructor(){return obj3d();}},
  PointLight:class{constructor(){return obj3d();}},
  Fog:class{constructor(){this.color={setHex(){return this;},set(){return this;},lerp(){return this;},clone(){return this;}};this.near=0;this.far=1;}},
  Color:class{constructor(){this.setHex=function(){return this;};this.set=function(){return this;};this.lerp=function(){return this;};this.multiplyScalar=function(){return this;};this.clone=function(){return this;};}},
  Vector3:class{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}setScalar(s){return this.set(s,s,s);}copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this;}clone(){return new three.Vector3(this.x,this.y,this.z);}add(v){this.x+=v.x;this.y+=v.y;this.z+=v.z;return this;}addScaledVector(v,s){this.x+=v.x*s;this.y+=v.y*s;this.z+=v.z*s;return this;}sub(v){this.x-=v.x;this.y-=v.y;this.z-=v.z;return this;}subVectors(a,b){this.x=a.x-b.x;this.y=a.y-b.y;this.z=a.z-b.z;return this;}multiplyScalar(s){this.x*=s;this.y*=s;this.z*=s;return this;}length(){return Math.hypot(this.x,this.y,this.z);}distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z);}distanceToSquared(v){const dx=this.x-v.x,dy=this.y-v.y,dz=this.z-v.z;return dx*dx+dy*dy+dz*dz;}normalize(){const l=this.length()||1;return this.multiplyScalar(1/l);}divideScalar(s){return this.multiplyScalar(1/(s||1));}lerp(){return this;}},
  Vector2:class{constructor(x=0,y=0){this.x=x;this.y=y;}set(x,y){this.x=x;this.y=y;return this;}copy(){return this;}clone(){return new three.Vector2(this.x,this.y);}},
  Quaternion:class{constructor(){this.setFromUnitVectors=noop;this.setFromEuler=noop;}},
  Euler:class{constructor(){this.set=noop;}},
  Matrix4:class{constructor(){this.makeRotationX=noop;this.setPosition=noop;this.identity=()=>this;this.compose=noop;this.premultiply=()=>this;this.multiply=()=>this;this.elements=new Float32Array(16);}},
  PerspectiveCamera:class{constructor(){return obj3d();}},
  OrthographicCamera:class{constructor(){return obj3d();}},
  WebGLRenderer:class{constructor(){this.setPixelRatio=noop;this.setSize=noop;this.render=noop;this.domElement={style:{},addEventListener:noop};this.shadowMap={};this.setClearColor=noop;this.outputEncoding=0;this.toneMapping=0;}},
  Raycaster:class{constructor(){this.setFromCamera=noop;this.intersectObjects=()=>[];}},
  Clock:class{constructor(){this.getDelta=()=>0.016;}},
  AdditiveBlending:2,DoubleSide:2,BackSide:1,FrontSide:0,sRGBEncoding:3001,LinearEncoding:3000,
  ACESFilmicToneMapping:4,NoToneMapping:0,PCFSoftShadowMap:2,ReinhardToneMapping:2,
};
/* 兜底：未显式列出的 THREE 成员（GridHelper 等）返回通用构造器 */
const three=new Proxy(threeBase,{get:(t,k)=>{
  if(k in t)return t[k];
  if(typeof k==='symbol')return undefined;
  return class{constructor(){return obj3d();}};
}});
const audioStub={ctx:{currentTime:0,destination:{},createOscillator(){return{type:'',frequency:{value:0,setValueAtTime:noop,exponentialRampToValueAtTime:noop,linearRampToValueAtTime:noop},connect:()=>({connect(){return{connect(){}}}}),start:noop,stop:noop,disconnect:noop};},createGain(){return{gain:{value:0,setValueAtTime:noop,exponentialRampToValueAtTime:noop,linearRampToValueAtTime:noop},connect:()=>({connect(){return{connect(){}}}}),disconnect:noop};},createBuffer(){return{getChannelData:()=>new Float32Array(1024)};},createBufferSource(){return{buffer:null,connect:()=>({connect(){return{connect(){}}}}),start:noop,stop:noop,disconnect:noop};},createBiquadFilter(){return{type:'',frequency:{value:0,setValueAtTime:noop},Q:{value:0},connect:()=>({connect(){return{connect(){}}}}),disconnect:noop};},resume:()=>Promise.resolve()},state:'running'};
const sandbox={
  console,Math,JSON,Date,Promise,Set,Map,WeakMap,WeakSet,Array,Object,String,Number,Boolean,RegExp,Error,TypeError,RangeError,
  Uint8Array,Uint16Array,Uint32Array,Int8Array,Int16Array,Int32Array,Float32Array,Float64Array,ArrayBuffer,DataView,
  parseInt,parseFloat,isNaN,isFinite,setTimeout:setTimeout,clearTimeout:clearTimeout,setInterval:setInterval,clearInterval:clearInterval,
  requestAnimationFrame:noop,performance:{now:()=>Date.now()},innerWidth:1280,innerHeight:720,devicePixelRatio:1,
  navigator:{userAgent:'test',maxTouchPoints:0,language:'zh-CN'},location:{search:''},
  matchMedia(){return{matches:false,addEventListener(){},removeEventListener(){}};},
  localStorage:{_s:{},getItem(k){return this._s[k]??null;},setItem(k,v){this._s[k]=String(v);},removeItem(k){delete this._s[k];}},
  addEventListener(){},removeEventListener(){},dispatchEvent(){},getComputedStyle(){return{getPropertyValue:()=>''};},
  atob:(s)=>Buffer.from(s,'base64').toString('binary'),btoa:(s)=>Buffer.from(s,'binary').toString('base64'),
  THREE:three,document:documentStub,
  window:{
    addEventListener(){},removeEventListener(){},
    innerWidth:1280,innerHeight:720,devicePixelRatio:1,
    location:{search:''},
    matchMedia(){return{matches:false,addEventListener(){},removeEventListener(){}};},
    requestAnimationFrame:noop,
    audioCtx:audioStub.ctx,
    AudioContext:function(){return audioStub.ctx;},
    webkitAudioContext:function(){return audioStub.ctx;},
    navigator:{userAgent:'test',maxTouchPoints:0,language:'zh-CN'},
    localStorage:{_s:{},getItem(k){return this._s[k]??null;},setItem(k,v){this._s[k]=String(v);},removeItem(k){delete this._s[k];}},
    screen:{width:1280,height:720},
    history:{replaceState:noop},
  },
  URL,TextEncoder,TextDecoder,
};
sandbox.self=sandbox;sandbox.globalThis=sandbox;sandbox.window.self=sandbox;sandbox.window.document=documentStub;
sandbox.window.parent=sandbox;sandbox.window.top=sandbox;
vm.createContext(sandbox);
const exportCode=`;var __X={CFG,G,ZT,CHAPTERS,fxOf,FX_LV,numberFX,updateFX,updateChainQ,castSkill,damageZombie,makeZombie,spawnZombie,startGame,resetGame,startWave,waveTotal,updateWave,skillPow,shapeOn,synergyActive,SYNERGIES,applyTalents,zigzagFX,ringFX,sphereFX,impactFX,spark,beamFX,SKILLS,SKILL_IDS,endGame};`;
try{vm.runInContext(code+exportCode,sandbox,{filename:'fxq.js'});}
catch(e){console.log('VM_RUN_ERROR:',e.message);console.log((e.stack||'').split('\n').slice(0,12).join('\n'));process.exit(1);}
const X=sandbox.__X;
let pass=0,fail=0;
const ok=(c,desc,x)=>{if(c)pass++;else{fail++;console.log('  FAIL:',desc,x===undefined?'':JSON.stringify(x));}};

console.log('=== 1. CFG 新常量 ===');
{
  ok(X.CFG.chainGap===.18,'闪电链跳间间隔 chainGap=.18',X.CFG.chainGap);
  ok(X.CFG.fxLifeMul===1.3,'全局特效寿命倍率 fxLifeMul=1.3',X.CFG.fxLifeMul);
  ok(X.CFG.clearHold===1.5,'清场结算缓冲 clearHold=1.5',X.CFG.clearHold);
}

console.log('=== 2. 闪电链：首跳立即 + 后续逐跳入队（总伤害不变）===');
{
  ok(/G\.chainQ\.push\(\{delay:CFG\.chainGap/.test(code),'后续跳按 chainGap 入队');
  ok(/function updateChainQ\(dt\)/.test(code),'逐跳结算函数存在');
  ok(/updateFX\(dt\);updateChainQ\(dt\);/.test(code),'主循环接入逐跳结算');
  ok(/alive\[Math\.floor\(Math\.random\(\)\*alive\.length\)\]/.test(code),'首目标随机选取保留');
  ok(/near\[Math\.floor\(Math\.random\(\)\*near\.length\)\]/.test(code),'后续跳随机选取保留');
  ok(/if\(!near\.length\)near=cand/.test(code),'全场兜底保留');
  ok(/Math\.pow\(\.82,k\)/.test(code),'逐跳衰减公式 .82^k 保留（总伤害不变）');
  ok(/jumps=Math\.round\(\(3\+\(lv-1\)/.test(code),'初始 3 跳未改');
  ok(/if\(s\.k\+1<s\.jumps\)/.test(code),'队列跳满 jumps 次才停止');
  // 运行时：施法 → 队列非空 → 推进后放完，多目标掉血
  X.resetGame();X.startGame();X.G.state='playing';
  X.G.skills={chain:1};X.G.cd={};
  X.G.tal={dmg:1,rate:1,cd:1,speed:1,hp:1,rage:1,exp:1,dr:0,power:1,skill:{},shape:{},shieldRate:0,shieldBreakHeal:0};
  X.G.terrain='storm';
  X.G.players[X.G.cur].tal={critrate:0,critdmg:1.5,skill:{},shape:{},power:1};
  X.G.zombies.length=0;X.G.chainQ.length=0;X.G.cd.chain=0;
  const zs=[];for(let i=0;i<4;i++){const z=X.makeZombie('normal');z.hp=10000;z.maxHp=10000;z.grp.position.set(-1.5+i*1.2,0,-8-i*.5);X.G.zombies.push(z);zs.push(z);}
  const hp0=zs.map(z=>z.hp);
  const cast=X.castSkill('chain',true);
  ok(cast===true,'施法成功',cast);
  ok(X.G.chainQ.length===1,'首跳立即结算，仅 1 个后续跳入队（逐跳展开）',X.G.chainQ.length);
  // 首跳立即生效：施法后不推进队列，首个目标已掉血
  const hpAfterCast=zs.map(z=>z.hp);
  ok(zs.some((z,i)=>z.hp<hp0[i]),'首跳立即生效（伤害即时结算）',hpAfterCast);
  let g=0;while(X.G.chainQ.length&&g++<400)X.updateChainQ(.05);
  ok(X.G.chainQ.length===0,'队列放完');
  const dealt=zs.map((z,i)=>hp0[i]-z.hp);
  const hitN=dealt.filter(v=>v>0).length;
  ok(hitN>=2,'多目标均受击（逐跳都造成伤害）',dealt);
  ok(dealt.every(v=>v===0||v>0),'掉血非负',dealt);
  // 间隔生效：不推进队列时目标不再额外掉血
  X.G.cd.chain=0;
  const hpMid=zs.map(z=>z.hp);
  X.castSkill('chain',true);
  ok(zs.some((z,i)=>z.hp<hpMid[i]),'首跳立即生效');
  const hpAfterFirst=zs.map(z=>z.hp);
  X.updateChainQ(.01);  // 远小于 chainGap，不应触发任何跳
  ok(zs.every((z,i)=>z.hp===hpAfterFirst[i]),'间隔期内不结算后续跳（看得清特效）');
  let g2=0;while(X.G.chainQ.length&&g2++<400)X.updateChainQ(.05);
}

console.log('=== 3. 特效寿命延长 ×1.3 ===');
{
  ok(/life:\(\.28\+Math\.random\(\)\*\.24\)\*CFG\.fxLifeMul/.test(code),'spark 寿命 ×1.3');
  ok(/life:dur\*\(layer\?1\.18:1\)\*CFG\.fxLifeMul/.test(code),'扩散环寿命 ×1.3');
  ok(/mesh:outer,life:dur\*CFG\.fxLifeMul/.test(code),'光球寿命 ×1.3');
  ok(/mesh:line,life:\.3\*CFG\.fxLifeMul/.test(code),'闪电折线寿命 ×1.3');
  ok(/type:'fade',mesh:m,life:\.22\*CFG\.fxLifeMul/.test(code),'光束寿命 ×1.3');
  ok(/type:'rise',mesh:pillar,life:\.4\*CFG\.fxLifeMul/.test(code),'冲击光柱寿命 ×1.3');
  // 运行时：ringFX 生成后寿命应为 .45*1.18*1.3（外层为 dur*1.18）
  X.resetGame();X.startGame();X.G.effects.length=0;
  X.ringFX({x:0,y:0,z:0},1.5,0x7ce8ff,.45);
  const r=X.G.effects[X.G.effects.length-1];
  ok(Math.abs(r.life-.45*1.18*1.3)<1e-6,'扩散环实际寿命 = .45×1.18×1.3',r.life);
  ok(Math.abs(r.max-r.life)<1e-6,'寿命与 max 一致（淡出曲线不变形）');
}

console.log('=== 4. 清场结算缓冲 ===');
{
  ok(/if\(!G\.clearHoldAt\)G\.clearHoldAt=G\.time\+CFG\.clearHold/.test(code),'清场后等待 clearHold 再结算');
  ok(/if\(G\.chainQ\.length\)G\.clearHoldAt=Math\.max\(G\.clearHoldAt,G\.time\+CFG\.chainGap\*\(G\.chainQ\.length\+\.5\)\)/.test(code),'闪电链未放完时结算顺延');
  ok(/clearHoldAt:0, chainQ:\[\]/.test(code),'G 初始化含 clearHoldAt/chainQ');
  ok(/G\.wave=0;G\.shake=0;G\.ultShowUntil=0;G\.clearHoldAt=0;G\.chainQ\.length=0;/.test(code),'resetGame 清理缓冲与队列');
  // 运行时：清场后立刻 updateWave 不开下一波，等缓冲期满才开
  X.resetGame();X.startWave(1);
  X.G.waveQueue.length=0;X.G.zombies.length=0;X.G.chainQ.length=0;
  const w0=X.G.wave;
  X.G.time+=.3;X.updateWave(.3);
  ok(X.G.wave===w0,'缓冲期内不开下一波',X.G.wave);
  X.G.time+=2;X.updateWave(.1);
  ok(X.G.wave===w0+1,'缓冲期满后开下一波',X.G.wave);
  // 闪电链未放完时顺延：清场 + 队列里还有 1 跳
  X.resetGame();X.startWave(1);
  X.G.waveQueue.length=0;X.G.zombies.length=0;
  X.G.clearHoldAt=0;X.G.time+=2;X.updateWave(.1);   // 先建立缓冲基线
  X.G.chainQ.push({delay:1.5,k:2,jumps:4,radius:7,baseDmg:60,from:{x:0,y:1.4,z:0},target:null,seen:new Set(),seenB:new Set(),color:0x7ce8ff,fx:{seg:9,scale:1,parts:1,rings:0,halo:0xffffff},owner:0,u:false,b2:false});
  const before=X.G.clearHoldAt;
  X.updateWave(.1);
  ok(X.G.clearHoldAt>before-1e-9,'闪电链未放完时结算顺延（clearHoldAt 后移）',{before,after:X.G.clearHoldAt});
  X.G.chainQ.length=0;
}

console.log('=== 5. 升级特效更显著 & LV1 不变 ===');
{
  const f1=X.fxOf('chain',1),f3=X.fxOf('chain',3),f5=X.fxOf('chain',5);
  ok(f1.scale===1&&f1.parts===1&&f1.seg===7&&f1.rings===0,'LV1 特效完全不变',{...f1});
  ok(f5.scale>f3.scale&&f3.scale>f1.scale,'尺寸随升级递增',[f1.scale,f3.scale,f5.scale]);
  ok(f5.parts>f3.parts&&f3.parts>f1.parts,'粒子密度随升级递增',[f1.parts,f3.parts,f5.parts]);
  ok(f5.seg>f3.seg&&f3.seg>f1.seg,'锯齿段数随升级递增',[f1.seg,f3.seg,f5.seg]);
  ok(f5.scale===1.72,'LV5 尺寸 1.72（原 1.36 → 更显著）',f5.scale);
  ok(f5.parts===3,'LV5 粒子 3.0（原 2.2 → 更显著）',f5.parts);
  ok(f5.seg===19,'LV5 锯齿 19（原 15 → 更显著）',f5.seg);
  ok(f1.rings===0&&f3.rings===1&&f5.rings===2,'环层阶梯 0/1/2 保持',[f1.rings,f3.rings,f5.rings]);
  ok(/scale:1\+\(t\?t\*\.18:0\), parts:1\+\(t\?t\*\.5:0\), seg:7\+\(t\?t\*3:0\)/.test(code),'LV2+ 斜率加大、LV1 分支隔离');
  // 各技能 LV1 全部不变
  let allLv1=true;
  for(const id of Object.keys(X.FX_LV)){const f=X.fxOf(id,1);if(f.scale!==1||f.parts!==1||f.seg!==7||f.rings!==0)allLv1=false;}
  ok(allLv1,'全部技能 LV1 特效保持原样');
}

console.log('=== 6. 大招表现期延长 ===');
{
  ok(/G\.ultShowUntil=G\.time\+\(G\.hero==='fortress'\?1\.8:1\.2\)/.test(code),'大招表现期 堡垒1.8s/游骑1.2s（原1.4/0.9）');
}

console.log(`\nRESULT: 通过 ${pass} / 失败 ${fail}`);
process.exit(fail?1:0);
