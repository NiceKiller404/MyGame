/* 临时校验：在 VM 中加载游戏主脚本，验证节奏 / 天赋树 / 局外经验 / DOM 引用 */
const fs = require('fs'), vm = require('vm');
const path = require('path').join(__dirname,'..','僵尸防线3D_Demo.html');
const html = fs.readFileSync(path, 'utf8');
const re = /<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi;
let m, blocks = [];
while ((m = re.exec(html))) blocks.push(m[1]);
const code = blocks[2];

/* ---- 万能对象：让顶层 Three.js / DOM 初始化不抛错 ---- */
function U() {
  const f = function () {};
  return new Proxy(f, {
    get(t, k) {
      if (k === 'length') return 0;
      if (k === Symbol.iterator) return function* () {};
      if (k === Symbol.toPrimitive) return () => 1;
      if (k === 'then') return undefined;
      return U();
    },
    set() { return true; },
    apply() { return U(); },
    construct() { return U(); },
    has() { return true; }
  });
}
const noop = () => {};
function makeEl(id) {
  const style = new Proxy({}, {
    get(t, k) { return k === 'setProperty' ? noop : (t[k] === undefined ? '' : t[k]); },
    set(t, k, v) { t[k] = v; return true; }
  });
  return {
    id: id || '', style,
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    dataset: {}, innerHTML: '', textContent: '', value: '', checked: false,
    children: [], offsetWidth: 100, clientWidth: 1200, clientHeight: 800,
    appendChild(c) { this.children.push(c); return c; },
    removeChild(c) { return c; }, insertBefore(c) { return c; },
    querySelectorAll() { return []; }, querySelector() { return null; },
    addEventListener: noop, removeEventListener: noop,
    setPointerCapture: noop, releasePointerCapture: noop,
    getBoundingClientRect() { return { left: 0, top: 0, width: 1200, height: 800, right: 1200, bottom: 800 }; },
    getContext() { return null; },
    remove: noop, focus: noop, blur: noop, click: noop,
    setAttribute: noop, getAttribute() { return null; }
  };
}
const elCache = {};
const document = {
  getElementById(id) { return elCache[id] || (elCache[id] = makeEl(id)); },
  createElement(tag) { return makeEl('#' + tag); },
  querySelector() { return makeEl('q'); }, querySelectorAll() { return []; },
  addEventListener: noop, removeEventListener: noop,
  body: makeEl('body'), documentElement: makeEl('html'), hidden: false
};
const localStorage = { _d: {}, getItem(k) { return this._d[k] || null; }, setItem(k, v) { this._d[k] = String(v); }, removeItem(k) { delete this._d[k]; } };
const THREE = new Proxy({ REVISION: '160' }, { get(t, k) { return (k in t) ? t[k] : U(); } });
function AudioCtx() {
  return {
    createOscillator: () => ({ connect: noop, start: noop, stop: noop, frequency: { setValueAtTime: noop, exponentialRampToValueAtTime: noop }, type: '' }),
    createGain: () => ({ connect: noop, gain: { setValueAtTime: noop, exponentialRampToValueAtTime: noop, linearRampToValueAtTime: noop, value: 0 } }),
    destination: {}, currentTime: 0, resume: noop, close: noop, state: 'running'
  };
}
const window = {
  THREE, addEventListener: noop, removeEventListener: noop,
  devicePixelRatio: 1, innerWidth: 1200, innerHeight: 800,
  requestAnimationFrame: noop, cancelAnimationFrame: noop,
  localStorage, setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
  AudioContext: AudioCtx, webkitAudioContext: AudioCtx
};
const sandbox = {
  window, document, localStorage, console, THREE,
  requestAnimationFrame: noop, cancelAnimationFrame: noop,
  setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
  navigator: { userAgent: 'node' }, location: { href: 'file:///demo.html' },
  performance: { now: () => 0 }, alert: noop,
  innerWidth: 1200, innerHeight: 800, devicePixelRatio: 1,
  addEventListener: noop, removeEventListener: noop,
  getComputedStyle: () => ({}), matchMedia: () => ({ matches: false, addEventListener: noop }),
  screen: { width: 1920, height: 1080 }, history: { pushState: noop, replaceState: noop },
  Image: function () { return makeEl('img'); }, Audio: function () { return { play: noop, pause: noop }; },
  atob, btoa
};
vm.createContext(sandbox);
const exportCode = `
;var __X = {
  waveTempo, buildWave, waveTotal, TEMPO_NAME,
  TALENT_NODES, TALENT_EDGES, TALENT_NODE_BY_ID, BRANCH_B, ATTR_POOL, SKILL_IDS,
  talentRank, applyTalents, skillArea, skillPow, shapeOn, nodeMax, needMet,
  metaNeed, metaAddExp, META, G, CHAPTERS, CFG, ZT, TALENT_DEFS,
  renderTalentTree, investTalent, showTalentInfo, resetTalents,
  HERO_MESH, heroGeometry
};`;
try {
  vm.runInContext(code + exportCode, sandbox, { filename: 'game.js' });
} catch (e) {
  console.log('VM_RUN_ERROR:', e.message);
  console.log((e.stack || '').split('\n').slice(0, 8).join('\n'));
  process.exit(1);
}
const X = sandbox.__X;

