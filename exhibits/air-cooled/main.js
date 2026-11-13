// 场景 03：风冷模块类小机房。剖开的小楼：1F～3F 各一间客房；屋面按用户给的俯视布置图：左右两列各 4 台风冷模块（共 8 台），
// 中间两根出水（供水）总管、一根回水总管，回水先经两台水泵（一用一备）再分给各模块；屋面右前方一排四台柜：水泵柜、电动阀柜、控制柜、飞奕阀门控制柜。
import { createExhibit, THREE, ease } from "./kit/exhibit-kit.js";
import { M as MAT, SUP, RET, DRAIN, CABLE, building, airCooledModule, pump, ceilingFcu, guestRoom, pipeSensor, tee, pipe, block, cyl, mat, label } from "./kit/equipment.js";
import { markProducts } from "./cabinet-products.js";
import { eValve } from "./valve-glb.js";
import { meterRow } from "./waitanyuan-parts.js";
import * as M from "./model.mjs";
import { mountDemo, mountRunLook } from "./demo.js";
import { mountDemo2, D2 } from "./demo2.js";
import { buildLib, LIB_MODES, LIB } from "./lib-ac.js";
import { mountLibrary } from "./plan-library.js";
import feiyiLogo from "../../src/assets/feiyi-logo.svg?inline"; // 加载遮罩上的飞奕标识（照 01）

// 方案库（2026-11-12 01-1 窗口，照 01 的做法）：网址带 lib=N（首页方案库嵌着打开就是这样）直接打开方案库第 N 条，不带 lib 还是原来的场景。
// 先盖一层加载遮罩（飞奕标识 + 一条进度 + 一行小字），模型加载完把镜头直接摆到位再淡出，不先闪一下原来的全景
const URLQ = new URLSearchParams(location.search);
const LIB_SEQ = URLQ.has("thumb") ? 0 : Number(URLQ.get("lib")) || 0;
// 轻量打开（2026-11-12 大脑转用户：01 一打开内存飙升，老电脑带不动；索引的 3D 没必要把整个场景都建出来，03 照 01 的做法）：
//   带 lib=N：只建方案库第 N 条用得到的东西（楼、客房、风盘、屋面模块、水泵、管子这些它所在的部分 + 这一条的产品、柜子、线，lib-ac.js 按 only 分组建）；
//     原场景 6 个方案专用的东西不建：demo.js / demo2.js 的演示（群控面板、人、房间空气）、改造后才有的柜子（飞奕阀门控制柜、控制柜、电动阀柜、装着飞奕模块的水泵柜）、
//     各层回水电动阀和 FQ71A、模块进水电动阀、场景里的 W01G / F18G / 4G 温湿度 / 温度传感器。
//   不带 lib：原来的场景照旧，方案库一条都不建（只能从网址 lib=N 进）。方案库里换条、退出都整页打开（plan-library.js）
const LITE = LIB_SEQ > 0;
const LIB_VEIL = LIB_SEQ > 0 ? document.createElement("div") : null;
const LOADS = { total: 0, done: 0, last: performance.now() };
let veilPct = 0;
const veilProgress = (full) => {
  if (!LIB_VEIL) return;
  veilPct = full ? 1 : Math.max(veilPct, Math.min(0.96, LOADS.total ? LOADS.done / LOADS.total : 0));
  LIB_VEIL.querySelector(".lib-veil-bar .real").style.transform = `translateX(${(veilPct - 1) * 100}%)`;
};
if (LIB_VEIL) {
  LIB_VEIL.className = "lib-veil";
  LIB_VEIL.innerHTML = `<div class="lib-veil-box"><img src="${feiyiLogo}" alt="飞奕 · 专注中央空调接入"><div class="lib-veil-bar"><i class="creep"></i><i class="real"></i></div><p>正在加载 3D 演示…</p></div>`;
  document.body.append(LIB_VEIL);
  window.__libBoot = { veil: performance.now() };
  await new Promise((go) => {
    const t = setTimeout(go, 150);
    requestAnimationFrame(() => requestAnimationFrame(() => (clearTimeout(t), go())));
  });
  const mgr = THREE.DefaultLoadingManager;
  const { itemStart, itemEnd } = mgr;
  mgr.itemStart = function (url) {
    LOADS.total++;
    LOADS.last = performance.now();
    return itemStart.call(this, url);
  };
  mgr.itemEnd = function (url) {
    LOADS.done++;
    LOADS.last = performance.now();
    veilProgress();
    return itemEnd.call(this, url);
  };
}

