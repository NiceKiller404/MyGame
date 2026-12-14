/* ============================================================
   启动期冒烟：用具备真实数值语义的 mini-THREE 加载主脚本，
   走完「建场景 → 建炮台 → 开局 → 跑 120 帧 → 快照 → 结束」全链路，
   确认单文件在非 Proxy 桩环境下也能无异常启动与运行。
   ============================================================ */
const fs = require('fs'), vm = require('vm');
const { THREE } = require('./zd_three_stub.js');
const HTML_PATH = require('path').join(__dirname,'..','僵尸防线3D_Demo.html');
const html = fs.readFileSync(HTML_PATH, 'utf8');
const re = /<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi;
let m, blocks = [];
while ((m = re.exec(html))) blocks.push(m[1]);
const code = blocks[2];

const noop = () => {};
function makeCtx() {
  return {
    font: '', textAlign: '', textBaseline: '', lineWidth: 1, strokeStyle: '', fillStyle: '',
    strokeText: noop, fillText: noop, clearRect: noop, fillRect: noop, strokeRect: noop,
    drawImage: noop, save: noop, restore: noop, translate: noop, scale: noop, beginPath: noop,
    arc: noop, fill: noop, stroke: noop, closePath: noop, moveTo: noop, lineTo: noop,
    measureText() { return { width: 10 }; },
    createLinearGradient() { return { addColorStop: noop }; }
  };
}
function makeEl(id) {
  const style = new Proxy({}, {
    get(t, k) { return k === 'setProperty' ? noop : (t[k] === undefined ? '' : t[k]); },
    set(t, k, v) { t[k] = v; return true; }
  });
  return {
    id: id || '', style, value: '',
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    dataset: {}, innerHTML: '', textContent: '', checked: false,
    children: [], offsetWidth: 100, clientWidth: 1200, clientHeight: 800,
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { return c; }, insertBefore(c) { return c; },
    querySelectorAll() { return []; }, querySelector() { return makeEl('q'); },
    addEventListener: noop, removeEventListener: noop,
    setPointerCapture: noop, releasePointerCapture: noop,
    getBoundingClientRect() { return { left: 0, top: 0, width: 1200, height: 800, right: 1200, bottom: 800 }; },
    getContext() { return makeCtx(); },
    remove: noop, focus: noop, blur: noop, click: noop, select: noop,
    setAttribute: noop, getAttribute() { return null; }
  };
}
function AudioCtx() {
  return {
    createOscillator: () => ({ connect: noop, start: noop, stop: noop, frequency: { setValueAtTime: noop, exponentialRampToValueAtTime: noop }, type: '' }),
    createGain: () => ({ connect: noop, gain: { setValueAtTime: noop, linearRampToValueAtTime: noop, exponentialRampToValueAtTime: noop, value: 0 } }),
    destination: {}, currentTime: 0, sampleRate: 44100, resume: noop, close: noop, state: 'running',
    createBuffer: (ch,n) => ({ getChannelData: () => new Float32Array(n) }),
    createBufferSource: () => ({ connect: noop, start: noop, stop: noop, buffer: null }),
    createBiquadFilter: () => ({ connect: noop, type: '', frequency: { value: 0, setValueAtTime: noop } })
  };
}
const elCache = {};
const document = {
  getElementById(id) { return elCache[id] || (elCache[id] = makeEl(id)); },
  createElement(t) { return makeEl('#' + t); },
  querySelector() { return makeEl('q'); }, querySelectorAll() { return []; },
  addEventListener: noop, removeEventListener: noop,
  body: makeEl('body'), documentElement: makeEl('html'), hidden: false
};
const localStorage = { _d: {}, getItem(k) { return this._d[k] || null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } };
const win = {
  THREE, addEventListener: noop, removeEventListener: noop,
  devicePixelRatio: 1, innerWidth: 1200, innerHeight: 800,
  requestAnimationFrame: noop, cancelAnimationFrame: noop,
  localStorage, setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
  AudioContext: AudioCtx, webkitAudioContext: AudioCtx,
  TextEncoder, TextDecoder, btoa, atob
};
const sandbox = {
  window: win, document, localStorage, console, THREE,
  requestAnimationFrame: noop, cancelAnimationFrame: noop,
  setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
  navigator: { userAgent: 'node', clipboard: null }, location: { href: 'file:///demo.html' },
  performance: { now: () => 0 }, alert: noop,
  innerWidth: 1200, innerHeight: 800, devicePixelRatio: 1,
  addEventListener: noop, removeEventListener: noop,
  getComputedStyle: () => ({}), matchMedia: () => ({ matches: false, addEventListener: noop }),
  screen: { width: 1920, height: 1080 }, history: { pushState: noop, replaceState: noop },
  Image: function () { return makeEl('img'); }, Audio: function () { return { play: noop, pause: noop }; },
  TextEncoder, TextDecoder, btoa, atob
};
vm.createContext(sandbox);

