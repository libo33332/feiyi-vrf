// 场景 16：地暖系统。一栋两层住宅，两层全是地暖（每层一组分集水器，每个房间一路盘管，回水上一个电热执行器）。
// 热源：平时屋面一台空气源热泵；B1 设备间一个缓冲水箱 + 一台小燃气锅炉，外面特别冷（寒潮）时锅炉辅助加热。
//   两个热源各自一圈、并联接在缓冲水箱上（技术支持意见）：热泵 ⇄ 水箱东侧；锅炉 ⇄ 锅炉循环泵 ⇄ 水箱西侧（红供橙回）。
//   只有水箱出地暖水：水箱正面 → 地暖循环泵 → 供水立管 → 1F / 2F 分集水器 → 各房间盘管 → 回水立管 → 水箱正面（粉供黄回）。
// 三个方案按矩阵 data/scenarios.json 分开做：
//   每层分集水器进水一个手动总阀，每个支路（房间）一个小电动阀；每层一个控制箱：2 个 FQ23S（一路一个）、24V 电源、空开。
//   01 分区温控：每个房间一个 4G 温湿度测室温，FQ23S 开关这一路的电动阀；手机上远程开 / 关某个房间（面板按钮）。
//   02 预防漏水：分集水器旁边一个 4G 温湿度，湿度突然升高 = 漏水报警；4G 空开做控制箱总电源，支路电动阀是常闭型（断电即关），
//      报警后远程断电，这一层的支路阀全关，停水（面板「模拟漏水」，只做 2F）。
//   03 无人降温：每个房间吸顶一个人在传感器（不是飞奕产品，只标名字），FQ23S 读有人 / 没人；
//      全家都没人时 W01P（贴在热泵、锅炉的电控箱上，各配一个 30W开关电源供 24V）把出水从 45 ℃ 降到 35 ℃ 保温，有人回来再升回去。
//      （11-16 用户：W03G 换成 W01P；照 11-12 定的规矩，每个 W01P 配一个 30W开关电源，摆法和接线见 w01p-power.js）
// 以上设备怎么接是先按常见做法假设的，待技术支持确认（见 WORKLOG.md 待办）。
// 楼体、管线、阀门、传感器、控制箱照 01 / 14 / 15 号的做法；传感器、阀门 11-05 起用产品库模型（温度传感器、电动阀、手阀）。
// 教学示意参数：每个房间地暖负荷 2.7 kW（室外 2 ℃）、4.8 kW（寒潮 −15 ℃）；热泵制热量 14 kW、COP 3.6（2 ℃），寒潮时只剩 7 kW、COP 2.0，
// 不够的由锅炉补；供水 45 ℃（寒潮 48 ℃），全家没人时 35 ℃（寒潮 38 ℃），室温有人 20 ℃、没人保温 16 ℃、关阀 15 ℃。
import { createExhibit, modesOf, ease, THREE } from "./kit/exhibit-kit.js";
import { M as MAT, CABLE, building, airCooledModule, pump, tee, pipe, block, cyl, ball, mat, label } from "./kit/equipment.js";
import { buildLibF, LIB, LIB_MODES, LIB_IDS } from "./lib-f.js";
import { mountLibrary } from "./plan-library.js";
import { onFace, settled } from "./w01p-power.js";
import feiyiLogo from "../../src/assets/feiyi-logo.svg?inline"; // 加载遮罩上的飞奕标识（同 01）

// ---------- 方案库（2026-11-12 照 01 加的）：网址带 lib=N 时直接打开本场景方案库第 N 条（plan-library.js、lib-f.js、plans/）；不带 lib 就是原来的场景 ----------
// 先盖一层加载遮罩（飞奕标识 + 进度条，同 01），模型加载完再把镜头直接摆到位、淡出遮罩
const URLQ = new URLSearchParams(location.search);
const LIB_SEQ = URLQ.has("thumb") ? 0 : Number(URLQ.get("lib")) || 0;
const LIB_VEIL = LIB_SEQ > 0 ? document.createElement("div") : null;
if (LIB_VEIL) {
  LIB_VEIL.className = "lib-veil";
  LIB_VEIL.innerHTML = `<div class="lib-veil-box"><img src="${feiyiLogo}" alt="飞奕 · 专注中央空调接入"><div class="lib-veil-bar"><i class="creep"></i><i class="real"></i></div><p>正在加载 3D 演示…</p></div>`;
  document.body.append(LIB_VEIL);
  // 先让浏览器把遮罩画到屏幕上，再往下搭场景（同 01）
  await new Promise((go) => {
    const t = setTimeout(go, 150);
    requestAnimationFrame(() => requestAnimationFrame(() => (clearTimeout(t), go())));
  });
}
// 模型（GLB）都走 three.js 默认的加载管理器：数每一个开始、结束，用来判断「都加载完了」（同 01）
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
  mgr.itemEnd = function (url) {
    LOADS.done++;
    LOADS.last = performance.now();
    veilProgress();
    return itemEnd.call(this, url);
  };
}
// 方案库要用的场景里的东西：进方案库时藏起来的（RETRO：场景库里我们加装的件、屋面热泵这一套），每一路的位置（ROUTES），⑤ 关掉的那一路（LIBFLOW）
const RETRO = [];
const hideInLib = (...objs) => (RETRO.push(...objs.filter(Boolean)), objs[0]);
const ROUTES = [];
const LIBFLOW = { shut: [false, false, false, false] };
const libHero = (o) => (o.userData.lib = LIB_IDS, o); // 方案库聚焦时不虚化
// B1 热源（方案库按方案的 heat 只显示一种，lib-f.js 的 heatTick；不在方案库里只显示 boiler，就是场景原来的锅炉）：
//   boiler 燃气锅炉（场景原有），city 市政热力进户 + 板式换热器（方案库第 2 条才有），ground 水地源热泵机组（第 3 条才有）
const HEATSRC = { boiler: [], city: [], ground: [] };
const heatSrc = (kind, ...objs) => (HEATSRC[kind].push(...objs.filter(Boolean)), objs[0]);

// ---------- 方案、颜色 ----------
const MODES = [...modesOf("地暖系统"), ...LIB_MODES]; // 方案库的方案不出按钮（hidden），方案号接在后面
const M_ZONE = 1, M_LEAK = 2, M_AWAY = 3; // 方案号：分区温控 / 预防漏水 / 无人降温
const H_S = "#e0483a", H_R = "#ef8a26"; // 热泵 ⇄ 水箱供、回
const F_S = "#ea6f9f", F_R = "#e9b730"; // 地暖供、回（同 15）
const GAS = "#e3b723";
const fmt = (v, d = 0) => v.toFixed(d);

// 房间：fi 楼层（0 = 1F、1 = 2F），a / b 房间西、东边界
const ROOMS = [
  { name: "客厅", fi: 0, a: -8, b: -0.9 },
  { name: "餐厅", fi: 0, a: -0.9, b: 6.1 },
  { name: "主卧", fi: 1, a: -8, b: -0.9 },
  { name: "次卧", fi: 1, a: -0.9, b: 6.1 },
];
const NAMES = ROOMS.map((r) => r.name);

// 漏水过程（方案 2）：k 0→1 漏得越来越多，trip = 已报警断电
const LEAK = { k: 0, trip: false };

// 方案库（供暖 › 锅炉）：只有燃气锅炉供热，各路电动阀没装前都开着；⑤ 关掉的那一路停水（LIBFLOW，plans/f1.js 写）
function solveLib(st) {
  const ev = ROOMS.map((r, i) => !LIBFLOW.shut[i]);
  const open = ROOMS.map((r, i) => ev[i] && st.mv[`f${r.fi}`]);
  const on = open.some(Boolean), sup = 45, ret = 38;
  const temps = open.map((o) => (o ? 20 : 15));
  const floorOn = [0, 1].map((fi) => ROOMS.some((r, i) => r.fi === fi && open[i]));
  const screens = { tank: `${on ? sup : 25} ℃`, sup: `${sup} ℃`, ret: `${ret} ℃` };
  for (const key of ["f0", "f1", "hs", "hr"]) screens[`mv_${key}`] = st.mv[key] ? "开 · 点击关" : "关 · 点击开";
  for (const fi of [0, 1]) screens[`m${fi}`] = !st.mv[`f${fi}`] ? "总阀关了 · 停水" : floorOn[fi] ? `供 ${sup} / 回 ${ret} ℃` : "各路都关了";
  return { flowSpeed: 0.7, ev, open, on, cold: false, trip: false, away: false, hpOk: false, boilerOn: on, floorOk: [true, true], floorOn, temps, screens };
}

