// 场景 14：生活热水系统。一栋四层酒店，两套热源分管（按技术支持意见）：
// 屋面热泵机房：2 台空气源热泵 + 不锈钢保温水箱 + 2 台热泵循环泵 + 2 台供水泵（一用一备）+ 补水 + 回水电磁阀，往下供 2F～4F 客房（花洒、洗手盆、浴缸）；
//   负荷小时只开 1# 热泵，负荷大了 2# 热泵（辅助热源）自动启动。方案 2 看天气负荷，方案 1、3 看用水负荷。
// B1 锅炉房：燃气热水锅炉一直开着，只管 1F 游泳池加热。1F 泳池吊顶里一台新风机，B25LG 控制开关（三个方案都有，不联动）。
// 方案 2：W03G 贴在两台热泵和锅炉的电控箱上（各一个，不用控制柜）；室外温度三种来源：云端天气预报 / 4G 温湿度 / 普通温湿度传感器 + FQ31。
// 方案 1、3：热泵机房、锅炉房各一台控制柜，各装一个 W03G，加 FQ24（水泵启停联锁）、FQ23S（方案 1，阀门 / 泵状态和开关）、4G 开关（远程通断）。
// 楼体、管线、阀门、传感器、控制柜照 01 号场景的做法；传感器、阀门模型用本目录 waitanyuan-parts.js（从 01 复制）。
// 教学示意参数：每台热泵制热量 40 kW（室外 15 ℃）、28 kW（−5 ℃）；热水负荷：晴 32 kW、寒潮 48 kW、用水低谷 25 kW、高峰 65 kW；
// 水箱设定 55 ℃，方案 2 寒潮时天气联动提到 60 ℃；回水低于 42 ℃ 开回水电磁阀回水箱再加热（技术支持原理图）；泳池 28 ℃。
import { createExhibit, modesOf, ease, THREE } from "./kit/exhibit-kit.js";
import { sensorModel, valveModel } from "./waitanyuan-parts.js";
import { M as MAT, RET, DRAIN, CABLE, building, airCooledModule, ductedUnit, duct, pump, guestRoom, tee, pipe, block, cyl, ball, mat, label } from "./kit/equipment.js";

// 方案清单：矩阵里方案 1（天气联动）写的是 FQ51，技术支持确认应为 FQ31；B25LG（泳池新风机）三个方案都加上。
// 已请主理人改 data/scenarios.json，改好后这里直接用 modesOf("生活热水系统") 即可
// 顺序也和矩阵不同：最全的「整体控制」放第一个，天气联动第二（已请主理人把矩阵顺序一起调）
const RAW = modesOf("生活热水系统").map((m) => ({ ...m, products: [...new Set([...m.products.map((p) => (p === "FQ51" ? "FQ31" : p)), "B25LG"])] }));
const MODES = [RAW[1], RAW[0], RAW[2]].map((m, i) => ({ ...m, id: i + 1 }));
const M_FULL = 1, M_WEATHER = 2, M_LOOP = 3; // 方案号：整体控制 + 辅助热源 / 天气联动 / 水箱温度循环再热
const WATER = "#58b7e6"; // 自来水补水（同 01）
const SUP = "#e0483a"; // 热水供水：红（按技术支持手绘图）。回水沿用橙色 RET
const fmt = (v, d = 1) => v.toFixed(d);
const SRC = ["云端天气预报", "4G 温湿度", "普通温湿度传感器 + FQ31"];

function solve(st) {
  const cold = st.mode === M_WEATHER && st.cold;
  const outdoor = cold ? -5 : 15;
  const unitKw = cold ? 28 : 40;
  const load = st.mode === M_WEATHER ? (cold ? 48 : 32) : st.peak ? 65 : 25;
  const two = load > unitKw; // 1 台不够就开 2 台
  const setT = cold ? 60 : 55;
  const valley = st.mode === M_LOOP && !st.peak;
  const retT = valley ? 39.5 : 46;
  const retOpen = st.mode !== M_LOOP || retT < 42;
  const each = two ? load / 2 : load;
  return {
    two, retOpen, src: st.src,
    flowSpeed: 0.8,
    screens: {
      out: `${outdoor} ℃`,
      tank: `${fmt(setT)} ℃`,
      sup: `${fmt(setT - 1.5)} ℃`,
      pres: "0.38 MPa",
      ret: `${fmt(retT)} ℃`,
      rv: retOpen ? "开 · 回水箱" : "关",
      hp1: `运行 · ${fmt(each, 0)} kW`,
      hp2: two ? `运行 · ${fmt(each, 0)} kW` : "待机",
      load: `负荷 ${load} kW · ${two ? "2 台" : "1 台"}`,
      w03a: `室外 ${outdoor} ℃ → 设定 ${setT} ℃ · ${two ? "2 台" : "1 台"}`,
      w03r: st.mode === M_FULL ? (two ? "用水高峰 · 2# 辅助启动" : "用水低谷 · 1# 运行") : valley ? "回水 39.5 ℃ · 循环再热" : "回水正常",
      w03b: "泳池 28 ℃ · 锅炉运行",
      boiler: "运行 · 泳池加热",
      pool: "28 ℃",
      ptank: "50.0 ℃", // 锅炉把泳池热水箱烧到 50 ℃，再按需送进泳池
      psup: "49 ℃",
      pret: "27 ℃",
      src: SRC[st.src],
      fan: st.fan ? "运行" : "已关",
    },
  };
}

