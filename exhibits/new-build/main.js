// 场景 01：新建项目群控。两栋楼接进同一套群控：
// A 楼（水机）：B1 制冷机房复刻外滩源一期制冷机房（2 台离心机、3 台冷冻泵、3 台冷却泵，各留一台备用；回水先进冷冻泵、再进主机，
// 主机出水上供水立管），1F～2F 组合式空调箱，3F～4F 风机盘管客房，屋面 4 台冷却塔（塔出水 → 冷却泵 → 冷凝器下进上出 → 回塔顶布水槽）。
// B 楼（多联机，无地下室）：每层隔出一间会议室，会议室里一台天花机、外面大开间一台；1F、2F 各自一台外机放在室内角落，
// 3F、4F 由屋面 8 台外机供（前排 1～4 号组合供 3F、后排 5～8 号组合供 4F）；每台外机电控舱里装 S75G（舱门可开）；
// 屋面一台控制柜：电源（空开、防雷、24V 电源、插座）+ 两台 A02 + 一台 A03FG + 8 块电表 + 底部接线端子排。
// 能耗参数为教学示意：主机 COP 5.2（室外 32 ℃），每升 1 ℃ 约降 2%；多联机 COP 3.2；泵、塔、组空风机按定频估算。
import { createExhibit, ease, clamp, THREE } from "../../src/exhibit-kit.js";
import { M as MAT, SUP, RET, COOL_S, COOL_R, REFRIG, DRAIN, CABLE, building, chiller, pump, coolingTower, valveBody, actuator, ceilingFcu, guestRoom, officeDesk, ahu, duct, cassette, fanStack, pipeSensor, tee, pipe, block, box, cyl, mat, label, inlineHeatMeter, drainRiser } from "../../src/equipment.js";

const ALL = ["W01P", "F18G", "FQ24", "FQ71", "E90", "S75G", "A02S/F/EG", "A03FG", "FQ31", "FQ32", "FQ22", "FQ23", "FQ11", "4G温湿度", "热量表", "变频器", "电表", "温度传感器", "压力传感器"];
const MODES = [
  { id: 1, name: "全品类空调主机采集 + 末端温控 + 能源管理", targets: ["A","B","C","D"], products: ALL, rule: "A 楼水冷主机、组合式空调箱、风盘，B 楼 10 台多联机外机全部接进一个平台；每台外机里的 S75G 直接上云，屋面控制柜里 A02 / A03FG 汇总外机和内机，8 块电表计屋面外机用电；FQ11 做现场总控" },
  { id: 2, name: "空调状态检测 + 故障统计", targets: ["B","E"], products: ["W01P", "E51", "FQ22", "FQ23"], rule: "W01P 读主机运行和故障码，IO 单元读各设备运行 / 故障干接点；出现故障自动计数，维修人员带 E51 到现场读冷媒压力、温度定位原因" },
];
const fmt = (v, d = 1) => v.toFixed(d);
const DEVICES = [["水冷主机", 2], ["冷冻水泵", 3], ["冷却水泵", 3], ["冷却塔", 4], ["组合式空调箱", 2], ["风机盘管", 2], ["多联机外机", 10], ["多联机内机", 8]];

function solve(st) {
  const k = clamp(0.3 + (0.7 * (st.outdoor - 20)) / 15, 0.2, 1.1);
  const plantQ = 420 * k, cop = 5.2 * (1 - 0.02 * (st.outdoor - 32));
  const chillerKw = plantQ / cop, auxKw = 2 * 4 + 2 * 5.5 + 4 * 1.5 + 2 * 5.5; // 两台冷冻泵、两台冷却泵、四台冷却塔风机、两台组空风机
  const dxCop = 3.2 * (1 - 0.03 * (st.outdoor - 35));
  const roofKw = (8 * 12.5 * k) / dxCop, dxKw = roofKw + (2 * 10 * k) / dxCop;
  const total = chillerKw + auxKw + dxKw;
  const faults = st.fault ? 1 : 0;
  return { k, plantQ, cop, chillerKw, auxKw, roofKw, dxKw, total, plantCop: plantQ / (chillerKw + auxKw), faults, online: DEVICES.reduce((n, [, c]) => n + c, 0) };
}

