// 场景 02：风冷模块类小机房。剖开的小楼：1F～3F 各一间客房，屋面两台风冷模块 + 水泵 + 控制柜。
import { createExhibit, THREE, ease } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, DRAIN, CABLE, building, airCooledModule, pump, ceilingFcu, guestRoom, valveBody, actuator, pipeSensor, tee, pipe, block, cyl, label } from "../../src/equipment.js";
import * as M from "./model.mjs";

const fmt = (v, d = 1) => v.toFixed(d);
const X = createExhibit({
  modes: M.MODES,
  state: { outdoor: 30, rooms: [true, true, true] },
  view: { pos: [24, 17, 30], target: [-0.6, 7.2, 0] },
  inputs: [
    { type: "range", key: "outdoor", label: "室外温度", min: 22, max: 36, unit: " ℃" },
    { type: "toggles", key: "rooms", labels: ["1F 客房", "2F 客房", "3F 客房"], on: "空调开", off: "空调关" },
  ],
  legend: ["供水", "回水", "送风", "冷凝水", "通讯线"],
  baseline: M.baseline,
  solve: (st) => {
    const r = M.solve(st);
    return {
      ...r,
      flowSpeed: r.hz / 50,
      stats: [
        ["出水温度", `${fmt(r.lwt)} ℃`],
        ["水泵", r.hz ? `${fmt(r.hz, 0)} Hz` : "停"],
        ["总电功率", `${fmt(r.totalKw)} kW`],
      ],
      screens: { w01: `${fmt(r.lwt)} ℃`, vfd: `${r.hz ? fmt(r.hz) : "0.0"} Hz`, ...Object.fromEntries(st.rooms.map((on, i) => [`room${i}`, on ? `${M.ROOM_SET} ℃` : "关"])) },
    };
  },
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

const X0 = -6, X1 = 6;
const FLOORS = [4.25, 7.55, 10.85];
const ROOF = 14.15;
const R = 0.09, RB = 0.05;
const RISER_S = [4.3, -2.8], RISER_R = [4.3, -1.9];
const PIPE_DY = 2.68;
const HDR_Z = -0.45;

building(world, { floors: FLOORS.map((y) => ({ y })), roof: ROOF });
[["1F · 客房", FLOORS[0]], ["2F · 客房", FLOORS[1]], ["3F · 客房", FLOORS[2]], ["屋面 · 主机", ROOF]].forEach(([t, y]) => label(world, t, [X0 - 0.2, y + 0.35, 3.1], "tag tag-floor"));

// ---------- 客房：卧式暗装风机盘管 + F18G ----------
const FCUS = [];
const RISER_D = [4.85, -2.2];
FLOORS.forEach((y, i) => {
  guestRoom(world, -3.2, y);
  const fcu = ceilingFcu(world, [2.45, y, -2.65]);
  fcu.air = airFlow(fcu.outlet);
  FCUS.push(fcu);
  focusable(fcu.g, { dir: [0.3, -0.25, 1], dist: 3, lift: -0.4 });
  pipe(world, [fcu.drain, [3.15, y + 2.5, -2.7], [3.15, y + 2.5, RISER_D[1]], [RISER_D[0], y + 2.46, RISER_D[1]]], 0.025, DRAIN);
  block(world, [1.42, y + 1.35, -3.0], [1.58, y + 1.51, -2.99], MAT.panel);
  const t = piece("F18G");
  t.position.set(1.5, y + 1.33, -2.99);
  t.add(X.product("F18G", 1.6));
  t.userData.label = tag(t, `F18G <b data-screen="room${i}">26 ℃</b>`, [0, 0.32, 0.05]);
  focusable(t, { dir: [0.15, 0.1, 1], dist: 0.9, tag: t.userData.label });
});
{
  const g = piece("4G温湿度");
  g.position.set(-1.2, FLOORS[1] + 0.55, -2.8);
  g.add(X.product("4G温湿度", 2));
  g.userData.tag = tag(g, "4G 温湿度", [0, 0.35, 0]);
  focusable(g, { dir: [0.4, 0.6, 1], dist: 1.1, tag: g.userData.tag });
}

// ---------- 屋面：两台风冷模块 ----------
const MODS = [-2.8].map((x) => {
  const m = airCooledModule(world, [x, ROOF + 0.16, -1.6]);
  m.tagObj = label(m.g, "主机 · 风冷模块", [0, 2.7, 0], "tag tag-main");
  focusable(m.g, { dir: [0.35, 0.45, 1], dist: 5.2, lift: 0.3, tag: m.tagObj });
  return m;
});

// ---------- 屋面：冷冻水泵 ----------
const PUMPS = [pump(world, [2.0, ROOF, -1.2])];
PUMPS.forEach((p) => {
  p.tagObj = label(p.g, "冷冻水泵", [0, 0.9, 0], "tag tag-dim");
  focusable(p.g, { dir: [0.6, 0.55, 1], dist: 3.2, tag: p.tagObj });
});

// ---------- 水管 ----------
const [p1] = MODS.map((m) => m.ports);
const inl = PUMPS[0].inlet;
const o1 = PUMPS[0].outlet;
const roofH = ROOF + 0.6;

// 模块供水 → 水泵进口
// 模块供水口朝 +z → 前廊 z=0.2 → 降高 → 沿泵体左侧 x=0.8 向南 → 沿 +x 接进口
const SUP_HDR_Z = 0.2;
pipe(world, [
  p1.sup,
  [p1.sup[0], p1.sup[1], SUP_HDR_Z],
  [p1.sup[0], inl[1], SUP_HDR_Z],
  [0.8, inl[1], SUP_HDR_Z],
  [0.8, inl[1], inl[2]],
  inl,
], R, SUP);

// 水泵出口 → 立管向下（出口朝 +y，先向上离开泵体）
pipe(world, [
  o1,
  [o1[0], roofH, o1[2]],
  [o1[0], roofH, RISER_S[1]],
  [RISER_S[0], roofH, RISER_S[1]],
  [RISER_S[0], FLOORS[0] + PIPE_DY, RISER_S[1]],
], R, SUP);
FLOORS.forEach((y, i) => {
  pipe(world, [[RISER_S[0], y + PIPE_DY, RISER_S[1]], [3.0, y + PIPE_DY, RISER_S[1]]], RB, SUP, { circuit: `room${i}` });
  if (!i) return;
  tee(world, [RISER_S[0], y + PIPE_DY, RISER_S[1]], SUP);
});

// 各层回水 → 立管向上 → 模块回水口
const VALVES = [];
FLOORS.forEach((y, i) => {
  const yr = y + PIPE_DY;
  const branch = [[3.0, yr, -2.5], [3.75, yr, -2.5], [3.75, yr, RISER_R[1]], [RISER_R[0], yr, RISER_R[1]]];
  pipe(world, branch, RB, RET, { circuit: `room${i}` });
  tee(world, [RISER_R[0], yr, RISER_R[1]], RET);
  const top = valveBody(world, [3.75, yr, (-2.5 + RISER_R[1]) / 2]);
  const g = piece("FQ71A");
  g.position.set(...top);
  const a = actuator(g, [0, 0, 0]);
  VALVES.push(a.pointer);
  if (i === 1) g.userData.tag = tag(g, "FQ71A 阀门控制器", [0, 0.35, 0]);
  focusable(g, { dir: [1, 0.5, 0.8], dist: 1.2, tag: g.userData.tag });
});
// 回水立管 → 屋面 → 模块回水口
// 走泵后侧 z=-1.9（泵体 z 范围 -1.6~-0.8，z=-1.9 在泵后，与供水 z=0.2 分开不重叠）
// 回水口朝 +z，最后一段沿 +z 接入
pipe(world, [
  [RISER_R[0], FLOORS[2] + PIPE_DY, RISER_R[1]],
  [RISER_R[0], roofH, RISER_R[1]],
  [p1.ret[0], roofH, RISER_R[1]],
  [p1.ret[0], p1.ret[1], RISER_R[1]],
  p1.ret,
], R, RET);

pipe(world, [[RISER_D[0], FLOORS[2] + 2.46, RISER_D[1]], [RISER_D[0], 0.05, RISER_D[1]]], 0.035, DRAIN);
label(world, "冷凝水立管", [RISER_D[0], FLOORS[0] + 1.6, RISER_D[1]], "tag tag-dim");
for (const [x, y, z] of [[RISER_S[0], FLOORS[1] + 1.2, RISER_S[1]], [RISER_R[0], FLOORS[0] - 0.9, RISER_R[1]]]) {
  const g = piece("温度传感器");
  g.position.set(x, y, z);
  pipeSensor(g, [0, 0, 0], { dir: [0, 0, 1] });
  focusable(g, { dir: [1, 0.3, 1], dist: 1.4 });
}
pieces0("温度传感器").userData.tag = tag(pieces0("温度传感器"), "温度传感器", [0, 0.2, 0.3]);
function pieces0(name) {
  return X.pieces[name][0];
}

// ---------- 屋面控制柜 ----------
const ROOF_CAB = cabinet({ at: [0.75, ROOF + 0.55, -2.5], w: 0.6, h: 0.75, d: 0.4, stand: 0.55, plate: ["屋面群控", "控制柜"] });
din(ROOF_CAB, "W01G", [0, 0.16], { scale: 3, text: `W01G 水机控制器 <b data-screen="w01">7.0 ℃</b>`, labelAt: [0, 0.4, 0.2] });
cyl(ROOF_CAB.g, 0.012, 0.3, [0.2, 0.92, 0], MAT.dark, { segments: 8 });
pipe(world, [[0.75, ROOF + 0.55, -2.55], [0.75, ROOF + 0.03, -2.55], [-1.59, ROOF + 0.03, -2.55], [-1.59, ROOF + 0.03, -1.42], [-1.59, ROOF + 1.33, -1.42]], 0.012, CABLE);

const CAB = cabinet({ at: [2.5, ROOF + 0.55, -2.5], w: 1.3, h: 1.45, d: 0.36, rails: [0.42, 0.9] });
{
  const vfd = piece("变频器", CAB.inside);
  vfd.position.set(-0.4, 0.2, 0.012);
  vfd.userData.lift = 0.12;
  vfd.userData.cabinet = CAB;
  CAB.products.add("变频器");
  vfd.add(X.product("变频器", 2.2));
  vfd.userData.label = tag(vfd, `变频器 <b data-screen="vfd">50.0 Hz</b>`, [0, 0.62, 0.4]);
  din(CAB, "FQ22", [-0.08, 0.96], { text: "FQ22 IO管理单元", labelAt: [-0.04, 0.34, 0.2] });
  din(CAB, "FQ23", [0.12, 0.96], { text: "FQ23 IO管理单元", labelAt: [0.02, 0.4, 0.2] });
  din(CAB, "FQ24", [0.38, 0.96], { text: "FQ24 电机控制器", labelAt: [0.04, 0.34, 0.2] });
  din(CAB, "FQ31", [-0.02, 0.48], { text: "FQ31 万能通讯模块", labelAt: [-0.04, -0.06, 0.2] });
  din(CAB, "FQ32", [0.14, 0.48], { text: "FQ32 万能通讯模块", labelAt: [0.12, 0.44, 0.2] });
}
// 控制柜 → 水泵通讯线
pipe(world, [[2.5, ROOF + 0.55, -2.5], [2.5, ROOF + 0.03, -2.5], [o1[0], ROOF + 0.03, o1[2]]], 0.018, CABLE);

// ---------- 动画 ----------
const fans = MODS.flatMap((m, i) => m.rotors.map((rotor) => ({ rotor, i, v: 0 })));
const open = VALVES.map(() => 1);
onFrame((dt, r, st) => {
  for (const f of fans) (f.v = ease(f.v, f.i < r.modules ? 9 : 0, dt, 1.2)), (f.rotor.rotation.y += f.v * dt);
  VALVES.forEach((p, i) => ((open[i] = ease(open[i], r.valves[i] ? 1 : 0, dt, 0.6)), (p.rotation.y = (1 - open[i]) * (Math.PI / 2))));
  FCUS.forEach((f, i) => {
    const on = st.rooms[i] && r.pumpOn;
    f.led.material.emissiveIntensity = on ? 2 : 0;
    f.air(dt, on);
  });
});
FLOORS.forEach((_, i) => X.flowing(`room${i}`, (r) => r.pumpOn && r.valves[i]));
X.running(PUMPS[0].g, (r) => r.hz > 0, { on: "#2f6fd8" });
MODS.forEach((m) => X.running(m.g, (r) => r.modules > 0));
FCUS.forEach((f, i) => X.running(f.g, (r, st) => st.rooms[i] && r.pumpOn));
X.start();
void THREE;
