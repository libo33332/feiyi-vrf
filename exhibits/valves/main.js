// 场景 06：阀门控制。B1 一台定速冷冻水泵，管井供回水立管送到 1F～4F；每层回水支管上一台电动阀（FQ71A 执行器），
// 支管供回水各一只压力传感器、回水一只温度传感器。
// 管网模型（教学示意）：泵扬程 230 kPa；立管每段阻力 0.9 kPa/(L/s)²；每层支管（末端 + 管件）在设计流量 3 L/s 时阻力 60 kPa，
// 阀门开度为 x 时阻力按 1/x² 增大。逐层求出可用压差和流量，迭代到收敛。末端冷量按 (流量比)^0.35 估算（风盘的典型特性）。
import { createExhibit, ease, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, CABLE, building, pump, ceilingFcu, officeDesk, valveBody, actuator, pipeSensor, tee, pipe, label } from "../../src/equipment.js";

const H = 230, C = 0.9, QD = 3, RB0 = 60 / 9, N = 4;
const MODES = [
  { id: 1, name: "开关控制，自带执行检测，AI 预警分析", targets: ["B","E"], products: ["FQ71A", "FQ31", "FQ32", "FQ22", "FQ23", "压力传感器"], rule: "按楼层有没有人开关电动阀；每次动作后看支管压差有没有跟着变，没变就判定阀门卡滞并报警" },
  { id: 2, name: "压差平衡", targets: ["B","D","F"], products: ["FQ71A", "FQ31", "FQ32", "FQ22", "FQ23", "压力传感器"], rule: "每层阀门实时调开度，把本层支管供回水压差稳在 60 kPa；别的楼层开关也不影响本层流量" },
  { id: 3, name: "水力平衡调节", targets: ["B","D","F"], products: ["FQ71A", "FQ31", "FQ32", "FQ22", "FQ23", "温度传感器"], rule: "按各层回水温度调阀门开度，近端关小、远端开大，直到各层回水温差一致；调好后固定开度" },
];
const fmt = (v, d = 0) => v.toFixed(d);

function network(open) {
  let q = open.map((o) => (o > 0 ? QD : 0));
  let dp = [];
  for (let it = 0; it < 120; it++) {
    dp = [];
    let lost = 0;
    for (let i = 0; i < N; i++) {
      const F = q.slice(i).reduce((a, b) => a + b, 0);
      lost += C * F * F;
      dp.push(H - lost);
    }
    const next = dp.map((d, i) => (open[i] > 0.01 ? Math.sqrt(Math.max(d, 0) / (RB0 / open[i] ** 2)) : 0));
    q = q.map((x, i) => x * 0.55 + next[i] * 0.45);
  }
  return { q, dp };
}
// 把开着的楼层调到流量比例一样（近端关小、远端开满）；泵扬程够时就是设计流量，不够时各层一样少
function equalize(on, open = on.map((o) => (o ? 1 : 0))) {
  for (let it = 0; it < 60; it++) {
    const { q } = network(open);
    const ratios = q.map((x, i) => (on[i] ? x / QD : null)).filter((x) => x !== null);
    if (!ratios.length) return open;
    const target = Math.min(1, ratios.reduce((a, b) => a + b, 0) / ratios.length);
    open = open.map((o, i) => (on[i] ? clamp(o * (target / Math.max(q[i] / QD, 0.02)) ** 0.7, 0.05, 1) : 0));
    const top = Math.max(...open);
    if (top < 1 && top > 0) open = open.map((o) => o / top);
  }
  return open;
}
// 水力平衡：全部楼层开着时调好的固定开度
const BALANCED = equalize([true, true, true, true]);

function solve(st) {
  const on = st.floors;
  let open = on.map((o) => (o ? 1 : 0));
  if (st.mode === 3) open = on.map((o, i) => (o ? BALANCED[i] : 0));
  if (st.mode === 2) open = equalize(on);
  // 方案 1 的故障：3F 阀门卡在全开，关不上
  const stuck = st.mode === 1 && st.fault;
  const actual = open.map((o, i) => (stuck && i === 2 ? 1 : o));
  const { q, dp } = network(actual);
  const ratio = q.map((x) => x / QD);
  const dt = ratio.map((r, i) => (on[i] && r > 0 ? clamp(5 / Math.max(r, 0.05) ** 0.65, 0, 14) : 0));
  const cap = ratio.map((r, i) => (on[i] ? clamp(r ** 0.35, 0, 1.12) : 0));
  const alarm = stuck && !on[2];
  return { open, actual, q, dp, ratio, dt, cap, alarm, total: q.reduce((a, b) => a + b, 0) };
}

