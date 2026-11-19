// 方案库 · 03 风冷模块类小机房的共用部分（2026-11-12 01-1 窗口照 01 的 lib-a.js 写的，不 import 01 的文件）。
// 这里放几条方案都要用的三维件、云平台和上云动画、镜头工具、每帧的通用逻辑；每条方案自己的内容（讲解、安装步骤、效果动画、配套清单、
// 本条独有的三维件）写在 plans/cN.js（N = 网址里的 lib=N）。界面、目录、步骤引擎在 plan-library.js。
// 件的出现规则（和 01 一样）：方案库的方案（kit 里 lib: true）只显示 userData.lib 里有本方案号的产品件，再看 LIB.installed 里有没有这件的步骤键；
//   非产品件（导轨、线、天线、云、牌子）用 item(步骤键, 方案号列表, ...物体) 登记，每帧按同样的规则开关。
// 现场（客户原有）：屋面 8 台风冷模块并成一组（算 1 台主机，11-12 大脑定：W01P 手册「1 组机组、最多 10 台同型号主机」），8# 是主控模块，
//   电控箱里的主控板带 485 口；两台冷冻水泵（1# 用、2# 备）；原有水泵柜（两台变频器，柜门不贴飞奕标）；1F～3F 各一间客房，风机盘管 + 墙上原来的普通温控器。
//   场景里改造后才有的东西（飞奕阀门控制柜、控制柜、电动阀柜、各层回水电动阀、模块进水电动阀、原来那台装着飞奕模块的水泵柜）方案库里藏掉（main.js 的 RETRO）。
// 数字（出水 7 → 8 ℃、机组功率 120 → 114 kW、50 → 40 Hz、温差 2.5 → 4.5 ℃、客房 24.5 ℃）都是教学示意，不是实测。
import { THREE } from "./kit/exhibit-kit.js";
import { pipe as pipe0, block, cyl, label, mat, M as MAT, SUP as SUP_C, RET as RET_C } from "./kit/equipment.js";
import { waves, link, pulse, BLUE } from "./signals.js";
import { sprite, drawCloud, drawWeather, cloneVisual } from "./lib-icons.js";
import { createGuide } from "./fx-guide.js";
import { loc, loc1, RF, ROOM } from "./plans/loc-tag.js";
import c1, { META as M1 } from "./plans/c1.js";
import c2, { META as M2 } from "./plans/c2.js";
import c3, { META as M3 } from "./plans/c3.js";
import c4, { META as M4 } from "./plans/c4.js";
import c5, { META as M5 } from "./plans/c5.js";
import c6, { META as M6 } from "./plans/c6.js";
import c7, { META as M7 } from "./plans/c7.js"; // 01-2 窗口（中投资 129）
import c8, { META as M8 } from "./plans/c8.js"; // 01-2 窗口（中投资 137）

// 每条方案一个文件（键是 lib=N）；方案号（mode）接在 main.js 原来 6 个方案后面：lib=1～6 → 7～12，13 是「改造前 / 只看文字」。加新文件时方案号接着往后编、要连号
const PLAN_FILES = { 1: [c1, M1], 2: [c2, M2], 3: [c3, M3], 4: [c4, M4], 5: [c5, M5], 6: [c6, M6], 7: [c7, M7], 8: [c8, M8] };
export const LIB_MODE = { ...Object.fromEntries(Object.entries(PLAN_FILES).map(([seq, [, m]]) => [seq, m.mode])), base: 13 };
// 方案号：lib=1～6 → 7～12（没文件的先占个空方案），13 是「改造前」；lib=7 以后的条接着往后编（lib=7 → 14、lib=8 → 15……），META.mode 写这个号，方案号要连号
const SEQ_MODES = [7, 8, 9, 10, 11, 12];
export const LIB_MODES = [
  ...SEQ_MODES.map((id, i) => PLAN_FILES[i + 1]?.[1] ?? { mode: id, name: `方案库 · 第 ${i + 1} 条（待做）`, products: [] }),
  { mode: 13, name: "方案库 · 改造前", products: [] },
  ...Object.entries(PLAN_FILES).filter(([seq]) => Number(seq) > SEQ_MODES.length).map(([, [, m]]) => m),
].map((m) => ({ id: m.mode, name: m.name, products: m.products, hidden: true, lib: true })).sort((a, b) => a.id - b.id);
const ALL_LIB = LIB_MODES.map((m) => m.id);
// 哪几条用到哪类共用件（方案号）：W01P 装主控模块电控箱 1、2、5、6 条；4G 温湿度 2、5 条；F18G 3、6 条；FQ24 + 温度传感器 4、5、6 条
export const W_S = [7, 8, 11, 12], ROOM_S = [8, 11], STAT_S = [9, 12], PUMP_S = [10, 11, 12];
export const GREEN = "#35c46a"; // 485 通讯线：绿色细线（01 一样）
export const ORANGE = "#ffa62b"; // 云平台下发：橙色飞线
export const WIRE_R = 0.007; // 场景里走的线；柜里 0.003～0.004
const DOT = "#b8ffcf";
// 这里画的线（pipe）都标成「④ 能长出来的线」（2026-11-18 照 01：照 01 标准改过的条 std18 在 ④ 装这一步时线从起点一点点长到终点，sharedTick 的 growWire）。
//   共用的 pipe() 一圈 16 段（一段 96 个索引），wire() 一圈 8 段（48 个），wireSeg 记下来按段长；不是 std18 的条、不是这一步装的线不受影响
const pipe = (...a) => { const m = pipe0(...a); m.userData.wire = true; m.userData.wireSeg = 96; return m; };

// 方案库的运行状态（plan-library.js 写，三维件读），和 01 一样：open 在不在方案库；plan 现在的方案；stage 第几块（方案文件编号 1～6）；installed 装好了哪些步骤键；
// anim 这一步正在装的步骤键；fx 在看节能效益，fxT 放到第几秒，fxDone 放完了；handOn 安装时 485 光点来回跑；qty ⑤ 配套数量填的数；way 当前装法；
// fxHold ③ 演示停在这一步等点「下一步」（plan-library.js 写，fxT 不走）；pick 当前选型（室内温度计）；stepSerial ④ 第几次进这一步（重放本步也加 1）
export const LIB = { open: false, installed: new Set(), fx: false, fxHold: false, plan: null, anim: new Set(), preview: false, fxT: 0, fxDone: false, stage: 1, rowN: 1, handOn: false, qty: {}, way: null, pick: null };

// 原来的普通温控器面板（旋钮调温度 + 风速拨杆，不联网；照 01 plans/a6.js 的 oldFace）
function oldFace(set, fan) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const c = cv.getContext("2d");
  c.fillStyle = "#f3efe6";
  c.fillRect(0, 0, 256, 256);
  c.strokeStyle = "#c9c2b2";
  c.lineWidth = 6;
  c.strokeRect(8, 8, 240, 240);
  const cx = 128, cy = 112, r = 66, a0 = (-225 * Math.PI) / 180, a1 = (45 * Math.PI) / 180;
  const ang = (t) => a0 + ((t - 10) / 20) * (a1 - a0);
  c.strokeStyle = "#8b8574";
  c.lineWidth = 3;
  for (let t = 10; t <= 30; t += 2) {
    const a = ang(t), k = t % 10 ? 0.88 : 0.8;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k);
    c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    c.stroke();
  }
  c.fillStyle = "#5b5648";
  c.font = "bold 20px sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const t of [10, 20, 30]) c.fillText(String(t), cx + Math.cos(ang(t)) * r * 0.62, cy + Math.sin(ang(t)) * r * 0.62);
  c.fillStyle = "#e2dccd";
  c.beginPath();
  c.arc(cx, cy, 30, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = "#a59f8e";
  c.stroke();
  c.strokeStyle = "#c2410c";
  c.lineWidth = 6;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx + Math.cos(ang(set)) * 44, cy + Math.sin(ang(set)) * 44);
  c.stroke();
  const labels = ["关", "低", "中", "高"], xs = [56, 104, 152, 200];
  c.fillStyle = "#d8d2c3";
  c.fillRect(44, 206, 168, 12);
  labels.forEach((t, i) => {
    c.fillStyle = "#5b5648";
    c.font = "18px sans-serif";
    c.fillText(t, xs[i], 236);
  });
  c.fillStyle = "#4b4638";
  c.fillRect(xs[labels.indexOf(fan)] - 10, 198, 20, 28);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// only：轻量打开（网址带 lib=N，2026-11-12 照 01 的做法）时只建第 N 条（加上 NEEDS 里它借用的条），共用件也只建它用得到的那几组；不给就全建（调试用）