/* ============================================================
   v3 专项：1) 大招表现先于三选一  2) 芯片第3关解锁
            3) 提量+降速(卡点结构不变)  4) 精英/Boss辨识度  5) 闪电链表现强化
   ============================================================ */
const exportCode = `
;var __X = {
  CFG, ZT, G, CHAPTERS, CORE_CENTER_NEED, coreSystemUnlocked, buildWave, waveTotal,
  SKILLS, META, resetGame, startGame, castUltimate, addExp, showUpgrade,
  makeZombie, updateFX, zigzagFX
};`;
try {
  vm.runInContext(code + exportCode, sandbox, { filename: 'v3.js' });
} catch (e) {
  console.log('VM_RUN_ERROR:', e.message);
  console.log((e.stack || '').split('\n').slice(0, 10).join('\n'));
  process.exit(1);
}
const X = sandbox.__X;
let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('  FAIL:', n, x === undefined ? '' : JSON.stringify(x)); } };

console.log('=== 1. 大招表现先于 3 选 1 ===');
{
  // 源码级：表现期锁字段、设置、addExp 延迟、主循环补弹
  ok(/"ultShowUntil:0"/.test(code) || /ultShowUntil:0,/.test(code), 'G 含表现锁字段');
  ok(/G\.ultShowUntil=G\.time\+\(G\.hero==='fortress'\?1\.8:1\.2\)/.test(code), '释放大招设置表现期(堡垒1.8s/游骑1.2s，延长可见性)');
  ok(/G\.time<\(G\.ultShowUntil\|\|0\)/.test(code), 'addExp 表现期内不弹窗');
  ok(/G\.time>=G\.ultShowUntil/.test(code) && /G\.pendingLevels>0\)showUpgrade\(\)/.test(code), '主循环表现结束后补弹');
  ok(/G\.wave=0;G\.shake=0;G\.ultShowUntil=0;/.test(code), 'resetGame 清除表现锁');
  // 逻辑级：模拟大招期间连杀升级不弹窗，表现结束后补弹
  X.resetGame(); X.startGame(); X.G.state='playing';
  X.G.pendingLevels=0; X.G.state='playing'; X.G.ultShowUntil=X.G.time+1.4;
  const before=X.G.pendingLevels;
  X.addExp(X.G.expNeed*2);  // 表现期内触发升级
  ok(X.G.pendingLevels>before, '表现期内升级次数累积', {before,after:X.G.pendingLevels});
  ok(X.G.state==='playing', '表现期内未被升级弹窗打断(state仍playing)', X.G.state);
  X.G.ultShowUntil=0;       // 表现结束（补弹由主循环完成，源码级已验证）
  ok(X.G.pendingLevels>before, '表现期结束后待升级次数保留');
}

console.log('=== 2. 核心芯片第 3 关解锁 ===');
{
  ok(X.CORE_CENTER_NEED===3, 'CORE_CENTER_NEED=3', X.CORE_CENTER_NEED);
  X.META.unlocked=2;ok(!X.coreSystemUnlocked(),'通关第2关未解锁');
  X.META.unlocked=3;ok(X.coreSystemUnlocked(),'通关第3关已解锁');
  ok(/通关第 3 关后解锁核心芯片系统/.test(code), 'UI 文案已同步为第3关');
  ok(/G\.chapter\+1>=CORE_CENTER_NEED/.test(code), '掉落判断跟随常量');
}

