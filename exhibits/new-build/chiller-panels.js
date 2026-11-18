// （2026-11-09 从 08 能效检测 exhibits/efficiency/chiller-panels.js 复制过来：01 A 楼主机也画上自己的控制柜、配电柜（用户：参考 08 把主机的配电柜、控制柜画出来）。
//   改动：controlDoor 返回屏幕贴片，方案库改出水温度时重画屏幕；W01G_AT 也给 W01P 用（外观一样）。）
// 冷机自带的两个柜子：柜门（合页、把手、显示屏、警示牌）和柜内布置。能开门的柜体、开门动画用 kit 的 cabinet()。
// 控制柜参考冷水机组控制柜实拍：左上原厂主控板（CPU、插槽、红色数码管、一列指示灯、右边绿色 485 通讯端子）、右上电流模块板、
// 开关电源、白色插接端子，中间横竖线槽，下面 I/O 板（继电器、端子条）、端子排、两只蓝色空开、接地铜排，主控板到 I/O 板一根彩色排线，左边一根粗黑电缆。
// 配电柜：主进线三根电缆 → 主断路器 → 三根铜排（A 黄、B 绿、C 红）→ 启动接触器 → 去电机；铜排上引电压采样线经保险接 E90A。
// 飞奕产品（W01G、E90A）用产品库模型，由 main.js 用 din() 装进来；这里只画原厂部件和接到产品上的线。坐标是柜子局部坐标（米）：x 朝右、y 朝上（柜底 0）、z 朝柜门。
import * as THREE from "three";
import { Parts, Kit, led, decal, FONT } from "./parts.js";

const PLATE = "#a9c8b8", PCB = "#2b7a4b", PCB2 = "#2f8452", DUCT = "#b5babe", DUCT_COVER = "#c9cdd0", SLOT = "#7d8489";
const WIRES = ["#c8302b", "#e9ebec", "#1d1f22", "#2457c5", "#e8c22a"];
const BRASS = "#c9a13b", COPPER = "#c9824a";

// 行线槽：槽体 + 盖板 + 两侧齿口
export function duct(P, [x0, y0], [x1, y1], zp, depth = 0.028) {
  P.block([x0, y0, zp], [x1, y1, zp + depth - 0.002], DUCT);
  P.block([x0 - 0.001, y0 - 0.001, zp + depth - 0.002], [x1 + 0.001, y1 + 0.001, zp + depth], DUCT_COVER);
  if (x1 - x0 > y1 - y0) for (let x = x0 + 0.006; x < x1 - 0.004; x += 0.012) for (const y of [y0, y1]) P.box([x, y, zp + depth / 2], [0.004, 0.0014, depth - 0.006], SLOT);
  else for (let y = y0 + 0.006; y < y1 - 0.004; y += 0.012) for (const x of [x0, x1]) P.box([x, y, zp + depth / 2], [0.0014, 0.004, depth - 0.006], SLOT);
}
// 电路板：板子 + 四角铜柱，返回板子正面的 z
function board(P, [x0, y0], [x1, y1], zp, color = PCB) {
  const z = zp + 0.008;
  P.block([x0, y0, z], [x1, y1, z + 0.0016], color, "gloss");
  for (const [x, y] of [[x0 + 0.005, y0 + 0.005], [x1 - 0.005, y0 + 0.005], [x0 + 0.005, y1 - 0.005], [x1 - 0.005, y1 - 0.005]]) P.cyl([x, y, zp + 0.004], 0.0022, 0.008, "#c9cdd0", { axis: "z", seg: 8, kind: "metal" });
  return z + 0.0016;
}
// 一排螺钉头（端子）
const screws = (P, xs, y, z, r = 0.0017) => xs.forEach((x) => P.cyl([x, y, z], r, 0.0012, BRASS, { axis: "z", seg: 8, kind: "metal" }));
// 导轨
export function rail(P, [x0, x1], y, zp) {
  P.block([x0, y - 0.0175, zp], [x1, y + 0.0175, zp + 0.008], "#c9ced2", "metal");
  for (let x = x0 + 0.01; x < x1 - 0.006; x += 0.02) P.box([x, y, zp + 0.0082], [0.012, 0.005, 0.0006], "#555b60", "metal");
}

// W01G / W01P（产品库模型）在控制柜里的位置和它身上几个接口（按模型实测：顶上黑色电源插头，底下绿色 485 端子、前面两个天线座）
// 2026-11-16 用户：「原有柜子的飞弈产品，应该都是基于箱子的下面安装，因为原有柜子的东西应该会很多的，有位置一般也都是底下了」——
//   原来 W01P（1.2 倍）卡在主控板右边、中间线槽上面那一格（y 0.209～0.371），改到柜子下部：I/O 板右边、原有端子排左边加一段导轨（rail 是导轨中心 y，
//   和原有端子排同一个高度）。下部只有中间线槽下面 0.158 m 高，1.2 倍（连插头 0.162 m）放不下，改 1 倍（0.027 × 0.135 m）。
//   第 1、2、4 条方式二飞奕箱里的 W01P 还是 1.2 倍（plans/a1-box.js 用 W01G_LEDS，按 1.2 倍算，不跟这里变）
export const W01G_AT = { x: -0.0275, y: 0.105 - 0.0733, scale: 1.0, rail: 0.105 };
// 模型实测（1 倍，毫米，原点在底面中心、背面）：485 端子 y 11～20、z 14～51；天线座 y 0～10、z 58～76；指示灯 x 2、z 86
const W01G_PORT = (zp) => {
  const { x, y, scale: k } = W01G_AT, back = zp + 0.012;
  return {
    rs485: [x, y + 0.0113 * k, back + 0.0323 * k],
    sma: [x + 0.001, y, back + 0.073 * k],
  };
};
// W01G 指示灯在产品自己坐标里的位置（正面 x≈2 mm，从上到下：电源、运行、4G、故障），挂在装卸件上跟着产品走；k 是产品放大倍数
export const w01gLeds = (k) => [76.8, 70.4, 64.0, 57.7].map((my) => [0.0022 * k, (my / 1000) * k, 0.0862 * k + 0.0005]);
export const W01G_LEDS = w01gLeds(1.2); // 1.2 倍（飞奕箱里的 W01P 用）

