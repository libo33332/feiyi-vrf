// 配电室电表柜、屋面电表箱的柜内。电表柜分两种情况（11-04 用户）：
//   ① 原本就有电表（meterPanel）：柜子原有进线铜排、每路断路器、电表（连同它的电压线、互感器），我们只加装 FQ31：
//      电表之间 485 手拉手接到 FQ31 下行口，FQ31 转 4G，柜顶装天线；FQ31 的 24V 电源装在同一根导轨上。
//   ② 原来没有电表（e90Panel）：我们加装 E90A（经保险从铜排取三相电压）+ 每路一台 E90B（每根相线卡一只开口互感器），
//      E90A 的电压信号、24V 串给 E90B（E90A → B1 → B2 → B3），E90B 算出每路用电，各自 4G 上云。
// 加装的东西都放在 Kit 里（导轨、电源、线、天线、互感器……），演示里一样样装上；电表、断路器这些原有的不动。
// 坐标是柜子局部坐标（米）：x 朝右、y 朝上（柜底 0）、z 朝柜门，zp 是安装板正面。
import * as THREE from "three";
import { Parts, Kit, decal, FONT } from "./parts.js";
import { antenna, duct, rail, e90aPortsAt, e90bPortsAt } from "./chiller-panels.js";
import { psu24 } from "./pressure-kit.js";

const PLATE = "#e6e9eb", BAR_COL = ["#e8c22a", "#2fa14a", "#c8302b"], NB = "#5b9bd5", COPPER = "#c9824a";
const CABLE = "#2b2f33"; // 485 通讯线，和图例「通讯线」同色
const PITCH = 0.19; // 电表间距（waitanyuan-parts.js 的 meterRow）
const PHX = [-0.028, 0, 0.028]; // 一路三根相线的 x 偏移

