// 方案库 · 水冷机组 · 大投资 · 序号 10「15年以上机组更换新变频水机产品」（原文 30%*50%：高效水机 常用主机对应一个（不用全换）；原文备注：调研之前是否超配，一般可选小一号）。A 楼，方案号 14。原文第 73-77 行。
// 2026-11-09 01-1 窗口照 plans/a1.js 写成「画面为主」（v2）。高效水机不是飞奕产品：底部产品卡片是空的，画面里演示「旧机运出 → 新机运进就位 → 接管通电」。
// A 楼 B1 两台离心机：1# 常用、2# 备用（main.js 的 CHL_ON）。原文「常用主机对应一个（不用全换）」：只换 1#，2# 备用不换。
// 原文备注「调研之前是否超配，一般可选小一号」：② 先看调研（最大负荷只到额定的 60%），新机画成原来的 0.85 倍大小，铭牌写「小一号」。
//   新机小了，接口位置也变了：④ 接管那一步加 4 段短管（冷冻水进 / 出、冷却水进 / 出）接到原来的管子上。
// 新机用原来的主机造型复制、缩小、换成浅蓝机身 + 白色变频柜（和原来运行中的绿色、备用的灰色分开），侧面一个变频柜表示「变频水机」（机组自带，不是飞奕产品）。
// 旧机组：停机断电、回收冷媒、放水拆管 → 搬运坦克车顶起、往东经运输通道运出（示意）。
// 数字（额定 700 → 600 kW、近一年最大负荷 420 kW、主机功率 168 → 118 kW）都是教学示意；168 kW 和第 1、2 条一致，降约 30% 照原文「自己省 30%」。
import { THREE } from "../kit/exhibit-kit.js";
import { block, pipe, mat, SUP, RET, COOL_S, COOL_R, M as MAT } from "../kit/equipment.js";
import { cloneTinted, ring, ease } from "./a9-swap.js";
const NEW_COLOR = "#5fa3e0"; // 新主机机身：明确的浅蓝（11-09 大脑：之前的浅灰白在 ⑥ 里像虚化的影子）；变频柜、铭牌白色。和原来运行中的绿色、备用的灰色分开
const NEW_WHITE = "#f6f9fc";

export const META = { mode: 14, name: "水冷机组 · 15年以上机组更换新变频水机产品", products: [] };

const SMALL = 0.85; // 小一号
const ROW_MAX = 8;