function solve(st) {
  if (MODES[st.mode - 1]?.lib) return solveLib(st);
  const cold = st.cold, out = cold ? -15 : 2;
  const trip = st.mode === M_LEAK && LEAK.trip;
  const floorOk = [true, !trip]; // 控制箱通电（方案 2 漏水断电后 2F 为 false）
  const hpOk = st.mv.hs && st.mv.hr; // 热泵两个手动总阀都开着
  const away = st.mode === M_AWAY && !st.people.some(Boolean);
  const ev = ROOMS.map((r, i) => floorOk[r.fi] && (st.mode === M_ZONE ? st.on[i] : true)); // 支路电动阀开没开
  const open = ROOMS.map((r, i) => hpOk && ev[i] && st.mv[`f${r.fi}`]); // 这一路有没有水流（还要这层手动总阀开着；热泵停了整个地暖就停了）
  const sup = away ? (cold ? 38 : 35) : cold ? 48 : 45;
  const base = cold ? 4.8 : 2.7;
  const q = open.reduce((s, o) => s + (o ? base * (away ? 0.55 : 1) : 0), 0);
  const cap = cold ? 7 : 14, cop = cold ? 2.0 : 3.6;
  const on = q > 0;
  // 永远以热泵为主：热泵停了（总阀关了）地暖就不用了，锅炉也不开；锅炉只在寒潮时给热泵补不够的那部分（用户定）
  const hp = Math.min(q, cap), bq = cold ? Math.max(q - hp, 0) : 0;
  const boilerOn = on && bq > 0;
  const ret = on ? sup - (away ? 5 : 7) : sup;
  const tankT = !hpOk || !on ? 25 : sup; // 热泵（寒潮时加锅炉一起）把水箱烧到供水温度
  const temps = ROOMS.map((r, i) => (open[i] ? (away ? 16 : 20) : !ev[i] && st.mv[`f${r.fi}`] && !trip ? 15 : 17.5));
  const floorOn = [0, 1].map((fi) => ROOMS.some((r, i) => r.fi === fi && open[i]));
  const hum = 58 + 37 * LEAK.k;
  const screens = {
    out: `${out} ℃`,
    hp: !hpOk ? "停机 · 手动总阀关了" : on ? `出水 ${fmt(cold ? 42 : sup)} ℃ · 制热 ${fmt(hp, 1)} kW · 耗电 ${fmt(hp / cop, 1)} kW` : "待机（各房间都关了）",
    boiler: !hpOk ? "不开 · 热泵停了地暖就停" : cold ? (on ? `辅助加热 ${fmt(bq, 1)} kW · 补热进水箱` : "待机") : "待机 · 寒潮时才开",
    tank: `${fmt(tankT)} ℃`,
    sup: `${fmt(sup)} ℃`,
    ret: `${fmt(ret)} ℃`,
    w0: !hpOk ? "热泵停机" : away ? `全家没人 → 出水降到 ${sup} ℃` : `有人在家 → 出水 ${sup} ℃`,
    bv: boilerOn ? "开 · 锅炉补热" : "关 · 锅炉不开",
    w1: boilerOn ? (away ? `全家没人 → 出水 ${sup} ℃` : `加热 → ${sup} ℃`) : "平时不开",
  };
  for (const key of ["f0", "f1", "hs", "hr"]) screens[`mv_${key}`] = st.mv[key] ? "开 · 点击关" : "关 · 点击开";
  for (const fi of [0, 1]) {
    screens[`m${fi}`] = !hpOk ? "热泵停了 · 地暖停用" : !st.mv[`f${fi}`] ? "总阀关了 · 停水" : !floorOk[fi] ? "支路阀全关 · 停水" : floorOn[fi] ? `供 ${sup} / 回 ${ret} ℃` : "各路都关了";
    screens[`s${fi}`] = floorOk[fi] ? "控制箱总电源 · 通电" : "已远程断电 · 支路阀全关";
    screens[`h${fi}`] = fi === 1 && LEAK.k > 0.01 ? `湿度 ${fmt(hum)}%${LEAK.k > 0.45 ? " · 漏水报警" : ""}` : "湿度 58% · 正常";
  }
  ROOMS.forEach((r, i) => {
    screens[`t${i}`] = `${fmt(temps[i], 1)} ℃ · ${!hpOk ? "地暖停用" : !st.mv[`f${r.fi}`] ? "总阀关" : ev[i] ? "阀开" : "阀关"}`;
    screens[`p${i}`] = st.people[i] ? "有人" : "没人";
    screens[`a${i}`] = ev[i] ? "开" : "关";
    screens[`q${i}`] = st.mode === M_AWAY ? `读人在传感器 · ${st.people[i] ? "有人" : "没人"}` : `控制${r.name}支路 · ${ev[i] ? "开" : "关"}`;
  });
  return { flowSpeed: 0.7, ev, open, on, cold, trip, away, hpOk, boilerOn, floorOk, floorOn, temps, screens };
}

const X = createExhibit({
  modes: MODES,
  state: { cold: false, on: [true, true, true, false], leak: false, people: [true, false, false, false], mv: { f0: true, f1: true, hs: true, hr: true } }, // mv：手动阀（点一下开 / 关）
  view: { pos: [26, 19, 42], target: [0, 6.4, 0] },
  inputs: [
    { type: "button", key: "cold", label: "室外", on: "寒潮 −15 ℃ · 锅炉辅助（点击回暖）", off: "平时 2 ℃ · 只开热泵（点击降温）" },
    { type: "toggles", key: "on", labels: NAMES, on: "开", off: "关", only: [M_ZONE] },
    { type: "button", key: "leak", label: "2F 分集水器", on: "漏水了（点击修好）", off: "正常（点击模拟漏水）", only: [M_LEAK] },
    { type: "toggles", key: "people", labels: NAMES, on: "有人", off: "没人", only: [M_AWAY] },
  ],
  legend: [["热源供水（热泵 / 锅炉 → 水箱）", H_S], ["热源回水", H_R], ["地暖供水", F_S], ["地暖回水", F_R], "通讯线"],
  solve,
});
const { world, piece, tag, din, cabinet, focusable, onFrame } = X;
const IDX = {}; // 右侧设备索引要飞到的东西（见文件末尾）

// ---------- 楼体：两层住宅 + B1 设备间（标高同 01） ----------
const X0 = -8, X1 = 8, Z0 = -3, Z1 = 3;
const FLOORS = [4.25, 7.55];
const [F1, F2] = FLOORS;
const ROOF = 10.85;
const GRADE = 3.8;
building(world, { x0: X0, x1: X1, z0: Z0, z1: Z1, floors: FLOORS.map((y) => ({ y })), roof: ROOF, back: false }); // 后墙在下面做成会落下的墙
// B1 东侧：土层、草皮、地下室外墙（building() 只画西侧）
block(world, [X1 + 0.2, -0.1, Z0 - 2.8], [X1 + 1.4, GRADE, Z1], MAT.soil);
block(world, [X1 + 0.2, GRADE, Z0 - 2.8], [X1 + 1.4, GRADE + 0.06, Z1], MAT.grass);
block(world, [X1, 0, Z0], [X1 + 0.2, GRADE, Z1], MAT.conc);
label(world, "地暖系统 · 住宅", [0, ROOF + 3.8, 1.5], "tag tag-main");
const FLOOR_TAGS = [["B1 · 设备间 · 缓冲水箱 + 小锅炉", 0], ["1F · 客厅 / 餐厅 · 全地暖", F1], ["2F · 主卧 / 次卧 · 全地暖", F2], ["屋面 · 空气源热泵", ROOF]].map(([t, y]) => tag(world, t, [X0 - 0.2, y + 0.35, Z1 + 0.1], "tag tag-floor"));
hideInLib(FLOOR_TAGS[0], FLOOR_TAGS[3]); // 方案库（锅炉）里 B1 换一块牌子（lib-f 之后加），没有屋面热泵

// 会自动落下的墙（同 01 / 14 / 15）：墙面朝向镜头时落到 low，背对时升回整面墙
const DROP_WALLS = [];
function dropWall(pieces, facing, material = MAT.wall, low = 0) {
  const meshes = pieces.map(([a, b, m2]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m2 ?? material);
    m.castShadow = m.receiveShadow = true;
    world.add(m);
    return { m, a, b };
  });
  const top = Math.max(...pieces.map(([, b]) => b[1]));
  const rec = { meshes, facing, low, h: top, top };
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

