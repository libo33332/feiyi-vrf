// 冷冻泵进出水压力：原来的传统压力表拧下，换上无线压力传感器（LoRa 433 MHz，电池供电、不用布线，M20×1.5 螺纹和传统表同一个接口）；
// 便携式能效诊断箱收这些无线读数，汇总后 4G 上云。都不是飞奕产品库里的型号，按常见外形画的示意：
//   传统压力表：钢壳、白表盘（0～1.6 MPa）、铜接头，下面是取压短管、表阀（红色手轮）、盘管（照用户给的现场照片）；
//   无线压力传感器：蓝色防爆圆壳、前盖「断电后开盖 / Ex」、右边黑色锥形 433M 天线、左边堵头、不锈钢接头（照用户给的产品图）；
//   诊断箱：黑色加固防护箱（立着放，前门向左开，顶上提手、4G 天线 1 根、LoRa 天线 2 根），箱里按用户的草图分两排：
//   上排 FQ11、24V 电源、FQ31、LoRa 接收器，下排 FQ31 × 3、LoRa 接收器（FQ11、FQ31 用产品库模型，由 main.js 装）。
import * as THREE from "three";
import { Parts, Kit, led, decal, FONT } from "./parts.js";
import { duct, rail } from "./chiller-panels.js";

const STEEL = "#b9bfc3", BRASS = "#c9a13b", BLUE = "#1f88d6", SS = "#d6dbdf";

// ---------- 取压短管 + 表阀 + 盘管（留在管子上不动）：原点在管壁取压点，+x 朝外；返回 { seat 表座（拧表的位置）, wheel 表阀手轮 } ----------
export function gaugeFitting(parent) {
  const P = new Parts(), X0 = 0.085; // 取压短管伸出 8.5 厘米，表盘离开管壁
  // 取压管：从管壁低一点的地方斜着往上、往外伸，再顺弯转成竖直接表阀（11-04 用户按草图要求，不要直角弯头）；起点埋进管壁里，从管面上直接长出来
  P.tube([[-0.025, -0.058, 0], [X0 * 0.55, -0.012, 0], [X0, 0.012, 0], [X0, 0.04, 0]], 0.009, STEEL, { kind: "metal", bend: 0.03, seg: 14 });
  // 表阀：铜阀体、前面红色手轮（换表时先关它，水泵不用停）
  P.box([X0, 0.052, 0], [0.026, 0.026, 0.022], BRASS, "metal");
  P.cyl([X0, 0.052, 0.018], 0.004, 0.016, BRASS, { axis: "z", seg: 10, kind: "metal" });
  // 手轮单独一个组（演示里要转）
  const W = new Parts(), wheel = new THREE.Group();
  wheel.position.set(X0, 0.052, 0.028);
  parent.add(wheel);
  W.torus([0, 0, 0], 0.013, 0.0028, "#c8302b", { axis: "z", kind: "gloss", seg: 20 });
  for (let i = 0; i < 3; i++) W.add(new THREE.BoxGeometry(0.026, 0.003, 0.003).rotateZ((i * Math.PI) / 3), "#c8302b", "gloss");
  W.build(wheel, { shadow: true });
  // 盘管（缓冲圈）：竖管旁边一圈
  P.cyl([X0, 0.082, 0], 0.0045, 0.036, STEEL, { seg: 10, kind: "metal" });
  P.torus([X0 + 0.019, 0.086, 0], 0.019, 0.0042, STEEL, { axis: "z", kind: "metal", seg: 28 });
  // 表座：铜六角母接头（M20×1.5，传统表和无线传感器都拧在这里）
  P.cyl([X0, 0.106, 0], 0.012, 0.012, BRASS, { seg: 6, kind: "metal" });
  P.build(parent, { shadow: true });
  return { seat: [X0, 0.112, 0], wheel };
}

