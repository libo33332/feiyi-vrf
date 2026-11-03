// 场景 09：直膨机控制。三层办公楼（1F、2F 办公，3F 会议室），每层吊顶里一台风管送风式直膨机（冷媒直接在内机盘管里蒸发，不走冷冻水），
// 屋面三台外机，冷媒铜管（气管粗、液管细）走东头管井。每层墙上原有一台线控器；
// 方案 1：每层加一台 B25LG（接在线控侧，和原线控器主从共存），人员活动区放一台 4G 温湿度计，读数上云，云端按人员区温度给 B25LG 下设定；
// 方案 2：再在 1F 本地控制箱里加 FQ12，通讯线连到各层 B25LG，在现场按人员区温度闭环控制，断网照常运行，联网后同步到云端。
// 依据：B25LG 与原线控共存的前提是空调支持主从线控（产品库 02）；4G 温湿度断网时怎样把读数交给 FQ12 待核（行业基础调研）。
// 教学示意参数：设定 26 ℃；吊顶回风比人员区高约 2 ℃（热空气上浮）；云端约 5 分钟调一次，人员区波动约 ±1.5 ℃；本地约 30 秒一次，约 ±0.5 ℃；
// 每台直膨机制冷时耗电约 2.5 kW（按负荷系数 0.8～1.2）；断网后方案 1 的 B25LG 收不到云端指令，机组按自己的回风温度控制，人员区偏冷约 2 ℃、多耗电约 15%。
import { createExhibit, modesOf, ease, clamp, THREE } from "./kit/exhibit-kit.js";
import { M as MAT, REFRIG, CABLE, building, outdoorUnit, ductedUnit, officeDesk, duct, tee, pipe, block, box, cyl, mat, label } from "./kit/equipment.js";

// 方案名、卖给谁、产品读 data/scenarios.json（矩阵）。各方案在这个场景里的做法：
//   方案 1：4G 温湿度把人员区温度传到云端，云端按人员区温度和日程给 B25LG 下开关机、设定温度；断网时云端指令下不去
//   方案 2：FQ12 在现场按人员区温度闭环、按日程开关机；断网照常运行，联网后同步到云端
const MODES = modesOf("直膨机控制");
const fmt = (v, d = 1) => v.toFixed(d);

const SET = 26, STRAT = 2, KW = 2.5;
const FLOOR_NAMES = ["1F · 办公", "2F · 办公", "3F · 会议室"];
const LOAD = [1.0, 0.8, 1.2];
let T = 0; // 场景时钟（秒），温度波动用

function solve(st) {
  const local = st.mode === 2;
  const ctrl = local ? "local" : st.cloud ? "cloud" : "lost";
  const on = LOAD.map(() => (st.work ? true : ctrl === "lost")); // 下班：云端或本地按日程关机；方案 1 断网时关机指令下不去
  const swing = ctrl === "local" ? 0.5 : 1.5;
  const period = ctrl === "local" ? 6 : 18;
  const occ = on.map((o, i) => {
    if (!o) return 29.5 + i * 0.3; // 关机：人员区慢慢热上去
    if (ctrl === "lost") return SET - STRAT + 0.3 * Math.sin((T + i * 3) / 4); // 断网：按机组自己的回风控制，人员区偏冷
    return SET + swing * Math.sin(((T + i * 4) / period) * Math.PI * 2);
  });
  const ret = occ.map((t, i) => t + (on[i] ? STRAT : 0.8));
  const kw = on.map((o, i) => (o ? KW * LOAD[i] * (ctrl === "lost" ? 1.15 : 1) : 0));
  const wasted = on.map((o) => o && !st.work);
  return { ctrl, on, occ, ret, kw, wasted, swing, total: kw.reduce((a, b) => a + b, 0) };
}

