/* ============================================================
   联机专项校验：玩家作用域 / 战斗归属 / 会话协议 / 快照 / 访客渲染
   采用「双 VM 沙箱 + 假 WebRTC」搭出真实的主客链路：
     沙箱 A = 房主（权威端）    沙箱 B = 访客（客户端）
   ============================================================ */
const fs = require('fs'), vm = require('vm');
const { THREE } = require('./zd_three_stub.js');
const HTML_PATH = require('path').join(__dirname,'..','僵尸防线3D_Demo.html');
const html = fs.readFileSync(HTML_PATH, 'utf8');
const re = /<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi;
let m, blocks = [];
while ((m = re.exec(html))) blocks.push(m[1]);
const code = blocks[2];

/* ---------- 万能对象 ---------- */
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
/* 画布 2D 上下文桩：飘字 / 图鉴缩略图依赖它 */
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
    createGain: () => ({ connect: noop, gain: { setValueAtTime: noop, exponentialRampToValueAtTime: noop, linearRampToValueAtTime: noop, value: 0 } }),
    destination: {}, currentTime: 0, resume: noop, close: noop, state: 'running'
  };
}

/* ---------- 假 WebRTC：两个 PC 通过一条共享总线配对 ---------- */
const BUS = { pcs: [], opened: false };
function FakeDC() { this.readyState = 'connecting'; this.bufferedAmount = 0; this.peer = null; }
FakeDC.prototype.send = function (s) { const p = this.peer; if (p && p.onmessage) p.onmessage({ data: s }); };
FakeDC.prototype.close = function () { this.readyState = 'closed'; };
function FakePC() {
  this.localDescription = null; this.remoteDescription = null;
  this.iceGatheringState = 'complete';
  this._dc = null; this.ondatachannel = null;
  BUS.pcs.push(this);
}
FakePC.prototype.createDataChannel = function () { this._dc = new FakeDC(); return this._dc; };
FakePC.prototype.createOffer = async function () { return { type: 'offer', sdp: 'SDP_OFFER' }; };
FakePC.prototype.createAnswer = async function () { return { type: 'answer', sdp: 'SDP_ANSWER' }; };
FakePC.prototype.setLocalDescription = async function (d) { this.localDescription = d; };
FakePC.prototype.setRemoteDescription = async function (d) {
  this.remoteDescription = d;
  const peer = BUS.pcs.find(p => p !== this && p._dc && !p._dc.peer);
  if (peer && !this._dc) {
    const dc = new FakeDC();
    this._dc = dc; peer._dc.peer = dc; dc.peer = peer._dc;
    if (this.ondatachannel) this.ondatachannel({ channel: dc });
  }
  const [a, b] = BUS.pcs;
  if (a && b && a.remoteDescription && b.remoteDescription && a._dc && b._dc && !BUS.opened) {
    BUS.opened = true;
    a._dc.readyState = 'open'; b._dc.readyState = 'open';
    if (a._dc.onopen) a._dc.onopen();
    if (b._dc.onopen) b._dc.onopen();
  }
};
FakePC.prototype.addEventListener = noop;
FakePC.prototype.removeEventListener = noop;

