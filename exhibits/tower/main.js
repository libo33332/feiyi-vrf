// 场景 04：冷却塔控制。屋面三台横流冷却塔，B1 一台水冷主机、一台冷却水泵、一台冷冻水泵，冷冻水送 1F、2F 风机盘管。
// 冷却水：塔底集水盘 → 下行立管 → 冷却泵 → 主机冷凝器 → 上行立管 → 塔顶布水。
// 教学示意参数：主机冷量 1000 kW；冷却塔逼近度（出塔水温 − 湿球）在满负荷、风机全开时 4 ℃，
// 风量减少时按 风量^0.6 变大；主机 COP 5.5（冷却水 30 ℃），冷却水每降 1 ℃ COP 约升 2%；单台塔风机 5.5 kW，P ∝ n³。
// 冷却水设定温度按湿球温度重设：湿球 + 3.5 ℃，不低于 26 ℃（再低主机得不偿失，也有最低冷凝压力要求）。
import { createExhibit, ease, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, COOL_S, COOL_R, CABLE, building, chiller, pump, coolingTower, officeDesk, ceilingFcu, pipeSensor, tee, pipe, block, cyl, label } from "../../src/equipment.js";

const Q = 1000, FAN_KW = 5.5, COP0 = 5.5;
const MODES = [
  { id: 1, name: "室外温湿度 + 冷却回水温度控制风机启停", targets: ["B","C","F"], products: ["FQ24", "FQ31", "FQ32", "FQ22", "FQ23", "4G温湿度", "温度传感器"], rule: "4G 温湿度计测湿球温度、算出冷却水设定值；出塔水温高于设定就多开一台风机，低了就停一台" },
  { id: 2, name: "天气预报 + 冷却回水温度控制风机启停", targets: ["F"], products: ["FQ24", "FQ31", "FQ32", "FQ22", "FQ23", "温度传感器"], rule: "不装室外传感器，按天气预报的湿球温度提前一小时加减风机，避免水温先超标再追" },
  { id: 3, name: "风机启停 + 变频控制", targets: ["B","C","F"], products: ["FQ24", "FQ31", "FQ32", "FQ22", "FQ23", "4G温湿度", "变频器", "温度传感器"], rule: "三台风机一起开、一起降频，把出塔水温稳在设定值；风量相同时三台慢转比一台快转省电得多" },
];
const fmt = (v, d = 1) => v.toFixed(d);
const approach = (lr, f) => clamp((4 * lr) / Math.max(f, 0.12) ** 0.6, 1.5, 14);

function solve(st) {
  const lr = st.load / 100;
  const wb = st.mode === 2 ? st.wb + 1 : st.wb; // 方案 2 用预报（一小时后约高 1 ℃）提前动作
  const set = Math.max(st.wb + 3.5, 26);
  let speeds = [1, 1, 1];
  if (st.mode === 1 || st.mode === 2) {
    let n = 3;
    for (let k = 0; k <= 3; k++) if (wb + approach(lr, k / 3) <= Math.max(wb + 3.5, 26)) { n = k; break; }
    speeds = [0, 1, 2].map((i) => (i < n ? 1 : 0));
  }
  if (st.mode === 3) {
    const s = clamp(((4 * lr) / Math.max(set - st.wb, 1.5)) ** (1 / 0.6), 0.4, 1);
    speeds = [s, s, s];
  }
  if (st.mode === 0) speeds = [1, 1, 1];
  const f = speeds.reduce((a, b) => a + b, 0) / 3;
  const tOut = st.wb + approach(lr, f);
  const cop = COP0 * (1 + 0.02 * (30 - tOut));
  const chillerKw = (lr * Q) / cop;
  const fanKw = speeds.reduce((sum, s) => sum + FAN_KW * s ** 3, 0);
  return { lr, set, speeds, tOut, tIn: tOut + 5 * lr, cop, chillerKw, fanKw, chillers: lr > 0.5 ? 2 : 1, totalKw: chillerKw + fanKw };
}

