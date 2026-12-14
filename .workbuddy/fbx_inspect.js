/* FBX 详细探查 v2：只输出摘要，不打印大数组 */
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
const brief = v => Array.isArray(v) ? `[array x${v.length}]` : (v && v.length !== undefined && typeof v !== 'string') ? `[buf x${v.length}]` : (typeof v === 'string' ? JSON.stringify(v.length > 60 ? v.slice(0, 60) + '…' : v) : v);

const roots = parseFBX('E:/Users/Administrator/Downloads/主角骨架.FBX');
const objs = roots.find(r => r.name === 'Objects');
const conns = roots.find(r => r.name === 'Connections');
const byId = new Map(objs.children.map(o => [o.props[0], o]));
function propOf(node, name) { const c = (node.children || []).find(x => x.name === name); return c ? c.props[0] : undefined; }
function childrenOf(node, name) { return (node.children || []).filter(x => x.name === name); }
function cleanName(s) { return (s || '').split('\x00')[0]; }

// GlobalSettings
const gs = roots.find(r => r.name === 'GlobalSettings');
console.log('== GlobalSettings ==');
if (gs) for (const p of childrenOf(gs, 'P')) {
  const key = p.props[0];
  if (/Axis|Unit|Scale/i.test(key)) console.log(' ', key, '=', p.props.slice(4).join(','));
}

// Geometry 概要
const geo = objs.children.find(o => o.name === 'Geometry');
console.log('\n== Geometry ==');
for (const c of geo.children) {
  if (c.name === 'Vertices' || c.name === 'PolygonVertexIndex') console.log(' ', c.name, brief(c.props[0]));
  else if (/LayerElement/.test(c.name)) {
    const t = childrenOf(c, 'MappingInformationType')[0], r = childrenOf(c, 'ReferenceInformationType')[0];
    console.log(' ', c.name, t && t.props[0], '/', r && r.props[0]);
    for (const sub of c.children) if (Array.isArray(sub.props[0])) console.log('    -', sub.name, brief(sub.props[0]));
    for (const sub of c.children) if (!Array.isArray(sub.props[0]) && sub.name !== 'Version') console.log('    -', sub.name, '=', brief(sub.props[0]));
  } else console.log(' ', c.name, brief(c.props[0]));
}
const pvi = propOf(geo, 'PolygonVertexIndex');
const polySizes = {}; let cur = 0, neg = 0;
for (const v of pvi) { cur++; if (v < 0) { polySizes[cur] = (polySizes[cur] || 0) + 1; cur = 0; neg++; } }
console.log('  polygons:', neg, 'sizes', JSON.stringify(polySizes));

// Video / Texture
const video = objs.children.find(o => o.name === 'Video');
if (video) {
  const content = propOf(video, 'Content');
  console.log('\n== Video ==', cleanName(video.props[1]), 'content', brief(content));
  if (content && content.length > 8) {
    console.log('  magic:', content.slice(0, 4).toString('latin1'), content.slice(0, 8).toString('hex'));
    fs.writeFileSync('fbx_texture_dump.bin', content);
    console.log('  saved fbx_texture_dump.bin', content.length, 'bytes');
  }
}
const tex = objs.children.find(o => o.name === 'Texture');
if (tex) {
  console.log('Texture:', cleanName(tex.props[1]));
  for (const c of tex.children) console.log('  ', c.name, '=', brief(c.props[0]));
}

// Material
const mat = objs.children.find(o => o.name === 'Material');
console.log('\n== Material ==', cleanName(mat.props[1]));
function dumpProps(n, d = 0) {
  for (const c of (n.children || [])) {
    console.log('  '.repeat(d + 1) + c.name, c.props.map(brief).join(', ').slice(0, 140));
    if (c.children && c.children.length && d < 3) dumpProps(c, d + 1);
  }
}
dumpProps(mat);

