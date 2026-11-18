// W01P（4G 水机控制器）+ 30W开关电源（220V 转 24V）的摆法和接线。14 / 15 / 16 各有一份一样的（不 import 别的场景文件夹的文件）。
// 2026-11-16 用户：W03G 换成 W01P；照 11-12 定的规矩，每个 W01P 配一个产品库的「30W开关电源」给它供 24V。
// 尺寸、端子位置是 11-16 在场景里对产品库模型打射线量的（模型毫米：原点在底边中心、背面，正面朝 +z）；模型换了要重新量：
//   W01P（借 W01G 的模型）：宽 27、高 135、深 86.2（机身底面在 y≈19，再往下是绿色端子和天线头）；
//     顶上黑色电源插头（x −6～6、z 16～24，顶面 y 135），两个进线孔在 x≈3、z≈18 / 23（前后排，不是左右排），孔底 y≈133；
//     底下绿色端子（485 等，x −6.8～6.7、z 14～50.6，底面 y≈11～13），进线孔在 x≈3、每 4 毫米一个；485 线取 z≈30 那个孔
//   30W开关电源：宽 35、高 90、深 58.4，正面是台阶形（上下两段端子区正面只到 z≈32）；
//     顶上 24V 输出：进线孔 x ±4.9（−V 左、+V 右，看铭牌）、z 19～28，压线片在 y≈81；底下 220V 输入：x ±4.9（N 左、L 右），压线片在 y≈3～4
// 线都用 kit 的 pipe() 走（只横平竖直、拐角圆弧），换成不带水流动画的普通材质；半径 0.9 mm × 放大倍数。
//   24V：+V 红、−V 黑，30W 顶上 → W01P 顶上插头；离 W01P 近的那根走低一层、接插头前孔，远的那根走高一层、接后孔，不交叉。
//     W01P 在 30W 右边时 +V 接前孔、−V 接后孔——插头哪个孔是正极模型上看不出来，是估的，待核
//   220V：L 棕、N 蓝，从 30W 底下往下引一小段，拐进安装面（设备电控箱上的进线护口 / 控制柜的线槽）
//   485：从 W01P 底下的绿色端子往下引一小段，同样拐进安装面（深灰，图例「通讯线」的颜色）
// 线、导轨、护口不放进产品件里（产品卡片闪光时只闪产品）；两件都落稳了才显示（见 settled）。
import { pipe, block, mat, CABLE, THREE } from "./kit/equipment.js";

export const W01P_MM = { w: 27, h: 135, plug: { x: 3, y: 133, front: 23, rear: 18 }, rs485: [3, 14, 30] };
export const PSU30_MM = { w: 35, h: 90, x: 4.9, z: 23.5, outY: 82, inY: 3.5 }; // 端子 x = ±4.9；线头插到压线片：顶上 y 82、底下 y 3.5
const COLOR = { pos: "#d8322b", neg: "#1d1f22", L: "#8a4b2a", N: "#2457c5", rs485: CABLE };
const RAIL = mat("#c9ced2", { rough: 0.35, metal: 0.6 });
const GROMMET = mat("#26292c", { rough: 0.7 });
const dedupe = (pts) => pts.filter((p, i) => !i || p.some((v, k) => Math.abs(v - pts[i - 1][k]) > 0.0025));
function line(parent, pts, r, color) {
  const m = pipe(parent, dedupe(pts), r, color, { bend: 4 });
  m.material = mat(color, { rough: 0.5 }); // 电线不放水流动画、停机也不变灰
  m.castShadow = false;
  return m;
}
// 产品件已经装上、落稳了（框架的装卸进度 userData.s 到 1）
export const settled = (g) => g.visible && (g.userData.s ?? 0) > 0.97;

