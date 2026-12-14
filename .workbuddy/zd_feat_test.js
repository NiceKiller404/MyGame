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
   新功能专项：角色放大 / 控制体型衰减 / 移速分层 / 射速-20%
   天赋树末端化 / 芯片四品质 / 芯片合成 / 掉落1~3
   ============================================================ */
const exportCode = `
;var __X = {
  CFG, HEROES, ZT, META, CHAPTERS, G,
  buildTurretFor, heroGeometry, ctrlResist, makeZombie, spawnZombie, updateMagnets:updateFX,
  CHIP_Q, CHIP_Q_KEYS, rollAffixes, rollQuality, rollChip, grantChips,
  fuseChips, fuseQuality, chipQ, chipPlacement, saveMeta,
  TALENT_NODES, TALENT_EDGES, TALENT_NODE_BY_ID, needMet,
  endGame, startGame, resetGame, applyTalents, waveTotal
};
;Object.defineProperty(__X,'LOCAL_IDX',{get(){return LOCAL_IDX;},enumerable:true});`;
try {
  vm.runInContext(code + exportCode, sandbox, { filename: 'feat.js' });
} catch (e) {
  console.log('VM_RUN_ERROR:', e.message);
  console.log((e.stack || '').split('\n').slice(0, 10).join('\n'));
  process.exit(1);
}
const X = sandbox.__X;
let pass = 0, fail = 0;
const ok = (c, n, x) => { if (c) pass++; else { fail++; console.log('  FAIL:', n, x === undefined ? '' : JSON.stringify(x)); } };
const approx = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-6);

console.log('=== 1. 角色模型放大 ===');
{
  const t = X.G.players[0].turret;
  ok(t && t.body, '炮台含角色本体');
  ok(approx(t.body.scale.x, 1.25) && approx(t.body.scale.y, 1.25), '角色本体放大 1.25 倍', [t.body.scale.x, t.body.scale.y]);
  ok(approx(t.barrelTip.position.y, 1.24 * 1.25), '炮口锚点随放大同步上移', t.barrelTip.position.y);
  ok(t.barrelTip.parent === t.head, '炮口仍挂在 head 下（瞄准契约不变）');
}

console.log('=== 2. 控制技能按体型衰减 ===');
{
  const small = { grp: { scale: { x: 0.6 } } }, normal = { grp: { scale: { x: 1 } } }, big = { grp: { scale: { x: 2.5 } } };
  const rs = X.ctrlResist(small), rn = X.ctrlResist(normal), rb = X.ctrlResist(big);
  ok(approx(rn, 1), '普通体型抗性=1', rn);
  ok(rb < rn && rn <= rs, '体型越大抗性越低（小怪不增强）', [rs, rn, rb]);
  ok(rb < 0.3, '大体型 Boss 抗性显著衰减', rb);
  // 源码确认三处控制点均乘抗性
  ok(/const pull=3\.2\*ctrlResist\(z\)/.test(code), '引力场拉力乘体型抗性');
  ok(/durF\*ctrlResist\(z\)/.test(code), '冰暴冻结乘体型抗性');
  ok(/\.25\*ctrlResist\(h\.z\)/.test(code), '电磁冻结乘体型抗性');
}

console.log('=== 3. 怪物移速分层 ===');
{
  const speeds = Object.values(X.ZT).map(d => d.speed);
  const min = Math.min(...speeds), max = Math.max(...speeds);
  ok(max / min >= 8, '最快/最慢移速差距 ≥8 倍', +(max / min).toFixed(1));
  ok(X.ZT.stalker.speed >= 5 && X.ZT.fast.speed >= 4.5, '高速怪明显提速', [X.ZT.stalker.speed, X.ZT.fast.speed]);
  ok(X.ZT.bloated.speed <= 0.6 && X.ZT.tank.speed <= 0.75, '重甲怪明显减速', [X.ZT.bloated.speed, X.ZT.tank.speed]);
  const spread = new Set(speeds).size;
  ok(spread >= 18, '移速取值足够分散（≥18 档）', spread);
}

console.log('=== 4. 射速降低 20% ===');
{
  ok(approx(X.CFG.fireInterval, 0.25), 'CFG 基准间隔 0.20→0.25', X.CFG.fireInterval);
  ok(approx(X.HEROES.fortress.fireInterval, 0.35), '堡垒间隔 .28→.35', X.HEROES.fortress.fireInterval);
  ok(approx(X.HEROES.ranger.fireInterval, 0.15), '游侠间隔 .12→.15', X.HEROES.ranger.fireInterval);
  ok(approx(X.CFG.fireInterval / 0.20, 1.25), '间隔增大 25% 即射速降低 20%');
}