/* ---- 断言框架 ---- */
let pass = 0, fail = 0;
const ok = (cond, name, extra) => { if (cond) { pass++; } else { fail++; console.log('  FAIL:', name, extra === undefined ? '' : JSON.stringify(extra)); } };
const approx = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-6);

console.log('=== A. 关卡节奏 ===');
X.G.chapter = 0; X.G.diff = X.CHAPTERS[0];
const T = X.waveTotal();
ok(T === 10, '第1关 10 波', T);
const tiers = [], counts = [], gaps = [];
for (let n = 1; n <= T; n++) {
  const tp = X.waveTempo(n);
  tiers.push(tp.tier); gaps.push(tp.gap);
  counts.push(X.buildWave(n).length);
}
ok(tiers.join(',') === '1,1,1,1,2,0,1,1,1,3', '第1关节奏档位序列', tiers);
ok(tiers.includes(0) && tiers.includes(2) && tiers.includes(3), '含喘息/高压/总攻三档');
ok(gaps[4] < gaps[5], '高压波刷怪比喘息波更密', [gaps[4], gaps[5]]);
ok(counts[5] < counts[4], '高压后出现回落（波谷）', counts.slice(4, 7));
const early = (counts[0] + counts[1] + counts[2]) / 3;
const late = (counts[T - 3] + counts[T - 2] + counts[T - 1]) / 3;
ok(late > early * 1.8, '后段数量显著高于前段（前松后紧）', { early, late, ratio: +(late / early).toFixed(2) });
ok(counts.every(c => c >= 4 && c <= 212), '每波数量在合法区间', counts);
// 第 3 关起：精英波 5 / 8 并入高压
X.G.chapter = 2; X.G.diff = X.CHAPTERS[2];
const t3 = []; for (let n = 1; n <= X.waveTotal(); n++) t3.push(X.waveTempo(n).tier);
ok(t3[4] === 2 && t3[7] === 2 && t3[5] === 0, '第3关 5/8 波高压、6 波喘息', t3);
// 20 波关卡：多轮起伏
X.G.chapter = 29; X.G.diff = X.CHAPTERS[29];
const T20 = X.waveTotal();
ok(T20 === 20, '第30关 20 波', T20);
const t20 = []; for (let n = 1; n <= T20; n++) t20.push(X.waveTempo(n).tier);
const surgeCount = t20.filter(t => t === 2 || t === 3).length;
const restCount = t20.filter(t => t === 0).length;
ok(surgeCount >= 4 && restCount >= 3, '长关卡有多轮波峰与喘息', { surgeCount, restCount, t20 });
ok(t20[T20 - 1] === 3, '最终波为总攻');
// 第 1 波不出远程
X.G.chapter = 9; X.G.diff = X.CHAPTERS[9];
const w1 = X.buildWave(1);
const rangedIds = w1.filter(id => X.ZT[id] && X.ZT[id].ranged);
ok(rangedIds.length === 0, '第1波开场喘息无远程怪', rangedIds.length);