// ---------- 传统压力表：原点在螺纹底，表盘朝 +z ----------
export function dialGauge(reading, { r = 0.062 } = {}) {
  const g = new THREE.Group();
  const P = new Parts();
  P.cyl([0, 0.006, 0], 0.0075, 0.012, BRASS, { seg: 12, kind: "metal" });
  P.cyl([0, 0.018, 0], 0.012, 0.012, BRASS, { seg: 6, kind: "metal" });
  P.cyl([0, 0.032, 0], 0.0062, 0.018, BRASS, { seg: 10, kind: "metal" });
  const cy = 0.04 + r;
  P.cyl([0, cy, -0.002], r, 0.03, "#c3c8cc", { axis: "z", seg: 40, kind: "metal" });
  P.torus([0, cy, 0.0135], r - 0.002, 0.004, "#e3e6e8", { axis: "z", kind: "metal", seg: 40 });
  P.build(g, { shadow: true });
  const face = new THREE.Mesh(new THREE.CircleGeometry(r - 0.005, 48), new THREE.MeshStandardMaterial({ map: dialTexture(reading), roughness: 0.5 }));
  face.position.set(0, cy, 0.0132);
  g.add(face);
  return g;
}
function dialTexture(reading) {
  const S = 512, c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d"), C = S / 2;
  x.fillStyle = "#f7f7f4"; x.beginPath(); x.arc(C, C, C, 0, Math.PI * 2); x.fill();
  const ang = (v) => (-225 + (v / 1.6) * 270) * (Math.PI / 180);
  x.strokeStyle = "#c8302b"; x.lineWidth = 10; x.beginPath(); x.arc(C, C, C * 0.8, ang(1.2), ang(1.6)); x.stroke();
  for (let i = 0; i <= 32; i++) {
    const v = (i / 32) * 1.6, a = ang(v), major = i % 4 === 0;
    x.strokeStyle = "#1b1d20"; x.lineWidth = major ? 6 : 3;
    x.beginPath(); x.moveTo(C + Math.cos(a) * C * (major ? 0.72 : 0.78), C + Math.sin(a) * C * (major ? 0.72 : 0.78)); x.lineTo(C + Math.cos(a) * C * 0.86, C + Math.sin(a) * C * 0.86); x.stroke();
    if (major) { x.fillStyle = "#1b1d20"; x.font = `bold ${S * 0.075}px sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(String(+v.toFixed(1)), C + Math.cos(a) * C * 0.58, C + Math.sin(a) * C * 0.58); }
  }
  x.fillStyle = "#1b1d20"; x.font = `bold ${S * 0.07}px sans-serif`; x.textAlign = "center"; x.fillText("MPa", C, C + S * 0.2);
  x.font = `${S * 0.06}px ${FONT}`; x.fillText("压力表", C, C - S * 0.17);
  const a = ang(reading);
  x.strokeStyle = "#111"; x.lineWidth = 9; x.lineCap = "round";
  x.beginPath(); x.moveTo(C - Math.cos(a) * C * 0.12, C - Math.sin(a) * C * 0.12); x.lineTo(C + Math.cos(a) * C * 0.76, C + Math.sin(a) * C * 0.76); x.stroke();
  x.fillStyle = "#222"; x.beginPath(); x.arc(C, C, S * 0.035, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- 无线压力传感器：原点在螺纹底，前盖朝 +z，天线朝 +x；返回 { g, tip }（天线头，局部坐标） ----------
export function wirelessGauge() {
  const g = new THREE.Group();
  const P = new Parts();
  P.cyl([0, 0.006, 0], 0.0075, 0.012, SS, { seg: 12, kind: "metal" });
  P.cyl([0, 0.018, 0], 0.013, 0.012, SS, { seg: 6, kind: "metal" });
  P.cyl([0, 0.035, 0], 0.009, 0.022, SS, { seg: 14, kind: "metal" });
  P.cyl([0, 0.05, 0], 0.012, 0.01, SS, { seg: 6, kind: "metal" });
  P.cyl([0, 0.061, 0], 0.014, 0.012, BLUE, { seg: 16, kind: "gloss" });
  const cy = 0.117;
  P.block([-0.046, cy - 0.04, -0.034], [0.046, cy + 0.04, -0.006], BLUE, "gloss");
  P.cyl([0, cy, 0.004], 0.05, 0.03, BLUE, { axis: "z", seg: 40, kind: "gloss" });
  P.cyl([0, cy, 0.024], 0.046, 0.012, BLUE, { axis: "z", seg: 40, kind: "gloss" });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    P.add(new THREE.BoxGeometry(0.006, 0.02, 0.004).translate(0, 0.034, 0).rotateZ(a).translate(0, cy, 0.0315), "#1a7bc4", "gloss");
  }
  P.cyl([-0.056, cy + 0.012, -0.01], 0.008, 0.016, SS, { axis: "x", seg: 6, kind: "metal" });
  P.cyl([0.054, cy + 0.004, -0.012], 0.011, 0.012, BLUE, { axis: "x", seg: 16, kind: "gloss" });
  const cone = new THREE.CylinderGeometry(0.0045, 0.0105, 0.072, 16).rotateZ(-Math.PI / 2 + 0.17).translate(0.096, cy + 0.01, -0.012);
  P.add(cone, "#1b1d20", "gloss");
  P.build(g, { shadow: true });
  decal(g, 0.082, 0.082, [0, cy, 0.0302], (c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = "#176fb4"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = `bold ${W * 0.11}px ${FONT}`; c.fillText("断电后开盖", W / 2, H * 0.36);
    c.font = `bold ${W * 0.16}px sans-serif`; c.fillText("Ex", W / 2, H * 0.66);
  }, { px: 256 });
  decal(g, 0.026, 0.009, [0.098, cy + 0.0175, -0.004], (c, W, H) => {
    c.fillStyle = "#e9ebec"; c.font = `bold ${H * 0.8}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("433M", W / 2, H / 2);
  }, { px: 128, rotY: 0 });
  return { g, tip: [0.13, cy + 0.016, -0.012] };
}

