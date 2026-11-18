// 场景 15：供暖场景（文件夹沿用 plate-hx；技术支持第二轮意见改）。没有生活热水、没有地暖（地暖是 16 号）。
//   主楼两层办公楼：1F 大堂风柜、2F 办公风机盘管（空调供暖，热水加热空气、吹热风，45～50 ℃ 就够）；屋面一台空气源热泵常开辅助
//     （没有水箱、没有二次泵：楼里的循环泵把一部分回水送上屋面，热泵加热后下到 B1，和主热源的热水在供水总管汇合再上楼）。
//   旁边一栋两层暖气片楼：暖气片要 60 ℃ 左右，普通空气源热泵到不了，屋顶一台高温型空气源热泵单独供它（和主楼 B1 不连）。
//   B1 机房只有一路二次侧，一用一备两台循环泵（面对面摆，同 14），定压膨胀罐。
// 四个方案 = 四种主热源 + 屋面空气源热泵（同一栋楼，切方案只换 B1 机房里的东西）：
//   锅炉直供：一台锅炉，锅炉水直接进楼（没有板换、没有混水阀）。
//   锅炉 + 板换：一台锅炉 → 一台板式换热器；板换一次侧一个电动调节阀（FQ23S 控制）。
//   市政热网 + 板换：没有锅炉，市政一次网从西墙进来（关断阀、除污器、热量表计费），入口电动流量调节阀（FQ23S 控制）；板换一次侧阀全开。
//   地源热泵：B1 一台地源热泵主机（负载侧直接进楼，同锅炉直供），地源侧经地源侧循环泵接楼外的竖直地埋管。
// 矩阵里原来的两个方案（天气补偿；二次侧供水温度自动控制）在每个方案里都体现：
//   W01P 按室外温度算供水目标（寒潮 50 ℃ / 回暖 45 ℃；面板「天气补偿」可关，关了固定 48 ℃）；室外温度三种来源：云端天气预报 / 4G 温湿度 / 普通温湿度传感器 + FQ31；
//   锅炉直供、地源热泵：W01P 直接让主机按目标出水（没有阀可调，不放 FQ23S）；锅炉 + 板换：FQ23S 调板换一次侧阀；市政：FQ23S 调入口流量调节阀。
//   （11-16 用户：W03G 换成 W01P；照 11-12 定的规矩，每个 W01P 配一个 30W开关电源给它供 24V，摆法和接线见 w01p-power.js）
//   我们控制的阀门：标签蓝框（tag-ctrl），远了缩成蓝色圆点；阀门外圈一个闪动的蓝环（ctrlRing）。
// 楼体、管线、阀门、传感器、控制柜照 01 / 14 号的做法；传感器、阀门、热量表 11-05 起用产品库模型（温度传感器、压力传感器、电动阀、手阀、热量表）。
// 教学示意参数：室外 −10 ℃ 为满负荷（1F 风柜 50 kW、2F 风盘 40 kW，暖气片楼 30 kW），2 ℃ 时按 (18 − 室外) / 28 折算；屋面空气源热泵分担 30%；
// 锅炉 + 板换：锅炉 85 ℃ 出水；市政一次网 110 ℃（寒潮）/ 90 ℃；地源热泵 COP 4.5；高温型空气源热泵出水 60 ℃。
import { createExhibit, modesOf, ease, clamp, THREE } from "./kit/exhibit-kit.js";
import { M as MAT, CABLE, building, ahu, duct, ceilingFcu, officeDesk, airCooledModule, pump, tee, pipe, block, cyl, box, ball, mat, label } from "./kit/equipment.js";
import { buildLibF, LIB, LIB_MODES } from "./lib-f.js";
import { mountLibrary } from "./plan-library.js";
import { onFace, cabWires, settled } from "./w01p-power.js";
import feiyiLogo from "../../src/assets/feiyi-logo.svg?inline"; // 加载遮罩上的飞奕标识（同 01）

// ---------- 方案库（2026-11-12 照 01 / 16 加的）：网址带 lib=N 时直接打开本场景方案库第 N 条（plan-library.js、lib-f.js、plans/）；不带 lib 就是原来的场景 ----------
// 先盖一层加载遮罩（飞奕标识 + 进度条，同 01），模型加载完再把镜头直接摆到位、淡出遮罩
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
// 进方案库时藏起来的场景件（RETRO：场景库里我们加装的控制柜、传感器、控制线、蓝环）；LIBFLOW：方案库每帧写（flow 水流快慢、boilerOff 锅炉停火）
const RETRO = [];
const hideLib = (o) => (RETRO.push(o?.g ?? o), o);
const LIBFLOW = { flow: 1, boilerOff: false };
// 方案库这一条的热源（plans/*.js 的 plan.heat）：boiler 用场景「锅炉直供」那一套，city 用「市政热网 + 板换」，ground 用「地源热泵」
const libHeat = () => (LIB.open ? LIB.plan?.heat ?? null : null);

// ---------- 方案、颜色 ----------
// 方案清单从矩阵读（2026-11-05 主理人同意，矩阵 data/scenarios.json 已按我们的方案改，场景名改成「供暖场景」）。
// 设备以场景为准，卖给谁以用户给的新矩阵为准：节能分包 / 渠道商 / 工程人员；FQ31 只在「普通传感器 + FQ31」来源时出现；锅炉直供没有阀可调，不放 FQ23S
const MODES = [...modesOf("供暖场景"), ...LIB_MODES]; // 方案库的方案不出按钮（hidden），方案号接在后面（6～16）
const M_DIRECT = 1, M_BOILER = 2, M_CITY = 3, M_GEO = 4, M_RAD = 5;
const MAIN_MODES = [M_DIRECT, M_BOILER, M_CITY, M_GEO]; // 主楼的四个方案；方案 5 只显示暖气片楼 // 方案号：以后再调顺序只改上面一行和这里
const SRC = ["云端天气预报", "4G 温湿度", "普通温湿度传感器 + FQ31"];
const P_S = "#a8201a", P_R = "#8a5a3c"; // 一次侧（锅炉 / 市政来的水）供、回
const H_S = "#e0483a", H_R = "#ef8a26"; // 楼里供暖供、回
const GAS = "#e3b723";
const GEO = "#3fa58f"; // 地源侧（地埋管）
const fmt = (v, d = 0) => v.toFixed(d);

// 方案库里按这一条的热源当成场景的哪个方案来算读数（天气补偿开着、寒潮）
const HEAT_MODE = { boiler: 1, city: 3, ground: 4 };
function solve(st0) {
  const st = MODES[st0.mode - 1]?.lib ? { ...st0, mode: HEAT_MODE[libHeat()] ?? 1, wc: true, cold: true } : st0;
  const out = st.cold ? -10 : 2;
  const f = (18 - out) / 28; // 负荷比例
  const weather = st.wc;
  const hs = weather ? (st.cold ? 50 : 45) : 48; // 供水目标（风柜、风盘 45～50 ℃ 就够）：天气补偿开着随室外变，关了固定 48 ℃
  const hr = hs - 8 * f;
  const q = 130 * f;
  const geo = st.mode === M_GEO, direct = st.mode === M_DIRECT || geo, city = st.mode === M_CITY;
  const ps = direct ? hs : city ? (st.cold ? 110 : 90) : 85;
  const pr = direct ? hr : city ? (st.cold ? 50 : 45) : st.cold ? 60 : 68;
  const v1 = clamp(10 + 55 * f + (hs - 50) * 1.5, 0, 100); // 调节阀开度（示意）：负荷越大、目标越高开得越大
  // 室温：天气补偿开着都保持 20 ℃；关了（固定 55 ℃）寒潮时供水不够热偏冷，回暖时偏热、浪费
  const room = weather ? 20 : st.cold ? 18.5 : 23;
  const flow = (q * 0.86) / Math.max(ps - pr, 1); // m³/h
  return {
    flowSpeed: 0.8 * LIBFLOW.flow, // 方案库看水泵降频时水流慢一点
    screens: {
      b1: ["锅炉房（锅炉直供）", "锅炉房 + 换热站", "换热站（市政热网）", "地源热泵机房", ""][st.mode - 1],
      out: `${out} ℃`,
      boiler: direct ? `按目标出水 ${fmt(ps)} ℃ · 直接进楼` : `出水 ${fmt(ps)} ℃`,
      geo: `按目标出水 ${fmt(hs)} ℃ · 制热 ${fmt(q * 0.7)} kW · COP 4.5`,
      gv: "开 · 主机运行",
      geoS: `地源侧 ${st.cold ? "10 → 6" : "12 → 8"} ℃`,
      ash: `常开辅助 · 出水 ${fmt(hs)} ℃ · 制热 ${fmt(q * 0.3)} kW`,
      htp: `出水 60 ℃ · 制热 ${fmt(30 * f * 0.5)} kW`,
      rb: `运行 · 出水 60 ℃ · 制热 ${fmt(30 * f * 0.5)} kW`,
      hx1: `${fmt(hs)} / ${fmt(hr)} ℃`,
      v1: city ? "全开（流量由入口阀控制）" : `开度 ${fmt(v1)}%`,
      ps: `${fmt(ps)} ℃`,
      pr: `${fmt(pr)} ℃`,
      hs: `${fmt(hs)} ℃`,
      hr: `${fmt(hr)} ℃`,
      meter: `${fmt(q)} kW · ${fmt(flow, 1)} m³/h`,
      pres: city ? (st.cold ? "1.05 MPa" : "0.95 MPa") : "0.35 MPa",
      w01p: weather ? `室外 ${out} ℃ → 目标 ${fmt(hs)} ℃` : `天气补偿关 · 固定 ${fmt(hs)} ℃`,
      fq23: city ? `调市政来水阀 → ${fmt(hs)} ℃` : `调一次侧阀 → ${fmt(hs)} ℃`,
      vc: `开度 ${fmt(clamp(15 + 60 * f + (hs - 50) * 1.5, 0, 100))}% · ${fmt(flow, 1)} m³/h`,
      src: SRC[st.src],
      t1: `${fmt(room, 1)} ℃`, t2: `${fmt(room, 1)} ℃`, t3: "20.0 ℃",
    },
  };
}