console.log('=== B. 天赋树结构 ===');
const nodes = X.TALENT_NODES, byId = X.TALENT_NODE_BY_ID;
const minor = nodes.filter(n => n.minor);
const attrNodes = nodes.filter(n => n.type === 'attr');
ok(minor.length === 78, '属性小点共 78 个', minor.length);
ok(attrNodes.length === 78, '属性节点共 78 个', attrNodes.length);
ok(minor.every(n => n.icon === ''), '属性小点无 Icon');
ok(minor.every(n => n.key && typeof n.per === 'number'), '属性小点均带 key/per');
ok(nodes.filter(n => !n.minor && !n.icon).length === 0, '非小点节点均保留 Icon');
ok(Object.keys(byId).length === nodes.length, '节点 id 无重复', { ids: Object.keys(byId).length, nodes: nodes.length });
ok(X.TALENT_EDGES.length === nodes.length - 1, '每个节点恰有一条入边', X.TALENT_EDGES.length);
ok(X.TALENT_EDGES.every(e => byId[e.from] && byId[e.to]), '所有连线端点存在');
// 每技能两个中级分支 + 两个终极
let branchOk = true, ultOk = true, iconOk = true;
for (const sid of X.SKILL_IDS) {
  const a = byId['f_' + sid], b = byId['f2_' + sid];
  const ua = byId['u_' + sid], ub = byId['u2_' + sid];
  if (!a || !b || a.type !== 'shape' || b.type !== 'shapeB') branchOk = false;
  if (!ua || !ub || ua.need[0] !== 'f_' + sid || ub.need[0] !== 'f2_' + sid) ultOk = false;
  if (!a.icon || !b.icon || !ua.icon || !ub.icon) iconOk = false;
}
ok(branchOk, '每技能中级拆成 A/B 两个分支');
ok(ultOk, '每分支各自延伸一个终极节点');
ok(iconOk, '所有形态/终极节点保留 Icon');
ok(X.SKILL_IDS.every(sid => !!X.BRANCH_B[sid]), 'BRANCH_B 覆盖全部技能');
ok(attrNodes.filter(n => n.need[0] === 'core').length === 8, '中枢 8 个无前置属性点');
ok(byId['h_0'] && X.needMet(byId['h_0']), '中枢属性点无需前置即可投放');
ok(byId['p_explosion_0_1'].need[0] === 'p_explosion_0_0', '属性星链依次前置形成路径');
// 旧存档 id 全部保留
ok(['a_explosion', 'n_explosion', 'f_explosion', 'u_explosion', 'explosion'].every(id => !!byId[id]), '旧存档节点 id 保留');

