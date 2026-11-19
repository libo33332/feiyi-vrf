// 方案库播放条（2026-11-11 照 01 exhibits/new-build/plan-library.js 复制改的，只要底部讲解条，不复制 01 的场景）。
// 网址带 lib=N 打开本场景方案库第 N 条：场景原来的底部面板换成讲解条——左右两个圆按钮翻块（键盘 ← →，④ 里一步一步翻）、
// 中间这一块讲什么、方式一 / 方式二切换、产品小卡、下面 ①～⑥ 进度、⑥ 填台数出清单；⑤ 讲解条上面一条节能横条。
// 不带 lib 就是原来的场景，这里什么都不做。
// 首页联动的约定（docs/方案库拆解分工-20261111.md 三）：window.__lib = { open, close, select, setStage, setStep, setWay, S, LIB }，
//   ⑥ 的台数框 .lib-calc 里的 <input data-lib-qty="key">，改值发 change 生效。名字别改。
// 每条方案写在 plans/vN.js：{ name, invest, metric, item, products, stages, steps 或 ways, calc, bom, cam }。

const STAGES = ["原本状态", "预设场景", "推荐产品", "安装过程", "节能效益", "配套数量"];
const NUM = ["①", "②", "③", "④", "⑤", "⑥"];
const WAY_NO = ["方式一", "方式二", "方式三"];
const pct = (v) => `${+Number(v).toFixed(2)}%`;
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// 方案库运行状态：open 开着没有；plan 当前方案；stage 第几块；step ④ 第几步；way 当前装法 key；qty ⑥ 填的数
export const LIB = { open: false, plan: null, stage: 1, step: 0, way: null, qty: {} };

