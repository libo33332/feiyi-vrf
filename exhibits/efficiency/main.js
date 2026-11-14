// 场景 08：能效检测。一栋在用的水机楼（建模搬自 01 新建项目群控的 A 楼）：B1 制冷机房复刻外滩源一期（2 台离心机、3 台冷冻泵、3 台冷却泵，
// 各留一台备用），1F 组合式空调箱，2F 风机盘管客房（01 原有的 2F、3F 去掉，重点放在制冷机房和屋面），屋面 4 台冷却塔。不停机、不破管地加装采集设备，算出机房能效、评估节能空间：
// 客户原有的水系统（没有群控，只有原有电表、传统压力表），飞奕的产品打包放在便携式能效诊断箱里上门，装 7 天测完拆走：W01G 读主机运行数据，E90A + E90B 测主机和没有电表的冷却泵用电、FQ31 读原有电表，
// 冷冻泵换无线压力、总管贴片温度、集水盘投入式温度、屋面 4G 温湿度；方案 2 再加外夹式热量表实测冷量。原群控系统留下的柜子、传感器 11-05 都删了。
// 教学示意参数：主机 COP 5.2（室外 32 ℃），每升 1 ℃ 约降 2%；泵、塔按定频估算。机房能效 = 冷量 ÷（主机 + 冷冻泵 + 冷却泵 + 冷却塔）电功率。
import { createExhibit, modesOf, ease, clamp, THREE } from "./kit/exhibit-kit.js";
import { meterRow, valveModel } from "./waitanyuan-parts.js";
import { M as MAT, SUP, RET, COOL_S, COOL_R, DRAIN, CABLE, building, chiller, pump, coolingTower, ceilingFcu, guestRoom, ahu, duct, fanStack, tee, pipe, block, box, cyl, mat, label, inlineHeatMeter, drainRiser } from "./kit/equipment.js";
import { controlPanel, powerPanel, controlDoor, powerDoor, screenDraw, e90b, e90aLeds, W01G_AT, W01G_LEDS, E90A_AT, E90A_LEDS, E90B_AT } from "./chiller-panels.js";
import { waves, link, pulse, BLUE, GREEN } from "./signals.js";
import { led, growWire } from "./parts.js";
import { gaugeFitting, dialGauge, wirelessGauge, diagPanel, diagDoor, diagThumb, wallSocket, DIAG } from "./pressure-kit.js";
import { meterPanel, e90Panel, fq31Leds } from "./meter-box.js";
import { shoot, doneShooting } from "./thumbs.js";
import { immersionMount, strapSensor, wirelessNode, clampTransducer, heatMeterHead, setScreen } from "./thermal-kit.js";
import { cleanBand, pasteDab } from "./insulation.js";
import { heatMeterCloseup, CU_SEL, CU_INS, CU_WAIT, CU_REM } from "./hm-closeup.js";
import { tempCloseup, CT_INS, CT_WAIT, CT_REM } from "./temp-closeup.js";
import { polyline } from "./parts.js";
import { engineer, flights } from "./engineer.js";

// 方案名、卖给谁、产品读 data/scenarios.json（矩阵）。各方案在这个场景里的做法：
//   方案 1：电量实测；冷量用主机自报数据估算（±15%）。一周数据就能出机房能效和节能空间的初步结论
//   方案 2：冷冻水供水总管上加热量表，冷量也是实测（±5%）；能拆出主机、水泵、冷却塔各占多少电，评估结果可以直接做改造依据
const MODES = modesOf("能效检测");
const fmt = (v, d = 1) => v.toFixed(d);

// 教学示意参数（典型「粗放运行」的既有机房，不是实测）：1# 离心机额定 1400 kW，60% 负荷 → 冷量 840 kW，主机 COP 5.0；
// 两台冷冻泵（各 22 kW）、两台冷却泵（各 30 kW）定频常开，四台冷却塔风机（各 5.5 kW）全开；冷冻水实际温差 3.2 ℃（设计 5 ℃）。
// 机房能效 = 冷量 ÷（主机 + 冷冻泵 + 冷却泵 + 冷却塔）电功率。对标线：低于 3.5 需要改进、5.0 优秀（ASHRAE Guideline 22，见深圳 SJG 142-2023 条文说明）。
// 方案 1 的冷量用主机自报数据估算，误差按 ±15%；方案 2 用热量表实测，误差按 ±5%。
const QC = 840, COP = 5.0, DT = 3.2, GOOD = 5.0, POOR = 3.5;
function solve(st) {
  const chillerKw = QC / COP, chwpKw = 2 * 22, cwpKw = 2 * 30, towerKw = 4 * 5.5;
  const plantKw = chillerKw + chwpKw + cwpKw + towerKw;
  const eer = QC / plantKw, err = st.mode === 1 ? 0.15 : 0.05;
  return { chillerKw, chwpKw, cwpKw, towerKw, plantKw, eer, err, lo: eer * (1 - err), hi: eer * (1 + err), saving: 1 - eer / GOOD, flow: QC / (1.163 * DT) };
}

// 底部产品卡片：场景搭完以后才填（见文件末尾「产品卡片」），卡片点一下镜头飞到它装的地方
let CARDS = null;
const X = createExhibit({
  cards: (m) => (CARDS ? CARDS(m) : []),
  modes: MODES,
  state: { ids: true },
  view: { pos: [0, 22.5, 49], target: [-10.5, 6.6, 0] }, // 楼矮了两层，镜头拉近，制冷机房和屋面都在画面里
  inputs: [{ type: "button", key: "ids", label: "编号", on: "显示（点击关闭）", off: "关（点击显示）" }],
  legend: ["供水", "回水", "冷却水", "冷却回水", "送风", "通讯线", ["数据上云（4G）", "#3fb6ff"], ["现场通讯（485 / LoRa）", "#35c46a"]],
  solve: (st) => {
    const r = solve(st);
    return {
      ...r,
      flowSpeed: 0.85,
      screens: {
        w01: `负荷 60% · COP ${fmt(COP, 1)}`,
        w01s: "备用 · 待机",
        hm: `冷量 ${fmt(QC, 0)} kW = ${fmt(r.flow, 0)} m³/h × ${fmt(DT, 1)} ℃`,
        kw: `${fmt(r.plantKw, 0)} kW`,
        e90: "380 V",
        e90b: `${fmt(r.chillerKw, 0)} kW`,
        e90bs: "0 kW · 待机",
        out: "32 ℃ · 湿度 60%",
        fq11: "",
      },
    };
  },
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

const FLOORS = [4.25, 7.55]; // 1F 组合式空调箱、2F 客房（01 原 4F）；01 的 2F、3F 去掉了
const ROOF = 10.85;
const LIFT = 2 * 3.3; // 去掉的两层层高：编号时 2F 和屋面按原来的高度排，原来的编号不变
const GRADE = 3.8; // 室外地坪
const R = 0.11, RB = 0.07;
const AIRS = [];
// A 楼横跨 x -24～0，默认的阴影范围（±14 米）罩不全；太阳方向不变，阴影相机对准楼体中心，范围按包围盒算
{
  const { sun, scene } = X;
  const C = new THREE.Vector3(-11, 9, 0);
  sun.target.position.copy(C);
  scene.add(sun.target);
  sun.position.copy(C).add(new THREE.Vector3(-8, 22, 14).multiplyScalar(1.6));
  const view = new THREE.Matrix4().lookAt(sun.position, C, new THREE.Vector3(0, 1, 0)).setPosition(sun.position).invert();
  const lo = new THREE.Vector3(Infinity, Infinity, Infinity), hi = lo.clone().negate();
  for (const x of [-24.5, 1]) for (const y of [-0.6, ROOF + 4]) for (const z of [-6.5, 6.5]) {
    const p = new THREE.Vector3(x, y, z).applyMatrix4(view);
    lo.min(p), hi.max(p);
  }
  Object.assign(sun.shadow.camera, { left: lo.x, right: hi.x, bottom: lo.y, top: hi.y, near: Math.max(0.5, -hi.z), far: -lo.z });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(4096, 4096);
}


// ---------- 楼体：带地下室的水机楼（搬自 01 新建项目群控的 A 楼，去掉了 B 楼多联机） ----------
const AX0 = -20, AZ1 = 4.8; // 西墙、前沿
building(world, { x0: AX0, x1: -2, z1: AZ1, floors: FLOORS.map((y) => ({ y })), roof: ROOF, back: false }); // 后墙在下面做成会落下的墙
block(world, [-2, -0.54, -5.79], [1, GRADE - 0.55, 3.81], MAT.soil); // 楼东侧的土层，封上地下室东侧剖面；底面、背面比楼体底座退 1 厘米，免得面重合闪烁
block(world, [-2, -0.54, 3.8], [1, GRADE - 0.1, AZ1 + 0.79], MAT.soil);
block(world, [-2, GRADE - 0.1, -5.79], [1, GRADE, AZ1 + 0.79], MAT.grass);
block(world, [-2.2, GRADE - 0.55, -3.0], [-2, FLOORS[0] - 0.25, AZ1], MAT.conc); // 东侧地坪到 1F 楼板之间的外墙（从后墙内皮起，不和后墙的面重合）
label(world, "既有水机系统 · 加装能效检测", [-11, ROOF + 5.1, 1.5], "tag tag-main"); // 11-04 往上挪，给下面的云让位置（编号按高度分层，这一层不变）
[["B1 · 制冷机房", 0], ["1F · 组合式空调箱", FLOORS[0]], ["2F · 客房（风机盘管）", FLOORS[1]], ["屋面 · 4 台冷却塔", ROOF]].forEach(([t, y]) => label(world, t, [AX0 - 0.2, y + 0.35, AZ1 + 0.1], "tag tag-floor"));

// ================= A 楼 =================
// ---------- B1 制冷机房：复刻外滩源一期制冷机房 ----------
// 2 台离心机（2# 备用）、3 台冷冻水泵 + 3 台冷却水泵（各 3# 备用）。机组靠后墙、长边沿 z、水室朝前；水泵一排在前面，前墙剖成 1 米矮墙（同一期东墙）。
// 六根总管在两者之间沿 x 走（标高 2.9 m），从后往前：冷冻水供水总管 → 冷却塔出水管 → 冷却回水管 → 冷却泵出水管 → 冷冻泵进水管 → 冷冻水回水总管（冷冻泵出口正上方）。
// 西头隔出配电室（8 台柜，4# 柜里两台变频器），后墙东段 3 台智能模块控制柜，1# 冷机西侧冷机配电柜 + 电表柜；传感器信号线沿顶上的线缆桥架回控制柜。
const HY = 2.9, RC = 0.075, YT = 3.76; // 总管标高、支管半径、桥架里信号线的标高
const CABLE_R = 0.01;
const ROT = ([x, y, z], [gx, gz]) => [gx + z, y, gz - x]; // 绕 y 转 90°：局部 +x → 世界 -z
function turned(gx, gz, y = 0) {
  const g = new THREE.Group();
  g.position.set(gx, y, gz);
  g.rotation.y = Math.PI / 2;
  world.add(g);
  return g;
}
const wire = (pts) => pipe(world, pts, CABLE_R, CABLE);
// 会自动落下的墙（同外滩源机房）：墙面朝向镜头时落到底（low），免得挡住里面；背对镜头时升回整面墙。
// pieces 为各块墙的 [min, max, 材质?]，facing(镜头位置) 判断墙面是否朝着镜头；attached 里挂在墙上的东西，墙落到它下面时一起藏起来
const DROP_WALLS = [];
function dropWall(pieces, facing, material = MAT.wall, low = 0) {
  const meshes = pieces.map(([a, b, m2]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m2 ?? material);
    m.castShadow = m.receiveShadow = true;
    world.add(m);
    return { m, a, b };
  });
  const top = Math.max(...pieces.map(([, b]) => b[1]));
  const rec = { meshes, facing, low, h: top, top, attached: [] };
  DROP_WALLS.push(rec);
  layoutDropWall(rec);
  return rec;
}
function layoutDropWall(rec) {
  for (const { m, a, b } of rec.meshes) {
    const top = Math.min(b[1], rec.h);
    m.visible = top > a[1] + 0.005;
    m.scale.set(b[0] - a[0], Math.max(top - a[1], 0.001), b[2] - a[2]);
    m.position.set((a[0] + b[0]) / 2, (a[1] + top) / 2, (a[2] + b[2]) / 2);
  }
}
const FRONT = dropWall([[[AX0, 0, AZ1 - 0.2], [-2, 4.0, AZ1]]], (cam) => cam.z > AZ1); // 机房前墙（水泵噪声传感器挂在上面，墙落下时跟着藏起来）
let B1_BACK; // 地下室后墙（墙上挂的热量表、插座挂在它的 attached 里，墙落下时一起藏）
// 后墙：镜头转到楼后面时逐层落到本层楼板；地下室后墙连同墙外的土层、草皮一起落到底
{
  const behind = (cam) => cam.z < -3.2;
  B1_BACK = dropWall([[[AX0 - 0.2, -0.1, -5.8], [-2, GRADE, -3.2], MAT.soil], [[AX0 - 0.2, GRADE, -5.8], [-2, GRADE + 0.06, -3.2], MAT.grass], [[AX0 - 0.2, 0, -3.2], [-2, GRADE, -3], MAT.conc]], behind, MAT.wall, -0.1);
  const LV = [GRADE, ...FLOORS, ROOF, ROOF + 0.9];
  for (let k = 0; k < LV.length - 1; k++) dropWall([[[AX0 - 0.2, LV[k], -3.2], [-2, LV[k + 1], -3]]], behind, MAT.wall, LV[k]);
}
const CHL_Z = -1.3;
const CHLS = [[-9.0, "1#"], [-15.0, "2#（备用）"]].map(([gx, n], i) => {
  block(world, [gx - 0.85, 0, CHL_Z - 1.7], [gx + 0.85, 0.15, CHL_Z + 1.45], MAT.conc);
  const grp = turned(gx, CHL_Z);
  const c = chiller(grp, [0, 0.15, 0], { openPanels: true }); // 顶上两个柜子挖掉，下面另做能开门的
  const p = Object.fromEntries(Object.entries(c.ports).map(([k, v]) => [k, ROT(v, [gx, CHL_Z])]));
  const tagObj = label(world, `离心式冷水机组 ${n}`, [gx, 2.0, CHL_Z], i ? "tag tag-dim" : "tag tag-main");
  focusable(grp, { dir: [0.5, 0.4, 1], dist: 6, tag: tagObj });
  return { g: grp, ready: c.ready, gx, n: i + 1, p, W: c.W, panels: c.panels };
});
const PZ = 3.1;
const PUMPS = [[-4.6, "冷冻水泵 1#"], [-6.2, "冷冻水泵 2#"], [-7.8, "冷冻水泵 3#（备用）"], [-10.2, "冷却水泵 1#"], [-11.8, "冷却水泵 2#"], [-13.4, "冷却水泵 3#（备用）"]].map(([gx, name]) => {
  block(world, [gx - 0.4, 0, PZ - 0.85], [gx + 0.4, 0.12, PZ + 0.85], MAT.conc);
  const grp = turned(gx, PZ);
  const p = pump(grp, [0, 0, 0], { plinth: false });
  const tagObj = label(world, name, [gx, 1.45, PZ + 0.2], "tag tag-dim");
  focusable(grp, { dir: [0.4, 0.5, 1], dist: 3.2, tag: tagObj });
  return { g: grp, ready: p.ready, gx, name: name.replace(/（.*/, ""), inlet: ROT(p.inlet, [gx, PZ]), outlet: ROT(p.outlet, [gx, PZ]), r: p.r };
});
const CHWP = PUMPS.slice(0, 3), CWP = PUMPS.slice(3);
const Z = { CS: 0.55, TW: 0.91, CW: 1.27, CD: 1.63, CR: 1.99, EV: CHWP[0].outlet[2] };
const RS = [-3.7, -2.8], RR = [-3.5, -1.9]; // 供水立管、回水立管（管井），一直通到屋面最不利末端
const RISER_TOP = ROOF + 0.5;
const [C1, C2] = CHLS.map((c) => c.p);
const hi = C1.evapOut[1], lo = C1.evapIn[1];
const E1 = C1.evapIn[0], E2 = C2.evapIn[0], K1 = C1.condIn[0], K2 = C2.condIn[0]; // 两台机组蒸发器、冷凝器接管的 x
const ZA = 0.9; // 蒸发器进水竖管的位置（在供水总管和冷却塔出水管之间，竖管只到 2.25 m）
// 六根总管都是两头封堵的直管，机组、水泵一律从总管上三通接支管；每段支管挂在自己设备的支路上，设备停机（备用）时这段支管变灰、不流动
const CHL_ON = (i) => !i, PUMP_ON = (k) => k % 3 < 2; // 2# 冷机、两组 3# 泵备用
const cap = (at, axis, color, r = R) => cyl(world, r * 1.2, 0.04, at, mat(color, { rough: 0.4 }), { axis, segments: 20 });
function branch(pts, color, name, at = pts[pts.length - 1]) {
  pipe(world, pts, RC, color, { circuit: name });
  tee(world, at, color, R);
}
const P_ID = (P) => `pump-${PUMPS.indexOf(P)}`;
// 冷冻水：主机出水 → 冷冻水供水总管 → 供水立管 → 各层；各层回水 → 回水立管 → 冷冻泵进水管 → 冷冻泵 → 冷冻水回水总管 → 主机进水
const XW = E2 - 0.35, XK = Math.min(K2, CWP[2].outlet[0]) - 0.3;
pipe(world, [[XW, HY, Z.CS], [RS[0], HY, Z.CS], [RS[0], HY, RS[1]], [RS[0], RISER_TOP, RS[1]]], R, SUP);
cap([XW - 0.02, HY, Z.CS], "x", SUP);
pipe(world, [[RR[0], RISER_TOP, RR[1]], [RR[0], 3.55, RR[1]], [RR[0], 3.55, Z.CR], [RR[0], HY, Z.CR], [CHWP[2].gx - 0.3, HY, Z.CR]], R, RET);
cap([CHWP[2].gx - 0.32, HY, Z.CR], "x", RET);
const xe = CHWP[0].outlet[0] + 0.3;
pipe(world, [[xe, HY, Z.EV], [XW, HY, Z.EV]], R, RET);
cap([xe + 0.02, HY, Z.EV], "x", RET), cap([XW - 0.02, HY, Z.EV], "x", RET);
CHLS.forEach((c, i) => {
  const [e, k] = [[E1, K1], [E2, K2]][i], id = `chl-${i}`;
  branch([c.p.evapOut, [e, hi, Z.CS], [e, HY, Z.CS]], SUP, id);
  branch([c.p.evapIn, [e, lo, ZA], [e, 2.25, ZA], [e, 2.25, Z.EV], [e, HY, Z.EV]], RET, id);
  branch([c.p.condIn, [k, lo, Z.CD], [k, HY, Z.CD]], COOL_S, id);
  branch([c.p.condOut, [k, hi, Z.CW], [k, HY, Z.CW]], COOL_R, id);
  X.flowing(id, () => CHL_ON(i));
});
// 水泵接管：泵口 → 法兰 → 同心变径（泵口细、支管粗）→ 支管。进口在泵的端头朝后（-z），出口在泵壳顶上朝上（+y）
const FLANGE = mat("#9aa1a6", { rough: 0.35, metal: 0.6 });
// 备用泵（不开）的支管是灰的，变径也用同样的灰：亮度 × 0.75（和管子的着色算法一致）
const offGrey = (color) => {
  const c = new THREE.Color(color), l = (c.r * 0.3 + c.g * 0.59 + c.b * 0.11) * 0.75;
  return `#${new THREE.Color(l, l, l).getHexString()}`;
};
function pumpNozzle(at, axis, sign, r0, color, on = true) {
  const F = 0.024, L = 0.12; // 法兰厚、变径长
  const along = (d) => (axis === "y" ? [at[0], at[1] + sign * d, at[2]] : [at[0], at[1], at[2] + sign * d]);
  cyl(world, r0 + 0.032, F, along(F / 2), FLANGE, { axis, segments: 24 });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(sign > 0 ? RC : r0, sign > 0 ? r0 : RC, L, 24), mat(on ? color : offGrey(color), { rough: 0.4 }));
  cone.position.set(...along(F + L / 2));
  if (axis === "z") cone.rotation.x = Math.PI / 2;
  cone.castShadow = true;
  world.add(cone);
  return along(F + L - 0.005); // 支管从这里接出去（插进变径 5 毫米，不留缝）
}
const pumpIn = (P, color) => pumpNozzle(P.inlet, "z", -1, P.r.inlet, color, PUMP_ON(PUMPS.indexOf(P)));
const pumpOut = (P, color) => pumpNozzle(P.outlet, "y", 1, P.r.outlet, color, PUMP_ON(PUMPS.indexOf(P)));
for (const P of CHWP) {
  const a = pumpIn(P, RET), b = pumpOut(P, RET);
  branch([a, [P.gx, a[1], Z.CR], [P.gx, HY, Z.CR]], RET, P_ID(P));
  branch([b, [b[0], HY, Z.EV]], RET, P_ID(P));
}
// 冷机旁通：冷冻水回水总管 → 供水总管，从总管上方跨过去（只开一台主机时关着，不流动）
const XB = -8.25;
pipe(world, [[XB, HY, Z.EV], [XB, 3.35, Z.EV], [XB, 3.35, Z.CS], [XB, HY, Z.CS]], RC, SUP, { circuit: "bypass" });
tee(world, [XB, HY, Z.EV], RET, R);
tee(world, [XB, HY, Z.CS], SUP, R);
X.flowing("bypass", () => false);
// 冷却水：冷却塔出水 → 冷却塔出水管 → 冷却泵 → 冷却泵出水管 → 冷凝器（下进上出）→ 冷却回水管 → 冷却塔
const xk = Math.max(K1, CWP[0].outlet[0]) + 0.3;
pipe(world, [[xk, HY, Z.CD], [XK, HY, Z.CD]], R, COOL_S);
cap([xk + 0.02, HY, Z.CD], "x", COOL_S), cap([XK - 0.02, HY, Z.CD], "x", COOL_S);
for (const P of CWP) {
  const a = pumpIn(P, COOL_S), b = pumpOut(P, COOL_S);
  branch([b, [b[0], 2.0, b[2]], [b[0], 2.0, Z.CD], [b[0], HY, Z.CD]], COOL_S, P_ID(P));
  branch([a, [P.gx, a[1], Z.TW], [P.gx, HY, Z.TW]], COOL_S, P_ID(P));
}
PUMPS.forEach((P, k) => X.flowing(P_ID(P), () => PUMP_ON(k)));
// 阀门：机组冷冻阀、冷却阀装在下行竖管上（执行器朝前），旁通阀、冷冻出水总管电动阀装在横管上
// 阀门模型照搬外滩源：axis 为管道走向；竖管上的阀执行器朝前（+z）。切换阀（冷机冷冻 / 冷却阀、旁通阀）带开关指示，关着的指示灯灭、手柄转 90°
function valve(at, axis, name, { pipeR = RC, open = true, indicator = true } = {}) {
  const g = valveModel(pipeR, indicator);
  g.position.set(...at);
  const X3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const [ax, ay] = { x: [X3(1, 0, 0), X3(0, 1, 0)], z: [X3(0, 0, 1), X3(0, 1, 0)], y: [X3(0, 1, 0), X3(0, 0, 1)] }[axis];
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, ay, ax.clone().cross(ay)));
  world.add(g);
  if (g.userData.indicator && !open) {
    g.userData.indicator.group.rotation.y = Math.PI / 2;
    Object.assign(g.userData.indicator.material, { emissiveIntensity: 0 }).color.set("#6b7279");
  }
  const tagObj = tag(g, name, [0, 0.75, 0], "tag tag-near");
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: tagObj });
}
CHLS.forEach((c, i) => {
  valve([[E1, E2][i], 1.45, ZA], "y", `冷机 ${c.n}# 冷冻阀${i ? "（关）" : ""}`, { open: !i });
  valve([[K1, K2][i], 1.45, Z.CD], "y", `冷机 ${c.n}# 冷却阀${i ? "（关）" : ""}`, { open: !i });
});
valve([XB, 3.35, 1.73], "z", "冷机旁通阀（单供时关）", { open: false });
valve([-4.4, HY, Z.CS], "x", "冷冻出水总管电动阀", { pipeR: R, indicator: false });
[["冷冻水供水总管", -12.0, "CS"], ["冷却塔出水管", -12.6, "TW"], ["冷却回水管", -10.8, "CW"], ["冷却泵出水管", -11.4, "CD"], ["冷冻泵进水管", -7.0, "CR"], ["冷冻水回水总管", -9.6, "EV"]].forEach(([t, x, k]) => label(world, t, [x, 3.2, Z[k]], "tag tag-dim"));