export default function planA10(ctx) {
  const { X, LIB, world, anim, CHLS, CHL_CABS, CHL_Z, VIEW, chlBox, ptBox, union } = ctx;
  const M = META.mode;
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const has = (k) => LIB.installed.has(k);
  const C1 = CHLS[0], C2 = CHLS[1], K1 = CHL_CABS[0], K2 = CHL_CABS[1];
  const GX = C1.gx, BASE_Y = 0.15; // 主机底面（机座顶）
  const MOVE = 3.0, LIFT = 0.06; // 旧机往东运出的距离（原来 4.3 m 走出主机区、被前面虚化的水泵、总管罩住，看着半透明，11-09 回归）、顶起高度
  const T = (html, at, cls = "tag tag-main tag-lib", parent = G) => X.tag(parent, html, at, cls);
  const hide = (t, off) => t && t.userData.hidden !== off && (t.userData.hidden = off);

  // ---------- 不归楼的组 ----------
  const G = new THREE.Group();
  G.userData.campusSkip = true;
  G.userData.lib = [M];
  world.add(G);
  // 搬运坦克车（4 个滚轮小车）：旧机运出、新机运进时垫在底下
  const DOLLY = mat("#2b2f33", { rough: 0.6 });
  const dolly = (parent, s = 1) => {
    const g = new THREE.Group();
    parent.add(g);
    for (const dx of [-0.5, 0.5]) for (const dz of [-1.2, 1.2]) block(g, [dx * s - 0.12, 0, dz * s - 0.14], [dx * s + 0.12, LIFT, dz * s + 0.14], DOLLY);
    return g;
  };
  // 法兰提示环：主机的 4 个接口（原来的管子端头）
  const PORTS = [["evapIn", RET], ["evapOut", SUP], ["condIn", COOL_S], ["condOut", COOL_R]];
  const red = PORTS.map(([k]) => ring(G, C1.p[k], "z", 0.13, "#e5484d"));
  const green = PORTS.map(([k]) => ring(G, C1.p[k], "z", 0.13, "#22c55e"));
  // 新机接口（缩小以后的位置）→ 原来的管子端头：4 段短管（④ 接管那一步出现）
  const O = new V3(GX, BASE_Y, CHL_Z);
  const shrink = (p) => new V3(...p).sub(O).multiplyScalar(SMALL).add(O).toArray();
  const SPOOL = new THREE.Group();
  G.add(SPOOL);
  for (const [k, color] of PORTS) {
    const a = shrink(C1.p[k]), b = C1.p[k];
    pipe(SPOOL, [a, [a[0], a[1], b[2]], [b[0], a[1], b[2]], b], 0.075, color);
  }
  const spoolRings = PORTS.map(([k]) => ring(SPOOL, shrink(C1.p[k]), "z", 0.12, "#22c55e"));

  // ---------- 复制件：旧 1#（原样，运出用）、新机（缩小、换色、带变频柜）；⑥ 一排 ----------
  // 主机模型是陆续加载的：网格数变了就重新复制
  const parts = (i) => [CHLS[i].g, CHL_CABS[i].cc.g, CHL_CABS[i].pc.g];
  const meshCount = (o) => { let n = 0; o.traverse((x) => x.isMesh && n++); return n; };
  const W = C1.W ?? 1.45;
  function unit(i, color, scale = 1) {
    const g = new THREE.Group(), O2 = new V3(CHLS[i].gx, BASE_Y, CHL_Z), wp = new V3(), wq = new THREE.Quaternion();
    for (const src of parts(i)) {
      src.updateMatrixWorld(true);
      const c = cloneTinted(src, src === CHLS[i].g ? color : null, 0);
      if (!c) continue;
      c.position.copy(src.getWorldPosition(wp).sub(O2));
      c.quaternion.copy(src.getWorldQuaternion(wq));
      c.visible = true;
      g.add(c);
    }
    if (color) { // 变频柜（机组自带）：贴在机组东侧
      const vfd = new THREE.Group();
      g.add(vfd);
      block(vfd, [W / 2 - 0.08, 0.05, -1.05], [W / 2 + 0.22, 1.05, -0.4], mat(NEW_WHITE, { rough: 0.45, metal: 0.1 }));
      block(vfd, [W / 2 + 0.22, 0.62, -0.92], [W / 2 + 0.225, 0.86, -0.62], mat("#1e3a5f", { rough: 0.3 })); // 屏
      block(vfd, [W / 2 + 0.22, 0.12, -0.98], [W / 2 + 0.225, 0.5, -0.47], mat("#c9d1d9", { rough: 0.6 })); // 百叶
    }
    g.scale.setScalar(scale);
    return g;
  }
  let sig = -1;
  const S = { old: null, neu: null, uo: 0, un: 0, uc: 0 };
  const dOld = dolly(G), dNew = dolly(G, SMALL);
  function build() {
    const n = meshCount(C1.g) + meshCount(C2.g);
    if (n === sig) return;
    sig = n;
    for (const k of ["old", "neu"]) if (S[k]) G.remove(S[k]);
    S.old = unit(0, null);
    S.neu = unit(0, NEW_COLOR, SMALL);
    G.add(S.old, S.neu);
    for (const r of RS) {
      if (r.neu) r.g.remove(r.neu, r.old);
      r.neu = unit(0, NEW_COLOR, SMALL);
      r.old = unit(1, null);
      r.g.add(r.neu, r.old);
    }
  }
  anim("o", [M], (u) => (S.uo = u), 3.0);
  anim("n", [M], (u) => (S.un = u), 3.0);
  anim("c", [M], (u) => (S.uc = u), 1.0);

  // ---------- 牌子 ----------
  const TOPY = 2.75;
  const tOld = T(`<b>1# 主机</b> · 2009 年投用 · 定频 · 额定 700 kW`, [GX, TOPY, CHL_Z], "tag tag-main tag-lib tag-warn");
  const tKeep = T(`<b>2# 主机</b> · 备用 · 不常开，不换`, [C2.gx, TOPY, CHL_Z]);
  const tShare = T(`主机约占空调用电 <b>50%</b> · 1# 常年在开`, [GX, TOPY + 0.42, CHL_Z]);
  const tSurvey = T(`<b>调研：近一年最大负荷约 420 kW</b><br>只到 1# 额定 700 kW 的 60% → 超配<br>新机可选小一号（示意）`, [GX + 1.35, 1.9, CHL_Z + 0.6], "tag tag-main tag-lib tag-note");
  const tNew = T(`<b>高效变频水机</b> · 额定 600 kW（小一号，示意）`, [GX, TOPY - 0.3, CHL_Z], "tag tag-main tag-lib tag-rule");
  const tRule = T(`<b>高效水机 × 1</b> · 常用主机对应一个（不用全换）`, [GX, TOPY + 0.12, CHL_Z], "tag tag-main tag-lib tag-rule");
  const tNot = T(`高效水机不是飞奕产品 · 按项目选型采购`, [GX + 1.9, 0.55, CHL_Z + 1.5]); // 机组右前方地面上，不压电控柜
  const tVfd = T(`变频驱动（机组自带）`, [GX + 1.25, 0.95, CHL_Z - 0.75]); // 变频柜东侧，不压在柜顶
  const tCut = T(`停机断电 · 回收冷媒 · 放水拆管（红圈）`, [GX, TOPY, CHL_Z], "tag tag-main tag-lib tag-warn");
  const tSpool = T(`新机接口位置变了 → 加短管接到原管子上`, [GX - 1.0, 1.3, CHL_Z + 1.25]);
  const tRun = T(`调试、试运行正常`, [GX, TOPY - 0.3, CHL_Z]);
  const tOut = T(`经运输通道运出（示意）`, [GX + 3.2, 2.2, CHL_Z]);
  // ⑤ 功率柱：主机东侧
  const BAR_K = 0.007; // 每 kW 高多少米
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1, 0.32), new THREE.MeshStandardMaterial({ color: "#9aa3ad", roughness: 0.6 }));
  bar.position.set(GX + 1.7, 0, CHL_Z + 1.0);
  G.add(bar);
  const tKw = T("", [GX + 1.7, 1.5, CHL_Z + 1.0]);

  // ---------- ⑥ 一排主机：总台数 n、其中常用 d 台换新机（浅蓝、小一号），其余备用（灰色，不换） ----------
  const ROW = new THREE.Group();
  ROW.userData.campusSkip = true;
  ROW.visible = false;
  world.add(ROW);
  const CHL_X = CHLS.map((c) => c.gx);
  const rowX = (n) => (n === 1 ? [CHL_X[0]] : n === 2 ? [...CHL_X] : Array.from({ length: n }, (_, k) => -5.2 - (k * 11.2) / (n - 1)));
  const RS = Array.from({ length: ROW_MAX }, (_, k) => {
    const g = new THREE.Group();
    ROW.add(g);
    block(g, [-0.76, 0, -1.71], [0.76, 0.152, 1.46], MAT.conc); // 机座（比原来的大一点点，免得和虚化的原机座面重合）
    const tag = T("", [0, TOPY + (k % 2) * 0.36, 0], "tag tag-main tag-lib", g);
    return { g, k, x: rowX(2)[k] ?? CHL_X[1], s: k < 2 ? 1 : 0, tag, neu: null, old: null };
  });
  const qty = () => {
    const n = Math.max(1, Math.min(ROW_MAX, Math.round(LIB.qty?.all ?? 2)));
    return { n, d: Math.max(0, Math.min(n, Math.round(LIB.qty?.duty ?? 1))), total: Math.round(LIB.qty?.all ?? 2) };
  };
  const tMore = T("", [-10.8, 3.5, CHL_Z], "tag tag-main tag-lib tag-warn", ROW);

  // ---------- 镜头 ----------
  const c1Box = () => union(chlBox(0), box3([GX - 0.85, 0, CHL_Z - 1.7], [GX + 0.85, 2.5, CHL_Z + 1.6]));
  VIEW.b10both = () => ({ box: union(chlBox(0), chlBox(1), box3([C2.gx - 0.9, 0, CHL_Z - 1.7], [GX + 1.5, 3.0, CHL_Z + 1.6])), dir: [0.3, 0.45, 1] });
  VIEW.b10p = () => ({ box: union(c1Box(), box3([GX - 0.9, 0.3, CHL_Z], [GX + 0.9, 1.2, C1.p.evapIn[2] + 0.3])), dir: [0.55, 0.38, 1] });
  VIEW.b10move = () => ({ box: box3([GX - 0.9, 0, CHL_Z - 1.7], [GX + MOVE + 0.9, 2.9, CHL_Z + 1.6]), dir: [0.22, 0.42, 1] });
  VIEW.b10new = () => ({ box: union(c1Box(), ptBox([GX, TOPY, CHL_Z], 0.3)), dir: [0.6, 0.35, 1], pad: 1.08 });
  VIEW.b10survey = () => ({ box: union(c1Box(), ptBox([GX + 1.35, 1.9, CHL_Z + 0.6], 0.6)), dir: [0.4, 0.4, 1] });
  VIEW.b10fx = () => ({ box: union(c1Box(), ptBox([GX + 1.7, 1.4, CHL_Z + 1.0], 0.3)), dir: [0.35, 0.3, 1], pad: 1.0 });
  VIEW.b10row = () => {
    const xs = rowX(qty().n);
    return { box: box3([Math.min(...xs) - 1.2, 0, CHL_Z - 1.75], [Math.max(...xs) + 1.2, 3.2, CHL_Z + 1.5]), dir: [0.3, 0.5, 1] };
  };

  const plan = {
    v2: true,
    mode: M,
    item: "主机",
    roles: {},
    stages: {
      1: { say: "1# 主机用了 15 年以上，定频，常年在开；主机约占空调用电 50%。2# 是备用，不常开。", keys: [], doors: [], cam: "b10both", quiet: true },
      2: { say: "换之前先调研：最大负荷只到 1# 额定的 60%，原来超配了，新机可以选小一号。", keys: [], doors: [], cam: "b10survey", quiet: true },
      3: { say: "只换常用的 1#，换成小一号的高效变频水机；2# 备用不换（高效水机不是飞奕产品，按项目选型）。", keys: ["d", "o", "n", "c"], doors: [], cam: "b10both", quiet: true,
        tour: [{ label: "两台主机", cam: "b10both", hold: 3.6 }, { label: "新的 1#", cam: "b10new" }] },
      4: { say: "跟着中上方「下一步」：拆旧机、运出，新机运进就位，接管、调试。", quiet: true },
      5: { say: "变频机组部分负荷效率高，加上不再超配，同样的冷量，主机耗电降约 30%。", keys: [], doors: [], cam: "b10fx", fx: true, quiet: true },
      6: { say: "填主机总台数、其中常用的台数：常用的换新机（浅蓝、小一号），备用的不换（灰色）。", keys: [], doors: [], cam: "b10row", row: true, quiet: true },
    },
    steps: [
      { text: "1# 主机：停机、断电，回收冷媒，关进出水阀门、放水，拆下 4 根接管和电缆", show: ["d"], cam: "b10p", doors: [] },
      { text: "旧机组用搬运坦克车顶起，经运输通道运出机房（示意）", show: ["o"], cam: "b10move", doors: [] },
      { text: "新的高效变频水机（小一号）运进来，落在原基础上，找平", show: ["n"], cam: "b10move", doors: [] },
      { text: "新机小了、接口位置变了：加 4 段短管接到原来的冷冻水、冷却水管上，接电缆", show: ["c"], cam: "b10p", doors: [] },
      { text: "2# 备用主机不常开，不换（常用主机对应一个，不用全换）", show: ["keep"], cam: "b10both", doors: [] },
      { text: "开阀、通电，厂家调试、试运行", show: ["run"], cam: "b10new", doors: [] },
    ],
    fx: { text: "新的 1# 是变频机组，又按实际负荷选了小一号：主机功率 168 → 118 kW，降约 30%（示意）", dur: 3.4 },
    calc: [
      { key: "all", label: "主机总台数", def: 2, min: 1, max: 20, cam: "b10row" },
      { key: "duty", label: "其中常用主机", def: 1, min: 0, max: 20, cam: "b10row" },
    ],
    bom: (v) => [["高效水机", Math.min(v.duty, v.all), "常用主机对应一个（不用全换）；先调研是否超配，一般可选小一号"]],
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的东西收掉） ----------
  let hid = false, frames = 0;
  function tick(dt, mode) {
    const on = LIB.open && mode === M;
    frames = on ? frames + 1 : 0;
    if (on && frames >= 3 && (frames < 10 || frames % 30 === 0)) build(); // 模型陆续加载：前几帧和之后每隔一会儿看一次
    const live = on && !!S.old;
    const st = LIB.stage, row = live && st === 6, fx = live && LIB.fx, t = LIB.fxT;
    const hO = has("o"), hN = has("n"), hC = has("c"), hD = has("d");
    // 原来的两台主机（含控制柜、配电柜）：⑥ 全藏；其余几块里 1# 从「运出」那一步起藏（换成复制件）
    if (live || hid) {
      parts(0).forEach((o) => { const v = !live || (!row && !hO); if (o.visible !== v) o.visible = v; });
      parts(1).forEach((o) => { const v = !live || !row; if (o.visible !== v) o.visible = v; });
      for (const c of CHLS) if (c.plinth && c.plinth.visible === row) c.plinth.visible = !row;
      hid = live;
    }
    G.visible = live && !row;
    if (S.old) {
      // 旧机：顶起 → 往东运出
      const lo = LIFT * ease(S.uo / 0.15), xo = MOVE * ease((S.uo - 0.15) / 0.85);
      S.old.visible = live && !row && hO && (S.uo < 0.999 || (st === 4 && LIB.anim.has("o")));
      S.old.position.set(GX + xo, BASE_Y + lo, CHL_Z);
      dOld.visible = S.old.visible;
      dOld.position.set(GX + xo, BASE_Y - 0.0, CHL_Z);
      // 新机：从东边运进来 → 落到基础上
      const xn = MOVE * (1 - ease(S.un / 0.85)), ln = LIFT * (1 - ease((S.un - 0.85) / 0.15));
      S.neu.visible = live && !row && hN;
      S.neu.position.set(GX + xn, BASE_Y + ln, CHL_Z);
      dNew.visible = S.neu.visible && S.un < 0.999 && st === 4;
      dNew.position.set(GX + xn, BASE_Y, CHL_Z);
    }
    // 接口：红 = 拆开，绿 = 接好（短管接上以后）
    const joined = hC && S.uc > 0.5;
    red.forEach((r) => (r.visible = live && st === 4 && hD && !joined));
    green.forEach((r) => (r.visible = live && st === 4 && joined));
    SPOOL.visible = live && !row && hC && S.un > 0.98;
    spoolRings.forEach((r) => (r.visible = live && st === 4 && joined));
    // 牌子
    hide(tOld, !(live && (st === 1 || st === 2)));
    hide(tShare, !(live && st === 1));
    hide(tKeep, !(live && !row && (st === 1 || st === 2 || st === 3 || (st === 4 && has("keep")))));
    hide(tSurvey, !(live && st === 2));
    hide(tNew, !(live && hN && S.un > 0.95 && (st === 3 || (st === 4 && !has("run")))));
    hide(tRule, !(live && st === 3));
    hide(tNot, !(live && st === 3 && (LIB.tourI ?? 0) === 0));
    hide(tVfd, !(live && hN && S.un > 0.95 && ((st === 3 && (LIB.tourI ?? 0) > 0) || (st === 4 && LIB.anim.has("n")))));
    hide(tCut, !(live && st === 4 && LIB.anim.has("d")));
    hide(tSpool, !(live && st === 4 && LIB.anim.has("c")));
    hide(tRun, !(live && st === 4 && has("run")));
    hide(tOut, !(live && st === 4 && LIB.anim.has("o") && S.uo > 0.5));
    // ⑤ 功率柱：1.0～2.2 秒 168 → 118 kW
    const k = fx ? 1 - (50 / 168) * ease((t - 1.0) / 1.2) : 1;
    bar.visible = fx;
    bar.scale.y = 168 * BAR_K * k;
    bar.position.y = BASE_Y + (168 * BAR_K * k) / 2;
    bar.material.color.set(fx && t > 2.2 ? "#22c55e" : "#9aa3ad");
    hide(tKw, !fx);
    if (fx) {
      tKw.position.y = BASE_Y + 168 * BAR_K * k + 0.2;
      const h = t > 2.2 ? `1# 主机功率 168 → <b>118 kW</b> · 降约 30%（示意）` : `1# 主机功率 <b>168 kW</b>`;
      if (tKw.element.innerHTML !== h) tKw.element.innerHTML = h;
      tKw.element.classList.toggle("tag-cmd", t > 2.2);
    }
    // ⑥ 一排
    ROW.visible = row;
    const { n, d, total } = qty(), xs = rowX(n);
    RS.forEach((r) => {
      const onSlot = row && r.k < n;
      if (onSlot && r.s < 0.02) r.x = xs[r.k];
      if (onSlot) r.x += (xs[r.k] - r.x) * (1 - Math.exp(-dt / 0.25));
      r.s += ((onSlot ? 1 : 0) - r.s) * (1 - Math.exp(-dt / 0.18));
      r.g.visible = r.s > 0.02;
      r.g.position.set(r.x, (1 - r.s) * 1.4, CHL_Z);
      if (r.neu) {
        const isNew = r.k < d;
        r.neu.visible = isNew;
        r.old.visible = !isNew;
        r.neu.position.set(0, BASE_Y, 0);
        r.old.position.set(0, BASE_Y, 0);
        const h = isNew ? `<b>${r.k + 1}#</b> 常用 · 换新机` : `<b>${r.k + 1}#</b> 备用 · 不换`;
        if (r.tag.element.innerHTML !== h) r.tag.element.innerHTML = h;
        r.tag.element.classList.toggle("tag-rule", isNew);
      }
      hide(r.tag, !(onSlot && r.s > 0.9));
    });
    const more = row && total > ROW_MAX;
    hide(tMore, !more);
    const mh = more ? `另有 <b>${total - ROW_MAX}</b> 台（画面画 ${ROW_MAX} 台，清单照填的数）` : "";
    if (tMore.element.innerHTML !== mh) tMore.element.innerHTML = mh;
  }
  // 保留区域：两台主机（含机座、控制柜、配电柜）
  return { plan, tick, region: ["chillers"] };
}
