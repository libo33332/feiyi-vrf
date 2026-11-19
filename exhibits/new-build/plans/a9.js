// 方案库 · 水冷机组 · 大投资 · 序号 9「更换老旧的YE3以下能效水泵」（原文 20%*30%：高效水泵 常用水泵对应一个）。A 楼，方案号 13。原文第 69-72 行。
// 2026-11-09 01-1 窗口照 plans/a1.js 写成「画面为主」（v2）。高效水泵不是飞奕产品：底部产品卡片是空的，画面里演示「旧泵拆走 → 新泵吊装就位 → 接管通电」。
// A 楼 B1 有 6 台水泵：冷冻泵 1#、2#、冷却泵 1#、2# 常用，两组 3# 备用（main.js 的 PUMP_ON）。原文「常用水泵对应一个」：只换 4 台常用泵，备用泵不常开，不换。
// 新泵用原来的水泵造型复制、换成浅色（和原来运行中的蓝色、备用的灰色分开），头上一块「高效水泵 · 电机 YE4（示意）」。
// 施工顺序（以冷冻泵 1# 为例）：关进出口阀门、断电、拆法兰和电机线（红圈）→ 顶板吊梁上的手拉葫芦把旧泵吊起、移出 → 新泵吊进来落在原基础上 →
//   接法兰、接电机线（绿圈）→ 其余 3 台同样 → 开阀通电试运行。手拉葫芦、吊梁是施工工具，不是产品。
// 数字：常用泵功率照 main.js 的示意（冷冻泵 4 kW、冷却泵 5.5 kW，合计 19 kW），换高效泵后各降约 20%（原文「自己省 20%」）；电机能效等级 YE4 是示意，按项目选型。
// 2026-11-11 用户定「按接电分两种」装法（plan.ways，plan-library.js 切换，当前装法在 LIB.way）。本条没有飞奕产品，所以两种都不配开关电源、不贴飞奕标：
//   方式一 old「接回原有柜子」：新泵放在原来的基础上，原来那根电机线接到新泵电机上，另一头照旧在客户原有的柜子里——
//     冷冻泵 1#、2# 在配电室 4# 柜里原有的两台变频器上（和第 3、4 条一个说法），冷却泵 1#、2# 在 5# 柜原有的启动回路上（工频直接启动，plans/a7-cab5.js 那台能开门的 5# 柜，和第 7 条共用）。
//   方式二 new「新加配电箱」：两组水泵中间的空地上先立一个新的水泵配电控制箱（NB，不是飞奕产品，清单不列，说明里写「按项目配」）→ 从配电室引一路电源到新箱 →
//     新泵的电机线接新箱 → 原有柜子里那一路停用（4# 柜的变频器、5# 柜的接触器上挂「停用」牌，原来那根电机线变浅灰）。
//   电机线怎么走（本条才画，算客户原有）：水泵前面一条地面电缆槽 → 往西穿过配电室隔墙 → 沿西墙往北 → 贴墙上到柜顶上方的桥架 → 从柜顶进 4#、5# 柜。只画 4 台常用泵的线，备用泵的线不画。
//   步骤键：d / o / n / c（拆、吊走、吊进、接法兰，原来就有）；w 接电机线（方式一接回原来那根，方式二接到新箱）；s 原有回路停用（方式二）；nb 新箱；nfeed 新箱的电源；
//     ② oPre 原有的线和柜子 / nSpot 新箱的预留位。
//   ⑥ 一排水泵照真实的位置排（冷冻泵 3 台、空一格、冷却泵 3 台，再往西 2 台，最多画 8 台）：空的那一格就是方式二放新箱的地方。
import { THREE } from "../kit/exhibit-kit.js";
import { block, pipe, mat, M as MAT } from "../kit/equipment.js";
import { cloneTinted, placeLike, hoist, ring, ease } from "./a9-swap.js";
import { mountCab5, CAB5 } from "./a7-cab5.js";
import { span } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";
import { TL, S9, fx9, inSpan, camAt } from "./a9-fx.js";
import { loc, loc1, B1, PD } from "./loc-tag.js";
import { createGuide } from "../fx-guide.js";
// 2026-11-18 晚照小投资第 1～4 条的标准改（用户：「参考着这里的标准进行优化其他的小场景」）：这一条 products 空着（高效水泵不是飞奕产品），② 忽闪、卡导轨用不上不做；
//   牌子先写在哪（loc-tag.js）；镜头不隔楼板（B1 近景仰角 0.16、远景从南边看剖面）；③ 改成点着翻的 4 步（plans/a9-fx.js：旧泵 → 换一台 → 4 台一起 → 结果）；
//   ④ 第 1 步总览「要装 N 处」（每台常用泵的基础浅蓝一亮一暗，方式二再加新配电箱的预留位），之后「第 N 处｜」，最后「N 处都装好」试运行。

export const META = { mode: 13, name: "水冷机组 · 更换老旧的YE3以下能效水泵", products: [] };

export const NEW_PUMP = "#e9eef3"; // 新泵颜色（第 10 条的新主机另用一个颜色）
const ROW_MAX = 8;

