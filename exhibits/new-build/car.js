// 园区里的小汽车（2026-11-06 用户：「减少移动的车，建模可以再细节一些，量少一些」）。轿车、SUV 两种：
// 侧面轮廓挤出成车身（带轮拱缺口、边缘倒圆），车窗、前挡、后挡、黑色 B / C 柱，轮胎 + 轮毂（辐条、轮毂盖，开起来会转），
// 前大灯、尾灯、进气格栅、前后车牌、后视镜、门把手、门缝、底部黑色裙边，SUV 加车顶行李架。
// 单位米，车头朝 +x，原点在车底中心（地面），左右对称（z）。car(kind, color, { lit }) → { g, wheels, r }
import { THREE } from "./kit/exhibit-kit.js";

const BEVEL = 0.04;
const KINDS = {
  sedan: {
    W: 1.8, y0: 0.28, r: 0.32, axle: 1.38, fx: 2.2, rx: -2.22,
    // 车身侧面轮廓（车底以上，从车头往车尾）
    top: [[2.26, 0.34], [2.32, 0.52], [2.28, 0.74], [1.9, 0.82], [1.0, 0.9], [0.2, 1.37], [-0.95, 1.42], [-1.75, 1.0], [-2.2, 0.95], [-2.3, 0.72], [-2.28, 0.36]],
    side: [[0.95, 0.93], [0.22, 1.31], [-0.92, 1.35], [-1.62, 1.0]], // 侧窗
    front: [[1.0, 0.9], [0.2, 1.37]], rear: [[-0.95, 1.42], [-1.75, 1.0]], // 前挡、后挡
    pillars: [[-0.4, 0.94, 1.33]], seams: [[0.96, 0.4, 0.9], [-0.4, 0.4, 0.94], [-1.28, 0.78, 0.98]], handles: [0.3, -0.84], belt: 0.86,
    head: 0.68, tail: [0.84, 0.1], grille: 0.48, plateF: 0.36, plateR: 0.6,
  },
  suv: {
    W: 1.88, y0: 0.34, r: 0.36, axle: 1.45, fx: 2.24, rx: -2.28,
    top: [[2.3, 0.4], [2.36, 0.6], [2.32, 0.9], [1.95, 0.98], [1.1, 1.04], [0.38, 1.6], [-1.95, 1.64], [-2.3, 1.52], [-2.36, 1.0], [-2.34, 0.42]],
    side: [[1.03, 1.08], [0.42, 1.55], [-1.88, 1.58], [-2.08, 1.1]],
    front: [[1.1, 1.04], [0.38, 1.6]], rear: [[-2.3, 1.52], [-2.36, 1.0]],
    pillars: [[-0.45, 1.08, 1.56], [-1.3, 1.08, 1.57]], seams: [[1.04, 0.5, 1.04], [-0.45, 0.5, 1.08], [-1.32, 0.86, 1.08]], handles: [0.3, -0.98], belt: 0.98,
    head: 0.84, tail: [1.12, 0.3], grille: 0.62, plateF: 0.46, plateR: 0.8, rails: true,
  },
};

// 轮廓线在车头（s = 1）或车尾（s = -1）那一侧、给定高度处的 x（没算倒圆，调用方再加 BEVEL）
function edgeX(k, y, s) {
  const chain = s > 0 ? [[k.fx, k.y0], ...k.top.filter(([x]) => x > 1.6)] : [...k.top.filter(([x]) => x < -1.6), [k.rx, k.y0]];
  let best = s > 0 ? k.fx : k.rx;
  for (let i = 0; i < chain.length - 1; i++) {
    const [[xa, ya], [xb, yb]] = [chain[i], chain[i + 1]];
    if ((y - ya) * (y - yb) > 0 || ya === yb) continue;
    const x = xa + ((y - ya) / (yb - ya)) * (xb - xa);
    if (s * x > s * best) best = x;
  }
  return best;
}