const X = createExhibit({
  modes: MODES,
  state: { cold: true, wc: true, src: 1 },
  view: { pos: [32, 17, 46], target: [4, 5.6, 0] },
  inputs: [
    { type: "button", key: "cold", label: "室外天气", on: "寒潮 −10 ℃（点击回暖）", off: "回暖 2 ℃（点击降温）" },
    { type: "button", key: "wc", only: MAIN_MODES, label: "天气补偿", on: "开 · 供水温度跟着室外变（点击关）", off: "关 · 供水固定 48 ℃（点击开）" },
    { type: "choice", key: "src", label: "室外温度来源", options: SRC, only: MAIN_MODES },
  ],
  legend: [["一次侧供水", P_S], ["一次侧回水", P_R], ["供暖供水", H_S], ["供暖回水", H_R], ["地源侧", GEO], "通讯线"],
  solve,
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;
const IDX = {}; // 右侧设备索引要飞到的东西（见文件末尾）
// 「室外温度来源」只在天气补偿开着时显示（框架的 only 只认方案号，这里自己藏）
const srcRow = () => document.querySelector("[data-choice=src]")?.closest(".rooms");

// ---------- 楼体：两层办公楼 + B1 机房（标高同 01）；东边另一栋两层暖气片楼（见后面） ----------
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
label(world, "供暖场景 · 办公楼", [0, ROOF + 4.2, 1.5], "tag tag-main");
[[`B1 · <b data-screen="b1"></b>`, 0], [`1F · 大堂 · 风柜 <b data-screen="t1"></b>`, F1], [`2F · 办公 · 风机盘管 <b data-screen="t2"></b>`, F2], ["屋面 · 空气源热泵", ROOF]].forEach(([t, y]) => tag(world, t, [X0 - 0.2, y + 0.35, Z1 + 0.1], "tag tag-floor"));

// 会自动落下的墙（同 01 / 14）：墙面朝向镜头时落到 low，背对时升回整面墙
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

// ---------- 通用小件（同 14） ----------
const R = 0.08, RH = 0.065, RB = 0.04; // B1 主管、泵支管、各层支管半径
const dedupe = (pts) => pts.filter((p, i) => !i || p.some((v, k) => Math.abs(v - pts[i - 1][k]) > 1e-3));
const wire = (pts, parent = world) => pipe(parent, dedupe(pts), 0.01, CABLE);
const cap = (parent, at, axis, color, r = R) => cyl(parent, r * 1.2, 0.04, at, mat(color, { rough: 0.4 }), { axis, segments: 20 }); // 管端封堵
const Q = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
// 传感器：温度、压力用产品库的「温度传感器」「压力传感器」造型（11-05 主理人换的模型，同 14）。
// at 为管顶安装点：rot 为空时立在管顶、探头往下插进管里 dip 毫米。返回 { g, exit }，exit 为信号线出线口的世界坐标（温度传感器接线盒侧面的电缆头、压力传感器插头侧面）；温度传感器是插入式，探头往下插进管里 dip 毫米
// 温度传感器 11-06 换成带接线盒的插入式模型（高 260 mm）：探杆 0～90 mm、接头 90～110 mm、往上是接线盒，电缆头朝 -x 伸出（高约 195 mm）；探杆偏离模型中心 ox = 13 mm，挪回管子中心。tagY：标签高度（米）
const SENSOR = { temperature: { id: "温度传感器", s: 1.3, exit: [-88, 195, 0], dip: 60, ox: 13, tagY: 0.45 }, pressure: { id: "压力传感器", s: 2.3, exit: [32, 186, 0], dip: 0 } };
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
// 阀门：电动阀 / 调节阀用产品库的「电动阀」，手动关断阀用「手阀」（11-05 主理人换的模型，同 14）。
// axis 为管道走向；两个模型的管道都沿局部 x，按管径缩放（法兰半径约为管半径的 1.9 倍，同原来画的阀门），管道中心对到 at。
// 电动阀执行器顶上加一个开关指示（绿灯亮 = 开），setValve 按状态亮灭；stem：竖管上的阀，执行器 / 手轮朝哪边（默认 +z）
const VALVE = { 电动阀: { r: 146, cy: 146, cz: 4, top: 610 }, 手阀: { r: 139, cy: 144, cz: 6, top: 539 } }; // 模型毫米：法兰半径、管道中心、总高
function valve(at, axis, name, { pipeR = R, indicator = true, parent = world, cls = "tag tag-near", ctrl = false, stem } = {}) {
  const kind = indicator ? "电动阀" : "手阀";
  const v = VALVE[kind], s = (pipeR * 1.9) / (v.r * 0.001);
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
  g.position.set(...at);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const [ax, ay] = { x: [V(1, 0, 0), V(0, 1, 0)], z: [V(0, 0, 1), V(0, 1, 0)], y: [V(0, 1, 0), stem ? V(...stem) : V(0, 0, 1)] }[axis];
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, ay, ax.clone().cross(ay)));
  parent.add(g);
  const tagObj = tag(g, name, axis === "y" ? [0.35, 0, 0] : [0, top + 0.15, 0], ctrl ? "tag tag-near tag-ctrl" : cls);
  focusable(g, { dir: [0.3, 0.3, 1], dist: 1.6, tag: tagObj });
  g.userData.tag = tagObj;
  if (ctrl) g.userData.ring = ctrlRing(parent, at, axis, pipeR);
  return g;
}
// 我们控制的阀门：外圈一个闪动的蓝环，远看也找得到
const RINGS = [];
function ctrlRing(parent, at, axis, pipeR) {
  const m = new THREE.MeshBasicMaterial({ color: "#2f7fe0", transparent: true, opacity: 0.8, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(pipeR * 3.2, 0.018, 8, 40), m);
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
const PL = 1.2;
// flip：掉头摆（进口朝 −x）；一对泵进口面对面，中间一根直管、正中间三通进水（同 14）
function hwPump(parent, x, y, z, name, dim = false, flip = false) {
  block(parent, [x - (flip ? 0.7 : 0.75), y, z - 0.35], [x + (flip ? 0.75 : 0.7), y + 0.12, z + 0.35], MAT.conc);
  const p = pump(parent, [x, y, z], { length: PL, plinth: false, rotY: flip ? -Math.PI / 2 : Math.PI / 2 });
  if (flip) {
    const k = PL / 1.5;
    p.inlet = [x - 0.75 * k, y + 0.44 * k, z];
    p.outlet = [x - 0.19 * k, y + 0.7 * k, z + 0.048 * k];
  }
  const t = label(parent, name, [x, y + 1.25, z + 0.2], dim ? "tag tag-dim" : "tag tag-near");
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
// 一对面对面的泵（a 正着、b 掉头）：两进口之间一根直管、正中间三通进水；两出口上到 dy 连成一根、正中间三通出水（同 14）
function pumpPair(a, b, dy, color, ca, cb) {
  const xi = (a.inlet[0] + b.inlet[0]) / 2, xo = (a.outlet[0] + b.outlet[0]) / 2, z = a.z;
  pipe(world, [a.inlet, [xi, a.inlet[1], z]], RH, color, { circuit: ca });
  pipe(world, [b.inlet, [xi, b.inlet[1], z]], RH, color, { circuit: cb });
  pipe(world, [a.outlet, [a.outlet[0], dy, a.outlet[2]], [xo, dy, a.outlet[2]]], RH, color, { circuit: ca });
  pipe(world, [b.outlet, [b.outlet[0], dy, b.outlet[2]], [xo, dy, a.outlet[2]]], RH, color, { circuit: cb });
  tee(world, [xi, a.inlet[1], z], color, R);
  tee(world, [xo, dy, a.outlet[2]], color, R);
  return [[xi, a.inlet[1], z], [xo, dy, a.outlet[2]]];
}
// FQ23S 还不在产品库里：件名用矩阵写法（方案切换照常装卸），造型先借同系列的 FQ23（同 14）；W03G 11-05 已进产品库，用真模型；
// 11-16 用户：W03G 换成 W01P（产品库有 W01P，模型借 W01G），每个 W01P 配一个 30W开关电源
const W01P_MODEL = "W01P", FQ23S_MODEL = "FQ23";
const borrowed = (cab, name, model, at, opts) => { const g = din(cab, name, at, { id: model, ...opts }); g.userData.pname = name; return g; };
const put = (cab, name, opts) => { const g = din(cab, name, [0, 0], opts); g.userData.pname = name; return g; };
// 柜内产品按行排、整行左右居中（同 14）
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
    let prevUp = false;
    const placed = []; // 这一行已经摆好的标签（柜内坐标）：{ up, x, y }
    for (const [i, it] of list.entries()) {
      it.g.position.x = x + it.w / 2 - it.cx;
      it.g.userData.home = railY - it.cy;
      const lb = it.g.userData.label; // 同一行相邻两件的标签一上一下，免得叠在一起
      if (lb) {
        // userData.labelUp：标签固定在上 / 下（11-16：W01P 在上、30W开关电源在下，红黑线在两件上面）；没给就和前一件反着来
        const up = it.g.userData.labelUp ?? (i ? !prevUp : true);
        const cx = it.g.position.x + it.cx;
        let y = it.g.userData.home + (up ? it.top + 0.06 : it.bot - 0.05);
        // 同一边、隔得近（< 0.3 m）的前一个标签再往外错开 0.05 m（W01P、30W 都窄，挨得很近）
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

// ---------- 分场景切换：机房里的设备成组缩没 / 弹出 ----------
// morph(支点, 何时显示) 返回一个组，往里面按世界坐标加东西；缩放围绕支点
const MORPHS = [];
function morph(pivot, show) {
  const outer = new THREE.Group();
  outer.position.set(...pivot);
  world.add(outer);
  const inner = new THREE.Group();
  inner.position.set(-pivot[0], -pivot[1], -pivot[2]);
  outer.add(inner);
  MORPHS.push({ outer, show, k: show(X.state) ? 1 : 0, tags: null });
  return inner;
}
// 方案库里按这一条的热源（libHeat）显示：锅炉 → 锅炉直供那一套，市政 → 市政热网 + 板换，水地源 → 地源热泵
const showBoiler = (st) => st.mode === M_DIRECT || st.mode === M_BOILER || libHeat() === "boiler";
const showCity = (st) => st.mode === M_CITY || libHeat() === "city";
const showHx = (st) => st.mode === M_BOILER || st.mode === M_CITY || libHeat() === "city";
const showDirect = (st) => st.mode === M_DIRECT || st.mode === M_GEO || libHeat() === "boiler" || libHeat() === "ground";
const showGeo = (st) => st.mode === M_GEO || libHeat() === "ground";

// ================= B1 机房 =================
// 布局（从前往后看）：西头热源（锅炉 / 市政热力入口）、中间一台板换（直供时换成直通管）、东边一对循环泵、东北角管井。
// 管道分走道（z 方向不同的「车道」），竖管和横管不打架：
const HZF = -0.85; // 板换固定压紧板前面（接口面）
const ZA = -0.6, ZB = -0.35, ZC = -0.1, ZD = 0.25; // 一次供、一次回、二次供、二次回（泵出口 → 板换）
const YPS = 3.1, YPR = 2.8, YHS = 3.5, YHD = 1.2, YHR = 2.6;
const UX = -1.5; // 板换中心 x
const XSRC = -3.6; // 一次侧总管西端（锅炉 / 市政管接到这里）
const PORT = (side, top) => [UX + (side < 0 ? -0.18 : 0.18), top ? 1.45 : 0.45, HZF]; // 板换四个接口：左一次侧（上进下出），右二次侧（下进上出）
const RISER = { hs: [6.4, -2.6], hr: [6.8, -2.6], as: [7.2, -2.6], ar: [7.6, -2.6] }; // 管井立管：供暖供 / 回、屋面空气源热泵供 / 回

// 桥架 + 控制柜（贴后墙）
const TRAY = mat("#9ea5aa", { rough: 0.45, metal: 0.4 });
const TZ = -2.85, YW = 3.64;
block(world, [-7.2, 3.6, TZ - 0.1], [6.0, 3.612, TZ + 0.1], TRAY);
for (const s of [-1, 1]) block(world, [-7.2, 3.6, TZ + s * 0.1 - 0.005], [6.0, 3.68, TZ + s * 0.1 + 0.005], TRAY);
label(world, "控制线缆桥架", [-1.0, 3.85, TZ], "tag tag-dim");
const toTray = (from, dx = 0.12, parent = world) => wire([from, [from[0] + dx, from[1], from[2]], [from[0] + dx, YW, from[2]], [from[0] + dx, YW, TZ]], parent);

// ---------- 一次侧总管（只有板换方案 2、3 才有）：西端接锅炉 / 市政，东端接板换左侧接口 ----------
// 没有板换的方案（锅炉直供、地源热泵）不走这套：主机热水直接接到楼里的供回水总管，直来直去、一根管里只有一种水（技术支持意见）
const HXP = morph([UX - 1.5, 2, -0.5], showHx);
pipe(HXP, [[XSRC, YPS, ZA], [PORT(-1, true)[0], YPS, ZA], [PORT(-1, true)[0], 1.45, ZA], PORT(-1, true)], R, P_S);
pipe(HXP, [PORT(-1, false), [PORT(-1, false)[0], 0.45, ZB], [PORT(-1, false)[0], YPR, ZB], [XSRC, YPR, ZB]], R, P_R);
tee(HXP, [XSRC, YPS, ZA], P_S, R);
tee(HXP, [XSRC, YPR, ZB], P_R, R);
label(HXP, "一次侧供水", [-2.6, YPS + 0.3, ZA], "tag tag-dim");
label(HXP, "一次侧回水", [-2.6, YPR - 0.25, ZB + 0.1], "tag tag-dim");
hideLib(toTray(hideLib(sensor("temperature", [-2.4, YPS + R, ZA], null, `一次侧供水温度 <b data-screen="ps"></b>`, HXP)).exit, -0.25, HXP));
hideLib(toTray(hideLib(sensor("temperature", [-2.9, YPR + R, ZB], null, `一次侧回水温度 <b data-screen="pr"></b>`, HXP)).exit, -0.25, HXP));

// ---------- 二次侧（楼里）：板换右上口 → 供水立管上楼；回水立管 → 一对循环泵 → 板换右下口 ----------
const SJ = [PORT(1, true)[0], YHS, ZC], RJ = [PORT(1, false)[0], YHD, ZD]; // 供水总管、回水总管的西端（板换 / 主机从这里接进来）
{
  const a = PORT(1, true);
  pipe(HXP, [a, [a[0], 1.45, ZC], SJ], R, H_S);
  pipe(world, [SJ, [RISER.hs[0], YHS, ZC], [RISER.hs[0], YHS, RISER.hs[1]], [RISER.hs[0], F2 + 2.79, RISER.hs[1]]], R, H_S);
  tee(world, SJ, H_S, R);
}
label(world, "供暖供水 · 上楼", [2.6, YHS + 0.3, ZC], "tag tag-dim");
hideLib(toTray(hideLib(sensor("temperature", [1.2, YHS + R, ZC], null, `供暖供水温度 <b data-screen="hs"></b>`)).exit, -0.2));
hideLib(toTray(hideLib(sensor("pressure", [2.0, YHS + R, ZC], null, "供暖供水压力")).exit, -0.2));
// 循环泵：一用一备，面对面摆（同 14），两进口中间三通接回水，两出口上来汇成一根去板换
const HP = [[2.4, "供暖循环泵 1#"], [4.6, "供暖循环泵 2#（备用）"]].map(([x, n], i) => ({ ...hwPump(world, x, 0, 1.0, n, i > 0, i > 0), on: !i }));
const [HPI, HPO] = pumpPair(HP[0], HP[1], YHD, H_R, "hp0", "hp1");
HP.forEach((p, k) => {
  X.flowing(`hp${k}`, () => p.on);
  X.running(p.g, () => p.on, { on: "#2f6fd8" });
  toTray([motorX(p), 0.6, p.z], 0);
  motorDrop(p, [motorX(p), 0.6, p.z]);
});
const ZRT = 1.8; // 回水从泵前面绕进来，不和出水管打架
pipe(world, [[RISER.hr[0], F2 + 2.61, RISER.hr[1]], [RISER.hr[0], YHR, RISER.hr[1]], [RISER.hr[0], YHR, ZRT], [HPI[0], YHR, ZRT], [HPI[0], HPI[1], ZRT], HPI], R, H_R);
{
  const b = PORT(1, false);
  pipe(world, [HPO, [HPO[0], YHD, ZD], RJ], R, H_R);
  pipe(HXP, [RJ, [b[0], 0.45, ZD], b], R, H_R);
  tee(world, RJ, H_R, R);
}
label(world, "供暖回水", [5.2, YHR + 0.3, ZRT], "tag tag-dim");
hideLib(toTray(hideLib(sensor("temperature", [5.6, YHR + R, ZRT], null, `供暖回水温度 <b data-screen="hr"></b>`)).exit, 0));
// 定压膨胀罐：接在回水上（水热胀冷缩，靠它稳住系统压力）
{
  const x = 6.0, z = 2.4;
  block(world, [x - 0.4, 0, z - 0.4], [x + 0.4, 0.1, z + 0.4], MAT.conc);
  const g = new THREE.Group();
  world.add(g);
  const red = mat("#c8372d", { rough: 0.45 });
  cyl(g, 0.3, 0.8, [x, 0.6, z], red, { segments: 32 });
  ball(g, 0.3, [x, 1.0, z], red);
  ball(g, 0.3, [x, 0.2, z], red);
  pipe(world, [[x, 1.25, z], [x, YHR, z], [x, YHR, ZRT]], 0.04, H_R);
  tee(world, [x, YHR, ZRT], H_R, R);
  const t = label(world, "定压膨胀罐", [x, 1.7, z + 0.2], "tag tag-near");
  focusable(g, { dir: [0.4, 0.4, 1], dist: 2.4, tag: t });
  IDX.tank = g;
}
label(world, "管井 · 供暖供回水、空气源热泵供回水立管", [7.0, F1 + 0.6, -2.0], "tag tag-dim");

// ---------- 屋面空气源热泵（常开辅助）：没有水箱、没有二次泵 ----------
// 循环泵出口总管分一路上屋面进热泵，热泵出来的热水下到 B1，在供水总管拐角处汇进去，和主热源的热水一起上楼
const ASHP = (() => {
  const cx = 2.5, cz = -1.4, y0 = ROOF + 0.22;
  block(world, [cx - 1.5, ROOF, cz - 0.85], [cx + 1.5, ROOF + 0.06, cz + 0.85], MAT.conc);
  const u = airCooledModule(world, [cx, y0, cz], { L: 2.6, W: 1.3, H: 2.0 });
  u.g.traverse((o) => o.isMesh && o.userData.keep && o.material.color.getHexString() === "2f7fe0" && (o.material = mat(H_S, { rough: 0.4 })));
  X.running(u.g, () => true);
  const t = tag(world, `空气源热泵 <b data-screen="ash"></b>`, [cx, ROOF + 2.75, cz], "tag tag-main");
  focusable(u.g, { dir: [0, 0.35, 1], dist: 8, tag: t });
  const sp = u.ports.sup, rp = u.ports.ret;
  pipe(world, [sp, [sp[0], sp[1], -0.2], [RISER.as[0], sp[1], -0.2], [RISER.as[0], sp[1], RISER.as[1]], [RISER.as[0], YHS, RISER.as[1]], [RISER.as[0], YHS, ZC], [RISER.hs[0], YHS, ZC]], RH, H_S, { circuit: "ash" });
  tee(world, [RISER.hs[0], YHS, ZC], H_S, R);
  pipe(world, [[HPO[0], YHD, ZD], [RISER.ar[0], YHD, ZD], [RISER.ar[0], YHD, RISER.ar[1]], [RISER.ar[0], rp[1], RISER.ar[1]], [RISER.ar[0], rp[1], 0.0], [rp[0], rp[1], 0.0], rp], RH, H_R, { circuit: "ash" });
  tee(world, [HPO[0], YHD, ZD], H_R, R);
  X.flowing("ash", () => true);
  label(world, "热泵热水下到 B1 · 和主热源汇合", [5.2, ROOF + 1.2, -0.2], "tag tag-dim");
  return u;
})();
IDX.ashp = ASHP.g;

// ---------- 板式换热器（锅炉 + 板换、市政 + 板换） ----------
// 造型：前面固定压紧板（四个接口）、中间一摞波纹板片、后面活动压紧板 + 支柱，上下导杆、两侧夹紧螺栓
const HX_FRAME = mat("#2f5f9e", { rough: 0.5, metal: 0.2 });
const PLATE_A = mat("#c9d0d4", { rough: 0.3, metal: 0.6 }), PLATE_B = mat("#9aa3a9", { rough: 0.35, metal: 0.6 });
function plateHx(parent, ux) {
  const g = new THREE.Group();
  parent.add(g);
  block(g, [ux - 0.36, 0.08, HZF - 0.1], [ux + 0.36, 1.95, HZF], HX_FRAME); // 固定压紧板
  block(g, [ux - 0.36, 0.08, -1.92], [ux + 0.36, 1.95, -1.82], HX_FRAME); // 活动压紧板
  block(g, [ux - 0.12, 0, -2.42], [ux + 0.12, 2.05, -2.3], HX_FRAME); // 后支柱
  block(g, [ux - 0.4, 0, HZF - 0.16], [ux + 0.4, 0.08, HZF + 0.04], HX_FRAME); // 底座
  for (let i = 0, z = -1.81; z < HZF - 0.13; i++, z += 0.03) block(g, [ux - 0.31, 0.25, z], [ux + 0.31, 1.8, z + 0.024], i % 2 ? PLATE_A : PLATE_B);
  block(g, [ux - 0.04, 1.95, -2.42], [ux + 0.04, 2.03, HZF - 0.1], MAT.steel); // 上导杆
  block(g, [ux - 0.04, 0.02, -2.42], [ux + 0.04, 0.1, HZF - 0.1], MAT.steel); // 下导杆
  for (const sx of [-0.39, 0.39]) for (const y of [0.3, 1.0, 1.7]) {
    cyl(g, 0.016, 1.25, [ux + sx, y, (HZF - 1.97) / 2 + 0.02], MAT.steel, { axis: "z", segments: 8 }); // 夹紧螺栓
    for (const z of [HZF + 0.02, -1.95]) cyl(g, 0.032, 0.03, [ux + sx, y, z], MAT.dark, { axis: "z", segments: 6 });
  }
  for (const side of [-1, 1]) for (const top of [true, false]) {
    const [x, y] = PORT(side, top);
    cyl(g, 0.12, 0.03, [x, y, HZF + 0.015], MAT.steel, { axis: "z", segments: 24 }); // 法兰
  }
  return g;
}
const HX = (() => {
  const G = morph([UX, 1, -1.4], showHx);
  const body = plateHx(G, UX);
  const t = tag(G, `板式换热器 <b data-screen="hx1"></b>`, [UX, 2.6, -1.3], "tag tag-main");
  focusable(body, { dir: [0.7, 0.35, 1], dist: 3.6, tag: t });
  // 一次侧电动调节阀：装在一次侧回水短管上（市政时全开，流量由入口阀控制）
  const v = valve([UX - 0.18, 0.45, -0.6], "z", `一次侧调节阀 · FQ23S 控制 <b data-screen="v1"></b>`, { parent: G, ctrl: true });
  hideLib(wire([[UX - 0.18, 0.95, -0.6], [UX - 0.45, 0.95, -0.6], [UX - 0.45, 0.95, -2.6], [UX - 0.45, YW, -2.6], [UX - 0.45, YW, TZ]], G));
  IDX.hx = body;
  return { G, v };
})();

// ---------- 锅炉（锅炉直供、锅炉 + 板换） ----------
const BX = -5.6, BZ = -1.5;
const BG = morph([BX, 1.2, -0.4], showBoiler);
const BOILER = new THREE.Group();
BG.add(BOILER);
block(BG, [BX - 1.5, 0, BZ - 0.75], [BX + 1.45, 0.15, BZ + 0.75], MAT.conc);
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
  block(BOILER, [BX + 0.35, 1.05, BZ + 0.6], [BX + 0.75, 1.55, BZ + 0.78], MAT.white); // 电控箱
  pipe(BG, [[BX - 1.48, 0.5, Z0], [BX - 1.48, 0.5, BZ], [BX - 1.48, 0.9, BZ]], 0.025, GAS); // 燃气管（黄）从后墙进来，从下面插进燃烧器（原来悬空）
  label(BG, "燃气", [BX - 1.48, 0.8, -2.6], "tag tag-dim");
}
{
  const FX = BX + 0.95, FY = 2.5; // 烟道：炉顶东头上去，往后穿出后墙
  cyl(BG, 0.18, FY - 1.75, [FX, (1.75 + FY) / 2, BZ], MAT.steel, { segments: 24 });
  cyl(BG, 0.18, BZ - Z0 + 0.2, [FX, FY, (BZ + Z0 - 0.2) / 2], MAT.steel, { axis: "z", segments: 24 });
  tee(BG, [FX, FY, BZ], "#aeb4b8", 0.14);
  label(BG, "烟道", [FX, FY + 0.3, BZ - 1.0], "tag tag-dim");
}
const boilerTag = tag(BG, `燃气锅炉 <b data-screen="boiler"></b>`, [-4.6, 3.5, BZ], "tag tag-main");
focusable(BOILER, { dir: [0.4, 0.35, 1], dist: 5, tag: boilerTag });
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
BG.add(BOILER_LIGHT);
// 锅炉出水 → 一次侧供水总管；一次侧回水 → 锅炉循环泵 → 锅炉
valve([BX + 0.5, 2.35, BZ], "y", "锅炉出水阀", { indicator: false, parent: BG });
toTray([BX - 0.7, 2.12, BZ + 0.35], 0, BG); // 锅炉控制面板
// 锅炉 + 板换：锅炉自己一圈（锅炉出水 → 一次侧供水总管；一次侧回水 → 锅炉循环泵 → 锅炉）；锅炉直供时没有这一圈，靠楼里的循环泵带
const BG2 = morph([BX, 1.2, 0.2], (st) => st.mode === M_BOILER);
pipe(BG2, [[BX + 0.5, 1.8, BZ], [BX + 0.5, YPS, BZ], [BX + 0.5, YPS, ZA], [XSRC, YPS, ZA]], R, P_S);
const BP = hwPump(BG2, -5.4, 0, 1.1, "锅炉循环泵");
IDX.bp = BP.g;
pipe(BG2, [[XSRC, YPR, ZB], [-4.35, YPR, ZB], [-4.35, BP.inlet[1], ZB], [-4.35, BP.inlet[1], BP.z], BP.inlet], R, P_R);
pipe(BG2, [BP.outlet, [BP.outlet[0], 0.75, BP.outlet[2]], [BP.outlet[0], 0.75, BZ + 0.6]], R, P_R);
X.running(BP.g, () => true, { on: "#2f6fd8" });
label(BG2, "锅炉出水", [-4.3, YPS + 0.3, ZA], "tag tag-dim");
toTray([motorX(BP), 0.6, BP.z], 0, BG2);
motorDrop(BP, [motorX(BP), 0.6, BP.z], BG2);

// ---------- 没有板换的方案（锅炉直供、地源热泵）：主机出水 → 一个弯 → 直接接供水总管；回水总管 → 直接回主机（一根管里只有楼里的供暖水） ----------
{
  const G = morph([-3.3, 2, -0.5], showDirect);
  const out = [BX + 0.5, 1.8, BZ], back = [-5.25, 0.75, BZ + 0.6]; // 主机出水口（顶上）、回水口（正面下部）
  pipe(G, [out, [out[0], YHS, out[2]], [out[0], YHS, ZC], SJ], R, H_S);
  pipe(G, [RJ, [back[0], YHD, ZD], [back[0], back[1], ZD], back], R, H_R);
  label(G, "主机热水直接进楼（没有板换）", [-2.6, YHS + 0.3, ZC], "tag tag-dim");
  label(G, "回水直接回主机", [-2.6, YHD + 0.3, ZD], "tag tag-dim");
}

const GEO_VALVES = [];
// ---------- 地源热泵（方案 4）：B1 主机 + 地源侧循环泵 + 楼外竖直地埋管 ----------
const GG = morph([BX, 1.2, -0.4], showGeo);
{
  const body = new THREE.Group();
  GG.add(body);
  block(GG, [BX - 1.5, 0, BZ - 0.75], [BX + 1.45, 0.15, BZ + 0.75], MAT.conc);
  block(body, [BX - 1.3, 0.15, BZ - 0.55], [BX + 1.3, 1.75, BZ + 0.55], mat("#5f86ad", { rough: 0.5, metal: 0.25 }));
  cyl(body, 0.32, 1.9, [BX, 1.95, BZ - 0.15], mat("#8aa3b8", { rough: 0.4, metal: 0.4 }), { axis: "x", segments: 28 }); // 冷凝器筒
  block(body, [BX - 0.9, 0.7, BZ + 0.55], [BX - 0.2, 1.4, BZ + 0.58], MAT.dark); // 控制屏
  block(body, [BX - 0.82, 0.95, BZ + 0.58], [BX - 0.28, 1.25, BZ + 0.585], mat("#3ce9ff", { emissive: "#3ce9ff", emissiveIntensity: 0.8 }));
  X.running(body, () => true);
  const t = tag(GG, `地源热泵主机 <b data-screen="geo"></b>`, [-4.6, 3.5, BZ], "tag tag-main");
  focusable(body, { dir: [0, 0.35, 1], dist: 6, tag: t });
  IDX.geo = body;
  // 负载侧：同锅炉直供，主机出水 / 回水直接接楼里的供回水总管（见上面「没有板换的方案」），由楼里的循环泵带
  block(body, [BX + 0.2, 1.75, BZ - 0.12], [BX + 0.8, 1.8, BZ + 0.12], MAT.steel); // 出水口法兰座
  block(body, [-5.45, 0.55, BZ + 0.55], [-5.05, 0.95, BZ + 0.62], MAT.steel); // 回水口法兰座
  label(GG, "地源侧接口 · 接地埋管", [BX - 1.6, 2.4, BZ + 0.7], "tag tag-near");
  label(GG, "负载侧接口 · 接楼里", [BX + 1.4, 2.4, BZ + 0.7], "tag tag-near");
  // 地源侧：主机西端出水 → 贴 B1 前沿走 → 穿楼板下到地下 → 分集水器检查井 → 12 口竖井；回来 → 检查井 → 上来 → 地源侧循环泵 → 主机
  const XW = BX - 1.3;
  const SPm = hwPump(GG, -2.6, 0, 2.2, "地源侧循环泵");
  X.running(SPm.g, () => true, { on: "#2f6fd8" });
  { const mx = motorX(SPm), zc = SPm.z + 0.3; wire([[mx, 0.6, SPm.z], [mx, 0.6, zc], [mx, YW, zc], [mx, YW, TZ]], GG); } // 电源线（原来没画）：先往前让开泵出口那根地源侧管再上桥架
  motorDrop(SPm, [motorX(SPm), 0.6, SPm.z], GG);
  pipe(GG, [[XW, 1.4, BZ], [-7.6, 1.4, BZ], [-7.6, 1.4, 2.75], [0.3, 1.4, 2.75], [0.3, -0.85, 2.75], [0.3, -0.85, 4.0]], 0.06, GEO, { circuit: "geo" });
  pipe(GG, [[0.6, -1.1, 4.0], [0.6, -1.1, 2.2], [0.6, SPm.inlet[1], 2.2], SPm.inlet], 0.06, GEO, { circuit: "geo" });
  pipe(GG, [SPm.outlet, [SPm.outlet[0], 0.75, SPm.outlet[2]], [-7.3, 0.75, SPm.outlet[2]], [-7.3, 0.75, BZ], [XW, 0.75, BZ]], 0.06, GEO, { circuit: "geo" });
  X.flowing("geo", () => true);
  // 主机口上的电动阀（技术支持意见，我们控制；地源侧阀 11-05 换新模型后往西挪到主机外面）：地源侧装在主机地源侧出口（往地埋管去的那根），负载侧装在主机负载侧出口（往楼里去的那根，竖管上）
  GEO_VALVES.push(valve([-7.25, 1.4, BZ], "x", `地源侧电动阀 · 主机出口 <b data-screen="gv"></b>`, { pipeR: 0.06, parent: GG, ctrl: true }));
  GEO_VALVES.push(valve([BX + 0.5, 2.35, BZ], "y", `负载侧电动阀 · 主机出口 <b data-screen="gv"></b>`, { parent: GG, ctrl: true }));
  IDX.gv = GEO_VALVES[0];
}
// 楼前地下：土层剖面（半透明、分层上色），3 × 4 = 12 口竖井，每口一根 U 形管；中间折断（实际深约 100 米）
{
  const FX0 = -6.8, FX1 = -0.4, FZ0 = 3.85, FZ1 = 6.75, TOP = -0.55, BOT = -6.4;
  const FG = morph([(FX0 + FX1) / 2, -3, (FZ0 + FZ1) / 2], showGeo);
  const soil = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, transparent: true, opacity: 0.4, depthWrite: false });
  [[TOP, -1.6, "#8a6a48", "填土"], [-1.6, -2.9, "#b07d52", "黏土"], [-3.6, -5.0, "#cdb084", "砂层"], [-5.0, BOT, "#8d9196", "岩层"]].forEach(([a, b, c, n]) => {
    block(FG, [FX0, b, FZ0], [FX1, a, FZ1], soil(c), { cast: false });
    label(FG, n, [FX0 - 0.35, (a + b) / 2, FZ1], "tag tag-dim");
  });
  // 折断：中间一段省略
  for (const y of [-2.95, -3.55]) for (let k = 0; k < 8; k++) {
    const seg = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.03, 0.02), MAT.dark);
    seg.position.set(FX0 + 0.4 + k * 0.8, y, FZ1 + 0.01);
    seg.rotation.z = k % 2 ? 0.18 : -0.18;
    FG.add(seg);
  }
  label(FG, "深约 100 米（中间省略）", [(FX0 + FX1) / 2, -3.25, FZ1 + 0.1], "tag tag-near");
  const grout = new THREE.MeshStandardMaterial({ color: "#d9dcd6", transparent: true, opacity: 0.35, depthWrite: false });
  const XS = [-6.0, -4.6, -3.2, -1.8], ZS = [4.3, 5.3, 6.3], XC = -0.9, YS = -0.85, YR = -1.1;
  for (const z of ZS) {
    pipe(FG, [[XS[0] - 0.2, YS, z], [XC, YS, z]], 0.035, GEO, { circuit: "geo" }); // 每排供水支管
    pipe(FG, [[XS[0] - 0.1, YR, z + 0.18], [XC + 0.2, YR, z + 0.18]], 0.035, GEO, { circuit: "geo" }); // 每排回水支管
    cap(FG, [XS[0] - 0.22, YS, z], "x", GEO, 0.035);
    cap(FG, [XS[0] - 0.12, YR, z + 0.18], "x", GEO, 0.035);
    tee(FG, [XC, YS, z], GEO, 0.05);
    tee(FG, [XC + 0.2, YR, z + 0.18], GEO, 0.05);
    for (const x of XS) {
      cyl(FG, 0.1, TOP - BOT - 0.1, [x, (TOP + BOT + 0.1) / 2, z + 0.09], grout, { segments: 12 }); // 竖井（回填料）
      pipe(FG, [[x - 0.05, YS, z], [x - 0.05, BOT + 0.25, z], [x + 0.05, BOT + 0.25, z], [x + 0.05, YR, z], [x + 0.05, YR, z + 0.18]], 0.02, GEO, { circuit: "geo" });
      tee(FG, [x - 0.05, YS, z], GEO, 0.035);
    }
  }
  // 集管：三排汇到一起 → 分集水器检查井
  pipe(FG, [[XC, YS, ZS[2]], [XC, YS, ZS[0]], [0.3, YS, ZS[0]], [0.3, YS, 4.0]], 0.06, GEO, { circuit: "geo" });
  pipe(FG, [[XC + 0.2, YR, ZS[2] + 0.18], [XC + 0.2, YR, ZS[0] + 0.18], [0.6, YR, ZS[0] + 0.18], [0.6, YR, 4.0]], 0.06, GEO, { circuit: "geo" });
  const well = new THREE.Group();
  FG.add(well);
  block(well, [0.0, -1.8, 4.0], [0.9, -0.1, 4.9], MAT.conc);
  block(well, [-0.03, -0.1, 3.97], [0.93, -0.06, 4.93], MAT.steel); // 井盖
  label(FG, "分集水器检查井", [0.45, 0.25, 4.45], "tag tag-near");
  const t = tag(FG, `地埋管井区 · 12 口竖井 <b data-screen="geoS"></b>`, [(FX0 + FX1) / 2, 0.35, (FZ0 + FZ1) / 2], "tag tag-main");
  label(FG, "地下恒温约 15 ℃ · 冬天从土里取热", [(FX0 + FX1) / 2, -5.7, FZ1 + 0.1], "tag tag-near");
  const field = new THREE.Mesh(new THREE.BoxGeometry(FX1 - FX0, TOP - BOT, FZ1 - FZ0)); field.visible = false; field.position.set((FX0 + FX1) / 2, (TOP + BOT) / 2, (FZ0 + FZ1) / 2); FG.add(field);
  focusable(field, { dir: [0, 0.3, 1], dist: 9, tag: t });
  IDX.field = field;

}