// ---------- 通用小件（同 15） ----------
const R = 0.065, RS = 0.05; // B1 / 屋面主管、立管半径
const dedupe = (pts) => pts.filter((p, i) => !i || p.some((v, k) => Math.abs(v - pts[i - 1][k]) > 1e-3));
const wire = (pts, parent = world) => pipe(parent, dedupe(pts), 0.008, CABLE);
const cap = (parent, at, axis, color, r = R) => cyl(parent, r * 1.2, 0.04, at, mat(color, { rough: 0.4 }), { axis, segments: 20 }); // 管端封堵
// 传感器：用产品库的「温度传感器」造型（11-05 主理人换的模型，同 14 / 15），立在管顶、探头往下插进管里 dip 毫米。返回 { g, exit }，exit 为信号线出线口的世界坐标
// 温度传感器 11-06 换成带接线盒的插入式模型（高 260 mm）：探杆 0～90 mm、接头 90～110 mm、往上是接线盒，电缆头朝 -x 伸出（高约 195 mm）；探杆偏离模型中心 ox = 13 mm，挪回管子中心。tagY：标签高度（米）
const SENSOR = { temperature: { id: "温度传感器", s: 1.1, exit: [-88, 195, 0], dip: 50, ox: 13, tagY: 0.4 }, pressure: { id: "压力传感器", s: 2.0, exit: [32, 186, 0], dip: 0 } };
function sensor(kind, at, rot, name, parent = world) {
  const p = SENSOR[kind];
  const g = new THREE.Group();
  parent.add(g);
  g.position.set(...at);
  if (rot) g.quaternion.copy(rot);
  const m = X.product(p.id, p.s);
  m.position.set(-(p.ox ?? 0) * 0.001 * p.s, -p.dip * 0.001, 0); // 插入式探头：下端插进管里 dip 毫米
  g.add(m);
  g.userData.tag = tag(g, name, [0, p?.tagY ?? 0.62, 0], "tag tag-near");
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.4, tag: g.userData.tag });
  g.updateMatrixWorld(true);
  return { g, exit: g.localToWorld(new THREE.Vector3(...p.exit.map((v, k) => v * 0.001 * p.s - (k === 1 ? p.dip * 0.001 : 0)))).toArray() };
}
// 阀门造型：电动阀用产品库的「电动阀」，手动阀用「手阀」（11-05 主理人换的模型，同 14 / 15）。
// 两个模型的管道都沿局部 x，按管径缩放（法兰半径约为管半径的 1.9 倍，同原来画的阀门；size 再放大 / 缩小），管道中心对到原点。
// indicator：顶上加一个开关指示（绿灯亮 = 开），setValve 按状态亮灭。返回 { g, top }，top 为阀顶离管道中心的高度
const VALVE = { 电动阀: { r: 146, cy: 146, cz: 4, top: 610 }, 手阀: { r: 139, cy: 144, cz: 6, top: 539 } }; // 模型毫米：法兰半径、管道中心、总高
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
    const k = s;
    for (const [geometry, position] of [[new THREE.BoxGeometry(0.2 * k, 0.025 * k, 0.045 * k), [0.06 * k, 0.012 * k, 0]], [new THREE.SphereGeometry(0.03 * k, 12, 8), [0, 0.035 * k, 0]]]) {
      const mesh = new THREE.Mesh(geometry, lit);
      mesh.position.set(...position);
      ind.add(mesh);
    }
    g.add(ind);
    g.userData.indicator = { group: ind, material: lit };
    top += 0.07 * k;
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const [ax, ay] = { x: [V(1, 0, 0), V(0, 1, 0)], z: [V(0, 0, 1), V(0, 1, 0)], y: [V(0, 1, 0), V(0, 0, 1)] }[axis];
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, ay, ax.clone().cross(ay)));
  return { g, top };
}
// 阀门：axis 为管道走向；ctrl = 我们控制的阀门（蓝框、蓝环，同 15）；scale：在按管径算出的大小上再缩放
function valve(at, axis, name, { pipeR = R, indicator = true, parent = world, ctrl = false, scale } = {}) {
  const { g, top } = valveBody(indicator ? "电动阀" : "手阀", axis, pipeR, indicator, scale);
  g.position.set(...at);
  parent.add(g);
  const tagObj = tag(g, name, axis === "y" ? [0.3, 0, 0] : [0, top + 0.15, 0], ctrl ? "tag tag-near tag-ctrl" : "tag tag-near");
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: tagObj });
  g.userData.tag = tagObj;
  if (ctrl) g.userData.ring = ctrlRing(parent, at, axis, pipeR);
  return g;
}
// 手动阀：点阀门或标签就开 / 关（不飞镜头），手轮顶上的灯亮灭；state.mv[key] 记开关
const MANUAL = [];
function manualValve(at, axis, name, key, opts) {
  const { g, top } = valveBody("手阀", axis, opts?.pipeR ?? R, true);
  g.position.set(...at);
  world.add(g);
  const t = tag(g, `${name} <b data-screen="mv_${key}"></b>`, [0, top + 0.15, 0], "tag tag-near");
  const flip = () => (X.state.mv[key] = !X.state.mv[key]);
  const entry = focusable(g, { action: flip });
  entry.toggleOnly = true;
  t.element.style.pointerEvents = "auto";
  t.element.style.cursor = "pointer";
  t.element.addEventListener("click", flip);
  MANUAL.push({ g, key, t });
  return g;
}
const RINGS = [];
function ctrlRing(parent, at, axis, pipeR) {
  const m = new THREE.MeshBasicMaterial({ color: "#2f7fe0", transparent: true, opacity: 0.8, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(pipeR * 3.2, 0.014, 8, 40), m);
  ring.position.set(...at);
  if (axis === "x") ring.rotation.y = Math.PI / 2;
  if (axis === "y") ring.rotation.x = Math.PI / 2;
  parent.add(ring);
  RINGS.push(m);
  return ring;
}
function setValve(g, open) {
  const ind = g.userData.indicator;
  if (!ind) return;
  ind.group.rotation.y = open ? 0 : Math.PI / 2;
  ind.material.emissiveIntensity = open ? 0.9 : 0;
  ind.material.color.set(open ? "#39d98a" : "#6b7279");
}
// 立式端吸泵：进口朝 +x，出口在顶上
const PL = 1.0;
function hwPump(x, y, z, name) {
  const base = block(world, [x - 0.65, y, z - 0.32], [x + 0.6, y + 0.1, z + 0.32], MAT.conc);
  const p = pump(world, [x, y, z], { length: PL, plinth: false });
  const t = label(world, name, [x, y + 1.1, z + 0.2], "tag tag-near");
  focusable(p.g, { dir: [0.4, 0.5, 1], dist: 2.4, tag: t });
  return { ...p, x, z, t, base };
}
// FQ23S 还不在产品库里：件名用矩阵写法（方案切换照常装卸），造型先借同系列的 FQ23（同 14 / 15）；W03G 11-05 已进产品库，用真模型；
// 11-16 用户：W03G 换成 W01P（产品库有 W01P，模型借 W01G），每个 W01P 配一个 30W开关电源
const W01P_MODEL = "W01P", FQ23S_MODEL = "FQ23";
const borrowed = (cab, name, model, opts) => { const g = din(cab, name, [0, 0], { id: model, ...opts }); g.userData.pname = name; return g; };
const put = (cab, name, opts) => { const g = din(cab, name, [0, 0], opts); g.userData.pname = name; return g; };
// W01P 直接贴在设备电控箱上（同 14 方案 2），旁边同一面上一个 30W开关电源给它供 24V（11-16 用户：W03G 换成 W01P）。
// face 为贴装面中心、面朝 +z：一小段导轨上左边 30W、右边 W01P，红黑线 30W 顶上 → W01P 顶上插头，220V、485 从下面的进线护口进电控箱（w01p-power.js）。
// 返回导轨和线那一组（右侧设备索引飞过去看两件用，它的外框正好框住两件）
function w01pOnDevice(face, screen) {
  const L = onFace(world, 1.6, face);
  const g = piece("W01P"), p = piece("30W开关电源");
  for (const [o, at] of [[g, L.w], [p, L.p]]) {
    o.userData.lift = 0.15;
    o.position.set(...at);
  }
  g.add(X.product(W01P_MODEL, 1.6));
  p.add(X.product("30W开关电源", 1.6));
  g.userData.label = tag(g, `W01P · 定出水温度 <b data-screen="${screen}"></b>`, L.labelW);
  p.userData.label = tag(p, "30W开关电源 · 24V 供电", L.labelP);
  focusable(g, { dir: [0.2, 0.2, 1], dist: 0.9, tag: g.userData.label });
  focusable(p, { dir: [0.2, 0.2, 1], dist: 0.9, tag: p.userData.label });
  onFrame(() => (L.kit.visible = settled(g) && settled(p))); // 导轨、线跟着两件出没
  return L.kit;
}
// 柜内产品按行排、整行左右居中（同 14 / 15）
const ROWS = [];
const cabRow = (cab, rail, items) => ROWS.push({ cab, rail, items });
const inMode = (g, mode) => MODES[mode - 1].products.includes(g.userData.pname) && (!g.userData.only || g.userData.only.includes(mode));
const _box = new THREE.Box3(), _inv = new THREE.Matrix4();
function layoutRows(mode) {
  for (const { cab, rail, items } of ROWS) {
    const list = [];
    for (const g of items.filter((g) => inMode(g, mode))) {
      g.updateWorldMatrix(true, true);
      _box.setFromObject(g.children[0]).applyMatrix4(_inv.copy(g.matrixWorld).invert());
      if (_box.isEmpty()) return; // 模型还没加载完，下次再排
      list.push({ g, w: _box.max.x - _box.min.x, cx: (_box.max.x + _box.min.x) / 2, cy: (_box.max.y + _box.min.y) / 2, top: _box.max.y, bot: _box.min.y });
    }
    const gap = 0.05, railY = cab.h / 2 + rail * (cab.w / 600);
    let x = -(list.reduce((a, b) => a + b.w, 0) + gap * (list.length - 1)) / 2;
    for (const [i, it] of list.entries()) {
      it.g.position.x = x + it.w / 2 - it.cx;
      const lb = it.g.userData.label;
      if (lb) lb.position.set(it.cx, i % 2 ? it.bot - 0.05 : it.top + 0.06, 0.15);
      it.g.userData.home = railY - it.cy;
      x += it.w + gap;
    }
  }
}
// 只在某些方案 / 状态出现的东西：缩没 / 弹出（scale = true）或直接显隐（线缆）
const SHOWS = [];
function showIf(g, show, { scale = true } = {}) {
  SHOWS.push({ g, show, scale, k: show(X.state) ? 1 : 0, tags: null });
  return g;
}
const group = (parent = world) => { const g = new THREE.Group(); parent.add(g); return g; };

// ================= 屋面：空气源热泵 =================
const HX = -1.5, HZ = -1.4, HY = ROOF + 0.22;
const HP_BASE = block(world, [HX - 1.6, ROOF, HZ - 0.85], [HX + 1.6, ROOF + 0.06, HZ + 0.85], MAT.conc);
const HP = airCooledModule(world, [HX, HY, HZ], { L: 2.6, W: 1.3, H: 2.0 });
HP.g.traverse((o) => o.isMesh && o.userData.keep && o.material.color.getHexString() === "2f7fe0" && (o.material = mat(H_S, { rough: 0.4 }))); // 接管短节换成热水红
X.running(HP.g, (r) => r.on && r.hpOk);
{
  const t = tag(world, `空气源热泵 <b data-screen="hp"></b>`, [HX, ROOF + 2.9, HZ], "tag tag-main");
  focusable(HP.g, { dir: [0.4, 0.45, 1], dist: 6, tag: t });
  hideInLib(HP.g, t, tag(world, `室外 <b data-screen="out"></b>`, [HX + 3.2, ROOF + 1.4, 1.6], "tag tag-near"), HP_BASE);
}
IDX.w0 = w01pOnDevice([HX + 1.41, HY + 1.468, HZ + 0.43], "w0"); // 电控箱（+x 端侧面）正面在 z = 0.43

// ---------- 热泵 ⇄ 缓冲水箱：两根立管走东头管井（RH_S 供、RH_R 回） ----------
const RH_S = [6.25, -2.3], RH_R = [6.45, -2.3];
const TX = 2.6, TZ = -1.3, TR = 0.55, TY0 = 0.3, TY1 = 2.2; // B1 缓冲水箱
const FZW = TZ + Math.sqrt(TR * TR - 0.0625); // 水箱正面
const HP_IN = [TX + TR, 1.9, TZ], HP_OUT = [TX + TR, 0.55, TZ]; // 东侧：热泵进 / 出
const B_IN = [TX - TR, 1.9, TZ], B_OUT = [TX - TR, 0.55, TZ]; // 西侧：锅炉进 / 出
const F_OUT = [TX - 0.25, 1.9, FZW], F_IN = [TX + 0.25, 0.55, FZW]; // 正面：地暖出 / 回
const HPP = hwPump(4.4, 0, 0.4, "热泵循环泵");
hideInLib(HPP.g, HPP.t, HPP.base);
X.running(HPP.g, (r) => r.on && r.hpOk, { on: "#2f6fd8" });
{
  const sp = HP.ports.sup, rp = HP.ports.ret;
  hideInLib(pipe(world, [sp, [sp[0], sp[1], -0.2], [RH_S[0], sp[1], -0.2], [RH_S[0], sp[1], RH_S[1]], [RH_S[0], HP_IN[1], RH_S[1]], [RH_S[0], HP_IN[1], TZ], HP_IN], R, H_S, { circuit: "hp" }));
  hideInLib(pipe(world, [HP_OUT, [5.4, HP_OUT[1], TZ], [5.4, HP_OUT[1], HPP.z], [5.4, HPP.inlet[1], HPP.z], HPP.inlet], R, H_R, { circuit: "hp" }));
  const o = HPP.outlet;
  hideInLib(pipe(world, [o, [o[0], 2.6, o[2]], [RH_R[0], 2.6, o[2]], [RH_R[0], 2.6, RH_R[1]], [RH_R[0], rp[1], RH_R[1]], [RH_R[0], rp[1], 0.1], [rp[0], rp[1], 0.1], rp], R, H_R, { circuit: "hp" }));
  X.flowing("hp", (r) => r.on && r.hpOk);
  hideInLib(manualValve([0.0, sp[1], -0.2], "x", "热泵出水总阀（手动）", "hs"));
  hideInLib(manualValve([1.3, rp[1], 0.1], "x", "热泵回水总阀（手动）", "hr"));
  hideInLib(label(world, "热泵供水", [2.6, sp[1] + 0.3, -0.2], "tag tag-dim"), label(world, "热泵回水", [2.6, rp[1] - 0.28, 0.1], "tag tag-dim"));
}

// ================= B1 设备间：缓冲水箱、地暖循环泵、小锅炉 =================
const TANK = group();
{
  const ss = mat("#d4d9dd", { rough: 0.3, metal: 0.55 });
  block(world, [TX - 0.75, 0, TZ - 0.75], [TX + 0.75, 0.08, TZ + 0.75], MAT.conc);
  for (const a of [0.25, 0.75, 1.25, 1.75]) cyl(TANK, 0.04, TY0 - 0.08, [TX + Math.cos(a * Math.PI) * 0.4, 0.08 + (TY0 - 0.08) / 2, TZ + Math.sin(a * Math.PI) * 0.4], MAT.steel, { segments: 10 });
  cyl(TANK, TR, TY1 - TY0, [TX, (TY0 + TY1) / 2, TZ], ss, { segments: 40 });
  for (const y of [0.6, 1.25, 1.85]) cyl(TANK, TR + 0.012, 0.04, [TX, y, TZ], MAT.steel, { segments: 40 });
  cyl(TANK, TR, 0.18, [TX, TY1 + 0.09, TZ], ss, { segments: 40, r2: 0.22 });
}
const tankTag = tag(world, `缓冲水箱 <b data-screen="tank"></b>`, [TX, TY1 + 0.6, TZ + 0.4], "tag tag-main");
focusable(TANK, { dir: [0.3, 0.35, 1], dist: 3.6, tag: tankTag });

// 地暖循环泵：摆在水箱前面；水箱正面上部出水 → 泵 → 供水总管
const FPP = hwPump(1.6, 0, 0.9, "地暖循环泵");
X.running(FPP.g, (r) => r.on, { on: "#2f6fd8" });
pipe(world, [F_OUT, [F_OUT[0], F_OUT[1], 0.9], [F_OUT[0], FPP.inlet[1], 0.9], FPP.inlet], R, F_S, { circuit: "fmain" });

// 锅炉：和 14 / 15 号同款卧式燃气锅炉，自己一圈接水箱西侧（和热泵并联）；平时不点火、锅炉循环泵也停，寒潮时点火给水箱补热
const BX = -5.0, BZ = TZ;
const BOILER = group();
heatSrc("boiler", BOILER, block(world, [BX - 1.5, 0, BZ - 0.75], [BX + 1.45, 0.15, BZ + 0.75], MAT.conc));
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
  block(BOILER, [BX + 0.35, 1.05, BZ + 0.6], [BX + 0.75, 1.55, BZ + 0.78], MAT.white); // 电控箱（方案 3 的 W01P + 30W开关电源贴在这，正面在 z = BZ + 0.78）
  heatSrc("boiler", pipe(world, [[BX - 1.48, 0.5, Z0], [BX - 1.48, 0.5, BZ], [BX - 1.48, 0.9, BZ]], 0.025, GAS)); // 燃气管（黄）从后墙进来，从下面插进燃烧器
  heatSrc("boiler", label(world, "燃气", [BX - 1.48, 0.8, -2.75], "tag tag-dim"));
  // 烟道：炉顶东头上去，往后穿出后墙
  const FX = BX + 0.95, FY = 2.5, FZ = BZ - 0.38; // 烟道在炉顶后半边，让出锅炉出水去水箱的那根管
  cyl(BOILER, 0.18, FY - 1.7, [FX, (1.7 + FY) / 2, FZ], MAT.steel, { segments: 24 });
  cyl(BOILER, 0.18, FZ - Z0 + 0.2, [FX, FY, (FZ + Z0 - 0.2) / 2], MAT.steel, { axis: "z", segments: 24 });
  tee(BOILER, [FX, FY, FZ], "#aeb4b8", 0.14);
  heatSrc("boiler", label(world, "烟道", [FX, FY + 0.3, BZ - 0.6], "tag tag-dim"));
}
const boilerTag = hideInLib(tag(world, `燃气锅炉 · 寒潮辅助 <b data-screen="boiler"></b>`, [BX - 0.3, 2.7, BZ + 0.75], "tag tag-main")); // 方案库里换成 plans/f1.js 自己的牌子
focusable(BOILER, { dir: [0.4, 0.35, 1], dist: 5, tag: boilerTag });
IDX.w1 = w01pOnDevice([BX + 0.55, 1.3, BZ + 0.78], "w1");
// 点火时：炉体泛暖光、看火孔火光跳动、旁边一盏暖色灯（同 14 / 15）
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
heatSrc("boiler", BOILER_LIGHT);