// ---------- 箱里的两样非飞奕器件：24V 导轨电源、LoRa 接收器。原点在底面中心、背面贴导轨，正面朝 +z ----------
export function psu24(k = 1.3) {
  const g = new THREE.Group(), P = new Parts();
  const W = 0.0525 * k, H = 0.09 * k, D = 0.056 * k;
  P.block([-W / 2, 0, 0], [W / 2, H, D * 0.7], "#d9dcde");
  P.block([-W / 2 + 0.003, H * 0.2, D * 0.7], [W / 2 - 0.003, H * 0.8, D], "#cfd3d5");
  for (const y of [H * 0.06, H * 0.94]) {
    P.block([-W / 2 + 0.002, y - 0.006, D * 0.45], [W / 2 - 0.002, y + 0.006, D * 0.7], "#2b2f33");
    for (let i = 0; i < 4; i++) P.cyl([-W / 2 + 0.008 + i * (W - 0.016) / 3, y, D * 0.7 + 0.0006], 0.0022, 0.0012, BRASS, { axis: "z", seg: 8, kind: "metal" });
  }
  P.build(g, { shadow: true });
  decal(g, W * 0.8, H * 0.22, [0, H * 0.6, D + 0.0003], (c, w, h) => {
    c.fillStyle = "#1b4f9c"; c.font = `bold ${h * 0.42}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("24V", w / 2, h * 0.32);
    c.fillStyle = "#3a3f44"; c.font = `${h * 0.26}px ${FONT}`; c.fillText("导轨电源", w / 2, h * 0.75);
  }, { px: 128 });
  const ok = led(g, [W * 0.25, H * 0.35, D + 0.0006], "#52f07a", { round: true, size: [0.004] });
  return { g, ok, top: [0, H, D * 0.58], H };
}
export function loraReceiver(k = 1.3) {
  const g = new THREE.Group(), P = new Parts();
  const W = 0.036 * k, H = 0.09 * k, D = 0.06 * k;
  P.block([-W / 2, 0, 0], [W / 2, H, D * 0.72], "#e3e6e8");
  P.block([-W / 2 + 0.002, H * 0.22, D * 0.72], [W / 2 - 0.002, H * 0.78, D], "#3a3f44");
  P.block([-W / 2 + 0.002, -0.008, D * 0.35], [W / 2 - 0.002, 0.0, D * 0.7], "#2fa14a");
  for (let i = 0; i < 4; i++) P.cyl([-W / 2 + 0.006 + i * (W - 0.012) / 3, -0.004, D * 0.7 + 0.0006], 0.0016, 0.0012, BRASS, { axis: "z", seg: 8, kind: "metal" });
  P.cyl([0, H + 0.006, D * 0.45], 0.0042, 0.012, BRASS, { seg: 12, kind: "metal" });
  P.build(g, { shadow: true });
  decal(g, W * 0.82, H * 0.2, [0, H * 0.64, D + 0.0003], (c, w, h) => {
    c.fillStyle = "#b9e6c3"; c.font = `bold ${h * 0.4}px sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("LoRa", w / 2, h * 0.3);
    c.font = `${h * 0.28}px sans-serif`; c.fillText("433M", w / 2, h * 0.76);
  }, { px: 128 });
  const leds = [["#52f07a", 0.44], ["#52f07a", 0.36], ["#ffb02e", 0.28]].map(([col, fy]) => led(g, [-W * 0.18, H * fy, D + 0.0006], col, { round: true, size: [0.0034] }));
  return { g, leds, sma: [0, H + 0.012, D * 0.45], bottom: [0, -0.008, D * 0.5], H };
}