const X = createExhibit({
  modes: MODES,
  state: { work: true, cloud: true, ids: true },
  view: { pos: [18, 15, 36], target: [0.8, 6.6, 0] },
  inputs: [
    { type: "button", key: "work", label: "时段", on: "上班时间（点击切到下班）", off: "下班后（点击切到上班）" },
    { type: "button", key: "cloud", label: "云端连接", on: "在线（点击断网）", off: "断网中（点击恢复）" },
    { type: "button", key: "ids", label: "编号", on: "显示（点击关闭）", off: "关（点击显示）" },
  ],
  legend: ["冷媒管", "送风", "通讯线", ["云端数据", "#3fb6ff"], ["本地数据", "#2fbf71"]],
  solve: (st) => {
    const r = solve(st);
    const screens = {
      cloud: st.cloud ? "在线" : "断开",
      fq12: st.cloud ? "本地闭环 · 已同步" : "本地闭环 · 断网自治",
    };
    r.on.forEach((o, i) => {
      screens[`b${i}`] = o ? `开 · 设定 ${SET} ℃` : "关";
      screens[`t${i}`] = `${fmt(r.occ[i])} ℃`;
      screens[`r${i}`] = `${fmt(r.ret[i])} ℃`;
      screens[`u${i}`] = o ? "运行" : "停机";
    });
    return { ...r, flowSpeed: r.on.some(Boolean) ? 1 : 0, screens };
  },
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

// ---------- 产品高亮：一圈会呼吸的光环，屏幕上大小固定（远看也找得到），跟着产品一起装上 / 拿走 ----------
const HALO_TEX = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  g.strokeStyle = "#1f65ff";
  g.lineWidth = 10;
  g.beginPath();
  g.arc(64, 64, 52, 0, Math.PI * 2);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const HALOS = [];
function halo(parent, at) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO_TEX, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false }));
  s.position.set(...at);
  s.renderOrder = 12;
  s.raycast = () => {}; // 不挡点击
  parent.add(s);
  HALOS.push(s);
  return s;
}

// ---------- 楼体：三层办公，无地下室；东头管井走冷媒立管 ----------
const FLOORS = [0, 3.3, 6.6];
const ROOF = 9.9;
const X0 = -6, X1 = 8;
building(world, { x0: X0, x1: X1, floors: FLOORS.map((y) => ({ y })), roof: ROOF, b1: false });
FLOOR_NAMES.forEach((t, i) => label(world, t, [X0 - 0.2, FLOORS[i] + 0.35, 3.1], "tag tag-floor"));
label(world, "屋面 · 直膨机外机", [X0 - 0.2, ROOF + 0.35, 3.1], "tag tag-floor");

// 管井（东头，后墙角）：隔墙 + 检修门
const SX = 6.7;
FLOORS.forEach((y) => {
  block(world, [SX, y, -3], [SX + 0.08, y + 3.05, -1.6], MAT.wall);
  block(world, [SX, y, -1.68], [X1, y + 3.05, -1.6], MAT.wall);
  block(world, [SX + 0.08, y + 0.05, -1.6], [SX + 0.9, y + 2.1, -1.585], MAT.panel); // 检修门
});
label(world, "冷媒管井", [SX + 0.6, FLOORS[0] + 2.4, -1.4], "tag tag-dim");

// 冷媒管：气管（粗）走 pts，液管（细）整体错开，任何走向上两根都不重叠
const OFF = [0.06, -0.07, 0.06];
const shift = ([x, y, z]) => [x + OFF[0], y + OFF[1], z + OFF[2]];
function refrig(pts, circuit) {
  pipe(world, pts, 0.03, REFRIG, { circuit });
  pipe(world, pts.map(shift), 0.018, REFRIG, { circuit });
}

