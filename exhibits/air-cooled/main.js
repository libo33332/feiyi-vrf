// 场景 03：风冷模块类小机房。剖开的小楼：1F～3F 各一间客房；屋面按用户给的俯视布置图：左右两列各 4 台风冷模块（共 8 台），
// 中间两根出水（供水）总管、一根回水总管，回水先经两台水泵（一用一备）再分给各模块；屋面右前方一排四台柜：水泵柜、电动阀柜、控制柜、飞奕阀门控制柜。
import { createExhibit, THREE, ease } from "./kit/exhibit-kit.js";
import { M as MAT, SUP, RET, DRAIN, CABLE, building, airCooledModule, pump, ceilingFcu, guestRoom, valveBody, actuator, pipeSensor, tee, pipe, block, cyl, label } from "./kit/equipment.js";
import { markProducts } from "./cabinet-products.js";
import { meterRow } from "./waitanyuan-parts.js";
import * as M from "./model.mjs";

const fmt = (v, d = 1) => v.toFixed(d);
const X = createExhibit({
  modes: M.MODES,
  state: { outdoor: 30, rooms: [true, true, true] },
  view: { pos: [30, 26, 40], target: [0.2, 8.2, 0] },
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

const X0 = -7.8, X1 = 8.4, Z0 = -5, Z1 = 5;
const FLOORS = [4.25, 7.55, 10.85];
const ROOF = 14.15;
const R = 0.09, RB = 0.05, RM = 0.06; // 总管、楼层支管、模块支管
const RISER_S = [-6.75, 4.45], RISER_R = [0.95, 4.45]; // 出水（供水）立管、回水立管：都在楼前沿
const RISER_D = [0.2, -4.7];

// 没有地下室：整栋楼落在室外地坪上（楼层标高不变，地坪 3.8 m），1F 楼板下用实心基础填满，不做剖面
const GRADE = 3.8;
const BG = new THREE.Group();
BG.position.y = GRADE;
world.add(BG);
const BLD = building(BG, { x0: X0, x1: X1, z0: Z0, z1: Z1, floors: FLOORS.map((y) => ({ y: y - GRADE })), roof: ROOF - GRADE, b1: false });
block(BG, [X0 - 0.2, 0, Z0 - 0.2], [X1, FLOORS[0] - GRADE - 0.25, Z1], MAT.conc);
[["1F · 客房", FLOORS[0]], ["2F · 客房", FLOORS[1]], ["3F · 客房", FLOORS[2]], ["屋面 · 主机", ROOF]].forEach(([t, y]) => label(world, t, [X0 - 0.2, y + 0.35, Z1 - 0.1], "tag tag-floor"));

// ---------- 客房：卧式暗装风机盘管 + F18G ----------
// 风盘靠后墙，接管朝 +x；供水从楼前的出水立管沿 z = -3.6 走过来，回水沿 x = -0.3（低一层）回到楼前的回水立管
const FCUS = [];
const VALVES = [];
const VALVE_LAMPS = []; // 电动阀柜门上各层阀门的 [绿灯, 红灯] 材质
FLOORS.forEach((y, i) => {
  guestRoom(world, -4.8, y, Z0);
  const fcu = ceilingFcu(world, [-1.5, y, -4.65]);
  fcu.air = airFlow(fcu.outlet);
  FCUS.push(fcu);
  focusable(fcu.g, { dir: [0.3, -0.25, 1], dist: 3, lift: -0.4 });
  const yp = fcu.supPort[1], circuit = `room${i}`;
  pipe(world, [[RISER_S[0], yp, RISER_S[1]], [RISER_S[0], yp, -3.6], [-0.6, yp, -3.6], [-0.6, yp, fcu.supPort[2]], fcu.supPort], RB, SUP, { circuit });
  // 回水比供水低 0.25 m 走，从供水的竖向那段底下穿过去
  const yr = yp - 0.25;
  pipe(world, [fcu.retPort, [-0.75, yp, fcu.retPort[2]], [-0.75, yr, fcu.retPort[2]], [-0.3, yr, fcu.retPort[2]], [-0.3, yr, RISER_R[1]], [RISER_R[0], yr, RISER_R[1]]], RB, RET, { circuit });
  tee(world, [RISER_S[0], yp, RISER_S[1]], SUP, R);
  tee(world, [RISER_R[0], yr, RISER_R[1]], RET, R);
  const top = valveBody(world, [-0.3, yr, 0], { r: 0.07, along: "z" });
  const g = piece("FQ71A");
  g.position.set(...top);
  VALVES.push(actuator(g, [0, 0, 0]).pointer);
  if (i === 1) g.userData.tag = tag(g, "FQ71A 阀门控制器", [0, 0.35, 0]);
  focusable(g, { dir: [1, 0.5, 0.8], dist: 1.2, tag: g.userData.tag });
  pipe(world, [fcu.drain, [fcu.drain[0], y + 2.5, -4.7], [RISER_D[0], y + 2.5, RISER_D[1]]], 0.025, DRAIN);
  block(world, [-2.38, y + 1.35, Z0], [-2.22, y + 1.51, Z0 + 0.01], MAT.panel);
  const t = piece("F18G");
  t.position.set(-2.3, y + 1.33, Z0 + 0.01);
  t.add(X.product("F18G", 1.6));
  t.userData.label = tag(t, `F18G <b data-screen="room${i}">26 ℃</b>`, [0, 0.32, 0.05]);
  focusable(t, { dir: [0.15, 0.1, 1], dist: 0.9, tag: t.userData.label });
});
pipe(world, [[RISER_D[0], FLOORS[2] + 2.5, RISER_D[1]], [RISER_D[0], FLOORS[0] - 0.25, RISER_D[1]]], 0.035, DRAIN);
label(world, "冷凝水立管", [RISER_D[0], FLOORS[0] + 1.6, RISER_D[1]], "tag tag-dim");
{
  const g = piece("4G温湿度");
  g.position.set(-5.2, FLOORS[1] + 0.55, -4.8);
  g.add(X.product("4G温湿度", 2));
  g.userData.tag = tag(g, "4G 温湿度", [0, 0.35, 0]);
  focusable(g, { dir: [0.4, 0.6, 1], dist: 1.1, tag: g.userData.tag });
}

// ---------- 屋面：8 台风冷模块（左右两列各 4 台），接管都在朝中间的那一端 ----------
const YB = ROOF + 0.16;
const ROWS = [-3.6, -2.25, -0.9, 0.45];
const XL = -6.0, XR = 0.15; // 左列、右列模块中心
const MODS = [[XL, 1], [XR, -1]].flatMap(([x, e], col) => ROWS.map((z, k) => {
  const m = airCooledModule(world, [x, YB, z], { portEnd: e });
  const n = col * 4 + k + 1;
  m.tagObj = label(m.g, n === 1 ? "风冷模块 1#" : `${n}#`, [0, 2.6, 0], n === 1 ? "tag tag-main" : "tag tag-dim");
  focusable(m.g, { dir: [0.35, 0.45, 1], dist: 5.2, lift: 0.3, tag: m.tagObj });
  m.e = e;
  return m;
}));

// ---------- 屋面：两台冷冻水泵（一用一备），装在回水上：回水立管 → 泵前集管 → 水泵 → 回水总管 → 各模块 ----------
// 泵轴沿 z：进口朝前（+z），出口在泵顶
const PZ = 3.2, PXS = [-3.78, -2.07];
const PUMPS = PXS.map((x, i) => {
  block(world, [x - 0.4, ROOF, PZ - 0.85], [x + 0.4, ROOF + 0.12, PZ + 0.85], MAT.conc);
  const grp = new THREE.Group();
  grp.position.set(x, ROOF, PZ);
  grp.rotation.y = -Math.PI / 2; // 局部 +x → 世界 +z
  world.add(grp);
  const p = pump(grp, [0, 0, 0], { plinth: false });
  const W = ([lx, ly, lz]) => [x - lz, ROOF + ly, PZ + lx];
  const rec = { g: grp, ready: p.ready, x, inlet: W(p.inlet), outlet: W(p.outlet) };
  rec.tagObj = label(world, `冷冻水泵 ${i + 1}#${i ? "（备用）" : ""}`, [x, ROOF + 1.3, PZ + 0.4], "tag tag-dim");
  focusable(grp, { dir: [0.6, 0.55, 1], dist: 3.2, tag: rec.tagObj });
  return rec;
});

// ---------- 屋面水管（照俯视布置图） ----------
// 出水（蓝）在上一层 HS，回水（橙）在下一层 HR：回水支管从出水总管底下穿过去，两种管子不在同一层交叉
const HS = ROOF + 1.4, HR = ROOF + 1.0;
const XBL = -4.15, XO = -2.9, XBR = -2.0; // 左出水总管、回水总管、右出水总管
const ZTOP = -4.35, ZSPLIT = 1.4, ZOUT = 1.6, ZM = 4.45;
const ROW_S = (m) => m.ports.sup[2], ROW_R = (m) => m.ports.ret[2];
const LEFT = MODS.filter((m) => m.e > 0), RIGHT = MODS.filter((m) => m.e < 0);
// 出水：左总管从上头绕过回水总管接右总管，右总管一直接到右列最后一台；左总管往前出去，经楼前左侧的出水立管下楼
const leg = (m, port, y) => { const xr = m.ports[port][0] + m.e * 0.27; return [m.ports[port], [xr, m.ports[port][1], m.ports[port][2]], [xr, y, m.ports[port][2]]]; };
// 总管两头的模块（右列最后一台的出水、左列第一台的回水）直接连成一根管子，拐角是连续弯头，不再是两根管子端头对接
pipe(world, [...leg(RIGHT[3], "sup", HS), [XBR, HS, ROW_S(RIGHT[3])], [XBR, HS, ZTOP], [XBL, HS, ZTOP], [XBL, HS, ZOUT], [RISER_S[0], HS, ZOUT], [RISER_S[0], HS, RISER_S[1]], [RISER_S[0], FLOORS[0] + 2.79, RISER_S[1]]], R, SUP);
// 回水：从回水总管往下分给两台泵的出口
pipe(world, [...leg(LEFT[0], "ret", HR), [XO, HR, ROW_R(LEFT[0])], [XO, HR, ZSPLIT]], R, RET);
tee(world, [XO, HR, ZSPLIT], RET, R);
const PUMP_ON = (i) => i === 0;
PUMPS.forEach((P, i) => {
  const o = P.outlet, c = `pump${i}`;
  pipe(world, [o, [o[0], HR, o[2]], [o[0], HR, ZSPLIT], [XO, HR, ZSPLIT]], R, RET, { circuit: c });
  pipe(world, [P.inlet, [P.inlet[0], P.inlet[1], ZM], ...(i ? [] : [[PXS[1], P.inlet[1], ZM]])], R, RET, { circuit: c });
  X.flowing(c, (r) => r.hz > 0 && PUMP_ON(i));
});
// 回水立管上来 → 泵前集管（沿楼前 z = 4.45）→ 两台泵进口
pipe(world, [[RISER_R[0], FLOORS[0] + 2.54, RISER_R[1]], [RISER_R[0], PUMPS[0].inlet[1], RISER_R[1]], [PXS[1], PUMPS[0].inlet[1], ZM]], R, RET);
tee(world, [PXS[1], PUMPS[0].inlet[1], ZM], RET, R);
// 模块支管：先顺着接口方向出来 0.27 m，再竖到本层标高，横着接进总管
MODS.forEach((m, k) => {
  X.flowing(`mod${k}`, (r) => r.hz > 0 && k < r.modules);
  if (m === RIGHT[3] || m === LEFT[0]) {
    const other = m === RIGHT[3] ? ["ret", HR, XO, RET] : ["sup", HS, XBL, SUP];
    pipe(world, [...leg(m, other[0], other[1]), [other[2], other[1], m.ports[other[0]][2]]], RM, other[3], { circuit: `mod${k}` });
    tee(world, [other[2], other[1], m.ports[other[0]][2]], other[3], R);
    return;
  }
  const e = m.e, xr = m.ports.sup[0] + e * 0.27, c = `mod${k}`;
  const xs = e > 0 ? XBL : XBR;
  pipe(world, [m.ports.sup, [xr, m.ports.sup[1], ROW_S(m)], [xr, HS, ROW_S(m)], [xs, HS, ROW_S(m)]], RM, SUP, { circuit: c });
  pipe(world, [m.ports.ret, [xr, m.ports.ret[1], ROW_R(m)], [xr, HR, ROW_R(m)], [XO, HR, ROW_R(m)]], RM, RET, { circuit: c });
  tee(world, [xs, HS, ROW_S(m)], SUP, R);
  tee(world, [XO, HR, ROW_R(m)], RET, R);
});
label(world, "出水管", [RISER_S[0], HS + 0.4, 3.2], "tag tag-dim");
label(world, "回水管", [RISER_R[0], ROOF + 0.9, 3.8], "tag tag-dim");
for (const [x, y, z] of [[RISER_S[0], FLOORS[1] + 1.2, RISER_S[1]], [RISER_R[0], FLOORS[1] + 1.2, RISER_R[1]]]) {
  const g = piece("温度传感器");
  g.position.set(x, y, z);
  pipeSensor(g, [0, 0, 0], { dir: [0, 0, 1] });
  focusable(g, { dir: [1, 0.3, 1], dist: 1.4 });
}
X.pieces["温度传感器"][0].userData.tag = tag(X.pieces["温度传感器"][0], "温度传感器", [0, 0.2, 0.3]);

// ---------- 屋面右前方四台柜：水泵柜、电动阀柜、控制柜、飞奕阀门控制柜 ----------
const CZ = 3.5;
// 四台柜从左到右：1 水泵柜、2 电动阀柜、3 飞奕阀门控制柜（和电动阀柜并排挨着）、4 控制柜；x 为柜中心
const CAB_X = [3.4, 4.6, 5.27, 6.4];
{
  // 水泵柜：同一期配电室 4# 柜（两台变频器 + 端子 + FQ31 / FQ22 模块），门外 2 块电表
  const cab = cabinet({ fly: true, at: [3.4, ROOF, CZ], w: 0.95, h: 2.2, d: 0.65, plate: ["风冷机房", "水泵柜"], name: "水泵柜", near: true, interior: "DUTY-4" });
  markProducts(X, cab, "DUTY-4", { 变频器: `变频器 × 2 · 冷冻水泵 <b data-screen="vfd"></b>` });
  const g = piece("电表", cab.pivot);
  g.position.set(0.95 / 2, 2.2 * 0.42, 0.02);
  g.userData.lift = 0;
  g.add(meterRow(2));
  g.userData.tag = tag(g, "电表 × 2", [0, 0.22, 0.05]);
  // 水泵柜 → 两台水泵电机：柜底出线，贴屋面走到泵前，再接到电机尾部
  pipe(world, [[3.2, ROOF + 0.03, CZ], [3.2, ROOF + 0.03, 2.0], [PXS[0], ROOF + 0.03, 2.0]], 0.02, CABLE);
  // 每台泵一根：沿屋面到泵座后沿，竖上去，水平接进电机尾部端盖（模型加载后从后往前求交找到电机尾部表面）
  const ray = new THREE.Raycaster();
  PUMPS.forEach((P) => P.ready.then(() => {
    P.g.updateMatrixWorld(true);
    const my = ROOF + 0.4;
    ray.set(new THREE.Vector3(P.x, my, 0), new THREE.Vector3(0, 0, 1));
    const hit = ray.intersectObject(P.g, true)[0];
    const mz = hit ? hit.point.z + 0.005 : 2.45;
    pipe(world, [[P.x, ROOF + 0.03, 2.0], [P.x, ROOF + 0.03, 2.25], [P.x, my, 2.25], [P.x, my, mz]], 0.016, CABLE);
  }));
}
{
  // 电动阀柜（按现场照片）：柜内熔断器、总开关、分路开关、10 只接触器、端子排、阻火包；门上 5 列按钮灯，从上到下：开到位绿灯、关到位红灯、开阀绿按钮、关阀红按钮、手动 / 自动旋钮，右边门锁；
  // 前 3 列对应 1F～3F 的电动阀，开着亮绿灯、关着亮红灯，后 2 列备用。门背面按钮后座引线成束走到铰链边
  const VW = 0.65, VH = 0.7;
  const cab = cabinet({ fly: true, at: [CAB_X[1], ROOF + 0.85, CZ], w: VW, h: VH, d: 0.25, stand: 0.85, plate: ["风冷机房", "电动阀柜"], name: "电动阀柜", near: true, interior: "AC-VALVE", face: false });
  const P = cab.pivot, BLACK = new THREE.MeshStandardMaterial({ color: "#1d2124", roughness: 0.5 });
  const RIM = new THREE.MeshStandardMaterial({ color: "#c7cbce", roughness: 0.35, metalness: 0.5 });
  const lens = (c) => new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.35), emissive: c, emissiveIntensity: 0, roughness: 0.35 }); // 灭着是暗色，亮了自发光
  const cx = (j) => 0.1 + j * 0.11, ry = [0.6, 0.5, 0.39, 0.28, 0.16];
  for (let j = 0; j < 5; j++) {
    const lamps = [];
    ["#3fe07a", "#ff3b30"].forEach((c, r) => {
      const y = ry[r];
      cyl(P, 0.019, 0.012, [cx(j), y, 0.026], BLACK, { axis: "z", segments: 24 });
      const m = cyl(P, 0.014, 0.008, [cx(j), y, 0.035], lens(c), { axis: "z", segments: 24 });
      block(P, [cx(j) - 0.015, y + 0.026, 0.02], [cx(j) + 0.015, y + 0.036, 0.021], RIM); // 标签框
      lamps.push(m.material);
    });
    ["#1f9a4c", "#c8302a"].forEach((c, r) => {
      const y = ry[2 + r];
      cyl(P, 0.019, 0.01, [cx(j), y, 0.025], RIM, { axis: "z", segments: 24 });
      cyl(P, 0.015, 0.014, [cx(j), y, 0.035], new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }), { axis: "z", segments: 24 });
      block(P, [cx(j) - 0.015, y + 0.026, 0.02], [cx(j) + 0.015, y + 0.036, 0.021], RIM);
    });
    cyl(P, 0.019, 0.012, [cx(j), ry[4], 0.026], BLACK, { axis: "z", segments: 24 });
    block(P, [cx(j) - 0.005, ry[4] - 0.016, 0.03], [cx(j) + 0.005, ry[4] + 0.016, 0.046], BLACK); // 旋钮把手
    block(P, [cx(j) - 0.015, ry[4] + 0.026, 0.02], [cx(j) + 0.015, ry[4] + 0.036, 0.021], RIM);
    if (j < 3) VALVE_LAMPS.push(lamps);
    // 门背面：每个按钮灯的后座 + 引线，沿列往上收进线束
    for (const y of ry) block(P, [cx(j) - 0.016, y - 0.016, -0.03], [cx(j) + 0.016, y + 0.016, 0], BLACK);
    pipe(P, [[cx(j) + 0.022, ry[4], -0.012], [cx(j) + 0.022, VH - 0.05, -0.012], [0.03, VH - 0.05, -0.012], [0.03, 0.1, -0.012]], 0.004, CABLE);
  }
  pipe(P, [[0.03, VH - 0.05, -0.02], [0.03, 0.08, -0.02]], 0.011, CABLE); // 缠绕管线束（沿铰链边往下进柜）
  block(P, [VW - 0.05, VH * 0.42, 0.02], [VW - 0.03, VH * 0.42 + 0.09, 0.04], BLACK); // 门锁
  cyl(P, 0.008, 0.006, [VW - 0.04, VH * 0.42 + 0.06, 0.043], RIM, { axis: "z", segments: 16 });
}
{
  // 飞奕阀门控制柜：FQ31-TX、FQ22（KZ + 4~20mA 输入 / 输出子模块）、FQ31-TX，另配 2 台模拟量输入模块；柜门同其他控制柜
  const cab = cabinet({ fly: true, at: [CAB_X[2], ROOF + 0.85, CZ], w: 0.65, h: 0.7, d: 0.25, stand: 0.85, plate: ["飞奕", "阀门控制柜"], name: "飞奕阀门控制柜", near: true, tagY: 0.24, interior: "AC-FYV" });
  markProducts(X, cab, "AC-FYV");
}
{
  // 控制柜：同一期 2# 智能模块控制柜，第一排 3 个 FQ31 换成 FQ11 + 2 台 W01G（侧立装）
  const cab = cabinet({ fly: true, at: [CAB_X[3], ROOF + 0.6, CZ], w: 0.975, h: 1.3, d: 0.26, stand: 0.6, plate: ["风冷机房", "控制柜"], name: "控制柜", near: true, interior: "AC-CTRL" });
  // 四台柜之间的通讯 / 控制线：每台柜底出线落到屋面，往柜后走到 z = 3.05，沿柜后贴屋面串成一路
  const ZT = 3.05, YC = ROOF + 0.03;
  [[CAB_X[0] + 0.2, ROOF + 0.02, CZ - 0.325], [CAB_X[1], ROOF + 0.85, CZ], [CAB_X[2], ROOF + 0.85, CZ], [CAB_X[3], ROOF + 0.6, CZ]].forEach(([x, y, z]) => pipe(world, [[x, y, z], [x, YC, z], [x, YC, ZT]], 0.014, CABLE));
  pipe(world, [[CAB_X[0] + 0.2, YC, ZT], [CAB_X[3], YC, ZT]], 0.018, CABLE);
  markProducts(X, cab, "AC-CTRL", { W01G: `W01G 水机控制器 × 2 <b data-screen="w01"></b>` });
}