console.log('=== C. 天赋效果换算 ===');
for (const k of Object.keys(X.META.talents)) delete X.META.talents[k];
let t0 = X.applyTalents();
ok(approx(t0.dmg, 1) && approx(t0.cd, 1) && approx(t0.power, 1) && approx(t0.skill.explosion, 1), '未分配时无加成');
ok(t0.shape.explosion.b === 0 && t0.shape.explosion.b2 === 0, '未分配时 B 分支无效果');
// 投 1 点 B 分支
X.META.talents['f2_explosion'] = 1;
let t1 = X.applyTalents();
ok(approx(t1.skill.explosion, 1.25), 'B 分支使该技能伤害 +25%', t1.skill.explosion);
ok(t1.shape.explosion.b === 1, 'shape 记录 B 分支等级');
X.G.tal = t1;
ok(approx(X.skillArea('explosion'), 1.18), 'B 分支范围倍率 +18%', X.skillArea('explosion'));
ok(approx(X.skillPow('explosion'), 1.25), 'B 分支经 skillPow 生效');
X.META.talents['u2_explosion'] = 1;
let t2 = X.applyTalents(); X.G.tal = t2;
ok(approx(t2.skill.explosion, 1.7), 'B 分支 + 终极 B 伤害 +70%', t2.skill.explosion);
ok(approx(X.skillArea('explosion'), 1.46), 'B 分支 + 终极 B 范围 +46%', X.skillArea('explosion'));
// 属性小点累加
for (const k of Object.keys(X.META.talents)) delete X.META.talents[k];
const dmgNode = attrNodes.find(n => n.key === 'dmg' && n.need[0] !== 'core');
X.META.talents[dmgNode.id] = 2;
let t3a = X.applyTalents();
ok(approx(t3a.dmg, 1 + dmgNode.per * 2), '属性小点按 per 累加', { id: dmgNode.id, per: dmgNode.per, dmg: t3a.dmg });
const cdNode = attrNodes.find(n => n.key === 'cd');
X.META.talents[cdNode.id] = 2;
let t3b = X.applyTalents();
ok(t3b.cd < 1 && t3b.cd >= 0.40, '冷却类属性点生效且不破下限', t3b.cd);
for (const k of Object.keys(X.META.talents)) delete X.META.talents[k];

console.log('=== D. 局外经验节奏 ===');
const needs = []; for (let lv = 1; lv <= 30; lv++) needs.push(X.metaNeed(lv));
ok(needs[0] === 260 && needs[1] === 343, '前两级门槛抬高', needs.slice(0, 2));
ok(needs.every((v, i) => i === 0 || v > needs[i - 1]), '门槛单调递增');
const marginal = needs.slice(1).map((v, i) => v - needs[i]);
ok(marginal.every((v, i) => i === 0 || v >= marginal[i - 1]), '边际增量温和递增（非暴涨）');
ok(needs[29] / needs[0] < 26, '30 级门槛相对 1 级倍数可控', +(needs[29] / needs[0]).toFixed(2));
// 模拟：第 1 关胜利 → 只升 1 级（不连升）
function simGain(chapter, wave, kills, win) {
  return Math.round((50 + wave * 9 + kills * .65 + (win ? 75 : 0)) * (1 + chapter * .07));
}
const g1 = simGain(0, 10, 459, true);
const g30 = simGain(29, 20, 2300, true);
ok(g1 < X.metaNeed(1) + X.metaNeed(2), '第1关单局收益不足以连升 2 级', { g1, need1plus2: X.metaNeed(1) + X.metaNeed(2) });
ok(g1 > X.metaNeed(1), '第1关单局可升 1 级', { g1, need1: X.metaNeed(1) });
const ratio1 = g1 / X.metaNeed(1), ratio30 = g30 / X.metaNeed(25);
ok(ratio30 > 0.7 && ratio30 < 2.2, '后期单局收益 / 高等级门槛 处于合理区间', { ratio1: +ratio1.toFixed(2), ratio30: +ratio30.toFixed(2), g30, need25: X.metaNeed(25) });
ok(ratio1 < 2.2, '前期不会一局连升过多', ratio1);
// 升级循环本身正常
X.META.level = 1; X.META.exp = 0; X.META.points = 0;
const ups = X.metaAddExp(g1);
ok(X.META.level === 2 && ups.length === 1 && X.META.points === 1, 'metaAddExp 结算正确', { level: X.META.level, ups, points: X.META.points });