// ---------- 各层：吊顶内风管送风式直膨机 + 送风管 + 散流器 + 回风口，原线控器 + B25LG，人员区 4G 温湿度 ----------
const UX = 0.6, UZ = -2.3; // 内机位置
const WCX = 2.4, B25X = 2.95, SENSX = -3.6; // 原线控器、B25LG（后墙东侧，靠门）、4G 温湿度立杆（办公区西侧）
const UNITS = FLOORS.map((y, i) => {
  // 家具：1F、2F 办公桌，3F 会议桌
  if (i < 2) for (const x of [-5.6, -1.8]) for (const z of [-0.6, 1.4]) officeDesk(world, x, y, z);
  else {
    block(world, [-4.8, y + 0.72, -0.4], [0.2, y + 0.76, 1.4], MAT.wood);
    for (const [x, z] of [[-4.7, -0.3], [0.1, -0.3], [-4.7, 1.3], [0.1, 1.3]]) box(world, [0.05, 0.72, 0.05], [x, y + 0.36, z], MAT.steel);
    for (const x of [-4.2, -3.1, -2.0, -0.9]) for (const z of [-0.8, 1.9]) box(world, [0.45, 0.45, 0.45], [x, y + 0.22, z], MAT.fabric);
  }
  const u = ductedUnit(world, [UX, y, UZ], { slabUnder: 3.3 - 0.33 });
  u.tagObj = tag(u.g, `${i + 1}F 直膨机内机 <b data-screen="u${i}"></b>`, [0, 0.55, 0.5], "tag tag-main");
  focusable(u.g, { dir: [0.3, -0.25, 1], dist: 3.2, lift: -0.3, tag: u.tagObj });
  // 送风管：从内机前面接出，沿吊顶往西到办公区，两个散流器；回风口在内机东侧吊顶上
  const yd = y + 2.75;
  duct(world, [[UX - 0.4, yd, UZ + 0.9], [UX - 0.4, yd, 0.3], [-4.6, yd, 0.3]], [0.5, 0.25]);
  const airs = [airFlow(u.outlet)];
  for (const x of [-1.8, -4.2]) {
    block(world, [x - 0.3, y + 2.6, 0.0], [x + 0.3, y + 2.62, 0.6], MAT.dark, { cast: false });
    airs.push(airFlow([x, y + 2.6, 0.3], { width: 0.5, dir: [0, 0, 1], drop: 1.6 }));
  }
  block(world, [UX + 0.9, y + 2.6, UZ - 0.25], [UX + 1.5, y + 2.62, UZ + 0.35], mat("#7d858c"), { cast: false }); // 回风口
  const retTag = tag(world, `回风口（吊顶） <b data-screen="r${i}"></b>`, [UX + 1.2, y + 2.45, UZ + 0.05], "tag tag-dim");
  // 原线控器（86 盒，白壳黑屏）+ B25LG（方案 1、2 都有），装在后墙 1.4 m 高
  const wc = new THREE.Group();
  wc.position.set(WCX, y + 1.4, -2.98);
  world.add(wc);
  box(wc, [0.086, 0.12, 0.02], [0, 0, 0.01], MAT.white);
  box(wc, [0.06, 0.045, 0.004], [0, 0.02, 0.021], mat("#1b2026", { rough: 0.3 }));
  const wcTag = tag(wc, "原线控器", [0, 0.2, 0.05], "tag tag-dim");
  focusable(wc, { dir: [0.2, 0.1, 1], dist: 0.9, tag: wcTag });
  const b = piece("B25LG");
  b.position.set(B25X, y + 1.32, -2.99);
  b.add(X.product("B25LG", 3.0));
  halo(b, [0, 0.13, 0.05]);
  b.userData.tag = tag(b, `B25LG <b data-screen="b${i}"></b>`, [0, 0.46, 0.05], "tag tag-hl");
  focusable(b, { dir: [0.1, 0.1, 1], dist: 1.0, tag: b.userData.tag });
  // 内机 → 线控器 / B25LG 的线控线：吊顶上方沿后墙走，再贴墙落下
  const top = y + 2.9;
  pipe(world, [[UX + 0.3, top, UZ - 0.2], [UX + 0.3, top, -2.92], [WCX, top, -2.92], [WCX, y + 1.47, -2.92]], 0.008, CABLE);
  pipe(world, [[WCX, top, -2.92], [B25X, top, -2.92], [B25X, y + 1.55, -2.92]], 0.008, CABLE);
  // 4G 温湿度：装在办公区中间的立杆上（离地约 1.2 m，人员活动区），测人真正感受到的温度
  const t = piece("4G温湿度");
  t.position.set(SENSX, y, 0.55);
  cyl(t, 0.02, 1.1, [0, 0.55, 0], MAT.steel, { segments: 10 });
  block(t, [-0.15, 0, -0.15], [0.15, 0.03, 0.15], MAT.dark);
  const tm = X.product("4G温湿度", 2.8);
  tm.position.set(0, 1.1, 0.03);
  t.add(tm);
  halo(t, [0, 1.3, 0.05]);
  t.userData.tag = tag(t, `4G 温湿度 · 人员区 <b data-screen="t${i}"></b>`, [0, 1.75, 0], "tag tag-hl");
  focusable(t, { dir: [0.3, 0.5, 1], dist: 1.4, tag: t.userData.tag });
  // 冷媒管：内机东侧接出 → 吊顶上方沿后墙往东 → 管井立管 → 屋面
  const xr = SX + 0.25 + 0.2 * i, yc = y + 3.0 - 0.06 * i;
  refrig([[UX + 0.6, y + 2.8, UZ], [UX + 0.9, y + 2.8, UZ], [UX + 0.9, yc, UZ], [UX + 0.9, yc, -2.75], [xr, yc, -2.75], [xr, ROOF + 0.3, -2.75]], `u${i}`);
  return { ...u, airs, retTag, b, t, xr, wc };
});