export default function planA9(ctx) {
  const { X, LIB, world, anim, door, PUMPS, PUMP_ON, DUTY4, AX0, VIEW, cabBox, pulse, box, item } = ctx;
  const M = META.mode;
  const S_DIR = [0.22, 0.2, 1], LOW = [0.3, 0.16, 1]; // 远景从南边看剖面；B1 近景仰角 0.16（照第 3 条）
  const fxNow9 = () => LIB.open && LIB.stage === 5 && LIB.fx && LIB.plan?.mode === M;
  const playing9 = () => fxNow9() && LIB.fxT < TL.dur;
  const wide9 = () => playing9() && !!LIB.fxWide;
  const inStep9 = (i) => inSpan(LIB, M, [TL.at[i], TL.at[i + 1]]);
  // ③ 演示里这台泵还是旧的吗（第 1 步全是旧的；第 2 步冷冻泵 1# 换；第 3 步另外 3 台换）
  const fxOld = (j) => playing9() && LIB.fxT < (j === 0 ? TL.one[0] + 0.5 : TL.all[0] + 0.5);
  const isNew = () => LIB.way === "new"; // 方式二「新加配电箱」；否则方式一「接回原有柜子」
  const tourI = () => LIB.tourI ?? 0;
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const has = (k) => LIB.installed.has(k);
  const PZ = PUMPS[0].g.position.z;
  const DUTY = PUMPS.map((P, i) => i).filter((i) => PUMP_ON(i)); // 常用泵：冷冻 1#、2#、冷却 1#、2#
  const SPARE = PUMPS.map((P, i) => i).filter((i) => !PUMP_ON(i)); // 备用泵：两组 3#
  const KW = DUTY.map((i) => (PUMPS[i].name.startsWith("冷却") ? 5.5 : 4)); // main.js auxKw 的示意功率
  const LIFT = 0.07, OUT = 1.95, GRIP = 0.39; // 吊起高度、往前（+z）移出的距离、吊点（电机中间）离泵中心的距离
  const TOP = 0.71; // 吊点高度：电机顶上接线盒的顶面

  // ---------- 不归楼的组：复制出来的旧泵 / 新泵、吊梁、提示环、柱状图 ----------
  const G = new THREE.Group();
  G.userData.campusSkip = true;
  G.userData.lib = [M];
  world.add(G);
  const T = (html, at, cls = "tag tag-main tag-lib", parent = G) => X.tag(parent, html, at, cls);
  const hide = (t, off) => t && t.userData.hidden !== off && (t.userData.hidden = off);

  const SL = DUTY.map((pi, j) => {
    const P = PUMPS[pi], x = P.gx;
    const sl = { j, pi, P, x, uo: 0, un: 0, uc: 0, old: null, neu: null };
    anim(`o${j}`, [M], (u) => (sl.uo = u), 2.6);
    anim(`n${j}`, [M], (u) => (sl.un = u), 2.6);
    anim(`c${j}`, [M], (u) => (sl.uc = u), 0.8);
    sl.crane = hoist(G, { x, z0: PZ - 0.5, z1: PZ + OUT + 0.6 });
    sl.crane.g.visible = false;
    // 法兰：红 = 拆开（进、出水口都拆），绿 = 接好
    sl.red = [ring(G, P.outlet, "y", 0.14, "#e5484d"), ring(G, P.inlet, "z", 0.14, "#e5484d")];
    sl.green = [ring(G, P.outlet, "y", 0.14, "#22c55e"), ring(G, P.inlet, "z", 0.14, "#22c55e")];
    // 牌子
    const hy = 1.25 + (j % 2) * 0.36; // 相邻两台的牌子一高一低，不叠在一起
    sl.tOld = T(loc1(B1, `<b>${P.name.replace("水泵", "泵")}</b> · YE3 以下`), [x, hy, PZ + 0.45], "tag tag-main tag-lib tag-warn");
    sl.tNew = T(loc1(B1, `<b>高效水泵</b> · 电机 YE4（示意）`), [x, hy, PZ + 0.45], "tag tag-main tag-lib tag-rule");
    sl.tRun = T(`试运行 · 正常`, [x, hy, PZ + 0.45]);
    // ⑤ 柱状图：泵前面一根柱子，高度按运行功率，换泵后降约 20%
    sl.kw = KW[j];
    sl.bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1, 0.22), new THREE.MeshStandardMaterial({ color: "#9aa3ad", roughness: 0.6 }));
    sl.bar.position.set(x, 0, PZ + 0.99); // 柱子立在基础前沿和地面电缆槽之间
    G.add(sl.bar);
    sl.tKw = T("", [x, 1.25, PZ + 0.99]);
    return sl;
  });
  const SP = SPARE.map((pi) => ({ P: PUMPS[pi], t: T(`<b>${PUMPS[pi].name.replace(/（.*/, "").replace("水泵", "泵")}</b> 备用 · 不换`, [PUMPS[pi].gx, 1.0, PZ + 0.45]) }));
  const BAR_K = 0.15; // 每 kW 柱子高多少米
  const tTotal = T("", [-9.0, 2.45, PZ + 1.05]); // 11-18 从 1.85 抬高：③ 第 1 步和冷冻泵 1# 柱子上的「4 kW」叠在一起（0118-audit 量过）
  const tShare = T(loc(`${B1} · 冷冻泵、冷却泵`, `水泵约占空调用电 <b>30%</b> · 常用泵天天转`), [-9.0, 2.6, PZ + 0.9]);
  const tPre = T(loc(`${B1} · 水泵基础`, `<b>已有</b>：原水泵基础、进出水管道 · 新泵按实际流量、扬程选型，装回原位<br>顶板可设吊点，用手拉葫芦吊装`), [-9.0, 2.75, PZ + 0.9], "tag tag-main tag-lib tag-note");
  const tRule = T(loc(`${B1} · 冷冻泵 1#`, `<b>高效水泵 × 1</b> · 常用水泵对应一个`), [SL[0].x, 1.62, PZ + 0.45], "tag tag-main tag-lib tag-rule");
  const tNot = T(loc(B1, `高效水泵不是飞奕产品 · 按项目选型采购`), [-9.0, 2.6, PZ + 0.9]);
  const tCut = T(loc(`${B1} · 冷冻泵 1#`, `关阀、断电 · 拆进出水法兰和电机线`), [SL[0].x, 1.62, PZ + 0.45], "tag tag-main tag-lib tag-warn");
  // ③ 全局段的位置牌、④ 总览的编号牌
  const tWide = T(`${B1} · 4 台常用泵｜电机 YE3 以下，天天转`, [-9.0, 2.7, PZ + 0.9], "tag tag-main tag-lib tag-warn");
  const OV_M = new THREE.MeshBasicMaterial({ color: "#8fd0ff", transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
  const OV9 = SL.map((sl) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 1.8), OV_M); m.position.set(sl.x, 0.16, PZ); G.add(m); m.visible = false; return m; }); // 每台常用泵的基础上一块浅蓝占位
  const tOv = SL.map((sl, j) => T("", [sl.x, 1.55 + (j % 2) * 0.36, PZ + 0.45], "tag tag-main tag-lib tag-note"));

  // ---------- ⑥ 一排水泵：总台数 n、其中常用 d 台换新泵（浅色），其余备用（灰色，不换） ----------
  const ROW = new THREE.Group();
  ROW.userData.campusSkip = true;
  ROW.visible = false;
  world.add(ROW);
  const ROW_X = [...PUMPS.map((P) => P.gx), PUMPS[5].gx - 1.6, PUMPS[5].gx - 3.2]; // 照真实位置：冷冻泵 3 台、空一格、冷却泵 3 台，再往西 2 台
  const rowX = (k) => ROW_X[k];
  const RS = Array.from({ length: ROW_MAX }, (_, k) => {
    const g = new THREE.Group();
    ROW.add(g);
    block(g, [-0.42, 0, -0.87], [0.42, 0.125, 0.87], MAT.conc); // 基础（比原来的大一点点，免得和虚化的原基础面重合闪烁）
    const tag = T("", [0, 1.15 + (k % 3) * 0.3, 0.45], "tag tag-main tag-lib", g); // 三档高低错开（9 台挨着排时一高一低还会叠）
    return { g, k, s: k < 6 ? 1 : 0, neu: null, old: null, tag };
  });

  // =====================================================================================================
  // 接电（11-11 两种装法）：原有的电缆槽和电机线、4# / 5# 柜；方式二新加的水泵配电控制箱和它的电源
  // =====================================================================================================
  const G2 = new THREE.Group(); // 不归楼的组：⑥ 一排里也要显示的东西（电缆槽、电机线、新箱）
  G2.userData.campusSkip = true;
  G2.userData.lib = [M];
  G2.visible = false;
  world.add(G2);
  const OLDC = "#3a3f44", DIMC = "#c9cdd1", STEELC = mat("#9ea5aa", { rough: 0.45, metal: 0.4 });
  const TZ = PZ + 1.23, YC = 0.035, YC2 = 0.05; // 地面电缆槽的中心线 z、槽里电缆的高度（新接的线压在上面一层）
  const TXW = AX0 + 0.12, ZRISE = 1.9, YT = 2.39; // 配电室西墙边那一段的 x、贴墙上去的位置、柜顶上方桥架里电缆的高度
  const c5 = mountCab5(ctx, { modes: [M], show: () => LIB.stage !== 6, doorName: "a9c5", title: "冷却泵启动柜 · 工频直接启动", names: ["冷却泵 1#", "冷却泵 2#", "冷却泵 3#（备用）"] });
  // 电缆槽：水泵前面一条（东西向）→ 配电室西墙边一条（南北向）→ 贴墙上去 → 4#、5# 柜顶上方一条
  {
    const x0 = TXW - 0.11, x1 = TXW + 0.11, xe = PUMPS[0].gx + 0.5;
    block(G2, [x0, 0, TZ - 0.11], [xe, 0.012, TZ + 0.11], STEELC);
    for (const z of [TZ - 0.11, TZ + 0.102]) block(G2, [x0, 0, z], [xe, 0.028, z + 0.008], STEELC);
    block(G2, [x0, 0, ZRISE - 0.11], [x1, 0.012, TZ - 0.11], STEELC);
    for (const x of [x0, x1 - 0.008]) block(G2, [x, 0, ZRISE - 0.11], [x + 0.008, 0.028, TZ - 0.11], STEELC);
    block(G2, [AX0 + 0.002, 0, ZRISE - 0.11], [AX0 + 0.012, YT - 0.03, ZRISE + 0.11], STEELC); // 贴墙的一段
    for (const z of [ZRISE - 0.11, ZRISE + 0.102]) block(G2, [AX0 + 0.012, 0, z], [AX0 + 0.05, YT - 0.03, z + 0.008], STEELC);
    block(G2, [x0, YT - 0.03, CAB5.z - 0.48], [x1, YT - 0.018, ZRISE + 0.11], STEELC); // 柜顶上方的桥架
    for (const x of [x0, x1 - 0.008]) block(G2, [x, YT - 0.03, CAB5.z - 0.48], [x + 0.008, YT + 0.01, ZRISE + 0.11], STEELC);
  }
  // 每个泵位一根电机线（k：⑥ 一排里的第几个位置；平时只用 4 台常用泵那几个位置）。前 3 个位置是冷冻泵，接 4# 柜；后面的接 5# 柜
  const lane = (k) => -0.049 + k * 0.014; // 槽里一根挨一根
  const entry = (k) => (k < 3 ? { x: AX0 + 0.325 - 0.27, y: 2.2, z: 1.09 + 0.44 - 0.02 * k } : { x: AX0 + CAB5.dx - CAB5.d / 2 + 0.05, y: 2.18, z: CAB5.z - 0.423 - 0.012 * Math.min(k - 3, 2) }); // 从柜顶进柜的位置
  const NBX = (PUMPS[2].gx + PUMPS[3].gx) / 2, NBY = 0.5, NBZ = PZ + 0.25; // 新箱：两组水泵中间，落地支架，门朝前
  const nbx = (k) => NBX - 0.21 + k * 0.06; // 第 k 根线从新箱底下哪里出来
  const oldPts = (k) => {
    const o = lane(k), e = entry(k);
    return [[e.x, e.y, e.z], [e.x, YT, e.z], [TXW - o, YT, e.z], [TXW - o, YT, ZRISE], [TXW - o, YC, ZRISE], [TXW - o, YC, TZ + o], [ROW_X[k] + 0.24, YC, TZ + o]];
  };
  const newPts = (k) => [[nbx(k), NBY, NBZ], [nbx(k), YC2, NBZ], [nbx(k), YC2, TZ + lane(k)], [ROW_X[k] + 0.24, YC2, TZ + lane(k)]];
  const tailPts = (k) => {
    const x = ROW_X[k] + 0.24, z = PZ + 0.39; // 出电缆槽 → 上到基础 → 电机旁边 → 电机接线盒
    return [[x, YC, TZ + lane(k)], [x, YC, PZ + 0.9], [x, 0.17, PZ + 0.9], [x, 0.17, z], [x, 0.62, z], [x - 0.16, 0.62, z]];
  };
  const curve = (pts) => {
    const c = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return c;
  };
  const CB = Array.from({ length: ROW_MAX }, (_, k) => {
    const mk = (pts, color) => { const m = pipe(G2, pts, 0.006, color); m.visible = false; return m; };
    const c = { tail: mk(tailPts(k), OLDC), old: mk(oldPts(k), OLDC), dim: mk(oldPts(k), DIMC), neu: mk(newPts(k), OLDC) };
    c.dotOld = pulse(G2, curve([...oldPts(k), ...tailPts(k).slice(1)]), { color: "#ffd98a", r: 0.035 });
    c.dotNew = pulse(G2, curve([...newPts(k), ...tailPts(k).slice(1)]), { color: "#ffd98a", r: 0.035 });
    return c;
  });
  // 4# 柜里（客户原有）：冷冻泵 1#、2# 的电机线从柜顶下来，接到两台变频器底下（柜子局部坐标：x 往北、z 往东；1# 变频器在 x -0.2，2# 在 x 0.2）
  const IN4 = new THREE.Group();
  IN4.userData.lib = [M];
  IN4.visible = false;
  if (DUTY4) {
    DUTY4.g.add(IN4);
    [-0.2, 0.2].forEach((xv, k) => pipe(IN4, [[-0.44 + 0.02 * k, 2.2, -0.27], [-0.44 + 0.02 * k, 1.2 + 0.03 * k, -0.27], [xv, 1.2 + 0.03 * k, -0.27], [xv, 1.2 + 0.03 * k, 0.1], [xv, 1.29, 0.1]], 0.006, OLDC));
  }
  // 「停用」牌（方式二）：4# 柜两台变频器正面、5# 柜两只接触器正面各挂一块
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
  const stopPlate = (parent, at, w = 0.16) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), new THREE.MeshBasicMaterial({ map: stopTex, toneMapped: false }));
    m.position.set(...at);
    m.userData.lib = [M];
    m.visible = false;
    parent.add(m);
    return m;
  };
  const STOP = [DUTY4 ? stopPlate(DUTY4.g, [-0.2, 1.52, 0.135]) : null, DUTY4 ? stopPlate(DUTY4.g, [0.2, 1.52, 0.135]) : null, stopPlate(c5.cab.inside, [CAB5.slots[0], 1.42, 0.115], 0.12), stopPlate(c5.cab.inside, [CAB5.slots[1], 1.42, 0.115], 0.12)];
  // 方式二：新加的水泵配电控制箱（X.cabinet，落地支架，门朝前；不是飞奕产品，不贴飞奕标）。箱里：总开关 + 每台新泵一路（断路器 + 接触器，示意）
  const NB = X.cabinet({ at: [NBX, NBY, NBZ], w: 0.8, h: 1.0, d: 0.3, stand: NBY, plate: ["水泵", "配电控制箱"], logo: false, name: "水泵配电控制箱（新加）", near: true, fly: true, rails: [0.6, 0.3], parent: G2 });
  door("a9nb", NB);
  NB.g.visible = false;
  const NBU = Array.from({ length: ROW_MAX }, (_, k) => {
    const g = new THREE.Group(), x = -0.245 + k * 0.07, I = NB.inside;
    I.add(g);
    block(g, [x - 0.022, 0.57, 0.012], [x + 0.022, 0.66, 0.07], mat("#eceeef", { rough: 0.5 })); // 断路器
    block(g, [x - 0.014, 0.6, 0.07], [x + 0.014, 0.625, 0.08], mat("#2b2f33", { rough: 0.5 }));
    block(g, [x - 0.026, 0.26, 0.012], [x + 0.026, 0.37, 0.085], mat("#3d4247", { rough: 0.5 })); // 接触器
    block(g, [x - 0.018, 0.3, 0.085], [x + 0.018, 0.34, 0.09], mat("#d9dcde", { rough: 0.5 }));
    pipe(g, [[x, 0.57, 0.04], [x, 0.37, 0.04]], 0.004, OLDC);
    const out = pipe(g, [[x, 0.26, 0.04], [x, 0.1 + 0.012 * (k % 4), 0.04], [-0.21 + k * 0.06, 0.1 + 0.012 * (k % 4), 0.04], [-0.21 + k * 0.06, 0, 0.04]], 0.005, OLDC); // 出线：接触器下口 → 箱底
    g.visible = false;
    return { g, out };
  });
  {
    const I = NB.inside;
    block(I, [-0.335, 0.74, 0.012], [-0.265, 0.9, 0.085], mat("#3d4247", { rough: 0.5 })); // 总开关
    block(I, [-0.32, 0.79, 0.085], [-0.28, 0.85, 0.095], mat("#d9dcde", { rough: 0.5 }));
    pipe(I, [[-0.3, 0.74, 0.04], [-0.3, 0.7, 0.04], [0.3, 0.7, 0.04]], 0.005, "#c9824a"); // 母线
  }
  // 新箱的电源：5# 柜顶（进线侧，示意）→ 柜顶上方桥架 → 贴墙下来 → 地面电缆槽 → 新箱底 → 箱里总开关
  const FEED = new THREE.Group();
  FEED.visible = false;
  G2.add(FEED);
  const feedPts = [[AX0 + 0.25, 2.2, CAB5.z], [AX0 + 0.25, YT, CAB5.z], [TXW - 0.075, YT, CAB5.z], [TXW - 0.075, YT, ZRISE], [TXW - 0.075, YC, ZRISE], [TXW - 0.075, YC, TZ + 0.075], [NBX + 0.3, YC, TZ + 0.075], [NBX + 0.3, YC, NBZ], [NBX + 0.3, NBY, NBZ]];
  pipe(FEED, feedPts, 0.011, "#2b2f33");
  const feedIn = pipe(NB.inside, [[0.3, 0, 0.05], [0.3, 0.95, 0.05], [-0.3, 0.95, 0.05], [-0.3, 0.9, 0.05]], 0.006, "#2b2f33");
  const feedDot = pulse(G2, curve(feedPts), { color: "#ffd98a", r: 0.045 });
  const nbTray = block(G2, [NBX - 0.28, 0, NBZ - 0.05], [NBX + 0.38, 0.012, TZ - 0.11], STEELC); // 新箱底下到电缆槽的一小段（跟着新箱出现）
  nbTray.visible = false;
  // ② 方式二：新箱的预留位（地上一圈 + 竖着一圈绿色虚线）
  const SPOT = new THREE.Group();
  SPOT.visible = false;
  G2.add(SPOT);
  {
    const MF = new THREE.MeshBasicMaterial({ color: "#35c46a", transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
    const zf = NBZ + 0.16, H = NBY + 1.0;
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) / 10;
      for (const [x, y, w, h] of [[NBX - 0.4 + u * 0.8, H, 0.045, 0.016], [NBX - 0.4 + u * 0.8, 0.02, 0.045, 0.016], [NBX - 0.4, u * H, 0.016, 0.085], [NBX + 0.4, u * H, 0.016, 0.085]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MF);
        m.position.set(x, y, zf);
        SPOT.add(m);
      }
    }
  }
  ctx.ovSpot?.(SPOT); // ④ 总览（方式二）：预留位换浅蓝、一亮一暗（lib-a.js 的 ovSpot；② 照旧绿色）
  for (const m of OV9) ctx.ovSpot?.(m, { xray: true });
  item?.("a9ov", [M]); // 按名字登记步骤键（借用自查用）
  ctx.newBox?.("nb", NB.g, () => true, 700); // ④ 方式二立新配电箱那一步：落位后浅蓝闪两下，表示是新加的（和第 10、13 条一致；箱子不是飞奕产品，不贴飞奕标）
  // 牌子
  const TN = "tag tag-main tag-lib tag-note";
  const tTray = T(`<b>已有：地面电缆槽</b> · 4 台常用泵的电机线从这里回配电室`, [-13.0, 0.55, TZ], TN, G2);
  const tCab4 = DUTY4 ? X.tag(DUTY4.g, "", [0, 2.62, 0.2], "tag tag-main tag-lib") : null;
  const tCab5 = X.tag(c5.cab.g, "", [0, 3.1, 0.2], "tag tag-main tag-lib"); // 11-18 晚从 2.62 抬高：从南边看 4#、5# 柜前后挨着，两块牌叠 56%（0118-audit）
  const tW0 = T(loc(`${B1} · 冷冻泵 1#`, `原来那根电机线接到新泵上 · 另一头照旧在 4# 柜的变频器上`), [SL[0].x - 1.2, 1.0, PZ + 1.3], "tag tag-main tag-lib", G2);
  const tNB = X.tag(NB.g, loc(`${B1} · 两组水泵中间（新加）`, `<b>水泵配电控制箱</b> · 不是飞奕产品 · 不贴飞奕标 · 按项目配`), [0, 1.32, 0.1], TN);
  const tNBin = X.tag(NB.g, `总开关 + 每台新泵一路（示意）`, [0, -0.2, 0.2], "tag tag-main tag-lib");
  const tSpot = T(loc(`${B1} · 两组水泵中间`, `<b>预留</b>：新的水泵配电控制箱立这里 · 电源从配电室引`), [NBX, NBY + 1.35, NBZ], TN, G2);
  const tFeed = T(loc(`${B1} · 地面电缆槽`, `从配电室引一路<b>电源</b>到新箱 · 走原有的电缆槽`), [-14.2, 0.55, TZ], "tag tag-main tag-lib", G2);
  const tNW0 = T(loc(`${B1} · 地面电缆槽`, `新泵的电机线接到<b>新配电箱</b>`), [(NBX + SL[0].x) / 2, 0.55, TZ], "tag tag-main tag-lib", G2);
  const tOvNB = T(loc(`${B1} · 两组水泵中间（新加）`, `<b>①</b> 水泵配电控制箱 · 电源从配电室引`), [NBX, NBY + 1.95, NBZ], TN, G2); // 11-18 晚从 1.55 抬高：和「④ 冷却泵 1#」编号牌挨得太紧
  // 4# 柜自带的「变频器 × 2 · 冷冻泵 / 冷却泵」牌和本条的说法对不上（本条：两台都是冷冻泵的）：本条里收起
  const vfdLabels = () => (X.pieces["变频器"] ?? []).filter((g) => g.userData.cabinet === DUTY4).map((g) => g.userData.label).filter(Boolean);
  let vfdHid = false;
  const qty = () => {
    const n = Math.max(1, Math.min(ROW_MAX, Math.round(LIB.qty?.all ?? 6)));
    return { n, d: Math.max(0, Math.min(n, Math.round(LIB.qty?.duty ?? 4))), total: Math.round(LIB.qty?.all ?? 6) };
  };
  const tMore = T("", [rowX(ROW_MAX - 1) - 0.4, 1.7, PZ + 0.5], "tag tag-main tag-lib tag-warn", ROW);

  // 复制件：等几帧再复制（原来的水泵运行变色是第一帧才换上的材质）
  let built = false, frames = 0;
  function build() {
    for (const sl of SL) {
      sl.old = placeLike(cloneTinted(sl.P.g, null), sl.P.g);
      sl.neu = placeLike(cloneTinted(sl.P.g, NEW_PUMP), sl.P.g);
      sl.old.visible = sl.neu.visible = false;
      sl.base = sl.old.position.clone();
      G.add(sl.old, sl.neu);
    }
    const src = PUMPS[0].g, spare = PUMPS[SPARE[0]].g;
    for (const r of RS) {
      for (const [key, from, color] of [["neu", src, NEW_PUMP], ["old", spare, null]]) {
        const c = cloneTinted(from, color);
        placeLike(c, from);
        c.position.set(0, 0, 0);
        r.g.add(c);
        r[key] = c;
      }
    }
    built = true;
  }

  // ---------- 镜头 ----------
  const allBox = () => box3([PUMPS[5].gx - 0.7, 0, PZ - 0.9], [PUMPS[0].gx + 0.7, 1.9, PZ + 1.4]);
  const union3 = (...b) => b.reduce((a, x) => a.union(x));
  const one = (sl) => box3([sl.x - 0.55, 0, PZ - 0.85], [sl.x + 0.55, 1.75, PZ + 0.95]);
  const lift = (sl) => box3([sl.x - 0.6, 0, PZ - 0.85], [sl.x + 0.6, 4.0, PZ + OUT + 0.8]);
  VIEW.b9all = () => ({ box: allBox(), dir: LOW }); // 11-18：原来 [0.22, 0.42, 1]，镜头高过 1F 楼板
  VIEW.b9p0 = () => ({ box: one(SL[0]), dir: [0.55, 0.32, 1] });
  // ③：4 台常用泵 + 柱子、合计牌；第 2 步冷冻泵 1#；全局从南边看整个 B1（水泵 + 配电室）
  VIEW.b9fx = () => ({ box: union3(allBox(), box3([-9.4, 0, PZ + 0.8], [-8.6, 2.0, PZ + 1.2])), dir: LOW });
  VIEW.b9fxp0 = () => ({ box: box3([SL[0].x - 0.7, 0, PZ - 0.85], [SL[0].x + 0.7, 2.0, PZ + 1.3]), dir: [0.45, 0.2, 1], pad: 1.1 });
  VIEW.b9wide = () => ({ box: union3(allBox(), box3([AX0 - 0.1, 0, -0.4], [AX0 + 0.9, 2.6, 2.6]), box3([-9.6, 2.5, PZ + 0.6], [-8.4, 3.0, PZ + 1.2])), dir: S_DIR });
  VIEW.b9inst0 = () => ({ box: union3(allBox(), box3([-9.6, 1.3, PZ + 0.2], [-8.4, 2.4, PZ + 0.8])), dir: S_DIR, pad: 1.06 });
  VIEW.b9lift0 = () => ({ box: lift(SL[0]), dir: [0.75, 0.25, 1] });
  VIEW.b9new0 = () => ({ box: one(SL[0]), dir: [0.3, 0.25, 1], pad: 1.1 });
  VIEW.b9row = () => {
    const { n } = qty();
    return { box: box3([Math.min(rowX(n - 1), isNew() ? NBX : 0) - 0.7, 0, PZ - 0.9], [rowX(0) + 0.7, 1.9, PZ + 1.4]), dir: [0.2, 0.42, 1] };
  };
  // 接电相关的镜头：电机线一路回配电室（俯看）、4# 柜 / 5# 柜开着门往里看（柜门朝东、合页在南：从东、略偏北看）、新箱
  VIEW.b9run = () => ({ box: box3([AX0 - 0.1, 0, -0.4], [PUMPS[0].gx + 0.7, 2.6, PZ + 1.45]), dir: S_DIR }); // 11-18：原来 [0.12, 0.8, 1] 从高处隔着 1F 楼板
  VIEW.b9c4 = () => ({ box: cabBox(DUTY4, 0.5), dir: [1, 0.22, -0.3] });
  VIEW.b9c5 = () => ({ box: cabBox(c5.cab, 0.5), dir: [1, 0.22, -0.3] });
  VIEW.b9nb = () => ({ box: box3([NBX - 1.3, 0, PZ - 0.3], [NBX + 1.3, 2.0, PZ + 1.45]), dir: [0.22, 0.3, 1] });
  VIEW.b9nbIn = () => ({ box: box3([NBX - 0.5, NBY - 0.3, NBZ - 0.15], [NBX + 0.5, NBY + 1.1, NBZ + 0.2]), dir: [0.25, 0.12, 1] });
  VIEW.b9nbw = () => ({ box: box3([NBX - 0.9, 0, PZ - 0.5], [PUMPS[0].gx + 0.7, 1.75, PZ + 1.45]), dir: LOW }); // 新箱 → 冷冻泵 1#
  VIEW.b9feed = () => ({ box: box3([AX0 - 0.1, 0, -0.4], [NBX + 1.0, 2.6, PZ + 1.45]), dir: S_DIR });

  const ALL = SL.flatMap((s) => [`d${s.j}`, `o${s.j}`, `n${s.j}`, `c${s.j}`, `w${s.j}`]);
  const STOPS = SL.map((s) => `s${s.j}`);
  const rest = (extra = []) => SL.slice(1).flatMap((s) => [`d${s.j}`, `o${s.j}`, `n${s.j}`, `c${s.j}`, `w${s.j}`, ...extra.map((e) => `${e}${s.j}`)]);
  // ④（11-18 照第 3 条）：第 1 步总览「要装 N 处」，之后每步开头「第 N 处｜」，最后「N 处都装好」试运行。方式一 4 处 = 4 台常用泵；方式二 5 处 = 新配电箱 + 4 台常用泵
  const siteStep = (n, st) => ({ ...st, text: `第 ${n} 处｜${st.text}`, at: st.at ?? "B1 机房" }); // 全角竖线：plan-library.js 安装进度卡的正则只认全角
  const swapSteps = (n) => [
    siteStep(n, { text: "冷冻泵 1#：关进出口阀门、断电，拆下进出水法兰和电机线", show: ["d0", "cut"], cam: "b9p0", doors: [], phase: "关阀断电、拆法兰和电机线" }),
    siteStep(n, { text: "顶板吊梁上挂手拉葫芦，把旧泵吊起、沿吊梁移出机房", show: ["o0"], cam: "b9lift0", doors: [], phase: "吊走旧泵" }),
    siteStep(n, { text: "新的高效水泵吊进来，落在原基础上，对正进出水口", show: ["n0"], cam: "b9lift0", doors: [], phase: "吊进高效水泵" }),
  ];
  const OV_STEP = (way) => ({ text: way === "new" ? "这一条要装 5 处：两组水泵中间立一个新配电箱，4 台常用泵各换一台高效水泵（备用泵不换）；一步步看" : "这一条要装 4 处：冷冻泵 1#、2#、冷却泵 1#、2# 各换一台高效水泵（备用泵不换）；一步步看",
    show: ["a9ov"], cam: "b9inst0", doors: [], phase: way === "new" ? "先看全局：要装 5 处" : "先看全局：要装 4 处" });
  const runStep = (n) => ({ text: `${n} 处都装好：开阀、通电试运行，查转向、电流、振动`, show: ["run"], cam: "b9all", at: "B1 机房", doors: [], phase: "试运行" });
  const plan = {
    v2: true,
    std: true, // 打开 lib-a.js 里照小投资第 1～4 条做的那几样（牌子写位置、说明不被进度卡挡；这一条没有飞奕产品，② 不闪、不卡装）
    ovKey: "a9ov", // ④ 总览那一步的步骤键（lib-a.js 的 ovNow）
    ovCabBlink: false,
    wide: "b9wide", // ③ 演示的全局段
    mode: M,
    item: "水泵",
    roles: {},
    stages: {
      1: { say: "4 台常用泵（冷冻泵 1#、2#、冷却泵 1#、2#）电机能效 YE3 以下，天天转、费电；水泵约占空调用电 30%。", keys: ["share"], doors: [], cam: "b9all", quiet: true },
      2: { keys: ["pre"], doors: [], cam: "b9all", quiet: true },
      3: { keys: [...ALL, "rule", "not"], doors: [], cam: "b9all", quiet: true },
      4: { say: "跟着「下一步」一步步换。", quiet: true },
      5: { say: FX_TABLE[9].why[0], keys: [], doors: [], cam: "b9fx", fx: true, quiet: true }, // ③ 分步演示的每一步镜头在 a9-fx.js
      6: { keys: [], doors: [], cam: "b9row", row: true, quiet: true },
    },
    // 两种装法（plan-library.js 的 ways）：按接电分。柜门不写在 doors 里：镜头到 4# 柜 / 5# 柜 / 新箱那一站时本条 tick 里开门，别的站关着
    ways: [
      {
        key: "old",
        name: "接回原有柜子",
        stages: {
          2: { say: "原来的水泵基础、进出水管道、电机线都能用：冷冻泵 1#、2# 接在配电室 4# 柜的变频器上，冷却泵 1#、2# 接在 5# 柜的启动回路上；备用泵 3# 不常开，不换。", keys: ["pre", "oPre"],
            tour: [{ label: "水泵和基础", cam: "b9all", hold: 3.2 }, { label: "电机线 → 配电室 4#、5# 柜", cam: "b9run" }] },
          3: { say: "常用水泵每台换一台高效水泵，装回原基础，电机线接回客户原有的柜子（高效水泵不是飞奕产品，按项目选型采购）。",
            tour: [{ label: "4 台常用泵", cam: "b9all", hold: 3.4 }, { label: "冷冻泵 1#", cam: "b9new0", hold: 3.2 }, { label: "电机线接回原有柜子", cam: "b9run", hold: 3.6 }, { label: "4# 柜 · 冷冻泵 1#、2#", cam: "b9c4", hold: 3.4 }, { label: "5# 柜 · 冷却泵 1#、2#", cam: "b9c5" }] },
          4: { say: "跟着「下一步」：先换冷冻泵 1#、电机线接回原来的柜子，再换另外 3 台，最后试运行。" },
          6: { say: "填水泵总台数、其中常用的台数：常用的换高效泵（浅色），电机线接回原有柜子；备用的不换（灰色）。" },
        },
        steps: [
          OV_STEP("old"),
          ...swapSteps(1),
          siteStep(1, { text: "接进出水法兰（常用水泵对应一个）", show: ["c0", "rule"], cam: "b9p0", doors: [], phase: "接进出水法兰" }),
          siteStep(1, { text: "电机线接回客户原有的柜子：原来那根电机线接到新泵电机上，另一头照旧在配电室 4# 柜里，不用另拉线", show: ["w0"], cam: "b9run", doors: [], phase: "电机线接回原有柜子" }),
          siteStep(1, { text: "打开 4# 柜核对：冷冻泵 1# 这一路照旧接在原有的变频器上，按新电机的铭牌核对电流和保护设定", show: ["chk"], cam: "b9c4", at: "B1 配电室", doors: [], phase: "4# 柜核对" }),
          siteStep("2～4", { text: "冷冻泵 2#、冷却泵 1#、2# 同样换：冷冻泵 2# 接回 4# 柜的变频器，冷却泵 1#、2# 接回 5# 柜原有的启动回路；两台备用泵 3# 不常开，不换", show: rest(), cam: "b9all", doors: [], phase: "另外 3 台同样换" }),
          runStep(4),
        ],
      },
      {
        key: "new",
        name: "新加配电箱",
        stages: {
          2: { say: "原来的水泵基础、进出水管道能用；两组水泵中间有空地，可以立一个新的配电控制箱，电源从配电室引；备用泵 3# 不常开，不换。", keys: ["pre", "nSpot"],
            tour: [{ label: "水泵和基础", cam: "b9all", hold: 3.2 }, { label: "新配电箱的预留位", cam: "b9nb" }] },
          3: { say: "常用水泵每台换一台高效水泵，装回原基础；旁边新加一个水泵配电控制箱（不是飞奕产品，不贴飞奕标，按项目配），新泵接新箱，原有柜子里那几路停用。", keys: ["nb", "nfeed", ...ALL, ...STOPS, "rule", "not"],
            tour: [{ label: "4 台常用泵 + 新配电箱", cam: "b9all", hold: 3.4 }, { label: "冷冻泵 1#", cam: "b9new0", hold: 3.2 }, { label: "新配电箱", cam: "b9nbIn", hold: 3.4 }, { label: "4# 柜 · 两路停用", cam: "b9c4", hold: 3.2 }, { label: "5# 柜 · 两路停用", cam: "b9c5" }] },
          4: { say: "跟着「下一步」：先立新配电箱、引电源，再换冷冻泵 1#、接到新箱、原来那一路停用，再换另外 3 台，最后试运行。" },
          6: { say: "填水泵总台数、其中常用的台数：常用的换高效泵（浅色），接到新加的配电控制箱；备用的不换（灰色）。" },
        },
        steps: [
          OV_STEP("new"),
          siteStep(1, { text: "两组水泵中间的空地上，先立一个新的水泵配电控制箱（不是飞奕产品，不贴飞奕标，按项目配）", show: ["nb"], cam: "b9nb", doors: [], phase: "立新配电箱" }),
          siteStep(1, { text: "从配电室引一路电源到新配电箱：电缆从柜顶上方的桥架下来，走原有的地面电缆槽", show: ["nfeed"], cam: "b9feed", doors: [], phase: "引电源到新箱" }),
          ...swapSteps(2),
          siteStep(2, { text: "接进出水法兰；新泵的电机线接到新配电箱（常用水泵对应一个）", show: ["c0", "rule", "w0"], cam: "b9nbw", doors: [], phase: "接法兰、电机线接新箱" }),
          siteStep(2, { text: "原有柜子里冷冻泵 1# 那一路停用：4# 柜里这台变频器断电、挂「停用」牌，原来那根电机线不再用", show: ["s0"], cam: "b9c4", at: "B1 配电室", doors: [], phase: "原有回路停用" }),
          siteStep("3～5", { text: "冷冻泵 2#、冷却泵 1#、2# 同样换，都接到新配电箱；4# 柜另一台变频器、5# 柜两路启动回路停用；两台备用泵 3# 不常开，不换", show: rest(["s"]), cam: "b9all", doors: [], phase: "另外 3 台同样换" }),
          runStep(5),
        ],
      },
    ],
    fx: fx9({ text: "4 台常用泵换成高效水泵：冷冻泵 4 → 3.2 kW、冷却泵 5.5 → 4.4 kW，合计 19 → 15.2 kW（示意）" }), // ③ 分步演示（a9-fx.js）
    calc: [
      { key: "all", label: "水泵总台数", def: 6, min: 1, max: 30, cam: "b9row" },
      { key: "duty", label: "其中常用水泵", def: 4, min: 0, max: 30, cam: "b9row" },
    ],
    // 清单只有高效水泵（原文只列这一样）；「装在哪」按装法写。方式二的新配电箱不是飞奕产品，不进清单
    bom: (v, way) => [["高效水泵", Math.min(v.duty, v.all), way === "new" ? "常用水泵对应一个（备用泵不换）；装回原基础，电机线接新加的水泵配电控制箱（配电箱不是飞奕产品，按项目配）" : "常用水泵对应一个（备用泵不换）；装回原基础，电机线接回客户原有的柜子"]],
  };

  // ③ 指引（fx-guide.js）：高效水泵不是飞奕产品，牌子只做气泡贴在泵上、不发光
  const guide = createGuide(ctx)
    .arrow(() => playing9() && !LIB.fxWide && inStep9(S9.one), () => SL[0].tNew, () => SL[0].neu, { glow: false, dim: false })
    .arrow(() => playing9() && !LIB.fxWide && inStep9(S9.now), () => tTotal, () => SL[0].bar, { glow: false, dim: false });
  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的东西收掉） ----------
  let hid = false, TT = 0;
  const jOf = Object.fromEntries(SL.map((s) => [s.pi, s.j])); // 泵位 → 第几台常用泵
  const camNow = () => {
    if (LIB.stage === 4) return plan.steps?.[window.__lib?.S?.step ?? -1]?.cam ?? null;
    if (LIB.stage === 5) { const c = camAt(LIB, M); if (c) return c; }
    const st = plan.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };
  function tick(dt, mode) {
    const on = LIB.open && mode === M;
    TT += dt;
    c5.tick(on);
    frames = on ? frames + 1 : 0;
    if (on && !built && frames >= 3) build();
    const live = on && built;
    const st = LIB.stage, row = live && st === 6, fx = live && LIB.fx, t = LIB.fxT;
    // 原来的 6 台泵：⑥ 全藏（换成一排）；其余几块里，常用泵从「吊走」那一步起藏（换成复制件）
    const want = (pi) => {
      if (!live) return true;
      if (row) return false;
      const sl = SL.find((s) => s.pi === pi);
      return !sl || !has(`o${sl.j}`);
    };
    if (live || hid) {
      PUMPS.forEach((P, pi) => { const v = want(pi); if (P.g.visible !== v) P.g.visible = v; });
      hid = live;
    }
    G.visible = live && !row;
    // ---------- 接电：电缆槽、电机线、新箱、柜门、停用牌 ----------
    const neu = isNew(), cam = live ? camNow() : null, s4 = st === 4;
    G2.visible = live;
    IN4.visible = live && !row;
    if (on !== vfdHid) (vfdLabels().forEach((l) => (l.userData.hidden = on)), (vfdHid = on));
    // 柜门：镜头到那个柜子的那一站才开（④ ③ 都一样），别的站关着
    if (on) {
      const want4 = cam === "b9c4", want5 = cam === "b9c5", wantN = cam === "b9nbIn";
      if (DUTY4 && DUTY4.open !== want4) X.toggle(DUTY4, want4);
      if (c5.cab.open !== want5) X.toggle(c5.cab, want5);
      if (NB.open !== wantN) X.toggle(NB, wantN);
    }
    const { n: rn, d: rd } = qty();
    const nbOn = live && neu && (row ? rd > 0 : has("nb")); // ⑥ 一台都不换时不用新箱
    NB.g.visible = nbOn;
    nbTray.visible = nbOn;
    hide(NB.tag, true); // 箱子自己的名字牌不用（本条有自己的牌）
    // 4#、5# 柜的「点击开门」名字牌：本条里收起（柜顶有本条自己的牌；用 pieceVis，不动 hidden，免得和虚化互相踩）
    if (DUTY4?.tag) on ? (DUTY4.tag.userData.pieceVis = false) : DUTY4.tag.userData.a9 && delete DUTY4.tag.userData.pieceVis;
    if (DUTY4?.tag) DUTY4.tag.userData.a9 = on;
    c5.cab.tag.userData.pieceVis = false;
    FEED.visible = live && neu && (row ? rd > 0 : has("nfeed"));
    feedIn.visible = FEED.visible;
    SPOT.visible = live && neu && has("nSpot") && !has("nb");
    const loop = (TT % 3.2) / 2.6, lit = (k) => (loop <= 1 ? loop - (k % 4) * 0.04 : null); // 电缆里的光点：从柜子 / 新箱跑到水泵
    const power = live && !row && ((s4 && has("run")) || fx || (st === 2 && cam === "b9run") || (st === 3 && (cam === "b9run" || cam === "b9all")));
    CB.forEach((c, k) => {
      let tail = false, oldOn = false, dim = false, neuOn = false, dot = false;
      if (live && row) {
        if (k < rn) (tail = true), (neuOn = neu && k < rd), (dim = neuOn), (oldOn = !neuOn);
      } else if (live && jOf[k] !== undefined) {
        const j = jOf[k], cut = has(`d${j}`) && !has(`w${j}`), stopped = neu && has(`s${j}`);
        tail = !cut;
        neuOn = neu && has(`w${j}`);
        dim = stopped;
        oldOn = !stopped;
        dot = !cut && (power || (s4 && LIB.anim.has(`w${j}`)));
      }
      c.tail.visible = tail;
      c.old.visible = oldOn;
      c.dim.visible = dim;
      c.neu.visible = neuOn;
      c.dotOld(dot && !neuOn ? lit(k) : null);
      c.dotNew(dot && neuOn ? lit(k) : null);
      NBU[k].g.visible = nbOn && (row ? k < rd : jOf[k] !== undefined);
      NBU[k].out.visible = neuOn;
    });
    feedDot(FEED.visible && !row && ((s4 && (LIB.anim.has("nfeed") || has("run"))) || fx) && loop <= 1 ? loop : null);
    STOP.forEach((m, j) => m && (m.visible = live && !row && neu && has(`s${j}`)));
    // 牌子
    const at4 = cam === "b9c4", at5 = cam === "b9c5", atRun = cam === "b9run";
    hide(tTray, !(live && st === 2 && has("oPre") && atRun));
    const cabTag = live && !row && (atRun || at4 || at5) && (st === 2 || st === 3 || s4);
    hide(tCab4, !(cabTag && !at5));
    hide(tCab5, !(cabTag && !at4));
    if (cabTag) {
      const stop4 = neu && has("s0"), stop5 = neu && has("s2");
      const h4 = stop4 ? `<b>4# 柜</b> · 冷冻泵${has("s1") ? " 1#、2# 两路" : " 1# 这一路"}<b>停用</b> · 变频器上挂「停用」牌` : st === 2 ? `<b>已有：4# 柜两台变频器</b> · 冷冻泵 1#、2#` : `<b>4# 柜</b> · 冷冻泵 1#、2# 照旧接在原有的变频器上`;
      const h5 = stop5 ? `<b>5# 柜</b> · 冷却泵 1#、2# 两路<b>停用</b> · 接触器上挂「停用」牌` : st === 2 ? `<b>已有：5# 柜启动回路</b> · 冷却泵 1#、2#（工频直接启动）` : `<b>5# 柜</b> · 冷却泵 1#、2# 照旧接在原有的启动回路上`;
      if (tCab4 && tCab4.element.innerHTML !== h4) tCab4.element.innerHTML = h4;
      if (tCab5.element.innerHTML !== h5) tCab5.element.innerHTML = h5;
      tCab4?.element.classList.toggle("tag-warn", stop4);
      tCab5.element.classList.toggle("tag-warn", stop5);
    }
    hide(tW0, !(live && s4 && !neu && LIB.anim.has("w0")));
    hide(tNB, !(nbOn && ((s4 && LIB.anim.has("nb")) || (st === 3 && cam === "b9nbIn"))));
    hide(tNBin, !(nbOn && st === 3 && cam === "b9nbIn" && NB.t > 0.85));
    hide(tSpot, !(SPOT.visible && cam === "b9nb"));
    hide(tFeed, !(live && s4 && LIB.anim.has("nfeed")));
    hide(tNW0, !(live && s4 && neu && LIB.anim.has("w0")));
    for (const sl of SL) {
      const j = sl.j, hO = has(`o${j}`), hN = has(`n${j}`), hC = has(`c${j}`), hD = has(`d${j}`);
      if (!built) continue;
      const busyN = LIB.anim.has(`n${j}`), busyO = LIB.anim.has(`o${j}`), both = busyN && busyO;
      // 旧泵：吊起 → 往前移出（同一步里也要吊进新泵时，只用前一半时间）
      const uo = both ? Math.min(1, sl.uo * 2) : sl.uo, lo = LIFT * ease(uo / 0.22), zo = OUT * ease((uo - 0.22) / 0.78);
      sl.old.visible = live && !row && hO && (uo < 0.999 || (st === 4 && busyO && !busyN)); // 「吊出」这一步放完，旧泵挂在葫芦上停在机房门口（11-09 走查：放完就不见了，链子空吊着）
      sl.old.position.set(sl.base.x, sl.base.y + lo, sl.base.z + zo);
      const fo = fx && fxOld(j); // ③ 演示里这台还是旧的：旧泵摆回原基础，新泵先藏（11-18）
      if (fo) (sl.old.visible = true), sl.old.position.copy(sl.base);
      // 新泵：从外面移进来 → 落到基础上
      const un = both ? Math.max(0, sl.un * 2 - 1) : sl.un, zn = OUT * (1 - ease(un / 0.78)), ln = LIFT * (1 - ease((un - 0.78) / 0.22));
      sl.neu.visible = live && !row && hN && !fo;
      sl.neu.position.set(sl.base.x, sl.base.y + ln, sl.base.z + zn);
      OV9[j].visible = live && !!ctx.ovNow?.();
      // 吊梁、葫芦：这一步在吊这台泵时出现，吊钩跟着正在动的那台
      sl.crane.g.visible = live && st === 4 && (busyN || busyO);
      const followN = busyN && (!busyO || uo >= 1);
      if (sl.crane.g.visible) sl.crane.set(PZ + GRIP + (followN ? zn : zo), TOP + (followN ? ln : lo) + 0.03);
      // 法兰提示环：④ 里拆开（红）/ 接好（绿）
      const joined = hC && un > 0.98 && sl.uc > 0.5; // 新泵落到位以后才算接好
      for (const r of sl.red) r.visible = live && st === 4 && hD && !joined;
      for (const r of sl.green) r.visible = live && st === 4 && joined;
      // 牌子
      hide(sl.tOld, !(live && !row && (st === 1 || st === 2 || (fo && !wide9() && !(inStep9(S9.one) && j > 0))))); // ③ 第 2 步镜头只看冷冻泵 1#：别的泵的牌在画面外，收起
      const near1 = st === 3 && (LIB.tourI ?? 0) > 0; // ③ 第 2 段只看冷冻泵 1#：别的泵的铭牌收起（不然在面板边上露出半截，11-09 回归）
      hide(sl.tNew, !(live && !row && hN && un > 0.95 && ((st === 3 && (cam === "b9all" || cam === "b9new0")) || st === 4 || (fx && playing9() && !fo && !wide9() && (inStep9(S9.one) ? j === 0 : true))) && !(st === 4 && has("run")) && !(near1 && j > 0)));
      const ovT = live && st === 4 && LIB.anim.has("a9ov");
      hide(tOv[j], !ovT);
      if (ovT) { const n = (neu ? 2 : 1) + j, h = loc1(B1, `<b>${"①②③④⑤"[n - 1]}</b> ${sl.P.name.replace("水泵", "泵")} → 高效水泵`); if (tOv[j].element.innerHTML !== h) tOv[j].element.innerHTML = h; }
      hide(sl.tRun, !(live && st === 4 && has("run")));
      // ③ 柱状图（11-18 改成分步）：冷冻泵 1# 第 2 步降，另外 3 台第 3 步一起降，各降到 80%；全显示是降完的样子
      const u = fx ? (playing9() ? span(t, ...(j === 0 ? TL.one : TL.all)) : 1) : 0, k = 1 - 0.2 * u;
      sl.bar.visible = fx && !wide9();
      sl.bar.scale.y = sl.kw * BAR_K * k;
      sl.bar.position.y = 0.13 + (sl.kw * BAR_K * k) / 2;
      sl.bar.material.color.set(fx && u >= 1 ? "#22c55e" : "#9aa3ad");
      hide(sl.tKw, !(fx && !wide9() && !inStep9(S9.now) && !(inStep9(S9.one) && j > 0))); // ③ 第 1 步只讲合计 19 kW：每根柱子上的小牌先收起（和合计牌叠在一起，0118-audit 量过 77%）；第 2 步只看 1#
      if (fx) {
        sl.tKw.position.y = 0.13 + sl.kw * BAR_K * k + 0.18;
        const h = u > 0 ? `<s class="a3old">${sl.kw}</s> → <b>${+(sl.kw * k).toFixed(1)} kW</b>` : `${sl.kw} kW`;
        if (sl.tKw.element.innerHTML !== h) sl.tKw.element.innerHTML = h;
        sl.tKw.element.classList.toggle("tag-a3moving", playing9() && u > 0 && u < 1);
      }
    }
    for (const s of SP) hide(s.t, !(live && !row && (st === 2 || (st === 3 && (LIB.tourI ?? 0) === 0))));
    hide(tShare, !(live && st === 1));
    guide.tick(dt);
    hide(tPre, !(live && st === 2 && tourI() === 0));
    hide(tNot, !(live && st === 3 && tourI() === 0));
    hide(tRule, !(live && ((st === 3 && cam === "b9new0") || (st === 4 && LIB.anim.has("rule"))))); // ③ 总览不出，免得和新泵铭牌叠在一起
    hide(tCut, !(live && st === 4 && LIB.anim.has("cut")));
    hide(tTotal, !(fx && !wide9() && !inStep9(S9.one))); // 第 2 步镜头只看 1#，合计牌在画面外
    hide(tWide, !(wide9() && inStep9(S9.now)));
    hide(tOvNB, !(live && neu && st === 4 && LIB.anim.has("a9ov")));
    SPOT.visible = SPOT.visible || (live && neu && st === 4 && LIB.anim.has("a9ov"));
    if (fx) {
      const sum = SL.reduce((a, sl) => a + sl.kw * (1 - 0.2 * (playing9() ? span(t, ...(sl.j === 0 ? TL.one : TL.all)) : 1)), 0), done = sum < 15.25;
      const h = `${B1} · 4 台常用泵｜运行功率合计 ${sum < 18.95 ? '<s class="a3old">19</s> → ' : ""}<b>${+sum.toFixed(1)} kW</b>${done ? " · 降约 20%（示意）" : ""}`;
      if (tTotal.element.innerHTML !== h) tTotal.element.innerHTML = h;
      tTotal.element.classList.toggle("tag-cmd", sum < 18.95);
    }
    // ⑥ 一排
    ROW.visible = row;
    if (built) {
      const { n, d, total } = qty();
      RS.forEach((r, k) => {
        const onSlot = row && k < n;
        r.s += ((onSlot ? 1 : 0) - r.s) * (1 - Math.exp(-dt / 0.18));
        r.g.visible = r.s > 0.02;
        r.g.position.set(rowX(k), (1 - r.s) * 1.2, PZ);
        const isNew = k < d;
        r.neu.visible = isNew;
        r.old.visible = !isNew;
        const h = isNew ? `<b>${k + 1}#</b> 常用 · 换` : `<b>${k + 1}#</b> 备用 · 不换`;
        if (r.tag.element.innerHTML !== h) r.tag.element.innerHTML = h;
        r.tag.element.classList.toggle("tag-rule", isNew);
        hide(r.tag, !(onSlot && r.s > 0.9));
      });
      const more = row && total > ROW_MAX;
      hide(tMore, !more);
      const mh = more ? `另有 <b>${total - ROW_MAX}</b> 台（画面画 ${ROW_MAX} 台，清单照填的数）` : "";
      tMore.position.x = rowX(ROW_MAX - 1) - 0.4;
      if (tMore.element.innerHTML !== mh) tMore.element.innerHTML = mh;
    }
  }
  // 保留区域：6 台水泵（冷冻泵这一组 R.pumps + 冷却泵这一组）、配电室 4#、5# 柜（电机线接在那里）
  return { plan, tick, region: ["pumps", box(-14.2, 0, 2.1, -9.4, 1.9, 4.1), "duty"] };
}
