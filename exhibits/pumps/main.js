// 场景 03：水泵控制。B1 冷冻水泵房：一台水冷主机、三台冷冻水泵（两用一备）、供回水集管，楼上两层风机盘管作为末端负荷。
// 三种方案：按温差变频、按压差变频、台数控制与故障切换（定频）。
// 教学示意参数：设计冷量 300 kW、供回水 7/12 ℃；单泵 50 Hz 时 7.2 L/s、7.5 kW；
// 压差控制设定 150 kPa，设计流量下管网阻力 100 kPa；水泵 H ∝ n²、P ∝ n³（相似定律），变频下限 30 Hz。
import { createExhibit, ease, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, CABLE, building, chiller, pump, ceilingFcu, officeDesk, valveBody, actuator, pipeSensor, tee, pipe, block, label } from "../../src/equipment.js";

const Q = 300, PUMP_FLOW = 7.2, PUMP_KW = 7.5, DP_SET = 150, DP_PIPE = 100;
const MODES = [
  { id: 1, name: "根据温差自动变频调节", targets: ["C","F"], products: ["FQ24", "FQ31", "FQ32", "FQ22", "FQ23", "变频器", "温度传感器"], rule: "测供回水温差，温差小于 5 ℃ 就降频、大于 5 ℃ 就升频，最低 30 Hz" },
  { id: 2, name: "根据压差自动变频调节", targets: ["C","F"], products: ["FQ24", "FQ31", "FQ32", "FQ22", "FQ23", "变频器", "压力传感器"], rule: "末端阀门关小时管网压差升高，水泵降频把供回水压差稳在 150 kPa" },
  { id: 3, name: "台数控制、故障切换", targets: ["C","F"], products: ["FQ24", "FQ31", "FQ32", "FQ22", "FQ23", "温度传感器"], rule: "负荷低于 55% 只开一台泵；运行泵故障时自动停掉它、启动备用泵并报警" },
];
const fmt = (v, d = 1) => v.toFixed(d);

function solve(st) {
  const lr = st.load / 100;
  const need = (lr * Q) / (4.18 * 5); // 保持 5 ℃ 温差所需流量
  let run = [false, false, false];
  let hz = [0, 0, 0];
  let flow = 0;
  if (st.mode === 1 || st.mode === 2) {
    run = [true, true, false];
    const h = st.mode === 1 ? clamp((50 * need) / (2 * PUMP_FLOW), 30, 50) : clamp(50 * Math.sqrt((DP_SET + DP_PIPE * lr * lr) / (DP_SET + DP_PIPE)), 30, 50);
    hz = [h, h, 0];
    flow = st.mode === 1 ? (2 * PUMP_FLOW * h) / 50 : Math.max(need, (2 * PUMP_FLOW * 30) / 50 * 0.6);
  } else {
    const count = lr > 0.55 ? 2 : 1;
    const order = st.fault ? [1, 2, 0] : [0, 1, 2]; // 1# 故障：2#、3#（备用）顶上
    for (let i = 0; i < count; i++) run[order[i]] = true;
    hz = run.map((on) => (on ? 50 : 0));
    flow = count * PUMP_FLOW * 0.98;
  }
  const dt = (lr * Q) / (4.18 * flow);
  const pumpKw = hz.reduce((sum, h) => sum + PUMP_KW * (h / 50) ** 3, 0);
  const dp = st.mode === 2 ? DP_SET : st.mode === 1 ? DP_SET * (hz[0] / 50) ** 2 + 20 : DP_SET + DP_PIPE * 0.6;
  return { lr, run, hz, flow, dt, pumpKw, dp, totalKw: pumpKw };
}
const baseline = (st) => 2 * PUMP_KW;