// ---------- 控制柜柜内 ----------
// 返回 { rs485: 曲线（W01G → 主控板 485 口）, boardLeds: [set...], commLed, antennaTip: Object3D, addon（加装的线和天线）, labels: { board, port } }
export function controlPanel(g, { w, h, d, zp }) {
  const P = new Parts();
  P.block([-w / 2 + 0.025, 0.02, zp - 0.003], [w / 2 - 0.025, h - 0.022, zp], PLATE);
  duct(P, [-0.2, 0.398], [0.2, 0.42], zp);
  duct(P, [-0.054, 0.205], [-0.032, 0.398], zp);
  duct(P, [-0.2, 0.178], [0.2, 0.2], zp);

  // 原厂主控板
  const zb = board(P, [-0.198, 0.212], [-0.064, 0.39], zp);
  P.box([-0.12, 0.335, zb + 0.002], [0.026, 0.026, 0.004], "#c3c7ca", "metal");
  P.box([-0.12, 0.335, zb + 0.0045], [0.018, 0.018, 0.001], "#8c9297", "metal");
  P.box([-0.13, 0.305, zb + 0.003], [0.07, 0.007, 0.006], "#1d1f22");
  for (const [x, y] of [[-0.175, 0.36], [-0.09, 0.362], [-0.172, 0.275], [-0.098, 0.252], [-0.15, 0.25]]) P.box([x, y, zb + 0.001], [0.012, 0.012, 0.002], "#202326");
  for (let i = 0; i < 12; i++) P.box([-0.19 + i * 0.006, 0.29, zb + 0.0006], [0.003, 0.0016, 0.0012], i % 3 ? "#3a3d40" : "#b88a4a");
  [-0.188, -0.164, -0.14, -0.116, -0.092].forEach((x, k) => {
    P.box([x, 0.383, zb + 0.0035], [0.02, 0.006, 0.007], "#efe9d6");
    for (let j = 0; j < 3; j++) P.tube([[x - 0.006 + j * 0.006, 0.386, zb + 0.005], [x - 0.006 + j * 0.006, 0.393, zb + 0.009], [x - 0.006 + j * 0.006, 0.404, zp + 0.018]], 0.0011, WIRES[(k + j) % WIRES.length], { bend: 0.005 });
  });
  // 485 通讯口（绿色插拔端子，板子右边）
  P.block([-0.074, 0.302, zb], [-0.065, 0.342, zb + 0.009], "#2fa14a");
  for (let j = 0; j < 4; j++) P.cyl([-0.0695, 0.307 + j * 0.01, zb + 0.0094], 0.0016, 0.001, BRASS, { axis: "z", seg: 8, kind: "metal" });
  P.block([-0.186, 0.226, zb], [-0.166, 0.24, zb + 0.003], "#1a1a1a");
  P.box([-0.135, 0.217, zb + 0.003], [0.036, 0.006, 0.006], "#1d1f22");
  decal(g, 0.018, 0.012, [-0.176, 0.233, zb + 0.0032], (c, W, H) => {
    c.fillStyle = "#1c0505"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#ff3b2f"; c.font = `bold ${H * 0.86}px monospace`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("01", W / 2, H / 2 + 1);
  }, { px: 96, glow: true });
  const boardLeds = [0, 1, 2, 3, 4].map((i) => led(g, [-0.082, 0.24 + i * 0.01, zb + 0.0007], i === 4 ? "#ff3b2f" : "#52f07a"));

  // 电流模块板
  const zc = board(P, [-0.012, 0.302], [0.112, 0.388], zp, PCB2);
  for (const [x, y] of [[0.01, 0.35], [0.03, 0.33], [0.062, 0.362], [0.085, 0.33]]) P.box([x, y, zc + 0.001], [0.011, 0.009, 0.002], "#202326");
  for (const x of [0.045, 0.06]) P.cyl([x, 0.318, zc + 0.002], 0.0036, 0.004, "#2c6fd1", { axis: "z", seg: 12 });
  P.box([0.104, 0.345, zc + 0.004], [0.008, 0.03, 0.008], "#efe9d6");
  for (let j = 0; j < 4; j++) P.tube([[0.108, 0.335 + j * 0.006, zc + 0.006], [0.116, 0.335 + j * 0.006, zc + 0.008], [0.116, 0.395, zp + 0.018]], 0.0011, WIRES[j], { bend: 0.004 });
  const cmLed = led(g, [0.09, 0.372, zc + 0.0007], "#ff3b2f", { round: true, size: [0.0032] });

  // 原厂 DC 24V 开关电源（代码画的灰盒子）2026-11-13 用户定删掉：这个位置空着，01 方案库装 W01P 时在这里装产品库的 30W开关电源（lib-a.js）。
  //   psuLed 留一个空函数（chiller-cabs.js 还会调），factoryPsu 返回 null
  const psuLed = () => {};
  // 白色插接端子（照片上电流模块板下面那几只）
  for (let i = 0; i < 3; i++) {
    P.box([0.088, 0.225 + i * 0.024, zp + 0.012], [0.04, 0.018, 0.024], "#eef0f1");
    for (let j = 0; j < 3; j++) P.tube([[0.074 + j * 0.01, 0.216 + i * 0.024, zp + 0.02], [0.074 + j * 0.01, 0.207, zp + 0.022], [0.074 + j * 0.01, 0.199, zp + 0.016]], 0.0012, "#1d1f22", { bend: 0.004 });
  }
  // （W01G 的导轨是加装的，见下面加装件）
  // 原厂的中间继电器（一小段导轨上 4 只）、控制变压器：2026-11-16 W01P、30W开关电源挪到柜子下部以后，中间线槽上面空出来的两块地方照实际补上原厂的件
  //   （用户：「原有柜子的东西应该会很多的，有位置一般也都是底下了」——柜子上部是满的）
  rail(P, [0.12, 0.206], 0.25, zp);
  for (let i = 0; i < 4; i++) {
    const x = 0.132 + i * 0.019;
    P.box([x, 0.25, zp + 0.016], [0.015, 0.04, 0.016], "#2b2f33");
    P.box([x, 0.254, zp + 0.032], [0.013, 0.026, 0.018], "#9fb3c2");
    for (const [y, y1] of [[0.273, 0.396], [0.227, 0.202]]) P.tube([[x, y, zp + 0.02], [x, (y + y1) / 2, zp + 0.024], [x, y1, zp + 0.016]], 0.0011, WIRES[(i + (y > 0.25 ? 0 : 2)) % WIRES.length], { bend: 0.004 });
  }
  P.box([0.017, 0.25, zp + 0.02], [0.05, 0.058, 0.04], "#3a3f44"); // 控制变压器：铁芯 + 线包
  P.box([0.017, 0.25, zp + 0.042], [0.036, 0.04, 0.004], "#c9a13b", "metal");
  [-0.002, 0.008, 0.026, 0.036].forEach((x, i) => {
    P.cyl([x, 0.274, zp + 0.03], 0.0016, 0.002, BRASS, { axis: "z", seg: 8, kind: "metal" });
    const y = 0.296 - i * 0.004; // 离竖线槽近的拐得低，互不交叉
    P.tube([[x, 0.276, zp + 0.03], [x, y, zp + 0.03], [-0.036, y, zp + 0.02]], 0.0011, WIRES[i < 2 ? 0 : 2], { bend: 0.004 }); // 进左边竖线槽
  });

  // I/O 板（2026-11-16 收窄到 x −0.198～−0.104：右边让出柜子下部的空位，01 方案库在这里加一段导轨装 W01P、30W开关电源；原来到 x 0.02）
  const zi = board(P, [-0.198, 0.03], [-0.104, 0.158], zp);
  for (const row of [0.118, 0.078]) for (let i = 0; i < 3; i++) P.box([-0.16 + i * 0.024, row, zi + 0.007], [0.012, 0.016, 0.014], "#1f2124");
  P.box([-0.124, 0.1, zi + 0.008], [0.01, 0.016, 0.016], "#e8c22a");
  for (let i = 0; i < 6; i++) P.box([-0.19 + i * 0.0042, 0.1, zi + 0.001], [0.0026, 0.03, 0.002], "#22262a");
  for (const y of [0.147, 0.04]) {
    P.block([-0.19, y - 0.005, zi], [-0.108, y + 0.005, zi + 0.009], "#2fa14a");
    screws(P, Array.from({ length: 8 }, (_, i) => -0.185 + i * 0.01), y, zi + 0.0094, 0.0014);
  }
  P.box([-0.135, 0.153, zi + 0.003], [0.036, 0.006, 0.006], "#1d1f22");
  for (let i = 0; i < 4; i++) P.tube([[-0.17 + i * 0.02, 0.035, zi + 0.006], [-0.17 + i * 0.02, 0.026, zi + 0.012], [-0.17 + i * 0.02, 0.02, zp + 0.02]], 0.0012, i % 2 ? "#2457c5" : "#1d1f22", { bend: 0.004 });
  // 下部竖线槽（I/O 板右边，从中间线槽往下到柜底）：柜子下部加装的东西从这里走线（2026-11-16 和 I/O 板收窄一起加）
  duct(P, [-0.099, 0.026], [-0.077, 0.178], zp);
  // 彩色排线：主控板 → I/O 板，从线槽前面绕过去
  ["#8a4b2a", "#c8302b", "#e87a2a", "#e8c22a", "#3aa34a", "#2457c5", "#7a4fc6", "#8a9197", "#f2f3f4", "#1d1f22"].forEach((col, k) => {
    const x = -0.151 + k * 0.0036;
    P.tube([[x, 0.214, zb + 0.004], [x, 0.206, zp + 0.05], [x, 0.163, zp + 0.05], [x, 0.155, zi + 0.005]], 0.0016, col, { bend: 0.008 });
  });
  // 端子排 + 两只蓝色空开
  rail(P, [0.03, 0.206], 0.105, zp);
  for (let i = 0; i < 20; i++) {
    const x = 0.036 + i * 0.0056;
    P.box([x, 0.105, zp + 0.028], [0.005, 0.05, 0.04], i % 5 === 4 ? "#2f6fd8" : "#cfc8b6");
    for (const y of [0.087, 0.123]) P.cyl([x, y, zp + 0.0482], 0.0014, 0.001, "#8d949a", { axis: "z", seg: 6, kind: "metal" });
    P.tube([[x, 0.13, zp + 0.04], [x, 0.15, zp + 0.035], [x, 0.177, zp + 0.016]], 0.0011, WIRES[i % 3 === 0 ? 0 : i % 3 === 1 ? 2 : 1], { bend: 0.006 });
  }
  for (const x of [0.165, 0.191]) {
    P.block([x - 0.012, 0.07, zp + 0.008], [x + 0.012, 0.14, zp + 0.065], "#2f6fd8");
    P.box([x, 0.105, zp + 0.068], [0.008, 0.016, 0.008], "#f2f3f4");
  }
  // 接地铜排、左边粗黑电缆
  P.block([-0.06, 0.022, zp], [0.06, 0.03, zp + 0.012], COPPER, "metal");
  screws(P, [-0.05, -0.035, -0.02, -0.005, 0.01, 0.025, 0.04], 0.026, zp + 0.0124, 0.0018);
  // 粗黑电缆：从柜顶左边进来，沿左边下来，从柜底左边出去（2026-11-16：原来沿柜底横穿到右边出柜，正好穿过下部新空出来的位置）
  P.tube([[-0.19, h - 0.02, zp + 0.045], [-0.205, h - 0.05, zp + 0.045], [-0.205, 0.04, zp + 0.05], [-0.2, 0.0, zp + 0.05]], 0.0055, "#1b1d20", { bend: 0.03 });

  // ---- 加装件（Kit：演示里一样样装上，拆的时候倒着收）：W01G 导轨、485 通讯线（W01G → 主控板 485 口）、4G 天线线、柜顶吸盘天线 ----
  // W01G 不从柜里的开关电源取电（11-03 用户确认），原来画的红、黑两根电源线去掉了；开关电源是原厂给控制板供电的，留着
  const K = new Kit(g);
  const port = W01G_PORT(zp);
  // 导轨（2026-11-16 改到柜子下部）：下部竖线槽右边到原有端子排左边（x −0.074～0.028），和原有端子排一样高，看着是接着原有导轨加的一段
  K.part((A) => rail(A, [-0.074, 0.028], W01G_AT.rail, zp), { phase: "rail", from: [0, 0, 0.1] });
  // 485 通讯线（深色，和图例「通讯线」同色；01 方案库里换成绿色）：W01P 底下绿色端子 → 往下一点 → 往左进下部竖线槽 → 线槽里往上 → 中间线槽往右 →
  //   竖线槽往上 → 主控板 485 口（2026-11-16 W01P 改到柜子下部后重走；线在线槽里那一段看不见，lib-a.js 在线槽盖上贴虚线标走向）。
  //   线槽里的 z（zp + 0.014）在槽体里、盖板后面；进出线槽的那几小段露在外面
  const [rx, ry, rz] = port.rs485;
  const zd = zp + 0.014, yb = ry - 0.007;
  const w485 = K.wire([[rx, ry, rz], [rx, yb, rz], [-0.07, yb, rz], [-0.07, yb, zd], [-0.084, yb, zd], [-0.084, 0.189, zd], [-0.046, 0.189, zd], [-0.046, 0.325, zd], [-0.065, 0.325, zb + 0.006]], 0.0016, "#2b2f33", { phase: "w485", bend: 0.004, seg: 8 });
  // 4G 天线线（黑色）：W01P 前面天线座 → 往下 → 贴着柜底往右（安装板下沿下面，从 30W开关电源、原有端子排、空开下面过）→ 右边贴柜壁上去 → 柜顶穿线孔 → 柜顶吸盘天线
  //   （2026-11-16 W01P 改到柜子下部后重走：往右走，不和往左去的 485 线交叉）
  const [sx, sy, sz] = port.sma;
  const ant = [0.15, h + 0.02, -0.035], AW = 0.209; // AW：右边柜壁里面（空开右边 0.203 之外）
  let tip;
  K.part((A) => {
    A.cyl([AW, h + 0.022, zp + 0.04], 0.006, 0.008, "#2b2f33");
    tip = antenna(A, ant);
  }, { phase: "ant", from: [0, 0.16, 0] });
  K.wire([[sx, sy, sz], [sx, 0.013, sz], [sx, 0.013, zp + 0.05], [AW, 0.013, zp + 0.05], [AW, h - 0.03, zp + 0.05], [AW, h + 0.022, zp + 0.04], [AW, h + 0.0215, ant[2]], [ant[0] + 0.02, h + 0.0215, ant[2]]], 0.0018, "#16181a", { phase: "antw", bend: 0.01 });
  P.build(g);
  const antennaTip = new THREE.Object3D();
  antennaTip.position.set(...tip);
  K.root.add(antennaTip);
  return { rs485: w485.path, boardLeds, cmLed, psuLed, factoryPsu: null, antennaTip, addon: K.root, kit: K, labelAt: { board: [-0.131, 0.402, zb + 0.03], port: [-0.069, 0.352, zb + 0.03], antenna: [tip[0], tip[1] + 0.05, tip[2]] } };
}