// 防护箱顶上的拧装天线：镀铬底座 + 黑色鞭体，底座上一圈颜色（红 4G、绿 LoRa，对应用户草图），返回天线头（局部坐标）
export function stubAntenna(P, [x, y, z], { length = 0.12, ring = "#c8302b" } = {}) {
  P.cyl([x, y + 0.006, z], 0.0085, 0.012, "#c9cdd0", { seg: 16, kind: "metal" });
  P.cyl([x, y + 0.015, z], 0.0075, 0.006, ring, { seg: 16, kind: "gloss" });
  P.cyl([x, y + 0.018 + length / 2, z], 0.0062, length, "#1b1d20", { r2: 0.0038, seg: 12, kind: "gloss" });
  return [x, y + 0.02 + length, z];
}

// ---------- 便携式能效诊断箱：行李箱式加固箱（立着放在地上，底下后边两只轮子、前边两只脚，顶上拉杆，左侧提手），门朝 +z、往左开 ----------
// 箱内两排（11-03 用户：箱子紧凑些、不显示 LoRa 接收器）：上排 FQ11、24V 电源、FQ31、空开；下排 FQ31 × 3。
// 供电：箱子右侧一个电源插座口（220 V 进线），电源线插在旁边墙上的插座里；箱内 进线 → 空开 → 24V 电源 → 各模块。
// 箱顶：4G 天线一根（红圈，接 FQ11）、LoRa 天线两根（绿圈，馈线进线槽，箱里收 LoRa 的部分不画）。
// product(id, 倍数) 是 X.product（飞奕产品用产品库模型）。返回 { g4, lora: [Object3D, Object3D], rx: [], fq31: [leds...], fq11, inlet（插头线出口，箱子坐标）, labelAt }
export const DIAG = { w: 0.36, h: 0.48, d: 0.24, foot: 0.06 };
export function diagPanel(g, { w, h, d, zp }, product) {
  const P = new Parts();
  P.block([-w / 2 + 0.02, 0.02, zp - 0.003], [w / 2 - 0.02, h - 0.02, zp], "#d6d9dc");
  const ROW = [0.28, 0.07];
  duct(P, [-w / 2 + 0.03, 0.225], [w / 2 - 0.03, 0.245], zp, 0.024);
  for (const y of ROW) rail(P, [-w / 2 + 0.035, w / 2 - 0.035], y + 0.055, zp);
  const put = (obj, x, y) => (obj.position.set(x, y, zp + 0.008), g.add(obj), obj);
  // 飞奕产品
  const fq11 = put(product("FQ11", 0.95), -0.115, ROW[0]);
  const fq31 = [[0.04, ROW[0]], [-0.115, ROW[1]], [-0.05, ROW[1]], [0.015, ROW[1]]].map(([x, y]) => {
    const wrap = put(new THREE.Group(), x, y);
    wrap.add(product("FQ31", 1.2));
    return wrap;
  });
  // 24V 电源、空开
  const psu = psu24(1.2);
  put(psu.g, -0.03, ROW[0]);
  psu.ok(1);
  const bx = 0.105, by = ROW[0];
  const K = new Kit(g); // 插头：插上现场插座那一步才有（site power）
  P.block([bx - 0.018, by, zp + 0.008], [bx + 0.018, by + 0.085, zp + 0.06], "#eef0f1");
  P.block([bx - 0.014, by + 0.03, zp + 0.06], [bx + 0.014, by + 0.055, zp + 0.066], "#e3e6e8");
  P.box([bx, by + 0.046, zp + 0.071], [0.008, 0.014, 0.01], "#2f6fd8");
  for (const dy of [0.008, 0.077]) for (const dx of [-0.008, 0.008]) P.cyl([bx + dx, by + dy, zp + 0.0605], 0.0022, 0.001, "#9da3a8", { axis: "z", seg: 8, kind: "metal" });
  // 箱顶天线：4G（红圈）在 FQ11 正上方，LoRa × 2（绿圈）在右边（和箱子外观一起画，见 diagOutside）
  const ty = h + 0.02, tz = 0.03, zf = zp + 0.07;
  const { g4, l1, l2 } = diagOutside(P, { w, h, d });
  P.tube([[-0.115, ROW[0] + 0.133, zp + 0.05], [-0.115, h - 0.05, zf], [-0.115, h - 0.02, tz]], 0.0018, "#16181a", { bend: 0.01 });
  for (const x of [0.065, 0.13]) P.tube([[x, h - 0.02, tz], [x, h - 0.05, zf], [x, 0.248, zf - 0.03], [x, 0.245, zp + 0.02]], 0.0018, "#16181a", { bend: 0.01 });
  // 模块到线槽的短线：上排底下的 24V 供电（红），下排顶上的总线（深灰）
  for (const x of [-0.115, -0.03, 0.04]) P.tube([[x + 0.01, ROW[0] - 0.002, zp + 0.03], [x + 0.01, 0.245, zp + 0.02]], 0.0013, "#c8302b");
  for (const x of [-0.115, -0.05, 0.015]) P.tube([[x, ROW[1] + 0.108, zp + 0.03], [x, 0.225, zp + 0.02]], 0.0016, "#2b2f33");
  // 电源进线：右侧插座口里面 → 空开下口（棕 L、蓝 N）；空开上口 → 24V 电源顶上输入端子
  const iy = 0.12;
  ["#8a4b2a", "#2f6fd8"].forEach((col, i) => {
    const dz = i * 0.012;
    P.tube([[w / 2 - 0.022, iy + dz, zp + 0.05], [bx + 0.008 - i * 0.016, iy + dz, zp + 0.05], [bx + 0.008 - i * 0.016, by + 0.004, zp + 0.06]], 0.0016, col, { bend: 0.008 });
    P.tube([[bx + 0.008 - i * 0.016, by + 0.081, zp + 0.06], [bx + 0.008 - i * 0.016, by + 0.1 + dz, zp + 0.06], [-0.04 + i * 0.012, by + 0.1 + dz, zp + 0.06], [-0.04 + i * 0.012, ROW[0] + 0.105, zp + 0.06]], 0.0016, col, { bend: 0.008 });
  });
  // 右侧外面的电源插座口（220 V 进线）；插头单独一组，接电源那一步插上
  P.block([w / 2, iy - 0.026, -0.032], [w / 2 + 0.006, iy + 0.026, 0.032], "#1b1d20");
  P.block([w / 2 + 0.006, iy - 0.018, -0.022], [w / 2 + 0.008, iy + 0.018, 0.022], "#2b2f33");
  const plug = K.part((A) => {
    A.block([w / 2 + 0.008, iy - 0.016, -0.02], [w / 2 + 0.04, iy + 0.016, 0.02], "#16181a");
    A.cyl([w / 2 + 0.046, iy, 0], 0.006, 0.014, "#16181a", { axis: "x", seg: 12 });
  }, { phase: "plug", from: [0.06, 0, 0], site: "power" });
  P.build(g, { shadow: true });
  const obj = (p) => { const o = new THREE.Object3D(); o.position.set(...p); g.add(o); return o; };
  const fqLed = (wrap) => [0, 1, 2].map((i) => led(wrap, [-0.0018 * 1.2, (56.05 - 6.2 * i) * 0.0012, 0.0642 * 1.2 + 0.0004], i ? "#3fb6ff" : "#52f07a", { size: [0.0022, 0.0013] }));
  return { g4: obj(g4), lora: [obj(l1), obj(l2)], rx: [], fq31: fq31.map(fqLed), fq11, psuOk: psu.ok, kit: K, plug, inlet: [w / 2 + 0.053, iy, 0], labelAt: { fq11: [-0.115, ROW[0] + 0.15, zp + 0.06], power: [bx - 0.01, ROW[0] - 0.035, zp + 0.09] } };
}