// ---------- 线缆桥架：后墙一路（控制柜、冷机）、配电室一路、总管上方一路（总管传感器、流量计） ----------
const TRAY = mat("#9ea5aa", { rough: 0.45, metal: 0.4 });
function tray([x0, z0], [x1, z1], y = 3.72) {
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const [a, b] = alongX ? [[Math.min(x0, x1), z0 - 0.1], [Math.max(x0, x1), z0 + 0.1]] : [[x0 - 0.1, Math.min(z0, z1)], [x0 + 0.1, Math.max(z0, z1)]];
  block(world, [a[0], y, a[1]], [b[0], y + 0.012, b[1]], TRAY);
  for (const s of [0, 1]) {
    if (alongX) block(world, [a[0], y, s ? b[1] - 0.01 : a[1]], [b[0], y + 0.08, s ? b[1] : a[1] + 0.01], TRAY);
    else block(world, [s ? b[0] - 0.01 : a[0], y, a[1]], [s ? b[0] : a[0] + 0.01, y + 0.08, b[1]], TRAY);
  }
  const L = alongX ? b[0] - a[0] : b[1] - a[1];
  for (let t = 0.3; t < L; t += 1.5) { // 吊杆
    const x = alongX ? a[0] + t : x0, z = alongX ? z0 : a[1] + t;
    for (const s of [-0.09, 0.09]) cyl(world, 0.006, 4.0 - y, alongX ? [x, (4.0 + y) / 2, z + s] : [x + s, (4.0 + y) / 2, z], MAT.steel, { segments: 6 });
  }
}
const TZ_BACK = -2.8, TZ_MID = 2.55, TX_DUTY = -19.6;
tray([TX_DUTY, TZ_BACK], [-4.1, TZ_BACK]);
tray([-4.2, TZ_BACK + 0.1], [-4.2, TZ_MID - 0.1], 3.722); // 东头一段把总管上方那路接到后墙那路（3 台智能模块控制柜）
tray([TX_DUTY, TZ_BACK - 0.1], [TX_DUTY, 4.3], 3.722); // 和另外两路交叉处错开 2 毫米，免得底板闪烁
tray([TX_DUTY, TZ_MID], [-3.2, TZ_MID]);
label(world, "控制线缆桥架", [-12.3, 3.95, TZ_MID], "tag tag-dim");

// ---------- 原群控系统的传感器（11-05 删）：总管温度 / 压力、流量计、冷机和水泵的振动 / 噪声、冷机通讯接线盒 ----------
// 这个场景是客户自己原有的水系统（粗放运行、没有群控），飞奕的产品打包上门做检测；外滩源复刻带来的群控传感器和它们的信号线都去掉了（用户确认）。
// 用到的旋转：Q(欧拉角)
const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
// ---------- 冷机自带的控制柜、配电柜：点一下开门 ----------
// 两个柜子在冷机模型里原是整块实体，chiller() 的 openPanels 把它们挖掉了，这里按原位置、原大小重做；柜体统一浅灰，柜门朝东（+x），和配电室的柜子一样从右边拉开（合页在前边）。
// 控制柜：W01G 接原厂主控板的 485 通讯口，只监不控读主机运行数据（负荷、水温等），柜顶吸盘天线 4G 上云。动画：W01G 问一次、主控板答一次（绿光点沿 485 线来回），然后天线发 4G。
// 配电柜（11-04 按用户给的 E90A / E90B 实物照片改）：主断路器 → 铜排 → 出线去压缩机；E90A 经保险从铜排取三相电压，电压信号和 24V 供给 E90B；
// 三根出线上各卡一只开口式电流互感器接 E90B；E90B 用电压 × 电流算功率、电量，4G 上云（天线在柜顶）。启动接触器不画了。
// E90B 不在矩阵（08 没勾）和产品库里，按照片画的示意；装卸跟着 E90A 走（登记成 E90A 的一件），E90A 单独算不了电量。
const SHELL_G = mat("#c9cdcf", { rough: 0.5, metal: 0.1 }), DOOR_G = mat("#d3d6d8", { rough: 0.5, metal: 0.1 });
// 这一轮起新加的标签：编号接在原来 116 个后面、按代码里加的先后排（以后再加的接着往后编），原来的号不变
// round：第几轮加的（0 = #117～#162 那一轮；1 = #163、#164；2 = 11-04 E90B 那一轮……每轮排在前面几轮后面，前面的号不动）
let freshSeq = 0;
const FRESH = (o, round = 0) => (o.element.classList.add("fresh"), (o.userData.freshSeq = round * 1e4 + freshSeq++), o);
// 面板「快速定位」：点一下镜头飞过去，柜子自动开门。以后加东西只要 locate(名字, 动作)，按钮自动多一个
const LOCATE = document.createElement("div");
LOCATE.className = "locate";
LOCATE.innerHTML = "<span>快速定位</span>";
document.querySelector("[data-inputs]").after(LOCATE);
function locate(name, go) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "room";
  b.textContent = name;
  b.addEventListener("click", go);
  LOCATE.append(b);
}
const TX = []; // 4G 上云的发射点：{ name（矩阵产品名，方案里有它才发；null 两个方案都发）, from, piece }，在「云平台」一节连到云
const INNER_TAGS = []; // 柜（箱）里的说明标签：开了门、走近才显示
const FOCUS_CABS = []; // 能开门的柜子、箱子：凑近看时柜外标签收起（各节往里加）
let lastFocus;
// ---------- 上门检测演示：哪些加装件已经装上 ----------
// 平时（不在演示里）一律算装好；演示开始时全部拿掉（客户现有的系统），工程师一件件装上、测完再拆走。site：
//   ctl 冷机控制柜 W01G、pwr 冷机配电柜 E90A + E90B、temp 总管贴片温度、press 冷冻泵无线压力、m3 / m5 配电室电表柜、
//   roofbox 冷却塔电表箱、basin 集水盘投入式温度、th4g 屋面 4G 温湿度、hm 方案 2 外夹式热量表、box 诊断箱在场、power 诊断箱接上电源
// phase：idle 还没开始测、collect 采集中（day 第几天）、done 出结果
// pow[site]：这处装好、通电自检过了（指示灯亮）；test[site]：这处开始自检的时间（通讯光点、无线电波各来一遍）
// 物体 userData.pending：复制品还在飞（或刚拆下），真件先藏起来
const INST = { on: false, sites: {}, phase: "done", day: 7, pow: {}, test: {} };
const has = (k) => !INST.on || !!INST.sites[k];
const pow = (k) => !INST.on || !!INST.pow[k];
let CLOCK = 0;
const testU = (k, dur = 2) => {
  const t0 = INST.on ? INST.test[k] : undefined;
  if (t0 === undefined) return null;
  const u = (CLOCK - t0) / dur;
  return u >= 0 && u <= 1 ? u : null;
};
const GATE_VIS = []; // [物体, site]：每帧 visible = 这处装上了、而且不在飞
const gateVis = (o, k) => (GATE_VIS.push([o, k]), o);
const gatePiece = (g, k) => ((g.userData.gate = () => has(k) && !g.userData.pending), (g.userData.site = k), g);
// 分步安装件：site → [{ phase, set(u) }]（Kit 里的零件和线，或自己写 set 的东西），演示里按 phase 一类类装
const STAGE = {};
const stage = (site, item) => ((STAGE[item.site ?? site] ??= []).push(item), item);
const regKit = (kit, site) => kit.items.forEach((it) => stage(site, it));
const ease3 = (u) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3;
const GATE_TAG = []; // [标签, site]：没装上时藏起来
const PANEL_FX = []; // 每台冷机两个柜子的通讯动画
CHLS.forEach((c, i) => {
  const place = (b) => {
    const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max, zf = z1 - 0.02; // 门板 2 厘米，柜体前面退进去
    return { at: ROT([(x0 + x1) / 2, y0, (z0 + zf) / 2], [c.gx, CHL_Z]), w: x1 - x0, h: y1 - y0, d: zf - z0 };
  };
  const on = CHL_ON(i);
  const screen = screenDraw(on ? [`冷机 ${c.n}# · 运行`, ["负荷", "60 %"], ["冷冻出水", "7.0 ℃"], ["冷却进水", "32.0 ℃"]] : [`冷机 ${c.n}# · 备用`, ["状态", "待机", "#ffd36b"], ["冷冻出水", "—"], ["冷却进水", "—"]]);
  let ctl, pw;
  const cc = cabinet({ ...place(c.panels.control), rotY: Math.PI / 2, name: `冷机 ${c.n}# 控制柜`, plate: null, shell: SHELL_G, doorMat: DOOR_G, fly: true, near: true, tagY: 0.1, view: 1.2, interior: (g, o) => (ctl = controlPanel(g, o)), decorate: (pivot, o) => controlDoor(pivot, o, screen) });
  const pc = cabinet({ ...place(c.panels.power), rotY: Math.PI / 2, name: `冷机 ${c.n}# 配电柜`, plate: null, shell: SHELL_G, doorMat: DOOR_G, fly: true, near: true, tagY: 0.02, plateZ: 0.06, view: 1.45, interior: (g, o) => (pw = powerPanel(g, o)), decorate: powerDoor });
  FRESH(cc.tag), FRESH(pc.tag);
  const wg = din(cc, "W01G", [W01G_AT.x, W01G_AT.y], { scale: W01G_AT.scale, text: `W01G · 读主机（只监不控） <b data-screen="${on ? "w01" : "w01s"}"></b>`, labelAt: [0, 0.2, 0.12] });
  gatePiece(wg, "ctl");
  const eg = din(pc, "E90A", [E90A_AT.x, E90A_AT.y], { scale: E90A_AT.scale, text: `E90A · 采三相电压 → 供 E90B <b data-screen="e90"></b>`, labelAt: [0, 0.155, 0.11] });
  FRESH(wg.userData.label), FRESH(eg.userData.label);
  // E90B（示意模型）：登记成 E90A 的一件，跟着 E90A 装上 / 拿走
  const bg = X.piece("E90A", pc.inside);
  bg.position.set(E90B_AT.x, E90B_AT.y, 0.012);
  bg.userData.lift = 0.12;
  bg.userData.cabinet = pc;
  gatePiece(eg, "pwr"), gatePiece(bg, "pwr"), gateVis(ctl.addon, "ctl"), gateVis(pw.addon, "pwr");
  regKit(ctl.kit, "ctl"), regKit(pw.kit, "pwr");
  const EB = e90b(E90B_AT.scale, on ? ["168.0 kW", "I  284 A"] : ["  0.0 kW", "I    0 A"]);
  bg.add(EB.g);
  bg.userData.label = FRESH(tag(bg, `E90B · 采三相电流 → 算电量 · 4G 上云 <b data-screen="${on ? "e90b" : "e90bs"}"></b>`, [0, -0.04, 0.09]), 2);
  // 加装件的标签挂在 addon 组下（没装上时跟着藏起来）
  const inner = (cab, text, at, round = 0, parent = cab.g) => INNER_TAGS.push([FRESH(tag(parent, text, at, "tag tag-near"), round), cab]);
  inner(cc, "主机控制板（原厂）", ctl.labelAt.board);
  inner(cc, "485 通讯口 → W01G", ctl.labelAt.port, 0, ctl.addon);
  inner(pc, "原有保险 · 下口接 E90A 取电压", pw.labelAt.taps);
  FRESH(tag(ctl.addon, "4G 天线", ctl.labelAt.antenna, "tag tag-dim"));
  inner(pc, "主断路器（塑壳断路器）· 主机总开关", pw.labelAt.breaker, 2);
  inner(pc, "开口式电流互感器 × 3 → E90B", pw.labelAt.ct, 2, pw.addon);
  FRESH(tag(pw.addon, "4G 天线（E90B）", pw.labelAt.antenna, "tag tag-dim"), 2);
  PANEL_FX.push({
    n: c.n, cc, pc, wg, eg, bg, ctl, pw, off: i * 1.6,
    request: pulse(cc.g, ctl.rs485, { color: GREEN }),
    w01Waves: waves(cc.g, ctl.antennaTip.position.toArray(), { color: BLUE, size: 0.26 }),
    e90Waves: waves(pc.g, pw.top.position.toArray(), { color: BLUE, size: 0.3 }),
    antennaTip: ctl.antennaTip, e90Top: pw.top, boardLeds: ctl.boardLeds, cmLed: ctl.cmLed, psuLed: ctl.psuLed,
    w01Leds: W01G_LEDS.map((p, k) => led(wg, p, ["#52f07a", "#52f07a", "#3fb6ff", "#ff3b2f"][k], { size: [0.0034, 0.0016] })),
    e90Leds: E90A_LEDS.map((p) => led(eg, p, "#52f07a", { round: true, size: [0.0042] })),
    e90bLeds: EB.leds, e90bOn: on,
  });
});
for (const f of PANEL_FX) FOCUS_CABS.push(f.cc, f.pc);
locate("主机 · 控制柜（W01G）", () => PANEL_FX[0].cc.reveal());
locate("主机 · 配电柜（E90A + E90B）", () => PANEL_FX[0].pc.reveal());
// 每台冷机一轮 3.2 秒：W01G 发问（0～0.7 秒，光点 W01G → 主控板）、主控板回答（0.8～1.5 秒，光点倒着回来）、W01G 4G 发出去（1.6～3.0 秒）；E90B 2.0～3.2 秒发 4G
let fxTime = 0;
function updatePanels(dt) {
  fxTime += dt;
  for (const f of PANEL_FX) {
    const t = (fxTime + f.off) % 3.2;
    // 演示里还没开始采集（phase idle）时，装上的设备先不通讯；装好那一刻自检一遍（tc / tp：问一次、答一次，再发一次 4G）
    const live = !INST.on || INST.phase !== "idle";
    const tc = testU("ctl"), tp = testU("pwr");
    const w01 = live && f.wg.visible && (f.wg.userData.s ?? 1) > 0.95, e90 = live && f.eg.visible && (f.eg.userData.s ?? 1) > 0.95;
    if (tc !== null) f.request(tc < 0.4 ? tc / 0.4 : tc < 0.8 ? (tc - 0.4) / 0.4 : null, tc >= 0.4);
    else f.request(!w01 ? null : t < 0.7 ? t / 0.7 : t >= 0.8 && t < 1.5 ? (t - 0.8) / 0.7 : null, t >= 0.8);
    const w01Send = (w01 && t >= 1.6 && t < 3.0) || (tc !== null && tc > 0.75), e90Send = (e90 && t >= 2.0) || (tp !== null && tp > 0.35);
    f.w01Waves(dt, w01Send ? 1 : 0, X.camera);
    f.e90Waves(dt, e90Send ? 1 : 0, X.camera);
    // 指示灯：主控板一列灯慢闪、回答时通讯灯亮；W01G 电源常亮、运行慢闪、4G 发送时快闪、故障不亮；E90A 三相电压灯常亮
    f.boardLeds.forEach((set, k) => set(k === 4 ? 0 : k === 0 ? (t >= 0.8 && t < 1.5 ? 1 : 0.15) : Math.sin(fxTime * 3 + k * 1.7) > 0 ? 1 : 0.2));
    f.cmLed(1), f.psuLed(1);
    // 指示灯要等这处通电自检以后才亮（演示里）
    const pc_ = pow("ctl"), pp_ = pow("pwr");
    const [pwr, run, g4, err] = f.w01Leds;
    pwr(pc_ ? 1 : 0.08), run(pc_ && Math.sin(fxTime * 4.5) > 0 ? 1 : 0.12), g4(w01Send && Math.sin(fxTime * 22) > 0 ? 1 : 0.1), err(0);
    f.e90Leds.forEach((set) => set(pp_ ? 1 : 0.08));
    // E90B：电源常亮、运行慢闪、4G 发送时快闪、故障 / 错相不亮、脉冲按用电快慢闪（备用机组不走电，脉冲不闪）
    const [bp, br, b4, bf, bx, bpul] = f.e90bLeds;
    bp(pp_ ? 1 : 0.08), br(pp_ && Math.sin(fxTime * 4.5 + 1) > 0 ? 1 : 0.12), b4(e90Send && Math.sin(fxTime * 22) > 0 ? 1 : 0.1), bf(0), bx(0), bpul(pp_ && f.e90bOn && Math.sin(fxTime * 9) > 0.6 ? 1 : 0.1);
  }
  // 柜里的说明标签：门开着、镜头在 4.5 米内才显示
  for (const [t, cab] of INNER_TAGS) t.userData.hidden = cab.t < 0.85 || X.camera.position.distanceTo(cab.g.getWorldPosition(tmpV)) > 4.5;
  // 凑近看开着门的柜（箱）子时（2.6 米内），柜外的标签先收起来，免得别的设备的标签透过柜体压在柜里的东西上；说明框、演示步骤不收
  const focus = FOCUS_CABS.find((c) => c.t > 0.85 && X.camera.position.distanceTo(c.g.getWorldPosition(tmpV)) < 2.6);
  if (focus !== lastFocus) {
    lastFocus = focus;
    world.traverse((o) => {
      if (!o.isCSS2DObject) return;
      const cls = o.element.classList;
      let inside = false;
      for (let p = o.parent; p && !inside; p = p.parent) inside = p === focus?.g;
      o.userData.muted = !!focus && !inside && !cls.contains("tag-callout") && !cls.contains("tag-step");
    });
  }
}

const tmpV = new THREE.Vector3();

// ---------- 水泵进出水压力：传统压力表拧下，换上无线压力传感器；便携式能效诊断箱收无线读数、4G 上云 ----------
// 3 台冷冻泵（含备用）进、出水各一只（工程师确认只有冷冻泵要换，冷却泵不装）：出水装在出水立管上、进水装在进水立管上（高低错开，从前面看两只都看得到），取压短管朝东伸出、表盘朝前。
// 无线压力传感器 LoRa 433 MHz，电池供电、不布线，和传统表同一个 M20×1.5 接口；换表时关表阀就行，水泵不停。
// 诊断箱：两台 LoRa 接收器（一台收冷冻泵压力，一台收管道温度和方案 2 的热量表）→ FQ31 → FQ11 汇总 → 4G 上云。泵的进出口压差 = 扬程，配合电量看水泵效率。
// 教学示意读数（MPa）：冷冻泵进 0.22 / 出 0.48（扬程约 26 m）；备用泵两头连着进、出水管，读数相同。
const P_READ = { chw: [0.22, 0.48] };
const GAUGES = [];
function pumpGauges(P, kind, outAt, inAt) {
  const mk = (side, [x, y, z]) => {
    const root = new THREE.Group();
    root.position.set(x + RC, y, z);
    world.add(root);
    const { seat, wheel } = gaugeFitting(root);
    const old = dialGauge(P_READ[kind][side]);
    old.position.set(...seat);
    old.visible = false;
    root.add(old);
    const w = wirelessGauge();
    w.g.position.set(...seat);
    root.add(w.g);
    const tip = new THREE.Object3D();
    tip.position.set(...w.tip);
    w.g.add(tip);
    const G = { P, kind, side, root, seat, wheel, old, neu: w.g, tip, anim: null, wave: waves(root, w.tip.map((v, i) => v + seat[i]), { color: GREEN, size: 0.16 }) };
    GAUGES.push(G);
    return G;
  };
  const gi = mk(0, inAt), go = mk(1, outAt);
  const t = FRESH(tag(go.root, `${P.name} 无线压力 · 进 ${P_READ[kind][0]} / 出 ${P_READ[kind][1]} MPa`, [0.1, 0.34, 0], "tag tag-dim"));
  GATE_TAG.push([t, "press"]);
  focusable(go.root, { dir: [0.6, 0.25, 1], dist: 1.5, tag: t });
  return [gi, go];
}
// 高度：出水 1.7 / 进水 1.1
CHWP.forEach((P) => pumpGauges(P, "chw", [P.outlet[0], 1.7, P.outlet[2]], [P.gx, 1.1, Z.CR]));
// 换表动画：传统表先拧松（转 2 圈、升起一点）→ 拿走（往上飞、变小）→ 无线传感器落下来 → 拧紧（转 2 圈）→ 开始发 LoRa
const SWAP = { unscrew: [0.4, 1.6], away: [1.6, 2.3], come: [2.3, 2.9], screw: [2.9, 4.1] };
const lerp01 = (t, [a, b]) => clamp((t - a) / (b - a), 0, 1);
function swapPose(G, t) {
  const [sx, sy, sz] = G.seat, o = G.old, n = G.neu;
  o.visible = t < SWAP.away[1];
  n.visible = t >= SWAP.come[0];
  const u = lerp01(t, SWAP.unscrew), a = lerp01(t, SWAP.away);
  o.rotation.y = -u * Math.PI * 4;
  o.position.set(sx, sy + 0.03 * u + 0.4 * a * a, sz);
  o.scale.setScalar(1 - 0.7 * a);
  const c = lerp01(t, SWAP.come), w = lerp01(t, SWAP.screw);
  n.position.set(sx, sy + 0.3 * (1 - c) * (1 - c) + 0.03 * (1 - w), sz);
  n.rotation.y = (1 - w) * Math.PI * 4;
  n.scale.setScalar(0.4 + 0.6 * c);
}
// 换表时 1# 泵旁边一个步骤说明
const STEP = { chw: null };
for (const kind of ["chw"]) {
  const G = GAUGES.find((g) => g.kind === kind && g.side === 1);
  STEP[kind] = tag(G.root, "", [0.12, 0.5, 0], "tag tag-callout tag-step");
  STEP[kind].userData.hidden = true;
}
let swapAt = { chw: -1 };
function playSwap(kind) {
  swapAt[kind] = 0;
  GAUGES.filter((g) => g.kind === kind).forEach((g, i) => (g.anim = -0.12 * i));
}
function updateGauges(dt) {
  for (const kind of ["chw"]) {
    if (swapAt[kind] < 0) continue;
    const t = (swapAt[kind] += dt);
    const s = STEP[kind];
    s.userData.hidden = t > 5.6;
    s.element.textContent = t < SWAP.away[1] ? "① 关表阀，拧下传统压力表" : t < SWAP.screw[1] ? "② 原接口拧上无线压力传感器（水泵不停）" : "③ LoRa 无线发数 → 便携式能效诊断箱";
    if (t > 5.6) swapAt[kind] = -1;
  }
  for (const G of GAUGES) {
    if (G.anim === null) continue;
    G.anim += dt;
    swapPose(G, Math.max(0, G.anim));
    if (G.onAway && G.anim >= SWAP.away[1]) G.onAway(), (G.onAway = null); // 演示里：拧下来的传统表收回箱子
    if (G.anim > SWAP.screw[1]) (G.anim = null), swapPose(G, 99);
  }
  // 倒着换（演示拆除时）：无线传感器拧下、升起 → 传统表落回来、拧紧
  for (const G of GAUGES) {
    if (G.rev == null) continue;
    G.rev += dt;
    const t = Math.max(0, SWAP.screw[1] - Math.max(0, G.rev));
    swapPose(G, t);
    if (G.onLift && t < SWAP.come[0]) G.onLift(), (G.onLift = null);
    if (t <= 0) (G.rev = null), swapPose(G, 0);
  }
}
// 泵定位用的取景框（看得见 1# 泵进出水两只表），不显示
const pumpView = (P) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, 1.2), new THREE.MeshBasicMaterial());
  m.visible = false;
  m.position.set(P.gx + 0.2, 1.45, (P.outlet[2] + Z.CR) / 2 + 0.1);
  world.add(m);
  return { root: m, dir: new THREE.Vector3(0.75, 0.3, 1).normalize(), dist: 2.6, lift: 0 };
};
const VIEW_CHW = pumpView(CHWP[0]);
locate("冷冻泵 · 无线压力（换表）", () => X.focusOn(VIEW_CHW, { done: () => playSwap("chw") }));
const pumpGaugeView = (done) => X.focusOn(VIEW_CHW, { done });