export const NEEDS = {}; // 第 N 条借用了哪几条的方案文件（现在没有借用的：第 5、6 条用的是共用件，第 8 条用的 c7-cab.js 不是方案文件）
const NEED = { w01: [1, 2, 5, 6], rooms: [2, 5], pcab: [1, 2, 3, 4, 5, 6], pump: [4, 5, 6] }; // 共用件分组 → 哪几条用（w01 主控模块电控箱里的 W01P；rooms 客房 4G 温湿度；pcab 原有水泵柜；pump 温度传感器、FQ24、飞奕箱）
export function buildLib(X, ctx0, { only = null } = {}) {
  const { world, MODS, PUMPS, FLOORS, ROOF, EBOX, CZ, Z0, PXS, PZ } = ctx0;
  const WANT = only ? new Set([String(only), ...(NEEDS[only] ?? []).map(String)]) : null;
  const use = (seq) => !WANT || WANT.has(String(seq));
  const need = (k) => NEED[k].some(use);
  const V3 = THREE.Vector3;
  const ITEMS = []; // { objs, schemes, key }
  const item = (key, schemes, ...objs) => (ITEMS.push({ key, schemes, objs }), objs[0]);
  const has = (k) => LIB.installed.has(k);
  // 现在镜头在哪一站（镜头名）：④ 安装是这一步的 cam，别的块是巡看这一站的 cam（没有巡看就是这一块的 cam）
  const camNow = () => {
    const P = LIB.plan;
    if (!P) return "";
    if (LIB.stage === 4) return P.steps?.[window.__lib?.S?.step ?? 0]?.cam ?? "";
    const st = P.stages?.[LIB.stage];
    return st?.tour?.[LIB.tourI ?? 0]?.cam ?? st?.cam ?? "";
  };
  // onCam(正则, 块)：在 ②（方案文件编号 3）、④ 预设（2）这几块里，只在镜头名对得上的那一站出（11-12 01-2 走查：牌子在别的站会露在画面边上、压别的牌）；别的块不管
  const onCam = (re, stages = [2, 3]) => !stages.includes(LIB.stage) || re.test(camNow());
  // camTag(产品件的小牌, 镜头名正则)：④ 安装时这块小牌只在镜头名对得上的那几步出（11-13 走查：镜头在水泵柜里时，电控箱 W01P 的小牌落到左上角「← 返回」那一条；
  //   最后一步看柜子时，回水总管温度传感器的小牌被框边切掉半截）。产品件的小牌由 kit 按产品出没管，这里只在对不上时另外收起、对上了再放出来
  const CAM_TAGS = [];
  const camTag = (tag, re) => tag && CAM_TAGS.push([tag, re]);
  // userData.key：步骤键（2026-11-18 照 01）——照 01 标准改过的条（plan.std18）在 ④ 装这一步时，带 key 的产品先悬在导轨上方、再挂上沿压卡扣（sharedTick 的卡装）
  const libPiece = (name, key, schemes, parent = world) => {
    const g = X.piece(name, parent);
    Object.assign(g.userData, { lib: schemes, libOnly: true, when: () => LIB.installed.has(key), key });
    return g;
  };
  const tagLib = (g, key, schemes) => Object.assign(g.userData, { lib: schemes, libOnly: true, when: () => LIB.installed.has(key), key });
  const cable = (pts, key, schemes, color = GREEN, r = WIRE_R) => item(key, schemes, pipe(world, pts, r, color));
  const updates = []; // (dt, camera, mode) => {}
  const ANIMS = [];
  const anim = (key, schemes, set, dur = 1.2) => ANIMS.push({ key, schemes, set, u: 0, dur, shown: -1 });
  const TG = "tag tag-main tag-lib";
  // ---------- 照 01 小投资四条（11-18 定型）改过的条：方案文件写 std18: true（2026-11-18 晚搬过来，01 是写死方案号 LOC_MODES = [4, 5, 6, 7]，
  //   03 两个窗口分着改，改一条开一条，不在这里写死）。只对这些条做：牌子换成「在哪 + 是什么」（locSwap）、② 推荐产品忽闪、④ 卡导轨 + 线一根根长、
  //   ④ 总览浅蓝占位（ovSpot）、挂新飞奕箱闪两下（newBox）、柜里灰色小字名字牌收起、点产品卡的说明让开进度卡。没写的条照旧 ----------
  const STD = new Set(); // 方案号（读进各条方案以后按 plan.std18 填）
  const stdOn = (mode) => LIB.open && STD.has(mode);
  // locSwap(牌, 新字)：照 01——牌是 X.tag / din 的名字牌 / label()；柜子的「点击开门」牌只换前面的柜名（后面的「点击开门 / 关门」由柜门管）。
  //   牌里有 data-screen 读数的不能换（换了读数就断了），另建一块。③ 节能效益不换（演示里各条自己一套牌）
  const LOC = [];
  const locSwap = (t, html) => {
    const el = t?.element ?? t;
    if (!el) return t;
    const hint = el.querySelector?.(".hint-open"), tn = hint && el.firstChild?.nodeType === 3 ? el.firstChild : null;
    LOC.push({ el, tn, a: tn ? tn.nodeValue : el.innerHTML, b: html, on: false });
    return t;
  };
  // ---------- 柜里的细导线（照 01 lib-a.js，2026-11-13 用户截图：「连接线不要这么粗糙」）----------
  //   共用的 pipe() 是给水管用的：细线拐弯处被拉成斜的一截，还带水流的发光材质。柜里的线用这个：只沿 x / y / z 走（斜的一段自动拆开，先 x、再 z、最后 y），
  //   拐角是圆弧（半径约 3 mm），普通哑光塑料皮；glow 给 485 这类要显眼的线一点自发光。wire(父组, 点列, 半径, 颜色, { glow, bend })，默认半径 1.1 mm，返回网格。
  //   照 01 标准的条在 ④ 装这一步时，wire() 画的线从起点一点点长到终点（sharedTick 的 growWire）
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
    const pts = ortho(points).map((p) => new V3(...p));
    if (pts.length < 2) { const g = new THREE.Group(); parent.add(g); return g; }
    const cp = new THREE.CurvePath();
    let from = pts[0].clone();
    for (let i = 1; i < pts.length; i++) {
      const corner = pts[i];
      if (i === pts.length - 1) { cp.add(new THREE.LineCurve3(from, corner)); break; }
      const a = corner.clone().sub(pts[i - 1]), b = pts[i + 1].clone().sub(corner);
      const cut = Math.min(bend ?? Math.max(r * 3, 0.003), a.length() * 0.45, b.length() * 0.45);
      const p0 = corner.clone().sub(a.normalize().multiplyScalar(cut)), p1 = corner.clone().add(b.normalize().multiplyScalar(cut));
      if (from.distanceTo(p0) > 1e-5) cp.add(new THREE.LineCurve3(from, p0));
      cp.add(new THREE.QuadraticBezierCurve3(p0, corner.clone(), p1));
      from = p1;
    }
    const len = cp.getLength();
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(cp, Math.min(900, Math.max(12, Math.ceil(len / 0.0015))), r, 8, false), wireMat(color, glow));
    mesh.userData.wire = true; // ④ 安装接线那一步：从起点往终点长出来（sharedTick 的 growWire）
    parent.add(mesh);
    return mesh;
  }
  // 柜子 / 组的局部坐标 → 世界
  const V = (o, p) => {
    const g = o.g ?? o;
    g.updateMatrixWorld(true);
    return g.localToWorld(new V3(...p)).toArray();
  };
  const ptBox = (p, r = 0.35) => new THREE.Box3(new V3(...p).subScalar(r), new V3(...p).addScalar(r));
  const box3 = (a, b) => new THREE.Box3(new V3(...a.map((v, i) => Math.min(v, b[i]))), new V3(...a.map((v, i) => Math.max(v, b[i]))));
  const union = (...b) => b.reduce((a, x) => a.clone().union(x));
  const cabBox = (cab, up = 0) => {
    cab.g.updateMatrixWorld(true);
    const pts = [];
    for (const x of [-cab.w / 2, cab.w / 2]) for (const y of [0, cab.h + up]) for (const z of [-cab.d / 2, cab.d / 2]) pts.push(cab.g.localToWorld(new V3(x, y, z)));
    return new THREE.Box3().setFromPoints(pts);
  };
  const path = (pts) => {
    const c = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return c;
  };

  // 柜里的灰色小字名字牌（30W开关电源、75W开关电源）：照 01 标准改过的条（std18）里收起（2026-11-18 用户截图圈出 01 ② 柜底这块：「字也看不清，没必要的话就去掉」）。
  //   电源是什么、给谁供电，柜上的配套牌、下面的产品卡片已经写了；② 里电源自己会闪。没改的条照旧显示
  const DIM_LBS = [];
  updates.push((dt, cam, mode) => {
    const off = stdOn(mode);
    for (const lb of DIM_LBS) {
      if (off) (lb.userData.hidden = true), (lb.userData.dimOff = true);
      else if (lb.userData.dimOff) (lb.userData.hidden = !!lb.userData.ghostMuted), (lb.userData.dimOff = false); // 收起前要是被虚化藏着，还藏着
    }
  });
  // ---------- 开关电源 75W（产品库「75W开关电源」模型；2026-11-12 用户定：方案库里的开关电源只用产品库的 30W / 75W 两款）----------
  //   75W：给 FQ24、WTEE 这类要 24V 的产品供电，装了它们的柜子 / 箱子各一个（原文没列，3D 和 3D 清单里有，右边不列）；W01P 用自己的 30W（rail30）。
  // psu(父组, [x, y, z], { key, schemes, to, labelAt, label, scale, side })：[x, y, z] 是电源背面中心（中心对准导轨），正面朝父组 +z；
  //   to 是要接 24V 的产品接线点（父组坐标）。模型的端子（产品照片）：顶上 -V +V 是 24V 输出，底下 N L 是 220V 输入。
  //   24V 红黑线：顶上输出端子 → 往上一点 → 横着走到目标上方 → 落到目标（side 给了就先横到 side 这根竖线槽、再下去、再横到目标，免得穿过别的产品）。
  //   底下画两根短的 220V 进线头，bottom 是它们的下端（外面接 220V 的线接这里）。尺寸：宽 32 × 高 129 × 深 112 mm（产品模型实测）。
  const P75 = { w: 0.0322, h: 0.129 };
  function psu(parent, [x, y, z], { key = null, schemes = ALL_LIB, to = [], label: withLabel = true, labelAt = null, scale = 1, side = null } = {}) {
    const w = P75.w * scale, h = P75.h * scale, y0 = y - h / 2, yt = y0 + h, zf = z + 0.05 * scale;
    const g = new THREE.Group();
    g.position.set(x, y0, z);
    g.add(X.product("75W开关电源", scale));
    parent.add(g);
    const parts = [g];
    to.forEach(([tx, ty, tz], j) => {
      [["#d8322b", w * 0.3, 0], ["#1d1f22", w * 0.1, 0.004]].forEach(([col, px, dz]) => {
        const yA = Math.max(yt, ty) + 0.012 + j * 0.008 + dz, ex = tx + (col === "#d8322b" ? -0.003 : 0.003);
        const run = side == null
          ? [[ex, yA, zf], [ex, ty, zf], [ex, ty, tz]]
          : [[side + dz, yA, zf], [side + dz, ty + 0.03 + dz, zf], [ex, ty + 0.03 + dz, zf], [ex, ty, zf], [ex, ty, tz]];
        parts.push(pipe(parent, [[x + px, yt - 0.006, zf], [x + px, yA, zf], ...run], 0.0018, col));
      });
    });
    parts.push(...[["#2457c5", -w * 0.3], ["#8a4b2a", -w * 0.1]].map(([col, px]) => pipe(parent, [[x + px, y0 + 0.004, zf], [x + px, y0 - 0.02, zf]], 0.0018, col)));
    const tag = withLabel ? X.tag(g, "75W开关电源 · 220V 转 24V", labelAt ? [labelAt[0], labelAt[1] + h / 2, labelAt[2]] : [0, -0.04, 0.12 * scale], "tag tag-dim tag-lib") : null;
    if (tag) DIM_LBS.push(tag);
    if (key) item(key, schemes, ...parts, ...(tag ? [tag] : []));
    return { g, tag, parts, bottom: [x - w * 0.2, y0 - 0.02, zf], left: x - w / 2 - 0.012, right: x + w / 2 + 0.012 };
  }

  // ---------- 30W开关电源（产品库「30W开关电源」）：每台主机一个，专给 W01P 供 24V（2026-11-12 用户定：每台主机 W01P + 30W开关电源）----------
  // 放法（11-12 用户截图）：箱里原来只给 W01P 供电的那个开关电源原地换成这个模型（同一根导轨、同一个位置，按模型实际尺寸，不缩放）；
  //   同一个箱里还有 FQ24 / WTEE 等别的产品时，箱子另有一个 75W 给它们（psu），每个 W01P 一个 30W（挨着 W01P）。
  // rail30(父组, W01P 底边中心 [x, y, z], { railY, x, key, schemes, cab, piece, label })：
  //   电源中心对准导轨 railY；x 给了就放在 x（原地替换），没给就挨在 W01P 左边、中间空 10 mm（11-12 大脑：并排不叠；W01P 比 30W 深 28 mm，挨太近斜着看会盖住 30W）。
  //   模型的端子（产品照片同款导轨电源）：顶上 -V +V 是 24V 输出，底下 N L 是 220V 输入。
  //   红黑两根 24V 供电线（不是 485）：顶上输出端子 → 往上一点 → 从电源右边落下 → 到 W01P 底下的电源端子；底下画两根短的 220V 进线头，bottom 是它们的下端（外面接 220V 用）。
  //   cab：装在 X.cabinet 柜子里时传柜子（走 X.din，柜门关着时牌子自己收）；piece: false 时只画样子、不登记成产品件（一排复制的几套用）。
  //   尺寸（产品模型实测）：30W 电源宽 35 × 高 90 × 深 58 mm，W01P 宽 27 mm。
  const P30 = { w: 0.035, h: 0.09 }, W01P_W = 0.027, GAP30 = 0.01, PAIR30 = 0.082; // PAIR30：一对「30W + W01P」排几对时的间距（对与对之间也空 10 mm）
  const LABEL30 = "30W开关电源 · 220V 转 24V";
  function rail30(parent, [wx, wy, wz], { key = null, schemes = ALL_LIB, railY, x = null, cab = null, piece = true, label = true, labelAt = [0, -0.032, 0.075] } = {}) {
    const cx = x ?? wx - W01P_W / 2 - GAP30 - P30.w / 2, y0 = railY - P30.h / 2;
    let g, tag = null;
    if (cab && piece) {
      g = X.din(cab, "30W开关电源", [cx, y0], { scale: 1, text: LABEL30, labelAt });
      tagLib(g, key, schemes);
      tag = g.userData.label;
      tag.element.className = "tag tag-dim tag-lib";
      if (!label) tag.parent.remove(tag), (tag = g.userData.label = null); // 箱里别的牌已经写了「W01P + 30W开关电源」时不再出它自己的小牌
      wz = g.position.z;
    } else {
      g = piece ? libPiece("30W开关电源", key, schemes, parent) : new THREE.Group();
      if (!piece) parent.add(g);
      g.position.set(cx, y0, wz);
      g.add(X.product("30W开关电源", 1));
      if (label) tag = X.tag(g, LABEL30, labelAt, "tag tag-dim tag-lib");
    }
    g.userData.lift = 0.08;
    if (tag) DIM_LBS.push(tag);
    const zf = wz + 0.045, yt = y0 + P30.h, xr = cx + P30.w / 2 + 0.004, yb = Math.min(y0, wy) - 0.012;
    // 24V：顶上 +V（红）、-V（黑）→ 上 → 右 → 顺电源右边落下 → 到 W01P 底下的电源端子
    const wires = [["#d8322b", 0.011, 0, 0], ["#1d1f22", 0.004, 0.004, 0.0035]].map(([col, tx, dy, dx]) => pipe(parent, [[cx + tx, yt - 0.004, zf], [cx + tx, yt + 0.012 + dy, zf], [xr + dx, yt + 0.012 + dy, zf], [xr + dx, yb - dy, zf], [wx - 0.006 + dx, yb - dy, zf], [wx - 0.006 + dx, wy + 0.004, zf]], 0.0018, col));
    // 220V 进线头：底下 N（蓝）、L（棕）各一小段
    const stubs = [["#2457c5", -0.011], ["#8a4b2a", -0.004]].map(([col, tx]) => pipe(parent, [[cx + tx, y0 + 0.004, zf], [cx + tx, y0 - 0.02, zf]], 0.0018, col));
    if (key) item(key, schemes, ...wires, ...stubs, ...(tag && !piece ? [tag] : []));
    return { g, tag, wires: [...wires, ...stubs], bottom: [cx - 0.0075, y0 - 0.02, zf] };
  }

  // ---------- 云平台和 4G 上云（步骤键 cloud）----------
  const SIG = new THREE.Group();
  SIG.userData.lib = ALL_LIB; // 不被虚化
  world.add(SIG);
  const CLOUD0 = [4.2, ROOF + 4.6, 1.2]; // 默认：屋面东侧上方
  const CLOUDV = new THREE.Vector3(...CLOUD0);
  const CLOUD_ICON = sprite(drawCloud, 0.9, 0.54);
  SIG.add(CLOUD_ICON);
  // cloudTour0：③ 巡看走到近景以后收起；cloudTours：③ 只在这几站出（例如 [0, 1]）
  item(() => has("cloud") && !LIB.plan?.stages?.[LIB.stage]?.hideCloud && !(LIB.fx && LIB.plan?.cloudTour0 && (LIB.tourI ?? 0) > 0) && !(LIB.fx && LIB.plan?.cloudTours && !LIB.plan.cloudTours.includes(LIB.tourI ?? 0)), ALL_LIB, CLOUD_ICON);

  // =====================================================================================================
  // 主控模块（8#）电控箱：客户原有的主控板（带 485 口）；W01P、导轨、30W开关电源、485 线、柜顶 4G 吸盘天线（第 1、2、5、6 条方式一）
  //   电控箱在模块东端（main.js 的 EBOX：原来的实心箱换成空腔箱 + 外侧一扇门）。EB 是贴在箱内背板上的一块安装面：局部 +z 朝箱门（世界 +x），+x 往北（世界 -z）
  //   步骤键：has485 ② 主控板 485 口一闪一闪；rail 导轨；w1 W01P + 30W开关电源；w1w 485 线；ant 天线 + 220V 接电
  // =====================================================================================================
  const M8 = MODS[7];
  const EB = new THREE.Group();
  EB.position.set(1.112, EBOX.ey, EBOX.ez);
  EB.rotation.y = Math.PI / 2;
  M8.g.add(EB);
  EB.userData.lib = ALL_LIB;
  // 主控板（客户原有，方案库里一直在；箱门关着时看不见）
  const board = new THREE.Group();
  EB.add(board);
  block(board, [-0.215, 0.02, 0], [-0.005, 0.255, 0.01], mat("#1f6b45", { rough: 0.6 }));
  for (const [x0, y0, w, h] of [[-0.19, 0.17, 0.05, 0.05], [-0.12, 0.19, 0.035, 0.035], [-0.07, 0.15, 0.04, 0.025], [-0.18, 0.08, 0.03, 0.05]]) block(board, [x0, y0, 0.01], [x0 + w, y0 + h, 0.016], MAT.dark);
  for (let i = 0; i < 5; i++) block(board, [-0.2 + i * 0.03, 0.235, 0.01], [-0.185 + i * 0.03, 0.25, 0.022], mat("#2f8a4f"));
  item(() => true, ALL_LIB, board); // 只在方案库里有（原来的场景不动）
  const PORT_AT = [-0.04, 0.045, 0.01];
  block(board, [PORT_AT[0] - 0.02, 0.03, 0.01], [PORT_AT[0] + 0.02, 0.06, 0.028], mat("#2fa35a", { rough: 0.5 })); // 485 插拔端子（绿）
  const PORT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
  const portGlow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.022), PORT);
  portGlow.position.set(PORT_AT[0], 0.045, 0.02);
  EB.add(portGlow);
  const portTag = X.tag(EB, "已有：主控板 485 通讯口（Modbus）", [-0.1, -0.03, 0.09], `${TG} tag-note`);
  item(() => has("has485") && onCam(/^eb|ebN$|nww$|^c[12]b485$/), W_S, portGlow, portTag);
  locSwap(portTag, loc(`${RF} · 主控模块（8#）电控箱里`, "<b>已有</b>：主控板 485 通讯口（Modbus）")); // ②、④ 预设巡看到别处时收起（11-13：第 5、6 条方式二「水泵柜东边 · 飞奕箱的位置」那站，这块牌压在变频器读数牌上）
  const boardTag = X.tag(EB, "主控模块主控板 · 管着 8 台模块", [-0.11, 0.29, 0.06], "tag tag-dim tag-lib");
  item(() => LIB.stage === 2 || LIB.stage === 4, W_S, boardTag);
  locSwap(boardTag, loc1(`${RF} · 8# 电控箱`, "主控板 · 管着 8 台模块"));
  // 电控箱的门（main.js 管门的转动，这里只给开 / 关的意思）
  const DOORS = { ebox: { set: (o) => (EBOX.libOpen = o) } };
  const door = (name, cab) => ((DOORS[name] = cab), cab);
  const REC_AT = [-1.0, 0.2, 0.25]; // W01P 说明牌：电控箱南边（画面左边），不压箱里的产品牌
  let W01 = null, ebPsu = null, hand = () => {};
  if (need("w01")) {
  // 导轨（长出来）
  const RAIL_Y = -0.13;
  const rail = block(EB, [-0.215, RAIL_Y - 0.0175, 0], [0.215, RAIL_Y + 0.0175, 0.008], MAT.steel);
  anim("rail", W_S, (u) => ((rail.visible = u > 0.01), rail.scale.set(Math.max(0.01, u), 1, 1)), 0.9);
  // W01P（产品件，背面贴导轨、中心对准导轨）
  const W_H = 0.135, W_X = 0.07;
  const w01 = libPiece("W01P", "w1", W_S, EB);
  w01.position.set(W_X, RAIL_Y - W_H / 2, 0.008);
  w01.add(X.product("W01P", 1));
  w01.userData.lift = 0.08;
  w01.userData.tag = X.tag(w01, "W01P 水机控制器", [0, W_H + 0.05, 0.06]);
  camTag(w01.userData.tag, /^eb|up$/); // ④ 只在看电控箱、通电上云那几步出
  locSwap(w01.userData.tag, loc(`${RF} · 8# 电控箱里`, "<b>W01P</b>：读整组模块运行数据、远程改出水温度"));
  // ② 推荐产品：照 01 标准改过的条里收起 W01P 自己的名字牌——旁边的说明牌（wrec）已经写了它是干嘛的，两块叠在一起（11-18 自测截图）
  updates.push((dt, cam, mode) => {
    const t = w01.userData.tag;
    if (!t) return;
    if (stdOn(mode) && LIB.stage === 3) (t.userData.hidden = true), (t.userData.w01Off = true);
    else if (t.userData.w01Off) (t.userData.hidden = false), (t.userData.w01Off = false);
  });
  // 30W开关电源：原来那个开关电源的位置原地换成产品库的 30W开关电源（箱里只有 W01P 一件，11-12 用户定），24V 红黑线接到 W01P
  ebPsu = rail30(EB, [W_X, RAIL_Y - W_H / 2, 0.008], { key: "w1", schemes: W_S, railY: RAIL_Y, x: -0.12, labelAt: [0, -0.04, 0.08] });
  // 485 线：W01P 底下 → 往下、往北 → 主控板 485 端子底下
  const W485 = [[W_X + 0.006, RAIL_Y - W_H / 2, 0.035], [W_X + 0.006, -0.245, 0.035], [PORT_AT[0], -0.245, 0.035], [PORT_AT[0], 0.03, 0.035], [PORT_AT[0], 0.03, 0.022]];
  const w485 = pipe(EB, W485, 0.0028, GREEN);
  item("w1w", W_S, w485);
  hand = pulse(EB, path(W485), { color: DOT, r: 0.006 }); // 485 线里的通讯光点
  // 220V：电控箱里原有的端子排 → 开关电源顶上
  block(EB, [-0.215, -0.275, 0], [-0.16, -0.245, 0.03], mat("#c9ced2", { rough: 0.5 }));
  // 220V：电控箱里原有的端子排 → 30W 电源底下的 N L 进线端子
  const pB = ebPsu.bottom;
  const pw = pipe(EB, [[pB[0], pB[1], pB[2]], [pB[0], -0.23, pB[2]], [-0.19, -0.23, 0.045], [-0.19, -0.245, 0.045], [-0.19, -0.245, 0.03]], 0.0025, "#3a3f44");
  // 天线：箱顶 4G 吸盘天线，天线线从 W01P 顶上出箱顶
  const antBase = [0.15, 0.3, 0.12];
  const ant = new THREE.Group();
  EB.add(ant);
  cyl(ant, 0.018, 0.012, antBase, MAT.dark, { segments: 16 });
  cyl(ant, 0.006, 0.2, [antBase[0], antBase[1] + 0.1, antBase[2]], MAT.dark, { segments: 8 });
  pipe(ant, [[W_X, RAIL_Y + W_H / 2, 0.03], [W_X, 0.27, 0.03], [antBase[0], 0.27, 0.03], [antBase[0], 0.27, antBase[2]], [antBase[0], 0.3, antBase[2]]], 0.0018, "#1d1f22");
  const antTip = new THREE.Object3D();
  antTip.position.set(antBase[0], antBase[1] + 0.2, antBase[2]);
  EB.add(antTip);
  item("ant", W_S, ant);
  // 220V 这根：原来跟着天线那一步（ant）出；照 01 标准改的条把「卡导轨 + 卡产品 + 接电」并成一步，写步骤键 w1p 时跟着那一步出、那一步长出来
  item(() => has("ant") || has("w1p"), W_S, pw);
  pw.userData.growOn = () => LIB.anim.has("ant") || LIB.anim.has("w1p");
  W01 = { EB, w01, psu: ebPsu, hand, antTip, leds: [], parts: [rail, ebPsu.g, ...ebPsu.wires, w485, ant, pw], curve: path(W485), w485 }; // curve：485 线的路径（0 在 W01P、1 在主控板），③ 演示画大光点用
  // 指示灯（照 01：通电电源灯常亮、运行慢闪；上云 4G 灯快闪）：贴在 W01P 外面，不按模型里的零件找
  W01.leds = ["#52f07a", "#52f07a", "#3fb6ff"].map((c, k) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.0035, 12), new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: 0.2 }));
    m.position.set(-0.006 + k * 0.006, W_H * 0.82, 0.06);
    w01.add(m);
    return (v) => (m.material.opacity = 0.15 + 0.85 * v);
  });
  // W01P 说明牌、配套牌（③）：电控箱门外侧
  item("wrule", W_S, locSwap(X.tag(EB, "<b>W01P + 30W开关电源 × 1</b> · 每台主机一个（8 台模块并成一组 = 1 台主机）", [0, 0.62, 0.12], `${TG} tag-rule`), loc(`${RF} · 主控模块（8#）电控箱里`, "<b>W01P + 30W开关电源 × 1</b> · 每台主机一套（8 台模块一组 = 1 台）")));
  item("wrec", W_S, locSwap(X.tag(EB, "<b>W01P 水机控制器</b><br>接主控模块主控板 485 口<br>读整组 8 台模块运行数据<br>远程改出水温度 · 自带 4G 上云", REC_AT, `${TG} tag-note tag-rec`), loc(`${RF} · 8# 电控箱`, "<b>W01P</b>：接主控板 485 口，读整组模块数据、<br>远程改出水温度，自带 4G 上云")));
  // W01P → 云平台
  {
    const wv = waves(EB, antTip.position.toArray(), { size: 0.32 });
    const l = link(SIG, antTip, CLOUDV, { color: BLUE, lift: 0.9, dots: 4, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 });
    updates.push((dt, camera, mode) => {
      const on = LIB.open && W_S.includes(mode) && has("cloud") && has("ant") && !LIB.plan?.stages?.[LIB.stage]?.hideUplink ? 1 : 0;
      wv(dt, on, camera);
      l(dt, on, camera);
    });
  }
  } // need("w01")
  // 机组读数牌：出水温度、功率（读数 libOut / libKw）
  const MODS_C = [-2.9, ROOF + 2.9, -1.6];
  // 出水、功率合成一块（11-12 01-2 走查：分两块时拉远了上下压在一起）；步骤键 out7 或 kw 都让它出现。kwTag 留着给方案文件收起用，不再单独显示
  const out7Tag = item(() => has("out7") || has("kw"), W_S, X.tag(world, "风冷模块机组出水 <b data-screen=\"libOut\"></b><br>机组功率 <b data-screen=\"libKw\"></b>", [MODS_C[0] + 1.2, MODS_C[1], MODS_C[2] + 2.6], `${TG} tag-warn`));
  const kwTag = item(() => false, W_S, X.tag(world, "", [MODS_C[0] + 1.2, MODS_C[1] - 0.45, MODS_C[2] + 2.6], TG));

  // =====================================================================================================
  // 客房 4G 温湿度（第 2、5 条）：1F～3F 客房后墙离地 1.5 m 各一台，下面 220V 插座插电源适配器（转 24V），线顺墙接到温湿度出线口（照 01 a2-rooms.js）
  //   步骤键：r1 / r1p（1F）、r2 / r2p（2F）、r3 / r3p（3F）；rsock1～3 ② 已有插座牌；rrule / rrec ③ 配套牌（装了温湿度的房间才出）/ 说明牌
  //   roomOn(i)：⑤ 配套数量里只亮前 n 间（LIB.qty.rooms）
  // =====================================================================================================
  const SX = -5.3, WZ = Z0; // 后墙内表面 z = -5
  // 三间客房各补一块后墙、地面（只在方案库里出现）：场景的后墙、楼板是整栋楼一整块，中心不在客房范围里，虚化时会整块虚掉，温湿度、温控器就像贴在半空。
  //   这几块是普通场景件：这一条留着客房（region 有 rooms）就照常显示，别的条跟着虚化
  const PATCH = [];
  for (const y of FLOORS) {
    PATCH.push(block(world, [-7.6, y, WZ], [-0.9, y + 2.95, WZ + 0.004], MAT.wall), block(world, [-7.6, y, WZ], [-0.9, y + 0.004, -2.4], MAT.slab));
  }
  const roomRow = () => !!LIB.plan?.stages?.[LIB.stage]?.roomRow;
  const roomOn = (i) => !roomRow() || i < Math.round(LIB.qty?.rooms ?? 1);
  // ②、④ 预设巡看到别处时，客房的插座牌、配套牌、说明牌收起（会露在画面边上）
  const roomCam = () => onCam(/room|rec1/);
  let ROOMS = [];
  if (need("rooms")) {
  const SOCKET = mat("#f4f4f1", { rough: 0.4 }), ADAPTER = mat("#2b2e31", { rough: 0.5 }), HOLE = mat("#3a3f45", { rough: 0.6 }), FRAME = mat("#7f8790", { rough: 0.6 }), CORD = mat("#1e2124", { rough: 0.6 });
  const ADAPTER_LED = new THREE.MeshBasicMaterial({ color: "#52f07a", toneMapped: false });
  ROOMS = FLOORS.map((y, i) => {
    const key = `r${i + 1}`;
    const g = libPiece("4G温湿度", key, ROOM_S);
    g.userData.when = () => has(key) && roomOn(i);
    g.position.set(SX, y + 1.5, WZ + 0.005);
    g.add(X.product("4G温湿度", 2.2));
    g.userData.tag = X.tag(g, `4G 温湿度 · ${i + 1}F 客房 <b data-screen="libRoom"></b>`, [0, 0.3, 0.05]);
    // 原有 86 插座（一直在），插适配器（r?p）以后适配器 + 线出现
    const sock = new THREE.Group();
    world.add(sock);
    block(sock, [SX - 0.052, y + 0.991, WZ], [SX + 0.052, y + 1.095, WZ + 0.005], FRAME);
    block(sock, [SX - 0.043, y + 1.0, WZ], [SX + 0.043, y + 1.086, WZ + 0.01], SOCKET);
    for (const dx of [-0.016, 0.016]) block(sock, [SX + dx - 0.004, y + 1.05, WZ + 0.0095], [SX + dx + 0.004, y + 1.068, WZ + 0.0112], HOLE);
    block(sock, [SX - 0.005, y + 1.02, WZ + 0.0095], [SX + 0.005, y + 1.034, WZ + 0.0112], HOLE);
    item(() => true, ROOM_S, sock);
    const kit = new THREE.Group();
    world.add(kit);
    block(kit, [SX - 0.027, y + 1.005, WZ + 0.01], [SX + 0.027, y + 1.08, WZ + 0.048], ADAPTER);
    block(kit, [SX + 0.012, y + 1.06, WZ + 0.048], [SX + 0.018, y + 1.066, WZ + 0.05], ADAPTER_LED);
    const pts = [[SX, y + 1.08, WZ + 0.025], [SX, y + 1.375, WZ + 0.025], [SX, y + 1.46, WZ + 0.03], [SX, y + 1.54, WZ + 0.03], [SX, y + 1.5825, WZ + 0.025]];
    kit.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), 20, 0.0055, 6), CORD));
    X.tag(kit, "220V 插座 · 适配器转 24V", [SX + 0.36, y + 1.04, WZ + 0.08], "tag tag-dim");
    item(() => has(`${key}p`) && roomOn(i), ROOM_S, kit);
    item(() => has(`rsock${i + 1}`) && roomCam(), ROOM_S, locSwap(X.tag(world, `<b>${i + 1}F 客房 · 床头已有 220V 插座</b><br>插适配器（转 24V）就能用，不用布线`, [SX - 0.65, y + 1.05, WZ + 0.15], `${TG} tag-note`), loc(`${ROOM(i + 1)} · 床头`, "<b>已有</b>：220V 插座，插适配器（转 24V）就能用")));
    item(() => has("rrule") && has(key) && roomOn(i) && roomCam(), ROOM_S, locSwap(X.tag(world, "<b>4G 温湿度 × 1</b> · 每个典型房间一个", [SX, y + 2.1, WZ + 0.1], `${TG} tag-rule`), loc(ROOM(i + 1), "<b>室内温度计 × 1</b> · 每个典型房间一个")));
    const tip = new THREE.Object3D();
    tip.position.set(SX, y + 1.62, WZ + 0.1);
    world.add(tip);
    return { g, kit, tip, at: [SX, y + 1.5, WZ + 0.05] };
  });
  item(() => has("rrec") && roomCam(), ROOM_S, locSwap(X.tag(world, "<b>4G 温湿度传感器</b><br>测房间实际温度、湿度<br>自带 4G 直接上云<br>插 220V 插座（适配器转 24V）", [SX + 0.9, FLOORS[0] + 1.5, WZ + 0.15], `${TG} tag-note tag-rec`), loc(`${ROOM(1)} · 墙上`, "<b>室内温度计</b>：测房间实际温湿度，<br>自带 4G 直接上云")));
  for (const [i, r] of ROOMS.entries()) {
    const wv = waves(SIG, r.tip.position.toArray(), { size: 0.35 });
    const l = link(SIG, r.tip, CLOUDV, { color: BLUE, lift: 1.0, dots: 4, speed: 0.45, opacity: 0.85, near: 0.04, far: 0.14 });
    updates.push((dt, camera, mode) => {
      const on = LIB.open && ROOM_S.includes(mode) && has("cloud") && has(`r${i + 1}p`) && roomOn(i) && !LIB.plan?.stages?.[LIB.stage]?.hideUplink ? 1 : 0;
      wv(dt, on, camera);
      l(dt, on, camera);
    });
  }
  } // need("rooms")

  // =====================================================================================================
  // 客房墙上原来的温控器（客户原有：旋钮 + 风速拨杆，不联网）。方案库里一直在，除非这一条把它拆了（步骤键 sr1～sr3，第 3、6 条；拆的动画、⑤ 里亮几间由 plans/stat-kit.js 管）
  //   位置就是场景里 F18G 的位置（main.js：x -2.3、离地 1.33 m、贴后墙的 86 盒）
  // =====================================================================================================
  const TX = -2.3, TY = 1.42;
  const OLD_SET = [{ set: 16, fan: "高" }, { set: 24, fan: "中" }, { set: 25, fan: "中" }]; // 旋钮、拨杆画在哪（1F 客人拧到 16 ℃ 高速，2F 空房 24 ℃ 中速，3F 照常）
  const OLDT = FLOORS.map((y, i) => {
    const g = new THREE.Group();
    g.position.set(TX, y + TY, WZ + 0.012);
    world.add(g);
    block(g, [-0.07, -0.07, -0.008], [0.07, 0.07, 0.006], mat("#efe9dc", { rough: 0.55 }));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), new THREE.MeshBasicMaterial({ map: oldFace(OLD_SET[i].set, OLD_SET[i].fan), toneMapped: false }));
    face.position.z = 0.0065;
    g.add(face);
    item(() => !has(`sr${i + 1}`), ALL_LIB, g);
    return { g, y };
  });

  // =====================================================================================================
  // 原有水泵柜（第 4、5、6 条）：客户原有的变频柜，两台变频器管冷冻水泵 1#、2#；柜门不贴飞奕标。和场景里原来那台同一个位置（原来那台装着飞奕模块，方案库里藏掉）
  //   柜子局部坐标：x 往东、y 离地、z 往南（柜门朝南）；下排导轨 y 0.68 方案库里整条空着，上排 y 0.95 中间是 X1 端子排；变频器 x ±0.2、底边 1.29 m、正面 z ≈ -0.06
  // =====================================================================================================
  let LPC = null, VFD_Z = 0, vfdTag = null, PORTV = null;
  if (need("pcab")) {
  LPC = X.cabinet({ fly: true, at: [3.4, ROOF, CZ], w: 0.95, h: 2.2, d: 0.65, plate: ["风冷机房", "水泵柜"], logo: false, name: "水泵柜（原有）", near: true, interior: "DUTY-4-OLD" });
  door("pcab", LPC);
  locSwap(LPC.tag, `${RF} · 水泵柜（原有）`); // 照 01 标准改过的条（std18）：柜名先写在哪（后面的「点击开门」由柜门管）
  VFD_Z = LPC.inside.position.z + 0.4; // 变频器正面（柜子局部 z）；11-19 换成产品库「变频器」模型后比原来的 ABB 深 0.168（原来 + 0.232），见 kit/cabinet-interior.js 的 vfd
  vfdTag = X.tag(LPC.g, "", [0, 1.84, 0.0], TG); // 两台变频器顶上（11-19 换产品库模型后顶在 1.73，原来 ABB 顶在 2.08、牌子在 2.14）
  item("vfdHz", PUMP_S, vfdTag);
  PORTV = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.7, toneMapped: false });
  const vfdPorts = [-0.2, 0.2].map((x) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.012), PORTV);
    m.position.set(x, 1.33, VFD_Z + 0.008);
    m.renderOrder = 20;
    LPC.g.add(m);
    return m;
  });
  item("vfd485", PUMP_S, ...vfdPorts);
  item(() => has("vfd485") && onCam(/vfd|pcab/), PUMP_S, X.tag(LPC.g, "两台变频器各自带 <b>485</b> 口", [0, 1.2, VFD_Z + 0.12], `${TG} tag-note`));
  } // need("pcab")

  // ---------- 冷冻水供、回水总管上的温度传感器（进回水温度 + 变送器 · 每个水系统一套 = 进、回各 1 支）：步骤键 tS / tR ----------
  const { HS, ZOUT, ZM, RISER_R } = ctx0;
  const inY = PUMPS[0].inlet[1];
  const S_AT = [-5.6, HS + 0.09, ZOUT], R_AT = [0.25, inY + 0.09, ZM];
  const RY = ROOF + 0.045;
  const sOut = (at, dz) => [[at[0], at[1] + 0.32, at[2]], [at[0], at[1] + 0.32, at[2] + 0.18], [at[0], RY, at[2] + 0.18], [at[0], RY, 1.9 + dz], [2.75, RY, 1.9 + dz]];
  const rOut = (at, dz) => [[at[0], at[1] + 0.32, at[2]], [at[0] + 0.2, at[1] + 0.32, at[2]], [at[0] + 0.2, RY, at[2]], [at[0] + 0.2, RY, 4.25 + dz], [2.75, RY, 4.25 + dz]];
  // 下面温度传感器、FQ24（两种装法）、飞奕箱、飞奕箱里的 W01P、水泵读数牌：第 4、5、6 条才建（轻量打开时）
  let sS = null, sR = null, RING = null, OX = null, oFq = null, oPsu = null, oFqMore = [], o485Dot = () => {}, otwDots = [];
  let RINGS = [], O_SPOT = null, N_SPOT = null; // ② 总管上两圈安装位、水泵柜下排导轨的空位、水泵柜东边飞奕箱的预留位（ctx 交给方案，④ 总览用）
  let NB = null, NB_AT = null, NB_H = 0.6, nFq = null, nPsu = null, nFqMore = [], n485Dot = () => {}, ntwDots = [];
  let nW = null, nWMore = [], nWwDot = () => {}, nAntTip = null, NBW_S = [11, 12], pumpTag = null, dtTag = null;
  if (need("pump")) {
  const sensor = (at, key, text) => {
    const g = libPiece("温度传感器", key, PUMP_S);
    g.position.set(...at);
    g.add(X.product("温度传感器", 1.4));
    g.userData.lift = 0.3;
    g.userData.snap = false; // 装在总管上、不卡导轨：④ 装这一步不做「挂上沿 → 压卡扣」（照 01 标准的条，sharedTick）
    g.userData.tag = X.tag(g, text, [0, 0.55, 0]);
    return g;
  };
  sS = sensor(S_AT, "tS", "温度传感器 · 供水（出水）总管"); sR = sensor(R_AT, "tR", "温度传感器 · 回水总管");
  for (const s of [sS, sR]) camTag(s.userData.tag, /^sens|wires/); // ④ 只在装传感器、拉传感器线那几步出
  // ③ 里总管两支温度传感器自己的名字牌换成实时读数（2026-11-18 晚加，照 01 第 3 条 11-18「相关传感器的名字牌换成实时读数」）：
  //   只对照 01 标准改的条（std18）、而且方案写了 plan.senLive(k) 才换——k 是 "S"（供水那支）/ "R"（回水那支），返回这一刻要显示的字（例 `供水 <b>7.0 ℃</b>`），
  //   或 { html, moving }（moving true 时外圈橙色一闪一闪，tag-a3moving）；返回 null / 没写 senLive 的条照原字。出了 ③、换条换回原来的字。
  //   这一段登记在 locSwap 那段前面（每帧先跑）：从 ③ 回到别的块那一帧先换回原字，locSwap 接着换成「在哪 + 是什么」，不会被这里盖回去。
  //   注意：这块名字牌是产品件的牌（tag tag-product），镜头 12 米内才显示；全局、远景里要看读数，方案自己另建主牌（第 4、5 条就是这样做的）
  updates.push((dt, cam, mode) => {
    const P = LIB.plan, fx = stdOn(mode) && LIB.stage === 5 && LIB.fx && typeof P?.senLive === "function";
    for (const [k, g] of [["S", sS], ["R", sR]]) {
      const el = g?.userData?.tag?.element;
      if (!el) continue;
      let v = null;
      if (fx) try { v = P.senLive(k); } catch (err) { if (!P.senLiveWarned) console.warn("方案库：plan.senLive 出错，传感器名字牌照原字", err), (P.senLiveWarned = true); }
      const h = v == null ? null : typeof v === "string" ? v : v.html;
      if (h != null) {
        el.dataset.senOrig ??= el.innerHTML;
        // 和现在的字比（不只比上一帧写的）：进 ③ 那一帧 locSwap 在后面把字换回原字，下一帧这里要再写一遍
        if (el.dataset.senH !== h || el.innerHTML !== el.dataset.senNorm) (el.innerHTML = h), (el.dataset.senH = h), (el.dataset.senNorm = el.innerHTML);
        el.classList.toggle("tag-a3moving", !!v?.moving);
      } else if (el.dataset.senH != null) {
        el.innerHTML = el.dataset.senOrig;
        delete el.dataset.senH, delete el.dataset.senOrig, delete el.dataset.senNorm;
        el.classList.remove("tag-a3moving");
      }
    }
  });
  // ② 总管上要装传感器的地方：一圈绿色半透明的环
  RING = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const rings = [[S_AT, "x"], [R_AT, "x"]].map(([p]) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 28, 1, true), RING);
    m.rotation.z = Math.PI / 2;
    m.position.set(p[0], p[1] - 0.09, p[2]);
    world.add(m);
    return m;
  });
  item("slots", PUMP_S, ...rings);
  RINGS = rings; // ④ 总览浅蓝占位（ovSpot）、指引气泡要指它们（照 01 标准改过的条用）
  item(() => has("slots") && onCam(/sens|wires/), PUMP_S, X.tag(world, "<b>这里</b>装温度传感器（供水）", [S_AT[0], S_AT[1] + 0.45, S_AT[2]], `${TG} tag-note`), X.tag(world, "<b>这里</b>装温度传感器（回水）", [R_AT[0], R_AT[1] + 0.45, R_AT[2]], `${TG} tag-note`));
  item(() => has("tRule") && onCam(/sens|wires/), PUMP_S, X.tag(world, "<b>温度传感器 × 2</b> · 每个水系统一套（进、回各 1 支）", [R_AT[0] + 1.6, R_AT[1] + 0.9, R_AT[2]], `${TG} tag-rule`));
  // 传感器的线：从传感器接线盒 → 落到屋面 → 沿屋面走到水泵柜（方式一）或新加的飞奕箱（方式二），从箱底进去

  // =====================================================================================================
  // 方式一「原有柜子里加装」：FQ24 + 75W开关电源卡在原有水泵柜下排导轨的空位上（第 4、5、6 条方式一）
  //   步骤键：oSpot ② 空位；o24 FQ24 + 75W开关电源；o485 FQ24 → 两台变频器的 485 短线；opw 220V 取自柜里 X1；otw 温度传感器的线进柜接 FQ24
  // =====================================================================================================
  OX = { psu: 0.06, fq: 0.19, rail: 0.68 };
  const ZI = 0.045; // 柜里走线离安装板的距离（LPC.inside 坐标）
  {
    const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
    const spot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.07), SPOT);
    spot.position.set(0.19, OX.rail, 0.036);
    spot.add(new THREE.LineSegments(new THREE.EdgesGeometry(spot.geometry), new THREE.LineBasicMaterial({ color: "#1f9a50", toneMapped: false })));
    LPC.inside.add(spot);
    O_SPOT = spot;
    item("oSpot", PUMP_S, spot);
    item(() => has("oSpot") && onCam(/vfd|pcab/), PUMP_S, X.tag(LPC.inside, "<b>已有：</b>下排导轨有空位", [0.19, 0.53, 0.12], `${TG} tag-note`));
    updates.push(() => (SPOT.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(T * 5))));
  }
  oFq = X.din(LPC, "FQ24", [OX.fq, OX.rail - 0.051], { scale: 1, text: "FQ24 · 冷冻水泵 1#、2#", labelAt: [0, 0.16, 0.1] });
  oFq.position.z = 0;
  tagLib(oFq, "o24", PUMP_S);
  // 75W开关电源（给柜里的 FQ24，一个柜一个；11-12 用户定只用产品库的 30W / 75W）
  oPsu = psu(LPC.inside, [OX.psu, OX.rail, 0], { key: "o24", schemes: PUMP_S, to: [[OX.fq, OX.rail - 0.048, 0.03]], labelAt: [0, -0.12, 0.13] });
  // ⑤ 水泵多了：导轨上再排 FQ24（每 2 台泵一个，最多画 4 个）
  oFqMore = [0.29, -0.06, -0.16].map((x) => {
    const g = new THREE.Group();
    g.position.set(x, OX.rail - 0.051, 0.012);
    g.add(X.product("FQ24", 1));
    g.visible = false;
    LPC.inside.add(g);
    return g;
  });
  const O485 = [[0.2, OX.rail + 0.053, ZI], [0.2, 1.22, ZI], [0.2, 1.22, VFD_Z - LPC.inside.position.z + 0.01], [0.155, 1.22, VFD_Z - LPC.inside.position.z + 0.01], [0.155, 1.33, VFD_Z - LPC.inside.position.z + 0.01], [-0.155, 1.33, VFD_Z - LPC.inside.position.z + 0.01]];
  item("o485", PUMP_S, pipe(LPC.inside, O485, 0.004, GREEN));
  o485Dot = pulse(LPC.inside, path(O485), { color: DOT, r: 0.012 });
  // 220V：柜里原有的 X1 端子排 → 顺电源左边下来 → 接电源底下的 N L
  item("opw", PUMP_S, pipe(LPC.inside, [[oPsu.left, 0.905, ZI], [oPsu.left, oPsu.bottom[1], ZI], [oPsu.bottom[0], oPsu.bottom[1], oPsu.bottom[2]]], 0.004, "#2b2f33"));
  item(() => has("opw") && ((LIB.stage === 3 && onCam(/pcab|rec|vfd/)) || LIB.anim.has("opw")), PUMP_S, X.tag(LPC.inside, "220V：取自柜里原有的 X1 端子排", [-0.25, 0.82, 0.12], `${TG} tag-note`)); // 只在 ② 推荐产品、接线那一步出
  // 温度传感器的线（方式一）：屋面 → 水泵柜底下 → 沿柜里右边上来接 FQ24 底下
  const inLPC = (dz) => [[2.75, RY, 1.9 + dz], [2.75, RY, CZ + LPC.inside.position.z + ZI + dz], [3.4 + 0.4 + dz, RY, CZ + LPC.inside.position.z + ZI + dz]].concat([[0.4 + dz, 0.02, ZI + dz], [0.4 + dz, OX.rail - 0.08, ZI + dz], [OX.fq + 0.012 + dz * 0.5, OX.rail - 0.08, ZI + dz], [OX.fq + 0.012 + dz * 0.5, OX.rail - 0.05, ZI + dz]].map((p) => V(LPC.inside, p)));
  const otwPts = { S: [...sOut(S_AT, 0), ...inLPC(0).slice(1)], R: [...rOut(R_AT, 0.012), ...inLPC(0.012).slice(1)] };
  item("otw", PUMP_S, pipe(world, otwPts.S, WIRE_R, GREEN), pipe(world, otwPts.R, WIRE_R, GREEN));
  otwDots = [otwPts.S, otwPts.R].map((p) => pulse(SIG, path(p), { color: DOT, r: 0.04 }));
  item("oRule", PUMP_S, X.tag(LPC.g, "<b>FQ24 × 1</b> · 每 2 台水泵一个（管冷冻水泵 1#、2#）<br><b>75W开关电源 × 1</b> · 装 FQ24 的柜子一个", [0, 0.32, 0.45], `${TG} tag-rule`));

  // =====================================================================================================
  // 方式二「新加飞奕箱」：原有水泵柜东边挨着放一台新的飞奕水泵控制箱（支架立在屋面上，门上贴飞奕标，和水泵柜正面齐平、排成一排）
  //   箱子局部坐标：x 往东、y 离箱底、z 往南。上排导轨 y 0.4：开关电源、W01P（第 5、6 条）；下排导轨 y 0.15：FQ24
  //   步骤键：nSpot ② 预留位；nBox 挂空箱；n24 FQ24 + 75W开关电源；n485 FQ24 的 485 线 → 水泵柜两台变频器；npw 220V 从水泵柜引来；ntw 温度传感器的线进箱
  //     第 5、6 条另有 nW（W01P 装进箱里）、nWw（主控模块电控箱的 485 线拉到箱里）、nAnt（箱顶天线）
  // =====================================================================================================
  const NB_W = 0.5, NB_D = 0.22, NB_STAND = 0.9;
  NB_AT = [3.4 + 0.475 + 0.05 + NB_W / 2, ROOF + NB_STAND, CZ + 0.325 - NB_D / 2];
  NB = X.cabinet({ fly: true, at: NB_AT, w: NB_W, h: NB_H, d: NB_D, stand: NB_STAND, plate: ["飞奕", "水泵控制箱"], name: "飞奕水泵控制箱（新加）", near: true, rails: [0.385, 0.135] });
  door("nbox", NB);
  locSwap(NB.tag, `${RF} · 飞奕水泵控制箱（新加）`);
  item(() => has("nBox") || has("n24"), PUMP_S, NB.g);
  const NR1 = 0.4, NR2 = 0.15;
  nFq = X.din(NB, "FQ24", [-0.06, NR2 - 0.046], { scale: 0.9, text: "FQ24 · 冷冻水泵 1#、2#", labelAt: [0.16, 0.06, 0.1] });
  tagLib(nFq, "n24", PUMP_S);
  const nPsuTo = [[-0.06, NR2 + 0.046, 0.03]];
  // 75W开关电源（给箱里的 FQ24，一个箱一个）：24V 线先往左走到箱子左边的线槽、下去、再横到 FQ24（不穿过右边那几对 W01P + 30W）
  nPsu = psu(NB.inside, [-0.17, NR1, 0], { key: "n24", schemes: PUMP_S, to: nPsuTo, labelAt: [0, 0.1, 0.13], side: -0.212 });
  nFqMore = [0.03, 0.12].map((x) => {
    const g = new THREE.Group();
    g.position.set(x, NR2 - 0.046, 0.012);
    g.add(X.product("FQ24", 0.9));
    g.visible = false;
    NB.inside.add(g);
    return g;
  });
  // ② 预留位：绿色虚线框（箱子背板的位置）+ 牌子
  {
    const g = new THREE.Group(), MF = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.85, depthWrite: false });
    g.position.set(NB_AT[0], NB_AT[1], NB_AT[2] - NB_D / 2 + 0.01);
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) / 10;
      for (const [x, y, w, h] of [[-NB_W / 2 + u * NB_W, NB_H, 0.035, 0.012], [-NB_W / 2 + u * NB_W, 0, 0.035, 0.012], [-NB_W / 2, u * NB_H, 0.012, 0.04], [NB_W / 2, u * NB_H, 0.012, 0.04]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MF);
        m.position.set(x, y, 0);
        g.add(m);
      }
    }
    world.add(g);
    N_SPOT = g;
    item(() => has("nSpot") && !has("nBox") && !has("n24"), PUMP_S, g);
    item(() => has("nSpot") && !has("nBox") && !has("n24") && onCam(/nspot|nbox/), PUMP_S, X.tag(world, "<b>预留</b> · 新加的飞奕箱放这里<br>挨着原有水泵柜 · 柜里有 220V", [NB_AT[0], NB_AT[1] + NB_H + 0.25, NB_AT[2]], `${TG} tag-note`));
  }
  // FQ24 的 485 线：FQ24 底下 → 箱底 → 顺支架下到屋面 → 往西进水泵柜底下 → 沿柜里左边上去 → 手拉手接两台变频器的 485 口
  const nb = (p) => V(NB.inside, p);
  const lp = (p) => V(LPC.inside, p);
  const VFDZ_I = VFD_Z - LPC.inside.position.z + 0.01;
  const N485 = [nb([-0.06 - 0.008, NR2 - 0.046, 0.04]), nb([-0.06 - 0.008, 0.01, 0.04]), [nb([0, 0, 0.04])[0] - 0.068, NB_AT[1] - 0.02, nb([0, 0, 0.04])[2]], [NB_AT[0] - 0.068, RY + 0.012, nb([0, 0, 0.04])[2]], [3.4 - 0.42, RY + 0.012, nb([0, 0, 0.04])[2]], [3.4 - 0.42, RY + 0.012, CZ + LPC.inside.position.z + ZI], lp([-0.42, 0.02, ZI]), lp([-0.42, 1.22, ZI]), lp([-0.42, 1.22, VFDZ_I]), lp([-0.245, 1.22, VFDZ_I]), lp([-0.245, 1.33, VFDZ_I]), lp([0.155, 1.33, VFDZ_I])];
  item("n485", PUMP_S, pipe(world, N485, 0.005, GREEN));
  n485Dot = pulse(SIG, path(N485), { color: DOT, r: 0.02 });
  // 220V：水泵柜东侧板 → 飞奕箱西侧板（两个柜子挨着，一小段穿线管），接 75W开关电源底下的 N L
  item("npw", PUMP_S, pipe(world, [lp([0.3, 1.0, ZI]), [3.875, ROOF + 1.0, CZ + LPC.inside.position.z + ZI], [3.875, ROOF + 1.0, nb([0, 0, 0.06])[2]], nb([-NB_W / 2, 0.1, 0.06]), nb([nPsu.bottom[0], 0.1, 0.06]), nb([nPsu.bottom[0], nPsu.bottom[1], 0.06]), nb(nPsu.bottom)], 0.004, "#2b2f33")); // 接 75W 底下的 N L
  item(() => has("npw") && ((LIB.stage === 3 && onCam(/nbox|rec|pow/)) || LIB.anim.has("npw")), PUMP_S, X.tag(world, "220V · 从旁边原有水泵柜引来", [3.9, ROOF + 1.15, CZ + 0.5], "tag tag-dim tag-lib"));
  // 温度传感器的线（方式二）：屋面 → 往东到飞奕箱底下 → 顺支架上去进箱 → 接 FQ24
  const inNB = (dz) => [[2.75, RY, 1.9 + dz], [NB_AT[0] + 0.1 + dz, RY, 1.9 + dz], [NB_AT[0] + 0.1 + dz, RY, nb([0, 0, 0.05])[2]], [NB_AT[0] + 0.1 + dz, NB_AT[1] + 0.01, nb([0, 0, 0.05])[2]], nb([0.1 + dz, NR2 - 0.07, 0.05]), nb([-0.06 + 0.012 + dz * 0.4, NR2 - 0.07, 0.05]), nb([-0.06 + 0.012 + dz * 0.4, NR2 - 0.046, 0.04])];
  const ntwPts = { S: [...sOut(S_AT, 0), ...inNB(0).slice(1)], R: [...rOut(R_AT, 0.012).slice(0, 4), [NB_AT[0] + 0.112, RY, 4.25 + 0.012], ...inNB(0.012).slice(2)] };
  item("ntw", PUMP_S, pipe(world, ntwPts.S, WIRE_R, GREEN), pipe(world, ntwPts.R, WIRE_R, GREEN));
  ntwDots = [ntwPts.S, ntwPts.R].map((p) => pulse(SIG, path(p), { color: DOT, r: 0.04 }));
  item("nRule", PUMP_S, X.tag(NB.g, "<b>FQ24 × 1</b> · 每 2 台水泵一个<br><b>75W开关电源 × 1</b> · 新加的飞奕箱一个", [0.55, 0.3, 0.12], `${TG} tag-rule`));
  // ---------- 飞奕箱里的 W01P（第 5、6 条方式二：W01P 也装进新加的飞奕箱，主控模块电控箱只改线）----------
  //   步骤键：nW W01P + 30W开关电源卡上导轨（每台主机一对，24V 短接）；nWw 主控模块主控板的 485 线改拉到飞奕箱接 W01P；nAnt 箱顶 4G 吸盘天线；nWrule 配套牌
  //   上排导轨：最左边是给 FQ24 的 75W开关电源（一个箱一个），右边一对一对排「30W开关电源 + W01P」（每台主机一对，间距 82 mm，件和件之间都空 10 mm 以上）。
  //   导轨只有 ±0.19 m：箱里最多画 4 对（第 1 对是产品件，后 3 对按主机台数显示），多的照清单（屋面「另有 x 台主机」牌写了画面只画几组）
  //   220V：箱里进线（左边）往上到 y 0.30，沿下排 FQ24 上方横着走一根，到每个 30W 电源底下接 N L
  const NBW_X = -0.0765, NBW_Y = NR1 - 0.06; // 第 1 台 W01P（din 原点在产品底边）：它左边的 30W 电源从 x -0.135 起，和 75W 电源（到 -0.154）空 19 mm；4 对排到 x 0.183，在导轨（±0.19）以内
  nW = X.din(NB, "W01P", [NBW_X, NBW_Y], { scale: 1, text: "W01P · 主机", labelAt: [0.13, 0.17, 0.1] });
  tagLib(nW, "nW", NBW_S);
  nW.userData.lift = 0.1;
  const n30 = rail30(NB.inside, [NBW_X, NBW_Y, 0.012], { key: "nW", schemes: NBW_S, railY: NR1, cab: NB });
  const BUS30 = 0.3;
  const feed30 = (bot, from) => pipe(NB.inside, [[from, from < -0.2 ? 0.1 : BUS30, 0.05], [from, BUS30, 0.05], [bot[0], BUS30, 0.05], [bot[0], bot[1], 0.05]], 0.0025, "#3a3f44");
  item("nW", NBW_S, feed30(n30.bottom, -0.205));
  nWMore = [1, 2, 3].map((k) => {
    const x = NBW_X + PAIR30 * k, g = new THREE.Group();
    g.position.set(x, NBW_Y, 0.012);
    g.add(X.product("W01P", 1));
    g.visible = false;
    NB.inside.add(g);
    const p = rail30(NB.inside, [x, NBW_Y, 0.012], { railY: NR1, piece: false, label: false });
    const extra = [p.g, ...p.wires, feed30(p.bottom, p.bottom[0] - PAIR30)];
    for (const o of extra) o.visible = false;
    g.userData.with = extra; // 跟着这台 W01P 一起显隐（sharedTick 里）
    return g;
  });
  // 485 改线：主控板 485 口 → 电控箱底出来 → 顺着模块端头落到屋面 → 沿屋面走到飞奕箱（从水泵柜、飞奕箱后面绕，不压柜门）→ 顺支架进箱底 → 接 W01P 底下
  const ebOut = V(EB, [PORT_AT[0], -0.33, 0.04]);
  const NWW = [V(EB, [PORT_AT[0], 0.03, 0.022]), V(EB, [PORT_AT[0], 0.03, 0.04]), V(EB, [PORT_AT[0], -0.29, 0.04]), ebOut, [ebOut[0], RY + 0.006, ebOut[2]], [ebOut[0], RY + 0.006, 2.7], [NB_AT[0] - 0.12, RY + 0.006, 2.7], [NB_AT[0] - 0.12, RY + 0.006, nb([0, 0, 0.03])[2]], [NB_AT[0] - 0.12, NB_AT[1] + 0.01, nb([0, 0, 0.03])[2]], nb([-0.12, 0.02, 0.03]), nb([NBW_X + 0.006, 0.02, 0.03]), nb([NBW_X + 0.006, NBW_Y + 0.004, 0.03])];
  item("nWw", NBW_S, pipe(world, NWW, 0.005, GREEN));
  nWwDot = pulse(SIG, path(NWW.slice().reverse()), { color: DOT, r: 0.025 }); // 光点：飞奕箱 W01P → 主控板
  item(() => has("nWw") && (LIB.stage === 3 || LIB.anim.has("nWw")), NBW_S, X.tag(world, "主控板 485 线改拉到飞奕箱 · 接 W01P", [ebOut[0] + 0.2, RY + 0.25, 2.7], "tag tag-dim tag-lib"));
  // 箱顶 4G 吸盘天线（W01P 的）
  nAntTip = new THREE.Object3D();
  { const b = nb([NBW_X, NB_H, -0.06]);
    nAntTip.position.set(b[0], b[1] + 0.22, b[2]);
    world.add(nAntTip);
    const ant = new THREE.Group();
    world.add(ant);
    cyl(ant, 0.018, 0.012, [b[0], b[1] + 0.03, b[2]], MAT.dark, { segments: 16 });
    cyl(ant, 0.006, 0.2, [b[0], b[1] + 0.13, b[2]], MAT.dark, { segments: 8 });
    item("nAnt", NBW_S, ant, pipe(NB.inside, [[NBW_X, NBW_Y + 0.135, 0.03], [NBW_X, NB_H - 0.01, 0.03]], 0.0016, "#1d1f22"));
    const wv = waves(SIG, nAntTip.position.toArray(), { size: 0.32 });
    const l = link(SIG, nAntTip, CLOUDV, { color: BLUE, lift: 0.9, dots: 4, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 });
    updates.push((dt, camera, mode) => {
      const on = LIB.open && NBW_S.includes(mode) && has("cloud") && has("nAnt") && !LIB.plan?.stages?.[LIB.stage]?.hideUplink ? 1 : 0;
      wv(dt, on, camera);
      l(dt, on, camera);
    }); }
  item("nWrule", NBW_S, X.tag(NB.g, "<b>W01P + 30W开关电源 × 1</b><br>每台主机一套（一组模块算 1 台）", [0.5, 0.56, 0.12], `${TG} tag-rule`)); // 两行：一行太长，左端压到 75W开关电源的牌
  item(() => LIB.stage === 3 && LIB.way === "new" && PUMP_S.includes(X.state.mode), PUMP_S, X.tag(NB.g, "新加<b>飞奕水泵控制箱</b> · 产品单独装在里面<br>门上贴飞奕标 · 挨着原有水泵柜", [0, NB_H + 0.42, 0.1], `${TG} tag-note`));

  // =====================================================================================================
  // 冷冻水泵：两台（1# 用、2# 备），都接原有水泵柜的变频器。读数牌 libHz、温差牌 libDt
  // =====================================================================================================
  pumpTag = X.tag(world, "", [(PXS[0] + PXS[1]) / 2, ROOF + 1.55, PZ + 0.3], TG);
  item("pHz", PUMP_S, pumpTag);
  dtTag = X.tag(world, "", [S_AT[0] + 1.6, S_AT[1] + 0.75, S_AT[2]], TG);
  item("pDt", PUMP_S, dtTag);
  } // need("pump")

  // ---------- 镜头 ----------
  // CAM：写死的镜头 [位置, 看向]；VIEW：自动取景（box 要框住的东西、dir 从哪个方向看，plan-library.js 算出镜头让它们落在空出来的那块画面里）
  const CAM = {
    all: [[30, 26, 40], [0.2, 8.2, 0]],
    roof: [[14, ROOF + 12, 22], [-1.5, ROOF + 0.8, 0]],
  };
  const ebBox = (pad = 0) => {
    M8.g.updateMatrixWorld(true);
    return new THREE.Box3().setFromPoints([[1.1, EBOX.ey - 0.3, -0.07], [1.47, EBOX.ey + 0.3 + pad, 0.43]].map((p) => M8.g.localToWorld(new V3(...p))));
  };
  const modsBox = () => box3([-7.3, ROOF, -4.3], [1.6, ROOF + 2.4, 1.1]);
  const roomBox = (i) => box3([SX - 0.32, FLOORS[i] + 0.95, WZ], [SX + 0.4, FLOORS[i] + 1.8, WZ + 0.3]); // 温湿度 + 插座 + 一截床头（11-12 01-2 走查：框到床时温湿度只有 40 px）
  const VIEW = {
    eb: () => ({ box: ebBox(0.05), dir: [1, 0.3, 0.55], pad: 1.7 }), // 电控箱拉近，但留出半台模块，认得出是装在模块身上
    ebTop: () => ({ box: ebBox(0.3), dir: [1, 0.55, 0.45], pad: 1.5 }),
    ebRec: () => ({ box: union(ebBox(0.45), ptBox(V(EB, REC_AT), 0.3)), dir: [1, 0.3, 0.7], pad: 1.2 }),
    mods: () => ({ box: union(modsBox(), ebBox(0.3)), dir: [0.55, 0.6, 1] }),
    modsUp: () => ({ box: union(modsBox(), ptBox(CLOUDV.toArray(), 0.6)), dir: [0.5, 0.45, 1] }),
    room1: () => ({ box: roomBox(0), dir: [0.15, 0.1, 1] }),
    room2: () => ({ box: roomBox(1), dir: [0.15, 0.1, 1] }),
    room3: () => ({ box: roomBox(2), dir: [0.15, 0.1, 1] }),
    rooms: () => ({ box: box3([SX - 0.8, FLOORS[0] + 0.7, WZ], [SX + 1.4, FLOORS[2] + 2.2, WZ + 0.6]), dir: [0.3, 0.12, 1] }),
    pcab: () => ({ box: cabBox(LPC, 0.15), dir: [0.25, 0.22, 1], pad: 1.05 }),
    pcabIn: () => ({ box: union(ptBox(V(LPC.inside, [0.15, 0.68, 0.05]), 0.24), ptBox(V(LPC.inside, [0.15, 0.5, 0.1]), 0.1)), dir: [0.12, 0.2, 1], pad: 1.05 }),
    vfd: () => ({ box: union(ptBox(V(LPC.g, [-0.2, 1.6, VFD_Z]), 0.4), ptBox(V(LPC.g, [0.2, 1.6, VFD_Z]), 0.4)), dir: [0.1, 0.15, 1] }),
    vfd485: () => ({ box: union(ptBox(V(LPC.inside, [0.15, 0.7, 0.05]), 0.18), ptBox(V(LPC.g, [-0.2, 1.33, VFD_Z]), 0.14), ptBox(V(LPC.g, [0.2, 1.33, VFD_Z]), 0.14)), dir: [0.12, 0.15, 1] }),
    nbox: () => ({ box: union(cabBox(NB, 0.3), cabBox(LPC, 0)), dir: [0.35, 0.25, 1], pad: 1.05 }),
    nboxIn: () => ({ box: cabBox(NB, 0.05), dir: [0.1, 0.2, 1], pad: 1.0 }), // 接近正对、略往下看（11-12 大脑）
    nspot: () => ({ box: union(box3([NB_AT[0] - 0.35, ROOF, NB_AT[2] - 0.2], [NB_AT[0] + 0.35, NB_AT[1] + NB_H + 0.4, NB_AT[2] + 0.2]), cabBox(LPC, 0)), dir: [0.35, 0.25, 1] }),
    sensS: () => ({ box: ptBox([S_AT[0], S_AT[1] + 0.2, S_AT[2]], 0.75), dir: [0.3, 0.45, 1] }),
    sensR: () => ({ box: ptBox([R_AT[0], R_AT[1] + 0.2, R_AT[2]], 0.75), dir: [0.3, 0.45, 1] }),
    sens: () => ({ box: union(ptBox(S_AT, 0.6), ptBox(R_AT, 0.6), ptBox([R_AT[0] + 1.6, R_AT[1] + 0.9, R_AT[2]], 0.3)), dir: [0.2, 0.75, 1] }),
    pumps: () => ({ box: union(box3([PXS[0] - 0.6, ROOF, PZ - 1.0], [PXS[1] + 0.6, ROOF + 1.7, PZ + 1.2]), ptBox([S_AT[0] + 1.6, S_AT[1] + 0.75, S_AT[2]], 0.3)), dir: [0.35, 0.5, 1] }),
    wires: () => ({ box: union(ptBox(S_AT, 0.4), ptBox(R_AT, 0.4), cabBox(LPC, 0), cabBox(NB, 0)), dir: [0.15, 0.9, 1] }),
  };

  // ---------- 聚焦：只留这一条的原有设备区域，其余虚化（plan-library.js 的 ghost()） ----------
  const box = (x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y1, z1]];
  const R = {
    mods: [box(-7.3, ROOF, -4.4, 1.65, ROOF + 2.6, 1.2)], // 8 台风冷模块（含主控模块电控箱）
    pipes: [[...box(-7.0, ROOF + 0.2, -4.6, 1.2, ROOF + 1.7, 4.7), [SUP_C, RET_C]]], // 屋面供、回水管（只留管子，模块不算）
    pumps: [box(-4.4, ROOF, 2.2, -1.4, ROOF + 1.7, 4.3)], // 两台冷冻水泵
    pcab: [box(2.8, ROOF, 2.6, 4.6, ROOF + 2.4, 4.3)], // 原有水泵柜 + 东边飞奕箱的位置
    rooms: FLOORS.map((y) => box(-7.8, y - 0.25, -5.25, -1.0, y + 3.0, -2.8)), // 三间客房（床、床头、后墙）
    roof: [box(-8.0, ROOF - 0.3, -5.3, 8.5, ROOF + 0.05, 5.1)], // 屋面楼板：每条都留着，不然模块、水泵像悬在半空
  };
  const DROP = [];

  // ---------- 照 01 小投资四条（11-18 定型）的通用件（2026-11-18 晚从 01 lib-a.js 搬过来，只对 std18 的条生效）----------
  // ② 推荐产品：这一条用到的产品一起忽闪（浅蓝自发光一亮一暗），一眼看出装在哪、有几个（2026-11-18 用户：「推荐产品 这环节 给用到的产品做个高亮的忽闪效果，
  //   目的是为了突出它的位置和存在」）。产品 = 方案 roles 里列的型号（就是下面产品卡片那几样），画面里看得见的才闪；室内温度计两款都摆着时只闪选中那款。
  //   blinkMore（方案自己交的三维件）：跟着飞奕产品一起加装、但不在 roles 里的东西——75W开关电源、新加飞奕箱里的空气开关（11-18 用户：「开关电源也是随着飞弈产品后装的」
  //   「新加飞弈箱的空开也是新加的」）。两种装法的都交，看不见的（另一种装法）fx-guide 里自己跳过
  const SENSOR_IDS = ["4G低功耗温湿度", "4G温湿度"];
  const blinkList = () => {
    const P = LIB.plan, names = Object.keys(P?.roles ?? {});
    const pick = LIB.pick === "wired" ? "4G温湿度" : LIB.pick === "battery" ? "4G低功耗温湿度" : null;
    let more = [];
    try { more = [].concat(P?.blinkMore?.() ?? []); } catch (err) { console.warn("产品忽闪：方案的 blinkMore 出错，跳过", err); }
    return [...names.filter((n) => !(pick && SENSOR_IDS.includes(n) && n !== pick)).flatMap((n) => X.pieces?.[n] ?? []), ...more];
  };
  const prodBlink = createGuide({ X, THREE }).blink(() => LIB.open && LIB.stage === 3 && STD.has(LIB.plan?.mode), blinkList);
  updates.push(() => prodBlink.tick(0));
  // ④ 挂飞奕箱（新加的箱子）：箱子落到位那一刻起浅蓝闪两下（约 1.2 秒），表示是新加的（2026-11-18 用户：「挂飞弈箱，让飞弈箱新增这块 蓝色闪两下表示是新加的」）。
  //   newBox(步骤键, 箱子三维组, 落没落到位, 延后几毫秒)：只在 ④ 装它的那一步闪（重放本步再闪）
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
  // ④ 第 1 步总览（「要装 N 处」）把要装的地方标出来：方式一要装进去的原有柜子不闪（11-18 用户看 01 第 3 条：「柜门闪容易误会成是新装柜子呢」），
  //   柜里的空位、墙上 / 屋面上的预留位、总管上要装传感器的环换成浅蓝一亮一暗（ovSpot）。总览那一步的步骤键：方案写 ovKey（默认 "ov"）
  const ovNow = () => LIB.open && LIB.stage === 4 && [].concat(LIB.plan?.ovKey ?? "ov").some((k) => LIB.anim?.has(k)) && !LIB.installWide;
  // 预留位换浅蓝占位框：group 里的网格（MeshBasicMaterial）总览时换成浅蓝、一亮一暗，离开总览换回原样（② 现场预设照旧绿色）；
  //   userData.ovOnly 的网格只在总览出；opts.xray：总览时不被柜门、管子挡（关深度测试、最后画），离开总览还原（柜子里的空位用）
  const OV_BLUE = new THREE.Color("#8fd0ff");
  const ovSpot = (group, opts = {}) => {
    if (!group?.traverse) return;
    const mats = [];
    group.traverse((o) => { if ((o.isMesh || o.isLine) && o.material?.color && !mats.some((m) => m.m === o.material)) mats.push({ m: o.material, color: o.material.color.clone(), opacity: o.material.opacity, transparent: o.material.transparent }); });
    let was = false;
    updates.push(() => {
      let vis = group.visible;
      for (let o = group.parent; o && vis; o = o.parent) vis = o.visible;
      const on = ovNow() && vis;
      if (on) {
        const k = 0.5 + 0.5 * Math.sin(performance.now() / 190);
        for (const x of mats) x.m.color.copy(OV_BLUE), (x.m.transparent = true), (x.m.opacity = x.opacity < 0.6 ? 0.25 + 0.45 * k : 0.6 + 0.4 * k);
      } else if (was) for (const x of mats) x.m.color.copy(x.color), (x.m.opacity = x.opacity), (x.m.transparent = x.transparent);
      group.traverse((o) => { if (o.userData.ovOnly) o.visible = on; });
      if (opts.xray && on !== was) group.traverse((o) => { if (o.material) (o.material.depthTest = !on), (o.renderOrder = on ? 30 : 0); });
      was = on;
    });
  };
  // 屋面水泵这一套的安装位（第 4 条起照 01 标准改的条共用；2026-11-18 晚从 c4.js 挪过来，c5 / c6 / c7 也要）：④ 总览那一步也出，换成浅蓝一亮一暗。
  //   方案写 ovRings: true（总管两圈环）、ovPump: true（方式一水泵柜下排导轨空位 / 方式二水泵柜东边飞奕箱预留位）才在总览出；② 现场预设照旧按步骤键
  if (RINGS.length) item(() => has("slots") || (ovNow() && !!LIB.plan?.ovRings), PUMP_S, ...RINGS), RINGS.forEach((m) => ovSpot(m));
  if (O_SPOT) item(() => has("oSpot") || (ovNow() && !!LIB.plan?.ovPump && LIB.way !== "new"), PUMP_S, O_SPOT), ovSpot(O_SPOT, { xray: true });
  if (N_SPOT) {
    // 预留位只有一圈细虚线，总览镜头远，看不出来：加一块半透明底（只在总览出，userData.ovOnly，照 01 配电室墙上那块）
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.5, NB_H), new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    back.position.set(0, NB_H / 2, 0.005);
    back.userData.ovOnly = true;
    N_SPOT.add(back);
    item(() => (has("nSpot") && !has("nBox") && !has("n24")) || (ovNow() && !!LIB.plan?.ovPump && LIB.way === "new"), PUMP_S, N_SPOT);
    ovSpot(N_SPOT, { xray: true });
  }
  // ④ 总览：总管上的环放大 1.5 倍，远处看得见；离开总览还原
  updates.push(() => { const s = ovNow() && !!LIB.plan?.ovRings ? 1.5 : 1; for (const m of RINGS) if (m.scale.x !== s) m.scale.setScalar(s); });
  // ④ 卡装：不在 X.pieces 里、但也要「挂上沿 → 压下卡扣」的件（ctx.psu 画的 75W开关电源、空气开关这类自己建的组）：方案用 ctx.snapAlso(组, 步骤键) 登记
  const SNAP_EXTRA = [];
  const snapAlso = (g, key) => { if (g?.isObject3D && key) (g.userData.key = key), (g.userData.home ??= g.position.y), SNAP_EXTRA.push(g); return g; };
  // 点产品卡片弹出的作用说明（kit 的 .tag-callout，挂在产品头顶）：方案库里顶上有安装进度卡、路径条、演示条，产品靠上时说明正好压在进度卡底下（01 11-18 用户截图「这一步遮挡了都」）。
  //   碰到这些就往下挪到刚好让开，左右出框就往里挪（照 01）
  { const COVER = [".lib-instcard", ".lib-crumbbar", ".lib-banner", ".toptabs", ".fs-tools", ".embed-back"];
    updates.push(() => {
      const el = document.querySelector(".tag.tag-callout");
      if (!el) return;
      el.style.translate = "";
      if (!stdOn(LIB.plan?.mode)) return;
      const r = el.getBoundingClientRect(), W = innerWidth;
      if (!r.width) return;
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
  // 牌子换字（locSwap）：std18 的条里、不在 ③ 时换成「在哪 + 是什么」，别的条、③ 照原来的字
  updates.push((dt, camera, mode) => {
    const on = stdOn(mode) && LIB.stage !== 5;
    for (const L of LOC) if (L.on !== on) (L.on = on), L.tn ? (L.tn.nodeValue = on ? L.b : L.a) : (L.el.innerHTML = on ? L.b : L.a);
  });
  // 楼外的云（11-18 标准第 5 条：云放在楼外、比室外地坪高，别让人以为是加装的设备）：03 的设备都在屋面，云放到楼东边外面、比屋面略高（楼东墙 x 8.4，地坪 3.8 m），
  //   照 01 标准改过的条写 cloudAt: ctx.CLOUD_OUT；原来的 CLOUD0 在屋面东侧正上方（在楼的范围里），没改的条照旧
  const CLOUD_OUT = [ctx0.X1 != null ? ctx0.X1 + 2.4 : 10.8, ROOF + 1.6, 1.2];

  // ---------- 读进各条方案 ----------
  const ctx = { ...ctx0, X, THREE, LIB, R, box, box3, door, DOORS, item, anim, cable, psu, rail30, libPiece, tagLib, updates, has, camNow, onCam, path, V, cabBox, ptBox, union, ebBox, modsBox, roomBox, roomRow, roomOn,
    SIG, CLOUDV, CLOUD0, CAM, VIEW, sprite, drawWeather, drawCloud, cloneVisual, link, waves, pulse, BLUE, GREEN, ORANGE, DOT, TG, WIRE_R, ALL_LIB, W_S, ROOM_S, STAT_S, PUMP_S,
    locSwap, loc, loc1, RF, ROOM, wire, newBox, ovNow, ovSpot, snapAlso, prodBlink, CLOUD_OUT, STD, RINGS, O_SPOT, N_SPOT,
    W01, EB, M8, MODS_C, out7Tag, kwTag, ROOMS, OLDT, OLD_SET, TX, TY, WZ, SX, LPC, VFD_Z, vfdTag, pumpTag, dtTag, S_AT, R_AT, sS, sR, NB, NB_AT, OX, oFq, oPsu, oFqMore, o485Dot, otwDots, nFq, nPsu, nFqMore, n485Dot, ntwDots, RING, RISER_R, nW, nWwDot, nAntTip, NBW_S };
  const PLANS = {}, REGIONS = {}, TICKS = [];
  for (const [seq, [make]] of Object.entries(PLAN_FILES)) {
    if (!use(seq)) continue; // 轻量打开：别的条不建
    try {
      const r = make(ctx);
      if (!r?.plan) continue;
      PLANS[seq] = r.plan;
      REGIONS[seq] = [...R.roof, ...(r.region ?? []).flatMap((k) => (typeof k === "string" ? R[k] ?? [] : [k]))];
      if (r.tick) TICKS.push(r.tick);
      if (r.plan.std18) STD.add(r.plan.mode);
    } catch (err) {
      console.warn(`方案库：第 ${seq} 条的方案文件出错，先跳过（其他方案照常）：`, err);
    }
  }

  // ---------- 每帧 ----------
  let T = 0, sharedWarned = false, camKey = "";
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
  // 柜门 / 电控箱门关着时，里面的牌子别透过门显示出来
  const tagsEB = [portTag, ebPsu?.tag, boardTag], tagsLPC = [oPsu?.tag], tagsNB = [nPsu?.tag];
  // ---------- ④ 安装：突出「装的过程」和「接线的细节」（照 01 lib-a.js，2026-11-17 用户：「安装过程的重心必须是突出 安装的过程，以及接线 的细节」）----------
  //   只给照 01 标准改过的条（std18），别的条照旧：
  //   - 导线（wire() 画的）：这一步要接的线从起点一点点长到终点（WIRE_GROW 秒，几根线一根接一根），不再一下子全出来
  //   - 产品（带 userData.key 的件，libPiece / tagLib / snapAlso 登记）：先在导轨上面一点，往下挂上沿，再往里压下卡扣（SNAP 秒）
  //   - 每次进这一步、点「重放本步」都从头来（LIB.stepSerial）；镜头还在飞时计时先停，等镜头到了再放
  const WIRE_GROW = 0.9, SNAP = 1.1;
  const growWire = (o, u) => {
    const idx = o.geometry?.index;
    if (!idx) return;
    const seg = o.userData.wireSeg ?? 48; // TubeGeometry 一段：wire() 8 个面 × 6 个索引，pipe() 16 个面 × 6 个索引
    const n = u >= 1 ? idx.count : Math.floor((idx.count * u) / seg) * seg;
    if (o.geometry.drawRange.count !== n) o.geometry.setDrawRange(0, n);
  };
  const growing = new Map(); // 网格 → { ser, t, order }
  const snapping = new Map(); // 产品 → { ser, t, z0 }
  const easeIO = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  const sharedTick = (dt, mode) => {
    const P = LIB.plan, st = P?.stages?.[LIB.stage];
    T += dt;
    const showcase = LIB.open && LIB.stage === 4 && STD.has(mode);
    // 这一步里先装导轨（ANIMS 里 rail 开头的键，0.9 秒），再卡产品，最后接线：排时间
    let railLead = 0;
    if (showcase) for (const a of ANIMS) if (LIB.anim.has(a.key) && /^rail/.test(a.key) && a.schemes.includes(mode)) railLead = Math.max(railLead, a.dur);
    const snapAt = railLead ? railLead + 0.15 : 0.3;
    const hold = !!LIB.installWide || !!X.isFlying?.();
    // 产品「挂上沿 → 压下卡扣」：kit 每帧先按自己的规则摆好高度，这里同一帧再盖掉（tickers 在 kit 摆件之后调）
    let snapped = false;
    for (const g of [...Object.values(X.pieces ?? {}).flat(), ...SNAP_EXTRA]) {
      const k = g.userData?.key;
      if (!k || g.userData.snap === false) continue; // snap false：不是卡导轨的件（总管上的温度传感器）
      const act = showcase && LIB.anim.has(k) && LIB.installed.has(k);
      let sn = snapping.get(g);
      if (!act) { if (sn) snapping.delete(g), (g.position.z = sn.z0), g.userData.home != null && SNAP_EXTRA.includes(g) && (g.position.y = g.userData.home); continue; }
      if (!sn || sn.ser !== LIB.stepSerial) { if (sn) g.position.z = sn.z0; snapping.set(g, (sn = { ser: LIB.stepSerial, t: 0, z0: g.position.z })); }
      snapped = true;
      if (!hold) sn.t += dt;
      const u = Math.min(1, Math.max(0, (sn.t - snapAt) / SNAP)), down = easeIO(Math.min(1, u / 0.6)), push = easeIO(Math.max(0, (u - 0.6) / 0.4));
      const home = g.userData.home ?? g.position.y;
      g.position.y = home + (1 - down) * 0.045; // 先在导轨上面 4.5 cm，往下挂到上沿
      g.position.z = sn.z0 + (1 - push) * 0.025; // 再往里压 2.5 cm 卡进下卡扣
    }
    const wireAt = snapped ? snapAt + SNAP + 0.2 : 0.35; // 产品卡好了再接线；这一步没有要卡的产品（只接线）：镜头到位就接
    let order = 0;
    for (const it of ITEMS) {
      if (!showcase) break;
      const on = it.schemes.includes(mode) && (typeof it.key === "function" ? !!it.key() : LIB.installed.has(it.key));
      for (const o of it.objs) {
        if (!o?.userData?.wire) continue;
        const grow = on && (o.userData.growOn ? o.userData.growOn() : typeof it.key === "string" && LIB.anim.has(it.key));
        if (!grow) { if (growing.has(o)) growing.delete(o), growWire(o, 1); continue; }
        let g = growing.get(o);
        if (!g || g.ser !== LIB.stepSerial) growing.set(o, (g = { ser: LIB.stepSerial, t: 0, order }));
        order++;
        if (!hold) g.t += dt; // 镜头到了再长线
        growWire(o, Math.min(1, Math.max(0, (g.t - wireAt - g.order * 0.3) / WIRE_GROW))); // 一根接一根
      }
    }
    if (!showcase && growing.size) { for (const o of growing.keys()) growWire(o, 1); growing.clear(); }
    // 镜头换站多久了（LIB.camAge 秒）：块、巡看站、安装步骤、装法一变就从 0 算（kit 的 flyTo 飞 1.1 秒）。
    //   方案文件里「只在某一站出」的牌子用它等镜头到了再出（11-13 大脑抽查：巡看自动换站时，牌子先按新站出来、镜头还在全景，水泵牌和机组牌挤成一团）
    { const k = `${LIB.open}|${P?.mode}|${LIB.stage}|${LIB.stage === 4 ? window.__lib?.S?.step : LIB.tourI ?? 0}|${LIB.way}`;
      if (k !== camKey) (camKey = k), (LIB.camAge = 0);
      else LIB.camAge = (LIB.camAge ?? 0) + dt;
      // 飞的时候牌子先收起（kit/fullscreen.css 的 body.lib-fly）；④ 安装每一步不收（一步一步看装上去）
      const fly = LIB.open && LIB.stage !== 4 && LIB.camAge < 0.9;
      if (document.body.classList.contains("lib-fly") !== fly) document.body.classList.toggle("lib-fly", fly); }
    LIB.screens = {}; // 方案的 tick 每帧再写（换了一条方案不会留着上一条的读数）
    for (const it of ITEMS) {
      const on = LIB.open && it.schemes.includes(mode) && (typeof it.key === "function" ? !!it.key() : LIB.installed.has(it.key));
      for (const o of it.objs) {
        if (!o) continue;
        if (o.isCSS2DObject) o.userData.hidden = !on;
        else if (o.visible !== on) o.visible = on;
      }
    }
    // 多出来的 FQ24 / W01P（+ 30W）：按柜 / 箱里的件数（方案的 tick 写 LIB.fqN = FQ24 个数、LIB.nbW = 飞奕箱里 W01P 个数，默认 1、0）；75W 一个柜 / 箱一个，不随件数变
    { const f = Math.max(1, LIB.fqN ?? 1), w = LIB.nbW ?? 0;
      LIB.fqN = 1, LIB.nbW = 0; // 读完复位：每条方案的 tick 每帧再写（换了一条方案不会留着上一条的数）
      nWMore.forEach((g, i) => {
        g.visible = LIB.open && has("nW") && NBW_S.includes(mode) && i + 2 <= w;
        for (const o of g.userData.with ?? []) o.visible = g.visible;
      });
      oFqMore.forEach((g, i) => (g.visible = LIB.open && has("o24") && PUMP_S.includes(mode) && i + 2 <= f));
      nFqMore.forEach((g, i) => (g.visible = LIB.open && has("n24") && PUMP_S.includes(mode) && i + 2 <= f)); }
    // 原有水泵柜、客房补的后墙地面：只在方案库里有（方案库外是场景原来那台）
    if (LPC) (LPC.g.visible = LIB.open), (LPC.tag.userData.pieceVis = LIB.open && PUMP_S.includes(mode) && !st?.quiet);
    for (const m of PATCH) m.visible = LIB.open;
    if (NB) NB.tag.userData.pieceVis = LIB.open && PUMP_S.includes(mode) && !st?.quiet && (has("nBox") || has("n24"));
    for (const fn of updates) fn(dt, X.camera, mode);
    for (const a of ANIMS) {
      const target = LIB.open && a.schemes.includes(mode) && LIB.installed.has(a.key) ? 1 : 0;
      if (LIB.stage === 4 && LIB.anim.has(a.key) && a.ser !== LIB.stepSerial) (a.ser = LIB.stepSerial), (a.u = 0); // 进这一步 / 重放本步：这一步的件从头装（照 01）
      const adt = LIB.installWide ? 0 : dt; // ④ 换地方先看全局那段（install-wide.js，现在没开）：这一步的件等拉近了再装
      a.u = !LIB.anim.has(a.key) ? target : target > a.u ? Math.min(1, a.u + adt / a.dur) : Math.max(target, a.u - adt / 0.4);
      if (a.u !== a.shown) a.set(a.u), (a.shown = a.u);
    }
    const at = (LIB.open && (st?.cloudAt ?? P?.cloudAt)) || CLOUD0;
    CLOUDV.set(...at);
    CLOUD_ICON.position.copy(CLOUDV);
    { const s = st?.cloudScale ?? 1; CLOUD_ICON.scale.set(0.9 * s, 0.54 * s, 1); }
    PORT.opacity = 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(T * 5));
    if (PORTV) PORTV.opacity = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(T * 5));
    if (RING) RING.opacity = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(T * 5));
    // W01P 指示灯：接上天线（通电）后电源常亮、运行慢闪；上云后 4G 灯快闪
    const powered = LIB.open && W_S.includes(mode) && has("ant");
    if (W01) {
      W01.leds[0](powered ? 1 : 0);
      W01.leds[1](powered ? (Math.sin(T * 3) > 0 ? 1 : 0.2) : 0);
      W01.leds[2](powered && has("cloud") ? (Math.sin(T * 9) > 0 ? 1 : 0.2) : 0);
    }
    hand(null); // 485 光点：方案的 tick 要用就再设
    o485Dot(null), n485Dot(null);
    for (const d of [...otwDots, ...ntwDots]) d(null);
    nWwDot(null);
    // quiet：收起模块名、水泵名这几块牌子，免得和这一条的牌子叠在一起
    { const quiet = LIB.open && !!st?.quiet;
      for (const t of [...MODS.map((m) => m.tagObj), ...PUMPS.map((p) => p.tagObj)]) {
        if (!t) continue;
        if (quiet) (t.userData.hidden = true), (t.userData.libQuiet = true);
        else if (t.userData.libQuiet) (t.userData.hidden = !!t.userData.ghostMuted), (t.userData.libQuiet = false);
      } }
    // ④ 安装：镜头对不上的产品小牌收起（camTag）
    { const cam = LIB.open && LIB.stage === 4 ? camNow() : null;
      for (const [t, re] of CAM_TAGS) {
        if (cam != null && !re.test(cam)) (t.userData.hidden = true), (t.userData.libCam = true);
        else if (t.userData.libCam) (t.userData.hidden = false), (t.userData.libCam = false);
      } }
    // 箱门关着：箱里的次要牌收起
    if ((EBOX.t ?? 0) < 0.85) for (const t of tagsEB) if (t) t.userData.hidden = true;
    if (LPC && LPC.t < 0.85) for (const t of tagsLPC) if (t) t.userData.hidden = true;
    if (NB && NB.t < 0.85) for (const t of tagsNB) if (t) t.userData.hidden = true;
    // ⑤ 效果计时
    const fxOn = LIB.open && LIB.fx && !!P?.v2;
    if (fxOn && !LIB.fxHold) LIB.fxT += dt; // fxHold：③ 演示停在这一步、等点「下一步」（plan-library.js）
    LIB.fxDone = fxOn && LIB.fxT >= (P.fx?.dur ?? 3.4);
  };
  // 读数（main.js 的 solve 里用）：没在看效果时显示改造前的值；方案的 tick 可以直接改 LIB.screens
  LIB.screens = {};
  const screens = () => {
    const f = LIB.fx && LIB.plan ? LIB.plan.fx : null;
    return {
      libOut: f?.out ? f.out[LIB.fxDone ? 1 : 0] : "7 ℃ · 常年不调",
      libKw: LIB.plan?.fx?.kw ? LIB.plan.fx.kw[LIB.fxDone ? 1 : 0] : "120 kW",
      libRoom: f?.room ?? "24.5 ℃ · 58%",
      ...LIB.screens,
    };
  };
  window.__libA = { ITEMS }; // 调试：方案库的非产品件
  const regionOf = (list) => [...R.roof, ...list.flatMap((k) => (typeof k === "string" ? R[k] ?? [] : [k]))];
  return { geo: { FLOORS, ROOF, X1: ctx0.X1, Z1: ctx0.Z1 }, PLANS, CAM, VIEW, tick, screens, REGIONS, regionOf, DROP, DOORS, ROOT: world, hero: () => new Set(ITEMS.flatMap((it) => it.objs).filter(Boolean)), flowFactor: () => (LIB.open && LIB.fx && LIB.plan?.fxFlow ? LIB.plan.fxFlow : 1) };
}