// 诊断箱外观（不含箱体、箱门）：后边两只轮子、前边两只脚、顶上拉杆、左侧提手、顶部四角红色护角、箱顶 3 根天线；返回三根天线头
export function diagOutside(P, { w, h, d }) {
  const ty = h + 0.02, tz = 0.03;
  const g4 = stubAntenna(P, [-0.115, ty, tz], { length: 0.15, ring: "#c8302b" });
  const l1 = stubAntenna(P, [0.065, ty, tz], { length: 0.11, ring: "#35c46a" });
  const l2 = stubAntenna(P, [0.13, ty, tz], { length: 0.11, ring: "#35c46a" });
  const F = DIAG.foot;
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.032);
    P.block([x - 0.03, -0.03, -d / 2 - 0.006], [x + 0.03, 0.03, -d / 2 + 0.06], "#1b1d20");
    P.cyl([x, -F + 0.03, -d / 2 + 0.03], 0.03, 0.026, "#24272b", { axis: "x", seg: 24 });
    P.cyl([x, -F + 0.03, -d / 2 + 0.03], 0.012, 0.028, "#9aa0a4", { axis: "x", seg: 16, kind: "metal" });
    P.block([sx * (w / 2 - 0.045) - 0.018, -F, d / 2 - 0.05], [sx * (w / 2 - 0.045) + 0.018, 0, d / 2 - 0.012], "#1b1d20");
  }
  P.block([-0.125, h + 0.02, -d / 2 + 0.002], [0.125, h + 0.045, -d / 2 + 0.05], "#1b1d20");
  for (const sx of [-1, 1]) P.cyl([sx * 0.1, h + 0.045 + 0.16, -d / 2 + 0.026], 0.009, 0.32, "#b9bec2", { seg: 14, kind: "metal" });
  P.block([-0.118, h + 0.36, -d / 2 + 0.01], [0.118, h + 0.392, -d / 2 + 0.042], "#1b1d20");
  P.block([-w / 2 - 0.03, h * 0.55, -0.05], [-w / 2 - 0.018, h * 0.75, 0.05], "#1b1d20");
  for (const z of [-0.05, 0.05]) P.block([-w / 2 - 0.02, h * 0.55 + (z > 0 ? 0 : 0), z - 0.008], [-w / 2, h * 0.75, z + 0.008], "#1b1d20");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.block([sx * (w / 2 + 0.024) - (sx > 0 ? 0.03 : 0), h - 0.03, sz > 0 ? d / 2 - 0.02 : -d / 2 - 0.024], [sx * (w / 2 + 0.024) + (sx < 0 ? 0.03 : 0), h + 0.026, sz > 0 ? d / 2 + 0.034 : -d / 2 + 0.02], "#c8302b");
  return { g4, l1, l2 };
}