// 吸盘天线：圆底座 + 粗根 + 弹簧圈 + 细鞭，返回天线顶的坐标
export function antenna(P, [x, y, z], { length = 0.13, color = "#16181a" } = {}) {
  P.cyl([x, y + 0.0045, z], 0.018, 0.009, color, { seg: 24 });
  P.cyl([x, y + 0.009 + 0.015, z], 0.0055, 0.03, color, { seg: 12 });
  for (let i = 0; i < 4; i++) P.torus([x, y + 0.045 + i * 0.004, z], 0.0045, 0.0012, "#2b2f33", { axis: "y", kind: "metal", seg: 12 });
  P.cyl([x, y + 0.06 + (length - 0.06) / 2, z], 0.0022, length - 0.06, color, { seg: 8 });
  P.cyl([x, y + length + 0.002, z], 0.0035, 0.006, color, { seg: 10 });
  return [x, y + length + 0.005, z];
}

// ---------- 控制柜柜门：合页一边两只合页、开门一边门锁把手、中间显示屏（主机自己的控制面板）和一排按键 ----------
// side：1 合页在左（门从右边拉开）、-1 合页在右；HX 合页的位置，FREE(f) 从开门那一边往里 f 倍门宽
const doorSides = (ux, side) => [side > 0 ? ux(0) - 0.004 : ux(1) + 0.004, (f) => ux(side > 0 ? 1 - f : f)];
export function controlDoor(pivot, { w, h, ux, side = -1 }, screen) {
  const P = new Parts();
  const [HX, FREE] = doorSides(ux, side);
  for (const y of [h * 0.18, h * 0.82]) P.cyl([HX, y, 0.012], 0.006, 0.05, "#8d949a", { seg: 12, kind: "metal" });
  P.cyl([FREE(0.08), h * 0.5, 0.023], 0.012, 0.006, "#2b2f33", { axis: "z", seg: 20 });
  P.box([FREE(0.08), h * 0.5 - 0.012, 0.03], [0.008, 0.042, 0.008], "#2b2f33");
  P.box([ux(0.52), h * 0.66, 0.022], [0.205, 0.15, 0.004], "#24282c");
  for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) P.box([ux(0.52) - 0.064 + c * 0.032, h * 0.38 - r * 0.024, 0.0215], [0.022, 0.013, 0.003], r === 0 && c === 4 ? "#2fa14a" : "#4a5056");
  P.build(pivot, { shadow: true });
  return decal(pivot, 0.185, 0.128, [ux(0.52), h * 0.66, 0.0245], screen, { glow: true, px: 420 });
}
// 重画主机控制面板的屏幕（controlDoor 返回的贴片）
// 方案库虚化时屏幕换成了半透明材质（没有贴图），原来的材质存在 userData.preGhost：画在原来那块上，取消虚化后就是新内容
export function redrawScreen(mesh, lines) {
  const map = (mesh.userData.preGhost ?? mesh.material)?.map;
  if (!map?.image) return false;
  const cv = map.image;
  screenDraw(lines)(cv.getContext("2d"), cv.width, cv.height);
  map.needsUpdate = true;
  return true;
}