const X = createExhibit({
  modes: MODES,
  state: { cold: false, peak: false, src: 1, fan: true },
  view: { pos: [29, 24, 61], target: [0, 10.8, 0] },
  inputs: [
    { type: "button", key: "cold", label: "室外天气", on: "寒潮 −5 ℃（点击回暖）", off: "晴 15 ℃（点击降温）", only: [M_WEATHER] },
    { type: "choice", key: "src", label: "室外温度来源", options: SRC, only: [M_WEATHER] },
    { type: "button", key: "peak", label: "用水", on: "高峰（点击回到低谷）", off: "低谷（点击模拟高峰）", only: [M_FULL, M_LOOP] },
  ],
  legend: ["热水供水", "热水回水", "自来水补水", "排水", "通讯线"], // 颜色在本场景 kit/exhibit-kit.js 的 LEGEND
  solve,
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

// ---------- 楼体：四层酒店 + B1 锅炉房（标高同 01）；1F 楼板在泳池处开洞，自己画 ----------
const X0 = -8, X1 = 8, Z0 = -3, Z1 = 3;
const FLOORS = [4.25, 7.55, 10.85, 14.15];
const [F1, F2, F3, F4] = FLOORS;
const ROOF = 17.45;
const GRADE = 3.8;
building(world, { x0: X0, x1: X1, z0: Z0, z1: Z1, floors: FLOORS.slice(1).map((y) => ({ y })), roof: ROOF, back: false }); // 后墙在下面做成会落下的墙
const PX0 = -7.4, PX1 = 0.6, PZ0 = -2.4, PZ1 = 2.2, PB = F1 - 1.4; // 泳池池体外沿、池底下沿标高
for (const [a, b] of [[[X0, Z0], [PX0, Z1]], [[PX1, Z0], [X1, Z1]], [[PX0, Z0], [PX1, PZ0]], [[PX0, PZ1], [PX1, Z1]]]) block(world, [a[0], F1 - 0.25, a[1]], [b[0], F1, b[1]], MAT.slab);
// B1 东侧：土层、草皮、地下室外墙（building() 只画西侧）
block(world, [X1 + 0.2, -0.1, Z0 - 2.8], [X1 + 1.4, GRADE, Z1], MAT.soil);
block(world, [X1 + 0.2, GRADE, Z0 - 2.8], [X1 + 1.4, GRADE + 0.06, Z1], MAT.grass);
block(world, [X1, 0, Z0], [X1 + 0.2, GRADE, Z1], MAT.conc);
label(world, "生活热水系统 · 酒店", [0, ROOF + 5.4, 1.5], "tag tag-main");
[["B1 · 锅炉房（泳池加热）", 0], ["1F · 游泳池", F1], ["2F · 客房（花洒）", F2], ["3F · 客房（洗手盆）", F3], ["4F · 客房（浴缸）", F4], ["屋面 · 热泵机房", ROOF]].forEach(([t, y]) => label(world, t, [X0 - 0.2, y + 0.35, Z1 + 0.1], "tag tag-floor"));

// 会自动落下的墙（同 01）：墙面朝向镜头时落到 low，背对时升回整面墙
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
{
  const behind = (cam) => cam.z < Z0 - 0.2;
  dropWall([[[X0 - 0.2, -0.1, Z0 - 2.8], [X1 + 0.2, GRADE, Z0 - 0.2], MAT.soil], [[X0 - 0.2, GRADE, Z0 - 2.8], [X1 + 0.2, GRADE + 0.06, Z0 - 0.2], MAT.grass], [[X0 - 0.2, 0, Z0 - 0.2], [X1 + 0.2, GRADE, Z0], MAT.conc]], behind, MAT.wall, -0.1);
  const LV = [GRADE, ...FLOORS, ROOF, ROOF + 0.9];
  for (let k = 0; k < LV.length - 1; k++) dropWall([[[X0 - 0.2, LV[k], Z0 - 0.2], [X1, LV[k + 1], Z0]]], behind, MAT.wall, LV[k]);
}

// ---------- 通用小件 ----------
const R = 0.08, RH = 0.065, RB = 0.035; // 主管、热泵支管、各层支管半径
const dedupe = (pts) => pts.filter((p, i) => !i || p.some((v, k) => Math.abs(v - pts[i - 1][k]) > 1e-3));
const wire = (pts, parent = world) => pipe(parent, dedupe(pts), 0.01, CABLE);
const cap = (at, axis, color, r = R) => cyl(world, r * 1.2, 0.04, at, mat(color, { rough: 0.4 }), { axis, segments: 20 }); // 管端封堵
const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
// 传感器（同 01）：返回 { g, exit }，exit 为信号线出线口的世界坐标
function sensor(kind, device, at, rot, name) {
  const { g: model, exit } = sensorModel({ sensorKind: kind, ...device });
  const g = new THREE.Group();
  world.add(g);
  g.position.set(...at);
  if (rot) g.quaternion.copy(rot);
  g.add(model);
  g.userData.tag = tag(g, name, [0, 0.62, 0], "tag tag-near");
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.4, tag: g.userData.tag });
  g.updateMatrixWorld(true);
  return { g, exit: g.localToWorld(new THREE.Vector3(...exit)).toArray() };
}
// 阀门（同 01）：axis 为管道走向；带开关指示的阀可按状态亮灭
function valve(at, axis, name, { pipeR = R, indicator = true } = {}) {
  const g = valveModel(pipeR, indicator);
  g.position.set(...at);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const [ax, ay] = { x: [V(1, 0, 0), V(0, 1, 0)], z: [V(0, 0, 1), V(0, 1, 0)], y: [V(0, 1, 0), V(0, 0, 1)] }[axis];
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, ay, ax.clone().cross(ay)));
  g.scale.setScalar(pipeR < 0.06 ? 0.6 : 1);
  world.add(g);
  const tagObj = tag(g, name, [0, 0.75, 0], "tag tag-near");
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: tagObj });
  return g;
}
function setValve(g, open) {
  const ind = g.userData.indicator;
  if (!ind) return;
  ind.group.rotation.y = open ? 0 : Math.PI / 2;
  ind.material.emissiveIntensity = open ? 0.9 : 0;
  ind.material.color.set(open ? "#39d98a" : "#6b7279");
}
// 立式端吸泵：进口朝 +x，出口在顶上
const PL = 1.2;
function hwPump(x, y, z, name, dim = false) {
  block(world, [x - 0.75, y, z - 0.35], [x + 0.7, y + 0.12, z + 0.35], MAT.conc);
  const p = pump(world, [x, y, z], { length: PL, plinth: false });
  const t = label(world, name, [x, y + 1.25, z + 0.2], dim ? "tag tag-dim" : "tag tag-near");
  focusable(p.g, { dir: [0.4, 0.5, 1], dist: 2.6, tag: t });
  return { ...p, x, z };
}
// W03G 还不在产品库里：件名用矩阵写法（方案切换照常装卸），造型先借同系列的 W01G；FQ23S 借 FQ23。
// 主理人把型号加进 data/products.json 后，把借用的型号换回来即可
const W03G_MODEL = "W01G", FQ23S_MODEL = "FQ23";
const borrowed = (cab, name, model, at, opts) => { const g = din(cab, name, at, { id: model, ...opts }); g.userData.pname = name; return g; };
const put = (cab, name, opts) => { const g = din(cab, name, [0, 0], opts); g.userData.pname = name; return g; };
// 柜内产品按行排：每行坐在一根导轨上（rail 为 HW-1 导轨的图纸毫米标高），按当前方案实际装上的件左右居中
const ROWS = [];
const cabRow = (cab, rail, items) => ROWS.push({ cab, rail, items });
const inMode = (g, mode) => MODES[mode - 1].products.includes(g.userData.pname) && (!g.userData.only || g.userData.only.includes(mode));
const _box = new THREE.Box3(), _inv = new THREE.Matrix4();
function layoutRows(mode) {
  for (const { cab, rail, items } of ROWS) {
    const list = [];
    for (const g of items.filter((g) => inMode(g, mode))) {
      g.updateWorldMatrix(true, true);
      _box.setFromObject(g.children[0]).applyMatrix4(_inv.copy(g.matrixWorld).invert()); // 产品造型在件自己坐标里的外框
      if (_box.isEmpty()) return; // 模型还没加载完，下次再排
      list.push({ g, w: _box.max.x - _box.min.x, cx: (_box.max.x + _box.min.x) / 2, cy: (_box.max.y + _box.min.y) / 2, top: _box.max.y, bot: _box.min.y });
    }
    const gap = 0.05, railY = cab.h / 2 + rail * (cab.w / 600);
    let x = -(list.reduce((a, b) => a + b.w, 0) + gap * (list.length - 1)) / 2;
    for (const [i, it] of list.entries()) {
      it.g.position.x = x + it.w / 2 - it.cx;
      const lb = it.g.userData.label; // 同一行相邻两件的标签一上一下，免得叠在一起
      if (lb) lb.position.set(it.cx, i % 2 ? it.bot - 0.05 : it.top + 0.06, 0.15);
      it.g.userData.home = railY - it.cy; // 框架按 home 做装卸动画的上下位置
      x += it.w + gap;
    }
  }
}
// 方案 2：W03G 直接贴在设备电控箱上（每台设备一个），at 为贴装面中心、面朝 +z
function w03gOnDevice(at, screen) {
  const g = piece("W03G");
  g.userData.only = [M_WEATHER];
  g.userData.lift = 0.15;
  g.position.set(...at);
  g.add(X.product(W03G_MODEL, 1.6));
  g.userData.label = tag(g, `W03G <b data-screen="${screen}"></b>`, [0, 0.22, 0.08]);
  return g;
}
// 方案 1、3 才有的控制柜：方案 2 切过去时柜子缩没（连同柜子的信号线）
const CABS = [];
function modeCabinet(opts, wires) {
  const c = cabinet({ fly: true, interior: "HW-1", ...opts }); // 不加 near：柜子标签远看也一直显示
  CABS.push({ c, wires, k: 1 });
  return c;
}

// ================= 屋面热泵机房 =================
const RF = ROOF;
const HPS = [[-5.6, "空气源热泵 1#", 2.75], [-2.4, "空气源热泵 2# · 辅助", 3.4]].map(([cx, name, ty], i) => {
  const cz = -1.6, y0 = RF + 0.22;
  block(world, [cx - 1.5, RF, cz - 0.85], [cx + 1.5, RF + 0.06, cz + 0.85], MAT.conc);
  const u = airCooledModule(world, [cx, y0, cz], { L: 2.6, W: 1.3, H: 2.0 });
  // 热泵自带的接管短节是按空调冷水做的（供水蓝）；这里出的是热水，换成热水供水红
  u.g.traverse((o) => o.isMesh && o.userData.keep && o.material.color.getHexString() === "2f7fe0" && (o.material = mat(SUP, { rough: 0.4 })));
  const t = tag(world, `${name} <b data-screen="hp${i + 1}"></b>`, [cx, RF + ty, cz], "tag tag-main");
  focusable(u.g, { dir: [0.4, 0.45, 1], dist: 6, tag: t });
  // 电控箱（+x 端侧面）正面贴 W03G（方案 2）
  w03gOnDevice([cx + 1.41, y0 + 1.47, cz + 0.445], "w03a");
  return { ...u, cx, cz, y0, v: 0 };
});
X.running(HPS[1].g, (r) => r.two);