const X = createExhibit({
  modes: MODES,
  state: { outdoor: 32, fault: false },
  view: { pos: [9, 30, 66], target: [-0.3, 9.6, -0.6] },
  inputs: [
    { type: "range", key: "outdoor", label: "室外温度", min: 24, max: 38, unit: " ℃" },
    { type: "button", key: "fault", label: "B 楼屋面 2 号外机", on: "缺氟故障（点击修复）", off: "正常（点击模拟故障）", only: [2] },
  ],
  legend: ["供水", "回水", "冷却水", "冷却回水", "冷媒管", "送风", "通讯线"],
  solve: (st) => {
    const r = solve(st);
    return {
      ...r,
      flowSpeed: 0.5 + 0.5 * r.k,
      stats: st.mode === 1
        ? [["接入设备", `${r.online} 台 · ${DEVICES.length} 类`], ["A 楼机房 COP", fmt(r.plantCop, 2)], ["两栋楼空调电功率", `${fmt(r.total, 0)} kW`]]
        : [["当前故障", st.fault ? "B 楼 2 号外机 · 缺氟" : "无"], ["本月故障", `${2 + r.faults} 次`], ["E51 诊断", st.fault ? "低压偏低，检漏补氟" : "—"]],
      screens: {
        w01: `${fmt(r.plantQ, 0)} kW · COP ${fmt(r.cop, 2)}`,
        hm: `${fmt(r.plantQ, 0)} kW`,
        kw: `${fmt(r.total, 0)} kW`,
        roofkw: `${fmt(r.roofKw, 1)} kW`,
        out: `${st.outdoor} ℃`,
        fq11: `${r.online} 台在线`,
        e51: st.fault ? "低压 0.38 MPa · 缺氟" : "低压 0.92 MPa · 正常",
        odu: st.mode === 2 && st.fault ? "故障 · 低压保护" : "运行",
      },
    };
  },
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

const FLOORS = [4.25, 7.55, 10.85, 14.15];
const ROOF = 17.45;
const GRADE = 3.8; // 室外地坪
const R = 0.11, RB = 0.07;
const AIRS = [];

// ---------- 楼体：A 楼带地下室；B 楼没有地下室，整栋落在室外地坪上，楼层标高和 A 楼对齐 ----------
building(world, { x0: -14, x1: -2, floors: FLOORS.map((y) => ({ y })), roof: ROOF });
const BG = new THREE.Group();
BG.position.y = GRADE;
world.add(BG);
building(BG, { x0: 1.6, x1: 13.6, floors: FLOORS.map((y) => ({ y: y - GRADE })), roof: ROOF - GRADE, b1: false });
block(world, [-2, -0.55, -5.8], [15, GRADE - 0.55, 3.81], MAT.soil);
block(world, [-2.2, GRADE - 0.55, -3.2], [-2, FLOORS[0] - 0.25, 3], MAT.conc); // A 楼东侧地坪到 1F 楼板之间的外墙
block(BG, [1.6, 0, -3], [13.6, 0.2, 3], MAT.conc); // B 楼 1F 楼板下的基础 // B 楼底下的土层，同时封上 A 楼地下室东侧剖面
label(world, "A 楼 · 水机系统", [-8, ROOF + 4.2, 1.5], "tag tag-main");
label(world, "B 楼 · 多联机", [7.6, ROOF + 2.9, 1.5], "tag tag-main");
[["B1 · 制冷机房", 0], ["1F · 组合式空调箱", FLOORS[0]], ["2F · 组合式空调箱", FLOORS[1]], ["3F · 客房（风机盘管）", FLOORS[2]], ["4F · 客房（风机盘管）", FLOORS[3]], ["屋面 · 4 台冷却塔", ROOF]].forEach(([t, y]) => label(world, t, [-14.2, y + 0.35, 3.1], "tag tag-floor"));
[["1F · 室内角落外机", FLOORS[0]], ["2F · 室内角落外机", FLOORS[1]], ["3F · 屋面外机供", FLOORS[2]], ["4F · 屋面外机供", FLOORS[3]], ["屋面 · 8 台外机", ROOF]].forEach(([t, y]) => label(world, t, [1.4, y + 0.35, 3.1], "tag tag-floor"));

// ================= A 楼 =================
// ---------- B1 制冷机房：照外滩源一期制冷机房，2 台离心机（2# 备用）、3 台冷冻水泵 + 3 台冷却水泵（各 3# 备用） ----------
// 机组靠后墙、长边沿 z、水室朝前；水泵一排在前面；六根总管在两者之间沿 x 走（标高 2.9 m），从后往前：
// 冷冻水供水总管 → 冷却塔出水管 → 冷却回水管 → 冷却泵出水管 → 冷冻泵进水管 → 冷冻水回水总管（在冷冻泵出口正上方）
const HY = 2.9; // 总管标高
const RC = 0.075; // 机组、水泵支管
// 机组和水泵都转 90°（局部 +x → 世界 -z）：放进转好的组里，接口坐标同样换算
const ROT = ([x, y, z], [gx, gz]) => [gx + z, y, gz - x];
function turned(gx, gz, y = 0) {
  const g = new THREE.Group();
  g.position.set(gx, y, gz);
  g.rotation.y = Math.PI / 2;
  world.add(g);
  return g;
}
const CHL_Z = -1.55;
const CHLS = [[-6.6, "1#"], [-10.4, "2#（备用）"]].map(([gx, n], i) => {
  block(world, [gx - 0.75, 0, CHL_Z - 1.4], [gx + 0.75, 0.15, CHL_Z + 1.2], MAT.conc);
  const grp = turned(gx, CHL_Z);
  const c = chiller(grp, [0, 0.15, 0], { length: 2.6 });
  const p = Object.fromEntries(Object.entries(c.ports).map(([k, v]) => [k, ROT(v, [gx, CHL_Z])]));
  const tagObj = label(world, `离心式冷水机组 ${n}`, [gx, 1.75, CHL_Z], i ? "tag tag-dim" : "tag tag-main");
  focusable(grp, { dir: [0.5, 0.4, 1], dist: 5, tag: tagObj });
  return { g: grp, ready: c.ready, gx, p };
});
const PZ = 2.05;
const PUMPS = [[-4.6, "冷冻水泵 1#"], [-5.85, "冷冻水泵 2#"], [-7.1, "冷冻水泵 3#（备用）"], [-8.6, "冷却水泵 1#"], [-9.85, "冷却水泵 2#"], [-11.1, "冷却水泵 3#（备用）"]].map(([gx, name]) => {
  block(world, [gx - 0.34, 0, PZ - 0.68], [gx + 0.34, 0.12, PZ + 0.66], MAT.conc);
  const grp = turned(gx, PZ);
  const p = pump(grp, [0, 0, 0], { length: 1.2, plinth: false });
  label(world, name, [gx, 1.2, PZ + 0.3], "tag tag-dim");
  return { g: grp, gx, inlet: ROT(p.inlet, [gx, PZ]), outlet: ROT(p.outlet, [gx, PZ]) };
});
const CHWP = PUMPS.slice(0, 3), CWP = PUMPS.slice(3);
const Z = { CS: 0, TW: 0.28, CW: 0.56, CD: 0.84, CR: 1.12, EV: CHWP[0].outlet[2] };
const RS = [-3.7, -2.8], RR = [-3.5, -1.9]; // 供水立管、回水立管（管井）
const TOP = FLOORS[3] + 2.79; // 4F 风盘支管标高，两根立管到这里
const [C1, C2] = CHLS.map((c) => c.p);
const hi = C1.evapOut[1], lo = C1.evapIn[1];
const E1 = C1.evapIn[0], E2 = C2.evapIn[0], K1 = C1.condIn[0], K2 = C2.condIn[0]; // 两台机组蒸发器、冷凝器接管的 x
const ZA = C1.evapIn[2] + 0.59; // 蒸发器进水竖管离水室的距离
// 冷冻水：主机出水 → 冷冻水供水总管 → 供水立管 → 各层；各层回水 → 回水立管 → 冷冻泵进水管 → 冷冻泵 → 冷冻水回水总管 → 主机进水
pipe(world, [C2.evapOut, [E2, hi, Z.CS], [E2, HY, Z.CS], [RS[0], HY, Z.CS], [RS[0], HY, RS[1]], [RS[0], TOP, RS[1]]], R, SUP);
pipe(world, [C1.evapOut, [E1, hi, Z.CS], [E1, HY, Z.CS]], RC, SUP);
tee(world, [E1, HY, Z.CS], SUP, R);
pipe(world, [[RR[0], TOP, RR[1]], [RR[0], 3.4, RR[1]], [RR[0], 3.4, Z.CR], [RR[0], HY, Z.CR], [CHWP[2].gx, HY, Z.CR], [CHWP[2].gx, CHWP[2].inlet[1], Z.CR], CHWP[2].inlet], R, RET);
for (const P of CHWP.slice(0, 2)) (pipe(world, [[P.gx, HY, Z.CR], [P.gx, P.inlet[1], Z.CR], P.inlet], RC, RET), tee(world, [P.gx, HY, Z.CR], RET, R));
const o1 = CHWP[0].outlet;
pipe(world, [o1, [o1[0], HY, Z.EV], [E2, HY, Z.EV], [E2, 2.25, Z.EV], [E2, 2.25, ZA], [E2, lo, ZA], C2.evapIn], R, RET);
for (const P of CHWP.slice(1)) (pipe(world, [P.outlet, [P.outlet[0], HY, Z.EV]], RC, RET), tee(world, [P.outlet[0], HY, Z.EV], RET, R));
pipe(world, [[E1, HY, Z.EV], [E1, 2.25, Z.EV], [E1, 2.25, ZA], [E1, lo, ZA], C1.evapIn], RC, RET);
tee(world, [E1, HY, Z.EV], RET, R);
// 冷机旁通：冷冻水回水总管 → 供水总管，从总管上方跨过去
const XB = -8.0;
pipe(world, [[XB, HY, Z.EV], [XB, 3.35, Z.EV], [XB, 3.35, Z.CS], [XB, HY, Z.CS]], RC, SUP);
tee(world, [XB, HY, Z.EV], RET, R);
tee(world, [XB, HY, Z.CS], SUP, R);
// 冷却水：冷却塔出水 → 冷却塔出水管 → 冷却泵 → 冷却泵出水管 → 冷凝器（下进上出）→ 冷却回水管 → 冷却塔
const cd = (P) => [P.outlet, [P.outlet[0], 2.0, P.outlet[2]], [P.outlet[0], 2.0, Z.CD], [P.outlet[0], HY, Z.CD]];
pipe(world, [...cd(CWP[2]), [K1, HY, Z.CD], [K1, lo, Z.CD], C1.condIn], R, COOL_S);
for (const P of CWP.slice(0, 2)) (pipe(world, cd(P), RC, COOL_S), tee(world, [P.outlet[0], HY, Z.CD], COOL_S, R));
pipe(world, [[K2, HY, Z.CD], [K2, lo, Z.CD], C2.condIn], RC, COOL_S);
tee(world, [K2, HY, Z.CD], COOL_S, R);
for (const P of CWP.slice(0, 2)) (pipe(world, [[P.gx, HY, Z.TW], [P.gx, P.inlet[1], Z.TW], P.inlet], RC, COOL_S), tee(world, [P.gx, HY, Z.TW], COOL_S, R));
pipe(world, [C1.condOut, [K1, hi, Z.CW], [K1, HY, Z.CW]], RC, COOL_R);
tee(world, [K1, HY, Z.CW], COOL_R, R);
// 阀门：机组冷冻阀、冷却阀装在下行竖管上（执行器朝前），旁通阀、冷冻出水总管电动阀装在横管上
function valve(at, axis, r = 0.1) {
  if (axis !== "y") return actuator(world, valveBody(world, at, { r, along: axis }));
  const g = new THREE.Group();
  g.position.set(...at);
  g.rotation.x = Math.PI / 2; // 阀颈朝 +z
  world.add(g);
  return actuator(g, valveBody(g, [0, 0, 0], { r, along: "z" }));
}
CHLS.forEach((c, i) => {
  const [e, k] = [[E1, K1], [E2, K2]][i];
  valve([e, 1.35, ZA], "y");
  valve([k, 1.35, Z.CD], "y");
  label(world, `冷机 ${i + 1}# 冷冻阀`, [e, 1.75, ZA + 0.3], "tag tag-dim");
  label(world, `冷机 ${i + 1}# 冷却阀`, [k, 1.05, Z.CD + 0.3], "tag tag-dim");
});
valve([XB, 3.35, 0.95], "z", 0.12);
label(world, "冷机旁通阀", [XB, 3.85, 0.95], "tag tag-dim");
valve([-4.3, HY, Z.CS], "x", 0.13);
label(world, "冷冻出水总管电动阀", [-4.3, 3.5, Z.CS], "tag tag-dim");
[["冷冻水供水总管", -9.1, "CS"], ["冷却塔出水管", -11.4, "TW"], ["冷却回水管", -7.9, "CW"], ["冷却泵出水管", -10.25, "CD"], ["冷冻泵进水管", -6.0, "CR"], ["冷冻水回水总管", -4.95, "EV"]].forEach(([t, x, k]) => label(world, t, [x, 3.2, Z[k]], "tag tag-dim"));
// 总管上的传感器、热量表
for (const [kind, x, k] of [["温度传感器", -4.75, "CS"], ["压力传感器", -5.05, "CS"], ["温度传感器", -3.95, "CR"], ["压力传感器", -4.25, "CR"], ["温度传感器", -3.15, "TW"], ["压力传感器", -3.9, "TW"], ["温度传感器", -3.15, "CW"], ["压力传感器", -3.9, "CW"]]) {
  const g = piece(kind);
  g.position.set(x, HY, Z[k]);
  pipeSensor(g, [0, 0, 0], { kind: kind === "压力传感器" ? "pressure" : "temp", r: R });
}
{
  const g = piece("热量表");
  g.position.set(RS[0], HY, -2.36); // 供水总管去供水立管的那段（两边没有别的总管）
  inlineHeatMeter(g, [0, 0, 0], "z", R);
  g.userData.tag = tag(g, `热量表 · 冷量 <b data-screen="hm"></b>`, [0, 0.45, 0]);
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: g.userData.tag });
}
// 补水：从 1F 楼板下来，经补水表接到冷冻泵进水管
pipe(world, [[-2.9, 3.98, 0.6], [-2.9, 3.4, 0.6], [RR[0], 3.4, 0.6]], 0.035, "#58b7e6");
tee(world, [RR[0], 3.4, 0.6], RET, R);
cyl(world, 0.06, 0.14, [-3.15, 3.4, 0.6], mat("#2f6fd8", { rough: 0.4 }), { axis: "x", segments: 20 });
cyl(world, 0.045, 0.03, [-3.15, 3.47, 0.6], MAT.white, { segments: 20 });
label(world, "补水表", [-3.15, 3.7, 0.6], "tag tag-dim");
// 西墙：3 台智能模块控制柜；后墙：冷机配电柜、冷机电表柜
const SHELL = mat("#c9cdcf", { rough: 0.5, metal: 0.1 }), DOOR = mat("#d3d6d8", { rough: 0.5, metal: 0.1 });
[-2.45, -1.55, -0.65].forEach((z, i) => {
  block(world, [-14, 1.0, z - 0.39], [-13.74, 2.3, z + 0.39], SHELL);
  block(world, [-13.74, 1.03, z - 0.36], [-13.725, 2.27, z + 0.36], DOOR);
  block(world, [-13.725, 1.6, z + 0.28], [-13.705, 1.7, z + 0.31], MAT.dark);
  label(world, `智能模块控制柜 ${i + 1}#`, [-13.8, 2.5, z], "tag tag-dim");
});
for (const [x0, x1, name] of [[-9.5, -8.3, "冷机配电柜"], [-8.25, -7.65, "冷机电表柜"]]) {
  block(world, [x0, 0, -3.0], [x1, 1.9, -2.42], SHELL);
  block(world, [x0 + 0.03, 0.05, -2.42], [x1 - 0.03, 1.85, -2.405], DOOR);
  block(world, [x1 - 0.1, 0.9, -2.405], [x1 - 0.08, 1.05, -2.39], MAT.dark);
  label(world, name, [(x0 + x1) / 2, 2.1, -2.7], "tag tag-dim");
}
// 东北角集水井：盖板 + 液位计，液位信号接到墙上的 4G 模块箱
block(world, [-3.05, 0, -1.3], [-2.2, 0.03, -0.45], MAT.steel);
block(world, [-3.0, 0.03, -1.25], [-2.25, 0.036, -0.5], MAT.dark);
cyl(world, 0.015, 0.5, [-2.3, 0.28, -0.78], MAT.steel, { segments: 10 });
block(world, [-2.36, 0.52, -0.84], [-2.24, 0.6, -0.72], MAT.white);
block(world, [-2.16, 1.0, -0.95], [-2.0, 1.4, -0.6], mat("#eef0ee", { rough: 0.5 }));
pipe(world, [[-2.3, 0.6, -0.78], [-2.3, 0.8, -0.78], [-2.08, 0.8, -0.78], [-2.08, 1.0, -0.78]], 0.01, CABLE);
label(world, "集水井 · 液位", [-2.65, 0.75, -0.95], "tag tag-dim");
label(world, "4G 模块箱", [-2.1, 1.6, -0.78], "tag tag-dim");
// 群控柜（B1 西墙前段）
const CAB = cabinet({ at: [-13.75, 0.15, 1.7], rotY: Math.PI / 2, w: 1.8, h: 1.9, d: 0.45, plate: ["机房群控", "系统控制柜"], rails: [1.55, 1.1, 0.62] });
din(CAB, "FQ11", [-0.55, 1.15], { scale: 2.2, text: `FQ11 大型边缘终端 <b data-screen="fq11"></b>`, labelAt: [0, 0.42, 0.3] });
din(CAB, "W01P", [-0.15, 1.36], { scale: 2.6, text: `W01P 水机 <b data-screen="w01"></b>`, labelAt: [0, 0.34, 0.2] });
[["FQ31", 0.05], ["FQ32", 0.17], ["FQ22", 0.29]].forEach(([n, x]) => din(CAB, n, [x, 1.36], { scale: 2.4, text: n, labelAt: [0, 0.32, 0.2] }));
din(CAB, "FQ23", [0.5, 1.36], { scale: 2.2, text: "FQ23", labelAt: [0, 0.26, 0.2] });
din(CAB, "FQ24", [0.72, 1.36], { scale: 2.2, text: "FQ24", labelAt: [0, 0.26, 0.2] });
din(CAB, "FQ71", [0.05, 0.9], { scale: 2.4, text: "FQ71 阀门", labelAt: [0, 0.32, 0.2] });
din(CAB, "E90", [0.4, 0.88], { scale: 1.8, text: "E90 电压采集", labelAt: [0, 0.27, 0.2] });
din(CAB, "电表", [0.72, 0.84], { scale: 1.6, text: `电表 · 两栋楼总功率 <b data-screen="kw"></b>`, labelAt: [0, 0.3, 0.2] });
[-0.6, -0.25].forEach((x, i) => din(CAB, "变频器", [x, 0.1], { scale: 1.6, text: i ? "冷却泵变频器" : "冷冻泵变频器", labelAt: [0, 0.48, 0.3] }));
// 群控柜 → 六台水泵电机端（变频器在柜里）：贴地沿泵前走，每台泵一根分支接到电机尾部
pipe(world, [[-13.6, 0.15, 2.4], [-13.6, 0.03, 2.4], [-13.6, 0.03, 2.85], [CHWP[0].gx, 0.03, 2.85]], 0.022, CABLE);
for (const P of PUMPS) pipe(world, [[P.gx, 0.03, 2.85], [P.gx, 0.45, 2.85], [P.gx, 0.45, PZ + 0.62]], 0.016, CABLE);
// 群控柜 → 两台主机顶部电控箱（W01P 走 Modbus）：柜顶出线，贴着楼板下 3.6 m 走到电控箱正上方，往下接入箱顶
const ZB = CHL_Z - 0.156;
CHLS[0].ready.then(({ boxTop: [, by] }) => pipe(world, [[-13.75, 2.05, 1.7], [-13.75, 3.6, 1.7], [-13.75, 3.6, ZB], [CHLS[0].gx, 3.6, ZB], [CHLS[0].gx, by, ZB]], 0.015, CABLE));
CHLS[1].ready.then(({ boxTop: [, by] }) => pipe(world, [[CHLS[1].gx, 3.6, ZB], [CHLS[1].gx, by, ZB]], 0.015, CABLE));