// 一套接线，画进 parent（W01P、30W 所在的同一个父组）。w / p：W01P、30W 的原点（父组坐标，米）；s：放大倍数；
// sink：220V、485 往下引到哪 —— { y: 拐进安装面的标高, z: 拐进去以后的 z, end: 最后停在的标高（线槽里；不给就停在 y） }
export function w01pWires(parent, s, w, p, sink) {
  const k = s * 0.001, r = 0.0009 * s, W = W01P_MM, P = PSU30_MM;
  const g = new THREE.Group();
  parent.add(g);
  // 24V：离 W01P 近的端子 → 插头前孔、走低一层；远的 → 后孔、走高一层（先横着过去，到插头正上方再往后挪到后孔、落下去）
  const side = Math.sign(w[0] - p[0]) || 1; // W01P 在 30W 的哪边（+1 右）
  const yTop = Math.max(w[1] + W.h * k, p[1] + P.h * k);
  [[side * P.x, W.plug.front], [-side * P.x, W.plug.rear]].forEach(([px, pz], i) => {
    const a = [p[0] + px * k, p[1] + P.outY * k, p[2] + P.z * k];
    const b = [w[0] + W.plug.x * k, w[1] + W.plug.y * k, w[2] + pz * k];
    const h = yTop + (10 + i * 7) * k;
    line(g, [a, [a[0], h, a[2]], [b[0], h, a[2]], [b[0], h, b[2]], b], r, px > 0 ? COLOR.pos : COLOR.neg);
  });
  // 220V、485：往下，拐进安装面
  const down = (from, color) => {
    const pts = [from, [from[0], sink.y, from[2]], [from[0], sink.y, sink.z]];
    if (sink.end !== undefined) pts.push([from[0], sink.end, sink.z]);
    line(g, pts, r, color);
  };
  down([p[0] - P.x * k, p[1] + P.inY * k, p[2] + P.z * k], COLOR.N);
  down([p[0] + P.x * k, p[1] + P.inY * k, p[2] + P.z * k], COLOR.L);
  down([w[0] + W.rs485[0] * k, w[1] + W.rs485[1] * k, w[2] + W.rs485[2] * k], COLOR.rs485);
  return g;
}

// 贴在设备电控箱正面的一套：一小段导轨（两件卡在上面、竖向居中）+ 下面一条黑色进线护口（220V、485 从这里进电控箱）。
// face：[两件合起来的中心 x, 导轨中心 y, 电控箱正面 z]（面朝 +z）；side：W01P 在 30W 的哪边（+1 右）。
// 返回 { w, p, kit, labelW, labelP }：两件的原点、导轨和线的组、两件标签的建议位置（件自己的坐标）
export function onFace(parent, s, [fx, fy, fz], side = 1) {
  const k = s * 0.001, W = W01P_MM, P = PSU30_MM, GAP = 12, RAIL_D = 7.5, RAIL_H = 35;
  const total = W.w + GAP + P.w;
  const z = fz + RAIL_D * k; // 两件背面贴导轨正面
  const w = [fx + side * (total / 2 - W.w / 2) * k, fy - (W.h / 2) * k, z];
  const p = [fx - side * (total / 2 - P.w / 2) * k, fy - (P.h / 2) * k, z];
  const kit = new THREE.Group();
  parent.add(kit);
  block(kit, [fx - (total / 2 + 10) * k, fy - (RAIL_H / 2) * k, fz], [fx + (total / 2 + 10) * k, fy + (RAIL_H / 2) * k, z], RAIL);
  const gy = Math.min(w[1], p[1]) - 16 * k; // 护口在两件下面
  const xs = [p[0] - P.x * k, p[0] + P.x * k, w[0] + W.rs485[0] * k];
  block(kit, [Math.min(...xs) - 6 * k, gy - 4 * k, fz], [Math.max(...xs) + 6 * k, gy + 4 * k, fz + 3 * k], GROMMET);
  w01pWires(kit, s, w, p, { y: gy, z: fz - 2 * k });
  return { w, p, kit, labelW: [0, (W.h + 45) * k, 0.06], labelP: [0, gy - p[1] - 30 * k, 0.06] };
}

// 柜里：W01P、30W 挨着排在同一根导轨上（各场景的 layoutRows 排位置，排好会给件打上 userData.laid），按两件排好后的实际位置接线，位置变了就重画。
// duct：两件下面那条线槽 { top: 槽上沿标高, z: 槽里（盖板后面）的 z }（柜内安装板 inside 的坐标，米）。返回每帧要调的函数（放在 layoutRows 后面）
export function cabWires(inside, s, wG, pG, duct) {
  const kit = new THREE.Group();
  inside.add(kit);
  const built = new Map(); // 每种排法画一次就留着（换方案时同一行别的件出没，两件会左右挪；来回切只开关，不重画）
  return () => {
    const laid = wG.userData.laid && pG.userData.laid;
    let cur = null;
    if (laid) {
      const w = [wG.position.x, wG.userData.home, wG.position.z], p = [pG.position.x, pG.userData.home, pG.position.z];
      const key = [...w, ...p].map((v) => v.toFixed(4)).join();
      if (!built.has(key)) built.set(key, w01pWires(kit, s, w, p, { y: duct.top + 0.01, z: duct.z, end: duct.top - 0.008 }));
      cur = built.get(key);
    }
    for (const g of built.values()) g.visible = g === cur;
    kit.visible = !!laid && settled(wG) && settled(pG);
  };
}