// Connections
const links = [];
for (const c of conns.children) if (c.name === 'C') links.push({ kind: c.props[0], from: c.props[1], to: c.props[2], prop: c.props[3] });
console.log('\n== Connections ==', links.length);
for (const l of links.slice(0, 5)) {
  const f = byId.get(l.from), t = byId.get(l.to);
  console.log(` ${l.kind} ${f ? f.name + ':' + cleanName(f.props[1]) : l.from} -> ${t ? t.name + ':' + cleanName(t.props[1]) : l.to} ${l.prop || ''}`);
}
const models = objs.children.filter(o => o.name === 'Model');
const parent1 = new Map(links.filter(l => l.kind === 'OO').map(l => [l.from, l.to]));
const parent2 = new Map(links.filter(l => l.kind === 'OO').map(l => [l.to, l.from]));
const c1 = models.filter(m => !parent1.has(m.props[0])).length;
const c2 = models.filter(m => !parent2.has(m.props[0])).length;
console.log('roots from=child:', c1, '| from=parent:', c2);
const parentOf = c1 <= c2 ? parent1 : parent2;
const childOf = new Map();
for (const [c, p] of parentOf) { if (!childOf.has(p)) childOf.set(p, []); childOf.get(p).push(c); }
const rootsM = models.filter(m => !parentOf.has(m.props[0]));
console.log('骨架根:', rootsM.map(m => cleanName(m.props[1]) + '/' + m.props[2]).join(', '));
function printTree(id, d) {
  const m = byId.get(id); if (!m || m.name !== 'Model') return;
  console.log('  '.repeat(d + 1) + cleanName(m.props[1]) + ' [' + m.props[2] + ']');
  if (d < 2) for (const c of (childOf.get(id) || [])) printTree(c, d + 1);
}
for (const r of rootsM) printTree(r.props[0], 0);

// Cluster
const clusters = objs.children.filter(o => o.name === 'Deformer' && o.props[2] === 'Cluster');
console.log('\n== Clusters ==', clusters.length);
for (const cl of clusters.slice(0, 3)) {
  const idx = propOf(cl, 'Indexes'), w = propOf(cl, 'Weights');
  const t = propOf(cl, 'Transform'), tl = propOf(cl, 'TransformLink');
  const boneLink = links.find(l => l.from === cl.props[0] && byId.get(l.to) && byId.get(l.to).name === 'Model');
  console.log(' cluster->bone', boneLink && cleanName(byId.get(boneLink.to).props[1]), 'idx', brief(idx), 'w', brief(w));
  console.log('   Transform   ', t && t.map(x => +x.toFixed(2)).join(','));
  console.log('   TransformLink', tl && tl.map(x => +x.toFixed(2)).join(','));
}
const skin = objs.children.find(o => o.name === 'Deformer' && o.props[2] === 'Skin');
if (skin) {
  const sl = links.filter(l => l.to === skin.props[0]).map(l => byId.get(l.from)).filter(Boolean);
  console.log('skin <- ', sl.map(o => o.name + ':' + o.props[2]).join(','), '| skin ->', links.filter(l => l.from === skin.props[0]).map(l => byId.get(l.to) && byId.get(l.to).name).join(','));
}

// 部分骨骼 Lcl
console.log('\n== 骨骼变换 ==');
for (const nm of ['Root', 'pelvis', 'spine_01', 'hand_r', 'item_r', 'item_l', 'head', 'thigh_l']) {
  const m = models.find(x => cleanName(x.props[1]) === nm);
  if (!m) { console.log(nm, 'NOT FOUND'); continue; }
  const ps = childrenOf(m, 'P');
  const g = k => { const p = ps.find(x => x.props[0] === k); return p ? p.props.slice(4).map(x => typeof x === 'number' ? +x.toFixed(2) : x) : null; };
  console.log(nm, 'T=', JSON.stringify(g('LclTranslation')), 'R=', JSON.stringify(g('LclRotation')), 'S=', JSON.stringify(g('LclScaling')), 'Pre=', JSON.stringify(g('PreRotation')));
}

// Pose
const pose = objs.children.find(o => o.name === 'Pose');
if (pose) console.log('\nPose:', cleanName(pose.props[1]), 'subClass', pose.props[2], 'nb', propOf(pose, 'NbPoseNodes'));