// ---------- 屋面：4 台冷却塔（照一期），进水总管在塔前、出水总管在塔后 ----------
// 冷却回水管从 B1 上来接进水总管；每台塔一根进水立管（带进水阀）翻过塔顶，分两路落进两侧布水槽；塔出水 → 出水总管 → 下到 B1 冷却塔出水管
const YIN = ROOF + 0.45, YOUT = ROOF + 0.347, YTOP = ROOF + 2.6;
const ZIN = 1.3, ZOUT = -1.3, RT = 0.08;
const TOWERS = [-5.7, -8.1, -10.5, -12.9].map((tx, i) => {
  block(world, [tx - 1.0, ROOF, -1.12], [tx + 1.0, ROOF + 0.16, 1.12], MAT.conc);
  const grp = turned(tx, 0, ROOF + 0.16);
  const t = coolingTower(grp, [0, 0, 0], { w: 1.9, d: 1.9 });
  const tagObj = label(world, `冷却塔 ${i + 1}#`, [tx, ROOF + 3.05, 0], i ? "tag tag-dim" : "tag tag-main");
  focusable(grp, { dir: [0.3, 0.6, 1], dist: 5, tag: tagObj });
  const rx = tx + 0.8, drop = ROOF + 0.16 + t.top + 0.1;
  pipe(world, [[rx, YIN, ZIN], [rx, YTOP, ZIN], [rx, YTOP, -0.75], [rx, drop, -0.75]], RT, COOL_R);
  pipe(world, [[rx, YTOP, 0.75], [rx, drop, 0.75]], RT, COOL_R);
  tee(world, [rx, YIN, ZIN], COOL_R, R);
  tee(world, [rx, YTOP, 0.75], COOL_R, RT);
  valve([rx, ROOF + 1.3, ZIN], "y");
  if (!i) label(world, "进水阀", [rx, ROOF + 1.75, ZIN + 0.3], "tag tag-dim");
  const out = ROT(t.outlet, [tx, 0]);
  pipe(world, [[out[0], YOUT, 0], [tx + 1.18, YOUT, 0], [tx + 1.18, YOUT, ZOUT]], RT, COOL_S);
  tee(world, [tx + 1.18, YOUT, ZOUT], COOL_S, R);
  return { ...t, g: grp };
});
const XIN = TOWERS[3].g.position.x + 0.8, XOUT = TOWERS[3].g.position.x + 1.18;
pipe(world, [C2.condOut, [K2, hi, Z.CW], [K2, HY, Z.CW], [-2.45, HY, Z.CW], [-2.45, YIN, Z.CW], [-2.45, YIN, ZIN], [XIN, YIN, ZIN]], R, COOL_R);
pipe(world, [[XOUT, YOUT, ZOUT], [-2.75, YOUT, ZOUT], [-2.75, YOUT, Z.TW], [-2.75, HY, Z.TW], [CWP[2].gx, HY, Z.TW], [CWP[2].gx, CWP[2].inlet[1], Z.TW], CWP[2].inlet], R, COOL_S);
label(world, "冷却塔进水总管", [-3.6, ROOF + 0.85, ZIN], "tag tag-dim");
label(world, "冷却塔出水总管", [-3.6, ROOF + 0.75, ZOUT], "tag tag-dim");

