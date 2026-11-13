// 方案库 · 03 第 7、8 条用的小零件（2026-11-12 01-2 号窗口：从 04 的 parts.js、chiller-panels.js 的 duct / rail、ctrl-parts.js 的 pumpStation、plans/lib-parts.js 拼成一份，
// 03 自己的副本，只给 plans/c7.js、c8.js 用；改了不影响 04、01）。都是场景里的配套件（不是飞奕产品），飞奕产品一律用产品库模型（X.product / din）。
// 里面有：Parts（带顶点色的几何体合并成少量网格）、led、decal、FONT；duct 线槽、rail 导轨；pumpStation 柜门操作单元（转换开关 set(u)）；
//   lcd 变频器液晶小屏、tray 电缆桥架、startPanelDraw 原有启动柜门面板、terminals 端子排、dashedBox 预留位虚线框、labelHider 收起场景原有的牌子、tempSensor 产品库温度传感器。
import * as THREE from "three";
import { block, cyl, mat } from "../kit/equipment.js";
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

// ---------- 线槽、导轨（照 08 的 chiller-panels.js） ----------
const DUCT = "#b5babe", DUCT_COVER = "#c9cdd0", SLOT = "#7d8489";
export function duct(P, [x0, y0], [x1, y1], zp, depth = 0.028) {
  P.block([x0, y0, zp], [x1, y1, zp + depth - 0.002], DUCT);
  P.block([x0 - 0.001, y0 - 0.001, zp + depth - 0.002], [x1 + 0.001, y1 + 0.001, zp + depth], DUCT_COVER);
  if (x1 - x0 > y1 - y0) for (let x = x0 + 0.006; x < x1 - 0.004; x += 0.012) for (const y of [y0, y1]) P.box([x, y, zp + depth / 2], [0.004, 0.0014, depth - 0.006], SLOT);
  else for (let y = y0 + 0.006; y < y1 - 0.004; y += 0.012) for (const x of [x0, x1]) P.box([x, y, zp + depth / 2], [0.0014, 0.004, depth - 0.006], SLOT);
}
export function rail(P, [x0, x1], y, zp) {
  P.block([x0, y - 0.0175, zp], [x1, y + 0.0175, zp + 0.008], "#c9ced2", "metal");
  for (let x = x0 + 0.01; x < x1 - 0.006; x += 0.02) P.box([x, y, zp + 0.0082], [0.012, 0.005, 0.0006], "#555b60", "metal");
}

// ---------- 柜门操作单元（照 04 的 ctrl-parts.js） ----------
// 画布贴图平面：draw(ctx, 宽像素, 高像素)；redraw 重画
function canvasPlane(w, h, px, draw, { basic = false } = {}) {
  const cv = document.createElement("canvas");
  cv.width = px;
  cv.height = Math.round((px * h) / w);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const material = basic
    ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
    : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  const ctx = cv.getContext("2d");
  const redraw = (fn = draw) => (fn(ctx, cv.width, cv.height), (tex.needsUpdate = true));
  redraw();
  return { mesh, redraw };
}
const lit = (color) => new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.3), emissive: color, emissiveIntensity: 0, roughness: 0.35 });