// 产品卡片缩略图用：一只合着门的诊断箱（箱体 + 门 + 外观）
export function diagThumb() {
  const { w, h, d } = DIAG, g = new THREE.Group(), P = new Parts();
  P.block([-w / 2, 0, -d / 2], [w / 2, h, d / 2 - 0.002], "#2a2d31");
  P.block([-w / 2 + 0.002, 0.004, d / 2 - 0.002], [w / 2 - 0.002, h - 0.004, d / 2 + 0.018], "#24272b");
  diagOutside(P, { w, h, d });
  P.build(g);
  const pivot = new THREE.Group();
  pivot.position.set(-w / 2, 0, d / 2 - 0.002);
  g.add(pivot);
  diagDoor(pivot, { w, h, ux: (f) => f * w });
  return g;
}

// 墙上的电源插座（白色面板，上面两个插孔），原点在面板背面中心、朝 +z；插头单独一组（plug，插上那一步才出现）
// 返回 { g, plug, out（插头线出口） }
export function wallSocket() {
  const g = new THREE.Group(), P = new Parts();
  P.block([-0.043, -0.043, 0], [0.043, 0.043, 0.01], "#f4f5f4");
  P.block([-0.036, -0.036, 0.01], [0.036, 0.036, 0.012], "#e9ebea");
  for (const dx of [-0.008, 0.008]) P.box([dx, 0.008, 0.0122], [0.003, 0.009, 0.0004], "#3a3f44");
  P.build(g, { shadow: true });
  const plug = new THREE.Group(), Q = new Parts();
  Q.block([-0.02, -0.012, 0.012], [0.02, 0.022, 0.042], "#16181a");
  Q.cyl([0, -0.018, 0.027], 0.0055, 0.014, "#16181a", { seg: 12 });
  Q.build(plug, { shadow: true });
  g.add(plug);
  return { g, plug, out: [0, -0.025, 0.027] };
}

