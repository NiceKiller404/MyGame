/* 二进制 FBX (7400) 解析器：抽取 Geometry / Model(骨骼) / Skin(Cluster) / Material */
const fs = require('fs'), zlib = require('zlib');

function parseFBX(path) {
  const buf = fs.readFileSync(path);
  if (buf.toString('latin1', 0, 20) !== 'Kaydara FBX Binary  ') throw new Error('not binary fbx');
  const ver = buf.readUInt32LE(23);
  const big = ver >= 7500;
  const sz = big ? 8 : 4;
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
      default: throw new Error('unknown prop type ' + type + ' @' + pos);
    }
  }

  function readNode() {
    if (big) {
      const endOff = Number(buf.readBigUInt64LE(pos));
      if (endOff === 0) { pos += 24; return null; }
      const nProps = Number(buf.readBigUInt64LE(pos + 8));
      const propLen = Number(buf.readBigUInt64LE(pos + 16));
      const nameLen = buf[pos + 24];
      const name = buf.toString('utf8', pos + 25, pos + 25 + nameLen);
      pos += 25 + nameLen;
      const props = [];
      const propEnd = pos + propLen;
      for (let i = 0; i < nProps; i++) { const t = buf.toString('latin1', pos, pos + 1); pos++; props.push(readProp(t)); }
      const children = [];
      while (pos < endOff) {
        const c = readNode();
        if (!c) break;
        children.push(c);
      }
      pos = endOff;
      return { name, props, children };
    } else {
      const endOff = buf.readUInt32LE(pos);
      if (endOff === 0) { pos += 13; return null; }
      const nProps = buf.readUInt32LE(pos + 4);
      const propLen = buf.readUInt32LE(pos + 8);
      const nameLen = buf[pos + 12];
      const name = buf.toString('utf8', pos + 13, pos + 13 + nameLen);
      pos += 13 + nameLen;
      const props = [];
      for (let i = 0; i < nProps; i++) { const t = buf.toString('latin1', pos, pos + 1); pos++; props.push(readProp(t)); }
      const children = [];
      while (pos < endOff) {
        const c = readNode();
        if (!c) break;
        children.push(c);
      }
      pos = endOff;
      return { name, props, children };
    }
  }

  const roots = [];
  while (pos < buf.length) {
    const n = readNode();
    if (!n) break;
    roots.push(n);
  }
  return roots;
}

function findNodes(node, name, out = []) {
  if (node.name === name) out.push(node);
  for (const c of node.children || []) findNodes(c, name, out);
  return out;
}
function propOf(node, name) {
  const c = (node.children || []).find(x => x.name === name);
  return c ? c.props[0] : undefined;
}

const roots = parseFBX('E:/Users/Administrator/Downloads/主角骨架.FBX');
const objs = roots.find(r => r.name === 'Objects');
const conns = roots.find(r => r.name === 'Connections');

// ---- 统计（二进制 FBX：节点 name 才是类别，props[0] 是 ID） ----
const summary = {};
for (const o of objs.children) {
  summary[o.name] = (summary[o.name] || 0) + 1;
}
console.log('== Objects =', JSON.stringify(summary));
console.log('version', fs.readFileSync('E:/Users/Administrator/Downloads/主角骨架.FBX').readUInt32LE(23));

// ---- Geometry ----
const geos = objs.children.filter(o => o.name === 'Geometry');
geos.forEach((g, i) => {
  const verts = propOf(g, 'Vertices');
  const pvi = propOf(g, 'PolygonVertexIndex');
  const norms = propOf(g, 'Normals');
  const uvs = propOf(g, 'UV');
  console.log(`Geometry[${i}] id=${g.props[0]} name=${JSON.stringify(g.props[1])} verts=${verts ? verts.length / 3 : 0} polys=${pvi ? pvi.length : 0} norms=${norms ? norms.length / 3 : 0} uv=${uvs ? uvs.length / 2 : 0}`);
});

// ---- Model / NodeAttribute ----
const models = objs.children.filter(o => o.name === 'Model');
const attrs = objs.children.filter(o => o.name === 'NodeAttribute');
const attrTypes = {};
for (const a of attrs) { const t = propOf(a, 'TypeFlags') || a.props[1]; attrTypes[t] = (attrTypes[t] || 0) + 1; }
console.log('NodeAttribute types', JSON.stringify(attrTypes));
console.log('== Model names (first 40) ==');
models.slice(0, 40).forEach(m => {
  console.log(' ', m.props[0], JSON.stringify(m.props[1]), 'subClass=' + m.props[2]);
});
console.log('... total models', models.length);

// ---- Deformer / SubDeformer ----
const defs = objs.children.filter(o => o.name === 'Deformer');
const subs = objs.children.filter(o => o.name === 'SubDeformer');
console.log('Deformer(subClass):', JSON.stringify(defs.reduce((a, d) => { const k = d.props[2]; a[k] = (a[k] || 0) + 1; return a; }, {})));
console.log('SubDeformer(subClass):', JSON.stringify(subs.reduce((a, d) => { const k = d.props[2]; a[k] = (a[k] || 0) + 1; return a; }, {})));
// 一个 cluster 的样例
const cl = subs.find(s => s.props[2] === 'Cluster');
if (cl) {
  console.log('sample cluster id=', cl.props[0], 'indexes=', (propOf(cl, 'Indexes') || []).length, 'weights=', (propOf(cl, 'Weights') || []).length);
}

// ---- Material ----
const mats = objs.children.filter(o => o.name === 'Material');
mats.forEach((m, i) => {
  console.log(`Material[${i}]`, JSON.stringify(m.props[1]), m.props[2]);
});

// ---- Animation ----
const stacks = objs.children.filter(o => o.name === 'AnimationStack');
console.log('AnimationStacks:', stacks.map(s => s.props[1]));

// ---- Connections ----
const links = [];
for (const c of conns.children) {
  if (c.name !== 'C') continue;
  const kind = c.props[0];
  links.push({ kind, from: c.props[1], to: c.props[2], prop: c.props[3] });
}
console.log('connections:', links.length, 'OO:', links.filter(l => l.kind === 'OO').length, 'OP:', links.filter(l => l.kind === 'OP').length);

// 骨骼层级：Model(LimbNode) 的父子
const byId = new Map();
for (const o of objs.children) byId.set(o.props[0], o);
const parentOf = new Map();
for (const l of links) if (l.kind === 'OO') parentOf.set(l.from, l.to);
const rootLimbs = models.filter(m => { const p = parentOf.get(m.props[0]); return !p || (byId.get(p) && byId.get(p).name !== 'Model'); });
console.log('root models:', rootLimbs.map(m => JSON.stringify(m.props[1])));

// 网格归属哪个 Model
for (const g of geos) {
  const owner = links.find(l => l.from === g.props[0] && byId.get(l.to) && byId.get(l.to).name === 'Model');
  const om = owner && byId.get(owner.to);
  console.log('geometry', g.props[0], '-> model', om && (om.props[1]));
}

// 变换：检查根骨骼的 Lcl
function lclOf(m) {
  const t = propOf(m, 'LclTranslation'), r = propOf(m, 'LclRotation'), s = propOf(m, 'LclScaling');
  return { t, r, s };
}
const rootModel = rootLimbs[0];
if (rootModel) console.log('root model lcl:', JSON.stringify(lclOf(rootModel)).slice(0, 200));
