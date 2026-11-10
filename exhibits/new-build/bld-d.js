// 01 新建项目群控 · D 楼：照 03 风冷模块类小机房原样搬过来（2026-11-06 用户：「风冷模块类小机房这个场景，我看你落下了很多东西，比如电表箱什么的，为什么不带过来」）。
// 楼体、客房、屋面布置、管路、四台柜都照 exhibits/air-cooled/main.js 的「总览」方案：
//   剖开的 3 层小楼，每层一间客房：卧式暗装风机盘管 + F18G，回水支管电动阀 + FQ71A 阀门控制器；1F 客房后墙一台 4G 温湿度；
//   屋面左右两列各 4 台风冷模块（共 8 台，接管朝中间），中间两根出水总管、一根回水总管，回水先经两台冷冻水泵（一用一备）再分给各模块，模块进水支管上各一台电动阀；
//   屋面右前方一排四台柜：水泵柜（两台变频器 + FQ24，门外两块电表）、电动阀柜（门上一排开 / 关按钮灯）、飞奕阀门控制柜（FQ31 / FQ22 模块）、控制柜（FQ11 + 两台 W01G）。
// 没带过来的：03 方案 1～5 的分步演示（demo.js、demo2.js）；03 方案 1 里装在 8# 模块电控箱里的那台 W01G（只在那个方案出现）。
// 坐标：组内照 03 原坐标（米），整组挪到园区后排（gx, gz）。
import { THREE } from "./kit/exhibit-kit.js";
import { M as MAT, SUP, RET, DRAIN, CABLE, building, airCooledModule, pump, ceilingFcu, pipeSensor, tee, pipe, block, cyl, mat, label } from "./kit/equipment.js";
import { hotelRoom } from "./plans/room-kit.js"; // 酒店客房（11-09 01-1）
import { markProducts } from "./p1-cabinets.js";
import { eValve } from "./valve-glb.js";
import { meterRow } from "./waitanyuan-parts.js";

export const D_SIZE = { x0: -7.8, x1: 8.4, z0: -5, z1: 5 };