// ---------- 1F、2F：组合式空调箱 ----------
// 表冷段接管朝 +z：供水从供水立管往西出、沿组空前方 z = -0.2 走到表冷段正前方再接入；回水高一层，沿同一走廊回到回水立管
const AHUS = [0, 1].map((i) => {
  const y = FLOORS[i];
  const A = ahu(world, [-9, y, -1.2]);
  if (!i) A.tagObj = label(A.g, "组合式空调箱", [0, 2.1, 0], "tag tag-main");
  focusable(A.g, { dir: [0.3, 0.4, 1], dist: 4.5, tag: A.tagObj });
  const ys = y + 0.6, yr = y + 1.2;
  pipe(world, [[RS[0], ys, RS[1]], [-4.4, ys, RS[1]], [-4.4, ys, -0.2], [A.coil.sup[0], ys, -0.2], A.coil.sup], RB, SUP);
  pipe(world, [A.coil.ret, [A.coil.ret[0], yr, -0.2], [RR[0], yr, -0.2], [RR[0], yr, RR[1]]], RB, RET);
  tee(world, [RS[0], ys, RS[1]], SUP, R);
  tee(world, [RR[0], yr, RR[1]], RET, R);
  // 送风：送风段 → 上翻到吊顶 → 往前两个散流器；回风：吊顶 → 混合段
  duct(world, [[-6.9, y + 1.1, -1.2], [-6.3, y + 1.1, -1.2], [-6.3, y + 2.7, -1.2], [-6.3, y + 2.7, 1.9]], [0.6, 0.4]);
  for (const z of [0.4, 1.5]) {
    block(world, [-6.6, y + 2.47, z - 0.3], [-6.0, y + 2.5, z + 0.3], MAT.dark);
    AIRS.push(airFlow([-6.3, y + 2.47, z], { width: 0.5, dir: [1, 0, 0], drop: 1.8 }));
  }
  duct(world, [[-11.1, y + 1.1, -1.2], [-11.8, y + 1.1, -1.2], [-11.8, y + 2.75, -1.2], [-11.8, y + 2.75, 1.2]], [0.5, 0.35], "#e7ebec");
  block(world, [-12.05, y + 2.545, 0.85], [-11.55, y + 2.575, 1.35], MAT.dark); // 回风口
  return A;
});