// ---------- 屋面：三台直膨机外机（侧出风），冷媒管从管井上来接到外机背后 ----------
const ODUS = [0.0, 2.2, 4.4].map((x, i) => {
  block(world, [x - 0.65, ROOF, -0.75], [x + 0.65, ROOF + 0.12, 0.05], MAT.conc);
  const o = outdoorUnit(world, [x, ROOF + 0.12, -0.35], { w: 1.1, h: 1.25, d: 0.45, fans: 2 });
  o.tagObj = label(o.g, `${i + 1}F 外机`, [0, 1.6, 0], i ? "tag tag-dim" : "tag tag-main");
  focusable(o.g, { dir: [0.2, 0.35, 1], dist: 3.2, tag: o.tagObj });
  const xr = UNITS[i].xr;
  refrig([[xr, ROOF + 0.3, -2.75], [xr, ROOF + 0.3 + 0.12 * i, -2.75], [xr, ROOF + 0.3 + 0.12 * i, -1.2 + 0.0 * i], [x + 0.2, ROOF + 0.3 + 0.12 * i, -1.2], [x + 0.2, ROOF + 0.45, -1.2], [x + 0.2, ROOF + 0.45, -0.6]], `u${i}`);
  return { ...o, v: 0 };
});
label(world, "冷媒立管", [SX + 0.6, ROOF + 1.1, -2.75], "tag tag-dim");

// ---------- 方案 2：1F 本地控制箱（FQ12），通讯线沿管井上到各层 B25LG ----------
const CAB = cabinet({ at: [5.6, 1.0, -3 + 0.12], w: 0.55, h: 0.65, d: 0.22, plate: ["本地闭环", "控制箱"], name: "本地控制箱" });
const FQ = din(CAB, "FQ12", [0, 0.16], { scale: 2.6, text: `FQ12 本地策略 <b data-screen="fq12"></b>`, labelAt: [0, 0.42, 0.2] });
FQ.userData.label.element.className = "tag tag-hl";
halo(FQ, [0, 0.1, 0.12]);
X.toggle(CAB, true); // 控制箱门默认开着，FQ12 露出来
const fqTag = label(CAB.g, "FQ12 本地策略", [0, 1.6, 0.15], "tag tag-hl");
CAB.tag.userData.hidden = true; // 门一直开着，柜子自带的「点击关门」标签不显示 // 远看也显示（柜内标签只在走近时出现）
const BUS = new THREE.Group();
world.add(BUS);
{
  const xb = 6.35;
  pipe(BUS, [[5.6, 1.65, -2.92], [5.6, 2.9, -2.92], [xb, 2.9, -2.92], [xb, FLOORS[2] + 2.9, -2.92]], 0.012, CABLE);
  FLOORS.forEach((y) => pipe(BUS, [[xb, y + 2.9, -2.92], [B25X + 0.12, y + 2.9, -2.92], [B25X + 0.12, y + 1.56, -2.92]], 0.01, CABLE));
  label(BUS, "FQ12 → 各层 B25LG 通讯线", [3.0, FLOORS[0] + 2.95, -2.7], "tag tag-dim");
}

