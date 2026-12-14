/* ============================================================
   mini-THREE：给 VM 校验用的 Three.js 替身
   —— 与「万能 Proxy 桩」的关键差别：Vector3 / Color / Object3D
      具备真实数值语义（x/y/z 可读写、clone 独立、材质 clone 深拷贝），
      否则坐标在比较运算中会被 Proxy 强转成 1，导致命中判定失真。
   ============================================================ */
const noop = () => {};

/* ---------- Vector3 ---------- */
class V3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  setScalar(s) { this.x = s; this.y = s; this.z = s; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new V3(this.x, this.y, this.z); }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  addScaledVector(v, s) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; }
  subVectors(a, b) { this.x = a.x - b.x; this.y = a.y - b.y; this.z = a.z - b.z; return this; }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
  divideScalar(s) { return this.multiplyScalar(s === 0 ? 0 : 1 / s); }
  length() { return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z); }
  lengthSq() { return this.x * this.x + this.y * this.y + this.z * this.z; }
  distanceTo(v) { return Math.sqrt(this.distanceToSquared(v)); }
  distanceToSquared(v) {
    const dx = this.x - v.x, dy = this.y - v.y, dz = this.z - v.z;
    return dx * dx + dy * dy + dz * dz;
  }
  normalize() {
    const l = this.length() || 1;
    this.x /= l; this.y /= l; this.z /= l; return this;
  }
  lerpVectors(a, b, t) {
    this.x = a.x + (b.x - a.x) * t;
    this.y = a.y + (b.y - a.y) * t;
    this.z = a.z + (b.z - a.z) * t; return this;
  }
  lerp(v, t) { this.x += (v.x - this.x) * t; this.y += (v.y - this.y) * t; this.z += (v.z - this.z) * t; return this; }
  toArray() { return [this.x, this.y, this.z]; }
}

/* ---------- Vector2 ---------- */
class V2 {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; }
  set(x, y) { this.x = x; this.y = y; return this; }
  copy(v) { this.x = v.x; this.y = v.y; return this; }
}

/* ---------- Color ---------- */
class Col {
  constructor(c) { this.r = 1; this.g = 1; this.b = 1; if (c !== undefined) this.set(c); }
  set(c) {
    if (typeof c === 'number') return this.setHex(c);
    this.r = c.r; this.g = c.g; this.b = c.b; return this;
  }
  setHex(h) {
    this.r = ((h >> 16) & 255) / 255;
    this.g = ((h >> 8) & 255) / 255;
    this.b = (h & 255) / 255; return this;
  }
  getHex() {
    const q = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
    return (q(this.r) << 16) | (q(this.g) << 8) | q(this.b);
  }
  copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; }
  clone() { return new Col(this); }
  multiplyScalar(s) { this.r *= s; this.g *= s; this.b *= s; return this; }
  lerp(c, t) {
    this.r += (c.r - this.r) * t; this.g += (c.g - this.g) * t; this.b += (c.b - this.b) * t; return this;
  }
  toString() { return '#' + this.getHex().toString(16).padStart(6, '0'); }
}

