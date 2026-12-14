/* 从主角骨架.FBX 提取绑定姿势网格 → hero_model_data.js（base64 量化数组）
   坐标烘焙：FBX Z-up(cm) → 游戏 Y-up，面朝 -Z：game = (-x, z, y) * S */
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
function propOf(node, name) { const c = (node.children || []).find(x => x.name === name); return c ? c.props[0] : undefined; }
function props70(m) {
  const p70 = (m.children || []).find(c => c.name === 'Properties70');
  const out = {};
  for (const p of (p70 ? p70.children : [])) {
    if (p.name === 'P') out[p.props[0]] = p.props.slice(4);
  }
  return out;
}

const geo = objs.children.find(o => o.name === 'Geometry');
const models = objs.children.filter(o => o.name === 'Model');
const meshModel = models.find(m => m.props[2] === 'Mesh');
console.log('mesh model:', meshModel && cleanName(meshModel.props[1]), 'id', meshModel && meshModel.props[0]);
const mp = meshModel ? props70(meshModel) : {};
console.log('mesh model Properties70 keys:', Object.keys(mp).join(', ') || '(无)');
for (const k of ['Lcl Translation', 'Lcl Rotation', 'Lcl Scaling', 'PreRotation', 'PostRotation', 'RotationOrder', 'GeometricTranslation', 'GeometricRotation', 'GeometricScaling']) {
  if (mp[k]) console.log(' ', k, '=', JSON.stringify(mp[k].map(x => typeof x === 'number' ? +x.toFixed(3) : x)));
}
// Null 顶层节点
const nullModel = models.find(m => m.props[2] === 'Null');
if (nullModel) {
  const np = props70(nullModel);
  console.log('null model:', cleanName(nullModel.props[1]), 'keys:', Object.keys(np).join(', ') || '(无)');
  for (const k of ['Lcl Translation', 'Lcl Rotation', 'Lcl Scaling']) {
    if (np[k]) console.log(' ', k, '=', JSON.stringify(np[k].map(x => typeof x === 'number' ? +x.toFixed(3) : x)));
  }
}

// ---- 几何数据 ----
const verts = propOf(geo, 'Vertices');           // [x,y,z]*3500, cm, Z-up
const pvi = propOf(geo, 'PolygonVertexIndex');   // 三角面，末位取负
const normLayer = (geo.children || []).find(x => x.name === 'LayerElementNormal');
const norms = normLayer && propOf(normLayer, 'Normals'); // 每顶点法线（ByVertice/Direct）
if (!verts || !pvi || !norms) throw new Error('几何数据缺失 verts/pvi/nrm');
console.log('verts', verts.length / 3, 'idx', pvi.length, 'nrm', norms.length / 3);

// 三角形索引（全部为三角形；负值 = 面末位）
const idx = new Array(pvi.length);
for (let i = 0; i < pvi.length; i++) { const v = pvi[i]; idx[i] = v < 0 ? ~v : v; }

// 网格节点局部变换（若非单位则烘焙）—— 先算变换矩阵（欧拉 XYZ 角度制）
function eulerXYZtoMat(rx, ry, rz) {
  const d = Math.PI / 180;
  const cx = Math.cos(rx * d), sx = Math.sin(rx * d);
  const cy = Math.cos(ry * d), sy = Math.sin(ry * d);
  const cz = Math.cos(rz * d), sz = Math.sin(rz * d);
  // R = Rz * Ry * Rx（FBX 欧拉 XYZ 顺序）
  return [
    cy * cz, sx * sy * cz - cx * sz, cx * sy * cz + sx * sz,
    cy * sz, sx * sy * sz + cx * cz, cx * sy * sz - sx * cz,
    -sy, sx * cy, cx * cy
  ];
}
const T = mp['Lcl Translation'] || [0, 0, 0];
const R = mp['Lcl Rotation'] || [0, 0, 0];
const Scl = mp['Lcl Scaling'] || [1, 1, 1];
const needBake = T.some(v => Math.abs(v) > 1e-6) || R.some(v => Math.abs(v) > 1e-6) || Scl.some(v => Math.abs(v - 1) > 1e-6);
console.log('需要烘焙网格节点变换:', needBake);
const rot = eulerXYZtoMat(R[0], R[1], R[2]);