const X = createExhibit({
  modes: MODES,
  state: { load: 60, fault: false },
  view: { pos: [17, 9, 21], target: [-0.4, 2.6, -0.6] },
  inputs: [
    { type: "range", key: "load", label: "末端负荷率", min: 30, max: 100, step: 5, unit: " %" },
    { type: "button", key: "fault", label: "1# 泵", on: "故障中（点击恢复）", off: "正常（点击模拟故障）", only: [3] },
  ],
  legend: ["供水", "回水", "通讯线"],
  baseline,
  baselineLabel: "比定频省",
  solve: (st) => {
    const r = solve(st);
    const name = ["1#", "2#", "3#（备）"];
    return {
      ...r,
      flowSpeed: r.flow / (2 * PUMP_FLOW),
      stats: [
        ["供回水温差", `${fmt(r.dt)} ℃`],
        ["运行水泵", r.run.map((on, i) => (on ? name[i] : null)).filter(Boolean).join("、")],
        ["水泵电功率", `${fmt(r.pumpKw)} kW`],
      ],
      screens: {
        ...Object.fromEntries(r.hz.map((h, i) => [`p${i}`, st.mode === 3 && st.fault && i === 0 ? "故障停机" : r.run[i] ? `运行 ${fmt(h, 0)} Hz` : "停"])),
        ...Object.fromEntries(r.hz.map((h, i) => [`vfd${i}`, `${fmt(h)} Hz`])),
        ts: `${fmt(r.dt)} ℃`,
        ps: `${fmt(r.dp, 0)} kPa`,
      },
    };
  },
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

const FLOORS = [4.25, 7.55];
building(world, { floors: FLOORS.map((y) => ({ y })), roof: 10.85 });
[["B1 · 冷冻水泵房", 0], ["1F · 办公", FLOORS[0]], ["2F · 办公", FLOORS[1]]].forEach(([t, y]) => label(world, t, [-6.2, y + 0.35, 3.1], "tag tag-floor"));
const R = 0.11, RB = 0.06;

// ---------- 主机 ----------
const ch = chiller(world, [-3.2, 0.15, -1.8]);
block(world, [-4.9, 0, -2.6], [-1.5, 0.15, -1.0], MAT.conc);
ch.tagObj = label(ch.g, "水冷冷水主机", [0, 1.9, 0], "tag tag-main");
focusable(ch.g, { dir: [0.5, 0.4, 1], dist: 5, tag: ch.tagObj });

// ---------- 三台泵 ----------
const PZ = [-2.2, -1.1, 0.0];
const PUMPS = PZ.map((z, i) => {
  const p = pump(world, [1.2, 0, z]);
  p.tagObj = tag(p.g, `${i + 1}#${i === 2 ? "备" : ""} <b data-screen="p${i}">停</b>`, [0.3, 0.95 + i * 0.5, 0], "tag tag-main");
  focusable(p.g, { dir: [0.7, 0.5, 1], dist: 3, tag: p.tagObj });
  return p;
});
// 吸入集管（沿 z）：回水立管下来 → 集管 → 各泵进口
const SX = 2.65;
const inY = PUMPS[0].inlet[1];
pipe(world, [[SX, inY, PZ[0]], [SX, inY, PZ[2] + 0.35], [4.3, inY, PZ[2] + 0.35], [4.3, inY, -1.9], [4.3, FLOORS[1] + 2.68, -1.9]], R, RET);
PUMPS.forEach((p, i) => (pipe(world, [[SX, inY, p.inlet[2]], p.inlet], R, RET, { circuit: `p${i}` }), tee(world, [SX, inY, p.inlet[2]], RET, R)));
// 出水集管（高 2.2 m，沿 z）→ 主机蒸发器进口
const DY = 2.2, DX = PUMPS[0].outlet[0];
PUMPS.forEach((p, i) => (pipe(world, [p.outlet, [DX, DY, p.outlet[2]]], R, RET, { circuit: `p${i}` }), tee(world, [DX, DY, p.outlet[2]], RET, R)));
const ei = ch.ports.evapIn, eo = ch.ports.evapOut;
pipe(world, [[DX, DY, PZ[0]], [DX, DY, PZ[2] + 0.5], [-5.4, DY, PZ[2] + 0.5], [-5.4, DY, ei[2]], [-5.4, ei[1], ei[2]], ei], R, RET);
// 主机出水 → 供水立管
pipe(world, [eo, [eo[0] - 0.25, eo[1], eo[2]], [eo[0] - 0.25, 3.4, eo[2]], [eo[0] - 0.25, 3.4, -2.8], [4.3, 3.4, -2.8], [4.3, FLOORS[1] + 2.68, -2.8]], R, SUP);
label(world, "供水立管", [4.3, 3.0, -2.8], "tag tag-dim");
label(world, "回水立管", [4.3, 2.4, -1.9], "tag tag-dim");

// ---------- 末端：两层各两台风机盘管，回水支管上的电动二通阀随负荷开关 ----------
const FCUS = [];
const VALVES = [];
FLOORS.forEach((y) => {
  officeDesk(world, -4.5, y, -1.6);
  officeDesk(world, -2.4, y, -1.6);
  for (const x of [-0.8, 1.9]) {
    const f = ceilingFcu(world, [x, y, -2.45]);
    f.air = airFlow(f.outlet);
    FCUS.push(f);
    const yr = y + 2.68;
    pipe(world, [f.supPort, [f.supPort[0] + 0.2, yr, f.supPort[2]], [f.supPort[0] + 0.2, yr, -2.8]], RB, SUP);
    pipe(world, [f.retPort, [f.retPort[0] + 0.45, yr - 0.08, f.retPort[2]], [f.retPort[0] + 0.45, yr - 0.08, -1.9]], RB, RET);
    const top = valveBody(world, [f.retPort[0] + 0.45, yr - 0.08, -2.05], { r: 0.05 });
    VALVES.push(actuator(world, top).pointer);
  }
  pipe(world, [[-0.8 + 0.75, y + 2.68, -2.8], [4.3, y + 2.68, -2.8]], RB, SUP);
  pipe(world, [[-0.8 + 1.0, y + 2.6, -1.9], [4.3, y + 2.6, -1.9]], RB, RET);
  tee(world, [4.3, y + 2.68, -2.8], SUP, R);
  tee(world, [4.3, y + 2.6, -1.9], RET, R);
});

// ---------- 传感器 ----------
for (const [at, dir] of [[[eo[0] - 0.25, 2.8, eo[2]], [0, 0, 1]], [[4.3, 1.6, -1.9], [1, 0, 0]]]) {
  const g = piece("温度传感器");
  g.position.set(...at);
  pipeSensor(g, [0, 0, 0], { dir, r: R });
  focusable(g, { dir: [1, 0.3, 1], dist: 1.3 });
}
X.pieces["温度传感器"][0].userData.tag = tag(X.pieces["温度传感器"][0], `温度传感器 · 温差 <b data-screen="ts"></b>`, [0.4, 0.3, 0]);
for (const at of [[DX, DY, -1.65], [SX, inY, -1.65]]) {
  const g = piece("压力传感器");
  g.position.set(...at);
  pipeSensor(g, [0, 0, 0], { kind: "pressure", r: R });
  focusable(g, { dir: [1, 0.4, 1], dist: 1.3 });
}
X.pieces["压力传感器"][0].userData.tag = tag(X.pieces["压力传感器"][0], `压力传感器 · 压差 <b data-screen="ps"></b>`, [0, 0.6, 0]);

// ---------- 控制柜：三台变频器 + 导轨控制器 ----------
const CAB = cabinet({ at: [-0.4, 0.55, -2.8], w: 1.7, h: 1.55, d: 0.4, rails: [1.05] });
[-0.62, -0.28, 0.06].forEach((x, i) => din(CAB, "变频器", [x, 0.12], { scale: 1.6, text: `${i + 1}# 变频器 <b data-screen="vfd${i}"></b>`, labelAt: [0, 0.5, 0.3] }));
din(CAB, "FQ31", [0.3, 1.0], { scale: 2.6, text: "FQ31", labelAt: [0, 0.34, 0.2] });
din(CAB, "FQ32", [0.42, 1.0], { scale: 2.6, text: "FQ32", labelAt: [0, -0.05, 0.2] });
din(CAB, "FQ22", [0.54, 1.0], { scale: 2.6, text: "FQ22", labelAt: [0, 0.34, 0.2] });
din(CAB, "FQ23", [0.3, 0.45], { scale: 2.6, text: "FQ23 IO管理单元", labelAt: [0, 0.3, 0.2] });
din(CAB, "FQ24", [0.58, 0.45], { scale: 2.6, text: "FQ24 电机控制器", labelAt: [0, -0.05, 0.2] });
pipe(world, [[-0.4, 0.55, -2.65], [-0.4, 0.03, -2.65], [0.6, 0.03, -2.65], [0.6, 0.03, -1.1]], 0.02, CABLE);

// ---------- 动画 ----------
const rot = PUMPS.map(() => 0);
const open = VALVES.map(() => 1);
onFrame((dt, r, st) => {
  PUMPS.forEach((p, i) => {
    rot[i] = ease(rot[i], r.hz[i] / 50, dt, 0.8);
    p.tagObj.element.classList.toggle("tag-alarm", st.mode === 3 && st.fault && i === 0);
  });
  VALVES.forEach((v, i) => ((open[i] = ease(open[i], r.lr, dt, 0.8)), (v.rotation.y = (1 - open[i]) * (Math.PI / 2))));
  FCUS.forEach((f) => (f.air(dt, true), (f.led.material.emissiveIntensity = 2)));
});
// 运行时彩色、停止时灰黑；停着的泵进出口短管没有水流
PUMPS.forEach((_, i) => X.flowing(`p${i}`, (r) => r.run[i]));
PUMPS.forEach((p, i) => X.running(p.g, (r) => r.run[i], { on: "#2f6fd8" }));
X.running(ch.g, () => true, { on: "#35b56e" });
X.start();