// ---------- 方案库第 2 条（供暖 › 市政）的热源：市政热力进户 + 板式换热器（客户原有，不是飞奕产品，只标名字），放在锅炉的位置 ----------
//   板片沿 x 叠（x BX + 0.35 ～ BX + 1.3），二次侧出水从顶上接原来锅炉出水那根管、回水接锅炉循环泵过来那根管（这一圈管子、泵照用）；
//   一次侧（市政管网的供 / 回水）从后墙进来，从背面接进换热器。平时不显示（HEATSRC.city）
{
  const HX = group(), x0 = BX + 0.35, x1 = BX + 1.3, z0 = BZ - 0.32, z1 = BZ + 0.32, yb = 0.15, yt = 1.98;
  const FRAME = mat("#3d5a80", { rough: 0.45, metal: 0.3 }), PLATE = mat("#c3c9cd", { rough: 0.35, metal: 0.6 }), PLATE2 = mat("#9aa3a8", { rough: 0.4, metal: 0.55 });
  block(HX, [x0 - 0.1, 0, z0 - 0.06], [x1 + 0.1, yb, z1 + 0.06], MAT.conc); // 基础
  block(HX, [x0 - 0.08, yb, z0 - 0.04], [x0, yt, z1 + 0.04], FRAME); // 固定压紧板（西）
  block(HX, [x1, yb, z0 - 0.04], [x1 + 0.08, yt, z1 + 0.04], FRAME); // 活动压紧板（东）
  const n = 24;
  for (let i = 0; i < n; i++) { // 板片
    const a = x0 + ((x1 - x0) * i) / n, b = a + ((x1 - x0) / n) * 0.82;
    block(HX, [a, yb + 0.1, z0 + 0.02], [b, yt - 0.1, z1 - 0.02], i % 2 ? PLATE : PLATE2);
  }
  for (const y of [yb + 0.04, yt - 0.04]) block(HX, [x0 - 0.08, y - 0.035, -0.035 + BZ], [x1 + 0.08, y + 0.035, 0.035 + BZ], FRAME); // 上下导杆
  for (const y of [yb + 0.25, yt - 0.25]) for (const z of [z0 - 0.07, z1 + 0.07]) cyl(HX, 0.018, x1 - x0 + 0.3, [(x0 + x1) / 2, y, z], MAT.steel, { axis: "x", segments: 10 }); // 夹紧螺栓
  // 一次侧（市政管网）：后墙进来 → 换热器背面。深红供、深橙回
  const P_S = "#a8322a", P_R = "#b9702c";
  //   热力入口（11-13 用户：市政的都照 15 号那样，该有的东西都带着）：一次网从室外地下管沟过来、穿后墙进 B1，
  //   供水上依次 入口关断阀 → 除污器 → 市政来水电动调节阀（客户原有），回水上 热量表（按热量 / 流量计费）→ 入口关断阀
  const XS_ = BX + 0.6, XR_ = BX + 1.05, YS_ = 1.55, YR_ = 0.55, ZO = Z0 - 0.6; // 供 / 回水管的 x、标高；ZO 室外那一头
  const IN = group(); // 热力入口这一套（阀、除污器、热量表、牌子都挂在这里，跟着热源一起显示 / 藏起）
  const ps = pipe(world, [[XS_, YS_, ZO], [XS_, YS_, z0]], R, P_S, { circuit: "city" });
  const pr = pipe(world, [[XR_, YR_, z0], [XR_, YR_, ZO]], R, P_R, { circuit: "city" });
  X.flowing("city", (r) => r.on);
  for (const [x, y] of [[XS_, YS_], [XR_, YR_]]) cyl(IN, R * 1.6, 0.3, [x, y, Z0], MAT.steel, { axis: "z", segments: 20 }); // 穿墙套管
  const inTags = [];
  const v = (at, name) => { const g = valve(at, "z", name, { indicator: false, parent: IN }); inTags.push(g.userData.tag); return g; };
  v([XS_, YS_, Z0 + 0.3], "入口关断阀（供）");
  v([XR_, YR_, Z0 + 0.3], "入口关断阀（回）");
  { // 除污器：立式罐，拦住一次网里的杂质
    const dirt = group(IN), DZ = Z0 + 0.72;
    const yb = 0.42, yt = YS_ + 0.22; // 立式直通除污器：罐体从离地 0.42 m 到管子上方，进出口在罐体上部、管子从侧面接进来（11-13 用户：要着地）
    cyl(dirt, 0.17, yt - yb, [XS_, (yt + yb) / 2, DZ], MAT.steel, { segments: 24 });
    ball(dirt, 0.17, [XS_, yt, DZ], MAT.steel); // 顶上封头
    ball(dirt, 0.17, [XS_, yb, DZ], MAT.steel); // 底下封头
    cyl(dirt, 0.03, 0.18, [XS_, 0.17, DZ], MAT.steel, { segments: 10 }); // 底部排污管
    block(dirt, [XS_ - 0.04, 0.07, DZ - 0.04], [XS_ + 0.04, 0.13, DZ + 0.04], MAT.dark); // 排污阀（定期打开放掉沉下来的泥沙）
    block(dirt, [XS_ - 0.01, 0.13, DZ - 0.07], [XS_ + 0.01, 0.15, DZ + 0.07], mat("#d8322b", { rough: 0.5 })); // 排污阀手柄
    for (const a of [0.5, 2.6, 4.7]) { // 三条支腿落地 + 地脚板
      const lx = XS_ + 0.15 * Math.cos(a), lz = DZ + 0.15 * Math.sin(a);
      cyl(dirt, 0.015, yb + 0.05, [lx, (yb + 0.05) / 2, lz], MAT.steel, { segments: 8 });
      block(dirt, [lx - 0.04, 0, lz - 0.04], [lx + 0.04, 0.012, lz + 0.04], MAT.steel);
    }
    const t = label(IN, "除污器", [XS_ - 0.35, YS_ + 0.82, DZ], "tag tag-near");
    inTags.push(t);
    focusable(dirt, { dir: [0.3, 0.3, 1], dist: 1.6, tag: t });
  }
  { // 市政来水电动调节阀（客户原有，开大 / 关小 → 市政来水流量；这一条方案不动它）
    const { g, top } = valveBody("电动阀", "z", R, false);
    g.position.set(XS_, YS_, z0 - 0.3);
    IN.add(g);
    const t = tag(g, "市政来水调节阀（客户原有）", [0.25, top + 0.42, 0], "tag tag-near");
    inTags.push(t);
    focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: t });
  }
  { // 热量表：装在回水上，按热量 / 流量计费（产品库「热量表」造型：管道沿模型局部 x，转 90° 顺着这里沿 z 走的回水管）
    const hm = group(IN), hs = (R * 1.9) / 0.058;
    hm.position.set(XR_, YR_, Z0 + 0.75);
    hm.rotation.y = Math.PI / 2;
    const m = X.product("热量表", hs);
    m.position.set(-0.01 * hs, -0.058 * hs, -0.005 * hs);
    hm.add(m);
    const t = tag(IN, "热量表 · 按热量计费", [XR_ + 0.45, YR_ - 0.25, Z0 + 0.75], "tag tag-near");
    inTags.push(t);
    focusable(hm, { dir: [0.3, 0.4, 1], dist: 1.6, tag: t });
  }
  // 室外：后墙外的地下管沟（盖板在室外地面 GRADE）
  const OUT = group();
  block(OUT, [XS_ - 0.5, GRADE - 0.02, Z0 - 1.3], [XR_ + 0.5, GRADE + 0.08, Z0 - 0.25], mat("#b8b2a6", { rough: 0.9 })); // 管沟盖板
  OUT.userData.lib = [5]; // 方案库第 2 条（方案号 5）才有：在聚焦范围外面，标成方案库的件免得被虚化
  inTags.push(label(world, "市政热网管沟（室外地下）", [(XS_ + XR_) / 2, GRADE + 0.4, Z0 - 0.8], "tag tag-dim"), tag(world, "热力入口 · 市政热网", [XS_ - 0.2, 2.45, Z0 + 0.5], "tag tag-main"));
  const tHx = tag(world, "板式换热器 · 市政热力换热（客户原有）", [BX + 0.8, yt + 0.35, BZ + 0.3], "tag tag-near");
  heatSrc("city", HX, ps, pr, tHx, IN, OUT, ...inTags,
    label(world, "市政一次网 · 供水 → 换热器", [BX + 0.1, 1.85, -2.65], "tag tag-dim"),
    label(world, "市政一次网 · 回水 → 管网", [BX + 0.6, 0.25, -2.65], "tag tag-dim"));
}
// ---------- 方案库第 3 条（供暖 › 水地源热泵）的热源：水地源热泵机组（客户原有，只标名字），放在锅炉的位置 ----------
//   柜式机组（x BX - 0.6 ～ BX + 1.25）：用户侧出水从顶上接原来锅炉出水那根管、回水从东面接锅炉循环泵过来那根管；
//   水源 / 地源侧两根管从背面出去、穿后墙去室外地埋管（绿色）。平时不显示（HEATSRC.ground）
{
  const U = group(), x0 = BX - 0.6, x1 = BX + 1.25, z0 = BZ - 0.45, z1 = BZ + 0.45, yb = 0.15, yt = 1.85;
  const CASE = mat("#e4e8ea", { rough: 0.5, metal: 0.15 }), DARK = mat("#5c6670", { rough: 0.5 }), TRIM = mat("#2f7fb0", { rough: 0.45 });
  block(U, [x0 - 0.1, 0, z0 - 0.08], [x1 + 0.1, yb, z1 + 0.08], MAT.conc); // 基础
  block(U, [x0, yb, z0], [x1, yt, z1], CASE); // 机组外壳
  block(U, [x0 - 0.006, yt - 0.08, z0 - 0.006], [x1 + 0.006, yt + 0.004, z1 + 0.006], TRIM); // 顶上一圈色带（比外壳大一点点：和外壳的面重在一起会一闪一闪，11-13 用户）
  for (let i = 0; i < 9; i++) block(U, [x0 + 0.15, yb + 0.12 + i * 0.07, z1], [x0 + 0.95, yb + 0.15 + i * 0.07, z1 + 0.012], DARK); // 正面百叶（压缩机仓）
  block(U, [x1 - 0.5, yb + 1.0, z1], [x1 - 0.12, yb + 1.45, z1 + 0.015], DARK); // 控制面板
  block(U, [x1 - 0.46, yb + 1.18, z1 + 0.015], [x1 - 0.16, yb + 1.4, z1 + 0.02], mat("#3ce9ff", { emissive: "#3ce9ff", emissiveIntensity: 0.8 }));
  // 水源 / 地源侧：背面 → 穿后墙去室外地埋管
  const G_S = "#2e9e78", G_R = "#7cc8a8";
  const gs = pipe(world, [[BX + 0.15, 1.35, z0], [BX + 0.15, 1.35, Z0]], R, G_S, { circuit: "ground" });
  const gr = pipe(world, [[BX + 0.75, 0.6, Z0], [BX + 0.75, 0.6, z0]], R, G_R, { circuit: "ground" });
  X.flowing("ground", (r) => r.on);
  // 室外地埋管（11-13 用户：地源要画出来）：后墙外一排 4 口竖井，每口一根 U 型管；地源侧两根管穿墙出来接两根集管（上供、下回），各口并联。
  //   B1 在地下（1F 楼板 y 4.25 就是室外地面）；竖井从地面打到 y -1.8（实际几十米到一百多米深，这里只画一截，示意）
  const ZH = -3.5, ZB = -3.95, XS = [BX - 0.75, BX + 0.15, BX + 1.05, BX + 1.95], YTOP = 4.25, YBOT = -1.8, r = 0.025;
  const GF = group();
  pipe(GF, [[BX + 0.15, 1.35, Z0], [BX + 0.15, 1.35, ZH], [XS[0], 1.35, ZH]], R, G_S, { circuit: "ground" });
  pipe(GF, [[BX + 0.15, 1.35, ZH], [XS[3], 1.35, ZH]], R, G_S, { circuit: "ground" });
  pipe(GF, [[BX + 0.75, 0.6, Z0], [BX + 0.75, 0.6, ZH], [XS[0], 0.6, ZH]], R, G_R, { circuit: "ground" });
  pipe(GF, [[BX + 0.75, 0.6, ZH], [XS[3], 0.6, ZH]], R, G_R, { circuit: "ground" });
  const GROUT = new THREE.MeshStandardMaterial({ color: "#9aa3a8", transparent: true, opacity: 0.35, depthWrite: false, roughness: 0.9 });
  for (const x of XS) {
    pipe(GF, [[x - 0.04, 1.35, ZH], [x - 0.04, 1.35, ZB], [x - 0.04, YBOT + 0.1, ZB], [x + 0.04, YBOT + 0.1, ZB], [x + 0.04, 0.6, ZB], [x + 0.04, 0.6, ZH]], r, G_S, { circuit: "ground" }); // U 型管：上集管下去，井底拐回来，接下集管
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, YTOP - YBOT, 16, 1, true), GROUT); // 竖井（回填料，半透明）
    hole.position.set(x, (YTOP + YBOT) / 2, ZB);
    GF.add(hole);
    block(GF, [x - 0.14, YTOP - 0.02, ZB - 0.14], [x + 0.14, YTOP + 0.03, ZB + 0.14], MAT.conc); // 地面上的井盖
  }
  const SOIL = new THREE.MeshStandardMaterial({ color: "#b89a6e", transparent: true, opacity: 0.16, depthWrite: false, roughness: 1 });
  const soil = new THREE.Mesh(new THREE.BoxGeometry(XS[3] - XS[0] + 1.0, YTOP - YBOT + 0.2, 1.2), SOIL); // 一块半透明的土，看得出管子埋在地下
  soil.position.set((XS[0] + XS[3]) / 2, (YTOP + YBOT) / 2 - 0.1, (Z0 + ZB) / 2 - 0.25);
  GF.add(soil);
  GF.userData.lib = [6]; // 方案库第 3 条（方案号 6）才有：标成方案库的件，聚焦时不被虚化
  const tField = label(world, "室外地埋管 · 竖井 U 型管（示意，实际几十米到一百多米深）", [(XS[0] + XS[3]) / 2, YTOP + 0.45, ZB], "tag tag-main");
  const tU = tag(world, "水地源热泵机组（客户原有）", [BX + 0.3, yt + 0.35, BZ + 0.3], "tag tag-near");
  heatSrc("ground", U, gs, gr, tU, GF, tField,
    label(world, "地源侧 · 去室外地埋管", [BX - 0.2, 1.65, -2.65], "tag tag-dim"),
    label(world, "地源侧 · 从地埋管回来", [BX + 0.5, 0.3, -2.65], "tag tag-dim"));
}
// 方案库才有的热源：一开始先藏起来（之后由 lib-f 的 heatTick 按方案切换）
for (const kind of ["city", "ground"]) for (const o of HEATSRC[kind]) o.isCSS2DObject ? (o.userData.hidden = true) : (o.visible = false);

