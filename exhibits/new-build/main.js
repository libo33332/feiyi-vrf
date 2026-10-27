// 场景 01：新建项目群控。一栋楼里把各类空调都接进同一套群控：B1 水冷机房（两台主机、冷冻 / 冷却泵）供 4F 客房风盘；
// 屋面冷却塔、多联机外机（1F 大堂天花机）、两台分体机外机（2F 办公壁挂机）、一台风管机外机（3F 会议室）。
// 方案 1 全品类接入 + 末端温控 + 能源管理；方案 2 只做状态检测和故障统计（W01P 读主机、IO 单元读设备状态、E51 现场诊断）。
// 能耗参数为教学示意：主机 COP 5.2（室外 32 ℃），每升 1 ℃ 约降 2%；直膨机 COP 3.2；泵、塔按定频估算。
import { createExhibit, ease, clamp } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, COOL_S, COOL_R, REFRIG, DRAIN, CABLE, building, chiller, pump, coolingTower, ceilingFcu, guestRoom, officeDesk, outdoorUnit, wallSplit, ductedUnit, cassette, pipeSensor, tee, pipe, block, box, cyl, mat, label } from "../../src/equipment.js";

const ALL = ["W01P", "F18G", "FQ24", "FQ71", "E90", "S75G", "R7", "FD01G", "FD02G", "A02S/F/EG", "A13FG", "A03L", "B25LG", "FQ31", "FQ32", "FQ22", "FQ23", "FQ11", "4G温湿度", "热量表", "变频器", "电表", "温度传感器", "压力传感器"];
const MODES = [
  { id: 1, name: "全品类空调主机采集 + 末端温控 + 能源管理", products: ALL, rule: "水冷主机、多联机、分体机、风管机、风盘全部接进一个平台；FQ11 做现场总控，电表、E90、热量表算出整栋楼的用能和机房 COP" },
  { id: 2, name: "空调状态检测 + 故障统计", products: ["W01P", "E51", "FQ22", "FQ23"], rule: "W01P 读主机运行和故障码，IO 单元读各设备运行 / 故障干接点；出现故障自动计数，维修人员带 E51 到现场读冷媒压力、温度定位原因" },
];
const fmt = (v, d = 1) => v.toFixed(d);
const DEVICES = [["水冷主机", 2], ["冷冻 / 冷却泵", 4], ["冷却塔", 2], ["多联机", 1], ["分体机", 2], ["风管机", 1], ["风机盘管", 2]];

function solve(st) {
  const k = clamp(0.3 + (0.7 * (st.outdoor - 20)) / 15, 0.2, 1.1);
  const plantQ = 520 * k, cop = 5.2 * (1 - 0.02 * (st.outdoor - 32));
  const chillerKw = plantQ / cop, auxKw = 2 * 7.5 + 2 * 11 + 2 * 4; // 新建项目水泵、塔风机按变频选型估算
  const dxQ = (2 * 18 + 2 * 3.5 + 9) * k, dxKw = dxQ / (3.2 * (1 - 0.03 * (st.outdoor - 35)));
  const total = chillerKw + auxKw + dxKw;
  const faults = st.fault ? 1 : 0;
  return { k, plantQ, cop, chillerKw, auxKw, dxKw, total, plantCop: plantQ / (chillerKw + auxKw), faults, online: DEVICES.reduce((n, [, c]) => n + c, 0) };
}

