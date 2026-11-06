// 测温、测流量的第三方件（不是飞奕产品，按常见外形画的示意，尺寸放大了一点便于看清）：
//   投入式温度传感器：不锈钢圆柱探头 + 电缆，直接沉在冷却塔集水盘的水里，测塔出水温度（集水盘水温 ≈ 塔出水温度，和湿球温度一减就是逼近度）；
//   贴片式（捆扎式）温度传感器：不锈钢卡箍把测温片压在管子外壁（侧面），涂导热膏、外面再包保温（这里没画保温，免得把传感器盖住），不开孔、不停水；
//   LoRa 无线温度节点：白色小盒 + 天线，电池供电，接贴片传感器，把读数无线发给诊断箱；
//   外夹式超声波探头：一对灰色探头用卡带夹在管子外壁（V 法：同一侧、沿管子错开一段），表头按两只探头之间超声波顺流、逆流的时间差算流速；
//   热量表表头：壁挂表头（液晶 + 键盘），接两只超声波探头和一对温度探头（供水、回水各一支），按「流量 × 供回水温差」算冷量，LoRa 发给诊断箱。
import * as THREE from "three";
import { Parts, decal, led, FONT } from "./parts.js";

const SS = "#d3d8dc", DARK = "#1b1d20", PROBE = "#7d868d";

// 投入式温度传感器：原点在探头顶（电缆接出点），探头朝下
export function immersionProbe(k = 1.4) {
  const g = new THREE.Group(), P = new Parts();
  const r = 0.0125 * k, L = 0.15 * k;
  P.cyl([0, -0.012 * k, 0], 0.011 * k, 0.024 * k, SS, { seg: 6, kind: "metal" });
  P.cyl([0, -0.03 * k, 0], r * 1.08, 0.012 * k, "#2b2f33", { seg: 16 });
  P.cyl([0, -0.036 * k - L / 2, 0], r, L, PROBE, { seg: 24, kind: "metal" });
  P.cyl([0, -0.036 * k - L - 0.004 * k, 0], r * 0.92, 0.008 * k, "#9aa1a6", { seg: 24, kind: "metal" });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    P.cyl([Math.cos(a) * r * 0.98, -0.036 * k - L + 0.01 * k, Math.sin(a) * r * 0.98], 0.0028 * k, 0.003, "#2b2f33", { axis: "x", seg: 10 });
  }
  P.build(g, { shadow: true });
  return { g, bottom: -0.036 * k - L - 0.008 * k };
}

// 贴片式温度传感器：原点在管子中心，管子沿 x；测温片贴在 +z 一侧（侧面），电缆从下面引出。返回 { g, out（电缆出口，局部） }
export function strapSensor(R) {
  const g = new THREE.Group(), P = new Parts();
  for (const dx of [-0.022, 0.022]) P.torus([dx, 0, 0], R + 0.0025, 0.0028, SS, { axis: "x", kind: "metal", seg: 40 });
  P.block([-0.03, -0.014, R - 0.002], [0.03, 0.014, R + 0.012], "#e9ecee");
  P.block([-0.018, -0.008, R + 0.012], [0.018, 0.008, R + 0.016], "#c8302b");
  P.cyl([0, -0.02, R + 0.006], 0.0045, 0.012, DARK, { seg: 10 });
  P.build(g, { shadow: true });
  return { g, out: [0, -0.026, R + 0.006] };
}

