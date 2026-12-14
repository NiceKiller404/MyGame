/* FBX 定向探查：骨骼局部变换 / Cluster→Bone 连接 / 包围盒与朝向 */
const fs = require('fs'), zlib = require('zlib');
function parseFBX(path) {
  const buf = fs.readFileSync(path);
  const ver = buf.readUInt32LE(23);
  const big = ver >= 7500;
  let pos = 27;
  function readProp(type) {
    switch (type) {
      case 'Y': { const v = buf.readInt16LE(pos); pos += 2; return v; }
      case 'C': { const v = buf[pos] !== 0; pos += 1; return v; }
      case 'I': { const v = buf.readInt32LE(pos); pos += 4; return v; }
      case 'F': { const v = buf.readFloatLE(pos); pos += 4; return v; }
      case 'D': { const v = buf.readDoubleLE(pos); pos += 8; return v; }
      case 'L': { const v = Number(buf.readBigInt64LE(pos)); pos += 8; return v; }
      case 'f': case 'd': case 'l': case 'i': case 'b': {
        const len = buf.readUInt32LE(pos); pos += 4;
        const enc = buf.readUInt32LE(pos); pos += 4;
        const clen = buf.readUInt32LE(pos); pos += 4;
        let raw = buf.slice(pos, pos + clen); pos += clen;
        if (enc === 1) raw = zlib.inflateSync(raw);
        if (type === 'd') { const a = []; for (let i = 0; i < len; i++) a.push(raw.readDoubleLE(i * 8)); return a; }
        if (type === 'f') { const a = []; for (let i = 0; i < len; i++) a.push(raw.readFloatLE(i * 4)); return a; }
        if (type === 'l') { const a = []; for (let i = 0; i < len; i++) a.push(Number(raw.readBigInt64LE(i * 8))); return a; }
        if (type === 'i') { const a = []; for (let i = 0; i < len; i++) a.push(raw.readInt32LE(i * 4)); return a; }
        return Array.from(raw.slice(0, len));
      }
      case 'S': case 'R': {
        const len = buf.readUInt32LE(pos); pos += 4;
        const v = buf.slice(pos, pos + len); pos += len;
        return type === 'S' ? v.toString('utf8') : v;
      }
      default: throw new Error('unknown prop ' + type);
    }
  }
  function readNode() {
    const endOff = big ? Number(buf.readBigUInt64LE(pos)) : buf.readUInt32LE(pos);
    if (endOff === 0) { pos += big ? 25 : 13; return null; }
    const nProps = big ? Number(buf.readBigUInt64LE(pos + 8)) : buf.readUInt32LE(pos + 4);
    const propLen = big ? Number(buf.readBigUInt64LE(pos + 16)) : buf.readUInt32LE(pos + 8);
    const nameLen = buf[big ? pos + 24 : pos + 12];
    const name = buf.toString('utf8', big ? pos + 25 : pos + 13, (big ? pos + 25 : pos + 13) + nameLen);
    pos += (big ? 25 : 13) + nameLen;
    const props = [];
    for (let i = 0; i < nProps; i++) { const t = buf.toString('latin1', pos, pos + 1); pos++; props.push(readProp(t)); }
    const children = [];
    while (pos < endOff) { const c = readNode(); if (!c) break; children.push(c); }
    pos = endOff;
    return { name, props, children };
  }
  const roots = [];
  while (pos < buf.length) { const n = readNode(); if (!n) break; roots.push(n); }
  return roots;
}
const cleanName = s => (s || '').split('\x00')[0];
const roots = parseFBX('E:/Users/Administrator/Downloads/主角骨架.FBX');
const objs = roots.find(r => r.name === 'Objects');
const conns = roots.find(r => r.name === 'Connections');
const byId = new Map(objs.children.map(o => [o.props[0], o]));
const links = [];
for (const c of conns.children) if (c.name === 'C') links.push({ kind: c.props[0], from: c.props[1], to: c.props[2], prop: c.props[3] });

// ---- 骨骼局部变换（Properties70 > P） ----
const models = objs.children.filter(o => o.name === 'Model');
console.log('== 骨骼 Lcl（来自 Properties70） ==');
function props70(m) {
  const p70 = (m.children || []).find(c => c.name === 'Properties70');
  const out = {};
  for (const p of (p70 ? p70.children : [])) {
    if (p.name === 'P') out[p.props[0]] = p.props.slice(4).map(x => typeof x === 'number' ? +x.toFixed(3) : x);
  }
  return out;
}
for (const nm of ['CH_Base_SK', 'Root', 'pelvis', 'spine_01', 'hand_r', 'item_r', 'item_l', 'head', 'thigh_l', 'calf_l', 'foot_l']) {
  const m = models.find(x => cleanName(x.props[1]) === nm);
  if (!m) { console.log(nm, 'NOT FOUND'); continue; }
  const p = props70(m);
  console.log(nm.padEnd(10), 'T=', JSON.stringify(p.LclTranslation), 'R=', JSON.stringify(p.LclRotation), 'S=', JSON.stringify(p.LclScaling), 'Pre=', JSON.stringify(p.PreRotation), 'Post=', JSON.stringify(p.PostRotation));
}

