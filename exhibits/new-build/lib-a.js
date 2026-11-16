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
import { W01G_AT, W01G_LEDS, redrawScreen } from "./chiller-panels.js";
import { led } from "./parts.js";
import { SCREEN } from "./chiller-cabs.js";
import { sprite, drawCloud, drawWeather, drawMini } from "./lib-icons.js";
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
// handOn 安装时 485 光点来回跑；rowN ⑥ 填的主机台数
export const LIB = { open: false, installed: new Set(), fx: false, plan: null, anim: new Set(), preview: false, fxT: 0, fxDone: false, stage: 1, rowN: 2, handOn: false };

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
    Object.assign(g.userData, { lib: schemes, libOnly: true, when: () => LIB.installed.has(key) });
    return g;
  };
  const tagLib = (g, key, schemes) => (note("key", key, schemes), Object.assign(g.userData, { lib: schemes, when: () => LIB.installed.has(key) }));
  const cable = (pts, key, schemes, color = GREEN) => item(key, schemes, pipe(world, pts, WIRE_R, color));
  const updates = []; // 信号动画：(dt, camera, mode) => {}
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
  function psu(parent, [x, y, z], { watt = 75, scale = null, key = null, schemes = ANY_S, to = [], size = null, label = true, io = "legacy" } = {}) {
    const D = PSU_DIM[watt === 30 ? 30 : 75], k = scale ?? (size ? size[1] / D.h : 1);
    const [w, h, d] = [D.w * k, D.h * k, D.d * k], WR1 = 0.0011 * Math.max(1, k); // 放大了的柜子（⑥ 一排 1.8 倍）线跟着粗一点，远处看得见
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    const m = X.product(D.id, k); // 模型原点在底边中心、背面（和 din 一样），往下挪半个高，让 [x, y, z] 还是电源背面中心
    m.position.set(0, -h / 2, 0);
    g.add(m);
    if (io === "real") {
      [["#2457c5", -w * 0.15], ["#8a4b2a", w * 0.25]].forEach(([col, px]) => wire(g, [[px, -h / 2, d * 0.7], [px, -h / 2 - 0.035, d * 0.7]], WR1, col));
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
    if (key) g.userData.when = () => LIB.installed.has(key);
    const objs = [];
    if (to) {
      const [wx, wy] = to, top = y + P30.h * scale, up = Math.max(top, wy) + 0.012;
      for (const [col, dx, dz] of [[RED, -0.005, 0.04], [BLK, 0.005, 0.046]])
        objs.push(wire(cab.inside, [[x + dx, top, dz], [x + dx, up + (dx > 0 ? 0.004 : 0), dz], [wx + dx * 0.8, up + (dx > 0 ? 0.004 : 0), dz], [wx + dx * 0.8, wy, dz]], 0.0011 * Math.max(1, scale), col));
      if (key) item(key, schemes, ...objs);
    }
    return { g, objs };
  }

  // ---------- W01P 装进每台主机自己的控制柜（chiller-cabs.js，照 08 的 W01G）：主控板右边加一段导轨卡上 W01P，
  //   485 通讯线（绿色）从 W01P 的 RTU 口接到主控板 485 口，柜顶 4G 吸盘天线。步骤键：rail1 / w1 / w1w / ant1（1# 主机），rail2 / w2 / w2w / ant2（2# 主机） ----------
  const W485 = new THREE.MeshStandardMaterial({ color: GREEN, emissive: GREEN, emissiveIntensity: 0.45, roughness: 0.5 });
  const W485_STEP = []; // 各台主机「接 485 这一步」的判断：这一步里 485 线一闪一闪
  updates.push(() => (W485.emissiveIntensity = W485_STEP.some((f) => f()) ? 0.45 + 0.9 * (0.5 + 0.5 * Math.sin(performance.now() / 160)) : 0.45));
  const W01 = CHL_CABS.map((C) => {
    const { cc, ctl, n } = C;
    const byPhase = (ph) => ctl.kit.items.filter((it) => it.phase === ph);
    for (const it of byPhase("rail")) anim(`rail${n}`, W_S, it.set, 0.9);
    for (const it of byPhase("w485")) (it.mesh.material = W485), anim(`w${n}w`, W_S, it.set, 1.8);
    for (const it of [...byPhase("ant"), ...byPhase("antw")]) anim(`ant${n}`, W_S, it.set, 1.2);
    const g = X.din(cc, "W01P", [W01G_AT.x, W01G_AT.y], { scale: W01G_AT.scale, text: `W01P · ${n}# 主机`, labelAt: [0, 0.2, 0.12] });
    Object.assign(g.userData, { lib: W_S, libOnly: true, when: () => LIB.installed.has(`w${n}`), lift: 0.18 });
    const leds = W01G_LEDS.map((p, k) => led(g, p, ["#52f07a", "#52f07a", "#3fb6ff", "#ff3b2f"][k], { size: [0.0034, 0.0016] }));
    const hand = pulse(cc.g, ctl.rs485, { color: "#b8ffcf", r: 0.0045 }); // 485 线里的通讯光点：方案的 tick 里 W01[i].hand(0～1)
    item("rule", W_S, X.tag(cc.g, `<b>W01P × 1</b> + <b>30W开关电源 × 1</b> · 每台主机一套`, [0, cc.h + 0.42, 0], "tag tag-main tag-lib tag-rule")); // 配套原则牌
    CABS.push([cc, `w${n}`]);
    // 30W开关电源（11-12 用户：每台主机一个，给 W01P 供电）：装在主控板和电流模块板下面那块空位（中心 x 0.022、y 0.25；原来画着原厂 DC 24V 电源，11-13 删了），
    //   按模型尺寸、和 W01P 一样 1.2 倍（宽 0.042、高 0.108），不拉成 50W 那么大；原厂那个电源装上以后藏起来（不然露在 30W 两边，像还有一个）。
    //   220V 进线（棕、蓝）从电源顶上往上引；24V 出线（红、黑）从底下出来，和原来一样接到 W01P 底下的端子。这两根是供电线，不是 485（W01P 的 485 绿线照旧接主控板）
    const S30 = W01G_AT.scale, w30 = P30.w * S30, h30 = P30.h * S30, X30 = 0.022, Y30 = 0.25 - h30 / 2, Z30 = 0.012 + 0.07 * 0.7;
    const p30 = psu30(cc, [X30, Y30], { scale: S30, key: `w${n}`, label: "30W开关电源 · 220V 转 24V" });
    p30.g.userData.label?.position.set(0, h30 + 0.04, 0.09); // 牌子放电源头顶（和原来 50W 那块一样）
    // 接线（11-13 用户：「原有柜子也没体现出 485 连接开关电源」「连接线不要这么粗糙」；核了模型：30W开关电源 220V 的「N L」在底下、24V 的「−V +V」在顶上，
    //   W01P 的电源插头在顶上、485 端子在底下）。线都走柜里的线槽（chiller-panels.js：中间横线槽 y 0.178～0.2、竖线槽 x −0.054～−0.032、顶上横线槽 y 0.398～0.42），
    //   横平竖直、互不交叉（黑在外道、红在里道）：
    //   220V：下面端子排第 4、5 只（棕 L、蓝 N）→ 往上进中间线槽 → 往左 → 电源底下 L、N
    //   24V：电源顶上 −V（黑）、+V（红）→ 往上一点 → 往左进竖线槽 → 往上进顶上线槽 → 往右到 W01P 上方 → 往下插进 W01P 顶上的电源插头
    //   485（绿，chiller-panels.js 的 w485）：W01P 底下 485 端子 → 中间线槽 → 竖线槽 → 主控板 485 口，接 485 那一步加亮
    { const top = Y30 + h30, bot = Y30, WT = W01G_AT.y + 0.162, WX = W01G_AT.x, ZL = 0.061, ZD = 0.04, ZPLUG = 0.012 + 0.035;
      const NX = X30 - w30 * 0.15, LX = X30 + w30 * 0.25, VM = X30 - w30 * 0.25, VP = X30 + w30 * 0.25;
      p30.objs.push(
        wire(cc.inside, [[0.0528, 0.132, 0.046], [0.0528, 0.192, 0.046], [0.0528, 0.192, ZD], [LX, 0.192, ZD], [LX, 0.192, ZL], [LX, bot, ZL]], 0.0011, "#8a4b2a"),
        wire(cc.inside, [[0.0584, 0.132, 0.046], [0.0584, 0.186, 0.046], [0.0584, 0.186, ZD], [NX, 0.186, ZD], [NX, 0.186, ZL], [NX, bot, ZL]], 0.0011, "#2457c5"),
        wire(cc.inside, [[VM, top, ZL], [VM, 0.31, ZL], [VM, 0.31, ZD], [-0.047, 0.31, ZD], [-0.047, 0.413, ZD], [WX + 0.004, 0.413, ZD], [WX + 0.004, 0.413, ZPLUG], [WX + 0.004, WT, ZPLUG]], 0.0011, BLK),
        wire(cc.inside, [[VP, top, ZL], [VP, 0.316, ZL], [VP, 0.316, ZD + 0.003], [-0.039, 0.316, ZD + 0.003], [-0.039, 0.405, ZD + 0.003], [WX - 0.004, 0.405, ZD + 0.003], [WX - 0.004, 0.405, ZPLUG], [WX - 0.004, WT, ZPLUG]], 0.0011, RED),
      );
      item(`w${n}`, W_S, ...p30.objs); }
    // 接 485 那一步：485 线自己一闪一闪（W485 自发光，下面 updates 里按步骤调）+ 牌子（11-13：原来另套一根粗亮管，像发光水管，用户截图要更新，去掉了）
    { const mid = ctl.rs485.getPoint(0.88); // 竖线槽往下那一段（顶上会被页面上方的标签栏挡住）
      const stepW = () => LIB.stage === 4 && !!LIB.plan?.steps?.[window.__lib?.S?.step ?? -1]?.show?.includes(`w${n}w`);
      W485_STEP.push(stepW);
      item(stepW, W_S, X.tag(cc.inside.parent, "<b>485 线</b>：W01P 底下 485 端子 → 顶上线槽 → 主控板 485 口", [-0.11, 0.165, mid.z + 0.05], "tag tag-main tag-lib")); }
    // 原厂 DC 24V 电源（灰盒子）11-13 用户定删掉（chiller-panels.js），这里不用再藏
    return { C, cc, ctl, g, leds, hand, n, p30: p30.objs };
  });
  const c1 = W01[0].cc, c2 = W01[1].cc;
  // 方案 v2 的 doors 里能写的门名；方案文件用 ctx.door(名, 柜) 再登记自己的柜子（柜子要是 X.cabinet() 建的）
  const DOORS = { c1, c2 };
  const door = (name, cab) => (note("door", name), (DOORS[name] = cab), cab);
  // has485：1# 主机控制柜里原厂主控板的 485 口（绿色端子）一闪一闪 + 说明牌
  const zb = W01[0].ctl.labelAt.port[2] - 0.03;
  const PORT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
  const portGlow = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.054, 0.018), PORT);
  portGlow.position.set(-0.0695, 0.322, zb + 0.005);
  c1.g.add(portGlow);
  item("has485", W_S, portGlow, X.tag(c1.g, "已有：主控板 485 通讯口（Modbus）", [-0.07, 0.43, zb + 0.06], "tag tag-main tag-lib"));
  // kw：1# 主机功率牌（读数 libKw，方案 fx.kw 里写前后两个值）；out7：「主机出水 7 ℃ · 常年不调」；rec：W01P 产品说明牌（在柜里）
  const CHL_Z = CHLS[0].g.position.z;
  const KW_AT = [CHLS[0].gx + 0.55, 1.75, CHL_Z - 0.75];
  item("kw", W_S, X.tag(world, `1# 主机功率 <b data-screen="libKw"></b>`, KW_AT, "tag tag-main tag-lib"));
  item("out7", W_S, X.tag(c1.g, `主机出水 <b>7 ℃</b> · 常年不调`, [0, c1.h + 0.22, c1.d / 2 + 0.05], "tag tag-main tag-lib tag-warn"));
  item("rec", W_S, X.tag(c1.g, `<b>W01P 水机控制器</b><br>接主控板 485 口 · 读运行数据<br>远程改出水温度 · 自带 4G 上云<br>30W开关电源供 24V`, [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3], "tag tag-main tag-lib tag-note tag-rec")); // 放在打开的柜门外侧（照 01-1 的 b2rec），不压柜顶天线

  // ---------- 3F、4F 客房后墙 1.5 m 各一台 4G 温湿度，下面插座插 24V 电源适配器。步骤键：r1 / r1p（3F）、r2 / r2p（4F） ----------
  // roomRow：某一块（stages[n].roomRow）由方案自己画一排「典型房间」（第 2、4 条 ⑥ 房间数跟着变），这时原来 3F、4F 的件和上云飞线收起
  const roomRow = () => !!LIB.plan?.stages?.[LIB.stage]?.roomRow;
  const ROOMS = [2, 3].map((fi, j) => {
    const y = FLOORS[fi], x = -7.8, key = `r${j + 1}`;
    const g = libPiece("4G温湿度", key, ROOM_S);
    g.userData.when = () => LIB.installed.has(key) && !roomRow();
    g.position.set(x, y + 1.5, -2.96);
    g.add(X.product("4G温湿度", 2.2));
    g.userData.tag = X.tag(g, `4G 温湿度 · ${fi + 1}F 客房 <b data-screen="libRoom"></b>`, [0, 0.22, 0.05]);
    X.focusable(g, { dir: [0.2, 0.1, 1], dist: 1.1, tag: g.userData.tag });
    const kit = new THREE.Group();
    world.add(kit);
    block(kit, [x - 0.043, y + 1.0, -3.0], [x + 0.043, y + 1.086, -2.99], mat("#f4f4f1", { rough: 0.4 })); // 86 插座（床头柜上方）
    block(kit, [x - 0.025, y + 1.01, -2.99], [x + 0.025, y + 1.075, -2.955], mat("#2b2e31", { rough: 0.5 })); // 电源适配器（插 220V 插座，出 24V）
    block(kit, [x - 0.022, y + 1.013, -2.955], [x + 0.022, y + 1.072, -2.953], mat("#4a4f55", { rough: 0.45 })); // 机身正面浅边 + 绿色电源灯（和 01-1 的 a2-rooms.js ⑥ 一排房间画法一致）
    block(kit, [x + 0.01, y + 1.058, -2.953], [x + 0.016, y + 1.064, -2.951], new THREE.MeshBasicMaterial({ color: "#52f07a", toneMapped: false }));
    pipe(kit, [[x, y + 1.075, -2.975], [x, y + 1.38, -2.975]], 0.005, "#1e2124");
    label(kit, "220V 插座 · 适配器转 24V", [x + 0.24, y + 1.04, -2.95], "tag tag-dim"); // 11-10 用户：插的是家用 220V 插座
    item(() => LIB.installed.has(`${key}p`) && !roomRow(), ROOM_S, kit);
    return { g, at: [x, y + 1.62, -2.9] };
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
  const sources = [...ROOMS.map((r) => [ROOM_S, r.at, true]), [FQ31_S, [pAnt[0], pAnt[1] + 0.2, pAnt[2]], false, "pant"]];
  for (const [schemes, at, isRoom, need] of sources) {
    const w = waves(SIG, at, { size: 0.35 });
    const l = link(SIG, new THREE.Vector3(...at), CLOUDV, { color: BLUE, lift: 1.0, dots: 4, speed: 0.45, opacity: 0.85, near: 0.04, far: 0.14 }); // link 要的是 Vector3（给数组算不出弧线）
    updates.push((dt, camera, mode) => {
      const on = LIB.open && schemes.includes(mode) && LIB.installed.has("cloud") && (!need || LIB.installed.has(need)) && !(isRoom && (roomRow() || LIB.plan?.stages?.[LIB.stage]?.hideUplink)) ? 1 : 0;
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
  const union = (...b) => b.reduce((a, x) => a.union(x));
  const chlBox = (i) => new THREE.Box3().setFromObject(CHLS[i].g);
  // 柜门朝东（+x）、合页在南（+z）：往柜里看时从东、略偏北看，开着的门不挡
  const VIEW = track({
    in1: () => ({ box: cabBox(c1), dir: [1, 0.32, -0.28] }),
    in2: () => ({ box: cabBox(c2), dir: [1, 0.32, -0.28] }),
    // 接 485 那一步：正对柜子、只稍微抬一点（in1 从上往下看，柜顶的檐挡住顶上线槽，485 线顶上那一段看不到；11-13）
    in1w: () => ({ box: cabBox(c1), dir: [1, 0.08, -0.12], pad: 1.02 }),
    rec1: () => ({ box: cabBox(c1, 0.62).union(ptBox(V(c1, [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3]), 0.3)), dir: [1, 0.26, -0.34], pad: 1.02 }), // 柜子 + 门外侧的说明牌 + 头上的配套牌（rule 在柜顶上 0.42 m；11-12 从 0.12 加到 0.62，原来配套牌在框外看不到）
    top1: () => ({ box: cabBox(c1, 0.3), dir: [1, 0.75, -0.2] }),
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
  if (DUTY4) door("duty4", DUTY4);
  const DROP = [box(-12.8, 0, -3.05, -10.25, 2.4, -2.25)]; // 1# 主机西边的冷机配电柜、电表柜：和这几条方案无关，虚化

  // ---------- 读进四条方案 ----------
  const ctx = { ...ctx0, X, THREE, LIB, R, box, door, DOORS, roomRow, item, anim, cable, wire, psu, psu30, P30, duty4Sw, WIRE_R, libPiece, tagLib, updates, W01, c1, c2, ROOMS, pbox, CHL_Z, KW_AT, SIG, CLOUDV, CLOUD0, CAM, VIEW, V, cabBox, ptBox, union, chlBox, sprite, drawWeather, drawCloud, link, waves, pulse, BLUE, GREEN, ORANGE, W_S, ROOM_S, PUMP_S, FQ31_S };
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
  const sharedTick = (dt, mode) => {
    const P = LIB.plan, st = P?.stages?.[LIB.stage];
    for (const it of ITEMS) {
      const on = LIB.open && it.schemes.includes(mode) && (typeof it.key === "function" ? !!it.key() : LIB.installed.has(it.key));
      for (const o of it.objs) {
        if (o.isCSS2DObject) o.userData.hidden = !on; // 标签由 kit 每帧按 userData.hidden 开关
        else if (o.visible !== on) o.visible = on;
      }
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
      const animationDelta = LIB.stage === 4 && LIB.installPaused && [10, 12].includes(mode) ? 0 : dt;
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
    if (fxOn && !LIB.presentationMoving) LIB.fxT += dt;
    LIB.fxDone = fxOn && LIB.fxT >= (P.fx?.dur ?? 3.4);
    // quiet：这一块收起主机名、柜子「点击开门」这几块牌子，免得和天气卡片、功率、指令牌叠在一起
    { const quiet = LIB.open && !!st?.quiet;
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
  return { PLANS, CAM, VIEW, tick, screens, DUTY4, REGIONS, DROP, CABS, DOORS, doorCabs: [c1, c2], hero: () => new Set(ITEMS.flatMap((it) => it.objs)), flowFactor: () => (LIB.open && LIB.fx && LIB.plan?.fxFlow ? LIB.plan.fxFlow : 1) };
}