// LoRa 无线温度节点：原点在盒子背面中心，正面朝 +z，天线朝上；返回 { g, tip, port（底部接线口） }
export function wirelessNode() {
  const g = new THREE.Group(), P = new Parts();
  const W = 0.078, H = 0.078, D = 0.03;
  P.block([-W / 2, -H / 2, 0], [W / 2, H / 2, D], "#f2f4f5");
  P.block([-W / 2 + 0.004, -H / 2 + 0.004, D], [W / 2 - 0.004, H / 2 - 0.004, D + 0.002], "#fafbfb");
  P.cyl([W * 0.3, H / 2 + 0.006, D * 0.5], 0.0055, 0.012, "#2b2f33", { seg: 12 });
  P.cyl([W * 0.3, H / 2 + 0.012 + 0.045, D * 0.5], 0.006, 0.09, DARK, { r2: 0.0045, seg: 12, kind: "gloss" });
  P.cyl([0, -H / 2 - 0.007, D * 0.5], 0.0055, 0.014, "#c9cdd0", { seg: 12, kind: "metal" });
  P.build(g, { shadow: true });
  decal(g, W * 0.78, H * 0.42, [0, 0.004, D + 0.0024], (c, w, h) => {
    c.fillStyle = "#2a7fd6"; c.font = `bold ${h * 0.46}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("T node", w / 2, h * 0.36);
    c.fillStyle = "#6b7378"; c.font = `${h * 0.26}px ${FONT}`; c.fillText("LoRa 无线温度", w / 2, h * 0.8);
  }, { px: 256 });
  return { g, tip: [W * 0.3, H / 2 + 0.104, D * 0.5], port: [0, -H / 2 - 0.014, D * 0.5] };
}

// 外夹式超声波探头（一只）：原点在管子中心，管子沿 x，探头贴在 +z 一侧，卡带绕管一圈；电缆从探头背上的格兰头朝下引出。返回 { g, out }
export function clampTransducer(R) {
  const g = new THREE.Group(), P = new Parts();
  P.torus([0, 0, 0], R + 0.003, 0.004, "#3a3f44", { axis: "x", kind: "matte", seg: 40 });
  P.block([-0.04, -0.024, R + 0.001], [0.04, 0.024, R + 0.036], "#8d959b");
  P.block([-0.036, -0.02, R + 0.036], [0.036, 0.02, R + 0.04], "#9da5ab");
  P.cyl([0.024, -0.03, R + 0.02], 0.0075, 0.014, "#2b2f33", { seg: 12 });
  P.build(g, { shadow: true });
  decal(g, 0.06, 0.03, [-0.006, 0, R + 0.0404], (c, w, h) => {
    c.fillStyle = "#3a3f44"; c.font = `bold ${h * 0.3}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText("超声波传感器", w / 2, h * 0.34); c.font = `${h * 0.24}px ${FONT}`; c.fillText("DN200 · 外夹", w / 2, h * 0.72);
  }, { px: 192 });
  return { g, out: [0.024, -0.038, R + 0.02] };
}

