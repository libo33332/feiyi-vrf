// 场景 12：分体机控制。三层酒店客房，每间一台挂墙分体机，FD01G 接红外信号控制器，接管遥控协议。
// 方案 1：FD01G 云端控制（4G 温湿度可选）；方案 2：FD01G + FQ12 本地闭环，断网自治。
import { createExhibit, ease, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, REFRIG, CABLE, building, wallSplit, outdoorUnit, officeDesk, pipe, block, label } from "../../src/equipment.js";

const MODES = [
  { id: 1, name: "红外接管 + 云端控制", targets: ["A","B","F"], products: ["FD01G"], rule: "FD01G 学习遥控器红外码，云端下发开关机和温度指令；无需改动分体机本身任何线路" },
  { id: 2, name: "红外接管 + 本地闭环", targets: ["E","F"], products: ["FD01G", "FQ12"], rule: "FQ12 在本地跑逻辑：人走 30 s 后关机，房间温度到设定值后调到低档；断网也持续运行" },
];

const loadOf = (out) => 2.5 * clamp(0.3 + (0.7 * (out - 20)) / 15, 0.1, 1.1);
const copOf = (out) => 3.0 * (1 + 0.03 * (35 - out));
const fmt = (v, d = 1) => v.toFixed(d);

function solve(st) {
  const local = st.mode === 2;
  const run = st.people.map((p) => local ? p : (st.cloud ? p : true));
  const load = loadOf(st.outdoor);
  const cop = copOf(st.outdoor);
  const kw = run.map((on, i) => on ? (st.people[i] ? load : load * 0.7) / cop : 0);
  const wasted = run.map((on, i) => on && !st.people[i]);
  const totalKw = kw.reduce((a, b) => a + b, 0);
  return {
    run, kw, wasted, totalKw,
    flowSpeed: run.filter(Boolean).length / 3,
    stats: [
      ["控制方式", local ? "本地闭环" : st.cloud ? "云端" : "云端（断网）"],
      ["空调电功率", `${fmt(totalKw)} kW`],
      ["无人空转", `${wasted.filter(Boolean).length} 台`],
    ],
    screens: {
      ...Object.fromEntries(run.map((on, i) => [`r${i}`, on ? "运行 26℃" : "关机"])),
      cloud: st.cloud ? "云端在线" : "已断网",
    },
  };
}

const X = createExhibit({
  modes: MODES,
  state: { outdoor: 32, people: [true, false, true], cloud: true },
  view: { pos: [22, 14, 28], target: [-0.4, 4.8, 0] },
  inputs: [
    { type: "range", key: "outdoor", label: "室外温度", min: 24, max: 38, unit: " ℃" },
    { type: "toggles", key: "people", labels: ["1F", "2F", "3F"], on: "有人", off: "人走了" },
    { type: "button", key: "cloud", label: "云端连接", on: "在线（点击断网）", off: "断网中（点击恢复）" },
  ],
  legend: ["冷媒管", "通讯线"],
  solve,
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

const FLOORS = [0, 3.3, 6.6];
const ROOF = 9.9;
building(world, { floors: FLOORS.map((y) => ({ y })), roof: ROOF, b1: false });
FLOORS.forEach((y, i) => label(world, `${i + 1}F · 客房`, [-6.2, y + 0.35, 3.1], "tag tag-floor"));

const UNITS = [];
const ODU = [];

FLOORS.forEach((y, i) => {
  // 办公桌
  [-4.0, -2.0].forEach((x) => officeDesk(world, x, y, -1.2));

  // 挂墙分体机（内机）
  const ws = wallSplit(world, [-0.3, y + 2.1, -2.95]);
  const wsTag = tag(ws.g, `${i + 1}F 分体机 <b data-screen="r${i}"></b>`, [0, 0.55, 0.3], "tag tag-main");
  focusable(ws.g, { dir: [0, 0.2, 1], dist: 2.0, tag: wsTag });
  UNITS.push(ws);

  // FD01G 控制器（挂在内机旁边）
  const fd = piece("FD01G");
  fd.position.set(1.2, y + 2.0, -2.99);
  fd.add(X.product("FD01G", 2.2));
  const fdTag = tag(fd, `FD01G <b data-screen="r${i}"></b>`, [0, 0.36, 0.05]);
  focusable(fd, { dir: [0.1, 0.1, 1], dist: 0.9, tag: fdTag });

  // 冷媒管（内机 → 管井 → 屋面）
  const xr = 4.2 + 0.1 * i;
  pipe(world, [[-0.3, y + 2.3, -2.85], [xr, y + 2.3, -2.85], [xr, ROOF + 0.3 + 0.12 * i, -2.85]], 0.03, REFRIG, { circuit: `r${i}` });
  pipe(world, [[1.2, y + 2.0, -2.95], [1.2, y + 0.1, -2.95], [4.6, y + 0.1, -2.95]], 0.008, CABLE);
});

// 屋面外机
[-3.0, -0.8, 1.4].forEach((x, i) => {
  const o = outdoorUnit(world, [x, ROOF + 0.1, -2.4], { w: 0.9, h: 0.7, d: 0.36 });
  label(o.g, `${i + 1}F 外机`, [0, 0.9, 0], "tag tag-dim");
  ODU.push(o);
  // 立管顶到外机
  pipe(world, [[4.2 + 0.1 * i, ROOF + 0.3 + 0.12 * i, -2.85], [x, ROOF + 0.3 + 0.12 * i, -2.85], [x, ROOF + 0.3 + 0.12 * i, -2.5]], 0.03, REFRIG);
});

// 1F 控制柜（方案 2 FQ12）
const CAB = cabinet({ at: [-5.6, 0.7, 1.0], rotY: Math.PI / 2, w: 0.6, h: 0.7, d: 0.25, plate: ["本地闭环", "控制"] });
din(CAB, "FQ12", [0, 0.15], { scale: 2.6, text: "FQ12 本地闭环" });

const cloudTag = tag(world, `☁ <b data-screen="cloud"></b>`, [-1.0, ROOF + 3.2, 0], "tag tag-main");

const v = ODU.map(() => 0);
onFrame((dt, r) => {
  UNITS.forEach((u, i) => u.led && (u.led.material.emissiveIntensity = r.run[i] ? 2 : 0));
  ODU.forEach((o, i) => {
    v[i] = ease(v[i], r.run[i] ? 10 : 0, dt, 1);
    o.rotors?.forEach((rt) => (rt.rotor.rotation.z += v[i] * dt));
  });
});
FLOORS.forEach((_, i) => X.flowing(`r${i}`, (r) => r.run[i]));
ODU.forEach((o, i) => X.running(o.g, (r) => r.run[i]));
X.start();