/* ---------- Euler / Quaternion ---------- */
class Euler {
  constructor() { this.x = 0; this.y = 0; this.z = 0; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(e) { this.x = e.x; this.y = e.y; this.z = e.z; return this; }
}
class Quat {
  constructor() { this.x = 0; this.y = 0; this.z = 0; this.w = 1; }
  copy(q) { this.x = q.x; this.y = q.y; this.z = q.z; this.w = q.w === undefined ? 1 : q.w; return this; }
  setFromUnitVectors(a, b) {
    const dot = a.x * b.x + a.y * b.y + a.z * b.z;
    this.w = Math.sqrt(Math.max(0, 1 + dot)) * 2;
    this.x = a.y * b.z - a.z * b.y;
    this.y = a.z * b.x - a.x * b.z;
    this.z = a.x * b.y - a.y * b.x;
    return this;
  }
}

/* ---------- Object3D 家族 ---------- */
class Obj3D {
  constructor() {
    this.position = new V3();
    this.rotation = new Euler();
    this.scale = new V3(1, 1, 1);
    this.quaternion = new Quat();
    this.up = new V3(0, 1, 0);
    this.children = [];
    this.parent = null;
    this.visible = true;
    this.userData = {};
    this.castShadow = false;
    this.receiveShadow = false;
    this.renderOrder = 0;
    this.name = '';
    this.isObject3D = true;
  }
  add(o) { if (o) { o.parent = this; this.children.push(o); } return this; }
  remove(o) {
    const i = this.children.indexOf(o);
    if (i >= 0) { this.children.splice(i, 1); o.parent = null; }
    return this;
  }
  traverse(cb) { cb(this); for (const c of this.children) c.traverse(cb); }
  lookAt() { /* 桩：不改变矩阵 */ }
  /* 世界坐标：桩里没有矩阵栈，沿父链累加 position 即可（炮口取弹道起点） */
  getWorldPosition(target) {
    let x = this.position.x, y = this.position.y, z = this.position.z;
    let p = this.parent;
    while (p) { x += p.position.x; y += p.position.y; z += p.position.z; p = p.parent; }
    return target.set(x, y, z);
  }
  clone() {
    const o = new this.constructor();
    o.position.copy(this.position);
    o.rotation.copy(this.rotation);
    o.scale.copy(this.scale);
    o.quaternion.copy(this.quaternion);
    o.visible = this.visible;
    o.renderOrder = this.renderOrder;
    o.userData = Object.assign({}, this.userData);
    if (this.material !== undefined) o.material = this.material;
    if (this.geometry !== undefined) o.geometry = this.geometry;
    return o;
  }
}
class Group extends Obj3D { constructor() { super(); this.isGroup = true; this.type = 'Group'; } }
class Scene extends Obj3D {
  constructor() { super(); this.background = null; this.fog = null; this.isScene = true; }
}
class Mesh extends Obj3D {
  constructor(geometry, material) {
    super();
    this.geometry = geometry; this.material = material;
    this.isMesh = true; this.type = 'Mesh';
  }
}
class Sprite extends Obj3D {
  constructor(material) { super(); this.material = material; this.isSprite = true; this.type = 'Sprite'; }
}
class Line extends Obj3D {
  constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; this.isLine = true; this.type = 'Line'; }
}
class PerspectiveCamera extends Obj3D {
  constructor(fov = 50, aspect = 1, near = 0.1, far = 2000) {
    super(); this.fov = fov; this.aspect = aspect; this.near = near; this.far = far;
    this.isPerspectiveCamera = true; this.type = 'PerspectiveCamera';
  }
  updateProjectionMatrix() { }
}

/* ---------- 材质 ---------- */
class Material {
  constructor(p = {}) {
    this.color = new Col(p.color === undefined ? 0xffffff : p.color);
    this.emissive = new Col(p.emissive === undefined ? 0x000000 : p.emissive);
    this.opacity = p.opacity === undefined ? 1 : p.opacity;
    this.transparent = !!p.transparent;
    this.blending = p.blending === undefined ? 0 : p.blending;
    this.depthTest = p.depthTest === undefined ? true : p.depthTest;
    this.depthWrite = p.depthWrite === undefined ? true : p.depthWrite;
    this.side = p.side === undefined ? 0 : p.side;
    this.roughness = p.roughness === undefined ? 1 : p.roughness;
    this.metalness = p.metalness === undefined ? 0 : p.metalness;
    this.map = p.map === undefined ? null : p.map;
    this.visible = true;
    this.isMaterial = true;
  }
  clone() {
    const m = new this.constructor();
    m.color = this.color.clone();
    m.emissive = this.emissive.clone();
    m.opacity = this.opacity; m.transparent = this.transparent; m.blending = this.blending;
    m.depthTest = this.depthTest; m.depthWrite = this.depthWrite; m.side = this.side;
    m.roughness = this.roughness; m.metalness = this.metalness; m.map = this.map;
    return m;
  }
  dispose() { this.disposed = true; }
}
class MeshBasicMaterial extends Material { constructor(p) { super(p); this.isMeshBasicMaterial = true; this.type = 'MeshBasicMaterial'; } }
class MeshStandardMaterial extends Material { constructor(p) { super(p); this.isMeshStandardMaterial = true; this.type = 'MeshStandardMaterial'; } }
class SpriteMaterial extends Material { constructor(p) { super(p); this.isSpriteMaterial = true; this.type = 'SpriteMaterial'; } }
class LineBasicMaterial extends Material { constructor(p) { super(p); this.isLineBasicMaterial = true; this.type = 'LineBasicMaterial'; } }