console.log('=== E. DOM / 离线完整性 ===');
const ids = [...code.matchAll(/getElementById\(\s*'([A-Za-z][\w-]*)'\s*\)/g)].map(mm => mm[1]);
const missing = [...new Set(ids)].filter(id => !new RegExp('\\bid=["\\\']' + id + '["\\\']').test(html));
ok(missing.length === 0, '所有静态 getElementById 引用均存在', missing);
ok((html.match(/<script[^>]*\bsrc=/gi) || []).length === 0, '无 script src 外链');
ok((html.match(/<link[^>]*\bhref=/gi) || []).length === 0, '无 link href 外链');
ok(!/importmap|type="module"|import \* as THREE/.test(html), '无 importmap / module / ESM import');
ok(/Three\.js r160/.test(html), 'Three.js r160 仍完整内联');

console.log('=== F. 天赋树渲染 / 交互冒烟 ===');
X.META.points = 3;
let renderErr = null;
try { X.renderTalentTree(); } catch (e) { renderErr = e.message; }
ok(!renderErr, 'renderTalentTree 不抛错', renderErr);
const world = elCache['talentWorld'];
ok(world.children.length === nodes.length, '渲染出全部节点', world.children.length);
const minorEls = world.children.filter(e => e.className.indexOf('minor') >= 0);
const bigEls = world.children.filter(e => e.className.indexOf('minor') < 0);
ok(minorEls.length === 78, '渲染出 78 个小点', minorEls.length);
ok(minorEls.every(e => e.innerHTML.indexOf('class="ic"') < 0 && e.innerHTML.indexOf('class="nm"') < 0), '小点无 Icon / 无名称');
ok(bigEls.every(e => e.innerHTML.indexOf('class="ic"') >= 0), '大节点均渲染 Icon');
X.META.points = 2;
X.investTalent('h_0');
ok(X.talentRank('h_0') === 1 && X.META.points === 1, '中枢小点可投放且正确扣点', { rank: X.talentRank('h_0'), points: X.META.points });
X.showTalentInfo('h_0');
ok(elCache['talentInfo'].innerHTML.indexOf('undefined') < 0, '小点信息面板无 undefined');
X.resetTalents();
ok(X.META.points > 1 && X.talentRank('h_0') === 0, '重置返还点数', { points: X.META.points });

console.log('=== G. 天赋树几何排布 ===');
const rad = n => n.type === 'core' ? 39 : (n.type === 'start' ? 35 : (n.minor ? 12 : 31));
const overlaps = [];
for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
  const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
  if (d < rad(a) + rad(b)) overlaps.push({ a: a.id, b: b.id, d: +d.toFixed(1), need: rad(a) + rad(b) });
}
ok(overlaps.length === 0, '139 个节点两两无重叠', overlaps.slice(0, 8));
const maxR = Math.max(...nodes.map(n => Math.hypot(n.x, n.y) + rad(n)));
ok(maxR <= 720, '节点均在连线画布 ±720 范围内', +maxR.toFixed(1));

console.log('=== H. 角色模型数据（主角骨架.FBX）===');
ok(X.HERO_MESH.count === 3500, 'HERO_MESH 顶点数 3500', X.HERO_MESH.count);
ok(X.HERO_MESH.posScale > 0 && X.HERO_MESH.posScale < 1e-3, 'posScale 量化系数合理', X.HERO_MESH.posScale);
ok(typeof X.HERO_MESH.pos === 'string' && typeof X.HERO_MESH.nrm === 'string' && typeof X.HERO_MESH.idx === 'string', 'pos/nrm/idx 均为 base64 字符串');
const hg = X.heroGeometry();
ok(!!hg, 'heroGeometry() 在 U 桩下不抛异常');

console.log(`\n==== RESULT: ${pass} passed, ${fail} failed ====`);
console.log('节奏示例 第1关数量序列:', counts.join(','));
console.log('节奏示例 第1关档位序列:', tiers.join(','), '(0喘息 1常规 2高压 3总攻)');
console.log('局外门槛 LV1/2/5/10/20/30:', [1, 2, 5, 10, 20, 30].map(l => X.metaNeed(l)).join(' / '));
console.log('天赋节点总数:', nodes.length, ' 属性小点:', minor.length, ' 连线:', X.TALENT_EDGES.length);
process.exit(fail ? 1 : 0);
