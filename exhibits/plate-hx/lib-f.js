// 方案库 · 15 供暖场景的共用部分（2026-11-12 从 16 号的 lib-f.js 复制，那份是照 01 的 exhibits/new-build/lib-a.js 改写的；主理人要求各自复制、不 import 别的场景的文件）。
// 这里放几条方案都要用的东西：方案库的运行状态 LIB、件的登记（item / anim）、开关电源 psu()、云平台位置、镜头工具、每帧的通用逻辑；
// 每条方案自己的内容（一句话、安装步骤、效果动画、配套清单、本条的三维件）写在 plans/fN.js。界面、目录、步骤引擎在 plan-library.js。
// 件的出现规则（和 01 一样）：方案库的方案（kit 里 lib: true）只显示 userData.lib 里有本方案号的产品件，再看 userData.when；
//   非产品件（箱子、线、牌子、云）用 item(步骤键, 方案号列表, ...物体) 登记，每帧按「在方案库里 + 是这个方案 + 装到这一步了」开关。
import { THREE } from "./kit/exhibit-kit.js";
import { pipe, block, cyl, mat, M as MAT } from "./kit/equipment.js";
import { waves, link, pulse, BLUE, GREEN } from "./signals.js";
import { sprite, drawCloud } from "./lib-icons.js";
import buildPumps, { PUMP_METAS_OF } from "./plans/pumps.js";
import buildAshp, { ASHP_META } from "./plans/ashp.js";

// 15 号分到的 11 条（《11.11 3D场景分工》表第 52～65 行里「14 供暖场景」那几行；原文行号 → lib=N 见 plan-index.js）。
//   [序号 lib=N, 方案号, kind, 热源, 名字]；方案号接在场景原来的 5 个方案后面（6～16），要连号
const PUMP_METAS = PUMP_METAS_OF([
  [1, 6, "vfd", "boiler", "锅炉 · 单控水泵已有变频器"],
  [2, 7, "plant", "boiler", "锅炉 · 机房群控系统"],
  [3, 8, "fixed", "boiler", "锅炉 · 定频增加变频器"],
  [5, 10, "vfd", "city", "市政 · 单控水泵已有变频器"],
  [6, 11, "valve", "city", "市政 · 管控已有热量调节阀"],
  [7, 12, "plant", "city", "市政 · 机房群控系统"],
  [8, 13, "fixed", "city", "市政 · 定频增加变频器"],
  [9, 14, "vfd", "ground", "水地源热泵 · 单控水泵已有变频器"],
  [10, 15, "plant", "ground", "水地源热泵 · 机房群控系统"],
  [11, 16, "fixed", "ground", "水地源热泵 · 定频增加变频器"],
]);
const AMETA = ASHP_META(4, 9);

// 方案文件：一个文件可以管几条方案（三维建一份，几条共用；例如 plans/zone.js 管「集水器分区增加电动阀控制」锅炉 / 市政 / 水地源三条）。
//   文件返回 { plans: { 序号: 方案 }, regions: { 序号: 聚焦范围 }, tick }。序号 = 网址 lib=N；方案号（mode）接在场景原来的 3 个方案后面，要连号。
const GROUPS = [[(ctx) => buildPumps(ctx, PUMP_METAS), PUMP_METAS], [(ctx) => buildAshp(ctx, AMETA), [AMETA]]];
const METAS = GROUPS.flatMap(([, metas]) => metas);
export const LIB_MODE = Object.fromEntries(METAS.map((m) => [m.seq, m.mode]));
export const LIB_MODES = METAS.map((m) => ({ id: m.mode, name: m.name, products: m.products, hidden: true, lib: true })).sort((a, b) => a.id - b.id);
export const LIB_IDS = LIB_MODES.map((m) => m.id);
const ORANGE = "#ffa62b"; // 云平台下发：橙色飞线，和上云的蓝色分开（同 01）
export const WIRE_R = 0.007; // 场景里走的线（同 01：别画太粗，像水管）

// 方案库的运行状态（plan-library.js 写，三维件读），字段和 01 一样：open 在不在方案库；plan 现在的方案；stage 第几块（方案文件里的编号 1～6）；
// installed 装好了哪些步骤键；anim 这一步正在装的步骤键；fx 在看节能效益，fxT 放到第几秒，fxDone 放完了；way 当前装法；qty ⑥ 填的数
// pending / camReady：安装这一步要装的件，等镜头到位（camReady）再放进 installed（plan-library.js）；INSTALL_EASE：安装时产品件落下的快慢（秒）
export const LIB = { open: false, installed: new Set(), fx: false, plan: null, anim: new Set(), pending: null, camReady: true, preview: false, fxT: 0, fxDone: false, stage: 1, handOn: false };
export const INSTALL_EASE = (key) => () => (LIB.stage === 4 && LIB.anim.has(key) ? 0.55 : 0.18); // 正在装的这一步慢一点（约 1.5 秒到位），别的照旧

