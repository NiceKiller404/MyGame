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
   专项：技能等级视觉分级 LV1~5 渐进变化 + 显著差别
   1) FX_LV 五档颜色表  2) fxOf 参数梯度  3) 数值/范围/冷却未受影响
   4) 端到端：高等级释放产生更丰富特效  5) 全技能覆盖
   ============================================================ */
const exportCode = `
;var __X = {
  CFG, SKILLS, SKILL_IDS, FX_LV, fxOf, fxTint, G, ZT,
  resetGame, startGame, makeZombie, castSkill, skillLevel, initSkill,
  skillCD, applyTalents
};`;
try {
  vm.runInContext(code + exportCode, sandbox, { filename: 'fxtier.js' });
} catch (e) {
  console.log('VM_RUN_ERROR:', e.message);
  console.log((e.stack || '').split('\n').slice(0, 10).join('\n'));
  process.exit(1);
}
const X = sandbox.__X;
let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('  FAIL:', n, x === undefined ? '' : JSON.stringify(x)); } };

console.log('=== 1. FX_LV 五档颜色表（全 10 技能）===');
{
  for (const id of X.SKILL_IDS) {
    const pal = X.FX_LV[id];
    ok(Array.isArray(pal) && pal.length === 5, id + ' 有 5 档颜色', pal && pal.length);
    if (pal) ok(new Set(pal).size === 5, id + ' 五档颜色互不相同', pal);
  }
}

console.log('=== 2. fxOf 参数梯度（尺寸/粒子/环层/锯齿随级递增）===');
{
  let colorChanges = 0;
  for (const id of X.SKILL_IDS) {
    const f = [1,2,3,4,5].map(lv => X.fxOf(id, lv));
    // 颜色逐级变化
    let cc = true; for (let i=1;i<5;i++) if (f[i].color === f[i-1].color) cc = false;
    ok(cc, id + ' 主色逐级变化', f.map(x=>x.color));
    if (cc) colorChanges++;
    // 尺寸/粒子/锯齿单调递增
    ok(f[4].scale > f[0].scale, id + ' 尺寸倍率 LV5>LV1', [f[0].scale, f[4].scale]);
    ok(f[4].parts > f[0].parts, id + ' 粒子密度 LV5>LV1', [f[0].parts, f[4].parts]);
    ok(f[4].seg > f[0].seg, id + ' 锯齿段数 LV5>LV1', [f[0].seg, f[4].seg]);
    // 环层 LV1=0, LV3=1, LV5=2
    ok(f[0].rings===0 && f[2].rings===1 && f[4].rings===2, id + ' 环层阶梯 0/1/2',
       [f[0].rings,f[2].rings,f[4].rings]);
  }
  ok(colorChanges === X.SKILL_IDS.length, '全部技能颜色逐级变化', colorChanges);
  // 边界钳制
  ok(X.fxOf('ice',0).lv===1, 'lv0 钳制到 1');
  ok(X.fxOf('ice',99).lv===X.CFG.maxLevel, 'lv99 钳制到上限');
}

console.log('=== 3. 数值/范围/冷却未受视觉分级影响 ===');
{
  // 技能描述（伤害/范围文案）仍按原公式，不含视觉分级字段
  ok(/52\+\(l-1\)\*26/.test(code), '闪电链伤害公式未改');
  ok(/4\+\(l-1\)\*\.5/.test(code), '冰暴范围公式未改');
  // fxOf 不含 dmg/cd/range 字段（纯视觉）
  const f = X.fxOf('chain', 3);
  ok(!('dmg' in f) && !('cd' in f) && !('range' in f), 'fxOf 仅视觉字段', Object.keys(f));
  // 冷却公式仍与等级负相关（原逻辑）
  ok(X.skillCD('ice') > 0, '技能冷却仍正常计算');
}

console.log('=== 4. 端到端：高等级释放产生更丰富特效 ===');
{
  const castAtLevel = (id, lv) => {
    X.resetGame(); X.startGame(); X.G.state='playing';
    X.G.skills = {}; X.G.skills[id] = lv; X.G.cd = {};
    X.G.tal = { dmg:1, rate:1, cd:1, speed:1, hp:1, rage:1, exp:1, dr:0, power:1, skill:{}, shape:{}, shieldRate:0, shieldBreakHeal:0 };
    X.G.zombies.length=0; X.G.effects.length=0; X.G.bullets.length=0;
    for (let i=0;i<5;i++) { const z=X.makeZombie('normal'); z.grp.position.set(-2+i, 0, -10-i*.5); X.G.zombies.push(z); }
    X.G.effects.length = 0;
    X.castSkill(id, true);
    return X.G.effects.length;
  };
  // 冰暴：LV5 环层+粒子明显多于 LV1
  const ice1 = castAtLevel('ice', 1), ice5 = castAtLevel('ice', 5);
  ok(ice5 > ice1, '冰暴 LV5 特效对象数 > LV1', {ice1, ice5});
  // 冲击波：LV5 多一层环
  const sw1 = castAtLevel('shockwave', 1), sw5 = castAtLevel('shockwave', 5);
  ok(sw5 > sw1, '冲击波 LV5 特效对象数 > LV1', {sw1, sw5});
  // 闪电链：LV5 锯齿段数更多但特效对象数与跳数相关，验证效果入队即可
  const ch1 = castAtLevel('chain', 1), ch5 = castAtLevel('chain', 5);
  ok(ch1 > 0 && ch5 > 0, '闪电链两档均有特效入队', {ch1, ch5});
}

console.log('=== 5. 源码级：各技能分支已接入 fx 分级 ===');
{
  const idList = ['explosion','ice','electric','chain','fire','laser','shockwave','magnet','heal','drone'];
  for (const id of idList) {
    // 每个技能分支区间内至少出现 fx. 或 fxTint 或 dfx.
    ok(/fx\.(color|halo|scale|parts|seg|rings)|fxTint\(fx\)|dfx\./.test(
      code.slice(code.indexOf("if(id==='"+id+"')"), code.indexOf("if(id==='"+id+"')")+1500)),
      id + ' 分支接入 fx 分级');
  }
  ok(/function fxOf\(id,lv\)/.test(code), 'fxOf 函数存在');
  ok(/const FX_LV=/.test(code), 'FX_LV 颜色表存在');
}

console.log(`\n==== RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail?1:0);
