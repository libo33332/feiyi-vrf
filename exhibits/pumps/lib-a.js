// 04 水泵控制 · 方案库的共用部分（2026-11-12 01-2 号窗口：照 01 的 exhibits/new-build/lib-a.js 写，04 自己的一份，不 import 01 的文件）。
// 这里放几条方案都要用的：步骤键开关（item / anim / libPiece / tagLib）、开关电源（psu）、云平台、镜头工具、柜门登记、读进每条方案文件、每帧的通用逻辑。
// 每条方案自己的内容（讲解、安装步骤、效果动画、配套清单、本条独有的三维件）写在 plans/pN.js。界面、目录、步骤引擎在 plan-library.js。
// 件的出现规则：方案库的方案（kit 里 lib: true）只显示 userData.lib 里有本方案号的产品件，再看 LIB.installed 里有没有这件的步骤键；
//   非产品件（箱子、线、牌子）用 item(步骤键, 方案号列表, ...物体) 登记，每帧按同样的规则开关。
// 数字（50 → 40 Hz、温差 2.5 → 4.5 ℃）都是教学示意，不是实测。
// 2026-11-18 晚（bbx-04）：照 01 的 lib-a.js（main d7b4982）把 18 号方法页第三节那几样通用的搬过来，04 自己的一份：
//   ② 推荐产品忽闪（blinkList：plan.roles + plan.blinkMore）、④ 卡导轨（产品先悬在导轨上方 → 挂上沿 → 压卡扣，din 出来的件设 userData.key，自己建的组 ctx.snapAlso）、
//   卡好再一根根接线（ctx.wire 画的细导线从起点长到终点）、④ 总览安装位浅蓝一亮一暗（ctx.ovSpot / ctx.ovNow，plan.ovCabBlink false 不闪原有柜子）、
//   ④ 新加的柜子 / 箱子落位闪两下（ctx.newBox）、点产品卡的作用说明让开安装进度卡、③ 演示停在这一步时不走表（LIB.fxHold）。
//   01 里只给小投资第 1～4 条（LOC_MODES）的这几样，04 方案库每一条都用（现在只有第 1 条）。
import { THREE } from "./kit/exhibit-kit.js";
import { pipe } from "./kit/equipment.js";
import { waves, link, pulse, BLUE, GREEN as SIG_GREEN } from "./signals.js";
import { sprite, drawCloud } from "./lib-icons.js";
import { createGuide } from "./fx-guide.js";
import p1, { META as M1 } from "./plans/p1.js";

// 每条方案一个文件（键是本场景方案库的序号 = 网址 lib=N）。方案号（mode）接在原场景 5 个方案后面，不出按钮：序号 1 → 6；7 是「改造前 / 只看文字」。方案号要连号，加新文件时接着往后编（base 跟着挪）。
const PLAN_FILES = { 1: [p1, M1] };
const BASE = 6 + Object.keys(PLAN_FILES).length;
export const LIB_MODE = { ...Object.fromEntries(Object.entries(PLAN_FILES).map(([seq, [, m]]) => [seq, m.mode])), base: BASE };
export const LIB_MODES = [
  ...Object.values(PLAN_FILES).map(([, m]) => ({ id: m.mode, name: m.name, products: m.products, hidden: true, lib: true })),
  { id: BASE, name: "方案库 · 改造前", products: [], hidden: true, lib: true },
].sort((a, b) => a.id - b.id);
const ALL_LIB = LIB_MODES.map((m) => m.id);
const GREEN = SIG_GREEN; // 485 通讯线：绿色细线（和 01 一样，半径 WIRE_R），和原有的深色线区分开
export const WIRE_R = 0.007;
const ORANGE = "#ffa62b"; // 云平台下发：橙色飞线，和上云的蓝色分开

// 方案库的运行状态（plan-library.js 写，三维件读）：open 在不在方案库；plan 现在的方案；stage 第几块（方案文件里的编号 1～6）；installed 装好了哪些步骤键；
// anim 这一步正在装的步骤键（按时间「长出来 / 滑到位」，别的直接摆好）；fx 在看效果，fxT 效果放到第几秒，fxDone 放完了；handOn 安装时 485 光点来回跑；qty ⑤ 填的数
export const LIB = { open: false, installed: new Set(), fx: false, plan: null, anim: new Set(), preview: false, fxT: 0, fxDone: false, stage: 1, rowN: 2, handOn: false };