// 不锈钢保温水箱
const TX = 1.6, TZ = -1.7, TR = 0.85, TY0 = RF + 0.3, TY1 = RF + 2.4;
const TANK = new THREE.Group();
world.add(TANK);
{
  const ss = mat("#d4d9dd", { rough: 0.3, metal: 0.55 });
  block(world, [TX - 1.05, RF, TZ - 1.05], [TX + 1.05, RF + 0.1, TZ + 1.05], MAT.conc);
  for (const a of [0.25, 0.75, 1.25, 1.75]) cyl(TANK, 0.05, TY0 - RF - 0.1, [TX + Math.cos(a * Math.PI) * 0.65, (RF + 0.1 + TY0) / 2, TZ + Math.sin(a * Math.PI) * 0.65], MAT.steel, { segments: 10 });
  cyl(TANK, TR, TY1 - TY0, [TX, (TY0 + TY1) / 2, TZ], ss, { segments: 48 });
  for (const y of [0.6, 1.2, 1.8]) cyl(TANK, TR + 0.012, 0.04, [TX, TY0 + y, TZ], MAT.steel, { segments: 48 });
  cyl(TANK, TR, 0.2, [TX, TY1 + 0.1, TZ], ss, { segments: 48, r2: 0.35 });
  cyl(TANK, 0.2, 0.08, [TX, TY1 + 0.24, TZ], MAT.steel, { segments: 24 }); // 人孔
}
const tankTag = tag(world, `不锈钢保温水箱 <b data-screen="tank"></b>`, [TX, RF + 4.05, TZ + 0.5], "tag tag-main");
focusable(TANK, { dir: [0.3, 0.35, 1], dist: 4.5, tag: tankTag });
const T_W_LO = [TX - TR, RF + 0.45, TZ], T_W_HI = [TX - TR, RF + 1.9, TZ], T_OUT = [TX, RF + 0.4, TZ + TR];
const T_RET = [TX + 0.35, TY1 + 0.14, TZ - 0.2], T_FILL = [TX - 0.35, TY1 + 0.14, TZ - 0.2];

// 热泵循环：水箱下部 → 吸水总管 → 两台热泵循环泵 → 热泵进水口；热泵出水 → 热泵供水总管 → 水箱上部
const HPP = HPS.map((u, i) => hwPump(u.ports.ret[0] - 0.152, RF, 1.3, `热泵循环泵 ${i + 1}#`, i > 0));
const YS = RF + 0.45, YH = RF + 1.5, ZS = 0.7, ZH = -0.25;
pipe(world, [T_W_LO, [0.2, YS, TZ], [0.2, YS, ZS], [HPP[0].inlet[0] + 0.35, YS, ZS]], R, RET);
label(world, "热泵吸水总管", [-2.6, YS + 0.3, ZS + 0.1], "tag tag-dim");
pipe(world, [[HPS[0].ports.sup[0] - 0.25, YH, ZH], [0.4, YH, ZH], [0.4, YH, TZ], [0.4, T_W_HI[1], TZ], T_W_HI], R, SUP);
cap([HPS[0].ports.sup[0] - 0.27, YH, ZH], "x", SUP);
label(world, "热泵供水总管", [-2.0, YH + 0.3, ZH], "tag tag-dim");
HPS.forEach((u, i) => {
  const P = HPP[i], c = `hp${i + 1}`, xb = P.inlet[0] + 0.35, ox = P.outlet[0];
  pipe(world, [[xb, YS, ZS], [xb, YS, P.z], [xb, P.inlet[1], P.z], P.inlet], RH, RET, { circuit: c });
  tee(world, [xb, YS, ZS], RET, R);
  pipe(world, [P.outlet, [ox, YS + 0.23, P.outlet[2]], [ox, YS + 0.23, -0.55], [ox, u.ports.ret[1], -0.55], u.ports.ret], RH, RET, { circuit: c });
  pipe(world, [u.ports.sup, [u.ports.sup[0], u.ports.sup[1], ZH], [u.ports.sup[0], YH, ZH]], RH, SUP, { circuit: c });
  tee(world, [u.ports.sup[0], YH, ZH], SUP, R);
  X.flowing(c, (r) => !i || r.two);
  X.running(P.g, (r) => !i || r.two, { on: "#2f6fd8" });
});

// 供水：水箱正面出水 → 两台供水泵（1# 运行、2# 备用）→ 供水总管 → 热水供水立管往下
const RS = [6.2, -2.5], RR = [6.6, -2.5], WR = [7.2, -2.8]; // 管井：热水供水立管、回水立管、自来水补水立管
const SP = [[0.3, "供水泵 1#"], [1.5, "供水泵 2#（备用）"]].map(([z, n], i) => ({ ...hwPump(3.4, RF, z, n, i > 0), on: !i }));
const SX = SP[0].inlet[0] + 0.4, DX = SP[0].outlet[0], DY = RF + 1.2, ZM = 0.9;
pipe(world, [T_OUT, [TX, T_OUT[1], ZM], [SX, T_OUT[1], ZM]], R, SUP);
pipe(world, [[SX, T_OUT[1], SP[0].z - 0.2], [SX, T_OUT[1], SP[1].z + 0.2]], R, SUP); // 吸水总管
tee(world, [SX, T_OUT[1], ZM], SUP, R);
for (const z of [SP[0].z - 0.22, SP[1].z + 0.22]) cap([SX, T_OUT[1], z], "z", SUP);
for (const [k, P] of SP.entries()) {
  pipe(world, [[SX, P.inlet[1], P.z], P.inlet], RH, SUP, { circuit: `sp${k}` });
  tee(world, [SX, T_OUT[1], P.z], SUP, R);
  pipe(world, [P.outlet, [P.outlet[0], DY, P.outlet[2]]], RH, SUP, { circuit: `sp${k}` });
  tee(world, [DX, DY, P.outlet[2]], SUP, R);
  X.flowing(`sp${k}`, () => P.on);
  X.running(P.g, () => P.on, { on: "#2f6fd8" });
}
const RS_BOT = F2 + 2.8; // 供水立管下到 2F（1F 泳池不走这套）
pipe(world, [[DX, DY, SP[1].outlet[2] + 0.2], [DX, DY, -0.3], [DX, RF + 1.6, -0.3], [RS[0], RF + 1.6, -0.3], [RS[0], RF + 1.6, RS[1]], [RS[0], RS_BOT, RS[1]]], R, SUP);
cap([DX, DY, SP[1].outlet[2] + 0.22], "z", SUP);
label(world, "热水供水总管 · 往下供各层", [5.0, RF + 1.95, -0.3], "tag tag-dim");

// 回水：各层回水 → 回水立管上屋面 → 回水温度 → 回水电磁阀 → 回水箱顶
const YR = RF + 2.95, RR_BOT = F2 + 2.62;
pipe(world, [[RR[0], RR_BOT, RR[1]], [RR[0], YR, RR[1]], [T_RET[0], YR, RR[1]], [T_RET[0], YR, T_RET[2]], T_RET], R, RET, { circuit: "ret" });
X.flowing("ret", (r) => r.retOpen);
const RV = valve([4.0, YR, RR[1]], "x", `回水电磁阀 <b data-screen="rv"></b>`);
label(world, "热水回水管", [3.0, YR + 0.35, RR[1]], "tag tag-dim");