// ---------- 市政热力入口（市政热网 + 板换）：一次网从西墙进来，没有一次泵 ----------
const CG = morph([-6, 1.4, 1.7], showCity);
let CITY_VALVE;
const YS_CITY = 1.6, ZS_CITY = 1.4; // 市政来水管的标高、z（方案库「管控已有热量调节阀」要接到这个阀）
{
  const ZS = ZS_CITY, ZR = 2.1, YS = YS_CITY, YR = 1.0;
  pipe(CG, [[X0 - 0.3, YS, ZS], [-4.0, YS, ZS], [-4.0, YPS, ZS], [-4.0, YPS, ZA], [XSRC, YPS, ZA]], R, P_S);
  pipe(CG, [[XSRC, YPR, ZB], [-4.4, YPR, ZB], [-4.4, YPR, ZR], [-4.4, YR, ZR], [X0 - 0.3, YR, ZR]], R, P_R);
  for (const [y, z] of [[YS, ZS], [YR, ZR]]) cyl(CG, R * 1.6, 0.26, [X0 - 0.1, y, z], MAT.steel, { axis: "x", segments: 20 }); // 穿墙套管
  valve([-7.4, YS, ZS], "x", "入口关断阀（供）", { indicator: false, parent: CG });
  valve([-7.4, YR, ZR], "x", "入口关断阀（回）", { indicator: false, parent: CG });
  // 除污器（立式罐，拦住一次网里的杂质）
  const DX = -6.6;
  const dirt = new THREE.Group();
  CG.add(dirt);
  const yb = 0.42, yt = YS + 0.22; // 立式直通除污器：罐体从离地 0.42 m 到管子上方，进出口在罐体上部、管子从侧面接进来（11-13 用户：要着地）
  cyl(dirt, 0.17, yt - yb, [DX, (yt + yb) / 2, ZS], MAT.steel, { segments: 24 });
  ball(dirt, 0.17, [DX, yt, ZS], MAT.steel); // 顶上封头
  ball(dirt, 0.17, [DX, yb, ZS], MAT.steel); // 底下封头
  cyl(dirt, 0.03, 0.18, [DX, 0.17, ZS], MAT.steel, { segments: 10 }); // 底部排污管
  block(dirt, [DX - 0.04, 0.07, ZS - 0.04], [DX + 0.04, 0.13, ZS + 0.04], MAT.dark); // 排污阀（定期打开放掉沉下来的泥沙）
  block(dirt, [DX - 0.01, 0.13, ZS - 0.07], [DX + 0.01, 0.15, ZS + 0.07], mat("#d8322b", { rough: 0.5 })); // 排污阀手柄
  for (const a of [0.5, 2.6, 4.7]) { // 三条支腿落地 + 地脚板
    const lx = DX + 0.15 * Math.cos(a), lz = ZS + 0.15 * Math.sin(a);
    cyl(dirt, 0.015, yb + 0.05, [lx, (yb + 0.05) / 2, lz], MAT.steel, { segments: 8 });
    block(dirt, [lx - 0.04, 0, lz - 0.04], [lx + 0.04, 0.012, lz + 0.04], MAT.steel);
  }
  const dt = label(CG, "除污器", [DX, YS + 0.65, ZS], "tag tag-near");
  focusable(dirt, { dir: [0.3, 0.3, 1], dist: 1.6, tag: dt });
  // 热量表（装在回水上，按热量 / 流量计费）
  // 用产品库「热量表」造型：管道沿局部 x，法兰半径约 58 mm、管道中心在 (10, 58, 5) mm（模型毫米），按管径缩放后管道中心对到回水管
  const hm = new THREE.Group(), hs = (R * 1.9) / 0.058;
  hm.position.set(-6.2, YR, ZR);
  const hmm = X.product("热量表", hs);
  hmm.position.set(-0.01 * hs, -0.058 * hs, -0.005 * hs);
  hm.add(hmm);
  CG.add(hm);
  const hmTag = tag(CG, `热量表 · 计费 <b data-screen="meter"></b>`, [-6.2, YR + 0.55, ZR + 0.1], "tag tag-near");
  focusable(hm, { dir: [0.3, 0.4, 1], dist: 1.6, tag: hmTag });
  toTray([-6.2, YR + 0.3, ZR], 0, CG);
  hideLib(toTray(hideLib(sensor("temperature", [-6.1, YS + R, ZS], null, `一次网供水温度 <b data-screen="ps"></b>`, CG)).exit, 0, CG));
  hideLib(toTray(hideLib(sensor("pressure", [-5.6, YS + R, ZS], null, `一次网供水压力 <b data-screen="pres"></b>`, CG)).exit, 0, CG));
  // 市政来水电动流量调节阀：我们控制的就是它（开大 / 关小 → 市政来水流量）
  CITY_VALVE = valve([-4.8, YS, ZS], "x", `市政来水调节阀 · FQ23S 控制 <b data-screen="vc"></b>`, { parent: CG, ctrl: true });
  hideLib(wire([[-4.8, YS + 0.5, ZS], [-4.8, YS + 0.5, ZS - 0.3], [-4.8, YW, ZS - 0.3], [-4.8, YW, TZ]], CG));
  label(CG, "市政一次网 · 供水", [-6.8, YS + 0.35, ZS - 0.4], "tag tag-dim");
  label(CG, "市政一次网 · 回水", [-6.8, YR - 0.3, ZR + 0.3], "tag tag-dim");
  tag(CG, "热力入口 · 市政热网", [-7.3, 2.7, 1.75], "tag tag-main");
  // 室外：一次网从地下管沟过来
  block(CG, [X0 - 3.4, GRADE - 0.02, 1.2], [X0 - 0.3, GRADE + 0.08, 2.3], mat("#b8b2a6", { rough: 0.9 })); // 管沟盖板
  label(CG, "市政热网管沟", [X0 - 1.8, GRADE + 0.4, 1.75], "tag tag-dim");
}