// ---------- 3F、4F：客房风机盘管 + F18G ----------
const FCUS = [2, 3].map((i) => {
  const y = FLOORS[i];
  guestRoom(world, -11.2, y);
  const F = ceilingFcu(world, [-5.55, y, -2.65]);
  F.led.material.emissiveIntensity = 2;
  AIRS.push(airFlow(F.outlet));
  const yp = F.supPort[1];
  // 接管朝 +x：供水沿后墙 z = -2.8 直通供水立管；回水在 z = -2.5，往前绕到回水立管
  pipe(world, [F.supPort, [RS[0], yp, F.supPort[2]]], 0.05, SUP);
  pipe(world, [F.retPort, [-4.5, yp, F.retPort[2]], [-4.5, yp, RR[1]], [RR[0], yp, RR[1]]], 0.05, RET);
  tee(world, [RS[0], yp, RS[1]], SUP, R);
  tee(world, [RR[0], yp, RR[1]], RET, R);
  pipe(world, [F.drain, [-4.85, y + 2.6, -2.7], [-4.85, y + 2.6, -2.2], [-3.15, y + 2.6, -2.2]], 0.025, DRAIN);
  tee(world, [-3.15, y + 2.6, -2.2], DRAIN, 0.035);
  const g = piece("F18G");
  g.position.set(-6.5, y + 1.3, -2.99);
  g.add(X.product("F18G", 1.6));
  if (i === 3) g.userData.tag = tag(g, "F18G", [0, 0.32, 0.05]);
  focusable(g, { dir: [0.15, 0.1, 1], dist: 0.9, tag: g.userData.tag });
  return F;
});
drainRiser(world, [-3.15, -2.2], FLOORS[3] + 2.6);
{
  const g = piece("4G温湿度");
  g.position.set(-3.4, ROOF, 1.6);
  cyl(g, 0.025, 1.4, [0, 0.7, 0], MAT.steel, { segments: 10 });
  const d = X.product("4G温湿度", 2.4);
  d.position.set(0, 1.3, 0.05);
  g.add(d);
  g.userData.tag = tag(g, `4G 温湿度 <b data-screen="out"></b>`, [0, 1.8, 0]);
  focusable(g, { dir: [1, 0.3, 0.35], dist: 1.4, lift: 0.55, tag: g.userData.tag });
}