const X = createExhibit({
  modes: MODES,
  state: { wb: 24, load: 70 },
  view: { pos: [27, 21, 34], target: [-0.4, 7.4, -0.6] },
  inputs: [
    { type: "range", key: "wb", label: "室外湿球温度", min: 16, max: 28, unit: " ℃" },
    { type: "range", key: "load", label: "主机负荷率", min: 30, max: 100, step: 5, unit: " %" },
  ],
  legend: ["冷却水", "冷却回水", "供水", "回水", "通讯线"],
  baseline: (st) => solve({ ...st, mode: 0 }).totalKw,
  baselineLabel: "比定频省",
  solve: (st) => {
    const r = solve(st);
    return {
      ...r,
      flowSpeed: 0.6 + 0.4 * r.lr,
      stats: [
        ["出塔水温 / 设定", `${fmt(r.tOut)} / ${fmt(r.set)} ℃`],
        ["风机", r.speeds.map((s) => (s > 0 ? `${fmt(50 * s, 0)}Hz` : "停")).join(" · ")],
        ["主机 + 风机电功率", `${fmt(r.totalKw, 0)} kW`],
      ],
      screens: {
        tout: `${fmt(r.tOut)} ℃`,
        wb: `湿球 ${st.wb} ℃`,
        fc: `1 小时后湿球 ${st.wb + 1} ℃`,
        ...Object.fromEntries(r.speeds.map((s, i) => [`t${i}`, s > 0 ? `${fmt(50 * s, 0)} Hz` : "停"])),
        ...Object.fromEntries(r.speeds.map((s, i) => [`vfd${i}`, `${fmt(50 * s)} Hz`])),
      },
    };
  },
});
const { world, piece, tag, din, cabinet, focusable, onFrame } = X;

const FLOORS = [4.25, 7.55];
const ROOF = 10.85;
building(world, { floors: FLOORS.map((y) => ({ y })), roof: ROOF });
[["B1 · 制冷机房", 0], ["1F · 办公", FLOORS[0]], ["2F · 办公", FLOORS[1]], ["屋面 · 冷却塔", ROOF]].forEach(([t, y]) => label(world, t, [-6.2, y + 0.35, 3.1], "tag tag-floor"));
FLOORS.forEach((y) => [-4.6, -2.4, -0.2].forEach((x) => officeDesk(world, x, y, -1.4)));
const R = 0.11;

// ---------- 屋面三台冷却塔 ----------
const TX = [-3.6, -1.0, 1.6];
const TOWERS = TX.map((x, i) => {
  block(world, [x - 1.1, ROOF, -2.5], [x + 1.1, ROOF + 0.16, -0.3], MAT.conc);
  const t = coolingTower(world, [x, ROOF + 0.16, -1.4]);
  t.tagObj = tag(t.g, `${i + 1}# 冷却塔 <b data-screen="t${i}">停</b>`, [0, 3.3, 0], "tag tag-main");
  focusable(t.g, { dir: [0.4, 0.55, 1], dist: 5.5, tag: t.tagObj });
  return t;
});
// 回塔（主机 → 塔顶布水）：屋面集管在塔前上方
const HR = ROOF + 2.75;
const inZ = TOWERS[0].inlet[2];
pipe(world, [[-5.4, 0.77, -2.6], [-5.4, HR, -2.6], [-5.4, HR, inZ + 0.4], [TX[2] - 0.8, HR, inZ + 0.4]], R, COOL_R);
TOWERS.forEach((t, i) => {
  pipe(world, [[t.inlet[0], HR, inZ + 0.4], [t.inlet[0], HR, t.inlet[2]], t.inlet], 0.08, COOL_R, { circuit: `t${i}` });
  if (i < 2) tee(world, [t.inlet[0], HR, inZ + 0.4], COOL_R, R);
});
// 出塔（集水盘 → 冷却泵）
const OY = TOWERS[0].outlet[1], OZ = TOWERS[0].outlet[2] + 0.35;
TOWERS.forEach((t, i) => (pipe(world, [t.outlet, [t.outlet[0], OY, OZ]], R, COOL_S, { circuit: `t${i}` }), i ? tee(world, [t.outlet[0], OY, OZ], COOL_S, R) : null));
label(world, "冷却水下行立管", [5.3, 6, OZ], "tag tag-dim");
label(world, "冷却水上行立管", [-5.4, 6, -2.6], "tag tag-dim");

