// 04 水泵控制 · 方案库的共用部分（2026-11-12 01-2 号窗口：照 01 的 exhibits/new-build/lib-a.js 写，04 自己的一份，不 import 01 的文件）。
// 这里放几条方案都要用的：步骤键开关（item / anim / libPiece / tagLib）、开关电源（psu）、云平台、镜头工具、柜门登记、读进每条方案文件、每帧的通用逻辑。
// 每条方案自己的内容（讲解、安装步骤、效果动画、配套清单、本条独有的三维件）写在 plans/pN.js。界面、目录、步骤引擎在 plan-library.js。
// 件的出现规则：方案库的方案（kit 里 lib: true）只显示 userData.lib 里有本方案号的产品件，再看 LIB.installed 里有没有这件的步骤键；
//   非产品件（箱子、线、牌子）用 item(步骤键, 方案号列表, ...物体) 登记，每帧按同样的规则开关。
// 数字（50 → 40 Hz、温差 2.5 → 4.5 ℃）都是教学示意，不是实测。
import { THREE } from "./kit/exhibit-kit.js";
import { pipe, block, cyl, mat, M as MAT } from "./kit/equipment.js";
import { waves, link, pulse, BLUE, GREEN as SIG_GREEN } from "./signals.js";
import { sprite, drawCloud } from "./lib-icons.js";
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
  const tagLib = (g, key, schemes) => Object.assign(g.userData, { lib: schemes, libOnly: true, when: () => LIB.installed.has(key) });
  const cable = (pts, key, schemes, color = GREEN) => item(key, schemes, pipe(world, pts, WIRE_R, color));
  const updates = []; // 信号动画：(dt, camera, mode) => {}
  // 加装件按时间长出来：anim(步骤键, 方案号列表, set(u), 秒)
  const ANIMS = [];
  const anim = (key, schemes, set, dur = 1.2) => ANIMS.push({ key, schemes, set, u: 0, dur, shown: -1 });

  // ---------- 开关电源（220V 转 24V）：照 01（11-10 用户「连接产品的柜子里都要加一个开关电源，根据柜子供电情况使用」） ----------
  // psu(父组, [x, y, z], { watt, key, schemes, to, size, label })：[x, y, z] 是电源背面中心（贴安装板时 z = 0），正面朝父组 +z；
  //   to：要接 24V 的产品接线点（父组坐标），每个点画红、黑两根线；key：跟着这个步骤键出现（不传就只跟着父组显示）；返回 { g, tag }
  const PSU_SIZE = { 50: [0.055, 0.09, 0.056], 120: [0.065, 0.125, 0.1] };
  const PSU_AL = mat("#c3c8cc", { rough: 0.35, metal: 0.55 }), PSU_DARK = mat("#2b2f33", { rough: 0.5 }), PSU_SLOT = mat("#5d6368", { rough: 0.6 });
  const PSU_LED = new THREE.MeshBasicMaterial({ color: "#52f07a", toneMapped: false });
  const psuFace = (watt) => {
    const cv = document.createElement("canvas");
    (cv.width = 128), (cv.height = 64);
    const c = cv.getContext("2d");
    c.fillStyle = "#eef1f3"; c.fillRect(0, 0, 128, 64);
    c.fillStyle = "#1f3f93"; c.fillRect(0, 0, 128, 14);
    c.fillStyle = "#ffffff"; c.font = 'bold 11px "PingFang SC","Microsoft YaHei",sans-serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("开关电源", 64, 7.5);
    c.fillStyle = "#24292d"; c.font = 'bold 20px sans-serif'; c.fillText(`24V ${watt}W`, 64, 32);
    c.font = '11px "PingFang SC","Microsoft YaHei",sans-serif'; c.fillText("AC 220V 输入", 64, 53);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  };
  const PSU_FACE = {};
  const psuTags = [];
  function psu(parent, [x, y, z], { watt = 50, key = null, schemes = ALL_LIB, to = [], size = null, label = true } = {}) {
    const [w, h, d] = size ?? PSU_SIZE[watt] ?? PSU_SIZE[50];
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    block(g, [-w / 2, -h / 2, 0], [w / 2, h / 2, d], PSU_AL);
    const n = Math.max(4, Math.round(h / 0.012));
    for (let i = 0; i < n; i++) block(g, [w * 0.12, -h * 0.36 + (i * h * 0.6) / n, d], [w * 0.42, -h * 0.36 + (i * h * 0.6) / n + h * 0.018, d + 0.0008], PSU_SLOT); // 散热槽
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.52, w * 0.26), (PSU_FACE[watt] ??= psuFace(watt)));
    face.position.set(-w * 0.2, h * 0.05, d + 0.0009);
    g.add(face);
    const tb = Math.min(0.012, h * 0.13);
    block(g, [-w / 2 + 0.002, h / 2 - tb, d * 0.55], [w / 2 - 0.002, h / 2, d + 0.002], PSU_DARK); // 上排：220V 进线（L N 地）
    block(g, [-w / 2 + 0.002, -h / 2, d * 0.55], [w / 2 - 0.002, -h / 2 + tb, d + 0.002], PSU_DARK); // 下排：24V 出线（+V −V）
    for (const k of [-1, 0, 1]) for (const yy of [h / 2 - tb / 2, -h / 2 + tb / 2]) cyl(g, 0.0022, 0.002, [k * w * 0.3, yy, d + 0.003], MAT.steel, { axis: "z", segments: 8 });
    const ledM = new THREE.Mesh(new THREE.CircleGeometry(0.0025, 12), PSU_LED);
    ledM.position.set(w * 0.3, -h / 2 + tb + 0.008, d + 0.001);
    g.add(ledM);
    // 220V 进线：棕（L）、蓝（N）从上排往上引出
    [["#8a4b2a", -w * 0.3], ["#2457c5", 0]].forEach(([col, px]) => pipe(g, [[px, h / 2, d * 0.8], [px, h / 2 + 0.035, d * 0.8]], 0.0018, col));
    // 24V 出线：红（+V）、黑（−V）从下排往下，再横着、竖着接到产品
    const y0 = -h / 2 - 0.012;
    to.forEach((t, j) => {
      const [tx, ty, tz] = [t[0] - x, t[1] - y, t[2] - z];
      [["#d8322b", -w * 0.3, 0], ["#1d1f22", -w * 0.1, 0.004]].forEach(([col, px, dz]) => {
        const yy = y0 - j * 0.008 - dz, zz = d * 0.8 + dz, ex = tx + (col === "#d8322b" ? -0.003 : 0.003);
        pipe(g, [[px, -h / 2, zz], [px, yy, zz], [ex, yy, zz], [ex, ty, zz], [ex, ty, tz]], 0.0018, col);
      });
    });
    const tag = label ? X.tag(g, `开关电源 ${watt}W · 220V 转 24V`, [0, h / 2 + 0.05, d + 0.02], "tag tag-dim tag-lib") : null;
    if (key) item(key, schemes, g, ...(tag ? [tag] : []));
    else if (tag) psuTags.push([g, tag]);
    return { g, tag };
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

  // ---------- 读进各条方案 ----------
  const ctx = { ...ctx0, X, THREE, LIB, R, box, door, DOORS, item, anim, cable, psu, WIRE_R, libPiece, tagLib, updates, SIG, CLOUDV, CLOUD0, CAM, VIEW, V, cabBox, ptBox, union, sprite, drawCloud, link, waves, pulse, BLUE, GREEN, ORANGE };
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
    // 加装件：这一步正在装的按时间长出来（装回去时 0.4 秒收回），别的直接摆好
    for (const a of ANIMS) {
      const target = LIB.open && a.schemes.includes(mode) && LIB.installed.has(a.key) ? 1 : 0;
      a.u = !LIB.anim.has(a.key) ? target : target > a.u ? Math.min(1, a.u + dt / a.dur) : Math.max(target, a.u - dt / 0.4);
      if (a.u !== a.shown) a.set(a.u), (a.shown = a.u);
    }
    // 云平台位置、大小
    const at = (LIB.open && (st?.cloudAt ?? P?.cloudAt)) || CLOUD0;
    CLOUDV.set(...at);
    CLOUD_ICON.position.copy(CLOUDV);
    { const s = st?.cloudScale ?? 1; CLOUD_ICON.scale.set(0.7 * s, 0.42 * s, 1); }
    // ⑤ 效果计时（v2 方案）
    const fxOn = LIB.open && LIB.fx && !!P?.v2;
    if (fxOn) LIB.fxT += dt;
    LIB.fxDone = fxOn && LIB.fxT >= (P.fx?.dur ?? 3.4);
  };
  // 读数（main.js 的 solve 里并进 screens）：各条方案用 tag 自己写字，这里先空着
  const screens = () => ({});
  window.__libA = { ITEMS }; // 调试：方案库的非产品件
  // hero：方案库自己的非产品件（不虚化）
  return { PLANS, CAM, VIEW, tick, screens, DUTY4: null, REGIONS, DROP, CABS: [], DOORS, hero: () => new Set(ITEMS.flatMap((it) => it.objs)), flowFactor: () => (LIB.open && LIB.fx && LIB.plan?.fxFlow ? LIB.plan.fxFlow : 1) };
}