// 便携式能效诊断箱：行李箱式，立在机房西北角地上（2# 冷机西边、后墙前），门朝前；电源线插在后墙的插座上
let diag;
const DIAG_AT = [-17.6, DIAG.foot, -2.5];
const DIAG_CAB = cabinet({
  at: DIAG_AT, w: DIAG.w, h: DIAG.h, d: DIAG.d, name: "便携式能效诊断箱", plate: null, fly: true, view: 1.1,
  shell: mat("#2a2d31", { rough: 0.45, metal: 0.15 }), doorMat: mat("#24272b", { rough: 0.45, metal: 0.15 }),
  interior: (g, o) => (diag = diagPanel(g, o, X.product)), decorate: diagDoor,
});
FRESH(DIAG_CAB.tag);
gateVis(DIAG_CAB.g, "box");
INNER_TAGS.push([FRESH(tag(DIAG_CAB.g, "FQ11 汇总 → 4G 上云", diag.labelAt.fq11, "tag tag-near")), DIAG_CAB]);
INNER_TAGS.push([FRESH(tag(DIAG_CAB.g, "电源进线 → 空开 → 24V 电源", diag.labelAt.power, "tag tag-near"), 1), DIAG_CAB]);
let DIAG_CORD, SOCKET_AT, SOCKET;
regKit(diag.kit, "power");
{
  // 后墙插座 + 电源线：箱子右侧插座口 → 落地 → 沿地面到墙根 → 上墙接插座
  const sock = wallSocket(), SX = -17.15;
  sock.g.position.set(SX, 0.32, -3.0);
  world.add(sock.g);
  const so = [SX + sock.out[0], 0.32 + sock.out[1], -3.0 + sock.out[2]];
  const pe = [DIAG_AT[0] + diag.inlet[0], DIAG_AT[1] + diag.inlet[1], DIAG_AT[2] + diag.inlet[2]];
  const cord = new THREE.Group();
  world.add(cord);
  // 电源线：从箱子这头往墙上插座那头拉出去（演示里一点点长出来），插头最后插进插座
  const cw = growWire(cord, [pe, [pe[0] + 0.03, pe[1], pe[2]], [pe[0] + 0.03, 0.008, pe[2]], [pe[0] + 0.03, 0.008, -2.95], [SX, 0.008, -2.95], [SX, 0.008, so[2]], [SX, so[1] - 0.02, so[2]], so], 0.0055, "#1b1d20", { bend: 0.03, seg: 10 });
  stage("power", { phase: "cord", set: cw.set, len: cw.len });
  stage("power", { phase: "plug", set: (u) => ((sock.plug.visible = u > 0.001), (sock.plug.position.z = 0.07 * (1 - ease3(u)))) });
  SOCKET = sock;
  const st = FRESH(tag(sock.g, "现场插座 220 V", [0, 0.1, 0.03], "tag tag-dim"), 1);
  B1_BACK.attached.push([sock.g, 0.3], [st, 0.3]);
  DIAG_CORD = cord; // 电源线：接上电源（power）才有，后墙落下时也藏
  SOCKET_AT = [SX, 0.32, -3.0];
}
const diagWaves = waves(DIAG_CAB.g, diag.g4.position.toArray(), { color: BLUE, size: 0.26 });
TX.push({ name: null, from: diag.g4, piece: null, site: "power" });
FOCUS_CABS.push(DIAG_CAB);
locate("便携式能效诊断箱", () => DIAG_CAB.reveal());
// LoRa 无线设备（冷冻泵压力传感器、管道贴片温度节点、方案 2 的热量表表头）轮流发一次（0.8 秒一个）：绿色电波 + 一个绿点飞到诊断箱对应的 LoRa 天线。
// 以后加无线设备：loraSource({ tip: 天线头, rx: 0 / 1（收它的接收器）, wave: 电波, when: 什么时候在发 })
const LORA_SRC = [];
function loraSource(src) {
  LORA_SRC.push({ ...src, link: link(world, src.tip, diag.lora[src.rx], { color: GREEN, dots: 1, speed: 1.1, lift: 0.9, opacity: 0.35, near: 0.012, far: 0.09 }) });
}
GAUGES.forEach((G, i) => loraSource({ tip: G.tip, rx: 0, wave: G.wave, quiet: () => G.anim !== null || G.rev != null || !!G.tw, site: "press", tk: (G.tk = `press${i}`) }));
let loraT = 0;
function updateLora(dt) {
  loraT += dt;
  if (DEMO.on && DEMO.quiet) {
    // 演示时只有举例的那只传感器发，其他都安静
    LORA_SRC.forEach((L) => (L.wave(dt, DEMO.lora && L.tip === DEMO_G.tip ? 1 : 0, X.camera), L.link(dt, false, X.camera)));
    DEMO_LINK(dt, DEMO.lora, X.camera);
    diag.rx.forEach((leds, k) => (leds[0](1), leds[1](k === 0 && DEMO.rx && Math.sin(loraT * 24) > 0 ? 1 : 0.15), leds[2](0.1)));
    diag.fq31.forEach(([run, up, down], k) => (run(1), up(k === 0 && DEMO.fq && Math.sin(loraT * 20) > 0 ? 1 : 0.15), down(k === 0 && DEMO.rx && Math.sin(loraT * 18) > 0 ? 1 : 0.15)));
    diagWaves(dt, DEMO.g4 ? 1 : 0, X.camera);
    return;
  }
  // 演示里：诊断箱接上电源、开始采集以后，装上的无线设备才往诊断箱发；装好那一刻各自先自检发一次（只有电波）
  const live = LORA_SRC.filter((L) => (!L.when || L.when()) && (!INST.on || (INST.phase !== "idle" && pow("power") && has(L.site))));
  const cur = live[Math.floor(loraT / 0.8) % Math.max(1, live.length)];
  LORA_SRC.forEach((L) => {
    const send = (L === cur || (INST.burst && live.includes(L))) && !L.quiet?.(), tst = testU(L.tk ?? L.site, 1.6);
    L.wave(dt, send || (tst !== null && tst > 0.1 && (!L.when || L.when())) ? 1 : 0, X.camera);
    L.link(dt, send, X.camera);
  });
  diag.rx.forEach((leds, k) => (leds[0](1), leds[1](cur?.rx === k && Math.sin(loraT * 24) > 0 ? 1 : 0.15), leds[2](0.1)));
  const on = pow("power"), busy = on && (!INST.on || INST.phase !== "idle");
  diag.psuOk(on ? 1 : 0);
  diag.fq31.forEach(([run, up, down], k) => (run(on && Math.sin(loraT * 4 + k) > 0 ? 1 : 0.1), up(0.1), down(busy && k < 2 && Math.sin(loraT * 18 + k) > 0 ? 1 : 0.1)));
  diagWaves(dt, (busy && (loraT % 4.8) > 3.2) || testU("power", 2.2) !== null ? 1 : 0, X.camera);
}

// ---------- 总管贴片式温度：冷冻水供水、冷却塔出水（冷却水供水）、冷却回水、冷冻水回水 ----------
// 位置：机房东头、总管出机房前的直管段（冷冻出水总管电动阀和立管弯头之间），离阀门、弯头都有一段距离。
// 装法：不锈钢卡箍把测温片压在管子侧面（不装在顶上、底下：顶上可能积气，底下容易结露、积水），接触的地方擦净、涂导热膏。
//   冷冻水管（供水、回水）外面整根包着保温棉 + 铝皮保护壳：拆开一小段，贴好测温片马上把保温包回去（不包会被室温影响、读数不准，还会结露），
//   线从保温接缝引出，无线节点用扎带捆在保温外面；检测结束再打开保温取下测温片，保温重新包好、贴铝箔胶带（11-05 用户）。冷却水管一般不保温，擦净直接贴。
//   机房里管道按颜色示意（供水蓝、回水橙……），不画保温；保温怎么拆、怎么包回，看左边的特写窗口（temp-closeup.js）。
// 旁边一个 LoRa 无线温度节点（电池供电），读数无线发给便携式能效诊断箱。供回水温差 × 流量就是冷量；冷却水温差看冷却塔、冷凝器换热好不好。
// 教学示意读数：冷冻水 7.0 / 10.2 ℃（温差 3.2 ℃，设计 5 ℃）；冷却水 32.0 / 37.0 ℃。
const PIPE_T = [["CS", "冷冻水供水", 7.0, true], ["TW", "冷却塔出水", 32.0, false], ["CW", "冷却回水", 37.0, false], ["CR", "冷冻水回水", 10.2, true]];
const XS_T = -4.05, XN_T = -4.2; // 测温片 x、无线节点 x
const TEMP_G = gateVis(new THREE.Group(), "temp"), TEMP_NODES = [], TEMP_STRAPS = [];
world.add(TEMP_G);
const TIE = new THREE.MeshStandardMaterial({ color: "#1d1f22", roughness: 0.6 });
// 打磨 / 擦净出来的一圈、导热膏（耦合剂）：分步安装件（phases：[擦净那一类, 涂膏那一类]）
function prepSpot(parent, site, at, rotY, w, dab, [pc, pp] = ["clean", "paste"]) {
  const g = new THREE.Group();
  g.position.set(...at);
  g.rotation.y = rotY;
  parent.add(g);
  const band = cleanBand(R, w), paste = pasteDab(R, dab), s0 = paste.scale.clone();
  g.add(band, paste);
  stage(site, { phase: pc, set: (u) => ((band.visible = u > 0.001), (band.scale.x = Math.max(0.001, ease3(u)))) });
  stage(site, { phase: pp, set: (u) => ((paste.visible = u > 0.001), paste.scale.copy(s0).multiplyScalar(Math.max(0.001, ease3(u)))) });
}
PIPE_T.forEach(([k, name, v]) => {
  const z = Z[k];
  const RJ = R;
  prepSpot(TEMP_G, "temp", [XS_T, HY, z], 0, 0.07, [0.05, 0.024]);
  const sn = strapSensor(R);
  sn.g.position.set(XS_T, HY, z);
  TEMP_G.add(sn.g);
  const node = wirelessNode();
  const nz = RJ + 0.004;
  node.g.position.set(XN_T, HY + 0.01, z + nz);
  // 扎带：绕管子（或保温外面）一圈，把节点捆住（跟着节点一起拿来）
  const tie = new THREE.Mesh(new THREE.TorusGeometry(RJ + 0.003, 0.0026, 6, 40).rotateY(Math.PI / 2), TIE);
  tie.position.set(0, -0.01, -nz);
  node.g.add(tie);
  TEMP_G.add(node.g);
  gateVis(node.g, "temp");
  TEMP_NODES.push(node.g), TEMP_STRAPS.push(sn.g);
  // 卡箍：从大一圈、靠前一点的地方收紧到管子上
  stage("temp", { phase: "strap", set: (u) => {
    const e = ease3(u);
    sn.g.visible = u > 0.001;
    sn.g.scale.setScalar(1 + 0.7 * (1 - e));
    sn.g.position.set(XS_T, HY, z + 0.1 * (1 - e));
  } });
  const tip = new THREE.Object3D();
  tip.position.set(...node.tip);
  node.g.add(tip);
  const so = sn.g.localToWorld(new THREE.Vector3(...sn.out)).toArray(), po = node.g.localToWorld(new THREE.Vector3(...node.port)).toArray();
  const pts = [so, [so[0], HY - 0.075, so[2] + 0.01], [po[0], HY - 0.075, po[2]], po];
  const tw_ = growWire(TEMP_G, pts, 0.0035, CABLE, { bend: 0.02 });
  stage("temp", { phase: "cable", set: tw_.set, len: tw_.len });
  const t = FRESH(tag(node.g, `贴片温度 · ${name} <b>${fmt(v, 1)} ℃</b>`, [0, 0.16, 0.02], "tag tag-dim"));
  focusable(node.g, { dir: [0.35, 0.2, 1], dist: 1.2, tag: t });
  loraSource({ tip, rx: 1, wave: waves(node.g, node.tip, { color: GREEN, size: 0.14 }), site: "temp", tk: `temp${TEMP_NODES.length - 1}` });
});
// 快速定位：镜头到 4 支贴片温度，左边小窗口出贴片温度的特写（检测期间的样子：保温包着，可以点「看安装过程」）
locate("总管 · 贴片温度 × 4", () => (pipeTempView(), CT.reset("done"), pipShow(false, "temp")));

// ---------- 方案 2 · 外夹式超声波热量表：冷量实测 ----------
// 一个表头 + 两只外夹式超声波探头 + 一对温度探头（11-04 按工程师「前 10 后 5，根据口径来」重新选点）：
//   测点：冷冻水供水总管（DN200，外径约 219 mm，D ≈ 0.2 m）上，旁通三通（x -8.25）和出水总管电动阀（x -4.4）之间那段直管。水从西往东流：
//     旁通三通 → 上游探头 2.0 m（= 10D），下游探头 → 电动阀法兰 1.2 m（> 5D），满足「前 10D、后 5D」。
//     原来那段（总管拐去立管的南北向管）两头弯头之间只有约 2.8 m，放不下「10D + 探头间距 + 5D」，挪到这里。
//   超声波探头：两只夹在同一侧（V 法），装在管子背面（水平方向：顶上积气、底下沉积都会让信号变差），间距按表头里输入的外径、壁厚、材质算出来（这里 250 mm）。
//   温度探头：供水一支贴在同一根供水总管上（探头下游），回水一支贴在冷冻泵进水管（回水）正面；冷量 = 1.163 × 流量 × 温差（840 kW = 226 m³/h × 3.2 ℃）。
//   冷冻水管都包着保温：超声波探头装好以后 7 天检测期间开口敞着，测完拆下再恢复；供 / 回水温度和贴片温度一样，贴好马上包回保温。
//   机房里管道按颜色示意、不画保温，保温的拆、包看左边的特写窗口（hm-closeup.js、temp-closeup.js）。
//   表头挂在后墙上（屏幕朝前，人站着平视），四根探头线贴墙上去、顺着顶上的桥架走到探头；表头用 LoRa 把冷量、流量、温度发给诊断箱。只在方案 2 出现。
const HM_X = [-6.1, -5.85], HM_HEAD = [-4.2, 1.45, -3.0], HM_TS = -5.2, HM_TR = -5.4; // 两只探头、表头、供水温度、回水温度
const HM_UP = [-8.15, -6.14], HM_DN = [-5.81, -4.57]; // 上游直管（旁通三通 → 上游探头）、下游直管（下游探头 → 电动阀法兰）
const HM = { pieces: [], dims: [] }, HM_MARK = new THREE.Group(), HM_DIM = new THREE.Group();
{
  const hmPiece = (at, rotY = 0) => {
    const g = piece("热量表");
    g.position.set(...at);
    g.rotation.y = rotY;
    g.userData.lift = 0.12;
    gatePiece(g, "hm");
    HM.pieces.push(g);
    return g;
  };
  const BACK = Math.PI; // 转 180°：局部 +z（探头、测温片朝向）→ 世界 -z（管子背面）
  const toW = ([gx, gy, gz], back, [x, y, z]) => (back ? [gx - x, gy + y, gz - z] : [gx + x, gy + y, gz + z]);
  // 表头（第一个登记的热量表件）：背面贴后墙
  const head = hmPiece(HM_HEAD);
  const H = heatMeterHead(["Q  840.0 kW", "F  226.0 m3/h"]);
  head.add(H.g);
  B1_BACK.attached.push([H.g, 0.3]);
  HM.head = head;
  HM.screen = (lines) => setScreen(H.screen, lines);
  HM.tip = new THREE.Object3D();
  HM.tip.position.set(...H.tip);
  head.add(HM.tip);
  head.userData.tag = FRESH(tag(head, `热量表（外夹式）· 冷量 <b data-screen="hm"></b>`, [0, 0.44, 0.05]));
  focusable(head, { dir: [0.25, 0.2, 1], dist: 1.4, tag: head.userData.tag });
  B1_BACK.attached.push([head.userData.tag, 0.3]);
  // 两只超声波探头（供水总管背面）、供水温度（同一根总管背面）、回水温度（冷冻泵进水管正面）
  const ends = [];
  for (const x of HM_X) {
    const at = [x, HY, Z.CS], t = clampTransducer(R);
    hmPiece(at, BACK).add(t.g);
    ends.push(toW(at, true, t.out));
  }
  for (const [at, back] of [[[HM_TS, HY, Z.CS], true], [[HM_TR, HY, Z.CR], false]]) {
    const t = strapSensor(R);
    hmPiece(at, back ? BACK : 0).add(t.g);
    ends.push(toW(at, back, t.out));
  }
  FRESH(tag(HM.pieces[1], "超声波探头 × 2（外夹，V 法）", [-0.12, 0.2, R + 0.05]));
  FRESH(tag(HM.pieces[3], "供水温度", [0, -0.16, R + 0.05], "tag tag-dim")), FRESH(tag(HM.pieces[4], "回水温度", [0, 0.16, R + 0.05], "tag tag-dim"));
  // 打磨出来的一圈 + 耦合剂（探头）/ 导热膏（温度）：演示里一步步出现
  const prep = hmPiece([0, 0, 0]);
  HM_X.forEach((x) => prepSpot(prep, "hm", [x, HY, Z.CS], BACK, 0.1, [0.07, 0.04], ["pclean", "ppaste"]));
  prepSpot(prep, "hm", [HM_TS, HY, Z.CS], BACK, 0.07, [0.05, 0.024], ["tclean", "tpaste"]);
  prepSpot(prep, "hm", [HM_TR, HY, Z.CR], 0, 0.07, [0.05, 0.024], ["tclean", "tpaste"]);
  // 探头线：表头底下的格兰头 → 往西绕过表头 → 贴墙上到顶上的桥架 → 顺着往前的那段桥架走 → 出桥架往西走到各自探头的上方 → 从管子后面（回水的从前面）下去、绕到底下接探头
  // 线放在热量表件里面的一个小组里：后墙落下时藏这个小组；方案 1 没有热量表时整件跟着藏（11-05 修：原来把整件挂在后墙上，方案 1 里线被强制显示，表头、探头都没有，只剩几根线悬着）
  const cables = new THREE.Group();
  hmPiece([0, 0, 0]).add(cables);
  B1_BACK.attached.push([cables, 0.3]);
  ends.forEach((e, i) => {
    const p = [HM_HEAD[0] + H.ports[i][0], HM_HEAD[1] + H.ports[i][1], HM_HEAD[2] + H.ports[i][2]];
    const xl = HM_HEAD[0] - 0.14 - i * 0.012, zw = HM_HEAD[2] + 0.012, yt = 3.75 - i * 0.008, xt = -4.2 + (i - 1.5) * 0.014;
    const zc = i < 3 ? 0.25 - i * 0.014 : 2.33, yc = 3.28 - i * 0.012, yb = HY - 0.17 - i * 0.004;
    const pts = [p, [p[0], p[1] - 0.04, p[2]], [xl, p[1] - 0.04, p[2]], [xl, p[1] - 0.04, zw], [xl, yt, zw], [xl, yt, -2.8], [xt, yt, -2.8], [xt, yt, zc], [xt, yc, zc], [e[0], yc, zc], [e[0], yb, zc], [e[0], yb, e[2]], e];
    const cw = growWire(cables, pts, 0.004, CABLE, { bend: 0.03, seg: 8 });
    stage("hm", { phase: i < 2 ? "pcable" : "tcable", set: cw.set, len: cw.len });
  });
  // 按表头算出来的间距在管子上画线（两道白圈，只在演示那一步出现）
  for (const x of HM_X) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.004, 0.003, 8, 32).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
    ring.position.set(x, HY, Z.CS);
    HM_MARK.add(ring);
  }
  HM.markTag = label(HM_MARK, "间距 250 mm（表头算的）", [(HM_X[0] + HM_X[1]) / 2, HY - 0.25, Z.CS - 0.2], "tag tag-callout tag-step");
  HM_MARK.visible = false;
  world.add(HM_MARK);
  // 直管段尺寸线（选点那一步、快速定位时出现）：管子上方一根橙线 + 两头竖线 + 说明
  const DIM_M = new THREE.MeshBasicMaterial({ color: "#ff9f1a", toneMapped: false, depthTest: false, transparent: true });
  for (const [[a, b], text] of [[HM_UP, "旁通三通 → 探头：2.0 m（≥ 10D）"], [HM_DN, "探头 → 电动阀：1.2 m（≥ 5D）"]]) {
    const g = new THREE.Group(), L = b - a;
    g.position.set(a, HY + 0.2, Z.CS);
    HM_DIM.add(g);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1, 8).rotateZ(Math.PI / 2).translate(0.5, 0, 0), DIM_M);
    const tick = () => new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.1, 0.008), DIM_M);
    const t0 = tick(), t1 = tick();
    t0.position.y = t1.position.y = -0.03;
    for (const m of [bar, t0, t1]) (m.renderOrder = 13), g.add(m);
    const tg = label(g, text, [L / 2, 0.11, 0], "tag tag-callout tag-step");
    HM.dims.push((u) => {
      const e = ease3(u);
      g.visible = u > 0.001;
      bar.scale.x = Math.max(1e-3, L * e);
      t1.position.x = L * e;
      tg.userData.hidden = u < 0.85;
    });
  }
  {
    const tg = label(HM_DIM, "测点：两只探头夹在这段", [(HM_X[0] + HM_X[1]) / 2, HY - 0.26, Z.CS - 0.18], "tag tag-callout tag-step");
    HM.dims.push((u) => (tg.userData.hidden = u < 0.5));
  }
  HM.dims.forEach((d) => d(0));
  world.add(HM_DIM);
  loraSource({ tip: HM.tip, rx: 1, wave: waves(head, H.tip, { color: GREEN, size: 0.2 }), when: () => X.state.mode === 2 && head.visible && (head.userData.s ?? 1) > 0.95, site: "hm" });
  HM.items = HM.pieces.slice(0, 5); // 表头、两只超声波探头、两支温度探头（演示里一件件飞过去；探头线、打磨、耦合剂跟着分步出现）
}
// 快速定位、产品卡片：尺寸线亮一会儿
let hmDimT = 0;
const showHmDims = (sec = 10) => (HM.dims.forEach((d) => d(1)), (hmDimT = sec));
// 演示里：说明条在上、看板在右，画面中间偏左下才是空出来的地方，镜头整体往右上挪一点（按距离的 5%）
// 左边的热量表特写窗放大时（PIP.big）它占了左边一大块、看板收起：要看的东西挪到右边空出来的那块
const PIP = { on: false, big: false };
const demoShift = (dir, dist) => {
  if (!DEMO.on && !PIP.big) return new THREE.Vector3();
  const f = dir.clone().negate(), r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
  if (PIP.big) return r.multiplyScalar(-0.29 * dist).addScaledVector(u, 0.04 * dist);
  return r.multiplyScalar(0.05 * dist).addScaledVector(u, 0.05 * dist);
};
const lookFrom = (pos, at, done) => {
  const d = new THREE.Vector3(...pos).sub(new THREE.Vector3(...at)), dir = d.clone().normalize();
  AIM.position.set(...at).add(demoShift(dir, d.length()));
  X.focusOn({ root: AIM, dir, dist: d.length(), lift: 0 }, { done });
};
// 热量表的几个镜头（都从总管后面、比管子低一点看，看得到管子背面的探头）：整段直管（选点）、探头特写、后墙表头、回水温度（从前面看）
const heatMeterView = (done) => lookFrom([-3.55, 2.35, -2.3], [-6.45, 2.85, 0.5], done);
const hmProbeView = (done) => lookFrom([-5.1, 2.45, -0.95], [-5.98, 2.88, 0.4], done);
const hmHeadView = (done) => lookFrom([-3.5, 1.8, -1.4], [-4.2, 1.6, -3.0], done);
const hmTempView = (done) => lookFrom([-5.9, 2.55, 3.15], [-5.4, 2.88, 2.12], done); // 从西南边、冷冻回水总管下面看（人站在东边，不挡）

// ---------- 演示动画：一段一段的「环节」，每段是一串步骤（镜头去哪、说明文字、这一步做什么），可以单独放，也可以以后拼成完整流程 ----------
// 播放时屏幕上方一条说明（第几步 / 共几步、停止、重播），其余数据光点先停下，只演示这一段的数据流向。
// quiet：演示时其余数据光点停下（默认）；段落上写 steps.quiet = false 的，其余动画照常放
const DEMO = { on: false, quiet: true, steps: null, i: -1, t: 0, lora: false, rx: false, fq: false, g4: false, up: false, opened: [] };
const demoBar = document.createElement("div");
demoBar.className = "demo-bar";
demoBar.hidden = true;
demoBar.innerHTML = `<span class="db-n"></span><div class="db-m"><span class="db-t"></span><div class="db-sub" hidden></div></div><button type="button" data-db="next">下一步</button><button type="button" data-db="again">重播</button><button type="button" data-db="stop">结束演示</button>`;
document.body.appendChild(demoBar);
const AIM = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), new THREE.MeshBasicMaterial());
AIM.visible = false;
world.add(AIM);
// 镜头飞到 at（世界坐标），从 dir 方向、离 dist 米看
const flyTo = (at, dir, dist, done) => {
  const d = new THREE.Vector3(...dir).normalize();
  AIM.position.set(...at).add(demoShift(d, dist));
  X.focusOn({ root: AIM, dir: d, dist, lift: 0 }, { done });
};
let demoSegment = null;
const demoOpen = (cab) => (cab.reveal(), DEMO.opened.includes(cab) || DEMO.opened.push(cab));
// 演示时先把底部面板收起（画面大一些），关掉说明条时再展开
let demoFolded = false;
const foldPanel = (fold) => {
  const folded = document.querySelector("[data-panel]").hasAttribute("data-folded");
  if (fold !== folded) document.querySelector("[data-fold]").click();
};
// 段落可以带 steps.setup()（开始前）、steps.cleanup()（结束、停止、重播时恢复场景）；steps.keep：放完先停在最后的画面，关掉说明条时再恢复
let pendingCleanup = null;
const runCleanup = () => (pendingCleanup?.(), (pendingCleanup = null));
function playDemo(steps) {
  runCleanup();
  if (!document.querySelector("[data-panel]").hasAttribute("data-folded")) (demoFolded = true), foldPanel(true);
  demoSegment = steps;
  Object.assign(DEMO, { on: true, paused: false, quiet: steps.quiet !== false, steps, i: -1, t: 0, lora: false, rx: false, fq: false, g4: false, up: false, opened: [] });
  demoBar.hidden = false;
  steps.setup?.();
  nextStep();
}
function nextStep() {
  DEMO.steps[DEMO.i]?.exit?.();
  DEMO.i++;
  DEMO.t = 0;
  const s = DEMO.steps[DEMO.i];
  if (!s) return endDemo(true);
  demoBar.querySelector(".db-n").textContent = `${DEMO.i + 1} / ${DEMO.steps.length}`;
  demoBar.querySelector(".db-t").textContent = typeof s.text === "function" ? s.text() : s.text;
  // s.at = [[秒, 动作], ...]：这一步开始后几秒做什么；s.sub = [[秒, 小步骤名], ...]：说明条下面一排小步骤，到点亮起、做完打勾
  s.fired = 0;
  s.at?.sort((a, b) => a[0] - b[0]);
  const sub = demoBar.querySelector(".db-sub");
  sub.hidden = !s.sub;
  sub.innerHTML = (s.sub ?? []).map(([, t]) => `<i>${t}</i>`).join("");
  DEMO.subI = -1;
  s.enter?.();
}
function endDemo(finished = false) {
  if (!DEMO.on) return;
  DEMO.steps.forEach((s) => s.reset?.());
  DEMO.opened.forEach((cab) => X.toggle(cab, false)); // 演示里打开的柜门关上
  const done = DEMO.steps.done;
  if (DEMO.steps.cleanup) {
    if (finished && DEMO.steps.keep) pendingCleanup = DEMO.steps.cleanup;
    else DEMO.steps.cleanup();
  }
  Object.assign(DEMO, { on: false, i: -1, lora: false, rx: false, fq: false, g4: false, up: false, opened: [] });
  if (finished) {
    demoBar.querySelector(".db-n").textContent = "完";
    demoBar.querySelector(".db-t").textContent = done ?? "演示结束";
    demoBar.querySelector(".db-sub").hidden = true;
  } else demoBar.hidden = true;
}
const closeDemo = () => (endDemo(), runCleanup(), (demoBar.hidden = true), demoFolded && foldPanel(false), (demoFolded = false));
demoBar.querySelector('[data-db="stop"]').addEventListener("click", closeDemo);
demoBar.querySelector('[data-db="again"]').addEventListener("click", () => (endDemo(), demoSegment && playDemo(demoSegment)));
function updateDemo(dt) {
  if (!DEMO.on) return;
  const s = DEMO.steps[DEMO.i];
  DEMO.t += dt;
  while (s.at && s.fired < s.at.length && DEMO.t >= s.at[s.fired][0]) s.at[s.fired++][1]();
  if (s.sub) {
    let k = -1;
    s.sub.forEach(([t], i) => DEMO.t >= t && (k = i));
    if (k !== DEMO.subI) {
      DEMO.subI = k;
      demoBar.querySelectorAll(".db-sub i").forEach((el, i) => (el.className = i < k ? "done" : i === k ? "on" : ""));
    }
  }
  s.tick?.(clamp(DEMO.t / s.dur, 0, 1), dt);
  if (DEMO.t >= s.dur) nextStep();
}

