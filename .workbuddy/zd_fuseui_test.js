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
   专项：芯片合成独立界面
   1) DOM 结构存在  2) 旧内嵌面板已移除  3) 状态与解锁
   4) 端到端合成    5) 红色拦截  6) 核心仓库回归纯装配
   ============================================================ */
const exportCode = `
;var __X = {
  CFG, META, G, FUSE_VIEW, CORE_VIEW,
  openFuse, closeFuse, renderFuse, clearFuseSlot, fuseChipCard,
  fuseChips, grantChips, saveMeta, coreSystemUnlocked, chipPlacement, resetGame, startGame,
  CHIP_Q_KEYS, chipQ, chipTemplate
};`;
try {
  vm.runInContext(code + exportCode, sandbox, { filename: 'fuseui.js' });
} catch (e) {
  console.log('VM_RUN_ERROR:', e.message);
  console.log((e.stack || '').split('\n').slice(0, 10).join('\n'));
  process.exit(1);
}
const X = sandbox.__X;
let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('  FAIL:', n, x === undefined ? '' : JSON.stringify(x)); } };
const $ = id => sandbox.document.getElementById(id);

console.log('=== 1. 独立界面 DOM 结构 ===');
{
  for (const id of ['fuseOverlay','fuseSlotA','fuseSlotB','fusePool','fuseRules',
                    'fusePreview','doFuseBtn','closeFuseBtn','coreFuseEntryBtn'])
    ok(html.indexOf('id="'+id+'"')>=0, 'DOM 存在 '+id);
  ok(/class="overlay" id="fuseOverlay"/.test(html), 'fuseOverlay 为独立遮罩层');
  ok(/\.fuseBox\{/.test(html)&&/\.fusePoolChip\{/.test(html), '独立界面 CSS 已注入');
}

console.log('=== 2. 旧内嵌面板已移除 ===');
{
  ok(html.indexOf('id="fusePanel"')<0, '内嵌 fusePanel 已移除');
  ok(html.indexOf('id="fuseBtn"')<0, '旧 fuseBtn 已移除');
  ok(!/function renderFusePanel/.test(code), 'renderFusePanel 函数已移除');
  ok(html.indexOf('id="fuseSlots"')<0 && html.indexOf('id="fuseTip"')<0, '旧槽位文本节点已移除');
}

console.log('=== 3. 状态与解锁 ===');
{
  ok(X.FUSE_VIEW && X.FUSE_VIEW.a===null && X.FUSE_VIEW.b===null, 'FUSE_VIEW 初始双空槽', X.FUSE_VIEW);
  ok(!('fuse' in X.CORE_VIEW), 'CORE_VIEW 已无 fuse 字段', X.CORE_VIEW);
  ok(typeof X.openFuse==='function' && typeof X.closeFuse==='function' && typeof X.renderFuse==='function', '三个界面函数存在');
  // 未解锁时 openFuse 不打开（classList.add 桩为 noop，用源码断言保护）
  ok(/function openFuse\(\)\{\s*if\(!coreSystemUnlocked\(\)\)/.test(code), 'openFuse 含解锁校验');
  ok(/\$\('fuseOverlay'\)/.test(code)===false, '接口与DOM解耦（无jQuery式写法）');
}

console.log('=== 4. 端到端合成（独立界面按钮）===');
{
  X.resetGame();
  // 造两枚蓝色未装配芯片
  const a=X.grantChips(1,{quality:'blue'})[0], b=X.grantChips(1,{quality:'blue'})[0];
  const before=X.META.chips.length;
  ok(!X.chipPlacement(a.uid)&&!X.chipPlacement(b.uid), '两枚芯片均未装配');
  X.FUSE_VIEW.a=a.uid;X.FUSE_VIEW.b=b.uid;
  // 触发合成按钮回调
  const btn=$('doFuseBtn');
  ok(typeof btn.onclick==='function', '合成按钮已绑定 onclick');
  btn.onclick();
  ok(X.META.chips.length===before-1, '两枚消耗、生成一枚，净减 1', {before,after:X.META.chips.length});
  ok(!X.META.chips.some(c=>c.uid===a.uid||c.uid===b.uid), '原两枚已移除');
  ok(X.FUSE_VIEW.a===null&&X.FUSE_VIEW.b===null, '合成后槽位清空', X.FUSE_VIEW);
}

console.log('=== 5. 红色拦截（不可合成）===');
{
  X.resetGame();
  const r=X.grantChips(1,{quality:'red'})[0], bl=X.grantChips(1,{quality:'blue'})[0];
  const before=X.META.chips.length;
  const res=X.fuseChips(r.uid,bl.uid);
  ok(!res.ok && /Boss/.test(res.error), '红色参与合成被拒绝', res);
  ok(X.META.chips.length===before, '被拒时芯片未消耗');
  // 红色在界面上标注 locked（源码断言）
  ok(/isRed\?' locked'/.test(code), '红色芯片显示不可合成标记');
  ok(/红色芯片为 Boss 限定，不可合成/.test(code), '红色点击提示存在');
}

console.log('=== 6. 核心仓库回归纯装配 ===');
{
  ok(!/CORE_VIEW\.fuse/.test(code), '源码无 CORE_VIEW.fuse 残留');
  ok(/CORE_VIEW\.sel=chip\.uid;CORE_VIEW\.hover=null;\s*renderCore\(\);paintCoreHover\(\);/.test(code), '仓库点击仅选中+重绘');
  // 核心仍有合成入口
  ok(html.indexOf('coreFuseEntryBtn')>=0 && /coreFuseEntryBtn'\)\.onclick=openFuse/.test(code), '核心入口绑定 openFuse');
}

console.log(`\n==== RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail?1:0);
