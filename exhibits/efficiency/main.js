// 场景 08：能效检测。一栋在用的水机楼（建模搬自 01 新建项目群控的 A 楼）：B1 制冷机房复刻外滩源一期（2 台离心机、3 台冷冻泵、3 台冷却泵，
// 各留一台备用），1F～2F 组合式空调箱，3F～4F 风机盘管客房，屋面 4 台冷却塔。不停机、不破管地加装采集设备，算出机房能效、评估节能空间：
// W01G 读主机运行数据，配电室里 E90A 电压采集 + 电表（开口互感器）采主机、水泵、冷却塔用电，屋面 4G 温湿度计测室外；方案 2 再加热量表实测冷量。
// 教学示意参数：主机 COP 5.2（室外 32 ℃），每升 1 ℃ 约降 2%；泵、塔按定频估算。机房能效 = 冷量 ÷（主机 + 冷冻泵 + 冷却泵 + 冷却塔）电功率。
import { createExhibit, modesOf, ease, clamp, THREE } from "./kit/exhibit-kit.js";
import { markProducts } from "./p1-cabinets.js";
import { sensorModel, meterRow, valveModel } from "./waitanyuan-parts.js";
import { M as MAT, SUP, RET, COOL_S, COOL_R, DRAIN, CABLE, building, chiller, pump, coolingTower, ceilingFcu, guestRoom, ahu, duct, fanStack, tee, pipe, block, box, cyl, mat, label, inlineHeatMeter, drainRiser } from "./kit/equipment.js";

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