// ---------- 配电柜柜门：合页一边三只合页、开门一边把手和钥匙锁、中间「有电危险」警示牌和铭牌、下面散热百叶 ----------
export function powerDoor(pivot, { w, h, ux, side = -1 }) {
  const P = new Parts();
  const [HX, FREE] = doorSides(ux, side);
  for (const y of [h * 0.14, h * 0.5, h * 0.86]) P.cyl([HX, y, 0.012], 0.006, 0.05, "#8d949a", { seg: 12, kind: "metal" });
  P.box([FREE(0.06), h * 0.52, 0.026], [0.02, 0.1, 0.008], "#3a3f44");
  P.box([FREE(0.06), h * 0.52, 0.036], [0.012, 0.08, 0.014], "#2b2f33");
  P.cyl([FREE(0.06), h * 0.36, 0.023], 0.007, 0.006, "#c9cdd0", { axis: "z", seg: 16, kind: "metal" });
  for (let i = 0; i < 6; i++) P.box([ux(0.5), h * 0.08 + i * 0.016, 0.0215], [w * 0.36, 0.006, 0.004], "#9aa0a4");
  P.build(pivot, { shadow: true });
  decal(pivot, 0.13, 0.15, [ux(0.5), h * 0.68, 0.0206], (c, W, H) => {
    const cx = W / 2, top = H * 0.05, side = W * 0.86, th = (side * Math.sqrt(3)) / 2;
    const tri = (inset, color) => {
      c.fillStyle = color; c.beginPath();
      c.moveTo(cx, top + inset * 1.6); c.lineTo(cx + side / 2 - inset * 1.4, top + th - inset * 0.8); c.lineTo(cx - side / 2 + inset * 1.4, top + th - inset * 0.8); c.closePath(); c.fill();
    };
    tri(0, "#f2d21b"); tri(W * 0.03, "#1c1c1c"); tri(W * 0.055, "#f2d21b");
    c.fillStyle = "#1c1c1c"; c.beginPath();
    [[cx - 6, top + th * 0.3], [cx + 22, top + th * 0.3], [cx + 6, top + th * 0.56], [cx + 24, top + th * 0.56], [cx - 8, top + th * 0.92], [cx - 2, top + th * 0.64], [cx - 18, top + th * 0.64]].forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
    c.closePath(); c.fill();
    c.font = `bold ${W * 0.17}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("有电危险", cx, H * 0.9);
  }, { px: 256 });
  decal(pivot, 0.15, 0.035, [ux(0.5), h * 0.42, 0.0206], (c, W, H) => {
    c.fillStyle = "#f2f4f5"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "#8a9095"; c.lineWidth = 3; c.strokeRect(2, 2, W - 4, H - 4);
    c.fillStyle = "#2a3036"; c.font = `bold ${H * 0.5}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("主机配电柜  380 V", W / 2, H / 2 + 1);
  }, { px: 320 });
}

