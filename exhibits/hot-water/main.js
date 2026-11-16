// 场景 14：生活热水系统。一栋四层酒店，两套热源分管（按技术支持意见；2026-11-03 用户定：泳池放顶层，热泵供泳池、锅炉供下面三层）：
// 屋面热泵机房：2 台空气源热泵 + 泳池热水箱 + 2 台热泵循环泵（吸水总管先汇合再分到两台泵，并联）+ 2 台泳池供水泵（一用一备）+ 补水 + 泳池回水电磁阀，往下供 4F 泳池；
//   泳池负荷小时只开 1# 热泵，负荷大了 2# 热泵（辅助热源）自动启动。方案 1 看泳池负荷（换水后补热），方案 2 看天气。
// B1 锅炉房：燃气热水锅炉一直开着，客房容积式换热器（锅炉水走罐里的盘管、自来水在罐里被加热，两边不混）+ 2 台客房供水泵（一用一备，方案 1 用水高峰时 2# 辅助）+ 回水电磁阀，往上供 1F～3F：
//   1F 大堂洗手间（洗手盆）、2F 客房（花洒）、3F 客房（浴缸）。方案 3 的回水循环再热在这边。
// 4F 泳池东边一个换热间：屋面 50 ℃ 热水过板换，泳池循环泵把池水抽出来加热到 30 ℃ 左右再回池（技术支持：不能 50 ℃ 直接进池）。
// 3F / 4F 之间两套热水系统用联通管 + 电动阀连起来（平时关，方案 1 可打开让热泵帮客房）。屋面两台循环泵出口汇进进水总管再分给两台热泵（解耦）。
// B1 锅炉房：燃气泄漏探测器（吸顶）、烟气 CO 报警器（烟道旁），只显示、报警。
// 4F 泳池吊顶里一台新风机，B25LG 控制开关（三个方案都有，不联动）。
// B1 东南角集水坑（原 17 号场景并进来，三个方案都有）：容积式换热器溢水、排污排进坑里，两台潜水排水泵一用一备，浮球液位和启停泵是排水泵控制箱自带的逻辑（不归我们控制）；我们只放一个 FQ31，读超高液位报警信号、4G 报警上云（矩阵 17 号「4G 远程可检测，改善传统的有线分布形式」，用户定：FQ24 改 FQ31）；
//   高液位 1# 泵启动，超高液位报警 + 2# 泵一起排，低液位停泵。面板「集水坑」按钮模拟大量进水。
// 方案 2：W01P 贴在两台热泵和锅炉的电控箱上（各一个，不用控制柜），每个旁边一个 30W开关电源供 24V；室外温度三种来源：云端天气预报 / 4G 温湿度 / 普通温湿度传感器 + FQ31。
// 方案 1、3：热泵机房、锅炉房各一台控制柜：屋面 W01P + 30W开关电源 + 4G 开关；B1 W01P + 30W开关电源、FQ24（水泵启停联锁）、FQ23S（方案 1，阀门 / 泵状态和开关）、4G 开关。
// （11-16 用户：W03G 换成 W01P；照 11-12 定的规矩，每个 W01P 配一个 30W开关电源，摆法和接线见 w01p-power.js）
// 楼体、管线、阀门、传感器、控制柜照 01 号场景的做法；传感器、阀门模型用本目录 waitanyuan-parts.js（从 01 复制）。
// 教学示意参数：每台热泵制热量 40 kW（室外 15 ℃）、28 kW（−5 ℃）；泳池加热负荷：晴 32 kW、寒潮 48 kW、平时 25 kW、换水后补热 65 kW；
// 泳池热水箱 50 ℃（方案 2 寒潮 55 ℃），泳池 28 ℃；客房容积式换热器 55 ℃（方案 2 寒潮 60 ℃），用水低谷 25 kW、高峰 65 kW；回水低于 42 ℃ 开回水电磁阀回水箱再加热（技术支持原理图）。
import { createExhibit, modesOf, ease, THREE } from "./kit/exhibit-kit.js";
import { sensorModel, valveModel } from "./waitanyuan-parts.js";
import { M as MAT, RET, DRAIN, CABLE, building, airCooledModule, ductedUnit, duct, pump, guestRoom, tee, pipe, block, cyl, ball, mat, label } from "./kit/equipment.js";
import { buildLibF, LIB, LIB_MODES } from "./lib-f.js";
import { mountLibrary } from "./plan-library.js";
import { onFace, cabWires, settled } from "./w01p-power.js";
import feiyiLogo from "../../src/assets/feiyi-logo.svg?inline"; // 加载遮罩上的飞奕标识（同 01）

// ---------- 方案库（2026-11-12 照 01 / 16 加的）：网址带 lib=N 时直接打开本场景方案库第 N 条（plan-library.js、lib-f.js、plans/）；不带 lib 就是原来的场景 ----------
const URLQ = new URLSearchParams(location.search);
const LIB_SEQ = URLQ.has("thumb") ? 0 : Number(URLQ.get("lib")) || 0;
const LIB_VEIL = LIB_SEQ > 0 ? document.createElement("div") : null;
if (LIB_VEIL) {
  LIB_VEIL.className = "lib-veil";
  LIB_VEIL.innerHTML = `<div class="lib-veil-box"><img src="${feiyiLogo}" alt="飞奕 · 专注中央空调接入"><div class="lib-veil-bar"><i class="creep"></i><i class="real"></i></div><p>正在加载 3D 演示…</p></div>`;
  document.body.append(LIB_VEIL);
  await new Promise((go) => {
    const t = setTimeout(go, 150);
    requestAnimationFrame(() => requestAnimationFrame(() => (clearTimeout(t), go())));
  });
}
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
  mgr.itemStart = function (url) { LOADS.total++; LOADS.last = performance.now(); return itemStart.call(this, url); };
  mgr.itemEnd = function (url) { LOADS.done++; LOADS.last = performance.now(); veilProgress(); return itemEnd.call(this, url); };
}
// 进方案库时藏起来的场景件（RETRO：场景库里我们加装的传感器、集水坑 FQ31 箱）；LIBFLOW：方案库每帧写（flow 水流快慢、boilerOff 锅炉停火）
const RETRO = [];
const hideLib = (o) => (RETRO.push(o?.g ?? o), o);
const LIBFLOW = { flow: 1, boilerOff: false };
const inLib = (st) => !!MODES[st.mode - 1]?.lib;

// 方案清单从矩阵读（2026-11-05 主理人同意，矩阵 data/scenarios.json 已按我们的改）：FQ51 → FQ31（技术支持确认）；三个方案都加 B25LG（泳池新风机）
// 和 FQ31（集水坑，原 17 号，报警上云）；最全的「整体控制」放第一个，天气联动第二
const MODES = [...modesOf("生活热水系统"), ...LIB_MODES]; // 方案库的方案不出按钮（hidden），方案号接在后面（4～8）
const M_FULL = 1, M_WEATHER = 2, M_LOOP = 3; // 方案号：整体控制 + 辅助热源 / 天气联动 / 水箱温度循环再热
const WATER = "#58b7e6"; // 自来水补水（同 01）
const SUP = "#e0483a"; // 热水供水：红（按技术支持手绘图）。回水沿用橙色 RET
const fmt = (v, d = 1) => v.toFixed(d);
const SRC = ["云端天气预报", "4G 温湿度", "普通温湿度传感器 + FQ31"];

// 集水坑（原 17 号）：k 液位 0～1（0.2 低、0.6 高、0.85 超高），p1 / p2 两台排水泵，在 onFrame 里推进，solve 读它
const SUMP = { k: 0.35, p1: false, p2: false, alarm: false }; // alarm：超高液位报警，降回高液位以下才解除
const SUMP_LO = 0.2, SUMP_HI = 0.6, SUMP_HH = 0.85;
function solve(st) {
  const cold = st.mode === M_WEATHER && st.cold;
  const outdoor = cold ? -5 : 15;
  // 屋面热泵 → 泳池
  const unitKw = cold ? 28 : 40;
  const load = st.mode === M_WEATHER ? (cold ? 48 : 32) : st.mode === M_FULL && st.pool ? 65 : 25;
  const two = load > unitKw; // 1 台不够就开 2 台（2# 是辅助热源）
  const poolT = cold ? 55 : 50;
  const each = two ? load / 2 : load;
  // B1 锅炉 → 客房
  const roomT = cold ? 60 : 55;
  const roomLoad = st.peak && st.mode !== M_WEATHER ? 65 : 25;
  const pump2 = st.mode === M_FULL && st.peak; // 用水高峰：客房供水泵 2# 辅助启动
  const valley = st.mode === M_LOOP && !st.peak;
  const retT = valley ? 39.5 : 46;
  const retOpen = st.mode !== M_LOOP || retT < 42;
  return {
    two, pump2, retOpen, src: st.src,
    flowSpeed: 0.8 * LIBFLOW.flow, // 方案库看水泵降频时水流慢一点
    screens: {
      out: `${outdoor} ℃`,
      tank: `${fmt(poolT)} ℃`,
      sup: `${fmt(poolT - 1.5)} ℃`,
      pres: "0.25 MPa",
      ret: `${fmt(poolT - 11)} ℃`,
      rv: "开 · 回水箱",
      hp1: `运行 · ${fmt(each, 0)} kW`,
      hp2: two ? `运行 · ${fmt(each, 0)} kW` : "待机",
      load: `负荷 ${load} kW · ${two ? "2 台" : "1 台"}`,
      w01pa: `室外 ${outdoor} ℃ → 泳池水箱 ${poolT} ℃ · ${two ? "2 台" : "1 台"}`,
      w01pr: two ? "泳池负荷大 · 2# 辅助启动" : "泳池负荷正常 · 1# 运行",
      w01pb: `室外 ${outdoor} ℃ → 客房水箱 ${roomT} ℃`,
      w01pB: st.mode === M_FULL ? (pump2 ? "用水高峰 · 供水泵 2# 辅助" : "用水低谷 · 供水泵 1# 运行") : valley ? "回水 39.5 ℃ · 循环再热" : "回水正常",
      gas: "0 %LEL · 正常",
      co: "0 ppm · 正常",
      boiler: st.link ? `运行 · ${roomLoad} kW（热泵分担一部分）` : `运行 · ${roomLoad} kW`,
      pool: "28 ℃",
      hxp: `一次侧 ${fmt(poolT - 1.5)} → ${fmt(poolT - 11)} ℃ · 泳池水 26 → 30 ℃`,
      poolIn: "30 ℃",
      sumpL: `液位 ${fmt(SUMP.k * 100, 0)}%${SUMP.alarm ? " · 超高液位报警" : SUMP.k > SUMP_HI ? " · 高液位" : ""}`,
      sump1: SUMP.p1 ? "运行 · 排水" : "待机",
      sump2: SUMP.p2 ? "运行 · 一起排" : "备用",
      sumpQ: SUMP.alarm ? "超高液位报警 → 已 4G 上报云端" : "无报警 · 监测中",
      ptank: `${fmt(roomT)} ℃`,
      psup: `${fmt(roomT - 1.5)} ℃`,
      pret: `${fmt(retT)} ℃`,
      brv: retOpen ? "开 · 回水箱" : "关",
      src: SRC[st.src],
      fan: st.fan ? "运行" : "已关",
      lnk: st.link ? "开 · 热泵帮客房供热" : "关",
    },
  };
}

