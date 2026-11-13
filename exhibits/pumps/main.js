// 场景 04：水泵控制。楼体、设备、管路、控制柜、传感器原样照搬 01 新建项目群控的 A 楼（水机）：
// B1 制冷机房复刻外滩源一期制冷机房（2 台离心机、3 台冷冻泵、3 台冷却泵，各留一台备用），1F～2F 组合式空调箱，3F～4F 风机盘管客房，屋面 4 台冷却塔。
// 能耗参数为教学示意：主机 COP 5.2（室外 32 ℃），每升 1 ℃ 约降 2%；泵、塔、组空风机按定频估算。
// 方案库（2026-11-12 01-2 号窗口，照 01 的做法）：网址带 lib=N 打开本场景方案库第 N 条（plan-library.js、lib-a.js、plans/pN.js），不带 lib 就是原来的场景，下面的方案库代码不起作用。
//   方案库里变回「改造前」：外滩源一期那批群控加装件（智能模块控制柜、冷却塔控制柜、末端采集柜、群控传感器、桥架、信号线）、原有集控箱、
//   配电室用不上的 1#～3#、6#、7# 柜和 5# 实心柜（方案自己画能开门的 5# 柜）登记进 RETRO，进方案库时藏起来、出来时恢复。
import { createExhibit, ease, clamp, THREE } from "./kit/exhibit-kit.js";
import { markProducts } from "./p1-cabinets.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { sensorModel, meterRow } from "./waitanyuan-parts.js";
import { eValve } from "./valve-glb.js";
import { mountRetrofit } from "./retrofit.js";
import { mountCoexist } from "./coexist.js";
import { pumpStation, hmiDoor } from "./ctrl-parts.js";
import { controlPanel, powerPanel, powerDoor } from "./chiller-panels.js";
import { M as MAT, SUP, RET, COOL_S, COOL_R, DRAIN, CABLE, building, chiller, pump, coolingTower, ceilingFcu, guestRoom, ahu, duct, tee, pipe, block, box, cyl, mat, label, inlineHeatMeter, drainRiser } from "./kit/equipment.js";
import { buildLibA, LIB_MODES } from "./lib-a.js";
import { mountLibrary } from "./plan-library.js";
import feiyiLogo from "../../src/assets/feiyi-logo.svg?inline"; // 加载遮罩上的飞奕标识（和 01 一样；?inline 直接嵌在代码里，遮罩一出来标识就在）

// 网址带 lib=N（首页方案库跳过来）：直接打开本场景方案库第 N 条。先盖一层加载遮罩（照 01），模型加载完再把镜头直接摆到位，把这一层淡出
const URLQ = new URLSearchParams(location.search);
const LIB_SEQ = URLQ.has("thumb") ? 0 : Number(URLQ.get("lib")) || 0;
// 轻量打开（2026-11-12 大脑转用户：01 打开时内存飙升，老电脑会崩；方案库不用把整个场景都建出来）：网址带 lib=N 时只建 A 楼、机房里的设备和第 N 条用得到的东西，
//   原场景专用的（外滩源那批群控加装件、方案 4 / 5 的演示、配电室用不上的柜子）都不建，不是建了再藏；不带 lib 时反过来，方案库一样都不建。
//   方案库里退出、换条都整页跳转（plan-library.js 的 lite）
const LITE = LIB_SEQ > 0;
const LIB_VEIL = LIB_SEQ > 0 ? document.createElement("div") : null;
if (LIB_VEIL) {
  LIB_VEIL.className = "lib-veil";
  LIB_VEIL.innerHTML = `<div class="lib-veil-box"><img src="${feiyiLogo}" alt="飞奕 · 专注中央空调接入"><div class="lib-veil-bar"><i class="creep"></i><i class="real"></i></div><p>正在加载 3D 演示…</p></div>`;
  document.body.append(LIB_VEIL);
  window.__libBoot = { veil: performance.now() }; // 调试：遮罩出现、方案库打开的时间（毫秒）和当时的模型加载数
  // 先让浏览器把遮罩画到屏幕上，再往下搭场景（标签页在后台时不出帧，最多等 150 毫秒）
  await new Promise((go) => {
    const t = setTimeout(go, 150);
    requestAnimationFrame(() => requestAnimationFrame(() => (clearTimeout(t), go())));
  });
}
// 模型（GLB）都走 three.js 默认的加载管理器：数每一个开始、结束，用来判断「都加载完了」；遮罩上的进度条只进不退，方案库摆好之前最多 96%
const LOADS = { total: 0, done: 0, last: performance.now() };
let veilPct = 0;
const veilProgress = (full) => {
  if (!LIB_VEIL) return;
  veilPct = full ? 1 : Math.max(veilPct, Math.min(0.96, LOADS.total ? LOADS.done / LOADS.total : 0));
  LIB_VEIL.querySelector(".lib-veil-bar .real").style.transform = `translateX(${(veilPct - 1) * 100}%)`;
};
if (LIB_VEIL) {
  const mgr = THREE.DefaultLoadingManager;
  const { itemStart, itemEnd } = mgr;
  mgr.itemStart = function (url) {
    LOADS.total++;
    LOADS.last = performance.now();
    return itemStart.call(this, url);
  };
  mgr.itemEnd = function (url) { // 加载失败时 three.js 也会调 itemEnd
    LOADS.done++;
    LOADS.last = performance.now();
    veilProgress();
    return itemEnd.call(this, url);
  };
}

// 方案名、卖给谁、规则沿用原来的水泵控制三种方案；产品清单再加上 A 楼里摆着的产品，A 楼整栋照搬过来都能显示
const A_PRODUCTS = ["W01G", "FQ12", "FQ31", "FQ22", "FQ24", "F18G", "4G温湿度", "热量表", "变频器", "电表", "温度传感器", "压力传感器"];
const withA = (list) => [...new Set([...list, ...A_PRODUCTS])];
const MODES = [
  { id: 1, name: "根据温差自动变频调节", targets: ["C","F"], products: withA(["FQ24", "FQ31", "FQ32", "FQ22", "FQ23", "变频器", "温度传感器"]), rule: "测供回水温差，温差小于 5 ℃ 就降频、大于 5 ℃ 就升频，最低 30 Hz" },
  { id: 2, name: "根据压差自动变频调节", targets: ["C","F"], products: withA(["FQ24", "FQ31", "FQ32", "FQ22", "FQ23", "变频器", "压力传感器"]), rule: "末端阀门关小时管网压差升高，水泵降频把供回水压差稳在 150 kPa" },
  { id: 3, name: "台数控制、故障切换", targets: ["C","F"], products: withA(["FQ24", "FQ31", "FQ32", "FQ22", "FQ23", "温度传感器"]), rule: "负荷低于 55% 只开一台泵；运行泵故障时自动停掉它、启动备用泵并报警" },
  { id: 4, name: "定频泵改变频泵", targets: ["C","F"], products: withA(["FQ24", "变频器"]), rule: "原定频启动柜整柜对位换成新变频柜（两台变频器，柜内侧板装 FQ24），电源进线改从柜底接入，电机改接到变频器输出，调试后水泵变频运行" },
  { id: 5, name: "控制系统并存", targets: ["C","F"], products: withA(["FQ24", "变频器"]), rule: "柜门转换开关选本地 / 远程；远程时由切换继电器在原有老集控和飞奕集控之间切换，本地优先级最高" },
  // 方案 6 起：方案库（lib-a.js）的条和「改造前」，不出按钮，网址带 lib=N 时进
  ...LIB_MODES,
];
let A_LIB = null; // 方案库：三维件和每条方案的内容（lib-a.js）
const fmt = (v, d = 1) => v.toFixed(d);
const DEVICES = [["水冷主机", 2], ["冷冻水泵", 3], ["冷却水泵", 3], ["冷却塔", 4], ["组合式空调箱", 2], ["风机盘管", 2]];

