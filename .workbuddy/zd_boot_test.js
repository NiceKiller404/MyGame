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

let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('  FAIL:', n, x === undefined ? '' : JSON.stringify(x)); } };

const exportCode = `
;var __X = { G, NET, GUEST, CFG, HEROES, ZT, CHAPTERS,
  startGame, resetGame, buildSnapshot, updateZombies, updateTurret, updateBullets,
  updateSkills, updateEnemyShots, updateFX, updateHUD, renderSkillBar, endGame,
  netExportProfile, rollPicks, pickPayload, pickFromPayload, damageZombie, buildTurretFor };
;Object.defineProperty(__X,'LOCAL_IDX',{get(){return LOCAL_IDX;},enumerable:true});`;

try {
  vm.runInContext(code + exportCode, sandbox, { filename: 'game.js' });
} catch (e) {
  console.log('VM_RUN_ERROR:', e.message);
  console.log((e.stack || '').split('\n').slice(0, 10).join('\n'));
  process.exit(1);
}
const X = sandbox.__X;

console.log('=== 启动期冒烟（真实 mini-THREE） ===');
ok(X.G.state === 'menu', '加载后停在主菜单', X.G.state);
ok(!!X.G.players[0].turret && !!X.G.players[0].turret.root, '主界面已建本地炮台');
ok(X.G.players[0].turret.root.position.x === 0, '炮台初始位于中线', X.G.players[0].turret.root.position.x);

let err = null;
try {
  X.startGame();
  for (let f = 0; f < 120; f++) {
    X.updateZombies(0.05); X.updateTurret(0.05); X.updateBullets(0.05);
    X.updateSkills(0.05); X.updateEnemyShots(0.05); X.updateFX(0.05);
    X.updateHUD(); X.renderSkillBar();
  }
} catch (e) { err = e.message + ' | ' + (e.stack || '').split('\n')[1]; }
ok(!err, '开局后 120 帧主循环无异常', err);
ok(X.G.state === 'playing', '120 帧后仍在战斗态', X.G.state);
ok(X.G.wave >= 1, '波次在推进', X.G.wave);

// 快照：真实数值下的序列化
let snap = null, snapErr = null;
try { snap = X.buildSnapshot(); } catch (e) { snapErr = e.message; }
ok(!snapErr, '快照生成无异常', snapErr);
ok(snap && typeof snap.v === 'number' && snap.v > 0, '快照版本号有效', snap && snap.v);
ok(snap && Array.isArray(snap.ps) && snap.ps.length >= 1, '快照含玩家数组', snap && snap.ps.length);
ok(snap && snap.ps[0].x === Math.round(snap.ps[0].x * 10) / 10, '快照坐标量化到 0.1', snap && snap.ps[0].x);

// 数值语义检查：炮口世界坐标可读且随横移变化
const p0 = X.G.players[0];
p0.turretX = 2.5;
X.updateTurret(0.016);
ok(p0.turret.root.position.x === 2.5, '炮台根节点跟随横移', p0.turret.root.position.x);

console.log(`\n==== RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