const fmt = (v, d = 1) => v.toFixed(d);
// 方案面板第一项是「总览」（所有设备照常运行、全部产品都在），后面接矩阵里的 5 个方案；
// 面板编号从 1 起，所以方案 n 在这里是 n + 1，算模型时再减回去（总览按方案 1 的常规运行算）
const PLANS = M.MODES.map((m) => ({ ...m, id: m.id + 1 }));
// 方案 7～13：方案库（lib-ac.js、plan-library.js）的各条和「改造前」，不出按钮
const MODES = [{ id: 1, name: "总览", targets: [], products: [...new Set(M.MODES.flatMap((m) => m.products))], rule: "所有设备照常运行，五个方案用到的产品都装上" }, ...PLANS, ...LIB_MODES];
const SCENE_N = 1 + PLANS.length; // 原来场景的方案（总览 + 5 个）；后面的是方案库
const isLib = (st) => st.mode > SCENE_N;
const plan = (st) => (isLib(st) ? 0 : st.mode - 1); // 0 = 总览，1～5 = 方案；方案库里设备按总览的常规运行算（不跑原来方案的演示）
const X = createExhibit({
  modes: MODES,
  state: { outdoor: 30, rooms: [true, true, true], power: true },
  view: { pos: [30, 26, 40], target: [0.2, 8.2, 0] },
  inputs: [
    { type: "range", key: "outdoor", label: "室外温度", min: 22, max: 36, unit: " ℃" },
    { type: "toggles", key: "rooms", labels: ["1F 客房", "2F 客房", "3F 客房"], on: "空调开", off: "空调关" },
  ],
  legend: ["供水", "回水", "送风", "冷凝水", "通讯线"],
  baseline: (st) => M.baseline({ ...st, mode: Math.max(1, plan(st)) }),
  solve: (st) => {
    const r = M.solve({ ...st, mode: Math.max(1, plan(st)) });
    return {
      ...r,
      flowSpeed: plan(st) === 1 ? DEMO.pump : plan(st) >= 2 ? (D2.hz > 0 ? 0.35 + (1.65 * (D2.hz - 35)) / 13 : 0) : (r.hz / 50) * (isLib(st) && A_LIB ? A_LIB.flowFactor() : 1), // 方案 1：跟着一键开关机的水泵转速走；方案 2：泵频 35 → 48 Hz 时水流动画从慢放大到约 5 倍快，一眼看出流量变大；方案库看水泵降频时慢一点
      stats: [
        ["出水温度", `${fmt(r.lwt)} ℃`],
        ["水泵", r.hz ? `${fmt(r.hz, 0)} Hz` : "停"],
        ["总电功率", `${fmt(r.totalKw)} kW`],
      ],
      screens: { w01: `${fmt(r.lwt)} ℃`, vfd: `${r.hz ? fmt(r.hz) : "0.0"} Hz`, ...Object.fromEntries(st.rooms.map((on, i) => [`room${i}`, on ? `${M.ROOM_SET} ℃` : "关"])), ...(plan(st) >= 2 ? D2.screens : {}), ...(A_LIB ? A_LIB.screens() : {}) },
    };
  },
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;
let A_LIB = null; // 方案库的三维件和各条方案（lib-ac.js），最后搭
// 方案库里藏掉的「改造后才有的」东西（plan-library.js 的 setRetro）：飞奕阀门控制柜、控制柜、电动阀柜和柜间的线，各层回水电动阀、模块进水电动阀，原来那台装着飞奕模块的水泵柜
const RETRO = [];
const retro = (...objs) => (RETRO.push(...objs), objs[0]);
// 方案 1 演示的状态（水泵、主机的开机进度 0～1），在 demo.js 里驱动
const DEMO = { pump: 1, mod: 1, lwt: 7 };
// 方案 2（面板第 3 项）风水联动演示：设备状态由 demo2.js 的时间线驱动（D2：在室人数、房间温度、风机、水阀、泵频、回水温度、运行台数）
const P2 = (st) => plan(st) >= 2; // 方案 2～5 都由 demo2.js 的时间线驱动
// 方案 1 里跟主机 + 水泵无关的柜子、线全部藏起来（没挑中的模块、备用泵的支管在 demo.js 里藏）
const HIDE1 = [];
let PUMP_CAB = null, FQ24_PIECE = null; // 水泵柜（演示时开门看 FQ24）、柜里的 FQ24
const hide1 = (...objs) => (HIDE1.push(...objs), objs[0]);
const D1 = (st) => plan(st) === 1;
// 方案 1 挑出来演示的那台：右列最前面一台（俯视图右下角），即 MODS[7]
const SEL = 7;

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
// 按支路记下管子，方案 1 淡化没挑中的模块、水泵时连支管一起淡化
const PIPE_CIRCUITS = {};
const pipeC = (parent, pts, r, color, opts) => {
  const m = pipe(parent, pts, r, color, opts);
  if (opts?.circuit) (PIPE_CIRCUITS[opts.circuit] ??= []).push(m);
  return m;
};
const BLD = building(BG, { x0: X0, x1: X1, z0: Z0, z1: Z1, floors: FLOORS.map((y) => ({ y: y - GRADE })), roof: ROOF - GRADE, b1: false });
block(BG, [X0 - 0.2, 0, Z0 - 0.2], [X1, FLOORS[0] - GRADE - 0.25, Z1], MAT.conc);
[["1F · 客房", FLOORS[0]], ["2F · 客房", FLOORS[1]], ["3F · 客房", FLOORS[2]], ["屋面 · 主机", ROOF]].forEach(([t, y]) => label(world, t, [X0 - 0.2, y + 0.35, Z1 - 0.1], "tag tag-floor"));

// ---------- 客房：卧式暗装风机盘管 + F18G ----------
// 风盘靠后墙，接管朝 +x；供水从楼前的出水立管沿 z = -3.6 走过来，回水沿 x = -0.3（低一层）回到楼前的回水立管
const FCUS = [];
const VALVES = [];
let SENSOR = null; // 1F 典型房间的 4G 温湿度（方案 3 演示用）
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
  // 回水电动阀（飞奕百宝箱电动蝶阀模型）；FQ71A 阀门控制器挂在执行器旁边
  if (!LITE) {
    VALVES.push(eValve(world, [-0.3, yr, 0], "z", RB));
    retro(VALVES[VALVES.length - 1].g);
    const g = piece("FQ71A");
    g.position.set(-0.3 + 0.16, yr + 0.1, 0);
    g.rotation.y = Math.PI / 2;
    g.add(X.product("FQ71A", 1.0));
    if (i === 1) g.userData.tag = tag(g, "FQ71A 阀门控制器", [0, 0.25, 0]);
    focusable(g, { dir: [1, 0.5, 0.8], dist: 1.2, tag: g.userData.tag });
  }
  pipe(world, [fcu.drain, [fcu.drain[0], y + 2.5, -4.7], [RISER_D[0], y + 2.5, RISER_D[1]]], 0.025, DRAIN);
  block(world, [-2.38, y + 1.35, Z0], [-2.22, y + 1.51, Z0 + 0.01], MAT.panel);
  if (!LITE) {
    const t = piece("F18G");
    t.position.set(-2.3, y + 1.33, Z0 + 0.01);
    t.add(X.product("F18G", 1.6));
    t.userData.label = tag(t, `F18G <b data-screen="room${i}">26 ℃</b>`, [0, 0.32, 0.05]);
    focusable(t, { dir: [0.15, 0.1, 1], dist: 0.9, tag: t.userData.label });
  }
});
pipe(world, [[RISER_D[0], FLOORS[2] + 2.5, RISER_D[1]], [RISER_D[0], FLOORS[0] - 0.25, RISER_D[1]]], 0.035, DRAIN);
label(world, "冷凝水立管", [RISER_D[0], FLOORS[0] + 1.6, RISER_D[1]], "tag tag-dim");
if (!LITE) {
  // 4G 温湿度装在 1F 典型房间的后墙上（方案 3 用它代表整栋楼的室温）
  const g = piece("4G温湿度");
  g.position.set(-5.2, FLOORS[0] + 1.45, -4.92);
  SENSOR = g;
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

// 方案 1：W01G 装在 1# 风冷模块端头的电控箱里面。原来的电控箱是实心块，这台换成空腔箱体 + 外侧一扇门，方案 1 时门自动打开露出 W01G
// 世界坐标折线画成导线，挂到 parent 下（跟着 parent 一起显示 / 隐藏）
const pipeLocal = (parent, pts, color) => {
  const m = pipe(world, pts, 0.003, color);
  world.remove(m);
  parent.updateMatrixWorld(true);
  m.applyMatrix4(parent.matrixWorld.clone().invert());
  return m;
};
const EBOX = (() => {
  const m = MODS[SEL], g = m.g;
  const [ex, ey, ez] = [1.21, 0.94 + 0.96 * 0.55, 0.18], [bw, bh, bd] = [0.22, 0.6, 0.5], t = 0.012;
  let warn = null;
  g.traverse((o) => {
    const p = o.geometry?.parameters;
    if (o.isMesh && o.geometry.type === "BoxGeometry" && Math.abs(p.width - bw) < 1e-6 && Math.abs(p.height - bh) < 1e-6 && Math.abs(p.depth - bd) < 1e-6) o.visible = false;
    if (o.isMesh && o.geometry.type === "PlaneGeometry" && Math.abs(o.position.x - (1.1 + 0.222)) < 1e-3) warn = o;
  });
  const x0 = ex - bw / 2, x1 = ex + bw / 2, y0 = ey - bh / 2, y1 = ey + bh / 2, z0 = ez - bd / 2, z1 = ez + bd / 2;
  for (const [a, b] of [[[x0, y0, z0], [x1, y0 + t, z1]], [[x0, y1 - t, z0], [x1, y1, z1]], [[x0, y0, z0], [x1, y1, z0 + t]], [[x0, y0, z1 - t], [x1, y1, z1]]]) block(g, a, b, MAT.white);
  block(g, [x0, y0, z0], [x0 + t, y1, z1], MAT.panel); // 箱内背板
  const door = new THREE.Group();
  door.position.set(x1, ey, z0);
  g.add(door);
  block(door, [-t, -bh / 2, 0], [0, bh / 2, bd], MAT.white);
  if (warn) (warn.position.set(0.002, 0.07, bd / 2), door.add(warn));
  if (LITE) return { door, t: 0, wireUp: () => true, wired: true, w01: null, ey, ez, libOpen: false }; // 轻量打开：场景方案 1 的 W01G 不建
  const w = piece("W01G");
  w.position.set(m.g.position.x + x0 + t + 0.002, m.g.position.y + ey - 0.02, m.g.position.z + ez);
  w.rotation.y = Math.PI / 2;
  w.userData.lift = 0.06;
  w.userData.only = [2]; // 只在方案 1（面板第 2 项）出现
  w.add(X.product("W01G", 1.2));
  w.userData.label = tag(w, `W01G 水机控制器 <b data-screen="w01"></b>`, [0, 0.22, 0.05]);
  focusable(w, { dir: [1, 0.25, 0.2], dist: 0.8, tag: w.userData.label });
  const at = m.g.position;
  // W01G 底部绿色端子出线：模型是异步加载的，加载完量出底面，线从端子下沿往下，沿箱底进主机
  const wireUp = () => {
    w.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(w.children[0]); // 只量 W01G 模型本身（顶上还挂着 4G 信号牌）
    if (b.isEmpty()) return false;
    const yb = b.min.y + 0.004, wx = at.x + x0 + 0.03, zs = [b.min.z + (b.max.z - b.min.z) * 0.35, b.min.z + (b.max.z - b.min.z) * 0.5];
    // 线只在电控箱里走：从端子往下 4 厘米，拐向箱子背板（贴主机机身一侧）穿进去
    const xb = at.x + x0 + t, xw = (b.min.x + b.max.x) / 2;
    zs.forEach((z, i) => w.add(pipeLocal(w, [[xw, yb, z], [xw, yb - 0.04 - i * 0.012, z], [xb, yb - 0.04 - i * 0.012, z]], i ? "#c8302b" : "#2457c5")));
    return true;
  };
  return { door, t: 0, wireUp, wired: false, w01: w, ey, ez, libOpen: false }; // ey / ez：电控箱中心（模块局部），方案库在里面装 W01P（lib-ac.js）
})();

// ---------- 屋面：两台冷冻水泵（一用一备），装在回水上：回水立管 → 泵前集管 → 水泵 → 回水总管 → 各模块 ----------
// 泵轴沿 z：进口朝前（+z），出口在泵顶
const PZ = 3.2, PXS = [-3.78, -2.07];
const PUMPS = PXS.map((x, i) => {
  const base = block(world, [x - 0.4, ROOF, PZ - 0.85], [x + 0.4, ROOF + 0.12, PZ + 0.85], MAT.conc);
  if (i) hide1(base); // 备用泵的基础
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
// 总管都是独立的：两头封堵（管帽），所有模块（包括两头那两台）都从总管上三通接自己的支管。
// 管子按水流方向画（流动动画顺着点的顺序走）
const capZ = (at, color) => cyl(world, R * 1.2, 0.04, at, mat(color, { rough: 0.4 }), { axis: "z", segments: 20 });
const ZS0 = ROW_S(RIGHT[3]) + 0.3, ZR0 = ROW_R(LEFT[0]) - 0.3; // 出水总管、回水总管封堵的那一头
pipe(world, [[XBR, HS, ZS0], [XBR, HS, ZTOP], [XBL, HS, ZTOP], [XBL, HS, ZOUT], [RISER_S[0], HS, ZOUT], [RISER_S[0], HS, RISER_S[1]], [RISER_S[0], FLOORS[0] + 2.79, RISER_S[1]]], R, SUP);
capZ([XBR, HS, ZS0 + 0.02], SUP);
// 回水：泵出口汇到回水总管，往后流，分给各模块
pipe(world, [[XO, HR, ZSPLIT], [XO, HR, ZR0]], R, RET);
capZ([XO, HR, ZR0 - 0.02], RET);
tee(world, [XO, HR, ZSPLIT], RET, R);
const PUMP_ON = (i) => i === 0;
PUMPS.forEach((P, i) => {
  const o = P.outlet, c = `pump${i}`;
  pipeC(world, [o, [o[0], HR, o[2]], [o[0], HR, ZSPLIT], [XO, HR, ZSPLIT]], R, RET, { circuit: c });
  pipeC(world, [...(i ? [] : [[PXS[1], P.inlet[1], ZM]]), [P.inlet[0], P.inlet[1], ZM], P.inlet], R, RET, { circuit: c }); // 泵前集管 → 泵进口
  X.flowing(c, (r, st) => (D1(st) ? !i && DEMO.pump > 0.5 : P2(st) ? !i && D2.hz > 0 : r.hz > 0 && PUMP_ON(i)));
});
// 回水立管上来 → 泵前集管（沿楼前 z = 4.45）→ 两台泵进口
pipe(world, [[RISER_R[0], FLOORS[0] + 2.54, RISER_R[1]], [RISER_R[0], PUMPS[0].inlet[1], RISER_R[1]], [PXS[1], PUMPS[0].inlet[1], ZM]], R, RET);
tee(world, [PXS[1], PUMPS[0].inlet[1], ZM], RET, R);
// 模块支管：先顺着接口方向出来 0.27 m，再竖到本层标高，横着接进总管
MODS.forEach((m, k) => {
  X.flowing(`mod${k}`, (r, st) => (D1(st) ? k === SEL && DEMO.mod > 0.5 : P2(st) ? k < D2.mods : r.hz > 0 && k < r.modules));
  const e = m.e, xr = m.ports.sup[0] + e * 0.27, c = `mod${k}`;
  const xs = e > 0 ? XBL : XBR;
  pipeC(world, [m.ports.sup, [xr, m.ports.sup[1], ROW_S(m)], [xr, HS, ROW_S(m)], [xs, HS, ROW_S(m)]], RM, SUP, { circuit: c });
  pipeC(world, [[XO, HR, ROW_R(m)], [xr, HR, ROW_R(m)], [xr, m.ports.ret[1], ROW_R(m)], m.ports.ret], RM, RET, { circuit: c }); // 回水总管 → 模块回水口
  { const t = tee(world, [xs, HS, ROW_S(m)], SUP, R); if (k !== SEL) hide1(t); } // 方案 1 里没挑中的模块，三通跟支管一起藏
  { const t = tee(world, [XO, HR, ROW_R(m)], RET, R); if (k !== SEL) hide1(t); } // 方案 1 里没挑中的模块，三通跟支管一起藏
  // 模块进水（回水支管）电动阀：装在支管横段上，左列在两根总管之间、右列在出水总管和模块之间
  if (!LITE) { const v = eValve(world, [e > 0 ? -3.5 : -1.7, HR, ROW_R(m)], "x", RM); if (k !== SEL) hide1(v.g); retro(v.g); }
});
label(world, "出水管", [RISER_S[0], HS + 0.4, 3.2], "tag tag-dim");
label(world, "回水管", [RISER_R[0], ROOF + 0.9, 3.8], "tag tag-dim");
if (!LITE) {
  for (const [x, y, z] of [[RISER_S[0], FLOORS[1] + 1.2, RISER_S[1]], [RISER_R[0], FLOORS[1] + 1.2, RISER_R[1]]]) {
    const g = piece("温度传感器");
    g.position.set(x, y, z);
    pipeSensor(g, [0, 0, 0], { dir: [0, 0, 1] });
    focusable(g, { dir: [1, 0.3, 1], dist: 1.4 });
  }
  X.pieces["温度传感器"][0].userData.tag = tag(X.pieces["温度传感器"][0], "温度传感器", [0, 0.2, 0.3]);
}

// ---------- 屋面右前方四台柜：水泵柜、电动阀柜、控制柜、飞奕阀门控制柜 ----------
const CZ = 3.5;
// 四台柜从左到右：1 水泵柜、2 电动阀柜、3 飞奕阀门控制柜（和电动阀柜并排挨着）、4 控制柜；x 为柜中心
const CAB_X = [3.4, 4.6, 5.27, 6.4];
{
  // 水泵柜：同一期配电室 4# 柜（两台变频器 + 端子 + FQ31 / FQ22 模块），门外 2 块电表。轻量打开时不建（方案库用 lib-ac.js 里客户原有的那台）
  if (!LITE) {
  const cab = cabinet({ fly: true, at: [3.4, ROOF, CZ], w: 0.95, h: 2.2, d: 0.65, plate: ["风冷机房", "水泵柜"], name: "水泵柜", near: true, interior: "DUTY-4" });
  PUMP_CAB = cab;
  retro(cab.g, cab.tag); // 方案库里换成 lib-ac.js 里那台客户原有的（下排导轨空着、门上不贴飞奕标）
  markProducts(X, cab, "DUTY-4", { 变频器: `变频器 × 2 · 冷冻水泵 <b data-screen="vfd"></b>` });
  // 门外 2 块电表：不随方案装卸，一直挂在门上
  const g = new THREE.Group();
  cab.pivot.add(g);
  g.position.set(0.95 / 2, 2.2 * 0.42, 0.02);
  g.add(meterRow(2));
  // 方案 1：FQ24 装进原有水泵柜（端子排右边空位），接变频器
  FQ24_PIECE = din(cab, "FQ24", [0.3, 0.68], { scale: 1.4, text: "FQ24 电机控制器 · 接变频器", labelAt: [0, 0.18, 0.12] });
  }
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
    const c = pipe(world, [[P.x, ROOF + 0.03, 2.0], [P.x, ROOF + 0.03, 2.25], [P.x, my, 2.25], [P.x, my, mz]], 0.016, CABLE);
    if (P !== PUMPS[0]) hide1(c); // 备用泵的电源线
  }));
}
if (!LITE) {
  // 电动阀柜（按现场照片）：柜内熔断器、总开关、分路开关、10 只接触器、端子排、阻火包；门上 5 列按钮灯，从上到下：开到位绿灯、关到位红灯、开阀绿按钮、关阀红按钮、手动 / 自动旋钮，右边门锁；
  // 前 3 列对应 1F～3F 的电动阀，开着亮绿灯、关着亮红灯，后 2 列备用。门背面按钮后座引线成束走到铰链边
  const VW = 0.65, VH = 0.7;
  const cab = cabinet({ fly: true, at: [CAB_X[1], ROOF + 0.85, CZ], w: VW, h: VH, d: 0.25, stand: 0.85, plate: ["风冷机房", "电动阀柜"], name: "电动阀柜", near: true, interior: "AC-VALVE", face: false });
  hide1(cab.g, cab.tag);
  retro(cab.g, cab.tag);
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
if (!LITE) {
  // 飞奕阀门控制柜：FQ31-TX、FQ22（KZ + 4~20mA 输入 / 输出子模块）、FQ31-TX，另配 2 台模拟量输入模块；柜门同其他控制柜
  const cab = cabinet({ fly: true, at: [CAB_X[2], ROOF + 0.85, CZ], w: 0.65, h: 0.7, d: 0.25, stand: 0.85, plate: ["飞奕", "阀门控制柜"], name: "飞奕阀门控制柜", near: true, tagY: 0.24, interior: "AC-FYV" });
  hide1(cab.g, cab.tag);
  retro(cab.g, cab.tag);
  markProducts(X, cab, "AC-FYV");
}
if (!LITE) {
  // 控制柜：同一期 2# 智能模块控制柜，第一排 3 个 FQ31 换成 FQ11 + 2 台 W01G（侧立装）
  const cab = cabinet({ fly: true, at: [CAB_X[3], ROOF + 0.6, CZ], w: 0.845, h: 1.3, d: 0.26, stand: 0.6, plate: ["风冷机房", "控制柜"], name: "控制柜", near: true, interior: "AC-CTRL" });
  hide1(cab.g, cab.tag);
  retro(cab.g, cab.tag);
  // 四台柜之间的通讯 / 控制线：每台柜底出线落到屋面，往柜后走到 z = 3.05，沿柜后贴屋面串成一路
  const ZT = 3.05, YC = ROOF + 0.03;
  [[CAB_X[0] + 0.2, ROOF + 0.02, CZ - 0.325], [CAB_X[1], ROOF + 0.85, CZ], [CAB_X[2], ROOF + 0.85, CZ], [CAB_X[3], ROOF + 0.6, CZ]].forEach(([x, y, z]) => retro(hide1(pipe(world, [[x, y, z], [x, YC, z], [x, YC, ZT]], 0.014, CABLE))));
  retro(hide1(pipe(world, [[CAB_X[0] + 0.2, YC, ZT], [CAB_X[3], YC, ZT]], 0.018, CABLE)));
  markProducts(X, cab, "AC-CTRL", { W01G: `W01G 水机控制器 × 2 <b data-screen="w01"></b>` });
}

// ---------- 动画 ----------
const fans = MODS.flatMap((m, i) => m.rotors.map((rotor) => ({ rotor, i, v: 0 })));
const open = VALVES.map(() => 1);
onFrame((dt, r, st) => {
  // 镜头拉到屋面柜子前时，栏杆正好挡在镜头和柜子之间：镜头在楼前、离屋面不高时把屋面前沿栏杆藏起来
  const cam = X.camera.position;
  BLD.parapet.visible = !(cam.z > Z1 - 0.3 && cam.y < ROOF + 3);
  for (const o of HIDE1) if (!isLib(st) || !RETRO.includes(o)) o.visible = !D1(st); // 方案库里藏掉的由 plan-library.js 管
  if (!EBOX.wired) EBOX.wired = EBOX.wireUp();
  EBOX.t = ease(EBOX.t, D1(st) || (isLib(st) && EBOX.libOpen) ? 1 : 0, dt, 0.3);
  EBOX.door.rotation.y = EBOX.t * 1.75;
  for (const f of fans) {
    const goal = D1(st) ? (f.i !== SEL ? 0 : 9 * DEMO.mod) : P2(st) ? (f.i < D2.mods ? 9 : 0) : f.i < r.modules ? 9 : 0;
    (f.v = ease(f.v, goal, dt, D1(st) ? 0.35 : 1.2)), (f.rotor.rotation.y += f.v * dt);
  }
  VALVES.forEach((p, i) => ((open[i] = ease(open[i], P2(st) ? D2.valves[i] : r.valves[i] ? 1 : 0, dt, 0.6)), p.set(open[i])));
  VALVE_LAMPS.forEach(([g, red], i) => ((g.emissiveIntensity = r.valves[i] ? 1.8 : 0), (red.emissiveIntensity = r.valves[i] ? 0 : 1.8)));
  FCUS.forEach((f, i) => {
    const on = P2(st) ? D2.on[i] : st.rooms[i] && (D1(st) ? DEMO.pump > 0.5 : r.pumpOn);
    f.led.material.emissiveIntensity = on ? 2 : 0;
    f.air(P2(st) ? dt * (0.35 + 1.3 * D2.fan) : dt, on); // 方案 2：风机转速越高，送风流线走得越快
  });
});
FLOORS.forEach((_, i) => X.flowing(`room${i}`, (r, st) => (P2(st) ? D2.on[i] && D2.hz > 0 : D1(st) ? DEMO.pump > 0.5 && st.rooms[i] : r.pumpOn && r.valves[i])));
FCUS.forEach((f, i) => X.running(f.g, (r, st) => (P2(st) ? D2.on[i] : st.rooms[i] && (D1(st) ? DEMO.pump > 0.5 : r.pumpOn))));
// 主机、水泵的运行外观（运行彩色、停机灰）和方案 1 的「挑出一台、其他淡化」都在 demo.js 里管
// 4G 上云信号挂在产品本身上：W01G、FQ24 顶上各一个（[产品件, 局部位置]）
const EB = MODS[SEL].g.position;
if (!LITE) mountDemo2(X, { FCUS, VALVES, MODS, PUMPS, FLOORS, ROOF, SENSOR });
if (!LITE) mountDemo(X, { D2, PUMP_CAB, CZ, UPLINKS: [[EBOX.w01, [0, 0.13, 0.03]], [FQ24_PIECE, [0, 0.13, 0.04]]], SEL, MODS, PUMPS, PIPES_BY: PIPE_CIRCUITS, DEMO, ROOF, PUMP_ON, SCENE_N });
else mountRunLook(X, { MODS, PUMPS, PIPES_BY: PIPE_CIRCUITS }); // 轻量打开：方案 1 的演示不建，主机、水泵的运行颜色照样上（demo.js）

// ---------- 方案库 ----------
// 只在轻量打开（带 lib=N）时建，而且只建第 N 条（buildLib 的 only）；不带 lib 的原场景不建方案库
if (LITE) A_LIB = buildLib(X, { world, MODS, PUMPS, FCUS, FLOORS, ROOF, EBOX, CZ, X0, X1, Z0, Z1, HS, HR, XBL, XO, ZOUT, ZM, PZ, PXS, RISER_S, RISER_R, SEL }, { only: LIB_SEQ });
const LIBUI = LITE ? mountLibrary(X, { A: A_LIB, retro: RETRO, lite: true }) : null;
X.start();
// 网址带 lib=N：模型都加载完（连续 0.3 秒没有新的开始加载；最多等 10 秒）→ 打开方案库第 N 条、镜头直接到位 → 下一帧淡出遮罩
if (LIB_VEIL) {
  const t0 = performance.now();
  const ready = () => {
    const now = performance.now();
    const idle = LOADS.done >= LOADS.total && now - LOADS.last > 300;
    if (!(idle && now - t0 > 200) && now - t0 < 10000) return void setTimeout(ready, 100);
    LIBUI.open(LIB_SEQ, { instant: true });
    veilProgress(true);
    Object.assign(window.__libBoot, { open: performance.now(), loads: `${LOADS.done} / ${LOADS.total}` });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      LIB_VEIL.classList.add("out");
      setTimeout(() => LIB_VEIL.remove(), 400);
    }));
  };
  ready();
}
window.__libOpen = (n) => (LIBUI && n === LIB_SEQ ? LIBUI.open(n) : location.assign(`${location.pathname}?lib=${n}`)); // 调试：打开方案库第 n 条（别的条整页打开）
