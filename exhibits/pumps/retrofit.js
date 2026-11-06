// 方案 4「定频泵改变频泵」：配电室 4# 柜对位替换的演示。
// 改造前的 4# 柜（按现场照片）：上部一台塑壳空开 + 两组端子，下部蓝色框架里一排 4 个接触器、一排热继电器 / 时间继电器，两台水泵定频启动；电源进线从柜底上来接在空开上口。
// 改造：断电后把电源进线从原空开上拆下来 → 拆走老柜子（接触器、热继电器一起拆走）→ 新变频柜（两台变频器，FQ24 装在柜内右侧板上）对位就位 → 电源进线从柜底接进新柜的进线开关
// → 电机线改接到变频器输出（星三角启动的电机在接线盒改成三角形接法）→ 装 FQ24 → 调试（电机铭牌参数、转向、上下限频率、加减速）→ 通电，水泵改为变频运行。
// 2026-11-06：「飞奕变频柜」改叫「新变频柜」（产品库没有飞奕变频柜，变频器是第三方配套）；补电机改接线、调试两步；老柜门上也有每台泵一套操作单元。
// 方案 1～3 里 4# 柜一直是改造后的变频柜；进入方案 4 先摆回改造前的样子，点「播放演示」走一遍。
import { THREE, ease } from "./kit/exhibit-kit.js";
import { block, cyl, mat } from "./kit/equipment.js";
import { makeSpot } from "./spot.js";
import { pumpStation } from "./ctrl-parts.js";

// 组的整体淡入淡出：每个网格临时换成透明的材质副本，完全显示时换回原材质（原材质是共用的缓存材质，不能直接改）
function fader(group) {
  let list = null;
  return (a) => {
    group.visible = a > 0.01;
    if (a >= 0.999) {
      if (list) for (const it of list) (it.o.material = it.orig), (it.o.visible = it.vis);
      list = null;
      return;
    }
    if (!list) {
      list = [];
      group.traverse((o) => {
        if (!o.isMesh || Array.isArray(o.material)) return;
        const m = o.material, custom = m.isShaderMaterial || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile; // 柜内指示灯这类改过着色器的，只做显隐
        list.push({ o, orig: m, vis: o.visible, copy: custom ? null : m.clone(), op: m.opacity });
      });
    }
    for (const it of list) {
      if (!it.copy) { it.o.visible = it.vis && a > 0.6; continue; }
      it.o.material = it.copy;
      it.copy.transparent = true;
      it.copy.opacity = a * it.op;
      it.copy.depthWrite = a > 0.5;
    }
  };
}
// 圆角折线：拐角处用二次贝塞尔圆过去（bend 为圆角半径），线是顺的，不是一节节直棍
function roundPath(pts, bend) {
  const P = pts.map((p) => new THREE.Vector3(...p));
  const c = new THREE.CurvePath();
  let cur = P[0];
  for (let i = 1; i < P.length; i++) {
    const b = P[i];
    if (i === P.length - 1) { c.add(new THREE.LineCurve3(cur, b)); break; }
    const n = P[i + 1], r = Math.min(bend, b.distanceTo(cur) * 0.5, b.distanceTo(n) * 0.5);
    const p1 = b.clone().addScaledVector(cur.clone().sub(b).normalize(), r), p2 = b.clone().addScaledVector(n.clone().sub(b).normalize(), r);
    if (p1.distanceTo(cur) > 1e-5) c.add(new THREE.LineCurve3(cur, p1));
    c.add(new THREE.QuadraticBezierCurve3(p1, b, p2));
    cur = p2;
  }
  return c;
}
function tubeOf(parent, curve, r, material) {
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.min(400, Math.max(16, Math.ceil(curve.getLength() / 0.006))), r, 8, false), material);
  parent.add(m);
  return m;
}
// 折线走的线（拐角圆顺）
const tube = (parent, pts, r, material, bend = 0.025) => tubeOf(parent, roundPath(pts, bend), r, material);
// 软线：两端都竖直进出，中间 S 形过渡
function soft(parent, a, b, r, material, k = 0.55) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dy = (B.y - A.y) * k;
  return tubeOf(parent, new THREE.CubicBezierCurve3(A, new THREE.Vector3(A.x, A.y + dy, A.z), new THREE.Vector3(B.x, B.y - dy, B.z), B), r, material);
}
const SILVER = mat("#c9ced2", { rough: 0.3, metal: 0.7 });
// 电缆端头：热缩护套 + 三根相线顺滑弯到开关的三个压线端子上，每根线头一个银色铜鼻子
// end：电缆端面中心；dir：+1 往上接、-1 往下接；terms：三个端子坐标；r：电缆半径
function breakout(parent, end, dir, terms, r, cable, cores) {
  const boot = 0.022;
  cyl(parent, r * 1.18, boot, [end[0], end[1] + (dir * boot) / 2, end[2]], cable, { segments: 16, cast: false, r2: dir > 0 ? r * 0.9 : r * 1.18 });
  const y0 = end[1] + dir * boot;
  terms.forEach((t, k) => {
    const lug = 0.012;
    soft(parent, [end[0] + (k - 1) * r * 0.55, y0 - dir * 0.004, end[2]], [t[0], t[1] - dir * lug, t[2]], r * 0.3, cores[k]);
    cyl(parent, r * 0.36, lug, [t[0], t[1] - (dir * lug) / 2, t[2]], SILVER, { segments: 10, cast: false });
  });
}