function solve(st) {
  const k = clamp(0.3 + (0.7 * (st.outdoor - 20)) / 15, 0.2, 1.1);
  const plantQ = 420 * k, cop = 5.2 * (1 - 0.02 * (st.outdoor - 32));
  const chillerKw = plantQ / cop, auxKw = 2 * 4 + 2 * 5.5 + 4 * 1.5 + 2 * 5.5; // 两台冷冻泵、两台冷却泵、四台冷却塔风机、两台组空风机
  const total = chillerKw + auxKw;
  return { k, plantQ, cop, chillerKw, auxKw, total, plantCop: plantQ / total, online: DEVICES.reduce((n, [, c]) => n + c, 0) };
}

const HOME_VIEW = { pos: [-2, 30, 60], target: [-11, 9, 0] }; // 默认镜头（方案库退出时也回这里）
const X = createExhibit({
  modes: MODES,
  state: { outdoor: 32 },
  view: HOME_VIEW,
  inputs: [
    { type: "range", key: "outdoor", label: "室外温度", min: 24, max: 38, unit: " ℃" },
  ],
  legend: ["供水", "回水", "冷却水", "冷却回水", "送风", "通讯线"],
  solve: (st) => {
    const r = solve(st);
    return {
      ...r,
      flowSpeed: (0.5 + 0.5 * r.k) * (A_LIB ? A_LIB.flowFactor() : 1), // 方案库看水泵降频效果时水流慢一点
      stats: [["接入设备", `${r.online} 台 · ${DEVICES.length} 类`], ["机房 COP", fmt(r.plantCop, 2)], ["空调电功率", `${fmt(r.total, 0)} kW`]],
      screens: {
        w01: `${fmt(r.plantQ, 0)} kW · COP ${fmt(r.cop, 2)}`,
        hm: `${fmt(r.plantQ, 0)} kW`,
        kw: `${fmt(r.total, 0)} kW`,
        out: `${st.outdoor} ℃`,
        fq11: `${r.online} 台在线`,
        f18: CARD.in ? "开 · 26 ℃" : "关",
        card: CARD.in ? "已插卡 · 风盘开" : "已拔卡 · 风盘关",
        ...(A_LIB ? A_LIB.screens() : {}),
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
// 两栋楼加起来横跨 x -24～17，默认的阴影范围（±14 米）罩不全：A 楼西半边没有阴影、边界上一道明暗分界。
// 太阳方向不变，阴影相机对准两栋楼中心，范围按整个场景的包围盒算
{
  const { sun, scene } = X;
  const C = new THREE.Vector3(-3.5, 9, 0);
  sun.target.position.copy(C);
  scene.add(sun.target);
  sun.position.copy(C).add(new THREE.Vector3(-8, 22, 14).multiplyScalar(1.6));
  const view = new THREE.Matrix4().lookAt(sun.position, C, new THREE.Vector3(0, 1, 0)).setPosition(sun.position).invert();
  const lo = new THREE.Vector3(Infinity, Infinity, Infinity), hi = lo.clone().negate();
  for (const x of [-24.5, 4]) for (const y of [-0.6, 22]) for (const z of [-6.5, 6.5]) {
    const p = new THREE.Vector3(x, y, z).applyMatrix4(view);
    lo.min(p), hi.max(p);
  }
  Object.assign(sun.shadow.camera, { left: lo.x, right: hi.x, bottom: lo.y, top: hi.y, near: Math.max(0.5, -hi.z), far: -lo.z });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(LITE ? 2048 : 4096, LITE ? 2048 : 4096);
}

// ---------- 楼体：A 楼带地下室（往西、往前加大，给机房留够地方） ----------
const AX0 = -20, AZ1 = 4.8; // A 楼西墙、前沿
building(world, { x0: AX0, x1: -2, z1: AZ1, floors: FLOORS.map((y) => ({ y })), roof: ROOF, back: false }); // 后墙在下面做成会落下的墙
// A 楼东边不再做土层剖面：B1 东墙做成一面会落下的墙（在下面 dropWall 那里）
label(world, "A 楼 · 水机系统", [-11, ROOF + 4.4, 1.5], "tag tag-main");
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
// 方案库的「改造前」要藏的件：建的时候登记进 RETRO（MARK 打开的那几段里 wire / tray / 非产品件的 sensor 自动登记；柜子、标签用 mark() 手动登记）。
// 产品件（piece）不用登记：方案库的方案只显示标了 userData.lib 的件（kit 的 shows()）
const RETRO = [];
let MARK = false;
const mark = (o) => (MARK && o && RETRO.push(o), o);
const marking = (fn) => (...a) => {
  const m = MARK;
  MARK = true;
  try {
    return fn(...a);
  } finally {
    MARK = m;
  }
};
const retro = (o) => (o && RETRO.push(o), o); // 不管 MARK，直接登记
const wire = (pts) => (LITE && MARK ? null : mark(pipe(world, pts, CABLE_R, CABLE))); // 轻量打开：群控加装件的信号线不建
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
dropWall([[[-2.2, 0, -3.0], [-2, FLOORS[0] - 0.25, AZ1]]], (cam) => cam.x > -2, MAT.conc); // 机房东墙：从东边看过去时落到底
const FRONT = dropWall([[[AX0, 0, AZ1 - 0.2], [-2, 4.0, AZ1]]], (cam) => cam.z > AZ1); // 机房前墙（墙落下后水泵噪声传感器留在原处）
// 后墙：镜头转到楼后面时逐层落到本层楼板；地下室后墙连同墙外的土层、草皮一起落到底
{
  const behind = (cam) => cam.z < -3.2;
  dropWall([[[AX0 - 0.2, -0.1, -5.8], [-2, GRADE, -3.2], MAT.soil], [[AX0 - 0.2, GRADE, -5.8], [-2, GRADE + 0.06, -3.2], MAT.grass], [[AX0 - 0.2, 0, -3.2], [-2, GRADE, -3], MAT.conc]], behind, MAT.wall, -0.1);
  const LV = [GRADE, ...FLOORS, ROOF, ROOF + 0.9];
  for (let k = 0; k < LV.length - 1; k++) dropWall([[AX0 - 0.2, -2]].map(([x0, x1]) => [[x0, LV[k], -3.2], [x1, LV[k + 1], -3]]), behind, MAT.wall, LV[k]);
}
const CHL_Z = -1.3;
const CHLS = [[-9.0, "1#"], [-15.0, "2#（备用）"]].map(([gx, n], i) => {
  block(world, [gx - 0.85, 0, CHL_Z - 1.7], [gx + 0.85, 0.15, CHL_Z + 1.45], MAT.conc);
  const grp = turned(gx, CHL_Z);
  const c = chiller(grp, [0, 0.15, 0], { openPanels: true }); // 照 08：顶上两个柜子从模型里挖掉，下面另做能开门的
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
// 方案 5「控制系统并存」的现场状态（coexist.js 改、这里读）：
// sys 集控方式 old 原有集控 / both 一起工作 / fy 飞奕集控；chl 两台冷机触摸屏 local 本地 / remote 远程；
// sa 六台泵柜门转换开关 hand 手动 / stop 停止 / auto 自动；hand 手动时柜门按钮启停的结果；hold 变频泵切换控制源时先停机的剩余秒数
const CS = { sys: "both", chl: ["remote", "remote"], sa: Array(6).fill("auto"), hand: [true, true, false, true, true, false], hold: Array(6).fill(0) };
const CHL_ON = (i) => !i; // 2# 冷机、两组 3# 泵备用
const PUMP_ON = (k) => {
  if (X.state.mode !== 5) return k % 3 < 2;
  if (CS.sa[k] === "stop") return false;
  if (CS.sa[k] === "hand") return CS.hand[k];
  return k % 3 < 2 && !(CS.hold[k] > performance.now() / 1000); // hold：变频泵切换控制源时先停机到这个时刻（秒）
};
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
// 阀门模型统一用飞奕百宝箱电动蝶阀（valve-glb.js）；axis 为管道走向，竖管上执行器朝前（+z）；关着的阀指针、阀片转 90°
function valve(at, axis, name, { pipeR = RC, open = true } = {}) {
  const g = new THREE.Group();
  g.position.set(...at);
  world.add(g);
  eValve(g, [0, 0, 0], axis, pipeR).set(open ? 1 : 0);
  const tagObj = tag(g, name, [0, 0.5, 0], "tag tag-near");
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: tagObj });
}
CHLS.forEach((c, i) => {
  valve([[E1, E2][i], 1.45, ZA], "y", `冷机 ${c.n}# 冷冻阀${i ? "（关）" : ""}`, { open: !i });
  valve([[K1, K2][i], 1.45, Z.CD], "y", `冷机 ${c.n}# 冷却阀${i ? "（关）" : ""}`, { open: !i });
});
valve([XB, 3.35, 1.73], "z", "冷机旁通阀（单供时关）", { open: false });
valve([-4.4, HY, Z.CS], "x", "冷冻出水总管电动阀", { pipeR: R });
[["冷冻水供水总管", -12.0, "CS"], ["冷却塔出水管", -12.6, "TW"], ["冷却回水管", -10.8, "CW"], ["冷却泵出水管", -11.4, "CD"], ["冷冻泵进水管", -7.0, "CR"], ["冷冻水回水总管", -9.6, "EV"]].forEach(([t, x, k]) => label(world, t, [x, 3.2, Z[k]], "tag tag-dim"));

// ---------- 线缆桥架：后墙一路（控制柜、冷机）、配电室一路、总管上方一路（总管传感器、流量计） ----------
MARK = true; // 从这里到原有集控箱：都是群控的件（方案库「改造前」藏掉）；中间冷机自带的柜子是 cabinet() 建的，不登记，照常显示
const TRAY = mat("#9ea5aa", { rough: 0.45, metal: 0.4 });
function tray([x0, z0], [x1, z1], y = 3.72) {
  if (LITE) return; // 轻量打开：群控桥架不建
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const [a, b] = alongX ? [[Math.min(x0, x1), z0 - 0.1], [Math.max(x0, x1), z0 + 0.1]] : [[x0 - 0.1, Math.min(z0, z1)], [x0 + 0.1, Math.max(z0, z1)]];
  mark(block(world, [a[0], y, a[1]], [b[0], y + 0.012, b[1]], TRAY));
  for (const s of [0, 1]) {
    if (alongX) mark(block(world, [a[0], y, s ? b[1] - 0.01 : a[1]], [b[0], y + 0.08, s ? b[1] : a[1] + 0.01], TRAY));
    else mark(block(world, [s ? b[0] - 0.01 : a[0], y, a[1]], [s ? b[0] : a[0] + 0.01, y + 0.08, b[1]], TRAY));
  }
  const L = alongX ? b[0] - a[0] : b[1] - a[1];
  for (let t = 0.3; t < L; t += 1.5) { // 吊杆
    const x = alongX ? a[0] + t : x0, z = alongX ? z0 : a[1] + t;
    for (const s of [-0.09, 0.09]) mark(cyl(world, 0.006, 4.0 - y, alongX ? [x, (4.0 + y) / 2, z + s] : [x + s, (4.0 + y) / 2, z], MAT.steel, { segments: 6 }));
  }
}
const TZ_BACK = -2.8, TZ_MID = 2.55, TX_DUTY = -19.6;
tray([TX_DUTY, TZ_BACK], [-4.1, TZ_BACK]);
tray([-4.2, TZ_BACK + 0.1], [-4.2, TZ_MID - 0.1], 3.722); // 东头一段把总管上方那路接到后墙那路（3 台智能模块控制柜）
tray([TX_DUTY, TZ_BACK - 0.1], [TX_DUTY, 4.3], 3.722); // 和另外两路交叉处错开 2 毫米，免得底板闪烁
tray([TX_DUTY, TZ_MID], [-3.2, TZ_MID]);
mark(label(world, "控制线缆桥架", [-12.3, 3.95, TZ_MID], "tag tag-dim"));
const toTray = (x, z, from, zt) => wire([from, [x, YT, z], [x, YT, zt]]);

// ---------- 冷机自带的控制柜、配电柜（2026-11-06 用户：主机参考 08 能效检测的建模，触控板装在电箱柜门上） ----------
// 照 08：chiller() 的 openPanels 把模型里两块实心柜子挖掉，按原位置、原大小重做成能开门的柜子，柜门朝东（+x）。柜内布置用 08 的 chiller-panels.js。
// 控制柜：原厂主控板，485 通讯口出线上桥架，经 1# 智能模块控制柜里的 WTEE 同时接原有集控和 W01G；柜门上是机组触摸屏（点屏切本地 / 远程）和急停。
// 配电柜：主进线 → 主断路器 → 铜排 → 去电机。08 里加装的 W01G、E90A / E90B 那一套（Kit）这里不要，整组藏掉。
const SHELL_G = mat("#c9cdcf", { rough: 0.5, metal: 0.1 }), DOOR_G = mat("#d3d6d8", { rough: 0.5, metal: 0.1 });
const INNER_TAGS = []; // [标签, 柜]：开了门、走近才显示
CHLS.forEach((c) => {
  const place = (b) => {
    const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max, zf = z1 - 0.02; // 门板 2 厘米，柜体前面退进去
    return { at: ROT([(x0 + x1) / 2, y0, (z0 + zf) / 2], [c.gx, CHL_Z]), w: x1 - x0, h: y1 - y0, d: zf - z0 };
  };
  let ctl, pw;
  c.cc = cabinet({ ...place(c.panels.control), rotY: Math.PI / 2, name: `冷机 ${c.n}# 控制柜`, plate: null, shell: SHELL_G, doorMat: DOOR_G, fly: true, near: true, tagY: 0.1, view: 1.2, interior: (g, o) => (ctl = controlPanel(g, o)), decorate: (pivot, o) => (c.hmi = hmiDoor(pivot, o)) });
  c.pc = cabinet({ ...place(c.panels.power), rotY: Math.PI / 2, name: `冷机 ${c.n}# 配电柜`, plate: null, shell: SHELL_G, doorMat: DOOR_G, fly: true, near: true, tagY: 0.02, plateZ: 0.06, view: 1.45, interior: (g, o) => (pw = powerPanel(g, o)), decorate: powerDoor });
  ctl.addon.visible = pw.addon.visible = false;
  c.ctl = ctl;
  // 柜门上的触摸屏：点它切本地 / 远程（方案 5 里由 coexist.js 接管点击）
  const sp = c.hmi.screen.position;
  c.hmi.g = c.hmi.screen;
  c.hmi.tag = tag(c.cc.pivot, `${c.n}# 冷机触摸屏 · 本地 / 远程`, [sp.x, sp.y + 0.14, 0.03], "tag tag-near");
  c.hmi.entry = focusable(c.hmi.screen, { dir: [1, 0.12, 0.15], dist: 0.7, tag: c.hmi.tag });
  c.hmi.set({ n: c.n, run: CHL_ON(c.n - 1), mode: "remote", who: "原有集控 + 飞奕", whoColor: "#7fe0d0" });
  INNER_TAGS.push([tag(c.cc.g, "主机控制板（原厂）· 485 口 → WTEE", ctl.labelAt.port, "tag tag-near"), c.cc]);
  INNER_TAGS.push([tag(c.pc.g, "主断路器 · 主机总开关", pw.labelAt.breaker, "tag tag-near"), c.pc]);
  // 485 通讯线：主控板 485 口 → 竖线槽盖上 → 柜顶穿出 → 上桥架（后墙那路）→ 1# 智能模块控制柜的 WTEE
  const zb = ctl.labelAt.port[2] - 0.03, zp = -c.cc.d / 2 + 0.03, zc = zp + 0.034;
  pipe(c.cc.g, [[-0.064, 0.322, zb + 0.0045], [-0.058, 0.322, zb + 0.0045], [-0.058, 0.322, zc], [-0.043, 0.322, zc], [-0.043, c.cc.h + 0.025, zc]], 0.0026, CABLE);
  c.cc.g.updateMatrixWorld(true);
  const top = c.cc.g.localToWorld(new THREE.Vector3(-0.043, c.cc.h + 0.025, zc)).toArray();
  wire([top, [top[0], YT, top[2]], [top[0], YT, TZ_BACK]]);
});

// ---------- 机房里的传感器（模型照搬外滩源：按实物照片建的程序模型） ----------
// 插在总管上的温度 / 压力传感器（产品件）、插入式超声波流量计（两支探头 + 挂墙表头）、冷机机壳侧面的振动 / 噪声传感器、
// 水泵底座上的振动传感器和正对墙上的噪声传感器、集水井液位
// sensor(种类, 外滩源数据, 位置, 旋转, 标签)：返回 { g, exit }，exit 为信号线出线口的世界坐标
function sensor(kind, device, at, rot, name, piece_ = null) {
  if (LITE && MARK) return { g: new THREE.Group(), exit: at }; // 轻量打开：群控传感器不建（给个空壳，调用的地方照常往下走）
  const { g: model, exit } = sensorModel({ sensorKind: kind, ...device });
  const g = piece_ ? piece(piece_) : new THREE.Group();
  if (!piece_) world.add(g), mark(g);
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
  wire([exit, [exit[0], exit[1], wz], [exit[0], YT - 0.04, wz], [wx, YT - 0.04, wz], [wx, YT - 0.04, head.exit[2]]]); // 探头线接到表头那根竖线上
  wire([head.exit, [wx, head.exit[1], head.exit[2]], [wx, YT, head.exit[2]], [wx, YT, TZ_MID - i * 0.04], [-3.2, YT, TZ_MID - i * 0.04]]);
});
// 冷机：振动传感器贴在 +x 侧机壳、噪声传感器贴在 -x 侧机壳（躺平、顺着机组长边），模型加载后水平求交找到机壳表面
const ray = new THREE.Raycaster();
CHLS.forEach((c) => {
  const z = CHL_Z - 0.4;
  c.ready.then(marking(() => {
    c.g.updateMatrixWorld(true);
    for (const [side, kind, name] of [[1, "vibration", "振动"], [-1, "noise", "噪声"]]) {
      ray.set(new THREE.Vector3(c.gx + side * 2, 0.75, z), new THREE.Vector3(-side, 0, 0));
      const hit = ray.intersectObject(c.g, true)[0];
      const at = hit ? hit.point.toArray() : [c.gx + side * 0.7, 0.75, z];
      const { exit } = sensor(kind, { mount: "side" }, at, basis([0, 0, 1], [side, 0, 0]), `冷机 ${c.n}# ${name}`);
      const out = [exit[0] + side * 0.05, exit[1], exit[2]];
      wire([exit, out, [out[0], YT, out[2]], [out[0], YT, TZ_BACK]]);
    }
  }));
});
// 水泵：振动传感器在底座一侧（泵和电机旁边的混凝土基础上），噪声传感器挂在正对的前墙上；信号线都往上走到顶板下的桥架，回 3 台智能模块控制柜
PUMPS.forEach((P) => {
  // 振动传感器落在泵座表面（模型加载后自上而下求交）
  P.ready.then(marking(() => {
    P.g.updateMatrixWorld(true);
    const x = P.gx + 0.3, z = PZ + 0.7;
    ray.set(new THREE.Vector3(x, 2, z), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObject(P.g, true)[0];
    const v = sensor("vibration", {}, [x, hit ? hit.point.y : 0.12, z], null, `${P.name} 振动`);
    toTray(v.exit[0], v.exit[2], v.exit, TZ_MID); // 往上走到顶板下的桥架，沿桥架回 3 台智能模块控制柜
  }));
  const n = sensor("noise", { mount: "wall" }, [P.gx + 0.25, 0.6, AZ1 - 0.2], Q(0, Math.PI, 0), `${P.name} 噪声`);
  wire([n.exit, [n.exit[0], YT, n.exit[2]], [n.exit[0], YT, TZ_MID]]); // 贴墙往上到顶板下，再进桥架

});

// ---------- 后墙东段：一期 1#～3# 智能模块控制柜（挂墙，1000×600×200，柜内按一期制冷图纸 1～3） ----------
const CTRL_X = [-5.0, -5.85, -6.7];
const P1C = LITE ? [] : CTRL_X.map((x, i) => {
  const cab = cabinet({ fly: true, at: [x, 1.0, -3 + 0.13], w: 0.78, h: 1.3, d: 0.26, name: `${i + 1}# 智能模块控制柜`, near: true, tagY: i * 0.24, interior: `P1C-${i + 1}` });
  mark(cab.g);
  markProducts(X, cab, `P1C-${i + 1}`, i ? {} : { W01G: `W01G 水机控制器 × 2 <b data-screen="w01"></b>`, FQ12: `FQ12 边缘终端 <b data-screen="fq11"></b>` });
  wire([[x, 2.32, -2.85], [x, YT, -2.85]]);
  return cab;
});
// 1# 柜顶排两个 WTEE 三通转换器（柜内布置见 cabinet-interior.js P1C-1）：不是产品库型号，标签自己管，开门、走近了才显示
const WTEE_TAG = LITE ? null : tag(P1C[0].inside, "WTEE 三通转换器 × 2<br><small>冷机 485 同时接原有集控和 W01G</small>", [-0.226, 0.65 + 0.39 + 0.1, 0.08], "tag tag-product");
if (WTEE_TAG) WTEE_TAG.userData.hidden = true;

// ---------- 后墙：原有集控箱（2026-11-06 用户给的现场照片：DDC 主控制器 + 两台 IO 模块 + 16 只中间继电器 + 控制变压器） ----------
// 挂在 1# 冷机和飞奕 3 台智能模块控制柜之间，700 × 800 × 220；门上没有飞奕标识。出线上桥架，接冷机（经 WTEE）和配电室各泵柜
const DDC = LITE ? null : cabinet({ fly: true, at: [-7.72, 1.0, -3 + 0.11], w: 0.7, h: 0.8, d: 0.22, name: "原有集控箱 · DDC", near: true, interior: "DDC-OLD", face: false, shellColor: "#d6d8d4", plate: [] });
if (DDC) mark(DDC.g);
wire([[-7.72, 1.8, -2.85], [-7.72, YT, -2.85]]);
MARK = false;
// 1# 冷机西侧：冷机配电柜 + 冷机电表柜（门上一块电表）
const SHELL = mat("#c9cdcf", { rough: 0.5, metal: 0.1 }), DOOR = mat("#d3d6d8", { rough: 0.5, metal: 0.1 });
// 返回柜体、门板、把手三块和名字牌（方案库要藏的配电室柜子用）
function shellCabinet([x0, z0], [x1, z1], h, face, name, at) {
  const parts = [block(world, [x0, 0, z0], [x1, h, z1], SHELL)];
  if (face === "z") parts.push(block(world, [x0 + 0.03, 0.05, z1], [x1 - 0.03, h - 0.05, z1 + 0.015], DOOR), block(world, [x1 - 0.1, h * 0.45, z1 + 0.015], [x1 - 0.08, h * 0.45 + 0.15, z1 + 0.03], MAT.dark));
  else parts.push(block(world, [x1, 0.05, z0 + 0.03], [x1 + 0.015, h - 0.05, z1 - 0.03], DOOR), block(world, [x1 + 0.015, h * 0.45, z0 + 0.08], [x1 + 0.03, h * 0.45 + 0.15, z0 + 0.1], MAT.dark));
  if (name) parts.push(label(world, name, at, "tag tag-dim"));
  return parts;
}
shellCabinet([-12.72, -3], [-11.12, -2.3], 2.0, "z", "冷机配电柜", [-11.92, 2.25, -2.65]);
shellCabinet([-11.1, -3], [-10.3, -2.3], 2.0, "z", "冷机电表柜", [-10.7, 2.25, -2.65]);
if (!LITE) { // 冷机电表（产品件，方案库里不显示）
  const g = piece("电表");
  g.position.set(-10.7, 1.15, -2.285);
  g.add(meterRow(1));
  g.userData.tag = tag(g, "冷机电表", [0, 0.28, 0.05]);
  marking(wire)([[-10.7, 1.31, -2.27], [-10.7, 2.0, -2.27], [-10.7, YT, -2.27], [-10.7, YT, TZ_BACK]]);
}

// ---------- 西头配电室（同一期配电室）：隔墙开门；靠西墙一排柜，1#～5# 落地大柜、6# 半高柜、7# / 8# 挂墙箱，4# 柜里两台变频器、门上 3 块电表，5# 门上 3 块电表 ----------
const XP = -17.6; // 隔墙
dropWall([[[XP - 0.1, 0, -3], [XP + 0.1, 4.0, -2.65]], [[XP - 0.1, 0, -1.75], [XP + 0.1, 4.0, AZ1 - 0.2]], [[XP - 0.1, 2.1, -2.65], [XP + 0.1, 4.0, -1.75]]], (cam) => cam.x > XP); // 配电室隔墙：从机房这边看过去时落到底
dropWall([[[XP - 0.1 - 0.86, 0.01, -2.65], [XP - 0.1, 2.08, -2.6]]], (cam) => cam.x > XP, mat("#9aa3a8", { rough: 0.45, metal: 0.3 })); // 门扇（开着，贴在配电室一侧，随隔墙一起落下）
label(world, "配电室", [-18.8, 2.9, 3.6], "tag tag-dim");
const DUTY_Z = [4.0, 3.03, 2.06, 1.09, 0.12];
let DUTY4 = null;
DUTY_Z.forEach((z, i) => {
  const n = i + 1;
  if (n === 4) {
    const cab = cabinet({ fly: true, at: [AX0 + 0.325, 0, z], rotY: Math.PI / 2, w: 0.95, h: 2.2, d: 0.65, plate: ["一期配电室", "4# 柜"], name: "配电室 4# 柜", near: true, interior: "DUTY-4" });
    markProducts(X, cab, "DUTY-4", { 变频器: "变频器 × 2 · 冷冻泵 / 冷却泵" });
    DUTY4 = { cab, at: [AX0 + 0.325, 0, z] };
    const g = piece("电表", cab.pivot); // 柜门外 3 块电表（随门开合）
    g.position.set(0.95 / 2, 2.2 * 0.42, 0.02);
    g.userData.lift = 0;
    g.add(meterRow(3));
    g.userData.tag = tag(g, `电表 · 两栋楼总功率 <b data-screen="kw"></b>`, [0, 0.22, 0.05]);
  } else if (!LITE) { // 轻量打开：1#～3#、5# 实心柜不建（5# 由方案自己画能开门的）
    const parts = shellCabinet([AX0, z - 0.475], [AX0 + 0.65, z + 0.475], 2.2, "x", `配电室 ${n}# 柜${{ 3: " · 冷冻 / 冷却水泵 2#", 5: " · 冷冻 / 冷却水泵 3#" }[n] ?? ""}`, [AX0 + 0.35, 2.45, z]);
    parts.forEach(retro); // 方案库：1#～3# 用不上（照 01，11-10 用户删了这几台）；5# 换成方案自己画的能开门的柜子
    if (n === 5) {
      const g = piece("电表");
      g.position.set(AX0 + 0.665, 2.2 * 0.42, z);
      g.rotation.y = Math.PI / 2;
      g.userData.lift = 0;
      g.add(meterRow(3));
    }
  }
  marking(wire)([[AX0 + 0.33, 2.2, z], [AX0 + 0.33, YT, z], [TX_DUTY, YT, z]]);
});
// 每台泵一套柜门操作单元（工程师：「泵的柜子外面是机械的，每个泵都有一个切换的」）：4# 柜管冷冻 / 冷却水泵 1#（变频），3# 柜管 2#，5# 柜管 3#（备用）。
// 面朝东看，左边冷冻、右边冷却。4# 柜门上半截有铭牌、中间三块电表，操作单元放在电表下面；3# / 5# 老柜放在 1.35 米高
const STATIONS = [];
{
  const { cab } = DUTY4;
  [[0, 0.3], [3, 0.68]].forEach(([k, u]) => (STATIONS[k] = pumpStation(cab.pivot, [cab.w * u, 0.58, 0.02], PUMPS[k].name)));
  if (!LITE) [[DUTY_Z[2], [1, 4]], [DUTY_Z[4], [2, 5]]].forEach(([z, ks]) => {
    const door = new THREE.Group();
    door.position.set(AX0 + 0.665, 0, z);
    door.rotation.y = Math.PI / 2;
    world.add(door);
    retro(door); // 3#、5# 柜门上的转换开关：方案库里跟着柜子一起藏
    ks.forEach((k, j) => (STATIONS[k] = pumpStation(door, [j ? 0.21 : -0.21, 1.35, 0], PUMPS[k].name)));
  });
  STATIONS.forEach((S, k) => {
    S.tag = tag(S.g, `${PUMPS[k].name} · 柜门转换开关`, [0, 0.21, 0.02], "tag tag-near");
    S.entry = focusable(S.g, { dir: [0, 0.1, 1], dist: 0.75, tag: S.tag });
  });
}
// 6# 半高柜、7# 箱：方案库里藏掉（照 01，11-10 用户说没用的柜子不要了；5# 柜北边空出来，新加的柜子挨着 5# 排）
if (!LITE) {
  retro(block(world, [AX0, 0, -1.325], [AX0 + 0.65, 1.1, -0.375], SHELL)); // 6# 半高柜
  retro(block(world, [AX0 + 0.65, 0.05, -1.295], [AX0 + 0.665, 1.05, -0.405], DOOR));
  retro(label(world, "配电室 6# 柜", [AX0 + 0.35, 1.35, -0.85], "tag tag-dim"));
  retro(block(world, [AX0, 1.18, -1.95], [AX0 + 0.25, 1.73, -1.35], SHELL)); // 7# 箱
  retro(label(world, "7# 箱", [AX0 + 0.15, 1.95, -1.65], "tag tag-dim"));
}
block(world, [AX0, 1.83, -2.4], [AX0 + 0.18, 2.05, -2.12], SHELL); // 8# 箱
label(world, "8# 箱", [AX0 + 0.1, 2.25, -2.26], "tag tag-dim");

// ---------- 东北角集水井：井内吊投入式液位传感器，信号线接东墙上的 4G 模块箱 ----------
// 井口一圈 0.35 m 高的混凝土井沿（展示用，代替地面以下的井身），井里是半透明的水面，液位传感器挂在东侧井沿上、吊进水里
const PIT = [-3.65, 2.95, -2.15, 4.45], CURB = 0.35;
for (const [x0, z0, x1, z1] of [[PIT[0], PIT[1], PIT[2], PIT[1] + 0.08], [PIT[0], PIT[3] - 0.08, PIT[2], PIT[3]], [PIT[0], PIT[1], PIT[0] + 0.08, PIT[3]], [PIT[2] - 0.08, PIT[1], PIT[2], PIT[3]]]) block(world, [x0, 0, z0], [x1, CURB, z1], MAT.conc);
block(world, [PIT[0] + 0.08, 0, PIT[1] + 0.08], [PIT[2] - 0.08, 0.2, PIT[3] - 0.08], new THREE.MeshStandardMaterial({ color: "#3d7f95", transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false }));
label(world, "集水井", [-2.9, 0.6, 3.7], "tag tag-dim");
const LEVEL = marking(sensor)("level", { drop: 0.15 }, [PIT[2] - 0.04, CURB, 3.7], null, "集水井 液位");
if (!LITE) { // 集水井 4G 模块箱（群控加装件）
  const cab = cabinet({ fly: true, at: [-2.1, 1.0, 3.7], rotY: -Math.PI / 2, w: 0.4, h: 0.5, d: 0.2, plate: ["液位", "4G 模块"], name: "集水井 4G 模块箱", near: true, interior: "SUMP-4G" });
  markProducts(X, cab, "SUMP-4G");
  RETRO.push(cab.g, cyl(world, 0.008, 0.18, [-2.1, 1.59, 3.82], MAT.dark, { segments: 8 })); // 4G 天线
  marking(wire)([LEVEL.exit, [-2.08, LEVEL.exit[1], 3.7], [-2.08, 0.8, 3.7], [-2.08, 0.8, 3.82], [-2.08, 1.0, 3.82]]);
}
// 补水：自来水从东墙穿进来贴地走，过补水表后竖直往上，穿过 B1 顶板和各层楼板，一直上到 4F 顶板（不接机房里的管子）
pipe(world, [[-2.0, 0.3, 2.3], [-3.4, 0.3, 2.3], [-3.4, ROOF - 0.1, 2.3]], 0.035, "#58b7e6");
sensor("waterMeter", { pipeBelow: 0.2, pipeAbove: 0.2 }, [-2.7, 0.3, 2.3], Q(0, 0, -Math.PI / 2), "补水表");
if (!LITE) { // 热量表（产品件，方案库里不显示）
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
  valve([rx, ROOF + 1.2, ZIN], "y", `冷却塔 ${i + 1}# 进水阀`, { pipeR: RT });
  const ox = tx + TWID / 2 + 0.22;
  pipe(world, [[tx + TWID / 2 + 0.05, YOUT, TGZ], [ox, YOUT, TGZ], [ox, YOUT, ZOUT]], RT, COOL_S);
  tee(world, [ox, YOUT, ZOUT], COOL_S, R);
  // 风机电源线：屋面桥架 → 塔底
  marking(wire)([[tx, YR, ROOF_TRAY_Z], [tx, YR, TGZ - 1.12], [tx, ROOF + 0.3, TGZ - 1.12], [tx, ROOF + 0.3, TGZ - TWID / 2 + 0.01]]); // 接进塔底侧板
  return { ...t, g: grp, tx, ox };
});
if (!LITE) [[1, "1#2# 冷却塔集水盘温度"], [3, "3#4# 冷却塔集水盘温度"]].forEach(([i, name]) => { // 产品件，方案库里不显示
  const x = TOWERS[i].ox, z = TGZ - 0.5;
  const { exit } = sensor("temperature", {}, [x, YOUT + RT, z], Q(0, Math.PI / 2, 0), name, "温度传感器");
  marking(wire)([exit, [x, ROOF + 0.7, z], [x, ROOF + 0.7, ROOF_TRAY_Z], [x, YR, ROOF_TRAY_Z]]);
});
const XIN = TOWERS[3].tx + 0.72, XOUT = TOWERS[3].ox;
pipe(world, [[XW, HY, Z.CW], [-2.45, HY, Z.CW], [-2.45, YIN, Z.CW], [-2.45, YIN, ZIN], [XIN - 0.3, YIN, ZIN]], R, COOL_R);
cap([XW - 0.02, HY, Z.CW], "x", COOL_R), cap([XIN - 0.32, YIN, ZIN], "x", COOL_R);
pipe(world, [[XOUT - 0.3, YOUT, ZOUT], [-2.75, YOUT, ZOUT], [-2.75, YOUT, Z.TW], [-2.75, HY, Z.TW], [CWP[2].gx - 0.3, HY, Z.TW]], R, COOL_S);
cap([XOUT - 0.32, YOUT, ZOUT], "x", COOL_S), cap([CWP[2].gx - 0.32, HY, Z.TW], "x", COOL_S);
label(world, "冷却塔进水总管", [-3.6, ROOF + 0.85, ZIN], "tag tag-dim");
label(world, "冷却塔出水总管", [-3.6, ROOF + 0.75, ZOUT], "tag tag-dim");
// 屋面桥架（贴屋面）和两台冷却塔控制柜（户外落地，800×600×250，柜内按一期制冷图纸 4、5）
MARK = true; // 屋面桥架、冷却塔控制柜、最不利末端：群控加装件
if (!LITE) mark(block(world, [-17.5, ROOF, ROOF_TRAY_Z - 0.1], [TOWERS[0].tx + 0.1, ROOF + 0.012 + 0.1, ROOF_TRAY_Z + 0.1], TRAY));
if (!LITE) mark(label(world, "冷却塔线缆桥架", [-15.6, ROOF + 0.4, ROOF_TRAY_Z], "tag tag-dim"));
if (!LITE) [-16.4, -17.3].forEach((x, i) => {
  const cab = cabinet({ fly: true, at: [x, ROOF + 0.45, -2.4], w: 0.78, h: 1.04, d: 0.33, stand: 0.45, plate: ["冷却塔", "控制柜"], name: `冷却塔 ${i + 1}# 控制柜`, near: true, tagY: i * 0.24, interior: `P1T-${i + 1}` });
  markProducts(X, cab, `P1T-${i + 1}`);
  mark(cab.g);
  wire([[x, ROOF + 0.45, -2.4], [x, YR, -2.4], [x, YR, ROOF_TRAY_Z]]);
});
// 最不利末端：供回水立管在屋面收头（管帽），管头外壁贴片式温度传感器，旁边一台采集柜（24V 电源 + FQ31 + 温度采集模块）
for (const [[x, z], name] of [[RS, "最不利末端供水温度"], [RR, "最不利末端回水温度"]]) {
  cyl(world, R * 1.25, 0.08, [x, RISER_TOP + 0.04, z], MAT.steel, { segments: 20 });
  sensor("surface", { pipeRadius: R }, [x, ROOF + 0.3, z], Q(0, -Math.PI / 2, 0), name);
}
if (!LITE) {
  const cab = cabinet({ fly: true, at: [-4.6, ROOF + 0.45, -2.5], w: 0.78, h: 1.04, d: 0.33, stand: 0.45, plate: ["最不利末端", "温度采集柜"], name: "最不利末端温度采集柜", near: true, interior: "WT-1" });
  markProducts(X, cab, "WT-1");
  mark(cab.g);
  wire([[RS[0] - R - 0.01, ROOF + 0.3, RS[1]], [-4.6, ROOF + 0.3, RS[1]], [-4.6, ROOF + 0.3, -2.5], [-4.6, ROOF + 0.45, -2.5]]);
  wire([[RR[0] - R - 0.01, ROOF + 0.3, RR[1]], [-4.5, ROOF + 0.3, RR[1]], [-4.5, ROOF + 0.3, -2.5], [-4.5, ROOF + 0.45, -2.5]]);
}
MARK = false;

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
// 4F 客房：F18G 旁边一个酒店插卡取电开关。演示循环：插卡 → 风盘开、F18G 屏幕亮；拔卡 → 风盘停、屏幕灭（点卡槽也能手动插 / 拔）
const CARD = { in: true, t: 1, timer: 0, period: 5 };
const FCU_ON = (i) => i === 2 || CARD.in;
const FCUS = [2, 3].map((i) => {
  const y = FLOORS[i];
  guestRoom(world, -11.2, y);
  const F = ceilingFcu(world, [-5.55, y, -2.65]);
  F.led.material.emissiveIntensity = 2;
  const air = airFlow(F.outlet);
  F.air = air;
  const yp = F.supPort[1], circuit = `fcu-${i}`;
  // 接管朝 +x：供水沿后墙 z = -2.8 直通供水立管；回水在 z = -2.5，往前绕到回水立管。风盘停了这两段支管变灰、不流动
  pipe(world, [F.supPort, [RS[0], yp, F.supPort[2]]], 0.05, SUP, { circuit });
  pipe(world, [F.retPort, [-4.5, yp, F.retPort[2]], [-4.5, yp, RR[1]], [RR[0], yp, RR[1]]], 0.05, RET, { circuit });
  X.flowing(circuit, () => FCU_ON(i));
  tee(world, [RS[0], yp, RS[1]], SUP, R);
  tee(world, [RR[0], yp, RR[1]], RET, R);
  pipe(world, [F.drain, [-4.85, y + 2.6, -2.7], [-4.85, y + 2.6, -2.2], [-3.15, y + 2.6, -2.2]], 0.025, DRAIN);
  tee(world, [-3.15, y + 2.6, -2.2], DRAIN, 0.035);
  const g = piece("F18G");
  g.position.set(-6.5, y + 1.3, -2.99);
  if (i !== 3) g.add(X.product("F18G", 1.6));
  if (i === 3) {
    g.userData.tag = tag(g, `F18G <b data-screen="f18"></b>`, [0, 0.32, 0.05]);
    // 温控器屏幕：盖住模型上印的液晶区，亮屏时背光 + 读数，灭屏时整块暗下去
    const cv = document.createElement("canvas");
    cv.width = 360, cv.height = 252;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const model = X.product("F18G", 1.6);
    g.add(model);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    scr.visible = false;
    g.add(scr);
    // 模型是异步加载的：加载完后量出正面，屏幕贴在正面上，盖住模型上印的液晶区（液晶区约占宽 88%、高 62%，中心在离顶 35% 处）
    F.fitScreen = () => {
      g.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(model);
      if (b.isEmpty()) return false;
      b.translate(g.position.clone().negate());
      const W = b.max.x - b.min.x, H = b.max.y - b.min.y;
      scr.scale.set(W * 0.88, H * 0.62, 1);
      scr.position.set((b.min.x + b.max.x) / 2, b.max.y - H * 0.353, b.max.z + 0.0008);
      scr.visible = true;
      F.card.k.position.y = g.position.y + (b.min.y + b.max.y) / 2; // 卡槽和温控器并排、中心同高
      return true;
    };
    F.screen = (on) => {
      const c = cv.getContext("2d");
      c.fillStyle = on ? "#d9f1ff" : "#3a3f43";
      c.fillRect(0, 0, 360, 252);
      if (on) {
        c.fillStyle = "#16242e";
        c.textBaseline = "alphabetic";
        c.font = "26px sans-serif";
        c.fillText("空调", 16, 38);
        c.fillText("室内温度 29℃", 196, 38);
        c.fillText("设定", 16, 120);
        c.font = "bold 120px sans-serif";
        c.fillText("26", 92, 172);
        c.font = "bold 48px sans-serif";
        c.fillText("℃", 244, 172);
        c.font = "26px sans-serif";
        c.fillText("❄ 制冷    风速 自动", 16, 232);
      }
      tex.needsUpdate = true;
    };
    F.screen(true);
    // 插卡取电开关：白色面板 + 卡槽，房卡从上往下插进去
    const k = new THREE.Group();
    k.position.set(-6.36, y + 1.3, -2.99);
    world.add(k);
    // 面板下半截厚、上半截薄：卡从下半截顶上的槽口插进去，下半截挡住插进去的部分，上半截前面露出卡头
    const PLATE = mat("#f4f4f1", { rough: 0.4 });
    block(k, [-0.043, -0.043, 0], [0.043, 0.012, 0.012], PLATE);
    block(k, [-0.043, 0.012, 0], [0.043, 0.043, 0.003], PLATE);
    block(k, [-0.03, 0.011, 0.003], [0.03, 0.0125, 0.0115], MAT.dark); // 卡槽口
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.004, 16), new THREE.MeshStandardMaterial({ color: "#3fd27a", emissive: "#3fd27a", emissiveIntensity: 1.5 }));
    lamp.position.set(0, -0.028, 0.0125);
    k.add(lamp);
    const card = new THREE.Group();
    k.add(card);
    // 卡片贴在面板表面后面（z 比面板正面浅），插进去的部分被面板挡住，只露出上面一截
    block(card, [-0.027, 0, 0.004], [0.027, 0.085, 0.006], mat("#ffffff", { rough: 0.35 }));
    block(card, [-0.027, 0.06, 0.0061], [0.027, 0.085, 0.0063], mat("#b8892f", { rough: 0.4 })); // 卡面的酒店标识条
    F.card = { card, lamp, k };
    const cardTag = tag(k, `插卡取电 <b data-screen="card"></b>`, [0, 0.16, 0.05]);
    focusable(k, { dir: [0.15, 0.1, 1], dist: 0.7, tag: cardTag, action: () => ((CARD.in = !CARD.in), (CARD.timer = 0)) });
  }
  focusable(g, { dir: [0.15, 0.1, 1], dist: 0.9, tag: g.userData.tag });
  return F;
});
drainRiser(world, [-3.15, -2.2], FLOORS[3] + 2.6);
if (!LITE) { // 屋面 4G 温湿度（产品件，方案库里不显示）
  const g = piece("4G温湿度");
  g.position.set(-3.4, ROOF, 1.6);
  cyl(g, 0.025, 1.4, [0, 0.7, 0], MAT.steel, { segments: 10 });
  const d = X.product("4G温湿度", 2.4);
  d.position.set(0, 1.3, 0.05);
  g.add(d);
  g.userData.tag = tag(g, `4G 温湿度 <b data-screen="out"></b>`, [0, 1.8, 0]);
  focusable(g, { dir: [1, 0.3, 0.35], dist: 1.4, lift: 0.55, tag: g.userData.tag });
}

// 方案 4：配电室 4# 柜由定频启动柜换成新变频柜的演示（retrofit.js）
if (!LITE) mountRetrofit(X, { ...DUTY4, rotY: Math.PI / 2, MODE: 4, PUMP_TAGS: [CHWP[0], CWP[0]].map((P) => [world, [P.gx, 2.1, PZ + 0.2]]) });
// 方案 5：本地 / 原有集控 / 飞奕集控三套控制并存（coexist.js 的流程图）；切换时镜头跳到 4# 柜门、原有集控箱或 1# 智能模块控制柜
if (!LITE) mountCoexist(X, { MODE: 5, CS, CHLS, PUMPS, STATIONS, PUMP_ON, CHL_ON, DDC, P1C1: P1C[0], DUTY4: DUTY4.cab, WTEE_TAG });

// ---------- 动画 ----------
const TMPV = new THREE.Vector3();
let CLOCK = 0;
onFrame((dt, r, st) => {
  for (const w of DROP_WALLS) {
    const goal = w.facing(X.camera.position) ? w.low : w.top;
    if (Math.abs(w.h - goal) > 0.002) (w.h = ease(w.h, goal, dt, 0.25)), layoutDropWall(w);
    for (const [o, y] of w.attached) o.visible = w.h > y;
  }
  STATIONS.forEach((S, k) => {
    if (st.mode !== 5) S.sa = "auto";
    S.update(dt, { running: PUMP_ON(k) });
  });
  // 柜里的说明标签（WTEE、冷机主控板、主断路器）：柜门开着、镜头走近了才显示
  for (const [t, cab] of [...(WTEE_TAG ? [[WTEE_TAG, P1C[0]]] : []), ...INNER_TAGS]) t.userData.hidden = !(cab.t > 0.85 && X.camera.position.distanceTo(cab.g.getWorldPosition(TMPV)) < 4.5);
  // 冷机主控板指示灯：一列灯慢闪（运行的机组），开关电源、电流模块灯常亮
  CHLS.forEach((c, i) => {
    const on = CHL_ON(i);
    c.ctl.boardLeds.forEach((set, k) => set(k === 4 ? 0 : on && Math.sin(CLOCK * 3 + k * 1.7) > 0 ? 1 : 0.2));
    c.ctl.cmLed(1), c.ctl.psuLed(1);
  });
  CLOCK += dt;
  TOWERS.forEach((t) => (t.rotor.rotation.y += 9 * dt));
  AHUS.forEach((A) => (A.wheel.rotation.z += 10 * dt));
  AIRS.forEach((air) => air(dt, true));
  // 4F 房卡：每 5 秒自动插 / 拔一次；卡平滑滑进滑出（插到底后露出 2 厘米）
  if ((CARD.timer += dt) > CARD.period) (CARD.in = !CARD.in), (CARD.timer = 0);
  CARD.t = ease(CARD.t, CARD.in ? 1 : 0, dt, 0.18);
  FCUS.forEach((F, k) => {
    const on = FCU_ON(k + 2);
    F.air(dt, on);
    F.led.material.emissiveIntensity = on ? 2 : 0;
    if (!F.card) return;
    if (!F.fitted) F.fitted = F.fitScreen();
    F.card.card.position.y = -0.035 + (1 - CARD.t) * 0.09; // 插到底：槽口上露出约 3 厘米；拔出：整张卡悬在槽口上方
    F.card.lamp.material.emissiveIntensity = on ? 1.5 : 0;
    if (F.lit !== on) F.screen(on), (F.lit = on);
  });
});
CHLS.forEach((c, i) => X.running(c.g, () => CHL_ON(i), { on: "#35b56e" }));
PUMPS.forEach((p, k) => X.running(p.g, () => PUMP_ON(k), { on: "#2f6fd8" }));
TOWERS.forEach((t) => X.running(t.g, () => true));
AHUS.forEach((A) => X.running(A.g, () => true));
FCUS.forEach((F, k) => X.running(F.g, () => FCU_ON(k + 2)));
// ---------- 方案库（plan-library.js、lib-a.js）：方案文件从 ctx 里拿机房里的设备和位置 ----------
A_LIB = !LITE ? null : buildLibA(X, { only: LIB_SEQ, world, CHLS, PUMPS, CHWP, CWP, PZ, Z, HY, HR: R /* 总管半径（ctx 里的 R 是 lib-a 的保留区域表，换个名字） */, RC, AX0, AZ1, XP, FLOORS, ROOF, DUTY4: DUTY4.cab, DUTY_Z, TX_DUTY, YT, TZ_MID, RS, RR, PUMP_ON, STATIONS });
const LIBUI = LITE ? mountLibrary(X, { A: A_LIB, retro: RETRO, home: HOME_VIEW, lite: true }) : null; // 不带 lib：方案库不建，原场景照旧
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
