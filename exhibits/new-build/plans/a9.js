// 方案库 · 水冷机组 · 大投资 · 序号 9「更换老旧的YE3以下能效水泵」（原文 20%*30%：高效水泵 常用水泵对应一个）。A 楼，方案号 13。原文第 69-72 行。
// 2026-11-09 01-1 窗口照 plans/a1.js 写成「画面为主」（v2）。高效水泵不是飞奕产品：底部产品卡片是空的，画面里演示「旧泵拆走 → 新泵吊装就位 → 接管通电」。
// A 楼 B1 有 6 台水泵：冷冻泵 1#、2#、冷却泵 1#、2# 常用，两组 3# 备用（main.js 的 PUMP_ON）。原文「常用水泵对应一个」：只换 4 台常用泵，备用泵不常开，不换。
// 新泵用原来的水泵造型复制、换成浅色（和原来运行中的蓝色、备用的灰色分开），头上一块「高效水泵 · 电机 YE4（示意）」。
// 施工顺序（以冷冻泵 1# 为例）：关进出口阀门、断电、拆法兰和电机线（红圈）→ 顶板吊梁上的手拉葫芦把旧泵吊起、移出 → 新泵吊进来落在原基础上 →
//   接法兰、接电机线（绿圈）→ 其余 3 台同样 → 开阀通电试运行。手拉葫芦、吊梁是施工工具，不是产品。
// 数字：常用泵功率照 main.js 的示意（冷冻泵 4 kW、冷却泵 5.5 kW，合计 19 kW），换高效泵后各降约 20%（原文「自己省 20%」）；电机能效等级 YE4 是示意，按项目选型。
import { THREE } from "../kit/exhibit-kit.js";
import { block, M as MAT } from "../kit/equipment.js";
import { cloneTinted, placeLike, hoist, ring, ease } from "./a9-swap.js";

export const META = { mode: 13, name: "水冷机组 · 更换老旧的YE3以下能效水泵", products: [] };

export const NEW_PUMP = "#e9eef3"; // 新泵颜色（第 10 条的新主机另用一个颜色）
const ROW_MAX = 9;

