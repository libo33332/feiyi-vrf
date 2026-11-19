// 方案库 · 水冷机组 · 大投资 · 序号 10「15年以上机组更换新变频水机产品」（原文 30%*50%：高效水机 常用主机对应一个（不用全换）；原文备注：调研之前是否超配，一般可选小一号）。A 楼，方案号 14。原文第 73-77 行。
// 2026-11-09 01-1 窗口照 plans/a1.js 写成「画面为主」（v2）。高效水机不是飞奕产品：底部产品卡片是空的，画面里演示「旧机运出 → 新机运进就位 → 接管通电」。
// A 楼 B1 两台离心机：1# 常用、2# 备用（main.js 的 CHL_ON）。原文「常用主机对应一个（不用全换）」：只换 1#，2# 备用不换。
// 原文备注「调研之前是否超配，一般可选小一号」：② 先看调研（最大负荷只到额定的 60%），新机画成原来的 0.85 倍大小，铭牌写「小一号」。
//   新机小了，接口位置也变了：④ 接管那一步加 4 段短管（冷冻水进 / 出、冷却水进 / 出）接到原来的管子上。
// 新机用原来的主机造型复制、缩小、换成浅蓝机身（和原来运行中的绿色、备用的灰色分开），机顶一个白色的变频驱动箱表示「变频水机」（机组自带，不是飞奕产品）。
// 旧机组：停机断电、回收冷媒、放水拆管 → 搬运坦克车顶起、经运输通道运出（示意）。
// 2026-11-11 用户定「按接电分两种」装法（plan.ways，plan-library.js 切换，当前装法在 LIB.way）。本条没有飞奕产品，所以两种都不配开关电源、不贴飞奕标：
//   方式一 old「接回原有柜子」：新机（小一号）放原位，电源线接回 1# 主机原有的配电柜、控制线接回原有的控制柜（就是主机东侧那两个能开门的柜子，chiller-cabs.js）。
//   方式二 new「新加配电控制柜」：1# 主机东边靠后墙先放一个新的配电控制柜（NC，不是飞奕产品，清单不列，说明里写「按项目配」）→ 原来进 1# 配电柜的那路电源进线改接到新柜 →
//     新机的电源线、控制线接新柜 → 原有的控制柜、配电柜停用（门上挂「停用」牌，原来那段进线变浅灰）。
//   为了这两种装法画得成立，和 11-09 那版有三处不一样（都只在本条）：
//     a. 原有的控制柜、配电柜原来是装在机组上的：拆旧机那一步把它们从机组上拆下来、用落地支架留在原位（两种装法都留；现实里要不要这样做按项目定，待用户确认）。
//     b. 旧机改成往西运出、新机从西边运进：两个柜子留在机组东侧，往东运会从柜子里穿过去。
//     c. 新机自带的变频驱动箱从机组东侧挪到机顶：东侧现在是留下来的两个柜子。新机不再画自己的控制柜、配电柜。
//   步骤键：d / o / n / c（拆、运出、运进、接管，原来就有）；w 新机接电；nb 新柜；nfeed 新柜的电源；s 原有柜子停用；② oPre 原有的柜子 / nSpot 新柜的预留位。
// 数字（额定 700 → 600 kW、近一年最大负荷 420 kW、主机功率 168 → 118 kW）都是教学示意；168 kW 和第 1、2 条一致，降约 30% 照原文「自己省 30%」。
import { THREE } from "../kit/exhibit-kit.js";
import { block, pipe, mat, SUP, RET, COOL_S, COOL_R, M as MAT } from "../kit/equipment.js";
import { cloneTinted, ring, ease } from "./a9-swap.js";
import { span } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";
import { TL, S10, fx10, inSpan, camAt } from "./a10-fx.js";
import { loc, loc1, B1 } from "./loc-tag.js";
import { createGuide } from "../fx-guide.js";
// 2026-11-18 晚照小投资第 1～4 条的标准改（用户：「参考着这里的标准进行优化其他的小场景」）：这一条 products 空着（高效变频水机不是飞奕产品），② 忽闪、卡导轨用不上不做；
//   牌子先写在哪（loc-tag.js）；镜头不隔楼板（B1 近景仰角 0.16、远景从南边看剖面）；③ 改成点着翻的 4 步（plans/a10-fx.js：老机组 → 换成小一号变频机 → 少耗电 → 结果）；
//   ④ 第 1 步总览「要装 2 处」（1# 主机的机座、接电的柜子浅蓝一亮一暗），之后「第 N 处｜」，新配电控制柜落位闪两下，最后「2 处都装好」调试。
const NEW_COLOR = "#5fa3e0"; // 新主机机身：明确的浅蓝（11-09 大脑：之前的浅灰白在 ⑥ 里像虚化的影子）；变频驱动箱白色。和原来运行中的绿色、备用的灰色分开
const NEW_WHITE = "#f6f9fc";

export const META = { mode: 14, name: "水冷机组 · 15年以上机组更换新变频水机产品", products: [] };

const SMALL = 0.85; // 小一号
const ROW_MAX = 8;