// ================= B 楼 =================
// ---------- 多联机外机：顶出风；正面下部是电控舱，S75G 装在里面，舱门铰在左边（点外机开 / 关舱门） ----------
const ODUS = [];
const FIN = mat("#5b6166", { rough: 0.6 });
const LID = mat("#f3f4f2", { rough: 0.45 });
function vrfOdu([cx, y, cz], { w = 1.0, h = 1.7, d = 0.8, name, s75Tag } = {}) {
  const g = new THREE.Group();
  world.add(g);
  const x0 = cx - w / 2, x1 = cx + w / 2, zb = cz - d / 2, zf = cz + d / 2, zc = zf - 0.22, b0 = y + 0.18, b1 = y + 0.93;
  for (const z of [zb + 0.1, zf - 0.1]) block(g, [x0 + 0.05, y, z - 0.04], [x1 - 0.05, y + 0.1, z + 0.04], MAT.steel);
  block(g, [x0, y + 0.1, zb], [x1, y + h, zc], MAT.white); // 机身
  block(g, [x0, b1, zc], [x1, y + h, zf], MAT.white); // 电控舱上沿
  block(g, [x0, y + 0.1, zc], [x1, b0, zf], MAT.white); // 下沿
  for (const x of [x0, x1 - 0.06]) block(g, [x, b0, zc], [x + 0.06, b1, zf], MAT.white); // 两侧
  block(g, [x0 + 0.06, b0, zc], [x1 - 0.06, b1, zc + 0.006], MAT.panel); // 舱内安装板
  // 冷凝器：背面和两侧的深色翅片
  block(g, [x0 + 0.06, b1 + 0.08, zb - 0.006], [x1 - 0.06, y + h - 0.08, zb], FIN);
  for (const x of [x0 - 0.006, x1]) block(g, [x, b1 + 0.08, zb + 0.06], [x + 0.006, y + h - 0.08, zc - 0.04], FIN);
  const rotor = fanStack(g, [cx, y + h, cz], Math.min(w, d) * 0.4, 0.3);
  const lid = new THREE.Group();
  lid.position.set(x0, b0, zf);
  g.add(lid);
  block(lid, [0.004, 0.004, 0], [w - 0.004, b1 - b0 - 0.004, 0.018], LID);
  block(lid, [w - 0.12, (b1 - b0) / 2 - 0.05, 0.018], [w - 0.09, (b1 - b0) / 2 + 0.05, 0.035], MAT.dark); // 把手
  const s = piece("S75G");
  s.position.set(cx, b0 + 0.2, zc + 0.006);
  s.userData.lift = 0.12;
  s.add(X.product("S75G", 1.8));
  if (s75Tag) s.userData.label = tag(s, s75Tag, [0, 0.32, 0.2]);
  const rec = { g, rotor, lid, open: false, t: 0, v: 0, tagObj: label(g, name, [cx, y + h + 0.55, cz], "tag tag-dim") };
  focusable(g, { dir: [0.2, 0.35, 1], dist: 3, action: () => (rec.open = !rec.open) }).toggleOnly = true;
  ODUS.push(rec);
  return rec;
}

// 冷媒管：气管（粗）走 pts，液管（细）整体错开 OFF，任何走向上两根都不重叠
const OFF = [0.06, -0.07, 0.06];
const shift = ([x, y, z]) => [x + OFF[0], y + OFF[1], z + OFF[2]];
function refrig(pts) {
  pipe(world, pts, 0.03, REFRIG);
  pipe(world, pts.map(shift), 0.018, REFRIG);
}
const refTee = (at) => (tee(world, at, REFRIG, 0.03), tee(world, shift(at), REFRIG, 0.018));
// 每层：主管沿后墙 zm 走到会议室天花机，途中三通分一路去大开间天花机
const CAS_MAIN = [5.5, -0.4], CAS_MEET = [11.1, -1.6];
function floorRefrig(i, from, zm = -2.6) {
  const yc = FLOORS[i] + 2.95, yt = FLOORS[i] + 2.85; // 主管在吊顶上方，到天花机背后再落到机顶接口
  refrig([...from, [CAS_MEET[0], yc, zm], [CAS_MEET[0], yc, CAS_MEET[1] - 0.3], [CAS_MEET[0], yt, CAS_MEET[1] - 0.3]]);
  refrig([[CAS_MAIN[0], yc, zm], [CAS_MAIN[0], yc, CAS_MAIN[1] - 0.3], [CAS_MAIN[0], yt, CAS_MAIN[1] - 0.3]]);
  refTee([CAS_MAIN[0], yc, zm]);
}