// 热量表表头（壁挂 / 立杆装）：原点在底面中心、背面，正面朝 +z。返回 { g, tip（LoRa 天线头）, ports（底部 4 个格兰头：探头 A、探头 B、供水温度、回水温度） , screen(text) }
export function heatMeterHead(lines) {
  const g = new THREE.Group(), P = new Parts();
  const W = 0.22, H = 0.26, D = 0.09;
  P.block([-W / 2, 0, 0], [W / 2, H, D], "#a9c3d9");
  P.block([-W / 2 + 0.012, 0.03, D], [W / 2 - 0.012, H - 0.012, D + 0.004], "#f4f6f8");
  for (const [sx, sy] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) P.cyl([sx * (W / 2 - 0.012), sy ? H - 0.012 : 0.03, D + 0.005], 0.006, 0.004, "#7a8288", { axis: "z", seg: 12, kind: "metal" });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) P.cyl([-0.051 + c * 0.034, 0.142 - r * 0.026, D + 0.006], 0.0095, 0.004, r === 3 || c === 3 ? "#2b2f33" : DARK, { axis: "z", seg: 16 });
  const ports = [-0.072, -0.024, 0.024, 0.072].map((x) => {
    P.cyl([x, -0.008, D * 0.5], 0.0085, 0.016, "#e9ecee", { seg: 12 });
    return [x, -0.016, D * 0.5];
  });
  // LoRa 天线：右上角
  P.cyl([W / 2 - 0.03, H + 0.008, D * 0.5], 0.006, 0.016, "#2b2f33", { seg: 12 });
  P.cyl([W / 2 - 0.03, H + 0.016 + 0.05, D * 0.5], 0.0065, 0.1, DARK, { r2: 0.0045, seg: 12, kind: "gloss" });
  P.build(g, { shadow: true });
  const screen = decal(g, 0.17, 0.05, [0, 0.205, D + 0.0045], drawScreen(lines), { px: 512, glow: true });
  decal(g, 0.16, 0.012, [0, 0.172, D + 0.0045], (c, w, h) => {
    c.fillStyle = "#2a3036"; c.font = `bold ${h * 0.8}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ULTRASONIC HEAT METER", w / 2, h / 2 + 1);
  }, { px: 512 });
  const ok = led(g, [W / 2 - 0.022, 0.172, D + 0.0046], "#52f07a", { round: true, size: [0.005] });
  return { g, tip: [W / 2 - 0.03, H + 0.118, D * 0.5], ports, ok, screen };
}
// 换表头屏幕上的字（自检时显示信号强度，测好了显示冷量、流量）
export function setScreen(mesh, lines) {
  const map = mesh.material.map, c = map.image;
  drawScreen(lines)(c.getContext("2d"), c.width, c.height);
  map.needsUpdate = true;
}
function drawScreen(lines) {
  return (c, w, h) => {
    c.fillStyle = "#b6dc5a"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#1f2a12"; c.font = `bold ${h * 0.34}px monospace`; c.textBaseline = "middle";
    lines.forEach((t, i) => c.fillText(t, w * 0.05, h * (0.3 + i * 0.42)));
  };
}

// 投入式温度传感器的整套安装：探头挂在电缆上沉到水里，外面套一根开槽护管（防水流把探头冲来冲去，这里画成笼子，好看见里面的探头），
// 护管顶上用支架固定在集水盘壁上；探头电缆从水里上来，进水面以上的防水接线盒（底部格兰头进线），接线盒侧面格兰头引出信号线。
// 原点：护管底部中心；height 护管高（顶部要高出水面）；wall 盘壁相对护管的 z（负数，支架往 -z 伸）。返回 { g, out（信号线出口）, probeTop, jbox }
export function immersionMount({ height, wall, k = 0.85 }) {
  const g = new THREE.Group(), P = new Parts();
  const r = 0.03;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    P.cyl([Math.cos(a) * r, height / 2, Math.sin(a) * r], 0.0018, height, SS, { seg: 8, kind: "metal" });
  }
  for (let y = 0.004; y <= height + 1e-6; y += 0.075) P.torus([0, y, 0], r, 0.0018, SS, { axis: "y", kind: "metal", seg: 20 });
  // 支架：护管顶部一根扁钢伸到盘壁，墙上一块底板两颗膨胀螺栓
  const yb = height - 0.015;
  P.block([-0.007, yb - 0.012, wall], [0.007, yb + 0.012, -r], SS, "metal");
  P.block([-0.035, yb - 0.035, wall - 0.006], [0.035, yb + 0.035, wall], SS, "metal");
  for (const dx of [-0.022, 0.022]) P.cyl([dx, yb, wall + 0.002], 0.0045, 0.006, "#9aa1a6", { axis: "z", seg: 10, kind: "metal" });
  // 接线盒（水面以上）：灰色防水盒、上盖四颗螺钉，底部格兰头进探头电缆，侧面格兰头出信号线
  const jb = height + 0.004, jh = 0.07;
  P.block([-0.042, jb, -0.032], [0.042, jb + jh, 0.032], "#8d969c");
  P.block([-0.038, jb + 0.004, 0.032], [0.038, jb + jh - 0.004, 0.036], "#a3abb1");
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.cyl([sx * 0.032, jb + jh / 2 + sy * 0.027, 0.0365], 0.0032, 0.002, "#6d757b", { axis: "z", seg: 8, kind: "metal" });
  P.cyl([0, jb - 0.007, 0], 0.0075, 0.014, "#2b2f33", { seg: 12 });
  P.cyl([0.049, jb + jh / 2, 0], 0.0075, 0.014, "#2b2f33", { axis: "x", seg: 12 });
  // 探头挂在护管里，离盘底 1 厘米；电缆从探头顶上到接线盒底
  const pr = immersionProbe(k);
  const probeTop = 0.01 - pr.bottom;
  pr.g.position.set(0, probeTop, 0);
  g.add(pr.g);
  P.tube([[0, probeTop, 0], [0, jb - 0.014, 0]], 0.0035, DARK);
  P.build(g, { shadow: true });
  decal(g, 0.06, 0.02, [0, jb + jh / 2, 0.0366], (c, w, h) => {
    c.fillStyle = "#2a3036"; c.font = `bold ${h * 0.62}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("接线盒", w / 2, h / 2 + 1);
  }, { px: 128 });
  return { g, out: [0.056, jb + jh / 2, 0], probeTop, jbox: [0, jb + jh / 2, 0] };
}