// 诊断箱门：黑色门板上一条红色横带、白字「便携式能效诊断箱」，右边两只搭扣
export function diagDoor(pivot, { w, h, ux }) {
  const P = new Parts();
  P.block([ux(0.03), h * 0.66, 0.0205], [ux(0.97), h * 0.8, 0.0225], "#c8302b");
  for (const y of [h * 0.25, h * 0.75]) {
    P.box([ux(0.985), y, 0.03], [0.014, 0.04, 0.016], "#9aa0a4", "metal");
    P.box([ux(0.985), y, 0.04], [0.01, 0.026, 0.006], "#c9cdd0", "metal");
  }
  P.build(pivot, { shadow: true });
  decal(pivot, w * 0.8, h * 0.12, [ux(0.5), h * 0.73, 0.0232], (c, W, H) => {
    c.fillStyle = "#ffffff"; c.font = `bold ${H * 0.66}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("便携式能效诊断箱", W / 2, H / 2 + 2);
  }, { px: 512 });
  decal(pivot, w * 0.6, h * 0.08, [ux(0.5), h * 0.5, 0.0212], (c, W, H) => {
    c.fillStyle = "#b9bec2"; c.font = `${H * 0.6}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("无线接收 · 4G 上云", W / 2, H / 2 + 1);
  }, { px: 512 });
}