// ---------- ① 水泵柜门操作单元（200 × 300 毫米面板，正面朝 +z） ----------
// 转换开关三个位置：hand 手动（指向左上）、stop 停止（朝上）、auto 自动（指向右上）
export const SA_ANGLE = { hand: Math.PI / 4, stop: 0, auto: -Math.PI / 4 };
export const SA_NAME = { hand: "手动", stop: "停止", auto: "自动" };
export function pumpStation(parent, [x, y, z], name) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const W = 0.2, H = 0.3;
  block(g, [-W / 2, -H / 2, 0], [W / 2, H / 2, 0.004], mat("#3a3f44", { rough: 0.5 }));
  // 面板上的字：顶部铭牌（泵名）、灯和开关、按钮的标注
  const P = (px, py) => [((px + W / 2) / W) * 256, ((H / 2 - py) / H) * 384];
  const face = canvasPlane(W, H, 256, (c, cw, ch) => {
    c.fillStyle = "#3a3f44";
    c.fillRect(0, 0, cw, ch);
    c.fillStyle = "#1f4f8f";
    c.fillRect(10, 8, cw - 20, 44);
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `bold 25px ${FONT}`;
    c.fillText(name, cw / 2, 31);
    c.font = `20px ${FONT}`;
    for (const [t, px, py] of [["运行", -0.045, 0.055], ["故障", 0.045, 0.055], ["启动", -0.045, -0.118], ["停止", 0.045, -0.118]]) c.fillText(t, ...P(px, py));
    // 转换开关三个挡位的字：小一号、黄色，和指示灯的字分开
    c.font = `17px ${FONT}`;
    c.fillStyle = "#f2d36b";
    for (const [t, px, py] of [["手动", -0.06, 0.022], ["停止", 0, 0.036], ["自动", 0.06, 0.022]]) c.fillText(t, ...P(px, py));
    c.fillStyle = "#fff";
    c.font = `16px ${FONT}`;
    c.fillStyle = "#b9c3cc";
    c.fillText("转换开关 SA", ...P(0, -0.042));
  });
  face.mesh.position.z = 0.0045;
  g.add(face.mesh);
  const RING = mat("#9ea4a8", { rough: 0.4, metal: 0.3 });
  // 指示灯：运行（绿）、故障（黄）
  const lamp = (px, color) => {
    cyl(g, 0.017, 0.008, [px, 0.083, 0.008], RING, { axis: "z", segments: 22 });
    return cyl(g, 0.013, 0.012, [px, 0.083, 0.014], lit(color), { axis: "z", segments: 22 });
  };
  const run = lamp(-0.045, "#37d26b"), fault = lamp(0.045, "#f2b632");
  // 三位转换开关：黑色底座 + 可转的手柄（白色指示线）
  cyl(g, 0.026, 0.008, [0, 0, 0.008], mat("#1d2023", { rough: 0.4 }), { axis: "z", segments: 28 });
  const lever = new THREE.Group();
  lever.position.set(0, 0, 0.012);
  g.add(lever);
  block(lever, [-0.008, -0.026, 0], [0.008, 0.026, 0.016], mat("#24282b", { rough: 0.4 }));
  block(lever, [-0.0025, 0.008, 0.016], [0.0025, 0.024, 0.0168], mat("#f4f4f0", { rough: 0.4 }));
  // 启动（绿）/ 停止（红）按钮
  const button = (px, color) => {
    cyl(g, 0.02, 0.008, [px, -0.085, 0.008], RING, { axis: "z", segments: 22 });
    return cyl(g, 0.016, 0.014, [px, -0.085, 0.015], new THREE.MeshStandardMaterial({ color, roughness: 0.4 }), { axis: "z", segments: 22 });
  };
  const start = button(-0.045, "#2fb35a"), stop = button(0.045, "#d8322b");
  const rec = { g, lever, run, fault, start, stop, sa: "auto", angle: SA_ANGLE.auto, press: 0, pressed: null };
  lever.rotation.z = rec.angle;
  // 方案库加的（2026-11-12，照 01 的同名函数）：set(u) 直接把手柄摆到「手动（本地）」u = 0 和「自动（远程 / 飞奕）」u = 1 之间
  rec.set = (u) => {
    rec.angle = SA_ANGLE.hand + (SA_ANGLE.auto - SA_ANGLE.hand) * Math.max(0, Math.min(1, u));
    lever.rotation.z = rec.angle;
    rec.sa = u >= 0.5 ? "auto" : "hand";
  };
  // 每帧：手柄转到目标挡位，指示灯按状态亮灭；按下的按钮往里缩一下
  rec.update = (dt, { running, alarm = false }) => {
    rec.angle += (SA_ANGLE[rec.sa] - rec.angle) * (1 - Math.exp(-dt / 0.08));
    lever.rotation.z = rec.angle;
    run.material.emissiveIntensity = running ? 1.8 : 0;
    fault.material.emissiveIntensity = alarm ? 1.8 : 0;
    if (rec.press > 0) rec.press -= dt;
    for (const b of [start, stop]) b.position.z = 0.015 - (b === rec.pressed && rec.press > 0 ? 0.006 : 0);
  };
  return rec;
}


// ---------- 方案库小零件（照 04 的 plans/lib-parts.js） ----------