// 环节「换表 → 诊断箱收数 → 上云」：拿冷冻水泵 1# 出水口举例。开始时这只换回传统表，演示完是无线传感器
const DEMO_G = GAUGES.find((g) => g.P === CHWP[0] && g.side === 1);
const gaugeAt = () => DEMO_G.root.localToWorld(new THREE.Vector3(DEMO_G.seat[0], DEMO_G.seat[1] + 0.06, 0)).toArray();
const boxAt = () => DIAG_CAB.g.localToWorld(new THREE.Vector3(0, DIAG.h / 2, 0)).toArray();
// 演示里那一路 LoRa 画得醒目些（线更实、光点更大、弧更高）
const DEMO_LINK = link(world, DEMO_G.tip, diag.lora[0], { color: GREEN, dots: 3, speed: 0.4, lift: 1.8, opacity: 0.8, near: 0.03, far: 0.22 });
const boxSay = (tag(DIAG_CAB.g, "", [0.05, DIAG.h + 0.5, 0], "tag tag-callout tag-step"));
boxSay.userData.hidden = true;
const SEG_GAUGE = [
  { dur: 3.6, text: "冷冻水泵 1# 出水口原来装的是传统机械压力表：只能人到现场看表、抄数，数据进不了系统",
    enter: () => { DEMO_G.anim = null; swapPose(DEMO_G, 0); DEMO_G.wheel.rotation.z = 0; flyTo(gaugeAt(), [0.55, 0.22, 1], 1.05); } },
  { dur: 2.2, text: "先关表阀（只关这一只表的小阀门，水泵照常运行、不停机）",
    tick: (u) => (DEMO_G.wheel.rotation.z = -u * Math.PI * 3) },
  { dur: 2.4, text: "拧下传统压力表",
    tick: (u) => swapPose(DEMO_G, SWAP.unscrew[0] + u * (SWAP.come[0] - SWAP.unscrew[0])) },
  { dur: 2.6, text: "原接口拧上无线压力传感器：同样的 M20×1.5 螺纹，电池供电，不用布线",
    tick: (u) => swapPose(DEMO_G, SWAP.come[0] + u * (SWAP.screw[1] - SWAP.come[0])) },
  { dur: 1.6, text: "打开表阀，传感器开始测压：出水 0.48 MPa",
    tick: (u) => (DEMO_G.wheel.rotation.z = -(1 - u) * Math.PI * 3) },
  { dur: 4.2, text: "传感器用 LoRa 433 MHz 无线发数，穿过机房发给便携式能效诊断箱",
    enter: () => {
      const [gx, gy, gz] = gaugeAt(), [bx, by, bz] = boxAt();
      flyTo([(gx + bx) / 2 + 0.6, Math.max(gy, by) + 0.2, (gz + bz) / 2], [0.12, 0.5, 1], 17);
      DEMO.lora = true;
    } },
  { dur: 4.6, text: "诊断箱收到无线压力 → FQ31 转成标准通讯 → FQ11 汇总（进、出水压力差就是水泵扬程）",
    enter: () => {
      demoOpen(DIAG_CAB);
      DEMO.rx = true;
      boxSay.element.textContent = "收到 · 冷冻水泵 1# 出水 0.48 MPa";
      boxSay.userData.hidden = false;
    },
    tick: (u) => (DEMO.fq = u > 0.4) },
  { dur: 5.2, text: "FQ11 通过 4G 上云：云平台算出扬程 0.26 MPa ≈ 26 m，和水泵用电一起看水泵效率、找节能空间",
    enter: () => {
      DEMO.lora = false;
      DEMO.g4 = DEMO.up = true;
      boxSay.element.textContent = "4G 上云 → 云平台";
      const [bx, by, bz] = boxAt();
      flyTo([(bx + CLOUD.x) / 2 + 1.5, (by + CLOUD.y) / 2 + 0.8, (bz + CLOUD.z) / 2], [0.3, 0.12, 1], 36);
    },
    reset: () => {
      swapPose(DEMO_G, 99);
      DEMO_G.wheel.rotation.z = 0;
      boxSay.userData.hidden = true;
    } },
];
const DEMO_ROW = document.createElement("div");
DEMO_ROW.className = "locate";
DEMO_ROW.innerHTML = "<span>演示动画</span>";
LOCATE.before(DEMO_ROW);
function demoButton(name, steps) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "room demo-btn";
  b.textContent = `▶ ${name}`;
  b.addEventListener("click", () => (endDemo(), playDemo(steps)));
  DEMO_ROW.append(b);
}
SEG_GAUGE.done = "演示结束：传统表换成无线压力传感器，不停机、不布线，诊断箱收数后 4G 上云。";
const DEMO_HINT = document.createElement("p");
DEMO_HINT.className = "demo-hint";
DEMO_HINT.textContent = "上门检测每段约 3 分钟；说明条上点「下一步」可快进";
// 点快速定位按钮时，先停掉正在放的演示
LOCATE.addEventListener("click", (e) => e.target.closest("button") && (DEMO.on || pendingCleanup) && closeDemo(), true);

// 原群控的东西（11-05 删）：水泵振动 / 噪声传感器、后墙 3 台智能模块控制柜、后墙冷机配电柜 / 冷机电表柜外壳和冷机电表
// （主机用电由冷机自带配电柜里的 E90A + E90B 测，后墙那块冷机电表和它重复，还会自己往云平台发数据）

// ---------- 西头配电室（同一期配电室）：靠西墙只留 3# 冷冻泵电表柜、5# 冷却泵电表柜（原来 1#～5# 落地柜、6# 半高柜、7# / 8# 挂墙箱，其余都去掉了） ----------
// 配电室和机房之间的隔墙去掉了（多余，原来还随镜头升降、画面闪），配电室只留柜子和名字
label(world, "配电室", [-18.8, 2.9, 3.6], "tag tag-dim");
const DUTY_Z = [4.0, 3.03, 2.06, 1.09, 0.12];
// 冷冻泵、冷却泵的电表各一个柜（3#、5# 柜，结构一样）：原来挂在 4#、5# 柜门外的电表移进柜里，三块表 485 手拉手接一台 FQ31，FQ31 4G 上云。
// 柜里每路水泵一只断路器，出线电缆上卡开口互感器（不断线、不停泵），电压从进线铜排取。4# 柜（变频器）不动。
const METER_FX = [];
// 电表柜两种情况（11-04 用户）：3# 柜原本就有电表 → 只装 FQ31 读表；5# 柜原来没有电表 → 装 E90A + E90B 自己测
function meterCabinet(n, z, kind, pumps) {
  if (n === 5) return e90Cabinet(n, z, kind, pumps);
  let inner;
  const site = `m${n}`;
  const names = pumps.map((P) => P.name + (PUMP_ON(PUMPS.indexOf(P)) ? "" : " 备用"));
  const cab = cabinet({ fly: true, at: [AX0 + 0.325, 0, z], rotY: Math.PI / 2, w: 0.95, h: 2.2, d: 0.65, plate: ["一期配电室", `${n}# 柜`], logo: false, name: `配电室 ${n}# 柜 · ${kind}（原有电表）`, near: true, view: 2.0, focusY: 1.36,
    interior: (g, o) => (inner = meterPanel(g, o, { count: 3, names, my: 1.45, mx: -0.12, fqX: 0.33, fqScale: 1.4 })) });
  // 电表是柜子原有的（不算加装件，演示一开始就在）
  const g = piece("电表", cab.inside);
  g.position.set(...inner.meterAt, 0.008);
  g.userData.lift = 0.12;
  g.userData.cabinet = cab;
  cab.products.add("电表");
  g.add(meterRow(3, { bottom: -0.11 })); // 表底落在原来那块表的底边：柜里的电压线、互感器线、485 线都是接到这个高度的
  g.userData.label = FRESH(tag(g, `原有电表 × 3 · ${kind}（485 接 FQ31）`, [0, 0.19, 0.08]));
  const fq = new THREE.Group();
  fq.position.set(...inner.fqAt, 0.008);
  fq.add(X.product("FQ31", inner.fqScale));
  cab.inside.add(fq);
  gateVis(fq, site), gateVis(inner.addon, site);
  regKit(inner.kit, site);
  cab.items = [fq];
  cab.meter = g;
  INNER_TAGS.push([FRESH(tag(inner.addon, "FQ31 · 485 读原有电表 → 4G 上云", inner.labelAt.fq, "tag tag-near")), cab]);
  INNER_TAGS.push([FRESH(tag(cab.g, "原有电表的互感器", inner.labelAt.ct, "tag tag-near")), cab]);
  METER_FX.push({ cab, site, fq, pulse: pulse(cab.g, inner.chain, { color: GREEN, r: 0.006 }), waves: waves(cab.g, inner.tip.position.toArray(), { color: BLUE, size: 0.3 }), leds: fq31Leds(inner.fqScale).map((p, k) => led(fq, p, k ? "#3fb6ff" : "#52f07a", { size: [0.0026, 0.0015] })), off: METER_FX.length * 1.1 });
  TX.push({ name: "电表", from: inner.tip, piece: null, site });
  return cab;
}
// 5# 柜：E90A 一台（采三相电压）+ E90B 三台（每台冷却泵一台，三根相线各卡一只开口互感器）
const E90_FX = [];
function e90Cabinet(n, z, kind, pumps) {
  let inner;
  const site = `m${n}`;
  const names = pumps.map((P) => P.name + (PUMP_ON(PUMPS.indexOf(P)) ? "" : " 备用"));
  const cab = cabinet({ fly: true, at: [AX0 + 0.325, 0, z], rotY: Math.PI / 2, w: 0.95, h: 2.2, d: 0.65, plate: ["一期配电室", `${n}# 柜`], logo: false, name: `配电室 ${n}# 柜 · ${kind}（原来没有电表）`, near: true, view: 2.0, focusY: 1.36,
    interior: (g, o) => (inner = e90Panel(g, o, { names, k: 1.4 })) });
  const k = inner.k;
  const mk = (at, build) => {
    const g = piece("E90A", cab.inside); // E90B 登记成 E90A 的件，跟着 E90A 装上 / 拿走
    g.position.set(...at, 0.012);
    g.userData.lift = 0.12;
    g.userData.cabinet = cab;
    cab.products.add("E90A");
    gatePiece(g, site);
    g.add(build());
    return g;
  };
  const ga = mk(inner.aAt, () => X.product("E90A", k));
  const bs = inner.bAt.map((at, i) => {
    const on = PUMP_ON(PUMPS.indexOf(pumps[i]));
    const B = e90b(k, on ? [" 30.0 kW", "I   51 A"] : ["  0.0 kW", "I    0 A"]);
    const g = mk(at, () => B.g);
    return { g, leds: B.leds, on };
  });
  gateVis(inner.addon, site);
  regKit(inner.kit, site);
  cab.items = [ga, ...bs.map((b) => b.g)];
  ga.userData.label = FRESH(tag(ga, "E90A · 采三相电压 → 给 3 台 E90B", [0, 0.2, 0.1]), 3);
  bs[1].g.userData.label = FRESH(tag(bs[1].g, "E90B × 3 · 每台泵的电流 → 用电量 · 4G 上云", [0, 0.2, 0.1]), 3);
  INNER_TAGS.push([FRESH(tag(inner.addon, "开口互感器 × 9（每根相线一只，不断线）", inner.labelAt.ct, "tag tag-near"), 3), cab]);
  INNER_TAGS.push([FRESH(tag(inner.addon, "电压取样：铜排 → 保险 → E90A", inner.labelAt.taps, "tag tag-near"), 3), cab]);
  E90_FX.push({ site, ga, aLeds: e90aLeds(k).map((p) => led(ga, p, "#52f07a", { round: true, size: [0.005] })), bs, waves: inner.tips.map((o) => waves(cab.g, o.position.toArray(), { color: BLUE, size: 0.26 })) });
  inner.tips.forEach((o, i) => TX.push({ name: "E90A", from: o, piece: bs[i].g, site }));
  return cab;
}
const METER_CABS = { 3: ["冷冻泵", CHWP], 5: ["冷却泵", CWP] };
const METER_CAB = {};
// 11-04 用户：配电室「有用的保留，没用的去掉」——只留 3#、5# 两台电表柜。1#、2# 是空柜壳，4# 柜里的两台变频器是群控项目的（本场景水泵定频），都去掉；
// 5# 挪到原来 4# 的位置，和 3# 挨着（柜子编号不改）
const DUTY_AT = { 3: DUTY_Z[2], 5: DUTY_Z[3] };
for (const n of [3, 5]) {
  const z = DUTY_AT[n];
  METER_CAB[n] = meterCabinet(n, z, ...METER_CABS[n]);
}
FOCUS_CABS.push(METER_CAB[3], METER_CAB[5]);
locate("3# 柜 · 原有电表 → 装 FQ31", () => METER_CAB[3].reveal());
locate("5# 柜 · 没有电表 → 装 E90A + E90B", () => METER_CAB[5].reveal());
// 配电室 6# 半高柜、7# 箱、8# 箱和能效检测无关，去掉了
// 电表卡片点过去先到冷冻泵电表柜
{
  const list = X.pieces["电表"], k = list.indexOf(METER_CAB[3].meter);
  list.unshift(...list.splice(k, 1));
}
// FQ31 一轮 3 秒：问三块表（绿点沿 485 线跑到最远那块再回来）→ 4G 发出去
function updateMeters(dt) {
  const live = !INST.on || INST.phase !== "idle";
  for (const f of METER_FX) {
    // FQ31 一轮 3 秒：问一遍各块表（绿点从 FQ31 沿 485 线跑到最远那块）→ 表回答（跑回来）→ 4G 发出去；装好那一刻自检一遍
    const t = (fxTime + f.off) % 3.0, on = live && has(f.site) && !f.fq.userData.pending, tst = testU(f.site, 2.2);
    if (tst !== null) f.pulse(tst < 0.4 ? tst / 0.4 : tst < 0.8 ? 1 - (tst - 0.4) / 0.4 : null);
    else f.pulse(!on ? null : t < 0.9 ? t / 0.9 : t < 1.8 ? 1 - (t - 0.9) / 0.9 : null);
    const send = (on && t >= 1.9) || (tst !== null && tst > 0.75);
    f.waves(dt, send ? 1 : 0, X.camera);
    const p_ = pow(f.site), [run, up, down] = f.leds;
    run(p_ && Math.sin(fxTime * 4.5 + f.off) > 0 ? 1 : 0.1), up(send && Math.sin(fxTime * 22) > 0 ? 1 : 0.1), down(p_ && (tst !== null ? tst < 0.8 : on && t < 1.8) && Math.sin(fxTime * 18) > 0 ? 1 : 0.1);
  }
  for (const f of E90_FX) {
    const p_ = pow(f.site), tst = testU(f.site, 2.2);
    f.aLeds.forEach((set) => set(p_ ? 1 : 0.08));
    f.bs.forEach((b, i) => {
      const t = (fxTime + i * 0.9) % 3.0, send = (live && has(f.site) && p_ && t >= 2.0) || (tst !== null && tst > 0.3 + i * 0.15);
      f.waves[i](dt, send ? 1 : 0, X.camera);
      const [bp, br, b4, bf, bx, bpul] = b.leds;
      bp(p_ ? 1 : 0.08), br(p_ && Math.sin(fxTime * 4.5 + i) > 0 ? 1 : 0.12), b4(send && Math.sin(fxTime * 22) > 0 ? 1 : 0.1), bf(0), bx(0), bpul(p_ && b.on && Math.sin(fxTime * 9 + i) > 0.6 ? 1 : 0.1);
    });
  }
}

// 东北角集水井（液位、4G 模块箱）和补水管、补水表：和能效检测无关，去掉了
// 方案 2 的热量表原来是管段式（要切管装进管路），不符合「非侵入」，换成外夹式超声波热量表，见上面「方案 2 · 外夹式热量表」

// ---------- 屋面：4 台冷却塔（照一期），进水总管在塔前、出水总管在塔后 ----------
// 冷却回水管从 B1 上来接进水总管；每台塔一根进水立管（带进水阀）翻过塔顶，分两路落进两侧布水槽；塔出水 → 出水总管 → 下到 B1 冷却塔出水管。
// 1#2#、3#4# 塔各一个集水盘温度（插在 2#、4# 塔出水管刚出塔处）；塔组西边两台冷却塔控制柜，屋面桥架把风机线、传感器线收进柜里。
const TGZ = 1.0, TWID = 1.7, TH = 2.1;
const YIN = ROOF + 0.45, YOUT = ROOF + 0.16 + 0.13 * TH * 0.6, YTOP = ROOF + 2.35;
const ZIN = TGZ + 1.3, ZOUT = TGZ - 1.3, RT = 0.08;
const ROOF_TRAY_Z = -1.5, YR = ROOF + 0.14;
let xrayTower = -1; // 正在透视的那台塔
let XRAY_ALL = false; // 演示里四台塔一起透视（看四只投入式探头放进 / 取出集水盘）
const TOWERS = [-5.4, -8.0, -10.6, -13.2].map((tx, i) => {
  block(world, [tx - 0.95, ROOF, TGZ - 1.05], [tx + 0.95, ROOF + 0.16, TGZ + 1.05], MAT.conc);
  const grp = turned(tx, TGZ, ROOF + 0.16);
  const t = coolingTower(grp, [0, 0, 0], { w: TWID, d: TWID, h: TH });
  const tagObj = label(world, `冷却塔 ${i + 1}#`, [tx, ROOF + 2.8, TGZ], i ? "tag tag-dim" : "tag tag-main");
  // 点塔：镜头拉近，塔体外壳变透明，露出里面的填料、集水盘和投入式温度传感器（镜头拉远了自动恢复）
  const focus = focusable(grp, { dir: [0.4, 0.75, 1], dist: 6.2, tag: tagObj, action: () => (xrayTower = i) });
  const rx = tx + 0.72, drop = ROOF + 0.16 + t.top + 0.1, bz = TWID / 2 - 0.2;
  pipe(world, [[rx, YIN, ZIN], [rx, YTOP, ZIN], [rx, YTOP, TGZ - bz], [rx, drop, TGZ - bz]], RT, COOL_R);
  pipe(world, [[rx, YTOP, TGZ + bz], [rx, drop, TGZ + bz]], RT, COOL_R);
  tee(world, [rx, YIN, ZIN], COOL_R, R);
  tee(world, [rx, YTOP, TGZ + bz], COOL_R, RT);
  valve([rx, ROOF + 1.2, ZIN], "y", `冷却塔 ${i + 1}# 进水阀`, { pipeR: RT, indicator: false });
  const ox = tx + TWID / 2 + 0.22;
  pipe(world, [[tx + TWID / 2 + 0.05, YOUT, TGZ], [ox, YOUT, TGZ], [ox, YOUT, ZOUT]], RT, COOL_S);
  tee(world, [ox, YOUT, ZOUT], COOL_S, R);
  // 风机电源线：屋面桥架 → 塔底
  wire([[tx, YR, ROOF_TRAY_Z], [tx, YR, TGZ - 1.12], [tx, ROOF + 0.3, TGZ - 1.12]]);
  return { ...t, body: t.g, g: grp, tx, ox, focus, xray: 0 };
});
// 原来 2#、4# 塔出水管上的两支集水盘温度（群控的，11-05 删）：集水盘水温改由投入式温度测（见下面冷却塔电表箱一节）
const XIN = TOWERS[3].tx + 0.72, XOUT = TOWERS[3].ox;
pipe(world, [[XW, HY, Z.CW], [-2.45, HY, Z.CW], [-2.45, YIN, Z.CW], [-2.45, YIN, ZIN], [XIN - 0.3, YIN, ZIN]], R, COOL_R);
cap([XW - 0.02, HY, Z.CW], "x", COOL_R), cap([XIN - 0.32, YIN, ZIN], "x", COOL_R);
pipe(world, [[XOUT - 0.3, YOUT, ZOUT], [-2.75, YOUT, ZOUT], [-2.75, YOUT, Z.TW], [-2.75, HY, Z.TW], [CWP[2].gx - 0.3, HY, Z.TW]], R, COOL_S);
cap([XOUT - 0.32, YOUT, ZOUT], "x", COOL_S), cap([CWP[2].gx - 0.32, HY, Z.TW], "x", COOL_S);
label(world, "冷却塔进水总管", [-3.6, ROOF + 0.85, ZIN], "tag tag-dim");
label(world, "冷却塔出水总管", [-3.6, ROOF + 0.75, ZOUT], "tag tag-dim");
// 屋面桥架（贴屋面）和两台冷却塔控制柜（户外落地，800×600×250，柜内按一期制冷图纸 4、5）
// 屋面桥架：从冷却塔电表箱那头到 1# 塔（风机电源线、集水盘探头线走这里）；原来西头还接着两台冷却塔控制柜（群控的，11-05 删）
block(world, [-15.8, ROOF, ROOF_TRAY_Z - 0.1], [TOWERS[0].tx + 0.1, ROOF + 0.012 + 0.1, ROOF_TRAY_Z + 0.1], TRAY);
label(world, "冷却塔线缆桥架", [-15.6, ROOF + 0.4, ROOF_TRAY_Z], "tag tag-dim");
let ROOF_BOX;
const BASIN_G = gateVis(new THREE.Group(), "basin"); // 集水盘投入式温度的电缆
world.add(BASIN_G);
// 冷却塔电表箱：屋面户外落地箱（支架、电表 + FQ31），量 4 台冷却塔风机的总用电，FQ31 4G 上云；放在塔组和冷却塔控制柜之间，出线进屋面桥架
{
  let inner;
  const x = -15.2;
  const cab = cabinet({ fly: true, at: [x, ROOF + 0.45, -2.4], w: 0.6, h: 0.8, d: 0.3, stand: 0.45, plate: ["冷却塔", "电表箱"], logo: false, name: "冷却塔电表箱", near: true, tagY: 0.12, view: 1.4,
    interior: (g, o) => (inner = meterPanel(g, o, { count: 1, names: ["冷却塔 1#～4# 风机"], my: 0.52, mx: -0.12, fqX: 0.17, fqScale: 1.3, breakers: false, probes: 4, fans: 4 })) });
  FRESH(cab.tag);
  // 箱里的电表是原有的（不算加装件），我们只装 FQ31
  const g = piece("电表", cab.inside);
  g.position.set(...inner.meterAt, 0.008);
  g.userData.lift = 0.12;
  g.userData.cabinet = cab;
  cab.products.add("电表");
  g.add(meterRow(1, { bottom: -0.11 }));
  g.userData.label = FRESH(tag(g, "原有电表 · 冷却塔风机（485 接 FQ31）", [0, 0.19, 0.08]));
  const fq = new THREE.Group();
  fq.position.set(...inner.fqAt, 0.008);
  fq.add(X.product("FQ31", inner.fqScale));
  cab.inside.add(fq);
  gateVis(fq, "roofbox"), gateVis(inner.addon, "roofbox");
  regKit(inner.kit, "roofbox");
  cab.items = [fq];
  cab.meter = g;
  ROOF_BOX = cab;
  INNER_TAGS.push([FRESH(tag(inner.addon, "FQ31 · 读原有电表 + 4 支塔水温 → 4G 上云", inner.labelAt.fq, "tag tag-near")), cab]);
  METER_FX.push({ cab, site: "roofbox", fq, pulse: pulse(cab.g, inner.chain, { color: GREEN, r: 0.005 }), waves: waves(cab.g, inner.tip.position.toArray(), { color: BLUE, size: 0.26 }), leds: fq31Leds(inner.fqScale).map((p, k) => led(fq, p, k ? "#3fb6ff" : "#52f07a", { size: [0.0024, 0.0014] })), off: 0.6 });
  TX.push({ name: "电表", from: inner.tip, piece: null, site: "roofbox" });
  wire([[x, ROOF + 0.45, -2.4], [x, YR, -2.4], [x, YR, ROOF_TRAY_Z]]);
  FOCUS_CABS.push(cab);
  locate("屋面 · 冷却塔电表箱", () => cab.reveal());
  // ---------- 每台冷却塔集水盘里一支投入式温度传感器 ----------
  // 探头沉在集水盘出水口附近的水里，测塔出水温度；电缆贴着盘沿从塔体背面（朝屋面桥架那边）引出，落到屋面、沿桥架走到这台电表箱，接箱里端子排进 FQ31，和电表一起 4G 上云。
  // 教学示意读数：集水盘水温 32 ℃ 上下；室外 32 ℃、湿度 60% 时湿球约 25.8 ℃，逼近度（水温 − 湿球）约 6 ℃，比常见的 3～5 ℃ 大，说明塔的散热还有余量没发挥出来。
  const BASIN = [32.1, 31.9, 32.3, 32.0], WETBULB = 25.8;
  cab.g.updateMatrixWorld(true);
  TOWERS.forEach((t, i) => {
    t.g.updateMatrixWorld(true);
    const { w: TW_, d: TD, waterTop } = t;
    // 装在两侧填料中间那块（上面只有风机）、靠背面盘壁（离进出水管远，镜头看过去不被管子挡）：护管立在盘底，顶部支架固定在盘壁上，
    // 探头沉在水里，接线盒在水面以上；信号线从接线盒侧面出来，贴着盘壁走到塔体侧面穿出
    const z0 = -(TD * 0.44) + 0.075, mount = immersionMount({ height: t.baseH + 0.03 - 0.045, wall: -0.075 });
    mount.g.position.set(0, 0.045, z0);
    const holder = gateVis(new THREE.Group(), "basin");
    t.body.add(holder);
    holder.add(mount.g);
    t.mount = mount.g;
    // 演示里：护管连探头从水面上方慢慢放下去，支架落到盘壁上
    stage("basin", { phase: "mount", set: (u) => ((mount.g.visible = u > 0.001), (mount.g.position.y = 0.045 + 0.6 * (1 - ease3(u)))) });
    const M_ = (p) => [p[0], p[1] + 0.045, p[2] + z0];
    t.probeTag = FRESH(tag(t.body, `冷却塔 ${i + 1}# 投入式温度 · 集水盘 <b>${fmt(BASIN[i], 1)} ℃</b> · 逼近度 ${fmt(BASIN[i] - WETBULB, 1)} ℃`, [0, 0.62, z0 + 0.12], "tag tag-product"));
    t.probeTag.userData.hidden = true;
    t.partTags = i ? [] : [FRESH(tag(t.body, "接线盒（水面以上）", [0.1, M_(mount.jbox)[1] + 0.06, z0], "tag tag-dim")), FRESH(tag(t.body, "探头（沉在水里）", [0.1, 0.1, z0 + 0.02], "tag tag-dim"))];
    t.partTags.forEach((o) => (o.userData.hidden = true));
    const L = (p) => t.body.localToWorld(new THREE.Vector3(...p)).toArray();
    const out = M_(mount.out), exitL = [TW_ / 2 + 0.03, out[1], out[2]];
    const E = L(exitL), entry = cab.g.localToWorld(new THREE.Vector3(...inner.probeIn[i])).toArray();
    const tz = ROOF_TRAY_Z + (i - 1.5) * 0.03;
    // 绿点从探头开始：探头顶 → 接线盒 → 出线 → 屋面桥架 → 电表箱
    const pts = [L(M_([0, mount.probeTop, 0])), L(M_(mount.jbox)), L(out), E, [E[0], E[1], -0.12], [E[0], YR + 0.02, -0.12], [E[0], YR + 0.02, tz], [entry[0], YR + 0.02, tz], [entry[0], YR + 0.02, entry[2]], [entry[0], ROOF + 0.45, entry[2]]];
    const bw = growWire(BASIN_G, pts.slice(2), 0.008, CABLE, { bend: 0.03, seg: 8 });
    stage("basin", { phase: "cable", set: bw.set, len: bw.len });
    t.probeLine = pulse(world, polyline(pts, 0.03), { color: GREEN, r: 0.022 });
    t.probeAt = L([0, 0.2, z0 + 0.05]);
  });
}
// 快速定位：镜头从前上方对准 1# 塔集水盘里的探头，塔体变透明
locate("屋面 · 冷却塔集水盘水温（透视）", () => ((xrayTower = 0), flyTo(TOWERS[0].probeAt, [-0.45, 0.8, 1.0], 2.5)));
// 方案 2 的放在最后（11-04 用户）：切到方案 2，镜头看整段直管，尺寸线（前 10D、后 5D）亮一会儿
locate("方案 2 · 外夹式热量表（前 10D、后 5D）", () => (X.state.mode !== 2 && window.__scene.setMode(2), setTimeout(() => (CU.reset("done"), pipShow(false, "hm"), heatMeterView(), showHmDims()), 350)));
// 透视：选中的塔外壳淡到 18%（不投影），里面的水从填料上淋下来；镜头离开 12 米以外自动恢复
const towerCenter = new THREE.Vector3();
function updateTowers(dt) {
  TOWERS.forEach((t, i) => {
    t.g.getWorldPosition(towerCenter);
    // 镜头飞到跟前（9 米内）以后才开始看「离开了没有」，免得刚点完镜头还在远处就被关掉
    const dist = X.camera.position.distanceTo(towerCenter);
    if (i !== xrayTower) t.armed = false;
    else if (dist < 9) t.armed = true;
    else if (t.armed && dist > 12) xrayTower = -1;
    const lv = ease(t.xray, i === xrayTower || XRAY_ALL ? 1 : 0, dt, 0.3);
    if (Math.abs(lv - t.xray) > 1e-4 || (lv > 0 && lv < 0.002)) {
      t.xray = lv < 0.002 ? 0 : lv;
      for (const m of t.shell) {
        const mt = m.material, tr = t.xray > 0.01;
        if (mt.transparent !== tr) (mt.transparent = tr), (mt.needsUpdate = true); // 透明开关要重新编译材质才生效
        mt.opacity = 1 - (m.userData.fade ?? 0.84) * t.xray;
        mt.depthWrite = t.xray < 0.5;
        m.castShadow = t.xray < 0.5;
      }
    }
    const seen = t.xray >= 0.6 && has("basin") && i === xrayTower;
    t.probeTag.userData.hidden = !seen;
    t.partTags.forEach((o) => (o.userData.hidden = !seen));
    // 塔水温数据：每台 1.6 秒轮一次，绿点沿电缆从探头跑到电表箱（演示里两头都装上才跑）
    const u = ((fxTime + i * 1.6) % 6.4) / 1.6;
    t.probeLine(u <= 1 && has("basin") && has("roofbox") && (!INST.on || INST.phase !== "idle" || testU("basin", 2) !== null) ? u : null);
  });
  for (const t of TOWERS) t.rainTex.offset.y = (t.rainTex.offset.y - dt * 0.9) % 1;
}
// 供回水立管在屋面收头（管帽）。原来管头上的最不利末端温度和旁边的采集柜是群控的（11-05 删）
for (const [x, z] of [RS, RR]) cyl(world, R * 1.25, 0.08, [x, RISER_TOP + 0.04, z], MAT.steel, { segments: 20 });