// 自来水补水：B1 西墙进来，过水表，沿 B1 顶板走到管井，补水立管上屋面，过补水电磁阀落进水箱顶
const YF_B1 = 3.72, YF = RF + 2.8;
pipe(world, [[X0, YF_B1, -2.6], [WR[0], YF_B1, -2.6], [WR[0], YF_B1, WR[1]], [WR[0], YF, WR[1]], [T_FILL[0], YF, WR[1]], [T_FILL[0], YF, T_FILL[2]], T_FILL], 0.035, WATER);
sensor("waterMeter", { pipeBelow: 0.2, pipeAbove: 0.2 }, [-6.6, YF_B1, -2.6], Q(0, 0, -Math.PI / 2), "补水水表");
valve([3.6, YF, WR[1]], "x", "补水电磁阀", { pipeR: 0.035 });
label(world, "自来水补水", [-4.5, YF_B1 + 0.25, -2.6], "tag tag-dim");
// 溢水：水箱东侧溢水管落到屋面地漏
pipe(world, [[TX + TR, TY1 - 0.25, TZ], [TX + 1.15, TY1 - 0.25, TZ], [TX + 1.15, RF + 0.04, TZ]], 0.035, DRAIN);
block(world, [TX + 0.97, RF, TZ - 0.18], [TX + 1.33, RF + 0.015, TZ + 0.18], MAT.dark);
label(world, "溢水 · 地漏", [TX + 1.45, RF + 0.5, TZ], "tag tag-dim");

// 管井：三根立管穿各层楼板（隔墙只画 1F～4F）
for (const y of FLOORS) block(world, [5.75, y, Z0], [5.85, y + 3.05, -1.8], MAT.wall);
label(world, "管井 · 热水供 / 回水、补水立管", [6.9, F2 + 0.6, -1.7], "tag tag-dim");

// 屋面线缆槽（贴屋面，同 01 屋面桥架）+ 热泵机房控制柜（落地，方案 1、3）
const TRAY = mat("#9ea5aa", { rough: 0.45, metal: 0.4 });
const TZR = -2.85, YWR = RF + 0.08;
block(world, [-6.9, RF, TZR - 0.1], [5.6, RF + 0.012, TZR + 0.1], TRAY);
for (const s of [-1, 1]) block(world, [-6.9, RF, TZR + s * 0.1 - 0.005], [5.6, RF + 0.08, TZR + s * 0.1 + 0.005], TRAY);
const RW = new THREE.Group(); // 屋面控制柜的信号线（方案 2 没有柜子，一起藏掉）
world.add(RW);
const toTrayR = (from, dx = 0.15) => wire([from, [from[0] + dx, from[1], from[2]], [from[0] + dx, YWR, from[2]], [from[0] + dx, YWR, TZR]], RW);
const CAB_R = modeCabinet({ at: [5.0, RF + 0.45, -2.45], w: 0.78, h: 1.04, d: 0.33, stand: 0.45, plate: ["热泵机房", "控制柜"], name: "热泵机房控制柜" }, RW);
const wRoof = borrowed(CAB_R, "W03G", W03G_MODEL, [0, 0], { scale: 1.4, text: `W03G 主机控制器 <b data-screen="w03r"></b>`, labelAt: [0, 0.26, 0.15] });
wRoof.userData.only = [M_FULL, M_LOOP];
const fRoof = put(CAB_R, "FQ24", { scale: 1.4, text: "FQ24 电机控制器 · 水泵启停联锁", labelAt: [0, 0.2, 0.15] });
const iRoof = borrowed(CAB_R, "FQ23S", FQ23S_MODEL, [0, 0], { scale: 1.4, text: "FQ23S IO 单元 · 阀门 / 泵状态与开关", labelAt: [0, 0.18, 0.15] });
const sRoof = put(CAB_R, "4G开关", { scale: 1.4, text: "4G 空开 · 远程通断", labelAt: [0, 0.18, 0.15] });
cabRow(CAB_R, 280, [wRoof, fRoof]);
cabRow(CAB_R, 10, [iRoof, sRoof]);
wire([[5.0, RF + 0.45, -2.45], [5.0, YWR, -2.45], [5.0, YWR, TZR]], RW);
// 屋面传感器
{
  const a = 0.55;
  const at = [TX + Math.sin(a) * TR, TY0 + 0.9, TZ + Math.cos(a) * TR];
  toTrayR(sensor("temperature", {}, at, new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, a, 0, "YXZ")), `水箱温度 <b data-screen="tank"></b>`).exit, 0.5);
}
for (const [kind, x, name] of [["temperature", 4.6, `热水供水温度 <b data-screen="sup"></b>`], ["pressure", 5.2, `热水供水压力 <b data-screen="pres"></b>`]]) toTrayR(sensor(kind, {}, [x, RF + 1.6 + R, -0.3], null, name).exit);
toTrayR(sensor("temperature", {}, [5.2, YR + R, RR[1]], null, `回水温度 <b data-screen="ret"></b>`).exit);
toTrayR(sensor("temperature", {}, [-0.6, YH + R, ZH], null, "热泵出水温度").exit);
// 设备控制线：两台热泵电控箱、四台泵、两个电磁阀
for (const u of HPS) wire([[u.cx + 1.41, u.y0 + 1.17, u.cz + 0.18], [u.cx + 1.41, YWR, u.cz + 0.18], [u.cx + 1.41, YWR, TZR]], RW);
for (const P of [...HPP, ...SP]) wire([[P.x - 0.45, RF + 0.6, P.z], [P.x - 0.45, YWR, P.z], [P.x - 0.45, YWR, TZR]], RW);
wire([[4.0, YR + 0.45, RR[1]], [4.0, YR + 0.45, -2.75], [4.0, YWR, -2.75], [4.0, YWR, TZR]], RW);
wire([[3.6, YF + 0.3, WR[1]], [3.45, YF + 0.3, WR[1]], [3.45, YWR, WR[1]], [3.45, YWR, TZR]], RW);

// ---------- 方案 2 的室外温度来源（三选一，切换时旧的缩没、新的弹出来） ----------
const SOURCES = [];
const addSource = (g, show, tagObj) => SOURCES.push({ g, show, tag: tagObj, k: show(X.state) ? 1 : 0 });
// ① 云端天气预报：楼顶上空一朵云
{
  const g = new THREE.Group();
  g.position.set(-5.2, RF + 4.6, 0.8);
  world.add(g);
  const cloud = mat("#ffffff", { rough: 0.9 });
  for (const [x, y, z, r] of [[0, 0, 0, 0.55], [0.6, -0.1, 0.1, 0.42], [-0.6, -0.12, 0, 0.4], [0.25, 0.3, 0, 0.4], [-0.3, 0.22, 0.05, 0.35]]) ball(g, r, [x, y, z], cloud);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), new THREE.MeshStandardMaterial({ color: "#ffc54a", emissive: "#ffb020", emissiveIntensity: 0.8 }));
  sun.position.set(0.75, 0.45, -0.3);
  g.add(sun);
  const t = tag(g, `云端天气预报 → W03G <b data-screen="out"></b>`, [0, 0.95, 0]);
  addSource(g, (st) => st.mode === M_WEATHER && st.src === 0, t);
}
// ② 4G 温湿度：屋面立杆（同 01）；方案 1 也有它（固定显示）
const POLE = [-7.2, 1.9];
{
  const outer = piece("4G温湿度");
  outer.position.set(POLE[0], RF, POLE[1]);
  const g = new THREE.Group();
  outer.add(g);
  cyl(g, 0.025, 1.4, [0, 0.7, 0], MAT.steel, { segments: 10 });
  const d = X.product("4G温湿度", 2.4);
  d.position.set(0, 1.3, 0.05);
  g.add(d);
  outer.userData.tag = tag(g, `4G 温湿度 · 室外 <b data-screen="out"></b>`, [0, 1.8, 0]);
  focusable(outer, { dir: [1, 0.3, 0.35], dist: 1.4, lift: 0.55, tag: outer.userData.tag });
  addSource(g, (st) => st.mode !== M_WEATHER || st.src === 1, outer.userData.tag);
}
// ③ 普通温湿度传感器（百叶防辐射罩，不是飞奕产品）+ FQ31 把信号转 4G 发给 W03G
{
  const g = new THREE.Group();
  g.position.set(POLE[0], RF, POLE[1]);
  world.add(g);
  cyl(g, 0.025, 1.5, [0, 0.75, 0], MAT.steel, { segments: 10 });
  const white = mat("#f4f4f2", { rough: 0.6 });
  for (let k = 0; k < 6; k++) cyl(g, 0.11 - k * 0.006, 0.018, [0.14, 1.12 + k * 0.045, 0], white, { segments: 24 }); // 百叶罩
  block(g, [0.025, 1.3, -0.015], [0.14, 1.33, 0.015], MAT.steel);
  const t = tag(g, `普通温湿度传感器 <b data-screen="out"></b>`, [0.14, 1.65, 0], "tag tag-near");
  addSource(g, (st) => st.mode === M_WEATHER && st.src === 2, t);
  // FQ31：挂在立杆上的小防水箱里，线从传感器下来
  const outer = piece("FQ31");
  outer.position.set(POLE[0], RF, POLE[1]);
  const f = new THREE.Group();
  outer.add(f);
  block(f, [-0.1, 0.62, 0.03], [0.1, 0.9, 0.12], mat("#d8dcde", { rough: 0.5 }));
  const m = X.product("FQ31", 1.6);
  m.position.set(0, 0.68, 0.12);
  f.add(m);
  pipe(f, [[0.14, 1.12, 0], [0.14, 0.95, 0], [0.04, 0.95, 0], [0.04, 0.9, 0.06]], 0.006, CABLE);
  outer.userData.tag = tag(f, "FQ31 · 转 4G 发给 W03G", [0, 0.52, 0.12]);
  focusable(outer, { dir: [1, 0.3, 0.6], dist: 1.4, lift: 0.3, tag: outer.userData.tag });
  addSource(f, (st) => st.mode === M_WEATHER && st.src === 2, outer.userData.tag);
}