// 液晶小屏：画布贴图，set(大字, 单位) 重画（数字不变不重画）
export function lcd(parent, w, h, at, { bg = '#0b2417', fg = '#86ffa8' } = {}) {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = Math.round((256 * h) / w);
  const c = cv.getContext('2d');
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  mesh.position.set(...at);
  parent.add(mesh);
  let last = null;
  const set = (big, unit = 'Hz') => {
    const key = `${big}|${unit}`;
    if (key === last) return;
    last = key;
    c.fillStyle = bg;
    c.fillRect(0, 0, cv.width, cv.height);
    c.fillStyle = fg;
    c.textBaseline = 'middle';
    c.textAlign = 'right';
    c.font = `bold ${cv.height * 0.62}px Menlo, Consolas, monospace`;
    c.fillText(big, cv.width * 0.78, cv.height * 0.54);
    c.textAlign = 'left';
    c.font = `bold ${cv.height * 0.34}px ${FONT}`;
    c.fillText(unit, cv.width * 0.8, cv.height * 0.62);
    map.needsUpdate = true;
  };
  set('0.00');
  return Object.assign(set, { mesh });
}

// 柜门上的旋钮（正面朝 +z，贴在门外面 z = 0.02）：白色底座 + 黑色旋钮 + 上方一块小铭牌「标题 / 左档 · 右档」。返回 set(u)：0 在左档、1 在右档
export function selector(parent, [x, y], { title, left = '本地', right = '远程', z = 0.02 } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const P = new Parts();
  P.cyl([0, 0, 0.004], 0.03, 0.008, '#e9ebec', { axis: 'z', seg: 28 });
  P.cyl([0, 0, 0.0085], 0.024, 0.001, '#c9cdd0', { axis: 'z', seg: 28, kind: 'metal' });
  P.build(g);
  const knob = new THREE.Group();
  knob.position.z = 0.009;
  g.add(knob);
  const K = new Parts();
  K.cyl([0, 0, 0.008], 0.018, 0.016, '#1d1f22', { axis: 'z', seg: 24 });
  K.box([0, 0.004, 0.019], [0.009, 0.034, 0.008], '#1d1f22');
  K.box([0, 0.014, 0.0232], [0.003, 0.012, 0.0008], '#f4f4f4');
  K.build(knob);
  decal(g, 0.12, 0.05, [0, 0.062, 0.0012], (c, W, H) => {
    c.fillStyle = '#f2f4f5';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#8a9095';
    c.lineWidth = 3;
    c.strokeRect(2, 2, W - 4, H - 4);
    c.fillStyle = '#2a3036';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `bold ${H * 0.36}px ${FONT}`;
    c.fillText(title, W / 2, H * 0.32);
    c.font = `${H * 0.3}px ${FONT}`;
    c.fillText(`${left}  ·  ${right}`, W / 2, H * 0.74);
  }, { px: 256 });
  const set = (u) => (knob.rotation.z = THREE.MathUtils.lerp(Math.PI / 4, -Math.PI / 4, Math.max(0, Math.min(1, u))));
  set(0);
  return Object.assign(set, { g });
}

// 指示灯（圆，贴门外面）：返回 set(亮度 0～1)
export const lamp = (parent, [x, y], color, z = 0.021) => led(parent, [x, y, z], color, { size: [0.026, 0.026], round: true });

// 电缆桥架（槽式，钢板）：沿 x 或 z 走，底板 + 两侧挡板 + 往上到顶板的吊杆
export function tray(parent, { axis = 'x', from, to, y, at, width = 0.2, ceil = 3.98, step = 1.5 }) {
  const P = new Parts(), C = '#a3aaaf', a0 = Math.min(from, to), a1 = Math.max(from, to), w0 = at - width / 2, w1 = at + width / 2;
  const B = (u0, u1, y0, y1, v0, v1) => (axis === 'x' ? P.block([u0, y0, v0], [u1, y1, v1], C, 'metal') : P.block([v0, y0, u0], [v1, y1, u1], C, 'metal'));
  B(a0, a1, y - 0.006, y, w0, w1);
  B(a0, a1, y, y + 0.06, w0 - 0.003, w0 + 0.003);
  B(a0, a1, y, y + 0.06, w1 - 0.003, w1 + 0.003);
  for (let u = a0 + 0.15; u < a1; u += step) {
    for (const v of [w0 - 0.025, w1 + 0.025]) P.cyl(axis === 'x' ? [u, (y + ceil) / 2, v] : [v, (y + ceil) / 2, u], 0.005, ceil - y, '#8a9095', { kind: 'metal', seg: 8 });
    B(u - 0.02, u + 0.02, y - 0.02, y - 0.006, w0 - 0.04, w1 + 0.04); // 托臂
  }
  const g = new THREE.Group();
  parent.add(g);
  P.build(g, { shadow: true });
  return g;
}