// ---------- 各层：隔间会议室（玻璃隔断、吊顶、人在传感器）+ 大开间，各一台天花机 ----------
const GLASS = new THREE.MeshStandardMaterial({ color: "#cfe6ef", transparent: true, opacity: 0.22, roughness: 0.1, depthWrite: false });
FLOORS.forEach((y, i) => {
  const top = y + 3.05;
  block(world, [8.55, y, -3], [8.65, top, -0.2], MAT.wall); // 会议室侧墙（冷媒管从这里穿过去）
  block(world, [9.69, y, -0.24], [13.6, top, -0.16], GLASS);
  block(world, [8.69, y + 2.15, -0.24], [9.65, top, -0.16], GLASS); // 门头亮子
  for (const x of [8.65, 9.65, 10.3, 12.0]) block(world, [x, y, -0.25], [x + 0.04, top, -0.15], MAT.steel);
  block(world, [8.69, y + 2.1, -0.25], [9.65, y + 2.15, -0.15], MAT.steel); // 门头横框
  // 会议室门：木门扇，两面拉手
  block(world, [8.71, y + 0.05, -0.225], [9.63, y + 2.09, -0.175], MAT.wood);
  for (const z of [-0.245, -0.155]) box(world, [0.025, 0.2, 0.025], [9.5, y + 1.02, z], MAT.steel);
  for (const [y0, y1] of [[y, y + 0.05], [top - 0.05, top]]) block(world, [8.65, y0, -0.25], [13.6, y1, -0.15], MAT.steel); // 地轨、顶轨
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(4.95, 0.02, 2.76), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.6, roughness: 0.9, depthWrite: false }));
  ceil.position.set(11.125, y + 2.54, -1.62);
  world.add(ceil);
  // 会议桌椅
  block(world, [9.6, y + 0.72, -2.3], [12.6, y + 0.76, -1.0], MAT.wood);
  for (const [x, z] of [[9.7, -2.2], [12.5, -2.2], [9.7, -1.1], [12.5, -1.1]]) box(world, [0.05, 0.72, 0.05], [x, y + 0.36, z], MAT.steel);
  for (const x of [10.1, 11.1, 12.1]) for (const z of [-2.6, -0.7]) box(world, [0.45, 0.45, 0.45], [x, y + 0.22, z], MAT.fabric);
  // 人在传感器：会议室吊顶上
  {
    const g = new THREE.Group();
    g.position.set(12.6, y + 2.49, -0.9);
    world.add(g);
    cyl(g, 0.07, 0.03, [0, 0.025, 0], MAT.white, { segments: 20 });
    cyl(g, 0.035, 0.02, [0, 0, 0], mat("#cfd3d5", { rough: 0.3 }), { segments: 16 });
    focusable(g, { dir: [0.3, -0.45, 1], dist: 1.2, tag: tag(g, "人在传感器", [0, -0.22, 0]) });
  }
  // 大开间办公
  for (const x of [3.6, 5.8]) officeDesk(world, x, y, 0.4);
  for (const [cx, cz] of [CAS_MAIN, CAS_MEET]) {
    const c = cassette(world, [cx, y, cz]);
    c.led.material.emissiveIntensity = 2;
    for (const [ox, oy, oz, dir] of c.outlets.slice(0, 2)) AIRS.push(airFlow([ox, oy, oz], { width: 0.55, dir, drop: 1.3, count: 6 }));
  }
  if (i === 0) label(world, "多联机内机（天花机）", [CAS_MAIN[0], y + 3.0, CAS_MAIN[1]], "tag tag-dim");
});

// ---------- 1F、2F：外机放在室内西北角，只供本层 ----------
[0, 1].forEach((i) => {
  const y = FLOORS[i];
  vrfOdu([2.5, y, -2.45], { w: 0.9, h: 1.3, d: 0.7, name: `${i + 1}F 外机（室内角落）` });
  // 接管从外机东侧出（先沿 +x），上到吊顶再沿后墙走
  floorRefrig(i, [[2.85, y + 0.35, -2.6], [3.2, y + 0.35, -2.6], [3.2, y + 2.95, -2.6]]);
});

// ---------- 屋面：8 台外机，前排 1～4 号组合供 3F、后排 5～8 号组合供 4F ----------
const ODX = [3.6, 5.2, 6.8, 8.4];
const YH = ROOF + 0.35; // 屋面冷媒集管标高
[[0.2, -0.45], [-2.1, -2.75]].forEach(([cz, zh], row) => {
  ODX.forEach((cx, k) => {
    const n = row * 4 + k + 1;
    vrfOdu([cx, ROOF, cz], { name: n === 1 ? `多联机外机 ${n} 号` : `${n} 号`, s75Tag: n === 1 ? "S75G · 装在外机电控舱里" : null });
    if (k < 3) (refrig([[cx, YH, cz - 0.3], [cx, YH, zh]]), refTee([cx, YH, zh])); // 背面接管 → 集管
  });
});
const FAULTY = ODUS[3]; // 屋面 2 号外机（前排第 2 台；ODUS 前两台是 1F、2F 室内外机）
// 前排集管 → 西头冷媒井 x = 2.1 → 3F；后排集管 → x = 2.4 → 4F（主管贴后墙 z = -2.75）
floorRefrig(2, [[8.4, YH, -0.1], [8.4, YH, -0.45], [2.1, YH, -0.45], [2.1, YH, -2.6], [2.1, FLOORS[2] + 2.95, -2.6]]);
floorRefrig(3, [[8.4, YH, -2.4], [8.4, YH, -2.75], [2.4, YH, -2.75], [2.4, FLOORS[3] + 2.95, -2.75]], -2.75);
label(world, "冷媒立管", [2.25, ROOF + 0.7, -2.9], "tag tag-dim");

