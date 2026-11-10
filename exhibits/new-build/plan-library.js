// 方案库（2026-11-09 用户：按《产品方案库索引》把「系统级 › 空调 › 水系统」做进 01，先把水冷机组小投资 4 条做全）。
// 进 A 楼 → 右侧「方案库 · 水系统」：左边目录（照索引的层级，水系统 37 条）；点一条：
//   做全的 4 条（序号 1～4）：底部换成 6 块 ① 原本状态 ② 预设场景 ③ 推荐产品 ④ 安装过程 ⑤ 节能效益 ⑥ 配套数量，右侧写这一块的内容，三维跟着变；
//   其余 33 条：右侧文字卡（指标拆解、用什么 + 配套原则、对应园区哪里），三维标「待做」。
// A 楼进方案库时变回改造前（RETRO 里的群控加装件藏掉），退出时恢复；园区原来的 3 个方案不受影响。
// 安装过程照 09 / 10 的做法：中上方引导框「上一步 / 下一步」，每一步把这一步要装的东西摆出来（一路点下一步进来也一样，不靠跳步时的准备）。
import { PLANS as INDEX, PLAN_PATH } from "./plan-index.js";
import { LIB, LIB_MODE } from "./lib-a.js";
import { THREE } from "./kit/exhibit-kit.js";

const STAGES = ["原本状态", "预设场景", "推荐产品", "安装过程", "节能效益", "配套数量"];
const NUM = ["①", "②", "③", "④", "⑤", "⑥"];
const pct = (v) => `${+v.toFixed(2)}%`;
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const INVESTS = ["小投资", "中投资", "大投资", "非节能需求", "未标注"];