// 原有水泵启动柜（工频直接启动）的门面板：三台泵各一组「运行灯（绿）· 停止灯（红）· 启动 / 停止按钮」，标题写工频直接启动。
// after = true：1#、2# 已经不走工频启动了，这两组灯灭、下面标一行字 moved（方式二「已改接变频柜」，方式一「已改成变频」）；title 是面板顶上那行字
export function startPanelDraw(after, moved = '已改接变频柜', title = '冷却泵启动柜 · 工频直接启动') {
  return (c, W, H) => {
    c.fillStyle = '#e3e6e8';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#7d848a';
    c.lineWidth = 4;
    c.strokeRect(3, 3, W - 6, H - 6);
    c.fillStyle = '#2a3036';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `bold ${H * 0.11}px ${FONT}`;
    c.fillText(title, W / 2, H * 0.12);
    for (let i = 0; i < 3; i++) {
      const cx = W * (0.2 + i * 0.3), gone = after && i < 2, run = !gone && i < 2;
      const dot = (x, y, r, col) => (c.beginPath(), c.arc(x, y, r, 0, Math.PI * 2), (c.fillStyle = col), c.fill());
      dot(cx - W * 0.06, H * 0.36, H * 0.07, run ? '#3dff6e' : '#2c5a3a');
      dot(cx + W * 0.06, H * 0.36, H * 0.07, !run && !gone ? '#ff4a3d' : '#5a2c2c');
      dot(cx - W * 0.06, H * 0.58, H * 0.06, '#2f9e4f');
      dot(cx + W * 0.06, H * 0.58, H * 0.06, '#c8302b');
      c.fillStyle = '#2a3036';
      c.font = `${H * 0.075}px ${FONT}`;
      c.fillText('运行   停止', cx, H * 0.47);
      c.font = `bold ${H * 0.09}px ${FONT}`;
      c.fillText(`${i + 1}# 泵${i === 2 ? '（备用）' : ''}`, cx, H * 0.75);
      if (gone) (c.fillStyle = '#c2410c'), (c.font = `bold ${H * 0.075}px ${FONT}`), c.fillText(moved, cx, H * 0.88);
    }
  };
}