let TH4G;
// ---------- 1F：组合式空调箱 ----------
// 表冷段接管朝 +z：供水从供水立管往西出、沿组空前方 z = -0.2 走到表冷段正前方再接入；回水高一层，沿同一走廊回到回水立管
const AHUS = [0].map((i) => {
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

// ---------- 2F：客房风机盘管 + F18G ----------
const FCUS = [1].map((i) => {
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
  g.userData.tag = tag(g, "F18G", [0, 0.32, 0.05]);
  focusable(g, { dir: [0.15, 0.1, 1], dist: 0.9, tag: g.userData.tag });
  return F;
});
// 2F 风机盘管冷凝水立管：原来从 2F 吊顶一直下到 B1 地漏（从 01 的楼搬来），立在机房里和能效检测无关，11-05 用户确认删：只留 2F 那段，到 2F 楼板的地漏收头
drainRiser(world, [-3.15, -2.2], FLOORS[1] + 2.6, FLOORS[1] + 0.05);
{
  const g = gatePiece(piece("4G温湿度"), "th4g");
  g.position.set(-3.4, ROOF, 1.6);
  const pole = cyl(g, 0.025, 1.4, [0, 0.7, 0], MAT.steel, { segments: 10 });
  const foot = cyl(g, 0.16, 0.04, [0, 0.02, 0], mat("#5e676d", { rough: 0.6 }), { segments: 20 }); // 配重底座
  const d = X.product("4G温湿度", 2.4);
  d.position.set(0, 1.3, 0.05);
  g.add(d);
  gateVis(d, "th4g");
  TH4G = { g, d };
  stage("th4g", { phase: "pole", set: (u) => {
    const e = ease3(u);
    pole.visible = foot.visible = u > 0.001;
    pole.scale.y = Math.max(0.001, e);
    pole.position.y = 0.7 * e;
  } });
  g.userData.tag = tag(g, `4G 温湿度 <b data-screen="out"></b>`, [0, 1.8, 0]);
  focusable(g, { dir: [1, 0.3, 0.35], dist: 1.4, lift: 0.55, tag: g.userData.tag });
}

// 配电室 7# 箱上原来那台 E90A 挪到冷机自己的配电柜里了（见上面）；7# 箱本身也去掉了

// （原来的「能效检测原理 · 完整流程」概览去掉了：上门检测两段演示把每一处怎么装、装完怎么出结果都放细了）
const homeView = () => document.querySelector("[data-reset]").click();
// 贴片温度那组的取景框（「快速定位」也用它）
const PIPE_VIEW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 1.6), new THREE.MeshBasicMaterial());
PIPE_VIEW.visible = false;
PIPE_VIEW.position.set(-4.13, HY, (Z.CS + Z.CR) / 2);
world.add(PIPE_VIEW);
// 镜头要留在 B1 顶板下面（顶板底约 4.0 米）：从前面略高一点往下看，四根总管之间的缝里看得到贴片和无线节点
function pipeTempView(done) {
  X.focusOn({ root: PIPE_VIEW, dir: new THREE.Vector3(0.62, 0.26, 1).normalize(), dist: 3.0, lift: 0 }, { done });
}

// ---------- 上门检测演示（方案 1 / 方案 2） ----------
// 客户现有的水系统 → 工程师拉着便携式能效诊断箱进场 → 开箱清点 → 一处处装（每处拆成小步：开门、导轨、上轨、接线、天线、自检）→
// 插上现场插座、开始采集 → 快进 7 天出结果 → 拆下设备装回箱子 → 合箱离场。方案 2 多装一套外夹式热量表。
// 演示一开始只有客户原有的东西（原有电表、传统压力表），加装件一样样装上；关掉说明条后恢复平时的样子（全部装好）。
// 说明条下面一排小步骤到点亮起、做完打勾；「下一步」把这一步快进到底（同一套动作按时间算完）。
const ENG = engineer(), FL = flights(world);
world.add(ENG.g);
// 人字梯（总管、热量表探头在 2.9 米高，站梯子上装）
const LADDER = new THREE.Group();
{
  const al = mat("#b9bfc4", { rough: 0.4, metal: 0.5 }), orange = mat("#e8792b", { rough: 0.5 });
  for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
    const leg = box(LADDER, [0.035, 1.0, 0.02], [sx * 0.2, 0.48, sz * 0.2], al);
    leg.rotation.x = -sz * 0.2;
  }
  for (let i = 0; i < 4; i++) box(LADDER, [0.42, 0.025, 0.07], [0, 0.2 + i * 0.22, 0.2 - 0.04 * i], al);
  box(LADDER, [0.46, 0.04, 0.16], [0, 0.94, 0], orange);
}
LADDER.visible = false;
world.add(LADDER);

// ---- 小动画排程：tw(几秒后开始, 用时, (u 0～1) => {}, 完了以后)；later(几秒后, 动作) ----
const TWEENS = [];
const tw = (t0, dur, fn, done) => (TWEENS.push({ t: -t0, dur: Math.max(1e-3, dur), fn, done }), t0 + dur);
const later = (t, fn) => tw(t, 0.001, (u) => u >= 1 && fn());
function updateTweens(dt) {
  for (const k of [...TWEENS]) {
    k.t += dt;
    if (k.t < 0) continue;
    const u = Math.min(1, k.t / k.dur);
    k.fn(u);
    if (u >= 1) TWEENS.splice(TWEENS.indexOf(k), 1), k.done?.();
  }
}
const clearTweens = () => (TWEENS.length = 0);

// ---- 分步安装件（STAGE，见上面）：一类类装、倒着拆 ----
const ofPhase = (site, phase) => (STAGE[site] ?? []).filter((it) => it.phase === phase);
// 一类零件按顺序装：each 每件用时（线按长度算），gap 相邻两件间隔，only 只装第几件，rev 倒着拆。返回装完的时间
function play(site, phase, t0 = 0, { each = 0.7, gap = 0.12, rev = false, only = null } = {}) {
  let list = ofPhase(site, phase);
  if (only) list = only.map((i) => list[i]).filter(Boolean);
  let end = t0;
  list.forEach((it, i) => {
    const d = it.len ? clamp(0.3 + it.len * 0.8, 0.45, 2.4) * (rev ? 0.6 : 1) : each;
    end = Math.max(end, tw(t0 + i * gap, d, (u) => it.set(rev ? 1 - u : u)));
  });
  return end;
}
const prepSite = (site, u) => (STAGE[site] ?? []).forEach((it) => it.set(u));

// ---- 工程师 ----
const EG = { pos: new THREE.Vector3(), yaw: 0, face: null, path: [], speed: 1.4, tow: false, tilt: 0, byaw: null, work: 0, up: 0, upGoal: 0, arrive: null, ghost: 1 };
const BOX_P = new THREE.Vector3();
let FOLLOW = null; // 镜头跟着工程师走：{ off }（镜头 = 人胸口 + off）
const yawTo = (x, z, look) => Math.atan2(look[0] - x, look[1] - z);
const angTo = (a, b) => {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};
// 站到某处（瞬移，镜头切过去时用）；look：朝哪个点 [x, z]
function engAt([x, y, z], look = null, { ladder = false } = {}) {
  EG.path = [];
  EG.arrive = null;
  EG.pos.set(x, y, z);
  if (look) EG.face = EG.yaw = yawTo(x, z, look);
  EG.upGoal = EG.up = ladder === true ? 0.9 : ladder || 0;
  ENG.g.visible = true;
}
const engGo = (pts, speed = 1.4, arrive = null) => ((EG.path = pts.map((p) => new THREE.Vector3(...p))), (EG.speed = speed), (EG.arrive = arrive), (EG.face = null));
// 走到 spot 干活：先在后面 walk 米站着，镜头飞过去的那一秒走过来，到了面朝 look 抬手（梯子上的直接站好）
// from：从哪儿走过来（不给就从 spot 背后 walk 米；泵前、屋面边上这种背后是墙的，给 from 沿过道走过来）
function arrive(spot, look, { ladder = false, walk = 1.3, from = null } = {}) {
  EG.tow = false;
  EG.work = 0;
  if (ladder || (!walk && !from)) {
    engAt(spot, look, { ladder });
    EG.work = 1;
    return;
  }
  const yaw = yawTo(spot[0], spot[2], look);
  engAt(from ?? [spot[0] - Math.sin(yaw) * walk, spot[1], spot[2] - Math.cos(yaw) * walk], look);
  engGo([spot], 1.3, () => ((EG.face = yaw), (EG.work = 1)));
}
const hand = () => EG.pos.clone().add(new THREE.Vector3(Math.sin(EG.yaw) * 0.35, 1.15 + EG.upGoal, Math.cos(EG.yaw) * 0.35)).toArray();
const boxMouth = () => DIAG_CAB.g.localToWorld(new THREE.Vector3(0, DIAG.h * 0.55, DIAG.d / 2 + 0.06)).toArray();
const tmpE = new THREE.Vector3(), tmpS = new THREE.Vector3();
// sim：「下一步」快进时只算位置，不碰镜头；rdt：真实帧时间（调试暂停时半透明、跟拍照常算）
function updateEngineer(dt, sim = false, rdt = dt) {
  let walk = 0;
  if (EG.path.length) {
    const d = EG.path[0].clone().sub(EG.pos);
    d.y = 0;
    const L = d.length(), step = EG.speed * dt;
    if (L > 1e-3) EG.yaw += angTo(EG.yaw, Math.atan2(d.x, d.z)) * (1 - Math.exp(-dt / 0.1));
    if (L <= step) EG.pos.copy(EG.path.shift());
    else EG.pos.addScaledVector(d.normalize(), step);
    walk = EG.speed;
    if (!EG.path.length && EG.arrive) {
      const f = EG.arrive;
      EG.arrive = null;
      f();
    }
  } else if (EG.face !== null) EG.yaw += angTo(EG.yaw, EG.face) * (1 - Math.exp(-dt / 0.15));
  EG.up += (EG.upGoal - EG.up) * (1 - Math.exp(-dt / 0.25));
  ENG.g.position.set(EG.pos.x, EG.pos.y + EG.up, EG.pos.z);
  ENG.g.rotation.y = EG.yaw;
  ENG.update(dt, { walk, pull: EG.tow ? 1 : 0, work: EG.work });
  LADDER.visible = ENG.g.visible && EG.upGoal > 0;
  LADDER.scale.y = Math.max(0.5, EG.upGoal / 0.9); // 梯子高度跟着站的高度（顶层踏板 0.94 m × 比例）
  LADDER.position.set(EG.pos.x, EG.pos.y, EG.pos.z);
  LADDER.rotation.y = EG.yaw;
  // 拉箱子：箱子跟在人后面 0.85 米，往前倾、靠后边两只轮子着地，拉杆朝着人
  if (EG.tow) {
    EG.tilt += (0.35 - EG.tilt) * (1 - Math.exp(-dt / 0.2));
    const want = EG.pos.clone().add(new THREE.Vector3(-Math.sin(EG.yaw) * 0.85, 0, -Math.cos(EG.yaw) * 0.85));
    BOX_P.lerp(want, 1 - Math.exp(-dt / 0.12));
    const d = EG.pos.clone().sub(BOX_P), g = DIAG_CAB.g, yaw = Math.atan2(-d.x, -d.z);
    EG.byaw = EG.byaw === null ? yaw : EG.byaw + angTo(EG.byaw, yaw) * (1 - Math.exp(-dt / 0.2));
    g.rotation.order = "YXZ";
    g.rotation.set(-EG.tilt, EG.byaw, 0);
    g.position.set(BOX_P.x, EG.pos.y + DIAG.foot + 0.029 * (EG.tilt / 0.35), BOX_P.z);
  }
  if (sim) return;
  // 人站在镜头和要看的东西之间、又落在画面中间那块时变半透明（柜门前干活时不挡柜里）；站在旁边、和要看的东西差不多远时照常显示
  let ghost = false;
  if (ENG.g.visible) {
    const cam = X.camera, fwd = tmpS.copy(X.controls.target).sub(cam.position), dT = fwd.length();
    fwd.normalize();
    const pts = [[0, 0.7, 0], [0, 1.1, 0], [0, 1.55, 0], [Math.sin(EG.yaw) * 0.35, 1.15, Math.cos(EG.yaw) * 0.35]];
    for (const [dx, h, dz] of pts) {
      tmpE.set(EG.pos.x + dx, EG.pos.y + EG.up + h, EG.pos.z + dz);
      const depth = tmpE.clone().sub(cam.position).dot(fwd);
      if (depth < 0.05 || depth > dT - 0.3) continue;
      tmpE.project(cam);
      if (Math.abs(tmpE.x) < 0.78 && Math.abs(tmpE.y) < 0.85) ghost = true;
    }
  }
  EG.ghost = ease(EG.ghost, ghost && EG.work > 0.5 && !FOLLOW ? 0.22 : 1, rdt, 0.12); // 只在干活时变淡；走路、跟拍时他就是主角
  ENG.setOpacity(EG.ghost);
  if (FOLLOW && ENG.g.visible) {
    tmpE.set(EG.pos.x, EG.pos.y + 1.0, EG.pos.z);
    X.controls.target.lerp(tmpE, 1 - Math.exp(-rdt / 0.3));
    X.camera.position.copy(X.controls.target).add(FOLLOW.off);
  }
}
// 镜头先飞到「人胸口 + off」，到了以后跟着人走（镜头站在楼前、比室外地坪高一点，从前面剖开的地方看进机房）
let followTok = 0;
const FOLLOW_OFF = [2.0, 3.4, 8.2];
function follow(off = FOLLOW_OFF) {
  const o = new THREE.Vector3(...off), at = [EG.pos.x, EG.pos.y + 1.0, EG.pos.z], tok = ++followTok;
  lookFrom([at[0] + o.x, at[1] + o.y, at[2] + o.z], at, () => tok === followTok && (FOLLOW = { off: o }));
}
const stopFollow = () => ((FOLLOW = null), followTok++);
function boxHome() {
  EG.tow = false;
  EG.tilt = 0;
  DIAG_CAB.g.rotation.set(0, 0, 0);
  DIAG_CAB.g.position.set(...DIAG_AT);
}
// 拉到地方：箱子从拉着的样子立起来、推到墙角
function boxSettle(t0 = 0, dur = 1.0) {
  const g = DIAG_CAB.g, home = new THREE.Vector3(...DIAG_AT);
  let from = null;
  tw(t0, dur, (u) => {
    from ??= { p: g.position.clone(), rx: g.rotation.x, ry: g.rotation.y };
    const e = ease3(u);
    g.position.lerpVectors(from.p, home, e);
    g.rotation.set(from.rx * (1 - e), from.ry + angTo(from.ry, 0) * e, 0);
  }, boxHome);
}

// ---- 装、拆一处 ----
// 真件先藏（userData.pending，复制品在飞），落地那一刻出现；产品件（piece）的出现动画直接跳到底，免得落地后又闪一下
const hold = (objs) => objs.forEach((o) => ((o.userData.pending = true), o.userData.s !== undefined && (o.userData.s = 0)));
const land = (o) => ((o.userData.pending = false), o.userData.s !== undefined && (o.userData.s = 1));
// 装上 / 拆下一处（has()）；正在飞的件不跟着出现
function setSite(k, on) {
  INST.sites[k] = on;
  for (const list of Object.values(X.pieces)) for (const g of list) if (g.userData.site === k) g.userData.s = on && !g.userData.pending ? 1 : 0;
}
// 每处从箱子里拿出来、飞到位的件（其余的线、导轨、天线、互感器在 STAGE 里分步装）
const P1 = () => PANEL_FX[0], P2 = () => PANEL_FX[1];
const C3 = () => METER_CAB[3], C5 = () => METER_CAB[5];
const ITEMS = {
  ctl: () => [P1().wg, P2().wg], pwr: () => [P1().eg, P1().bg, P2().eg, P2().bg], temp: () => TEMP_NODES,
  m3: () => C3().items, m5: () => C5().items, roofbox: () => ROOF_BOX.items, th4g: () => [TH4G.d], hm: () => HM.items,
};
const SITES_ALL = ["box", "ctl", "pwr", "press", "temp", "m3", "m5", "hm", "roofbox", "th4g", "basin", "power"];
// 开始装一处：这处算「装上了」，但件都还没到（藏着），零件、线都从 0 开始
function beginSite(k) {
  hold(ITEMS[k]?.() ?? []);
  prepSite(k, 0);
  setSite(k, true);
}
function endSite(k) {
  setSite(k, false);
  INST.pow[k] = false;
  (ITEMS[k]?.() ?? []).forEach((o) => (o.userData.pending = false));
}
// 装：复制品从工程师手里飞到位（弧线低一点），到位那一刻真件出现
function flyIn(objs, { delay = 0, gap = 0.25, dur = 0.9, from = hand, lift = 0.25 } = {}) {
  hold(objs);
  objs.forEach((o, i) => {
    const f = FL.add({ obj: o, from: from(), delay: delay + i * gap, dur, grow: true, hold: true, lift, done: () => (land(o), FL.drop(f)) });
  });
  return delay + (objs.length - 1) * gap + dur;
}
// 拆：真件马上藏、复制品原地接着，依次飞到 to（工程师手里 / 箱子里）
function flyOut(objs, { delay = 0, gap = 0.2, dur = 1.0, to = hand, lift = 0.35 } = {}) {
  hold(objs);
  objs.forEach((o, i) => FL.add({ obj: o, to: to(), delay: delay + i * gap, dur, shrink: true, endScale: 0.5, show: true, lift }));
  return delay + (objs.length - 1) * gap + dur;
}
// 自检：这处通电（指示灯亮），通讯光点、无线电波、4G 各来一遍；key：单独一只设备（无线压力、贴片温度一只只来）
const selfTest = (k, key = k) => ((INST.pow[k] = true), (INST.test[key] = CLOCK));
// 拆一处（远景里）：线先缩回去，产品飞回箱子，导轨、互感器、天线最后收；开着柜门拆，拆完关上
function strip(k, { cabs = [], to = boxMouth, items } = {}) {
  INST.pow[k] = false;
  cabs.forEach(openCab);
  const all = STAGE[k] ?? [];
  all.filter((it) => it.len).forEach((it, i) => tw(i * 0.02, 0.55, (u) => it.set(1 - u)));
  const objs = items ?? ITEMS[k]?.() ?? [];
  const tf = objs.length ? flyOut(objs, { delay: 0.45, gap: 0.12, dur: 1.4, to, lift: 1.1 }) : 0.4;
  all.filter((it) => !it.len).forEach((it, i) => tw(0.7 + i * 0.02, 0.45, (u) => it.set(1 - u)));
  later(Math.max(tf, 1.3) + 0.1, () => (endSite(k), cabs.forEach((c) => X.toggle(c, false))));
}

