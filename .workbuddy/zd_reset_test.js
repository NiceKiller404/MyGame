/* 专项验证：局外主界面「重置账号」功能（两击确认 + 清空全部存档回到创角） */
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
  classList:{_log:[],add(c){this._log.push('add:'+c);},remove(c){this._log.push('remove:'+c);},toggle(){},contains:()=>false},dataset:{},value:'',checked:false,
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
const exportCode=`;var __X={META,META_KEY,META_DEFAULT,loadMeta,saveMeta,resetAccount,G,HEROES,renderCharSelect,renderMainUI,renderChapterSelect,toast};`;
try{vm.runInContext(code+exportCode,sandbox,{filename:'reset.js'});}
catch(e){console.log('VM_RUN_ERROR:',e.message);console.log((e.stack||'').split('\n').slice(0,12).join('\n'));process.exit(1);}
const X=sandbox.__X;
let pass=0,fail=0;
const ok=(c,n,x)=>{if(c)pass++;else{fail++;console.log('  FAIL:',n,x===undefined?'':JSON.stringify(x));}};

console.log('=== 1. DOM / CSS 落地 ===');
{
  ok(/<div class="btn danger" id="resetAccountBtn">⚠ 重 置 账 号<\/div>/.test(h),'主界面操作区含重置账号按钮');
  ok(h.indexOf('recreateBtn')<h.indexOf('resetAccountBtn'),'按钮位于重新创角之后');
  ok(/\.btn\.danger\{background:linear-gradient\(180deg,#5e2b34,#3d1d24\)/.test(h),'danger 危险样式');
  ok(/\.btn\.danger\.armed\{background:linear-gradient\(180deg,#a03045,#6e1f30\)/.test(h),'armed 确认态样式');
  ok(/@keyframes resetPulse/.test(h),'armed 脉冲动画');
}

console.log('=== 2. 源码：清档范围与两击确认 ===');
{
  ok(/localStorage\.removeItem\(META_KEY\)/.test(code),'清除 META 存档 key');
  ok(/removeItem\('zombieLine_unlocked_v1'\)/.test(code),'清除旧版遗留 key');
  ok(/Object\.assign\(META,loadMeta\(\)\)/.test(code),'META 原地重载为全新默认');
  ok(/renderCharSelect\(\)/.test(code.slice(code.indexOf('function resetAccount'))),'重置后重建角色选择');
  ok(/createOverlay'\)\.classList\.add\('show'\)/.test(code.slice(code.indexOf('function resetAccount'))),'回到创角界面');
  ok(/resetArmUntil=Date\.now\(\)\+4000/.test(code),'两击确认窗口 4 秒');
  ok(/resetArmTimer=setTimeout/.test(code),'倒计时自动复位警示态');
  ok(/再次点击确认 · 全部进度将清空！/.test(code),'警示文案');
  ok(/账号已重置 · 全部存档已清空/.test(code),'完成 toast');
}

console.log('=== 3. 运行时：有进度存档 → resetAccount → 全部归零 ===');
{
  // 伪造一份"有进度"的存档写入 localStorage
  const fake={created:true,hero:'rider',skin:1,level:7,exp:123,points:4,
    talents:{chain:2,dmgA:1},unlocked:8,
    chips:[{uid:'u1',tpl:'scope',q:'blue',affixes:[{key:'critrate',v:.05}]}],
    core:[{uid:'u1',r:2,c:2,rot:0}],codexSeen:['normal','runner']};
  sandbox.localStorage.setItem(X.META_KEY,JSON.stringify(fake));
  sandbox.localStorage.setItem('zombieLine_unlocked_v1','5');
  // 模拟游戏载入进度
  vm.runInContext('Object.assign(META,loadMeta());',sandbox);
  ok(X.META.level===7&&X.META.points===4&&X.META.unlocked===8&&X.META.chips.length===1,'存档载入成功（进度在场）',{lv:X.META.level,pts:X.META.points,un:X.META.unlocked});
  // 执行重置
  X.resetAccount();
  ok(X.META.created===false,'created 复位');
  ok(X.META.level===1&&X.META.exp===0,'等级经验归零',{lv:X.META.level,exp:X.META.exp});
  ok(X.META.points===0,'天赋点归零',X.META.points);
  ok(X.META.talents&&typeof X.META.talents==='object'&&Object.keys(X.META.talents).length===0,'天赋分配清空');
  ok(Array.isArray(X.META.chips)&&X.META.chips.length===0,'芯片清空');
  ok(Array.isArray(X.META.core)&&X.META.core.length===0,'核心装配清空');
  ok(Array.isArray(X.META.codexSeen)&&X.META.codexSeen.length===0,'图鉴遭遇清空');
  ok(X.META.unlocked===0,'关卡解锁归零',X.META.unlocked);
  ok(X.META.hero==='fortress'&&X.META.skin===0,'角色回到默认');
  ok(!('zombieLine_meta_v2' in sandbox.localStorage._d),'META key 已从存储删除');
  ok(!('zombieLine_unlocked_v1' in sandbox.localStorage._d),'遗留 key 已从存储删除');
  // overlay 切换
  const co=elCache['createOverlay'],mo=elCache['mainOverlay'];
  ok(co&&co.classList._log.includes('add:show'),'创角界面打开');
  ok(mo&&mo.classList._log.includes('remove:show'),'主界面关闭');
  ok(X.G.hero==='fortress','G.hero 同步为默认角色');
}

console.log('=== 4. 重置后可正常重新创角并保留（与新档一致）===');
{
  // 重置后的 META 结构应与 META_DEFAULT 字段一致（不含多余字段）
  const keys=Object.keys(X.META).sort(),dk=Object.keys(X.META_DEFAULT).sort();
  ok(JSON.stringify(keys)===JSON.stringify(dk),'字段集合与默认档一致',{got:keys});
}

console.log(`\nRESULT: 通过 ${pass} / 失败 ${fail}`);
process.exit(fail?1:0);
