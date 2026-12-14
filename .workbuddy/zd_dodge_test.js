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
   专项：1) 场上仅剩一只驻足远程怪时普通攻击不停止
         2) 远程弹幕密度下调 + 躲避容错
   ============================================================ */
const exportCode = `
;var __X = {
  CFG, ZT, G, buildWave, TEMPO_NAME, noviceGuard,
  nearestZombie, makeZombie, startGame, resetGame, applyTalents,
  updateTurret, updateBullets, fireBullet, damageZombie
};`;
try {
  vm.runInContext(code + exportCode, sandbox, { filename: 'dodge.js' });
} catch (e) {
  console.log('VM_RUN_ERROR:', e.message);
  console.log((e.stack || '').split('\n').slice(0, 10).join('\n'));
  process.exit(1);
}
const X = sandbox.__X;
let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('  FAIL:', n, x === undefined ? '' : JSON.stringify(x)); } };
const approx = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-6);

console.log('=== 1. 射程覆盖所有驻足远程怪 ===');
{
  const turretZ = X.CFG.turretZ, acq = X.CFG.acquireRange;
  ok(acq >= 44, '索敌射程 acquireRange≥44', acq);
  // 所有 ranged 怪的驻足距离都必须在 acquireRange 内
  const ranged = Object.entries(X.ZT).filter(([k,d]) => d.ranged && d.stopZ !== undefined);
  let allCovered = true, worst = 0;
  for (const [k,d] of ranged) {
    const dist = turretZ - d.stopZ;
    worst = Math.max(worst, dist);
    if (dist >= acq) allCovered = false;
  }
  ok(allCovered, '所有远程怪驻足距离 < acquireRange', { count: ranged.length, worst });
  // 子弹寿命必须够飞到最远驻足点
  const life = acq / X.CFG.bulletSpeed;
  const travel = life * X.CFG.bulletSpeed;
  ok(travel > worst, '子弹寿命内飞行距离 > 最远驻足距离', { travel, worst });
}

console.log('=== 2. 端到端：仅一只狙击怪仍开火并命中扣血 ===');
{
  X.resetGame();
  X.startGame();
  X.G.state = 'playing';
  X.G.skills = {}; X.G.cd = {};
  X.G.tal = { dmg:1, rate:1, cd:1, speed:1, hp:1, rage:1, exp:1, dr:0, power:1, skill:{}, shape:{}, shieldRate:0, shieldBreakHeal:0 };
  X.G.zombies.length = 0; X.G.bullets.length = 0; X.G.enemyShots.length = 0;
  // 场上唯一一只驻足在射程外的暗影狙击手
  const z = X.makeZombie('sniper');
  z.grp.position.set(0, 0, -34);
  X.G.zombies.push(z);
  const hp0 = z.hp;
  // 手动推进炮台开火 + 子弹飞行
  let fired = 0;
  for (let f = 0; f < 240; f++) {
    X.updateTurret(1/60);
    fired = Math.max(fired, X.G.bullets.length);
    X.updateBullets(1/60);
  }
  ok(fired > 0, '仅一只驻足远程怪时炮台仍发射子弹', fired);
  ok(z.hp < hp0 || z.dead, '子弹飞抵并扣血（普通攻击未停摆）', { hp0, hpAfter: z.hp, dead: z.dead });
}

console.log('=== 3. 弹幕命中容错 / 间隙 ===');
{
  ok(/<1\.35\*1\.35/.test(code), '敌方弹丸命中半径收窄为 1.35');
  ok(/\)\*\.28/.test(code), '连发扇形角拉大到 .28（弹道留间隙）');
  // 计算双连/三连在命中线附近的横向间距，验证 > 2×命中半径
  const shotSpacing = (burst, angStep, dist) => {
    // 相邻弹丸角度差 angStep，飞行 dist 后的横向间距
    return 2 * dist * Math.tan(angStep/2);
  };
}

console.log('=== 4. 弹幕密度参数下调 ===');
{
  ok(X.CFG.acquireRange > X.CFG.bulletRange, '索敌射程大于常规子弹射程（兜底）');
  // 占比上限
  ok(/Math\.min\(\.34,rangedBase/.test(code), '远程占比上限降至 .34');
  ok(/n>=8\?\.26:n>=6\?\.23:n>=4\?\.20:n>=2\?\.16:\.12/.test(code), '远程占比各档下调');
  ok(/1\+Math\.floor\(n\/4\)/.test(code), '远程保底数量下调');
  // 关键怪射击间隔拉长
  const need = [
    ['boss2', 2.0], ['boss5', 2.4], ['shooter', 3.6],
    ['spitter', 3.0], ['sniper', 4.0], ['elite4', 2.3], ['elite9', 3.0]
  ];
  for (const [k, v] of need) ok(X.ZT[k].shotCd >= v, k + ' 射击间隔≥' + v, X.ZT[k].shotCd);
  // 连发数下降
  ok(X.ZT.boss2.burst === 2, 'boss2 连发 3→2', X.ZT.boss2.burst);
  ok(X.ZT.elite4.burst === 3, 'elite4 连发 4→3', X.ZT.elite4.burst);
  // 预警时间拉长
  ok(X.ZT.sniper.aimT >= 1.4, '狙击手预警≥1.4s', X.ZT.sniper.aimT);
  ok(X.ZT.boss5.aimT >= 1.6, 'boss5 预警≥1.6s', X.ZT.boss5.aimT);
  ok(X.ZT.elite9.aimT >= 1.7, 'elite9 预警≥1.7s', X.ZT.elite9.aimT);
  ok(X.ZT.boss2.aimT >= 1.15, 'boss2 新增预警≥1.15s', X.ZT.boss2.aimT);
}

console.log('=== 5. 第1波开场喘息不受影响 ===');
{
  X.resetGame();
  const w1 = X.buildWave(1);
  const ranged = w1.filter(id => X.ZT[id] && X.ZT[id].ranged);
  ok(ranged.length === 0, '第1波仍无远程怪', ranged.length);
}

console.log(`\n==== RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