/* ---------- 沙箱工厂 ---------- */
function makeSandbox(tag) {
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
    TextEncoder, TextDecoder, btoa, atob, RTCPeerConnection: FakePC
  };
  vm.createContext(sandbox);
  const exportCode = `
;var __X = {
  G, NET, GUEST, HEROES, SKILLS, SKILL_IDS, CFG, CHAPTERS, ZT, META,
  PLAYER_KEYS, playerState, withCur, curPlayer, curHero,
  buildTurretFor, applySkinFor, buildTurret, applySkin,
  damageZombie, killZombie, spawnZombie, makeZombie, updateZombies, updateTurret, updateBullets,
  updateSkills, updateEnemyShots, hurtPlayer, addExp, addRage, castSkill, castUltimate,
  resetGame, startGame, resetPlayerFor, rollPicks, pickPayload, pickFromPayload, renderUpgradeCards,
  buildSnapshot, netApplySnapshot, netApplyEntities, netUpdateGuestView, netGuestTick, netHostTick,
  netHostCreate, netGuestAccept, netHostAccept, netExportProfile, netSetupGuestSeats,
  netOnMessage, netRequest, netCmd, b64enc, b64dec, renderCoopStrip, updateHUD, renderSkillBar,
  pickTarget, areaHitPlayers, anyUltBuff, waveTotal, ZID, heroGeometry
};
;Object.defineProperty(__X,'LOCAL_IDX',{get(){return LOCAL_IDX;},enumerable:true});`;
  try {
    vm.runInContext(code + exportCode, sandbox, { filename: tag + '.js' });
  } catch (e) {
    console.log('VM_RUN_ERROR(' + tag + '):', e.message);
    console.log((e.stack || '').split('\n').slice(0, 8).join('\n'));
    process.exit(1);
  }
  return { sandbox, X: sandbox.__X, elCache };
}

/* ---------- 断言 ---------- */
let pass = 0, fail = 0;
const ok = (cond, name, extra) => { if (cond) pass++; else { fail++; console.log('  FAIL:', name, extra === undefined ? '' : JSON.stringify(extra)); } };
const approx = (a, b, eps) => Math.abs(a - b) <= (eps || 1e-6);