// ================= B1 锅炉房：完整机房，只管 1F 泳池 =================
// 西头燃气热水锅炉（在泳池池体下面），中间保温水箱，东边两台泳池供水泵（一用一备）；
// 锅炉 ⇄ 锅炉循环泵 ⇄ 水箱；水箱 → 泳池供水泵 → 池体东壁进池；池水回 → 回水电磁阀 → 水箱顶；自来水经补水电磁阀补进水箱
const BW = new THREE.Group(); // 锅炉房控制柜的桥架和信号线（方案 2 没有柜子，一起藏掉）
world.add(BW);
const TZB = -2.85, YWB = 3.64; // B1 桥架中线（贴后墙）、桥架里信号线标高
function toTrayB(from, dx = 0.12) { wire([from, [from[0] + dx, from[1], from[2]], [from[0] + dx, YWB, from[2]], [from[0] + dx, YWB, TZB]], BW); }
const BX = -4.6, BZ = -0.9;
const BOILER = new THREE.Group();
world.add(BOILER);
block(world, [BX - 1.5, 0, BZ - 0.75], [BX + 1.45, 0.15, BZ + 0.75], MAT.conc);
{
  const shell = mat("#e6e3dc", { rough: 0.5, metal: 0.15 });
  for (const dx of [-0.8, 0.8]) block(BOILER, [BX + dx - 0.12, 0.15, BZ - 0.5], [BX + dx + 0.12, 0.6, BZ + 0.5], MAT.steel);
  cyl(BOILER, 0.7, 2.4, [BX, 1.1, BZ], shell, { axis: "x", segments: 40 });
  for (const dx of [-0.9, 0, 0.9]) cyl(BOILER, 0.715, 0.05, [BX + dx, 1.1, BZ], MAT.steel, { axis: "x", segments: 40 });
  cyl(BOILER, 0.72, 0.08, [BX - 1.24, 1.1, BZ], MAT.steel, { axis: "x", segments: 40 }); // 前烟箱门
  cyl(BOILER, 0.26, 0.4, [BX - 1.48, 1.1, BZ], mat("#c8372d", { rough: 0.45 }), { axis: "x", segments: 24 }); // 燃烧器
  block(BOILER, [BX - 1.62, 1.3, BZ - 0.18], [BX - 1.34, 1.6, BZ + 0.18], mat("#c8372d", { rough: 0.45 }));
  block(BOILER, [BX - 1.0, 1.8, BZ + 0.2], [BX - 0.4, 2.12, BZ + 0.5], MAT.dark); // 控制面板
  block(BOILER, [BX - 0.92, 1.9, BZ + 0.5], [BX - 0.48, 2.04, BZ + 0.505], mat("#3ce9ff", { emissive: "#3ce9ff", emissiveIntensity: 0.8 }));
  block(BOILER, [BX + 0.35, 1.05, BZ + 0.6], [BX + 0.75, 1.55, BZ + 0.78], MAT.white); // 电控箱（方案 2 的 W03G 贴在这）
  pipe(world, [[BX - 1.48, 0.5, Z0], [BX - 1.48, 0.5, BZ + 0.45], [BX - 1.48, 0.84, BZ + 0.45]], 0.025, "#e3b723"); // 燃气管（黄）从后墙进燃烧器
}
w03gOnDevice([BX + 0.55, 1.3, BZ + 0.785], "w03b");
// 烟道：炉顶东头上去，在池体下面贴着往后穿出后墙
{
  const FX = BX + 0.95, FY = 2.5;
  cyl(world, 0.18, FY - 1.75, [FX, (1.75 + FY) / 2, BZ], MAT.steel, { segments: 24 });
  cyl(world, 0.18, BZ - Z0 + 0.2, [FX, FY, (BZ + Z0 - 0.2) / 2], MAT.steel, { axis: "z", segments: 24 });
  tee(world, [FX, FY, BZ], "#aeb4b8", 0.14);
  label(world, "烟道", [FX, FY + 0.3, BZ - 1.0], "tag tag-dim");
}
const boilerTag = tag(world, `燃气热水锅炉 · 泳池加热 <b data-screen="boiler"></b>`, [BX - 0.3, 2.3, BZ + 0.75], "tag tag-main");
focusable(BOILER, { dir: [0.4, 0.35, 1], dist: 5, tag: boilerTag });
// 锅炉一直开着：炉体泛暖光、看火孔火光跳动、旁边一盏暖色灯
const BOILER_GLOW = [];
BOILER.traverse((o) => {
  if (!o.isMesh || o.material.emissive.getHex() || o.material === MAT.dark || o.material === MAT.white) return;
  o.material = o.material.clone();
  o.material.emissive.set("#ff7a2e");
  BOILER_GLOW.push(o.material);
});
const FLAME = new THREE.MeshStandardMaterial({ color: "#5a2a14", emissive: "#ff8a2a", emissiveIntensity: 0 });
cyl(BOILER, 0.12, 0.02, [BX - 1.29, 1.1, BZ], FLAME, { axis: "x", segments: 24 }); // 看火孔
const BOILER_LIGHT = new THREE.PointLight("#ff9a4a", 0, 5, 1.6);
BOILER_LIGHT.position.set(BX, 1.4, BZ + 1.2);
world.add(BOILER_LIGHT);