const X = createExhibit({
  modes: MODES,
  state: { outdoor: 32, fault: false },
  view: { pos: [38, 27, 47], target: [-0.4, 10.2, -0.4] },
  inputs: [
    { type: "range", key: "outdoor", label: "室外温度", min: 24, max: 38, unit: " ℃" },
    { type: "button", key: "fault", label: "2F 分体机", on: "缺氟故障（点击修复）", off: "正常（点击模拟故障）", only: [2] },
  ],
  legend: ["供水", "回水", "冷却水", "冷却回水", "冷媒管", "送风", "通讯线"],
  solve: (st) => {
    const r = solve(st);
    return {
      ...r,
      flowSpeed: 0.5 + 0.5 * r.k,
      stats: st.mode === 1
        ? [["接入设备", `${DEVICES.reduce((n, [, c]) => n + c, 0)} 台 · ${DEVICES.length} 类`], ["机房冷量 / COP", `${fmt(r.plantQ, 0)} kW / ${fmt(r.plantCop, 2)}`], ["机房电功率", `${fmt(r.chillerKw + r.auxKw, 0)} kW`], ["直膨机电功率", `${fmt(r.dxKw)} kW`], ["整栋空调电功率", `${fmt(r.total, 0)} kW`]]
        : [["在线设备", `${r.online} 台`], ["当前故障", st.fault ? "2F 分体机 · 低压保护（疑似缺氟）" : "无"], ["本月故障", `${2 + r.faults} 次`], ["E51 诊断", st.fault ? "低压 0.38 MPa，偏低：检漏、补氟" : "—"]],
      screens: {
        w01: `${fmt(r.plantQ, 0)} kW · COP ${fmt(r.cop, 2)}`,
        hm: `${fmt(r.plantQ, 0)} kW`,
        kw: `${fmt(r.total, 0)} kW`,
        out: `${st.outdoor} ℃`,
        fq11: `${r.online} 台在线`,
        e51: st.fault ? "低压 0.38 MPa · 缺氟" : "低压 0.92 MPa · 正常",
        split: st.mode === 2 && st.fault ? "故障 · 低压保护" : "运行 26 ℃",
      },
    };
  },
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

const FLOORS = [4.25, 7.55, 10.85, 14.15];
const ROOF = 17.45;
building(world, { floors: FLOORS.map((y) => ({ y })), roof: ROOF });
[["B1 · 制冷机房", 0], ["1F · 大堂（多联机）", FLOORS[0]], ["2F · 办公（分体机）", FLOORS[1]], ["3F · 会议（风管机）", FLOORS[2]], ["4F · 客房（风机盘管）", FLOORS[3]], ["屋面", ROOF]].forEach(([t, y]) => label(world, t, [-6.2, y + 0.35, 3.1], "tag tag-floor"));
const R = 0.11;
const AIRS = [];

// ---------- B1 水冷机房 ----------
const CH = [-1.9, 0.4].map((z, i) => {
  block(world, [-4.0, 0, z - 0.8], [-0.6, 0.15, z + 0.8], MAT.conc);
  const c = chiller(world, [-2.3, 0.15, z]);
  c.tagObj = label(c.g, `${i + 1}# 水冷主机`, [0, 1.9, 0], "tag tag-main");
  focusable(c.g, { dir: [0.5, 0.4, 1], dist: 5, tag: c.tagObj });
  return c;
});
const PUMPS = [-2.4, -1.4, -0.2, 0.8].map((z, i) => {
  const p = pump(world, [2.4, 0, z], { length: 1.3 });
  label(p.g, i < 2 ? `冷冻泵 ${i + 1}#` : `冷却泵 ${i - 1}#`, [0, 0.85, 0], "tag tag-dim");
  return p;
});
// 冷冻水：主机 → 供水立管 → 4F 风盘；回水立管 → 冷冻泵 → 主机
pipe(world, [CH[0].ports.evapOut, [-4.9, CH[0].ports.evapOut[1], CH[0].ports.evapOut[2]], [-4.9, 3.3, CH[0].ports.evapOut[2]], [-4.9, 3.3, -2.8], [4.3, 3.3, -2.8], [4.3, FLOORS[3] + 2.72, -2.8]], R, SUP);
pipe(world, [[4.5, FLOORS[3] + 2.6, -1.9], [4.5, PUMPS[0].inlet[1], -1.9], [3.4, PUMPS[0].inlet[1], -1.9], [3.4, PUMPS[0].inlet[1], -2.4], PUMPS[0].inlet], R, RET);
pipe(world, [PUMPS[0].outlet, [PUMPS[0].outlet[0], 2.2, PUMPS[0].outlet[2]], [-4.55, 2.2, PUMPS[0].outlet[2]], [-4.55, CH[0].ports.evapIn[1], PUMPS[0].outlet[2]], [-4.55, CH[0].ports.evapIn[1], CH[0].ports.evapIn[2]], CH[0].ports.evapIn], R, RET);
// 冷却水：塔 ↔ 主机
const TOW = [-4.0, -1.6].map((x, i) => {
  block(world, [x - 1.1, ROOF, -2.5], [x + 1.1, ROOF + 0.16, -0.3], MAT.conc);
  const t = coolingTower(world, [x, ROOF + 0.16, -1.4]);
  label(t.g, `${i + 1}# 冷却塔`, [0, 3.2, 0], "tag tag-dim");
  return t;
});
pipe(world, [TOW[1].outlet, [TOW[1].outlet[0], TOW[1].outlet[1], 0.3], [5.3, TOW[1].outlet[1], 0.3], [5.3, PUMPS[2].inlet[1], 0.3], [3.4, PUMPS[2].inlet[1], 0.3], [3.4, PUMPS[2].inlet[1], -0.2], PUMPS[2].inlet], R, COOL_S);
pipe(world, [CH[1].ports.condOut, [-5.4, CH[1].ports.condOut[1], CH[1].ports.condOut[2]], [-5.4, ROOF + 2.75, CH[1].ports.condOut[2]], [-5.4, ROOF + 2.75, TOW[0].inlet[2]], TOW[0].inlet], R, COOL_R);
pipe(world, [PUMPS[2].outlet, [PUMPS[2].outlet[0], 2.6, PUMPS[2].outlet[2]], [-4.2, 2.6, PUMPS[2].outlet[2]], [-4.2, CH[1].ports.condIn[1], PUMPS[2].outlet[2]], [-4.2, CH[1].ports.condIn[1], CH[1].ports.condIn[2]], CH[1].ports.condIn], R, COOL_S);
// 管道上的传感器、热量表
for (const [kind, at, dir] of [["温度传感器", [-4.9, 2.8, CH[0].ports.evapOut[2]], [1, 0, 0]], ["压力传感器", [-4.9, 1.6, CH[0].ports.evapOut[2]], [1, 0, 0]], ["温度传感器", [4.5, 2.0, -1.9], [1, 0, 0]]]) {
  const g = piece(kind);
  g.position.set(...at);
  pipeSensor(g, [0, 0, 0], { kind: kind === "压力传感器" ? "pressure" : "temp", dir, r: R });
}
{
  const g = piece("热量表");
  g.position.set(0.6, 3.3, -2.8);
  g.add(X.product("热量表", 1.6));
  g.userData.tag = tag(g, `热量表 · 冷量 <b data-screen="hm"></b>`, [0, 0.45, 0]);
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: g.userData.tag });
}
// 群控柜（B1 左墙）
const CAB = cabinet({ at: [-5.75, 0.15, 1.7], rotY: Math.PI / 2, w: 1.8, h: 1.9, d: 0.45, plate: ["机房群控", "系统控制柜"], rails: [1.55, 1.1, 0.62] });
din(CAB, "FQ11", [-0.55, 1.15], { scale: 2.2, text: `FQ11 大型边缘终端 <b data-screen="fq11"></b>`, labelAt: [0, 0.42, 0.3] });
din(CAB, "W01P", [-0.15, 1.36], { scale: 2.6, text: `W01P 水机 <b data-screen="w01"></b>`, labelAt: [0, 0.34, 0.2] });
[["FQ31", 0.05], ["FQ32", 0.17], ["FQ22", 0.29]].forEach(([n, x]) => din(CAB, n, [x, 1.36], { scale: 2.4, text: n, labelAt: [0, 0.32, 0.2] }));
din(CAB, "FQ23", [0.5, 1.36], { scale: 2.2, text: "FQ23", labelAt: [0, 0.26, 0.2] });
din(CAB, "FQ24", [0.72, 1.36], { scale: 2.2, text: "FQ24", labelAt: [0, 0.26, 0.2] });
din(CAB, "FQ71", [0.05, 0.9], { scale: 2.4, text: "FQ71 阀门", labelAt: [0, 0.32, 0.2] });
din(CAB, "E90", [0.4, 0.88], { scale: 1.8, text: "E90 电压采集", labelAt: [0, 0.27, 0.2] });
din(CAB, "电表", [0.72, 0.84], { scale: 1.6, text: `电表 · 总功率 <b data-screen="kw"></b>`, labelAt: [0, 0.3, 0.2] });
[-0.6, -0.25].forEach((x, i) => din(CAB, "变频器", [x, 0.1], { scale: 1.6, text: `${i + 1}# 变频器`, labelAt: [0, 0.48, 0.3] }));
pipe(world, [[-5.6, 0.15, 1.7], [-5.6, 0.03, 1.7], [1.5, 0.03, 1.7], [1.5, 0.03, -0.2]], 0.022, CABLE);