const BOILER_VALVES = [];
// 锅炉这一圈：锅炉出水 → 一根直管进水箱西侧上部；水箱西侧下部 → 锅炉循环泵（垫高，进口和水箱接口一样高）→ 锅炉回水口
{
  pipe(world, [[BX + 0.5, 1.8, BZ], [BX + 0.5, B_IN[1], BZ], B_IN], R, H_S, { circuit: "boil" });
  const PY = B_OUT[1] - 0.293; // 泵座垫高
  block(world, [-2.25, 0, BZ - 0.32], [-1.0, PY, BZ + 0.32], MAT.conc);
  const BP = hwPump(-1.6, PY, BZ, "锅炉循环泵");
  pipe(world, [B_OUT, BP.inlet], R, H_R, { circuit: "boil" });
  pipe(world, [BP.outlet, [BP.outlet[0], 0.75, BP.outlet[2]], [BX + 1.2, 0.75, BP.outlet[2]]], R, H_R, { circuit: "boil" });
  X.flowing("boil", (r) => r.boilerOn);
  X.running(BP.g, (r) => r.boilerOn, { on: "#2f6fd8" });
  heatSrc("boiler", label(world, "锅炉供水 → 水箱", [-1.2, B_IN[1] + 0.3, BZ], "tag tag-dim"), BP.t);
  IDX.bp = BP.g;
  // 方案库第 2 条（市政）：这一圈是板式换热器二次侧 → 水箱，泵是二次侧循环泵
  heatSrc("city", label(world, "换热器二次侧供水 → 水箱", [-1.2, B_IN[1] + 0.3, BZ], "tag tag-dim"), label(world, "二次侧循环泵", [-1.6, PY + 1.1, BZ + 0.2], "tag tag-near"));
  heatSrc("ground", label(world, "热泵供水 → 水箱", [-1.2, B_IN[1] + 0.3, BZ], "tag tag-dim"), label(world, "用户侧循环泵", [-1.6, PY + 1.1, BZ + 0.2], "tag tag-near"));
  // 锅炉进 / 出水电动阀（技术支持意见）：平时关着，把不点火的锅炉和水箱隔开；寒潮锅炉点火时自动打开。我们控制（蓝框、蓝环）
  BOILER_VALVES.push(valve([-0.6, B_IN[1], BZ], "x", `锅炉出水电动阀 <b data-screen="bv"></b>`, { ctrl: true }));
  BOILER_VALVES.push(valve([-0.6, B_OUT[1], BZ], "x", `锅炉回水电动阀 <b data-screen="bv"></b>`, { ctrl: true }));
  for (const v of BOILER_VALVES) hideInLib(v, v.userData.ring); // 隔开热泵和锅炉用的，方案库（只有锅炉）里不要
  IDX.bv = BOILER_VALVES[0];
}
// 地暖供水：水箱 → 地暖循环泵 → 吊顶供水总管 → 管井供水立管；回水立管 → 吊顶回水总管 → 水箱正面下部
const RF_S = [7.85, Z0 + 0.12], RF_R = [7.65, -2.55]; // 地暖供、回水立管
const YB_S = 3.4, YB_R = 3.0; // B1 吊顶里供、回水总管标高
{
  const o = FPP.outlet;
  pipe(world, [o, [o[0], YB_S, o[2]], [o[0], YB_S, RF_S[1]], [RF_S[0], YB_S, RF_S[1]], [RF_S[0], F2 + 0.8, RF_S[1]]], R, F_S, { circuit: "fmain" });
  pipe(world, [[RF_R[0], F2 + 0.5, RF_R[1]], [RF_R[0], YB_R, RF_R[1]], [3.6, YB_R, RF_R[1]], [3.6, YB_R, -0.2], [3.6, F_IN[1], -0.2], [F_IN[0], F_IN[1], -0.2], F_IN], R, F_R, { circuit: "fmain" });
  X.flowing("fmain", (r) => r.on);
  label(world, "地暖供水总管", [4.6, YB_S + 0.28, RF_S[1]], "tag tag-dim");
  label(world, "地暖回水总管", [5.4, YB_R - 0.28, RF_R[1] + 0.1], "tag tag-dim");
  hideInLib(sensor("temperature", [3.0, YB_S + R, RF_S[1]], null, `地暖供水温度 <b data-screen="sup"></b>`).g); // 方案库里只出原文写的温度传感器（每一路一支）
  hideInLib(sensor("temperature", [5.0, YB_R + R, RF_R[1]], null, `地暖回水温度 <b data-screen="ret"></b>`).g);
  hideInLib(label(world, "管井 · 地暖供回水、热泵供回水立管", [7.0, 2.6, -1.6], "tag tag-dim"));
}