const X = createExhibit({
  modes: MODES,
  state: { cold: false, peak: false, pool: false, inflow: false, link: false, src: 1, fan: true },
  view: { pos: [29, 24, 61], target: [0, 10.8, 0] },
  inputs: [
    { type: "button", key: "cold", label: "室外天气", on: "寒潮 −5 ℃（点击回暖）", off: "晴 15 ℃（点击降温）", only: [M_WEATHER] },
    { type: "choice", key: "src", label: "室外温度来源", options: SRC, only: [M_WEATHER] },
    { type: "button", key: "pool", label: "泳池负荷", on: "大 · 换水后补热（点击恢复）", off: "正常（点击模拟换水）", only: [M_FULL] },
    { type: "button", key: "peak", label: "客房用水", on: "高峰（点击回到低谷）", off: "低谷（点击模拟高峰）", only: [M_FULL, M_LOOP] },
    { type: "button", key: "link", label: "3F / 4F 联通阀", on: "开 · 热泵帮客房（点击关）", off: "关（点击打开）", only: [M_FULL] },
    { type: "button", key: "inflow", label: "集水坑", on: "大量进水中 · 到超高液位自动停", off: "平时（点击模拟一次大量进水）" },
  ],
  legend: ["热水供水", "热水回水", "自来水补水", "排水", ["压力排水（集水坑）", "#7d8a6a"], "通讯线"], // 颜色在本场景 kit/exhibit-kit.js 的 LEGEND
  solve,
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;
const IDX = {}; // 右侧设备索引要飞到的东西（见文件末尾）

// ---------- 楼体：四层酒店 + B1 锅炉房（标高同 01） ----------
const X0 = -8, X1 = 8, Z0 = -3, Z1 = 3;
const PIT = { x0: 6.45, x1: 7.85, z0: 1.9, bot: -1.2 }; // B1 集水坑：东南角（贴东墙、楼前沿剖开给人看），坑内净尺寸、坑底标高
const FLOORS = [4.25, 7.55, 10.85, 14.15];
const [F1, F2, F3, F4] = FLOORS;
const ROOF = 17.45;
const GRADE = 3.8;
building(world, { x0: X0, x1: X1, z0: Z0, z1: Z1, floors: FLOORS.map((y) => ({ y })), roof: ROOF, back: false, pit: [PIT.x0 - 0.15, PIT.x1 + 0.15, PIT.z0 - 0.15] }); // 后墙在下面做成会落下的墙
const PX0 = -7.4, PX1 = 0.6, PZ0 = -2.4, PZ1 = 2.2, PT = F4 + 1.2; // 4F 泳池池体外沿、池壁顶标高（池体做在楼板上）
// B1 东侧：土层、草皮、地下室外墙（building() 只画西侧）
block(world, [X1 + 0.2, -0.1, Z0 - 2.8], [X1 + 1.4, GRADE, Z1], MAT.soil);
block(world, [X1 + 0.2, GRADE, Z0 - 2.8], [X1 + 1.4, GRADE + 0.06, Z1], MAT.grass);
block(world, [X1, 0, Z0], [X1 + 0.2, GRADE, Z1], MAT.conc);
label(world, "生活热水系统 · 酒店", [0, ROOF + 5.4, 1.5], "tag tag-main");
[["B1 · 锅炉房（客房热水）", 0], ["1F · 大堂 · 洗手间", F1], ["2F · 客房（花洒）", F2], ["3F · 客房（浴缸）", F3], ["4F · 游泳池", F4], ["屋面 · 热泵机房（泳池加热）", ROOF]].forEach(([t, y]) => label(world, t, [X0 - 0.2, y + 0.35, Z1 + 0.1], "tag tag-floor"));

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
// 一对面对面的泵（a 正着摆、b 掉头摆）：两进口之间一根直管，正中间三通进水；两出口上到 dy 再连成一根，正中间三通出水
// 返回 [进水三通, 出水三通] 的位置；circuit 两台各一段（备用泵停着时它那半段变灰）
// 一对并排、朝同一个方向的泵（照用户手绘图，技术支持意见）：两台泵前后并排（z 不同、x 相同），
// 进口一侧一根吸水总管、出口一侧一根出水总管，水从吸水总管正中间进、出水总管正中间出（先汇合再分 / 先分再汇合，坏一台另一台照常）。
// 返回 [进水三通, 出水三通]；出水三通往 +x / -x（outDir）水平出去，不和总管重叠
function pumpPair(a, b, dy, color, ca, cb) {
  const dirIn = Math.sign(a.inlet[0] - a.x); // 进口朝哪边（+1 东 / -1 西）
  const hx = a.inlet[0] + dirIn * 0.35, yi = a.inlet[1], zi = (a.z + b.z) / 2;
  const ox = a.outlet[0], zo = (a.outlet[2] + b.outlet[2]) / 2;
  for (const [P, c] of [[a, ca], [b, cb]]) {
    pipe(world, [[hx, yi, zi], [hx, yi, P.z], P.inlet], RH, color, { circuit: c }); // 吸水总管 → 这台泵进口
    pipe(world, [P.outlet, [ox, dy, P.outlet[2]], [ox, dy, zo]], RH, color, { circuit: c }); // 这台泵出口 → 出水总管
  }
  tee(world, [hx, yi, zi], color, R);
  tee(world, [ox, dy, zo], color, R);
  return [[hx, yi, zi], [ox, dy, zo]];
}
const dedupe = (pts) => pts.filter((p, i) => !i || p.some((v, k) => Math.abs(v - pts[i - 1][k]) > 1e-3));
const wire = (pts, parent = world) => pipe(parent, dedupe(pts), 0.01, CABLE);
const cap = (at, axis, color, r = R) => cyl(world, r * 1.2, 0.04, at, mat(color, { rough: 0.4 }), { axis, segments: 20 }); // 管端封堵
const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
// 传感器：温度、压力用产品库的「温度传感器」「压力传感器」造型（11-05 主理人换的模型），水表没有模型，还用 waitanyuan-parts 画的（同 01）。
// at 为安装点：rot 为空时立在管顶；贴罐壁的传感器 rot 把探头转成水平朝罐里插。返回 { g, exit }，exit 为信号线出线口的世界坐标
// exit：温度传感器从接线盒侧面的电缆头出线，压力传感器从顶上插头侧面出线（模型毫米坐标，乘缩放倍数）；dip：温度传感器是插入式，探头往下插进管里 dip 毫米
// 温度传感器 11-06 换成带接线盒的插入式模型（高 260 mm）：探杆 0～90 mm、接头 90～110 mm、往上是接线盒，电缆头朝 -x 伸出（高约 195 mm）；探杆偏离模型中心 13 mm，挪回管子中心。14 号的信号线都先往 +x 走，所以 rotY 转半圈、电缆头朝 +x（ox、exit 是转过以后的数）。tagY：标签高度（米）
const SENSOR = { temperature: { id: "温度传感器", s: 1.3, exit: [88, 195, 0], dip: 60, ox: -13, rotY: Math.PI, tagY: 0.45 }, pressure: { id: "压力传感器", s: 2.3, exit: [32, 186, 0], dip: 0 } };
function sensor(kind, device, at, rot, name) {
  const g = new THREE.Group();
  world.add(g);
  g.position.set(...at);
  if (rot) g.quaternion.copy(rot);
  const p = SENSOR[kind];
  let exit;
  if (p) {
    const m = X.product(p.id, p.s);
    m.position.set(-(p.ox ?? 0) * 0.001 * p.s, -p.dip * 0.001, 0); // 插入式探头：下端插进管里 / 罐里 dip 毫米
    m.rotation.y = p.rotY ?? 0;
    g.add(m);
    exit = p.exit.map((v, k) => v * 0.001 * p.s - (k === 1 ? p.dip * 0.001 : 0));
  } else {
    const m = sensorModel({ sensorKind: kind, ...device });
    g.add(m.g);
    exit = m.exit;
  }
  g.userData.tag = tag(g, name, [0, p?.tagY ?? 0.62, 0], "tag tag-near");
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.4, tag: g.userData.tag });
  g.updateMatrixWorld(true);
  return { g, exit: g.localToWorld(new THREE.Vector3(...exit)).toArray() };
}
// 阀门：电动 / 电磁阀用产品库的「电动阀」，手动阀用「手阀」（11-05 主理人换的模型）；止回阀没有模型，还用 waitanyuan-parts 画的（kind: "check"）。
// axis 为管道走向；两个模型的管道都沿局部 x，按管径缩放（法兰半径约为管半径的 1.9 倍，同原来画的阀门），管道中心对到 at。
// 电动阀执行器顶上加一个开关指示（绿灯亮 = 开），setValve 按状态亮灭
const VALVE = { 电动阀: { r: 146, cy: 146, cz: 4, top: 610 }, 手阀: { r: 139, cy: 144, cz: 6, top: 539 } }; // 模型毫米：法兰半径、管道中心、总高
function valve(at, axis, name, { pipeR = R, indicator = true, kind = indicator ? "电动阀" : "手阀", stem } = {}) { // stem：竖管上的阀，执行器 / 手轮朝哪边（默认 +z）
  let g, top;
  if (kind === "check") {
    g = valveModel(pipeR, false);
    g.scale.setScalar(pipeR < 0.06 ? 0.6 : 1);
    top = 0.75;
  } else {
    const v = VALVE[kind], s = (pipeR * 1.9) / (v.r * 0.001);
    g = new THREE.Group();
    const m = X.product(kind, s);
    m.position.set(0, -v.cy * 0.001 * s, -v.cz * 0.001 * s);
    g.add(m);
    top = (v.top - v.cy) * 0.001 * s;
    if (kind === "电动阀" && indicator) {
      const lit = new THREE.MeshStandardMaterial({ color: "#39d98a", emissive: "#39d98a", emissiveIntensity: 0.9, roughness: 0.4 });
      const ind = new THREE.Group();
      ind.position.set(0, top + 0.01, 0);
      for (const [geometry, position] of [[new THREE.BoxGeometry(0.2 * s, 0.025 * s, 0.045 * s), [0.06 * s, 0.012 * s, 0]], [new THREE.SphereGeometry(0.03 * s, 12, 8), [0, 0.035 * s, 0]]]) {
        const mesh = new THREE.Mesh(geometry, lit);
        mesh.position.set(...position);
        ind.add(mesh);
      }
      g.add(ind);
      g.userData.indicator = { group: ind, material: lit };
      top += 0.07 * s;
    }
  }
  g.position.set(...at);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const [ax, ay] = { x: [V(1, 0, 0), V(0, 1, 0)], z: [V(0, 0, 1), V(0, 1, 0)], y: [V(0, 1, 0), stem ? V(...stem) : V(0, 0, 1)] }[axis];
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, ay, ax.clone().cross(ay)));
  world.add(g);
  const tagObj = tag(g, name, axis === "y" ? [0.35, 0, 0] : [0, top + 0.15, 0], "tag tag-near");
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: tagObj });
  return g;
}
// 方案库要用：只做阀门造型（不挂标签、不登记点击），返回 { g, top }；axis 管道走向，size 在按管径算的大小上再缩放（照 16）
function valveBody(kind, axis, pipeR, indicator, size = 1) {
  const v = VALVE[kind], s = ((pipeR * 1.9) / (v.r * 0.001)) * size;
  const g = new THREE.Group();
  const m = X.product(kind, s);
  m.position.set(0, -v.cy * 0.001 * s, -v.cz * 0.001 * s);
  g.add(m);
  let top = (v.top - v.cy) * 0.001 * s;
  if (indicator) {
    const lit = new THREE.MeshStandardMaterial({ color: "#39d98a", emissive: "#39d98a", emissiveIntensity: 0.9, roughness: 0.4 });
    const ind = new THREE.Group();
    ind.position.set(0, top + 0.01, 0);
    for (const [geometry, position] of [[new THREE.BoxGeometry(0.2 * s, 0.025 * s, 0.045 * s), [0.06 * s, 0.012 * s, 0]], [new THREE.SphereGeometry(0.03 * s, 12, 8), [0, 0.035 * s, 0]]]) {
      const mesh = new THREE.Mesh(geometry, lit);
      mesh.position.set(...position);
      ind.add(mesh);
    }
    g.add(ind);
    g.userData.indicator = { group: ind, material: lit };
    top += 0.07 * s;
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const [ax, ay] = { x: [V(1, 0, 0), V(0, 1, 0)], z: [V(0, 0, 1), V(0, 1, 0)], y: [V(0, 1, 0), V(0, 0, 1)] }[axis];
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, ay, ax.clone().cross(ay)));
  return { g, top };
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
// flip：掉头摆（进口朝 −x），一对泵进口面对面，中间一根直管、正中间三通接水箱——不用总管、没有堵头、一眼看出是并联
function hwPump(x, y, z, name, dim = false, flip = false) {
  block(world, [x - (flip ? 0.7 : 0.75), y, z - 0.35], [x + (flip ? 0.75 : 0.7), y + 0.12, z + 0.35], MAT.conc);
  const p = pump(world, [x, y, z], { length: PL, plinth: false, rotY: flip ? -Math.PI / 2 : Math.PI / 2 });
  if (flip) {
    const k = PL / 1.5;
    p.inlet = [x - 0.75 * k, y + 0.44 * k, z];
    p.outlet = [x - 0.19 * k, y + 0.7 * k, z + 0.048 * k];
  }
  const t = label(world, name, [x, y + 1.25, z + 0.2], dim ? "tag tag-dim" : "tag tag-near");
  focusable(p.g, { dir: [0.4, 0.5, 1], dist: 2.6, tag: t });
  return { ...p, x, z, flip };
}
// 泵的电源线落到电机上（11-13 用户：泵上的线没连上——原来线停在离地 0.6 m，电机顶面只有约 0.45 m，悬着一截）：
//   模型加载完后从线头往下打一条射线，测到电机外壳顶面，补一段竖线接上（按落位后的外形测，不按模型里的零件找；测不到就跳过并提示）
const motorX = (p) => p.x + (p.flip ? 0.45 : -0.45); // 电机在进口的另一头
function motorDrop(p, at, parent = world) {
  Promise.resolve(p.ready).then(() => {
    parent.updateMatrixWorld(true);
    p.g.updateMatrixWorld(true); // 模型刚挂上，矩阵还没更新
    const from = parent.localToWorld(new THREE.Vector3(...at));
    const hit = new THREE.Raycaster(from, new THREE.Vector3(0, -1, 0)).intersectObject(p.g, true)[0];
    if (!hit) return console.warn("泵的电源线：电机顶面没测到，跳过", at);
    const y = parent.worldToLocal(hit.point.clone()).y;
    if (y < at[1] - 0.005) wire([at, [at[0], y + 0.004, at[2]]], parent);
  }).catch((e) => console.warn("泵的电源线：", e));
}
// FQ23S 还不在产品库里：件名用矩阵写法（方案切换照常装卸），造型先借同系列的 FQ23；主理人把型号加进 data/products.json 后换回来即可。
// W03G 11-05 已进产品库，用真模型；11-16 用户：W03G 换成 W01P（产品库有 W01P，模型借 W01G），每个 W01P 配一个 30W开关电源
const W01P_MODEL = "W01P", FQ23S_MODEL = "FQ23";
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
    let prevUp = false;
    const placed = []; // 这一行已经摆好的标签（柜内坐标）：{ up, x, y }
    for (const [i, it] of list.entries()) {
      it.g.position.x = x + it.w / 2 - it.cx;
      it.g.userData.home = railY - it.cy; // 框架按 home 做装卸动画的上下位置
      const lb = it.g.userData.label; // 同一行相邻两件的标签一上一下，免得叠在一起
      if (lb) {
        // userData.labelUp：标签固定在上 / 下（11-16：W01P 在上、30W开关电源在下，红黑线在两件上面）；没给就和前一件反着来
        const up = it.g.userData.labelUp ?? (i ? !prevUp : true);
        const cx = it.g.position.x + it.cx;
        let y = it.g.userData.home + (up ? it.top + 0.06 : it.bot - 0.05);
        // 同一边、隔得近（< 0.3 m）的前一个标签再往外错开 0.05 m（一行三件时第一、三件的标签在同一边，W01P、30W 都窄，挨得很近）
        const near = placed.filter((o) => o.up === up && Math.abs(o.x - cx) < 0.3).map((o) => o.y);
        if (near.length) y = up ? Math.max(y, Math.max(...near) + 0.05) : Math.min(y, Math.min(...near) - 0.05);
        lb.position.set(it.cx, y - it.g.userData.home, 0.15);
        placed.push({ up, x: cx, y });
        prevUp = up;
      }
      it.g.userData.laid = true; // 排好了（W01P 和 30W开关电源之间的线按排好的位置画，见 w01p-power.js）
      x += it.w + gap;
    }
  }
}
// 方案 2：W01P 直接贴在设备电控箱上（每台设备一个），旁边同一面上一个 30W开关电源给它供 24V（11-16 用户：W03G 换成 W01P）。
// face 为贴装面中心、面朝 +z：一小段导轨上左边 30W、右边 W01P，红黑线 30W 顶上 → W01P 顶上插头，220V、485 从下面的进线护口进电控箱（w01p-power.js）。
// 返回导轨和线那一组（右侧设备索引飞过去看两件用，它的外框正好框住两件）
const S_DEV = 1.6;
function w01pOnDevice(face, screen) {
  const L = onFace(world, S_DEV, face);
  const g = piece("W01P"), p = piece("30W开关电源");
  for (const [o, at] of [[g, L.w], [p, L.p]]) {
    o.userData.only = [M_WEATHER];
    o.userData.lift = 0.15;
    o.position.set(...at);
  }
  g.add(X.product(W01P_MODEL, S_DEV));
  p.add(X.product("30W开关电源", S_DEV));
  g.userData.label = tag(g, `W01P <b data-screen="${screen}"></b>`, L.labelW);
  p.userData.label = tag(p, "30W开关电源 · 24V 供电", L.labelP);
  onFrame(() => (L.kit.visible = settled(g) && settled(p))); // 导轨、线跟着两件出没
  return L.kit;
}
// 方案 1、3 控制柜里：W01P 和 30W开关电源挨着卡在同一根导轨上（cabRow 里 30W 在左、W01P 在右，同贴设备上的摆法），排好后按实际位置接线；
// duct 为两件下面那条线槽（图纸毫米 y）。W01P 标签固定在上、30W 的在下（红黑线在两件上面）
const POWER = [];
// 线槽上沿、槽里的 z（柜内安装板坐标）：照 kit/cabinet-interior.js（槽宽 40、深 60，安装板正面在柜背板前 18 毫米；inside 在柜背板前 0.03 m）
const ductAt = (cab, y) => ({ top: cab.h / 2 + (y + 20) * (cab.w / 600), z: 46 * (cab.w / 600) - 0.03 });
function w01pInCab(cab, scale, text, duct, only) {
  const w = borrowed(cab, "W01P", W01P_MODEL, [0, 0], { scale, text, labelAt: [0, 0.3, 0.15] });
  const p = put(cab, "30W开关电源", { scale, text: "30W开关电源 · 24V 供电", labelAt: [0, 0.2, 0.15] });
  w.userData.only = p.userData.only = only;
  w.userData.labelUp = true;
  p.userData.labelUp = false;
  POWER.push(cabWires(cab.inside, scale, w, p, ductAt(cab, duct)));
  return [w, p];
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
  // 电控箱（+x 端侧面，正面在 z = 0.43）正面贴 W01P + 30W开关电源（方案 2）
  IDX[`w01pa${i}`] = w01pOnDevice([cx + 1.41, y0 + 1.468, cz + 0.43], "w01pa");
  return { ...u, cx, cz, y0, v: 0 };
});
X.running(HPS[1].g, (r) => r.two);

