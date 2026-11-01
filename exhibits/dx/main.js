// 场景 07：直膨机控制。三层办公，每层一台吊顶风管机（直膨式，冷媒直接在内机盘管里蒸发），屋面三台外机，冷媒铜管走管井。
// 每层墙上一台 B25LG 风管机控制器，桌上一只 4G 温湿度计；方案 2 在 1F 控制柜里加 FQ12 小型边缘终端做本地闭环。
// 教学示意参数：每层冷负荷 8 kW（室外 35 ℃），室外 20 ℃ 时约 30%；机组 COP 3.2（室外 35 ℃），每凉 1 ℃ 约升 3%。
// 云端轮询 5 分钟一次，房间温度波动约 ±1.5 ℃；本地闭环 30 秒一次，约 ±0.5 ℃。
import { createExhibit, ease, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, REFRIG, CABLE, building, outdoorUnit, ductedUnit, officeDesk, pipe, block, cyl, label } from "../../src/equipment.js";

const MODES = [
  { id: 1, name: "主机搭配末端 4G 温度", targets: ["A","B","F"], products: ["B25LG", "4G温湿度"], rule: "4G 温湿度计把房间温度传到云端，云端按温度和人员给 B25LG 下开关机、设定温度指令" },
  { id: 2, name: "本地闭环控制策略", targets: ["B","C","F"], products: ["B25LG", "FQ12", "4G温湿度"], rule: "FQ12 在现场跑控制策略：人走关机、按房间温度调设定值；断网也照常运行，联网后再同步到云端" },
];
const fmt = (v, d = 1) => v.toFixed(d);
const loadOf = (out) => 8 * clamp(0.3 + (0.7 * (out - 20)) / 15, 0.15, 1.1);
const copOf = (out) => 3.2 * (1 + 0.03 * (35 - out));

function solve(st) {
  const local = st.mode === 2;
  const reachable = local || st.cloud; // 方案 1 断网后指令下不去，内机保持断网前的状态（都在开）
  const run = st.people.map((p) => (reachable ? p : true));
  const load = loadOf(st.outdoor);
  const cop = copOf(st.outdoor);
  const kw = run.map((on, i) => (on ? (st.people[i] ? load : load * 0.75) / cop : 0));
  const wasted = run.map((on, i) => on && !st.people[i]);
  const swing = local ? 0.5 : st.cloud ? 1.5 : 2.5;
  return { run, kw, wasted, swing, load, cop, totalKw: kw.reduce((a, b) => a + b, 0) };
}