// ---------- 动画 ----------
const fans = MODS.flatMap((m, i) => m.rotors.map((rotor) => ({ rotor, i, v: 0 })));
const open = VALVES.map(() => 1);
onFrame((dt, r, st) => {
  // 镜头拉到屋面柜子前时，栏杆正好挡在镜头和柜子之间：镜头在楼前、离屋面不高时把屋面前沿栏杆藏起来
  const cam = X.camera.position;
  BLD.parapet.visible = !(cam.z > Z1 - 0.3 && cam.y < ROOF + 3);
  for (const f of fans) (f.v = ease(f.v, f.i < r.modules ? 9 : 0, dt, 1.2)), (f.rotor.rotation.y += f.v * dt);
  VALVES.forEach((p, i) => ((open[i] = ease(open[i], r.valves[i] ? 1 : 0, dt, 0.6)), (p.rotation.y = (1 - open[i]) * (Math.PI / 2))));
  VALVE_LAMPS.forEach(([g, red], i) => ((g.emissiveIntensity = r.valves[i] ? 1.8 : 0), (red.emissiveIntensity = r.valves[i] ? 0 : 1.8)));
  FCUS.forEach((f, i) => {
    const on = st.rooms[i] && r.pumpOn;
    f.led.material.emissiveIntensity = on ? 2 : 0;
    f.air(dt, on);
  });
});
FLOORS.forEach((_, i) => X.flowing(`room${i}`, (r) => r.pumpOn && r.valves[i]));
PUMPS.forEach((p, i) => X.running(p.g, (r) => r.hz > 0 && PUMP_ON(i), { on: "#2f6fd8" }));
MODS.forEach((m, k) => X.running(m.g, (r) => k < r.modules));
FCUS.forEach((f, i) => X.running(f.g, (r, st) => st.rooms[i] && r.pumpOn));
X.start();