// 泳池热水箱（不锈钢保温水箱）
const TX = 1.6, TZ = -1.7, TR = 0.85, TY0 = RF + 0.2, TY1 = RF + 2.4;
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
const tankTag = tag(world, `泳池热水箱 <b data-screen="tank"></b>`, [TX, RF + 4.05, TZ + 0.5], "tag tag-main");
focusable(TANK, { dir: [0.3, 0.35, 1], dist: 4.5, tag: tankTag });
// 管路尽量少拐弯：接口高度和设备位置对齐，大多数管子只拐一两个弯
const YI = RF + 0.352; // 循环泵进口高度 = 吸水总管高度 = 水箱下部出水口高度
const T_W_LO = [TX - 0.6, YI, TZ + Math.sqrt(TR * TR - 0.36)], T_W_HI = [TX - TR, RF + 1.9, TZ], T_OUT = [TX, RF + 0.352, TZ + TR];
const T_RET = [TX + 0.35, TY1 + 0.14, -2.0], T_FILL = [TX - 0.35, TY1 + 0.03, -2.4];

// 热泵循环（解耦，照用户手绘图）：水箱下部 → 吸水总管 → 两台循环泵（并排、同向）→ 出水总管汇合 → 一根管 → 分水总管 → 分到两台热泵；
// 热泵出水 → 热泵供水总管 → 水箱上部。任意坏一台泵，另一台照样给两台热泵送水；任意坏一台热泵，两台泵也都还能用
const HPP = [0.3, 1.3].map((z, i) => hwPump(-0.7, RF, z, `热泵循环泵 ${i + 1}#`, i > 0));
const YS = YI, YH = T_W_HI[1], ZH = -0.25;
const [HPI, HPO] = pumpPair(HPP[0], HPP[1], RF + 0.8, RET, "hpp0", "hpp1");
pipe(world, [T_W_LO, [T_W_LO[0], YS, HPI[2]], HPI], R, RET); // 水箱 → 吸水总管正中间
label(world, "热泵吸水总管", [HPI[0] + 0.3, YS + 0.35, HPI[2]], "tag tag-dim");
// 出水总管正中间 → 往西一段 → 往北到分水总管 → 分水总管沿后面一路往西，三通分到 2# 热泵，末端拐进 1# 热泵
const ZX = -0.45, YL = RF + 0.2; // 分水总管：贴屋面走（让开热泵供水管）
const RP = HPS.map((u) => u.ports.ret);
pipe(world, [HPO, [HPO[0] - 0.5, HPO[1], HPO[2]], [HPO[0] - 0.5, HPO[1], ZX], [HPO[0] - 0.5, YL, ZX], [RP[0][0], YL, ZX], [RP[0][0], RP[0][1], ZX], RP[0]], R, RET);
pipe(world, [[RP[1][0], YL, ZX], [RP[1][0], RP[1][1], ZX], RP[1]], RH, RET);
tee(world, [RP[1][0], YL, ZX], RET, R);
label(world, "热泵分水总管 · 两泵出水汇合后分给两台热泵（解耦）", [(RP[0][0] + RP[1][0]) / 2, YL + 0.3, ZX], "tag tag-dim");
label(world, "热泵供水总管", [-2.0, YH + 0.3, ZH], "tag tag-dim");
HPP.forEach((P, k) => {
  X.flowing(`hpp${k}`, (r) => !k || r.two);
  X.running(P.g, (r) => !k || r.two, { on: "#2f6fd8" });
});
HPS.forEach((u, i) => {
  const c = `hp${i + 1}`, sp = u.ports.sup;
  // 热泵供水：1# 的出水管上去拐一个弯就是供水总管，一路到水箱；2# 的出水管上去用三通并进来
  if (!i) pipe(world, [sp, [sp[0], sp[1], ZH], [sp[0], YH, ZH], [0.4, YH, ZH], [0.4, YH, TZ], T_W_HI], R, SUP, { circuit: c });
  else {
    pipe(world, [sp, [sp[0], sp[1], ZH], [sp[0], YH, ZH]], RH, SUP, { circuit: c });
    tee(world, [sp[0], YH, ZH], SUP, R);
  }
  X.flowing(c, (r) => !i || r.two);
});

// 泳池供水：水箱正面出水 → 两台泳池供水泵（1# 运行、2# 备用）→ 供水总管 → 泳池供水立管往下到 4F
const RS = [6.3, -2.0], RR = [6.9, -2.0], WR = [7.2, -2.6]; // 管井：泳池热水供 / 回水立管（屋面 → 4F 换热间）、自来水补水立管
const RS2 = [6.2, Z0 + 0.12], RR2 = [6.6, Z0 + 0.25]; // 管井：客房热水供水 / 回水立管（B1 → 3F），和各层吊顶里的供 / 回水支管同一条线，少拐弯
const SP = [[0.3, "泳池供水泵 1#"], [1.3, "泳池供水泵 2#（备用）"]].map(([z, n], i) => ({ ...hwPump(3.6, RF, z, n, i > 0, true), on: !i })); // 两台都朝西（进口对着水箱）
const DY = RF + 1.6; // 出水高过控制柜顶，柜门开着也碰不到
const [SPI, SPO] = pumpPair(SP[0], SP[1], DY, SUP, "sp0", "sp1");
pipe(world, [T_OUT, [T_OUT[0], T_OUT[1], SPI[2]], SPI], R, SUP); // 水箱正面 → 吸水总管正中间
for (const [k, P] of SP.entries()) {
  X.flowing(`sp${k}`, () => P.on);
  X.running(P.g, () => P.on, { on: "#2f6fd8" });
}
const DX = SPO[0] + 0.6; // 出水总管正中间往东出去一段再拐去立管
const RS_BOT = F4 + 1.0; // 泳池热水立管下到 4F 换热间，进板换一次侧上口
pipe(world, [SPO, [DX, DY, SPO[2]], [DX, DY, RS[1]], [RS[0], DY, RS[1]], [RS[0], RS_BOT, RS[1]]], R, SUP);
label(world, "泳池供水总管 · 往下到 4F 泳池", [4.9, DY + 0.35, RS[1]], "tag tag-dim");