// ---------- 1F 大堂：多联机天花机 ----------
[-2.6, 0.6].forEach((x) => {
  const c = cassette(world, [x, FLOORS[0], -1.2]);
  c.led.material.emissiveIntensity = 2;
  for (const [ox, oy, oz, dir] of c.outlets.slice(0, 2)) AIRS.push(airFlow([ox, oy, oz], { width: 0.55, dir, drop: 1.3, count: 6 }));
  for (const [dz, r] of [[-0.06, 0.03], [0.06, 0.018]]) pipe(world, [[x, FLOORS[0] + 2.85, -1.2 + dz], [x, FLOORS[0] + 2.85, -2.3 + dz], [3.9 + dz, FLOORS[0] + 2.85, -2.3 + dz]], r, REFRIG);
});
for (const [dz, r] of [[-0.06, 0.03], [0.06, 0.018]]) pipe(world, [[3.9 + dz, FLOORS[0] + 2.85, -2.3 + dz], [3.9 + dz, ROOF + 0.45, -2.3 + dz], [2.4, ROOF + 0.45, -2.3 + dz]], r, REFRIG);
for (const x of [-4.2, -1.0]) (block(world, [x, FLOORS[0], -0.2], [x + 1.2, FLOORS[0] + 0.42, 0.6], MAT.fabric), block(world, [x, FLOORS[0], -0.2], [x + 1.2, FLOORS[0] + 0.8, -0.05], MAT.fabric));