export function mountLibrary(X, { A, retro, campus }) {
  const { PLANS, CAM } = A;
  const full = (seq) => !!PLANS[seq];
  const S = { seq: null, stage: 1, step: 0, qty: {}, way: {}, tour: { i: 0, t: 0, auto: false } };
  for (const [seq, p] of Object.entries(PLANS)) S.qty[seq] = Object.fromEntries(p.calc.map((c) => [c.key, c.def]));

  // 装法（11-10 用户：小投资第 3、4 条各演示两种装法——方式一「原有柜子里加装」、方式二「新加飞奕箱」，过程都要演示出来）：
  //   方案写 ways: [{ key, name, steps, stages: { 2: {...}, ... }, fx }]，不写顶层 steps。选中的装法把 steps、fx 换上，
  //   stages[n] 在原来的基础上浅合并（原地改同一个对象：lib-a / lib-row 读 LIB.plan.stages、方案 tick 里改 plan.stages[6].cloudAt 都照旧有效）。
  //   当前装法的 key 放在 LIB.way，bom(v, way) 第二个参数也是它。②～⑥ 右侧面板、④ 中上方引导框里能切换，④ 切换后从第 1 步重新装。
  const WAY_NO = ["方式一", "方式二", "方式三"];
  const wayI = (seq) => Math.min(S.way[seq] ?? 0, (PLANS[seq]?.ways?.length ?? 1) - 1);
  const wayKey = (seq) => PLANS[seq]?.ways?.[wayI(seq)]?.key ?? null;
  function useWay(P) {
    if (!P?.ways) return (LIB.way = null);
    const w = P.ways[wayI(S.seq)];
    if (!P._base) P._base = { stages: Object.fromEntries(Object.entries(P.stages).map(([n, st]) => [n, { ...st }])), fx: P.fx };
    for (const [n, st] of Object.entries(P.stages)) {
      const base = P._base.stages[n] ?? {};
      for (const k of Object.keys(st)) if (!(k in base)) delete st[k];
      Object.assign(st, base, w.stages?.[n]);
    }
    P.steps = w.steps;
    P.fx = w.fx ? { ...P._base.fx, ...w.fx } : P._base.fx;
    return (LIB.way = w.key);
  }
  const wayHtml = (P, cls) => (P?.ways ? `<div class="${cls}">${P.ways.map((w, i) => `<button type="button" class="${i === wayI(S.seq) ? "on" : ""}" data-lib-way="${i}"><b>${WAY_NO[i]}</b>${esc(w.name)}</button>`).join("")}</div>` : "");

  // ---------- 界面 ----------
  const tree = document.createElement("div");
  tree.className = "lib-panel lib-tree";
  const detail = document.createElement("div");
  detail.className = "lib-panel lib-detail";
  const guide = document.createElement("div");
  guide.className = "lib-guide";
  // ⑤ 节能效益：画面下方一条横条「单项省 a% × 占空调用电 b% ≈ 系统省 c%」
  const banner = document.createElement("div");
  banner.className = "lib-banner";
  document.body.append(tree, detail, guide, banner);
  const panel = X.$("[data-panel]");
  const stages = document.createElement("div");
  stages.className = "lib-stages";
  panel.insertBefore(stages, X.$("[data-kit]"));

  // 目录：按索引的位置分组（在机房 › 水冷机组 ……），组里按投资档
  const groups = [];
  for (const p of INDEX) {
    const key = p.path.join(" › ");
    let g = groups.find((x) => x.key === key);
    if (!g) groups.push((g = { key, list: [], where: p.where }));
    g.list.push(p);
  }
  const OPEN = new Set([groups[0].key]);
  function renderTree() {
    tree.classList.toggle("folded", !!S.treeFolded);
    if (S.treeFolded) {
      // 收起：只留一行「方案库 · 当前这条」，点一下展开（11-09 用户：方案库这块也做一下折叠收纳）
      const cur = INDEX.find((x) => x.seq === S.seq);
      tree.innerHTML = `<button type="button" class="lib-unfold" data-lib-fold title="展开方案库目录"><b>方案库</b>${cur ? `<span>${cur.seq}　${esc(cur.name)}</span>` : ""}<i>展开</i></button>`;
      return;
    }
    tree.innerHTML = `<div class="lib-head"><span>方案库</span><span class="lib-head-btns"><button type="button" data-lib-fold title="收起目录，画面空出来">收起</button><button type="button" data-lib-close title="退出方案库，回到 A 楼">退出 ×</button></span></div>
      <div class="lib-crumbs">产品方案 › ${PLAN_PATH.join(" › ")}</div>
      ${groups.map((g) => `<div class="lib-group${OPEN.has(g.key) ? " open" : ""}">
        <button type="button" class="lib-gname" data-group="${esc(g.key)}"><i>${OPEN.has(g.key) ? "▾" : "▸"}</i>${esc(g.key)}<em>${g.list.length}</em></button>
        <div class="lib-gwhere">${esc(g.where)}</div>
        ${OPEN.has(g.key) ? INVESTS.filter((iv) => g.list.some((p) => p.invest === iv)).map((iv) => `<div class="lib-invest">${iv}</div>
          ${g.list.filter((p) => p.invest === iv).map((p) => `<button type="button" class="lib-item${S.seq === p.seq ? " on" : ""}${p.empty ? " empty" : ""}" data-seq="${p.seq}">
            <span class="lib-no">${p.seq}</span><span class="lib-name">${esc(p.name)}</span>
            <span class="lib-rate">${p.c != null ? `≈${pct(p.c)}` : "—"}</span><span class="lib-badge${full(p.seq) ? " full" : ""}">${full(p.seq) ? "3D" : p.empty ? "待补" : "文字"}</span></button>`).join("")}`).join("") : ""}
      </div>`).join("")}
      <p class="lib-foot">「≈x%」是系统整体节能率（单项节能 × 占空调用电，推算值）。带「3D」的 4 条做全了；「文字」只有说明，3D 待做。</p>`;
  }

  // 节能拆解条：空调用电 100% → 这一项占 b% → 这一项自己省 a% → 系统约省 c%
  const breakdown = (p, item = "这一项") =>
    p.c == null
      ? `<div class="lib-card muted">原文没给节能指标${p.invest === "非节能需求" ? "（非节能需求：客户就要这个功能，不算回收期）" : ""}。</div>`
      : `<div class="lib-eq">
        <div class="lib-bar"><i style="width:100%"></i><span>空调用电 100%</span></div>
        <div class="lib-bar part"><i style="width:${p.b}%"><s style="width:${p.a}%"></s></i><span>${esc(item)}占 ${pct(p.b)}，自己省 ${pct(p.a)}</span></div>
        <div class="lib-formula"><b>${pct(p.a)}</b> × <b>${pct(p.b)}</b> ≈ 系统省 <b class="hl">${pct(p.c)}</b></div>
        <p class="lib-note">占的是空调用电，不是客户总用电；系统那个数是推算值，不是实测；几条不能直接相加（原文「${esc(p.raw)}」）。</p></div>`;
  const devList = (p) => (p.devices.length ? `<ul class="lib-devs">${p.devices.map((d) => `<li><b>${esc(d.name)}</b>${d.rule ? `<span>${esc(d.rule)}</span>` : `<span class="muted">原文没写配套原则</span>`}</li>`).join("")}</ul>` : `<div class="lib-card muted">原文没列设备。</div>`);
  const head = (p) => `<div class="lib-head"><span>${p.seq}　${esc(p.name)}</span></div>
    <div class="lib-crumbs">${esc(p.path.join(" › "))} · ${esc(p.invest)} · 原文第 ${esc(p.lines)} 行</div>`;

  function bomOf(seq) {
    return PLANS[seq].bom(S.qty[seq], wayKey(seq));
  }
  function renderDetail() {
    const p = INDEX.find((x) => x.seq === S.seq);
    if (!p) return (detail.innerHTML = "");
    if (!full(p.seq)) {
      const go = p.go === "D" ? `<button type="button" class="lib-btn" data-lib-go="D">去 D 楼看现有 3D 场景</button>` : "";
      detail.innerHTML = `${head(p)}${breakdown(p)}
        <div class="lib-sec">用什么 · 配套原则</div>${devList(p)}
        ${p.notes.length ? `<div class="lib-sec">原文备注</div><ul class="lib-devs">${p.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}
        <div class="lib-sec">在园区哪里</div><div class="lib-card">${esc(p.where)}<br><span class="muted">${p.empty ? "原文只有标题，内容待补充。" : "这一条只有文字说明，3D 演示待做。"}</span></div>${go}`;
      return;
    }
    const P = PLANS[p.seq];
    if (P.v2) return renderDetailV2(p, P);
    const nav = `<div class="lib-nav"><button type="button" class="lib-btn" data-lib-stage="${S.stage - 1}" ${S.stage <= 1 ? "disabled" : ""}>‹ 上一块</button><button type="button" class="lib-btn main" data-lib-stage="${S.stage + 1}" ${S.stage >= 6 ? "disabled" : ""}>下一块 ›</button></div>`;
    let body = "";
    if (S.stage === 1) body = `<div class="lib-card">${esc(P.before)}</div><p class="lib-note">画面：A 楼 B1 改造前的样子（原来的群控柜、群控传感器、桥架都先藏起来）。</p>`;
    if (S.stage === 2) body = `<div class="lib-sec">这条方案对现场的假设</div><ul class="lib-devs">${P.preset.map((t) => `<li>${esc(t)}</li>`).join("")}</ul><p class="lib-note">现场和假设不一样，配套数量到 ⑥ 里改。</p>`;
    if (S.stage === 3) body = `<div class="lib-sec">推荐产品（按 A 楼的台数）</div><ul class="lib-devs">${bomOf(p.seq).map(([n, q]) => `<li><b>${esc(n)} × ${q}</b><span>${esc(P.roles[n] ?? "")}</span></li>`).join("")}</ul>${P.gap ? `<p class="lib-note warn">${esc(P.gap)}</p>` : ""}<p class="lib-note">点底部产品卡片，镜头飞到它装的位置。绿色线是 485 通讯线，蓝色飞线是 4G 上云。</p>`;
    if (S.stage === 4) body = `<div class="lib-sec">安装步骤</div><ol class="lib-steps">${P.steps.map((s, i) => `<li class="${i < S.step ? "ok" : i === S.step ? "run" : ""}" data-lib-step="${i}">${esc(s.text)}</li>`).join("")}</ol><p class="lib-note">中上方「下一步」一步步装；点步骤也能直接跳过去。</p>`;
    if (S.stage === 5) body = `${breakdown(p, P.item)}<div class="lib-sec">怎么省下来的（示意）</div><div class="lib-card">${esc(P.fx.text)}</div>`;
    if (S.stage === 6) {
      const bom = bomOf(p.seq);
      body = `<div class="lib-sec">填你的项目</div><div class="lib-calc">${P.calc.map((c) => `<div class="lib-qrow"><span>${esc(c.label)}</span><span class="lib-stepper"><button type="button" data-lib-dec="${c.key}" aria-label="减一">−</button><input type="text" inputmode="numeric" value="${S.qty[p.seq][c.key]}" data-lib-qty="${c.key}" aria-label="${esc(c.label)}"><button type="button" data-lib-inc="${c.key}" aria-label="加一">+</button></span></div>`).join("")}</div>
        <div class="lib-sec">要买的</div><table class="lib-bom">${bom.map(([n, q, rule]) => `<tr><td><b>${esc(n)}</b></td><td class="q">× ${q}</td><td>${esc(rule)}</td></tr>`).join("")}</table>
        <p class="lib-note">默认数字是 A 楼的实际台数；配套原则照抄原文（W01L 手册写 1 台最多接 10 台同型号主机，按索引仍是每台主机一个）。</p>`;
    }
    detail.innerHTML = `${head(p)}<div class="lib-metric">${p.c != null ? `系统约省 <b>${pct(p.c)}</b>（${pct(p.a)} × ${pct(p.b)}，推算）` : ""}</div>
      <div class="lib-stagehead">${NUM[S.stage - 1]} ${STAGES[S.stage - 1]}</div>${body}${nav}`;
  }
  // 画面为主的方案（v2）：右侧只留方案名、系统约省、这一块一句话、上一块 / 下一块；⑥ 多一个填台数出清单
  function renderDetailV2(p, P) {
    const st = P.stages[S.stage];
    const nav = `<div class="lib-nav"><button type="button" class="lib-btn" data-lib-stage="${S.stage - 1}" ${S.stage <= 1 ? "disabled" : ""}>‹ 上一块</button><button type="button" class="lib-btn main" data-lib-stage="${S.stage + 1}" ${S.stage >= 6 ? "disabled" : ""}>下一块 ›</button></div>`;
    let more = "";
    if (S.stage === 4) more = `<div class="lib-progress"><i style="width:${((S.step + 1) / P.steps.length) * 100}%"></i></div><p class="lib-note">第 ${S.step + 1} / ${P.steps.length} 步</p>`;
    if (S.stage === 6) {
      const bom = bomOf(p.seq);
      more = `<div class="lib-calc">${P.calc.map((c) => `<div class="lib-qrow"><span>${esc(c.label)}</span><span class="lib-stepper"><button type="button" data-lib-dec="${c.key}" aria-label="减一">−</button><input type="text" inputmode="numeric" value="${S.qty[p.seq][c.key]}" data-lib-qty="${c.key}" aria-label="${esc(c.label)}"><button type="button" data-lib-inc="${c.key}" aria-label="加一">+</button></span></div>`).join("")}</div>
        <table class="lib-bom">${bom.map(([n, q, rule]) => `<tr><td><b>${esc(n)}</b></td><td class="q">× ${q}</td><td>${esc(rule)}</td></tr>`).join("")}</table>`;
    }
    detail.innerHTML = `<div class="lib-head"><span>${p.seq}　${esc(p.name)}</span></div>
      <div class="lib-crumbs">${esc(p.path.join(" › "))} · ${esc(p.invest)}</div>
      <div class="lib-metric">${p.c != null ? `系统约省 <b>${pct(p.c)}</b>` : `<b>${esc(p.invest)}</b> · 不算节能`}</div>
      <div class="lib-stagehead">${NUM[S.stage - 1]} ${STAGES[S.stage - 1]}</div>${S.stage >= 2 ? wayHtml(P, "lib-ways") : ""}<div class="lib-say">${esc(st.say)}</div>${tourHtml(st)}${more}${nav}`;
  }
  // 巡看：一块里要看好几处（例如 ③ 产品装在三个地方），镜头每隔 hold 秒自己走到下一处；点圆点直接去那一处
  const tourHtml = (st) => (st.tour ? `<div class="lib-tour">${st.tour.map((t, i) => `<button type="button" class="${i === S.tour.i ? "on" : ""}" data-lib-tour="${i}"><i></i>${esc(t.label)}</button>`).join("")}</div>` : "");
  function tourGo(i) {
    const st = PLANS[S.seq]?.stages?.[S.stage];
    if (!st?.tour?.[i]) return;
    S.tour = { i, t: 0, auto: S.tour.auto };
    LIB.tourI = i;
    detail.querySelectorAll("[data-lib-tour]").forEach((b, k) => b.classList.toggle("on", k === i));
    fly(st.tour[i].cam);
  }
  function renderStages() {
    const on = S.seq && full(S.seq);
    stages.hidden = !on;
    if (!on) return;
    stages.innerHTML = STAGES.map((t, i) => `<button type="button" class="lib-chip${S.stage === i + 1 ? " on" : i + 1 < S.stage ? " done" : ""}" data-lib-stage="${i + 1}"><span>${NUM[i]}</span>${t}</button>`).join("");
  }
  function renderGuide() {
    const P = S.seq && PLANS[S.seq];
    const fxGuide = LIB.open && P?.v2 && S.stage === 5;
    const on = LIB.open && P && (S.stage === 4 || fxGuide);
    guide.classList.toggle("on", !!on);
    if (!on) return;
    if (fxGuide) {
      guide.innerHTML = `<span class="g-n">⑤</span><div class="g-txt"><small>⑤ 节能效益 · 演示（数字是示意）</small>${esc(P.fx.text)}</div>
        <div class="g-btns"><button type="button" data-lib-replay>再放一遍</button><button type="button" data-lib-stage="6" class="main">配套数量 ›</button></div>`;
      return;
    }
    const s = P.steps[S.step];
    guide.innerHTML = `<span class="g-n">${S.step + 1}</span><div class="g-txt">${wayHtml(P, "g-ways")}<small>④ 安装过程${P.ways ? ` · ${WAY_NO[wayI(S.seq)]}「${esc(P.ways[wayI(S.seq)].name)}」` : ""} · 第 ${S.step + 1} / ${P.steps.length} 步</small>${esc(s.text)}</div>
      <div class="g-btns"><button type="button" data-lib-prev>上一步</button><button type="button" data-lib-next class="main">${S.step + 1 < P.steps.length ? "下一步" : "看节能效益 ›"}</button></div>`;
  }
  // 产品卡片角上标数量（⑥ 改了台数跟着变）
  X.onPanel((mode) => {
    if (!mode.lib || !S.seq || !full(S.seq)) return;
    const q = Object.fromEntries(bomOf(S.seq).map(([n, n2]) => [n, n2]));
    document.querySelectorAll("[data-kit] .pcard").forEach((b) => {
      b.querySelector(".lib-qty")?.remove();
      if (q[b.dataset.product] != null) b.insertAdjacentHTML("beforeend", `<em class="lib-qty">× ${q[b.dataset.product]}</em>`);
    });
  });

  // ---------- 聚焦：本条方案无关的东西虚化成半透明，标签收起（楼层标签、楼名留着认位置） ----------
  const GHOST = new THREE.MeshBasicMaterial({ color: "#dfe4ea", transparent: true, opacity: 0.13, depthWrite: false });
  const ghosted = new Map(), muted = [], hiddenFx = [];
  let ghostKey = null;
  const bb = new THREE.Box3(), cc = new THREE.Vector3();
  const inBox = (v, [a, b]) => v.x >= a[0] && v.x <= b[0] && v.y >= a[1] && v.y <= b[1] && v.z >= a[2] && v.z <= b[2];
  const inside = (v, regs) => regs.some((r) => inBox(v, r)) && !A.DROP.some((r) => inBox(v, r));
  // 管子：沿管子取一些点，有一段真在区域里才留着（只看包围盒的话，拐弯的长管子会被整根留下）；区域带颜色表的只留这些颜色的管子
  const pv = new THREE.Vector3();
  const pipeIn = (o, regs) => {
    const pos = o.geometry.attributes.position, hex = `#${o.material.color?.getHexString?.()}`.toLowerCase();
    const step = Math.max(1, Math.floor(pos.count / 160));
    for (const r of regs) {
      if (r[2] && !r[2].some((c) => c.toLowerCase() === hex)) continue;
      for (let i = 0; i < pos.count; i += step) if (inBox(pv.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld), r)) return true;
    }
    return false;
  };
  function unghost() {
    for (const [m, st] of ghosted) (m.material = st.mat), (m.castShadow = st.cast), delete m.userData.preGhost;
    ghosted.clear();
    for (const t of muted) (t.userData.hidden = false), (t.userData.ghostMuted = false);
    muted.length = 0;
    for (const o of hiddenFx) o.visible = true;
    hiddenFx.length = 0;
  }
  function ghost(regs) {
    unghost();
    const root = campus.CONT?.A;
    if (!regs || !root) return;
    const heroSet = A.hero();
    const isHero = (o) => {
      for (let x = o; x && x !== root; x = x.parent) if (x.userData.lib || heroSet.has(x)) return true;
      return false;
    };
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (o.isCSS2DObject) {
        const cls = o.element.classList;
        if (o.userData.hidden || (regs.length && cls.contains("tag-floor")) || cls.contains("campus-bldtag") || isHero(o)) return;
        if (!inside(o.getWorldPosition(cc), regs)) (o.userData.hidden = true), (o.userData.ghostMuted = true), muted.push(o);
        return;
      }
      if (!o.isMesh || o.material === GHOST || isHero(o)) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).getCenter(cc);
      if (!o.geometry.attributes.along && inside(cc, regs)) return; // 管子只按上面那条规则判断
      if (o.geometry.attributes.along && pipeIn(o, regs)) return; // 管子：有一段在区域里就留着
      if (o.material?.isShaderMaterial) { // 送风流线这类：直接藏
        if (o.visible) (o.visible = false), hiddenFx.push(o);
        return;
      }
      ghosted.set(o, { mat: o.material, cast: o.castShadow });
      o.userData.preGhost = o.material; // ⑥ 复制主机时用原来的材质
      o.material = GHOST;
      o.castShadow = false;
    });
  }

  // 11-09 会议：要讲清「客户总用电 → 空调用电 → 这一项用电 → 省多少」。左边四根条一层套一层（空调占总用电多少每个项目不一样，条长只是示意），右边算式
  const AC_W = 62;
  const bannerHtml = (p, P) => p.c == null ? "" : `<div class="lib-nest">
      <div><i style="width:100%"></i><span>客户总用电</span></div>
      <div class="ac"><i style="width:${AC_W}%"></i><span>空调用电（算 100%）</span></div>
      <div class="it"><i style="width:${(AC_W * p.b) / 100}%"></i><span>${esc(P.item)} 占 ${pct(p.b)}</span></div>
      <div class="sv"><i style="width:max(3px, ${(AC_W * p.b * p.a) / 10000}%)"></i><span>省下 ${pct(p.a)} → 空调用电少 ${pct(p.c)}</span></div></div>
    <div class="lib-eqn"><div><span>${esc(P.item)}自己省 <b>${pct(p.a)}</b></span><i>×</i><span>占空调用电 <b>${pct(p.b)}</b></span><i>≈</i><span class="hl">空调用电省 <b>${pct(p.c)}</b></span></div>
      <small>省的是空调用电的 ${pct(p.c)}，不是客户总用电的；推算值，不是实测；几条不能直接相加</small></div>`;

  // ---------- 状态 ----------
  // 两块面板中间空出来的那块屏幕（左目录右边、右详情左边、中上方引导框下面、底部面板上面；⑤ 再让开节能横条）
  function freeRect() {
    const W = innerWidth, H = innerHeight, m = 22;
    const on = (el) => el.classList.contains("on") && el.getBoundingClientRect();
    const tr = on(tree), dr = on(detail), gr = on(guide);
    let y1 = panel.getBoundingClientRect().top;
    if (S.stage === 5) y1 = Math.min(y1, H - 196 - 118);
    return { x0: (tr ? tr.right : 0) + m, x1: (dr ? dr.left : W) - m, y0: Math.max(gr ? gr.bottom : 0, 150) + m, y1: y1 - m };
  }
  // 镜头：从 dir 方向看，把 box 里的东西正好放进空出来的那块屏幕（照 campus.js 的 viewFor 迭代）
  function fitView({ box, dir, pad = 1.06 }) {
    const W = innerWidth, H = innerHeight, want = freeRect();
    const cam = X.camera.clone();
    const corners = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(new THREE.Vector3(x, y, z));
    const d = new THREE.Vector3(...dir).normalize();
    const T = box.getCenter(new THREE.Vector3());
    let D = box.getSize(new THREE.Vector3()).length() * 1.8 + 0.6;
    const f = H / 2 / Math.tan((cam.fov * Math.PI) / 360);
    const p = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
    for (let it = 0; it < 60; it++) {
      cam.position.copy(T).addScaledVector(d, D);
      cam.lookAt(T);
      cam.updateMatrixWorld(true);
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const c of corners) {
        p.copy(c).project(cam);
        const sx = ((p.x + 1) / 2) * W, sy = ((1 - p.y) / 2) * H;
        (x0 = Math.min(x0, sx)), (x1 = Math.max(x1, sx)), (y0 = Math.min(y0, sy)), (y1 = Math.max(y1, sy));
      }
      const k = Math.max((x1 - x0) / (want.x1 - want.x0), (y1 - y0) / (want.y1 - want.y0)) * pad;
      D = Math.max(0.5, D * (1 + (k - 1) * 0.6));
      right.setFromMatrixColumn(cam.matrixWorld, 0);
      up.setFromMatrixColumn(cam.matrixWorld, 1);
      T.addScaledVector(right, ((((x0 + x1) / 2 - (want.x0 + want.x1) / 2) * D) / f) * 0.6).addScaledVector(up, ((-((y0 + y1) / 2 - (want.y0 + want.y1) / 2) * D) / f) * 0.6);
    }
    return [cam.position.toArray(), T.toArray()];
  }
  const fly = (k) => {
    if (A.VIEW?.[k]) CAM[k] = fitView(A.VIEW[k]()); // 每次现算：模型是陆续加载的，面板高度也会变
    if (!CAM[k]) return;
    S.cam = k;
    if (window.__libSnap) X.camera.position.set(...CAM[k][0]), X.controls.target.set(...CAM[k][1]), X.controls.update(); // 自测用：镜头直接到位
    X.flyTo(...CAM[k]);
  };
  function apply({ move = true } = {}) {
    const P = S.seq && PLANS[S.seq];
    useWay(P);
    LIB.plan = P || null;
    LIB.installed = new Set();
    LIB.anim = new Set();
    LIB.preview = false;
    LIB.handOn = false;
    if (P?.v2) {
      // 画面为主：每一块 / 每一步自己写出现什么、开哪个柜门、镜头去哪
      const all = P.steps.flatMap((x) => x.show);
      let keys, doors, cam;
      if (S.stage === 4) {
        const x = P.steps[S.step];
        keys = P.steps.slice(0, S.step + 1).flatMap((y) => y.show);
        LIB.anim = new Set(x.show); // 这一步的东西按时间装上，前面几步的直接摆好
        LIB.handOn = S.step >= P.steps.findIndex((y) => y.hand) && P.steps.some((y) => y.hand) && S.step < P.steps.length - 1;
        ({ doors, cam } = x);
      } else {
        const st = P.stages[S.stage];
        keys = [...(S.stage >= 5 ? all : []), ...st.keys];
        ({ doors, cam } = st);
        LIB.preview = !!st.preview;
      }
      keys.forEach((k) => LIB.installed.add(k));
      for (const k of P.stages[S.stage].hide ?? []) LIB.installed.delete(k); // 这一块不要的件（例如 ⑥ 只看主机一排，水泵、客房的线先收起）
      LIB.fx = !!P.stages[S.stage].fx;
      if (LIB.fx) LIB.fxT = 0;
      LIB.stage = S.stage;
      LIB.rowN = S.qty[S.seq].chillers ?? 2;
      LIB.qty = S.qty[S.seq]; // ⑥ 填的数（方案的 tick 按它加减三维里的设备）
      const tour = S.stage !== 4 && P.stages[S.stage].tour;
      S.tour = { i: 0, t: 0, auto: !!tour };
      LIB.tourI = 0;
      if (tour) cam = tour[0].cam;
      LIB.preview = false;
      // 柜门：doors 里写门名（A.DOORS：c1 / c2 主机控制柜、duty4 配电室 4# 柜、pbox 水泵控制箱，方案文件可用 ctx.door(名, 柜) 再登记）
      const open = new Set(doors);
      const named = new Set(Object.values(A.DOORS ?? {}));
      for (const [name, cab] of Object.entries(A.DOORS ?? {})) X.toggle(cab, open.has(name));
      for (const [cab] of A.CABS) if (!named.has(cab)) X.toggle(cab, false);
      if (A.DUTY4 && !named.has(A.DUTY4)) X.toggle(A.DUTY4, false);
      const gk = P.stages[S.stage].row ? "row" : "plan";
      if (ghostKey !== gk) ghost(gk === "row" ? [] : A.REGIONS[S.seq]), (ghostKey = gk);
      banner.innerHTML = bannerHtml(INDEX.find((x) => x.seq === S.seq), P);
      renderTree();
      renderDetail();
      renderStages();
      renderGuide();
      X.refreshPanel();
      if (move) fly(cam);
      return;
    }
    if (P) {
      const keys = (n) => P.steps.slice(0, n).flatMap((s) => s.show);
      if (S.stage === 3 || S.stage >= 5) keys(P.steps.length).forEach((k) => LIB.installed.add(k));
      if (S.stage === 4) keys(S.step + 1).forEach((k) => LIB.installed.add(k));
      LIB.fx = S.stage === 5;
      if (LIB.fx) LIB.installed.add("fx"); // 效果读数（出水温度、频率、温差）
      banner.innerHTML = bannerHtml(INDEX.find((x) => x.seq === S.seq), P);
      for (const [cab, key] of A.CABS) X.toggle(cab, LIB.installed.has(key)); // 装上了就开着门
      if (A.DUTY4) X.toggle(A.DUTY4, S.stage === 2 && (S.seq === 3 || S.seq === 4)); // 预设场景：打开 4# 柜看原有变频器
      if (move) fly(S.stage === 1 ? P.beforeCam : S.stage === 2 ? P.presetCam : S.stage === 4 ? P.steps[S.step].cam : S.stage === 5 ? P.fx.cam : "b1");
    } else LIB.fx = false;
    renderTree();
    renderDetail();
    renderStages();
    renderGuide();
    X.refreshPanel();
  }
  function select(seq) {
    S.seq = seq;
    S.stage = 1;
    S.step = 0;
    const p = INDEX.find((x) => x.seq === seq);
    ghost(full(seq) ? A.REGIONS[seq] : null);
    ghostKey = "plan";
    OPEN.add(p.path.join(" › "));
    X.setMode(full(seq) ? PLANS[seq].mode : LIB_MODE.base);
    apply({ move: full(seq) });
    if (!full(seq)) {
      if (p.go === "A") fly("b1");
      if (p.go === "A2") X.flyTo([-6.0, 7.2, 6.0], [-9.0, 5.2, -1.0]);
      if (p.go === "A3") fly("rooms");
    }
  }
  function setStage(n) {
    if (!S.seq || !full(S.seq) || n < 1 || n > 6) return;
    S.stage = n;
    S.step = 0;
    apply();
  }
  function setWay(i) {
    const P = S.seq && PLANS[S.seq];
    if (!P?.ways?.[i]) return;
    S.way[S.seq] = i;
    if (S.stage === 4) S.step = 0;
    apply();
  }
  function setStep(k) {
    const P = PLANS[S.seq];
    if (k < 0) return setStage(3);
    if (k >= P.steps.length) return setStage(5);
    S.stage = 4;
    S.step = k;
    apply();
  }
  const setRetro = (hide) => {
    for (const o of retro) {
      if (o.isCSS2DObject) o.userData.hidden = hide;
      else {
        o.visible = !hide;
        o.traverse((c) => c.isCSS2DObject && (c.userData.hidden = hide)); // 父件藏了标签不会跟着藏（CSS2D 照样画子标签），要单独藏：例如冷机机壳上的振动 / 噪声传感器牌
      }
    }
  };
  // seq：直接打开第几条（首页方案库跳过来时网址带 lib=N，见 main.js）；不给就是上次看的那条
  function open(seq) {
    if (LIB.open) return;
    LIB.open = true;
    document.body.classList.add("lib-open");
    tree.classList.add("on");
    detail.classList.add("on");
    setRetro(true);
    fit();
    select(INDEX.some((x) => x.seq === seq) ? seq : S.seq ?? 1);
  }
  function close({ toA = true } = {}) {
    if (!LIB.open) return;
    LIB.open = false;
    LIB.installed = new Set();
    LIB.fx = false;
    LIB.plan = null;
    document.body.classList.remove("lib-open", "lib-near");
    tree.classList.remove("on");
    detail.classList.remove("on");
    guide.classList.remove("on");
    stages.hidden = true;
    if (A.DUTY4) X.toggle(A.DUTY4, false);
    for (const [cab] of A.CABS) X.toggle(cab, false);
    unghost();
    ghostKey = null;
    setRetro(false);
    X.setMode(1);
    if (toA) campus.setFocus("A");
  }
  // 左右两块面板高度：底部面板上沿以上
  function fit() {
    const top = panel.getBoundingClientRect().top;
    tree.style.maxHeight = `${Math.max(200, top - tree.getBoundingClientRect().top - 14)}px`;
    detail.style.maxHeight = `${Math.max(200, top - 76 - 14)}px`;
  }
  // 底部面板上沿：右侧园区面板（A 楼 · 水机系统）按它限高，不压住底部面板的「收起」（产品多时底部面板会变成两行）
  const panelTop = () => document.documentElement.style.setProperty("--fs-panel-top", `${Math.round(panel.getBoundingClientRect().top)}px`);
  panelTop();
  addEventListener("resize", () => (panelTop(), LIB.open && fit()));
  new ResizeObserver(() => (panelTop(), LIB.open && fit())).observe(panel);

  // ---------- 点击 ----------
  // 捕获阶段：在方案库里点了楼号条 / 楼名（会换楼或回园区），先退出方案库，再让园区照常处理
  document.addEventListener("click", (e) => {
    if (LIB.open && (e.target.closest(".campus-bar [data-go]") || e.target.closest(".campus-bldtag"))) close({ toA: false });
  }, true);
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (t.closest("[data-lib-close]")) return close();
    if (t.closest("[data-lib-fold]")) {
      S.treeFolded = !S.treeFolded;
      renderTree();
      if (S.cam) fly(S.cam); // 空出来的地方变了，镜头重新取景
      return;
    }
    const g = t.closest("[data-group]");
    if (g) return OPEN.has(g.dataset.group) ? OPEN.delete(g.dataset.group) : OPEN.add(g.dataset.group), renderTree();
    const it = t.closest("[data-seq]");
    if (it && tree.contains(it)) return select(Number(it.dataset.seq));
    const st = t.closest("[data-lib-stage]");
    if (st && !st.disabled) return setStage(Number(st.dataset.libStage));
    const wy = t.closest("[data-lib-way]");
    if (wy) return setWay(Number(wy.dataset.libWay));
    const sp = t.closest("[data-lib-step]");
    if (sp) return setStep(Number(sp.dataset.libStep));
    if (t.closest("[data-lib-replay]")) return void (LIB.fxT = 0);
    const td = t.closest("[data-lib-tour]");
    if (td) return (S.tour.auto = false), tourGo(Number(td.dataset.libTour));
    if (t.closest("[data-lib-next]")) return setStep(S.step + 1);
    if (t.closest("[data-lib-prev]")) return setStep(S.step - 1);
    const go = t.closest("[data-lib-go]");
    if (go) return close({ toA: false }), campus.setFocus(go.dataset.libGo);
  });
  // 配套数量：改台数只刷清单和卡片角标，不重画输入框（免得打字时丢焦点）
  function setQty(key, v, inp) {
    const spec = PLANS[S.seq].calc.find((c) => c.key === key) ?? {};
    S.qty[S.seq][key] = Math.max(spec.min ?? 0, Math.min(spec.max ?? 999, Math.round(Number(v) || 0)));
    const changed = S.qty[S.seq][key] !== LIB.qty?.[key + "_shown"];
    if (key === "chillers") LIB.rowN = S.qty[S.seq][key];
    LIB.qty = S.qty[S.seq];
    // 台数变了，镜头跟着把这一排框进来：calc 里写了 cam 就去那个镜头（例如改房间数去看客房），没写就按当前镜头重新取景
    if (S.stage === 6 && changed) {
      LIB.qtyKey = key;
      const want = spec.cam ?? (key === "chillers" ? "row" : S.cam);
      if (want) fly(want);
    }
    if (inp && inp.value !== String(S.qty[S.seq][key])) inp.value = S.qty[S.seq][key];
    const bom = bomOf(S.seq);
    detail.querySelector(".lib-bom").innerHTML = bom.map(([n, q, rule]) => `<tr><td><b>${esc(n)}</b></td><td class="q">× ${q}</td><td>${esc(rule)}</td></tr>`).join("");
    X.refreshPanel();
  }
  detail.addEventListener("input", (e) => {
    const inp = e.target.closest("[data-lib-qty]");
    if (!inp || !S.seq) return;
    inp.value = inp.value.replace(/\D/g, "").slice(0, 3);
    setQty(inp.dataset.libQty, inp.value, null);
  });
  detail.addEventListener("change", (e) => { // 输完（失焦 / 回车）再把超出范围的数字改回去
    const inp = e.target.closest("[data-lib-qty]");
    if (inp && S.seq) setQty(inp.dataset.libQty, inp.value, inp);
  });
  detail.addEventListener("click", (e) => {
    const b = e.target.closest("[data-lib-inc],[data-lib-dec]");
    if (!b || !S.seq) return;
    const key = b.dataset.libInc ?? b.dataset.libDec;
    const step = PLANS[S.seq].calc.find((c) => c.key === key)?.step ?? 1; // calc 里可写 step（例如点位数一次加减 100）
    setQty(key, S.qty[S.seq][key] + (b.dataset.libInc ? step : -step), detail.querySelector(`[data-lib-qty="${key}"]`));
  });

  // 每帧开关方案库的件；出错只提醒一次，不让整个场景停下（帧循环里抛错会停掉后面所有刷新）
  let warned = false, floorT = 0;
  X.onFrame((dt, r, st) => {
    const P = S.seq && PLANS[S.seq];
    banner.classList.toggle("on", !!(LIB.open && P && S.stage === 5 && (P.v2 ? LIB.fxDone : true) && banner.innerHTML));
    // 近景时收起楼层牌（会被画面边缘、面板切成碎片）
    const near = LIB.open && X.camera.position.distanceTo(X.controls.target) < 11;
    if (document.body.classList.contains("lib-near") !== near) document.body.classList.toggle("lib-near", near);
    // 远景时：楼层牌碰到画面边缘、或压在左右面板、引导框、节能横条、场景按钮那一排上的，单独收起（只剩半截字时看着像碎片）。
    // 不在方案库里时也照做（园区、进楼看系统时右侧是园区面板）
    if ((floorT += dt) > 0.25) { // 近景也查（次要牌 tag-dim 近景里也会被面板切）
      floorT = 0;
      const W = innerWidth, H = innerHeight;
      const boxes = [tree, detail, guide, banner, panel, ...document.querySelectorAll(".demo-hud.on")].filter((el) => el === panel || el.classList.contains("on")).map((el) => el.getBoundingClientRect());
      const hit = (r, b) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top;
      for (const el of document.querySelectorAll(".tag-floor, .tag-dim")) {
        el.classList.remove("lib-cut");
        if (el.style.display === "none") continue;
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const topBar = (document.querySelector(".campus-bar")?.getBoundingClientRect().bottom ?? 240) + 6; // 场景按钮那一排以上是标题区
        if (r.left < 4 || r.right > W - 4 || r.top < topBar || r.bottom > H - 4 || boxes.some((b) => hit(r, b))) el.classList.add("lib-cut");
      }
    }
    const tour = LIB.open && P?.v2 && S.stage !== 4 && P.stages[S.stage]?.tour;
    if (tour && S.tour.auto && S.tour.i < tour.length - 1 && (S.tour.t += dt) > (tour[S.tour.i].hold ?? 3.2)) tourGo(S.tour.i + 1);
    try {
      A.tick(dt, st.mode);
    } catch (err) {
      if (!warned) console.warn("方案库每帧更新出错，已跳过：", err), (warned = true);
    }
  });
  X.controls.addEventListener?.("start", () => { if (S.tour) S.tour.auto = false; }); // 自己拖动镜头了，巡看停下
  window.__lib = { open, close, select, setStage, setStep, setWay, tourGo, S, LIB };
  return { open, close };
}