// ---- 冷冻泵换表（演示里用 tw 排时间）：关表阀 → 拧下传统表、飞到工程师手里 → 无线传感器从手里飞来拧上 → 开表阀 → 自检发一次 LoRa ----
const T_SWAP = SWAP.screw[1], U_SWAP = SWAP.unscrew[0];
const seatM = (G, dy, k) => new THREE.Matrix4().makeTranslation(G.seat[0], G.seat[1] + dy, G.seat[2]).multiply(new THREE.Matrix4().makeScale(k, k, k)).premultiply(G.root.matrixWorld);
const seatAt = (G, dy = 0) => G.root.localToWorld(new THREE.Vector3(G.seat[0], G.seat[1] + dy, G.seat[2])).toArray();
function swapGauge(G, rate = 1) {
  const r = (x) => x / rate, t1 = r(0.7), span = r(3.0);
  G.tw = true;
  swapPose(G, 0);
  tw(0, t1, (u) => (G.wheel.rotation.z = -ease3(u) * Math.PI * 3));
  const tc = t1 + span * ((SWAP.come[0] - U_SWAP) / (T_SWAP - U_SWAP)), fd = Math.min(r(0.8), tc - 0.05);
  FL.add({ obj: G.neu, matrix: seatM(G, 0.3, 0.4), from: hand(), delay: tc - fd, dur: fd, grow: true, lift: 0.2 });
  let away = false;
  tw(t1, span, (u) => {
    const t = U_SWAP + u * (T_SWAP - U_SWAP);
    if (!away && t >= SWAP.away[1]) (away = true), FL.add({ obj: G.old, matrix: seatM(G, 0.43, 0.3), to: hand(), dur: r(0.8), show: true, shrink: true, endScale: 0.6, lift: 0.2 });
    swapPose(G, t);
  });
  return tw(t1 + span, r(0.6), (u) => (G.wheel.rotation.z = -(1 - ease3(u)) * Math.PI * 3), () => ((G.tw = false), (G.on = true), (INST.test[G.tk] = CLOCK)));
}
// 拆的时候倒着来：无线传感器拧下飞回箱子，传统表从箱子里飞回来拧上
function unswapGauge(G, rate = 2.4, to = boxMouth) {
  const r = (x) => x / rate, t1 = r(0.5), span = r(3.0);
  G.tw = true;
  G.on = false;
  tw(0, t1, (u) => (G.wheel.rotation.z = -ease3(u) * Math.PI * 3));
  const tc = t1 + span * ((T_SWAP - SWAP.come[0]) / (T_SWAP - U_SWAP)), fd = Math.min(r(1.2), tc - 0.05);
  FL.add({ obj: G.old, matrix: seatM(G, 0.43, 0.3), from: to(), delay: tc - fd, dur: fd, grow: true, lift: 1.0 });
  let gone = false;
  tw(t1, span, (u) => {
    const t = T_SWAP - u * (T_SWAP - U_SWAP);
    if (!gone && t < SWAP.come[0]) (gone = true), FL.add({ obj: G.neu, matrix: seatM(G, 0.3, 0.4), to: to(), dur: r(1.2), show: true, shrink: true, endScale: 0.5, lift: 1.0 });
    swapPose(G, t);
  });
  return tw(t1 + span, r(0.5), (u) => (G.wheel.rotation.z = -(1 - ease3(u)) * Math.PI * 3), () => ((G.tw = false), swapPose(G, 0)));
}

// ---- 每帧：加装件跟着「装上了没有」显示 ----
const NOTE = label(world, "", [0, 0, 0], "tag tag-callout tag-step tag-note"); // 干活那一处旁边的一句话
NOTE.userData.hidden = true;
let noteT = 0;
function note(text, at, dur = 2.8) {
  NOTE.element.textContent = text;
  NOTE.position.set(...at);
  NOTE.userData.hidden = false;
  noteT = dur;
}
function updateInstall(dt = 0) {
  for (const [o, k] of GATE_VIS) o.visible = has(k) && !o.userData.pending;
  for (const [t, k] of GATE_TAG) t.userData.hidden = !has(k);
  DIAG_CORD.visible = has("power") && B1_BACK.h > 0.3;
  for (const G of GAUGES) if (G.anim === null && G.rev == null && !G.tw && INST.on) swapPose(G, G.on ? 99 : 0);
  if (noteT > 0 && (noteT -= dt) <= 0) NOTE.userData.hidden = true;
  if (!INST.on && hmDimT > 0 && (hmDimT -= dt) <= 0) HM.dims.forEach((d) => d(0));
}

// ---- 镜头 ----
const E0 = [-2.8, 0, 4.25]; // 机房东头入口
const WALK_IN = [[-16.6, 0, 4.25], [-16.6, 0, -1.6], [-16.95, 0, -1.95]];
const wideB1 = (done) => lookFrom([-9.0, 8.5, 20.5], [-10.6, 0.6, 0.4], done);
const roofWide = (done) => lookFrom([-9.6, ROOF + 7.4, 8.6], [-11.6, ROOF + 0.4, -1.2], done);
const boxView = (done) => lookFrom([-18.7, 1.55, -0.45], [-17.3, 0.45, -2.7], done);
const boxWide = (done) => lookFrom([-18.5, 2.35, 0.75], [-17.05, 0.72, -2.55], done);
const openCab = (cab) => (X.toggle(cab, true), DEMO.opened.includes(cab) || DEMO.opened.push(cab));
const shut = (...cabs) => cabs.forEach((c) => X.toggle(c, false));
// 柜（箱）里某一处的特写：p 是柜子坐标（米），从柜门正前方略偏、略高看过去
function cabLook(cab, [x, y, z], dist = 1.0, done) {
  cab.g.updateMatrixWorld(true);
  AIM.position.copy(cab.g.localToWorld(new THREE.Vector3(x, y, z)));
  const dir = new THREE.Vector3((cab.side ?? 1) * 0.22, 0.2, 1).normalize().transformDirection(cab.g.matrixWorld);
  X.focusOn({ root: AIM, dir, dist, lift: 0 }, { done });
}
const cabPt = (cab, p) => (cab.g.updateMatrixWorld(true), cab.g.localToWorld(new THREE.Vector3(...p)).toArray());

// ---- 装箱清单（左上角）：开箱时一样样取出来打勾，拆完装回去再打勾 ----
const KIT_UI = document.createElement("div");
KIT_UI.className = "kit-list";
KIT_UI.hidden = true;
document.body.appendChild(KIT_UI);
const KIT_ROWS = (m2) => [["W01G", "2", "fy"], ["E90A", "3", "fy"], ["E90B", "5", "fy"], ["FQ31", "2", "fy"], ["开口互感器", "15", "pt"], ["无线压力", "6", "pt"], ["贴片温度", "4", "pt"], ["投入式温度", "4", "pt"], ["4G 温湿度", "1", "pt"], ...(m2 ? [["外夹热量表", "1 套", "pt"]] : [])];
function kitShow(title, rows) {
  KIT_UI.innerHTML = `<b>${title}</b>${rows.map(([n, c, k], i) => `<span data-k="${i}" class="k-${k}"><i></i>${n}<em>× ${c}</em></span>`).join("")}`;
  KIT_UI.hidden = false;
}
const kitTick = (...ii) => ii.forEach((i) => KIT_UI.querySelector(`[data-k="${i}"]`)?.classList.add("ok"));
// 检测结果里一块块亮一下（出结果那一步）
const boardHi = (els) => {
  board.querySelectorAll(".eb-hi").forEach((e) => e.classList.remove("eb-hi"));
  els.forEach((e) => e?.classList.add("eb-hi"));
};