// 泳池回水：4F 泳池回水 → 回水立管上屋面 → 回水温度 → 泳池回水电磁阀 → 回水箱顶
const YR = RF + 2.95, RR_BOT = F4 + 0.56;
pipe(world, [[RR[0], RR_BOT, RR[1]], [RR[0], YR, RR[1]], [T_RET[0], YR, RR[1]], T_RET], R, RET);
X.flowing("ret", (r) => r.retOpen); // 客房回水（B1 那边），方案 3 回水电磁阀关着时停流
const RV = valve([4.0, YR, RR[1]], "x", `泳池回水电磁阀 <b data-screen="rv"></b>`);
label(world, "泳池回水管", [3.0, YR + 0.35, RR[1]], "tag tag-dim");

// 自来水补水：B1 西墙进来，过水表，沿 B1 顶板走到管井，补水立管上屋面，过补水电磁阀落进水箱顶
const YF_B1 = 3.72, YF = RF + 2.8;
pipe(world, [[X0, YF_B1, WR[1]], [WR[0], YF_B1, WR[1]], [WR[0], YF, WR[1]], [T_FILL[0], YF, WR[1]], [T_FILL[0], YF, T_FILL[2]], T_FILL], 0.035, WATER);
sensor("waterMeter", { pipeBelow: 0.2, pipeAbove: 0.2 }, [-6.6, YF_B1, -2.6], Q(0, 0, -Math.PI / 2), "补水水表");
valve([3.6, YF, WR[1]], "x", "补水电磁阀", { pipeR: 0.035 });
label(world, "自来水补水", [-4.5, YF_B1 + 0.25, -2.6], "tag tag-dim");
// 溢水：水箱东侧溢水管落到屋面地漏
pipe(world, [[TX + TR, TY1 - 0.25, TZ], [TX + 1.15, TY1 - 0.25, TZ], [TX + 1.15, RF + 0.04, TZ]], 0.035, DRAIN);
block(world, [TX + 0.97, RF, TZ - 0.18], [TX + 1.33, RF + 0.015, TZ + 0.18], MAT.dark);
label(world, "溢水 · 地漏", [TX + 1.45, RF + 0.5, TZ], "tag tag-dim");

// 管井：三根立管穿各层楼板（隔墙只画 1F～4F）
for (const y of FLOORS) block(world, [5.75, y, Z0], [5.85, y + 3.05, -1.8], MAT.wall);
label(world, "管井 · 客房热水供 / 回水、补水立管", [6.9, F2 + 0.6, -1.7], "tag tag-dim");
label(world, "管井 · 泳池供 / 回水、补水立管", [6.9, F4 + 0.6, -1.7], "tag tag-dim");

// 屋面线缆槽（贴屋面，同 01 屋面桥架）+ 热泵机房控制柜（落地，方案 1、3）
const TRAY = mat("#9ea5aa", { rough: 0.45, metal: 0.4 });
const TZR = -2.85, YWR = RF + 0.08;
block(world, [-6.9, RF, TZR - 0.1], [5.6, RF + 0.012, TZR + 0.1], TRAY);
for (const s of [-1, 1]) block(world, [-6.9, RF, TZR + s * 0.1 - 0.005], [5.6, RF + 0.08, TZR + s * 0.1 + 0.005], TRAY);
const RW = new THREE.Group(); // 屋面控制柜的信号线（方案 2 没有柜子，一起藏掉）
world.add(RW);
// 屋面传感器装在管顶、桥架在地面：信号线先往桥架那边（-z）让开管子 R + 5 cm，再往下，免得从管子中间穿过去
const toTrayR = (from, dx = 0.15) => { const z = from[2] - (R + 0.05); wire([from, [from[0] + dx, from[1], from[2]], [from[0] + dx, from[1], z], [from[0] + dx, YWR, z], [from[0] + dx, YWR, TZR]], RW); };
const CAB_R = modeCabinet({ at: [5.0, RF + 0.45, -2.45], w: 0.78, h: 1.04, d: 0.33, stand: 0.45, plate: ["热泵机房", "控制柜"], name: "热泵机房控制柜", interior: "HW-2" }, RW);
const [wRoof, pRoof] = w01pInCab(CAB_R, 1.6, `W01P 水机控制器 · 热泵台数 <b data-screen="w01pr"></b>`, -10, [M_FULL, M_LOOP]);
const sRoof = put(CAB_R, "4G开关", { scale: 1.6, text: "4G 空开 · 远程通断", labelAt: [0, 0.22, 0.15] });
cabRow(CAB_R, 170, [pRoof, wRoof, sRoof]);
wire([[5.0, RF + 0.45, -2.45], [5.0, YWR, -2.45], [5.0, YWR, TZR]], RW);
// 屋面传感器
{
  const a = 0.55;
  const at = [TX + Math.sin(a) * TR, TY0 + 0.9, TZ + Math.cos(a) * TR];
  toTrayR(sensor("temperature", {}, at, new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, a, 0, "YXZ")), `水箱温度 <b data-screen="tank"></b>`).exit, 0.5);
}
for (const [kind, x, name] of [["temperature", 4.6, `泳池供水温度 <b data-screen="sup"></b>`], ["pressure", 5.8, `泳池供水压力 <b data-screen="pres"></b>`]]) toTrayR(sensor(kind, {}, [x, DY + R, RS[1]], null, name).exit);
toTrayR(sensor("temperature", {}, [5.2, YR + R, RR[1]], null, `泳池回水温度 <b data-screen="ret"></b>`).exit);
toTrayR(sensor("temperature", {}, [-0.6, YH + R, ZH], null, "热泵出水温度").exit);
// 设备控制线：两台热泵电控箱、四台泵、两个电磁阀
for (const u of HPS) wire([[u.cx + 1.41, u.y0 + 1.17, u.cz + 0.18], [u.cx + 1.41, YWR, u.cz + 0.18], [u.cx + 1.41, YWR, TZR]], RW);
for (const P of [...HPP, ...SP]) wire([[P.x - 0.45, RF + 0.6, P.z], [P.x - 0.45, YWR, P.z], [P.x - 0.45, YWR, TZR]], RW);
wire([[4.0, YR + 0.35, RR[1]], [4.0, YR + 0.35, -2.75], [4.0, YWR, -2.75], [4.0, YWR, TZR]], RW);
wire([[3.6, YF + 0.15, WR[1]], [3.45, YF + 0.15, WR[1]], [3.45, YWR, WR[1]], [3.45, YWR, TZR]], RW);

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
  const t = tag(g, `云端天气预报 → W01P <b data-screen="out"></b>`, [0, 0.95, 0]);
  addSource(g, (st) => st.mode === M_WEATHER && st.src === 0, t);
}
// ② 4G 温湿度：屋面立杆（同 01）；方案 1 也有它（固定显示）
const POLE = [-7.2, 1.9];
{
  const outer = piece("4G温湿度");
  IDX.pole = outer;
  outer.position.set(POLE[0], RF, POLE[1]);
  const g = new THREE.Group();
  outer.add(g);
  cyl(g, 0.025, 1.4, [0, 0.7, 0], MAT.steel, { segments: 10 });
  const d = X.product("4G温湿度", 2.4);
  d.position.set(0, 1.08, 0.025); // 背面贴着立杆（杆半径 25 mm），顶比杆顶低一点
  g.add(d);
  outer.userData.tag = tag(g, `4G 温湿度 · 室外 <b data-screen="out"></b>`, [0, 1.8, 0]);
  focusable(outer, { dir: [1, 0.3, 0.35], dist: 1.4, lift: 0.55, tag: outer.userData.tag });
  addSource(g, (st) => st.mode !== M_WEATHER || st.src === 1, outer.userData.tag);
}
// ③ 普通温湿度传感器（百叶防辐射罩，不是飞奕产品）+ FQ31 把信号转 4G 发给 W01P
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
  outer.userData.only = [M_WEATHER]; // 屋面这个 FQ31 只在方案 2 用（集水坑那个三个方案都有）
  outer.position.set(POLE[0], RF, POLE[1]);
  const f = new THREE.Group();
  outer.add(f);
  block(f, [-0.1, 0.62, 0.03], [0.1, 0.9, 0.12], mat("#d8dcde", { rough: 0.5 }));
  const m = X.product("FQ31", 1.6);
  m.position.set(0, 0.68, 0.12);
  f.add(m);
  pipe(f, [[0.14, 1.12, 0], [0.14, 0.95, 0], [0.04, 0.95, 0], [0.04, 0.9, 0.06]], 0.006, CABLE);
  outer.userData.tag = tag(f, "FQ31 · 转 4G 发给 W01P", [0, 0.52, 0.12]);
  focusable(outer, { dir: [1, 0.3, 0.6], dist: 1.4, lift: 0.3, tag: outer.userData.tag });
  addSource(f, (st) => st.mode === M_WEATHER && st.src === 2, outer.userData.tag);
}

// ================= B1 锅炉房：完整机房，只管 1F～3F 客房热水 =================
// 西头燃气热水锅炉，中间客房容积式换热器，东边两台客房供水泵（一用一备，方案 1 高峰时 2# 辅助）；
// 锅炉 ⇄ 锅炉循环泵 ⇄ 水箱；水箱 → 客房供水泵 → 供水立管往上；各层回水 → 回水立管下来 → 回水电磁阀 → 水箱顶；自来水经补水电磁阀补进水箱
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
  block(BOILER, [BX + 0.35, 1.05, BZ + 0.6], [BX + 0.75, 1.55, BZ + 0.78], MAT.white); // 电控箱（方案 2 的 W01P + 30W开关电源贴在这，正面在 z = BZ + 0.78）
  pipe(world, [[BX - 1.48, 0.5, Z0], [BX - 1.48, 0.5, BZ], [BX - 1.48, 0.9, BZ]], 0.025, "#e3b723"); // 燃气管（黄）从后墙进来，从下面插进燃烧器（原来停在燃烧器前面悬空）
}
IDX.w01pb = w01pOnDevice([BX + 0.55, 1.3, BZ + 0.78], "w01pb");
// 烟道：炉顶东头上去，往后穿出后墙
{
  const FX = BX + 0.95, FY = 2.5;
  const FZ = BZ - 0.35; // 烟道放在炉顶后半边，让出前面锅炉出水直通水箱的那条管
  cyl(world, 0.18, FY - 1.7, [FX, (1.7 + FY) / 2, FZ], MAT.steel, { segments: 24 });
  cyl(world, 0.18, FZ - Z0 + 0.2, [FX, FY, (FZ + Z0 - 0.2) / 2], MAT.steel, { axis: "z", segments: 24 });
  tee(world, [FX, FY, FZ], "#aeb4b8", 0.14);
  label(world, "烟道", [FX, FY + 0.3, BZ - 1.0], "tag tag-dim");
}
// 燃气泄漏探测器：天然气比空气轻，装在锅炉正上方的顶板下；烟气报警器：贴在烟道穿出去的那面后墙上（烟道旁边）测 CO。只显示读数、报警（用户定：不做联动）
{
  const det = (at, name, scr) => {
    const g = new THREE.Group();
    world.add(g);
    cyl(g, 0.09, 0.05, at, MAT.white, { segments: 24 });
    ball(g, 0.02, [at[0], at[1] - 0.03, at[2] + 0.06], mat("#39d98a", { emissive: "#39d98a", emissiveIntensity: 1.2 }));
    const t = tag(world, `${name} <b data-screen="${scr}"></b>`, [at[0], at[1] - 0.3, at[2] + 0.1], "tag tag-near");
    focusable(g, { dir: [0.2, -0.3, 1], dist: 1.6, tag: t });
    toTrayB([at[0], at[1] + 0.03, at[2]], 0.12);
    return g;
  };
  IDX.gas = det([BX - 1.2, 3.72, BZ + 0.3], "燃气泄漏探测器", "gas");
  // 烟气报警器：贴后墙（烟道穿墙处东边），面朝屋里
  {
    const at = [BX + 1.6, 2.5, Z0 + 0.03];
    const g = new THREE.Group();
    world.add(g);
    block(g, [at[0] - 0.09, at[1] - 0.11, Z0], [at[0] + 0.09, at[1] + 0.11, Z0 + 0.05], MAT.white);
    ball(g, 0.018, [at[0], at[1] + 0.06, Z0 + 0.055], mat("#39d98a", { emissive: "#39d98a", emissiveIntensity: 1.2 }));
    for (let k = 0; k < 4; k++) block(g, [at[0] - 0.06, at[1] - 0.07 + k * 0.025, Z0 + 0.05], [at[0] + 0.06, at[1] - 0.06 + k * 0.025, Z0 + 0.055], MAT.dark); // 进气格栅
    const t = tag(world, `烟气报警器（CO） <b data-screen="co"></b>`, [at[0], at[1] + 0.32, Z0 + 0.15], "tag tag-near");
    focusable(g, { dir: [0, 0.2, 1], dist: 1.6, tag: t });
    wire([[at[0], at[1] + 0.11, Z0 + 0.03], [at[0], YWB, Z0 + 0.03], [at[0], YWB, TZB]], BW);
    IDX.co = g;
  }
}
const boilerTag = tag(world, `燃气热水锅炉 · 客房热水 <b data-screen="boiler"></b>`, [BX - 0.3, 2.3, BZ + 0.75], "tag tag-main");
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

