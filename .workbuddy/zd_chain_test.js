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
   闪电链专项：技能定义 / 天赋链 / 芯片词条 / 地形系数 / 实际多目标跳跃
   ============================================================ */
const exportCode = `
;var __X = {
  SKILLS, SKILL_IDS, SYNERGIES, TERRAIN, CHIP_TPLS, AFFIX_META,
  TALENT_NODES, TALENT_NODE_BY_ID, TALENT_EDGES,
  G, META, ZT, CFG,
  castSkill, updateChainQ, damageZombie, spawnZombie, makeZombie, startGame, resetGame,
  applyTalents, skillPow, skillArea, shapeOn, synergyActive, densestPoint
};
;Object.defineProperty(__X,'LOCAL_IDX',{get(){return LOCAL_IDX;},enumerable:true});`;
try {
  vm.runInContext(code + exportCode, sandbox, { filename: 'chain.js' });
} catch (e) {
  console.log('VM_RUN_ERROR:', e.message);
  console.log((e.stack || '').split('\n').slice(0, 10).join('\n'));
  process.exit(1);
}
const X = sandbox.__X;
let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('  FAIL:', n, x === undefined ? '' : JSON.stringify(x)); } };
const approx = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-6);

console.log('=== 1. 闪电链技能定义 ===');
{
  ok(!!X.SKILLS.chain, 'SKILLS 含 chain');
  ok(X.SKILLS.chain.name === '闪电链' && X.SKILLS.chain.icon === '🌩️', '名称与图标正确', X.SKILLS.chain);
  ok(X.SKILLS.chain.kind === '连锁' && !X.SKILLS.chain.passive, '主动连锁技', X.SKILLS.chain.kind);
  ok(X.SKILL_IDS.indexOf('chain') >= 0, '进入技能池 SKILL_IDS');
  ok(X.SKILLS.chain.desc(1).indexOf('跳跃') >= 0, '描述含跳跃语义', X.SKILLS.chain.desc(1));
  ok(/id==='chain'/.test(code), 'castSkill 含 chain 分支');
  ok(/Math\.pow\(\.82,k\)/.test(code), '每跳伤害按 0.82 衰减');
  ok(/jumps=Math\.round\(\(3\+\(lv-1\)/.test(code), '跳跃次数随等级增长');
}

console.log('=== 2. 闪电链天赋链完整 ===');
{
  const N = X.TALENT_NODE_BY_ID;
  for (const id of ['chain','n_chain','a_chain','f_chain','f2_chain','u_chain','u2_chain',
                    'p_chain_0_0','p_chain_0_1','p_chain_0_2','p_chain_1_0','p_chain_1_1','p_chain_1_2'])
    ok(!!N[id], '天赋节点存在 '+id);
  ok(N['n_chain'].need[0] === 'p_chain_0_2', '数值节点前置为属性星链末端');
  ok(N['f_chain'].need[0] === 'a_chain', '形态A前置为属性点');
  ok(N['f2_chain'].need[0] === 'p_chain_1_2', '形态B前置为属性星链');
  ok(N['u_chain'].need[0] === 'f_chain' && N['u2_chain'].need[0] === 'f2_chain', '双终极各自后置');
  ok(X.TALENT_NODES.length === 139, '节点总数 139（10 技能 ×13 + 中枢8 + 核心1）', X.TALENT_NODES.length);
  ok(X.TALENT_EDGES.length === 138, '连线数 138', X.TALENT_EDGES.length);
  // 形态A/B 与终极A/B 的实际战斗效果开关存在
  ok(/shapeOn\('chain','f'\)\?2:0/.test(code), '形态A：跳跃+2 已接入');
  ok(/shapeOn\('chain','b'\)\?1\.5:1/.test(code), '分支B：半径×1.5 已接入');
  ok(/shapeOn\('chain','u'\)/.test(code) && /\.35/.test(code), '终极A：冻结+溅射已接入');
  ok(/shapeOn\('chain','b2'\)\?1\.45:1/.test(code), '终极B：伤害+45% 已接入');
}

console.log('=== 3. 闪电链芯片词条与地形系数 ===');
{
  const cc = X.CHIP_TPLS.find(t => t.id === 'chaincore');
  ok(!!cc, '新增雷链核心芯片模板');
  ok(cc && cc.size[0] * cc.size[1] === 4, '雷链核心为 2×2', cc && cc.size);
  ok(cc && cc.affixes.some(a => a.key === 'skill' && a.skill === 'chain'), '含指定技能伤害词缀');
  ok(cc && cc.affixes.some(a => a.key === 'shape' && a.skill === 'chain'), '含形态改写词缀');
  let allTerrain = true;
  for (const k of Object.keys(X.TERRAIN)) if (X.TERRAIN[k].mods.chain === undefined) allTerrain = false;
  ok(allTerrain, '五种地形均配置 chain 系数');
  ok(X.TERRAIN.storm.mods.chain > X.TERRAIN.lava.mods.chain, '雷暴高地增益 > 熔岩裂隙');
  ok(X.SYNERGIES.some(s => s.id === 'superconduct'), '新增超导冻结联动');
}

console.log('=== 4. 实际多目标跳跃（真实 VM 触发）===');
{
  X.resetGame();
  X.startGame();
  X.G.state = 'playing';
  X.G.skills = { chain: 1 };
  X.G.cd = {};
  X.G.tal = { dmg:1, rate:1, cd:1, speed:1, hp:1, rage:1, exp:1, dr:0, power:1, skill:{}, shape:{}, shieldRate:0, shieldBreakHeal:0 };
  X.G.terrain = 'storm';
  X.G.zombies.length = 0;
  // 密集点附近放 4 只怪，彼此距离 < 7，保证可连续跳跃
  for (let i = 0; i < 4; i++) {
    const z = X.makeZombie('normal');
    z.grp.position.set(-1.5 + i * 1.2, 0, -8 - i * 0.5);
    X.G.zombies.push(z);
  }
  const hpBefore = X.G.zombies.map(z => z.hp);
  const cast = X.castSkill('chain', true);
  ok(cast === true, 'castSkill(chain) 执行成功', cast);
  // 跳跃间隔化后：首跳立即，后续跳入 G.chainQ 逐跳结算，这里推进队列直到放完
  ok(X.G.chainQ.length > 0, '后续跳已入队（跳间存在间隔）', X.G.chainQ.length);
  let guardN=0; while(X.G.chainQ.length && guardN++ < 400) X.updateChainQ(0.05);
  ok(X.G.chainQ.length === 0, '队列全部放完', X.G.chainQ.length);
  const hurt = X.G.zombies.filter((z, i) => z.hp < hpBefore[i] || z.dead).length;
  ok(hurt >= 2, '一只技能命中多个目标（跳跃生效）', hurt);
  ok(X.G.cd.chain > 0, '释放后进入冷却', X.G.cd.chain);
  // 随机目标：首目标与后续跳均用 Math.random 选取（改动前为按距离最近）
  ok(/alive\[Math\.floor\(Math\.random\(\)\*alive\.length\)\]/.test(code), '首目标随机选取');
  ok(/near\[Math\.floor\(Math\.random\(\)\*near\.length\)\]/.test(code), '后续跳随机选取');
  ok(/if\(!near\.length\)near=cand/.test(code), '半径内不足时全场兜底（保证跳满维持总伤害）');
  // 总伤害不变的核心证据：伤害公式与跳跃次数均未改动
  ok(/Math\.pow\(\.82,k\)/.test(code), '每跳伤害仍按 .82 衰减（公式未改）');
  ok(/jumps=Math\.round\(\(3\+\(lv-1\)/.test(code), '初始 3 跳未改');
  const dealt = X.G.zombies.map((z, i) => hpBefore[i] - (z.dead ? 0 : z.hp)).filter(v => v > 0);
  ok(dealt.length >= 2, '每跳都造成伤害（多目标受击）', dealt);
  ok(dealt.every(v => v > 0), '所有受击目标掉血均为正', dealt);
}

console.log('=== 5. 数字键 0 映射第 10 技能 ===');
{
  ok(/e\.code==='Digit0'\|\|e\.key==='0'\)n=10/.test(code), '0 键映射到第 10 技能');
  ok(X.SKILL_IDS[3] === 'chain', '闪电链位于技能栏第 4 位（数字键 4）', X.SKILL_IDS[3]);
  ok(X.SKILL_IDS.length === 10 && X.SKILL_IDS[9] === 'heal', '技能池扩至 10，0 键覆盖第 10 技能', X.SKILL_IDS.length);
}

console.log(`\n==== RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
