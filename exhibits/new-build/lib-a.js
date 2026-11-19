// 方案库 · A 楼（水冷机组 · 小投资四条）的共用部分（2026-11-09 拆分：每条方案一个文件 plans/a1～a4.js，方便几个窗口并行）。
// 这里放几条方案都要用的三维件、云平台和上云动画、镜头工具、每帧的通用逻辑；每条方案自己的内容（右侧一句话、安装步骤、效果动画、配套清单、
// 本条独有的三维件）写在 plans/aN.js。界面、目录、步骤引擎在 plan-library.js。
// 件的出现规则：方案库的方案（kit 里 lib: true）只显示 userData.lib 里有本方案号的产品件，再看 LIB.installed 里有没有这件的步骤键；
// 非产品件（箱子、线、天线、云、牌子）用 item(步骤键, 方案号列表, ...物体) 登记，每帧按同样的规则开关。
// 数字（出水温度 7 → 8 ℃、变频 50 → 40 Hz、房间 24.5 ℃）都是教学示意，不是实测。
// 这是共用文件：并行开发时只由一个窗口改，其他窗口要加东西先在自己的 plans/aN.js 里加（item() 登记、本条的 tick）。
import { THREE } from "./kit/exhibit-kit.js";
import { pipe, block, cyl, label, mat, M as MAT, SUP, RET } from "./kit/equipment.js";
import { waves, link, pulse, BLUE } from "./signals.js";
import { W01G_AT, w01gLeds, redrawScreen } from "./chiller-panels.js";
import { led } from "./parts.js";
import { SCREEN } from "./chiller-cabs.js";
import { sprite, drawCloud, drawWeather, drawMini } from "./lib-icons.js";
import { ductTrace } from "./plans/fq24-ctl.js";
import { loc, loc1, B1, PD } from "./plans/loc-tag.js";
import { createGuide } from "./fx-guide.js";
import a1, { META as M1 } from "./plans/a1.js";
import a2, { META as M2 } from "./plans/a2.js";
import a3, { META as M3 } from "./plans/a3.js";
import a4, { META as M4 } from "./plans/a4.js";
import a5, { META as M5 } from "./plans/a5.js";
import a6, { META as M6 } from "./plans/a6.js";
import a7, { META as M7 } from "./plans/a7.js";
import a8, { META as M8 } from "./plans/a8.js";
import a9, { META as M9 } from "./plans/a9.js";
import a10, { META as M10 } from "./plans/a10.js";
import a13, { META as M13 } from "./plans/a13.js";

// 水冷机组每条方案一个文件（键是索引序号）：1～4 小投资，5～8 中投资，9、10 大投资，13 非节能（11、12 原文空着，没有文件）。
// 方案号（mode）是 main.js 方案表里的号，不出按钮：序号 1～4 → 4～7，8 是「改造前 / 只看文字」，序号 5～10、13 → 9～15。方案号要连号，加新文件时接着往后编。
const PLAN_FILES = { 1: [a1, M1], 2: [a2, M2], 3: [a3, M3], 4: [a4, M4], 5: [a5, M5], 6: [a6, M6], 7: [a7, M7], 8: [a8, M8], 9: [a9, M9], 10: [a10, M10], 13: [a13, M13] };
// 轻量打开（网址带 lib=N）只建第 N 条时，还要一起建的条（它借用这些条登记的件、镜头、柜门）。2026-11-12 按 deps() 实测填；
// 改了方案文件、借用了别的条的东西，打开 ?lib=N 时控制台会提示「NEEDS 要补」
// （只写直接借用的，间接的自动带上：第 7 条借第 5 条、第 5 条借第 2 条，打开第 7 条就建 7、5、2）
const NEEDS = { 4: [2], 5: [2], 7: [5], 8: [3, 6, 13], 9: [3, 8], 10: [3] };
const needsOf = (seq, out = new Set()) => {
  for (const q of NEEDS[seq] ?? []) if (!out.has(String(q))) out.add(String(q)), needsOf(q, out);
  return out;
};
export const LIB_MODE = { ...Object.fromEntries(Object.entries(PLAN_FILES).map(([seq, [, m]]) => [seq, m.mode])), base: 8 };
export const LIB_MODES = [
  ...Object.values(PLAN_FILES).map(([, m]) => ({ id: m.mode, name: m.name, products: m.products, hidden: true, lib: true })),
  { id: 8, name: "方案库 · 改造前", products: [], hidden: true, lib: true },
].sort((a, b) => a.id - b.id);
const ALL_LIB = LIB_MODES.map((m) => m.id);
const W_S = [4, 5, 7, 9], ROOM_S = [5, 7, 9], PUMP_S = [6, 7, 9], FQ31_S = [6], ANY_S = [4, 5, 6, 7, 9]; // 9 = 序号 5 机房群控系统（第 4 条的件全用，再加 FQ11）
const GREEN = "#35c46a"; // 485 通讯线：绿色，和原有的深色线区分开（11-10 用户：别画太粗，像水管）。统一粗细：场景里走的线半径 WIRE_R，柜里 0.004，网线 0.009
export const WIRE_R = 0.007;
const ORANGE = "#ffa62b"; // 云平台下发（天气预报、改设定）：橙色飞线，和上云的蓝色分开

// 方案库的运行状态（plan-library.js 写，三维件读）：open 在不在方案库；plan 现在的方案；stage 第几块（1～6）；installed 装好了哪些步骤键；
// anim 这一步正在装的步骤键（按时间「长出来 / 滑到位」，别的直接摆好）；preview ③ 产品半透明；fx 在看效果，fxT 效果放到第几秒，fxDone 放完了；
// handOn 安装时 485 光点来回跑；rowN ⑥ 填的主机台数；fxHold ③ 结果卡还在（演示时钟先不走，第 1～4 条，2026-11-16）
export const LIB = { open: false, installed: new Set(), fx: false, plan: null, anim: new Set(), preview: false, fxT: 0, fxDone: false, fxHold: false, stage: 1, rowN: 2, handOn: false };