const X = createExhibit({
  modes: MODES,
  state: { ids: true },
  view: { pos: [2, 30, 58], target: [-10.5, 10.6, 0] },
  inputs: [{ type: "button", key: "ids", label: "编号", on: "显示（点击关闭）", off: "关（点击显示）" }],
  legend: ["供水", "回水", "冷却水", "冷却回水", "送风", "通讯线", ["数据上云", "#3fb6ff"]],
  solve: (st) => {
    const r = solve(st);
    return {
      ...r,
      flowSpeed: 0.85,
      screens: {
        w01: `负荷 60% · COP ${fmt(COP, 1)}`,
        hm: `冷量 ${fmt(QC, 0)} kW = ${fmt(r.flow, 0)} m³/h × ${fmt(DT, 1)} ℃`,
        kw: `${fmt(r.plantKw, 0)} kW`,
        e90: "380 V",
        out: "32 ℃ · 湿度 60%",
        fq11: "",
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
// A 楼横跨 x -24～0，默认的阴影范围（±14 米）罩不全；太阳方向不变，阴影相机对准楼体中心，范围按包围盒算
{
  const { sun, scene } = X;
  const C = new THREE.Vector3(-11, 9, 0);
  sun.target.position.copy(C);
  scene.add(sun.target);
  sun.position.copy(C).add(new THREE.Vector3(-8, 22, 14).multiplyScalar(1.6));
  const view = new THREE.Matrix4().lookAt(sun.position, C, new THREE.Vector3(0, 1, 0)).setPosition(sun.position).invert();
  const lo = new THREE.Vector3(Infinity, Infinity, Infinity), hi = lo.clone().negate();
  for (const x of [-24.5, 1]) for (const y of [-0.6, 22]) for (const z of [-6.5, 6.5]) {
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
label(world, "既有水机系统 · 加装能效检测", [-11, ROOF + 4.4, 1.5], "tag tag-main");
[["B1 · 制冷机房", 0], ["1F · 组合式空调箱", FLOORS[0]], ["2F · 组合式空调箱", FLOORS[1]], ["3F · 客房（风机盘管）", FLOORS[2]], ["4F · 客房（风机盘管）", FLOORS[3]], ["屋面 · 4 台冷却塔", ROOF]].forEach(([t, y]) => label(world, t, [AX0 - 0.2, y + 0.35, AZ1 + 0.1], "tag tag-floor"));

// ================= A 楼 =================
// ---------- B1 制冷机房：复刻外滩源一期制冷机房 ----------
// 2 台离心机（2# 备用）、3 台冷冻水泵 + 3 台冷却水泵（各 3# 备用）。机组靠后墙、长边沿 z、水室朝前；水泵一排在前面，前墙剖成 1 米矮墙（同一期东墙）。
// 六根总管在两者之间沿 x 走（标高 2.9 m），从后往前：冷冻水供水总管 → 冷却塔出水管 → 冷却回水管 → 冷却泵出水管 → 冷冻泵进水管 → 冷冻水回水总管（冷冻泵出口正上方）。
// 西头隔出配电室（8 台柜，4# 柜里两台变频器），后墙东段 3 台智能模块控制柜，1# 冷机西侧冷机配电柜 + 电表柜，东北角集水井；传感器信号线沿顶上的线缆桥架回控制柜。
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
// 后墙：镜头转到楼后面时逐层落到本层楼板；地下室后墙连同墙外的土层、草皮一起落到底
{
  const behind = (cam) => cam.z < -3.2;
  dropWall([[[AX0 - 0.2, -0.1, -5.8], [-2, GRADE, -3.2], MAT.soil], [[AX0 - 0.2, GRADE, -5.8], [-2, GRADE + 0.06, -3.2], MAT.grass], [[AX0 - 0.2, 0, -3.2], [-2, GRADE, -3], MAT.conc]], behind, MAT.wall, -0.1);
  const LV = [GRADE, ...FLOORS, ROOF, ROOF + 0.9];
  for (let k = 0; k < LV.length - 1; k++) dropWall([[[AX0 - 0.2, LV[k], -3.2], [-2, LV[k + 1], -3]]], behind, MAT.wall, LV[k]);
}
const CHL_Z = -1.3;
const CHLS = [[-9.0, "1#"], [-15.0, "2#（备用）"]].map(([gx, n], i) => {
  block(world, [gx - 0.85, 0, CHL_Z - 1.7], [gx + 0.85, 0.15, CHL_Z + 1.45], MAT.conc);
  const grp = turned(gx, CHL_Z);
  const c = chiller(grp, [0, 0.15, 0]);
  const p = Object.fromEntries(Object.entries(c.ports).map(([k, v]) => [k, ROT(v, [gx, CHL_Z])]));
  const tagObj = label(world, `离心式冷水机组 ${n}`, [gx, 2.0, CHL_Z], i ? "tag tag-dim" : "tag tag-main");
  focusable(grp, { dir: [0.5, 0.4, 1], dist: 6, tag: tagObj });
  return { g: grp, ready: c.ready, gx, n: i + 1, p, W: c.W };
});
const PZ = 3.1;
const PUMPS = [[-4.6, "冷冻水泵 1#"], [-6.2, "冷冻水泵 2#"], [-7.8, "冷冻水泵 3#（备用）"], [-10.2, "冷却水泵 1#"], [-11.8, "冷却水泵 2#"], [-13.4, "冷却水泵 3#（备用）"]].map(([gx, name]) => {
  block(world, [gx - 0.4, 0, PZ - 0.85], [gx + 0.4, 0.12, PZ + 0.85], MAT.conc);
  const grp = turned(gx, PZ);
  const p = pump(grp, [0, 0, 0], { plinth: false });
  const tagObj = label(world, name, [gx, 1.45, PZ + 0.2], "tag tag-dim");
  focusable(grp, { dir: [0.4, 0.5, 1], dist: 3.2, tag: tagObj });
  return { g: grp, ready: p.ready, gx, name: name.replace(/（.*/, ""), inlet: ROT(p.inlet, [gx, PZ]), outlet: ROT(p.outlet, [gx, PZ]) };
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
for (const P of CHWP) {
  branch([P.inlet, [P.gx, P.inlet[1], Z.CR], [P.gx, HY, Z.CR]], RET, P_ID(P));
  branch([P.outlet, [P.outlet[0], HY, Z.EV]], RET, P_ID(P));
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
  branch([P.outlet, [P.outlet[0], 2.0, P.outlet[2]], [P.outlet[0], 2.0, Z.CD], [P.outlet[0], HY, Z.CD]], COOL_S, P_ID(P));
  branch([P.inlet, [P.gx, P.inlet[1], Z.TW], [P.gx, HY, Z.TW]], COOL_S, P_ID(P));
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
const toTray = (x, z, from, zt) => wire([from, [x, YT, z], [x, YT, zt]]);

// ---------- 机房里的传感器（模型照搬外滩源：按实物照片建的程序模型） ----------
// 插在总管上的温度 / 压力传感器（产品件）、插入式超声波流量计（两支探头 + 挂墙表头）、冷机机壳侧面的振动 / 噪声传感器、
// 水泵底座上的振动传感器和正对墙上的噪声传感器、集水井液位
// sensor(种类, 外滩源数据, 位置, 旋转, 标签)：返回 { g, exit }，exit 为信号线出线口的世界坐标
function sensor(kind, device, at, rot, name, piece_ = null) {
  const { g: model, exit } = sensorModel({ sensorKind: kind, ...device });
  const g = piece_ ? piece(piece_) : new THREE.Group();
  if (!piece_) world.add(g);
  g.position.set(...at);
  if (rot) g.quaternion.copy(rot);
  g.add(model);
  if (piece_) g.userData.lift = 0;
  g.userData.tag = tag(g, name, [0, 0.62, 0], piece_ ? "tag tag-product" : "tag tag-near");
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.4, tag: g.userData.tag });
  g.updateMatrixWorld(true);
  return { g, exit: g.localToWorld(new THREE.Vector3(...exit)).toArray() };
}
const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
// 局部 y、z 两根轴指到给定方向（贴装件：y 顺着设备长边、z 朝外）
const basis = (y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...y).cross(new THREE.Vector3(...z)), new THREE.Vector3(...y), new THREE.Vector3(...z)));
for (const [k, x, kind, name] of [["CS", -5.0, "temperature", "冷冻供水 温度"], ["CS", -5.4, "pressure", "冷冻供水 压力"], ["EV", -5.1, "temperature", "冷冻回水 温度"], ["EV", -5.6, "pressure", "冷冻回水 压力"], ["TW", -3.2, "temperature", "冷却供水 温度"], ["TW", -3.9, "pressure", "冷却供水 压力"], ["CW", -3.32, "temperature", "冷却回水 温度"], ["CW", -4.02, "pressure", "冷却回水 压力"]]) {
  const { exit } = sensor(kind, {}, [x, HY + R, Z[k]], null, name, kind === "pressure" ? "压力传感器" : "温度传感器");
  toTray(x, Z[k], exit, TZ_MID);
}
// 流量计：冷冻供水装在供水总管去立管的那段（沿 z 走），冷却供水装在冷却塔出水立管上；表头挂在东墙（土层剖面）上
[["冷冻供水 流量", [RS[0], HY, -0.3], Q(0, Math.PI / 2, 0), 1.9], ["冷却供水 流量", [-2.75, 3.3, Z.TW], Q(0, 0, Math.PI / 2), 2.35]].forEach(([name, at, rot, hz], i) => {
  const { exit } = sensor("flow", { flowStyle: "ultrasonic", pipeRadius: R }, at, rot, `${name}计（超声波探头）`);
  const head = sensor("flowHead", {}, [-2.0, 1.6, hz], Q(0, -Math.PI / 2, 0), `${name}计表头`);
  const wx = -2.06 - i * 0.04, wz = i ? 1.09 : exit[2]; // 冷却供水那根先往前让到冷却塔出水管和冷却回水管之间，再往上走
  wire([exit, [exit[0], exit[1], wz], [exit[0], YT - 0.04, wz], [wx, YT - 0.04, wz]]);
  wire([head.exit, [wx, head.exit[1], head.exit[2]], [wx, YT, head.exit[2]], [wx, YT, TZ_MID - i * 0.04], [-3.2, YT, TZ_MID - i * 0.04]]);
});
// 冷机：振动传感器贴在 +x 侧机壳、噪声传感器贴在 -x 侧机壳（躺平、顺着机组长边），模型加载后水平求交找到机壳表面
const ray = new THREE.Raycaster();
CHLS.forEach((c) => {
  const z = CHL_Z - 0.4;
  c.ready.then(({ boxTop: [, by] }) => {
    c.g.updateMatrixWorld(true);
    for (const [side, kind, name] of [[1, "vibration", "振动"], [-1, "noise", "噪声"]]) {
      ray.set(new THREE.Vector3(c.gx + side * 2, 0.75, z), new THREE.Vector3(-side, 0, 0));
      const hit = ray.intersectObject(c.g, true)[0];
      const at = hit ? hit.point.toArray() : [c.gx + side * 0.7, 0.75, z];
      const { exit } = sensor(kind, { mount: "side" }, at, basis([0, 0, 1], [side, 0, 0]), `冷机 ${c.n}# ${name}`);
      const out = [exit[0] + side * 0.05, exit[1], exit[2]];
      wire([exit, out, [out[0], YT, out[2]], [out[0], YT, TZ_BACK]]);
    }
    // 冷机通讯接线盒出线：盒顶引出，上桥架接 1# 智能模块控制柜
    const bz = CHL_Z - 0.06 * 3.2;
    block(world, [c.gx - 0.035, by, bz - 0.035], [c.gx + 0.035, by + 0.05, bz + 0.035], MAT.dark);
    toTray(c.gx, bz, [c.gx, by + 0.05, bz], TZ_BACK);
  });
});
// 水泵：振动传感器在底座一侧（泵和电机旁边的混凝土基础上），噪声传感器挂在正对的前墙上；信号线都往上走到顶板下的桥架，回 3 台智能模块控制柜
PUMPS.forEach((P) => {
  // 振动传感器落在泵座表面（模型加载后自上而下求交）
  P.ready.then(() => {
    P.g.updateMatrixWorld(true);
    const x = P.gx + 0.3, z = PZ + 0.7;
    ray.set(new THREE.Vector3(x, 2, z), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObject(P.g, true)[0];
    const v = sensor("vibration", {}, [x, hit ? hit.point.y : 0.12, z], null, `${P.name} 振动`);
    toTray(v.exit[0], v.exit[2], v.exit, TZ_MID); // 往上走到顶板下的桥架，沿桥架回 3 台智能模块控制柜
  });
  const n = sensor("noise", { mount: "wall" }, [P.gx + 0.25, 0.6, AZ1 - 0.2], Q(0, Math.PI, 0), `${P.name} 噪声`);
  FRONT.attached.push([n.g, 0.75], [n.g.userData.tag, 0.75]);
  const nw = wire([n.exit, [n.exit[0], YT, n.exit[2]], [n.exit[0], YT, TZ_MID]]); // 贴墙往上到顶板下，再进桥架
  FRONT.attached.push([nw, 0.75]);

});

// ---------- 后墙东段：一期 1#～3# 智能模块控制柜（挂墙，1000×600×200，柜内按一期制冷图纸 1～3） ----------
const CTRL_X = [-5.0, -5.85, -6.7];
CTRL_X.forEach((x, i) => {
  const cab = cabinet({ fly: true, at: [x, 1.0, -3 + 0.13], w: 0.78, h: 1.3, d: 0.26, name: `${i + 1}# 智能模块控制柜`, near: true, tagY: i * 0.24, interior: `P1C-${i + 1}` });
  markProducts(X, cab, `P1C-${i + 1}`, i ? {} : { W01G: `W01G 水机控制器 × 2 <b data-screen="w01"></b>`, FQ12: `FQ12 边缘终端 <b data-screen="fq11"></b>` });
  wire([[x, 2.32, -2.85], [x, YT, -2.85]]);
});
// 1# 冷机西侧：冷机配电柜 + 冷机电表柜（门上一块电表）
const SHELL = mat("#c9cdcf", { rough: 0.5, metal: 0.1 }), DOOR = mat("#d3d6d8", { rough: 0.5, metal: 0.1 });
function shellCabinet([x0, z0], [x1, z1], h, face, name, at) {
  block(world, [x0, 0, z0], [x1, h, z1], SHELL);
  if (face === "z") block(world, [x0 + 0.03, 0.05, z1], [x1 - 0.03, h - 0.05, z1 + 0.015], DOOR), block(world, [x1 - 0.1, h * 0.45, z1 + 0.015], [x1 - 0.08, h * 0.45 + 0.15, z1 + 0.03], MAT.dark);
  else block(world, [x1, 0.05, z0 + 0.03], [x1 + 0.015, h - 0.05, z1 - 0.03], DOOR), block(world, [x1 + 0.015, h * 0.45, z0 + 0.08], [x1 + 0.03, h * 0.45 + 0.15, z0 + 0.1], MAT.dark);
  if (name) label(world, name, at, "tag tag-dim");
}
shellCabinet([-12.72, -3], [-11.12, -2.3], 2.0, "z", "冷机配电柜", [-11.92, 2.25, -2.65]);
shellCabinet([-11.1, -3], [-10.3, -2.3], 2.0, "z", "冷机电表柜", [-10.7, 2.25, -2.65]);
{
  const g = piece("电表");
  g.position.set(-10.7, 1.15, -2.285);
  g.add(meterRow(1));
  g.userData.tag = tag(g, "冷机电表", [0, 0.28, 0.05]);
  wire([[-10.7, 1.31, -2.27], [-10.7, 2.0, -2.27], [-10.7, YT, -2.27], [-10.7, YT, TZ_BACK]]);
}

// ---------- 西头配电室（同一期配电室）：隔墙开门；靠西墙一排柜，1#～5# 落地大柜、6# 半高柜、7# / 8# 挂墙箱，4# 柜里两台变频器、门上 3 块电表，5# 门上 3 块电表 ----------
const XP = -17.6; // 隔墙
dropWall([[[XP - 0.1, 0, -3], [XP + 0.1, 4.0, -2.65]], [[XP - 0.1, 0, -1.75], [XP + 0.1, 4.0, AZ1 - 0.2]], [[XP - 0.1, 2.1, -2.65], [XP + 0.1, 4.0, -1.75]]], (cam) => cam.x > XP); // 配电室隔墙：从机房这边看过去时落到底
dropWall([[[XP - 0.1 - 0.86, 0.01, -2.65], [XP - 0.1, 2.08, -2.6]]], (cam) => cam.x > XP, mat("#9aa3a8", { rough: 0.45, metal: 0.3 })); // 门扇（开着，贴在配电室一侧，随隔墙一起落下）
label(world, "配电室", [-18.8, 2.9, 3.6], "tag tag-dim");
const DUTY_Z = [4.0, 3.03, 2.06, 1.09, 0.12];
DUTY_Z.forEach((z, i) => {
  const n = i + 1;
  if (n === 4) {
    const cab = cabinet({ fly: true, at: [AX0 + 0.325, 0, z], rotY: Math.PI / 2, w: 0.95, h: 2.2, d: 0.65, plate: ["一期配电室", "4# 柜"], name: "配电室 4# 柜", near: true, interior: "DUTY-4" });
    markProducts(X, cab, "DUTY-4", { 变频器: "变频器 × 2 · 冷冻泵 / 冷却泵" });
    const g = piece("电表", cab.pivot); // 柜门外 3 块电表（随门开合）
    g.position.set(0.95 / 2, 2.2 * 0.42, 0.02);
    g.userData.lift = 0;
    g.add(meterRow(3));
    g.userData.tag = tag(g, `电表 · 机房总功率 <b data-screen="kw"></b>`, [0, 0.22, 0.05]);
  } else {
    shellCabinet([AX0, z - 0.475], [AX0 + 0.65, z + 0.475], 2.2, "x", `配电室 ${n}# 柜`, [AX0 + 0.35, 2.45, z]);
    if (n === 5) {
      const g = piece("电表");
      g.position.set(AX0 + 0.665, 2.2 * 0.42, z);
      g.rotation.y = Math.PI / 2;
      g.userData.lift = 0;
      g.add(meterRow(3));
    }
  }
  wire([[AX0 + 0.33, 2.2, z], [AX0 + 0.33, YT, z], [TX_DUTY, YT, z]]);
});
block(world, [AX0, 0, -1.325], [AX0 + 0.65, 1.1, -0.375], SHELL); // 6# 半高柜
block(world, [AX0 + 0.65, 0.05, -1.295], [AX0 + 0.665, 1.05, -0.405], DOOR);
label(world, "配电室 6# 柜", [AX0 + 0.35, 1.35, -0.85], "tag tag-dim");
block(world, [AX0, 1.18, -1.95], [AX0 + 0.25, 1.73, -1.35], SHELL); // 7# 箱
label(world, "7# 箱", [AX0 + 0.15, 1.95, -1.65], "tag tag-dim");
block(world, [AX0, 1.83, -2.4], [AX0 + 0.18, 2.05, -2.12], SHELL); // 8# 箱
label(world, "8# 箱", [AX0 + 0.1, 2.25, -2.26], "tag tag-dim");

// ---------- 东北角集水井：井内吊投入式液位传感器，信号线接东墙上的 4G 模块箱 ----------
// 井口一圈 0.35 m 高的混凝土井沿（展示用，代替地面以下的井身），井里是半透明的水面，液位传感器挂在东侧井沿上、吊进水里
const PIT = [-3.65, 2.95, -2.15, 4.45], CURB = 0.35;
for (const [x0, z0, x1, z1] of [[PIT[0], PIT[1], PIT[2], PIT[1] + 0.08], [PIT[0], PIT[3] - 0.08, PIT[2], PIT[3]], [PIT[0], PIT[1], PIT[0] + 0.08, PIT[3]], [PIT[2] - 0.08, PIT[1], PIT[2], PIT[3]]]) block(world, [x0, 0, z0], [x1, CURB, z1], MAT.conc);
block(world, [PIT[0] + 0.08, 0, PIT[1] + 0.08], [PIT[2] - 0.08, 0.2, PIT[3] - 0.08], new THREE.MeshStandardMaterial({ color: "#3d7f95", transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false }));
label(world, "集水井", [-2.9, 0.6, 3.7], "tag tag-dim");
const LEVEL = sensor("level", { drop: 0.15 }, [PIT[2] - 0.04, CURB, 3.7], null, "集水井 液位");
{
  const cab = cabinet({ fly: true, at: [-2.1, 1.0, 3.7], rotY: -Math.PI / 2, w: 0.4, h: 0.5, d: 0.2, plate: ["液位", "4G 模块"], name: "集水井 4G 模块箱", near: true, interior: "SUMP-4G" });
  markProducts(X, cab, "SUMP-4G");
  cyl(world, 0.008, 0.18, [-2.1, 1.59, 3.82], MAT.dark, { segments: 8 }); // 4G 天线
  wire([LEVEL.exit, [-2.08, LEVEL.exit[1], 3.7], [-2.08, 0.8, 3.7], [-2.08, 0.8, 3.82], [-2.08, 1.0, 3.82]]);
}
// 补水：自来水从东墙穿进来贴地走，过补水表后竖直往上，穿过 B1 顶板和各层楼板，一直上到 4F 顶板（不接机房里的管子）
pipe(world, [[-2.0, 0.3, 2.3], [-3.4, 0.3, 2.3], [-3.4, ROOF - 0.1, 2.3]], 0.035, "#58b7e6");
sensor("waterMeter", { pipeBelow: 0.2, pipeAbove: 0.2 }, [-2.7, 0.3, 2.3], Q(0, 0, -Math.PI / 2), "补水表");
{
  const g = piece("热量表");
  g.position.set(RS[0], HY, -1.0); // 供水总管去供水立管的那段（两边没有别的总管）
  inlineHeatMeter(g, [0, 0, 0], "z", R);
  g.userData.tag = tag(g, `热量表 · 冷量 <b data-screen="hm"></b>`, [0, 0.45, 0]);
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: g.userData.tag });
}

// ---------- 屋面：4 台冷却塔（照一期），进水总管在塔前、出水总管在塔后 ----------
// 冷却回水管从 B1 上来接进水总管；每台塔一根进水立管（带进水阀）翻过塔顶，分两路落进两侧布水槽；塔出水 → 出水总管 → 下到 B1 冷却塔出水管。
// 1#2#、3#4# 塔各一个集水盘温度（插在 2#、4# 塔出水管刚出塔处）；塔组西边两台冷却塔控制柜，屋面桥架把风机线、传感器线收进柜里。
const TGZ = 1.0, TWID = 1.7, TH = 2.1;
const YIN = ROOF + 0.45, YOUT = ROOF + 0.16 + 0.13 * TH * 0.6, YTOP = ROOF + 2.35;
const ZIN = TGZ + 1.3, ZOUT = TGZ - 1.3, RT = 0.08;
const ROOF_TRAY_Z = -1.5, YR = ROOF + 0.14;
const TOWERS = [-5.4, -8.0, -10.6, -13.2].map((tx, i) => {
  block(world, [tx - 0.95, ROOF, TGZ - 1.05], [tx + 0.95, ROOF + 0.16, TGZ + 1.05], MAT.conc);
  const grp = turned(tx, TGZ, ROOF + 0.16);
  const t = coolingTower(grp, [0, 0, 0], { w: TWID, d: TWID, h: TH });
  const tagObj = label(world, `冷却塔 ${i + 1}#`, [tx, ROOF + 2.8, TGZ], i ? "tag tag-dim" : "tag tag-main");
  focusable(grp, { dir: [0.3, 0.6, 1], dist: 6, tag: tagObj });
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
  return { ...t, g: grp, tx, ox };
});
[[1, "1#2# 冷却塔集水盘温度"], [3, "3#4# 冷却塔集水盘温度"]].forEach(([i, name]) => {
  const x = TOWERS[i].ox, z = TGZ - 0.5;
  const { exit } = sensor("temperature", {}, [x, YOUT + RT, z], Q(0, Math.PI / 2, 0), name, "温度传感器");
  wire([exit, [x, ROOF + 0.7, z], [x, ROOF + 0.7, ROOF_TRAY_Z], [x, YR, ROOF_TRAY_Z]]);
});
const XIN = TOWERS[3].tx + 0.72, XOUT = TOWERS[3].ox;
pipe(world, [[XW, HY, Z.CW], [-2.45, HY, Z.CW], [-2.45, YIN, Z.CW], [-2.45, YIN, ZIN], [XIN - 0.3, YIN, ZIN]], R, COOL_R);
cap([XW - 0.02, HY, Z.CW], "x", COOL_R), cap([XIN - 0.32, YIN, ZIN], "x", COOL_R);
pipe(world, [[XOUT - 0.3, YOUT, ZOUT], [-2.75, YOUT, ZOUT], [-2.75, YOUT, Z.TW], [-2.75, HY, Z.TW], [CWP[2].gx - 0.3, HY, Z.TW]], R, COOL_S);
cap([XOUT - 0.32, YOUT, ZOUT], "x", COOL_S), cap([CWP[2].gx - 0.32, HY, Z.TW], "x", COOL_S);
label(world, "冷却塔进水总管", [-3.6, ROOF + 0.85, ZIN], "tag tag-dim");
label(world, "冷却塔出水总管", [-3.6, ROOF + 0.75, ZOUT], "tag tag-dim");
// 屋面桥架（贴屋面）和两台冷却塔控制柜（户外落地，800×600×250，柜内按一期制冷图纸 4、5）
block(world, [-17.5, ROOF, ROOF_TRAY_Z - 0.1], [TOWERS[0].tx + 0.1, ROOF + 0.012 + 0.1, ROOF_TRAY_Z + 0.1], TRAY);
label(world, "冷却塔线缆桥架", [-15.6, ROOF + 0.4, ROOF_TRAY_Z], "tag tag-dim");
[-16.4, -17.3].forEach((x, i) => {
  const cab = cabinet({ fly: true, at: [x, ROOF + 0.45, -2.4], w: 0.78, h: 1.04, d: 0.33, stand: 0.45, plate: ["冷却塔", "控制柜"], name: `冷却塔 ${i + 1}# 控制柜`, near: true, tagY: i * 0.24, interior: `P1T-${i + 1}` });
  markProducts(X, cab, `P1T-${i + 1}`);
  wire([[x, ROOF + 0.45, -2.4], [x, YR, -2.4], [x, YR, ROOF_TRAY_Z]]);
});
// 最不利末端：供回水立管在屋面收头（管帽），管头外壁贴片式温度传感器，旁边一台采集柜（24V 电源 + FQ31 + 温度采集模块）
for (const [[x, z], name] of [[RS, "最不利末端供水温度"], [RR, "最不利末端回水温度"]]) {
  cyl(world, R * 1.25, 0.08, [x, RISER_TOP + 0.04, z], MAT.steel, { segments: 20 });
  sensor("surface", { pipeRadius: R }, [x, ROOF + 0.3, z], Q(0, -Math.PI / 2, 0), name);
}
{
  const cab = cabinet({ fly: true, at: [-4.6, ROOF + 0.45, -2.5], w: 0.78, h: 1.04, d: 0.33, stand: 0.45, plate: ["最不利末端", "温度采集柜"], name: "最不利末端温度采集柜", near: true, interior: "WT-1" });
  markProducts(X, cab, "WT-1");
  wire([[RS[0] - R - 0.01, ROOF + 0.3, RS[1]], [-4.6, ROOF + 0.3, RS[1]], [-4.6, ROOF + 0.3, -2.5], [-4.6, ROOF + 0.45, -2.5]]);
  wire([[RR[0] - R - 0.01, ROOF + 0.3, RR[1]], [-4.5, ROOF + 0.3, RR[1]], [-4.5, ROOF + 0.3, -2.5], [-4.5, ROOF + 0.45, -2.5]]);
}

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

// E90A 电压采集模块：装在配电室 7# 箱正面，采机房总进线电压；和柜门上电表（开口互感器）一起算出各路功率
{
  const g = piece("E90A");
  g.position.set(AX0 + 0.26, 1.3, -1.65);
  g.rotation.y = Math.PI / 2;
  g.add(X.product("E90A", 2.2));
  g.userData.tag = tag(g, `E90A 电压采集 <b data-screen="e90"></b>`, [0, 0.42, 0.05]);
  focusable(g, { dir: [1, 0.25, 0.2], dist: 1.4, tag: g.userData.tag });
  wire([[AX0 + 0.33, 1.73, -1.65], [AX0 + 0.33, YT, -1.65], [TX_DUTY, YT, -1.65]]);
}

// ---------- 能效平台：采集到的数据飞上云，右上角看板出能效、对标、节能空间 ----------
// 楼顶上方一朵「能效平台」，本方案用到的每件产品各连一条数据线，光点从产品飞向平台（产品装上以后才开始飞）
const CLOUD = new THREE.Vector3(-11, ROOF + 3.4, 0.5);
label(world, "☁ 能效平台", CLOUD.toArray(), "tag tag-main");
const DATA = new THREE.Color("#3fb6ff");
const LINKS = ["W01G", "E90A", "电表", "4G温湿度", "热量表"].map((name) => {
  const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: DATA, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  line.renderOrder = 10; // 数据线透过墙和楼板显示
  world.add(line);
  const dots = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshBasicMaterial({ color: DATA, transparent: true, depthTest: false, depthWrite: false }));
    m.renderOrder = 11;
    m.visible = false;
    world.add(m);
    return m;
  });
  return { name, line, dots, curve: null, from: new THREE.Vector3(Infinity, 0, 0), t: Math.random(), on: 0 };
});
const at = new THREE.Vector3();
function updateLinks(dt, st) {
  const wanted = new Set(MODES[st.mode - 1].products);
  for (const L of LINKS) {
    const g = X.pieces[L.name]?.[0];
    const show = wanted.has(L.name) && g?.visible && (g.userData.s ?? 1) > 0.95;
    L.on = ease(L.on, show ? 1 : 0, dt, 0.35);
    if (g) {
      g.getWorldPosition(at);
      if (at.distanceTo(L.from) > 0.01) {
        L.from.copy(at);
        const mid = at.clone().lerp(CLOUD, 0.5);
        mid.y = Math.max(at.y, CLOUD.y) + 2.5;
        L.curve = new THREE.QuadraticBezierCurve3(at.clone(), mid, CLOUD.clone());
        L.line.geometry.setFromPoints(L.curve.getPoints(48));
      }
    }
    L.t = (L.t + dt * 0.3) % 1;
    L.line.material.opacity = 0.6 * L.on;
    L.line.visible = L.on > 0.02;
    L.dots.forEach((d, i) => {
      d.visible = L.on > 0.02 && !!L.curve;
      if (d.visible) d.position.copy(L.curve.getPoint((L.t + i / 3) % 1));
      d.material.opacity = L.on;
    });
  }
}

// 右上角看板（HTML，跟着方案切换更新；误差带宽窄、标记位置都有过渡动画）
const SCALE_MAX = 6;
const pct = (v) => `${(Math.min(v, SCALE_MAX) / SCALE_MAX) * 100}%`;
const board = document.createElement("aside");
board.className = "eff-board";
board.innerHTML = `
  <div class="eb-h">能效平台 · 机房能效检测</div>
  <div class="eb-big"><b data-eb="eer"></b><span>机房能效 = 冷量 ÷ 机房用电</span></div>
  <div class="eb-scale">
    <div class="eb-zone eb-poor" style="width:${pct(POOR)}"></div>
    <div class="eb-zone eb-mid" style="left:${pct(POOR)};width:calc(${pct(GOOD)} - ${pct(POOR)})"></div>
    <div class="eb-zone eb-good" style="left:${pct(GOOD)};right:0"></div>
    <div class="eb-band" data-eb="band"></div>
    <div class="eb-mark" data-eb="mark"></div>
    <i style="left:${pct(POOR)}">${POOR} 需改进</i><i style="left:${pct(GOOD)}">${GOOD} 优秀</i>
  </div>
  <div class="eb-row"><span>冷量来源</span><b data-eb="src"></b></div>
  <div class="eb-row"><span>能效范围</span><b data-eb="range"></b></div>
  <div class="eb-row"><span>节能空间</span><b data-eb="saving"></b></div>
  <div class="eb-sub">机房用电构成</div>
  <div class="eb-stack" data-eb="stack"></div>
  <div class="eb-legend" data-eb="legend"></div>
  <div class="eb-find" data-eb="find"></div>
  <div class="eb-note">教学示意数据</div>`;
document.body.appendChild(board);
const EB = Object.fromEntries([...board.querySelectorAll("[data-eb]")].map((el) => [el.dataset.eb, el]));
const PARTS = [["主机", "chillerKw", "#35b56e"], ["冷冻泵", "chwpKw", "#2f7fe0"], ["冷却泵", "cwpKw", "#1fb5a8"], ["冷却塔", "towerKw", "#7a5af0"]];
let boardKey = "";
function updateBoard(r, st) {
  const key = `${st.mode}`;
  if (key === boardKey) return;
  boardKey = key;
  const m2 = st.mode === 2;
  EB.eer.textContent = fmt(r.eer, 2);
  EB.band.style.left = pct(r.lo);
  EB.band.style.width = `calc(${pct(r.hi)} - ${pct(r.lo)})`;
  EB.mark.style.left = pct(r.eer);
  EB.src.textContent = m2 ? "热量表实测 · ±5%" : "主机自报估算 · ±15%";
  EB.range.textContent = `${fmt(r.lo, 1)} ～ ${fmt(r.hi, 1)}`;
  EB.saving.textContent = `约 ${fmt(r.saving * 100, 0)}%（对标 ${GOOD}）`;
  EB.stack.innerHTML = PARTS.map(([, k, c]) => `<i style="width:${(r[k] / r.plantKw) * 100}%;background:${c}"></i>`).join("");
  EB.legend.innerHTML = PARTS.map(([n, k, c]) => `<span><i style="background:${c}"></i>${n} ${fmt(r[k], 0)} kW · ${fmt((r[k] / r.plantKw) * 100, 0)}%</span>`).join("");
  EB.find.innerHTML = m2
    ? `<b>评估发现</b>冷冻水温差 ${fmt(DT, 1)} ℃，低于设计 5 ℃：大流量小温差，两台冷冻泵同时开<br>冷却塔 4 台风机全开、水泵定频，输配用电占 ${fmt(((r.chwpKw + r.cwpKw + r.towerKw) / r.plantKw) * 100, 0)}%`
    : `<b>初步结论</b>机房能效偏低，节能空间较大；加装热量表实测冷量后可出完整评估`;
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
    list.push({ o, key: [Math.floor((p.y + 0.5) / 3.3), Math.round(p.x * 2), Math.round(p.z * 2)], text: o.element.textContent.trim() });
  });
  list.sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.key[2] - b.key[2] || a.text.localeCompare(b.text));
  list.forEach(({ o, text }, i) => {
    const badge = document.createElement("span");
    badge.className = "id-badge";
    badge.textContent = `#${i + 1}`;
    o.element.prepend(badge);
    IDS.push({ n: i + 1, text, at: o.getWorldPosition(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)) });
  });
  numbered = true;
}, 800));
function numberLabels(on) {
  document.body.classList.toggle("show-ids", on && numbered);
}

// ---------- 动画 ----------
onFrame((dt, r, st) => {
  for (const w of DROP_WALLS) {
    const goal = w.facing(X.camera.position) ? w.low : w.top;
    if (Math.abs(w.h - goal) > 0.002) (w.h = ease(w.h, goal, dt, 0.25)), layoutDropWall(w);
    for (const [o, y] of w.attached) o.visible = w.h > y;
  }
  TOWERS.forEach((t) => (t.rotor.rotation.y += 9 * dt));
  AHUS.forEach((A) => (A.wheel.rotation.z += 10 * dt));
  AIRS.forEach((air) => air(dt, true));
  updateLinks(dt, st);
  updateBoard(r, st);
  numberLabels(st.ids);
});
CHLS.forEach((c, i) => X.running(c.g, () => CHL_ON(i), { on: "#35b56e" }));
PUMPS.forEach((p, k) => X.running(p.g, () => PUMP_ON(k), { on: "#2f6fd8" }));
TOWERS.forEach((t) => X.running(t.g, () => true));
AHUS.forEach((A) => X.running(A.g, () => true));
FCUS.forEach((F) => X.running(F.g, () => true));
X.start();