// 客房容积式换热器：不锈钢立罐，西侧一个管束法兰头（锅炉热水从这里进盘管、出来回锅炉），罐里的自来水被加热后从正面出去供客房
const BTX = 2.0, BTZ = -0.9, BTR = 0.95, BTY0 = 0.22, BTY1 = 3.0;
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
const btTag = tag(world, `客房容积式换热器 <b data-screen="ptank"></b>`, [BTX, BTY1 + 0.55, BTZ + 0.6], "tag tag-main");
focusable(BTANK, { dir: [0.3, 0.35, 1], dist: 4.5, tag: btTag });
const HEADX = BTX - BTR - 0.14; // 管束法兰头西端面
const B_W_LO = [HEADX, 0.352, BTZ], B_W_HI = [HEADX, 1.8, BTZ], B_OUT = [BTX, 0.352, BTZ + BTR];
{
  const flange = mat("#aeb6bb", { rough: 0.35, metal: 0.6 });
  block(BTANK, [HEADX, 0.25, BTZ - 0.28], [BTX - BTR + 0.2, 1.92, BTZ + 0.28], flange); // 管束法兰头（里面是 U 形盘管）
  for (const y of [0.32, 1.86]) for (const z of [-0.22, 0, 0.22]) cyl(BTANK, 0.018, 0.04, [HEADX - 0.01, y, BTZ + z], MAT.dark, { axis: "x", segments: 6 });
  label(world, "盘管：锅炉水进 / 出", [HEADX - 0.2, 1.15, BTZ + 0.45], "tag tag-dim");
}
const B_RET = [BTX + 0.4, BTY1 + 0.03, -1.6], B_FILL = [BTX - 0.45, BTY1 + 0.14, BTZ - 0.2];

// 锅炉循环泵摆在锅炉和水箱中间、同一条线上：水箱下部 → 直管进泵；泵出口一个弯 → 锅炉东端回水口；锅炉出水 → 一个弯 → 直管进水箱上部
const BP = hwPump(-1.6, 0, BZ, "锅炉循环泵");
pipe(world, [B_W_LO, BP.inlet], R, RET);
pipe(world, [BP.outlet, [BP.outlet[0], 0.75, BP.outlet[2]], [BX + 1.2, 0.75, BP.outlet[2]]], R, RET);
pipe(world, [[BX - 0.3, 1.8, BZ], B_W_HI], R, SUP); // 锅炉出水口和盘管进口一样高：一根直管
X.running(BP.g, () => true, { on: "#2f6fd8" });
valve([BX - 0.3, 2.05, BZ], "y", "锅炉出水阀", { indicator: false, stem: [1, 0, 0] }); // 手轮朝东，让开锅炉面板
label(world, "锅炉供水", [-1.6, B_W_HI[1] + 0.3, BZ], "tag tag-dim");

// 两台客房供水泵（1# 运行、2# 备用 / 高峰辅助）：水箱正面出水 → 吸水总管 → 两泵 → 供水总管 → 客房供水立管往上
const PP = [[0.5, "客房供水泵 1#"], [1.5, "客房供水泵 2#（备用）"]].map(([z, n], i) => ({ ...hwPump(4.2, 0, z, n, i > 0, true), i })); // 两台都朝西（进口对着容积式换热器）
{
  const DYB = 1.35, ZT = -1.9; // 出水总管走到控制柜前面（让开柜门）再拐去立管
  const [PI_, PO] = pumpPair(PP[0], PP[1], DYB, SUP, "pp0", "pp1");
  pipe(world, [B_OUT, [B_OUT[0], B_OUT[1], PI_[2]], PI_], R, SUP); // 罐正面 → 吸水总管正中间
  for (const [k, P] of PP.entries()) {
    X.flowing(`pp${k}`, (r) => !k || r.pump2);
    X.running(P.g, (r) => !k || r.pump2, { on: "#2f6fd8" });
  }
  pipe(world, [PO, [PO[0] + 0.6, DYB, PO[2]], [PO[0] + 0.6, DYB, ZT], [RS2[0], DYB, ZT], [RS2[0], DYB, RS2[1]], [RS2[0], F3 + 2.8, RS2[1]]], R, SUP);
  label(world, "客房热水供水 · 往上供 1F～3F", [5.3, DYB + 0.35, ZT], "tag tag-dim");
  toTrayB(hideLib(sensor("temperature", {}, [5.0, DYB + R, ZT], null, `客房供水温度 <b data-screen="psup"></b>`)).exit);
  toTrayB(hideLib(sensor("pressure", {}, [5.6, DYB + R, ZT], null, "客房供水压力")).exit);
}
// 客房回水：各层回水 → 回水立管下到 B1 → 回水温度 → 回水电磁阀（方案 3 低于 42 ℃ 才开）→ 水箱顶
pipe(world, [[RR2[0], F3 + 2.62, RR2[1]], [RR2[0], 3.3, RR2[1]], [RR2[0], 3.3, -1.6], [B_RET[0], 3.3, -1.6], B_RET], R, RET, { circuit: "ret" });
const BRV = valve([4.2, 3.3, -1.6], "x", `客房回水电磁阀 <b data-screen="brv"></b>`, { indicator: true });
toTrayB(hideLib(sensor("temperature", {}, [5.4, 3.3 + R, -1.6], null, `客房回水温度 <b data-screen="pret"></b>`)).exit);
label(world, "客房回水", [3.2, 3.6, -1.6], "tag tag-dim");
// 自来水补水：从 B1 补水干管（去屋面那根）分一路，过补水电磁阀落进水箱顶
pipe(world, [[B_FILL[0], YF_B1, -2.6], [B_FILL[0], YF_B1, B_FILL[2]], B_FILL], 0.035, WATER);
tee(world, [B_FILL[0], YF_B1, -2.6], WATER, 0.035);
valve([B_FILL[0], YF_B1, -2.0], "z", "补水电磁阀", { pipeR: 0.035 });
// 溢水 + 排污：都排进前面的集水坑（B1 在地面以下，水不能自己流走，先进坑再用泵抽出去）
{
  const ox = BTX - 0.8, oz = BTZ + Math.sqrt(BTR * BTR - 0.64); // 罐西前侧
  pipe(world, [[ox, BTY1 - 0.2, oz], [ox, BTY1 - 0.2, 2.7], [6.6, BTY1 - 0.2, 2.7], [6.6, 0.25, 2.7]], 0.035, DRAIN); // 溢水：高处往前、往东，落进角落的集水坑
  label(world, "溢水 → 集水坑", [4.0, BTY1 + 0.05, 2.7], "tag tag-dim");
  const dx = BTX - 0.7, dz = BTZ + 0.5;
  pipe(world, [[dx, BTY0, dz], [dx, 0.14, dz], [dx, 0.14, 2.0], [6.55, 0.14, 2.0], [6.55, -0.2, 2.0]], 0.035, DRAIN); // 排污：罐底 → 贴地往前、往东 → 落进坑里
  valve([dx, 0.14, 0.9], "z", "排污阀", { pipeR: 0.035, indicator: false });
}
{
  const a = 0.55;
  const at = [BTX + Math.sin(a) * BTR, 1.6, BTZ + Math.cos(a) * BTR];
  toTrayB(hideLib(sensor("temperature", {}, at, new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, a, 0, "YXZ")), `罐内热水温度 <b data-screen="ptank"></b>`)).exit, 0.5);
}
// B1 线缆桥架（同 01）：贴后墙一路，接锅炉控制柜
const BTRAY = new THREE.Group(); // 桥架（客户原有）：方案库里留着；控制柜和信号线（BW）方案库里藏掉
world.add(BTRAY);
function tray([x0, z0], [x1, z1], y = 3.6, G = BTRAY) {
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const [a, b] = alongX ? [[Math.min(x0, x1), z0 - 0.1], [Math.max(x0, x1), z0 + 0.1]] : [[x0 - 0.1, Math.min(z0, z1)], [x0 + 0.1, Math.max(z0, z1)]];
  block(G, [a[0], y, a[1]], [b[0], y + 0.012, b[1]], TRAY);
  for (const s of [0, 1]) {
    if (alongX) block(G, [a[0], y, s ? b[1] - 0.01 : a[1]], [b[0], y + 0.08, s ? b[1] : a[1] + 0.01], TRAY);
    else block(G, [s ? b[0] - 0.01 : a[0], y, a[1]], [s ? b[0] : a[0] + 0.01, y + 0.08, b[1]], TRAY);
  }
  const L = alongX ? b[0] - a[0] : b[1] - a[1];
  for (let t = 0.3; t < L; t += 1.5) {
    const x = alongX ? a[0] + t : x0, z = alongX ? z0 : a[1] + t;
    for (const s of [-0.09, 0.09]) cyl(G, 0.006, 4.0 - y, alongX ? [x, (4.0 + y) / 2, z + s] : [x + s, (4.0 + y) / 2, z], MAT.steel, { segments: 6 });
  }
}
// 锅炉控制柜（挂后墙，方案 1、3）：W01P + 30W开关电源、FQ24（客房供水泵 / 锅炉循环泵启停联锁）、FQ23S（方案 1）、4G 开关
const CAB_B = modeCabinet({ at: [4.3, 0.8, Z0 + 0.13], w: 0.78, h: 1.3, d: 0.26, plate: ["锅炉房", "控制柜"], name: "锅炉控制柜" }, BW);
const [wB1, pB1] = w01pInCab(CAB_B, 1.4, `W01P 水机控制器 <b data-screen="w01pB"></b>`, 150, [M_FULL, M_LOOP]);
const fB1 = put(CAB_B, "FQ24", { scale: 1.4, text: "FQ24 电机控制器 · 水泵启停联锁", labelAt: [0, 0.2, 0.15] });
const iB1 = borrowed(CAB_B, "FQ23S", FQ23S_MODEL, [0, 0], { scale: 1.4, text: "FQ23S IO 单元 · 阀门 / 泵状态与开关", labelAt: [0, 0.18, 0.15] });
const sB1 = put(CAB_B, "4G开关", { scale: 1.4, text: "4G 空开 · 远程通断", labelAt: [0, 0.18, 0.15] });
cabRow(CAB_B, 280, [pB1, wB1, fB1]);
cabRow(CAB_B, 10, [iB1, sB1]);
tray([-6.2, TZB], [5.9, TZB]);
label(world, "控制线缆桥架", [-1.0, 3.85, TZB], "tag tag-dim");
wire([[4.3, 2.1, Z0 + 0.13], [4.3, YWB, Z0 + 0.13], [4.3, YWB, TZB]], BW);
const YU = 2.76; // 锅炉、锅炉循环泵的线先走到这个标高再进桥架
wire([[BX - 0.7, 2.12, BZ + 0.35], [BX - 0.7, YU, BZ + 0.35], [BX - 0.7, YU, TZB], [BX - 0.7, YWB, TZB]], BW); // 锅炉面板
wire([[motorX(BP), 0.6, BP.z], [motorX(BP), YU, BP.z], [motorX(BP), YU, TZB], [motorX(BP), YWB, TZB]], BW); // 锅炉循环泵（原来线头偏到电机旁边 0.25 m，改到电机正上方再落下去）
motorDrop(BP, [motorX(BP), 0.6, BP.z], BW);
for (const P of PP) wire([[P.x - 0.45, 0.75, P.z], [P.x - 0.45, YWB, P.z], [P.x - 0.45, YWB, TZB]], BW);
wire([[4.2, 3.65, -1.6], [4.2, 3.65, -2.75], [4.2, YWB, -2.75], [4.2, YWB, TZB]], BW); // 客房回水电磁阀
wire([[B_FILL[0], YF_B1 + 0.15, -2.0], [B_FILL[0] + 0.25, YF_B1 + 0.15, -2.0], [B_FILL[0] + 0.25, YF_B1 - 0.1, -2.0], [B_FILL[0] + 0.25, YF_B1 - 0.1, -2.6], [B_FILL[0] + 0.25, YWB, -2.6], [B_FILL[0] + 0.25, YWB, TZB]], BW); // 补水电磁阀