/* ---------- 几何体 ---------- */
class Geometry {
  constructor(type) { this.type = type || 'Geometry'; this.isBufferGeometry = true; }
  clone() { return new this.constructor(); }
  dispose() { this.disposed = true; }
}
class BoxGeometry extends Geometry { constructor() { super('BoxGeometry'); } }
class SphereGeometry extends Geometry { constructor() { super('SphereGeometry'); } }
class CylinderGeometry extends Geometry { constructor() { super('CylinderGeometry'); } }
class ConeGeometry extends Geometry { constructor() { super('ConeGeometry'); } }
class TorusGeometry extends Geometry { constructor() { super('TorusGeometry'); } }
class RingGeometry extends Geometry { constructor() { super('RingGeometry'); } }
class OctahedronGeometry extends Geometry { constructor() { super('OctahedronGeometry'); } }
class PlaneGeometry extends Geometry { constructor() { super('PlaneGeometry'); } }
class CircleGeometry extends Geometry { constructor() { super('CircleGeometry'); } }
class IcosahedronGeometry extends Geometry { constructor() { super('IcosahedronGeometry'); } }
class CanvasTexture {
  constructor(img) { this.image = img; this.isTexture = true; }
  dispose() { this.disposed = true; }
}

/* ---------- 灯光 ---------- */
class Light extends Obj3D {
  constructor(color, intensity) { super(); this.color = new Col(color); this.intensity = intensity === undefined ? 1 : intensity; }
}
class HemisphereLight extends Light { constructor(c, g, i) { super(c, i); this.groundColor = new Col(g); this.type = 'HemisphereLight'; } }
class DirectionalLight extends Light {
  constructor(c, i) {
    super(c, i); this.type = 'DirectionalLight';
    this.shadow = {
      mapSize: new V2(512, 512),
      camera: { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 500 },
      bias: 0
    };
  }
}
class PointLight extends Light { constructor(c, i, d) { super(c, i); this.distance = d || 0; this.type = 'PointLight'; } }

/* ---------- 其它 ---------- */
class GridHelper extends Obj3D {
  constructor(size, div, c1, c2) {
    super(); this.type = 'GridHelper';
    this.material = new MeshBasicMaterial({ color: c1 });
    this.geometry = new Geometry('GridHelper');
  }
}
class Fog {
  constructor(color, near, far) { this.color = new Col(color); this.near = near; this.far = far; this.isFog = true; }
}
class Clock {
  constructor() { this.startTime = 0; this.oldTime = 0; this.elapsedTime = 0; }
  getDelta() { return 1 / 60; }
  getElapsedTime() { return this.elapsedTime; }
}
class Plane {
  constructor(normal, constant = 0) { this.normal = normal; this.constant = constant; }
}
class Ray {
  constructor() { this.origin = new V3(); this.direction = new V3(0, 0, -1); }
  intersectPlane(plane, target) {
    const n = plane.normal, d = plane.constant;
    const den = n.x * this.direction.x + n.y * this.direction.y + n.z * this.direction.z;
    if (den === 0) return null;
    const t = -(n.x * this.origin.x + n.y * this.origin.y + n.z * this.origin.z + d) / den;
    if (t < 0) return null;
    target.copy(this.origin).addScaledVector(this.direction, t);
    return target;
  }
}
class Raycaster {
  constructor() { this.ray = new Ray(); this.near = 0; this.far = Infinity; }
  setFromCamera() { /* 桩：不投影 */ }
  intersectObjects() { return []; }
}
class WebGLRenderer {
  constructor(p = {}) {
    this.domElement = { tagName: 'CANVAS', style: {}, addEventListener: noop, removeEventListener: noop, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1200, height: 800, right: 1200, bottom: 800 }), width: 1200, height: 800 };
    this.shadowMap = { enabled: false, type: 0 };
    this.outputColorSpace = '';
    this.info = { render: { calls: 0 } };
    this.antialias = !!p.antialias;
  }
  setSize(w, h) { this.domElement.width = w; this.domElement.height = h; }
  setPixelRatio() { }
  getPixelRatio() { return 1; }
  render() { this.info.render.calls++; }
  dispose() { }
}