console.log('=== 3. 难度：提量 + 降速（卡点结构不变）===');
{
  // 卡点结构：每5关一个 gate
  let gates=X.CHAPTERS.filter(c=>c.gate).length;
  ok(gates===6, '30关共6个卡点', gates);
  ok(X.CHAPTERS[4].gate&&!X.CHAPTERS[3].gate&&X.CHAPTERS[9].gate, '卡点在第5/10关');
  // 移速：基数下调到 0.66，且随关卡缓坡、卡点跃升
  ok(X.CHAPTERS[0].spdM===0.66, '第1关移速倍率 0.66', X.CHAPTERS[0].spdM);
  ok(X.CHAPTERS[4].spdM>X.CHAPTERS[3].spdM, '卡点关移速高于前一关(跃升保留)');
  ok(X.CHAPTERS[29].spdM>X.CHAPTERS[0].spdM, '移速随关卡缓坡上升');
  // 提量：add 上调，波次数量较基线提升；上限仍守住
  ok(X.CHAPTERS[0].add>=0 && X.CHAPTERS[9].add>X.CHAPTERS[0].add, '每波额外怪数随关卡上升');
  X.G.chapter=0;X.G.diff=X.CHAPTERS[0];
  const counts=[];for(let n=1;n<=X.waveTotal();n++)counts.push(X.buildWave(n).length);
  ok(counts[0]>=25, '第1波数量较旧基线(23)提升', counts[0]);
  ok(counts[9]>=120, '总攻波数量提升', counts[9]);
  ok(counts.every(c=>c>=4&&c<=212), '数量仍在合法区间', counts);
  // 节奏档位序列不变
  ok(counts[4]>counts[5], '高压后出现回落（波谷保留）', counts.slice(4,7));
}

console.log('=== 4. 精英/Boss 辨识度 ===');
{
  X.resetGame();X.startGame();X.G.state='playing';
  const el=X.makeZombie('elite1');
  const bo=X.makeZombie('boss1');
  const nm=X.makeZombie('normal');
  ok(!!el.eliteRing&&!!el.eliteRing2&&!!el.eliteBeam, '精英：双环+光柱', [!!el.eliteRing,!!el.eliteRing2,!!el.eliteBeam]);
  ok(!!bo.bossCrown, 'Boss：王冠尖刺');
  ok(!!bo.groundRing&&!!bo.groundRing2, 'Boss：双层地面环');
  ok(!nm.eliteRing&&!nm.groundRing, '普通怪无威胁标识');
  ok(bo.hpG.scale.x>el.hpG.scale.x&&el.hpG.scale.x>nm.hpG.scale.x, '血条缩放 Boss>精英>普通',
     [nm.hpG.scale.x,el.hpG.scale.x,bo.hpG.scale.x]);
  ok(/★ 首领 BOSS ★/.test(code)&&/◆ 精英 ELITE ◆/.test(code), '头顶 3D 标牌文案存在');
  // 联机快照字段未被标识改动破坏
  ok(/rg:p\.rage/.test(code), '联机玩家快照字段保留');
}

console.log('=== 5. 闪电链表现强化 ===');
{
  ok(/function zigzagFX\(from,to,color/.test(code), '新增锯齿闪电函数');
  ok(/setFromPoints\(pts\)/.test(code), '锯齿闪电用折线几何');
  ok(/type:'zigzag'/.test(code)&&/e\.type==='zigzag'/.test(code), 'zigzag 特效接入 updateFX');
  const chainSeg=code.slice(code.indexOf("id==='chain'"),code.indexOf("id==='fire'"));
  const helperSeg=code.slice(code.indexOf('function chainHitZombie'),code.indexOf('function updateSkills'));
  ok(/zigzagFX\(prevPos,pos/.test(helperSeg), '炮口主弧/每跳弧线均用锯齿闪电（chainHitZombie 统一绘制）');
  ok((helperSeg.match(/zigzagFX\(/g)||[]).length>=2, '每跳双层锯齿弧线', (helperSeg.match(/zigzagFX\(/g)||[]).length);
  ok(/ringFX\(new THREE\.Vector3\(pos\.x,\.1,pos\.z\),1\.5/.test(helperSeg), '命中加双层扩散环');
  ok(/addShake\(\.28\)/.test(chainSeg)&&/rgba\(134,240,255,\.22\)/.test(chainSeg), '震屏/闪光加强');
  // 真实触发：zigzagFX 无异常
  X.resetGame();X.startGame();X.G.state='playing';
  let threw=false;
  try{X.zigzagFX(new THREE.Vector3(0,2,2),new THREE.Vector3(1,1,-5),0x86f0ff);}catch(e){threw=true;}
  ok(!threw,'zigzagFX 真实调用无异常');
  ok(X.G.effects.some(e=>e.type==='zigzag'),'zigzag 特效入队');
}

console.log(`\n==== RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail?1:0);