// 原有的进线铜排 + 每路一只断路器（落地柜）。三相 A B C（nBar 再加一根 N 排）；phases：断路器下口画成三根相线（要一根根卡互感器）
// 返回 { by, barY, nY, lowDuct }
function feeders(P, g, { w, zp, xs, dY, names, nBar = false, phases = false }) {
  const by = dY - 0.42, top = by + 0.08, barY = [by + 0.2, by + 0.23, by + 0.26], nY = by + 0.29;
  const bars = nBar ? [...barY, nY] : barY;
  bars.forEach((y, k) => {
    P.block([xs[0] - 0.08, y - 0.007, zp + 0.05], [xs.at(-1) + 0.1, y + 0.007, zp + 0.056], COPPER, "metal");
    P.block([xs[0] - 0.07, y - 0.008, zp + 0.049], [xs.at(-1) + 0.08, y + 0.008, zp + 0.057], k < 3 ? BAR_COL[k] : NB);
  });
  for (const x of [xs[0] - 0.075, xs.at(-1) + 0.095]) P.cyl([x, (barY[0] + bars.at(-1)) / 2, zp + 0.025], 0.006, 0.05, "#8a2b22", { axis: "z", seg: 10 });
  const lowDuct = by - 0.24;
  duct(P, [-w / 2 + 0.05, lowDuct - 0.016], [w / 2 - 0.045, lowDuct + 0.016], zp, 0.032);
  xs.forEach((x, i) => {
    P.block([x - 0.05, by - 0.08, zp], [x + 0.05, top, zp + 0.09], "#3d4247");
    P.block([x - 0.042, by - 0.03, zp + 0.09], [x + 0.042, by + 0.03, zp + 0.098], "#545a60");
    P.box([x, by, zp + 0.105], [0.016, 0.026, 0.016], "#1d1f22");
    barY.forEach((y, k) => P.block([x - 0.03 + k * 0.03 - 0.004, top, zp + 0.04], [x - 0.03 + k * 0.03 + 0.004, y + 0.006, zp + 0.046], COPPER, "metal"));
    decal(g, 0.07, 0.016, [x, by + 0.048, zp + 0.0985], (c, W, H) => {
      c.fillStyle = "#e9ebec"; c.font = `bold ${H * 0.7}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(names[i], W / 2, H / 2 + 1);
    }, { px: 192 });
    if (phases) {
      // 断路器下口三根相线（黄、绿、红套管）往下出柜，去水泵（开口互感器要卡在单根相线上，卡在多芯电缆上测不出来）
      PHX.forEach((dx, k) => {
        P.tube([[x + dx, by - 0.08, zp + 0.06], [x + dx, 0.0, zp + 0.06]], 0.0075, "#1b1d20");
        P.cyl([x + dx, by - 0.1, zp + 0.06], 0.0082, 0.012, BAR_COL[k], { seg: 14 });
      });
    } else P.tube([[x, by - 0.08, zp + 0.06], [x, 0.0, zp + 0.06]], 0.011, "#1b1d20");
  });
  return { by, barY, nY, lowDuct };
}

// ---------- ① 原本就有电表：加装 FQ31 ----------
// opts：count 电表块数、names 每块表的回路名、my 电表中心高度、mx 电表排中心 x、fqX FQ31 的 x、breakers 是否画断路器 / 出线（落地柜）
//   probes：另外接进来的传感器根数（屋面箱：4 支集水盘投入式温度），左下一排端子；fans：屋面箱原有的风机断路器只数
// 返回 { meterAt, fqAt, fqScale, chain（485 手拉手线，从 FQ31 那头起）, tip（天线头）, labelAt, probeIn, addon, kit }
export function meterPanel(g, { w, h, d, zp }, { count, names, my, mx, fqX, fqScale = 1.4, breakers = true, probes = 0, fans = 0 }) {
  const P = new Parts(), K = new Kit(g);
  P.block([-w / 2 + 0.025, 0.02, zp - 0.003], [w / 2 - 0.025, h - 0.022, zp], PLATE);
  const xs = Array.from({ length: count }, (_, i) => mx + (i - (count - 1) / 2) * PITCH);
  const yb = my - 0.11, dY = yb - 0.1, xr = w / 2 - 0.06;
  duct(P, [-w / 2 + 0.05, dY - 0.016], [w / 2 - 0.045, dY + 0.016], zp, 0.032);
  // 原有：回路名、电表的电压线（黄绿红）和互感器线（灰）从线槽上来接表底端子
  // 回路名贴在表的上方。11-14 电表换成产品库的导轨表（比原来的挂墙表矮，表底还在 yb、表顶到 yb + 0.122），名牌跟着往下挪到表顶上面一点
  xs.forEach((x, i) => decal(g, 0.14, 0.022, [x, yb + 0.145, zp + 0.0005], (c, W, H) => {
    c.fillStyle = "#f9fafa"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#2a3036"; c.font = `bold ${H * 0.62}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(names[i], W / 2, H / 2 + 1);
  }, { px: 256 }));
  xs.forEach((x) => {
    [-0.04, -0.03, -0.02].forEach((dx, k) => P.tube([[x + dx, dY + 0.016, zp + 0.02], [x + dx, yb - 0.004, zp + 0.03]], 0.0013, BAR_COL[k]));
    [0.015, 0.025].forEach((dx) => P.tube([[x + dx, dY + 0.016, zp + 0.02], [x + dx, yb - 0.004, zp + 0.03]], 0.0013, "#8a9197"));
  });
  // ---- 加装：导轨 + 24V 电源（FQ31 装在同一根导轨上，FQ31 本身由 main.js 放）----
  const fqY = yb + 0.01, psuX = fqX - 0.085;
  let psuH = 0.108;
  K.part((A, gg) => {
    rail(A, [psuX - 0.05, fqX + 0.03], fqY + 0.06, zp);
    const psu = psu24(1.2);
    psu.g.position.set(psuX, fqY, zp + 0.008);
    gg.add(psu.g);
    psu.ok(1);
    psuH = psu.H;
  }, { phase: "rail", from: [0, 0, 0.1] });
  const fqTop = fqY + 0.09 * fqScale;
  // 电源进线（从线槽上来）、24V（电源上口 → FQ31 顶上电源端子，红、黑）
  [-0.01, 0.01].forEach((dx) => K.wire([[psuX + dx, dY + 0.016, zp + 0.02], [psuX + dx, fqY - 0.002, zp + 0.035]], 0.0012, "#1d1f22", { phase: "pwr" }));
  [[-0.008, "#c8302b"], [0.008, "#1d1f22"]].forEach(([dx, col], i) => K.wire([[psuX + dx, fqY + psuH, zp + 0.045], [psuX + dx, fqTop + 0.02 + i * 0.006, zp + 0.045], [fqX + dx * 0.4, fqTop + 0.02 + i * 0.006, zp + 0.03], [fqX + dx * 0.4, fqTop, zp + 0.008 + 0.02 * fqScale]], 0.0012, col, { phase: "pwr", bend: 0.006 }));
  // 485 手拉手：FQ31 下行口 → 最近的一块表 → …… → 最远的一块（演示里线从 FQ31 这头往表那头长）
  const ty = yb - 0.004, low = dY + 0.03, zc = zp + 0.042;
  const pts = [];
  xs.forEach((x, i) => {
    if (i) pts.push([x - 0.055, low, zc], [x - 0.055, ty, zp + 0.03], [x + 0.055, ty, zp + 0.03]);
    else pts.push([x + 0.055, ty, zp + 0.03]);
    pts.push([x + 0.055, low, zc]);
  });
  const fqPort = [fqX, fqY + 0.013 * fqScale, zp + 0.008 + 0.047 * fqScale];
  pts.push([fqX, low, zc], [fqX, fqPort[1], fqPort[2]]);
  const chain = K.wire(pts.reverse(), 0.0024, CABLE, { phase: "w485", bend: 0.008 });
  // 4G 天线：FQ31 顶上 → 右边贴柜壁上去 → 柜顶穿线孔 → 柜顶吸盘天线
  const ant = [fqX, h + 0.02, -d / 2 + Math.min(0.12, d * 0.4)];
  const zr = zp + 0.06;
  let tipAt;
  K.part((A) => {
    A.cyl([xr + 0.03, h + 0.022, zr - 0.01], 0.006, 0.008, "#2b2f33");
    tipAt = antenna(A, ant);
  }, { phase: "ant", from: [0, 0.16, 0] });
  K.wire([[fqX + 0.006, fqTop, zp + 0.008 + 0.05 * fqScale], [fqX + 0.006, fqTop + 0.05, zr], [xr + 0.03, fqTop + 0.05, zr], [xr + 0.03, h - 0.03, zr], [xr + 0.03, h + 0.022, zr - 0.01], [xr + 0.03, h + 0.0215, ant[2]], [ant[0] + 0.02, h + 0.0215, ant[2]]], 0.0018, "#16181a", { phase: "antw", bend: 0.01 });
  const labelAt = { fq: [fqX, fqTop + 0.09, zp + 0.1], ct: null };
  if (breakers) {
    // 原有：进线铜排、每路断路器、出线电缆；出线上的互感器是原有电表用的（灰线进下面线槽）
    const { lowDuct, barY } = feeders(P, g, { w, zp, xs, dY, names });
    duct(P, [xr - 0.016, lowDuct + 0.016], [xr + 0.016, dY - 0.016], zp, 0.032);
    xs.forEach((x) => {
      const cy = lowDuct - 0.09;
      P.block([x - 0.024, cy - 0.016, zp + 0.035], [x + 0.024, cy + 0.016, zp + 0.085], "#1f2124");
      P.box([x, cy, zp + 0.086], [0.03, 0.008, 0.002], "#e8c22a");
      P.tube([[x + 0.024, cy, zp + 0.06], [x + 0.04, cy, zp + 0.06], [x + 0.04, lowDuct - 0.016, zp + 0.03]], 0.0013, "#8a9197", { bend: 0.006 });
    });
    barY.forEach((y, k) => P.tube([[xs.at(-1) + 0.1, y, zp + 0.053], [xr - 0.016, y, zp + 0.03]], 0.0014, BAR_COL[k], { bend: 0.006 }));
    labelAt.ct = [xs[0], lowDuct - 0.13, zp + 0.11];
  }
  const probeIn = [];
  if (probes) {
    // 端子排（塔水温 1～n）：随 FQ31 一起装；探头电缆从箱底格兰头进来接上排（这几根算「集水盘温度」那一步装），下排一根 485 线进线槽去 FQ31
    const tx0 = -w / 2 + 0.07, ty2 = dY - 0.11, pitch = 0.016;
    K.part((A, gg) => {
      A.block([tx0 - 0.008, ty2 - 0.022, zp], [tx0 + probes * pitch + 0.004, ty2 + 0.022, zp + 0.03], "#cfc8b6");
      for (let i = 0; i < probes; i++) {
        const x = tx0 + i * pitch + 0.004;
        for (const yy of [ty2 - 0.014, ty2 + 0.014]) A.cyl([x, yy, zp + 0.0305], 0.0022, 0.001, "#8d949a", { axis: "z", seg: 8, kind: "metal" });
        A.cyl([x, 0.01, zp + 0.03], 0.0055, 0.02, "#2b2f33", { seg: 10 });
      }
      decal(gg, probes * pitch + 0.03, 0.016, [tx0 + probes * pitch * 0.5 - 0.004, ty2 + 0.034, zp + 0.0005], (c, W, H) => {
        c.fillStyle = "#2a3036"; c.font = `bold ${H * 0.66}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("塔水温 1～4", W / 2, H / 2 + 1);
      }, { px: 192 });
    }, { phase: "probe", from: [0, 0, 0.08] });
    for (let i = 0; i < probes; i++) {
      const x = tx0 + i * pitch + 0.004;
      K.wire([[x, 0.0, zp + 0.03], [x, ty2 - 0.022, zp + 0.03]], 0.0024, "#1b1d20", { phase: "probew", site: "basin" });
      probeIn.push([x, 0, zp + 0.03]);
    }
    K.wire([[tx0 + probes * pitch * 0.5, ty2 + 0.022, zp + 0.02], [tx0 + probes * pitch * 0.5, dY - 0.016, zp + 0.02]], 0.0022, CABLE, { phase: "w485" });
  }
  if (fans) {
    // 原有：风机断路器一排（导轨小型断路器），上口接进线，下口出线去各台冷却塔风机
    const fx0 = 0.03, fy = 0.17, fp = 0.04;
    rail(P, [fx0 - 0.03, fx0 + (fans - 1) * fp + 0.03], fy + 0.04, zp);
    for (let i = 0; i < fans; i++) {
      const x = fx0 + i * fp;
      P.block([x - 0.017, fy, zp + 0.008], [x + 0.017, fy + 0.08, zp + 0.06], "#eef0f1");
      P.block([x - 0.013, fy + 0.03, zp + 0.06], [x + 0.013, fy + 0.055, zp + 0.066], "#e3e6e8");
      P.box([x, fy + 0.046, zp + 0.071], [0.008, 0.014, 0.01], "#1d1f22");
      P.tube([[x, fy, zp + 0.035], [x, 0.0, zp + 0.035]], 0.004, "#1b1d20");
      P.tube([[x, fy + 0.08, zp + 0.035], [x, dY - 0.016, zp + 0.02]], 0.0022, "#1b1d20");
    }
    decal(g, 0.16, 0.014, [fx0 + (fans - 1) * fp / 2, fy + 0.095, zp + 0.0005], (c, W, H) => {
      c.fillStyle = "#2a3036"; c.font = `bold ${H * 0.66}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("冷却塔风机 1#～4#", W / 2, H / 2 + 1);
    }, { px: 256 });
  }
  P.build(g);
  const tip = new THREE.Object3D();
  tip.position.set(...tipAt);
  K.root.add(tip);
  return { meterAt: [mx, my], fqAt: [fqX, fqY], fqScale, chain: chain.path, tip, labelAt, probeIn, addon: K.root, kit: K };
}

// ---------- ② 原来没有电表：加装 E90A + E90B ----------
// 原有：A B C 三根铜排 + N 排、每台水泵一只断路器，断路器下口三根相线往下出柜。
// 加装：
//   每根相线卡一只开口互感器（3 路 × 3 相 = 9 只），二次线进下面线槽 → 右边竖线槽 → 上面线槽 → 各自那台 E90B 底下的 CT-A / B / C；
//   铜排右头四根取样线 → 右边竖线槽 → 柜子上部出来 → 四只保险 / 零线端子（装在 E90A 正上方）→ E90A 顶上电压输入 A B C N；
//   E90A 底下电压信号输出 → 线槽 → 每台 E90B 电压输入；E90A 24V 输出 → 线槽 → B1 供电输入，B1 → B2 → B3 用两芯线串过去；
//   每台 E90B 顶上一根天线线直上柜顶，一台一根吸盘天线。E90A、E90B 本身由 main.js 放（位置见返回的 aAt / bAt）。
// 返回 { aAt, bAt: [...], k, tips: [Object3D...], labelAt, addon, kit }
export function e90Panel(g, { w, h, d, zp }, { names, k = 1.4 }) {
  const P = new Parts(), K = new Kit(g);
  P.block([-w / 2 + 0.025, 0.02, zp - 0.003], [w / 2 - 0.025, h - 0.022, zp], PLATE);
  const xs = [-0.31, -0.12, 0.07]; // 三路，E90B 正好对着各自那路断路器
  const dY = 1.24, xr = w / 2 - 0.06, y0 = 1.3; // 上面线槽、右边竖线槽、模块底
  duct(P, [-w / 2 + 0.05, dY - 0.016], [w / 2 - 0.045, dY + 0.016], zp, 0.032);
  const { barY, nY, lowDuct } = feeders(P, g, { w, zp, xs, dY, names, nBar: true, phases: true });
  duct(P, [xr - 0.016, lowDuct + 0.016], [xr + 0.016, dY - 0.016], zp, 0.032);
  duct(P, [xr - 0.016, dY + 0.016], [xr + 0.016, 1.72], zp, 0.032);
  const aX = 0.26, aAt = [aX, y0], bAt = xs.map((x) => [x, y0]);
  const PA = e90aPortsAt(aX, y0, k, zp), PB = xs.map((x) => e90bPortsAt(x, y0, k, zp));
  // 模块导轨
  K.part((A) => rail(A, [-0.42, 0.36], y0 + 0.055 * k, zp), { phase: "rail", from: [0, 0, 0.1] });
  // 互感器 × 9（每根相线一只），二次线往上进下面的线槽
  const CTY = lowDuct - 0.11;
  xs.forEach((x) => PHX.forEach((dx, kk) => {
    const cx = x + dx;
    K.part((A) => {
      A.block([cx - 0.011, CTY - 0.016, zp + 0.044], [cx + 0.011, CTY + 0.016, zp + 0.078], "#1f2124");
      A.block([cx - 0.008, CTY - 0.005, zp + 0.078], [cx + 0.008, CTY + 0.005, zp + 0.0792], BAR_COL[kk]);
    }, { phase: "ct", from: [0, 0, 0.14] });
    K.wire([[cx + 0.009, CTY + 0.016, zp + 0.06], [cx + 0.009, lowDuct - 0.03, zp + 0.06], [cx + 0.009, lowDuct - 0.012, zp + 0.02]], 0.0013, "#8a9197", { phase: "ctw", bend: 0.008 });
  }));
  // E90B 底下 CT 插座 ← 上面线槽（短短一截，从插座往下插进槽）
  PB.forEach((pb) => pb.ct.forEach((p) => K.wire([p, [p[0], dY + 0.03, p[2]], [p[0], dY + 0.004, zp + 0.016]], 0.0016, "#8a9197", { phase: "ctp", bend: 0.006 })));
  // 电压取样：保险 / 零线端子在 E90A 正上方
  const FX = [0, 1, 2, 3].map((i) => aX + (i - 1.5) * 0.019), FB = 1.52, FT = 1.6;
  K.part((A, gg) => {
    rail(A, [FX[0] - 0.016, FX[3] + 0.016], (FT + FB) / 2, zp);
    FX.forEach((x, i) => {
      if (i < 3) {
        A.block([x - 0.0085, FB, zp + 0.008], [x + 0.0085, FT, zp + 0.05], "#eef0f1");
        A.cyl([x, (FT + FB) / 2, zp + 0.054], 0.0055, 0.01, "#8d949a", { axis: "z", seg: 12 });
      } else A.block([x - 0.006, FB + 0.01, zp + 0.008], [x + 0.006, FT - 0.01, zp + 0.045], "#2f6fd8");
    });
    decal(gg, 0.08, 0.012, [aX, FT + 0.012, zp + 0.0005], (c, W, H) => {
      c.fillStyle = "#2a3036"; c.font = `bold ${H * 0.62}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("FU1  FU2  FU3   N", W / 2, H / 2 + 1);
    }, { px: 256 });
  }, { phase: "fuse", from: [0, 0, 0.1] });
  // 取样线：铜排右头（A 最低、N 最高）→ 往右进竖线槽 → 槽里上去 → 上部出来往左（A 在最上面、走得最远）→ 落到保险顶
  const BARS = [...barY, nY], barEnd = xs.at(-1) + 0.1, PHC = [...BAR_COL, NB];
  BARS.forEach((y, i) => {
    const yt = 1.69 - i * 0.01;
    K.wire([[barEnd, y, zp + 0.053], [xr - 0.02, y, zp + 0.053], [xr, y, zp + 0.02], [xr, yt, zp + 0.02], [xr - 0.02, yt, zp + 0.04], [FX[i], yt, zp + 0.04], [FX[i], FT, zp + 0.035]], 0.0016, PHC[i], { phase: "tap", bend: 0.008 });
  });
  // 保险下口 → E90A 顶上 A B C N（直下一段再收拢）
  FX.forEach((x, i) => {
    const [ex, ey, ez] = PA.inputs[i];
    K.wire([[x, FB, zp + 0.035], [x, FB - 0.02, zp + 0.035], [ex, ey + 0.03, ez], [ex, ey + 0.001, ez]], 0.0016, PHC[i], { phase: "vin", bend: 0.006 });
  });
  // E90A ↔ E90B：电压信号、24V 进线槽；B1 的 24V 从线槽左头上来；B1 → B2 → B3 两芯线串过去
  const intoDuct = (p, col) => K.wire([p, [p[0], dY + 0.03, p[2]], [p[0], dY + 0.004, zp + 0.016]], 0.0016, col, { phase: "link", bend: 0.006 });
  PA.sig.forEach((p, i) => intoDuct(p, PHC[i]));
  PA.v24.forEach((p, i) => intoDuct(p, i ? "#1d1f22" : "#c8302b"));
  PB.forEach((pb) => pb.uin.forEach((p, i) => intoDuct(p, PHC[i])));
  const mid = (a, b) => [(a[0] + b[0]) / 2, a[1], a[2]];
  const b1 = mid(...PB[0].v24);
  K.wire([[-0.4, dY + 0.004, zp + 0.016], [-0.4, dY + 0.03, zp + 0.03], [-0.4, b1[1] + 0.03, zp + 0.03], [b1[0], b1[1] + 0.03, b1[2]], [b1[0], b1[1] + 0.001, b1[2]]], 0.0022, "#3a3f44", { phase: "link", bend: 0.008 });
  for (let i = 0; i < 2; i++) {
    const o = mid(...PB[i].v24out), n = mid(...PB[i + 1].v24);
    K.wire([[o[0], o[1] + 0.001, o[2]], [o[0], o[1] + 0.028, o[2]], [n[0], n[1] + 0.028, n[2]], [n[0], n[1] + 0.001, n[2]]], 0.0022, "#3a3f44", { phase: "link", bend: 0.01 });
  }
  // 天线：每台 E90B 一根，天线线直上柜顶
  const zr = zp + 0.05, tips = [];
  PB.forEach((pb) => {
    const [sx, sy, sz] = pb.sma, ant = [sx + 0.045, h + 0.02, -0.12];
    let tip;
    K.part((A) => {
      A.cyl([sx, h + 0.022, zr - 0.01], 0.006, 0.008, "#2b2f33");
      tip = antenna(A, ant, { length: 0.11 });
    }, { phase: "ant", from: [0, 0.16, 0] });
    K.wire([[sx, sy, sz], [sx, sy + 0.012, sz], [sx, sy + 0.03, zr], [sx, h - 0.03, zr], [sx, h + 0.022, zr - 0.01], [sx, h + 0.0215, ant[2]], [ant[0] - 0.012, h + 0.0215, ant[2]]], 0.0018, "#16181a", { phase: "antw", bend: 0.01 });
    const o = new THREE.Object3D();
    o.position.set(...tip);
    K.root.add(o);
    tips.push(o);
  });
  P.build(g);
  return { aAt, bAt, k, tips, addon: K.root, kit: K, labelAt: { ct: [xs[1], CTY - 0.06, zp + 0.11], taps: [aX, FT + 0.07, zp + 0.07], e90b: [xs[1], y0 + 0.17, zp + 0.12] } };
}

// FQ31 正面三只灯（运行、上行、下行）在产品自己坐标里的位置（毫米 → 米，按 fqNarrow 的窗口布局算）
export const fq31Leds = (k) => [0, 1, 2].map((i) => [-0.0018 * k, (56.05 - 6.2 * i) * 0.001 * k, 0.0642 * k + 0.0004]);