export function mountD(X, { FLOORS, GRADE, dropWall, gx, gz }) {
  const { world, piece, tag, cabinet, din, focusable, airFlow, onFrame } = X;
  const DG = new THREE.Group();
  DG.name = "D 楼组";
  DG.position.set(gx, 0, gz);
  world.add(DG);
  DG.updateMatrixWorld(true);
  const W = (p) => DG.localToWorld(new THREE.Vector3(...p)).toArray();
  const air = (p, o) => airFlow(W(p), o); // 送风流线要世界坐标

  const { x0: X0, x1: X1, z0: Z0, z1: Z1 } = D_SIZE;
  const FL = FLOORS.slice(0, 3), ROOF = FLOORS[3];
  const R = 0.09, RB = 0.05, RM = 0.06; // 总管、楼层支管、模块支管
  const RISER_S = [-6.75, 4.45], RISER_R = [0.95, 4.45], RISER_D = [0.2, -4.7]; // 出水（供水）立管、回水立管：都在楼前沿；冷凝水立管
  // 楼体：落在室外地坪上，1F 楼板下实心基础；后墙做成镜头转到楼后面时会落下的墙（同园区其他楼）
  const BG = new THREE.Group();
  BG.position.y = GRADE;
  DG.add(BG);
  const BLD = building(BG, { x0: X0, x1: X1, z0: Z0, z1: Z1, floors: FL.map((y) => ({ y: y - GRADE })), roof: ROOF - GRADE, b1: false, back: false });
  block(BG, [X0 - 0.19, 0.001, Z0 + 0.001], [X1 - 0.01, FL[0] - GRADE - 0.25, Z1 - 0.01], MAT.conc); // 比 03 往里收 1 厘米：03 原来和西墙、后墙同一个面，会闪
  const LV = [GRADE, ...FL, ROOF, ROOF + 0.9];
  for (let k = 0; k < LV.length - 1; k++) dropWall([[[X0 - 0.2 + gx, LV[k], Z0 - 0.2 + gz], [X1 + gx, LV[k + 1], Z0 + gz]]], (cam) => cam.z < Z0 + gz - 0.2, MAT.wall, LV[k]);
  const LBL = label(DG, "D 楼 · 风冷模块类小机房", [-2.7, ROOF + 3.4, 1.5], "tag tag-main"); // 楼名长，往西挪 3 米，全景里不压 E 楼楼名
  [["1F · 客房", FL[0]], ["2F · 客房", FL[1]], ["3F · 客房", FL[2]], ["屋面 · 主机", ROOF]].forEach(([t, y]) => label(DG, t, [X0 - 0.2, y + 0.35, Z1 - 0.1], "tag tag-floor"));

  // ---------- 客房：卧式暗装风机盘管 + F18G ----------
  // 风盘靠后墙，接管朝 +x；供水从楼前的出水立管沿 z = -3.6 走过来，回水沿 x = -0.3（低一层）回到楼前的回水立管
  const FCUS = [], VALVES = [], VALVE_LAMPS = [];
  FL.forEach((y, i) => {
    hotelRoom(DG, -4.8, y, Z0, { floor: [X0 + 4.8, X1 + 4.8, Z1 - Z0 - 0.2], partition: null, desk: { dx: 2.8 }, lounge: { dx: 6.0, dz: 2.8 }, wardrobe: false }); // 11-10 用户：木地板、墙裙、墙布铺满整层（照 C 楼），前沿留 0.2 m 楼板边，不要隔墙；沙发摆到东边那半层。留空：F18G x -2.3、1F 后墙 4G 温湿度 x -5.2 离地 1.45 m（床头柜台灯只到 1.0 m）、回水管和 FQ71A 在 x -0.3 一带；冷凝水立管在 z -4.7，不碰墙布
    const fcu = ceilingFcu(DG, [-1.5, y, -4.65]);
    fcu.air = air(fcu.outlet);
    FCUS.push(fcu);
    focusable(fcu.g, { dir: [0.3, -0.25, 1], dist: 3, lift: -0.4 });
    const yp = fcu.supPort[1], circuit = `d-room${i}`;
    pipe(DG, [[RISER_S[0], yp, RISER_S[1]], [RISER_S[0], yp, -3.6], [-0.6, yp, -3.6], [-0.6, yp, fcu.supPort[2]], fcu.supPort], RB, SUP, { circuit });
    // 回水比供水低 0.25 m 走，从供水的竖向那段底下穿过去
    const yr = yp - 0.25;
    pipe(DG, [fcu.retPort, [-0.75, yp, fcu.retPort[2]], [-0.75, yr, fcu.retPort[2]], [-0.3, yr, fcu.retPort[2]], [-0.3, yr, RISER_R[1]], [RISER_R[0], yr, RISER_R[1]]], RB, RET, { circuit });
    tee(DG, [RISER_S[0], yp, RISER_S[1]], SUP, R);
    tee(DG, [RISER_R[0], yr, RISER_R[1]], RET, R);
    X.flowing(circuit, () => true);
    // 回水电动阀（飞奕百宝箱电动蝶阀模型）；FQ71A 阀门控制器挂在执行器旁边
    VALVES.push(eValve(DG, [-0.3, yr, 0], "z", RB));
    const g = piece("FQ71A", DG);
    g.position.set(-0.3 + 0.16, yr + 0.1, 0);
    g.rotation.y = Math.PI / 2;
    g.add(X.product("FQ71A", 1.0));
    if (i === 1) g.userData.tag = tag(g, "FQ71A 阀门控制器", [0, 0.25, 0]);
    focusable(g, { dir: [1, 0.5, 0.8], dist: 1.2, tag: g.userData.tag });
    pipe(DG, [fcu.drain, [fcu.drain[0], y + 2.5, -4.7], [RISER_D[0], y + 2.5, RISER_D[1]]], 0.025, DRAIN);
    block(DG, [-2.38, y + 1.35, Z0], [-2.22, y + 1.51, Z0 + 0.01], MAT.panel);
    const t = piece("F18G", DG);
    t.position.set(-2.3, y + 1.33, Z0 + 0.01);
    t.add(X.product("F18G", 1.6));
    t.userData.label = tag(t, `F18G <b data-screen="d18">26 ℃</b>`, [0, 0.32, 0.05]);
    focusable(t, { dir: [0.15, 0.1, 1], dist: 0.9, tag: t.userData.label });
  });
  pipe(DG, [[RISER_D[0], FL[2] + 2.5, RISER_D[1]], [RISER_D[0], FL[0] - 0.25, RISER_D[1]]], 0.035, DRAIN);
  label(DG, "冷凝水立管", [RISER_D[0], FL[0] + 1.6, RISER_D[1]], "tag tag-dim");
  {
    // 4G 温湿度装在 1F 典型房间的后墙上（03 方案 3 用它代表整栋楼的室温）
    const g = piece("4G温湿度", DG);
    g.position.set(-5.2, FL[0] + 1.45, -4.92);
    g.add(X.product("4G温湿度", 2));
    // 24V 供电（11-06 用户：4G 温湿度除了能效检测用电池款，其他都要 24V 供电）：床头左边墙上一个插座，插 24V 电源适配器，线贴墙上到机身底边
    //   画在 4G 温湿度件上，方案里没有它时一起不显示
    {
      const yb = FL[0] + 1.45, P = (x, y, z) => [x + 5.2, y - yb, z + 4.92];
      block(g, P(-5.245, FL[0] + 0.28, Z0), P(-5.155, FL[0] + 0.37, Z0 + 0.012), mat("#dcdad3", { rough: 0.5 })); // 86 插座面板（比墙暗一点，看得出来）
      block(g, P(-5.225, FL[0] + 0.27, Z0 + 0.01), P(-5.175, FL[0] + 0.34, Z0 + 0.05), mat("#2a2d30", { rough: 0.5 })); // 24V 电源适配器
      pipe(g, [P(-5.2, FL[0] + 0.34, Z0 + 0.03), P(-5.2, yb + 0.045, Z0 + 0.03), P(-5.2, yb + 0.045, -4.9), P(-5.2, yb + 0.075, -4.9)], 0.0045, "#1e2124"); // 进机身底边正中的出线口
      label(g, "24V 电源适配器", P(-4.98, FL[0] + 0.32, Z0 + 0.05), "tag tag-dim");
    }
    g.userData.tag = tag(g, `4G 温湿度 <b data-screen="d4g"></b>`, [0, 0.35, 0]);
    focusable(g, { dir: [0.4, 0.6, 1], dist: 1.1, tag: g.userData.tag });
  }

  // ---------- 屋面：8 台风冷模块（左右两列各 4 台），接管都在朝中间的那一端 ----------
  const YB = ROOF + 0.16;
  const ROWS = [-3.6, -2.25, -0.9, 0.45];
  const XL = -6.0, XR = 0.15; // 左列、右列模块中心
  const MODS = [[XL, 1], [XR, -1]].flatMap(([x, e], col) => ROWS.map((z, k) => {
    const m = airCooledModule(DG, [x, YB, z], { portEnd: e });
    const n = col * 4 + k + 1;
    m.n = n;
    m.tagObj = label(m.g, n === 1 ? "风冷模块 1#" : `${n}#`, [0, 2.6, 0], n === 1 ? "tag tag-main" : "tag tag-dim");
    focusable(m.g, { dir: [0.35, 0.45, 1], dist: 5.2, lift: 0.3, tag: m.tagObj });
    m.e = e;
    return m;
  }));

  // ---------- 屋面：两台冷冻水泵（一用一备），装在回水上：回水立管 → 泵前集管 → 水泵 → 回水总管 → 各模块 ----------
  // 泵轴沿 z：进口朝前（+z），出口在泵顶
  const PZ = 3.2, PXS = [-3.78, -2.07];
  const PUMPS = PXS.map((x, i) => {
    block(DG, [x - 0.4, ROOF, PZ - 0.85], [x + 0.4, ROOF + 0.12, PZ + 0.85], MAT.conc);
    const grp = new THREE.Group();
    grp.position.set(x, ROOF, PZ);
    grp.rotation.y = -Math.PI / 2; // 局部 +x → 世界 +z
    DG.add(grp);
    const p = pump(grp, [0, 0, 0], { plinth: false });
    const Wp = ([lx, ly, lz]) => [x - lz, ROOF + ly, PZ + lx];
    const rec = { g: grp, ready: p.ready, x, inlet: Wp(p.inlet), outlet: Wp(p.outlet) };
    rec.tagObj = label(DG, `冷冻水泵 ${i + 1}#${i ? "（备用）" : ""}`, [x, ROOF + 1.3, PZ + 0.4], "tag tag-dim");
    focusable(grp, { dir: [0.6, 0.55, 1], dist: 3.2, tag: rec.tagObj });
    X.running(grp, () => i === 0, { on: "#2f6fd8" });
    return rec;
  });

  // ---------- 屋面水管（照 03 的俯视布置图） ----------
  // 出水（蓝）在上一层 HS，回水（橙）在下一层 HR：回水支管从出水总管底下穿过去，两种管子不在同一层交叉
  const HS = ROOF + 1.4, HR = ROOF + 1.0;
  const XBL = -4.15, XO = -2.9, XBR = -2.0; // 左出水总管、回水总管、右出水总管
  const ZTOP = -4.35, ZSPLIT = 1.4, ZOUT = 1.6, ZM = 4.45;
  const ROW_S = (m) => m.ports.sup[2], ROW_R = (m) => m.ports.ret[2];
  const LEFT = MODS.filter((m) => m.e > 0), RIGHT = MODS.filter((m) => m.e < 0);
  const capZ = (at, color) => cyl(DG, R * 1.2, 0.04, at, mat(color, { rough: 0.4 }), { axis: "z", segments: 20 });
  const ZS0 = ROW_S(RIGHT[3]) + 0.3, ZR0 = ROW_R(LEFT[0]) - 0.3; // 出水总管、回水总管封堵的那一头
  pipe(DG, [[XBR, HS, ZS0], [XBR, HS, ZTOP], [XBL, HS, ZTOP], [XBL, HS, ZOUT], [RISER_S[0], HS, ZOUT], [RISER_S[0], HS, RISER_S[1]], [RISER_S[0], FL[0] + 2.79, RISER_S[1]]], R, SUP);
  capZ([XBR, HS, ZS0 + 0.02], SUP);
  pipe(DG, [[XO, HR, ZSPLIT], [XO, HR, ZR0]], R, RET);
  capZ([XO, HR, ZR0 - 0.02], RET);
  tee(DG, [XO, HR, ZSPLIT], RET, R);
  PUMPS.forEach((P, i) => {
    const o = P.outlet, c = `d-pump${i}`;
    pipe(DG, [o, [o[0], HR, o[2]], [o[0], HR, ZSPLIT], [XO, HR, ZSPLIT]], R, RET, { circuit: c });
    pipe(DG, [...(i ? [] : [[PXS[1], P.inlet[1], ZM]]), [P.inlet[0], P.inlet[1], ZM], P.inlet], R, RET, { circuit: c });
    X.flowing(c, () => i === 0);
  });
  pipe(DG, [[RISER_R[0], FL[0] + 2.54, RISER_R[1]], [RISER_R[0], PUMPS[0].inlet[1], RISER_R[1]], [PXS[1], PUMPS[0].inlet[1], ZM]], R, RET);
  tee(DG, [PXS[1], PUMPS[0].inlet[1], ZM], RET, R);
  // 模块支管：先顺着接口方向出来 0.27 m，再竖到本层标高，横着接进总管；进水（回水支管）上各一台电动阀
  MODS.forEach((m) => {
    const e = m.e, xr = m.ports.sup[0] + e * 0.27, c = `d-mod${m.n}`;
    const xs = e > 0 ? XBL : XBR;
    pipe(DG, [m.ports.sup, [xr, m.ports.sup[1], ROW_S(m)], [xr, HS, ROW_S(m)], [xs, HS, ROW_S(m)]], RM, SUP, { circuit: c });
    pipe(DG, [[XO, HR, ROW_R(m)], [xr, HR, ROW_R(m)], [xr, m.ports.ret[1], ROW_R(m)], m.ports.ret], RM, RET, { circuit: c });
    tee(DG, [xs, HS, ROW_S(m)], SUP, R);
    tee(DG, [XO, HR, ROW_R(m)], RET, R);
    m.valve = eValve(DG, [e > 0 ? -3.5 : -1.7, HR, ROW_R(m)], "x", RM);
  });
  label(DG, "出水管", [RISER_S[0], HS + 0.4, 3.2], "tag tag-dim");
  label(DG, "回水管", [RISER_R[0], ROOF + 0.9, 3.8], "tag tag-dim");
  [[RISER_S[0], FL[1] + 1.2, RISER_S[1], "出水温度"], [RISER_R[0], FL[1] + 1.2, RISER_R[1], "回水温度"]].forEach(([x, y, z, name]) => {
    const g = piece("温度传感器", DG);
    g.position.set(x, y, z);
    pipeSensor(g, [0, 0, 0], { dir: [0, 0, 1] });
    g.userData.tag = tag(g, name, [0, 0.2, 0.3]);
    focusable(g, { dir: [1, 0.3, 1], dist: 1.4, tag: g.userData.tag });
  });

  // ---------- 屋面右前方四台柜：水泵柜、电动阀柜、飞奕阀门控制柜（和电动阀柜并排挨着）、控制柜 ----------
  const CZ = 3.5, CAB_X = [3.4, 4.6, 5.27, 6.4];
  const CABS = [];
  {
    // 水泵柜：同一期配电室 4# 柜（两台变频器 + 端子 + FQ31 / FQ22 模块），门外 2 块电表；FQ24 装在端子排右边空位，接变频器
    const cab = cabinet({ parent: DG, fly: true, at: [CAB_X[0], ROOF, CZ], w: 0.95, h: 2.2, d: 0.65, plate: ["风冷机房", "水泵柜"], name: "水泵柜", near: true, interior: "DUTY-4" });
    CABS.push(cab);
    markProducts(X, cab, "DUTY-4", { 变频器: `变频器 × 2 · 冷冻水泵 <b data-screen="dvfd"></b>` });
    const g = piece("电表", cab.pivot);
    g.position.set(0.95 / 2, 2.2 * 0.42, 0.02);
    g.userData.lift = 0;
    g.add(meterRow(2));
    g.userData.tag = tag(g, "电表 × 2 · 水泵用电", [0, 0.22, 0.05]);
    din(cab, "FQ24", [0.3, 0.68], { scale: 1.4, text: "FQ24 电机控制器 · 接变频器", labelAt: [0, 0.18, 0.12] });
    // 水泵柜 → 两台水泵电机：柜底出线，贴屋面走到泵前，再接到电机尾部（模型加载后从后往前求交找到电机尾部表面）
    pipe(DG, [[3.2, ROOF + 0.03, CZ], [3.2, ROOF + 0.03, 2.0], [PXS[0], ROOF + 0.03, 2.0]], 0.02, CABLE);
    const ray = new THREE.Raycaster();
    PUMPS.forEach((P) => P.ready.then(() => {
      P.g.updateMatrixWorld(true);
      const my = ROOF + 0.4;
      ray.set(new THREE.Vector3(...W([P.x, my, 0])), new THREE.Vector3(0, 0, 1));
      const hit = ray.intersectObject(P.g, true)[0];
      const mz = hit ? hit.point.z - gz + 0.005 : 2.45;
      pipe(DG, [[P.x, ROOF + 0.03, 2.0], [P.x, ROOF + 0.03, 2.25], [P.x, my, 2.25], [P.x, my, mz]], 0.016, CABLE);
    }));
  }
  {
    // 电动阀柜（按现场照片）：柜内熔断器、总开关、分路开关、10 只接触器、端子排、阻火包；门上 5 列按钮灯，从上到下：开到位绿灯、关到位红灯、开阀绿按钮、关阀红按钮、手动 / 自动旋钮，右边门锁；
    // 前 3 列对应 1F～3F 的电动阀，开着亮绿灯、关着亮红灯，后 2 列备用。门背面按钮后座引线成束走到铰链边
    const VW = 0.65, VH = 0.7;
    const cab = cabinet({ parent: DG, fly: true, at: [CAB_X[1], ROOF + 0.85, CZ], w: VW, h: VH, d: 0.25, stand: 0.85, plate: ["风冷机房", "电动阀柜"], name: "电动阀柜", near: true, interior: "AC-VALVE", face: false });
    CABS.push(cab);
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
      for (const y of ry) block(P, [cx(j) - 0.016, y - 0.016, -0.03], [cx(j) + 0.016, y + 0.016, 0], BLACK);
      pipe(P, [[cx(j) + 0.022, ry[4], -0.012], [cx(j) + 0.022, VH - 0.05, -0.012], [0.03, VH - 0.05, -0.012], [0.03, 0.1, -0.012]], 0.004, CABLE);
    }
    pipe(P, [[0.03, VH - 0.05, -0.02], [0.03, 0.08, -0.02]], 0.011, CABLE); // 缠绕管线束（沿铰链边往下进柜）
    block(P, [VW - 0.05, VH * 0.42, 0.02], [VW - 0.03, VH * 0.42 + 0.09, 0.04], BLACK); // 门锁
    cyl(P, 0.008, 0.006, [VW - 0.04, VH * 0.42 + 0.06, 0.043], RIM, { axis: "z", segments: 16 });
  }
  {
    // 飞奕阀门控制柜：FQ31-TX、FQ22（KZ + 4~20mA 输入 / 输出子模块）、FQ31-TX，另配 2 台模拟量输入模块
    const cab = cabinet({ parent: DG, fly: true, at: [CAB_X[2], ROOF + 0.85, CZ], w: 0.65, h: 0.7, d: 0.25, stand: 0.85, plate: ["飞奕", "阀门控制柜"], name: "飞奕阀门控制柜", near: true, tagY: 0.24, interior: "AC-FYV" });
    CABS.push(cab);
    markProducts(X, cab, "AC-FYV");
  }
  {
    // 控制柜：同一期 2# 智能模块控制柜，第一排 3 个 FQ31 换成 FQ11 + 2 台 W01G（侧立装）
    const cab = cabinet({ parent: DG, fly: true, at: [CAB_X[3], ROOF + 0.6, CZ], w: 0.845, h: 1.3, d: 0.26, stand: 0.6, plate: ["风冷机房", "控制柜"], name: "控制柜", near: true, interior: "AC-CTRL" });
    CABS.push(cab);
    // 四台柜之间的通讯 / 控制线：每台柜底出线落到屋面，往柜后走到 z = 3.05，沿柜后贴屋面串成一路
    const ZT = 3.05, YC = ROOF + 0.03;
    [[CAB_X[0] + 0.2, ROOF + 0.02, CZ - 0.325], [CAB_X[1], ROOF + 0.85, CZ], [CAB_X[2], ROOF + 0.85, CZ], [CAB_X[3], ROOF + 0.6, CZ]].forEach(([x, y, z]) => pipe(DG, [[x, y, z], [x, YC, z], [x, YC, ZT]], 0.014, CABLE));
    pipe(DG, [[CAB_X[0] + 0.2, YC, ZT], [CAB_X[3], YC, ZT]], 0.018, CABLE);
    markProducts(X, cab, "AC-CTRL", { W01G: `W01G 水机控制器 × 2 <b data-screen="dw01"></b>` });
  }

  // ---------- 演示状态和动画 ----------
  // 开机台数：null = 按室外温度自动（负荷系数 r.k）；2 / 4 / 8 = 演示面板手动选
  const DS = { load: null };
  const ON = (r) => DS.load ?? Math.max(2, Math.min(8, Math.round(8 * r.k)));
  const hz = (r) => 35 + (13 * ON(r)) / 8; // 水泵变频：台数越多频率越高（教学示意 35～48 Hz）
  MODS.forEach((m) => {
    X.running(m.g, (r) => m.n <= ON(r));
    X.flowing(`d-mod${m.n}`, (r) => m.n <= ON(r));
  });
  FCUS.forEach((f) => X.running(f.g, () => true));
  const fans = MODS.flatMap((m) => m.rotors.map((rotor) => ({ rotor, m, v: 9 })));
  const vOpen = MODS.map(() => 1);
  onFrame((dt, r) => {
    // 镜头拉到屋面柜子前时，栏杆正好挡在镜头和柜子之间：镜头在楼前、离屋面不高时把屋面前沿栏杆藏起来（照 03）
    const cam = X.camera.position;
    BLD.parapet.visible = !(cam.z > Z1 + gz - 0.3 && cam.y < ROOF + 3 && Math.abs(cam.x - gx) < 12);
    const n = ON(r);
    for (const f of fans) (f.v += ((f.m.n <= n ? 9 : 0) - f.v) * (1 - Math.exp(-dt / 1.2))), (f.rotor.rotation.y += f.v * dt);
    MODS.forEach((m, i) => ((vOpen[i] += ((m.n <= n ? 1 : 0) - vOpen[i]) * (1 - Math.exp(-dt / 0.6))), m.valve.set(vOpen[i]))); // 停机的模块进水阀关上
    VALVES.forEach((v) => v.set(1));
    VALVE_LAMPS.forEach(([g, red]) => ((g.emissiveIntensity = 1.8), (red.emissiveIntensity = 0)));
    FCUS.forEach((f) => {
      f.led.material.emissiveIntensity = 2;
      f.air(dt, true);
    });
  });

  const fly = (pos, target) => () => X.flyTo(W(pos), W(target));
  return {
    label: LBL,
    devices: [["风冷模块", 8], ["冷冻水泵（D 楼）", 2], ["风机盘管（D 楼）", 3]],
    hud: {
      id: "D", label: LBL, title: "D 楼 · 风冷模块类小机房", dir: [0.42, 0.5, 1],
      sys: "照 03 风冷模块类小机房：屋面 8 台风冷模块 + 两台冷冻水泵（一用一备），四台柜（水泵柜 · 电动阀柜 · 飞奕阀门控制柜 · 控制柜）；三层客房风机盘管，F18G 温控 + FQ71A 管回水电动阀。",
      ops: [
        [["低 · 2 台", () => (DS.load = 2), () => DS.load === 2], ["中 · 4 台", () => (DS.load = 4), () => DS.load === 4], ["高 · 8 台", () => (DS.load = 8), () => DS.load === 8]],
        ["按室外温度自动加减机", () => (DS.load = null), () => DS.load === null],
        ["看屋面 8 台模块和水泵", fly([6.5, ROOF + 9.5, 12.5], [-2.6, ROOF + 1.0, -1.2])],
        ["打开屋面四台柜", () => (CABS.forEach((c) => X.toggle(c, true)), fly([4.9, ROOF + 1.55, 6.9], [4.9, ROOF + 1.0, 3.4])())],
        ["看客房温控器和回水阀", fly([0.8, FL[1] + 1.9, 4.6], [-1.4, FL[1] + 1.6, -2.6])],
      ],
      rows: (r) => [["开机台数", `${ON(r)} / 8 台${DS.load ? "（手动）" : "（自动）"}`], ["出水温度", "7.0 ℃"], ["冷冻水泵", `1# 运行 ${hz(r).toFixed(0)} Hz · 2# 备用`], ["客房电动阀", "3 层全开 · F18G 26 ℃"]],
    },
    screens: (r) => ({ dw01: `${ON(r)} / 8 台 · 出水 7.0 ℃`, dvfd: `${hz(r).toFixed(1)} Hz`, d18: "开 · 26 ℃", d4g: "26.4 ℃ · 55%" }),
    kw: (r) => ON(r) * 14 * Math.min(1, r.k + 0.1) + 7.5,
  };
}