// ---------- 控制柜（挂后墙）：W01P 定目标（旁边 30W开关电源给它供 24V）、FQ23S 调阀门 ----------
const CAB = cabinet({ at: [3.4, 1.0, Z0 + 0.13], w: 0.78, h: 1.04, d: 0.26, plate: ["机房", "控制柜"], name: "控制柜", interior: "HW-2", fly: true, tagY: 0.25 });
const POWER = []; // 柜里 W01P ↔ 30W开关电源的线（onFrame 里 layoutRows 之后调）
{
  // W01P 和 30W开关电源挨着卡在同一根导轨上（30W 在左、W01P 在右，同 14），排好后按实际位置接线：24V 红黑线在两件上面，220V、485 往下进 y −10 那条线槽（HW-2）
  const w = borrowed(CAB, "W01P", W01P_MODEL, [0, 0], { scale: 1.6, text: `W01P 水机控制器 · 定供水目标 <b data-screen="w01p"></b>`, labelAt: [0, 0.3, 0.15] });
  const p = borrowed(CAB, "30W开关电源", "30W开关电源", [0, 0], { scale: 1.6, text: "30W开关电源 · 24V 供电", labelAt: [0, 0.2, 0.15] });
  w.userData.labelUp = true; // W01P 标签在上、30W 的在下（红黑线在两件上面）
  p.userData.labelUp = false;
  // 线槽上沿、槽里的 z（柜内安装板坐标）：照 kit/cabinet-interior.js（槽宽 40、深 60，安装板正面在柜背板前 18 毫米；inside 在柜背板前 0.03 m）
  const k = CAB.w / 600;
  POWER.push(cabWires(CAB.inside, 1.6, w, p, { top: CAB.h / 2 + (-10 + 20) * k, z: 46 * k - 0.03 }));
  const s = borrowed(CAB, "FQ23S", FQ23S_MODEL, [0, 0], { scale: 1.6, text: `FQ23S · 供水温度控制 <b data-screen="fq23"></b>`, labelAt: [0, 0.22, 0.15] });
  cabRow(CAB, 170, [p, w, s]);
  hideLib(wire([[3.4, 2.04, Z0 + 0.13], [3.4, YW, Z0 + 0.13], [3.4, YW, TZ]]));
  hideLib(CAB.g); // 场景库里我们装的控制柜（W01P + 30W开关电源、FQ23S）：方案库里不要，同一个位置换成客户原有的水泵配电柜（plans/pumps.js）
}