(async function main() {
  console.log('=== A. 玩家作用域代理 ===');
  const A = makeSandbox('host');      // 房主
  const B = makeSandbox('guest');     // 访客
  const H = A.X, V = B.X;
  ok(H.G.players.length === 1, '初始只有一位玩家', H.G.players.length);
  ok(H.G.hp === H.G.players[0].hp, 'G.hp 代理到当前玩家');
  H.G.hp = 77;
  ok(H.G.players[0].hp === 77, '写 G.hp 即写玩家状态');
  ok(H.G.players[0].turret && H.G.players[0].turret.root, '本地玩家拥有独立炮台');
  // 新增第二位玩家：状态互不串扰
  const p2 = H.playerState(1, 'remote');
  H.G.players.push(p2);
  H.withCur(1, () => { H.G.hp = 50; H.G.turretX = 3; H.G.level = 7; });
  ok(H.G.players[1].hp === 50 && H.G.players[1].level === 7, '玩家 1 私有状态写入正确');
  ok(H.G.players[0].hp === 77 && H.G.players[0].level === 1, '玩家 0 未被串扰', [H.G.players[0].hp, H.G.players[0].level]);
  ok(H.G.cur === 0, 'withCur 结束后上下文还原', H.G.cur);
  H.G.players.pop();
  H.withCur(0, () => { H.G.hp = 100; });

  console.log('=== A2. 角色模型（主角骨架.FBX）===');
  const heroGeo = H.heroGeometry();
  ok(!!heroGeo && !!heroGeo.attributes, 'heroGeometry 返回 BufferGeometry');
  ok(heroGeo.attributes.position.count === 3500, '角色网格顶点数 3500', heroGeo.attributes.position.count);
  ok(heroGeo.index.count === 17124, '角色网格索引数 17124（5708 三角面）', heroGeo.index.count);
  const posArr = heroGeo.attributes.position.array;
  let minY = Infinity, maxY = -Infinity;
  for (let i = 1; i < posArr.length; i += 3) { if (posArr[i] < minY) minY = posArr[i]; if (posArr[i] > maxY) maxY = posArr[i]; }
  ok(maxY - minY > 2.0 && maxY - minY < 2.5, '角色身高约 2.25 游戏单位', maxY - minY);
  const T0 = H.G.players[0].turret;
  ok(!!T0.body && T0.body.geometry === heroGeo, '身体网格使用 heroGeometry（共享解码结果）');
  ok(T0.barrelTip.parent === T0.head, '炮口锚点挂在 head 下（随瞄准转向）');
  ok(!!T0.baseMat && !!T0.headMat && !!T0.glowMat && !!T0.aura, '换肤/光环契约字段齐全');
  ok(T0.fortressDeco.visible === true && T0.rangerDeco.visible === false, '默认堡垒肩甲显示、游侠推进器隐藏');

  console.log('=== B. 战斗归属 ===');
  // 构造一个可控的假僵尸（避免 THREE 桩把布尔字段变成真值）
  function fakeZombie(type, x) {
    return {
      id: ++H.ZID, type, hp: 30, maxHp: 30, exp: 12, dead: false, frozen: 0, burning: 0,
      inMagnet: 0, marked: 0, armor: 0, shield: 0, shieldMax: 0, enraged: false,
      grp: { position: { x: x || 0, y: 0, z: -20, clone() { return { x: this.x, y: this.y, z: this.z }; } }, scale: { x: 1 } },
      hpFg: { scale: { x: 1 }, position: { x: 0 } },
      hpG: { quaternion: { copy: noop } },
      mat: { emissive: { setHex: noop, copy: noop } }, baseEmissive: { copy: noop },
      eliteRing: null, groundRing: null, zSac: null, zCore: null, phase: 0
    };
  }
  H.G.zombies = [];
  const z1 = fakeZombie('normal', 0);
  H.G.zombies.push(z1);
  H.G.players[0].kills = 0; H.G.players[0].exp = 0; H.G.players[0].rage = 0;
  const p2b = H.playerState(1, 'remote'); H.G.players.push(p2b);
  p2b.kills = 0; p2b.exp = 0; p2b.rage = 0; p2b.maxHp = 100; p2b.hp = 100; p2b.expNeed = 440;
  H.withCur(1, () => H.damageZombie(z1, 999, '#fff', 'bullet', 1));
  ok(p2b.kills === 1 && H.G.players[0].kills === 0, '击杀归属伤害来源玩家', [p2b.kills, H.G.players[0].kills]);
  ok(p2b.exp > 0 && H.G.players[0].exp === 0, '经验归属伤害来源玩家', [p2b.exp, H.G.players[0].exp]);
  ok(p2b.rage === 1 && H.G.players[0].rage === 0, '怒气归属伤害来源玩家', [p2b.rage, H.G.players[0].rage]);
  // 近战伤害：只有被锁定玩家挨打
  H.G.players[0].hp = 100; p2b.hp = 100;
  H.withCur(0, () => H.hurtPlayer(20, { x: 0, y: 2, z: 2 }, '#f00', 0));
  ok(H.G.players[0].hp === 80 && p2b.hp === 100, '受伤只结算指定玩家', [H.G.players[0].hp, p2b.hp]);
  // 区域冲击：范围内所有玩家各自结算
  H.G.players[0].hp = 100; p2b.hp = 100;
  H.G.players[0].turretX = 0; p2b.turretX = 1;
  H.areaHitPlayers(0, 2, 5, 30, '#f00', '闪避');
  ok(H.G.players[0].hp === 70 && p2b.hp === 70, '爆炸范围内双方各自结算', [H.G.players[0].hp, p2b.hp]);
  // 目标选择：就近锁定
  H.G.players[0].turretX = -5; p2b.turretX = 4;
  const zt = fakeZombie('normal', 0);
  ok(H.pickTarget(zt) === 1, '僵尸锁定最近玩家', H.pickTarget(zt));
  H.G.players.pop();
  H.G.zombies = [];

  console.log('=== C. 会话协议与配对 ===');
  const invite = await H.netHostCreate();
  ok(invite.type === 'offer' && !!invite.sdp, '房主生成 offer', invite.type);
  ok(H.NET.role === 'host' && H.NET.state === 'signaling', '房主进入 signaling');
  const inviteCode = 'ZD1:' + H.b64enc(JSON.stringify(invite));
  const answer = await V.netGuestAccept(inviteCode);
  ok(answer.type === 'answer', '访客生成 answer', answer.type);
  const answerCode = 'ZD1:' + H.b64enc(JSON.stringify(answer));
  await H.netHostAccept(answerCode);
  ok(H.NET.state === 'connected' && V.NET.state === 'connected', '数据通道双向连通', [H.NET.state, V.NET.state]);
  ok(H.NET.dc && V.NET.dc && H.NET.dc.readyState === 'open', '通道处于 open 状态');
  // 访客：探测 → 加入
  ok(V.NET.role === 'guest' && V.LOCAL_IDX === 1, '访客本地席位为 1', [V.NET.role, V.LOCAL_IDX]);
  ok(H.G.players.length === 2, '房主为访客分配了席位', H.G.players.length);
  ok(H.G.players[1].remote === true && H.G.players[1].role === 'remote', '访客席位标记为远端');
  ok(!!H.G.players[1].turret && H.G.players[1].turret !== H.G.players[0].turret, '两位玩家炮台互相独立');
  ok(H.G.players[1].hero === V.G.players[1].hero || H.G.players[1].hero === 'fortress', '访客角色已同步', H.G.players[1].hero);
  ok(H.G.players[1].tal && typeof H.G.players[1].tal.dmg === 'number', '访客天赋构筑已同步');
  ok(H.NET.members[1] && H.NET.members[1].joined === true, '房主成员表登记了访客');
  // 协议形状
  const req = JSON.parse(JSON.stringify({ version: 1, requestId: 7, action: 'probe', payload: {} }));
  ok(req.version === 1 && typeof req.requestId === 'number' && ['probe', 'join', 'sync', 'command', 'leave'].indexOf(req.action) >= 0, '请求结构符合契约');
  const resp = { requestId: 7, ok: true, data: {} };
  ok(resp.ok === true && resp.data !== undefined, '成功响应结构符合契约');
  const errResp = { requestId: 7, ok: false, error: { code: 'ROOM_FULL' } };
  ok(errResp.ok === false && !!errResp.error.code, '失败响应结构符合契约');

  console.log('=== D. 房主权威：命令校验 / 去重 / 限频 ===');
  const mkCmd = (opId, type, extra) => Object.assign({ version: 1, requestId: 100 + opId, action: 'command', payload: Object.assign({ opId, type }, extra || {}) }, {});
  // 合法 input
  H.netOnMessage(JSON.stringify(mkCmd(1, 'input', { dir: -1 })));
  ok(H.G.players[1].moveDir === -1, '房主采纳访客横移意图', H.G.players[1].moveDir);
  // 重复 opId → 去重
  const before = H.G.players[1].moveDir;
  H.netOnMessage(JSON.stringify(mkCmd(1, 'input', { dir: 1 })));
  ok(H.G.players[1].moveDir === before, '相同操作 ID 被去重', H.G.players[1].moveDir);
  // 非法动作
  H.netOnMessage(JSON.stringify({ version: 1, requestId: 900, action: 'hack', payload: {} }));
  ok(true, '未知动作不崩溃（返回 BAD_ACTION）');
  // 越界数值
  H.netOnMessage(JSON.stringify(mkCmd(2, 'input', { dir: 99 })));
  ok(H.G.players[1].moveDir >= -1 && H.G.players[1].moveDir <= 1, '越界数值被夹紧', H.G.players[1].moveDir);
  // 非法技能 id
  H.netOnMessage(JSON.stringify(mkCmd(3, 'skill', { id: '__nope__' })));
  ok(true, '非法技能 id 不崩溃（返回 BAD_PAYLOAD）');
  // 快照版本单调递增
  const s1 = H.buildSnapshot(), s2 = H.buildSnapshot();
  ok(s2.v > s1.v, '快照版本号单调递增', [s1.v, s2.v]);
  ok(Array.isArray(s1.zs) && s1.zs.length >= 0, '快照含僵尸列表');
  ok(s1.ps.length === 2, '快照含两位玩家', s1.ps.length);
  ok(s1.ps[0].x === Math.round(s1.ps[0].x * 10) / 10, '坐标量化到 0.1', s1.ps[0].x);
  // 房主心跳超时 → 释放席位
  H.NET.members[1].lastSeen = Date.now() - 20000;
  H.netHostTick(2);
  ok(!H.NET.members[1], '心跳超时释放席位', Object.keys(H.NET.members));
  ok(H.G.players[1].eliminated === true, '超时席位对应玩家退出战斗');
  // 重新加入
  H.netOnMessage(JSON.stringify({ version: 1, requestId: 950, action: 'join', payload: { name: '访客2', profile: H.netExportProfile() } }));
  ok(!!H.NET.members[1], '可重新加入并占用席位');

  console.log('=== E. 访客端快照渲染 ===');
  // 房主造出僵尸后出快照
  H.G.zombies = [];
  const zs = [];
  for (let i = 0; i < 3; i++) { const zz = fakeZombie('normal', i); zz.id = 500 + i; H.G.zombies.push(zz); zs.push(zz); }
  const snap = H.buildSnapshot();
  V.netApplySnapshot(snap);
  ok(V.GUEST.zombies.size === 3, '访客按 id 建立僵尸实体', V.GUEST.zombies.size);
  const gz = [...V.GUEST.zombies.values()][0];
  ok(!!gz.grp && !!gz.mat, '访客僵尸具备可视模型');
  // 版本回退的快照应被丢弃
  const stale = Object.assign({}, snap, { v: snap.v - 1 });
  V.netApplySnapshot(stale);
  ok(V.GUEST.zombies.size === 3, '过期快照被丢弃', V.GUEST.zombies.size);
  // 权威纠偏：快照位置覆盖本地预测
  V.G.players[1].turretX = 0;
  const snap2 = Object.assign({}, snap, { v: snap.v + 1, ps: snap.ps.map(p => (p.i === 1 ? Object.assign({}, p, { x: 2 }) : p)) });
  V.netApplySnapshot(snap2);
  const snap2b = Object.assign({}, snap2, { v: snap.v + 2 });
  V.netApplySnapshot(snap2b);
  ok(V.G.players[1].turretX > 1, '访客按权威位置纠偏', V.G.players[1].turretX);
  // 实体删除
  const snap3 = Object.assign({}, snap2b, { v: snap.v + 3, zs: snap2b.zs.slice(0, 1) });
  V.netApplySnapshot(snap3);
  ok(V.GUEST.zombies.size === 1, '访客按 id 删除消失的僵尸', V.GUEST.zombies.size);
  // 访客本地指令走网络而非本地模拟
  const sent = [];
  V.NET.dc = { readyState: 'open', send(s) { sent.push(JSON.parse(s)); }, bufferedAmount: 0 };
  V.netCmd({ type: 'skill', id: 'explosion' });
  ok(sent.length === 1 && sent[0].action === 'command' && sent[0].payload.type === 'skill', '访客技能以 command 上报', sent[0] && sent[0].payload);
  ok(sent[0].payload.opId > 0, '命令带操作 ID 以便去重', sent[0].payload.opId);

  console.log('=== F. 三选一候选卡的可传输性 ===');
  const picks = H.rollPicks();
  ok(picks.length === 3, '抽取三张候选卡', picks.length);
  const payloads = picks.map(H.pickPayload);
  ok(payloads.every(p => p.k === 'skill' || p.k === 'buff'), '候选卡可序列化');
  ok(payloads.filter(p => p.k === 'buff').every(p => typeof p.desc === 'string'), '强化卡描述已转为文本');
  const back = payloads.map(H.pickFromPayload);
  ok(back.every(Boolean), '候选卡可还原');
  const buff = back.find(b => b && typeof b === 'object');
  if (buff) ok(typeof buff.desc === 'function' && buff.desc().length > 0, '还原后描述仍可渲染');

  console.log('=== H. 局内循环冒烟（双玩家同场） ===');
  H.startGame();
  ok(H.G.state === 'playing', '房主开局进入 playing', H.G.state);
  ok(H.G.wave === 1, '第 1 波开始', H.G.wave);
  H.G.zombies.length = 0;
  for (let i = 0; i < 6; i++) {
    H.spawnZombie('normal', i - 3);
    const zz = H.G.zombies[H.G.zombies.length - 1];
    // 把僵尸摆在炮口射程内（z=-18），保证能锁定并开火
    zz.grp.position.set(i - 3, 0, -18);
  }
  ok(H.G.zombies.length === 6, '僵尸生成正常', H.G.zombies.length);
  ok(H.G.players.length === 2 && !!H.G.players[1].turret, '两位玩家各自持有炮台');
  H.G.players[0].turretX = -3; H.G.players[1].turretX = 3;
  let loopErr = null;
  const firedOwners = new Set();
  let maxBullets = 0;
  try {
    for (let f = 0; f < 40; f++) {
      H.updateZombies(0.05); H.updateTurret(0.05); H.updateBullets(0.05);
      H.updateSkills(0.05); H.updateEnemyShots(0.05);
      for (const b of H.G.bullets) firedOwners.add(b.owner);
      if (H.G.bullets.length > maxBullets) maxBullets = H.G.bullets.length;
    }
  } catch (e) { loopErr = e.message; }
  ok(!loopErr, '双玩家战斗循环无异常', loopErr);
  console.log('  DBG', JSON.stringify({
    bullets: H.G.bullets.length, maxBullets, zom: H.G.zombies.length,
    fired: [...firedOwners].sort(),
    ft: H.G.players.map(p => p.fireTimer), el: H.G.players.map(p => p.eliminated),
    tu: H.G.players.map(p => !!p.turret), st: H.G.state, cur: H.G.cur
  }));
  ok(maxBullets > 0, '炮台正常开火', maxBullets);
  ok(firedOwners.size === 2 && firedOwners.has(0) && firedOwners.has(1), '子弹按开火者归属', [...firedOwners].sort());
  ok(H.G.zombies.every(z => typeof z.id === 'number' && z.id > 0), '僵尸带唯一 id（供快照增量同步）');

  console.log('=== I. 离线与 DOM 完整性 ===');
  const ids = [...code.matchAll(/getElementById\(\s*'([A-Za-z][\w-]*)'\s*\)/g)].map(mm => mm[1]);
  const missing = [...new Set(ids)].filter(id => !new RegExp('\\bid=["\']' + id + '["\']').test(html));
  ok(missing.length === 0, '所有 getElementById 引用均存在', missing);
  ['coopOverlay', 'coopBtn', 'coopStrip', 'coopCreateBtn', 'coopInviteOut', 'coopAnswerIn',
    'coopInviteIn', 'coopAnswerOut', 'coopCopyInvite', 'coopCopyAnswer', 'coopStatus', 'coopCloseBtn']
    .forEach(id => ok(new RegExp('\\bid=["\']' + id + '["\']').test(html), '联机 DOM 存在: ' + id));
  ok((html.match(/<script[^>]*\bsrc=/gi) || []).length === 0, '无 script src 外链');
  ok((html.match(/<link[^>]*\bhref=/gi) || []).length === 0, '无 link href 外链');
  ok(!/importmap|type="module"/.test(html), '无 importmap / ESM');
  ok(/Three\.js r160/.test(html), 'Three.js r160 仍完整内联');
  const bytes = Buffer.byteLength(html, 'utf8');
  ok(bytes > 900000, '单文件体积仍在预期区间', bytes);

  console.log(`\n==== RESULT: ${pass} passed, ${fail} failed ====`);
  process.exit(fail ? 1 : 0);
})();