// ---------- 配电柜里的 E90A + E90B（按用户 11-04 给的实物照片） ----------
// E90A 电压采集模块：顶上「电压输入 A B C N（AC380V 三相四线）」接铜排（经保险）；底下「电压信号输出 A B C N」和「DC24V 电源输出 V+ V-」都给 E90B。
// E90B 电流采集模块：底下 CT-A / CT-B / CT-C 接三只开口互感器，「电压输入 A B C N」接 E90A 的电压信号，顶上「供电输入 V+ V-」接 E90A 的 24V；
// 顶上还有供电输出、RS485、脉冲输出和 4G 天线座（SMA）。E90B 用电压 × 电流算出功率、电量，自己 4G 上云；底下的「电压输出 / 下行通讯」留给下一台 E90B（一台 E90A 可带多台 E90B）。
// E90A 用产品库模型（1.1 倍）；E90B 产品库里没有，按照片画的示意（e90b()），同样 1.1 倍。下面坐标都是安装板上的位置（模块底面中心、背面贴导轨）。
export const E90A_AT = { x: 0.08, y: 0.12, scale: 1.1 };
export const E90B_AT = { x: 0.2, y: 0.12, scale: 1.1 };
// E90A 端子（按 cad/E90A.glb 实测，1 倍毫米）：顶上四个输入 x −10.95 / −3.5 / 3.55 / 10.95、y 97、z 22；底下 V+ V- x −28.5 / −24，电压信号输出 x 16～34（模型底下这组没细建，按照片排）
export const e90aPortsAt = (x, y, k, zp) => {
  const back = zp + 0.012;
  const at = (dx, yy, zz) => [x + dx * k, y + yy * k, back + zz * k];
  return {
    inputs: [-0.01095, -0.0035, 0.00355, 0.01095].map((dx) => at(dx, 0.097, 0.022)),
    v24: [-0.0285, -0.024].map((dx) => at(dx, 0.008, 0.019)),
    sig: [0.016, 0.022, 0.028, 0.034].map((dx) => at(dx, 0.008, 0.019)),
  };
};
const E90A_PORT = (zp) => e90aPortsAt(E90A_AT.x, E90A_AT.y, E90A_AT.scale, zp);
// E90A 三只电压输入指示灯（A B C）在产品自己坐标里的位置（k 倍）
export const e90aLeds = (k) => [-0.0105, -0.0035, 0.0035].map((dx) => [dx * k, 0.0146 * k, 0.0323 * k + 0.0006]);
export const E90A_LEDS = e90aLeds(E90A_AT.scale);