// ================= B1 集水坑（原 17 号场景并进来）：两台潜水排水泵一用一备，浮球 + 启停泵是排水泵控制箱自带的逻辑；FQ31 只把超高液位报警报上云 =================
const SUMP_C = "#7d8a6a"; // 压力排水管
const SUMP_PUMPS = [];
let SUMP_WATER, SUMP_TAG, SUMP_FX;
{
  const { x0, x1, z0, bot } = PIT, z1 = Z1, W = 0.15;
  const conc = MAT.conc;
  // 坑壁、坑底（前面剖开不画）；坑口一圈角钢、半边盖板
  block(world, [x0 - W, bot - W, z0 - W], [x1 + W, bot, z1], conc);
  block(world, [x0 - W, bot, z0 - W], [x1 + W, 0, z0], conc);
  block(world, [x0 - W, bot, z0], [x0, 0, z1], conc);
  block(world, [x1, bot, z0], [x1 + W, 0, z1], conc);
  const grate = mat("#8d969c", { rough: 0.5, metal: 0.5 });
  for (const [a, b] of [[[x0 - W, z0 - W], [x1 + W, z0]], [[x0 - W, z0], [x0, z1]], [[x1, z0], [x1 + W, z1]]]) block(world, [a[0], 0, a[1]], [b[0], 0.02, b[1]], grate);
  for (let x = x0 + 0.05; x < (x0 + x1) / 2; x += 0.08) block(world, [x, 0, z0], [x + 0.03, 0.025, z1 - 0.05], grate); // 西半边格栅盖板（东半边掀开看得见坑里）
  // 坑里的水（高度随液位变）
  SUMP_WATER = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - 0.02, 1, z1 - z0 - 0.02), new THREE.MeshStandardMaterial({ color: "#6f8f9a", emissive: "#3c6a7a", emissiveIntensity: 0.12, transparent: true, opacity: 0.55, roughness: 0.15, depthWrite: false }));
  SUMP_WATER.position.set((x0 + x1) / 2, bot, (z0 + z1) / 2);
  world.add(SUMP_WATER);
  SUMP_TAG = tag(world, `集水坑 <b data-screen="sumpL"></b>`, [(x0 + x1) / 2, 0.75, 2.6], "tag tag-main");
  const pit = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, -bot, z1 - z0)); pit.visible = false; pit.position.set((x0 + x1) / 2, bot / 2, (z0 + z1) / 2); world.add(pit);
  focusable(pit, { dir: [0.2, 0.55, 1], dist: 4, tag: SUMP_TAG });
  IDX.sump = pit;
  // 两台潜水排水泵：坑底并排，各一根出水管上来，坑口上方汇成一根（先汇合再出去，并联）
  const XS = [x0 + 0.45, x1 - 0.45], zp = z0 + 0.3, YM = 0.55;
  const body = mat("#3f6fae", { rough: 0.45, metal: 0.35 });
  XS.forEach((x, k) => {
    const g = new THREE.Group();
    world.add(g);
    cyl(g, 0.16, 0.42, [x, bot + 0.27, zp], body, { segments: 24 }); // 电机
    cyl(g, 0.2, 0.08, [x, bot + 0.04, zp], body, { segments: 24 }); // 底座 / 进水口
    cyl(g, 0.06, 0.08, [x, bot + 0.52, zp], MAT.steel, { segments: 16 });
    X.running(g, () => (k ? SUMP.p2 : SUMP.p1), { on: "#2f6fd8" });
    const t = tag(world, `潜水排水泵 ${k + 1}# <b data-screen="sump${k + 1}"></b>`, [x, 0.35, zp + 0.3], "tag tag-near");
    focusable(g, { dir: [0.2, 0.5, 1], dist: 2.2, tag: t });
    pipe(world, [[x, bot + 0.56, zp], [x, YM, zp], [(XS[0] + XS[1]) / 2, YM, zp]], 0.04, SUMP_C, { circuit: `sump${k}` });
    X.flowing(`sump${k}`, () => (k ? SUMP.p2 : SUMP.p1));
    valve([x, 0.25, zp], "y", `止回阀 ${k + 1}#`, { pipeR: 0.04, kind: "check" });
    SUMP_PUMPS.push(g);
  });
  const xm = (XS[0] + XS[1]) / 2;
  tee(world, [xm, YM, zp], SUMP_C, 0.05);
  // 汇合后的压力排水管：上到 B1 吊顶，往东出外墙，接室外污水井
  pipe(world, [[xm, YM, zp], [xm, 3.3, zp], [X1 + 0.5, 3.3, zp]], 0.05, SUMP_C, { circuit: "sumpOut" });
  X.flowing("sumpOut", () => SUMP.p1 || SUMP.p2);
  cyl(world, 0.08, 0.26, [X1 + 0.1, 3.3, zp], MAT.steel, { axis: "x", segments: 20 }); // 穿墙套管
  label(world, "压力排水 · 出外墙接室外污水井", [7.0, 3.6, zp], "tag tag-dim");
  // 液位传感器：坑壁上一根导杆，三个浮球开关（低 / 高 / 超高）
  const lx = x1 - 0.12, lz = z0 + 0.12;
  cyl(world, 0.012, -bot + 0.3, [lx, (bot + 0.3) / 2, lz], MAT.steel, { segments: 8 });
  [["低液位", SUMP_LO], ["高液位", SUMP_HI], ["超高液位", SUMP_HH]].forEach(([n, k]) => {
    const y = bot + 0.05 + k * (-bot - 0.1);
    ball(world, 0.04, [lx, y, lz], mat(k > 0.8 ? "#e0372b" : k > 0.5 ? "#e9b730" : "#39d98a", { rough: 0.4 }));
    label(world, n, [lx + 0.25, y, lz + 0.05], "tag tag-dim");
  });
  block(world, [lx - 0.06, 0.02, lz - 0.05], [lx + 0.06, 0.18, lz + 0.05], MAT.white); // 液位接线盒
  SUMP_FX = { lx, lz };
}
// 排水泵控制箱（挂东墙，三个方案都有）：浮球液位控制两台排水泵是它自带的逻辑；里面加一个 FQ31，接超高液位报警干接点，4G 报警上云（不用再拉一根根线到值班室）
const CAB_S = hideLib(cabinet({ at: [X1 - 0.1, 0.8, 0.9], rotY: -Math.PI / 2, w: 0.5, h: 0.62, d: 0.2, // 挂在东墙上（集水坑后面），门朝西
  plate: ["排水泵", "控制箱"], name: "排水泵控制箱（自带启停逻辑）", fly: true })); // 方案库里藏掉（场景库里我们装的 FQ31 箱）
{
  const f = put(CAB_S, "FQ31", { scale: 1.3, text: `FQ31 · 超高液位报警上云 <b data-screen="sumpQ"></b>`, labelAt: [0, 0.2, 0.15] });
  cabRow(CAB_S, 0, [f]);
  IDX.cabS = CAB_S;
  const { lx, lz } = SUMP_FX;
  wire([[lx, 0.18, lz], [lx, 0.4, lz], [X1 - 0.05, 0.4, lz], [X1 - 0.05, 0.4, 1.0], [X1 - 0.05, 0.8, 1.0]]); // 液位 → 控制箱（贴东墙走）
  wire([[PIT.x0 + 0.45, 0.6, PIT.z0 + 0.45], [PIT.x0 + 0.45, 0.6, 1.55], [X1 - 0.05, 0.6, 1.55], [X1 - 0.05, 0.6, 0.8], [X1 - 0.05, 0.8, 0.8]]); // 排水泵电源 / 控制线
}