// ---------- 数据流：小光点沿路径走（屏幕上大小固定，拉近也不变大）；云端蓝、本地绿，断网时云端那几条变灰停住 ----------
// 方案 1：各层 4G 温湿度竖直往上 → 云平台；云平台竖直往下 → 各层 B25LG（同一竖线上的几层重合成一条，画面不乱）
// 方案 2：FQ12 沿通讯线 → 各层 B25LG；4G 温湿度 → FQ12（直线，示意本地读数，接法待核）；FQ12 沿管井 → 云平台同步
const CLOUD = [1, ROOF + 3.2, 0];
const cloudTag = label(world, `☁ 云平台 <b data-screen="cloud"></b>`, CLOUD, "tag tag-main");
const C_CLOUD = new THREE.Color("#3fb6ff"), C_LOCAL = new THREE.Color("#2fbf71"), C_OFF = new THREE.Color("#9aa0a6");
const DOT_TEX = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(32, 32, 28, 0, Math.PI * 2);
  g.fill();
  return new THREE.CanvasTexture(c);
})();
const SENSOR = (y) => [SENSX, y + 1.2, 0.6], B25 = (y) => [B25X, y + 1.45, -2.93], FQP = [5.6, 1.36, -2.82];
const LINKS = [];
function link(pts, kind, show) {
  const P = pts.map((v) => new THREE.Vector3(...v));
  const L = [0];
  for (let k = 1; k < P.length; k++) L.push(L[k - 1] + P[k].distanceTo(P[k - 1]));
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P), new THREE.LineBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
  line.renderOrder = 10;
  const dots = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(6), 3)), new THREE.PointsMaterial({ size: 8, sizeAttenuation: false, map: DOT_TEX, alphaTest: 0.5, transparent: true, depthTest: false, depthWrite: false }));
  dots.renderOrder = 11;
  world.add(line, dots);
  LINKS.push({ P, L, kind, show, line, dots, t: Math.random(), on: 0 });
}
function along(Lk, u) {
  const d = u * Lk.L[Lk.L.length - 1];
  let k = 1;
  while (k < Lk.L.length - 1 && Lk.L[k] < d) k++;
  const f = (d - Lk.L[k - 1]) / (Lk.L[k] - Lk.L[k - 1] || 1);
  return Lk.P[k - 1].clone().lerp(Lk.P[k], f);
}
const TOPY = ROOF + 1.6;
FLOORS.forEach((y) => {
  const s = SENSOR(y), b = B25(y);
  link([s, [s[0], TOPY, s[2]], CLOUD], "cloud", (st) => st.mode === 1);
  link([CLOUD, [b[0], TOPY, b[2]], b], "cloud", (st) => st.mode === 1);
  link([FQP, [5.6, 2.9, -2.82], [6.35, 2.9, -2.82], [6.35, y + 2.9, -2.82], [B25X + 0.12, y + 2.9, -2.82], b], "local", (st) => st.mode === 2);
  link([s, FQP], "local", (st) => st.mode === 2);
});
link([FQP, [6.35, FQP[1], -2.82], [6.35, TOPY, -2.82], CLOUD], "sync", (st) => st.mode === 2);
function updateLinks(dt, st) {
  for (const Lk of LINKS) {
    const live = Lk.kind === "local" || st.cloud;
    Lk.on = ease(Lk.on, Lk.show(st) ? 1 : 0, dt, 0.35);
    const color = !live ? C_OFF : Lk.kind === "local" ? C_LOCAL : C_CLOUD;
    Lk.line.material.color.copy(color);
    Lk.line.material.opacity = (live ? 0.45 : 0.2) * Lk.on;
    Lk.line.visible = Lk.on > 0.02;
    Lk.dots.visible = Lk.line.visible && live;
    if (!Lk.dots.visible) continue;
    Lk.t = (Lk.t + dt * (Lk.kind === "local" ? 0.35 : 0.18)) % 1;
    const pos = Lk.dots.geometry.attributes.position;
    for (let k = 0; k < 2; k++) pos.setXYZ(k, ...along(Lk, (Lk.t + k / 2) % 1).toArray());
    pos.needsUpdate = true;
    Lk.dots.material.color.copy(color);
    Lk.dots.material.opacity = Lk.on;
  }
}