// 变换顶点：local变换 → 游戏空间，法线同烘焙
const S = 0.0125; // cm → 游戏单位（身高 180.3cm × 0.0125 ≈ 2.25）
const nVert = verts.length / 3;
const px = new Int16Array(nVert), py = new Int16Array(nVert), pz = new Int16Array(nVert);
const nx = new Int8Array(nVert), ny = new Int8Array(nVert), nz = new Int8Array(nVert);
const fx = new Float64Array(nVert), fy = new Float64Array(nVert), fz = new Float64Array(nVert);
let maxAbs = 0;
for (let i = 0; i < nVert; i++) {
  let x = verts[i * 3], y = verts[i * 3 + 1], z = verts[i * 3 + 2];
  let ax = norms[i * 3], ay = norms[i * 3 + 1], az = norms[i * 3 + 2];
  if (needBake) {
    const lx = x * Scl[0], ly = y * Scl[1], lz = z * Scl[2];
    x = rot[0] * lx + rot[1] * ly + rot[2] * lz + T[0];
    y = rot[3] * lx + rot[4] * ly + rot[5] * lz + T[1];
    z = rot[6] * lx + rot[7] * ly + rot[8] * lz + T[2];
    const bnx = rot[0] * ax + rot[1] * ay + rot[2] * az;
    const bny = rot[3] * ax + rot[4] * ay + rot[5] * az;
    const bnz = rot[6] * ax + rot[7] * ay + rot[8] * az;
    ax = bnx; ay = bny; az = bnz;
  }
  // FBX Z-up 右手 → 游戏 Y-up 面朝 -Z：(-x, z, y)
  const gx = -x * S, gy = z * S, gz = y * S;
  fx[i] = gx; fy[i] = gy; fz[i] = gz;
  maxAbs = Math.max(maxAbs, Math.abs(gx), Math.abs(gy), Math.abs(gz));
  nx[i] = Math.max(-127, Math.min(127, Math.round(-ax * 127)));
  ny[i] = Math.max(-127, Math.min(127, Math.round(az * 127)));
  nz[i] = Math.max(-127, Math.min(127, Math.round(ay * 127)));
}
// 量化 Int16：缩放使 maxAbs → 32000
const posScale = maxAbs > 0 ? maxAbs / 32000 : 1;
for (let i = 0; i < nVert; i++) {
  px[i] = Math.round(fx[i] / posScale);
  py[i] = Math.round(fy[i] / posScale);
  pz[i] = Math.round(fz[i] / posScale);
}

// 重新计算包围盒（游戏单位）
let bmin = [Infinity, Infinity, Infinity], bmax = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < nVert; i++) {
  const v = [px[i] * posScale, py[i] * posScale, pz[i] * posScale];
  for (let a = 0; a < 3; a++) { if (v[a] < bmin[a]) bmin[a] = v[a]; if (v[a] > bmax[a]) bmax[a] = v[a]; }
}
console.log('游戏空间包围盒 min', bmin.map(v => +v.toFixed(3)), 'max', bmax.map(v => +v.toFixed(3)));
console.log('身高(游戏单位):', +(bmax[1] - bmin[1]).toFixed(3), ' posScale', posScale);

// ---- 打包 base64 ----
function b64(typedArr) {
  return Buffer.from(new Uint8Array(typedArr.buffer, typedArr.byteOffset, typedArr.byteLength)).toString('base64');
}
// 顶点交错存 Int16[3]
const posArr = new Int16Array(nVert * 3);
for (let i = 0; i < nVert; i++) { posArr[i * 3] = px[i]; posArr[i * 3 + 1] = py[i]; posArr[i * 3 + 2] = pz[i]; }
const nrmArr = new Int8Array(nVert * 3);
for (let i = 0; i < nVert; i++) { nrmArr[i * 3] = nx[i]; nrmArr[i * 3 + 1] = ny[i]; nrmArr[i * 3 + 2] = nz[i]; }
const idxArr = new Uint16Array(idx);
for (let i = 0; i < idx.length; i++) idxArr[i] = idx[i];

const data = {
  count: nVert,
  posScale: +posScale.toPrecision(8),
  pos: b64(posArr),
  nrm: b64(nrmArr),
  idx: b64(idxArr)
};
const out = '/* 主角骨架.FBX 绑定姿势网格（Z-up cm → Y-up 游戏单位，面朝 -Z）。由 fbx_extract.js 生成，勿手改 */\n' +
  'const HERO_MESH=' + JSON.stringify(data) + ';\n';
fs.writeFileSync('hero_model_data.js', out);
console.log('写入 hero_model_data.js');
console.log('  pos b64', data.pos.length, '| nrm b64', data.nrm.length, '| idx b64', data.idx.length);
console.log('  总计', out.length, '字节');
// 校验索引范围
let mi = 1e9, ma = -1e9;
for (const v of idxArr) { if (v < mi) mi = v; if (v > ma) ma = v; }
console.log('  索引范围', mi, '..', ma, '顶点数', nVert);