// ---------- 室外温度来源（天气补偿开着时三选一，切换时旧的缩没、新的弹出来；同 14） ----------
const SOURCES = [];
const addSource = (g, show, tagObj) => SOURCES.push({ g, show, tag: tagObj, k: show(X.state) ? 1 : 0 });
const POLE = [-7.0, 1.9];
// ① 云端天气预报：楼顶上空一朵云
{
  const g = new THREE.Group();
  g.position.set(-4.6, ROOF + 3.6, 0.8);
  world.add(g);
  const cloud = mat("#ffffff", { rough: 0.9 });
  for (const [x, y, z, r] of [[0, 0, 0, 0.55], [0.6, -0.1, 0.1, 0.42], [-0.6, -0.12, 0, 0.4], [0.25, 0.3, 0, 0.4], [-0.3, 0.22, 0.05, 0.35]]) ball(g, r, [x, y, z], cloud);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.3, 20, 14), new THREE.MeshStandardMaterial({ color: "#ffc54a", emissive: "#ffb020", emissiveIntensity: 0.8 }));
  sun.position.set(0.75, 0.45, -0.3);
  g.add(sun);
  const t = tag(g, `云端天气预报 → W01P <b data-screen="out"></b>`, [0, 0.95, 0]);
  addSource(g, (st) => st.wc && st.src === 0, t);
}
// ② 4G 温湿度：屋面立杆（天气补偿关着时也留着，测室外温度看）
{
  const outer = piece("4G温湿度");
  outer.position.set(POLE[0], ROOF, POLE[1]);
  const g = new THREE.Group();
  outer.add(g);
  cyl(g, 0.025, 1.4, [0, 0.7, 0], MAT.steel, { segments: 10 });
  const d = X.product("4G温湿度", 2.4);
  d.position.set(0, 1.08, 0.025); // 背面贴着立杆（杆半径 25 mm），顶比杆顶低一点（同 14）
  g.add(d);
  IDX.pole = outer;
  outer.userData.tag = tag(g, `4G 温湿度 · 室外 <b data-screen="out"></b>`, [0, 1.8, 0]);
  focusable(outer, { dir: [1, 0.3, 0.35], dist: 1.4, lift: 0.55, tag: outer.userData.tag });
  addSource(g, (st) => !st.wc || st.src === 1, outer.userData.tag);
}
// ③ 普通温湿度传感器（百叶防辐射罩，不是飞奕产品）+ FQ31 把信号转 4G 发给 W01P
{
  const g = new THREE.Group();
  g.position.set(POLE[0], ROOF, POLE[1]);
  world.add(g);
  cyl(g, 0.025, 1.5, [0, 0.75, 0], MAT.steel, { segments: 10 });
  const white = mat("#f4f4f2", { rough: 0.6 });
  for (let k = 0; k < 6; k++) cyl(g, 0.11 - k * 0.006, 0.018, [0.14, 1.12 + k * 0.045, 0], white, { segments: 24 });
  block(g, [0.025, 1.3, -0.015], [0.14, 1.33, 0.015], MAT.steel);
  const t = tag(g, `普通温湿度传感器 <b data-screen="out"></b>`, [0.14, 1.65, 0], "tag tag-near");
  addSource(g, (st) => st.wc && st.src === 2, t);
  const outer = piece("FQ31");
  outer.position.set(POLE[0], ROOF, POLE[1]);
  const f = new THREE.Group();
  outer.add(f);
  block(f, [-0.1, 0.62, 0.03], [0.1, 0.9, 0.12], mat("#d8dcde", { rough: 0.5 }));
  const m = X.product("FQ31", 1.6);
  m.position.set(0, 0.68, 0.12);
  f.add(m);
  pipe(f, [[0.14, 1.12, 0], [0.14, 0.95, 0], [0.04, 0.95, 0], [0.04, 0.9, 0.06]], 0.006, CABLE);
  outer.userData.tag = tag(f, "FQ31 · 转 4G 发给 W01P", [0, 0.52, 0.12]);
  focusable(outer, { dir: [1, 0.3, 0.6], dist: 1.4, lift: 0.3, tag: outer.userData.tag });
  addSource(f, (st) => st.wc && st.src === 2, outer.userData.tag);
}