// ---------- 右上角看板 ----------
const board = document.createElement("aside");
board.className = "eff-board";
document.body.appendChild(board);
let boardKey = "";
function updateBoard(r, st) {
  const rows = FLOOR_NAMES.map((n, i) => `<tr class="${r.wasted[i] ? "bad" : ""}"><td>${n.replace(" · ", " ")}</td><td><b>${fmt(r.occ[i])}</b> ℃</td><td>${fmt(r.ret[i])} ℃</td><td>${r.on[i] ? (r.wasted[i] ? "下班未关" : "运行") : "停机"}</td></tr>`).join("");
  const where = r.ctrl === "local" ? "现场 FQ12（约 30 秒一次）" : r.ctrl === "cloud" ? "云平台（约 5 分钟一次）" : "云端断开 · 指令下不去";
  const note = r.ctrl === "lost"
    ? "断网后 B25LG 收不到云端指令：上班时机组按自己的回风温度控制，人员区偏冷；下班后关机指令也下不去"
    : r.ctrl === "local"
      ? `FQ12 在现场按人员区温度调设定、按日程开关机，${st.cloud ? "数据同步到云平台" : "断网照常运行，联网后再同步"}`
      : "4G 温湿度把人员区温度传上云，云平台按温度和日程给 B25LG 下指令";
  const html = `
    <div class="eb-h">直膨机控制 · 按人员区温度</div>
    <table class="dx-table"><tr><th>楼层</th><th>人员区</th><th>回风</th><th>状态</th></tr>${rows}</table>
    <div class="eb-row"><span>控制在哪儿跑</span><b>${where}</b></div>
    <div class="eb-row"><span>人员区温度波动</span><b>${r.ctrl === "lost" ? "偏冷约 2 ℃" : `±${fmt(r.swing, 1)} ℃`}</b></div>
    <div class="eb-row"><span>直膨机电功率</span><b>${fmt(r.total, 1)} kW</b></div>
    <div class="eb-find"><b>${r.ctrl === "lost" ? "⚠ " : ""}说明</b>${note}</div>
    <div class="eb-find"><b>为什么要测人员区</b>回风口在吊顶，热空气往上浮，回风比人员区高约 ${STRAT} ℃；只按回风控制，人员区会被吹得偏冷</div>
    <div class="eb-note">教学示意数据</div>`;
  if (html !== boardKey) board.innerHTML = boardKey = html;
}

// ---------- 编号：每个标签前加 #n；等模型加载完，按「楼层从下到上 → 从西到东 → 从后到前」统一排号，每次打开都一样 ----------
const IDS = [];
window.__ids = IDS;
let numbered = false;
setTimeout(() => {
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
}, 1500);

// ---------- 动画 ----------
onFrame((dt, r, st) => {
  T += dt;
  CAB.g.visible = st.mode === 2;
  HALOS.forEach((h, k) => h.scale.setScalar(0.026 + 0.006 * Math.sin(T * 3 + k)));
  BUS.visible = st.mode === 2;
  UNITS.forEach((u, i) => {
    u.airs.forEach((air) => air(dt, r.on[i]));
    u.led.material.emissiveIntensity = r.on[i] ? 2 : 0;
    u.tagObj.element.classList.toggle("tag-alarm", r.wasted[i]);
  });
  ODUS.forEach((o, i) => {
    o.v = ease(o.v, r.on[i] ? 12 : 0, dt, 1);
    o.rotors.forEach((rt) => (rt.axis === "z" ? (rt.rotation.z += o.v * dt) : (rt.rotation.y += o.v * dt)));
    o.tagObj.element.classList.toggle("tag-alarm", r.wasted[i]);
  });
  cloudTag.element.classList.toggle("tag-alarm", !st.cloud);
  updateLinks(dt, st);
  updateBoard(r, st);
  document.body.classList.toggle("show-ids", st.ids && numbered);
});
FLOORS.forEach((_, i) => X.flowing(`u${i}`, (r) => r.on[i]));
ODUS.forEach((o, i) => X.running(o.g, (r) => r.on[i]));
UNITS.forEach((u, i) => X.running(u.g, (r) => r.on[i]));
X.start();