// 4G 温湿度计：屋面立杆上
{
  const g = piece("4G温湿度");
  g.position.set(4.4, ROOF, 1.2);
  cyl(g, 0.025, 1.4, [0, 0.7, 0], MAT.steel, { segments: 10 });
  const d = X.product("4G温湿度", 2.4);
  d.position.set(0, 1.3, 0.05);
  g.add(d);
  g.userData.tag = tag(g, `4G 温湿度 <b data-screen="wb"></b>`, [0, 1.8, 0]);
  focusable(g, { dir: [1, 0.3, 0.35], dist: 1.4, lift: 0.55, tag: g.userData.tag });
}
// 天气预报卡（方案 2）
const fcTag = tag(world, `☁ 天气预报 <b data-screen="fc"></b>`, [4.4, ROOF + 2.4, 1.2]);

// ---------- B1：一台水冷主机、一台冷却泵 ----------
block(world, [-4.0, 0, -1.9], [-0.6, 0.15, -0.3], MAT.conc);
const CHL = chiller(world, [-2.3, 0.15, -1.1]);
CHL.tagObj = label(CHL.g, "水冷主机", [0, 1.9, 0], "tag tag-main");
focusable(CHL.g, { dir: [0.5, 0.4, 1], dist: 5, tag: CHL.tagObj });
const CH = [CHL];
const CWP = pump(world, [2.7, 0, -1.7]);
label(CWP.g, "冷却泵", [0, 0.95, 0], "tag tag-dim");
const P = CHL.ports;
// 泵出水 → 主机冷凝器进口；冷凝器出水 → 上行立管
pipe(world, [CWP.outlet, [CWP.outlet[0], 2.3, CWP.outlet[2]], [-4.55, 2.3, CWP.outlet[2]], [-4.55, P.condIn[1], CWP.outlet[2]], [-4.55, P.condIn[1], P.condIn[2]], P.condIn], R, COOL_S);
pipe(world, [P.condOut, [-5.4, P.condOut[1], P.condOut[2]], [-5.4, P.condOut[1], -2.6]], R, COOL_R);
// 出塔集水管 → 下行立管 → 冷却泵
pipe(world, [[TX[0], OY, OZ], [5.3, OY, OZ], [5.3, CWP.inlet[1], OZ], [5.3, CWP.inlet[1], CWP.inlet[2]], CWP.inlet], R, COOL_S);
// 冷冻水完整环路：主机蒸发器 → 供水立管 → 1F、2F 风机盘管 → 回水立管 → 冷冻泵 → 主机
const CHW = pump(world, [2.4, 0, 1.2], { length: 1.3 });
label(CHW.g, "冷冻泵", [0, 0.85, 0], "tag tag-dim");
pipe(world, [P.evapOut, [-4.9, P.evapOut[1], P.evapOut[2]], [-4.9, 3.4, P.evapOut[2]], [-4.9, 3.4, 1.6], [4.3, 3.4, 1.6], [4.3, FLOORS[1] + 2.66, 1.6]], R, SUP);
pipe(world, [[4.6, FLOORS[1] + 2.56, 1.2], [4.6, CHW.inlet[1], 1.2], CHW.inlet], R, RET);
pipe(world, [CHW.outlet, [CHW.outlet[0], 2.2, CHW.outlet[2]], [-4.55, 2.2, CHW.outlet[2]], [-4.55, P.evapIn[1], CHW.outlet[2]], [-4.55, P.evapIn[1], P.evapIn[2]], P.evapIn], R, RET);
label(world, "冷冻水供 / 回水立管", [4.45, 2.6, 1.4], "tag tag-dim");
const FCU_AIR = FLOORS.map((y, i) => {
  const f = ceilingFcu(world, [2.45, y, 1.0]);
  f.led.material.emissiveIntensity = 2;
  pipe(world, [f.supPort, [3.25, f.supPort[1], f.supPort[2]], [3.25, y + 2.66, f.supPort[2]], [3.25, y + 2.66, 1.6], [4.3, y + 2.66, 1.6]], 0.05, SUP);
  pipe(world, [f.retPort, [3.5, f.retPort[1], f.retPort[2]], [3.5, y + 2.56, f.retPort[2]], [3.5, y + 2.56, 1.2], [4.6, y + 2.56, 1.2]], 0.05, RET);
  if (i === 0) (tee(world, [4.3, y + 2.66, 1.6], SUP, R), tee(world, [4.6, y + 2.56, 1.2], RET, R));
  return X.airFlow(f.outlet);
});
// 出塔水温传感器（下行立管底部）
{
  const g = piece("温度传感器");
  g.position.set(5.3, 1.6, OZ);
  pipeSensor(g, [0, 0, 0], { dir: [-1, 0, 0], r: R });
  g.userData.tag = tag(g, `冷却水温度 <b data-screen="tout"></b>`, [-0.3, 0.35, 0]);
  focusable(g, { dir: [-0.6, 0.3, 1], dist: 1.4, tag: g.userData.tag });
}