console.log('=== 5. 天赋树重要节点末端化 ===');
{
  const N = X.TALENT_NODE_BY_ID;
  ok(N['n_explosion'].need[0] === 'p_explosion_0_2', '数值节点前置为属性星链末端（属性作路过点）', N['n_explosion'].need);
  ok(N['f_explosion'].need[0] === 'a_explosion', '形态A前置为属性点', N['f_explosion'].need);
  ok(N['f2_explosion'].need[0] === 'p_explosion_1_2', '形态B前置为属性星链', N['f2_explosion'].need);
  ok(N['u_explosion'].need[0] === 'f_explosion', '终极仍在形态之后（树末端）', N['u_explosion'].need);
  ok(N['a_explosion'].need[0] === 'explosion', '属性点挂在起点下作过渡', N['a_explosion'].need);
  ok(X.TALENT_NODES.length === 139, '节点总数 139（新增闪电链，旧 id 不变）', X.TALENT_NODES.length);
  // 前置链可达性：给足点数后沿链逐一点亮，末端终极应可达
  const oldPts = X.META.points; X.META.points = 999;
  const oldTal = Object.assign({}, X.META.talents);
  const chain = ['explosion','a_explosion','p_explosion_1_0','p_explosion_1_1','p_explosion_1_2','f2_explosion','u2_explosion'];
  let chainOk = true;
  for (const id of chain) {
    const n = X.TALENT_NODE_BY_ID[id];
    if (!X.needMet(n)) { chainOk = false; break; }
    X.META.talents[id] = 1;
  }
  ok(chainOk, '属性路过→形态→终极前置链完整可达', chain.filter(id => X.TALENT_NODE_BY_ID[id] && X.needMet(X.TALENT_NODE_BY_ID[id])));
  X.META.talents = oldTal; X.META.points = oldPts;
  // 几何无重叠
  const rad = n => n.type === 'core' ? 39 : (n.type === 'start' ? 35 : (n.minor ? 12 : 31));
  let overlaps = 0;
  for (let i = 0; i < X.TALENT_NODES.length; i++) for (let j = i + 1; j < X.TALENT_NODES.length; j++) {
    const a = X.TALENT_NODES[i], b = X.TALENT_NODES[j];
    if (Math.hypot(a.x - b.x, a.y - b.y) < rad(a) + rad(b)) overlaps++;
  }
  ok(overlaps === 0, '139 节点无重叠', overlaps);
}

console.log('=== 6. 芯片四品质与词条规则 ===');
{
  const Q = X.CHIP_Q;
  ok(['blue','purple','gold','red'].every(k => !!Q[k]), '四品质齐全');
  ok(Q.blue.min === 1 && Q.blue.max === 2, '蓝 1~2 词条');
  ok(Q.purple.min === 2 && Q.purple.max === 3, '紫 2~3 词条');
  ok(Q.gold.min === 4 && Q.gold.max === 4, '金 4 词条');
  ok(Q.red.min === 3 && Q.red.max === 4, '红 3~4 词条');
  const cntOk = ['blue','purple','gold','red'].every(q => {
    for (let i = 0; i < 200; i++) {
      const a = X.rollAffixes(q);
      if (a.length < Q[q].min || a.length > Q[q].max) return false;
      if (q === 'red' && !a.some(x => ['skill','shape','start'].includes(x.key))) return false;
      if (new Set(a.map(x => x.key)).size !== a.length) return false;
    }
    return true;
  });
  ok(cntOk, '各品质词条数合规 + 红色必含技能词缀 + 无重复');
  // 非 Boss 不出红
  let redFromNormal = 0;
  for (let i = 0; i < 500; i++) if (X.rollQuality(false) === 'red') redFromNormal++;
  ok(redFromNormal === 0, '普通掉落不出红品质', redFromNormal);
  let redFromBoss = 0;
  for (let i = 0; i < 500; i++) if (X.rollQuality(true) === 'red') redFromBoss++;
  ok(redFromBoss > 0, 'Boss 掉落可出红品质', redFromBoss);
  ok(X.rollChip({quality:'gold'}).q === 'gold', '可指定品质生成芯片');
}

console.log('=== 7. 芯片合成 ===');
{
  // 清空存档并造两枚蓝芯片
  X.META.chips.length = 0; X.META.core.length = 0;
  const a = X.rollChip({quality:'blue'}), b = X.rollChip({quality:'blue'});
  a.uid = 'fa'; b.uid = 'fb'; X.META.chips.push(a, b);
  let redMade = 0, fused = 0;
  for (let i = 0; i < 400; i++) {
    X.META.chips.length = 0;
    const c1 = X.rollChip({quality:'blue'}), c2 = X.rollChip({quality:'blue'});
    c1.uid = 'x1'; c2.uid = 'x2'; X.META.chips.push(c1, c2);
    const res = X.fuseChips('x1','x2');
    if (!res.ok) continue;
    fused++;
    if (res.chip.q === 'red') redMade++;
    if (X.META.chips.length !== 1) { ok(false, '合成后应只剩一枚'); break; }
  }
  ok(fused > 300, '两枚芯片可正常合成', fused);
  ok(redMade === 0, '合成绝不产出红品质', redMade);
  // 升阶概率偏低
  let up = 0, n = 1000;
  for (let i = 0; i < n; i++) if (X.fuseQuality('blue','blue') !== 'blue') up++;
  ok(up / n < 0.3, '蓝+蓝升阶概率 <30%', +(up / n).toFixed(3));
  // 红色不可参与合成
  X.META.chips.length = 0;
  const r1 = X.rollChip({quality:'red'}), r2 = X.rollChip({quality:'blue'});
  r1.uid='r1'; r2.uid='r2'; X.META.chips.push(r1,r2);
  const blocked = X.fuseChips('r1','r2');
  ok(!blocked.ok && /Boss/.test(blocked.error), '红色芯片禁止合成', blocked.error);
  X.META.chips.length = 0;
}

console.log('=== 8. 掉落数量 1~3 ===');
{
  ok(/const n=1\+Math\.floor\(Math\.random\(\)\*3\)/.test(code), '掉落数量使用 1+floor(rand*3)');
  ok(/grantChips\(n,\{boss:!!ch\.gate\}\)/.test(code), 'Boss 关带 boss 标记以产出红色');
}

console.log(`\n==== RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