export function mountRetrofit(X, { cab, at, rotY, MODE, PUMP_TAGS }) {
  const { world, tag } = X;
  const st = X.state;
  const spot = makeSpot(X);
  const { w, h, d } = cab;
  const place = (g) => (g.position.set(...at), (g.rotation.y = rotY), world.add(g), g);

  // ---------- 改造前的 4# 柜（老式米色柜，柜内按现场照片） ----------
  // 照片里柜内从上到下：两根带长孔的立柱 + 顶横梁和斜撑，三根横向安装梁；塑壳空开装在上两根梁上，下面一根梁上左右两组熔断器座；
  // 蓝色框架里上排 4 个接触器，中间一根蓝色横梁，下排小继电器、时间继电器、两个热继电器、双显时间继电器，底部一条线槽；
  // 电源进线从柜底沿右侧上来、顶上弯过去，三根相线落到空开上口；空开下口分两路到两组熔断器，再到接触器；出线（粉色线）从柜底出去接两台水泵。
  // 照片 1 像素 ≈ 2.2 毫米：PX / PY 把照片坐标换算到柜子局部坐标（x 宽、y 高）
  const OLD = place(new THREE.Group());
  const BEIGE = mat("#d9d4c3", { rough: 0.55 }), PLATE = mat("#e4dfcf", { rough: 0.6 }), BAR = mat("#ebe7da", { rough: 0.55 }), POST = mat("#d2cdbe", { rough: 0.5, metal: 0.1 });
  const BLUE = mat("#86a9d8", { rough: 0.5 }), CREAM = mat("#ece5cf", { rough: 0.45 }), CREAM2 = mat("#f4efdf", { rough: 0.4 }), WIN = mat("#4b8fe0", { rough: 0.35 });
  const DARKG = mat("#54595e", { rough: 0.45 }), DARKG2 = mat("#63686d", { rough: 0.45 }), BLACK = mat("#25282b", { rough: 0.5 }), HOLE = mat("#141617", { rough: 0.8 });
  const RED = mat("#d8322b", { rough: 0.45 }), YEL = mat("#e8c22a", { rough: 0.45 }), GRN = mat("#2f9a4a", { rough: 0.45 });
  const GREYW = mat("#8d9196", { rough: 0.55 }), PINK = mat("#d7b2ad", { rough: 0.6 }), DUCT = mat("#a2a7ab", { rough: 0.5 });
  const bx = (p, x0, x1, y0, y1, z0, z1, m) => block(p, [x0, y0, z0], [x1, y1, z1], m);
  block(OLD, [-w / 2, 0, -d / 2], [w / 2, h, -d / 2 + 0.02], BEIGE);
  block(OLD, [-w / 2, 0, -d / 2], [-w / 2 + 0.02, h, d / 2], BEIGE);
  block(OLD, [w / 2 - 0.02, 0, -d / 2], [w / 2, h, d / 2], BEIGE);
  block(OLD, [-w / 2, 0, -d / 2], [w / 2, 0.02, d / 2], BEIGE);
  block(OLD, [-w / 2 - 0.02, h - 0.02, -d / 2 - 0.02], [w / 2 + 0.02, h + 0.02, d / 2 + 0.03], BEIGE);
  const PZ = -d / 2 + 0.02; // 安装板正面
  block(OLD, [-w / 2 + 0.03, 0.04, PZ], [w / 2 - 0.03, h - 0.04, PZ + 0.01], PLATE);
  const F = PZ + 0.01;
  // 立柱（带一排长孔）、顶横梁 + 两根斜撑、三根安装梁
  for (const [x0, x1] of [[-0.445, -0.418], [0.358, 0.385]]) {
    bx(OLD, x0, x1, 1.265, 1.936, F, F + 0.045, POST);
    for (let y = 1.3; y < 1.92; y += 0.055) bx(OLD, (x0 + x1) / 2 - 0.004, (x0 + x1) / 2 + 0.004, y, y + 0.03, F + 0.045, F + 0.0465, HOLE);
  }
  bx(OLD, -0.418, 0.358, 1.87, 1.915, F + 0.03, F + 0.05, BAR);
  for (const [x, s] of [[-0.37, 1], [0.31, -1]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.016, 0.012), BAR);
    m.position.set(x, 1.83, F + 0.04);
    m.rotation.z = s * 0.6;
    OLD.add(m);
  }
  for (const [y0, y1] of [[1.645, 1.72], [1.54, 1.61], [1.357, 1.423]]) bx(OLD, -0.418, 0.358, y0, y1, F + 0.03, F + 0.05, BAR);
  // 塑壳空开（3P）：深灰壳体，上下口接线罩各三个压线孔，中间凸台 + 红色手柄
  const MX = -0.012, MY = 1.654, MZ = F + 0.05, MD = 0.085, MH = 0.205;
  const MCCB = new THREE.Group();
  MCCB.position.set(MX, MY, MZ);
  OLD.add(MCCB);
  bx(MCCB, -0.06, 0.06, -MH / 2, MH / 2, 0, MD, DARKG);
  for (const s of [-1, 1]) {
    bx(MCCB, -0.06, 0.06, s > 0 ? MH / 2 - 0.035 : -MH / 2, s > 0 ? MH / 2 : -MH / 2 + 0.035, MD, MD + 0.006, DARKG2);
    for (let k = 0; k < 3; k++) cyl(MCCB, 0.007, 0.004, [(k - 1) * 0.032, s * (MH / 2 - 0.017), MD + 0.007], HOLE, { axis: "z", segments: 12, cast: false });
  }
  bx(MCCB, -0.042, 0.042, -0.05, 0.05, MD, MD + 0.018, DARKG2);
  bx(MCCB, -0.012, 0.012, -0.028, 0.028, MD + 0.018, MD + 0.02, HOLE);
  const handle = block(MCCB, [-0.008, -0.004, MD + 0.02], [0.008, 0.022, MD + 0.034], RED);
  bx(MCCB, -0.026, 0.026, -0.044, -0.034, MD + 0.018, MD + 0.0195, mat("#d9dcdc", { rough: 0.5 }));
  const MZC = MZ + MD / 2, MTOP = MY + MH / 2, MBOT = MY - MH / 2;
  // 两组熔断器座（黑色）：A 组供 1#、2# 接触器，B 组供 3#、4# 接触器；每组 3 个熔断器 + 1 个小辅助端子
  const FA = [-0.33, -0.28, -0.23], FB = [0.03, 0.08, 0.13], FY0 = 1.325, FY1 = 1.475, FZ = F + 0.085;
  for (const [xs, aux] of [[FA, -0.178], [FB, 0.182]]) {
    bx(OLD, xs[0] - 0.03, aux + 0.022, FY0 - 0.012, FY1 + 0.012, F + 0.05, F + 0.06, BLACK);
    for (const [k, x] of xs.entries()) {
      bx(OLD, x - 0.021, x + 0.021, FY0, FY1, F + 0.06, F + 0.105, BLACK);
      cyl(OLD, 0.014, 0.012, [x, 1.4, F + 0.111], mat("#1a1c1e", { rough: 0.3 }), { axis: "z", segments: 18, cast: false });
      for (const y of [FY0 + 0.012, FY1 - 0.012]) cyl(OLD, 0.006, 0.003, [x, y, F + 0.1065], SILVER, { axis: "z", segments: 10, cast: false });
      for (const y of [FY1 + 0.01, FY0 - 0.01]) cyl(OLD, 0.0065, 0.02, [x, y, FZ], [YEL, GRN, RED][k], { segments: 10, cast: false });
    }
    bx(OLD, aux - 0.016, aux + 0.016, 1.35, 1.45, F + 0.06, F + 0.095, BLACK);
  }
  // 空开下口三相 → 两组熔断器上口（每相一根往左、一根往右，三相错开高度，拐角圆顺）
  for (let k = 0; k < 3; k++) {
    const x = MX + (k - 1) * 0.032, yh = 1.522 - k * 0.01, c = [YEL, GRN, RED][k];
    cyl(OLD, 0.0055, 0.012, [x, MBOT - 0.006, MZC], SILVER, { segments: 10, cast: false });
    for (const xs of [FA, FB]) tube(OLD, [[x, MBOT - 0.012, MZC], [x, yh, MZC], [xs[k], yh, FZ], [xs[k], FY1 + 0.02, FZ]], 0.0045, c, 0.012);
  }
  // 蓝色框架：外框、中间横梁；上排、下排 DIN 导轨；底部一条带槽口的灰色线槽
  const B0 = -0.39, B1 = 0.385, BB = 0.473, BT = 1.265, T = 0.032;
  bx(OLD, B0, B1, BT - T, BT, F, F + 0.05, BLUE);
  bx(OLD, B0, B1, BB, BB + T, F, F + 0.05, BLUE);
  bx(OLD, B0, B0 + T, BB, BT, F, F + 0.05, BLUE);
  bx(OLD, B1 - T, B1, BB, BT, F, F + 0.05, BLUE);
  bx(OLD, B0, B1, 0.814, 0.876, F, F + 0.05, BLUE);
  for (const y of [1.0, 0.695]) bx(OLD, B0 + T, B1 - T, y - 0.0175, y + 0.0175, F, F + 0.012, SILVER);
  bx(OLD, B0 + T, B1 - T, 0.532, 0.572, F, F + 0.045, DUCT);
  for (let x = B0 + T + 0.015; x < B1 - T - 0.01; x += 0.022) bx(OLD, x, x + 0.008, 0.555, 0.5725, F + 0.045, F + 0.046, HOLE);
  // 接触器 × 4（米白色）：上下接线排、中间凸起面板带 3 个蓝色标牌窗、两侧辅助触头；上口红黄绿线、下口出线
  const CX = [-0.27, -0.093, 0.083, 0.26], CY = 1.0, CW = 0.14, CHH = 0.095, CD = 0.085, CF = F + 0.012;
  const contactor = (x) => {
    const g = new THREE.Group();
    g.position.set(x, CY, CF);
    OLD.add(g);
    bx(g, -CW / 2, CW / 2, -CHH, CHH, 0, CD, CREAM);
    for (const s of [-1, 1]) {
      bx(g, -0.065, 0.065, s > 0 ? 0.052 : -0.092, s > 0 ? 0.092 : -0.052, CD, CD + 0.018, CREAM2);
      for (let k = 0; k < 3; k++) cyl(g, 0.007, 0.004, [(k - 1) * 0.04, s * 0.072, CD + 0.019], HOLE, { axis: "z", segments: 12, cast: false });
      bx(g, s > 0 ? CW / 2 : -CW / 2 - 0.012, s > 0 ? CW / 2 + 0.012 : -CW / 2, -0.03, 0.03, 0.01, 0.07, CREAM);
    }
    bx(g, -0.055, 0.055, -0.048, 0.048, CD, CD + 0.03, CREAM2);
    for (let k = 0; k < 3; k++) bx(g, (k - 1) * 0.032 - 0.012, (k - 1) * 0.032 + 0.012, -0.036, -0.022, CD + 0.03, CD + 0.031, WIN);
    for (let k = 0; k < 4; k++) bx(g, -0.04, 0.04, 0.012 + k * 0.008, 0.015 + k * 0.008, CD + 0.03, CD + 0.0305, mat("#c9c2ad", { rough: 0.5 }));
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) cyl(g, 0.0065, 0.02, [(k - 1) * 0.04, s * (CHH + 0.01), CD * 0.6], [YEL, GRN, RED][k], { segments: 10, cast: false });
    return g;
  };
  CX.forEach(contactor);
  // 熔断器下口 → 接触器上口：灰色护套线（A 组 → 1#、2#，B 组 → 3#、4#）
  for (const [xs, cs] of [[FA, CX.slice(0, 2)], [FB, CX.slice(2)]]) for (const cx of cs) for (let k = 0; k < 3; k++) soft(OLD, [xs[k], FY0 - 0.02, FZ], [cx + (k - 1) * 0.04, CY + CHH + 0.02, CF + CD * 0.6], 0.0042, GREYW);
  // 下排：小中间继电器、时间继电器（数显 + 旋钮）、两个热继电器（接在 2#、3# 接触器下面）、双显时间继电器
  const relay = (x, y0, y1, ww, dd, m) => bx(OLD, x - ww / 2, x + ww / 2, y0, y1, CF, CF + dd, m);
  relay(-0.3, 0.62, 0.77, 0.04, 0.07, CREAM2);
  bx(OLD, -0.312, -0.288, 0.735, 0.755, CF + 0.07, CF + 0.072, WIN);
  relay(-0.225, 0.6, 0.76, 0.055, 0.075, CREAM2);
  bx(OLD, -0.243, -0.207, 0.715, 0.74, CF + 0.075, CF + 0.077, mat("#2a2f2c", { rough: 0.3 }));
  for (const x of [-0.235, -0.215]) cyl(OLD, 0.006, 0.008, [x, 0.655, CF + 0.079], mat("#3c4246", { rough: 0.4 }), { axis: "z", segments: 12, cast: false });
  const TX = [CX[1], CX[2]], TY0 = 0.6, TY1 = 0.792;
  for (const x of TX) {
    relay(x, TY0, TY1, 0.125, 0.08, CREAM);
    bx(OLD, x - 0.055, x + 0.055, TY0 + 0.012, TY0 + 0.07, CF + 0.08, CF + 0.098, CREAM2);
    for (let k = 0; k < 3; k++) bx(OLD, x + (k - 1) * 0.032 - 0.011, x + (k - 1) * 0.032 + 0.011, TY0 + 0.03, TY0 + 0.043, CF + 0.098, CF + 0.099, WIN);
    cyl(OLD, 0.011, 0.01, [x + 0.035, TY1 - 0.045, CF + 0.085], mat("#3f7fd0", { rough: 0.4 }), { axis: "z", segments: 16, cast: false });
    cyl(OLD, 0.006, 0.01, [x - 0.035, TY1 - 0.045, CF + 0.085], RED, { axis: "z", segments: 12, cast: false });
  }
  relay(0.25, 0.6, 0.75, 0.11, 0.075, mat("#c8ccce", { rough: 0.45 }));
  for (const x of [0.225, 0.275]) bx(OLD, x - 0.018, x + 0.018, 0.705, 0.728, CF + 0.075, CF + 0.077, mat("#2a2f2c", { rough: 0.3 }));
  // 2#、3# 接触器下口 → 热继电器上口（红黄绿短线）；1#、4# 接触器下口出线（粉色）沿两侧下到柜底
  const LOW = CY - CHH - 0.02;
  for (const [i, x] of TX.entries()) for (let k = 0; k < 3; k++) soft(OLD, [CX[i + 1] + (k - 1) * 0.04, LOW, CF + CD * 0.6], [x + (k - 1) * 0.032, TY1 + 0.004, CF + 0.05], 0.0045, [YEL, GRN, RED][k]);
  for (const [cx, xe] of [[CX[0], -0.372], [CX[3], 0.34]]) for (let k = 0; k < 3; k++) {
    const xo = xe + (cx < 0 ? k : -k) * 0.011, z = CF + CD * 0.6 + 0.012 + k * 0.004;
    tube(OLD, [[cx + (k - 1) * 0.04, LOW, CF + CD * 0.6], [cx + (k - 1) * 0.04, 0.85 - k * 0.012, z], [xo, 0.85 - k * 0.012, z], [xo, 0.045, z]], 0.0048, PINK, 0.03);
  }
  // 热继电器出线（粉色）直下柜底；继电器、时间继电器下口的线进底部线槽
  for (const x of TX) for (let k = 0; k < 3; k++) tube(OLD, [[x + (k - 1) * 0.032, TY0, CF + 0.04], [x + (k - 1) * 0.032, 0.22, CF + 0.07], [x + (k - 1) * 0.014, 0.12, CF + 0.07], [x + (k - 1) * 0.014, 0.045, CF + 0.07]], 0.0048, PINK, 0.05);
  for (const x of [-0.3, -0.225, 0.225, 0.275]) soft(OLD, [x, 0.6, CF + 0.04], [x + 0.008, 0.574, CF + 0.03], 0.0035, PINK);
  // 柜底：横梁 + 一排小端子，出线压板和三个出线格兰头
  bx(OLD, -0.36, 0.35, 0.34, 0.39, F, F + 0.03, BAR);
  for (let k = 0; k < 6; k++) bx(OLD, -0.2 + k * 0.02, -0.184 + k * 0.02, 0.3, 0.335, F, F + 0.03, k % 2 ? mat("#3a6fc8", { rough: 0.5 }) : RED);
  bx(OLD, -w / 2 + 0.02, w / 2 - 0.02, 0.02, 0.03, -d / 2 + 0.02, d / 2 - 0.02, mat("#8f9396", { rough: 0.5, metal: 0.3 }));
  for (const x of [-0.361, TX[0], TX[1], 0.329]) cyl(OLD, 0.026, 0.016, [x, 0.038, CF + 0.075], mat("#3b3f43", { rough: 0.5 }), { segments: 18, cast: false });
  // 左侧板进来一根灰色波纹管（控制线），顺着左立柱弯下来，管口两根控制线接到 A 组辅助端子
  cyl(OLD, 0.02, 0.02, [-w / 2 + 0.03, 1.56, -0.12], DARKG2, { axis: "x", segments: 18, cast: false });
  tube(OLD, [[-w / 2 + 0.03, 1.56, -0.12], [-0.4, 1.56, -0.12], [-0.4, 1.3, -0.12], [-0.4, 1.3, F + 0.08]], 0.012, mat("#8e9398", { rough: 0.6 }), 0.06);
  cyl(OLD, 0.015, 0.02, [-0.4, 1.3, F + 0.07], DARKG2, { axis: "z", segments: 16, cast: false });
  for (const k of [0, 1]) tube(OLD, [[-0.4 + k * 0.006, 1.3, F + 0.08], [-0.4 + k * 0.006, 1.3, F + 0.085], [-0.178 + k * 0.008, 1.3, F + 0.085], [-0.178 + k * 0.008, 1.35, F + 0.085]], 0.0035, BLACK, 0.02);
  // 柜门（向左开），门上一块老铭牌
  const oldPivot = new THREE.Group();
  oldPivot.position.set(-w / 2, 0, d / 2);
  OLD.add(oldPivot);
  block(oldPivot, [0.002, 0.004, 0], [w - 0.002, h - 0.004, 0.02], mat("#ddd8c8", { rough: 0.55 }));
  block(oldPivot, [w * 0.3, h * 0.72, 0.02], [w * 0.7, h * 0.8, 0.024], mat("#f1efe6", { rough: 0.5 }));
  block(oldPivot, [w * 0.92, h * 0.45, 0.02], [w * 0.92 + 0.02, h * 0.45 + 0.07, 0.04], mat("#5a6066", { rough: 0.4 }));
  const OLD_ST = [[w * 0.3, "冷冻水泵 1#"], [w * 0.68, "冷却水泵 1#"]].map(([x, name]) => pumpStation(oldPivot, [x, 1.3, 0.02], name)); // 老柜门上每台泵一套操作单元
  const oldTag = tag(OLD, "配电室 4# 柜 · 原定频启动柜", [0, h + 0.18, 0], "tag tag-cabinet tag-near");
  oldTag.element.style.pointerEvents = "none";

  // ---------- 新柜补充：柜底的进线开关、进线开关到两台变频器的电源线、柜内右侧板上的 FQ24 和到变频器的控制线 ----------
  const NEW = cab.g;
  const NF = -d / 2 + 0.018; // 变频柜安装板正面
  const NX = 0.37, NY = 0.68, ND = 0.075;
  const NMCCB = new THREE.Group();
  NMCCB.position.set(NX, NY, NF);
  NEW.add(NMCCB);
  bx(NMCCB, -0.045, 0.045, -0.07, 0.07, 0, ND, BLACK);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) cyl(NMCCB, 0.006, 0.004, [(k - 1) * 0.026, s * 0.056, ND + 0.001], HOLE, { axis: "z", segments: 12, cast: false });
  bx(NMCCB, -0.028, 0.028, -0.032, 0.032, ND, ND + 0.017, mat("#2f3236", { rough: 0.45 }));
  bx(NMCCB, -0.007, 0.007, -0.01, 0.016, ND + 0.017, ND + 0.031, mat("#e8e8e4", { rough: 0.4 }));
  const PW = mat("#2b2d30", { rough: 0.55 }), NZC = NF + ND / 2;
  // 进线开关上口两根电源线：先竖直上去，再走到两台变频器底下，从底部压线板进去
  [[-0.29, 0], [0.11, 1]].forEach(([x, i]) => {
    const x0 = NX + (i ? 0.02 : -0.02), y = 1.2 + i * 0.022;
    cyl(NEW, 0.011, 0.012, [x0, NY + 0.076, NZC], SILVER, { segments: 10, cast: false });
    tube(NEW, [[x0, NY + 0.082, NZC], [x0, y, NZC], [x0, y, -0.25], [x, y, -0.25], [x, 1.278, -0.25]], 0.008, PW, 0.04);
  });
  const fq24 = X.piece("FQ24", NEW);
  fq24.userData.only = [MODE, 5]; // 方案 5 里 FQ24 负责改写变频器控制源，也要看得见
  fq24.userData.lift = 0;
  fq24.userData.cabinet = cab; // 关门时标签收起
  fq24.position.set(w / 2 - 0.06, 1.45, -0.05);
  fq24.rotation.y = -Math.PI / 2;
  const fqModel = X.product("FQ24", 1.5);
  fq24.add(fqModel);
  fq24.userData.label = tag(fq24, "FQ24 电机控制器 · 装在柜内侧板", [0, 0.16, 0.05]);
  // 模型加载后量出尺寸，背面贴到右侧板上
  let fitted = false;
  const fit = () => {
    fq24.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(fqModel);
    if (b.isEmpty()) return false;
    const inv = NEW.matrixWorld.clone().invert();
    b.applyMatrix4(inv);
    const dx = w / 2 - 0.02 - b.max.x;
    fq24.position.x += dx;
    // 控制线从 FQ24 底面引出，接到两台变频器底部的控制端子
    const x = (b.min.x + b.max.x) / 2 + dx, y = b.min.y + 0.002, z = (b.min.z + b.max.z) / 2;
    tube(NEW, [[x + 0.006, y, z + 0.006], [x + 0.006, 1.18, z + 0.006], [x + 0.006, 1.18, -0.22], [0.3, 1.18, -0.22], [0.3, 1.278, -0.22]], 0.004, CTRL, 0.03);
    tube(NEW, [[x - 0.006, y, z - 0.006], [x - 0.006, 1.165, z - 0.006], [x - 0.006, 1.165, -0.235], [-0.1, 1.165, -0.235], [-0.1, 1.278, -0.235]], 0.004, CTRL, 0.03);
    return true;
  };
  const CTRL = mat("#3a76c4", { rough: 0.5 });
  const newFade = fader(NEW), oldFade = fader(OLD);

  // ---------- 电源进线：从地面电缆沟的进线孔上来，属于楼里的线，不随柜子走 ----------
  const LOC = place(new THREE.Group());
  const OLD_TOP = 1.97, STUB = 0.3;
  const NEW_TOP = 0.535; // 接新柜时电缆端面的高度（再往上是护套和三根相线）
  const CX0 = 0.415, CZ0 = -0.27, CR = 0.016; // 进线孔在柜底右后角（老柜里电缆沿右侧上去）
  block(LOC, [CX0 - 0.06, 0, CZ0 - 0.06], [CX0 + 0.06, 0.004, CZ0 + 0.06], mat("#1c1e20", { rough: 0.8 })); // 地面进线孔
  const CAB_M = mat("#1f2124", { rough: 0.5 });
  const rise = cyl(LOC, CR, 1, [CX0, 0.5, CZ0], CAB_M, { segments: 14, cast: false });
  // 接在老空开上口的那一截：竖线顶上横过去，落到空开上口，三根相线压在螺钉上
  const oldTop = new THREE.Group();
  LOC.add(oldTop);
  tube(oldTop, [[CX0, OLD_TOP - 0.01, CZ0], [CX0, 2.09, CZ0], [MX, 2.09, CZ0], [MX, 2.09, MZC], [MX, 1.97, MZC]], CR, CAB_M, 0.07);
  breakout(oldTop, [MX, 1.97, MZC], -1, [0, 1, 2].map((k) => [MX + (k - 1) * 0.032, MTOP, MZC]), CR, CAB_M, [YEL, RED, GRN]);
  // 接进新柜进线开关下口的那一截
  const newEnd = new THREE.Group();
  LOC.add(newEnd);
  breakout(newEnd, [CX0, NEW_TOP, CZ0], 1, [0, 1, 2].map((k) => [NX + (k - 1) * 0.026, NY - 0.07, CZ0]), CR, CAB_M, [YEL, GRN, RED]);
  const setRise = (top) => ((rise.scale.y = top), (rise.position.y = top / 2));

  // ---------- 状态 ----------
  // stage：old 改造前、new 改造后；cable：电源线顶端高度；oldX / newX：柜子往外挪出的距离；oldA / newA：透明度；hz：水泵频率
  const S = { lift: 0, detached: false, stage: "new", cable: 0.585, oldX: 0, newX: 0, oldA: 0, newA: 1, oldDoor: 0, oldDoorGoal: 0, hz: 38, vfd: true, flashOld: 0 };
  const setStage = (k) => {
    S.stage = k;
    const old = k === "old";
    Object.assign(S, { lift: 0, detached: false, cable: old ? OLD_TOP : NEW_TOP, oldX: 0, newX: 0, oldA: old ? 1 : 0, newA: old ? 0 : 1, oldDoor: 0, oldDoorGoal: 0, hz: old ? 50 : 38, vfd: !old });
    X.toggle(cab, false);
  };

  // ---------- 右侧面板 ----------
  const hud = document.createElement("div");
  hud.className = "demo-hud";
  hud.innerHTML = `
    <div class="demo-hud-head"><span>配电室 4# 柜 · 定频改变频</span><i data-clock></i></div>
    <button type="button" class="demo-play" data-play>▶ 播放演示</button>
    <div class="demo-hud-step" data-step></div>
    <div class="demo-hud-card">
      <div class="demo-hud-name">▸ 4# 柜 <em data-cab></em></div>
      <div class="demo-hud-row"><span>电源进线</span><span data-feed></span></div>
      <div class="demo-hud-row"><span>控制器</span><span data-ctl></span></div>
    </div>
    <div class="demo-hud-card">
      <div class="demo-hud-name">▸ 冷冻水泵 1# / 冷却水泵 1#</div>
      <div class="demo-hud-chips"><b data-mode></b><b data-hz></b></div>
    </div>
    <div class="demo-hud-note">原柜：空开 + 接触器 + 热继电器 + 时间继电器，水泵只能定频 50 Hz 运行<br>新柜：两台变频器 + FQ24，电机改接变频器输出，按负荷调频率（30～50 Hz）</div>`;
  document.body.appendChild(hud);
  const $ = (k) => hud.querySelector(`[${k}]`);
  const put = (k, v) => { const el = $(k); if (el.textContent !== v) el.textContent = v; };
  const playBtn = $("data-play");
  const callout = (parent, at) => {
    const t = tag(parent, "", at, "tag tag-main demo-callout");
    t.element.style.pointerEvents = "none";
    t.element.classList.add("demo-hidden");
    return t;
  };
  const C_CAB = callout(LOC, [0.1, 1.7, 0.6]), C_MCCB = callout(LOC, [-0.5, 1.8, 0.15]), C_LOW = callout(LOC, [-0.6, 0.95, 0.3]), C_FQ = callout(NEW, [0.25, 1.75, 0.1]);
  const C_PUMP = PUMP_TAGS.map(([parent, at2]) => callout(parent, at2));
  const ALL = [C_CAB, C_MCCB, C_LOW, C_FQ, ...C_PUMP];
  const say = (c, html) => ((c.element.innerHTML = html), c.element.classList.remove("demo-hidden"));
  const hush = (...cs) => cs.forEach((c) => c.element.classList.add("demo-hidden"));
  let step = "";

  // 镜头（世界坐标）：柜子朝 +x，柜门向 +z 一侧开；镜头在隔墙东边时隔墙自动落下
  const VIEW = {
    room: [[-15.3, 2.3, 4.4], [-19.3, 1.1, 1.0]],
    old: [[-16.5, 1.75, 1.3], [-19.6, 1.28, 1.05]],
    mccb: [[-18.0, 1.95, 1.3], [-19.6, 1.75, 1.13]],
    out: [[-15.0, 2.2, 4.3], [-18.9, 1.0, 1.0]],
    low: [[-17.75, 1.0, 1.35], [-19.6, 0.62, 0.78]],
    fq24: [[-17.7, 1.65, 1.6], [-19.65, 1.42, 0.75]],
    vfd: [[-16.4, 1.75, 1.3], [-19.6, 1.35, 1.09]],
  };
  const fly = (k) => X.flyTo(...(Array.isArray(k) ? k : VIEW[k]));
  let run = 0;
  const sleep = (ms, id) => new Promise((ok, no) => setTimeout(() => (id === run ? ok() : no("stop")), ms));
  const to = async (key, goal, sec, id) => {
    const from = S[key], t0 = performance.now();
    for (;;) {
      const k = Math.min(1, (performance.now() - t0) / 1000 / sec);
      S[key] = from + (goal - from) * (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);
      if (k >= 1) return;
      await sleep(16, id);
    }
  };
  const stop = () => {
    run++;
    hush(...ALL);
    playBtn.textContent = "▶ 播放演示";
  };
  async function play() {
    const id = ++run;
    playBtn.textContent = "■ 停止演示";
    try {
      setStage("old");
      step = "改造前：定频启动柜";
      fly("room"); await sleep(1500, id);
      say(C_CAB, "原 4# 柜 · 两台水泵定频启动<br><small>接触器直接把水泵接到电网上，只能 50 Hz 全速运行</small>"); await sleep(3200, id); hush(C_CAB);
      S.oldDoorGoal = 1; fly("old"); await sleep(1600, id);
      fly("mccb"); await sleep(1300, id);
      step = "① 断电，拆下电源进线";
      spot(MCCB); S.flashOld = 1.6;
      say(C_MCCB, "① 断电，把电源进线从原空开上口拆下来"); await sleep(2200, id);
      S.lift = 0.03; await sleep(500, id);
      S.detached = true;
      fly("old");
      await to("cable", STUB, 2.2, id); hush(C_MCCB); await sleep(400, id);
      step = "② 拆除老柜子";
      S.oldDoorGoal = 0; fly("out"); await sleep(1400, id);
      spot(OLD);
      say(C_CAB, "② 拆除原定频启动柜<br><small>接触器、热继电器随柜拆走；进线留在柜底的进线孔里</small>");
      await to("oldX", 0.9, 2.0, id); await to("oldA", 0, 1.0, id); hush(C_CAB); await sleep(300, id);
      step = "③ 新变频柜对位就位";
      S.newX = 0.9; await to("newA", 1, 1.0, id);
      say(C_CAB, "③ 新变频柜对位安装<br><small>两台变频器，尺寸和原柜一样，直接放回原位</small>");
      await to("newX", 0, 2.0, id); spot(NEW); await sleep(2200, id); hush(C_CAB);
      step = "④ 电源进线从柜底接入";
      X.toggle(cab, true); fly("low"); await sleep(1500, id);
      say(C_LOW, "④ 电源进线从柜底进线，接到新柜进线开关下口");
      await to("cable", NEW_TOP, 1.6, id); spot(NMCCB); await sleep(2600, id); hush(C_LOW);
      step = "⑤ 电机改接到变频器输出";
      X.toggle(cab, false); fly(PUMP_VIEW); await sleep(1500, id);
      say(C_PUMP[0], "⑤ 电机线改接到变频器 U / V / W 输出<br><small>星三角启动的电机，在接线盒按铭牌改成三角形接法；过载保护交给变频器</small>");
      say(C_PUMP[1], "⑤ 同样改接"); await sleep(4200, id); hush(...C_PUMP);
      step = "⑥ FQ24 装在柜内侧板";
      X.toggle(cab, true); fly("fq24"); await sleep(1500, id);
      spot(fq24);
      say(C_FQ, "⑥ FQ24 电机控制器装在柜内侧板<br><small>485 接两台变频器：控制启停、调频，读运行频率、电流和故障，接入群控</small>"); await sleep(3600, id); hush(C_FQ);
      step = "⑦ 调试变频器";
      fly("vfd"); await sleep(1300, id);
      say(C_FQ, "⑦ 调试变频器<br><small>输入电机铭牌参数、点动确认转向；频率下限 30 Hz、上限 50 Hz；加减速放慢，防水锤</small>"); await sleep(4200, id); hush(C_FQ);
      step = "⑧ 通电，水泵改为变频运行";
      S.vfd = true; await sleep(800, id);
      X.toggle(cab, false); await sleep(600, id);
      fly(PUMP_VIEW); await sleep(1500, id);
      C_PUMP.forEach((c) => say(c, `变频运行 <b data-pump-hz></b>`));
      await to("hz", 38, 3.0, id); await sleep(2200, id);
      hush(...C_PUMP);
      step = "✓ 改造完成";
      fly("room"); await sleep(1400, id);
    } catch (e) { if (e !== "stop") throw e; }
    if (id === run) stop();
  }
  playBtn.addEventListener("click", () => (playBtn.textContent.startsWith("■") ? (stop(), setStage("old"), (step = "改造前：定频启动柜")) : (stop(), play())));
  // 冷冻水泵 1#、冷却水泵 1# 都看得到的位置（前墙会落下）
  const PUMP_VIEW = [[-6.2, 5.0, 16], [-6.2, 0.7, 3.1]];

  let lastMode = null, clock = 0;
  X.onFrame((dt) => {
    clock += dt;
    if (st.mode !== lastMode) {
      const on = st.mode === MODE;
      stop();
      setStage(on ? "old" : "new");
      step = on ? "改造前：定频启动柜" : "";
      hud.classList.toggle("on", on);
      if (on && lastMode !== null && !location.search.includes("thumb")) fly("room");
      lastMode = st.mode;
    }
    if (!fitted) fitted = fit();
    OLD_ST.forEach((s) => s.update(dt, { running: S.stage === "old" && S.oldA > 0.5 }));
    // 柜子位置、透明度
    OLD.position.set(at[0] + S.oldX, at[1], at[2]);
    NEW.position.set(at[0] + S.newX, at[1], at[2]);
    oldFade(S.oldA);
    newFade(S.newA);
    S.oldDoor = ease(S.oldDoor, S.oldDoorGoal, dt, 0.25);
    oldPivot.rotation.y = -S.oldDoor * 1.95;
    // 电源线
    const old = S.stage === "old";
    oldTop.visible = old && !S.detached;
    oldTop.position.y = S.lift;
    newEnd.visible = !old || (S.newA > 0.99 && S.cable >= NEW_TOP - 0.001 && S.cable < 1);
    setRise(S.cable);
    // 拆线时空开闪两下
    if (S.flashOld > 0) S.flashOld -= dt;
    handle.visible = !(S.flashOld > 0 && Math.sin(S.flashOld * 12) < 0);
    if (st.mode !== MODE) return;
    const vfdOn = S.newA > 0.99 && S.cable < 1 && S.cable >= NEW_TOP - 0.001 && S.vfd;
    put("data-step", step);
    $("data-step").dataset.busy = String(!!step && !step.startsWith("✓") && !step.startsWith("改造前"));
    put("data-cab", S.stage === "old" && S.oldA > 0.5 ? "原定频启动柜" : S.newA > 0.5 ? "新变频柜" : "更换中…");
    put("data-feed", S.cable >= OLD_TOP - 0.001 ? "柜顶 → 原空开上口" : S.cable <= STUB + 0.01 ? "已拆下" : S.cable >= NEW_TOP - 0.001 && S.cable < 1 && S.newA > 0.99 ? "柜底 → 进线开关" : "…");
    put("data-ctl", S.newA > 0.99 ? "FQ24 电机控制器" : "无（接触器直接启动）");
    const fixed = S.stage === "old" && !vfdOn;
    put("data-mode", fixed ? "定频" : "变频");
    const hz = `${S.hz.toFixed(1)} Hz`;
    put("data-hz", hz);
    document.querySelectorAll("[data-pump-hz]").forEach((el) => el.textContent !== hz && (el.textContent = hz));
    put("data-clock", new Date().toTimeString().slice(0, 8));
  });
}