// ---------- 屋面控制柜：风机变频器 + 导轨控制器 ----------
const CAB = cabinet({ at: [4.3, ROOF + 0.5, -2.5], w: 1.5, h: 1.4, d: 0.4, stand: 0.5, plate: ["冷却塔群控", "控制柜"], rails: [0.95] });
[-0.52, -0.2, 0.12].forEach((x, i) => din(CAB, "变频器", [x, 0.1], { scale: 1.45, text: `${i + 1}# 塔风机 <b data-screen="vfd${i}"></b>`, labelAt: [0, 0.45, 0.3] }));
[["FQ31", 0.34], ["FQ32", 0.44], ["FQ22", 0.54]].forEach(([n, x]) => din(CAB, n, [x, 0.9], { scale: 2.4, text: n, labelAt: [0, 0.32, 0.2] }));
din(CAB, "FQ23", [0.34, 0.42], { scale: 2.2, text: "FQ23", labelAt: [0, 0.27, 0.2] });
din(CAB, "FQ24", [0.56, 0.42], { scale: 2.2, text: "FQ24", labelAt: [0, -0.05, 0.2] });
pipe(world, [[4.3, ROOF + 0.5, -2.35], [4.3, ROOF + 0.03, -2.35], [TX[2], ROOF + 0.03, -2.35]], 0.02, CABLE);

// ---------- 动画 ----------
const v = TOWERS.map(() => 0);
onFrame((dt, r, st) => {
  FCU_AIR.forEach((a) => a(dt, true));
  TOWERS.forEach((t, i) => ((v[i] = ease(v[i], r.speeds[i] * 10, dt, 1.4)), (t.rotor.rotation.y += v[i] * dt)));
  fcTag.userData.hidden = st.mode !== 2;
});
// 运行时彩色、停止时灰黑；停用的冷却塔进水电动阀关闭，进出塔支管没有水流
TOWERS.forEach((_, i) => X.flowing(`t${i}`, (r) => r.speeds[i] > 0));
TOWERS.forEach((t, i) => X.running(t.g, (r) => r.speeds[i] > 0));
X.running(CHL.g, () => true, { on: "#35b56e" });
[CWP, CHW].forEach((p) => X.running(p.g, () => true, { on: "#2f6fd8" }));
X.start();