// 一步：{ dur, text, sub: [[秒, 小步骤]], at: [[秒, 动作]], enter, exit }
const step = (o) => ({ ...o, enter: () => (stopFollow(), (NOTE.userData.hidden = true), o.enter?.()) });
// ---------- 左边的特写窗口：单独拿一根冷冻水管当个例，演示外夹式热量表（hm-closeup.js）或贴片温度（temp-closeup.js）怎么装 ----------
// 11-04 用户：探头在机房里不好表达，参考 09 直膨机的特写窗口单独拿出来演示；11-05 贴片温度也加一个。主画布按窗口的位置再画一遍那个小场景；
// 平时不显示：点「快速定位」热量表 / 贴片温度、或对应的产品卡片时出来（检测期间的样子，可以点「看安装过程」），演示到这几步时自动放大。
// 点窗口放大 / 缩小；放大时右边的看板先收起来，主画面要看的东西挪到右边空出来的地方，主画面的标签落进窗口的先藏起来
const pipEl = document.createElement("div");
pipEl.className = "hm-pip";
pipEl.hidden = true;
pipEl.innerHTML = `<header><b data-pip-title></b><span><button type="button" data-pip="size">放大</button><button type="button" data-pip="close" aria-label="关闭特写">×</button></span></header><footer><button type="button" data-pip="play">▶ 看安装过程</button></footer>`;
document.body.appendChild(pipEl);
const CU = heatMeterCloseup({ host: pipEl, tw, environment: X.scene.environment, envIntensity: X.scene.environmentIntensity, pipeColor: SUP });
const CT = tempCloseup({ host: pipEl, tw, environment: X.scene.environment, envIntensity: X.scene.environmentIntensity, pipeColor: SUP });
const PIP_KIND = {
  hm: { cu: CU, title: "特写 · 外夹式热量表怎么装（单独拿一根冷冻水管举例）", seg: () => SEG_HM },
  temp: { cu: CT, title: "特写 · 贴片温度怎么装（单独拿一根冷冻水管举例）", seg: () => SEG_TEMP },
};
PIP.which = "hm";
const pipCU = () => PIP_KIND[PIP.which].cu;
let pipFolded = false; // 放大时底部面板是特写窗收起来的（缩小、关掉时再展开）
function pipShow(big = PIP.big, which = PIP.which) {
  if (which !== PIP.which) pipCU().hideAll();
  PIP.which = which;
  pipEl.querySelector("[data-pip-title]").textContent = PIP_KIND[which].title;
  PIP.on = true;
  PIP.big = big;
  const folded = document.querySelector("[data-panel]").hasAttribute("data-folded");
  if (big && !folded) (pipFolded = true), foldPanel(true);
  if (!big && pipFolded && !DEMO.on) (pipFolded = false), foldPanel(false);
  pipEl.hidden = false;
  pipEl.classList.toggle("big", big);
  document.body.classList.toggle("pip-big", big);
  pipEl.querySelector('[data-pip="size"]').textContent = big ? "缩小" : "放大";
}
function pipHide() {
  if (pipFolded && !DEMO.on && !demoFolded) foldPanel(false);
  pipFolded = false;
  PIP.on = PIP.big = false;
  pipEl.hidden = true;
  pipEl.classList.remove("big");
  document.body.classList.remove("pip-big");
}
pipEl.addEventListener("click", (e) => {
  const b = e.target.closest("[data-pip]")?.dataset.pip;
  if (b === "close") return DEMO.on || pendingCleanup ? closeDemo() : pipHide();
  if (b === "play") return endDemo(), playDemo(PIP_KIND[PIP.which].seg());
  pipShow(!PIP.big);
});
// 点别的快速定位：先把特写收起来（热量表、贴片温度那两个按钮自己会再打开）
LOCATE.addEventListener("click", (e) => e.target.closest("button") && pipHide(), true);
X.onRender((renderer) => {
  if (!PIP.on) return;
  const r = pipEl.getBoundingClientRect();
  if (r.width < 10) return;
  const cu = pipCU();
  const Hc = renderer.domElement.clientHeight;
  renderer.setScissorTest(true);
  renderer.setScissor(r.left, Hc - r.bottom, r.width, r.height);
  renderer.setViewport(r.left, Hc - r.bottom, r.width, r.height);
  cu.cam.aspect = r.width / r.height;
  cu.cam.updateProjectionMatrix();
  const auto = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  renderer.render(cu.scene, cu.cam);
  renderer.shadowMap.autoUpdate = auto;
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, renderer.domElement.clientWidth, Hc);
  cu.placeLabels(r, document.querySelector("[data-labels]")?.getAttribute("aria-pressed") !== "false");
});
const tmpP = new THREE.Vector3();
onFrame(() => {
  // 方案 1 没有热量表：热量表的特写收起（演示里不管）
  if (PIP.on && PIP.which === "hm" && X.state.mode !== 2 && !DEMO.on) pipHide();
  pipEl.classList.toggle("demo", DEMO.on);
  if (!PIP.on) return;
  const r = pipEl.getBoundingClientRect();
  world.traverse((o) => {
    if (!o.isCSS2DObject || !o.visible) return;
    o.getWorldPosition(tmpP).project(X.camera);
    const sx = ((tmpP.x + 1) / 2) * innerWidth, sy = ((1 - tmpP.y) / 2) * innerHeight;
    if (tmpP.z < 1 && sx > r.left - 60 && sx < r.right + 60 && sy > r.top - 14 && sy < r.bottom + 14) (o.visible = false), (o.element.style.opacity = 0);
  });
});
const tSpotAt = (i) => [XS_T + 0.14, HY - 0.24, Z[PIPE_T[i][0]] + 0.24]; // 贴片那一处的说明框（管子前下方）
// 贴片特写：冷冻水供水在最里面，从前下方、穿过两根管子之间的缝看；冷冻水回水在最外面，从前面略低看
// 方案 2 外夹式热量表的四步（放在屋面装完以后、回诊断箱插电之前）。
// 选位置、装探头这两步的细节在左边的特写窗口里（单独一根冷冻水管当个例，自动放大）；主画面是机房里同一件事（工程师在真管子上装）
function hmSteps(nh) {
  const headAt = [HM_HEAD[0] + 0.34, HM_HEAD[1] + 0.22, HM_HEAD[2] + 0.12];
  return [
    step({ dur: CU_SEL.dur, text: `${nh} 外夹式热量表 · 选位置（看左边特写）：避开弯头、阀门，前 10D、后 5D，探头装管子侧面`, sub: CU_SEL.sub,
      enter: () => {
        xrayTower = -1;
        beginSite("hm");
        HM.screen(["", ""]);
        pipShow(true, "hm");
        CU.seqSelect();
        engAt([-7.9, 0, -0.45], [-6, -0.45]);
        engGo([[-6.6, 0, -0.45]], 0.7, () => (EG.face = yawTo(EG.pos.x, EG.pos.z, [-6.6, 0.55])));
        heatMeterView();
      },
      at: [
        [6.0, () => tw(0, 1.2, (u) => HM.dims[0](u))],
        [7.3, () => tw(0, 1.0, (u) => HM.dims[1](u))],
        [8.5, () => HM.dims[2](1)],
      ] }),
    step({ dur: 8, text: `${nh} 外夹式热量表 · 表头挂墙，输入管道参数，表头算出两只探头的间距`,
      sub: [[0, "到后墙"], [1.8, "表头挂墙"], [3.2, "输入外径、壁厚、材质"], [5.4, "算出间距 250 mm"]],
      enter: () => {
        pipHide();
        HM.dims.forEach((d) => d(0));
        arrive([-4.2, 0, -2.45], [-4.2, -3.0], { from: [-5.6, 0, -1.4] });
        hmHeadView();
      },
      at: [
        [1.8, () => flyIn([HM.head], { dur: 0.9 })],
        [3.2, () => (HM.screen(["DN200  OD 219", "壁厚 6  钢管"]), note("输入管道外径、壁厚、材质、介质", headAt, 2.0))],
        [5.4, () => (HM.screen(["V 法  探头间距", "250 mm"]), note("表头算出两只探头的间距：250 mm", headAt, 2.4))],
      ] }),
    step({ dur: CU_INS.dur, text: `${nh} 外夹式热量表 · 装探头（看左边特写）：拆一小段铝皮 → 剥保温棉 → 打磨 → 画线 → 涂耦合剂 → 塞入探头（7 天检测期间开口不包回）`, sub: CU_INS.sub,
      enter: () => {
        pipShow(true, "hm");
        CU.seqInstall();
        arrive([-5.98, 0, -0.1], [-5.98, 0.55], { ladder: 1.3 });
        hmProbeView();
      },
      // 机房里的真管子跟着特写同一套时间装
      at: [
        [3.2, () => play("hm", "pclean", 0, { each: 0.7, gap: 0.7 })],
        [4.8, () => (HM_MARK.visible = true)],
        [6.0, () => play("hm", "ppaste", 0, { each: 0.5, gap: 0.3 })],
        [7.0, () => flyIn([HM.items[1], HM.items[2]], { gap: 0.45, dur: 0.9 })],
        [7.9, () => (HM_MARK.visible = false)],
        [8.6, () => play("hm", "pcable", 0, { gap: 0.25 })],
        [11.4, () => HM.screen(["信号强度  92%", "信号质量  Q 86"])],
      ],
      exit: () => (HM_MARK.visible = false) }),
    step({ dur: 12, text: `${nh} 外夹式热量表 · 贴供 / 回水温度（和贴片温度一样：贴好马上包回保温），表头出冷量`,
      sub: [[0, "供水温度"], [1.3, "擦净 · 导热膏"], [2.2, "贴温度 · 包回保温"], [4.0, "回水温度（同样）"], [8.5, "接线"], [10.0, "自检：出冷量"]],
      enter: () => {
        pipHide();
        arrive([-5.2, 0, -0.1], [-5.2, 0.55], { ladder: 1.3 });
        lookFrom([-4.4, 2.42, -0.95], [-5.2, 2.88, 0.4]);
      },
      at: [
        [1.3, () => (play("hm", "tclean", 0, { only: [0], each: 0.5 }), play("hm", "tpaste", 0.4, { only: [0], each: 0.4 }))],
        [2.2, () => flyIn([HM.items[3]], { dur: 0.7 })],
        [4.0, () => (arrive([-5.15, 0, 2.45], [-5.4, 1.99], { ladder: 1.3 }), hmTempView())],
        [5.8, () => (play("hm", "tclean", 0, { only: [1], each: 0.5 }), play("hm", "tpaste", 0.4, { only: [1], each: 0.4 }))],
        [6.7, () => flyIn([HM.items[4]], { dur: 0.7 })],
        [8.5, () => (play("hm", "tcable", 0, { gap: 0.25 }), heatMeterView())],
        [10.0, () => (selfTest("hm"), HM.screen(["Q  840.0 kW", "F  226.0 m3/h"]), hmHeadView(), note("冷量 840 kW = 226 m³/h × 3.2 ℃ → LoRa 发给诊断箱", headAt, 2.0))],
      ] }),
  ];
}
// 检测结束 · 拆热量表（左边特写同步）：取下探头 → 擦掉耦合剂 → 收好的保温棉、铝皮装回 → 接缝贴铝箔胶带；供 / 回水温度、表头接着拆
function hmRemoveStep() {
  return step({ dur: CU_REM.dur + 1.6, text: "检测结束 · 拆外夹式热量表（看左边特写）：取下探头、擦掉耦合剂，再把保温棉、铝皮装回去，接缝贴铝箔胶带", sub: [...CU_REM.sub.slice(0, -1), [7.2, "供 / 回水温度、表头同样拆"], [9.6, "保温恢复原样"]],
    enter: () => {
      INST.pow.hm = false;
      pipShow(true, "hm");
      CU.seqRemove();
      arrive([-5.98, 0, -0.1], [-5.98, 0.55], { ladder: 1.3 });
      hmProbeView();
    },
    // 机房里的真管子跟着特写同一套时间拆
    at: [
      [1.0, () => (play("hm", "pcable", 0, { rev: true, gap: 0.1 }), flyOut([HM.items[1], HM.items[2]], { delay: 0.2, dur: 0.9, lift: 0.3 }))],
      [2.5, () => (play("hm", "ppaste", 0, { rev: true, each: 0.5, gap: 0.5 }), play("hm", "pclean", 1.2, { rev: true }))],
      [7.2, () => {
        heatMeterView();
        play("hm", "tcable", 0, { rev: true, gap: 0.1 });
        flyOut([HM.items[3], HM.items[4]], { delay: 0.3, dur: 1.2, to: boxMouth, lift: 1.0 });
        play("hm", "tpaste", 0.5, { rev: true }), play("hm", "tclean", 0.8, { rev: true });
      }],
      [8.2, () => flyOut([HM.head], { dur: 1.3, to: boxMouth, lift: 1.2 })],
      [10.0, () => (endSite("hm"), kitTick(9))],
    ] });
}
// 检测结束 · 拆贴片温度（左边特写同步）：打开保温 → 取下测温片、节点 → 擦掉导热膏 → 保温包回去、贴胶带；机房里 4 支一起拆
function tempRemoveStep() {
  return step({ dur: CT_REM.dur, text: "检测结束 · 拆贴片温度（看左边特写）：把保温再打开，取下测温片、擦掉导热膏，保温包回去、接缝贴铝箔胶带", sub: CT_REM.sub,
    enter: () => {
      INST.pow.temp = false;
      pipShow(true, "temp");
      CT.seqRemove();
      arrive([-4.6, 0, 1.63], [-4.05, 1.63], { ladder: 1.0 });
      pipeTempView();
    },
    at: [
      [3.2, () => play("temp", "cable", 0, { rev: true, gap: 0.1 })],
      [3.4, () => play("temp", "strap", 0, { rev: true, gap: 0.15, each: 0.6 })],
      [4.2, () => flyOut(TEMP_NODES, { gap: 0.15, dur: 1.2, to: boxMouth, lift: 1.0 })],
      [5.0, () => (play("temp", "paste", 0, { rev: true, gap: 0.1 }), play("temp", "clean", 0.6, { rev: true, gap: 0.1 }))],
      [7.0, () => (endSite("temp"), kitTick(6))],
    ] });
}
// 单独一段：贴片温度怎么装（只看特写：装好包回保温 → 检测 7 天 → 测完打开、取下、恢复保温）
const SEG_TEMP = [
  step({ dur: CT_INS.dur, text: "贴片温度 · 装（左边特写：单独拿一根冷冻水管举例）：拆开一小段保温，贴好测温片马上包回去", sub: CT_INS.sub,
    enter: () => (pipShow(true, "temp"), CT.seqInstall(), pipeTempView()) }),
  step({ dur: CT_WAIT.dur, text: "检测 7 天：保温包着，测温片在里面一直测，线从接缝引出接到无线节点", sub: CT_WAIT.sub,
    enter: () => (pipShow(true, "temp"), CT.seqWait()) }),
  step({ dur: CT_REM.dur, text: "检测结束：把保温再打开，取下测温片、擦掉导热膏，保温包回去、贴铝箔胶带", sub: CT_REM.sub,
    enter: () => (pipShow(true, "temp"), CT.seqRemove()) }),
];
SEG_TEMP.quiet = false;
SEG_TEMP.keep = true;
SEG_TEMP.done = "演示结束：贴片温度贴在管子侧面，贴好马上包回保温；测完再打开取下，保温恢复原样，不开孔、不停水。";
SEG_TEMP.setup = () => (clearTweens(), CT.reset("orig"));
SEG_TEMP.cleanup = () => (CT.reset("done"), pipHide());
// 单独一段：外夹式热量表怎么装（只看特写，四步：选位置 → 装探头 → 检测 7 天 → 拆下、恢复保温）。主画面切到方案 2、对着机房里那套
const SEG_HM = [
  step({ dur: CU_SEL.dur, text: "外夹式热量表 · 选位置（左边特写：单独拿一根冷冻水管举例）：避开弯头、阀门，前 10D、后 5D（D 是管道直径），探头装管子侧面", sub: CU_SEL.sub,
    enter: () => (pipShow(true, "hm"), CU.seqSelect(), heatMeterView(), showHmDims(CU_SEL.dur)) }),
  step({ dur: CU_INS.dur, text: "外夹式热量表 · 装探头：拆一小段铝皮 → 剥保温棉 → 打磨 → 画线 → 涂耦合剂 → 塞入探头（临时检测，开口先不包回）", sub: CU_INS.sub,
    enter: () => (pipShow(true, "hm"), CU.seqInstall(), hmProbeView()) }),
  step({ dur: CU_WAIT.dur, text: "检测 7 天：开口一直敞着，探头夹着测；拆下的保温收好放一边", sub: CU_WAIT.sub,
    enter: () => (pipShow(true, "hm"), CU.seqWait()) }),
  step({ dur: CU_REM.dur, text: "检测结束：取下探头、擦掉耦合剂，再把保温棉、铝皮装回去，接缝贴铝箔胶带", sub: CU_REM.sub,
    enter: () => (pipShow(true, "hm"), CU.seqRemove()) }),
];
SEG_HM.quiet = false;
SEG_HM.keep = true;
SEG_HM.done = "演示结束：探头选在直管段（前 10D、后 5D）、管子侧面；7 天检测期间开口不包回，测完拆下探头再把保温装回。";
SEG_HM.setup = () => (X.state.mode !== 2 && window.__scene.setMode(2), clearTweens(), CU.reset("orig"));
SEG_HM.cleanup = () => (CU.reset("done"), pipHide());
function makeTour(mode) {
  const m2 = mode === 2;
  let n = 0;
  const N = () => "①②③④⑤⑥⑦⑧⑨⑩⑪⑫"[n++];
  const rows = KIT_ROWS(m2);
  const steps = [
    // ---------- 进场前 ----------
    step({ dur: 7, text: "客户现有的水系统：冷机、水泵、冷却塔照常运行；只有原有电表和传统压力表，数据进不了系统",
      sub: [[0, "整栋楼"], [2.4, "制冷机房"], [4.6, "传统压力表"]],
      enter: () => (homeView(), boardTab("result")),
      at: [[2.4, () => wideB1()], [4.6, () => X.focusOn(VIEW_CHW)], [5.7, () => note("传统压力表：只能人到现场看表", gaugeAt(), 1.6)]] }),
    step({ dur: 11, text: "工程师拉着便携式能效诊断箱进机房：这次要装的设备都在箱子里",
      sub: [[0, "进机房"], [8.6, "放好箱子"]],
      enter: () => {
        setSite("box", true);
        engAt(E0, [-20, 4.25]);
        BOX_P.set(E0[0] + 0.85, 0, E0[2]);
        EG.tow = true;
        EG.tilt = 0.35;
        EG.byaw = null;
        engGo(WALK_IN, 2.3, () => {
          EG.tow = false;
          boxSettle(0, 0.9);
          engGo([[-16.95, 0, -2.2]], 1.0, () => (EG.face = yawTo(EG.pos.x, EG.pos.z, [-17.6, -2.5])));
        });
        follow();
      },
      at: [[8.6, () => (stopFollow(), boxView())]] }),
    step({ dur: 8, text: "开箱清点：取出这次要装的飞奕产品和配套传感器",
      sub: [[0, "打开箱子"], [1.2, "一样样取出来"], [6.6, "清点完"]],
      enter: () => {
        FL.flush();
        boxHome();
        arrive([-16.95, 0, -2.2], [-17.6, -2.5], { walk: 0 });
        openCab(DIAG_CAB);
        lookFrom([-18.4, 2.55, 1.1], [-17.15, 0.95, -2.35]);
        kitShow("装箱清单", rows);
      },
      at: [[1.2, () => {
        const objs = [P1().wg, P1().eg, P1().bg, C3().items[0], ofPhase("pwr", "ct")[0].g, GAUGES[1].neu, TEMP_NODES[0], TOWERS[0].mount, TH4G.d, ...(m2 ? [HM.head] : [])];
        objs.forEach((o, i) => FL.add({ obj: o, matrix: o === GAUGES[1].neu ? seatM(GAUGES[1], 0, 1) : undefined, from: boxMouth(), to: hand(), delay: i * 0.5, dur: 0.95, shrink: true, endScale: 0.6, lift: 0.45, done: () => kitTick(i) }));
      }]],
      exit: () => (KIT_UI.hidden = true) }),

    // ---------- 一处处装 ----------
    step({ dur: 9, text: `${N()} 冷机控制柜：W01G 接主控板 485 口，只读运行数据、不改控制（2# 冷机同样装）`,
      sub: [[0, "开柜门"], [1.2, "装导轨"], [2.0, "W01G 上轨"], [3.1, "接 485 线"], [4.4, "装 4G 天线"], [6.0, "自检"]],
      enter: () => {
        shut(DIAG_CAB);
        beginSite("ctl");
        demoOpen(P1().cc);
        arrive([-7.8, 0, 0.35], [-8.4, -0.65]);
      },
      at: [
        [1.2, () => play("ctl", "rail")],
        [2.0, () => (flyIn([P1().wg]), land(P2().wg))],
        [3.1, () => play("ctl", "w485")],
        [4.4, () => (play("ctl", "ant"), play("ctl", "antw", 0.5))],
        [6.0, () => selfTest("ctl")],
      ] }),
    step({ dur: 11.4, text: `${N()} 冷机配电柜：E90A 接柜里原有的保险取三相电压，E90B 用开口互感器测电流，算出主机用电`,
      sub: [[0, "开柜门"], [1.2, "装导轨"], [2.0, "E90A + E90B 上轨"], [3.2, "卡互感器 × 3"], [4.5, "电流线"], [5.5, "接原有保险取电压"], [7.0, "24V + 电压信号"], [8.2, "4G 天线"], [9.6, "自检"]],
      enter: () => {
        shut(P1().cc);
        beginSite("pwr");
        demoOpen(P1().pc);
        arrive([-7.75, 0, -0.35], [-8.4, -1.7]);
      },
      at: [
        [1.2, () => play("pwr", "rail")],
        [2.0, () => (flyIn([P1().eg, P1().bg], { gap: 0.35 }), land(P2().eg), land(P2().bg))],
        [3.0, () => cabLook(P1().pc, P1().pw.labelAt.ct, 0.8)],
        [3.2, () => play("pwr", "ct", 0.2, { gap: 0.3 })],
        [4.5, () => (play("pwr", "ctw"), play("pwr", "ctp", 0.4))],
        [5.3, () => cabLook(P1().pc, P1().pw.labelAt.taps, 0.8)],
        [5.6, () => (play("pwr", "vin", 0, { gap: 0.15 }), note("保险是柜里原有的：从下口接线到 E90A", cabPt(P1().pc, [P1().pw.labelAt.taps[0] + 0.13, P1().pw.labelAt.taps[1] - 0.05, P1().pw.labelAt.taps[2]]), 2.0))],
        [7.0, () => (P1().pc.reveal(), play("pwr", "link", 0, { gap: 0.06 }))],
        [8.2, () => (play("pwr", "ant"), play("pwr", "antw", 0.5))],
        [9.6, () => selfTest("pwr")],
      ] }),
    step({ dur: CT_INS.dur, text: `${N()} 总管 4 支贴片温度（看左边特写）：冷冻水管拆开一小段保温，贴好测温片马上包回去；冷却水管不保温直接贴`, sub: CT_INS.sub,
      enter: () => {
        shut(P1().pc);
        beginSite("temp");
        pipShow(true, "temp");
        CT.seqInstall();
        arrive([-4.6, 0, 1.63], [-4.05, 1.63], { ladder: 1.0 });
        pipeTempView();
      },
      // 机房里的 4 根总管跟着特写一根根装（大场景里管道按颜色示意，保温的拆包在特写里看）
      at: [
        ...[0, 3, 1, 2].flatMap((i, j) => {
          const t = 5.4 + j * 2.2;
          return [
            [t, () => (play("temp", "clean", 0, { only: [i], each: 0.4 }), play("temp", "paste", 0.4, { only: [i], each: 0.3 }))],
            [t + 0.7, () => play("temp", "strap", 0, { only: [i], each: 0.6 })],
            [t + 1.2, () => flyIn([TEMP_NODES[i]], { dur: 0.6 })],
            [t + 1.7, () => (play("temp", "cable", 0, { only: [i] }), selfTest("temp", `temp${i}`))],
          ];
        }),
        [9.8, () => note("冷却水管一般不保温：擦净直接贴", tSpotAt(1), 2.4)],
      ] }),
    step({ dur: 13, text: `${N()} 冷冻泵：传统压力表换成无线压力传感器，水泵不停（3 台泵进、出口共 6 只）`,
      sub: [[0, "到 1# 泵"], [1.3, "关表阀"], [2.0, "拧下传统表"], [3.3, "换上无线压力"], [4.7, "开表阀"], [5.5, "进水口同样换"], [8.6, "2#、3# 泵"], [12.0, "自检"]],
      enter: () => {
        LADDER.visible = false;
        beginSite("press");
        // 站在 1# 泵出水表的右前方（不站泵座上），镜头从左前方看：表、手、人都在画面里
        arrive([CHWP[0].gx + 0.6, 0, 3.7], [seatAt(DEMO_G)[0], seatAt(DEMO_G)[2]], { from: [CHWP[0].gx + 1.8, 0, 4.3] });
        flyTo([-4.35, 1.2, 3.3], [-0.45, 0.3, 1], 3.4);
      },
      at: [
        [1.0, () => flyTo(seatAt(DEMO_G, 0.16), [-0.6, 0.2, 1], 1.35)],
        [1.3, () => (swapGauge(DEMO_G, 1), note("关表阀：只关这一只表，水泵照常转", seatAt(DEMO_G, 0.02), 2.0))],
        [3.4, () => note("原接口拧上无线压力（同一个 M20×1.5，电池供电）", seatAt(DEMO_G, 0.02), 2.0)],
        // 进水表在泵后面，镜头换到右边看
        [5.3, () => (flyTo(seatAt(GAUGES[0], 0.16), [0.85, 0.35, 0.6], 1.5), (EG.face = yawTo(EG.pos.x, EG.pos.z, [seatAt(GAUGES[0])[0], seatAt(GAUGES[0])[2]])))],
        [5.6, () => swapGauge(GAUGES[0], 1.5)],
        [8.4, () => (lookFrom([-7.9, 2.7, 6.0], [-6.9, 1.5, 2.6]), arrive([CHWP[1].gx + 0.6, 0, 3.7], [CHWP[1].gx, 2.9], { from: [CHWP[0].gx - 0.4, 0, 4.3] }))],
        [9.6, () => GAUGES.slice(2).forEach((G, i) => later(i * 0.45, () => swapGauge(G, 2.4)))],
      ] }),
    step({ dur: 10.5, text: `${N()} 配电室 3# 柜（冷冻泵）· 原本就有电表：直接装 FQ31，485 读原有电表`,
      sub: [[0, "开柜门"], [1.2, "导轨 + 24V 电源"], [2.1, "FQ31 上轨"], [3.1, "接电源"], [4.2, "485 串 3 块原有电表"], [6.0, "4G 天线"], [7.6, "自检：读表 → 上云"]],
      enter: () => {
        beginSite("m3");
        demoOpen(C3());
        arrive([-18.6, 0, DUTY_AT[3]], [-19.6, DUTY_AT[3]]);
      },
      at: [
        [1.2, () => play("m3", "rail")],
        [2.1, () => flyIn(C3().items)],
        [3.1, () => play("m3", "pwr")],
        [4.0, () => cabLook(C3(), [0.06, 1.42, -0.2], 1.3)],
        [4.2, () => play("m3", "w485")],
        [6.0, () => (C3().reveal(), play("m3", "ant"), play("m3", "antw", 0.5))],
        [7.6, () => selfTest("m3")],
      ] }),
    step({ dur: 15.5, text: `${N()} 配电室 5# 柜（冷却泵）· 原来没有电表：装 E90A + E90B，开口互感器测每台泵的电流`,
      sub: [[0, "开柜门"], [1.2, "装导轨"], [2.0, "E90A + 3 台 E90B"], [3.8, "互感器 × 9"], [6.0, "电流线 → E90B"], [7.8, "电压取样"], [10.0, "电压信号 + 24V"], [11.6, "4G 天线 × 3"], [13.2, "自检"]],
      enter: () => {
        shut(C3());
        beginSite("m5");
        demoOpen(C5());
        arrive([-18.6, 0, DUTY_AT[5]], [-19.6, DUTY_AT[5]]);
      },
      at: [
        [1.2, () => play("m5", "rail")],
        [2.0, () => flyIn(C5().items, { gap: 0.3 })],
        [3.6, () => cabLook(C5(), [-0.12, 0.55, -0.2], 1.05)],
        [3.8, () => (play("m5", "ct", 0, { gap: 0.2, each: 0.6 }), note("每根相线卡一只：不断线、不停泵", cabPt(C5(), [-0.12, 0.32, 0.06]), 2.6))],
        [6.0, () => play("m5", "ctw", 0, { gap: 0.06 })],
        [6.9, () => (cabLook(C5(), [-0.12, 1.3, -0.2], 1.1), play("m5", "ctp", 0, { gap: 0.06 }))],
        [7.8, () => (cabLook(C5(), [0.2, 1.48, -0.2], 1.05), play("m5", "fuse"))],
        [8.3, () => play("m5", "tap", 0, { gap: 0.15 })],
        [9.3, () => play("m5", "vin")],
        [10.0, () => (cabLook(C5(), [-0.05, 1.38, -0.2], 1.25), play("m5", "link", 0, { gap: 0.05 }))],
        [11.6, () => (C5().reveal(), play("m5", "ant", 0, { gap: 0.25 }), play("m5", "antw", 0.6, { gap: 0.25 }))],
        [13.2, () => selfTest("m5")],
      ] }),
    step({ dur: 10, text: `${N()} 屋面冷却塔电表箱 · 原有电表：装 FQ31 读表，4 支塔水温也接进这台`,
      sub: [[0, "开箱门"], [1.2, "导轨 + 电源"], [2.0, "FQ31 上轨"], [3.0, "接电源"], [3.8, "485 → 原有电表"], [4.9, "端子排（塔水温）"], [5.8, "4G 天线"], [7.4, "自检"]],
      enter: () => {
        shut(C5());
        beginSite("roofbox");
        demoOpen(ROOF_BOX);
        arrive([-16.3, ROOF, -1.95], [-15.4, -2.4]);
      },
      at: [
        [1.2, () => play("roofbox", "rail")],
        [2.0, () => flyIn(ROOF_BOX.items)],
        [3.0, () => play("roofbox", "pwr")],
        [3.8, () => play("roofbox", "w485")],
        [4.9, () => play("roofbox", "probe")],
        [5.8, () => (play("roofbox", "ant"), play("roofbox", "antw", 0.5))],
        [7.4, () => selfTest("roofbox")],
      ] }),
    step({ dur: 6.5, text: `${N()} 屋面 4G 温湿度：测室外温湿度，算出湿球温度，用来看冷却塔散热`,
      sub: [[0, "立杆"], [2.4, "装 4G 温湿度"], [3.8, "4G 上云"]],
      enter: () => {
        shut(ROOF_BOX);
        beginSite("th4g");
        arrive([-2.9, ROOF, 1.1], [-3.4, 1.6], { from: [-2.7, ROOF, -0.2] });
        flyTo([-3.4, ROOF + 1.0, 1.6], [1, 0.45, 0.8], 3.6);
      },
      at: [
        [1.0, () => play("th4g", "pole", 0, { each: 1.1 })],
        [2.4, () => flyIn([TH4G.d], { dur: 0.9, lift: 0.3 })],
        [3.8, () => selfTest("th4g")],
      ] }),
    step({ dur: 11, text: `${N()} 冷却塔集水盘：投入式温度探头放进水里（4 台塔各一支），电缆走到电表箱`,
      sub: [[0, "塔体透视"], [1.4, "探头放进集水盘"], [3.4, "4 台塔各一支"], [5.0, "电缆 → 电表箱"], [8.6, "自检"]],
      enter: () => {
        beginSite("basin");
        xrayTower = 0;
        arrive([TOWERS[0].tx + 1.15, ROOF, 0.2], [TOWERS[0].tx, 0.2]);
        flyTo(TOWERS[0].probeAt, [-0.45, 0.8, 1.0], 2.8);
      },
      at: [
        [1.4, () => play("basin", "mount", 0, { only: [0], each: 1.6 })],
        [3.4, () => play("basin", "mount", 0, { only: [1, 2, 3], gap: 0.35, each: 1.2 })],
        [3.6, () => ((xrayTower = -1), (XRAY_ALL = true), roofWide())],
        [7.6, () => (XRAY_ALL = false)],
        [5.0, () => (play("basin", "cable", 0, { gap: 0.2 }), play("basin", "probew", 1.6, { gap: 0.1 }))],
        [8.6, () => selfTest("basin")],
      ] }),
    // 方案 2 多出来的外夹式热量表放在最后装（11-04 用户：方案 2 放到最底下）
    ...(m2 ? hmSteps(N()) : []),
    // ---------- 通电、采集、出结果 ----------
    step({ dur: 7.5, text: "回到诊断箱：电源线插上现场插座，箱子通电",
      sub: [[0, "回到箱子"], [1.2, "插头接箱子"], [1.9, "拉电源线"], [4.4, "插上插座"], [5.2, "箱子通电"]],
      enter: () => {
        xrayTower = -1;
        beginSite("power");
        openCab(DIAG_CAB);
        arrive([-16.75, 0, -2.75], [-17.15, -3.0], { from: [-16.6, 0, -1.3] });
        boxWide();
      },
      at: [
        [1.2, () => play("power", "plug", 0, { only: [0], each: 0.6 })],
        [1.9, () => play("power", "cord")],
        [4.4, () => play("power", "plug", 0, { only: [1], each: 0.6 })],
        [5.2, () => (selfTest("power"), note("现场 220 V → 箱里 24V 电源，各模块亮灯", boxMouth().map((v, i) => v + [0.05, 0.45, 0][i]), 2.2))],
      ] }),
    step({ dur: 11, text: "开始采集：各处无线数据进箱，FQ11 汇总后 4G 上云；连续采 7 天（快进）",
      sub: [[0, "无线数据进箱"], [3.4, "4G 上云"], [6.0, "采 7 天"]],
      enter: () => {
        INST.phase = "collect";
        INST.day = 0;
        INST.burst = true;
        EG.work = 0;
        lookFrom([-18.9, 3.5, 3.0], [-15.6, 1.1, -1.6]); // 从配电室这边往东看：箱子在左边，各处的无线数据从右边飞进来
      },
      at: [[3.4, () => ((INST.burst = false), wideB1())], [6.0, () => ((ENG.g.visible = false), shut(DIAG_CAB), homeView())]],
      exit: () => (INST.burst = false),
      tick: () => (INST.day = DEMO.t < 6 ? 0 : Math.min(7, 1 + Math.floor(((DEMO.t - 6) / 4.4) * 7))) }),
    step({ dur: 8, text: m2 ? "出结果：冷量用热量表实测（±5%）· 机房能效 2.86 · 节能空间约 43%（看右上角）" : "出结果：冷量按主机数据估算（±15%）· 机房能效约 2.86 · 节能空间约 43%（看右上角）",
      sub: [[0, "机房能效"], [1.8, "节能空间"], [3.4, "年省电费 · 减碳"]],
      enter: () => ((INST.phase = "done"), (INST.day = 7), boardTab("result")),
      at: [[0.3, () => boardHi([EB.eer.closest(".eb-hero")])], [1.8, () => boardHi([EB.k1.closest(".eb-kpi")])], [3.4, () => boardHi([EB.k2.closest(".eb-kpi"), EB.k3.closest(".eb-kpi")])], [6.0, () => boardHi([])]],
      exit: () => boardHi([]) }),
    // ---------- 拆走 ----------
    step({ dur: 11, text: "检测完成，开始拆：屋面的探头、温湿度计、FQ31 先拆下来收好",
      sub: [[0, "停止采集"], [1.0, "收集水盘探头"], [3.6, "收温湿度计"], [5.4, "电表箱拆 FQ31"], [9.6, "屋面恢复原样"]],
      enter: () => {
        for (const k of ["basin", "th4g", "roofbox"]) INST.pow[k] = false;
        arrive([-16.3, ROOF, -1.95], [-15.4, -2.4], { walk: 0 });
        roofWide();
        kitShow("装回箱子", rows);
      },
      at: [
        [0.6, () => (XRAY_ALL = true)],
        [1.0, () => (play("basin", "probew", 0, { rev: true, gap: 0.05 }), play("basin", "cable", 0.3, { rev: true, gap: 0.15 }), play("basin", "mount", 1.2, { rev: true, gap: 0.2, each: 0.9 }))],
        [3.6, () => (flyOut([TH4G.d], { dur: 1.4, lift: 1.2 }), play("th4g", "pole", 0.9, { rev: true, each: 0.9 }))],
        [4.4, () => (endSite("basin"), kitTick(7), (XRAY_ALL = false))],
        [5.4, () => (endSite("th4g"), kitTick(8), demoOpen(ROOF_BOX))],
        [6.0, () => (play("roofbox", "antw", 0, { rev: true }), play("roofbox", "ant", 0.4, { rev: true }), play("roofbox", "probe", 0.6, { rev: true }), play("roofbox", "w485", 0.7, { rev: true }), play("roofbox", "pwr", 1.0, { rev: true }))],
        [7.6, () => flyOut(ROOF_BOX.items)],
        [8.6, () => play("roofbox", "rail", 0, { rev: true })],
        [9.6, () => (endSite("roofbox"), shut(ROOF_BOX), roofWide())],
      ] }),
    ...(m2 ? [hmRemoveStep()] : []),
    tempRemoveStep(),
    (() => {
      // 机房：一处处拆，产品飞回箱子（远景）；压力表换回传统表
      const at = [], sub = [];
      let t = 0.8;
      const add = (name, fn, dt = 1.25) => (sub.push([t, name]), at.push([t, fn]), (t += dt));
      add("5# 柜", () => strip("m5", { cabs: [C5()] }));
      add("3# 柜", () => (strip("m3", { cabs: [C3()] }), later(1.8, () => kitTick(3))));
      add("压力表换回", () => {
        INST.pow.press = false;
        GAUGES.forEach((G, i) => later(i * 0.3, () => unswapGauge(G, 2.6)));
        later(3.4, () => (endSite("press"), kitTick(5)));
      }, 1.7);
      add("冷机配电柜", () => (strip("pwr", { cabs: [P1().pc, P2().pc] }), later(1.8, () => kitTick(1, 2, 4))));
      add("冷机控制柜", () => (strip("ctl", { cabs: [P1().cc, P2().cc] }), later(1.8, () => kitTick(0))));
      sub.push([t + 1.2, "全部收回"]);
      return step({ dur: t + 2.6, text: "机房里的其余设备逐个拆下、装回箱子，传统压力表装回原位", sub, at,
        enter: () => {
          pipHide(); // 上一步（方案 2 拆热量表）的特写收起来
          for (const k of ["ctl", "pwr", "press", "m3", "m5", "hm"]) INST.pow[k] = false;
          arrive([-16.95, 0, -2.2], [-17.6, -2.5], { walk: 0 });
          openCab(DIAG_CAB);
          wideB1();
        } });
    })(),
    step({ dur: 12, text: "拔掉电源、合上箱子，拉着箱子离场：不停机、不切管、不改原有控制，现场恢复原样",
      sub: [[0, "拔电源"], [3.8, "合上箱子"], [4.6, "拉箱离场"]],
      enter: () => {
        KIT_UI.hidden = true;
        INST.pow.power = false;
        arrive([-16.75, 0, -2.75], [-17.15, -3.0], { walk: 0 });
        boxWide();
      },
      at: [
        [0.6, () => play("power", "plug", 0, { only: [1], rev: true, each: 0.5 })],
        [1.2, () => play("power", "cord", 0, { rev: true })],
        [3.2, () => play("power", "plug", 0, { only: [0], rev: true, each: 0.4 })],
        [3.8, () => (endSite("power"), X.toggle(DIAG_CAB, false))],
        [4.6, () => {
          EG.work = 0;
          engAt([-16.95, 0, -1.9], [-16.6, 4.25]);
          BOX_P.set(DIAG_AT[0], 0, DIAG_AT[2]);
          EG.tow = true;
          EG.tilt = 0;
          EG.byaw = 0;
          engGo([[-16.6, 0, -1.2], [-16.6, 0, 4.25], [-8.0, 0, 4.25]], 2.2);
          follow();
        }],
        [9.8, () => stopFollow()],
        [11.6, () => ((ENG.g.visible = false), boxHome(), setSite("box", false))],
      ] }),
  ];
  steps.quiet = false;
  steps.keep = true;
  steps.done = m2
    ? "演示结束（方案 2）：比方案 1 多一套外夹式热量表，冷量实测，评估结果能直接用作改造依据。"
    : "演示结束（方案 1）：一只诊断箱上门，不停机装好、采 7 天、出机房能效和节能空间，测完拆走。";
  steps.setup = () => {
    if (X.state.mode !== mode) window.__scene.setMode(mode);
    FL.flush();
    clearTweens();
    Object.assign(INST, { on: true, phase: "idle", day: 0, sites: {}, pow: {}, test: {}, burst: false });
    XRAY_ALL = false;
    for (const k of SITES_ALL) {
      (ITEMS[k]?.() ?? []).forEach((o) => (o.userData.pending = false));
      setSite(k, false);
      prepSite(k, 0);
    }
    GAUGES.forEach((G) => (Object.assign(G, { anim: null, rev: null, onAway: null, onLift: null, tw: false, on: false }), (G.wheel.rotation.z = 0), swapPose(G, 0)));
    FOCUS_CABS.forEach((c) => X.toggle(c, false));
    xrayTower = -1;
    ENG.g.visible = false;
    Object.assign(EG, { work: 0, path: [], arrive: null, upGoal: 0, up: 0 });
    stopFollow();
    HM_MARK.visible = false;
    KIT_UI.hidden = true;
    NOTE.userData.hidden = true;
    CU.reset("orig");
    CT.reset("orig");
    pipHide();
    // 热量表的尺寸线收起
    HM.dims.forEach((d) => d(0));
    hmDimT = 0;
    boxHome();
  };
  steps.cleanup = () => {
    FL.flush();
    clearTweens();
    Object.assign(INST, { on: false, phase: "done", day: 7, sites: {}, pow: {}, test: {}, burst: false });
    XRAY_ALL = false;
    for (const k of SITES_ALL) {
      (ITEMS[k]?.() ?? []).forEach((o) => (o.userData.pending = false));
      prepSite(k, 1);
    }
    ENG.g.visible = false;
    Object.assign(EG, { path: [], arrive: null, work: 0, upGoal: 0, up: 0 });
    stopFollow();
    boxHome();
    GAUGES.forEach((G) => (Object.assign(G, { anim: null, rev: null, onAway: null, onLift: null, tw: false, on: true }), (G.wheel.rotation.z = 0), swapPose(G, 99)));
    xrayTower = -1;
    HM_MARK.visible = false;
    KIT_UI.hidden = true;
    NOTE.userData.hidden = true;
    boardHi([]);
    HM.dims.forEach((d) => d(0));
    HM.screen(["Q  840.0 kW", "F  226.0 m3/h"]);
    CU.reset("done");
    CT.reset("done");
    pipHide();
  };
  return steps;
}
// 「下一步」：这一步剩下的时间一口气算完（动作、零件、飞行、走路都按同一套时间走），直接到下一步
function skipStep() {
  if (!DEMO.on) return;
  const i0 = DEMO.i, dt = 1 / 30;
  for (let k = 0; k < 3000 && DEMO.on && DEMO.i === i0; k++) {
    CLOCK += dt;
    updateTweens(dt);
    updateDemo(dt);
    FL.update(dt);
    updateEngineer(dt, true);
  }
}
demoBar.querySelector('[data-db="next"]').addEventListener("click", skipStep);
demoButton("上门检测 · 方案 1（不停机装、采 7 天、出节能空间）", makeTour(1));
demoButton("上门检测 · 方案 2（多一套外夹式热量表，冷量实测）", makeTour(2));
// 调试用（控制台）：__demo.seek(第几步, 秒) 从头快进到那一刻并暂停；__demo.go() 接着放；__demo.at() 现在在哪
window.__demo = {
  seek(i, t = 0, steps = demoSegment) {
    if (!steps) return "先点一段演示";
    endDemo();
    playDemo(steps);
    const dt = 1 / 30;
    for (let k = 0; k < 30000 && DEMO.on && (DEMO.i < i || (DEMO.i === i && DEMO.t < t)); k++) {
      CLOCK += dt;
      updateTweens(dt);
      updateDemo(dt);
      FL.update(dt);
      updateEngineer(dt, true);
    }
    DEMO.paused = true;
    return this.at();
  },
  go: () => ((DEMO.paused = false), "ok"),
  at: () => ({ i: DEMO.i, t: +DEMO.t.toFixed(2), n: DEMO.steps?.length ?? 0, text: demoBar.querySelector(".db-t").textContent }),
};
demoButton("换无线压力表 → 诊断箱收数 → 4G 上云", SEG_GAUGE);
demoButton("贴片温度怎么装（特写：贴好包回保温，测完再拆）", SEG_TEMP);
demoButton("方案 2 · 外夹式热量表怎么装（特写：前 10D、后 5D）", SEG_HM);