const X = createExhibit({
  modes: MODES,
  state: { floors: [true, true, true, true], fault: false },
  view: { pos: [32, 23, 40], target: [-0.4, 8.8, -0.6] },
  inputs: [
    { type: "toggles", key: "floors", labels: ["1F", "2F", "3F", "4F"], on: "有人", off: "无人" },
    { type: "button", key: "fault", label: "3F 阀门", on: "卡滞（点击恢复）", off: "正常（点击模拟卡滞）", only: [1] },
  ],
  legend: ["供水", "回水", "通讯线"],
  solve: (st) => {
    const r = solve(st);
    const far = r.ratio.filter((_, i) => st.floors[i]);
    const spread = far.length ? Math.max(...far) - Math.min(...far) : 0;
    return {
      ...r,
      flowSpeed: r.total / (N * QD),
      stats: [
        ["各层流量差", `${fmt(spread * 100)} 个百分点`],
        ["总流量", `${r.total.toFixed(1)} L/s`],
        ["执行检测", r.alarm ? "3F 阀门卡滞" : st.mode === 1 ? "正常" : "—"],
      ],
      screens: {
        ...Object.fromEntries(r.ratio.map((x, i) => [`f${i}`, st.floors[i] || r.actual[i] > 0 ? `${fmt(x * 100)}%` : "关"])),
        ...Object.fromEntries(r.dp.map((d, i) => [`dp${i}`, `${fmt(Math.max(d, 0))} kPa`])),
        ...Object.fromEntries(r.dt.map((d, i) => [`dt${i}`, st.floors[i] ? `${d.toFixed(1)} ℃` : "—"])),
        ...Object.fromEntries(r.actual.map((o, i) => [`v${i}`, `开度 ${fmt(o * 100)}%`])),
      },
    };
  },
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

const FLOORS = [4.25, 7.55, 10.85, 14.15];
building(world, { floors: FLOORS.map((y) => ({ y })), roof: 17.45 });
[["B1 · 水泵房", 0], ...FLOORS.map((y, i) => [`${i + 1}F · 办公`, y])].forEach(([t, y]) => label(world, t, [-6.2, y + 0.35, 3.1], "tag tag-floor"));
const R = 0.11, RB = 0.07;
const RS = [4.3, -2.8], RR = [4.3, -1.9];

// ---------- B1：定速泵 ----------
const P = pump(world, [1.6, 0, -1.9]);
label(P.g, "冷冻水泵（定速）", [0, 1.0, 0], "tag tag-dim");
focusable(P.g, { dir: [0.6, 0.5, 1], dist: 3 });
pipe(world, [[RR[0], FLOORS[3] + 2.6, RR[1]], [RR[0], P.inlet[1], RR[1]], P.inlet], R, RET);
pipe(world, [P.outlet, [P.outlet[0], 2.6, P.outlet[2]], [P.outlet[0], 2.6, RS[1]], [RS[0], 2.6, RS[1]], [RS[0], FLOORS[3] + 2.72, RS[1]]], R, SUP);
label(world, "（主机略）", [0, 1.4, -1.9], "tag tag-dim");

// ---------- 各层：两台风机盘管、支管、电动阀、传感器 ----------
const FCUS = [];
const VALVES = [];
FLOORS.forEach((y, i) => {
  [-4.6, -2.4].forEach((x) => officeDesk(world, x, y, -1.4));
  const fcus = [-0.6, 1.8].map((x) => {
    const f = ceilingFcu(world, [x, y, -2.45]);
    f.air = airFlow(f.outlet);
    return f;
  });
  FCUS.push(fcus);
  const ys = y + 2.72, yr = y + 2.6;
  fcus.forEach((f) => {
    pipe(world, [f.supPort, [f.supPort[0] + 0.18, ys, f.supPort[2]], [f.supPort[0] + 0.18, ys, RS[1]]], 0.05, SUP, { circuit: `f${i}` });
    pipe(world, [f.retPort, [f.retPort[0] + 0.3, yr, f.retPort[2]], [f.retPort[0] + 0.3, yr, RR[1]]], 0.05, RET, { circuit: `f${i}` });
  });
  pipe(world, [[-0.6 + 0.73, ys, RS[1]], [RS[0], ys, RS[1]]], RB, SUP, { circuit: `f${i}` });
  pipe(world, [[-0.6 + 0.85, yr, RR[1]], [RR[0], yr, RR[1]]], RB, RET, { circuit: `f${i}` });
  tee(world, [RS[0], ys, RS[1]], SUP, R);
  tee(world, [RR[0], yr, RR[1]], RET, R);
  // 回水支管上的电动阀 + FQ71A 执行器
  const top = valveBody(world, [3.4, yr, RR[1]], { along: "x" });
  const g = piece("FQ71A");
  g.position.set(...top);
  const a = actuator(g, [0, 0, 0]);
  VALVES.push(a.pointer);
  g.userData.tag = tag(g, `FQ71A <b data-screen="v${i}"></b>`, [0, 0.36, 0]);
  focusable(g, { dir: [1, 0.5, 0.9], dist: 1.4, tag: g.userData.tag });
  // 楼层流量牌
  const ft = tag(world, `${i + 1}F 流量 <b data-screen="f${i}"></b> · 回水温差 <b data-screen="dt${i}"></b>`, [1.8, y + 1.6, -1.0], "tag tag-main");
  FCUS[i].tag = ft;
  // 压差（支管供、回水两只压力传感器）
  for (const [x, yy, z] of [[3.0, ys, RS[1]], [3.0, yr, RR[1]]]) {
    const s = piece("压力传感器");
    s.position.set(x, yy, z);
    pipeSensor(s, [0, 0, 0], { kind: "pressure", r: RB });
    focusable(s, { dir: [1, 0.4, 1], dist: 1.2 });
  }
  X.pieces["压力传感器"].at(-1).userData.tag = tag(X.pieces["压力传感器"].at(-1), `压差 <b data-screen="dp${i}"></b>`, [0, 0.45, 0]);
  const t = piece("温度传感器");
  t.position.set(3.8, yr, RR[1]);
  pipeSensor(t, [0, 0, 0], { r: RB, dir: [0, 0, 1] });
  focusable(t, { dir: [1, 0.3, 1], dist: 1.2 });
});

// ---------- B1 控制柜 ----------
const CAB = cabinet({ at: [-3.2, 0.6, -2.82], w: 1.0, h: 1.2, d: 0.34, rails: [0.75] });
[["FQ31", -0.3], ["FQ32", -0.17], ["FQ22", -0.04]].forEach(([n, x]) => din(CAB, n, [x, 0.7], { scale: 2.6, text: n, labelAt: [0, 0.34, 0.2] }));
din(CAB, "FQ23", [0.22, 0.7], { scale: 2.6, text: "FQ23 IO管理单元", labelAt: [0, -0.05, 0.2] });
pipe(world, [[-3.2, 0.6, -2.66], [-3.2, 0.03, -2.66], [4.6, 0.03, -2.66], [4.6, FLOORS[3] + 3.1, -2.66], [3.4, FLOORS[3] + 3.1, -2.66], [3.4, FLOORS[3] + 3.1, -1.9], [3.4, FLOORS[3] + 2.6 + 0.3, -1.9]], 0.02, CABLE);
label(world, "通讯线（RS485 / HBS）", [4.6, 2.0, -2.66], "tag tag-dim");

// ---------- 动画 ----------
const open = VALVES.map(() => 1);
onFrame((dt, r, st) => {
  VALVES.forEach((p, i) => ((open[i] = ease(open[i], r.actual[i], dt, 0.7)), (p.rotation.y = (1 - open[i]) * (Math.PI / 2))));
  FCUS.forEach((fcus, i) => {
    const on = st.floors[i];
    fcus.forEach((f) => (f.air(dt, on && r.cap[i] > 0.05), (f.led.material.emissiveIntensity = on ? 2 : 0)));
    const el = fcus.tag.element;
    el.classList.toggle("tag-alarm", (st.floors[i] && (r.ratio[i] < 0.8 || r.ratio[i] > 1.2)) || (r.alarm && i === 2));
  });
});
// 运行时彩色、停止时灰黑；阀门关到底的楼层支路没有水流（卡滞的阀门关不上，水照流）
FLOORS.forEach((_, i) => X.flowing(`f${i}`, (r) => r.actual[i] > 0.01));
X.running(P.g, () => true, { on: "#2f6fd8" });
FCUS.forEach((fcus, i) => fcus.forEach((f) => X.running(f.g, (r, st) => st.floors[i])));
X.start();