export function buildLibA(X, ctx0) {
  const { world, CHLS, CHL_CABS, HDR, DUTY4, FLOORS, ROOF, AX0, Z } = ctx0;
  const duty4Sw = ctx0.duty4Sw ?? []; // 4# 柜门上两台变频器（冷冻泵 1#、2#）各一个转换开关（main.js，照 04 的 pumpStation），set(u)：0 本地、1 远程（飞奕）
  const ITEMS = []; // { objs, schemes, key }
  const CABS = []; // [柜子, 步骤键]：（第一版做法的方案）装上了就开门
  // key：步骤键（装到这一步才出现），或一个返回 true / false 的函数（按演示时间出现，比如 ⑤ 的天气卡片）
  // 谁登记的（2026-11-12）：建每条方案时记下当前条号（共用部分记 0）。各条之间有借用（例如第 4 条用第 2 条登记的客房温湿度 r1、镜头 b2rm3），
  // 轻量打开只建一条时要把它借用的那几条一起建（下面的 NEEDS），建完自查一遍（selfCheck）
  let CUR = 0;
  const BY = { key: {}, door: {}, cam: {} }; // 名字 → Set(条号)
  const SCH = {}; // 条号 → 它登记的件会在哪些方案号里出现
  const note = (kind, k, schemes) => {
    if (typeof k === "string") (BY[kind][k] ??= new Set()).add(CUR);
    if (Array.isArray(schemes)) for (const m of schemes) (SCH[CUR] ??= new Set()).add(m);
  };
  const track = (o) => (Object.keys(o).forEach((k) => note("cam", k)), new Proxy(o, { set: (t, k, v) => (note("cam", String(k)), (t[k] = v), true) }));
  const item = (key, schemes, ...objs) => (note("key", key, schemes), ITEMS.push({ key, schemes, objs }), objs[0]);
  const libPiece = (name, key, schemes, parent) => {
    note("key", key, schemes);
    const g = X.piece(name, parent);
    Object.assign(g.userData, { lib: schemes, libOnly: true, when: () => LIB.installed.has(key), key });
    return g;
  };
  const tagLib = (g, key, schemes) => (note("key", key, schemes), Object.assign(g.userData, { lib: schemes, when: () => LIB.installed.has(key) }));
  const cable = (pts, key, schemes, color = GREEN) => item(key, schemes, pipe(world, pts, WIRE_R, color));
  const updates = []; // 信号动画：(dt, camera, mode) => {}
  // 牌子写位置（plans/loc-tag.js，11-17 用户「标签描述增加位置指引」）：只在方案库小投资第 1～4 条（方案号 4～7）换成「在哪 + 是什么、干嘛用」，
  //   别的条（第 5 条起借了这几块牌）、不开方案库时照原来的字。locSwap(牌, 新字)：牌是 X.tag / din 的名字牌 / label()；
  //   柜子的「点击开门」牌只换前面的柜名（后面的「点击开门 / 关门」由柜门管）。牌里有 data-screen 读数的不能换（换了读数就断了），另建一块
  const LOC_MODES = [4, 5, 6, 7], LOC = [];
  // 开关（2026-11-18 晚，01 中投资 / 大投资 / 非节能几条照小投资第 1～4 条改）：方案写了 std: true，这一条的方案号也算进 LOC_MODES 那几样
  //   （牌子写位置、30W开关电源小字牌收起、② 产品忽闪、④ 卡装 + 线一根根接、点产品卡的说明让开进度卡）。STD_MODES 在下面读完各条方案后填；没写 std 的条照旧
  const STD_MODES = new Set();
  const locOn = (mode) => LOC_MODES.includes(mode) || STD_MODES.has(mode);
  const locSwap = (t, html) => {
    const el = t?.element ?? t;
    if (!el) return t;
    const hint = el.querySelector?.(".hint-open"), tn = hint && el.firstChild?.nodeType === 3 ? el.firstChild : null;
    LOC.push({ el, tn, a: tn ? tn.nodeValue : el.innerHTML, b: html, on: false });
    return t;
  };
  updates.push((dt, camera, mode) => {
    const on = LIB.open && locOn(mode) && LIB.stage !== 5; // ③ 节能效益的牌子归 01-1（演示里另有一套），这里不动
    for (const L of LOC) if (L.on !== on) (L.on = on), L.tn ? (L.tn.nodeValue = on ? L.b : L.a) : (L.el.innerHTML = on ? L.b : L.a);
  });
  // 加装件按时间长出来：anim(步骤键, 方案号列表, set(u), 秒)
  const ANIMS = [];
  const anim = (key, schemes, set, dur = 1.2) => (note("key", key, schemes), ANIMS.push({ key, schemes, set, u: 0, dur, shown: -1 }));

  // ---------- 柜里的细导线（2026-11-13 用户截图：「连接线不要这么粗糙」）----------
  //   共用的 pipe() 是给水管用的：每 6 cm 才取一段、拐角只切 2.4 倍半径，细线拐弯处被拉成斜的一截，还带水流的发光材质。柜里的线用这个：
  //   只沿 x / y / z 走（斜的一段自动拆开，先 x、再 z、最后 y），拐角是圆弧（半径约 3 mm），每 1.5 mm 取一段，普通哑光塑料皮；glow 给 485 这类要显眼的线一点自发光。
  //   wire(父组, 点列, 半径, 颜色, { glow, bend })，默认半径 1.1 mm（照柜里原有导线），返回网格
  const WIRE_MATS = new Map();
  const wireMat = (color, glow) => {
    const k = `${color}|${glow}`;
    if (!WIRE_MATS.has(k)) WIRE_MATS.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...(glow ? { emissive: color, emissiveIntensity: glow } : {}) }));
    return WIRE_MATS.get(k);
  };
  function ortho(points) {
    const out = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const a = out[out.length - 1], b = points[i];
      const moved = [0, 2, 1].filter((k) => Math.abs(b[k] - a[k]) > 1e-5);
      let at = [...a];
      for (const k of moved.slice(0, -1)) (at = [...at]), (at[k] = b[k]), out.push(at);
      if (moved.length) out.push([...b]);
    }
    return out;
  }
  function wire(parent, points, r = 0.0011, color = "#1d1f22", { glow = 0, bend = null } = {}) {
    const pts = ortho(points).map((p) => new THREE.Vector3(...p));
    if (pts.length < 2) { const g = new THREE.Group(); parent.add(g); return g; }
    const path = new THREE.CurvePath();
    let from = pts[0].clone();
    for (let i = 1; i < pts.length; i++) {
      const corner = pts[i];
      if (i === pts.length - 1) { path.add(new THREE.LineCurve3(from, corner)); break; }
      const a = corner.clone().sub(pts[i - 1]), b = pts[i + 1].clone().sub(corner);
      const cut = Math.min(bend ?? Math.max(r * 3, 0.003), a.length() * 0.45, b.length() * 0.45);
      const p0 = corner.clone().sub(a.normalize().multiplyScalar(cut)), p1 = corner.clone().add(b.normalize().multiplyScalar(cut));
      if (from.distanceTo(p0) > 1e-5) path.add(new THREE.LineCurve3(from, p0));
      path.add(new THREE.QuadraticBezierCurve3(p0, corner.clone(), p1));
      from = p1;
    }
    const len = path.getLength();
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, Math.min(900, Math.max(12, Math.ceil(len / 0.0015))), r, 8, false), wireMat(color, glow));
    mesh.userData.wire = true; // ④ 安装接线那一步：从起点往终点长出来（sharedTick 的 growWire）
    parent.add(mesh);
    return mesh;
  }

  // ---------- 开关电源（220V 转 24V）：只用产品库的两款模型（2026-11-12 用户定），不再画盒子，也不再有 50W、120W 这些瓦数 ----------
  //   「30W开关电源」只给 W01P，每台主机一个（和右边清单一样）；「75W开关电源」给别的吃 24V 的产品（FQ24、FQ11、FQ31……），装了这些产品的柜子 / 箱子一个一个。
  //   同一个箱子里既有 W01P 又有 FQ24：W01P 一个 30W + 箱子一个 75W。（11-10 原来的口径：柜里 1～2 件 50W、3 件以上或有 FQ11 120W，作废）
  // psu(父组, [x, y, z], { watt, scale, key, schemes, to, size, label })：[x, y, z] 是电源背面中心（贴安装板时 z = 0），正面朝父组 +z；
  //   watt：30 出 30W 模型，别的数都出 75W 模型（第 8 条还写着 50 / 120，也出 75W）；scale：模型放大倍数，和同一个柜子里的产品一样；
  //   不给 scale 时按 size 的高度折算（老的调用写的是盒子尺寸），都没有就 1 倍。
  //   to：要接 24V 的产品接线点（父组坐标），每个点画红、黑两根线；key：跟着这个步骤键出现（不传就只跟着父组显示）；返回 { g, tag, h }
  //   模型尺寸（1 倍，米）：30W 宽 0.035、高 0.09、深约 0.058；75W 宽 0.032、高 0.129、深约 0.1（src/product-models.js 的注释和实测）
  const PSU_DIM = { 30: { id: "30W开关电源", w: 0.035, h: 0.09, d: 0.058 }, 75: { id: "75W开关电源", w: 0.032, h: 0.129, d: 0.1 } };
  const psuTags = [];
  // io（2026-11-13 用户截图指出接线不对，核了产品库两款模型：顶上是 24V 输出端子「−V +V」，底下是 220V 输入端子「N L」）：
  //   "real"：照模型，220V 的 N（蓝）、L（棕）从底下进，24V 的 −V（黑）、+V（红）从顶上出，往上、横着、再往下接到 to（to 给产品顶上的电源端子）；
  //   "legacy"（默认，原来的画法，进出线是反的）：第 5、7、8 条还在用（第 3、4 条 11-13～11-16 已改成 real），它们自己手画的 220V 进线接在电源顶上，细化那几条时改成 real 再一起改进线
  const clean = (pts) => pts.filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1], p[2] - a[i - 1][2]) > 1e-4);
  //   lead（只管 real）：底下 N、L 两小截引线多长（默认 0.035；0 = 不画，调用方自己从线槽接上来。2026-11-16 第 3、4 条电源装到柜底线槽正上方，引线会挂在线槽盖前面）
  function psu(parent, [x, y, z], { watt = 75, scale = null, key = null, schemes = ANY_S, to = [], size = null, label = true, io = "legacy", lead = 0.035 } = {}) {
    const D = PSU_DIM[watt === 30 ? 30 : 75], k = scale ?? (size ? size[1] / D.h : 1);
    const [w, h, d] = [D.w * k, D.h * k, D.d * k], WR1 = 0.0011 * Math.max(1, k); // 放大了的柜子（⑥ 一排 1.8 倍）线跟着粗一点，远处看得见
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    const m = X.product(D.id, k); // 模型原点在底边中心、背面（和 din 一样），往下挪半个高，让 [x, y, z] 还是电源背面中心
    m.position.set(0, -h / 2, 0);
    g.add(m);
    if (io === "real") {
      if (lead > 0) [["#2457c5", -w * 0.15], ["#8a4b2a", w * 0.25]].forEach(([col, px]) => wire(g, [[px, -h / 2, d * 0.7], [px, -h / 2 - lead, d * 0.7]], WR1, col));
      to.forEach((t, j) => {
        const [tx, ty, tz] = [t[0] - x, t[1] - y, t[2] - z];
        [["#d8322b", w * 0.25, 0], ["#1d1f22", -w * 0.25, 0.004]].forEach(([col, px, dz]) => {
          const yy = Math.max(h / 2 + 0.012, ty + 0.012) + j * 0.008 + dz, zz = d * 0.7 + dz, ex = tx + (col === "#d8322b" ? 0.003 : -0.003);
          wire(g, clean([[px, h / 2, zz], [px, yy, zz], [ex, yy, zz], [ex, ty, zz], [ex, ty, tz]]), WR1, col);
        });
      });
    } else {
    // 220V 进线：棕（L）、蓝（N）从顶上往上引出
    [["#8a4b2a", -w * 0.3], ["#2457c5", 0]].forEach(([col, px]) => wire(g, [[px, h / 2, d * 0.7], [px, h / 2 + 0.035, d * 0.7]], WR1, col));
    // 24V 出线：红（+V）、黑（−V）从底下往下，再横着、竖着接到产品
    const y0 = -h / 2 - 0.012;
    to.forEach((t, j) => {
      const [tx, ty, tz] = [t[0] - x, t[1] - y, t[2] - z];
      [["#d8322b", -w * 0.3, 0], ["#1d1f22", -w * 0.1, 0.004]].forEach(([col, px, dz]) => {
        const yy = y0 - j * 0.008 - dz, zz = d * 0.7 + dz, ex = tx + (col === "#d8322b" ? -0.003 : 0.003);
        wire(g, [[px, -h / 2, zz], [px, yy, zz], [ex, yy, zz], [ex, ty, zz], [ex, ty, tz]], WR1, col);
      });
    });
    }
    const tag = label ? X.tag(g, `${D.id} · 220V 转 24V`, [0, h / 2 + 0.05, d + 0.02], "tag tag-dim tag-lib") : null;
    if (key) item(key, schemes, g, ...(tag ? [tag] : []));
    else if (tag) psuTags.push([g, tag]);
    return { g, tag, h };
  }

  // 客户原有：配电室 4# 柜里的变频器标签，方案库里一直留着（柜内变频器是柜子自己画的，不受方案影响）
  for (const g of X.pieces["变频器"] ?? []) {
    for (let o = g; o; o = o.parent) if (o === DUTY4?.g) { Object.assign(g.userData, { lib: ALL_LIB }); break; }
  }

  // ---------- 30W开关电源（产品库模型，2026-11-12 用户定：每台主机一个 W01P + 一个 30W 导轨电源给它供电）----------
  // 用产品库的模型（X.din），不自己画。两种装法：
  //   - 主机控制柜（柜里只有 W01P）：原来画的「开关电源 50W」原地换成它（见下面 W01），220V 进线、到 W01P 的红黑 24V 线照旧；
  //   - 箱子里还有别的产品（第 5 条方式二机房群控柜；第 1、2、4 条方式二主机旁的小箱见 plans/a1-box.js）：每个 W01P 左边、同一根导轨上一个 30W，红黑 24V 短线接 W01P 顶上；
  //     箱子原来的 50W / 120W 留给别的产品。
  // psu30(柜, [电源中心 x, 电源底边 y], { scale, key, schemes, to: [W01P 中心 x, W01P 顶 y], label })：柜子坐标同 din（安装板 z = 0）；
  //   key：电源、线跟着这个步骤键出现（不传就只跟着柜子）；label：false 不出牌子。返回 { g, objs }（objs：线）
  //   牌子是次要牌（tag-dim），放在电源下面：和 W01P 自己的名字牌挨得近，碰到就让给 W01P（plan-library.js 的 tidy）
  const P30 = { w: 0.035, h: 0.09 }; // 1 倍的宽、高（米，产品库模型）
  const RED = "#d8322b", BLK = "#1d1f22";
  function psu30(cab, [x, y], { scale = 1, key = null, schemes = W_S, to, label = "30W开关电源 · 220V 转 24V" } = {}) {
    const g = X.din(cab, "30W开关电源", [x, y], { scale, text: label || " ", labelAt: [0, -0.022, 0.08] });
    const lb = g.userData.label;
    if (lb) label ? (lb.element.className = "tag tag-dim tag-lib") : (lb.userData.hidden = true, (lb.element.style.display = "none"));
    Object.assign(g.userData, { lib: schemes, libOnly: true, lift: 0.12 });
    if (key) (g.userData.when = () => LIB.installed.has(key)), (g.userData.key = key);
    const objs = [];
    if (to) {
      const [wx, wy] = to, top = y + P30.h * scale, up = Math.max(top, wy) + 0.012;
      for (const [col, dx, dz] of [[RED, -0.005, 0.04], [BLK, 0.005, 0.046]])
        objs.push(wire(cab.inside, [[x + dx, top, dz], [x + dx, up + (dx > 0 ? 0.004 : 0), dz], [wx + dx * 0.8, up + (dx > 0 ? 0.004 : 0), dz], [wx + dx * 0.8, wy, dz]], 0.0011 * Math.max(1, scale), col));
      if (key) item(key, schemes, ...objs);
    }
    return { g, objs };
  }

  // ---------- W01P 装进每台主机自己的控制柜（chiller-cabs.js，照 08 的 W01G）：柜子下部（I/O 板右边、原有端子排左边）加一段导轨卡上 W01P，
  //   485 通讯线（绿色）从 W01P 的 RTU 口接到主控板 485 口，柜顶 4G 吸盘天线。步骤键：rail1 / w1 / w1w / ant1（1# 主机），rail2 / w2 / w2w / ant2（2# 主机）
  //   （2026-11-16 用户：原有柜子里的飞奕产品都装在柜子下部——「原有柜子的东西应该会很多的，有位置一般也都是底下了」；原来在主控板右边、中间线槽上面那一格） ----------
  const W485 = new THREE.MeshStandardMaterial({ color: GREEN, emissive: GREEN, emissiveIntensity: 0.45, roughness: 0.5 });
  const W485_STEP = []; // 各台主机「接 485 这一步」的判断：这一步里 485 线一闪一闪
  updates.push(() => (W485.emissiveIntensity = W485_STEP.some((f) => f()) ? 0.45 + 0.9 * (0.5 + 0.5 * Math.sin(performance.now() / 160)) : 0.45));
  const SPOT_M = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false }); // ② 柜子下部空位的绿框（每帧一闪一闪）
  updates.push(() => (SPOT_M.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(performance.now() / 200))));
  const termTags = []; // ④ 装 W01P + 30W开关电源那一步的端子小字（sharedTick 里按步骤开关）
  const ovCabSpot = () => LIB.plan?.ovCabBlink === false && LIB.way !== "new" && ovNow(); // ④ 总览（方式一、不闪柜子的方案）：主机控制柜里的空位亮出来（ovNow 在下面定义，这里只在每帧调）
  const W01P_LABELS = []; // W01P 名字牌：④ 装它那一步挪到左边，不压顶上那段 24V 线
  // 30W开关电源的名字牌：方案库小投资第 1～4 条（LOC_MODES）里收起（2026-11-18 用户截图圈出 ② 柜底这块：「字也看不清，没必要的话就去掉」）。
  //   灰色小字（tag-dim）贴在柜子底边，看不清；电源是什么、给谁供电，柜顶的配套牌、下面的产品卡片已经写了，② 里电源自己会闪，④ 装的那一步有 L / N / +V / −V 端子小字
  const P30_LBS = [];
  updates.push((dt, cam, mode) => {
    const off = LIB.open && locOn(mode);
    for (const lb of P30_LBS) {
      if (!lb) continue;
      if (off) (lb.userData.hidden = true), (lb.userData.p30Off = true);
      else if (lb.userData.p30Off) (lb.userData.hidden = !!lb.userData.ghostMuted), (lb.userData.p30Off = false); // 收起前要是被虚化藏着，还藏着
    }
  });
  const W01 = CHL_CABS.map((C) => {
    const { cc, ctl, n } = C;
    const byPhase = (ph) => ctl.kit.items.filter((it) => it.phase === ph);
    for (const it of byPhase("rail")) anim(`rail${n}`, W_S, it.set, 0.9);
    for (const it of byPhase("w485")) (it.mesh.material = W485), anim(`w${n}w`, W_S, it.set, 1.8);
    for (const it of [...byPhase("ant"), ...byPhase("antw")]) anim(`ant${n}`, W_S, it.set, 1.2);
    const g = X.din(cc, "W01P", [W01G_AT.x, W01G_AT.y], { scale: W01G_AT.scale, text: `W01P · ${n}# 主机`, labelAt: [0, 0.155, 0.1] });
    Object.assign(g.userData, { lib: W_S, libOnly: true, when: () => LIB.installed.has(`w${n}`), lift: 0.18, key: `w${n}` });
    const leds = w01gLeds(W01G_AT.scale).map((p, k) => led(g, p, ["#52f07a", "#52f07a", "#3fb6ff", "#ff3b2f"][k], { size: [0.0034, 0.0016] }));
    const hand = pulse(cc.g, ctl.rs485, { color: "#b8ffcf", r: 0.0045 }); // 485 线里的通讯光点：方案的 tick 里 W01[i].hand(0～1)
    locSwap(g.userData.label, loc(`${B1} · ${n}# 主机控制柜下部`, "<b>W01P</b>：读主机运行数据、远程改出水温度"));
    item("rule", W_S, locSwap(X.tag(cc.g, `<b>W01P × 1</b> + <b>30W开关电源 × 1</b> · 每台主机一套`, [0, cc.h + 0.42, 0], "tag tag-main tag-lib tag-rule"), loc(`${B1} · ${n}# 主机控制柜下部`, "<b>W01P × 1</b> + <b>30W开关电源 × 1</b> · 每台主机一套"))); // 配套原则牌
    CABS.push([cc, `w${n}`]);
    // 30W开关电源（11-12 用户：每台主机一个，给 W01P 供电）：2026-11-16 和 W01P 一起改到柜子下部，同一段导轨上紧挨着 W01P 右边（中心 x 0.0075），
    //   右边隔 6 mm 就是原有端子排；和 W01P 一样 1 倍（宽 0.035、高 0.09），电源中心对着导轨。原来在主控板和电流模块板下面那块空位（1.2 倍）
    const S30 = W01G_AT.scale, w30 = P30.w * S30, h30 = P30.h * S30, X30 = 0.0075, Y30 = W01G_AT.rail - h30 / 2;
    const p30 = psu30(cc, [X30, Y30], { scale: S30, key: `w${n}`, label: "30W开关电源 · 220V 转 24V" });
    p30.g.userData.label?.position.set(0.012, -0.034, 0.09); // 牌子放电源脚下（头顶是 W01P 的名字牌和中间线槽）
    P30_LBS.push(p30.g.userData.label); // 方案库第 1～4 条里收起（见上面 P30_LBS），别的条照旧显示「30W开关电源 · 220V 转 24V」
    // 接线（11-13 用户：「原有柜子也没体现出 485 连接开关电源」「连接线不要这么粗糙」；核了模型：30W开关电源 220V 的「N L」在底下、24V 的「−V +V」在顶上，
    //   W01P 的电源插头在顶上、485 端子在底下）。2026-11-16 改到柜子下部后重走，横平竖直、互不交叉：
    //   220V：原有端子排第 4、5 只（棕 L、蓝 N）的下口 → 往下 → 往左到电源底下 → 往上接 L、N（N 走外道、低一点，不和 L 交叉）
    //   24V：电源顶上 +V（红）、−V（黑）→ 往上到中间线槽下沿 → 往左到 W01P 上方 → 往下插进 W01P 顶上的电源插头（红在外道、高一点）
    //   485（绿，chiller-panels.js 的 w485）：W01P 底下 485 端子 → 下部竖线槽 → 中间线槽 → 竖线槽 → 主控板 485 口，接 485 那一步加亮
    { const top = Y30 + h30, bot = Y30, WT = W01G_AT.y + 0.135 * W01G_AT.scale, WX = W01G_AT.x;
      const NX = X30 - w30 * 0.15, LX = X30 + w30 * 0.25, VM = X30 - w30 * 0.25, VP = X30 + w30 * 0.25;
      p30.objs.push(
        wire(cc.inside, [[0.0528, 0.087, 0.046], [0.0528, 0.052, 0.046], [LX, 0.052, 0.046], [LX, bot, 0.046]], 0.0011, "#8a4b2a"),
        wire(cc.inside, [[0.0584, 0.087, 0.05], [0.0584, 0.046, 0.05], [NX, 0.046, 0.05], [NX, bot, 0.05]], 0.0011, "#2457c5"),
        wire(cc.inside, [[VM, top, 0.044], [VM, 0.1705, 0.044], [WX + 0.004, 0.1705, 0.044], [WX + 0.004, WT, 0.044]], 0.0011, BLK),
        wire(cc.inside, [[VP, top, 0.04], [VP, 0.1745, 0.04], [WX - 0.004, 0.1745, 0.04], [WX - 0.004, WT, 0.04]], 0.0011, RED),
      );
      // 接线和装产品同一步（2026-11-17 用户：「接线可以同时安装同一产品的，只是接线的准确性得把控」）：④ 这一步先卡好 W01P、30W开关电源，再一根根接线（sharedTick）；
      //   端子上的小字（L / N / +V / −V / 24V 进）见下面 termTags，只在装的这一步出，让人看得清每根线落在哪个端子
      item(`w${n}`, W_S, ...p30.objs);
      termTags.push({ n, key: `w${n}`, tags: [
        [X.tag(cc.inside, "L", [LX, bot - 0.007, 0.06], "tag tag-term"), "220V 火线（棕）"],
        [X.tag(cc.inside, "N", [NX, bot - 0.007, 0.06], "tag tag-term"), "220V 零线（蓝）"],
        [X.tag(cc.inside, "+V", [VP, top + 0.007, 0.06], "tag tag-term"), "24V 正（红）"],
        [X.tag(cc.inside, "−V", [VM, top + 0.007, 0.06], "tag tag-term"), "24V 负（黑）"],
        [X.tag(cc.inside, "24V 进", [WX, WT + 0.008, 0.06], "tag tag-term"), "W01P 电源口"],
        [X.tag(cc.inside, "← 原有端子排 L N 取 220V", [0.098, 0.066, 0.06], "tag tag-term"), "取 220V"], // 放在端子排右下、线往下走的旁边，不盖住线头（11-17 自查放大截图）
      ] }); }
    // 接 485 那一步：485 线自己一闪一闪（W485 自发光，下面 updates 里按步骤调）+ 牌子（11-13：原来另套一根粗亮管，像发光水管，用户截图要更新，去掉了）
    //   线在线槽里那几段看不见：线槽盖板上贴一串绿色虚线标出走向（plans/fq24-ctl.js 的 ductTrace，和第 3、4 条一样），装好 485 以后一直在
    { const zt = cc.inside.position.z + 0.0285;
      const stepW = () => LIB.stage === 4 && !!LIB.plan?.steps?.[window.__lib?.S?.step ?? -1]?.show?.includes(`w${n}w`);
      W485_STEP.push(stepW);
      item(`w${n}w`, W_S, ductTrace(cc.g, [[-0.084, 0.04, zt], [-0.084, 0.189, zt], [-0.046, 0.189, zt], [-0.046, 0.318, zt]], [GREEN], { w: 0.003, dash: 0.01, gap: 0.006 }));
      const t485 = X.tag(cc.inside.parent, "<b>485 线</b>：W01P 底下 485 端子 → 下部竖线槽<br>→ 中间线槽 → 竖线槽 → 主控板 485 口<br>绿色虚线：线在线槽里的走向", [-cc.w / 2 - 0.015, 0.05, zt + 0.05], "tag tag-main tag-lib");
      locSwap(t485, loc(`${B1} · ${n}# 主机控制柜里`, "<b>485 线</b>：W01P 底下 → 线槽（虚线）→ 主控板 485 口"));
      t485.center.set(1, 0.5); // 放在柜子左侧板外面靠下、往左排（11-17 01-1 互查：原来盖在 I/O 板上，正好挡住它讲的那段下部竖线槽和绿线；放高了整页时落在左上角方案小卡底下）
      item(stepW, W_S, t485); }
    // 原厂 DC 24V 电源（灰盒子）11-13 用户定删掉（chiller-panels.js），这里不用再藏
    // ② 现场预设：柜子下部的空位（I/O 板右边、原有端子排左边）一个半透明绿框，一闪一闪（照第 3、4 条 4# 柜的空位；步骤键 w n spot，第 1、2、4 条方式一的 ② 用）
    let spot = null;
    { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.05), SPOT_M);
      spot = m;
      m.position.set(-0.023, 0.1, 0.037);
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: "#1f9a50", toneMapped: false })));
      cc.inside.add(m);
      const st = locSwap(X.tag(cc.inside, "<b>已有：</b>柜子上部装满了 · 下部这里空着", [-0.023, -0.03, 0.08], "tag tag-main tag-lib tag-note"), loc(`${B1} · ${n}# 主机控制柜下部`, "<b>已有空位</b>：上部装满了，W01P 装这里"));
      updates.push((dt, cam, mode) => (st.position.y = LIB.open && locOn(mode) && LIB.stage !== 5 ? 0.05 : -0.03)); // 写了位置变两行：贴在绿框下半截（原来在框下面，② 近景压到讲解条被收起，11-17）
      item(`w${n}spot`, W_S, st);
      // 这块空位 ④ 总览（方式一）也出：方案写了 ovCabBlink: false（不闪柜子，改成气泡指着柜里的安装位，照第 3 条，11-18）时，下面 ovSpot 换浅蓝、透过柜门看得见
      item(() => LIB.installed.has(`w${n}spot`) || ovCabSpot(), W_S, m); }
    W01P_LABELS.push({ n, lb: g.userData.label });
    return { C, cc, ctl, g, leds, hand, n, p30: p30.objs, spot }; // spot：柜子下部的空位（方案拿去当 ④ 总览气泡的目标）
  });
  const c1 = W01[0].cc, c2 = W01[1].cc;
  // 原有设备、柜子的名字牌补位置（不写作用）：主机、主机控制柜 / 配电柜、配电室 4# 柜、4# 柜旁的飞奕箱
  CHLS.forEach((C, i) => C.tagObj && locSwap(C.tagObj, loc1(B1, `离心式冷水机组 ${i ? "2#（备用）" : "1#"}`)));
  CHL_CABS.forEach((C) => { locSwap(C.cc.tag, `${B1} · ${C.n}# 主机控制柜`); locSwap(C.pc?.tag, `${B1} · ${C.n}# 主机配电柜`); });
  // 方案 v2 的 doors 里能写的门名；方案文件用 ctx.door(名, 柜) 再登记自己的柜子（柜子要是 X.cabinet() 建的）
  const DOORS = { c1, c2 };
  const door = (name, cab) => (note("door", name), (DOORS[name] = cab), cab);
  // has485：1# 主机控制柜里原厂主控板的 485 口（绿色端子）一闪一闪 + 说明牌
  const zb = W01[0].ctl.labelAt.port[2] - 0.03;
  const PORT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
  const portGlow = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.054, 0.018), PORT);
  portGlow.position.set(-0.0695, 0.322, zb + 0.005);
  c1.g.add(portGlow);
  item("has485", W_S, portGlow, locSwap(X.tag(c1.g, "已有：主控板 485 通讯口（Modbus）", [-0.07, 0.43, zb + 0.06], "tag tag-main tag-lib"), loc(`${B1} · 1# 主机控制柜里`, "<b>已有</b>：主控板 485 通讯口（Modbus）")));
  // kw：1# 主机功率牌（读数 libKw，方案 fx.kw 里写前后两个值）；out7：「主机出水 7 ℃ · 常年不调」；rec：W01P 产品说明牌（在柜里）
  const CHL_Z = CHLS[0].g.position.z;
  const KW_AT = [CHLS[0].gx + 0.55, 1.75, CHL_Z - 0.75];
  item("kw", W_S, X.tag(world, `<i class="lib-where">B1 机房 · </i>1# 主机功率 <b data-screen="libKw"></b>`, KW_AT, "tag tag-main tag-lib")); // lib-where：只在 ③ 演示中出（kit/fullscreen.css，11-17 用户「标签描述增加位置指引」），① 等照旧
  item("out7", W_S, locSwap(X.tag(c1.g, `主机出水 <b>7 ℃</b> · 常年不调`, [0, c1.h + 0.22, c1.d / 2 + 0.05], "tag tag-main tag-lib tag-warn"), loc1(`${B1} · 1# 主机`, "出水 <b>7 ℃</b> · 常年不调")));
  const recTag = X.tag(c1.g, `<b>W01P 水机控制器</b><br>接主控板 485 口 · 读运行数据<br>远程改出水温度 · 自带 4G 上云<br>30W开关电源供 24V`, [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3], "tag tag-main tag-lib tag-note tag-rec");
  item("rec", W_S, locSwap(recTag, loc(`${B1} · 1# 主机控制柜下部`, "<b>W01P 水机控制器</b>：读主机数据、远程改出水温度，4G 上云")));
  // 写了位置变宽：右边对着锚点往左排（锚点在柜子左边 0.45 m），不压柜里 W01P 的名字牌（11-17 第 1 条 ② 首页嵌着查到）；别的条照旧居中
  updates.push((dt, cam, mode) => { const cx = LIB.open && locOn(mode) && LIB.stage !== 5 ? 1 : 0.5; if (recTag.center.x !== cx) recTag.center.x = cx; });

  // ---------- 3F、4F 客房后墙 1.5 m 各一台 4G 温湿度，下面插座插 24V 电源适配器。步骤键：r1 / r1p（3F）、r2 / r2p（4F） ----------
  // roomRow：某一块（stages[n].roomRow）由方案自己画一排「典型房间」（第 2、4 条 ⑥ 房间数跟着变），这时原来 3F、4F 的件和上云飞线收起
  const roomRow = () => !!LIB.plan?.stages?.[LIB.stage]?.roomRow;
  const ROOMS = [2, 3].map((fi, j) => {
    const y = FLOORS[fi], x = -7.8, key = `r${j + 1}`;
    const g = libPiece("4G温湿度", key, ROOM_S);
    g.userData.when = () => LIB.installed.has(key) && !roomRow();
    g.position.set(x, y + 1.5, -2.96);
    g.add(X.product("4G温湿度", 2.2));
    g.userData.tag = X.tag(g, `${fi + 1}F 客房 · 床头右边墙上 ｜ 4G 温湿度 <b data-screen="libRoom"></b>`, [0, 0.22, 0.05]); // 先写在哪、再写是什么（11-17 用户：标签加位置指引）
    X.focusable(g, { dir: [0.2, 0.1, 1], dist: 1.1, tag: g.userData.tag });
    const kit = new THREE.Group();
    world.add(kit);
    block(kit, [x - 0.043, y + 1.0, -3.0], [x + 0.043, y + 1.086, -2.99], mat("#f4f4f1", { rough: 0.4 })).userData.socket = true; // 86 插座（床头柜上方）；socket：客房原有的，第 2、4 条对比两种温度计时不跟插电款一起变淡（plans/a2-rooms.js）
    block(kit, [x - 0.025, y + 1.01, -2.99], [x + 0.025, y + 1.075, -2.955], mat("#2b2e31", { rough: 0.5 })); // 电源适配器（插 220V 插座，出 24V）
    block(kit, [x - 0.022, y + 1.013, -2.955], [x + 0.022, y + 1.072, -2.953], mat("#4a4f55", { rough: 0.45 })); // 机身正面浅边 + 绿色电源灯（和 01-1 的 a2-rooms.js ⑥ 一排房间画法一致）
    block(kit, [x + 0.01, y + 1.058, -2.953], [x + 0.016, y + 1.064, -2.951], new THREE.MeshBasicMaterial({ color: "#52f07a", toneMapped: false }));
    pipe(kit, [[x, y + 1.075, -2.975], [x, y + 1.38, -2.975]], 0.005, "#1e2124");
    // 11-10 用户：插的是家用 220V 插座。牌子左边对着挂点（tag-from，fullscreen.css），挂点在适配器右边 4 cm：原来牌子以 x + 0.24 为中心，
    //   近景里牌子一百四十多像素宽，左头的「22」压在适配器上（11-16 第二轮复走，01-2）
    label(kit, "220V 插座 · 适配器转 24V", [x + 0.065, y + 1.04, -2.95], "tag tag-dim tag-from");
    kit.userData.when = () => LIB.installed.has(`${key}p`) && !roomRow(); // 方案可以换掉（第 2、4 条对比两种温度计时一直显示，plans/a2-rooms.js）
    item(() => kit.userData.when(), ROOM_S, kit);
    return { g, kit, at: [x, y + 1.62, -2.9] }; // kit 交出去：第 2、4 条两种温度计挂同一处，plans/a2-rooms.js 每帧把 g、kit 挪到床的另一侧（2026-11-17）
  });

  // ---------- 配电室西墙、4# 柜南边的水泵控制箱（FQ24 × 1 + FQ31 + 开关电源），线接 4# 柜变频器；冷冻水供 / 回水总管各一支温度传感器 ----------
  //   11-10 用户删了 1#～3# 落地柜和 6# 半高柜、7# 箱：控制箱从原来 6# 柜上方（z -0.85）挪到 4# 柜南边那段西墙上（4# 柜南沿 z 1.565，箱子 z 1.74～2.26）；x、高度不变（a5.js 按它算网线）
  // 步骤键：pb 控制箱、pbw 控制箱 → 4# 柜的线、tCS / tEV 两支温度传感器、tCSw / tEVw 它们的线、pant 控制箱天线（只有第 3 条有 FQ31，所以只有第 3 条有）
  const PB = { z: 2.0, x: AX0 + 0.11 };
  const pbox = X.cabinet({ at: [PB.x, 1.45, PB.z], rotY: Math.PI / 2, w: 0.52, h: 0.46, d: 0.2, plate: ["水泵", "控制箱"], name: "飞奕箱", near: true, fly: true, rails: [0.1, 0.29] });
  // 箱壳：装了 pb（箱子 + 箱里产品）或 pbBox（只挂空箱子）都显示（11-10 01-2：第 3 条方式二「新加飞奕箱」先挂空箱、下一步再往里卡产品）；箱里产品、开关电源、线仍只跟 pb
  item(() => LIB.installed.has("pb") || LIB.installed.has("pbBox"), PUMP_S, pbox.g);
  door("pbox", pbox);
  CABS.push([pbox, "pb"]);
  // 箱里的东西（2026-11-13 用户：飞奕箱里「单独接线，也要有空气开关、开关电源、FQ24」，照 FQ24 接线图）：只有第 3 条用这个箱子，
  //   空气开关、75W开关电源、FQ24、FQ31、端子排和箱里的线都挪到 plans/a3.js 自己画（步骤键 pb、ppw、pbw、nctl）；这里只留箱壳、门、天线和箱外的线
  const pAnt = [PB.x + 0.05, 1.45 + 0.46 + 0.02, PB.z + 0.2];
  item("pant", FQ31_S, cyl(world, 0.008, 0.2, [pAnt[0], pAnt[1] + 0.1, pAnt[2]], MAT.dark, { segments: 8 }));
  // 飞奕箱顶 → 4# 柜顶（FQ24 的 485 线，进柜后在 plans/a3.js 接变频器）。第 3 条的 4# 柜是挂墙的小柜（main.js 的 lay），落点按柜子实际的顶算，原来的落地柜照旧
  const D4TOP = DUTY4?.lay ? new THREE.Vector3(0.3, DUTY4.h, -DUTY4.d / 2 + 0.13).applyMatrix4((DUTY4.g.updateMatrixWorld(true), DUTY4.g.matrixWorld)) : new THREE.Vector3(AX0 + 0.16, 2.2, 1.09);
  const PBW_Y = Math.max(2.36, D4TOP.y + 0.16) - (DUTY4?.lay ? 0.25 : 0);
  cable([[AX0 + 0.16, 1.91, PB.z - 0.12], [AX0 + 0.16, PBW_Y, PB.z - 0.12], [AX0 + 0.16, PBW_Y, D4TOP.z], [D4TOP.x, PBW_Y, D4TOP.z], [D4TOP.x, D4TOP.y, D4TOP.z]].filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1], p[2] - a[i - 1][2]) > 1e-4), "pbw", PUMP_S);
  for (const [k, dz] of [["CS", -0.05], ["EV", 0.05]]) {
    const s = HDR[k];
    if (!s) continue;
    tagLib(s.g, `t${k}`, PUMP_S);
    const [ex, ey, ez] = s.exit;
    cable([[ex, ey, ez], [ex, 3.55, ez], [ex, 3.55, PB.z + dz], [AX0 + 0.06, 3.55, PB.z + dz], [AX0 + 0.06, 1.91, PB.z + dz]], `t${k}w`, PUMP_S);
  }

  // ---------- 云平台和 4G 上云动画（步骤键 cloud）----------
  // 飞线、光点、云放进一个不归楼的组（campusSkip）：飞线刚建时几何是空的、位置在原点，会被园区按坐标归到 B 楼、进 A 楼时跟着藏掉
  const SIG = new THREE.Group();
  SIG.userData.campusSkip = true;
  world.add(SIG);
  const CLOUD0 = [-0.6, 9.6, 2.2]; // 默认位置：A 楼东侧半空。方案可以用 cloudAt（整条）或 stages[n].cloudAt（某一块）挪
  const CLOUDV = new THREE.Vector3(...CLOUD0);
  const cloudTag = X.tag(SIG, `<span class="lib-cloud">☁ 飞奕云平台</span> <b data-screen="libWx"></b>`, CLOUD0, "tag tag-main tag-lib");
  cloudTag.userData.noFrame = true;
  item(() => LIB.installed.has("cloud") && !LIB.plan?.v2, ANY_S, cloudTag); // 第一版做法的方案：文字标签
  const MINI_R = new THREE.Vector3();
  const CLOUD_ICON = sprite(drawCloud, 0.7, 0.42); // 画面为主的方案：蓝色云朵图标（11-09 用户：天气可以加个云的效果或 icon）
  SIG.add(CLOUD_ICON);
  item(() => LIB.installed.has("cloud") && !!LIB.plan?.v2, ANY_S, CLOUD_ICON);
  // 飞奕小程序（11-13 用户：云平台 + 小程序是飞奕的管理平台和小程序，一起交付）：云朵右边一部手机，跟着云走、跟着 cloudScale 放大；
  //   11-13 先放第 1、3 条（方案号 4、6）；11-15 小投资四条统一，第 2、4 条（方案号 5、7）也放，3D 清单同步加了云平台、小程序两行
  //   （首页右边交付清单第 12、24 条要 main 窗口在 data/index-tree.json 里加）
  const MINI_S = [4, 5, 6, 7];
  const MINI_ICON = sprite(drawMini, 0.3, 0.46);
  SIG.add(MINI_ICON);
  item(() => LIB.installed.has("cloud") && !!LIB.plan?.v2, MINI_S, MINI_ICON);
  for (const w of W01) { // W01P：柜顶天线 → 云平台
    const wv = waves(w.cc.g, w.ctl.antennaTip.position.toArray(), { size: 0.3 });
    const l = link(SIG, w.ctl.antennaTip, CLOUDV, { color: BLUE, lift: 0.8, dots: 4, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 });
    updates.push((dt, camera, mode) => {
      const on = LIB.open && W_S.includes(mode) && LIB.installed.has("cloud") && LIB.installed.has(`ant${w.n}`) && !LIB.plan?.stages?.[LIB.stage]?.hideUplink ? 1 : 0; // 柜顶装了天线才上云（第 1、2、4 条方式二 W01P 装在主机旁的飞奕箱里，主机柜顶没有天线）
      wv(dt, on, camera);
      l(dt, on, camera);
    });
  }
  // 第 4 条没有 FQ31，水泵控制箱不画 4G 上云；水泵控制箱这一根要箱顶装了天线（pant）才画（11-10 01-2：第 3 条方式一「原有柜子里加装」没有这个箱子，天线在 4# 柜顶，由 a3.js 自己画）
  // 客房那两路的起点是 r.upV（2026-11-16 01-2：第 2、4 条室内温度计可选电池款，挂的位置不一样；a2-rooms.js 的 roomExtras 每帧把它摆到现在装的那台上），电波跟着挪
  const sources = [...ROOMS.map((r) => [ROOM_S, r.at, true, null, (r.upV = new THREE.Vector3(...r.at))]), [FQ31_S, [pAnt[0], pAnt[1] + 0.2, pAnt[2]], false, "pant"]];
  for (const [schemes, at, isRoom, need, from = new THREE.Vector3(...at)] of sources) {
    const wg = new THREE.Group();
    wg.position.copy(from);
    SIG.add(wg);
    const w = waves(wg, [0, 0, 0], { size: 0.35 });
    const l = link(SIG, from, CLOUDV, { color: BLUE, lift: 1.0, dots: 4, speed: 0.45, opacity: 0.85, near: 0.04, far: 0.14 }); // link 要的是 Vector3（给数组算不出弧线）
    updates.push((dt, camera, mode) => {
      const on = LIB.open && schemes.includes(mode) && LIB.installed.has("cloud") && (!need || LIB.installed.has(need)) && !(isRoom && (roomRow() || LIB.plan?.stages?.[LIB.stage]?.hideUplink)) ? 1 : 0;
      if (!wg.position.equals(from)) wg.position.copy(from);
      w(dt, on, camera);
      l(dt, on, camera);
    });
  }

  // ---------- 第一版做法的效果读数牌（⑤，步骤键 fx）----------
  item("fx", [5, 7], X.tag(world, `1# 主机出水 <b data-screen="libOut"></b>`, [CHLS[0].gx, 2.95, -1.3], "tag tag-main tag-lib"));
  item("fx", PUMP_S, X.tag(world, `冷冻泵变频器 <b data-screen="libHz"></b>`, [AX0 + 0.4, 2.75, 1.09], "tag tag-main tag-lib"));
  item("fx", PUMP_S, X.tag(world, `冷冻水供 / 回水温差 <b data-screen="libDt"></b>`, [-5.0, 3.55, 1.3], "tag tag-main tag-lib"));

  // ---------- 镜头 ----------
  // CAM：写死的镜头 [位置, 看向]；VIEW：自动取景（box 要框住的东西、dir 从哪个方向看，plan-library.js 算出镜头让它们落在左右面板中间）
  const CAM = track({
    b1: [[-1.0, 11.5, 22.0], [-10.8, 1.2, 0.6]], // B1 机房全景（主机、水泵、总管、配电室）
    chls: [[-4.8, 5.8, 8.0], [-11.6, 0.9, -1.6]],
    chlsE: [[-2.4, 6.2, 8.8], [-11.6, 1.1, -1.0]], // 东南边高处看两台主机和柜门
    room3: [[-6.0, FLOORS[2] + 2.0, 0.6], [-7.8, FLOORS[2] + 1.45, -2.95]], // 4G 温湿度和下面的 24V 电源一起入画
    room4: [[-6.0, FLOORS[3] + 2.0, 0.6], [-7.8, FLOORS[3] + 1.45, -2.95]],
    rooms: [[0.5, FLOORS[3] + 3.4, 21.0], [-8.6, FLOORS[2] + 2.6, -2.0]], // 3F、4F 两间客房一起
    upAll: [[12.5, 16.5, 25.0], [-7.5, 8.5, -0.8]], // 整栋楼：B1 主机、客房、云平台都在画面里
    duty: [[-16.2, 2.6, -2.6], [-19.6, 1.4, 0.3]], // 从机房这边（北侧）隔着落下的隔墙看配电室 4# 柜和水泵控制箱
    pbox: [[-18.2, 1.75, 2.0], [-19.85, 1.65, 2.0]], // 11-10：水泵控制箱挪到 4# 柜南边（z 2.0）
    hdr: [[-1.6, 4.8, 6.6], [-5.1, 2.9, 1.3]],
    pumps: [[-3.6, 3.4, 7.6], [-6.4, 0.9, 2.6]],
    up: [[9.0, 11.5, 19.0], [-7.5, 6.0, -0.8]],
  });
  const V3 = THREE.Vector3;
  const V = (cab, p) => (cab.g.updateMatrixWorld(true), cab.g.localToWorld(new V3(...p)).toArray()); // 柜子局部坐标 → 世界（柜门朝东：局部 x → 往北、z → 往东）
  const cabBox = (cab, up = 0) => {
    cab.g.updateMatrixWorld(true);
    const c = cab.g.localToWorld(new V3(0, (cab.h + up) / 2, 0)), half = new V3(cab.d / 2, (cab.h + up) / 2, cab.w / 2);
    return new THREE.Box3(c.clone().sub(half), c.clone().add(half));
  };
  const ptBox = (p, r = 0.35) => new THREE.Box3(new V3(...p).subScalar(r), new V3(...p).addScalar(r));
  // 柜子局部坐标里的一个长方体（两个对角）→ 世界包围盒（只框柜子的一部分，例如下部）
  const partBox = (cab, a, b) => new THREE.Box3().setFromPoints([0, 1, 2, 3, 4, 5, 6, 7].map((i) => new V3(...V(cab, [i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]]))));
  const union = (...b) => b.reduce((a, x) => a.union(x));
  const chlBox = (i) => new THREE.Box3().setFromObject(CHLS[i].g);
  // 柜门朝东（+x）、合页在南（+z）：往柜里看时从东、略偏北看，开着的门不挡
  const VIEW = track({
    in1: () => ({ box: cabBox(c1), dir: [1, 0.32, -0.28] }),
    in2: () => ({ box: cabBox(c2), dir: [1, 0.32, -0.28] }),
    // 接 485 那一步：正对柜子、只稍微抬一点（in1 从上往下看，柜顶的檐挡住顶上线槽，485 线顶上那一段看不到；11-13）。
    //   2026-11-16 W01P 挪到柜子下部后，485 线从柜子下部走到主控板 485 口：只框柜子左边这一路（I/O 板、下部竖线槽、W01P、主控板 485 口），拉近到线分得清
    in1w: () => ({ box: partBox(c1, [-0.21, 0.0, -0.03], [0.06, 0.35, 0.06]), dir: [1, 0.08, -0.16], pad: 1.02 }),
    rec1: () => ({ box: cabBox(c1, 0.62).union(ptBox(V(c1, [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3]), 0.3)), dir: [1, 0.26, -0.34], pad: 1.02 }), // 柜子 + 门外侧的说明牌 + 头上的配套牌（rule 在柜顶上 0.42 m；11-12 从 0.12 加到 0.62，原来配套牌在框外看不到）
    top1: () => ({ box: cabBox(c1, 0.3), dir: [1, 0.75, -0.2] }),
    // 2026-11-16 W01P、30W开关电源改到柜子下部后的近景（第 1、2、4 条方式一用；第 5 条照旧用 in1 / top1）：
    //   lo：只框柜子下部（I/O 板右边那一段导轨、两件产品、进出线），从东边、略高、略偏北看（开着的门在南边）；
    //   ant：整个柜子连柜顶天线，镜头放低（看得到柜底那段天线线和右边柜壁）
    in1lo: () => ({ box: partBox(c1, [-0.12, 0.012, -0.03], [0.075, 0.2, 0.06]), dir: [1, 0.16, -0.22], pad: 1.02 }),
    in2lo: () => ({ box: partBox(c2, [-0.12, 0.012, -0.03], [0.075, 0.2, 0.06]), dir: [1, 0.16, -0.22], pad: 1.02 }),
    ant1v: () => ({ box: cabBox(c1, 0.22), dir: [1, 0.2, -0.3], pad: 1.02 }),
  });

  // ---------- 聚焦：进一条方案后，只有「我们装的东西」和方案 region 里列的原有设备区域照常显示，其余虚化（plan-library.js 的 ghost()） ----------
  const box = (x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y1, z1]];
  const R = {
    chillers: [box(-16.2, 0, -3.0, -7.0, 3.4, 0.4)], // 两台主机（含机座、控制柜、配电柜）
    rooms: [2, 3].map((fi) => box(-12.6, FLOORS[fi], -3.0, -4.6, FLOORS[fi] + 3.0, 0.8)), // 3F、4F 客房
    pumps: [box(-8.5, 0, 2.1, -3.9, 1.9, 4.1)], // 3 台冷冻泵
    duty: [box(-20.1, 0, -1.5, -17.7, 2.7, 3.5)], // 配电室 4#、5# 柜，和 4# 柜南边那段西墙（11-10 起第 3、4 条的箱子挂这里）
    headers: [box(-16, 2.7, Z.CS - 0.15, -2, 3.2, Z.CS + 0.15), box(-16, 2.7, Z.EV - 0.15, -2, 3.2, Z.EV + 0.15)].map((b) => [...b, [SUP, RET]]), // 冷冻水供水、回水总管（只留冷冻水管）
  };
  if (DUTY4) door("duty4", DUTY4), locSwap(DUTY4.tag, `${PD} · 4# 柜`);
  locSwap(pbox.tag, `${PD} · 4# 柜南边 · 飞奕箱`);
  const DROP = [box(-12.8, 0, -3.05, -10.25, 2.4, -2.25)]; // 1# 主机西边的冷机配电柜、电表柜：和这几条方案无关，虚化

  // ② 推荐产品：这一条用到的产品一起忽闪（蓝色自发光一亮一暗），一眼看出装在哪、有几个（2026-11-18 用户：「推荐产品 这环节 给用到的产品做个高亮的忽闪效果，
  //   目的是为了突出它的位置和存在」）。产品 = 方案 roles 里列的型号（就是下面产品卡片那几样），画面里看得见的才闪；室内温度计两款都摆着时只闪选中那款。
  //   先做小投资第 1～4 条（LOC_MODES）；fx-guide.js 的 blink，和 ③ 的指引共用那套发光，不描框、不蒙别处
  const SENSOR_IDS = ["4G低功耗温湿度", "4G温湿度"];
  const blinkList = () => {
    const P = LIB.plan, names = Object.keys(P?.roles ?? {});
    const pick = LIB.pick === "wired" ? "4G温湿度" : LIB.pick === "battery" ? "4G低功耗温湿度" : null;
    // blinkMore（方案自己交的三维件）：跟着飞奕产品一起加装、但不在 roles 里的东西——75W开关电源、新加飞奕箱里的空气开关（11-18 用户：「开关电源也是随着飞弈产品后装的」
    //   「新加飞弈箱的空开也是新加的」）。两种装法的都交，看不见的（另一种装法）tick 里自己跳过
    let more = [];
    try { more = [].concat(P?.blinkMore?.() ?? []); } catch (err) { console.warn("产品忽闪：方案的 blinkMore 出错，跳过", err); }
    // blinkSkip（方案可写，默认没有）：roles 里的型号场景里另有客户原有的同型号件时，把原有的那几件剔掉（例：第 7 条新加变频器，配电室 4# 柜里原有的两台变频器不闪）
    const skip = typeof P?.blinkSkip === "function" ? P.blinkSkip : null;
    return [...names.filter((n) => !(pick && SENSOR_IDS.includes(n) && n !== pick)).flatMap((n) => X.pieces?.[n] ?? []).filter((o) => { try { return !skip || !skip(o); } catch { return true; } }), ...more];
  };
  const prodBlink = createGuide({ X, THREE }).blink(() => LIB.open && LIB.stage === 3 && locOn(LIB.plan?.mode), blinkList);
  updates.push(() => prodBlink.tick(0));
  // ④ 挂飞奕箱（新加的箱子）：箱子落到位那一刻起浅蓝闪两下（约 1.2 秒），表示是新加的（2026-11-18 用户截图圈了 1# 主机旁的飞奕箱：「挂飞弈箱，让飞弈箱新增这块 蓝色闪两下表示是新加的」）。
  //   newBox(步骤键, 箱子三维组, 落没落到位, 延后几毫秒)：a1-box.js（第 1、2、4 条主机旁的箱子，落箱动画完了算到位）、下面配电室的 pbox（第 3、4 条，没有落箱动画，镜头飞到再闪）登记；
  //   只在 ④ 装它的那一步闪（重放本步再闪），镜头在先看全局那 2 秒（installWide）不算
  const newBox = (key, obj, landed = () => true, delay = 0) => {
    const e = { t0: null, ser: -1 };
    const on = () => {
      if (!(LIB.open && LIB.stage === 4 && LIB.anim?.has(key) && !LIB.installWide && landed())) return false;
      if (e.ser !== LIB.stepSerial) (e.ser = LIB.stepSerial), (e.t0 = performance.now() + delay);
      const dt = performance.now() - e.t0;
      return dt >= 0 && dt < 1200;
    };
    prodBlink.blink(on, () => [obj], { from: () => e.t0 });
  };
  newBox("pbBox", pbox.g, () => true, 700); // 配电室的飞奕箱（第 3、4 条方式二「挂飞奕箱」那步）：镜头飞过去约 0.7 秒，到了再闪
  // ④ 第 1 步总览（「先看全局 / 全楼：要装 N 处」）把要装的地方标出来（2026-11-18 用户截图圈了两台主机控制柜旁：「给即将安装的地方，原有箱子就闪一下，
  //   加装也在安装位置闪一下或者是做一个占位的框线，你觉得哪种好就做那种」）：
  //   - 方式一「原有柜子里加装」：要装进去的原有柜子浅蓝闪两下、停一下，反复（主机控制柜 1#、2#；第 3、4 条再加配电室 4# 柜）；
  //   - 方式二「新加飞奕箱」：箱子要挂的地方出一个箱子大小的浅蓝占位框（框 + 半透明块，一亮一暗），用 ② 现场预设那个预留位，换成浅蓝（ovSpot）。
  //     占位框比闪原有柜子好：箱子这时还没挂上，闪旁边的柜子会以为装进柜子里
  const OV_KEYS = ["a1ov", "ov", "p3ov", "a4ov"]; // 第 1～4 条总览那一步的步骤键
  //   别的条（std: true 的）在方案里写 ovKey：自己总览那一步的步骤键，也算总览（默认没写，第 1～4 条照旧）
  const ovNow = () => LIB.open && LIB.stage === 4 && (OV_KEYS.some((k) => LIB.anim?.has(k)) || (!!LIB.plan?.ovKey && !!LIB.anim?.has(LIB.plan.ovKey))) && !LIB.installWide;
  {
    const e = { t0: 0, ser: -1 };
    const on = () => {
      if (!ovNow() || LIB.way === "new") return false;
      if (e.ser !== LIB.stepSerial) (e.ser = LIB.stepSerial), (e.t0 = performance.now() + 700); // 镜头飞到再闪
      return true;
    };
    //   方案写 ovCabBlink: false 就不闪（11-18 用户看第 3 条：「柜门闪容易误会成是新装柜子呢」——第 3 条改成总览时打开 4# 柜门、柜里空位出浅蓝占位框，a3.js）
    const cabs = () => LIB.plan?.ovCabBlink === false ? [] : [...(W_S.includes(LIB.plan?.mode) ? [c1.g, c2.g] : []), ...(PUMP_S.includes(LIB.plan?.mode) && DUTY4 ? [DUTY4.g] : [])];
    prodBlink.blink(on, cabs, { from: () => e.t0, cycle: 2600 });
  }
  // 预留位换浅蓝占位框：group 里的网格（MeshBasicMaterial）总览时换成浅蓝、一亮一暗，离开总览换回原样（② 现场预设照旧绿色）；
  //   userData.ovOnly 的网格只在总览出（例：配电室墙上那圈虚线框加一块半透明底，远看才看得见）
  const OV_BLUE = new THREE.Color("#8fd0ff");
  //   opts.xray：总览时不被柜门、管子挡（关深度测试、最后画），离开总览还原（柜子里的空位用；11-18）
  const ovSpot = (group, opts = {}) => {
    const mats = [];
    group.traverse((o) => { if ((o.isMesh || o.isLine) && o.material?.color && !mats.some((m) => m.m === o.material)) mats.push({ m: o.material, color: o.material.color.clone(), opacity: o.material.opacity, transparent: o.material.transparent }); });
    let was = false;
    updates.push(() => {
      const on = ovNow() && group.visible;
      if (on) {
        const k = 0.5 + 0.5 * Math.sin(performance.now() / 190);
        for (const x of mats) x.m.color.copy(OV_BLUE), (x.m.transparent = true), (x.m.opacity = x.opacity < 0.6 ? 0.25 + 0.45 * k : 0.6 + 0.4 * k);
      } else if (was) for (const x of mats) x.m.color.copy(x.color), (x.m.opacity = x.opacity), (x.m.transparent = x.transparent);
      group.traverse((o) => { if (o.userData.ovOnly) o.visible = on; });
      if (opts.xray && on !== was) group.traverse((o) => { if (o.material) (o.material.depthTest = !on), (o.renderOrder = on ? 30 : 0); });
      was = on;
    });
  };
  // ④ 卡装：不在 X.pieces 里、但也要「挂上沿 → 压下卡扣」的件（ctx.psu 画的 75W开关电源、空气开关这类自己建的组）：方案用 ctx.snapAlso(组, 步骤键) 登记（11-18 第 3 条照第 1 条）
  const SNAP_EXTRA = [];
  const snapAlso = (g, key) => { if (g?.isObject3D && key) (g.userData.key = key), (g.userData.home ??= g.position.y), SNAP_EXTRA.push(g); return g; };
  for (const w of W01) if (w.spot) ovSpot(w.spot, { xray: true }); // 主机控制柜里的空位：总览时浅蓝、透过柜门看得见（只在 ovCabSpot 时出）
  // 点产品卡片弹出的作用说明（kit 的 .tag-callout，挂在产品头顶）：方案库里顶上有安装进度卡、路径条、演示条，产品靠上时说明正好压在进度卡底下（11-18 用户截图「这一步遮挡了都」，
  //   第 4 条装 4G 天线那步，W01P 的说明压在「安装 4 / 15」卡下面）。碰到这些就往下挪到刚好让开，左右出框就往里挪
  { const COVER = [".lib-instcard", ".lib-crumbbar", ".lib-banner", ".toptabs", ".fs-tools", ".embed-back"];
    updates.push(() => {
      const el = document.querySelector(".tag.tag-callout");
      if (!el) return;
      el.style.translate = "";
      if (!LIB.open || !locOn(LIB.plan?.mode)) return;
      const r = el.getBoundingClientRect(), W = innerWidth;
      if (!r.width) return;
      // 碰到顶上这几块：往下挪到刚好让开（尖角还是朝下指着产品；整块翻到产品下面会盖住产品、尖角指错方向，11-18 截图核过）
      let dy = Math.max(0, 8 - r.top);
      for (const u of COVER.map((sel) => document.querySelector(sel))) {
        if (!u) continue;
        const cs = getComputedStyle(u); // 进度卡是 position: fixed，offsetParent 是 null，不能拿它判断看不看得见
        if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity <= 0.3) continue;
        const q = u.getBoundingClientRect();
        if (q.width && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top) dy = Math.max(dy, q.bottom + 8 - r.top);
      }
      const dx = r.left < 8 ? 8 - r.left : r.right > W - 8 ? W - 8 - r.right : 0;
      if (dx || dy) el.style.translate = `${dx.toFixed(0)}px ${dy.toFixed(0)}px`;
    }); }
  // ---------- 读进四条方案 ----------
  const ctx = { ...ctx0, X, THREE, LIB, R, locSwap, newBox, ovNow, ovSpot, snapAlso, box, door, DOORS, roomRow, item, anim, cable, wire, psu, psu30, P30, duty4Sw, WIRE_R, libPiece, tagLib, updates, W01, c1, c2, ROOMS, pbox, CHL_Z, KW_AT, SIG, CLOUDV, CLOUD0, CAM, VIEW, V, cabBox, ptBox, partBox, union, chlBox, sprite, drawWeather, drawCloud, link, waves, pulse, BLUE, GREEN, ORANGE, W_S, ROOM_S, PUMP_S, FQ31_S };
  const PLANS = {}, REGIONS = {}, TICKS = [];
  // 网址带 lib=N 打开（首页方案库嵌着、或直接打开方案库）：只建第 N 条（ctx0.only）。别的条的柜子、产品、线都不建（2026-11-12 用户：01 打开时内存飙升，
  // 老电脑带不动；看第 1 条时另外 10 条建好了却一直藏着，占了 A 楼一大半）。换到别的条由 plan-library.js 整页打开那一条的网址。各条文件互不依赖（11-12 查过：不往 ctx 里写东西、不互相 import）
  const ONLY = ctx0.only ? String(ctx0.only) : null;
  const want = ONLY ? new Set([ONLY, ...needsOf(ONLY)]) : null; // 这一条 + 它借用的那几条
  for (const [seq, [make]] of Object.entries(PLAN_FILES)) {
    if (want && !want.has(seq)) continue;
    CUR = Number(seq);
    try {
      const r = make(ctx);
      if (!r?.plan) continue; // 还没做的条：照旧只有文字卡
      PLANS[seq] = r.plan;
      // region：R 里的名字（chillers / rooms / pumps / duty / headers），或者直接给范围 box(x0, y0, z0, x1, y1, z1)
      REGIONS[seq] = (r.region ?? []).flatMap((k) => (typeof k === "string" ? R[k] ?? [] : [k]));
      if (r.tick) TICKS.push(r.tick);
    } catch (err) {
      console.warn(`方案库：序号 ${seq} 的方案文件出错，先跳过（其他方案照常）：`, err); // 一个窗口改坏了自己那条，不让整个场景停下
    }
  }
  CUR = 0;
  for (const P of Object.values(PLANS)) if (P?.std && Number.isFinite(P.mode) && !LOC_MODES.includes(P.mode)) STD_MODES.add(P.mode); // 开关见上面 locOn
  // 借用自查：每条方案写到的镜头、件、柜门名，是不是都有人登记了；借用了哪几条（调试：网址加 &libAll 全建，控制台 __lib.deps() 看全表）
  const refsOf = (P) => {
    const out = { cam: new Set(), key: new Set(), door: new Set() };
    const walk = (o, d = 0) => {
      if (!o || typeof o !== "object" || d > 6 || o.isObject3D) return;
      if (Array.isArray(o)) return o.forEach((x) => walk(x, d + 1));
      for (const [k, v] of Object.entries(o)) {
        if (k === "cam" && typeof v === "string") out.cam.add(v);
        else if (/^(keys|show|hide)$/.test(k) && Array.isArray(v)) v.forEach((x) => typeof x === "string" && out.key.add(x));
        else if (k === "doors" && Array.isArray(v)) v.forEach((x) => typeof x === "string" && out.door.add(x));
        else walk(v, d + 1);
      }
    };
    walk({ stages: P.stages, steps: P.steps, ways: P.ways, calc: P.calc, fx: P.fx });
    return out;
  };
  const deps = () => Object.fromEntries(Object.entries(PLANS).map(([seq, P]) => {
    const me = Number(seq), from = new Set(), miss = [];
    for (const [kind, names] of Object.entries(refsOf(P))) for (const n of names) {
      const by = BY[kind][n];
      if (!by) miss.push(`${kind}:${n}`);
      else if (!by.has(me) && !by.has(0)) from.add(Math.min(...by));
    }
    for (const [q, modes] of Object.entries(SCH)) if (+q && +q !== me && modes.has(P.mode)) from.add(+q); // 别的条登记的件会在这一条里出现
    return [seq, { from: [...from].sort((a, b) => a - b), miss }];
  }));
  if (ONLY && PLANS[ONLY]) {
    const d = deps()[ONLY];
    // miss 是没走 item() / door() 登记的名字（共用部分直接判断的 cloud、c1 / c2，或方案文件自己 has() 的），不一定缺东西，只在调试表里看；from 里有没建的条才是真缺
    const lack = d.from.filter((q) => !want.has(String(q)));
    if (lack.length) console.warn(`方案库：第 ${ONLY} 条借用了第 ${lack.join("、")} 条，lib-a.js 的 NEEDS 要补`, d);
  }

  // ---------- 每帧 ----------
  let T = 0;
  // 共用部分出错也照样跑各条方案自己的 tick（11-09 查到：⑤ 放完屏幕重画报错，后面 ⑥ 主机一排的 tick 一直没跑，⑥ 是空的）
  let sharedWarned = false;
  const tick = (dt, mode) => {
    try {
      sharedTick(dt, mode);
    } catch (err) {
      if (!sharedWarned) console.warn("方案库：共用部分每帧更新出错，已跳过：", err), (sharedWarned = true);
    }
    for (const fn of TICKS) {
      try {
        fn(dt, mode);
      } catch (err) {
        if (!fn.warned) console.warn("方案库：某条方案的每帧更新出错，已跳过：", err), (fn.warned = true);
      }
    }
  };
  // ---------- ④ 安装：突出「装的过程」和「接线的细节」（2026-11-17 用户：「安装过程的重心必须是突出 安装的过程，以及接线 的细节」，参考 05 冷却塔方案库的施工演示） ----------
  //   只给小投资第 1～4 条（LOC_MODES），别的条照旧：
  //   - 导线（wire() 画的）：这一步要接的线从起点一点点长到终点（WIRE_GROW 秒，几根线一根接一根），不再一下子全出来
  //   - 产品（W01P、开关电源、FQ24……带 userData.key 的件）：先在导轨前面、上面一点，往下挂上沿，再往里压下卡扣（SNAP 秒）
  //   - 每次进这一步、点「重放本步」都从头来（LIB.stepSerial）
  const WIRE_GROW = 0.9, SNAP = 1.1;
  const growWire = (o, u) => {
    const idx = o.geometry?.index;
    if (!idx) return;
    const n = u >= 1 ? idx.count : Math.floor((idx.count * u) / 48) * 48; // TubeGeometry 一段 8 个面 × 6 个索引，按段长出来
    if (o.geometry.drawRange.count !== n) o.geometry.setDrawRange(0, n);
  };
  const growing = new Map(); // 网格 → { ser, t, order }
  const snapping = new Map(); // 产品 → { ser, t }
  const easeIO = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  const sharedTick = (dt, mode) => {
    const P = LIB.plan, st = P?.stages?.[LIB.stage];
    const showcase = LIB.open && LIB.stage === 4 && locOn(mode);
    // 这一步里先装导轨（ANIMS 里 rail 开头的键，0.9 秒），再卡产品，最后接线：排时间
    let railLead = 0;
    if (showcase) for (const a of ANIMS) if (LIB.anim.has(a.key) && /^rail/.test(a.key) && a.schemes.includes(mode)) railLead = Math.max(railLead, a.dur);
    const snapAt = railLead ? railLead + 0.15 : 0.3;
    // 镜头还在飞、或者在先看全局那 2 秒（installWide）：卡产品、长线的计时先停，等镜头到了再从头放（11-18 第 3 条：没有导轨要先装的那步，产品在镜头飞的 1 秒里就卡好了，看着「直接就在上面」）
    const hold = !!LIB.installWide || !!X.isFlying?.();
    // 产品「挂上沿 → 压下卡扣」：kit 每帧先按自己的规则摆好高度（落下 0.18 秒就到），这里同一帧再盖掉（tickers 在 kit 摆件之后调）
    let snapped = false;
    for (const g of [...Object.values(X.pieces ?? {}).flat(), ...SNAP_EXTRA]) {
      const k = g.userData?.key;
      if (!k) continue;
      const act = showcase && LIB.anim.has(k) && LIB.installed.has(k);
      let sn = snapping.get(g);
      if (!act) { if (sn) snapping.delete(g), (g.position.z = sn.z0); continue; }
      if (!sn || sn.ser !== LIB.stepSerial) { if (sn) g.position.z = sn.z0; snapping.set(g, (sn = { ser: LIB.stepSerial, t: 0, z0: g.position.z })); }
      snapped = true;
      if (!hold) sn.t += dt;
      const u = Math.min(1, Math.max(0, (sn.t - snapAt) / SNAP)), down = easeIO(Math.min(1, u / 0.6)), push = easeIO(Math.max(0, (u - 0.6) / 0.4));
      const home = g.userData.home ?? g.position.y;
      g.position.y = home + (1 - down) * 0.045; // 先在导轨上面 4.5 cm，往下挂到上沿
      g.position.z = sn.z0 + (1 - push) * 0.025; // 再往里压 2.5 cm 卡进下卡扣
    }
    const wireAt = snapped ? snapAt + SNAP + 0.2 : 0.35; // 产品卡好了再接线；这一步没有要卡的产品（只接线）：镜头到位就接
    let order = 0, wiresOn = false;
    for (const it of ITEMS) {
      const on = LIB.open && it.schemes.includes(mode) && (typeof it.key === "function" ? !!it.key() : LIB.installed.has(it.key));
      for (const o of it.objs) {
        if (o.isCSS2DObject) o.userData.hidden = !on; // 标签由 kit 每帧按 userData.hidden 开关
        else if (o.visible !== on) o.visible = on;
        if (!o.userData?.wire) continue;
        const grow = on && showcase && (o.userData.growOn ? o.userData.growOn() : typeof it.key === "string" && LIB.anim.has(it.key));
        if (!grow) { if (growing.has(o)) growing.delete(o), growWire(o, 1); continue; }
        let g = growing.get(o);
        if (!g || g.ser !== LIB.stepSerial) growing.set(o, (g = { ser: LIB.stepSerial, t: 0, order: order }));
        order++;
        if (!hold) g.t += dt; // 镜头到了再长线（同上 hold）
        const u = Math.min(1, Math.max(0, (g.t - wireAt - g.order * 0.3) / WIRE_GROW)); // 一根接一根
        if (g.t >= wireAt) wiresOn = true;
        growWire(o, u);
      }
    }
    // 端子小字：装这一步、开始接线时就出（先标好端子，再看线一根根接过去，看得清每根线落在哪）；别的时候收起
    for (const tt of termTags) {
      const here = showcase && LIB.anim.has(tt.key) && LIB.installed.has(tt.key);
      for (const [tg] of tt.tags) tg.userData.hidden = !(here && wiresOn);
    }
    for (const { n, lb } of W01P_LABELS) {
      if (!lb) continue;
      const here = showcase && LIB.anim.has(`w${n}`);
      const x = here ? -0.07 : 0, y = here ? 0.11 : 0.155;
      if (lb.position.x !== x || lb.position.y !== y) lb.position.set(x, y, 0.1);
    }
    for (const fn of updates) fn(dt, X.camera, mode);
    for (const [g, tag] of psuTags) { // 不跟步骤键的开关电源：牌子跟着电源自己看不看得见
      let vis = LIB.open;
      for (let o = g; o && vis; o = o.parent) vis = o.visible;
      tag.userData.hidden = !vis;
    }
    // 4# 柜门上每台变频器的转换开关：方案库里默认在「本地」，方案的 tick 要转就每帧 set(0～1)；出了方案库回到「自动」
    for (const sw of duty4Sw) sw.set(LIB.open ? 0 : 1);
    // 加装件：这一步正在装的按时间长出来（装回去时 0.4 秒收回），别的直接摆好
    for (const a of ANIMS) {
      const target = LIB.open && a.schemes.includes(mode) && LIB.installed.has(a.key) ? 1 : 0;
      if (LIB.stage === 4 && LIB.anim.has(a.key) && a.ser !== LIB.stepSerial) (a.ser = LIB.stepSerial), (a.u = 0); // 进这一步 / 重放本步：这一步的件从头装
      const animationDelta = (LIB.stage === 4 && LIB.installPaused && [10, 12].includes(mode)) || LIB.installWide ? 0 : dt; // installWide：④ 换地方先看全局那 2 秒（install-wide.js），这一步的件等拉近了再装
      const synchronized = LIB.open && LIB.stage === 4 && [10, 12].includes(mode) && LIB.anim.has(a.key) && target;
      const duration = synchronized && mode === 10 ? (P.steps[window.__lib?.S.step ?? 0].duration ?? 3) * .85 : a.dur;
      a.u = synchronized ? Math.min(1, (LIB.installElapsed ?? 0) / duration) : !LIB.anim.has(a.key) ? target : target > a.u ? Math.min(1, a.u + animationDelta / a.dur) : Math.max(target, a.u - animationDelta / 0.4);
      if (a.u !== a.shown) a.set(a.u), (a.shown = a.u);
    }
    // 云平台位置、大小
    const at = (LIB.open && (st?.cloudAt ?? P?.cloudAt)) || CLOUD0;
    if (CLOUDV.distanceToSquared(cloudTag.position.set(...at)) > 1e-6) CLOUDV.set(...at);
    CLOUD_ICON.position.copy(CLOUDV);
    { const s = st?.cloudScale ?? 1; CLOUD_ICON.scale.set(0.7 * s, 0.42 * s, 1); MINI_ICON.scale.set(0.26 * s, 0.4 * s, 1); MINI_ICON.position.set(CLOUDV.x, CLOUDV.y - 0.02 * s, CLOUDV.z).addScaledVector(X.camera ? MINI_R.setFromMatrixColumn(X.camera.matrixWorld, 0) : MINI_R.set(1, 0, 0), 0.52 * s); } // 手机放在云朵的画面右边（按镜头的右方向挪）
    T += dt;
    PORT.opacity = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(T * 5)); // 485 口闪
    // ⑤ 效果计时（画面为主的方案）
    const fxOn = LIB.open && LIB.fx && !!P?.v2;
    if (fxOn && !LIB.presentationMoving && !LIB.fxHold) LIB.fxT = Math.min(LIB.fxStop ?? Infinity, LIB.fxT + dt); // fxHold：第 1～4 条 ③ 先出结果卡，卡片收起前演示不走（plan-library.js）
    LIB.fxDone = fxOn && LIB.fxT >= (P.fx?.dur ?? 3.4);
    // quiet：这一块收起主机名、柜子「点击开门」这几块牌子，免得和天气卡片、功率、指令牌叠在一起
    //   upQuiet（方案写了才做，11-17 01-1 互查第 1 条）：④ 上云那一步（这一步装 cloud）也收，首页嵌着时「1# 主机 · 控制柜 点击开门」压在云平台图标的字上
    { const quiet = LIB.open && (!!st?.quiet || (!!P?.upQuiet && LIB.stage === 4 && !!P.steps?.[window.__lib?.S?.step ?? -1]?.show?.includes("cloud")));
      // 每帧都按 quiet 摆：切方案时虚化还原（unghost）会把标签重新打开，只在 quiet 变化时设一次就会漏（11-09 从第 3 条切到第 4 条，1# 主机名压在功率牌上）
      for (const t of [CHLS[0].tagObj, CHLS[1].tagObj, ...CHL_CABS.flatMap((C) => [C.cc.tag, C.pc.tag])]) {
        if (!t) continue;
        if (quiet) (t.userData.hidden = true), (t.userData.libQuiet = true);
        else if (t.userData.libQuiet) (t.userData.hidden = !!t.userData.ghostMuted), (t.userData.libQuiet = false); // 收起前要是被虚化藏着，还藏着
      } }
    for (const w of W01) {
      // 指示灯：装上天线（通电）后电源常亮、运行慢闪；上云后 4G 灯快闪
      const powered = LIB.open && W_S.includes(mode) && LIB.installed.has(`ant${w.n}`);
      w.leds[0](powered ? 1 : 0);
      w.leds[1](powered ? (Math.sin(T * 3) > 0 ? 1 : 0.2) : 0);
      w.leds[2](powered && LIB.installed.has("cloud") ? (Math.sin(T * 9) > 0 ? 1 : 0.2) : 0);
      w.leds[3](0);
      w.hand(null); // 485 光点：方案的 tick 要用就再设
      // ③ 推荐产品：W01P 半透明（模型是陆续加载的，每帧看一遍）
      const ghost = LIB.open && LIB.preview;
      w.g.traverse((o) => {
        if (!o.isMesh || o.userData.ghostOn === ghost) return;
        o.userData.origMat ??= o.material;
        o.userData.ghostMat ??= [].concat(o.material).map((m) => Object.assign(m.clone(), { transparent: true, opacity: 0.42, depthWrite: false }));
        o.material = ghost ? (Array.isArray(o.userData.origMat) ? o.userData.ghostMat : o.userData.ghostMat[0]) : o.userData.origMat;
        o.userData.ghostOn = ghost;
      });
      // 主机门上屏幕：效果放完，按方案 fx.screen 改（运行中的那台）
      const want = w.C.on && LIB.fxDone && P?.fx?.screen ? `fx${P.mode}` : "base";
      if (w.screenState !== want && redrawScreen(w.C.screen, SCREEN(w.n, w.C.on, want === "base" ? {} : P.fx.screen))) w.screenState = want;
    }
  };
  // 读数（solve 里用）：没在看效果时显示改造前的值
  const screens = () => {
    const f = LIB.fx && LIB.plan ? LIB.plan.fx : null;
    return {
      libOut: f?.out ?? "7 ℃",
      libHz: f?.hz ?? "50 Hz（满转）",
      libDt: f?.dt ?? "2.5 ℃",
      libRoom: f?.room ?? "24.5 ℃ · 58%",
      libWx: f?.wx ?? "",
      libKw: LIB.plan?.fx?.kw ? LIB.plan.fx.kw[LIB.fxDone ? 1 : 0] : "168 kW",
    };
  };
  window.__libA = { ITEMS }; // 调试：方案库的非产品件
  // hero：方案库自己的非产品件（主机的 485 线等主机模型加载完才加进来，用时现算）
  Object.assign(window.__libA, { deps, BY, SCH, DOORS }); // 调试：各条之间的借用；DOORS 各柜门（自测脚本读 open 看门开没开）
  return { geo: { FLOORS, ROOF, AX0 }, PLANS, CAM, VIEW, tick, screens, DUTY4, REGIONS, DROP, CABS, DOORS, doorCabs: [c1, c2], hero: () => new Set(ITEMS.flatMap((it) => it.objs)), flowFactor: () => (LIB.open && LIB.fx && LIB.plan?.fxFlow ? LIB.plan.fxFlow : 1) };
}