// 导轨式 24V 电源（安装板前，正面朝 +z）：浅灰外壳 + 顶上一排螺钉端子 + 「DC 24V」铭牌，返回电源灯 set(0～1)
export function psu(parent, [x, y], { w = 0.07, h = 0.1, d = 0.06 } = {}) {
  const P = new Parts();
  P.block([x - w / 2, y, 0.008], [x + w / 2, y + h, 0.008 + d], '#d6d9dc');
  P.block([x - w / 2 + 0.004, y + h * 0.2, 0.008 + d], [x + w / 2 - 0.004, y + h * 0.7, 0.008 + d + 0.002], '#c4c8cc');
  for (let k = 0; k < 4; k++) P.cyl([x - w / 2 + 0.012 + k * ((w - 0.024) / 3), y + h - 0.01, 0.008 + d + 0.001], 0.0035, 0.002, '#c9a13b', { axis: 'z', seg: 8, kind: 'metal' });
  P.build(parent);
  decal(parent, w * 0.8, h * 0.18, [x, y + h * 0.45, 0.008 + d + 0.0025], (c, W, H) => {
    c.fillStyle = '#2a3036';
    c.font = `bold ${H * 0.7}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('DC 24V', W / 2, H / 2 + 1);
  }, { px: 160 });
  return led(parent, [x + w / 2 - 0.012, y + h * 0.82, 0.008 + d + 0.0025], '#52f07a', { size: [0.006, 0.006], round: true });
}

// 端子排（导轨上一排灰色端子，每个顶上一颗螺钉）
export function terminals(parent, [x0, x1], y, { pitch = 0.012, h = 0.05 } = {}) {
  const P = new Parts();
  P.block([x0 - 0.004, y - 0.0175, 0], [x1 + 0.004, y + 0.0175, 0.008], '#c9ced2', 'metal');
  let k = 0;
  for (let x = x0; x <= x1; x += pitch, k++) {
    P.block([x - pitch / 2 + 0.0008, y - h / 2, 0.008], [x + pitch / 2 - 0.0008, y + h / 2, 0.05], k % 6 === 5 ? '#e8c22a' : '#9aa1a7');
    for (const dy of [-h * 0.3, h * 0.3]) P.cyl([x, y + dy, 0.0505], 0.0028, 0.001, '#c9a13b', { axis: 'z', seg: 8, kind: 'metal' });
  }
  P.build(parent);
}

// 预留位：一圈绿色虚线框（长方体的 12 条边，每条边切成几段小方条；不透明、不受灯光影响）。给落地柜、挂墙箱的「先留好位置」用，返回组
export function dashedBox(parent, [x0, y0, z0], [x1, y1, z1], { color = '#35c46a', t = 0.014, pitch = 0.16 } = {}) {
  const P = new Parts();
  const seg = (a, b) => {
    const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / pitch));
    for (let i = 0; i < n; i++) {
      const p0 = a.map((v, k) => v + ((b[k] - v) * (i + 0.2)) / n), p1 = a.map((v, k) => v + ((b[k] - v) * (i + 0.8)) / n);
      P.block(p0.map((v, k) => Math.min(v, p1[k]) - t / 2), p0.map((v, k) => Math.max(v, p1[k]) + t / 2), color, 'glow');
    }
  };
  for (const u of [0, 1]) for (const v of [0, 1]) {
    seg([x0, u ? y1 : y0, v ? z1 : z0], [x1, u ? y1 : y0, v ? z1 : z0]);
    seg([u ? x1 : x0, y0, v ? z1 : z0], [u ? x1 : x0, y1, v ? z1 : z0]);
    seg([u ? x1 : x0, v ? y1 : y0, z0], [u ? x1 : x0, v ? y1 : y0, z1]);
  }
  const g = new THREE.Group();
  parent.add(g);
  P.build(g);
  return g;
}

// 收起场景里原有的几块文字牌（例如镜头贴近总管时飘在管子上的「冷冻水泵 1#」灰字）：只还原自己收起的，不碰别人设的
export function labelHider(world, test) {
  let list = null, hid = false;
  return (want) => {
    if (want === hid) return;
    if (!list) {
      list = [];
      world.traverse((o) => o.isCSS2DObject && test(o.element.textContent ?? '') && list.push(o));
    }
    for (const o of list) {
      if (want && !o.userData.hidden) (o.userData.hidden = true), (o.userData.libHid = true);
      else if (!want && o.userData.libHid) (o.userData.hidden = false), delete o.userData.libHid;
    }
    hid = want;
  };
}

// 产品库的温度传感器（data/products.json「温度传感器」，11-06 用户给的插入式模型：红色接线盒 + 侧面出线口 + 插入杆，原尺寸约 151 × 260 × 128 mm），插在沿 x 走的水管顶上。
// at：管顶那一点（父物体坐标）；插入杆往管里插 sink（按原尺寸算，跟着 scale 放大），接线盒露在上面。出线口朝 -x（模型自己的朝向，不转）。
// 返回 { g 放模型的组, exit 出线口外端（父物体坐标）, top 接线盒顶 }。位置按模型外形尺寸算，不按模型里的零件找（模型随时会换）。
export function tempSensor(X, parent, [x, y, z], { scale = 1.3, sink = 0.1 } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y - sink * scale, z);
  g.add(X.product('温度传感器', scale));
  parent.add(g);
  const base = y - sink * scale;
  return { g, exit: [x - 0.0755 * scale - 0.01, base + 0.2 * scale, z], top: [x, base + 0.26 * scale, z] };
}