// ================= 楼上三种末端 =================
// 管井隔墙（1F～3F）
for (const y of FLOORS) block(world, [6.1, y, Z0], [6.2, y + 3.05, -2.2], MAT.wall);

// ---------- 2F 办公：吊顶风机盘管 × 3（空调供暖末端之二：每个房间一台小的，热水进盘管、风机就地吹热风） ----------
const FCU_X = [-5.5, -2.0, 1.5], FCU_Z = -1.0;
const FCUS = FCU_X.map((x) => {
  const u = ceilingFcu(world, [x, F2, FCU_Z]);
  X.running(u.g, () => true);
  const t = label(world, "风机盘管", [x, F2 + 2.45, FCU_Z + 0.5], "tag tag-near");
  focusable(u.g, { dir: [0.3, -0.2, 1], dist: 3, tag: t });
  return { ...u, air: airFlow(u.outlet, { width: 0.9, dir: [0, 0, 1], drop: 1.6, color: [0.95, 0.55, 0.35] }) };
});
{
  const ys = F2 + 2.79, yr = F2 + 2.61; // 吊顶内供水、回水支管标高
  pipe(world, [[RISER.hs[0], ys, RISER.hs[1]], [RISER.hs[0], ys, -2.4], [FCU_X[0] + 0.75, ys, -2.4]], RB, H_S);
  tee(world, [RISER.hs[0], ys, RISER.hs[1]], H_S, R);
  pipe(world, [[FCU_X[0] + 0.9, yr, -2.75], [RISER.hr[0], yr, -2.75], [RISER.hr[0], yr, RISER.hr[1]]], RB, H_R);
  tee(world, [RISER.hr[0], yr, RISER.hr[1]], H_R, R);
  for (const x of FCU_X) {
    pipe(world, [[x + 0.75, ys, -2.4], [x + 0.75, ys, FCU_Z - 0.15], [x + 0.55, ys, FCU_Z - 0.15]], 0.025, H_S);
    tee(world, [x + 0.75, ys, -2.4], H_S, RB);
    pipe(world, [[x + 0.55, ys, FCU_Z + 0.15], [x + 0.9, ys, FCU_Z + 0.15], [x + 0.9, yr, FCU_Z + 0.15], [x + 0.9, yr, -2.75]], 0.025, H_R);
    tee(world, [x + 0.9, yr, -2.75], H_R, RB);
  }
}
// ---------- 1F 大堂：风柜（空调供暖末端之一：一台大机组集中加热空气，风管送到整个大堂） ----------
// 风柜 = 组合式空调箱：回风 / 新风 → 过滤 → 热水盘管加热 → 风机 → 送风段 → 吊顶风管 → 散流器往下吹
block(world, [2.05, F1, Z0], [2.15, F1 + 3.05, -0.9], MAT.wall); // 风柜机房隔墙（前面敞开，看得见风柜）
block(world, [2.03, F1 + 0.4, -2.3], [2.17, F1 + 1.2, -1.5], MAT.dark); // 回风百叶
label(world, "回风口", [1.7, F1 + 1.45, -1.9], "tag tag-dim");
const AHU = ahu(world, [4.0, F1, -1.9], { L: 3.2, W: 1.1, H: 1.4 });
IDX.ahu = AHU.g;
X.running(AHU.g, () => true);
{
  const t = label(world, "风柜（组合式空调箱）", [4.0, F1 + 2.0, -1.2], "tag tag-near");
  focusable(AHU.g, { dir: [0.2, 0.35, 1], dist: 4.5, tag: t });
  // 热水盘管接管：供水从立管下部接出，回水回到回水立管
  const [cs, cr] = [AHU.coil.sup, AHU.coil.ret];
  pipe(world, [[RISER.hs[0], F1 + 0.3, RISER.hs[1]], [RISER.hs[0], F1 + 0.3, -1.1], [cs[0], F1 + 0.3, -1.1], [cs[0], cs[1], -1.1], cs], 0.03, H_S);
  tee(world, [RISER.hs[0], F1 + 0.3, RISER.hs[1]], H_S, R);
  pipe(world, [cr, [cr[0], cr[1], -1.0], [cr[0], F1 + 1.75, -1.0], [RISER.hr[0], F1 + 1.75, -1.0], [RISER.hr[0], F1 + 1.75, RISER.hr[1]]], 0.03, H_R); // 从风柜顶上绕过去，不挡风机
  tee(world, [RISER.hr[0], F1 + 1.75, RISER.hr[1]], H_R, R);
  // 送风管：送风段顶上去吊顶，往西走过整个大堂；三个散流器往下吹热风
  const yd = F1 + 2.72, zd = -1.9;
  duct(world, [[5.3, F1 + 1.5, zd], [5.3, yd, zd]], [0.6, 0.6]);
  duct(world, [[5.3, yd, zd], [-6.9, yd, zd]], [0.7, 0.35]);
  label(world, "送风管", [-4.6, yd + 0.4, zd], "tag tag-dim");
}
const AHU_AIR = [-6.0, -3.5, -1.0].map((x) => {
  block(world, [x - 0.3, F1 + 2.5, -2.2], [x + 0.3, F1 + 2.55, -1.6], MAT.white); // 散流器
  return airFlow([x, F1 + 2.5, -1.9], { width: 0.8, dir: [0, 0, 1], drop: 2.1, color: [0.95, 0.55, 0.35] });
});

for (const x of [-6.6, -3.1, 0.4, 3.4]) officeDesk(world, x, F2, 0.3); // 2F 办公桌

// 大堂：前台、沙发
block(world, [-0.6, F1, 0.8], [1.6, F1 + 1.05, 1.4], MAT.wood);
block(world, [-0.7, F1 + 1.05, 0.7], [1.7, F1 + 1.1, 1.5], MAT.white);
label(world, "前台", [0.5, F1 + 1.5, 1.1], "tag tag-dim");
for (const x of [-5.6, -2.1]) {
  block(world, [x - 0.8, F1, 1.2], [x + 0.8, F1 + 0.42, 2.0], MAT.fabric);
  block(world, [x - 0.8, F1 + 0.42, 1.85], [x + 0.8, F1 + 0.85, 2.0], MAT.fabric);
  block(world, [x - 0.4, F1, 0.2], [x + 0.4, F1 + 0.4, 0.8], MAT.wood);
}