export function buildLibF(X, ctx0) {
  const { world } = ctx0;
  const ITEMS = []; // { key, schemes, objs }
  // key：步骤键（装到这一步才出现），或一个返回 true / false 的函数（按演示时间、镜头站出现）
  const item = (key, schemes, ...objs) => (ITEMS.push({ key, schemes, objs }), objs[0]);
  const updates = []; // 信号动画：(dt, camera, mode) => {}
  // 加装件按时间长出来：anim(步骤键, 方案号列表, set(u), 秒)
  const ANIMS = [];
  const anim = (key, schemes, set, dur = 1.2) => ANIMS.push({ key, schemes, set, u: 0, dur, shown: -1 });

  // ---------- 开关电源（220V 转 24V），照 01：柜里 1～2 件我们的产品用 50W，3 件以上用 120W（按柜内实际供电核定） ----------
  // psu(父组, [x, y, z], { watt, key, schemes, to, size, label })：[x, y, z] 是电源背面中心（贴安装板时 z = 0），正面朝父组 +z；返回 { g, tag }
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
    c.fillStyle = "#24292d"; c.font = "bold 20px sans-serif"; c.fillText(`24V ${watt}W`, 64, 32);
    c.font = '11px "PingFang SC","Microsoft YaHei",sans-serif'; c.fillText("AC 220V 输入", 64, 53);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  };
  const PSU_FACE = {};
  function psu(parent, [x, y, z], { watt = 50, key = null, schemes = LIB_IDS, size = null, label = true } = {}) {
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
    block(g, [-w / 2 + 0.002, h / 2 - tb, d * 0.55], [w / 2 - 0.002, h / 2, d + 0.002], PSU_DARK); // 上排：220V 进线
    block(g, [-w / 2 + 0.002, -h / 2, d * 0.55], [w / 2 - 0.002, -h / 2 + tb, d + 0.002], PSU_DARK); // 下排：24V 出线
    for (const k of [-1, 0, 1]) for (const yy of [h / 2 - tb / 2, -h / 2 + tb / 2]) cyl(g, 0.0022, 0.002, [k * w * 0.3, yy, d + 0.003], MAT.steel, { axis: "z", segments: 8 });
    const ledM = new THREE.Mesh(new THREE.CircleGeometry(0.0025, 12), PSU_LED);
    ledM.position.set(w * 0.3, -h / 2 + tb + 0.008, d + 0.001);
    g.add(ledM);
    [["#8a4b2a", -w * 0.3], ["#2457c5", 0]].forEach(([col, px]) => pipe(g, [[px, h / 2, d * 0.8], [px, h / 2 + 0.035, d * 0.8]], 0.0018, col)); // 220V 进线：棕（L）、蓝（N）
    const tag = label ? X.tag(g, `开关电源 ${watt}W · 220V 转 24V`, [0, h / 2 + 0.05, d + 0.02], "tag tag-dim tag-lib") : null;
    if (key) item(key, schemes, g, ...(tag ? [tag] : []));
    return { g, tag };
  }

  // ---------- 云平台（位置由方案的 cloudAt / stages[n].cloudAt 定；云朵图标、上云飞线由各条方案自己画，照 01 第 8 条） ----------
  const SIG = new THREE.Group(); // 飞线、光点、云放在这一组里
  world.add(SIG);
  const CLOUD0 = [7.0, 12.5, 1.0];
  const CLOUDV = new THREE.Vector3(...CLOUD0);

  // ---------- 镜头 ----------
  // CAM：写死的镜头 [位置, 看向]；VIEW：自动取景（box 要框住的东西、dir 从哪个方向看，plan-library.js 算出镜头让它们落在空出来的那块屏幕里）
  const CAM = {};
  const VIEW = {};
  const V3 = THREE.Vector3;
  const V = (cab, p) => (cab.g.updateMatrixWorld(true), cab.g.localToWorld(new V3(...p)).toArray()); // 柜子局部坐标 → 世界
  const cabBox = (cab, up = 0) => {
    cab.g.updateMatrixWorld(true);
    const b = new THREE.Box3();
    for (const x of [-cab.w / 2, cab.w / 2]) for (const y of [0, cab.h + up]) for (const z of [-cab.d / 2, cab.d / 2]) b.expandByPoint(cab.g.localToWorld(new V3(x, y, z)));
    return b;
  };
  const ptBox = (p, r = 0.35) => new THREE.Box3(new V3(...p).subScalar(r), new V3(...p).addScalar(r));
  const union = (...b) => b.reduce((a, x) => a.union(x));
  const box = (x0, y0, z0, x1, y1, z1) => [[x0, y0, z0], [x1, y1, z1]]; // 聚焦区域（plan-library.js 的 ghost()）

  // 方案 v2 的 doors 里能写的门名；方案文件用 ctx.door(名, 柜) 登记自己的柜子（柜子要是 X.cabinet() 建的）
  const DOORS = {};
  const door = (name, cab) => ((DOORS[name] = cab), cab);

  // ---------- 读进各条方案 ----------
  const ctx = { ...ctx0, X, THREE, LIB, box, door, DOORS, item, anim, psu, updates, WIRE_R, SIG, CLOUDV, CLOUD0, CAM, VIEW, V, cabBox, ptBox, union, sprite, drawCloud, link, waves, pulse, BLUE, GREEN, ORANGE };
  const PLANS = {}, REGIONS = {}, TICKS = [];
  for (const [make, metas] of GROUPS) {
    try {
      const r = make(ctx);
      for (const [seq, plan] of Object.entries(r?.plans ?? {})) {
        PLANS[seq] = plan;
        REGIONS[seq] = r.regions?.[seq] ?? []; // 聚焦时照常显示的范围：box(x0, y0, z0, x1, y1, z1)
      }
      if (r?.tick) TICKS.push(r.tick);
    } catch (err) {
      console.warn(`方案库：序号 ${metas.map((m) => m.seq).join("、")} 的方案文件出错，先跳过（其他方案照常）：`, err); // 改坏一个文件不让整个场景停下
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
  // 15 号不用这一段（热源是场景自己的 morph 组，main.js 的 showBoiler 等按 plan.heat 切）；16 号用：B1 热源（main.js 的 HEATSRC）按 plan.heat 只显示一种。
  //   只在要换的时候设一次（标签的 hidden 还归聚焦虚化管）
  const HEATSRC = ctx0.HEATSRC ?? {};
  let heatShown = null;
  const heatTick = () => {
    const want = LIB.open ? LIB.plan?.heat ?? "boiler" : "boiler";
    if (want === heatShown) return;
    heatShown = want;
    for (const [kind, objs] of Object.entries(HEATSRC)) {
      for (const o of objs) {
        if (o.isCSS2DObject) o.userData.hidden = kind !== want;
        else o.visible = kind === want;
      }
    }
  };
  const sharedTick = (dt, mode) => {
    heatTick();
    const P = LIB.plan, st = P?.stages?.[LIB.stage];
    for (const it of ITEMS) {
      const on = LIB.open && it.schemes.includes(mode) && (typeof it.key === "function" ? !!it.key() : LIB.installed.has(it.key));
      for (const o of it.objs) {
        if (o.isCSS2DObject) o.userData.hidden = !on; // 标签由 kit 每帧按 userData.hidden 开关
        else if (o.visible !== on) o.visible = on;
      }
    }
    for (const fn of updates) fn(dt, X.camera, mode);
    // 加装件：这一步正在装的按时间长出来（装回去时 0.4 秒收回），别的直接摆好
    for (const a of ANIMS) {
      const target = LIB.open && a.schemes.includes(mode) && LIB.installed.has(a.key) ? 1 : 0;
      a.u = !LIB.anim.has(a.key) ? target : target > a.u ? Math.min(1, a.u + dt / a.dur) : Math.max(target, a.u - dt / 0.4);
      if (a.u !== a.shown) a.set(a.u), (a.shown = a.u);
    }
    // 云平台位置
    const at = (LIB.open && (st?.cloudAt ?? P?.cloudAt)) || CLOUD0;
    if (CLOUDV.distanceToSquared(new V3(...at)) > 1e-6) CLOUDV.set(...at);
    // ⑤ 节能效益计时
    const fxOn = LIB.open && LIB.fx && !!P?.v2;
    if (fxOn) LIB.fxT += dt;
    LIB.fxDone = fxOn && LIB.fxT >= (P.fx?.dur ?? 3.4);
  };
  window.__libF = { ITEMS }; // 调试：方案库的非产品件
  return { PLANS, CAM, VIEW, tick, screens: () => ({}), REGIONS, DROP: [], CABS: [], DOORS, DUTY4: null, hero: () => new Set(ITEMS.flatMap((it) => it.objs)) };
}