// E90B 外形（1 倍，米；按用户 11-04 给的四张实物照片量的比例）：宽 76 mm、高 100 mm（和 E90A 一样高，宽约 E90A 的七成）。
// 正面大面板占中间 y 20～86 mm、凸出到 66 mm；上面一层端子台阶（y 86～100）、下面一层（y 0～20），台阶深 45 mm。
// 面板（照片）：上面一排五个指示灯「电源 运行 4G 故障 错相」，中间大液晶屏，左边「E90-B 电流采集模块」，左下虚线框，下面「脉冲」灯和 SET / ESC / → 三个蓝色按键。
// 上层：顶面八个进线口，正面八个螺钉孔（供电输入 V+ V-、供电输出 V+ V-、RS485 A B、脉冲输出 S+ S-），右边 SMA 天线座、「4G」字；两头安装孔。
// 下层：左边 CT-A / CT-B / CT-C 三个互感器插座（开口里看得到绿色电路板和白色插针），右边两块黑色插拔端子（橙色压线片、上下两排）：
// 4 位的上排「电压输入 A B C N」、下排「电压输出 A B C N」；2 位的上排「上行通讯 X Y」、下排「下行通讯 X Y」。端子块往下伸出机壳。
const B = { W: 0.076, H: 0.1, Dt: 0.045, Df: 0.066, F0: 0.02, F1: 0.086 };
const BX = (f, k) => (-B.W / 2 + f * B.W) * k;
const B_TOP = [0.205, 0.264, 0.35, 0.41, 0.49, 0.546, 0.627, 0.683]; // 供电输入 V+ V-、供电输出 V+ V-、RS485 A B、脉冲 S+ S-
const B_SMA = 0.758;
const B_CT = [0.224, 0.327, 0.418];
const B_BLK = [[0.49, 0.745, 4], [0.755, 0.885, 2]]; // 两块插拔端子：[左, 右, 位数]
const blkCols = ([a, b, n]) => Array.from({ length: n }, (_, i) => a + ((i + 0.5) * (b - a)) / n);
const B_VIN = blkCols(B_BLK[0]); // 上排：电压输入 A B C N
// E90B 的接线口（安装板坐标）：v24 顶上供电输入 V+ V-（线从上面进）、sma 天线座顶、ct 下层三个互感器插座、uin 端子块上排电压输入 A B C N（线从下面进）
export const e90bPorts = (zp) => e90bPortsAt(E90B_AT.x, E90B_AT.y, E90B_AT.scale, zp);
export function e90bPortsAt(x, y, k, zp) {
  const back = zp + 0.012;
  const at = (f, yy, zz) => [x + BX(f, 1) * k, y + yy * k, back + zz * k];
  return {
    v24: [B_TOP[0], B_TOP[1]].map((f) => at(f, B.H, 0.025)),
    v24out: [B_TOP[2], B_TOP[3]].map((f) => at(f, B.H, 0.025)),
    sma: at(B_SMA, B.H + 0.009, 0.03),
    ct: B_CT.map((f) => at(f, 0.001, B.Dt - 0.006)),
    uin: B_VIN.map((f) => at(f, -0.011, 0.03)),
  };
}
// E90B 模型：原点在底面中心、背面；返回 { g, leds: [电源, 运行, 4G, 故障, 错相, 脉冲]（每个是 set(亮度)）}
export function e90b(k = E90B_AT.scale, lcd = ["168.0 kW", "I  284 A"]) {
  const g = new THREE.Group(), P = new Parts();
  const W = B.W * k, H = B.H * k, Dt = B.Dt * k, Df = B.Df * k, F0 = B.F0 * k, F1 = B.F1 * k, x = (f) => BX(f, k);
  const SHELL = "#eceeee", FACE = "#f4f4f1";
  // 机壳：后面一整块（上下两层台阶的正面在 Dt），正面大面板
  P.block([-W / 2, 0, 0], [W / 2, H, Dt], SHELL);
  P.block([-W / 2 + 0.0008 * k, F0, Dt], [W / 2 - 0.0008 * k, F1, Df], SHELL);
  P.block([-W / 2 + 0.003 * k, F0 + 0.002 * k, Df], [W / 2 - 0.003 * k, F1 - 0.002 * k, Df + 0.0006 * k], FACE);
  // 上层：顶面进线口、正面螺钉孔、安装孔、SMA 天线座
  for (const f of B_TOP) {
    P.box([x(f), H - 0.0004 * k, 0.026 * k], [0.0034 * k, 0.001 * k, 0.005 * k], "#4a5056");
    P.cyl([x(f), 0.0955 * k, Dt + 0.0002], 0.0021 * k, 0.001 * k, "#3a3f44", { axis: "z", seg: 16 });
  }
  for (const [f, yy] of [[0.096, 0.094], [0.92, 0.094], [0.08, 0.011], [0.88, 0.011]]) P.cyl([x(f), yy * k, Dt + 0.0002], 0.0027 * k, 0.001 * k, "#c3c8cb", { axis: "z", seg: 16 });
  P.cyl([x(B_SMA), H + 0.0025 * k, 0.03 * k], 0.0042 * k, 0.005 * k, BRASS, { seg: 6, kind: "metal" });
  P.cyl([x(B_SMA), H + 0.007 * k, 0.03 * k], 0.0029 * k, 0.005 * k, BRASS, { seg: 14, kind: "metal" });
  // 下层：互感器插座开口（绿色电路板 + 白色插针座），两块黑色插拔端子（往下伸出机壳，正面上下两排橙色压线片）
  P.block([x(0.16), 0.0015 * k, Dt - 0.004 * k], [x(0.47), 0.0125 * k, Dt + 0.0002], "#2f6b3e");
  for (const f of B_CT) {
    P.block([x(f) - 0.0034 * k, 0.003 * k, Dt - 0.003 * k], [x(f) + 0.0034 * k, 0.0105 * k, Dt + 0.001 * k], "#f2f1ea");
    for (const d of [-0.0012, 0.0012]) P.box([x(f) + d * k, 0.0068 * k, Dt + 0.0012 * k], [0.0006 * k, 0.004 * k, 0.0006 * k], "#c9a13b", "metal");
  }
  for (const blk of B_BLK) {
    const [a, b] = blk;
    P.block([x(a), -0.012 * k, 0.012 * k], [x(b), 0.016 * k, Dt + 0.003 * k], "#1c1e21");
    for (const f of blkCols(blk)) for (const yy of [0.009, 0.001]) P.block([x(f) - 0.0022 * k, (yy - 0.0028) * k, Dt + 0.003 * k], [x(f) + 0.0022 * k, (yy + 0.0028) * k, Dt + 0.0045 * k], "#f08a1c", "gloss");
  }
  // DIN 卡扣（白色小舌头）
  for (const f of [0.3, 0.72]) P.block([x(f) - 0.004 * k, -0.005 * k, 0.006 * k], [x(f) + 0.004 * k, 0, 0.018 * k], "#f2f2ee");
  // 三个蓝色按键（凸出面板）
  const FV = (v) => F1 - v * (F1 - F0); // 面板上从上往下第 v 成的高度
  for (const f of [0.43, 0.6, 0.77]) P.block([x(f) - 0.0042 * k, FV(0.84), Df], [x(f) + 0.0042 * k, FV(0.72), Df + 0.0028 * k], "#1f6fd6", "gloss");
  P.build(g, { shadow: true });
  // 面板印字：指示灯名、型号、脉冲、虚线框、液晶屏框
  const fw = W - 0.006 * k, fh = F1 - F0 - 0.004 * k;
  decal(g, fw, fh, [0, (F0 + F1) / 2, Df + 0.0007 * k], (c, w, h) => {
    const X = (f) => f * w, Y = (v) => v * h;
    c.fillStyle = "#1e2226"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = `bold ${h * 0.05}px ${FONT}`;
    ["电源", "运行", "4G", "故障", "错相"].forEach((t, i) => c.fillText(t, X([0.3, 0.44, 0.57, 0.71, 0.84][i]), Y(0.12)));
    c.font = `bold ${h * 0.045}px ${FONT}`; c.fillText("E90-B", X(0.15), Y(0.41)); c.fillText("电流采集模块", X(0.15), Y(0.47));
    c.font = `bold ${h * 0.06}px ${FONT}`; c.fillText("脉冲", X(0.3), Y(0.7));
    c.strokeStyle = "#3a3f44"; c.lineWidth = 2; c.setLineDash([7, 6]); c.strokeRect(X(0.05), Y(0.65), X(0.125), Y(0.16)); c.setLineDash([]);
    c.fillStyle = "#3b4045"; c.fillRect(X(0.28), Y(0.3), X(0.56), Y(0.36));
  }, { px: 512 });
  // 按键上的字
  decal(g, fw, fh, [0, (F0 + F1) / 2, Df + 0.0029 * k], (c, w, h) => {
    c.fillStyle = "#ffffff"; c.font = `bold ${h * 0.06}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
    ["SET", "ESC", "➜"].forEach((t, i) => c.fillText(t, [0.43, 0.6, 0.77][i] * w, 0.78 * h));
  }, { px: 512 });
  // 液晶屏（亮）
  decal(g, 0.54 * fw, 0.34 * fh, [x(0.56), FV(0.48), Df + 0.0009 * k], (c, w, h) => {
    c.fillStyle = "#a9c1a6"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#15200f"; c.font = `bold ${h * 0.34}px monospace`; c.textBaseline = "middle";
    lcd.forEach((t, i) => c.fillText(t, w * 0.06, h * (0.3 + i * 0.42)));
  }, { px: 256, glow: true });
  // 上层、下层端子的字
  decal(g, W - 0.006 * k, 0.0055 * k, [0, 0.0895 * k, Dt + 0.0003], (c, w, h) => {
    c.fillStyle = "#3a3f44"; c.font = `${h * 0.5}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
    [["V+ V-", 0.235], ["V+ V-", 0.38], ["A  B", 0.518], ["S+ S-", 0.655], ["4G", 0.84]].forEach(([t, f]) => c.fillText(t, f * w, h / 2));
  }, { px: 384 });
  decal(g, W - 0.006 * k, 0.005 * k, [0, 0.0165 * k, Dt + 0.0003], (c, w, h) => {
    c.fillStyle = "#3a3f44"; c.font = `${h * 0.5}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle";
    [["CT-A", 0.224], ["CT-B", 0.327], ["CT-C", 0.418], ["A  B  C  N", 0.618], ["X  Y", 0.82]].forEach(([t, f]) => c.fillText(t, f * w, h / 2));
  }, { px: 384 });
  const leds = [0.3, 0.44, 0.57, 0.71, 0.84].map((f, i) => led(g, [x(f), FV(0.2), Df + 0.0012 * k], ["#52f07a", "#52f07a", "#3fb6ff", "#ff3b2f", "#ff9b2f"][i], { size: [0.0026 * k, 0.0022 * k] }));
  leds.push(led(g, [x(0.3), FV(0.77), Df + 0.0012 * k], "#ffd23f", { size: [0.0026 * k, 0.0022 * k] }));
  return { g, leds };
}

// ---------- 配电柜柜内 ----------
// 主机进线（三相 + N，从柜底上来）→ 主断路器（塑壳断路器，黑色）→ 三相铜排 + N 排 → 三根出线往下出柜去压缩机电机。
// 测量：出线上各卡一只开口式电流互感器 → E90B；铜排右头四根取样线 → 三只保险 + 一个零线端子 → E90A。
// 接线不交叉：四根取样线从铜排右头按 A、B、C、N 依次往右、再往下，正好落到从左到右的四个保险 / 端子上；保险下面扇形收到 E90A 顶上 A B C N；
// E90A、E90B、互感器之间的线都走下面的线槽（槽盖挡住，只看得到进出槽的一小段）；24V 两根从线槽出来、走两台模块中间的缝上到 E90B 顶；天线线直上柜顶。
// 返回 { top: 柜顶天线头（4G 从这里发）, labelAt }
export function powerPanel(g, { w, h, d, zp }) {
  const P = new Parts();
  // K：加装件（互感器、导轨、保险和取样线、E90A↔E90B 的线、天线），演示里一样样装上 / 拆下；P 是柜子原有的
  const K = new Kit(g);
  P.block([-w / 2 + 0.025, 0.02, zp - 0.003], [w / 2 - 0.025, h - 0.022, zp], PLATE);
  const PH = ["#e8c22a", "#2fa14a", "#c8302b"], NB = "#5b9bd5"; // A 黄、B 绿、C 红；N 蓝
  // 主断路器（塑壳断路器）：下口进线、上口出到铜排；中间拨动手柄
  const lugX = [-0.242, -0.202, -0.162];
  P.block([-0.262, 0.19, zp], [-0.142, 0.37, zp + 0.09], "#3d4247");
  P.block([-0.252, 0.24, zp + 0.09], [-0.152, 0.32, zp + 0.1], "#545a60");
  P.box([-0.202, 0.282, zp + 0.11], [0.022, 0.034, 0.02], "#1d1f22");
  P.box([-0.202, 0.228, zp + 0.1005], [0.06, 0.012, 0.001], "#e9ebec");
  for (const y of [0.182, 0.378]) for (const x of lugX) P.box([x, y, zp + 0.05], [0.016, 0.018, 0.022], COPPER, "metal");
  decal(g, 0.06, 0.012, [-0.202, 0.228, zp + 0.1012], (c, W, H) => {
    c.fillStyle = "#2a3036"; c.font = `bold ${H * 0.62}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ON ▲  OFF ▼", W / 2, H / 2 + 1);
  }, { px: 192 });
  // 主进线：三根粗电缆从柜底上来接断路器下口（接头处缠相色胶布）；零线（蓝）贴左壁上到 N 排
  PH.forEach((col, i) => {
    P.tube([[lugX[i], 0.0, zp + 0.05], [lugX[i], 0.175, zp + 0.05]], 0.011, "#1b1d20");
    P.cyl([lugX[i], 0.158, zp + 0.05], 0.0118, 0.016, col, { seg: 16 });
  });
  // 铜排：A 0.42、B 0.445、C 0.47、N 0.495（从下往上），铜排在前（z 0.048～0.054），竖着接上来的铜带在后（0.04～0.046），交接处一颗螺栓
  const BAR = [0.42, 0.445, 0.47, 0.495], XE = -0.012;
  BAR.forEach((y, i) => {
    P.block([-0.27, y - 0.007, zp + 0.048], [XE, y + 0.007, zp + 0.054], COPPER, "metal");
    P.block([-0.25, y - 0.008, zp + 0.047], [XE - 0.02, y + 0.008, zp + 0.055], i < 3 ? PH[i] : NB);
    for (const x of [-0.262, XE - 0.01]) P.cyl([x, y, zp + 0.024], 0.006, 0.048, "#8a2b22", { axis: "z", seg: 10 });
  });
  P.tube([[-0.2725, 0.0, zp + 0.05], [-0.2725, BAR[3], zp + 0.05], [-0.264, BAR[3], zp + 0.051]], 0.0065, NB, { bend: 0.02 });
  lugX.forEach((x, i) => {
    P.block([x - 0.005, 0.387, zp + 0.04], [x + 0.005, BAR[i] + 0.006, zp + 0.046], COPPER, "metal");
    P.cyl([x, BAR[i], zp + 0.0505], 0.0042, 0.011, "#b9bec2", { axis: "z", seg: 10, kind: "metal" });
  });
  // 出线：铜排 → 接线鼻子 → 三根电缆往下出柜（去压缩机电机）；每根上卡一只开口式电流互感器（黑色方块、黄标签 CT-A / B / C）
  const KX = [-0.115, -0.075, -0.035], CTY = 0.2;
  KX.forEach((x, i) => {
    P.box([x, 0.385, zp + 0.06], [0.016, 0.018, 0.02], COPPER, "metal");
    P.block([x - 0.005, 0.392, zp + 0.04], [x + 0.005, BAR[i] + 0.006, zp + 0.046], COPPER, "metal");
    P.cyl([x, BAR[i], zp + 0.0505], 0.0042, 0.011, "#b9bec2", { axis: "z", seg: 10, kind: "metal" });
    P.tube([[x, 0.378, zp + 0.06], [x, 0.0, zp + 0.06]], 0.009, "#1b1d20");
    P.cyl([x, 0.36, zp + 0.06], 0.0098, 0.014, PH[i], { seg: 16 });
    // 开口互感器：从前面卡到电缆上
    K.part((A, gg) => {
      A.block([x - 0.016, CTY - 0.018, zp + 0.04], [x + 0.016, CTY + 0.018, zp + 0.08], "#1f2124");
      A.block([x - 0.012, CTY - 0.006, zp + 0.08], [x + 0.012, CTY + 0.006, zp + 0.0812], "#e8c22a");
      decal(gg, 0.022, 0.01, [x, CTY, zp + 0.0814], (c, W, H) => {
        c.fillStyle = "#1d1f22"; c.font = `bold ${H * 0.66}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(`CT-${"ABC"[i]}`, W / 2, H / 2 + 1);
      }, { px: 96 });
    }, { phase: "ct", from: [0, 0, 0.14] });
  });
  // 下面的线槽（在出线电缆后面），右边一根导轨装 E90A、E90B
  const DY = [0.038, 0.074];
  duct(P, [-0.135, DY[0]], [0.272, DY[1]], zp);
  K.part((A) => rail(A, [0.012, 0.268], E90A_AT.y + 0.055 * E90A_AT.scale, zp), { phase: "rail", from: [0, 0, 0.1] });
  // 电压取样：四根线从铜排右头出来（A 最低、N 最高），依次往右走到四个保险 / 零线端子上方再落下
  // 保险 FU1～FU3 + 零线端子、铜排到保险上口的四根线：柜子原有的（11-04 用户圈出来：这块本身就在配电柜里），我们只从保险下口接到 E90A
  const FX = [0.042, 0.061, 0.08, 0.099], FT = 0.38, FB = 0.3;
  rail(P, [0.03, 0.112], (FT + FB) / 2, zp);
  FX.forEach((x, i) => {
    if (i < 3) {
      P.block([x - 0.0085, FB, zp + 0.008], [x + 0.0085, FT, zp + 0.05], "#eef0f1");
      P.cyl([x, (FT + FB) / 2, zp + 0.054], 0.0055, 0.01, "#8d949a", { axis: "z", seg: 12 });
    } else P.block([x - 0.006, FB + 0.01, zp + 0.008], [x + 0.006, FT - 0.01, zp + 0.045], "#2f6fd8");
  });
  decal(g, 0.07, 0.012, [0.07, FB - 0.009, zp + 0.0005], (c, W, H) => {
    c.fillStyle = "#2a3036"; c.font = `bold ${H * 0.62}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("FU1  FU2  FU3   N", W / 2, H / 2 + 1);
  }, { px: 256 });
  FX.forEach((x, i) => P.tube([[XE, BAR[i], zp + 0.051], [x, BAR[i], zp + 0.051], [x, FT, zp + 0.035]], 0.0016, i < 3 ? PH[i] : NB, { bend: 0.008 }));
  // 保险下口 → E90A 顶上 A B C N：先直下一段，再斜着收拢（顺序不变，不交叉）
  const PA = E90A_PORT(zp), PB = e90bPorts(zp);
  FX.forEach((x, i) => {
    const [ex, ey, ez] = PA.inputs[i], col = i < 3 ? PH[i] : NB;
    K.wire([[x, FB, zp + 0.035], [x, FB - 0.02, zp + 0.035], [ex, ey + 0.03, ez], [ex, ey + 0.001, ez]], 0.0016, col, { phase: "vin", bend: 0.006 });
  });
  // 进出线槽的小段：线从端子竖直下来插进槽盖后面
  const intoDuct = (p, col, phase, r = 0.0016) => K.wire([p, [p[0], DY[1] + 0.012, p[2]], [p[0], DY[1] - 0.004, zp + 0.016]], r, col, { phase, bend: 0.006 });
  PA.sig.forEach((p, i) => intoDuct(p, i < 3 ? PH[i] : NB, "link")); // E90A 电压信号输出 → E90B 电压输入
  PB.uin.forEach((p, i) => intoDuct(p, i < 3 ? PH[i] : NB, "link"));
  PA.v24.forEach((p, i) => intoDuct(p, i ? "#1d1f22" : "#c8302b", "link"));
  PB.ct.forEach((p) => intoDuct(p, "#8a9197", "ctp", 0.0018));
  // 互感器二次线：各自顺着自己那根电缆的右边往下进线槽，再在槽里走到 E90B
  KX.forEach((x) => K.wire([[x + 0.012, CTY - 0.018, zp + 0.045], [x + 0.016, CTY - 0.03, zp + 0.045], [x + 0.016, DY[1] + 0.012, zp + 0.045], [x + 0.016, DY[1] - 0.004, zp + 0.016]], 0.0018, "#8a9197", { phase: "ctw", bend: 0.008 }));
  // 24V（E90A 电源输出 → E90B 供电输入）：从线槽出来，走两台模块中间的缝上到 E90B 顶，红线在里、黑线在外，各自落到 V+、V-
  const gapX = [0.15, 0.145], up = [0.244, 0.25];
  PB.v24.forEach(([tx, ty, tz], i) => {
    K.wire([[gapX[i], DY[1] - 0.004, zp + 0.016], [gapX[i], DY[1] + 0.01, zp + 0.03], [gapX[i], up[i], zp + 0.03], [tx, up[i], tz], [tx, ty + 0.001, tz]], 0.0016, i ? "#1d1f22" : "#c8302b", { phase: "link", bend: 0.006 });
  });
  // 4G 天线线：E90B 天线座 → 直上柜顶 → 穿柜顶 → 柜顶吸盘天线
  const [sx, sy, sz] = PB.sma, ant = [0.19, h + 0.02, -0.03], zr = zp + 0.05;
  let tip;
  K.part((A) => {
    A.cyl([sx, h + 0.022, zr - 0.01], 0.006, 0.008, "#2b2f33");
    tip = antenna(A, ant);
  }, { phase: "ant", from: [0, 0.16, 0] });
  K.wire([[sx, sy, sz], [sx, sy + 0.012, sz], [sx, sy + 0.03, zr], [sx, h - 0.03, zr], [sx, h + 0.022, zr - 0.01], [sx, h + 0.0215, ant[2]], [ant[0] + 0.02, h + 0.0215, ant[2]]], 0.0018, "#16181a", { phase: "antw", bend: 0.01 });
  P.build(g);
  const top = new THREE.Object3D();
  top.position.set(...tip);
  K.root.add(top);
  return { top, addon: K.root, kit: K, labelAt: { taps: [0.075, 0.405, zp + 0.07], breaker: [-0.202, 0.392, zp + 0.11], ct: [-0.075, CTY - 0.05, zp + 0.1], antenna: [tip[0], tip[1] + 0.05, tip[2]] } };
}

// 主机控制面板显示屏的画面
export function screenDraw(lines) {
  return (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0e2f4d"); g.addColorStop(1, "#0a2238");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = "#1f5d8f"; c.fillRect(0, 0, W, H * 0.2);
    c.fillStyle = "#e8f3ff"; c.font = `bold ${H * 0.12}px ${FONT}`; c.textBaseline = "middle"; c.fillText(lines[0], W * 0.05, H * 0.1);
    lines.slice(1).forEach(([k, v, col], i) => {
      const y = H * (0.34 + i * 0.2);
      c.fillStyle = "#9fc3e6"; c.font = `${H * 0.11}px ${FONT}`; c.textAlign = "left"; c.fillText(k, W * 0.06, y);
      c.fillStyle = col ?? "#ffffff"; c.font = `bold ${H * 0.13}px ${FONT}`; c.textAlign = "right"; c.fillText(v, W * 0.94, y);
    });
    c.textAlign = "left";
  };
}