// ================= 楼上：每层一组分集水器 + 2 路地暖盘管 + 控制箱 =================
const ZM = Z0 + 0.12; // 分集水器贴后墙
const BRANCH = []; // 各支路电动阀
const HEAT = []; // 各房间地面暖光
const HUM = [], SW = [];
let LEAK_FX = null;
FLOORS.forEach((F, fi) => {
  const ys = F + 0.8, yr = F + 0.5, FY = F + 0.03;
  // 隔墙：房间之间（只做后半截，前面敞开看得见）、东头设备间
  for (const x of [-0.9]) block(world, [x - 0.05, F, Z0], [x + 0.05, F + 3.05, 0.2], MAT.wall);
  block(world, [6.05, F, Z0], [6.15, F + 3.05, -0.7], MAT.wall);
  label(world, "设备间", [7.3, F + 0.3, -0.4], "tag tag-dim");

  // 分集水器（2 路）：上分水器（供）、下集水器（回），白色背板
  const mf = group();
  IDX[`mf${fi}`] = mf;
  IDX[`fl${fi}`] = group(); // 这层各房间地面暖光，索引「1F / 2F」飞到整层
  block(mf, [6.35, F + 0.25, Z0], [7.55, F + 1.06, Z0 + 0.01], MAT.white);
  pipe(world, [[6.45, ys, ZM], [RF_S[0], ys, ZM]], 0.045, F_S, { circuit: `f${fi}` });
  pipe(world, [[6.45, yr, ZM], [RF_R[0], yr, ZM], [RF_R[0], yr, RF_R[1]]], 0.045, F_R, { circuit: `f${fi}` });
  cap(mf, [6.45, ys, ZM], "x", F_S, 0.045);
  cap(mf, [6.45, yr, ZM], "x", F_R, 0.045);
  tee(world, [RF_S[0], ys, ZM], F_S, RS);
  tee(world, [RF_R[0], yr, RF_R[1]], F_R, RS);
  X.flowing(`f${fi}`, (r) => r.floorOn[fi]);
  const mt = tag(world, `${fi + 1}F 分集水器 · 2 路 <b data-screen="m${fi}"></b>`, [6.6, F + 0.12, -2.2], "tag tag-near");
  focusable(mf, { dir: [0.1, 0.25, 1], dist: 2.2, tag: mt });
  // 进水总阀：手动，平时常开（检修时关）
  manualValve([7.6, ys, ZM], "x", `${fi + 1}F 进水总阀（手动）`, `f${fi}`, { pipeR: 0.045 });

  // 2 路盘管：西边的房间走靠后的车道，管子互不交叉
  ROOMS.forEach((room, i) => {
    if (room.fi !== fi) return;
    const k = ROOMS.filter((r) => r.fi === fi).indexOf(room);
    const xs = 6.75 + 0.4 * k, xr = xs - 0.12, zS = -2.76 + 0.12 * k, zR = zS + 0.06;
    const { a, b } = room;
    const span = b - a - 0.3, n = 2 * Math.round(span / 0.6), sp = span / (n - 1);
    const pts = [[xs, ys, ZM], [xs, ys, zS], [xs, FY, zS], [b - 0.15, FY, zS]];
    for (let j = 0; j < n; j++) {
      const x = b - 0.15 - sp * j, z = j % 2 ? -2.2 : 2.5;
      pts.push([x, FY, z]);
      if (j < n - 1) pts.push([x - sp, FY, z]);
    }
    libHero(pipe(world, pts, 0.015, F_S, { circuit: `z${i}` })); // 方案库里盘管不虚化：关了哪一路一眼看得出（变灰）
    libHero(pipe(world, [[a + 0.15, FY, -2.2], [a + 0.15, FY, zR], [xr, FY, zR], [xr, yr, zR], [xr, yr, ZM]], 0.015, F_R, { circuit: `z${i}` }));
    ROUTES[i] = { i, name: room.name, fi, F, xs, xr, zS, zR }; // 方案库：这一路的位置（回水立管 x = xr、z = zR，从地面上到 F + 0.5）
    X.flowing(`z${i}`, (r) => r.open[i]);
    // 支路小电动阀：装在这一路供水下行管上（执行器朝前），常闭型，FQ23S 控制；信号 / 电源线进控制箱
    const bv = valve([xs, F + 0.3, zS], "y", `${room.name}支路电动阀 <b data-screen="a${i}"></b>`, { pipeR: 0.03, scale: 0.6, ctrl: true });
    BRANCH.push({ i, v: bv });
    hideInLib(bv, bv.userData.ring, wire([[xs, F + 0.3, zS + 0.1], [xs, F + 0.3, -2.4], [xs, F + 1.12, -2.4], [xs, F + 1.12, -2.9], [xs, F + 1.2, -2.9]])); // 场景库里的支路阀（FQ23S 控制），方案库里换成原文的电动阀
    // 地面暖光：房间越暖越橙
    const hm = new THREE.MeshBasicMaterial({ color: "#ff8a3a", transparent: true, opacity: 0, depthWrite: false });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(b - a - 0.12, Z1 - Z0 - 0.1), hm);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set((a + b) / 2, F + 0.004, 0);
    libHero(plane);
    IDX[`fl${fi}`].add(plane);
    HEAT.push({ i, m: hm, o: 0 });
    // 房间温度：4G 温湿度贴后墙
    const cx = (a + b) / 2;
    const th = piece("4G温湿度");
    th.position.set(cx, F + 1.4, Z0 + 0.005);
    th.add(X.product("4G温湿度", 2.2));
    const tt = tag(th, `${room.name} · 4G 温湿度 <b data-screen="t${i}"></b>`, [0, 0.27, 0.05]);
    focusable(th, { dir: [0, 0.1, 1], dist: 1.2, tag: tt });
    // 方案 3：人在传感器（吸顶）+ 信号线到控制箱；有人时屋里站个人
    const ps = group();
    ps.position.set(cx, F + 3.05, 0.4);
    cyl(ps, 0.07, 0.03, [0, -0.015, 0], MAT.white, { segments: 24 });
    ball(ps, 0.03, [0, -0.03, 0], MAT.dark);
    const pt = tag(ps, `人在传感器 <b data-screen="p${i}"></b>`, [0, -0.2, 0], "tag tag-near");
    focusable(ps, { dir: [0.2, -0.4, 1], dist: 1.2, tag: pt });
    showIf(ps, (st) => st.mode === M_AWAY);
    const pw = group();
    wire([[cx, F + 3.02, 0.4], [cx, F + 2.98, 0.4], [cx, F + 2.98, -2.9], [6.75, F + 2.98, -2.9], [6.75, F + 2.0, -2.9]], pw); // 只在方案 3 出现，方案库里自然不出
    showIf(pw, (st) => st.mode === M_AWAY, { scale: false });
    const man = group();
    man.position.set(cx + 1.6, F, 0.9);
    cyl(man, 0.13, 0.75, [0, 0.375, 0], mat("#3d4a5c", { rough: 0.8 }), { segments: 14 });
    cyl(man, 0.17, 0.6, [0, 1.05, 0], mat("#5f8fc9", { rough: 0.8 }), { segments: 14 });
    ball(man, 0.12, [0, 1.5, 0], mat("#e8c4a0", { rough: 0.7 }));
    showIf(man, (st) => st.mode === M_AWAY && st.people[i]);
  });

  // 控制箱（挂后墙，设备间，600×800）：上排 2 个 FQ23S（一路一个，方案 1、3）、4G 空开（方案 2，做控制箱总电源）；
  // 下排漏保空开、滤波器、24V 电源、X1 端子排（柜内布置 HW-2，同 14 / 15）
  const CAB = cabinet({ at: [6.95, F + 1.2, Z0 + 0.11], w: 0.6, h: 0.8, d: 0.2, plate: ["地暖", "控制箱"], name: `${fi + 1}F 地暖控制箱`, interior: "HW-2", fly: true });
  IDX[`cab${fi}`] = CAB;
  hideInLib(CAB.g); // 场景库的地暖控制箱（FQ23S、4G 空开），方案库里不要
  const fqs = ROOMS.filter((r) => r.fi === fi).map((room) => borrowed(CAB, "FQ23S", FQ23S_MODEL, { scale: 1.3, text: `FQ23S <b data-screen="q${ROOMS.indexOf(room)}"></b>`, labelAt: [0, 0.2, 0.15] }));
  const sw = put(CAB, "4G开关", { scale: 1.3, text: `4G 空开 <b data-screen="s${fi}"></b>`, labelAt: [0, 0.2, 0.15] });
  SW.push(sw.userData.label);
  cabRow(CAB, 170, [...fqs, sw]);

  // 方案 2：分集水器旁的 4G 温湿度（测湿度看漏没漏水）
  const hs = piece("4G温湿度");
  IDX[`hs${fi}`] = hs;
  hs.userData.only = [M_LEAK];
  hs.position.set(6.32, F + 0.35, Z0 + 0.005);
  hs.add(X.product("4G温湿度", 2.0));
  const ht = tag(hs, `4G 温湿度 · 漏水监测 <b data-screen="h${fi}"></b>`, [0, 0.25, 0.05]);
  focusable(hs, { dir: [0.1, 0.2, 1], dist: 1.2, tag: ht });
  HUM.push(ht);

  // 漏水效果（只做 2F）：分集水器往下滴水，地上一摊水
  if (fi === 1) {
    const water = new THREE.MeshStandardMaterial({ color: "#58b7e6", transparent: true, opacity: 0.6, roughness: 0.1, depthWrite: false });
    const puddle = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.006, 40), water);
    puddle.position.set(6.95, F + 0.008, -2.35);
    world.add(puddle);
    const drops = [0, 1, 2].map((j) => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), water);
      d.position.set(6.85 + j * 0.1, yr, ZM + 0.05);
      world.add(d);
      return d;
    });
    LEAK_FX = { puddle, drops, top: yr - 0.05, bot: F + 0.02 };
  }
});