// 到这里为止 world 里的都是主楼（方案 1～4）；下面是暖气片楼（方案 5），最后分到两个组里切换
const MAIN_KIDS = [...world.children];
// ---------- 暖气片楼（方案 5，单独一栋两层 + B1 锅炉房）：暖气片要 60 ℃ 左右，屋顶高温型空气源热泵 + B1 燃气锅炉一起直供（用户定） ----------
const SX0 = 10.6, SX1 = 16.6, SZ0 = -2.5, SZ1 = 2.5, SR = ROOF;
// B1：西、后、东三面土层 + 地下室墙，前面剖开（同主楼）
block(world, [X1 + 1.4, -0.55, Z0 - 2.8], [SX0 - 0.2, GRADE, Z1], MAT.soil);
block(world, [SX0 - 0.2, -0.55, Z0 - 2.8], [SX1 + 1.0, GRADE, SZ0 - 0.2], MAT.soil);
block(world, [SX1 + 0.2, -0.55, SZ0 - 0.2], [SX1 + 1.0, GRADE, Z1], MAT.soil);
block(world, [X1 + 1.4, GRADE, Z0 - 2.8], [SX0 - 0.2, GRADE + 0.06, Z1], MAT.grass);
block(world, [SX0 - 0.2, GRADE, Z0 - 2.8], [SX1 + 1.0, GRADE + 0.06, SZ0 - 0.2], MAT.grass);
block(world, [SX1 + 0.2, GRADE, SZ0 - 0.2], [SX1 + 1.0, GRADE + 0.06, Z1], MAT.grass);
block(world, [SX0 - 0.2, -0.55, SZ0 - 0.2], [SX1 + 0.2, 0, SZ1], MAT.base); // B1 地坪
block(world, [SX0 - 0.2, -0.1, SZ0 - 0.2], [SX1 + 0.2, 0, SZ1], MAT.slab);
block(world, [SX1, 0, SZ0], [SX1 + 0.2, GRADE, SZ1], MAT.conc); // B1 东墙
block(world, [SX0, F1 - 0.25, SZ0], [SX1, F1, SZ1], MAT.slab); // 1F 楼板
for (const y of [F2, SR]) block(world, [SX0, y - 0.25, SZ0], [SX1, y, SZ1], MAT.slab);
block(world, [SX0 - 0.2, 0, SZ0 - 0.2], [SX1, GRADE, SZ0], MAT.conc); // B1 后墙
block(world, [SX0 - 0.2, 0, SZ0], [SX0, GRADE, SZ1], MAT.conc); // B1 西墙
block(world, [SX0 - 0.2, GRADE, SZ0 - 0.2], [SX1, SR + 0.9, SZ0], MAT.wall); // 后墙
block(world, [SX0 - 0.2, GRADE, SZ0], [SX0, SR + 0.9, SZ1], MAT.wall); // 西墙（东墙、前墙不画，剖开给人看）
for (let x = SX0 + 0.4; x < SX1; x += 2.6) cyl(world, 0.03, 0.9, [x, SR + 0.45, SZ1 - 0.1], MAT.steel, { segments: 8 });
block(world, [SX0, SR + 0.86, SZ1 - 0.14], [SX1, SR + 0.92, SZ1 - 0.06], MAT.steel);
label(world, "暖气片楼", [(SX0 + SX1) / 2, SR + 3.6, 1.0], "tag tag-main");
[["B1 · 锅炉房", 0], [`1F · 办公 · 暖气片 <b data-screen="t3"></b>`, F1], [`2F · 办公 · 暖气片 <b data-screen="t3"></b>`, F2], ["屋面 · 高温型空气源热泵", SR]].forEach(([t, y]) => tag(world, t, [SX1 + 0.2, y + 0.35, SZ1 + 0.1], "tag tag-floor"));
const RAD = new THREE.MeshStandardMaterial({ color: "#d5543a", roughness: 0.45, metalness: 0.2, emissive: "#ff6a2a", emissiveIntensity: 0.25 });
const ZW = SZ0 + 0.12, XRS = SX0 + 0.3, XRR = SX1 - 0.3; // 贴墙线；供水立管在西头、回水立管在东头（互不交叉）
const RADS = [];
for (const F of [F1, F2]) {
  const YRS = F + 1.25, YRR = F + 0.08;
  const RX = [SX0 + 1.4, SX0 + 3.0, SX0 + 4.6], W = 1.3;
  pipe(world, [[XRS, YRS, ZW], [RX[2] + W / 2 + 0.1, YRS, ZW]], RB, H_S);
  pipe(world, [[RX[0] - W / 2 - 0.1, YRR, ZW], [XRR, YRR, ZW]], RB, H_R);
  tee(world, [XRS, YRS, ZW], H_S, RB);
  tee(world, [XRR, YRR, ZW], H_R, RB);
  for (const xr of RX) {
    const g = new THREE.Group();
    world.add(g);
    const y0 = F + 0.15, h = 0.8, n = 15;
    for (let k = 0; k < n; k++) block(g, [xr - W / 2 + k * (W / n), y0, ZW - 0.06], [xr - W / 2 + k * (W / n) + W / n - 0.02, y0 + h, ZW + 0.06], RAD);
    cyl(g, 0.035, W + 0.04, [xr, y0 + h - 0.06, ZW], RAD, { axis: "x", segments: 12 });
    cyl(g, 0.035, W + 0.04, [xr, y0 + 0.06, ZW], RAD, { axis: "x", segments: 12 });
    pipe(world, [[xr + W / 2 + 0.1, YRS, ZW], [xr + W / 2 + 0.1, y0 + h - 0.06, ZW], [xr + W / 2, y0 + h - 0.06, ZW]], 0.022, H_S);
    tee(world, [xr + W / 2 + 0.1, YRS, ZW], H_S, RB);
    cyl(g, 0.04, 0.1, [xr + W / 2 + 0.1, y0 + h + 0.1, ZW + 0.05], MAT.white, { segments: 16 });
    pipe(world, [[xr - W / 2, y0 + 0.06, ZW], [xr - W / 2 - 0.1, y0 + 0.06, ZW], [xr - W / 2 - 0.1, YRR, ZW]], 0.022, H_R);
    tee(world, [xr - W / 2 - 0.1, YRR, ZW], H_R, RB);
    const t = tag(world, `暖气片 <b data-screen="t3"></b>`, [xr, F + 1.45, ZW + 0.3], "tag tag-near");
    focusable(g, { dir: [0, 0.3, 1], dist: 3, tag: t });
    RADS.push(g);
  }
}
for (const F of [F1, F2]) for (const x of [SX0 + 1.8, SX0 + 4.2]) officeDesk(world, x, F, 1.0); // 桌子放前面，不挡暖气片
// 高温型空气源热泵（自带循环泵）：出水 → 西头供水立管往下；东头回水立管 → 热泵
const HTP = (() => {
  const cx = 13.4, cz = -1.0, y0 = SR + 0.22;
  block(world, [cx - 1.3, SR, cz - 0.75], [cx + 1.3, SR + 0.06, cz + 0.75], MAT.conc);
  const u = airCooledModule(world, [cx, y0, cz], { L: 2.2, W: 1.1, H: 1.8 });
  u.g.traverse((o) => o.isMesh && o.userData.keep && o.material.color.getHexString() === "2f7fe0" && (o.material = mat(H_S, { rough: 0.4 })));
  X.running(u.g, () => true);
  const t = tag(world, `高温型空气源热泵 <b data-screen="htp"></b>`, [cx, SR + 2.6, cz], "tag tag-main");
  focusable(u.g, { dir: [0, 0.35, 1], dist: 7, tag: t });
  const sp = u.ports.sup, rp = u.ports.ret;
  pipe(world, [sp, [sp[0], sp[1], 0.2], [XRS, sp[1], 0.2], [XRS, sp[1], ZW], [XRS, F1 + 1.25, ZW]], RH, H_S);
  pipe(world, [[XRR, F1 + 0.08, ZW], [XRR, rp[1], ZW], [XRR, rp[1], 0.35], [rp[0], rp[1], 0.35], rp], RH, H_R);
  // W01P 贴在热泵电控箱上（定出水温度），旁边同一面上一个 30W开关电源给它供 24V（11-16 用户：W03G 换成 W01P）。
  //   电控箱 0.22 × 0.6，中心 (L/2 + 0.11, 0.47H + 0.55 × 0.43H, 0.18)、正面在 z = 0.43（kit/equipment.js 的 airCooledModule）：
  //   一小段导轨上左边 30W、右边 W01P，红黑线 30W 顶上 → W01P 顶上插头，220V、485 从下面的进线护口进电控箱（w01p-power.js）
  const L = onFace(world, 1.6, [cx + 1.21, y0 + 1.316, cz + 0.43]);
  const w = piece("W01P"), p = piece("30W开关电源");
  for (const [o, at] of [[w, L.w], [p, L.p]]) {
    o.position.set(...at);
    o.userData.lift = 0.15;
  }
  w.add(X.product(W01P_MODEL, 1.6));
  p.add(X.product("30W开关电源", 1.6));
  w.userData.label = tag(w, "W01P · 定出水 60 ℃", L.labelW);
  p.userData.label = tag(p, "30W开关电源 · 24V 供电", L.labelP);
  onFrame(() => (L.kit.visible = settled(w) && settled(p))); // 导轨、线跟着两件出没
  return u;
})();
IDX.htp = HTP.g;
// B1 燃气锅炉（同主楼款）：和屋顶高温热泵并联，一起直供暖气片——供水立管、回水立管往下伸到 B1，锅炉出水并进供水立管，回水立管分一路经锅炉循环泵回锅炉
const RB2 = (() => {
  const bx = 13.0, bz = -1.2;
  block(world, [bx - 1.5, 0, bz - 0.75], [bx + 1.45, 0.15, bz + 0.75], MAT.conc);
  const g = new THREE.Group();
  world.add(g);
  const shell = mat("#e6e3dc", { rough: 0.5, metal: 0.15 }), red = mat("#c8372d", { rough: 0.45 });
  for (const dx of [-0.8, 0.8]) block(g, [bx + dx - 0.12, 0.15, bz - 0.5], [bx + dx + 0.12, 0.6, bz + 0.5], MAT.steel);
  cyl(g, 0.7, 2.4, [bx, 1.1, bz], shell, { axis: "x", segments: 40 });
  for (const dx of [-0.9, 0, 0.9]) cyl(g, 0.715, 0.05, [bx + dx, 1.1, bz], MAT.steel, { axis: "x", segments: 40 });
  cyl(g, 0.72, 0.08, [bx - 1.24, 1.1, bz], MAT.steel, { axis: "x", segments: 40 });
  cyl(g, 0.26, 0.4, [bx - 1.48, 1.1, bz], red, { axis: "x", segments: 24 }); // 燃烧器
  block(g, [bx - 1.62, 1.3, bz - 0.18], [bx - 1.34, 1.6, bz + 0.18], red);
  block(g, [bx - 1.0, 1.8, bz + 0.2], [bx - 0.4, 2.12, bz + 0.5], MAT.dark); // 控制面板
  block(g, [bx - 0.92, 1.9, bz + 0.5], [bx - 0.48, 2.04, bz + 0.505], mat("#3ce9ff", { emissive: "#3ce9ff", emissiveIntensity: 0.8 }));
  pipe(world, [[bx - 1.48, 0.5, SZ0], [bx - 1.48, 0.5, bz], [bx - 1.48, 0.9, bz]], 0.025, GAS); // 燃气管从后墙进燃烧器
  label(world, "燃气", [bx - 1.48, 0.8, SZ0 + 0.3], "tag tag-dim");
  const FX = bx + 0.95, FY = 2.5, FZ = bz - 0.38; // 烟道：炉顶后半边上去，往后穿出后墙
  cyl(g, 0.18, FY - 1.7, [FX, (1.7 + FY) / 2, FZ], MAT.steel, { segments: 24 });
  cyl(g, 0.18, FZ - SZ0 + 0.2, [FX, FY, (FZ + SZ0 - 0.2) / 2], MAT.steel, { axis: "z", segments: 24 });
  tee(g, [FX, FY, FZ], "#aeb4b8", 0.14);
  X.running(g, () => true);
  const t = tag(world, `燃气锅炉 · 和高温热泵一起直供 <b data-screen="rb"></b>`, [bx - 0.3, 2.75, bz + 0.75], "tag tag-main");
  focusable(g, { dir: [0, 0.35, 1], dist: 7, tag: t });
  // 供水：锅炉顶出水 → 上到 B1 吊顶 → 往西接供水立管（立管从 1F 往下伸到这里，三通并进去）
  const YSB = 3.3, YRB = 3.0;
  pipe(world, [[XRS, F1 + 1.25, ZW], [XRS, YSB, ZW]], RH, H_S);
  tee(world, [XRS, F1 + 1.25, ZW], H_S, RB);
  pipe(world, [[bx - 0.3, 1.8, bz], [bx - 0.3, YSB, bz], [bx - 0.3, YSB, ZW], [XRS, YSB, ZW]], R, H_S);
  tee(world, [XRS, YSB, ZW], H_S, R);
  // 回水：回水立管往下伸到 B1 吊顶 → 往前 → 下到锅炉循环泵 → 锅炉东端回水口
  pipe(world, [[XRR, F1 + 0.08, ZW], [XRR, YRB, ZW]], RH, H_R);
  tee(world, [XRR, F1 + 0.08, ZW], H_R, RB);
  const P = hwPump(world, 15.2, 0, 0.9, "锅炉循环泵");
  X.running(P.g, () => true, { on: "#2f6fd8" });
  pipe(world, [[XRR, YRB, ZW], [XRR, YRB, P.z], [XRR, P.inlet[1], P.z], P.inlet], R, H_R);
  pipe(world, [P.outlet, [P.outlet[0], 0.75, P.outlet[2]], [P.outlet[0], 0.75, bz], [bx + 1.2, 0.75, bz]], R, H_R);
  label(world, "锅炉供水 → 并进供水立管", [11.8, YSB + 0.3, ZW + 0.2], "tag tag-dim");
  label(world, "回水立管 → 锅炉循环泵 → 锅炉", [15.2, YRB + 0.3, 0.2], "tag tag-dim");
  IDX.rbp = P.g;
  return g;
})();
IDX.rb2 = RB2;
IDX.rad = RADS;
const MAING = new THREE.Group(), RADG = new THREE.Group();
for (const o of world.children.filter((o) => !MAIN_KIDS.includes(o))) RADG.add(o);
for (const o of MAIN_KIDS) MAING.add(o);
world.add(MAING, RADG);
// 切方案时镜头跟着走：方案 5 飞到暖气片楼，切回来飞回主楼
const VIEW_DIR = new THREE.Vector3(28, 11.4, 46).normalize();
// 方案 4 镜头往下压一点，把楼前地下的地埋管井区也框进来
const viewSpot = (x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)); m.visible = false; m.position.set(x, y, z); world.add(m); return m; };
const VIEWS = { main: [viewSpot(4, 5.6, 0), 56], geo: [viewSpot(0, 2.6, 2.5), 58], rad: [viewSpot((SX0 + SX1) / 2, 5.8, 0), 36] };
const viewKey = (m) => (MODES[m - 1]?.lib ? "lib" : m === M_RAD ? "rad" : m === M_GEO ? "geo" : "main"); // 方案库里镜头归 plan-library.js 管
let lastView = viewKey(X.state.mode);
let lastLibHeat = null; // 上一帧方案库的热源（变了就把热源那几组直接摆好）

