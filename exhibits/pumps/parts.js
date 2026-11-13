// 本场景自己画的小零件（柜内电路板、线槽、导线、表计这类不是飞奕产品的东西）：
// 带顶点色的几何体先收集起来，最后按材质合并成少量网格（柜里零件多，合并后画得快）。飞奕产品一律用产品库模型（X.product / din），不在这里画。
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const MATERIALS = {
  matte: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05 }),
  gloss: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.1 }),
  metal: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.65 }),
  glow: () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
};

export class Parts {
  constructor() {
    this.lists = { matte: [], gloss: [], metal: [], glow: [] };
  }
  add(geometry, color, kind = "matte") {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    const c = new THREE.Color(color), n = g.getAttribute("position").count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    this.lists[kind].push(g);
    return this;
  }
  // 按中心和尺寸放盒子
  box([x, y, z], [sx, sy, sz], color, kind) {
    return this.add(new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z), color, kind);
  }
  // 按 min / max 角点放盒子
  block(a, b, color, kind) {
    return this.box([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [b[0] - a[0], b[1] - a[1], b[2] - a[2]], color, kind);
  }
  cyl([x, y, z], r, h, color, { axis = "y", seg = 16, r2 = r, kind = "matte" } = {}) {
    const g = new THREE.CylinderGeometry(r2, r, h, seg);
    if (axis === "x") g.rotateZ(-Math.PI / 2);
    if (axis === "z") g.rotateX(Math.PI / 2);
    return this.add(g.translate(x, y, z), color, kind);
  }
  torus([x, y, z], R, r, color, { axis = "z", kind = "metal", seg = 24 } = {}) {
    const g = new THREE.TorusGeometry(R, r, 8, seg);
    if (axis === "y") g.rotateX(Math.PI / 2);
    if (axis === "x") g.rotateY(Math.PI / 2);
    return this.add(g.translate(x, y, z), color, kind);
  }
  // 导线 / 电缆：按折线走，拐角倒圆；返回整根线的曲线（信号光点沿它跑）
  tube(points, r, color, { kind = "matte", bend = 0.012, seg = 6 } = {}) {
    const path = polyline(points, bend);
    if (!path) return null;
    this.add(new THREE.TubeGeometry(path, Math.max(4, Math.ceil(path.getLength() / 0.008)), r, seg, false), color, kind);
    return path;
  }
  build(parent, { shadow = false } = {}) {
    const meshes = [];
    for (const [kind, list] of Object.entries(this.lists)) {
      if (!list.length) continue;
      const mesh = new THREE.Mesh(mergeGeometries(list, false), MATERIALS[kind]());
      for (const g of list) g.dispose();
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      parent.add(mesh);
      meshes.push(mesh);
    }
    this.lists = { matte: [], gloss: [], metal: [], glow: [] };
    return meshes;
  }
}

// 折线 → 曲线（拐角处用二次贝塞尔倒圆）
export function polyline(points, bend = 0.012) {
  const at = points.map((p) => new THREE.Vector3(...p)).filter((p, i, all) => !i || p.distanceTo(all[i - 1]) > 1e-5);
  if (at.length < 2) return null;
  const path = new THREE.CurvePath();
  let from = at[0];
  for (let i = 1; i < at.length - 1; i++) {
    const c = at[i], b = at[i - 1], n = at[i + 1];
    const k = Math.min(bend, c.distanceTo(b) / 2, c.distanceTo(n) / 2);
    const p0 = c.clone().addScaledVector(b.clone().sub(c).normalize(), k);
    const p1 = c.clone().addScaledVector(n.clone().sub(c).normalize(), k);
    if (from.distanceTo(p0) > 1e-6) path.add(new THREE.LineCurve3(from, p0));
    path.add(new THREE.QuadraticBezierCurve3(p0, c, p1));
    from = p1;
  }
  path.add(new THREE.LineCurve3(from, at.at(-1)));
  return path;
}