// ---------- 2F 办公：两台分体壁挂机 + FD01G / FD02G + R7 ----------
const SPLITS = [-3.6, 0.4].map((x, i) => {
  [-0.8, 1.2].forEach((dx) => officeDesk(world, x + dx - 0.6, FLOORS[1], -0.6));
  const s = wallSplit(world, [x, FLOORS[1] + 2.35, -3.0]);
  s.led.material.emissiveIntensity = 2;
  s.air = airFlow(s.outlet, { width: 0.7, drop: 1.6, count: 7 });
  s.tagObj = tag(s.g, i ? "分体机" : `分体机 <b data-screen="split"></b>`, [0, 0.35, 0.2], "tag tag-main");
  focusable(s.g, { dir: [0.2, -0.1, 1], dist: 2.2, tag: s.tagObj });
  const ctl = piece(i ? "FD02G" : "FD01G");
  ctl.position.set(x, FLOORS[1] + 1.95, -2.99);
  ctl.add(X.product(i ? "FD02G" : "FD01G", 2.2));
  ctl.userData.tag = tag(ctl, i ? "FD02G" : "FD01G", [0, 0.2, 0.05]);
  focusable(ctl, { dir: [0.1, 0.1, 1], dist: 1, tag: ctl.userData.tag });
  pipe(world, [[x + 0.45, FLOORS[1] + 2.35, -2.9], [x + 0.6, FLOORS[1] + 2.9, -2.9], [3.7, FLOORS[1] + 2.9, -2.9], [3.7, ROOF + 0.3 + i * 0.1, -2.9]], 0.03, REFRIG);
  return s;
});
{
  const g = piece("R7");
  g.position.set(-2.0, FLOORS[1] + 1.4, -2.99);
  g.add(X.product("R7", 2));
  g.userData.tag = tag(g, "R7 空调换新模块", [0, 0.38, 0.05]);
  focusable(g, { dir: [0.1, 0.1, 1], dist: 1.1, tag: g.userData.tag });
}
// E51 掌上医生（方案 2，维修人员手里，放在桌上）
{
  const g = piece("E51");
  g.position.set(-3.4, FLOORS[1] + 0.76, -0.4);
  const d = X.product("E51", 2.5);
  d.rotation.x = -Math.PI / 2.6;
  g.add(d);
  g.userData.tag = tag(g, `E51 掌上医生 <b data-screen="e51"></b>`, [0, 0.4, 0]);
  focusable(g, { dir: [0.2, 0.8, 0.8], dist: 1.1, tag: g.userData.tag });
}

// ---------- 3F 会议：风管机 + B25LG ----------
block(world, [-4.2, FLOORS[2], -1.6], [-0.2, FLOORS[2] + 0.75, -0.4], MAT.wood);
const DU = ductedUnit(world, [0.6, FLOORS[2], -2.5]);
DU.led.material.emissiveIntensity = 2;
AIRS.push(airFlow(DU.outlet));
label(DU.g, "风管机", [0, 0.5, 0.5], "tag tag-main");
{
  const g = piece("B25LG");
  g.position.set(2.4, FLOORS[2] + 1.35, -2.99);
  g.add(X.product("B25LG", 2.2));
  g.userData.tag = tag(g, "B25LG", [0, 0.36, 0.05]);
  focusable(g, { dir: [0.1, 0.1, 1], dist: 0.9, tag: g.userData.tag });
}
for (const [dz, r] of [[-0.12, 0.035], [0.02, 0.02]]) pipe(world, [[1.2, FLOORS[2] + 2.5, -2.5 + dz], [4.0 + dz, FLOORS[2] + 2.5, -2.5 + dz], [4.0 + dz, ROOF + 0.35, -2.5 + dz]], r, REFRIG);