const X = createExhibit({
  modes: MODES,
  state: { outdoor: 32, people: [true, false, true], cloud: true },
  view: { pos: [24, 15, 30], target: [-0.6, 6.2, 0] },
  inputs: [
    { type: "range", key: "outdoor", label: "室外温度", min: 24, max: 38, unit: " ℃" },
    { type: "toggles", key: "people", labels: ["1F", "2F", "3F"], on: "有人", off: "人走了" },
    { type: "button", key: "cloud", label: "云端连接", on: "在线（点击断网）", off: "断网中（点击恢复）" },
  ],
  legend: ["冷媒管", "送风", "通讯线"],
  baseline: (st) => solve({ ...st, mode: 1, cloud: false }).totalKw,
  baselineLabel: "节能",
  solve: (st) => {
    const r = solve(st);
    return {
      ...r,
      flowSpeed: r.run.filter(Boolean).length / 3,
      stats: [
        ["控制在哪儿跑", st.mode === 2 ? "现场 FQ12" : st.cloud ? "云端" : "云端（已断网）"],
        ["人走没关的空调", `${r.wasted.filter(Boolean).length} 台`],
        ["空调电功率", `${fmt(r.totalKw)} kW`],
      ],
      screens: {
        ...Object.fromEntries(r.run.map((on, i) => [`b${i}`, on ? "开 26 ℃" : "关"])),
        ...Object.fromEntries(st.people.map((p, i) => [`t${i}`, `${fmt(r.run[i] ? 26 : clamp(st.outdoor - 3, 26, 34))} ℃`])),
        fq12: st.cloud ? "本地闭环 · 已同步" : "本地闭环 · 断网自治",
        cloud: st.cloud ? "云端在线" : "云端断开",
      },
    };
  },
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

const FLOORS = [0, 3.3, 6.6];
const ROOF = 9.9;
building(world, { floors: FLOORS.map((y) => ({ y })), roof: ROOF, b1: false });
[...FLOORS.map((y, i) => [`${i + 1}F · 办公`, y]), ["屋面 · 外机", ROOF]].forEach(([t, y]) => label(world, t, [-6.2, y + 0.35, 3.1], "tag tag-floor"));

const UNITS = [];
FLOORS.forEach((y, i) => {
  [-4.6, -2.4].forEach((x) => officeDesk(world, x, y, -1.2));
  const u = ductedUnit(world, [0.6, y, -2.5], { slabUnder: 3.3 - 0.33 });
  u.air = airFlow(u.outlet);
  u.tagObj = tag(u.g, `${i + 1}F 风管机`, [0, 0.55, 0.5], "tag tag-main");
  focusable(u.g, { dir: [0.3, -0.2, 1], dist: 3, lift: -0.3, tag: u.tagObj });
  UNITS.push(u);
  // B25LG 控制器（墙上）
  const b = piece("B25LG");
  b.position.set(2.4, y + 1.35, -2.99);
  b.add(X.product("B25LG", 2.2));
  b.userData.tag = tag(b, `B25LG <b data-screen="b${i}"></b>`, [0, 0.36, 0.05]);
  focusable(b, { dir: [0.1, 0.1, 1], dist: 0.9, tag: b.userData.tag });
  // 4G 温湿度计（桌上）
  const t = piece("4G温湿度");
  t.position.set(-3.7, y + 0.75, -1.1);
  t.add(X.product("4G温湿度", 2));
  t.userData.tag = tag(t, `4G 温湿度 <b data-screen="t${i}"></b>`, [0, 0.36, 0]);
  focusable(t, { dir: [0.3, 0.5, 1], dist: 1.1, tag: t.userData.tag });
  // 冷媒铜管（气管粗、液管细）：内机 → 管井 → 屋面
  const top = y + 3.3 - 0.33 - 0.15;
  // 每层一对：气管粗、液管细，各走自己的立管（x 错开），到屋面后沿外机背后走到各自外机
  for (const [k, r] of [[0, 0.035], [1, 0.02]]) {
    // 低层立管在外侧（x 大），这样高层的水平管不会穿过低层立管；液管比气管低 7 cm，避免和气管交叉
    const xr = 4.5 - 0.3 * i + 0.12 * k, yr = ROOF + 0.35 + 0.14 * i + 0.07 * k, zr = k ? -2.75 : -2.87, zp = k ? -2.4 : -2.6;
    const xo = [-3.6, -1.4, 0.8][i] + (k ? 0.15 : -0.15);
    pipe(world, [[1.2, top, zp], [xr, top, zp], [xr, yr, zp], [xr, yr, zr], [xo, yr, zr], [xo, yr, -2.6]], r, REFRIG, { circuit: `u${i}` });
  }
  // 内机到 B25LG 的通讯线
  pipe(world, [[1.2, top + 0.05, -2.75], [2.4, top + 0.05, -2.75], [2.4, top + 0.05, -2.95], [2.4, y + 1.53, -2.95]], 0.008, CABLE);
});
// 屋面外机
const ODU = [-3.6, -1.4, 0.8].map((x, i) => {
  const o = outdoorUnit(world, [x, ROOF + 0.1, -2.4], { w: 1.0, h: 0.8, d: 0.4 });
  label(o.g, `${i + 1}F 外机`, [0, 1.05, 0], "tag tag-dim");
  // 屋面铜管：立管顶 → 外机侧面
  return o;
});
// 1F 控制柜：FQ12（方案 2）
const CAB = cabinet({ at: [-5.84, 0.9, 1.0], rotY: Math.PI / 2, w: 0.7, h: 0.8, d: 0.3, plate: ["本地闭环", "控制柜"] });
din(CAB, "FQ12", [0, 0.2], { scale: 2.6, text: `FQ12 小型边缘终端 <b data-screen="fq12"></b>`, labelAt: [0, 0.4, 0.25] });
const cloudTag = tag(world, `☁ <b data-screen="cloud"></b>`, [-1.4, ROOF + 3.2, 0], "tag tag-main");

const v = ODU.map(() => 0);
onFrame((dt, r, st) => {
  ODU.forEach((o, i) => ((v[i] = ease(v[i], r.run[i] ? 12 : 0, dt, 1)), o.rotors.forEach((rt) => (rt.rotor.rotation.z += v[i] * dt))));
  UNITS.forEach((u, i) => {
    u.air(dt, r.run[i]);
    u.led.material.emissiveIntensity = r.run[i] ? 2 : 0;
    u.tagObj.element.classList.toggle("tag-alarm", r.wasted[i]);
  });
  cloudTag.element.classList.toggle("tag-alarm", !st.cloud);
});
// 运行时彩色、停止时灰黑；关机楼层的冷媒管不流动
FLOORS.forEach((_, i) => X.flowing(`u${i}`, (r) => r.run[i]));
ODU.forEach((o, i) => X.running(o.g, (r) => r.run[i]));
UNITS.forEach((u, i) => X.running(u.g, (r) => r.run[i]));
X.start();