// 指示灯：单独一个小网格（要闪），返回 set(亮度 0～1)
export function led(parent, [x, y, z], color, { size = [0.003, 0.002], round = false } = {}) {
  const on = new THREE.Color(color), off = new THREE.Color(color).multiplyScalar(0.18);
  const m = new THREE.Mesh(round ? new THREE.CylinderGeometry(size[0] / 2, size[0] / 2, 0.0012, 12).rotateX(Math.PI / 2) : new THREE.BoxGeometry(size[0], size[1], 0.0012), new THREE.MeshBasicMaterial({ color: off.clone(), toneMapped: false }));
  m.position.set(x, y, z);
  parent.add(m);
  let shown = -1;
  const own = m.material; // 只改自己的材质（2026-11-12：方案库虚化时 m.material 会换成大家共用的半透明材质，改它会把整片虚化都染成灯的颜色）
  const set = (v) => {
    if (Math.abs(v - shown) < 0.01) return;
    shown = v;
    own.color.copy(off).lerp(on, v);
  };
  set(0);
  return Object.assign(set, { mesh: m });
}

// 贴面文字 / 图案：画布贴图贴在一块小平面上（正面朝 +z）
export function decal(parent, w, h, [x, y, z], draw, { px = 512, glow = false, rotY = 0 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = px;
  canvas.height = Math.round((px * h) / w);
  draw(canvas.getContext("2d"), canvas.width, canvas.height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const material = glow
    ? new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    : new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  parent.add(mesh);
  return mesh;
}
export const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';

// ---------- 分步安装用 ----------
// 会「长出来」的线：单独一个网格（不和别的合并），set(u) 只画走线的前 u 那一段（TubeGeometry 的三角形按沿线顺序排，按段截掉就行）
const WIRE_MATS = new Map();
export function growWire(parent, points, r, color, { bend = 0.012, seg = 6 } = {}) {
  const path = polyline(points, bend);
  const n = Math.max(4, Math.ceil(path.getLength() / 0.005));
  const geo = new THREE.TubeGeometry(path, n, r, seg, false);
  if (!WIRE_MATS.has(color)) WIRE_MATS.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05 }));
  const mesh = new THREE.Mesh(geo, WIRE_MATS.get(color));
  mesh.receiveShadow = true;
  parent.add(mesh);
  const per = seg * 6;
  const set = (u) => {
    const k = Math.round(Math.min(1, Math.max(0, u)) * n);
    geo.setDrawRange(0, k * per);
    mesh.visible = k > 0;
  };
  return { mesh, path, set, len: path.getLength() };
}

// 一处的加装件：一组组零件（part：整组从 from 偏移的地方滑到位）和一根根线（wire：沿走线长出来）。
// 每样带 phase（演示里按 phase 分步装：导轨、互感器、接线、天线……），site 不写就算这处的
export class Kit {
  constructor(parent) {
    this.root = new THREE.Group();
    parent.add(this.root);
    this.items = [];
  }
  part(draw, { phase = "part", from = [0, 0, 0.08], site } = {}) {
    const g = new THREE.Group();
    this.root.add(g);
    const P = new Parts();
    const ret = draw(P, g);
    P.build(g, { shadow: true });
    const off = new THREE.Vector3(...from);
    const item = {
      kind: "part", phase, site, g, ret,
      set: (u) => {
        const e = 1 - (1 - Math.min(1, Math.max(0, u))) ** 3;
        g.visible = u > 0.001;
        g.position.copy(off).multiplyScalar(1 - e);
      },
    };
    this.items.push(item);
    return item;
  }
  wire(points, r, color, { phase = "wire", site, bend = 0.012, seg = 6 } = {}) {
    const item = { kind: "wire", phase, site, ...growWire(this.root, points, r, color, { bend, seg }) };
    this.items.push(item);
    return item;
  }
}