// 轻量打开（2026-11-12）：ctx0.only = N 时只建第 N 条（加上它借用的那几条，NEEDS）；04 现在只有一条，没有借用
const NEEDS = {};
const needsOf = (seq, out = new Set([String(seq)])) => {
  for (const q of NEEDS[seq] ?? []) if (!out.has(String(q))) out.add(String(q)), needsOf(q, out);
  return out;
};

export function buildLibA(X, ctx0) {
  const { world, only = 0 } = ctx0;
  const want = only > 0 ? needsOf(only) : null;
  const ITEMS = []; // { objs, schemes, key }
  // key：步骤键（装到这一步才出现），或一个返回 true / false 的函数（按演示时间、镜头出现）
  const item = (key, schemes, ...objs) => (ITEMS.push({ key, schemes, objs }), objs[0]);
  const libPiece = (name, key, schemes, parent) => {
    const g = X.piece(name, parent);
    Object.assign(g.userData, { lib: schemes, libOnly: true, when: () => LIB.installed.has(key) });
    return g;
  };
  // 柜里的细导线（照 01 的 wire()，2026-11-13 01 用户截图：「连接线不要这么粗糙」）：只沿 x / y / z 走（斜的一段自动拆开，先 x、再 z、最后 y），拐角是圆弧，
  //   普通哑光塑料皮；glow 给 485 这类要显眼的线一点自发光。wire(父组, 点列, 半径, 颜色, { glow, bend })，返回网格。
  //   画出来的网格带 userData.wire：④ 装这一步时从起点往终点长出来（sharedTick 的 growWire），一根接一根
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
      const q0 = corner.clone().sub(a.normalize().multiplyScalar(cut)), q1 = corner.clone().add(b.normalize().multiplyScalar(cut)); // 别叫 p1：会盖掉上面 import 的方案 p1
      if (from.distanceTo(q0) > 1e-5) path.add(new THREE.LineCurve3(from, q0));
      path.add(new THREE.QuadraticBezierCurve3(q0, corner.clone(), q1));
      from = q1;
    }
    const len = path.getLength();
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, Math.min(900, Math.max(12, Math.ceil(len / 0.0015))), r, 8, false), wireMat(color, glow));
    mesh.userData.wire = true;
    parent.add(mesh);
    return mesh;
  }
  const tagLib = (g, key, schemes) => Object.assign(g.userData, { lib: schemes, libOnly: true, when: () => LIB.installed.has(key) });
  const cable = (pts, key, schemes, color = GREEN) => item(key, schemes, pipe(world, pts, WIRE_R, color));
  const updates = []; // 信号动画：(dt, camera, mode) => {}
  // 加装件按时间长出来：anim(步骤键, 方案号列表, set(u), 秒)
  const ANIMS = [];
  const anim = (key, schemes, set, dur = 1.2) => ANIMS.push({ key, schemes, set, u: 0, dur, shown: -1 });

  // ---------- 开关电源（220V 转 24V）：只用产品库的两款模型（2026-11-12 用户定，照 01），不再画盒子，也不再有 50W、120W 这些瓦数 ----------
  //   「30W开关电源」只给 W01P（每台主机一个；04 的方案库现在没有 W01P）；「75W开关电源」给别的吃 24V 的产品（FQ24……），装了这些产品的柜子 / 箱子一个一个。
  // psu(父组, [x, y, z], { watt, scale, key, schemes, to, size, label })：[x, y, z] 是电源背面中心（贴安装板时 z = 0），正面朝父组 +z；
  //   watt：30 出 30W 模型，别的数都出 75W 模型；scale：模型放大倍数，和同一个柜子里的产品一样；不给 scale 时按 size 的高度折算，都没有就 1 倍。
  //   to：要接 24V 的产品接线点（父组坐标），每个点画红、黑两根线；key：跟着这个步骤键出现（不传就只跟着父组显示）；返回 { g, tag, h }
  //   模型尺寸（1 倍，米）：30W 宽 0.035、高 0.09、深约 0.058；75W 宽 0.032、高 0.129、深约 0.1
  const PSU_DIM = { 30: { id: "30W开关电源", w: 0.035, h: 0.09, d: 0.058 }, 75: { id: "75W开关电源", w: 0.032, h: 0.129, d: 0.1 } };
  const psuTags = [];
  // io（照 01，11-13 核过产品库两款模型：顶上是 24V 输出「−V +V」，底下是 220V 输入「N L」）：
  //   "real"：照模型，220V 的 N（蓝）、L（棕）从底下进，24V 的 −V（黑）、+V（红）从顶上出，往上、横着、再往下接到 to（to 给产品顶上的电源端子）；
  //   "legacy"（默认，11-12 原来的画法，进出线是反的）。lead（只管 real）：底下 N、L 两小截引线多长（0 = 不画，调用方自己接上来）
  const clean = (pts) => pts.filter((p, i, a) => !i || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1], p[2] - a[i - 1][2]) > 1e-4);
  function psu(parent, [x, y, z], { watt = 75, scale = null, key = null, schemes = ALL_LIB, to = [], size = null, label = true, io = "legacy", lead = 0.035 } = {}) {
    const D = PSU_DIM[watt === 30 ? 30 : 75], k = scale ?? (size ? size[1] / D.h : 1);
    const [w, h, d] = [D.w * k, D.h * k, D.d * k], WR1 = 0.0018 * Math.max(1, k);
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
      [["#8a4b2a", -w * 0.3], ["#2457c5", 0]].forEach(([col, px]) => pipe(g, [[px, h / 2, d * 0.7], [px, h / 2 + 0.035, d * 0.7]], 0.0018, col));
      // 24V 出线：红（+V）、黑（−V）从底下往下，再横着、竖着接到产品
      const y0 = -h / 2 - 0.012;
      to.forEach((t, j) => {
        const [tx, ty, tz] = [t[0] - x, t[1] - y, t[2] - z];
        [["#d8322b", -w * 0.3, 0], ["#1d1f22", -w * 0.1, 0.004]].forEach(([col, px, dz]) => {
          const yy = y0 - j * 0.008 - dz, zz = d * 0.7 + dz, ex = tx + (col === "#d8322b" ? -0.003 : 0.003);
          pipe(g, [[px, -h / 2, zz], [px, yy, zz], [ex, yy, zz], [ex, ty, zz], [ex, ty, tz]], 0.0018, col);
        });
      });
    }
    const tag = label ? X.tag(g, `${D.id} · 220V 转 24V`, [0, h / 2 + 0.05, d + 0.02], "tag tag-dim tag-lib") : null;
    if (key) item(key, schemes, g, ...(tag ? [tag] : []));
    else if (tag) psuTags.push([g, tag]);
    return { g, tag, h };
  }

  // ---------- 柜门：方案 v2 的 doors 里能写的门名；方案文件用 ctx.door(名, 柜) 登记自己的柜子（柜子要是 X.cabinet() 建的） ----------
  const DOORS = {};
  const door = (name, cab) => ((DOORS[name] = cab), cab);

  // ---------- 云平台和 4G 上云（步骤键 cloud；176 这条没有 4G，先留着给以后的条用） ----------
  // 飞线、光点、云放进一个组：方案可以用 cloudAt（整条）或 stages[n].cloudAt（某一块）挪云的位置
  const SIG = new THREE.Group();
  SIG.userData.lib = ALL_LIB; // 整组算方案库自己的件：虚化时不碰（飞线是着色器材质，虚化会把它藏掉）
  world.add(SIG);
  const CLOUD0 = [-10.0, 6.2, 2.2]; // 默认位置：B1 机房上方
  const CLOUDV = new THREE.Vector3(...CLOUD0);
  const CLOUD_ICON = sprite(drawCloud, 0.7, 0.42);
  SIG.add(CLOUD_ICON);
  item("cloud", ALL_LIB, CLOUD_ICON);

  // ---------- 镜头 ----------
  // CAM：写死的镜头 [位置, 看向]；VIEW：自动取景（box 要框住的东西、dir 从哪个方向看，plan-library.js 算出镜头让它们落在空出来的那块屏幕中间）
  const CAM = {
    b1: [[-1.0, 11.5, 22.0], [-10.8, 1.2, 0.6]], // B1 机房全景（主机、水泵、总管、配电室）
  };
  const V3 = THREE.Vector3;
  const V = (cab, p) => (cab.g.updateMatrixWorld(true), cab.g.localToWorld(new V3(...p)).toArray()); // 柜子局部坐标 → 世界（配电室的柜门朝东：局部 x → 往北、z → 往东）
  const cabBox = (cab, up = 0) => {
    cab.g.updateMatrixWorld(true);
    const c = cab.g.localToWorld(new V3(0, (cab.h + up) / 2, 0)), half = new V3(cab.d / 2, (cab.h + up) / 2, cab.w / 2);
    return new THREE.Box3(c.clone().sub(half), c.clone().add(half));
  };
  const ptBox = (p, r = 0.35) => new THREE.Box3(new V3(...p).subScalar(r), new V3(...p).addScalar(r));
  const union = (...b) => b.reduce((a, x) => a.union(x));
  const VIEW = {};

  // ---------- 聚焦：进一条方案后，只有「我们装的东西」和方案 region 里列的原有设备区域照常显示，其余虚化（plan-library.js 的 ghost()） ----------
  const box = (x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y1, z1]];
  const R = {};
  const DROP = []; // 在保留区域里、但和这几条方案无关的东西（照样虚化）

  // ---------- ② 推荐产品：这一条用到的产品一起忽闪（照 01，2026-11-18 用户：「推荐产品 这环节 给用到的产品做个高亮的忽闪效果，目的是为了突出它的位置和存在」） ----------
  //   产品 = 方案 roles 里列的型号（就是下面产品卡片那几样），画面里看得见的才闪；
  //   blinkMore（方案自己交的三维件）：跟着飞奕产品一起加装、但不在 roles 里的东西（75W开关电源、新加箱子里的空气开关），白色件闪时底色往蓝里带（fx-guide.js）
  const blinkList = () => {
    const P = LIB.plan, names = Object.keys(P?.roles ?? {});
    let more = [];
    try { more = [].concat(P?.blinkMore?.() ?? []); } catch (err) { console.warn("产品忽闪：方案的 blinkMore 出错，跳过", err); }
    return [...names.flatMap((n) => X.pieces?.[n] ?? []), ...more];
  };
  const prodBlink = createGuide({ X, THREE }).blink(() => LIB.open && LIB.stage === 3 && !!LIB.plan, blinkList);
  updates.push(() => prodBlink.tick(0));
  // ④ 新加的箱子 / 柜子：落到位那一刻起浅蓝闪两下（约 1.2 秒），表示是新加的（照 01，11-18 用户：「让飞弈箱新增这块 蓝色闪两下表示是新加的」）。
  //   newBox(步骤键, 三维组, 落没落到位, 延后几毫秒)：只在 ④ 装它的那一步闪（重放本步再闪）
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
  // ④ 第 1 步总览「要装 N 处」：安装位换浅蓝一亮一暗（照 01，11-18 用户：「柜门闪容易误会成是新装柜子呢」——不闪原有柜子，只亮安装位）。
  //   总览那一步的步骤键写在方案的 plan.ovKey（不写按 "ov"）；ovSpot(组, { xray })：组里的网格总览时换成浅蓝、一亮一暗，离开总览换回原样（② 现场预设照旧绿色）；
  //   userData.ovOnly 的网格只在总览出；xray：总览时不被柜门、管子挡（关深度测试、最后画），离开总览还原
  const ovNow = () => LIB.open && LIB.stage === 4 && !!LIB.anim?.has(LIB.plan?.ovKey ?? "ov") && !LIB.installWide;
  const OV_BLUE = new THREE.Color("#8fd0ff");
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
  // ④ 卡装：不在 X.pieces 里、但也要「挂上沿 → 压下卡扣」的件（ctx.psu 画的 75W开关电源这类自己建的组）：方案用 ctx.snapAlso(组, 步骤键) 登记
  const SNAP_EXTRA = [];
  const snapAlso = (g, key) => { if (g?.isObject3D && key) (g.userData.key = key), (g.userData.home ??= g.position.y), SNAP_EXTRA.push(g); return g; };
  // 点产品卡片弹出的作用说明（kit 的 .tag-callout）：碰到顶上的安装进度卡、路径条、节能横条就往下挪到刚好让开，左右出框就往里挪（照 01，11-18 用户截图「这一步遮挡了都」）
  { const COVER = [".lib-instcard", ".lib-crumbbar", ".lib-banner", ".toptabs", ".fs-tools", ".embed-back"];
    updates.push(() => {
      const el = document.querySelector(".tag.tag-callout");
      if (!el) return;
      el.style.translate = "";
      if (!LIB.open) return;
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

  // ---------- 读进各条方案 ----------
  const ctx = { ...ctx0, X, THREE, LIB, R, box, door, DOORS, item, anim, cable, wire, psu, WIRE_R, libPiece, tagLib, updates, newBox, ovNow, ovSpot, snapAlso, SIG, CLOUDV, CLOUD0, CAM, VIEW, V, cabBox, ptBox, union, sprite, drawCloud, link, waves, pulse, BLUE, GREEN, ORANGE };
  const PLANS = {}, REGIONS = {}, TICKS = [];
  for (const [seq, [make]] of Object.entries(PLAN_FILES)) {
    if (want && !want.has(seq)) continue; // 轻量打开：别的条不建
    try {
      const r = make(ctx);
      if (!r?.plan) continue; // 还没做的条：照旧只有文字卡
      PLANS[seq] = r.plan;
      // region：R 里的名字，或者直接给范围 [[x0, y0, z0], [x1, y1, z1], 颜色表?]
      REGIONS[seq] = (r.region ?? []).flatMap((k) => (typeof k === "string" ? R[k] ?? [] : [k]));
      if (r.tick) TICKS.push(r.tick);
    } catch (err) {
      console.warn(`方案库：序号 ${seq} 的方案文件出错，先跳过（其他方案照常）：`, err); // 一条写坏了，不让整个场景停下
    }
  }

  // ---------- 每帧 ----------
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
  // ---------- ④ 安装：突出「装的过程」和「接线的细节」（照 01，2026-11-17 用户：「安装过程的重心必须是突出 安装的过程，以及接线 的细节」） ----------
  //   - 产品（带 userData.key 的件：din 出来的 FQ24、变频器……，和 snapAlso 登记的开关电源）：先在导轨前面、上面一点，往下挂上沿，再往里压下卡扣（SNAP 秒）
  //   - 导线（wire() 画的）：产品卡好了再从起点一点点长到终点（WIRE_GROW 秒，几根线一根接一根）
  //   - 镜头还在飞：卡产品、长线的计时先停，等镜头到了再从头放；每次进这一步、点「重放本步」都从头来（LIB.stepSerial）
  const WIRE_GROW = 0.9, SNAP = 1.1;
  const growWire = (o, u) => {
    const idx = o.geometry?.index;
    if (!idx) return;
    const n = u >= 1 ? idx.count : Math.floor((idx.count * u) / 48) * 48; // TubeGeometry 一段 8 个面 × 6 个索引，按段长出来
    if (o.geometry.drawRange.count !== n) o.geometry.setDrawRange(0, n);
  };
  const growing = new Map(), snapping = new Map();
  const easeIO = (x) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);
  const sharedTick = (dt, mode) => {
    const P = LIB.plan, st = P?.stages?.[LIB.stage];
    const showcase = LIB.open && LIB.stage === 4;
    // 这一步里先装导轨（ANIMS 里 rail 开头的键），再卡产品，最后接线：排时间
    let railLead = 0;
    if (showcase) for (const a of ANIMS) if (LIB.anim.has(a.key) && /^rail/.test(a.key) && a.schemes.includes(mode)) railLead = Math.max(railLead, a.dur);
    const snapAt = railLead ? railLead + 0.15 : 0.3;
    const hold = !!LIB.installWide || !!X.isFlying?.();
    // 产品「挂上沿 → 压下卡扣」：kit 每帧先按自己的规则摆好高度，这里同一帧再盖掉（tickers 在 kit 摆件之后调）
    let snapped = false;
    for (const g of [...Object.values(X.pieces ?? {}).flat(), ...SNAP_EXTRA]) {
      const k = g.userData?.key;
      if (!k) continue;
      const act = showcase && LIB.anim.has(k) && LIB.installed.has(k);
      let sn = snapping.get(g);
      if (!act) { if (sn) snapping.delete(g), (g.position.z = sn.z0), (g.position.y = g.userData.home ?? g.position.y); continue; }
      if (!sn || sn.ser !== LIB.stepSerial) { if (sn) g.position.z = sn.z0; snapping.set(g, (sn = { ser: LIB.stepSerial, t: 0, z0: g.position.z })); }
      snapped = true;
      if (!hold) sn.t += dt;
      const u = Math.min(1, Math.max(0, (sn.t - snapAt) / SNAP)), down = easeIO(Math.min(1, u / 0.6)), push = easeIO(Math.max(0, (u - 0.6) / 0.4));
      const home = g.userData.home ?? g.position.y;
      g.position.y = home + (1 - down) * (g.userData.snapUp ?? 0.045); // 先在导轨上面 4.5 cm（大件写 snapUp），往下挂到上沿
      g.position.z = sn.z0 + (1 - push) * (g.userData.snapOut ?? 0.025); // 再往里压 2.5 cm 卡进下卡扣
    }
    const wireAt = snapped ? snapAt + SNAP + 0.2 : 0.35; // 产品卡好了再接线；这一步没有要卡的产品（只接线）：镜头到位就接
    let order = 0;
    for (const it of ITEMS) {
      const on = LIB.open && it.schemes.includes(mode) && (typeof it.key === "function" ? !!it.key() : LIB.installed.has(it.key));
      for (const o of it.objs) {
        if (o.isCSS2DObject) o.userData.hidden = !on; // 标签由 kit 每帧按 userData.hidden 开关
        else if (o.visible !== on) o.visible = on;
        // 这一步要接的线：一根接一根长出来（线可以是 wire() 画的网格，也可以是一组线：组里每根都长）
        const ws = o.userData?.wire ? [o] : o.userData?.wires ?? null;
        if (!ws) continue;
        const grow = on && showcase && typeof it.key === "string" && LIB.anim.has(it.key);
        for (const w of ws) {
          if (!grow) { if (growing.has(w)) growing.delete(w), growWire(w, 1); continue; }
          let g = growing.get(w);
          if (!g || g.ser !== LIB.stepSerial) growing.set(w, (g = { ser: LIB.stepSerial, t: 0, order }));
          order++;
          if (!hold) g.t += dt;
          growWire(w, Math.min(1, Math.max(0, (g.t - wireAt - g.order * 0.3) / WIRE_GROW)));
        }
      }
    }
    for (const fn of updates) fn(dt, X.camera, mode);
    for (const [g, tag] of psuTags) { // 不跟步骤键的开关电源：牌子跟着电源自己看不看得见
      let vis = LIB.open;
      for (let o = g; o && vis; o = o.parent) vis = o.visible;
      tag.userData.hidden = !vis;
    }
    // 加装件：这一步正在装的按时间长出来（装回去时 0.4 秒收回），别的直接摆好
    for (const a of ANIMS) {
      const target = LIB.open && a.schemes.includes(mode) && LIB.installed.has(a.key) ? 1 : 0;
      if (LIB.stage === 4 && LIB.anim.has(a.key) && a.ser !== LIB.stepSerial) (a.ser = LIB.stepSerial), (a.u = 0); // 进这一步 / 重放本步：这一步的件从头装
      const d = LIB.installWide ? 0 : dt;
      a.u = !LIB.anim.has(a.key) ? target : target > a.u ? Math.min(1, a.u + d / a.dur) : Math.max(target, a.u - d / 0.4);
      if (a.u !== a.shown) a.set(a.u), (a.shown = a.u);
    }
    // 云平台位置、大小
    const at = (LIB.open && (st?.cloudAt ?? P?.cloudAt)) || CLOUD0;
    CLOUDV.set(...at);
    CLOUD_ICON.position.copy(CLOUDV);
    { const s = st?.cloudScale ?? 1; CLOUD_ICON.scale.set(0.7 * s, 0.42 * s, 1); }
    // ⑤ 效果计时（v2 方案）
    const fxOn = LIB.open && LIB.fx && !!P?.v2;
    if (fxOn && !LIB.fxHold) LIB.fxT += dt; // fxHold：③ 分步演示停在这一步（plan-library.js 按 act 设），点「下一步」才接着走
    LIB.fxDone = fxOn && LIB.fxT >= (P.fx?.dur ?? 3.4);
  };
  // 读数（main.js 的 solve 里并进 screens）：各条方案用 tag 自己写字，这里先空着
  const screens = () => ({});
  window.__libA = { ITEMS }; // 调试：方案库的非产品件
  // hero：方案库自己的非产品件（不虚化）
  return { PLANS, CAM, VIEW, tick, screens, DUTY4: null, REGIONS, DROP, CABS: [], DOORS, hero: () => new Set(ITEMS.flatMap((it) => it.objs)), flowFactor: () => (LIB.open && LIB.fx && LIB.plan?.fxFlow ? LIB.plan.fxFlow : 1) };
}