export default function planA9(ctx) {
  const { X, LIB, world, anim, PUMPS, PUMP_ON, VIEW, box } = ctx;
  const M = META.mode;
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
    sl.tOld = T(`<b>${P.name.replace("水泵", "泵")}</b> · YE3 以下`, [x, hy, PZ + 0.45], "tag tag-main tag-lib tag-warn");
    sl.tNew = T(`<b>高效水泵</b> · 电机 YE4（示意）`, [x, hy, PZ + 0.45], "tag tag-main tag-lib tag-rule");
    sl.tRun = T(`试运行 · 正常`, [x, hy, PZ + 0.45]);
    // ⑤ 柱状图：泵前面一根柱子，高度按运行功率，换泵后降约 20%
    sl.kw = KW[j];
    sl.bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1, 0.22), new THREE.MeshStandardMaterial({ color: "#9aa3ad", roughness: 0.6 }));
    sl.bar.position.set(x, 0, PZ + 1.05);
    G.add(sl.bar);
    sl.tKw = T("", [x, 1.25, PZ + 1.05]);
    return sl;
  });
  const SP = SPARE.map((pi) => ({ P: PUMPS[pi], t: T(`<b>${PUMPS[pi].name.replace(/（.*/, "").replace("水泵", "泵")}</b> 备用 · 不换`, [PUMPS[pi].gx, 1.0, PZ + 0.45]) }));
  const BAR_K = 0.15; // 每 kW 柱子高多少米
  const tTotal = T("", [-9.0, 1.85, PZ + 1.05]);
  const tShare = T(`水泵约占空调用电 <b>30%</b> · 常用泵天天转`, [-9.0, 2.6, PZ + 0.9]);
  const tPre = T(`<b>已有：原水泵基础、进出水管道</b><br>新泵按实际流量、扬程选型，装回原位<br>顶板可设吊点，用手拉葫芦吊装`, [-9.0, 2.75, PZ + 0.9], "tag tag-main tag-lib tag-note");
  const tRule = T(`<b>高效水泵 × 1</b> · 常用水泵对应一个`, [SL[0].x, 1.62, PZ + 0.45], "tag tag-main tag-lib tag-rule");
  const tNot = T(`高效水泵不是飞奕产品 · 按项目选型采购`, [-9.0, 2.6, PZ + 0.9]);
  const tCut = T(`关阀、断电 · 拆进出水法兰和电机线`, [SL[0].x, 1.62, PZ + 0.45], "tag tag-main tag-lib tag-warn");

  // ---------- ⑥ 一排水泵：总台数 n、其中常用 d 台换新泵（浅色），其余备用（灰色，不换） ----------
  const ROW = new THREE.Group();
  ROW.userData.campusSkip = true;
  ROW.visible = false;
  world.add(ROW);
  const rowX = (k) => PUMPS[0].gx - 1.6 * k;
  const RS = Array.from({ length: ROW_MAX }, (_, k) => {
    const g = new THREE.Group();
    ROW.add(g);
    block(g, [-0.42, 0, -0.87], [0.42, 0.125, 0.87], MAT.conc); // 基础（比原来的大一点点，免得和虚化的原基础面重合闪烁）
    const tag = T("", [0, 1.15 + (k % 3) * 0.3, 0.45], "tag tag-main tag-lib", g); // 三档高低错开（9 台挨着排时一高一低还会叠）
    return { g, k, s: k < 6 ? 1 : 0, neu: null, old: null, tag };
  });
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
  const allBox = () => box3([PUMPS[5].gx - 0.7, 0, PZ - 0.9], [PUMPS[0].gx + 0.7, 1.9, PZ + 1.3]);
  const one = (sl) => box3([sl.x - 0.55, 0, PZ - 0.85], [sl.x + 0.55, 1.75, PZ + 0.95]);
  const lift = (sl) => box3([sl.x - 0.6, 0, PZ - 0.85], [sl.x + 0.6, 4.0, PZ + OUT + 0.8]);
  VIEW.b9all = () => ({ box: allBox(), dir: [0.22, 0.42, 1] });
  VIEW.b9p0 = () => ({ box: one(SL[0]), dir: [0.55, 0.32, 1] });
  VIEW.b9lift0 = () => ({ box: lift(SL[0]), dir: [0.75, 0.25, 1] });
  VIEW.b9new0 = () => ({ box: one(SL[0]), dir: [0.3, 0.25, 1], pad: 1.1 });
  VIEW.b9row = () => {
    const { n } = qty();
    return { box: box3([rowX(n - 1) - 0.7, 0, PZ - 0.9], [rowX(0) + 0.7, 1.9, PZ + 1.0]), dir: [0.2, 0.42, 1] };
  };

  const ALL = SL.flatMap((s) => [`d${s.j}`, `o${s.j}`, `n${s.j}`, `c${s.j}`]);
  const plan = {
    v2: true,
    mode: M,
    item: "水泵",
    roles: {},
    stages: {
      1: { say: "4 台常用泵（冷冻泵 1#、2#、冷却泵 1#、2#）电机能效 YE3 以下，天天转、费电；水泵约占空调用电 30%。", keys: ["share"], doors: [], cam: "b9all", quiet: true },
      2: { say: "原来的水泵基础、进出水管道都能用，新泵按实际流量、扬程选型；备用泵 3# 不常开，不换。", keys: ["pre"], doors: [], cam: "b9all", quiet: true },
      3: { say: "常用水泵每台换一台高效水泵（高效水泵不是飞奕产品，按项目选型采购）。", keys: [...ALL, "rule", "not"], doors: [], cam: "b9all", quiet: true,
        tour: [{ label: "4 台常用泵", cam: "b9all", hold: 3.4 }, { label: "冷冻泵 1#", cam: "b9new0" }] },
      4: { say: "跟着中上方「下一步」：先换冷冻泵 1#，再换另外 3 台，最后试运行。", quiet: true },
      5: { say: "电机效率高了，同样的水量，每台常用泵运行功率降约 20%。", keys: [], doors: [], cam: "b9all", fx: true, quiet: true },
      6: { say: "填水泵总台数、其中常用的台数：常用的换高效泵（浅色），备用的不换（灰色）。", keys: [], doors: [], cam: "b9row", row: true, quiet: true },
    },
    steps: [
      { text: "冷冻泵 1#：关进出口阀门、断电，拆下进出水法兰和电机线", show: ["d0", "cut"], cam: "b9p0", doors: [] },
      { text: "顶板吊梁上挂手拉葫芦，把旧泵吊起、沿吊梁移出机房", show: ["o0"], cam: "b9lift0", doors: [] },
      { text: "新的高效水泵吊进来，落在原基础上，对正进出水口", show: ["n0"], cam: "b9lift0", doors: [] },
      { text: "接进出水法兰、接电机线（常用水泵对应一个）", show: ["c0", "rule"], cam: "b9p0", doors: [] },
      { text: "冷冻泵 2#、冷却泵 1#、2# 同样换；两台备用泵 3# 不常开，不换", show: SL.slice(1).flatMap((s) => [`d${s.j}`, `o${s.j}`, `n${s.j}`, `c${s.j}`]), cam: "b9all", doors: [] },
      { text: "开阀、通电试运行：查转向、电流、振动", show: ["run"], cam: "b9all", doors: [] },
    ],
    fx: { text: "4 台常用泵换成高效水泵：冷冻泵 4 → 3.2 kW、冷却泵 5.5 → 4.4 kW，合计 19 → 15.2 kW（示意）", dur: 3.4 },
    calc: [
      { key: "all", label: "水泵总台数", def: 6, min: 1, max: 30, cam: "b9row" },
      { key: "duty", label: "其中常用水泵", def: 4, min: 0, max: 30, cam: "b9row" },
    ],
    bom: (v) => [["高效水泵", Math.min(v.duty, v.all), "常用水泵对应一个（备用泵不换）"]],
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的东西收掉） ----------
  let hid = false;
  function tick(dt, mode) {
    const on = LIB.open && mode === M;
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
    for (const sl of SL) {
      const j = sl.j, hO = has(`o${j}`), hN = has(`n${j}`), hC = has(`c${j}`), hD = has(`d${j}`);
      if (!built) continue;
      const busyN = LIB.anim.has(`n${j}`), busyO = LIB.anim.has(`o${j}`), both = busyN && busyO;
      // 旧泵：吊起 → 往前移出（同一步里也要吊进新泵时，只用前一半时间）
      const uo = both ? Math.min(1, sl.uo * 2) : sl.uo, lo = LIFT * ease(uo / 0.22), zo = OUT * ease((uo - 0.22) / 0.78);
      sl.old.visible = live && !row && hO && (uo < 0.999 || (st === 4 && busyO && !busyN)); // 「吊出」这一步放完，旧泵挂在葫芦上停在机房门口（11-09 走查：放完就不见了，链子空吊着）
      sl.old.position.set(sl.base.x, sl.base.y + lo, sl.base.z + zo);
      // 新泵：从外面移进来 → 落到基础上
      const un = both ? Math.max(0, sl.un * 2 - 1) : sl.un, zn = OUT * (1 - ease(un / 0.78)), ln = LIFT * (1 - ease((un - 0.78) / 0.22));
      sl.neu.visible = live && !row && hN;
      sl.neu.position.set(sl.base.x, sl.base.y + ln, sl.base.z + zn);
      // 吊梁、葫芦：这一步在吊这台泵时出现，吊钩跟着正在动的那台
      sl.crane.g.visible = live && st === 4 && (busyN || busyO);
      const followN = busyN && (!busyO || uo >= 1);
      if (sl.crane.g.visible) sl.crane.set(PZ + GRIP + (followN ? zn : zo), TOP + (followN ? ln : lo) + 0.03);
      // 法兰提示环：④ 里拆开（红）/ 接好（绿）
      const joined = hC && un > 0.98 && sl.uc > 0.5; // 新泵落到位以后才算接好
      for (const r of sl.red) r.visible = live && st === 4 && hD && !joined;
      for (const r of sl.green) r.visible = live && st === 4 && joined;
      // 牌子
      hide(sl.tOld, !(live && !row && (st === 1 || st === 2)));
      const near1 = st === 3 && (LIB.tourI ?? 0) > 0; // ③ 第 2 段只看冷冻泵 1#：别的泵的铭牌收起（不然在面板边上露出半截，11-09 回归）
      hide(sl.tNew, !(live && !row && hN && un > 0.95 && (st === 3 || st === 4) && !(st === 4 && has("run")) && !(near1 && j > 0)));
      hide(sl.tRun, !(live && st === 4 && has("run")));
      // ⑤ 柱状图：1.0～2.2 秒从原功率降到 80%
      const k = fx ? 1 - 0.2 * ease((t - 1.0) / 1.2) : 1;
      sl.bar.visible = fx;
      sl.bar.scale.y = sl.kw * BAR_K * k;
      sl.bar.position.y = 0.13 + (sl.kw * BAR_K * k) / 2;
      sl.bar.material.color.set(fx && t > 2.2 ? "#22c55e" : "#9aa3ad");
      hide(sl.tKw, !fx);
      if (fx) {
        sl.tKw.position.y = 0.13 + sl.kw * BAR_K * k + 0.18;
        const h = t > 2.2 ? `${sl.kw} → <b>${+(sl.kw * 0.8).toFixed(1)} kW</b>` : `${sl.kw} kW`;
        if (sl.tKw.element.innerHTML !== h) sl.tKw.element.innerHTML = h;
      }
    }
    for (const s of SP) hide(s.t, !(live && !row && (st === 2 || (st === 3 && (LIB.tourI ?? 0) === 0))));
    hide(tShare, !(live && st === 1));
    hide(tPre, !(live && st === 2));
    hide(tNot, !(live && st === 3));
    hide(tRule, !(live && ((st === 3 && (LIB.tourI ?? 0) > 0) || (st === 4 && LIB.anim.has("rule"))))); // ③ 总览不出，免得和新泵铭牌叠在一起
    hide(tCut, !(live && st === 4 && LIB.anim.has("cut")));
    hide(tTotal, !(fx && t > 0.3));
    if (fx) {
      const h = t > 2.2 ? `4 台常用泵 合计 19 → <b>15.2 kW</b> · 降约 20%（示意）` : `4 台常用泵 运行功率 合计 <b>19 kW</b>`;
      if (tTotal.element.innerHTML !== h) tTotal.element.innerHTML = h;
      tTotal.element.classList.toggle("tag-cmd", t > 2.2);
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
      if (tMore.element.innerHTML !== mh) tMore.element.innerHTML = mh;
    }
  }
  // 保留区域：6 台水泵（冷冻泵这一组 R.pumps + 冷却泵这一组）
  return { plan, tick, region: ["pumps", box(-14.2, 0, 2.1, -9.4, 1.9, 4.1)] };
}