// 热泵立管穿过 1F、2F 设备间（方案库里没有热泵）
hideInLib(label(world, "热泵供 / 回水立管", [6.35, F1 + 2.2, -2.3], "tag tag-dim"));

// ---------- 家具（示意，看得出是什么房间） ----------
const wood = MAT.wood, fabric = MAT.fabric, white = MAT.white;
function bed(x, z, y) {
  block(world, [x - 0.8, y, z - 1.0], [x + 0.8, y + 0.32, z + 1.0], wood);
  block(world, [x - 0.76, y + 0.32, z - 0.96], [x + 0.76, y + 0.48, z + 0.96], white);
  block(world, [x - 0.8, y, z - 1.08], [x + 0.8, y + 0.9, z - 1.0], wood);
  block(world, [x - 0.6, y + 0.48, z - 0.9], [x + 0.6, y + 0.58, z - 0.6], white);
}
function sofa(x, z, y) {
  block(world, [x - 1.1, y, z - 0.4], [x + 1.1, y + 0.42, z + 0.4], fabric);
  block(world, [x - 1.1, y + 0.42, z + 0.25], [x + 1.1, y + 0.85, z + 0.4], fabric);
  block(world, [x - 0.5, y, z - 1.3], [x + 0.5, y + 0.38, z - 0.8], wood);
}
function table(x, z, y) {
  block(world, [x - 0.8, y + 0.72, z - 0.5], [x + 0.8, y + 0.76, z + 0.5], wood);
  block(world, [x - 0.08, y, z - 0.08], [x + 0.08, y + 0.72, z + 0.08], wood);
  for (const [dx, dz] of [[-0.45, -0.8], [0.45, -0.8], [-0.45, 0.8], [0.45, 0.8]]) block(world, [x + dx - 0.2, y, z + dz - 0.2], [x + dx + 0.2, y + 0.45, z + dz + 0.2], fabric);
}
sofa(-4.5, 1.6, F1);
table(2.6, 0.6, F1);
bed(-4.5, 0.4, F2);
bed(2.6, 0.4, F2);