// ---------- 屋面智能控制柜：上排电源（空开、防雷、24V 电源、插座）+ A03FG，往下两台 A02、两排 8 块电表，最下面接线端子排 ----------
const CABB = cabinet({ at: [11.6, ROOF + 0.35, 1.7], w: 0.8, h: 1.6, d: 0.35, stand: 0.35, plate: ["多联机", "智能控制柜"], rails: [0.13, 0.36, 0.66, 0.98, 1.26] });
{
  const I = CABB.inside;
  const W = mat("#eef0ee", { rough: 0.5 });
  const red = mat("#d33a2c", { rough: 0.5 }), blue = mat("#2f6fd8", { rough: 0.5 });
  block(I, [-0.34, 1.19, 0.012], [-0.27, 1.37, 0.1], W); // 空开
  block(I, [-0.32, 1.27, 0.1], [-0.29, 1.31, 0.115], blue);
  for (const x of [-0.26, -0.215]) (block(I, [x, 1.19, 0.012], [x + 0.04, 1.37, 0.09], W), block(I, [x + 0.008, 1.29, 0.09], [x + 0.032, 1.31, 0.094], mat("#3fb34b"))); // 防雷
  block(I, [-0.165, 1.18, 0.012], [-0.055, 1.38, 0.1], mat("#3a3f45", { rough: 0.5 })); // 24V 电源
  block(I, [-0.15, 1.34, 0.1], [-0.13, 1.36, 0.104], mat("#4dff7a", { emissive: "#4dff7a", emissiveIntensity: 1.4 }));
  block(I, [-0.045, 1.19, 0.012], [0.02, 1.37, 0.09], W); // 插座
  block(I, [-0.035, 1.25, 0.09], [0.01, 1.31, 0.094], mat("#9aa1a6"));
  for (let k = 0; k < 8; k++) cyl(I, 0.004, 0.08, [-0.33 + k * 0.05, 1.42, 0.05], k % 2 ? blue : red, { segments: 6 });
  // 接线端子排
  for (let k = 0; k < 34; k++) {
    const x = -0.3385 + k * 0.02;
    block(I, [x, 0.09, 0.012], [x + 0.017, 0.2, 0.06], k % 2 ? mat("#b9bec2") : mat("#d9dde0"));
    cyl(I, 0.004, 0.07, [x + 0.0085, 0.235, 0.04], k % 2 ? blue : red, { segments: 6 });
  }
}
din(CABB, "A03FG", [0.25, 1.18], { scale: 1.6, text: "A03FG 多联机网关", labelAt: [0, 0.3, 0.15] });
[-0.17, 0.17].forEach((x, i) => din(CABB, "A02S/F/EG", [x, 0.92], { scale: 1.6, text: `A02 多联机网关 ${i + 1}#`, labelAt: [0, 0.24, 0.15] }));
[0.6, 0.3].forEach((y, r) => [-0.27, -0.09, 0.09, 0.27].forEach((x, k) => {
  const n = r * 4 + k + 1;
  din(CABB, "电表", [x, y], { scale: 1.6, text: n === 1 ? `电表 1#～8# · 屋面外机 <b data-screen="roofkw"></b>` : `${n}#`, labelAt: [0, 0.2, 0.12] });
}));
// 控制柜 → 屋面外机通讯线：柜底出线，贴屋面走前排外机前面，再绕到后排外机前面
pipe(world, [[11.6, ROOF + 0.35, 1.6], [11.6, ROOF + 0.03, 1.6], [11.6, ROOF + 0.03, 0.75], [2.75, ROOF + 0.03, 0.75], [2.75, ROOF + 0.03, -1.55], [8.4, ROOF + 0.03, -1.55]], 0.014, CABLE);
// 每台外机一根分支，从电控舱下沿进去
for (const [z0, z1] of [[0.75, 0.57], [-1.55, -1.73]]) for (const cx of ODX) pipe(world, [[cx, ROOF + 0.03, z0], [cx, ROOF + 0.03, z1], [cx, ROOF + 0.3, z1]], 0.01, CABLE);
// E51 掌上医生（方案 2，维修人员带到屋面，放在 2 号外机前）
{
  const g = piece("E51");
  g.position.set(5.2, ROOF + 0.01, 1.1);
  const d = X.product("E51", 2.5);
  d.rotation.y = 0.15;
  g.add(d);
  g.userData.tag = tag(g, `E51 掌上医生 <b data-screen="e51"></b>`, [0, 0.4, 0]);
  focusable(g, { dir: [0.2, 0.8, 0.8], dist: 1.1, tag: g.userData.tag });
}
FAULTY.tagObj.element.innerHTML = `2 号 <b data-screen="odu"></b>`;

// ---------- 动画 ----------
onFrame((dt, r, st) => {
  TOWERS.forEach((t) => (t.rotor.rotation.y += 9 * dt));
  AHUS.forEach((A) => (A.wheel.rotation.z += 10 * dt));
  AIRS.forEach((air) => air(dt, true));
  ODUS.forEach((o) => {
    const bad = st.mode === 2 && st.fault && o === FAULTY;
    o.v = ease(o.v, bad ? 0 : 10, dt, 1.2);
    o.rotor.rotation.y += o.v * dt;
    o.t = ease(o.t, (st.mode === 2 ? o.open && o === FAULTY : o.open) ? 1 : 0, dt, 0.25); // 方案 2 没有 S75G，只开故障那台给 E51 看
    o.lid.rotation.y = -o.t * 1.9;
  });
  FAULTY.tagObj.element.classList.toggle("tag-alarm", st.mode === 2 && st.fault);
});
CHLS.forEach((c, i) => X.running(c.g, () => !i, { on: "#35b56e" })); // 2# 备用
PUMPS.forEach((p, i) => X.running(p.g, () => i % 3 < 2, { on: "#2f6fd8" })); // 两组各 3# 备用
TOWERS.forEach((t) => X.running(t.g, () => true));
AHUS.forEach((A) => X.running(A.g, () => true));
FCUS.forEach((F) => X.running(F.g, () => true));
ODUS.forEach((o) => X.running(o.g, (r, st) => !(st.mode === 2 && st.fault && o === FAULTY)));
X.start();