// ================= 4F 游泳池 + 新风机（B25LG 控制，点一下开 / 关） =================
// 顶层泳池：池体做在 4F 楼板上（池壁高 1.2 m），屋面热泵机房就在正上方
{
  const tile = mat("#9fd3ea", { rough: 0.4 });
  block(world, [PX0, F4, PZ0], [PX1, F4 + 0.1, PZ1], MAT.conc); // 池底
  for (const [a, b] of [[[PX0, PZ0], [PX0 + 0.2, PZ1]], [[PX1 - 0.2, PZ0], [PX1, PZ1]], [[PX0, PZ0], [PX1, PZ0 + 0.2]], [[PX0, PZ1 - 0.2], [PX1, PZ1]]]) block(world, [a[0], F4, a[1]], [b[0], PT, b[1]], MAT.conc);
  block(world, [PX0 + 0.2, F4 + 0.1, PZ0 + 0.2], [PX1 - 0.2, F4 + 0.11, PZ1 - 0.2], tile);
  for (let z = PZ0 + 0.8; z < PZ1 - 0.4; z += 1.1) block(world, [PX0 + 0.6, F4 + 0.11, z - 0.06], [PX1 - 0.6, F4 + 0.115, z + 0.06], mat("#2c5f86", { rough: 0.5 })); // 泳道线
  block(world, [PX0 + 0.2, F4 + 0.115, PZ0 + 0.2], [PX1 - 0.2, PT - 0.15, PZ1 - 0.2], new THREE.MeshStandardMaterial({ color: "#3d9be0", emissive: "#2f86d0", emissiveIntensity: 0.15, transparent: true, opacity: 0.45, roughness: 0.1, depthWrite: false }), { cast: false });
  for (const [a, b] of [[[PX0 - 0.15, PZ0 - 0.15], [PX1 + 0.15, PZ0]], [[PX0 - 0.15, PZ1], [PX1 + 0.15, PZ1 + 0.15]], [[PX0 - 0.15, PZ0], [PX0, PZ1]], [[PX1, PZ0], [PX1 + 0.15, PZ1]]]) block(world, [a[0], PT, a[1]], [b[0], PT + 0.03, b[1]], MAT.white); // 池边压顶
  // 上池台阶（东头，从 4F 地面上到池边）+ 扶梯
  for (let k = 0; k < 4; k++) block(world, [PX1 + 0.15, F4, 0.6 + k * 0.25], [PX1 + 0.75 - k * 0.15, F4 + 0.3 * (k + 1), 2.2], MAT.white);
  for (const x of [PX1 - 0.55, PX1 - 0.25]) pipe(world, [[x, PT - 0.6, PZ1 - 0.22], [x, PT + 0.6, PZ1 - 0.22], [x, PT + 0.6, PZ1 + 0.1], [x, PT + 0.03, PZ1 + 0.1]], 0.015, "#d9dee2");
  // 池边躺椅
  for (const x of [2.0, 3.4, 4.8]) {
    block(world, [x - 0.3, F4 + 0.25, 0.4], [x + 0.3, F4 + 0.32, 2.2], MAT.white);
    block(world, [x - 0.3, F4 + 0.32, 0.4], [x + 0.3, F4 + 0.8, 0.55], MAT.white);
    for (const z of [0.5, 2.1]) block(world, [x - 0.28, F4, z - 0.03], [x + 0.28, F4 + 0.25, z + 0.03], MAT.steel);
  }
  tag(world, `游泳池 <b data-screen="pool"></b>`, [(PX0 + PX1) / 2, PT + 0.4, 0.6], "tag tag-main");
  // 泳池换热间（4F 泳池东边一个小间）：屋面来的 50 ℃ 热水走板换一次侧，泳池水由循环泵抽出来过板换二次侧，加热到 30 ℃ 左右再回池（不让 50 ℃ 的水直接进池子）
  block(world, [1.95, F4, Z0], [2.05, F4 + 3.05, -0.9], MAT.wall);
  label(world, "泳池换热间", [3.6, F4 + 2.5, -1.2], "tag tag-dim");
  const HXX = 4.2, HXF = -1.85, YT = F4 + 1.0, YB = F4 + 0.56; // 板换中心 x、前面接口面、上 / 下接口标高
  const hxg = new THREE.Group();
  world.add(hxg);
  {
    const frame = mat("#2f5f9e", { rough: 0.5, metal: 0.2 }), pa = mat("#c9d0d4", { rough: 0.3, metal: 0.6 }), pb = mat("#9aa3a9", { rough: 0.35, metal: 0.6 });
    block(hxg, [HXX - 0.3, F4 + 0.06, HXF - 0.08], [HXX + 0.3, F4 + 1.3, HXF], frame); // 固定压紧板
    block(hxg, [HXX - 0.3, F4 + 0.06, -2.55], [HXX + 0.3, F4 + 1.3, -2.47], frame); // 活动压紧板
    block(hxg, [HXX - 0.34, F4, -2.6], [HXX + 0.34, F4 + 0.06, HXF + 0.04], frame);
    for (let i = 0, z = -2.46; z < HXF - 0.1; i++, z += 0.03) block(hxg, [HXX - 0.25, F4 + 0.18, z], [HXX + 0.25, F4 + 1.18, z + 0.024], i % 2 ? pa : pb);
    for (const sx of [-0.33, 0.33]) for (const y of [F4 + 0.3, F4 + 1.05]) cyl(hxg, 0.014, 0.75, [HXX + sx, y, (HXF - 2.55) / 2], MAT.steel, { axis: "z", segments: 8 });
    for (const [x, y] of [[HXX + 0.16, YT], [HXX + 0.16, YB], [HXX - 0.16, YT], [HXX - 0.16, YB]]) cyl(hxg, 0.1, 0.03, [x, y, HXF + 0.015], MAT.steel, { axis: "z", segments: 20 });
  }
  const hxt = tag(world, `泳池板换 <b data-screen="hxp"></b>`, [HXX, F4 + 1.75, -1.9], "tag tag-main");
  focusable(hxg, { dir: [0, 0.3, 1], dist: 3.5, tag: hxt });
  IDX.poolHx = hxg;
  // 一次侧（右边）：泳池热水立管 → 上口进；下口出 → 泳池热水回水立管上屋面
  pipe(world, [[RS[0], RS_BOT, RS[1]], [RS[0], RS_BOT, -1.6], [HXX + 0.16, RS_BOT, -1.6], [HXX + 0.16, YT, HXF]], R, SUP);
  pipe(world, [[HXX + 0.16, YB, HXF], [HXX + 0.16, YB, -1.5], [RR[0], YB, -1.5], [RR[0], YB, RR[1]]], R, RET);
  // 二次侧（左边）：泳池东壁出水 → 泳池循环泵 → 板换下口；上口出 → 回池
  const PCP = hwPump(2.9, F4, -1.6, "泳池循环泵", false, true);
  X.running(PCP.g, () => true, { on: "#2f6fd8" });
  IDX.poolPump = PCP.g;
  const PW = "#3d9be0"; // 泳池水
  pipe(world, [[PX1, PCP.inlet[1], PCP.inlet[2]], PCP.inlet], RH, PW);
  pipe(world, [PCP.outlet, [HXX - 0.16, PCP.outlet[1], PCP.outlet[2]], [HXX - 0.16, PCP.outlet[1], HXF]], RH, PW);
  pipe(world, [[HXX - 0.16, YT, HXF], [HXX - 0.16, YT, -1.3], [PX1, YT, -1.3]], RH, PW);
  label(world, "泳池水 · 出池", [1.3, PCP.inlet[1] + 0.25, -1.6], "tag tag-dim");
  label(world, `泳池水 · 加热后回池 <b data-screen="poolIn"></b>`, [1.3, YT + 0.25, -1.3], "tag tag-dim");
  label(world, "屋面热水 50 ℃ 进", [5.3, RS_BOT + 0.25, -1.6], "tag tag-dim");
}
const FAN = ductedUnit(world, [-3.4, F4, -2.35]);
const fanAir = airFlow(FAN.outlet, { width: 1.0, dir: [0, 0, 1], drop: 1.8 });
X.running(FAN.g, (r, st) => st.fan);
{
  const top = F4 + 2.97;
  duct(world, [[-3.4, top - 0.19, -2.7], [-3.4, top - 0.19, Z0]], [0.5, 0.2]); // 新风管接外墙百叶
  block(world, [-3.7, top - 0.32, Z0 - 0.21], [-3.1, top - 0.06, Z0 + 0.005], MAT.dark);
  label(world, "新风机", [-3.4, top + 0.02, -1.9], "tag tag-near");
}
{
  const g = piece("B25LG");
  IDX.b25 = g;
  // B25LG 装在新风机（风管机）的电控里：贴在机身东侧面上（用户定：不是远远挂在墙上）
  g.position.set(-2.795, F4 + 2.66, -2.35);
  g.rotation.y = Math.PI / 2;
  g.userData.lift = 0.12;
  g.add(X.product("B25LG", 1.2));
  g.userData.tag = tag(g, `B25LG · 新风机 <b data-screen="fan"></b><span class="hint-open">点击开关</span>`, [0, 0.42, 0.05]);
  // B25LG 是控制器：点它（或它的标签）只开 / 关新风机，镜头不动，看新风机停不停风
  const toggleFan = () => (X.state.fan = !X.state.fan);
  focusable(g, { action: toggleFan }).toggleOnly = true;
  Object.assign(g.userData.tag.element.style, { pointerEvents: "auto", cursor: "pointer" });
  g.userData.tag.element.addEventListener("click", toggleFan);
}

// ================= 3F / 4F 之间：两套热水系统的联通管 + 电动阀（技术支持意见） =================
// 泳池热水立管往下伸到 4F 地面、客房热水立管穿 4F 楼板往上伸到同一高度，供 / 回水各一根联通管、各一个电动阀（FQ23S 控制，平时关）；
// 放在 4F 管井地面上，看得见（用户定）；
// 方案 1 面板可以打开：热泵热水有富余时帮客房一把，锅炉少烧燃气
const LINK = [];
{
  const yl = F4 + 0.35; // 4F 管井地面上
  pipe(world, [[RS[0], RS_BOT, RS[1]], [RS[0], yl, RS[1]], [RS2[0], yl, RS[1]], [RS2[0], yl, RS2[1]], [RS2[0], F3 + 2.8, RS2[1]]], RB * 1.6, SUP, { circuit: "link" });
  pipe(world, [[RR[0], RR_BOT, RR[1]], [RR[0], yl, RR[1]], [RR[0], yl, RR2[1]], [RR2[0], yl, RR2[1]], [RR2[0], F3 + 2.62, RR2[1]]], RB * 1.6, RET, { circuit: "link" });
  tee(world, [RS[0], RS_BOT, RS[1]], SUP, R);
  tee(world, [RR[0], RR_BOT, RR[1]], RET, R);
  X.flowing("link", (r, st) => st.mode === M_FULL && st.link);
  LINK.push(valve([RS2[0], yl, -2.45], "z", `联通电动阀（供） · FQ23S <b data-screen="lnk"></b>`, { pipeR: 0.056 }));
  LINK.push(valve([6.75, yl, RR2[1]], "x", `联通电动阀（回） · FQ23S <b data-screen="lnk"></b>`, { pipeR: 0.056 }));
  label(world, "3F / 4F 联通管 · 平时关", [7.4, yl + 0.1, -1.5], "tag tag-dim");
  IDX.link = LINK[0];
}