// ---------- 云平台：采集到的数据飞上云，右上角看板出能效、对标、节能空间 ----------
// 楼顶上方一朵「云平台」，本方案用到的每件产品各连一条数据线，光点从发射点飞向平台（产品装上以后才开始飞）。
// W01G 从控制柜顶上的天线发、E90B 从配电柜顶上的天线发（两台冷机各一套，跟着 E90A 出现）；电表、4G 温湿度、热量表从产品本身发；诊断箱从它的 4G 天线发（见下面压力表一节）。
// 光点按镜头远近缩放：近看是小点、不挡柜子，远看也找得到
const CLOUD = new THREE.Vector3(-11, ROOF + 3.6, 0.5);
// 云平台（11-04 用户：改叫「云平台」，画一朵云）：几个白球拼成一朵云，底下压扁一点；数据线都飞到云的中心，名字在云顶上
{
  const cloud = new THREE.Group();
  cloud.position.copy(CLOUD);
  const m = new THREE.MeshStandardMaterial({ color: "#f7f9fb", roughness: 0.92, metalness: 0, emissive: "#dfe7ef", emissiveIntensity: 0.3 });
  for (const [x, y, z, r] of [[0, 0.05, 0, 0.62], [-0.62, -0.08, 0.05, 0.5], [0.66, -0.06, 0, 0.52], [-0.3, 0.36, -0.02, 0.46], [0.32, 0.4, -0.05, 0.5], [-1.12, -0.22, 0.02, 0.34], [1.16, -0.2, 0.02, 0.36], [0, -0.2, 0.32, 0.45], [0.05, -0.18, -0.3, 0.45]]) {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18), m);
    ball.position.set(x, y, z);
    cloud.add(ball);
  }
  cloud.scale.set(1.15, 0.85, 0.9);
  world.add(cloud);
}
label(world, "☁ 云平台", [CLOUD.x, CLOUD.y + 0.92, CLOUD.z], "tag tag-main");
const UPLINKS = [];
// site：演示里这一路的设备装上了、开始采集了才发（没写 site 的，比如冷机电表柜原有的那块表，演示里不发）
const uplink = (name, from, piece_ = null, site = null) => UPLINKS.push({ name, piece: piece_, site, update: link(world, from, CLOUD, { color: BLUE }) });
for (const f of PANEL_FX) uplink("W01G", f.antennaTip, f.wg, "ctl"), uplink("E90A", f.e90Top, f.eg, "pwr");
for (const t of TX) uplink(t.name, t.from, t.piece, t.site);
// 4G 温湿度自己 4G 上云
// （热量表不直接上云：LoRa 发给诊断箱，由诊断箱 4G 上云）
for (const [name, g, site] of [["4G温湿度", X.pieces["4G温湿度"]?.[0], "th4g"]]) if (g) uplink(name, g, g, site);
function updateLinks(dt, st) {
  const wanted = new Set(MODES[st.mode - 1].products);
  for (const L of UPLINKS) {
    let ok = (!L.name || wanted.has(L.name)) && (!L.piece || (L.piece.visible && (L.piece.userData.s ?? 1) > 0.95)) && (!L.when || L.when());
    if (DEMO.on && DEMO.quiet) ok = DEMO.up && L.from === diag.g4; // 演示时只留演示里那一路
    if (INST.on) ok = ok && !!L.site && has(L.site) && pow(L.site) && (INST.phase !== "idle" || testU(L.site, 2.4) !== null);
    L.update(dt, ok, X.camera);
  }
}

// 右上角看板（HTML，跟着方案切换更新；误差带宽窄、标记位置都有过渡动画）
const SCALE_MAX = 6;
const pct = (v) => `${(Math.min(v, SCALE_MAX) / SCALE_MAX) * 100}%`;
const board = document.createElement("aside");
board.className = "eff-board";
// 右上角一块面板分三页：快速定位（点一下飞过去、柜子自动开门）、原理演示（一段段播放）、检测结果（云平台算出来的结果）
board.innerHTML = `
  <div class="eb-tabs" role="tablist"><button type="button" data-tab="loc" aria-selected="true">快速定位</button><button type="button" data-tab="demo" aria-selected="false">原理演示</button><button type="button" data-tab="result" aria-selected="false">检测结果</button></div>
  <div class="eb-pane" data-pane="loc"></div>
  <div class="eb-pane" data-pane="demo" hidden></div>
  <div class="eb-pane" data-pane="result" hidden>
    <div class="eb-status" data-eb="status"></div>
    <div class="eb-body" data-eb="body">
      <div class="eb-hero"><div><span class="eb-cap">机房能效</span><b class="eb-eer" data-eb="eer"></b></div><span class="eb-grade" data-eb="grade"></span></div>
      <div class="eb-scale">
        <div class="eb-zone eb-poor" style="width:${pct(POOR)}"></div>
        <div class="eb-zone eb-mid" style="left:${pct(POOR)};width:calc(${pct(GOOD)} - ${pct(POOR)})"></div>
        <div class="eb-zone eb-good" style="left:${pct(GOOD)};right:0"></div>
        <div class="eb-band" data-eb="band"></div>
        <div class="eb-mark" data-eb="mark"></div>
        <i style="left:${pct(POOR)}">${POOR}</i><i style="left:${pct(GOOD)}">${GOOD} 优秀</i>
      </div>
      <div class="eb-src" data-eb="src"></div>
      <div class="eb-kpis">
        <div class="eb-kpi"><b data-eb="k1"></b><span>节能空间</span></div>
        <div class="eb-kpi"><b data-eb="k2"></b><span>年省电费</span></div>
        <div class="eb-kpi"><b data-eb="k3"></b><span>年减碳</span></div>
      </div>
      <div class="eb-sub"><span>用电构成</span><i data-eb="kw"></i></div>
      <div class="eb-stack" data-eb="stack"></div>
      <div class="eb-legend" data-eb="legend"></div>
      <div class="eb-find" data-eb="find"></div>
      <div class="eb-tags"><span>不停机</span><span>不切管</span><span>采 7 天出结果</span></div>
    </div>
    <div class="eb-note" data-eb="note"></div>
  </div>`;
document.body.appendChild(board);
// 快速定位、演示动画两排按钮从底部面板搬进来
board.querySelector('[data-pane="loc"]').append(LOCATE);
board.querySelector('[data-pane="demo"]').append(DEMO_ROW, DEMO_HINT);
function boardTab(name) {
  board.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === name)));
  board.querySelectorAll("[data-pane]").forEach((p) => (p.hidden = p.dataset.pane !== name));
}
board.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => boardTab(b.dataset.tab)));
const EB = Object.fromEntries([...board.querySelectorAll("[data-eb]")].map((el) => [el.dataset.eb, el]));
const PARTS = [["主机", "chillerKw", "#35b56e"], ["冷冻泵", "chwpKw", "#2f7fe0"], ["冷却泵", "cwpKw", "#1fb5a8"], ["冷却塔", "towerKw", "#7a5af0"]];
// 收益估算（教学示意）：机房按满负荷当量每年运行 2000 小时；电价按 1 元/kWh；电网排放因子按 0.57 kg CO₂/kWh（全国电网平均，取整）
const YEAR_H = 2000, PRICE = 1, CO2 = 0.57;
let boardKey = "", boardDone = true, boardCount = null;
function updateBoard(r, st) {
  if (boardCount) {
    const u = Math.min(1, (performance.now() - boardCount.t0) / 1400);
    boardCount.nums(ease3(u));
    if (u >= 1) boardCount = null;
  }
  const key = `${st.mode}|${INST.on}|${INST.phase}|${INST.day}`;
  if (key === boardKey) return;
  boardKey = key;
  const m2 = st.mode === 2;
  // 上门检测演示里：还没出结果时只显示状态（待检测 / 采集中 第几天）
  const pending = INST.on && INST.phase !== "done";
  EB.body.hidden = pending;
  EB.status.innerHTML = !pending
    ? `<span class="eb-dot ok"></span>检测完成 · 7 天数据`
    : INST.phase === "idle"
      ? `<span class="eb-dot"></span>待检测 · 现场还没装采集设备`
      : `<span class="eb-dot run"></span>${INST.day ? `采集中 · 第 ${INST.day} / 7 天` : "开始采集"}<i style="width:${Math.max(3, (INST.day / 7) * 100)}%"></i>`;
  if (pending) return void ((boardDone = false), (boardCount = null));
  const countUp = INST.on && !boardDone; // 演示里刚出结果：数字从 0 跑上去
  boardDone = true;
  EB.band.style.left = pct(r.lo);
  EB.band.style.width = `calc(${pct(r.hi)} - ${pct(r.lo)})`;
  EB.mark.style.left = pct(r.eer);
  const grade = r.eer < POOR ? ["poor", "▼ 需改进"] : r.eer < GOOD ? ["mid", "● 合格"] : ["good", "▲ 优秀"];
  EB.grade.className = `eb-grade eb-${grade[0]}`;
  EB.grade.textContent = grade[1];
  EB.src.innerHTML = `<span>冷量 <b>${m2 ? "热量表实测" : "主机数据估算"}</b></span><span>误差 <b>±${m2 ? 5 : 15}%</b></span>`;
  EB.kw.textContent = `${fmt(r.plantKw, 0)} kW`;
  EB.stack.innerHTML = PARTS.map(([n, k, c]) => `<i style="flex:${r[k]};background:${c}" title="${n} ${fmt(r[k], 0)} kW · ${fmt((r[k] / r.plantKw) * 100, 0)}%"></i>`).join("");
  EB.legend.innerHTML = PARTS.map(([n, k, c]) => `<span><i style="background:${c}"></i>${n}<b>${fmt((r[k] / r.plantKw) * 100, 0)}%</b></span>`).join("");
  EB.find.innerHTML = `<b>!</b>冷冻水温差只有 ${fmt(DT, 1)} ℃（设计 5 ℃），水泵定频全开`;
  EB.note.textContent = `教学示意 · 收益按每年 ${YEAR_H} h、${PRICE} 元/kWh、${CO2} kg CO₂/kWh 估算`;
  const saveKwh = r.plantKw * YEAR_H * r.saving;
  const nums = (f) => {
    EB.eer.textContent = fmt(r.eer * f, 2);
    EB.k1.innerHTML = `${fmt(r.saving * 100 * f, 0)}<small>%</small>`;
    EB.k2.innerHTML = `${fmt(((saveKwh * PRICE) / 1e4) * f, 1)}<small>万元</small>`;
    EB.k3.innerHTML = `${fmt(((saveKwh * CO2) / 1000) * f, 0)}<small>t</small>`;
  };
  boardCount = countUp ? { t0: performance.now(), nums } : null;
  nums(countUp ? 0 : 1);
}

// ---------- 编号：每个标签前加 #n，方便说「#n 怎么改」 ----------
// 等冷机、水泵、冷却塔的模型都加载完（有些标签是加载后才贴上的），再统一按「楼层从下到上 → 从西到东 → 从后到前」排号，
// 这样每次打开页面编号都一样。点产品卡片弹出的作用说明不编号。
const IDS = [];
window.__ids = IDS;
let numbered = false;
Promise.all([...CHLS, ...PUMPS, ...TOWERS].map((d) => d.ready).filter(Boolean)).then(() => setTimeout(() => {
  const list = [];
  const p = new THREE.Vector3();
  world.traverse((o) => {
    if (!o.isCSS2DObject || o.element.classList.contains("tag-callout")) return;
    o.getWorldPosition(p);
    const y = p.y >= FLOORS[1] - 0.3 ? p.y + LIFT : p.y; // 2F、屋面按去掉两层之前的高度排
    list.push({ o, key: [Math.floor((y + 0.5) / 3.3), Math.round(p.x * 2), Math.round(p.z * 2)], text: o.element.textContent.trim() });
  });
  const order = (a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.key[2] - b.key[2] || a.text.localeCompare(b.text);
  // 和 116 个编号的清单对得上：去掉的东西编号空着不用。#85、#87 原 2F、3F 楼层名；#55 集水井、#57 补水表、#59 集水井 4G 模块箱、#60 集水井液位、#61 箱里的 FQ24；
  // #7 配电室 7# 箱上的 E90A、#51 智能模块控制柜里的 W01G（这两件挪到冷机自己的柜子里了）。这一轮新加的标签（fresh）排在 116 后面，原来的号一个不动
  // #1 8# 箱、#2 7# 箱、#8 配电室 6# 柜（11-03 删）、#10 4# 柜门上的「电表 · 机房总功率」（电表移进 3#、5# 柜了）
  // #56 冷冻供水流量计表头、#81 它的超声波探头（蓝管上的插入式，和方案 2 外夹式热量表重复）、#80 管段式热量表（换成外夹式）
  // #138、#139 诊断箱里两台 LoRa 接收器的标签（11-03 用户说不显示 LoRa，去掉了）
  // #3 FQ22、#4 变频器、#5 FQ31（配电室 4# 柜里的）、#11 4# 柜、#13 2# 柜、#14 1# 柜（11-04 配电室只留 3#、5#）
  // #151～#153 原来 5# 柜的「电表 × 3」「FQ31」「开口互感器」（11-04 改成没有电表、装 E90A + E90B，标签换成新的、排在最后）
  // #58 冷却供水流量计表头、#82 它的超声波探头（11-05 删，和能效检测无关）
  // 11-05 删原群控留下的东西（客户原有水系统没有群控，用户确认删）：#15 #18 #32 #35 冷机振动 / 噪声，#21 #22 #25 #26 #30 #31 #38 #39 #46 #47 #53 #54 水泵振动 / 噪声，
  //   #73～#76 #78 #79 #83 #84 总管群控温度 / 压力，#42 #48 #72 智能模块控制柜和柜里的 #40 #41 #43 #44 #49 #50，#92 #110 冷却塔控制柜和柜里的 #90 #91 #93 #94，
  //   #102 最不利末端采集柜、#103 柜里 FQ31、#105 #106 最不利末端温度，#97 #100 塔出水管上的集水盘温度，#23 #27 后墙冷机配电柜 / 电表柜外壳、#28 冷机电表
  const GAPS = new Set([1, 2, 3, 4, 5, 7, 8, 10, 11, 13, 14, 15, 18, 21, 22, 23, 25, 26, 27, 28, 30, 31, 32, 35, 38, 39, 40, 41, 42, 43, 44, 46, 47, 48, 49, 50, 51, 53, 54, 55, 56, 57, 58, 59, 60, 61, 72, 73, 74, 75, 76, 78, 79, 80, 81, 82, 83, 84, 85, 87, 90, 91, 92, 93, 94, 97, 100, 102, 103, 105, 106, 110, 138, 139, 151, 152, 153]);
  const old = list.filter((x) => !x.o.element.classList.contains("fresh")).sort(order);
  const fresh = list.filter((x) => x.o.element.classList.contains("fresh")).sort((a, b) => a.o.userData.freshSeq - b.o.userData.freshSeq);
  let n = 0;
  const badge = ({ o, text }) => {
    const b = document.createElement("span");
    b.className = "id-badge";
    b.textContent = `#${n}`;
    o.element.prepend(b);
    IDS.push({ n, text, at: o.getWorldPosition(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)) });
  };
  old.forEach((x) => {
    do n++;
    while (GAPS.has(n));
    badge(x);
  });
  n = Math.max(n, 116);
  fresh.forEach((x) => {
    do n++;
    while (GAPS.has(n));
    badge(x);
  });
  numbered = true;
}, 800));
function numberLabels(on) {
  document.body.classList.toggle("show-ids", on && numbered);
}

// ---------- 动画 ----------
onFrame((dt, r, st) => {
  const ddt = DEMO.paused ? 0 : dt; // 调试暂停（__demo.seek）时演示的时间停住，画面照常画
  CLOCK += ddt;
  updateTweens(ddt);
  for (const w of DROP_WALLS) {
    const goal = w.facing(X.camera.position) ? w.low : w.top;
    if (Math.abs(w.h - goal) > 0.002) (w.h = ease(w.h, goal, dt, 0.25)), layoutDropWall(w);
    for (const [o, y] of w.attached) o.visible = w.h > y;
  }
  TOWERS.forEach((t) => (t.rotor.rotation.y += 9 * dt));
  AHUS.forEach((A) => (A.wheel.rotation.z += 10 * dt));
  AIRS.forEach((air) => air(dt, true));
  updatePanels(dt);
  updateMeters(dt);
  updateGauges(dt);
  updateLora(dt);
  updateDemo(ddt);
  FL.update(ddt);
  updateEngineer(ddt, false, dt);
  updateInstall(dt);
  updateTowers(dt);
  updateLinks(dt, st);
  updateBoard(r, st);
  numberLabels(st.ids);
});
CHLS.forEach((c, i) => X.running(c.g, () => CHL_ON(i), { on: "#35b56e" }));
PUMPS.forEach((p, k) => X.running(p.g, () => PUMP_ON(k), { on: "#2f6fd8" }));
TOWERS.forEach((t) => X.running(t.g, () => true));
AHUS.forEach((A) => X.running(A.g, () => true));
FCUS.forEach((F) => X.running(F.g, () => true));
// ---------- 底部产品卡片：本方案实际用到的设备 ----------
// 飞奕产品（W01G、E90A、E90B、FQ31、FQ11）、配套传感器（4G 温湿度、无线压力、贴片温度、投入式温度、方案 2 的外夹式热量表）、
// 客户原有的电表（3# 柜、屋面电表箱，FQ31 读它）、上门带来的诊断箱。
// 点卡片：镜头飞过去（柜子自动开门）→ 那件东西闪两下、弹出一句说明；装在几处的，再点一次去下一处。
// 缩略图：产品库有的用产品库的（public/thumbs），没有的（E90B、无线压力、贴片温度、投入式温度、外夹式热量表、诊断箱）用同一个模型现拍一张。
{
  const shots = {};
  {
    shots.E90B = shoot(e90b(1.4, [" 30.0 kW", "I   51 A"]).g, { dir: [0.32, 0.16, 1] });
    shots.gauge = shoot(wirelessGauge().g, { dir: [0.55, 0.2, 1], pad: 1.05 });
    const pg = new THREE.Group();
    pg.add(new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.42, 24).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: SUP, roughness: 0.4 })));
    pg.add(strapSensor(R).g);
    const nd = wirelessNode();
    nd.g.position.set(XN_T - XS_T, 0.01, R + 0.004);
    pg.add(nd.g);
    shots.strap = shoot(pg, { dir: [0.3, 0.32, 1] });
    shots.immersion = shoot(immersionMount({ height: 0.42, wall: -0.075 }).g, { dir: [0.65, 0.2, 1] });
    shots.hm = shoot(heatMeterHead(["Q  840.0 kW", "F  226.0 m3/h"]).g, { dir: [0.25, 0.15, 1] });
    shots.box = shoot(diagThumb(), { dir: [0.6, 0.3, 1] });
    doneShooting();
  }
  const T = (id) => `../../thumbs/${id.replace(/\//g, "_")}.png`, L = (id) => `../../products/?id=${encodeURIComponent(id)}`;
  const BADGE = { fy: "飞奕", pt: "配套", yy: "原有", gj: "工具" };
  const inCab = (rec, g, where) => ({ where, go: (d) => rec.reveal(d), g });
  const view = (go, g, where) => ({ where, go, g });
  const LIST = [
    { name: "W01G", thumb: T("W01G"), link: L("W01G"), b: "fy", role: "接主机控制板 485 口，读运行数据（只监不控），4G 上云",
      at: [inCab(P1().cc, () => P1().wg, "1# 冷机控制柜"), inCab(P2().cc, () => P2().wg, "2# 冷机控制柜")] },
    { name: "E90A", thumb: T("E90A"), link: L("E90A"), b: "fy", role: "经保险从铜排取三相电压，供给 E90B",
      at: [inCab(P1().pc, () => P1().eg, "1# 冷机配电柜"), inCab(C5(), () => C5().items[0], "配电室 5# 柜（原来没有电表）"), inCab(P2().pc, () => P2().eg, "2# 冷机配电柜")] },
    { name: "E90B", thumb: shots.E90B, b: "fy", role: "开口互感器测电流，配 E90A 的电压算出用电量，4G 上云",
      at: [inCab(P1().pc, () => P1().bg, "1# 冷机配电柜"), inCab(C5(), () => C5().items[2], "配电室 5# 柜（一台泵一台）"), inCab(P2().pc, () => P2().bg, "2# 冷机配电柜")] },
    { name: "FQ31", thumb: T("FQ31"), link: L("FQ31"), b: "fy", role: "485 读原有电表（屋面这台还接 4 支塔水温），4G 上云",
      at: [inCab(C3(), () => C3().items[0], "配电室 3# 柜（原有电表）"), inCab(ROOF_BOX, () => ROOF_BOX.items[0], "屋面冷却塔电表箱")] },
    { name: "FQ11", thumb: T("FQ11"), link: L("FQ11"), b: "fy", role: "诊断箱里汇总各路无线数据（温度、压力、热量表），4G 上云",
      at: [inCab(DIAG_CAB, () => diag.fq11, "便携式能效诊断箱里")] },
    { name: "4G温湿度", thumb: T("4G温湿度"), link: L("4G温湿度"), b: "pt", role: "测室外温湿度，算出湿球温度，用来看冷却塔散热",
      at: [view((d) => flyTo([-3.4, ROOF + 1.2, 1.6], [1, 0.45, 0.8], 3.2, d), () => TH4G.d, "屋面")] },
    { name: "无线压力", thumb: shots.gauge, b: "pt", role: "换掉传统压力表，LoRa 无线发给诊断箱；进、出口压差就是扬程",
      at: [view((d) => flyTo(seatAt(GAUGES[1], 0.1), [-0.55, 0.22, 1], 1.9, d), () => GAUGES[1].neu, "冷冻水泵 1# 出水口（3 台泵共 6 只）")] },
    { name: "贴片温度", thumb: shots.strap, b: "pt", role: "贴在总管侧面测水温，不开孔；冷冻水管贴好要包回保温，线引出接无线节点 LoRa 发数",
      at: [view((d) => (CT.reset("done"), pipShow(false, "temp"), pipeTempView(d)), () => TEMP_NODES[0], "总管 · 冷冻水供水（共 4 支）· 左边特写")] },
    { name: "投入式温度", thumb: shots.immersion, b: "pt", role: "沉在集水盘里测塔出水温度，接线盒在水面以上",
      at: [view((d) => ((xrayTower = 0), flyTo(TOWERS[0].probeAt, [-0.45, 0.8, 1.0], 2.5, d)), () => TOWERS[0].mount, "冷却塔 1# 集水盘（4 台塔各一支）")] },
    { name: "热量表", thumb: shots.hm, link: L("热量表"), b: "pt", only: [2], role: "外夹式超声波：探头夹在管外壁，冷量实测（±5%）",
      at: [view((d) => (CU.reset("done"), pipShow(false, "hm"), heatMeterView(d), showHmDims()), () => HM.pieces[1], "冷冻水供水总管 · 两只探头（前 10D、后 5D）· 左边特写"), view((d) => hmHeadView(d), () => HM.head, "后墙 · 表头")] },
    { name: "电表", thumb: T("电表"), b: "yy", role: "客户原有的电表：FQ31 用 485 读数，不用另装",
      at: [inCab(C3(), () => C3().meter, "配电室 3# 柜 · 冷冻泵"), inCab(ROOF_BOX, () => ROOF_BOX.meter, "屋面冷却塔电表箱")] },
    { name: "能效诊断箱", thumb: shots.box, b: "gj", role: "上门带来、测完带走：收无线数据，FQ31 转换、FQ11 汇总后 4G 上云",
      at: [inCab(DIAG_CAB, () => DIAG_CAB.g, "机房西北角 · 插现场插座")] },
  ];
  const run = (c) => {
    if (DEMO.on || pendingCleanup) closeDemo();
    pipHide();
    const n = c.at.length, i = (c.k = ((c.k ?? -1) + 1) % n), p = c.at[i];
    X.unspot();
    p.go(() => X.spot(p.g(), `<b>${c.name}</b><span class="co-where">${p.where}${n > 1 ? ` · ${i + 1} / ${n}` : ""}</span>${c.role}${n > 1 ? `<span class="co-next">再点一次卡片看下一处</span>` : ""}`));
  };
  CARDS = (m) => LIST.filter((c) => !c.only || c.only.includes(m)).map((c) => ({ name: c.name, title: `${c.name}（${BADGE[c.b]}）：${c.role}`, thumb: c.thumb, badge: BADGE[c.b], badgeCls: c.b, link: c.link, go: () => run(c) }));
}
X.start();