const GEO = {};
function geos(kind) {
  if (GEO[kind]) return GEO[kind];
  const k = KINDS[kind];
  const depth = k.W - 2 * BEVEL;
  // 车身：车底一条线，两个轮拱处往上挖半圆，再沿轮廓绕回来
  const s = new THREE.Shape();
  const R = k.r + 0.1, a = Math.asin((k.y0 - k.r) / R);
  s.moveTo(k.rx, k.y0);
  for (const cx of [-k.axle, k.axle]) s.absarc(cx, k.r, R, Math.PI - a, a, true);
  s.lineTo(k.fx, k.y0);
  for (const [x, y] of k.top) s.lineTo(x, y);
  s.closePath();
  const body = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: BEVEL, bevelSegments: 3, curveSegments: 18 });
  body.translate(0, 0, -depth / 2);
  body.computeVertexNormals();
  // 侧窗：比车身宽一点点，两侧各露出 6 毫米（前后挡风那几个面藏在车身里面）
  const w = new THREE.Shape(k.side.map(([x, y]) => new THREE.Vector2(x, y)));
  const sideW = k.W + 0.012;
  const side = new THREE.ExtrudeGeometry(w, { depth: sideW, bevelEnabled: false });
  side.translate(0, 0, -sideW / 2);
  return (GEO[kind] = { body, side, tire: new THREE.CylinderGeometry(k.r, k.r, 0.24, 28), rim: new THREE.CylinderGeometry(k.r * 0.64, k.r * 0.64, 0.03, 24), hub: new THREE.CylinderGeometry(k.r * 0.16, k.r * 0.16, 0.045, 14), box: new THREE.BoxGeometry(1, 1, 1) });
}

const MATS = {};
const m = (key, make) => (MATS[key] ??= make());
const paint = (c) => m(`p${c}`, () => new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.35 }));
const GLASS = () => m("glass", () => new THREE.MeshStandardMaterial({ color: "#26323b", roughness: 0.08, metalness: 0.6 }));
const BLACK = () => m("black", () => new THREE.MeshStandardMaterial({ color: "#17191b", roughness: 0.6 }));
const TIRE = () => m("tire", () => new THREE.MeshStandardMaterial({ color: "#1c1d1f", roughness: 0.85 }));
const RIM = () => m("rim", () => new THREE.MeshStandardMaterial({ color: "#c3c8cc", roughness: 0.3, metalness: 0.75 }));
const SEAM = () => m("seam", () => new THREE.MeshStandardMaterial({ color: "#3a3f44", roughness: 0.6 }));
const PLATE = () => m("plate", () => new THREE.MeshStandardMaterial({ color: "#2f6fd8", roughness: 0.5 }));
const RAIL = () => m("rail", () => new THREE.MeshStandardMaterial({ color: "#8d9398", roughness: 0.4, metalness: 0.6 }));
const lamp = (c, on) => m(`l${c}${on}`, () => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: on ? 1.6 : 0.35, roughness: 0.25 }));