// 泳池热水箱（不锈钢保温水箱，同屋面）
const BTX = 2.0, BTZ = -0.9, BTR = 0.95, BTY0 = 0.3, BTY1 = 3.0;
const BTANK = new THREE.Group();
world.add(BTANK);
{
  const ss = mat("#d4d9dd", { rough: 0.3, metal: 0.55 });
  block(world, [BTX - 1.15, 0, BTZ - 1.15], [BTX + 1.15, 0.1, BTZ + 1.15], MAT.conc);
  for (const a of [0.25, 0.75, 1.25, 1.75]) cyl(BTANK, 0.05, BTY0 - 0.1, [BTX + Math.cos(a * Math.PI) * 0.75, 0.1 + (BTY0 - 0.1) / 2, BTZ + Math.sin(a * Math.PI) * 0.75], MAT.steel, { segments: 10 });
  cyl(BTANK, BTR, BTY1 - BTY0, [BTX, (BTY0 + BTY1) / 2, BTZ], ss, { segments: 48 });
  for (const y of [0.7, 1.4, 2.1, 2.7]) cyl(BTANK, BTR + 0.012, 0.04, [BTX, y, BTZ], MAT.steel, { segments: 48 });
  cyl(BTANK, BTR, 0.2, [BTX, BTY1 + 0.1, BTZ], ss, { segments: 48, r2: 0.35 });
  cyl(BTANK, 0.22, 0.08, [BTX, BTY1 + 0.24, BTZ], MAT.steel, { segments: 24 }); // 人孔
}
const btTag = tag(world, `泳池热水箱 <b data-screen="ptank"></b>`, [BTX, BTY1 + 0.55, BTZ + 0.6], "tag tag-main");
focusable(BTANK, { dir: [0.3, 0.35, 1], dist: 4.5, tag: btTag });
const B_W_LO = [BTX - BTR, 0.55, BTZ], B_W_HI = [BTX - BTR, 2.4, BTZ], B_OUT = [BTX, 0.4, BTZ + BTR];
const B_RET = [BTX + 0.4, BTY1 + 0.14, BTZ - 0.2], B_FILL = [BTX - 0.45, BTY1 + 0.14, BTZ - 0.2];

// 锅炉循环泵：水箱下部 → 泵 → 锅炉回水口；锅炉出水 → 绕到烟道前面 → 水箱上部
const BP = hwPump(-1.6, 0, 1.4, "锅炉循环泵");
pipe(world, [B_W_LO, [0.4, B_W_LO[1], BTZ], [0.4, B_W_LO[1], 1.4], [0.4, BP.inlet[1], 1.4], BP.inlet], R, RET);
pipe(world, [BP.outlet, [BP.outlet[0], 1.3, BP.outlet[2]], [-2.9, 1.3, BP.outlet[2]], [-2.9, 1.3, BZ], [-2.9, 0.75, BZ], [BX + 1.2, 0.75, BZ]], R, RET);
pipe(world, [[BX - 0.3, 1.8, BZ], [BX - 0.3, 2.6, BZ], [BX - 0.3, 2.6, BZ + 0.45], [0.5, 2.6, BZ + 0.45], [0.5, 2.6, BTZ], [0.5, B_W_HI[1], BTZ], B_W_HI], R, SUP);
X.running(BP.g, () => true, { on: "#2f6fd8" });
valve([BX - 0.3, 2.2, BZ], "y", "锅炉出水阀", { indicator: false });
label(world, "锅炉供水", [-2.6, 2.95, BZ + 0.45], "tag tag-dim");

// 两台泳池供水泵（1# 运行、2# 备用）：水箱正面出水 → 吸水总管 → 两泵 → 供水总管 → 上到池体东壁进池
const PP = [[0.3, "泳池供水泵 1#"], [1.6, "泳池供水泵 2#（备用）"]].map(([z, n], i) => ({ ...hwPump(4.2, 0, z, n, i > 0), on: !i }));
{
  const SXB = PP[0].inlet[0] + 0.4, DXB = PP[0].outlet[0], DYB = 1.35, ZMB = (PP[0].z + PP[1].z) / 2;
  pipe(world, [B_OUT, [BTX, B_OUT[1], ZMB], [SXB, B_OUT[1], ZMB]], R, SUP);
  pipe(world, [[SXB, B_OUT[1], PP[0].z - 0.2], [SXB, B_OUT[1], PP[1].z + 0.2]], R, SUP);
  tee(world, [SXB, B_OUT[1], ZMB], SUP, R);
  for (const z of [PP[0].z - 0.22, PP[1].z + 0.22]) cap([SXB, B_OUT[1], z], "z", SUP);
  for (const [k, P] of PP.entries()) {
    pipe(world, [[SXB, P.inlet[1], P.z], P.inlet], RH, SUP, { circuit: `pp${k}` });
    tee(world, [SXB, B_OUT[1], P.z], SUP, R);
    pipe(world, [P.outlet, [P.outlet[0], DYB, P.outlet[2]]], RH, SUP, { circuit: `pp${k}` });
    tee(world, [DXB, DYB, P.outlet[2]], SUP, R);
    X.flowing(`pp${k}`, () => P.on);
    X.running(P.g, () => P.on, { on: "#2f6fd8" });
  }
  pipe(world, [[DXB, DYB, PP[1].outlet[2] + 0.2], [DXB, DYB, 0.1], [DXB, 3.5, 0.1], [PX1, 3.5, 0.1]], R, SUP);
  cap([DXB, DYB, PP[1].outlet[2] + 0.22], "z", SUP);
  label(world, "泳池供水", [2.6, 3.8, 0.1], "tag tag-dim");
  toTrayB(sensor("temperature", {}, [3.4, 3.5 + R, 0.1], null, `泳池供水温度 <b data-screen="psup"></b>`).exit);
  toTrayB(sensor("pressure", {}, [DXB, 2.4, 0.1 + R], Q(Math.PI / 2, 0, 0), "泳池供水压力").exit, 0.3);
}
// 泳池回水：池体东壁出水 → 回水温度 → 回水电磁阀 → 水箱顶
pipe(world, [[PX1, 3.15, -1.6], [0.85, 3.15, -1.6], [0.85, 3.45, -1.6], [B_RET[0], 3.45, -1.6], [B_RET[0], 3.45, B_RET[2]], B_RET], R, RET);
valve([1.1, 3.45, -1.6], "x", "泳池回水电磁阀", { indicator: true });
toTrayB(sensor("temperature", {}, [2.0, 3.45 + R, -1.6], null, `泳池回水温度 <b data-screen="pret"></b>`).exit);
label(world, "泳池回水", [0.9, 3.75, -1.95], "tag tag-dim");
// 自来水补水：从 B1 补水干管（去屋面那根）分一路，过补水电磁阀落进水箱顶
pipe(world, [[B_FILL[0], YF_B1, -2.6], [B_FILL[0], YF_B1, B_FILL[2]], B_FILL], 0.035, WATER);
tee(world, [B_FILL[0], YF_B1, -2.6], WATER, 0.035);
valve([B_FILL[0], YF_B1, -2.0], "z", "补水电磁阀", { pipeR: 0.035 });
// 溢水 + 排污：落到水箱后面的地漏
{
  const DXR = BTX + 0.35;
  pipe(world, [[BTX, BTY1 - 0.2, BTZ - BTR], [BTX, BTY1 - 0.2, -2.4], [BTX, 0.06, -2.4]], 0.035, DRAIN);
  pipe(world, [[DXR, BTY0, BTZ - 0.5], [DXR, 0.18, BTZ - 0.5], [DXR, 0.18, -2.4], [BTX + 0.1, 0.18, -2.4]], 0.035, DRAIN);
  valve([DXR, 0.18, -1.85], "z", "排污阀", { pipeR: 0.035, indicator: false });
  block(world, [BTX - 0.18, 0.0, -2.58], [BTX + 0.18, 0.015, -2.22], MAT.dark);
  label(world, "地漏", [BTX - 0.5, 0.35, -2.4], "tag tag-dim");
}
{
  const a = 0.55;
  const at = [BTX + Math.sin(a) * BTR, 1.6, BTZ + Math.cos(a) * BTR];
  toTrayB(sensor("temperature", {}, at, new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, a, 0, "YXZ")), `水箱温度 <b data-screen="ptank"></b>`).exit, 0.5);
}
// B1 线缆桥架（同 01）：贴后墙一路，接锅炉控制柜
function tray([x0, z0], [x1, z1], y = 3.6) {
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const [a, b] = alongX ? [[Math.min(x0, x1), z0 - 0.1], [Math.max(x0, x1), z0 + 0.1]] : [[x0 - 0.1, Math.min(z0, z1)], [x0 + 0.1, Math.max(z0, z1)]];
  block(BW, [a[0], y, a[1]], [b[0], y + 0.012, b[1]], TRAY);
  for (const s of [0, 1]) {
    if (alongX) block(BW, [a[0], y, s ? b[1] - 0.01 : a[1]], [b[0], y + 0.08, s ? b[1] : a[1] + 0.01], TRAY);
    else block(BW, [s ? b[0] - 0.01 : a[0], y, a[1]], [s ? b[0] : a[0] + 0.01, y + 0.08, b[1]], TRAY);
  }
  const L = alongX ? b[0] - a[0] : b[1] - a[1];
  for (let t = 0.3; t < L; t += 1.5) {
    const x = alongX ? a[0] + t : x0, z = alongX ? z0 : a[1] + t;
    for (const s of [-0.09, 0.09]) cyl(BW, 0.006, 4.0 - y, alongX ? [x, (4.0 + y) / 2, z + s] : [x + s, (4.0 + y) / 2, z], MAT.steel, { segments: 6 });
  }
}
// 锅炉控制柜（挂后墙，方案 1、3）
const CAB_B = modeCabinet({ at: [4.3, 1.0, Z0 + 0.13], w: 0.78, h: 1.04, d: 0.26, plate: ["锅炉房", "控制柜"], name: "锅炉控制柜", interior: "HW-2" }, BW); // 只有一行产品，用两行的小柜（600×800）
const wB1 = borrowed(CAB_B, "W03G", W03G_MODEL, [0, 0], { scale: 1.6, text: `W03G 主机控制器 <b data-screen="w03b"></b>`, labelAt: [0, 0.3, 0.15] });
wB1.userData.only = [M_FULL, M_LOOP];
const sB1 = put(CAB_B, "4G开关", { scale: 1.6, text: "4G 空开 · 远程通断", labelAt: [0, 0.22, 0.15] });
cabRow(CAB_B, 170, [wB1, sB1]);
tray([-6.2, TZB], [4.9, TZB]);
label(world, "控制线缆桥架", [-1.0, 3.85, TZB], "tag tag-dim");
wire([[4.3, 2.04, Z0 + 0.13], [4.3, YWB, Z0 + 0.13], [4.3, YWB, TZB]], BW);
const YU = 2.76; // 池底下面走线的标高（池底下沿 2.85）
wire([[BX - 0.7, 2.12, BZ + 0.35], [BX - 0.7, YU, BZ + 0.35], [BX - 0.7, YU, TZB], [BX - 0.7, YWB, TZB]], BW); // 锅炉面板
wire([[BP.x - 0.45, 0.6, BP.z + 0.25], [BP.x - 0.45, YU, BP.z + 0.25], [BP.x - 0.45, YU, TZB], [BP.x - 0.45, YWB, TZB]], BW); // 锅炉循环泵
for (const P of PP) wire([[P.x - 0.45, 0.75, P.z], [P.x - 0.45, YWB, P.z], [P.x - 0.45, YWB, TZB]], BW);
wire([[1.1, 3.9, -1.6], [1.1, 3.9, -2.75], [1.1, YWB, -2.75], [1.1, YWB, TZB]], BW); // 泳池回水电磁阀
wire([[B_FILL[0] + 0.25, YF_B1 - 0.1, -2.0], [B_FILL[0] + 0.25, YF_B1 - 0.1, -2.6], [B_FILL[0] + 0.25, YWB, -2.6], [B_FILL[0] + 0.25, YWB, TZB]], BW); // 补水电磁阀