// ---------- 动画 ----------
for (const s of SHOWS) {
  s.tags = [];
  s.g.traverse((o) => o.isCSS2DObject && s.tags.push(o));
}
onFrame((dt0, r, st) => {
  const dt = Math.max(dt0, 0); // 第一帧的时间差可能是负的，缓动会越算越大
  for (const w of DROP_WALLS) {
    const goal = w.facing(X.camera.position) ? w.low : w.top;
    if (Math.abs(w.h - goal) > 0.002) (w.h = ease(w.h, goal, dt, 0.25)), layoutDropWall(w);
  }
  // 漏水过程：漏得越来越多，湿度超过报警线就远程断电（进水阀关）；修好 / 换方案就复原
  const leaking = st.mode === M_LEAK && st.leak;
  if (leaking) {
    LEAK.k = Math.min(1, LEAK.k + dt / 4);
    if (LEAK.k > 0.5) LEAK.trip = true;
  } else {
    LEAK.k = Math.max(0, LEAK.k - dt / 1.2);
    LEAK.trip = false;
  }
  if (LEAK_FX) {
    const { puddle, drops, top, bot } = LEAK_FX;
    puddle.visible = LEAK.k > 0.01;
    puddle.scale.set(0.15 + 0.85 * LEAK.k, 1, 0.15 + 0.85 * LEAK.k);
    const t = performance.now() / 1000;
    drops.forEach((d, j) => {
      const p = (t * 1.4 + j / 3) % 1;
      d.visible = leaking && !LEAK.trip;
      d.position.y = top - (top - bot) * p * p;
    });
  }
  HUM.forEach((t, fi) => t.element.classList.toggle("tag-alarm", fi === 1 && LEAK.k > 0.45));
  SW.forEach((t, fi) => t.element.classList.toggle("tag-alarm", !r.floorOk[fi]));
  for (const { i, v } of BRANCH) setValve(v, r.ev[i]);
  for (const v of BOILER_VALVES) setValve(v, r.boilerOn);
  for (const m of MANUAL) {
    setValve(m.g, st.mv[m.key]);
    m.t.element.classList.toggle("tag-alarm", !st.mv[m.key]);
  }
  const pulse = 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(performance.now() / 260));
  for (const m of RINGS) m.opacity = pulse;
  // 执行器灯、地面暖光
  for (const h of HEAT) {
    h.o = ease(h.o, Math.max(0, (r.temps[h.i] - 14.5) / 6) * 0.3, dt, 0.5);
    h.m.opacity = h.o;
  }
  // 热泵风扇、锅炉火
  HP.rotors.forEach((rt) => (rt.rotation.y += (r.on && r.hpOk ? 9 : 0) * dt));
  const fire = r.boilerOn ? 1 + 0.08 * Math.sin(performance.now() / 90) : 0;
  for (const m of BOILER_GLOW) m.emissiveIntensity = 0.22 * fire;
  FLAME.emissiveIntensity = 2.2 * fire;
  BOILER_LIGHT.intensity = 4 * fire;
  layoutRows(st.mode);
  for (const s of SHOWS) {
    s.k = ease(s.k, s.show(st) ? 1 : 0, dt, 0.22);
    if (s.scale) s.g.scale.setScalar(Math.max(s.k, 0.001));
    s.g.visible = s.k > 0.02;
    for (const t of s.tags) t.userData.hidden = s.k < 0.6;
  }
});
// ---------- 右侧设备索引：一行一个重要设备 / 设备组，点一下镜头飞过去（控制箱会开门）；only = 只在这些方案出现 ----------
{
  // 点索引：镜头一律从正面（+z，略高）看过去，离远一点，整台设备和周围都看得到
  const FRONT = [0, 0.3, 1];
  const W01P_DIR = [0.25, 0.45, 1]; // 电控箱上的 W01P + 30W开关电源：从斜上方拉近看（W01P 比 W03G 窄，正前方 3.5 m 看不清，11-16；同 14）
  const fly = (root, dir, dist, lift = 0) => X.focusOn({ root, dir: new THREE.Vector3(...dir).normalize(), dist, lift });
  const openCab = (cab) => { const e = cab.g.userData.focus; if (cab.open) e.action(); e.action(); };
  const MV = (key) => MANUAL.find((m) => m.key === key).g;
  const LIST = [
    ["热源"],
    ["空气源热泵", () => fly(HP.g, FRONT, 10)],
    ["W01P · 热泵上", () => fly(IDX.w0, W01P_DIR, 1.1), { ours: true, only: [M_AWAY] }],
    ["热泵手动总阀", () => fly(MV("hs"), FRONT, 5)],
    ["缓冲水箱", () => fly(TANK, FRONT, 7)],
    ["燃气锅炉", () => fly(BOILER, FRONT, 8)],
    ["锅炉循环泵", () => fly(IDX.bp, FRONT, 5)],
    ["锅炉进出水电动阀", () => fly(IDX.bv, FRONT, 4), { ours: true }],
    ["W01P · 锅炉上", () => fly(IDX.w1, W01P_DIR, 1.1), { ours: true, only: [M_AWAY] }],
    ["循环泵", () => fly(FPP.g, FRONT, 9)],
    ...[0, 1].flatMap((fi) => [
      [`${fi + 1}F`],
      [ROOMS.filter((r) => r.fi === fi).map((r) => r.name).join(" / "), () => fly(IDX[`fl${fi}`], [0, 0.45, 1], 18)],
      ["分集水器", () => fly(IDX[`mf${fi}`], FRONT, 4.5)],
      ["地暖控制箱", () => openCab(IDX[`cab${fi}`]), { ours: true }],
      ...(fi === 1 ? [["漏水监测 · 4G 温湿度", () => fly(IDX.hs1, FRONT, 3.5), { ours: true, only: [M_LEAK] }]] : []),
    ]),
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

// ---------- 方案库：楼体、设备都摆好以后再建（plans/f1.js 要用每一路的位置），界面是 plan-library.js ----------
const A_LIB = buildLibF(X, { world, FLOORS, Z0, ROUTES, LIBFLOW, HEATSRC, BOILER_AT: [BX, 0, BZ], valveBody: (kind, axis, pipeR, indicator, size) => valveBody(kind, axis, pipeR, indicator, size), setValve });
{
  // 方案库里 B1 的楼层牌：按这条方案的热源换文字
  const B1_TEXT = { boiler: "B1 · 设备间 · 燃气锅炉 + 缓冲水箱", city: "B1 · 设备间 · 市政热力进户 + 板式换热器 + 缓冲水箱", ground: "B1 · 设备间 · 水地源热泵机组 + 缓冲水箱" };
  const t = tag(world, B1_TEXT.boiler, [X0 - 0.2, 0.35, Z1 + 0.1], "tag tag-floor");
  t.userData.hidden = true;
  onFrame(() => {
    if (t.userData.hidden !== !LIB.open) t.userData.hidden = !LIB.open;
    const txt = B1_TEXT[LIB.plan?.heat] ?? B1_TEXT.boiler;
    if (LIB.open && t.element.textContent !== txt) t.element.textContent = txt;
  });
}
const LIBUI = mountLibrary(X, { A: A_LIB, retro: RETRO, title: "地暖系统" });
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