// ---- 连接方向：找 Cluster 的所有连接 ----
const clusters = objs.children.filter(o => o.name === 'Deformer' && o.props[2] === 'Cluster');
const cl0 = clusters[1]; // 第一个有 Indexes 的
console.log('\n== Cluster 连接 ==', 'cluster id', cl0.props[0], 'name', cleanName(cl0.props[1]));
for (const l of links) {
  if (l.from === cl0.props[0] || l.to === cl0.props[0]) {
    const f = byId.get(l.from), t = byId.get(l.to);
    console.log(` ${l.kind} ${f ? f.name + ':' + cleanName(f.props[1]) : l.from} -> ${t ? t.name + ':' + cleanName(t.props[1]) : l.to} ${l.prop || ''}`);
  }
}
// 全部 Cluster→? 的 to 类型统计
const clIds = new Set(clusters.map(c => c.props[0]));
const toTypes = {};
for (const l of links) {
  if (clIds.has(l.from)) {
    const t = byId.get(l.to);
    const k = t ? t.name + '/' + (t.props[2] || '') : 'to:' + l.to;
    toTypes[k] = (toTypes[k] || 0) + 1;
  }
  if (clIds.has(l.to)) {
    const f = byId.get(l.from);
    const k = '<-' + (f ? f.name : l.from);
    toTypes[k] = (toTypes[k] || 0) + 1;
  }
}
console.log('cluster 邻接:', JSON.stringify(toTypes));

// ---- 骨骼树（从 Model 父子） ----
// 过滤掉自环和 0
const parentOf = new Map();
for (const l of links) {
  if (l.kind !== 'OO') continue;
  if (l.from === l.to) continue;
  const f = byId.get(l.from), t = byId.get(l.to);
  if (!f || f.name !== 'Model') continue;
  if (!t || t.name !== 'Model') continue; // 只保留 Model→Model
  parentOf.set(l.from, l.to);
}
const childOf = new Map();
for (const [c, p] of parentOf) { if (!childOf.has(p)) childOf.set(p, []); childOf.get(p).push(c); }
const rootsM = models.filter(m => !parentOf.has(m.props[0]));
console.log('\n== 骨骼树 ==');
console.log('根:', rootsM.map(m => cleanName(m.props[1]) + '/' + m.props[2]));
function printTree(id, d) {
  const m = byId.get(id); if (!m || m.name !== 'Model') return;
  console.log('  '.repeat(d + 1) + cleanName(m.props[1]) + ' [' + m.props[2] + ']');
  if (d < 1) for (const c of (childOf.get(id) || [])) printTree(c, d + 1);
  else { const kids = childOf.get(id) || []; if (kids.length) console.log('  '.repeat(d + 2) + `… ${kids.length} 个子骨骼`); }
}
for (const r of rootsM) printTree(r.props[0], 0);

// ---- 包围盒 + 眼骨位置 → 朝向 ----
const geo = objs.children.find(o => o.name === 'Geometry');
function propOf(node, name) { const c = (node.children || []).find(x => x.name === name); return c ? c.props[0] : undefined; }
const verts = propOf(geo, 'Vertices');
let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < verts.length; i += 3) {
  for (let a = 0; a < 3; a++) {
    const v = verts[i + a];
    if (v < mn[a]) mn[a] = v;
    if (v > mx[a]) mx[a] = v;
  }
}
console.log('\n== 包围盒 ==');
console.log('min', mn.map(x => +x.toFixed(1)), 'max', mx.map(x => +x.toFixed(1)));
console.log('size', mx.map((x, i) => +(x - mn[i]).toFixed(1)));

// TransformLink 平移 = 骨骼绑定世界位置
console.log('\n== 骨骼世界位置（TransformLink 平移） ==');
for (const cl of clusters.slice(0, 12)) {
  const tl = propOf(cl, 'TransformLink');
  const boneLink = links.find(l => (l.from === cl.props[0] || l.to === cl.props[0]) && byId.get(l.from === cl.props[0] ? l.to : l.from) && byId.get(l.from === cl.props[0] ? l.to : l.from).name === 'Model');
  const boneId = boneLink ? (boneLink.from === cl.props[0] ? boneLink.to : boneLink.from) : null;
  const bone = boneId && byId.get(boneId);
  console.log((bone ? cleanName(bone.props[1]) : '?').padEnd(14), tl ? tl.slice(12, 15).map(x => +x.toFixed(1)).join(', ') : 'no TL');
}
// 全部骨骼位置摘要
console.log('...');
const zAll = [];
for (const cl of clusters) {
  const tl = propOf(cl, 'TransformLink');
  if (tl) zAll.push(tl.slice(12, 15).map(x => +x.toFixed(1)));
}
console.log('cluster 平移样本(前5/后5):', JSON.stringify(zAll.slice(0, 5)), JSON.stringify(zAll.slice(-5)));

// 眼睛
for (const nm of ['L_eye', 'R_eye', 'head', 'hand_r', 'item_r']) {
  const cl = clusters.find(c => {
    const l = links.find(x => (x.from === c.props[0] && byId.get(x.to) && cleanName(byId.get(x.to).props[1]) === nm) || (x.to === c.props[0] && byId.get(x.from) && cleanName(byId.get(x.from).props[1]) === nm));
    return !!l;
  });
  const tl = cl && propOf(cl, 'TransformLink');
  console.log(nm.padEnd(8), tl ? 'pos ' + tl.slice(12, 15).map(x => +x.toFixed(1)).join(', ') : '无 cluster');
}
