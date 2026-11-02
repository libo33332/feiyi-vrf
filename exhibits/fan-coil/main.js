// 场景 10：风管机控制。三层办公楼，每层一台风冷吊顶风管机（接冷冻水盘管），B25LG 做就地控制器。
// 方案 1：B25LG 云端管理；方案 2：B25LG + FQ12 本地闭环（CO₂ / 人员）。
// 注：此场景风管机使用冷冻水盘管（非直膨），对应建筑楼层型集中式系统。
import { createExhibit, ease, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, CABLE, building, ductedUnit, officeDesk, pipe, block, label } from "../../src/equipment.js";

const MODES = [
  { id: 1, name: "B25LG 云端统一管控", targets: ["A","B","F"], products: ["B25LG"], rule: "B25LG 读开关、阀位、风量信号，云端按时间表 / 人员远程下达指令；周末节假日一键全关" },
  { id: 2, name: "B25LG + FQ12 本地闭环", targets: ["E","F"], products: ["B25LG", "FQ12"], rule: "FQ12 在本地跑 CO₂ / 温度闭环策略；联网上报，断网自治" },
];

const fmt = (v, d = 1) => v.toFixed(d);
const loadOf = (out) => 6 * clamp(0.25 + 0.75 * (out - 18) / 17, 0.1, 1.1);

function solve(st) {
  const local = st.mode === 2;
  const ctrl = local || st.cloud;
  const run = st.people.map((p) => ctrl ? p : true);
  const load = loadOf(st.outdoor);
  const kw = run.map((on, i) => on ? (st.people[i] ? load : load * 0.8) : 0);
  const totalKw = kw.reduce((a, b) => a + b, 0);
  const wasted = run.map((on, i) => on && !st.people[i]);
  return {
    run, kw, wasted, totalKw,
    flowSpeed: run.filter(Boolean).length / 3,
    stats: [
      ["控制位置", local ? "本地 FQ12" : st.cloud ? "云端" : "云端（断网）"],
      ["冷冻水总量", `${fmt(totalKw, 0)} kW`],
      ["无人空转", `${wasted.filter(Boolean).length} 台`],
    ],
    screens: {
      ...Object.fromEntries(run.map((on, i) => [`b${i}`, on ? "运行 26℃" : "关"])),
      cloud: st.cloud ? "云端在线" : "已断网",
    },
  };
}

const X = createExhibit({
  modes: MODES,
  state: { outdoor: 30, people: [true, false, true], cloud: true },
  view: { pos: [22, 14, 28], target: [-0.5, 5.5, 0] },
  inputs: [
    { type: "range", key: "outdoor", label: "室外温度", min: 20, max: 38, unit: " ℃" },
    { type: "toggles", key: "people", labels: ["1F", "2F", "3F"], on: "有人", off: "人走了" },
    { type: "button", key: "cloud", label: "云端连接", on: "在线（点击断网）", off: "断网中（点击恢复）" },
  ],
  legend: ["冷冻水供水", "冷冻水回水", "通讯线"],
  solve,
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

const FLOORS = [0, 3.3, 6.6];
const ROOF = 9.9;
building(world, { floors: FLOORS.map((y) => ({ y })), roof: ROOF, b1: false });
FLOORS.forEach((y, i) => label(world, `${i + 1}F · 办公`, [-6.2, y + 0.35, 3.1], "tag tag-floor"));

const UNITS = [];
FLOORS.forEach((y, i) => {
  [-4.2, -2.2].forEach((x) => officeDesk(world, x, y, -1.2));

  // 吊顶风管机
  const u = ductedUnit(world, [0.4, y, -2.5], { slabUnder: 3.3 - 0.33 });
  u.air = airFlow(u.outlet);
  const uTag = tag(u.g, `${i + 1}F 风管机 <b data-screen="b${i}"></b>`, [0, 0.55, 0.5], "tag tag-main");
  focusable(u.g, { dir: [0.3, -0.2, 1], dist: 3, lift: -0.3, tag: uTag });
  UNITS.push(u);

  // B25LG 控制器
  const b = piece("B25LG");
  b.position.set(2.2, y + 1.35, -2.99);
  b.add(X.product("B25LG", 2.2));
  const bTag = tag(b, `B25LG <b data-screen="b${i}"></b>`, [0, 0.36, 0.05]);
  focusable(b, { dir: [0.1, 0.1, 1], dist: 0.9, tag: bTag });

  // 冷冻水支管（水平至吊顶机）
  pipe(world, [[-5.0, y + 3.0, -2.5], [0.4, y + 3.0, -2.5]], 0.04, SUP, { circuit: `fcs${i}` });
  pipe(world, [[0.4, y + 3.0, -2.5], [-5.0, y + 2.85, -2.5]], 0.04, RET, { circuit: `fcr${i}` });
  X.flowing(`fcs${i}`, (r) => r.run[i]);
  X.flowing(`fcr${i}`, (r) => r.run[i]);

  // 通讯线
  pipe(world, [[2.2, y + 1.5, -2.95], [2.2, y + 3.05, -2.95], [-5.0, y + 3.05, -2.95]], 0.008, CABLE);
});

// 立管（冷冻水）
pipe(world, [[-5.0, FLOORS[0] + 3.0, -2.5], [-5.0, FLOORS[FLOORS.length - 1] + 3.0, -2.5]], 0.05, SUP);
pipe(world, [[-5.0, FLOORS[0] + 2.85, -2.5], [-5.0, FLOORS[FLOORS.length - 1] + 2.85, -2.5]], 0.05, RET);

// 1F 控制柜（FQ12 本地闭环）
const CAB = cabinet({ at: [-5.6, 0.7, 0.8], rotY: Math.PI / 2, w: 0.6, h: 0.7, d: 0.25, plate: ["本地闭环", "控制"] });
din(CAB, "FQ12", [0, 0.15], { scale: 2.6, text: "FQ12 本地闭环" });

tag(world, `☁ <b data-screen="cloud"></b>`, [-1.0, ROOF + 2.8, 0], "tag tag-main");

onFrame((dt, r) => {
  UNITS.forEach((u, i) => {
    u.air(dt, r.run[i]);
    if (u.led) u.led.material.emissiveIntensity = r.run[i] ? 2 : 0;
  });
});
UNITS.forEach((u, i) => X.running(u.g, (r) => r.run[i]));
X.start();