/* ---------- BufferAttribute / BufferGeometry（角色网格） ---------- */
class BufferAttribute {
  constructor(array, itemSize) {
    this.array = array; this.itemSize = itemSize;
    this.count = array && itemSize ? array.length / itemSize : 0;
    this.isBufferAttribute = true;
  }
}
class Float32BufferAttribute extends BufferAttribute {
  constructor(arr, itemSize) { super(arr instanceof Float32Array ? arr : Float32Array.from(arr), itemSize); }
}
class Uint16BufferAttribute extends BufferAttribute {
  constructor(arr, itemSize) { super(arr instanceof Uint16Array ? arr : Uint16Array.from(arr), itemSize); }
}
class BufferGeometry extends Geometry {
  constructor() { super('BufferGeometry'); this.attributes = {}; this.index = null; }
  setAttribute(name, attr) { this.attributes[name] = attr; return this; }
  getAttribute(name) { return this.attributes[name]; }
  setIndex(input) {
    if (input && input.isBufferAttribute) this.index = input;
    else if (Array.isArray(input) || ArrayBuffer.isView(input)) this.index = new Uint16BufferAttribute(input, 1);
    return this;
  }
  computeVertexNormals() { /* 桩：法线由数据提供 */ }
  setFromPoints(points) {
    const arr = new Float32Array((points || []).length * 3);
    (points || []).forEach((p, i) => { arr[i*3] = p.x; arr[i*3+1] = p.y; arr[i*3+2] = p.z; });
    this.setAttribute('position', new Float32BufferAttribute(arr, 3));
    return this;
  }
  clone() { return new BufferGeometry(); }
}

const THREE = {
  REVISION: '160',
  Vector3: V3, Vector2: V2, Color: Col,
  Object3D: Obj3D, Group, Scene, Mesh, Sprite, PerspectiveCamera,
  MeshBasicMaterial, MeshStandardMaterial, SpriteMaterial, LineBasicMaterial, Line,
  BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, TorusGeometry,
  RingGeometry, OctahedronGeometry, PlaneGeometry, CircleGeometry, IcosahedronGeometry,
  BufferGeometry, BufferAttribute, Float32BufferAttribute, Uint16BufferAttribute,
  CanvasTexture,
  HemisphereLight, DirectionalLight, PointLight,
  GridHelper, Fog, Clock, Plane, Raycaster, WebGLRenderer,
  AdditiveBlending: 2, NormalBlending: 1, SubtractiveBlending: 3, MultiplyBlending: 4,
  DoubleSide: 2, FrontSide: 0, BackSide: 1,
  PCFSoftShadowMap: 2, PCFShadowMap: 1, BasicShadowMap: 0,
  SRGBColorSpace: 'srgb', LinearSRGBColorSpace: 'srgb-linear'
};

module.exports = { THREE, V3, Col, Obj3D, Material };