export function car(kind = "sedan", color = "#d9dde0", { lit = false } = {}) {
  const k = KINDS[kind], G = geos(kind);
  const g = new THREE.Group();
  const add = (geo, mat, [x, y, z], [sx, sy, sz] = [1, 1, 1]) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    g.add(o);
    return o;
  };
  const cube = (mat, at, size) => add(G.box, mat, at, size);
  const half = k.W / 2; // 车身侧面（倒圆之后）的 z
  const body = add(G.body, paint(color), [0, 0, 0]);
  body.castShadow = true;
  add(G.side, GLASS(), [0, 0, 0]);
  // 前挡、后挡：一块薄玻璃贴在斜面外面 1 厘米
  for (const [[xa, ya], [xb, yb]] of [k.front, k.rear]) {
    const dx = xb - xa, dy = yb - ya, len = Math.hypot(dx, dy), nx = dy / len, ny = -dx / len;
    const o = cube(GLASS(), [(xa + xb) / 2 + nx * (BEVEL + 0.008), (ya + yb) / 2 + ny * (BEVEL + 0.008), 0], [len * 0.9, 0.012, k.W - 0.28]);
    o.rotation.z = Math.atan2(dy, dx);
  }
  for (const [x, y0, y1] of k.pillars) cube(BLACK(), [x, (y0 + y1) / 2, 0], [0.09, y1 - y0, k.W + 0.034]); // B / C 柱
  for (const [x, y0, y1] of k.seams) for (const s of [-1, 1]) cube(SEAM(), [x, (y0 + y1) / 2, s * (half + 0.002)], [0.012, y1 - y0, 0.008]); // 门缝
  for (const x of k.handles) for (const s of [-1, 1]) cube(BLACK(), [x, k.belt - 0.03, s * (half + 0.005)], [0.15, 0.03, 0.02]); // 门把手
  const sk = k.axle - k.r - 0.16;
  for (const s of [-1, 1]) cube(BLACK(), [0, k.y0 + 0.06, s * (half + 0.004)], [2 * sk, 0.1, 0.02]); // 底部裙边
  // 后视镜：黑色支杆 + 车身色镜壳
  const mx = k.front[0][0] - 0.08, my = k.front[0][1] + 0.08;
  for (const s of [-1, 1]) {
    cube(BLACK(), [mx, my - 0.03, s * (half + 0.03)], [0.06, 0.04, 0.08]);
    cube(paint(color), [mx - 0.02, my + 0.03, s * (half + 0.1)], [0.16, 0.1, 0.12]);
  }
  // 车头车尾：灯、格栅、车牌，都贴在轮廓外面，嵌进车身 1 厘米
  const stick = (s, y, size, mat, z = 0) => cube(mat, [edgeX(k, y, s) + s * (BEVEL + size[0] / 2 - 0.01), y, z], size);
  for (const z of [-1, 1]) {
    stick(1, k.head, [0.05, 0.09, 0.34], lamp("#fff4d6", lit), z * (half - 0.32));
    stick(-1, k.tail[0], [0.05, 0.09 + k.tail[1] * 0.6, 0.3], lamp("#e0352b", lit), z * (half - 0.3));
  }
  stick(1, k.grille, [0.04, 0.14, 0.86], BLACK());
  stick(1, k.plateF, [0.03, 0.12, 0.44], PLATE());
  stick(-1, k.plateR, [0.03, 0.12, 0.44], PLATE());
  if (k.rails) {
    const ry = 1.64 + BEVEL; // 车顶面
    for (const s of [-1, 1]) {
      cube(RAIL(), [-0.8, ry + 0.06, s * 0.62], [2.2, 0.03, 0.04]);
      for (const x of [0.2, -1.8]) cube(RAIL(), [x, ry + 0.025, s * 0.62], [0.08, 0.05, 0.05]);
    }
  }
  // 轮子：轮胎 + 银色轮毂（三根辐条交叉成六辐）+ 轮毂盖；滚动时转 wheel.rotation.z
  const wheels = [];
  for (const x of [-k.axle, k.axle]) for (const s of [-1, 1]) {
    const wg = new THREE.Group();
    wg.position.set(x, k.r, s * (half - 0.14));
    g.add(wg);
    const t = new THREE.Mesh(G.tire, TIRE());
    t.rotation.x = Math.PI / 2;
    t.castShadow = true;
    const rim = new THREE.Mesh(G.rim, RIM());
    rim.rotation.x = Math.PI / 2;
    rim.position.z = s * 0.11;
    const hub = new THREE.Mesh(G.hub, RIM());
    hub.rotation.x = Math.PI / 2;
    hub.position.z = s * 0.125;
    wg.add(t, rim, hub);
    for (let j = 0; j < 3; j++) {
      const sp = new THREE.Mesh(G.box, RIM());
      sp.scale.set(k.r * 1.2, 0.045, 0.02);
      sp.rotation.z = (j * Math.PI) / 3;
      sp.position.z = s * 0.13;
      wg.add(sp);
    }
    wheels.push(wg);
  }
  return { g, wheels, r: k.r };
}