// ================= 1F～3F：用水点（不是飞奕设备，只画样子） =================
const GLASS = new THREE.MeshStandardMaterial({ color: "#cfe6ef", transparent: true, opacity: 0.25, roughness: 0.1, depthWrite: false });
const CHROME = mat("#d9dee2", { rough: 0.2, metal: 0.8 });
const PORCELAIN = mat("#fbfbf9", { rough: 0.35 });
// 支管做法（酒店卫生间常规）：水平支管走吊顶内、贴后墙；下到用水点的竖管暗埋在后墙里，墙面上只露龙头 / 花洒 / 混水阀。
// 供水支管从供水立管接出 → 吊顶内沿后墙走到用水点 → 下翻接回水支管 → 回水立管（末端循环，保证龙头一开就是热水）
const ZB = Z0 + 0.12, ZR = Z0 + 0.25, ZW = Z0 - 0.1; // 吊顶内供水支管、回水支管贴墙位置，墙内暗管中线
const CEIL = 2.55;
function floorBranch(y, fx, fy) {
  const ys = y + 2.8, yr = y + 2.62;
  pipe(world, [[RS2[0], ys, ZB], [fx - 0.35, ys, ZB], [fx - 0.35, yr, ZB]], RB, SUP);
  pipe(world, [[fx - 0.35, yr, ZB], [fx - 0.35, yr, ZR], [RR2[0], yr, ZR]], RB, RET, { circuit: "ret" });
  tee(world, [fx - 0.35, yr, ZB], RET, RB);
  tee(world, [RS2[0], ys, RS2[1]], SUP, R);
  tee(world, [RR2[0], yr, RR2[1]], RET, R);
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
// 1F 大堂：西边前台、沙发；东边洗手间（洗手盆，入墙式龙头，出水口朝前）
{
  const y = F1;
  block(world, [0.95, y, Z0], [1.05, y + 3.05, 0.8], MAT.wall); // 洗手间隔墙
  block(world, [1.05, y + CEIL - 0.02, Z0], [5.75, y + CEIL, 0.8], CEIL_M, { cast: false });
  label(world, "洗手间", [3.4, y + 2.25, 0.5], "tag tag-dim");
  block(world, [-2.8, y, 0.6], [-0.6, y + 1.05, 1.2], MAT.wood); // 前台
  block(world, [-2.9, y + 1.05, 0.5], [-0.5, y + 1.1, 1.3], MAT.white);
  label(world, "大堂 · 前台", [-1.7, y + 1.5, 0.9], "tag tag-dim");
  for (const x of [-6.4, -4.4]) {
    block(world, [x - 0.8, y, 1.2], [x + 0.8, y + 0.42, 2.0], MAT.fabric);
    block(world, [x - 0.8, y + 0.42, 1.85], [x + 0.8, y + 0.85, 2.0], MAT.fabric);
    block(world, [x - 0.4, y, 0.2], [x + 0.4, y + 0.4, 0.8], MAT.wood);
  }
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
// 3F 浴缸
{
  const y = F3;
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
  const fire = LIBFLOW.boilerOff ? 0 : flicker; // 方案库「热回收水源热泵」：锅炉留作备用、停火
  for (const m of BOILER_GLOW) m.emissiveIntensity = 0.22 * fire;
  FLAME.emissiveIntensity = 2.2 * fire;
  BOILER_LIGHT.intensity = 4 * fire;
  setValve(RV, true); // 泳池回水一直开
  for (const v of LINK) setValve(v, st.mode === M_FULL && st.link);
  setValve(BRV, r.retOpen);
  fanAir(dt, st.fan);
  FAN.led.material.emissiveIntensity = st.fan ? 2 : 0;
  // 集水坑：进水（平时慢慢渗、大量进水时很快）→ 高液位启 1# → 超高液位报警、2# 一起排 → 低液位停泵；方案库里不动（泵停、液位不变）
  if (LIB.open) SUMP.p1 = SUMP.p2 = SUMP.alarm = false;
  else {
    const inflow = st.inflow ? 0.09 : 0.012, each = 0.055; // 大量进水比一台泵排得快，液位会涨到超高、2# 一起排
    if (SUMP.k > SUMP_HI) SUMP.p1 = true;
    if (SUMP.k < SUMP_HI) SUMP.alarm = false;
    if (SUMP.k > SUMP_HH) {
      SUMP.p2 = SUMP.alarm = true;
      // 点一次只进一次水：涨到超高液位（报警）就停止进水，两台泵一直排到低液位自动停，回到平时
      if (st.inflow) {
        st.inflow = false;
        const b = document.querySelector('[data-press="inflow"]');
        if (b) (b.setAttribute("aria-pressed", "false"), (b.querySelector("b").textContent = "平时（点击模拟一次大量进水）"));
      }
    }
    if (SUMP.k < SUMP_LO) SUMP.p1 = SUMP.p2 = false;
    SUMP.k = Math.min(0.98, Math.max(0.05, SUMP.k + dt * (inflow - each * (SUMP.p1 + SUMP.p2))));
    SUMP_WATER.scale.y = Math.max(SUMP.k * -PIT.bot * 0.95, 0.001);
    SUMP_WATER.position.y = PIT.bot + SUMP_WATER.scale.y / 2;
    SUMP_TAG.element.classList.toggle("tag-alarm", SUMP.alarm);
  }
  layoutRows(st.mode);
  for (const f of POWER) f(); // 柜里 W01P ↔ 30W开关电源的线（按刚排好的位置）
  // 方案 2 没有控制柜：柜子和它的信号线缩没
  BTRAY.visible = st.mode !== M_WEATHER; // 桥架：方案 2 和原来一样藏，方案库里留着
  for (const cb of CABS) {
    cb.k = ease(cb.k, st.mode === M_WEATHER || inLib(st) ? 0 : 1, dt, 0.25); // 方案库里没有场景库我们装的控制柜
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
// ---------- 右侧设备索引：一行一个重要设备 / 设备组，点一下镜头从正面飞过去（控制柜会开门）；only = 只在这些方案出现（同 16） ----------
{
  const FRONT = [0, 0.3, 1];
  const fly = (root, dist, dir = FRONT) => X.focusOn({ root, dir: new THREE.Vector3(...dir).normalize(), dist, lift: 0 });
  const W01P_DIR = [0.25, 0.45, 1]; // 电控箱上的 W01P + 30W开关电源：从斜上方拉近看（正前方 3.5 m 被热泵供水总管挡住，W01P 又比 W03G 窄，11-16）
  // 设备组 / 楼层没有现成的物体：放一个看不见的盒子当镜头目标
  const spot = (c, sz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...sz)); m.visible = false; m.position.set(...c); world.add(m); return m; };
  const openCab = (cab) => { const e = cab.g.userData.focus; if (cab.open) e.action(); e.action(); };
  const has = (name) => MODES.filter((m) => m.products.includes(name)).map((m) => m.id);
  const pair = (P, y) => spot([(P[0].x + P[1].x) / 2, y + 0.5, (P[0].z + P[1].z) / 2], [Math.abs(P[1].x - P[0].x) + 1.4, 1, Math.abs(P[1].z - P[0].z) + 0.8]);
  const LIST = [
    ["屋面 · 热泵机房"],
    ["空气源热泵 1#", () => fly(HPS[0].g, 9)],
    ["空气源热泵 2# · 辅助", () => fly(HPS[1].g, 9)],
    ["W01P · 1# 热泵上", () => fly(IDX.w01pa0, 1.1, W01P_DIR), { ours: true, only: [M_WEATHER] }],
    ["W01P · 2# 热泵上", () => fly(IDX.w01pa1, 1.1, W01P_DIR), { ours: true, only: [M_WEATHER] }],
    ["泳池热水箱", () => fly(TANK, 9)],
    ["热泵循环泵（一对）", () => fly(pair(HPP, RF), 7)],
    ["泳池供水泵（一对）", () => fly(pair(SP, RF), 7)],
    ["热泵机房控制柜", () => openCab(CAB_R), { ours: true, only: [M_FULL, M_LOOP] }],
    ["室外 4G 温湿度", () => fly(IDX.pole, 4), { ours: true, only: has("4G温湿度") }],
    ["4F"],
    ["泳池换热间 · 板换", () => fly(IDX.poolHx, 6)],
    ["游泳池", () => fly(spot([(PX0 + PX1) / 2, F4 + 0.8, -0.1], [PX1 - PX0, 1.6, PZ1 - PZ0]), 13)],
    ["新风机 · B25LG", () => fly(IDX.b25, 4.5), { ours: true }],
    ["3F / 4F 联通阀", () => fly(IDX.link, 5)],
    ["1F～3F"],
    ["3F 客房 · 浴缸", () => fly(spot([0, F3 + 1.5, 0], [16, 3, 6]), 24)],
    ["2F 客房 · 花洒", () => fly(spot([0, F2 + 1.5, 0], [16, 3, 6]), 24)],
    ["1F 大堂 · 洗手间", () => fly(spot([0, F1 + 1.5, 0], [16, 3, 6]), 24)],
    ["B1 · 锅炉房"],
    ["燃气热水锅炉", () => fly(BOILER, 9)],
    ["燃气 / 烟气报警", () => fly(IDX.gas, 6)],
    ["W01P · 锅炉上", () => fly(IDX.w01pb, 1.1, W01P_DIR), { ours: true, only: [M_WEATHER] }],
    ["客房容积式换热器", () => fly(BTANK, 9)],
    ["锅炉循环泵", () => fly(BP.g, 6)],
    ["客房供水泵（一对）", () => fly(pair(PP, 0), 7)],
    ["客房回水电磁阀", () => fly(BRV, 4)],
    ["锅炉控制柜", () => openCab(CAB_B), { ours: true, only: [M_FULL, M_LOOP] }],
    ["集水坑", () => fly(IDX.sump, 6)],
    ["集水坑报警 · FQ31", () => openCab(IDX.cabS), { ours: true }],
  ];
  const box = document.createElement("nav");
  box.className = "dev-index";
  box.innerHTML = `<div class="dx-head">设备索引 <small>收起</small></div><div class="dx-body"></div>`;
  const body = box.querySelector(".dx-body");
  const rows = LIST.map(([name, go, opt = {}]) => {
    const el = document.createElement(go ? "button" : "div");
    if (!go) {
      el.className = "dx-sec";
      el.textContent = name;
    } else {
      el.type = "button";
      el.className = opt.ours ? "ours" : "";
      el.innerHTML = `<i></i>${name}`;
      el.addEventListener("click", () => {
        rows.forEach((r) => r.el.classList.remove("on"));
        el.classList.add("on");
        go();
      });
    }
    body.append(el);
    return { el, only: opt.only };
  });
  box.querySelector(".dx-head").addEventListener("click", () => {
    box.classList.toggle("folded");
    box.querySelector(".dx-head small").textContent = box.classList.contains("folded") ? "展开" : "收起";
  });
  document.body.append(box);
  let shown = 0;
  onFrame((dt, r, st) => {
    if (shown === st.mode) return;
    shown = st.mode;
    for (const row of rows) row.el.hidden = !!row.only && !row.only.includes(st.mode);
  });
}
// ---------- 方案库：场景都摆好以后再建（plans/*.js 要用客房供水泵、总管、锅炉的位置），界面是 plan-library.js ----------
const SITE = {
  wallZ: Z0, trayY: YWB, trayZ: TZB,
  fxDir: [0.05, 0.45, 1], // 方案库 ⑤ 看柜子的镜头从上往下（柜前有客房热水管挡着）
  cc: { x: 4.3, y: 0.75 }, nb: { x: 3.25, y: 0.9 }, // 客户原有的水泵配电柜（场景库锅炉控制柜的位置）、新加的飞奕箱（它西边，挨着排）
  pumps: PP.map((p) => ({ x: p.x, z: p.z, g: p.g, ready: p.ready, motor: [motorX(p), 0.6, p.z] })), // 两台都掉头摆（进口朝西），电机在东头
  sup: { at: [5.0, 1.35 + R, -1.9], name: "客房热水供水" }, ret: { at: [5.4, 3.3 + R, -1.6], name: "客房热水回水" },
  sensorScale: 1.3, sensorDip: 0.06,
  heat: { boiler: { at: [BX - 0.7, 2.12, BZ + 0.35] } },
  heatBox: { boiler: [[BX - 1.7, 0, BZ - 0.9], [BX + 1.6, 2.8, BZ + 0.9]] },
  heatTagAt: [BX - 0.3, 2.95, BZ + 0.9], noteAt: [1.2, 2.7, 1.8], cloudAt: [X0 - 3.0, F2 + 1.1, -0.6], fxRoomsOnly: true, /* 云平台：楼西边外面、2F～3F 客房旁边（11-13 用户：放在楼里看着像在内部；放东边离客房太远，镜头拉得太远） */
  rooms: [{ at: [-5.8, F2 + 1.5, Z0 + 0.01], name: "2F 客房" }, { at: [-5.8, F3 + 1.5, Z0 + 0.01], name: "3F 客房" }],
  roomsBox: [[-7.0, F2 + 0.4, Z0 - 0.05], [-4.4, F3 + 2.3, -1.4]],
  b1: [[-8, 0, -3.05], [8, 3.9, 3]], pumpsBox: [[3.1, 0, 0], [5.3, 2.0, 2.1]],
  zone: { x0: -1.3, x1: 0.4, y: 2.3, top: 3.95, oldX: -2.0, newX: -2.65, boxY: 1.0 }, zoneCloud: [X1 + 2.2, 6.2, 0.6], // 集水器分区：分集水器、两个箱子
  hrhp: { at: [-1.2, 1.6], tankIn: [BTX - 0.55, 2.2, BTZ + Math.sqrt(BTR * BTR - 0.3025)], tankOut: [BTX - 0.75, 0.6, BTZ + Math.sqrt(BTR * BTR - 0.5625)], top: 3.95, cabY: 0.6, oldX: -0.5, newX: 0.25 }, // 热回收水源热泵
  SUP, RET, valveBody, setValve,
};
// 方案库里集水坑跟着几条方案都没关系（11-13 用户）：坑、排水泵、出水管和牌子都按聚焦范围外处理（虚化、牌子收起），液位、排水泵也不再动
const LIB_DROP = [[[PIT.x0 - 0.45, PIT.bot - 0.3, 0.4], [X1 + 0.8, 3.6, Z1 + 0.6]]]; // z 从 0.4 起：连东墙上排水泵控制线那一段
const A_LIB = buildLibF(X, { world, SITE, LIBFLOW, DROP: LIB_DROP });
const LIBUI = mountLibrary(X, { A: A_LIB, retro: RETRO, title: "生活热水系统" });
X.start();
// 网址带 lib=N：模型都加载完（连续 0.3 秒没有新的开始加载；最多等 10 秒）→ 打开方案库第 N 条、镜头直接到位 → 下一帧淡出遮罩（同 01）
if (LIB_VEIL) {
  const t0 = performance.now();
  const ready = () => {
    const now = performance.now();
    const idle = LOADS.done >= LOADS.total && now - LOADS.last > 300;
    if (!(idle && now - t0 > 200) && now - t0 < 10000) return void setTimeout(ready, 100);
    LIBUI.open(LIB_SEQ, { instant: true });
    veilProgress(true);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      LIB_VEIL.classList.add("out");
      setTimeout(() => LIB_VEIL.remove(), 400);
    }));
  };
  ready();
}