export default function planA10(ctx) {
  const { X, LIB, world, anim, door, pulse, CHLS, CHL_CABS, CHL_Z, VIEW, chlBox, ptBox, union, item } = ctx;
  const M = META.mode;
  const S_DIR = [0.22, 0.2, 1], LOW = (x = 0.3) => [x, 0.16, 1]; // 远景从南边看剖面；B1 近景仰角 0.16（照第 3 条）
  const fxNow10 = () => LIB.open && LIB.stage === 5 && LIB.fx && LIB.plan?.mode === M;
  const playing10 = () => fxNow10() && LIB.fxT < TL.dur;
  const wide10 = () => playing10() && !!LIB.fxWide;
  const inStep10 = (i) => inSpan(LIB, M, [TL.at[i], TL.at[i + 1]]);
  const fxOld = () => playing10() && LIB.fxT < TL.swap; // ③ 演示里 1# 还是旧机
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const has = (k) => LIB.installed.has(k);
  const isNew = () => LIB.way === "new"; // 方式二「新加配电控制柜」；否则方式一「接回原有柜子」
  const tourI = () => LIB.tourI ?? 0;
  const C1 = CHLS[0], C2 = CHLS[1], K1 = CHL_CABS[0];
  const GX = C1.gx, BASE_Y = 0.15; // 主机底面（机座顶）
  const MOVE = 3.0, LIFT = 0.06; // 旧机往西运出的距离、顶起高度
  const T = (html, at, cls = "tag tag-main tag-lib", parent = G) => X.tag(parent, html, at, cls);
  const hide = (t, off) => t && t.userData.hidden !== off && (t.userData.hidden = off);
  const setH = (t, h) => t && t.element.innerHTML !== h && (t.element.innerHTML = h);
  const TN = "tag tag-main tag-lib tag-note";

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

  // ---------- 留在原位的两个柜子（客户原有，机组东侧，门朝东）：位置、大小按柜子自己的记录算；落地支架、「停用」牌 ----------
  // 相对机组中心 (GX, 0, CHL_Z) 的范围：x0 柜背、x1 柜门面，z0 / z1 南北两头，y0 柜底、y1 柜顶
  const relOf = (cab) => {
    const p = cab.g.position;
    return { x0: p.x - cab.d / 2 - GX, x1: p.x + cab.d / 2 + 0.02 - GX, z0: p.z - cab.w / 2 - CHL_Z, z1: p.z + cab.w / 2 - CHL_Z, y0: p.y, y1: p.y + cab.h + 0.02, cx: p.x - GX, cz: p.z - CHL_Z };
  };
  const RC = relOf(K1.cc), RP = relOf(K1.pc); // 控制柜（南）、配电柜（北）
  const STEEL = mat("#8f979c", { rough: 0.45, metal: 0.5 });
  const FX = 0.7, FY = Math.min(RC.y0, RP.y0) - 0.004; // 支架立柱在机座东沿上（新旧机组都碰不到），托臂顶面贴着柜底
  // 支架：3 根立柱 + 3 根托臂 + 前后两根横梁。坐标是相对机组中心的，⑥ 一排里每台换的主机也各画一副
  function frame(parent, ox = 0, oz = 0) {
    const g = new THREE.Group();
    g.position.set(ox, 0, oz);
    parent.add(g);
    const zs = [RP.z0 - 0.035, (RP.z1 + RC.z0) / 2, RC.z1 + 0.035], xb = Math.min(RC.x0, RP.x0);
    for (const z of zs) {
      block(g, [FX - 0.02, BASE_Y, z - 0.02], [FX + 0.02, FY, z + 0.02], STEEL);
      block(g, [xb, FY - 0.03, z - 0.018], [FX + 0.02, FY, z + 0.018], STEEL);
    }
    for (const x of [xb, FX - 0.018]) block(g, [x, FY - 0.03, zs[0]], [x + 0.036, FY, zs[2]], STEEL);
    return g;
  }
  const FRAME = frame(G, GX, CHL_Z);
  const stopTex = (() => {
    const cv = document.createElement("canvas");
    (cv.width = 256), (cv.height = 128);
    const c = cv.getContext("2d");
    c.fillStyle = "#ffffff"; c.fillRect(0, 0, 256, 128);
    c.strokeStyle = "#c8302b"; c.lineWidth = 12; c.strokeRect(6, 6, 244, 116);
    c.fillStyle = "#c8302b"; c.font = 'bold 76px "PingFang SC","Microsoft YaHei",sans-serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("停用", 128, 68);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const STOP_M = new THREE.MeshBasicMaterial({ map: stopTex, toneMapped: false });
  // 「停用」牌：挂在两个柜子的门面上（门朝东，牌子朝东）；控制柜那块盖住门上的屏
  function stops(parent, ox = 0, oz = 0) {
    const g = new THREE.Group();
    g.position.set(ox, 0, oz);
    parent.add(g);
    for (const [R, u] of [[RC, 0.66], [RP, 0.62]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.11), STOP_M);
      m.rotation.y = Math.PI / 2;
      m.position.set(R.x1 + 0.012, R.y0 + (R.y1 - R.y0) * u, (R.z0 + R.z1) / 2);
      g.add(m);
    }
    return g;
  }
  const STOPS = stops(G, GX, CHL_Z);

  // ---------- 复制件：旧 1#（机身，运出用）、新机（缩小、换色、机顶带变频驱动箱）；⑥ 一排 ----------
  // 主机模型是陆续加载的：网格数变了就重新复制
  const bodyOf = (i) => CHLS[i].g, cabsOf = (i) => [CHL_CABS[i].cc.g, CHL_CABS[i].pc.g];
  const parts = (i) => [bodyOf(i), ...cabsOf(i)];
  const meshCount = (o) => { let n = 0; o.traverse((x) => x.isMesh && n++); return n; };
  // 新机机顶的变频驱动箱（机组自带）：缩小前相对机组底面中心的范围
  const VB = { x0: -0.55, x1: -0.15, y0: 1.12, y1: 1.72, z0: -0.75, z1: -0.1 };
  // srcs：要复制哪几块（机身 / 两个柜子）；color 不为空就是新机（机身换色、机顶加变频驱动箱）
  function unit(i, srcs, color = null, scale = 1) {
    const g = new THREE.Group(), O2 = new V3(CHLS[i].gx, BASE_Y, CHL_Z), wp = new V3(), wq = new THREE.Quaternion();
    for (const src of srcs) {
      src.updateMatrixWorld(true);
      const c = cloneTinted(src, src === bodyOf(i) ? color : null, 0);
      if (!c) continue;
      c.position.copy(src.getWorldPosition(wp).sub(O2));
      c.quaternion.copy(src.getWorldQuaternion(wq));
      c.visible = true;
      g.add(c);
    }
    if (color) {
      const vfd = new THREE.Group();
      g.add(vfd);
      block(vfd, [VB.x0, VB.y0, VB.z0], [VB.x1, VB.y1, VB.z1], mat(NEW_WHITE, { rough: 0.45, metal: 0.1 }));
      block(vfd, [VB.x0 + 0.06, VB.y0 + 0.3, VB.z1], [VB.x1 - 0.06, VB.y0 + 0.52, VB.z1 + 0.005], mat("#1e3a5f", { rough: 0.3 })); // 屏（朝前）
      block(vfd, [VB.x0 + 0.05, VB.y0 + 0.06, VB.z1], [VB.x1 - 0.05, VB.y0 + 0.22, VB.z1 + 0.005], mat("#c9d1d9", { rough: 0.6 })); // 百叶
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
    S.old = unit(0, [bodyOf(0)]);
    S.neu = unit(0, [bodyOf(0)], NEW_COLOR, SMALL);
    G.add(S.old, S.neu);
    for (const r of RS) {
      if (r.neu) r.g.remove(r.neu, r.old, r.keep);
      r.neu = unit(0, [bodyOf(0)], NEW_COLOR, SMALL); // 换的：新机
      r.keep = unit(0, cabsOf(0)); // 换的：留下来的两个柜子
      r.old = unit(1, parts(1)); // 不换的：原样
      r.g.add(r.neu, r.old, r.keep);
    }
  }
  anim("o", [M], (u) => (S.uo = u), 3.0);
  anim("n", [M], (u) => (S.un = u), 3.0);
  anim("c", [M], (u) => (S.uc = u), 1.0);

  // ---------- 接电（11-11 两种装法）：新机机顶变频驱动箱 → 原有的两个柜子（方式一）/ 新配电控制柜（方式二）；电源进线 ----------
  const DARK = "#2b2f33", THIN = "#4a4f55", DIMC = "#c9cdd1";
  const wv = (p) => [GX + p[0] * SMALL, BASE_Y + p[1] * SMALL, CHL_Z + p[2] * SMALL]; // 新机身上的点（缩小前的相对坐标）→ 世界坐标
  const YR = BASE_Y + (VB.y0 + 0.45) * SMALL; // 线从变频驱动箱侧面出来的高度
  const pcTop = [GX + RP.cx, RP.y1, CHL_Z + RP.cz], ccTop = [GX + RC.cx, RC.y1, CHL_Z + RC.cz];
  // 方式一：电源线（粗）从变频驱动箱东面出来 → 往东、抬高一点 → 落进原有配电柜顶；控制线（细）从箱子南面出来 → 往南 → 往东 → 落进原有控制柜顶
  const eastX = wv([VB.x1, 0, 0])[0], southZ = wv([0, 0, VB.z1])[2], northZ = wv([0, 0, VB.z0])[2];
  const YO = Math.max(RP.y1, RC.y1) + 0.12;
  const pwOld = [[eastX, YR, pcTop[2]], [eastX + 0.18, YR, pcTop[2]], [eastX + 0.18, YO, pcTop[2]], [pcTop[0], YO, pcTop[2]], pcTop];
  const ctOld = [[eastX - 0.08, YR, southZ], [eastX - 0.08, YR, ccTop[2]], [eastX - 0.08, YO - 0.06, ccTop[2]], [ccTop[0], YO - 0.06, ccTop[2]], ccTop];
  // 方式二：新配电控制柜（X.cabinet，落地，门朝前；不是飞奕产品，不贴飞奕标）。主机东边靠后墙，离两个原有柜子的开门范围远一点
  const NCX = GX + 1.5, NCZ = -2.72, NCW = 0.8, NCH = 1.8, NCD = 0.4;
  const NC = X.cabinet({ at: [NCX, 0, NCZ], w: NCW, h: NCH, d: NCD, plate: ["主机", "配电控制柜"], logo: false, name: "主机配电控制柜（新加）", near: true, fly: true, rails: [1.2, 0.7], parent: G });
  door("a10nc", NC);
  NC.g.visible = false;
  {
    const I = NC.inside, DK = mat("#3d4247", { rough: 0.5 }), LT = mat("#d9dcde", { rough: 0.5 });
    block(I, [-0.3, 1.38, 0.012], [-0.16, 1.66, 0.11], DK); // 进线总开关
    block(I, [-0.275, 1.47, 0.11], [-0.185, 1.57, 0.12], LT);
    block(I, [-0.05, 1.12, 0.012], [0.09, 1.38, 0.12], DK); // 出线开关 / 接触器（去新机）
    block(I, [-0.025, 1.2, 0.12], [0.065, 1.3, 0.13], LT);
    block(I, [0.16, 1.14, 0.012], [0.32, 1.34, 0.07], mat("#eceeef", { rough: 0.5 })); // 控制器（接新机的控制线）
    block(I, [0.18, 1.2, 0.07], [0.3, 1.29, 0.075], mat("#1e3a5f", { rough: 0.3 }));
    for (const x of [-0.25, -0.2, -0.15, -0.1, -0.05, 0, 0.05]) block(I, [x - 0.018, 0.67, 0.012], [x + 0.018, 0.75, 0.06], LT); // 端子排
    pipe(I, [[-0.23, 1.38, 0.05], [-0.23, 1.05, 0.05], [0.02, 1.05, 0.05], [0.02, 1.12, 0.05]], 0.006, "#c9824a");
  }
  // 新机 → 新柜：从变频驱动箱北面出来 → 往北 → 往东 → 进新柜西侧板（两根并排，电源在上）
  const ncWest = NCX - NCW / 2;
  const ZI = NCZ - NCD / 2 + 0.03; // 新柜安装板正面的 z（世界坐标）；进柜的两根线离安装板 6 cm、10 cm
  const pwNew = [[eastX - 0.1, YR + 0.05, northZ], [eastX - 0.1, YR + 0.05, ZI + 0.06], [ncWest, YR + 0.05, ZI + 0.06]];
  const ctNew = [[eastX - 0.16, YR - 0.02, northZ], [eastX - 0.16, YR - 0.02, ZI + 0.1], [ncWest, YR - 0.02, ZI + 0.1]];
  const ncIn = [pipe(NC.inside, [[-NCW / 2, YR + 0.05, 0.06], [0.02, YR + 0.05, 0.06], [0.02, 1.38, 0.06]], 0.008, DARK), pipe(NC.inside, [[-NCW / 2, YR - 0.02, 0.1], [0.24, YR - 0.02, 0.1], [0.24, 1.34, 0.1]], 0.004, THIN)];
  // 电源进线（客户原有）：从 1# 主机西边后墙前的「冷机配电柜」（main.js，方案库里是虚化的）柜顶出来 → 沿后墙往东 → 往南 → 落进 1# 主机配电柜顶；
  //   方式二改接：沿后墙再往东 → 落进新柜顶，原来往南那一段不再用（变浅灰）
  const WALLZ = -2.96, FYY = 2.06, FXX = pcTop[0], SRCX = -11.92;
  const feedTrunk = [[SRCX, 2.0, WALLZ], [SRCX, FYY, WALLZ], [FXX, FYY, WALLZ]];
  const feedOld = [[FXX, FYY, WALLZ], [FXX, FYY, pcTop[2] - 0.15], [FXX, pcTop[1], pcTop[2] - 0.15]];
  const feedNew = [[FXX, FYY, WALLZ], [NCX - 0.23, FYY, WALLZ], [NCX - 0.23, FYY, NCZ - 0.12], [NCX - 0.23, NCH, NCZ - 0.12]];
  const line = (pts, r, color) => { const m = pipe(G, pts, r, color); m.visible = false; return m; };
  const W = {
    trunk: line(feedTrunk, 0.012, DARK), fOld: line(feedOld, 0.012, DARK), fDim: line(feedOld, 0.012, DIMC), fNew: line(feedNew, 0.012, DARK),
    pwOld: line(pwOld, 0.011, DARK), ctOld: line(ctOld, 0.006, THIN), pwNew: line(pwNew, 0.011, DARK), ctNew: line(ctNew, 0.006, THIN),
  };
  const ncFeedIn = pipe(NC.inside, [[-0.23, NCH - 0.02, 0.06], [-0.23, 1.66, 0.06]], 0.008, DARK);
  const curve = (pts) => {
    const c = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return c;
  };
  // 电缆里的光点：电从柜子跑到新机（⑤、试运行、接电那一步）
  const dotOld = pulse(G, curve([...feedTrunk, ...feedOld.slice(1), ...pwOld.slice().reverse()]), { color: "#ffd98a", r: 0.04 });
  const dotNew = pulse(G, curve([...feedTrunk, ...feedNew.slice(1), [NCX, YR + 0.05, NCZ], ...pwNew.slice().reverse()]), { color: "#ffd98a", r: 0.04 });
  // ② 方式二：新柜的预留位（竖着一圈绿色虚线，朝前）
  const SPOT = new THREE.Group();
  SPOT.visible = false;
  G.add(SPOT);
  {
    const MF = new THREE.MeshBasicMaterial({ color: "#35c46a", transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
    const zf = NCZ + NCD / 2 + 0.01;
    for (let i = 0; i < 12; i++) {
      const u = (i + 0.5) / 12;
      for (const [x, y, w, h] of [[NCX - NCW / 2 + u * NCW, NCH, 0.04, 0.016], [NCX - NCW / 2 + u * NCW, 0.02, 0.04, 0.016], [NCX - NCW / 2, u * NCH, 0.016, 0.09], [NCX + NCW / 2, u * NCH, 0.016, 0.09]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MF);
        m.position.set(x, y, zf);
        SPOT.add(m);
      }
    }
  }

  // ---------- 牌子 ----------
  const TOPY = 2.75;
  const tOld = T(loc1(B1, `<b>1# 主机</b> · 2009 年投用 · 定频 · 额定 700 kW`), [GX, TOPY, CHL_Z], "tag tag-main tag-lib tag-warn");
  const tKeep = T(loc1(B1, `<b>2# 主机</b> · 备用 · 不常开，不换`), [C2.gx, TOPY, CHL_Z]);
  const tShare = T(loc1(`${B1} · 1# 主机`, `主机约占空调用电 <b>50%</b> · 常年在开`), [GX, TOPY + 0.42, CHL_Z]);
  const tSurvey = T(loc(`${B1} · 1# 主机`, `<b>调研：近一年最大负荷约 420 kW</b>，只到额定 700 kW 的 60% → 超配<br>新机可选小一号（示意）`), [GX + 1.35, 1.9, CHL_Z + 0.6], TN);
  const tNew = T(loc1(B1, `<b>高效变频水机</b> · 额定 600 kW（小一号，示意）`), [GX, TOPY - 0.3, CHL_Z], "tag tag-main tag-lib tag-rule");
  const tRule = T(loc1(`${B1} · 1# 主机`, `<b>高效水机 × 1</b> · 常用主机对应一个（不用全换）`), [GX, TOPY + 0.12, CHL_Z], "tag tag-main tag-lib tag-rule");
  const tNot = T(loc1(B1, `高效水机不是飞奕产品 · 按项目选型采购`), [GX + 1.9, 0.55, CHL_Z + 1.5]); // 机组右前方地面上
  const tWide = T(`${B1} · 1# 主机｜15 年以上、定频、常年在开`, [GX, TOPY + 0.6, CHL_Z], "tag tag-main tag-lib tag-warn"); // ③ 第 1 步全局
  const vTop = wv([(VB.x0 + VB.x1) / 2, VB.y1, (VB.z0 + VB.z1) / 2]);
  const tVfd = T(`变频驱动（机组自带）`, [vTop[0], vTop[1] + 0.22, vTop[2]]);
  const tCut = T(loc1(`${B1} · 1# 主机`, `停机断电 · 回收冷媒 · 放水拆管（红圈）`), [GX, TOPY, CHL_Z], "tag tag-main tag-lib tag-warn");
  const tSpool = T(loc1(`${B1} · 1# 主机接管处`, `新机接口位置变了 → 加短管接到原管子上`), [GX - 1.0, 1.3, CHL_Z + 1.25]);
  const tRun = T(`调试、试运行正常`, [GX, TOPY - 0.3, CHL_Z]);
  const tOut = T(`经运输通道运出（示意）`, [GX - MOVE, 2.2, CHL_Z]);
  const cabAt = [GX + RP.x1 + 0.55, Math.max(RP.y1, RC.y1) + 0.45, CHL_Z + (RP.z0 + RC.z1) / 2]; // 两个原有柜子的东上方
  const tCabs = T("", cabAt);
  const tFrame = T(`控制柜、配电柜从机组上拆下 · 用支架<b>留在原位</b>`, [GX + FX + 0.5, 0.55, CHL_Z + RC.z1 + 0.3]);
  const tNC = X.tag(NC.g, loc(`${B1} · 1# 主机东边（新加）`, `<b>主机配电控制柜</b> · 不是飞奕产品 · 不贴飞奕标 · 按项目配`), [0, NCH + 0.32, 0.1], TN);
  const tSpot = T(loc(`${B1} · 1# 主机东边靠后墙`, `<b>预留</b>：新的配电控制柜放这里`), [NCX, NCH + 0.35, NCZ], TN);
  // ④ 总览：1# 主机机座、接电的柜子（方式一原有的控制柜 + 配电柜，方式二新柜的预留位）浅蓝占位 + 编号牌
  const OV_M = new THREE.MeshBasicMaterial({ color: "#8fd0ff", transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
  const ovBase = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 3.25), OV_M); ovBase.position.set(GX, BASE_Y + 0.02, CHL_Z - 0.12); ovBase.visible = false; G.add(ovBase);
  const tOv1 = T("", [GX - 0.6, TOPY + 0.35, CHL_Z], TN), tOv2 = T("", [cabAt[0] + 0.3, cabAt[1] + 0.2, cabAt[2]], TN);
  const tFeed = T("", [FXX + 0.5, FYY + 0.32, WALLZ + 0.1]);
  // ⑤ 功率柱：主机东侧前方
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
  const NC_M = mat("#d3d6d8", { rough: 0.5, metal: 0.1 });
  const RS = Array.from({ length: ROW_MAX }, (_, k) => {
    const g = new THREE.Group();
    ROW.add(g);
    block(g, [-0.76, 0, -1.71], [0.76, 0.152, 1.46], MAT.conc); // 机座（比原来的大一点点，免得和虚化的原机座面重合）
    const tag = T("", [0, TOPY + (k % 2) * 0.36, 0], "tag tag-main tag-lib", g);
    const fr = frame(g), st = stops(g);
    // 方式二：每台换的主机前面放一个新配电控制柜（一排主机挨得近，东边放不下，画在机座前面；只是个示意的柜子，不开门）
    const nc = new THREE.Group();
    g.add(nc);
    block(nc, [-0.3, 0, 1.62], [0.3, 1.5, 1.95], NC_M);
    block(nc, [-0.27, 0.05, 1.95], [0.27, 1.45, 1.965], mat("#e1e4e6", { rough: 0.5 }));
    block(nc, [-0.2, 1.1, 1.965], [0.05, 1.3, 1.97], mat("#f4f6f7", { rough: 0.6 }));
    block(nc, [0.2, 0.7, 1.965], [0.22, 0.85, 1.985], mat("#5a6066", { rough: 0.4 }));
    return { g, k, x: rowX(2)[k] ?? CHL_X[1], s: k < 2 ? 1 : 0, tag, neu: null, old: null, keep: null, fr, st, nc };
  });
  const qty = () => {
    const n = Math.max(1, Math.min(ROW_MAX, Math.round(LIB.qty?.all ?? 2)));
    return { n, d: Math.max(0, Math.min(n, Math.round(LIB.qty?.duty ?? 1))), total: Math.round(LIB.qty?.all ?? 2) };
  };
  const tMore = T("", [-10.8, 3.5, CHL_Z], "tag tag-main tag-lib tag-warn", ROW);

  // ---------- 镜头 ----------
  const c1Box = () => union(chlBox(0), box3([GX - 0.85, 0, CHL_Z - 1.7], [GX + 0.85, 2.5, CHL_Z + 1.6]));
  const cabsBox = () => box3([GX + Math.min(RC.x0, RP.x0) - 0.1, FY - 0.15, CHL_Z + RP.z0 - 0.1], [GX + FX + 0.1, Math.max(RC.y1, RP.y1) + 0.1, CHL_Z + RC.z1 + 0.1]);
  const ncBox = (up = 0.1) => box3([NCX - NCW / 2 - 0.05, 0, NCZ - NCD / 2], [NCX + NCW / 2 + 0.05, NCH + up, NCZ + NCD / 2 + 0.05]);
  // 11-18：B1 里的镜头仰角都压到 0.16（原来 0.3～0.45，镜头高过 1F 楼板、隔着半透明楼板看）
  VIEW.b10both = () => ({ box: union(chlBox(0), chlBox(1), box3([C2.gx - 0.9, 0, CHL_Z - 1.7], [GX + 1.5, 3.0, CHL_Z + 1.6])), dir: LOW(0.3) });
  VIEW.b10p = () => ({ box: union(c1Box(), box3([GX - 0.9, 0.3, CHL_Z], [GX + 0.9, 1.2, C1.p.evapIn[2] + 0.3])), dir: LOW(0.55) });
  VIEW.b10move = () => ({ box: box3([GX - MOVE - 0.9, 0, CHL_Z - 1.7], [GX + 0.9, 2.9, CHL_Z + 1.6]), dir: LOW(0.22) });
  VIEW.b10new = () => ({ box: union(c1Box(), ptBox([GX, TOPY, CHL_Z], 0.3)), dir: LOW(0.6), pad: 1.08 });
  VIEW.b10survey = () => ({ box: union(c1Box(), ptBox([GX + 1.35, 1.9, CHL_Z + 0.6], 0.6)), dir: LOW(0.4) });
  VIEW.b10fx = () => ({ box: union(c1Box(), ptBox([GX + 1.7, 1.4, CHL_Z + 1.0], 0.3)), dir: LOW(0.35), pad: 1.0 });
  VIEW.b10wide = () => ({ box: union(chlBox(0), chlBox(1), box3([C2.gx - 0.9, 0, CHL_Z - 1.7], [GX + 1.9, 3.5, CHL_Z + 1.6])), dir: S_DIR }); // ③ 全局：两台主机一屏，从南边看剖面
  VIEW.b10inst0 = () => ({ box: union(chlBox(0), chlBox(1), box3([C2.gx - 0.9, 0, CHL_Z - 1.7], [GX + 2.4, 3.4, CHL_Z + 1.6])), dir: S_DIR, pad: 1.06 });
  VIEW.b10row = () => {
    const xs = rowX(qty().n);
    return { box: box3([Math.min(...xs) - 1.2, 0, CHL_Z - 1.75], [Math.max(...xs) + 1.2, 3.2, CHL_Z + (isNew() ? 2.1 : 1.5)]), dir: [0.3, 0.5, 1] };
  };
  // 接电相关：两个原有柜子（门朝东：从东、偏南、略高处看，连机顶的变频驱动箱和牌子一起）、新柜
  VIEW.b10cabs = () => ({ box: union(cabsBox(), ptBox(vTop, 0.35), ptBox(cabAt, 0.25)), dir: [1, 0.25, 0.55] });
  VIEW.b10nc = () => ({ box: union(ncBox(0.5), cabsBox(), ptBox(vTop, 0.3)), dir: LOW(0.45) });
  VIEW.b10ncIn = () => ({ box: ncBox(0.1), dir: [0.3, 0.15, 1] });
  VIEW.b10feed = () => ({ box: union(ncBox(0.2), cabsBox(), ptBox([FXX, FYY + 0.3, WALLZ], 0.3)), dir: LOW(0.45) });

  const SWAP = ["d", "o", "n", "c"];
  // ④（11-18 照第 3 条）：第 1 步总览「要装 2 处」，之后每步开头「第 N 处｜」，最后「2 处都装好」调试（2# 备用不换并进最后一步说）
  //   方式一 ① 1# 主机（换机）② 1# 主机原有的控制柜、配电柜（接回）；方式二 ① 1# 主机东边新放的配电控制柜 ② 1# 主机（换机，原有柜子停用也算这一处）
  const siteStep = (n, st) => ({ ...st, text: `第 ${n} 处｜${st.text}`, at: "B1 机房" }); // 全角竖线：plan-library.js 安装进度卡的正则只认全角
  const swapSteps = (dText, n) => [
    siteStep(n, { text: dText, show: ["d"], cam: "b10p", doors: [], phase: "停机断电、拆管" }),
    siteStep(n, { text: "旧机组用搬运坦克车顶起，经运输通道运出机房（示意）", show: ["o"], cam: "b10move", doors: [], phase: "运出旧机组" }),
    siteStep(n, { text: "新的高效变频水机（小一号）运进来，落在原基础上，找平", show: ["n"], cam: "b10move", doors: [], phase: "运进新机组" }),
    siteStep(n, { text: "新机小了、接口位置变了：加 4 段短管接到原来的冷冻水、冷却水管上", show: ["c"], cam: "b10p", doors: [], phase: "加短管接管" }),
  ];
  const tailSteps = [
    { text: "2 处都装好：开阀、通电，厂家调试、试运行；2# 备用主机不常开，不换（常用主机对应一个，不用全换）", show: ["keep", "run"], cam: "b10both", at: "B1 机房", doors: [], phase: "调试、试运行" },
  ];
  const OV_STEP = (way) => ({ text: way === "new" ? "这一条要装 2 处：1# 主机东边新放一个配电控制柜，1# 主机换成小一号的高效变频水机；一步步看" : "这一条要装 2 处：1# 主机换成小一号的高效变频水机，电源线、控制线接回原有的柜子；一步步看",
    show: ["a10ov"], cam: "b10inst0", doors: [], phase: "先看全局：要装 2 处" });
  const D_TEXT = "1# 主机：停机、断电，回收冷媒，关进出水阀门、放水，拆下 4 根接管和电缆；机组上的控制柜、配电柜拆下来，用支架留在原位";
  const plan = {
    v2: true,
    std: true, // 打开 lib-a.js 里照小投资第 1～4 条做的那几样（牌子写位置、说明不被进度卡挡；这一条没有飞奕产品，② 不闪、不卡装）
    ovKey: "a10ov", // ④ 总览那一步的步骤键（lib-a.js 的 ovNow）
    ovCabBlink: false,
    wide: "b10wide", // ③ 演示的全局段
    mode: M,
    item: "主机",
    roles: {},
    stages: {
      1: { say: "1# 主机用了 15 年以上，定频，常年在开；主机约占空调用电 50%。2# 是备用，不常开。", keys: [], doors: [], cam: "b10both", quiet: true },
      2: { keys: [], doors: [], cam: "b10survey", quiet: true },
      3: { keys: [...SWAP, "w"], doors: [], cam: "b10both", quiet: true },
      4: { say: "跟着「下一步」一步步换。", quiet: true },
      5: { say: FX_TABLE[10].why[0], keys: [], doors: [], cam: "b10fx", fx: true, quiet: true }, // ③ 分步演示的每一步镜头在 a10-fx.js
      6: { keys: [], doors: [], cam: "b10row", row: true, quiet: true },
    },
    // 两种装法（plan-library.js 的 ways）：按接电分。新柜的门不写在 doors 里：镜头到新柜里面那一站时本条 tick 里开门
    ways: [
      {
        key: "old",
        name: "接回原有柜子",
        stages: {
          2: { say: "换之前先调研：最大负荷只到 1# 额定的 60%，原来超配了，新机可以选小一号；1# 主机原有的控制柜、配电柜还能用。", keys: ["oPre"],
            tour: [{ label: "调研：超配", cam: "b10survey", hold: 3.6 }, { label: "原有的控制柜、配电柜", cam: "b10cabs" }] },
          3: { say: "只换常用的 1#，换成小一号的高效变频水机，电源线、控制线接回 1# 主机原有的配电柜、控制柜；2# 备用不换（高效水机不是飞奕产品，按项目选型）。",
            tour: [{ label: "两台主机", cam: "b10both", hold: 3.6 }, { label: "新的 1#", cam: "b10new", hold: 3.2 }, { label: "接回原有的柜子", cam: "b10cabs" }] },
          4: { say: "跟着「下一步」：拆旧机、运出，新机运进就位，接管，电源线、控制线接回原有的柜子，调试。" },
          6: { say: "填主机总台数、其中常用的台数：常用的换新机（浅蓝、小一号），接回各自原有的柜子；备用的不换（灰色）。" },
        },
        steps: [
          OV_STEP("old"),
          ...swapSteps(D_TEXT, 1),
          siteStep(2, { text: "接电：新机的电源线接回 1# 主机原有的配电柜，控制线接回原有的控制柜，不另加柜子", show: ["w"], cam: "b10cabs", doors: [], phase: "接回原有的柜子" }),
          ...tailSteps,
        ],
      },
      {
        key: "new",
        name: "新加配电控制柜",
        stages: {
          2: { say: "换之前先调研：最大负荷只到 1# 额定的 60%，原来超配了，新机可以选小一号；主机东边靠后墙有空地，可以放一个新的配电控制柜。", keys: ["nSpot"],
            tour: [{ label: "调研：超配", cam: "b10survey", hold: 3.6 }, { label: "新配电控制柜的预留位", cam: "b10nc" }] },
          3: { say: "只换常用的 1#，换成小一号的高效变频水机；旁边新放一个配电控制柜（不是飞奕产品，不贴飞奕标，按项目配），新机接新柜，原有的控制柜、配电柜停用；2# 备用不换。", keys: ["nb", ...SWAP, "nfeed", "w", "s"],
            tour: [{ label: "两台主机", cam: "b10both", hold: 3.6 }, { label: "新的 1#", cam: "b10new", hold: 3.2 }, { label: "新配电控制柜", cam: "b10nc", hold: 3.4 }, { label: "新柜里面", cam: "b10ncIn", hold: 3.2 }, { label: "原有的柜子 · 停用", cam: "b10cabs" }] },
          4: { say: "跟着「下一步」：先放新配电控制柜，拆旧机、运出，新机运进就位，接管，电源进线改接到新柜、新机接新柜，原有的柜子停用，调试。" },
          6: { say: "填主机总台数、其中常用的台数：常用的换新机（浅蓝、小一号），各配一个新的配电控制柜，原有的柜子停用；备用的不换（灰色）。" },
        },
        steps: [
          OV_STEP("new"),
          siteStep(1, { text: "1# 主机东边靠后墙，先放一个新的主机配电控制柜（不是飞奕产品，不贴飞奕标，按项目配）", show: ["nb"], cam: "b10nc", doors: [], phase: "放新配电控制柜" }),
          ...swapSteps(D_TEXT, 2),
          siteStep(1, { text: "接电：原来进 1# 主机配电柜的那路电源进线改接到新配电控制柜；新机的电源线、控制线接到新柜", show: ["nfeed", "w"], cam: "b10feed", doors: [], phase: "电源改接、新机接新柜" }),
          siteStep(2, { text: "原有的 1# 主机控制柜、配电柜停用：门上挂「停用」牌，原来那段进线不再用", show: ["s"], cam: "b10cabs", doors: [], phase: "原有柜子停用" }),
          ...tailSteps,
        ],
      },
    ],
    fx: fx10({ text: "新的 1# 是变频机组，又按实际负荷选了小一号：主机功率 168 → 118 kW，降约 30%（示意）" }), // ③ 分步演示（a10-fx.js）
    calc: [
      { key: "all", label: "主机总台数", def: 2, min: 1, max: 20, cam: "b10row" },
      { key: "duty", label: "其中常用主机", def: 1, min: 0, max: 20, cam: "b10row" },
    ],
    // 清单只有高效水机（原文只列这一样）；「装在哪」按装法写。方式二的新配电控制柜不是飞奕产品，不进清单
    bom: (v, way) => [["高效水机", Math.min(v.duty, v.all), `常用主机对应一个（不用全换）；先调研是否超配，一般可选小一号；${way === "new" ? "放回原位，电源线、控制线接新加的配电控制柜（配电控制柜不是飞奕产品，按项目配）" : "放回原位，电源线、控制线接回主机原有的配电柜、控制柜"}`]],
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的东西收掉） ----------
  let hid = false, frames = 0, TT = 0;
  ctx.newBox?.("nb", NC.g, () => true, 700); // ④ 方式二放新柜那一步：落位后浅蓝闪两下（照第 1、3 条）
  ctx.ovSpot?.(SPOT); // ④ 总览（方式二）：新柜预留位换浅蓝、一亮一暗
  ctx.ovSpot?.(ovBase, { xray: true });
  item?.("a10ov", [M]);
  const guide = createGuide(ctx).arrow(() => playing10() && !LIB.fxWide && inStep10(S10.kw), () => tKw, () => bar, { glow: false, dim: false });
  const camNow = () => {
    if (LIB.stage === 5) { const c = camAt(LIB, M); if (c) return c; }
    if (LIB.stage === 4) return plan.steps?.[window.__lib?.S?.step ?? -1]?.cam ?? null;
    const st = plan.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };
  function tick(dt, mode) {
    const on = LIB.open && mode === M;
    TT += dt;
    frames = on ? frames + 1 : 0;
    if (on && frames >= 3 && (frames < 10 || frames % 30 === 0)) build(); // 模型陆续加载：前几帧和之后每隔一会儿看一次
    const live = on && !!S.old;
    const st = LIB.stage, row = live && st === 6, fx = live && LIB.fx, t = LIB.fxT, s4 = st === 4;
    const neu = isNew(), cam = live ? camNow() : null;
    const hO = has("o"), hN = has("n"), hC = has("c"), hD = has("d"), hW = has("w");
    // 原来的两台主机：⑥ 全藏（换成一排）；其余几块里 1# 机身从「运出」那一步起藏（换成复制件），它的控制柜、配电柜一直留在原位
    if (live || hid) {
      const vBody = !live || (!row && !hO), vAll = !live || !row;
      if (bodyOf(0).visible !== vBody) bodyOf(0).visible = vBody;
      for (const o of [...cabsOf(0), ...parts(1)]) if (o.visible !== vAll) o.visible = vAll;
      for (const c of CHLS) if (c.plinth && c.plinth.visible === row) c.plinth.visible = !row;
      hid = live;
    }
    G.visible = live && !row;
    if (S.old) {
      // 旧机：顶起 → 往西运出
      const lo = LIFT * ease(S.uo / 0.15), xo = MOVE * ease((S.uo - 0.15) / 0.85);
      S.old.visible = live && !row && hO && (S.uo < 0.999 || (s4 && LIB.anim.has("o")));
      S.old.position.set(GX - xo, BASE_Y + lo, CHL_Z);
      dOld.visible = S.old.visible;
      if (fx && fxOld()) (S.old.visible = true), S.old.position.set(GX, BASE_Y, CHL_Z), (dOld.visible = false); // ③ 演示前两步：1# 还是旧机（11-18）
      dOld.position.set(GX - xo, BASE_Y - 0.0, CHL_Z);
      // 新机：从西边运进来 → 落到基础上
      const xn = MOVE * (1 - ease(S.un / 0.85)), ln = LIFT * (1 - ease((S.un - 0.85) / 0.15));
      S.neu.visible = live && !row && hN && !(fx && fxOld());
      S.neu.position.set(GX - xn, BASE_Y + ln, CHL_Z);
      dNew.visible = S.neu.visible && S.un < 0.999 && s4;
      dNew.position.set(GX - xn, BASE_Y, CHL_Z);
    }
    // 接口：红 = 拆开，绿 = 接好（短管接上以后）
    const joined = hC && S.uc > 0.5;
    red.forEach((r) => (r.visible = live && s4 && hD && !joined));
    green.forEach((r) => (r.visible = live && s4 && joined));
    SPOOL.visible = live && !row && hC && S.un > 0.98;
    spoolRings.forEach((r) => (r.visible = live && s4 && joined));
    // ---------- 接电 ----------
    const inPlace = hN && S.un > 0.98, stopped = neu && has("s"), moved = neu && has("nfeed");
    FRAME.visible = hD; // 支架：拆旧机那一步起一直在
    STOPS.visible = stopped;
    W.trunk.visible = true;
    W.fOld.visible = !moved;
    W.fDim.visible = moved;
    W.fNew.visible = moved;
    W.pwOld.visible = W.ctOld.visible = !neu && hW && inPlace;
    W.pwNew.visible = W.ctNew.visible = neu && hW && inPlace;
    for (const m of ncIn) m.visible = neu && hW && inPlace;
    ncFeedIn.visible = moved;
    NC.g.visible = live && !row && neu && has("nb");
    hide(NC.tag, true); // 箱子自己的名字牌不用（本条有自己的牌）
    SPOT.visible = live && neu && has("nSpot") && !has("nb");
    if (on) {
      const wantN = cam === "b10ncIn";
      if (NC.open !== wantN) X.toggle(NC, wantN);
    }
    const loop = (TT % 3.4) / 2.8;
    const power = live && !row && hW && inPlace && (fx || (s4 && (has("run") || LIB.anim.has("w"))) || (st === 3 && tourI() > 0));
    dotOld(power && !neu && loop <= 1 ? loop : null);
    dotNew(power && neu && loop <= 1 ? loop : null);
    // 牌子
    hide(tOld, !(live && (st === 1 || (st === 2 && tourI() === 0) || (fx && fxOld() && !wide10()))));
    hide(tWide, !(wide10() && inStep10(S10.now)));
    const ov = live && s4 && LIB.anim.has("a10ov");
    ovBase.visible = ov;
    SPOT.visible = SPOT.visible || (ov && neu);
    hide(tOv1, !ov), hide(tOv2, !ov);
    if (ov) { setH(tOv1, loc1(B1, neu ? "<b>②</b> 1# 主机 → 小一号的高效变频水机" : "<b>①</b> 1# 主机 → 小一号的高效变频水机")); setH(tOv2, neu ? loc1(`${B1} · 1# 主机东边`, "<b>①</b> 新放配电控制柜") : loc1(`${B1} · 1# 主机东边`, "<b>②</b> 原有控制柜、配电柜：接回")); tOv2.position.set(...(neu ? [NCX, NCH + 0.55, NCZ] : [cabAt[0] + 0.3, cabAt[1] + 0.2, cabAt[2]])); }
    guide.tick(dt);
    hide(tShare, !(live && st === 1));
    hide(tKeep, !(live && !row && (st === 1 || (st === 2 && tourI() === 0) || (st === 3 && tourI() === 0) || (s4 && has("keep")))));
    hide(tSurvey, !(live && st === 2 && tourI() === 0));
    // 加短管那一步（镜头 b10p 拉近到接管处）：铭牌原来挂在机组顶上，正好在画面顶上的安装进度卡底下（首页嵌着时被压 88%，11-18 晚）——这时挪到机组东侧下半截、往右排
    { const low = cam === "b10p"; const at = low ? [GX + 0.95, 1.0, CHL_Z + 1.0] : [GX, TOPY - 0.3, CHL_Z];
      if (tNew.position.x !== at[0] || tNew.position.y !== at[1]) tNew.position.set(...at), tNew.center.set(low ? 0 : 0.5, 0.5); }
    hide(tNew, !(live && hN && S.un > 0.95 && ((st === 3 && tourI() < 2) || (s4 && !has("run") && !LIB.anim.has("w") && !LIB.anim.has("s")) || (fx && playing10() && !fxOld() && !wide10() && inStep10(S10.swap)))));
    hide(tRule, !(live && st === 3 && tourI() < 2));
    hide(tNot, !(live && st === 3 && tourI() === 0));
    hide(tVfd, !(live && hN && S.un > 0.95 && ((st === 3 && tourI() > 0 && cam !== "b10ncIn") || (s4 && (LIB.anim.has("n") || LIB.anim.has("w"))))));
    hide(tCut, !(live && s4 && LIB.anim.has("d")));
    hide(tFrame, !(live && s4 && LIB.anim.has("d")));
    hide(tSpool, !(live && s4 && LIB.anim.has("c")));
    hide(tRun, !(live && s4 && has("run")));
    hide(tOut, !(live && s4 && LIB.anim.has("o") && S.uo > 0.5));
    const atCabs = cam === "b10cabs";
    const cabShow = live && !row && atCabs && (st === 2 || st === 3 || s4);
    hide(tCabs, !cabShow);
    if (cabShow) {
      setH(tCabs, stopped ? `<b>原有的控制柜、配电柜 · 停用</b><br>门上挂「停用」牌` : st === 2 ? `<b>已有：1# 主机的控制柜、配电柜</b><br>新机的电源线、控制线可以接回这里` : `<b>接回原有的柜子</b><br>电源线 → 配电柜 · 控制线 → 控制柜`);
      tCabs.element.classList.toggle("tag-warn", stopped);
      tCabs.element.classList.toggle("tag-note", !stopped);
    }
    hide(tNC, !(NC.g.visible && ((s4 && LIB.anim.has("nb")) || (st === 3 && cam === "b10nc"))));
    hide(tSpot, !(SPOT.visible && cam === "b10nc"));
    const feedShow = live && !row && ((st === 2 && atCabs) || (s4 && LIB.anim.has("nfeed")));
    hide(tFeed, !feedShow);
    if (feedShow) setH(tFeed, moved ? `电源进线<b>改接到新柜</b>` : `已有：电源进线`);
    // ③ 功率柱（11-18 改成分步）：第 3 步 168 → 118 kW；全显示是降完的样子
    const u = fx ? (playing10() ? span(t, ...TL.kw) : 1) : 0, k = 1 - (50 / 168) * u, kw = Math.round(168 - 50 * u);
    bar.visible = fx && !wide10();
    bar.scale.y = 168 * BAR_K * k;
    bar.position.y = BASE_Y + (168 * BAR_K * k) / 2;
    bar.material.color.set(fx && u >= 1 ? "#22c55e" : "#9aa3ad");
    hide(tKw, !(fx && !wide10()));
    if (fx) {
      tKw.position.y = BASE_Y + 168 * BAR_K * k + 0.2;
      setH(tKw, `${B1} · 1# 主机｜功率 ${u > 0 ? '<s class="a3old">168</s> → ' : ""}<b>${kw} kW</b>${u >= 1 ? " · 降约 30%（示意）" : ""}`);
      tKw.element.classList.toggle("tag-cmd", u > 0);
      tKw.element.classList.toggle("tag-a3moving", playing10() && u > 0 && u < 1);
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
      const swap = r.k < d;
      if (r.neu) {
        r.neu.visible = r.keep.visible = swap;
        r.old.visible = !swap;
        for (const o of [r.neu, r.old, r.keep]) o.position.set(0, BASE_Y, 0);
        setH(r.tag, swap ? `<b>${r.k + 1}#</b> 常用 · 换新机` : `<b>${r.k + 1}#</b> 备用 · 不换`);
        r.tag.element.classList.toggle("tag-rule", swap);
      }
      r.fr.visible = swap;
      r.st.visible = swap && neu;
      r.nc.visible = swap && neu;
      hide(r.tag, !(onSlot && r.s > 0.9));
    });
    const more = row && total > ROW_MAX;
    hide(tMore, !more);
    setH(tMore, more ? `另有 <b>${total - ROW_MAX}</b> 台（画面画 ${ROW_MAX} 台，清单照填的数）` : "");
  }
  // 保留区域：两台主机（含机座、控制柜、配电柜）；方式二的新柜在不归楼的组里，不用列
  return { plan, tick, region: ["chillers"] };
}