// PLANS：{ 序号: 方案 }；fly(cam)：镜头去哪（cam 是方案里写的镜头名，场景自己认）；onChange()：块 / 步 / 装法 / 台数变了，场景按 LIB 刷三维
export function mountLibrary({ PLANS, fly = () => {}, onChange = () => {}, onPlay = () => {} }) {
  const S = { seq: null, stage: 1, step: 0, qty: {}, way: {}, tab: {}, ch: {}, tray: {}, mount: {}, sub: {}, picked: {} };
  const SHOW = { on: false, run: 0 }; // 「▶ 播放演示」在播吗 // picked：这条方案选过布置方式没有（11-19 用户：一开始底部只有选择项，选完才出讲解条）
  for (const [seq, p] of Object.entries(PLANS)) S.qty[seq] = Object.fromEntries(p.calc.map((c) => [c.key, c.def]));

  // ---------- 装法：ways: [{ key, name, steps, stages: { n: {...} }, products }]，选中的装法盖在方案上 ----------
  const wayI = (seq) => Math.min(S.way[seq] ?? 0, (PLANS[seq]?.ways?.length ?? 1) - 1);
  const wayOf = (seq) => PLANS[seq]?.ways?.[wayI(seq)] ?? null;
  // choice（11-19 开会后用户定）：点「原本状态」先弹框选「集中 / 分布」，选中的那一项（opts[i]）可以盖 stages、products、bom；记在 S.ch[方案号]
  const chOf = (P) => P?.choice?.opts?.[S.ch[S.seq] ?? 0] ?? null;
  const thenOf = (P, o) => o?.then ?? P?.choice?.opts?.find((x) => x.key === o?.thenFrom)?.then ?? []; // 混合：后面两步照集中
  const subStg = (P, n) => { const k = chOf(P)?.subStages?.[S.sub[S.seq] ?? 0]; return k && n !== 1 && n !== 6 ? P.choice.opts.find((o) => o.key === k)?.stages?.[n] : null; }; // 混合选了 S75G：这几块用分布的
  const stageOf = (P, n) => ({ ...P.stages?.[n], ...wayOf(S.seq)?.stages?.[n], ...P.tabStages?.[S.tab[S.seq] ?? 0]?.[n], ...chOf(P)?.stages?.[n], ...subStg(P, n) }); // tabStages：右上角选第几个 tab 时，替换某几块的文字 / 小步骤（11-18 室内取电）
  const stepsOf = (P) => wayOf(S.seq)?.steps ?? P.steps ?? [];
  const productsOf = (P) => chOf(P)?.products ?? wayOf(S.seq)?.products ?? P.products ?? [];
  // 这一条有哪几块：方案写 blocks: [1, 3, 5] 只出这几块（11-11 用户：38 只留 原本状态 / 推荐产品 / 节能效益），不写就是 ①～⑥
  const blocksOf = (P) => P.blocks ?? [1, 2, 3, 4, 5, 6];
  const hasBlock = (P, n) => blocksOf(P).includes(n);
  const nextBlock = (P, n, d) => blocksOf(P)[blocksOf(P).indexOf(n) + d];
  // 第 3 条传感器联动（11-13 用户）：「人在传感器 / 门磁」切换放在讲解条右上角，每一块都出（waysAll），不写「方式一」（wayNo: false）
  const wayHtml = (P) => (P.ways ? `<div class="lib-ways">${P.ways.map((w, i) => `<button type="button" class="${i === wayI(S.seq) ? "on" : ""}" data-lib-way="${i}">${P.wayNo === false ? "" : `<b>${WAY_NO[i]}</b>`}${esc(w.name)}</button>`).join("")}</div>` : "");
  const calcOf = (P) => P.calc.filter((c) => (!c.way || c.way === wayOf(S.seq)?.key) && (!c.ch || c.ch === chOf(P)?.key)).map((c) => ({ ...c, label: chOf(P)?.calcLabels?.[c.key] ?? c.uiLabel ?? c.label })); // calc 写了 way 的只在这个装法里出

  // ---------- 界面：就是场景原来的底部面板，方案库里换个排法 ----------
  const panel = document.querySelector("[data-panel]");
  const kit = panel.querySelector("[data-kit]");
  const stages = document.createElement("div");
  stages.className = "lib-stages";
  stages.hidden = true;
  const detail = document.createElement("div");
  detail.className = "lib-pbody";
  const roundBtn = (cls, data, text, label) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `lib-round ${cls}`;
    b.dataset[data] = "";
    b.textContent = text;
    b.setAttribute("aria-label", label);
    return b;
  };
  const prevBtn = roundBtn("lib-prev", "libBack", "‹", "上一块");
  const nextBtn = roundBtn("lib-next", "libFwd", "›", "下一块");
  panel.insertBefore(stages, kit);
  panel.append(prevBtn, detail, nextBtn);
  // ⑤ 节能效益：讲解条上面一条横条「单项省 a% × 占空调用电 b% ≈ 系统省 c%」
  const banner = document.createElement("div");
  banner.className = "lib-banner";
  document.body.append(banner);

  // ⑤ 节能效益：照《方案库索引》的「效果指标（拆解）」排（11-12 用户：参考方案库索引）——
  //   单项节能比例 × 该单项占系统能耗（带占比条）= 系统整体节能率 · 换算值；下面一行原文写法、指标所在行、口径说明
  const bannerHtml = (P) => {
    const m = P.metric;
    if (!m) return "";
    return `<div class="lib-mx">
      <div class="lib-mx-eq">
        <div class="mi"><small>单项节能比例</small><b>${pct(m.a)}</b><em>${esc(P.item)}自身能耗</em></div>
        <span class="mop">×</span>
        <div class="mi"><small>该单项占系统能耗</small><b>${pct(m.b)}</b><div class="sharebar"><i style="width:${Math.min(100, m.b)}%"></i></div></div>
        <span class="mop">=</span>
        <div class="mi result"><small>系统整体节能率 · 换算值</small><b>${pct(m.c)}</b></div>
      </div>
      <div class="lib-mx-raw">${m.raw ? `<span>原文写法 <code>${esc(m.raw)}</code></span>` : ""}${m.line ? `<span>指标所在行 L${m.line}</span>` : ""}<span class="ok">口径已确认</span><span class="calc">${pct(m.c)} 为按口径换算的推算值，非原文数值，也不是实测；不同方案不能直接相加</span></div>
    </div>`;
  };

  const bomOf = (seq) => (PLANS[seq].choice?.opts?.[S.ch[seq] ?? 0]?.bom ?? PLANS[seq].bom)(S.qty[seq], wayOf(seq)?.key ?? null);
  const bomRows = (seq) => bomOf(seq).map(([n, q, rule]) => `<b>${esc(n)}</b><span class="q">× ${q}</span><span>${esc(rule)}</span>`).join("");

  // 产品小卡（图 + 型号 + 数量），场景每次重画底部面板时也调这个（见 main.js renderBottom）
  function renderKit() {
    const P = S.seq && PLANS[S.seq];
    if (!P) return void (kit.innerHTML = "");
    const q = Object.fromEntries(bomOf(S.seq).map(([n, n2]) => [n, n2]));
    const was = renderKit.q ?? {}; // 数量变了跳一下（11-12 用户：加 A03FG 看不出来）
    renderKit.q = q;
    kit.innerHTML = productsOf(P).map((name) => `<button type="button" class="pcard${chOf(P)?.prodSub?.[name] != null && chOf(P).prodSub[name] === (S.sub[S.seq] ?? 0) ? " on" : ""}" data-product="${name}" title="${name}"><img src="${P.thumbs?.[name] ?? `../../thumbs/${name.replace(/\//g, "_")}.png`}" alt=""><span>${name}</span>${q[name] != null ? `<em class="lib-qty${was[name] != null && was[name] !== q[name] ? " bump" : ""}">× ${q[name]}</em>` : ""}${P.noLink?.includes(name) ? "" : `<a href="../../products/?id=${encodeURIComponent(name)}" aria-label="${name} 产品详情">↗</a>`}</button>`).join("") // thumbs：方案自己给的缩略图；noLink：产品库里没有的不出 ↗
;
  }

  let tabHtml0 = "";
  function renderPlayer() {
    const P = S.seq && PLANS[S.seq];
    const need = !!(P?.choice && !S.picked[S.seq]);
    panel.classList.toggle("lib-picking", need);
    if (need) {
      stages.hidden = prevBtn.hidden = nextBtn.hidden = true;
      const c = P.choice, ord = (c.order ?? []).map((k) => c.opts.findIndex((o) => o.key === k)).filter((i) => i >= 0);
      detail.innerHTML = `<div class="lib-pick"><b>${esc(c.title ?? "选择布置方式")}</b><div class="lib-pick-opts">${(ord.length ? ord : c.opts.map((_, i) => i)).map((i) => { const o = c.opts[i]; return `<button type="button" data-lib-pre="${i}" ${o.disabled ? "disabled" : ""}><b>${esc(o.name)}</b><small>${esc(o.note ?? "")}</small></button>`; }).join("")}</div></div>`;
      return;
    }
    stages.hidden = !P;
    prevBtn.hidden = nextBtn.hidden = !P;
    if (!P) return void (detail.innerHTML = "");
    const st = stageOf(P, S.stage);
    const steps = stepsOf(P), n = Math.max(1, steps.length);
    const list = blocksOf(P), at = list.indexOf(S.stage);
    const nameOf = (k) => P.names?.[k] ?? STAGES[k - 1]; // 方案可以改块名（11-17 集中控制：第 4 块叫「预设安装」）
    let eye = `${NUM[at]} ${nameOf(S.stage)} · ${at + 1} / ${list.length}`;
    let say = st.say ?? "";
    let more = "";
    if (S.stage === 4 && steps.length) (eye += ` · 第 ${S.step + 1} / ${n} 步`), (say = steps[S.step].text);
    if (S.stage === 6)
      more += `<div class="lib-calc">${calcOf(P).map((c) => `<div class="lib-qrow"><span>${esc(c.label)}</span><span class="lib-stepper"><button type="button" data-lib-dec="${c.key}" aria-label="减一">−</button><input type="text" inputmode="numeric" value="${S.qty[S.seq][c.key]}" data-lib-qty="${c.key}" aria-label="${esc(c.label)}"><button type="button" data-lib-inc="${c.key}" aria-label="加一">+</button></span></div>`).join("")}</div>
        <div class="lib-bom">${bomRows(S.seq)}</div>`;
    // 右上角切换（11-13 用户：底部右上角一个切换按钮区分预警动画和分户计费）：方案写 tab: "名字"，同一组（tabGroup）的方案排成一排，点了换方案
    //   11-13 改：方案库目录里集中控制、分户计费是分开的两条，各自打开时右上角只显示自己这一条，不再互相切换
    //   11-18 用户：同一条方案里也能有几种做法（tabs: ["集中控制（室外取电）", "集中控制（室内取电）"]），右上角排成一排点着切换，当前选中的记在 S.tab[方案号]
    // 11-19 用户：右上角「室外取电 / 室内取电」删掉，换成「上一步」——回到布置方式选择的最后一步（已选的都保留，还能再往前退）
    if (P.choice) tabHtml0 = ""; // 11-19 用户：右上角的「上一步」也删掉，什么都不放
    const mt = chOf(P)?.tabs; // 布置方式自己的 tab（混合：配电室 / 分布（S75G）；分布：只显示「分布（S75G）」）
    const tabHtml = P.choice ? tabHtml0 : mt ? (mt.length > 1 ? `<div class="lib-ways lib-tabs">${mt.map((x, i) => `<button type="button" data-lib-mt="${i}" class="${(S.sub[S.seq] ?? 0) === i ? "on" : ""}">${esc(x)}</button>`).join("")}</div>` : `<div class="lib-ways lib-tabs"><span class="on">${esc(mt[0])}</span></div>`)
      : P.tabs?.length > 1
      ? `<div class="lib-ways lib-tabs">${P.tabs.map((x, i) => `<button type="button" data-lib-tab="${i}" class="${(S.tab[S.seq] ?? 0) === i ? "on" : ""}">${esc(x)}</button>`).join("")}</div>`
      : P.tab ? `<div class="lib-ways lib-tabs"><span class="on">${esc(P.tab)}</span></div>` : "";
    const showBtn = `<button type="button" class="lib-showbtn${SHOW.on ? " on" : ""}" data-lib-show>${SHOW.on ? "■ 停止演示" : "▶ 播放演示"}</button>${P.choice ? '<button type="button" class="lib-rechoose" data-lib-rechoose>重新选择</button>' : ""}`;
    detail.innerHTML = `<div class="lib-eye"><span>${eye}</span>${showBtn}${tabHtml}${S.stage >= 2 || P.waysAll ? wayHtml(P) : ""}</div><p class="lib-say">${esc(say)}</p>${subHtml(st)}${more}`;
    prevBtn.disabled = at <= 0 && !(S.stage === 4 && S.step > 0);
    nextBtn.disabled = at >= list.length - 1 && !(S.stage === 4 && S.step + 1 < n);
    prevBtn.title = S.stage === 4 && S.step > 0 ? "上一步（←）" : "上一块（←）";
    nextBtn.title = S.stage === 4 && S.step + 1 < n ? "下一步（→）" : at < list.length - 1 ? `下一块：${nameOf(list[at + 1])}（→）` : "";
    stages.style.gridTemplateColumns = `repeat(${list.length}, minmax(0, 1fr))`;
    stages.innerHTML = list.map((k, i) => {
      const fill = i < at ? 100 : i > at ? 0 : k === 4 ? Math.round(((S.step + 1) / n) * 100) : 100;
      return `<button type="button" class="lib-chip${S.stage === k ? " on" : i < at ? " done" : ""}" data-lib-stage="${k}" style="--p:${fill}%"><span>${NUM[i]}</span>${nameOf(k)}</button>`;
    }).join("");
  }

  // 动画分步骤（11-17 用户：把动画的每一步都分步骤在下面 UI 显示）：方案写 stages[n].substeps: ["…", …]；场景播到第 i 步调 __lib.setSub(i)
  let subAt = -1;
  const subHtml = (st) => (st.substeps ? `<ol class="lib-sub-steps">${st.substeps.map((t, i) => `<li class="${i < subAt ? "done" : i === subAt ? "on" : ""}" data-lib-sub="${i}" title="从这一步开始播"><i>${i + 1}</i>${esc(t.split("|").pop())}</li>`).join("")}</ol>` : "");
  function setSub(i, forward = false) {
    if (forward && i < subAt) return;
    subAt = i;
    detail.querySelectorAll(".lib-sub-steps li").forEach((li, k) => { li.classList.toggle("on", k === i); li.classList.toggle("done", k < i); });
  }
  function apply({ move = true } = {}) {
    subAt = -1;
    const P = S.seq && PLANS[S.seq];
    Object.assign(LIB, { plan: P || null, stage: S.stage, step: S.step, way: P ? wayOf(S.seq)?.key ?? null : null, qty: P ? S.qty[S.seq] : {}, tab: P?.tabs ? P.tabs[S.tab[S.seq] ?? 0] : P?.tab ?? null, ch: chOf(P)?.key ?? null, sub: S.sub[S.seq] ?? 0, tray: S.tray[S.seq] ?? "share", mount: S.mount[S.seq] ?? "stand", st: P ? stageOf(P, S.stage) : null });
    banner.innerHTML = P ? bannerHtml(P) : "";
    banner.classList.toggle("on", !!(LIB.open && P && S.stage === 5 && banner.innerHTML));
    if (P && LIB.ch !== apply.ch) { apply.ch = LIB.ch; try { window.parent !== window && window.parent.postMessage({ type: "bbx-lib-ch", seq: S.seq, ch: LIB.ch }, location.origin); } catch { /* 不在首页里 */ } } // 11-19：告诉首页交付清单换哪一套
    renderPlayer();
    renderKit();
    if (S.seq && PLANS[S.seq]?.choice && !S.picked[S.seq]) kit.innerHTML = ""; // 没选之前产品小卡也不出
    renderSide();
    if (P && move) {
      const steps = stepsOf(P);
      const cam = S.stage === 4 && steps[S.step]?.cam ? steps[S.step].cam : stageOf(P, S.stage).cam;
      if (cam) fly(cam);
    }
    try {
      onChange(LIB);
    } catch (err) {
      console.warn("方案库：场景刷新出错，已跳过：", err);
    }
    // 11-19 用户：只要来到「原本状态」或「预设安装」（点块、左右箭头、选完布置方式），就自动播第 1 步；后面的步骤自己点。「▶ 播放演示」自己管播放
    const key = P ? `${S.seq}|${S.stage}|${LIB.ch}|${LIB.tab}|${LIB.tray}|${LIB.mount}|${!!S.picked[S.seq]}|${S.pickN ?? 0}` : "";
    if (P && !SHOW.on && key !== apply.last && !(P.choice && !S.picked[S.seq]) && (S.stage === blocksOf(P)[0] || S.stage === P.installStage) && stageOf(P, S.stage).play) {
      setTimeout(() => { if (LIB.stage === S.stage && !SHOW.on) try { onPlay(LIB, 0, { only: true }); } catch (err) { console.warn("方案库：播放出错，已跳过：", err); } }, 0);
    }
    apply.last = key;
  }
  // 「集中 / 分布」选择框：盖在画面中间，点一项就记下、刷新讲解条，再播这一块
  // 参考 43（11-19 用户）的流程：第一步 分布 / 混合 / 集中（opts）；选的那一项写了 then: [{ title, set: "tab" | "tray", opts: [{ name, note, v }] }] 就接着一步一步选，
  //   set: "tab" 记到右上角 tab（室外 / 室内取电），set: "tray" 记有无桥架（yes / no）；全选完才刷新、开始播。disabled 的灰着不能点（混合：用户还没想好）
  function askChoice(P, n, pre = null, last = false) {
    document.querySelector(".lib-choice")?.remove();
    const box = document.createElement("div");
    box.className = "lib-choice lib-choice-inline"; // 11-19 用户：都在底部选，不弹框
    const pick = { ch: null, tab: S.tab[S.seq] ?? 0, tray: S.tray[S.seq] ?? "share", mount: S.mount[S.seq] ?? "stand" };
    const ord = (P.choice.order ?? []).map((key) => P.choice.opts.findIndex((o) => o.key === key)).filter((i) => i >= 0);
    let steps = [{ title: P.choice.title ?? "选择", set: "ch", opts: (ord.length ? ord : P.choice.opts.map((_, i) => i)).map((i) => ({ ...P.choice.opts[i], v: i })) }], k = 0;
    const cur = (st) => (st.set === "ch" ? S.ch[S.seq] ?? 0 : pick[st.set]);
    const isOn = (st, o) => cur(st) === o.v && (st.set !== "tab" || !o.mount || o.v === 1 || o.mount === pick.mount); // 室外壁挂 / 落地都是 tab 0，再按 mount 分
    if (pre != null) { const o = P.choice.opts[pre]; pick.ch = pre; steps = [steps[0], ...thenOf(P, o)]; if (steps.length === 1 && !last) { setTimeout(() => done(), 0); } else k = last ? steps.length - 1 : 1; }
    const draw = () => {
      const st = steps[k];
      box.innerHTML = `<div class="lib-choice-card" role="dialog" aria-label="${esc(st.title)}"><div class="lib-choice-path">${steps.slice(0, k + 1).map((x, i) => `<span class="${i === k ? "on" : ""}">${i + 1}. ${esc(x.title)}</span>`).join("<i>›</i>")}</div><h3>${esc(st.title)}</h3><div class="lib-choice-opts" style="grid-template-columns:repeat(${st.opts.length},1fr)">${st.opts.map((o, i) => `<button type="button" data-ch="${i}" ${o.disabled ? "disabled" : ""} class="${isOn(st, o) ? "on" : ""}"><b>${esc(o.name)}</b><small>${esc(o.note ?? "")}</small></button>`).join("")}</div>${k ? '<button type="button" class="lib-choice-back">‹ 上一步</button>' : ""}<button type="button" class="lib-choice-x" aria-label="取消">×</button></div>`;
    };
    const done = () => {
      box.remove();
      panel.classList.remove("lib-picking");
      S.ch[S.seq] = pick.ch;
      S.tab[S.seq] = pick.tab;
      S.tray[S.seq] = pick.tray;
      S.mount[S.seq] = pick.mount;
      S.picked[S.seq] = true;
      S.pickN = (S.pickN ?? 0) + 1; // 每选一次都算一次「来到原本状态」，自动播第 1 步
      S.stage = n;
      S.step = 0;
      apply();
    };
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-ch]");
      if (b && !b.disabled) {
        const st = steps[k], o = st.opts[Number(b.dataset.ch)];
        pick[st.set] = o.v;
        if (o.mount) pick.mount = o.mount; // 壁挂 / 落地
        if (st.set === "ch") steps = [steps[0], ...thenOf(P, o)];
        if (k + 1 < steps.length) return void (k++, draw());
        return done();
      }
      if (e.target.closest(".lib-choice-back")) return void (k--, draw());
      if (e.target.closest(".lib-choice-x")) { box.remove(); apply({ move: false }); }
    });
    draw();
    // 放进底部讲解条里（盖掉讲解条内容、进度条、产品小卡，选完 / 取消再还原）
    panel.classList.add("lib-picking");
    stages.hidden = prevBtn.hidden = nextBtn.hidden = true;
    detail.innerHTML = "";
    detail.append(box);
  }
  // 11-19 用户：左侧小面板快速切换（不用每次点「原本状态」一步步选）：布置方式 / 放在哪 / 通讯线通道，点了直接换，场景跟着变
  const side = document.createElement("div");
  side.className = "lib-side";
  document.body.append(side);
  function renderSide() {
    const P = S.seq && PLANS[S.seq];
    side.hidden = !(LIB.open && P?.choice && S.picked[S.seq]);
    if (side.hidden) return void (side.innerHTML = "");
    const c = P.choice, chI = S.ch[S.seq] ?? 0, ch = c.opts[chI];
    const ord = (c.order ?? []).map((k) => c.opts.findIndex((o) => o.key === k)).filter((i) => i >= 0);
    const row = (title, set, opts, cur) => `<div class="lib-side-g"><b>${esc(title)}</b>${opts.map((o, i) => `<button type="button" data-side="${set}" data-i="${i}" ${o.disabled ? "disabled" : ""} class="${cur(o, i) ? "on" : ""}">${esc(o.name)}</button>`).join("")}</div>`;
    let h = row(c.title ?? "布置方式", "ch", (ord.length ? ord : c.opts.map((_, i) => i)).map((i) => ({ ...c.opts[i], v: i })), (o) => o.v === chI);
    for (const st of thenOf(P, ch)) {
      const cur = st.set === "tab" ? (o) => o.v === (S.tab[S.seq] ?? 0) && (!o.mount || o.mount === (S.mount[S.seq] ?? "stand") || o.v === 1) : (o) => o.v === (S.tray[S.seq] ?? "share");
      h += row(st.title, st.set, st.opts, cur);
    }
    side.innerHTML = `<div class="lib-side-h">快速切换</div>${h}`;
  }
  side.addEventListener("click", (e) => {
    const b = e.target.closest("[data-side]");
    if (!b || b.disabled) return;
    const P = PLANS[S.seq], set = b.dataset.side, i = Number(b.dataset.i);
    if (set === "ch") { const ord = (P.choice.order ?? []).map((k) => P.choice.opts.findIndex((o) => o.key === k)).filter((x) => x >= 0); S.ch[S.seq] = (ord.length ? ord : P.choice.opts.map((_, k) => k))[i]; }
    else {
      const st = thenOf(P, P.choice.opts[S.ch[S.seq] ?? 0]).find((x) => x.set === set), o = st.opts[i];
      if (set === "tab") { S.tab[S.seq] = o.v; if (o.mount) S.mount[S.seq] = o.mount; } else S.tray[S.seq] = o.v;
    }
    S.picked[S.seq] = true;
    apply({ move: false });
  });
  // 「▶ 播放演示」：从第一块到最后一块按顺序播完整动画（有动画的块播完再翻下一块，没有动画的停 3 秒）；点块、点小步骤、再点按钮都会停

  function stopShow() { if (!SHOW.on) return; SHOW.on = false; SHOW.run++; apply({ move: false }); }
  async function playShow() {
    const P = PLANS[S.seq], run = ++SHOW.run;
    SHOW.on = true;
    for (const n of blocksOf(P)) {
      if (run !== SHOW.run) return;
      S.stage = n; S.step = 0; apply();
      await new Promise((r) => setTimeout(r, 1600));
      if (run !== SHOW.run) return;
      const st = stageOf(P, n);
      if (st.play) { try { await onPlay(LIB, -1, { show: true }); } catch (err) { console.warn("方案库：播放出错，已跳过：", err); } }
      else await new Promise((r) => setTimeout(r, 3000));
      await new Promise((r) => setTimeout(r, 800));
    }
    if (run === SHOW.run) { SHOW.on = false; apply({ move: false }); }
  }
  function select(seq) {
    if (!PLANS[seq]) return;
    S.seq = seq;
    S.stage = blocksOf(PLANS[seq])[0];
    S.step = 0;
    apply();
  }
  function setStage(n) {
    if (!S.seq || !hasBlock(PLANS[S.seq], n)) return;
    S.stage = n;
    S.step = 0;
    apply();
  }
  function setStep(k) {
    const steps = stepsOf(PLANS[S.seq]);
    const P = PLANS[S.seq];
    if (k < 0) return setStage(nextBlock(P, 4, -1));
    if (k >= steps.length) return setStage(nextBlock(P, 4, 1));
    S.stage = 4;
    S.step = k;
    apply();
  }
  function setWay(i) {
    const P = S.seq && PLANS[S.seq];
    if (!P?.ways?.[i]) return;
    S.way[S.seq] = i;
    if (S.stage === 4) S.step = 0;
    apply();
  }
  // 左右按钮（键盘 ← →）：平常一块一块翻；④ 里一步一步翻
  function back() {
    if (!S.seq) return;
    const P = PLANS[S.seq], to = nextBlock(P, S.stage, -1);
    if (S.stage === 4) return setStep(S.step - 1);
    if (to === 4 && stepsOf(P).length) return setStep(stepsOf(P).length - 1);
    if (to) setStage(to);
  }
  function fwd() {
    if (!S.seq) return;
    const P = PLANS[S.seq], to = nextBlock(P, S.stage, 1);
    if (S.stage === 4) return setStep(S.step + 1);
    if (to === 4 && stepsOf(P).length) return setStep(0);
    if (to) setStage(to);
  }
  function open(seq) {
    if (LIB.open) return;
    LIB.open = true;
    document.body.classList.add("lib-open");
    if (panel.hasAttribute("data-folded")) panel.querySelector("[data-fold]")?.click(); // 底部面板收着：先展开（讲解条就在里面）
    select(PLANS[seq] ? seq : S.seq ?? Number(Object.keys(PLANS)[0]));
  }
  function close() {
    if (!LIB.open) return;
    LIB.open = false;
    document.body.classList.remove("lib-open");
    stages.hidden = true;
    prevBtn.hidden = nextBtn.hidden = true;
    detail.innerHTML = "";
    banner.classList.remove("on");
    LIB.plan = null;
    onChange(LIB);
  }

  // ---------- 点击、键盘 ----------
  panel.addEventListener("click", (e) => {
    if (!LIB.open) return;
    const t = e.target;
    // 点小步骤：从这一步开始播（11-17 用户）
    const sb = t.closest("[data-lib-sub]");
    if (sb) { stopShow(); try { onPlay(LIB, Number(sb.dataset.libSub), { only: true }); } catch (err) { console.warn("方案库：播放出错，已跳过：", err); } return; }
    if (t.closest("[data-lib-show]")) return void (SHOW.on ? stopShow() : playShow());
    if (t.closest("[data-lib-stepback]")) { const P0 = PLANS[S.seq]; stopShow(); return void askChoice(P0, P0.choice.stage ?? 1, S.ch[S.seq] ?? 0, true); }
    if (t.closest("[data-lib-rechoose]")) { const P0 = PLANS[S.seq]; stopShow(); return void askChoice(P0, P0.choice.stage ?? 1); }
    const pre = t.closest("[data-lib-pre]");
    if (pre) { const P0 = PLANS[S.seq]; return void askChoice(P0, P0.choice.stage ?? 1, Number(pre.dataset.libPre)); }
    const st = t.closest("[data-lib-stage]");
    // 点进度条上的块：有动画的块（stages[n].play）点了就播（11-12 用户：点「原本状态」才开始播；打开页面、左右翻块不播）
    if (st) {
      const P0 = PLANS[S.seq], n0 = Number(st.dataset.libStage);
      stopShow();
      apply.last = null; // 11-19 用户：再点一次「原本状态」（已经在这一块）也重新自动播第 1 步
      setStage(n0); // 11-19 用户：点块只翻过去，不播；点下面的小步骤才播那一步
      return;
    }
    const mtb = t.closest("[data-lib-mt]");
    if (mtb) { S.sub[S.seq] = Number(mtb.dataset.libMt); apply({ move: false }); return; }
    const tb = t.closest("[data-lib-tab]");
    if (tb) { const i = Number(tb.dataset.libTab); if ((S.tab[S.seq] ?? 0) !== i) { S.tab[S.seq] = i; apply({ move: false }); } return; }
    const sw = t.closest("[data-lib-switch]");
    if (sw) return select(Number(sw.dataset.libSwitch));
    const wy = t.closest("[data-lib-way]");
    if (wy) return setWay(Number(wy.dataset.libWay));
    if (t.closest("[data-lib-back]")) return back();
    if (t.closest("[data-lib-fwd]")) return fwd();
  });
  addEventListener("keydown", (e) => {
    if (!LIB.open || e.altKey || e.metaKey || e.ctrlKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? "")) return;
    if (e.key === "ArrowLeft") back();
    else if (e.key === "ArrowRight") fwd();
    else return;
    e.preventDefault();
    e.stopImmediatePropagation(); // 不让场景自己的键盘操作再处理一遍
  }, true);
  // ⑥ 配套数量：改台数只刷清单和卡片角标，不重画输入框（免得打字时丢焦点）
  function setQty(key, v, inp) {
    const spec = PLANS[S.seq].calc.find((c) => c.key === key) ?? {};
    S.qty[S.seq][key] = Math.max(spec.min ?? 0, Math.min(spec.max ?? 999, Math.round(Number(v) || 0)));
    LIB.qty = S.qty[S.seq];
    if (inp && inp.value !== String(S.qty[S.seq][key])) inp.value = S.qty[S.seq][key];
    const list = detail.querySelector(".lib-bom");
    if (list) list.innerHTML = bomRows(S.seq);
    renderKit();
    try {
      onChange(LIB);
    } catch (err) {
      console.warn("方案库：场景刷新出错，已跳过：", err);
    }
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
    const step = PLANS[S.seq].calc.find((c) => c.key === key)?.step ?? 1;
    setQty(key, S.qty[S.seq][key] + (b.dataset.libInc ? step : -step), detail.querySelector(`[data-lib-qty="${key}"]`));
  });

  // 底部面板上沿：⑤ 节能横条摆在它上面
  const panelTop = () => document.documentElement.style.setProperty("--fs-panel-top", `${Math.round(panel.getBoundingClientRect().top)}px`);
  addEventListener("resize", panelTop);
  new ResizeObserver(panelTop).observe(panel);
  panelTop();

  // 混合：点产品小卡切 A03FG / S75G（换讲解、动画，不换块）
  function setProd(i) { if (!S.seq || (S.sub[S.seq] ?? 0) === i) return false; S.sub[S.seq] = i; apply({ move: false }); return true; }
  window.__lib = { open, close, select, setStage, setStep, setWay, back, fwd, setSub, setProd, S, LIB };
  return { open, close, renderKit, get isOpen() { return LIB.open; } };
}