// ================= 1F 游泳池 + 新风机（B25LG 控制，点一下开 / 关） =================
{
  const tile = mat("#9fd3ea", { rough: 0.4 });
  block(world, [PX0, PB, PZ0], [PX1, PB + 0.2, PZ1], MAT.conc); // 池底
  for (const [a, b] of [[[PX0, PZ0], [PX0 + 0.2, PZ1]], [[PX1 - 0.2, PZ0], [PX1, PZ1]], [[PX0, PZ0], [PX1, PZ0 + 0.2]], [[PX0, PZ1 - 0.2], [PX1, PZ1]]]) block(world, [a[0], PB, a[1]], [b[0], F1, b[1]], MAT.conc);
  block(world, [PX0 + 0.2, PB + 0.2, PZ0 + 0.2], [PX1 - 0.2, PB + 0.21, PZ1 - 0.2], tile);
  for (let z = PZ0 + 0.8; z < PZ1 - 0.4; z += 1.1) block(world, [PX0 + 0.6, PB + 0.21, z - 0.06], [PX1 - 0.6, PB + 0.215, z + 0.06], mat("#2c5f86", { rough: 0.5 })); // 泳道线
  block(world, [PX0 + 0.2, PB + 0.215, PZ0 + 0.2], [PX1 - 0.2, F1 - 0.15, PZ1 - 0.2], new THREE.MeshStandardMaterial({ color: "#3d9be0", emissive: "#2f86d0", emissiveIntensity: 0.15, transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false }), { cast: false });
  for (const [a, b] of [[[PX0 - 0.15, PZ0 - 0.15], [PX1 + 0.15, PZ0]], [[PX0 - 0.15, PZ1], [PX1 + 0.15, PZ1 + 0.15]], [[PX0 - 0.15, PZ0], [PX0, PZ1]], [[PX1, PZ0], [PX1 + 0.15, PZ1]]]) block(world, [a[0], F1, a[1]], [b[0], F1 + 0.03, b[1]], MAT.white); // 池边压顶
  for (const x of [PX1 - 0.55, PX1 - 0.25]) pipe(world, [[x, F1 - 0.6, PZ1 - 0.22], [x, F1 + 0.6, PZ1 - 0.22], [x, F1 + 0.6, PZ1 + 0.1], [x, F1 + 0.03, PZ1 + 0.1]], 0.015, "#d9dee2"); // 扶梯
  // 池边躺椅
  for (const x of [1.5, 3.0, 4.5]) {
    block(world, [x - 0.3, F1 + 0.25, 0.4], [x + 0.3, F1 + 0.32, 2.2], MAT.white);
    block(world, [x - 0.3, F1 + 0.32, 0.4], [x + 0.3, F1 + 0.8, 0.55], MAT.white);
    for (const z of [0.5, 2.1]) block(world, [x - 0.28, F1, z - 0.03], [x + 0.28, F1 + 0.25, z + 0.03], MAT.steel);
  }
  tag(world, `游泳池 <b data-screen="pool"></b>`, [(PX0 + PX1) / 2, F1 + 0.5, 0.6], "tag tag-main");
}
const FAN = ductedUnit(world, [-3.4, F1, -2.35]);
const fanAir = airFlow(FAN.outlet, { width: 1.0, dir: [0, 0, 1], drop: 1.8 });
X.running(FAN.g, (r, st) => st.fan);
{
  const top = F1 + 2.97;
  duct(world, [[-3.4, top - 0.19, -2.7], [-3.4, top - 0.19, Z0]], [0.5, 0.2]); // 新风管接外墙百叶
  block(world, [-3.7, top - 0.32, Z0 - 0.21], [-3.1, top - 0.06, Z0 + 0.005], MAT.dark);
  label(world, "新风机", [-3.4, top + 0.02, -1.9], "tag tag-near");
}
{
  const g = piece("B25LG");
  g.position.set(1.6, F1 + 1.35, Z0 + 0.01);
  g.add(X.product("B25LG", 2.2));
  g.userData.tag = tag(g, `B25LG · 新风机 <b data-screen="fan"></b><span class="hint-open">点击开关</span>`, [0, 0.36, 0.05]);
  // B25LG 是控制器：点它（或它的标签）只开 / 关新风机，镜头不动，看新风机停不停风
  const toggleFan = () => (X.state.fan = !X.state.fan);
  focusable(g, { action: toggleFan }).toggleOnly = true;
  Object.assign(g.userData.tag.element.style, { pointerEvents: "auto", cursor: "pointer" });
  g.userData.tag.element.addEventListener("click", toggleFan);
  wire([[1.6, F1 + 1.5, Z0 + 0.03], [1.6, F1 + 2.85, Z0 + 0.03], [-3.4, F1 + 2.85, Z0 + 0.03], [-3.4, F1 + 2.85, -2.62]]);
}