// ---------- 4F 客房：风机盘管 + F18G ----------
const FCU = ceilingFcu(world, [2.45, FLOORS[3], -2.65]);
FCU.led.material.emissiveIntensity = 2;
AIRS.push(airFlow(FCU.outlet));
guestRoom(world, -3.2, FLOORS[3]);
pipe(world, [FCU.supPort, [FCU.supPort[0] + 0.25, FLOORS[3] + 2.72, FCU.supPort[2]], [FCU.supPort[0] + 0.25, FLOORS[3] + 2.72, -2.8], [4.3, FLOORS[3] + 2.72, -2.8]], 0.05, SUP);
pipe(world, [FCU.retPort, [FCU.retPort[0] + 0.5, FLOORS[3] + 2.6, FCU.retPort[2]], [FCU.retPort[0] + 0.5, FLOORS[3] + 2.6, -1.9], [4.5, FLOORS[3] + 2.6, -1.9]], 0.05, RET);
pipe(world, [FCU.drain, [3.15, FLOORS[3] + 2.5, -2.7], [3.15, FLOORS[3] + 2.5, -2.2], [4.85, FLOORS[3] + 2.46, -2.2], [4.85, 0.05, -2.2]], 0.025, DRAIN);
{
  const g = piece("F18G");
  g.position.set(1.5, FLOORS[3] + 1.3, -2.99);
  g.add(X.product("F18G", 1.6));
  g.userData.tag = tag(g, "F18G", [0, 0.32, 0.05]);
  focusable(g, { dir: [0.15, 0.1, 1], dist: 0.9, tag: g.userData.tag });
}

// ---------- 屋面：多联机外机、分体机外机、风管机外机、多联机网关柜、4G 温湿度 ----------
const VRF = outdoorUnit(world, [1.3, ROOF + 0.1, -2.0], { w: 1.4, h: 1.7, d: 0.8, fans: 2, top: true });
label(VRF.g, "多联机外机", [0, 2.2, 0], "tag tag-main");
const ODUS = [[2.9, -2.3], [2.9, -1.4], [2.9, -0.5]].map(([x, z], i) => {
  const o = outdoorUnit(world, [x + 0.6, ROOF + 0.1, z], { w: 0.85, h: 0.65, d: 0.32, rotY: -Math.PI / 2 });
  label(o.g, i < 2 ? `分体外机 ${i + 1}` : "风管机外机", [0, 0.95, 0], "tag tag-dim");
  return o;
});
const GW = cabinet({ at: [-0.9, ROOF + 0.55, 0.6], w: 1.1, h: 0.95, d: 0.3, stand: 0.55, plate: ["多联机", "网关柜"], rails: [0.55] });
[["A02S/F/EG", -0.3, 0.12, 1.6, "A02 多联机网关"], ["A13FG", 0.06, 0.12, 2.0, "A13FG"], ["A03L", 0.22, 0.12, 2.0, "A03L"], ["S75G", 0.38, 0.12, 2.0, "S75G"]].forEach(([n, x, y, sc, t]) => din(GW, n, [x, y], { scale: sc, text: t, labelAt: [0, 0.4, 0.2] }));
pipe(world, [[-0.9, ROOF + 0.55, 0.75], [-0.9, ROOF + 0.03, 0.75], [1.3, ROOF + 0.03, 0.75], [1.3, ROOF + 0.03, -1.55]], 0.014, CABLE);
{
  const g = piece("4G温湿度");
  g.position.set(4.6, ROOF, 1.6);
  cyl(g, 0.025, 1.4, [0, 0.7, 0], MAT.steel, { segments: 10 });
  const d = X.product("4G温湿度", 2.4);
  d.position.set(0, 1.3, 0.05);
  g.add(d);
  g.userData.tag = tag(g, `4G 温湿度 <b data-screen="out"></b>`, [0, 1.8, 0]);
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: g.userData.tag });
}

// ---------- 动画 ----------
onFrame((dt, r, st) => {
  TOW.forEach((t) => (t.rotor.rotation.y += 9 * dt));
  VRF.rotors.forEach((rt) => (rt.rotation.y += 10 * dt));
  ODUS.forEach((o, i) => o.rotors.forEach((rt) => (rt.rotor.rotation.z += (st.mode === 2 && st.fault && i === 0 ? 0 : 12) * dt)));
  AIRS.forEach((air) => air(dt, true));
  SPLITS.forEach((s, i) => {
    const bad = st.mode === 2 && st.fault && i === 0;
    s.air(dt, !bad);
    s.led.material.color.set(bad ? "#e0372b" : "#2fbf71");
    s.led.material.emissive.set(bad ? "#e0372b" : "#2fbf71");
    s.tagObj.element.classList.toggle("tag-alarm", bad);
  });
});
X.start();