// ---------- 动画 ----------
for (const m of MORPHS) {
  m.tags = [];
  m.outer.traverse((o) => o.isCSS2DObject && m.tags.push(o));
}
onFrame((dt0, r, st) => {
  const isMain = st.mode !== M_RAD;
  MAING.visible = isMain;
  RADG.visible = !isMain;
  const vk = viewKey(st.mode);
  if (vk !== lastView && (vk === "lib" || lastView === "lib")) lastView = vk;
  if (vk !== lastView) {
    // 主楼几个方案之间切换只有离开 / 进入方案 4、5 时才动镜头
    lastView = vk;
    const [root, dist] = VIEWS[vk];
    X.focusOn({ root, dir: VIEW_DIR, dist, lift: 0 });
  }
  const dt = Math.max(dt0, 0); // 第一帧的时间差可能是负的，缓动会越算越大
  for (const w of DROP_WALLS) {
    const goal = w.facing(X.camera.position) ? w.low : w.top;
    if (Math.abs(w.h - goal) > 0.002) (w.h = ease(w.h, goal, dt, 0.25)), layoutDropWall(w);
  }
  // 分场景切换：旧的缩没、新的弹出来（稍微冲过头一点）
  //   方案库里热源跟着条目走（进方案库、换条目时 libHeat 变了）：直接摆好，不放动画（11-13 用户：进市政那几条时隐约看到锅炉变成板换，市政根本没有锅炉）
  const heatNow = libHeat(), snap = heatNow !== lastLibHeat;
  lastLibHeat = heatNow;
  for (const m of MORPHS) {
    m.k = snap ? (m.show(st) ? 1 : 0) : ease(m.k, m.show(st) ? 1 : 0, dt, 0.22);
    const k = m.k < 0.5 ? m.k * 2 * 0.9 : 0.9 + 0.1 * Math.sin(((m.k - 0.5) / 0.5) * Math.PI) + (m.k - 0.5) * 0.2;
    m.outer.scale.setScalar(Math.max(k, 0.001));
    m.outer.visible = m.k > 0.02;
    for (const t of m.tags) t.userData.hidden = m.k < 0.6 || !!t.userData.ghostMuted; // ghostMuted：方案库聚焦时虚化收起的牌子，别每帧又打开
  }
  const flicker = 1 + 0.08 * Math.sin(performance.now() / 90);
  const fire = LIBFLOW.boilerOff ? 0 : flicker; // 方案库「锅炉更换为风冷热泵」：锅炉停火留作辅热
  for (const m of BOILER_GLOW) m.emissiveIntensity = 0.22 * fire;
  FLAME.emissiveIntensity = 2.2 * fire;
  BOILER_LIGHT.intensity = 4 * fire;
  setValve(HX.v, true);
  for (const v of GEO_VALVES) setValve(v, true);
  setValve(CITY_VALVE, true);
  const pulse = 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(performance.now() / 260));
  for (const m of RINGS) m.opacity = pulse;
  // 市政方案：板换一次侧阀全开、不受控，去掉蓝环和蓝框
  HX.v.userData.ring.visible = st.mode !== M_CITY && !LIB.open; // 方案库里这几个阀不归我们控制：去掉蓝环、蓝框
  HX.v.userData.tag.element.classList.toggle("tag-ctrl", st.mode !== M_CITY && !LIB.open);
  for (const v of [...GEO_VALVES, CITY_VALVE]) {
    if (v.userData.ring) v.userData.ring.visible = !LIB.open;
    v.userData.tag.element.classList.toggle("tag-ctrl", !LIB.open);
  }
  RAD.emissiveIntensity = 0.22 + 0.06 * Math.sin(performance.now() / 500); // 暖气片泛着暖光
  for (const u of [ASHP, HTP]) u.rotors.forEach((rt) => (rt.rotation.y += 9 * dt));
  for (const air of AHU_AIR) air(dt, true);
  AHU.wheel.rotation.z += dt * 8;
  for (const u of FCUS) {
    u.air(dt, true);
    u.led.material.emissiveIntensity = 2;
  }
  layoutRows(st.mode);
  for (const f of POWER) f(); // 柜里 W01P ↔ 30W开关电源的线（按刚排好的位置）
  for (const s of SOURCES) {
    s.k = ease(s.k, s.show(st) ? 1 : 0, dt, 0.22);
    const k = s.k < 0.5 ? s.k * 2 * 0.9 : 0.9 + 0.1 * Math.sin(((s.k - 0.5) / 0.5) * Math.PI) + (s.k - 0.5) * 0.2;
    s.g.scale.setScalar(Math.max(k, 0.001));
    s.g.visible = s.k > 0.02;
    if (s.tag) s.tag.userData.hidden = s.k < 0.6;
  }
  srcRow()?.toggleAttribute("hidden", !st.wc || st.mode === M_RAD);
});
// ---------- 右侧设备索引：一行一个重要设备 / 设备组，点一下镜头从正面飞过去（控制柜会开门）；only = 只在这些方案出现（同 14 / 16） ----------
{
  const FRONT = [0, 0.3, 1];
  const fly = (root, dist) => X.focusOn({ root, dir: new THREE.Vector3(...FRONT).normalize(), dist, lift: 0 });
  const spot = (c, sz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...sz)); m.visible = false; m.position.set(...c); world.add(m); return m; };
  const openCab = (cab) => { const e = cab.g.userData.focus; if (cab.open) e.action(); e.action(); };
  const LIST = [
    ["B1 · 机房"],
    ["燃气锅炉", () => fly(BOILER, 9), { only: [M_DIRECT, M_BOILER] }],
    ["地源热泵主机", () => fly(IDX.geo, 9), { only: [M_GEO] }],
    ["地埋管", () => fly(IDX.field, 7), { only: [M_GEO] }],
    ["主机进出口电动阀", () => fly(IDX.gv, 5), { ours: true, only: [M_GEO] }],
    ["锅炉循环泵", () => fly(IDX.bp, 6), { only: [M_BOILER] }],
    ["市政热力入口", () => fly(spot([-6.2, 1.4, 1.7], [3, 1.6, 1.2]), 8), { only: [M_CITY] }],
    ["市政来水调节阀", () => fly(CITY_VALVE, 4), { ours: true, only: [M_CITY] }],
    ["板式换热器", () => fly(IDX.hx, 7), { only: [M_BOILER, M_CITY] }],
    ["一次侧调节阀", () => fly(HX.v, 4), { ours: true, only: [M_BOILER] }],
    ["供暖循环泵（一对）", () => fly(spot([(HP[0].x + HP[1].x) / 2, 0.5, HP[0].z], [3.6, 1, 0.8]), 7)],
    ["定压膨胀罐", () => fly(IDX.tank, 5)],
    ["控制柜", () => openCab(CAB), { ours: true }],
    ["屋面"],
    ["空气源热泵 · 常开辅助", () => fly(ASHP.g, 9)],
    ["室外 4G 温湿度", () => fly(IDX.pole, 4), { ours: true }],
    ["楼上末端"],

    ["2F 风机盘管", () => fly(spot([-2, F2 + 2.6, -1], [9, 0.6, 1.5]), 13)],
    ["1F 风柜", () => fly(IDX.ahu, 8)],
    ["暖气片楼", null, { only: [M_RAD] }],
    ["高温型空气源热泵", () => fly(IDX.htp, 8), { only: [M_RAD] }],
    ["燃气锅炉（B1）", () => fly(IDX.rb2, 9), { only: [M_RAD] }],
    ["锅炉循环泵", () => fly(IDX.rbp, 6), { only: [M_RAD] }],
    ["暖气片（两层）", () => fly(spot([(SX0 + SX1) / 2, (F1 + F2) / 2 + 1, ZW], [6, 4, 0.4]), 14), { only: [M_RAD] }],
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
    return { el, only: opt.only ?? MAIN_MODES };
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
// ---------- 方案库：场景都摆好以后再建（plans/pumps.js 要用循环泵、总管、热源的位置），界面是 plan-library.js ----------
const SITE = {
  wallZ: Z0, trayY: YW, trayZ: TZ,
  cc: { x: 0.45, y: 1.45 }, nb: { x: 1.5, y: 1.6 }, // 客户原有的水泵配电柜、新加的飞奕箱（它东边）：后墙中段，前面没有竖管挡着（循环泵回水竖管在 x 3.5），比 1.2 m 那根横管高
  pumps: HP.map((p) => ({ x: p.x, z: p.z, g: p.g, ready: p.ready, motor: [motorX(p), 0.6, p.z] })),
  sup: { at: [1.2, YHS + R, ZC], name: "供暖供水" }, ret: { at: [5.6, YHR + R, ZRT], name: "供暖回水" },
  sensorScale: 1.3, sensorDip: 0.06,
  heat: { boiler: { at: [BX - 0.7, 2.12, BZ + 0.35] }, city: { at: [-6.2, 1.3, 2.1] }, ground: { at: [BX - 0.55, 1.4, BZ + 0.58] } }, // FQ31 接到哪：锅炉控制面板 / 热力入口（热量表）/ 热泵主机控制屏
  heatBox: { boiler: [[BX - 1.7, 0, BZ - 0.9], [BX + 1.6, 2.8, BZ + 0.9]], city: [[-8, 0.5, 0.9], [-3.8, 2.9, 2.6]], ground: [[BX - 1.6, 0, BZ - 0.8], [BX + 1.6, 2.6, BZ + 0.9]] },
  heatTagAt: [-4.6, 2.95, BZ + 0.9], noteAt: [0.6, 2.7, 1.8], cloudAt: [X1 + 2.2, 6.2, 0.6], /* 云平台：楼东边外面、半空（11-13 用户：放在楼里看着像在内部，要放到画面侧面） */
  valve: { at: [-4.8, YS_CITY + 0.5, ZS_CITY] }, valveBox: [[-5.5, 0.9, 0.9], [-4.1, 2.6, 1.9]],
  rooms: [{ at: [-4.6, F2 + 1.5, Z0 + 0.01], name: "2F 办公室 A" }, { at: [-0.8, F2 + 1.5, Z0 + 0.01], name: "2F 办公室 B" }],
  roomsBox: [[-6.4, F2 + 0.6, Z0 - 0.05], [0.6, F2 + 2.2, -1.6]],
  b1: [[-8, 0, -3.05], [8, 3.9, 3]], pumpsBox: [[1.2, 0, 0.2], [5.7, 2.0, 1.8]],
  roof: { y: ROOF, ashp: ASHP, unitsAt: [[-1.4, -1.4], [-4.8, -1.4], [6.0, -1.0]], boxAt: [0.4, -2.55], feedX: -0.7 },
  H_S, H_R,
  // 方案库「送排风联动」（plans/fan.js）：锅炉电控箱运行信号出线口、送风机（后墙低处）、排风机和可燃气体探测器（后墙高处）、风机配电箱（客户原有）、新加飞奕箱
  fan: { boilSig: [BX + 0.55, 1.55, BZ + 0.69], sf: [-3.6, 0.75], pf: [-6.7, 3.0], det: [-7.45, 3.25], ob: [-2.4, 1.1], nb: [-1.6, 1.2] },
};
const A_LIB = buildLibF(X, { world, SITE, LIBFLOW });
const LIBUI = mountLibrary(X, { A: A_LIB, retro: RETRO, title: "供暖场景" });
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