// ================= 2F～4F：客房用水点（不是飞奕设备，只画样子） =================
const GLASS = new THREE.MeshStandardMaterial({ color: "#cfe6ef", transparent: true, opacity: 0.25, roughness: 0.1, depthWrite: false });
const CHROME = mat("#d9dee2", { rough: 0.2, metal: 0.8 });
const PORCELAIN = mat("#fbfbf9", { rough: 0.35 });
// 支管做法（酒店卫生间常规）：水平支管走吊顶内、贴后墙；下到用水点的竖管暗埋在后墙里，墙面上只露龙头 / 花洒 / 混水阀。
// 供水支管从供水立管接出 → 吊顶内沿后墙走到用水点 → 下翻接回水支管 → 回水立管（末端循环，保证龙头一开就是热水）
const ZB = Z0 + 0.12, ZR = Z0 + 0.25, ZW = Z0 - 0.1; // 吊顶内供水支管、回水支管贴墙位置，墙内暗管中线
const CEIL = 2.55;
function floorBranch(y, fx, fy) {
  const ys = y + 2.8, yr = y + 2.62;
  pipe(world, [[RS[0], ys, RS[1]], [RS[0], ys, ZB], [fx - 0.35, ys, ZB], [fx - 0.35, yr, ZB]], RB, SUP);
  pipe(world, [[fx - 0.35, yr, ZB], [fx - 0.35, yr, ZR], [RR[0], yr, ZR], [RR[0], yr, RR[1]]], RB, RET, { circuit: "ret" });
  tee(world, [fx - 0.35, yr, ZB], RET, RB);
  tee(world, [RS[0], ys, RS[1]], SUP, R);
  tee(world, [RR[0], yr, RR[1]], RET, R);
  pipe(world, [[fx, ys, ZB], [fx, ys, ZW], [fx, fy, ZW]], 0.025, SUP);
  tee(world, [fx, ys, ZB], SUP, RB);
}
function mixer(x, y) {
  cyl(world, 0.07, 0.015, [x, y, Z0 + 0.008], CHROME, { axis: "z", segments: 24 });
  block(world, [x - 0.012, y - 0.01, Z0 + 0.015], [x + 0.012, y + 0.09, Z0 + 0.05], CHROME);
}
const CEIL_M = new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, roughness: 0.9, depthWrite: false });
function guestFloor(y) {
  block(world, [0.95, y, Z0], [1.05, y + 3.05, 0.8], MAT.wall);
  guestRoom(world, -6.6, y);
  guestRoom(world, -3.4, y);
  block(world, [1.05, y + CEIL - 0.02, Z0], [5.75, y + CEIL, 0.8], CEIL_M, { cast: false });
}
// 2F 花洒
{
  const y = F2;
  guestFloor(y);
  block(world, [2.2, y, Z0], [3.5, y + 0.06, -1.7], PORCELAIN);
  block(world, [2.2, y + 0.06, -1.74], [3.5, y + 2.0, -1.7], GLASS);
  block(world, [2.2, y + 0.06, -1.74], [2.24, y + 2.0, Z0], GLASS);
  mixer(2.85, y + 1.1);
  pipe(world, [[2.85, y + 2.05, Z0], [2.85, y + 2.05, Z0 + 0.3]], 0.016, "#d9dee2");
  cyl(world, 0.12, 0.03, [2.85, y + 2.02, Z0 + 0.32], CHROME, { segments: 24 });
  floorBranch(y, 2.85, y + 2.05);
  label(world, "用水点 · 花洒", [2.85, y + 2.3, Z0 + 0.6], "tag tag-fixture"); // 一直显示，不可点
}
// 3F 洗手盆：入墙式龙头，出水口朝前
{
  const y = F3;
  guestFloor(y);
  block(world, [2.2, y, Z0], [3.6, y + 0.82, -2.45], MAT.wood);
  block(world, [2.18, y + 0.82, Z0], [3.62, y + 0.86, -2.4], PORCELAIN);
  cyl(world, 0.2, 0.12, [2.9, y + 0.92, -2.68], PORCELAIN, { segments: 28 });
  cyl(world, 0.17, 0.01, [2.9, y + 0.985, -2.68], mat("#e3e8ea", { rough: 0.3 }), { segments: 28 });
  pipe(world, [[2.9, y + 1.1, Z0], [2.9, y + 1.1, -2.72], [2.9, y + 1.05, -2.72]], 0.013, "#d9dee2");
  block(world, [2.97, y + 1.06, Z0], [3.01, y + 1.16, Z0 + 0.05], CHROME);
  block(world, [2.3, y + 1.35, Z0], [3.5, y + 2.1, Z0 + 0.015], mat("#e7f1f5", { rough: 0.05, metal: 0.6 })); // 镜子
  floorBranch(y, 2.9, y + 1.1);
  label(world, "用水点 · 洗手盆", [2.9, y + 1.6, -2.3], "tag tag-fixture");
}
// 4F 浴缸
{
  const y = F4;
  guestFloor(y);
  const tub = [1.3, 3.1, Z0, -2.1], W8 = 0.08;
  block(world, [tub[0], y, tub[2]], [tub[1], y + 0.3, tub[3]], PORCELAIN);
  for (const [x0, z0, x1, z1] of [[tub[0], tub[2], tub[1], tub[2] + W8], [tub[0], tub[3] - W8, tub[1], tub[3]], [tub[0], tub[2], tub[0] + W8, tub[3]], [tub[1] - W8, tub[2], tub[1], tub[3]]]) block(world, [x0, y + 0.3, z0], [x1, y + 0.55, z1], PORCELAIN);
  mixer(2.2, y + 0.95);
  pipe(world, [[2.2, y + 0.72, Z0], [2.2, y + 0.72, Z0 + 0.2], [2.2, y + 0.66, Z0 + 0.2]], 0.016, "#d9dee2");
  floorBranch(y, 2.2, y + 0.95);
  label(world, "用水点 · 浴缸", [2.2, y + 1.2, Z0 + 0.6], "tag tag-fixture");
}

// ---------- 动画 ----------
onFrame((dt0, r, st) => {
  const dt = Math.max(dt0, 0); // 第一帧的时间差可能是负的，缓动会越算越大
  for (const w of DROP_WALLS) {
    const goal = w.facing(X.camera.position) ? w.low : w.top;
    if (Math.abs(w.h - goal) > 0.002) (w.h = ease(w.h, goal, dt, 0.25)), layoutDropWall(w);
    for (const [o, y] of w.attached) o.visible = w.h > y;
  }
  HPS.forEach((u, i) => {
    u.v = ease(u.v, !i || r.two ? 9 : 0, dt, 0.8); // 2# 待机时风扇慢慢停下
    u.rotors.forEach((rt) => (rt.rotation.y += u.v * dt));
  });
  const flicker = 1 + 0.08 * Math.sin(performance.now() / 90);
  for (const m of BOILER_GLOW) m.emissiveIntensity = 0.22 * flicker;
  FLAME.emissiveIntensity = 2.2 * flicker;
  BOILER_LIGHT.intensity = 4 * flicker;
  setValve(RV, r.retOpen);
  fanAir(dt, st.fan);
  FAN.led.material.emissiveIntensity = st.fan ? 2 : 0;
  layoutRows(st.mode);
  // 方案 2 没有控制柜：柜子和它的信号线缩没
  for (const cb of CABS) {
    cb.k = ease(cb.k, st.mode === M_WEATHER ? 0 : 1, dt, 0.25);
    cb.c.g.scale.setScalar(Math.max(cb.k, 0.001));
    cb.c.g.visible = cb.wires.visible = cb.k > 0.02;
    cb.c.tag.userData.hidden = cb.k < 0.5;
  }
  // 室外温度来源切换：缩没 / 弹出
  for (const s of SOURCES) {
    s.k = ease(s.k, s.show(st) ? 1 : 0, dt, 0.22);
    const k = s.k < 0.5 ? s.k * 2 * 0.9 : 0.9 + 0.1 * Math.sin(((s.k - 0.5) / 0.5) * Math.PI) + (s.k - 0.5) * 0.2; // 弹出时稍微冲过头一点
    s.g.scale.setScalar(Math.max(k, 0.001));
    s.g.visible = s.k > 0.02;
    if (s.tag) s.tag.userData.hidden = s.k < 0.6;
  }
});
X.start();
