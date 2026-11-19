// 方案库播放条（2026-11-13 照 09 号 exhibits/dx/plan-library.js 复制；dx 照 11 号 vrf，vrf 又是照 01 exhibits/new-build/plan-library.js 改的；只要底部讲解条，不复制 01 的场景）。
// 网址带 lib=N 打开本场景方案库第 N 条：场景原来的底部面板换成讲解条——左右两个圆按钮翻块（键盘 ← →，④ 里一步一步翻）、
// 中间这一块讲什么、方式一 / 方式二切换、产品小卡、下面 ①～⑥ 进度、⑥ 填台数出清单；⑤ 讲解条上面一条节能横条。
// 不带 lib 就是原来的场景，这里什么都不做。
// 首页联动的约定（docs/方案库拆解分工-20261111.md 三）：window.__lib = { open, close, select, setStage, setStep, setWay, S, LIB }，
//   ⑥ 的台数框 .lib-calc 里的 <input data-lib-qty="key">，改值发 change 生效。名字别改。
// 每条方案写在 plans/fN.js：{ name, invest, mode, tab, metric, item, products, blocks, stages, calc, bom }。mode 是这条方案用场景的第几个方案（1 办公室 / 2 机房）。

const STAGES = ["原本状态", "预设场景", "推荐产品", "安装过程", "节能效益", "配套数量"];
const NUM = ["①", "②", "③", "④", "⑤", "⑥"];
const WAY_NO = ["方式一", "方式二", "方式三"];
const nameOf = (P, k) => P?.names?.[k] ?? STAGES[k - 1]; // 方案可以改块名（10 号主备轮换：④ 叫「预设安装」）
const pct = (v) => `${+Number(v).toFixed(2)}%`;
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// 方案库运行状态：open 开着没有；plan 当前方案；stage 第几块；step ④ 第几步；way 当前装法 key；qty ⑥ 填的数
export const LIB = { open: false, plan: null, stage: 1, step: 0, way: null, qty: {} };

// PLANS：{ 序号: 方案 }；fly(cam)：镜头去哪（cam 是方案里写的镜头名，场景自己认）；onChange()：块 / 步 / 装法 / 台数变了，场景按 LIB 刷三维
export function mountLibrary({ PLANS, modeTabs = [], fly = () => {}, onChange = () => {}, onPlay = () => {}, extra = () => "" }) {
  const S = { seq: null, stage: 1, step: 0, qty: {}, way: {} };
  for (const [seq, p] of Object.entries(PLANS)) S.qty[seq] = Object.fromEntries(p.calc.map((c) => [c.key, c.def]));

  // ---------- 装法：ways: [{ key, name, steps, stages: { n: {...} }, products }]，选中的装法盖在方案上 ----------
  const wayI = (seq) => Math.min(S.way[seq] ?? 0, (PLANS[seq]?.ways?.length ?? 1) - 1);
  const wayOf = (seq) => PLANS[seq]?.ways?.[wayI(seq)] ?? null;
  const stageOf = (P, n) => ({ ...P.stages?.[n], ...wayOf(S.seq)?.stages?.[n] });
  const stepsOf = (P) => wayOf(S.seq)?.steps ?? P.steps ?? [];
  const productsOf = (P) => wayOf(S.seq)?.products ?? P.products ?? [];
  // 这一条有哪几块：方案写 blocks: [1, 3, 5] 只出这几块（11-11 用户：38 只留 原本状态 / 推荐产品 / 节能效益），不写就是 ①～⑥
  const blocksOf = (P) => P.blocks ?? [1, 2, 3, 4, 5, 6];
  const hasBlock = (P, n) => blocksOf(P).includes(n);
  const nextBlock = (P, n, d) => blocksOf(P)[blocksOf(P).indexOf(n) + d];
  // 同一个场景里几条方案互相切换（09 号 11-13 用户：底部能在「W03G + 4G温湿度」「4G温湿度」之间切）：方案写 tab: "按钮上的字"，有两条以上就在讲解条右上角出一排切换按钮
  // 10 号（11-13 用户）：讲解条右上角的切换就是场景原来的两个方案（名字读 data/scenarios.json）：「快速上云远程控制，支持日程」「多机互为备用」，
  //   modeTabs: [{ name, sub, seq, seqs }]，seq 点了开哪条，seqs 这个按钮管哪几条（当前是其中一条就亮）；11-13 后面再加「传感器联动」；同一个画面里还有别的方案（方案写 alt: "按钮字"），下面再出一排小切换（多机互为备用：4G 云端 / 本地 FQ12）
  // 11-13 用户（照方案库的要求）：打开哪一条，右上角就只显示这一条的名字（集中控制 / 传感器联动 / 主备机轮换（4G）/ 主备机轮换（本地）），不再出切换按钮
  const planTabs = () => {
    const P = PLANS[S.seq];
    // 11-13 用户：主备机轮换（4G）/（本地）两条（方案写 alt）右上角出切换，其余只显示这一条
    const altPlans = P?.alt ? Object.entries(PLANS).filter(([, p]) => p.alt) : [];
    if (altPlans.length > 1) return `<div class="lib-ways lib-plans">${altPlans.map(([seq, p]) => `<button type="button" class="${Number(seq) === S.seq ? "on" : ""}" data-lib-switch="${seq}" title="切换到：${esc(p.name)}"><b>${esc(p.name)}</b>${esc(productsOf(p).join(" + "))}</button>`).join("")}</div>`;
    if (P) return `<div class="lib-ways lib-plans"><span class="on"><b>${esc(P.name)}</b>${esc(productsOf(P).map((n) => P.labels?.[n] ?? n).join(" + "))}</span></div>`;
    const main = modeTabs.length > 1 ? `<div class="lib-ways lib-plans">${modeTabs.map((t) => `<button type="button" class="${(t.seqs ?? [t.seq]).includes(S.seq) ? "on" : ""}" data-lib-switch="${t.seq}" title="切换到：${esc(t.name)}"><b>${esc(t.name)}</b>${esc(t.sub ?? "")}</button>`).join("")}</div>` : "";
    const alts = P?.alt ? Object.entries(PLANS).filter(([, p]) => p.alt && p.mode === P.mode) : [];
    const sub = alts.length > 1 ? `<div class="lib-ways lib-alts">${alts.map(([seq, p]) => `<button type="button" class="${Number(seq) === S.seq ? "on" : ""}" data-lib-switch="${seq}" title="切换到：${esc(p.name)}">${esc(p.alt)}</button>`).join("")}</div>` : "";
    return main || sub ? `<div class="lib-tabs">${main}${sub}</div>` : "";
  };
  const wayHtml = (P) => (P.ways ? `<div class="lib-ways">${P.ways.map((w, i) => `<button type="button" class="${i === wayI(S.seq) ? "on" : ""}" data-lib-way="${i}"><b>${WAY_NO[i]}</b>${esc(w.name)}</button>`).join("")}</div>` : "");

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

  const bomOf = (seq) => PLANS[seq].bom(S.qty[seq], wayOf(seq)?.key ?? null);
  const bomRows = (seq) => bomOf(seq).map(([n, q, rule]) => `<b>${esc(n)}</b><span class="q">× ${q}</span><span>${esc(rule)}</span>`).join("");

  // 产品小卡（图 + 型号 + 数量），场景每次重画底部面板时也调这个（见 main.js renderBottom）
  function renderKit() {
    const P = S.seq && PLANS[S.seq];
    if (!P) return void (kit.innerHTML = "");
    const q = Object.fromEntries(bomOf(S.seq).map(([n, n2]) => [n, n2]));
    const was = renderKit.q ?? {}; // 数量变了跳一下（11-12 用户：加 A03FG 看不出来）
    renderKit.q = q;
    kit.innerHTML = productsOf(P).map((name) => `<button type="button" class="pcard" data-product="${name}" title="${name}"><img src="../../thumbs/${name.replace(/\//g, "_")}.png" alt=""><span>${esc(P.labels?.[name] ?? name)}</span>${q[name] != null ? `<em class="lib-qty${was[name] != null && was[name] !== q[name] ? " bump" : ""}">× ${q[name]}</em>` : ""}<a href="../../products/?id=${encodeURIComponent(name)}" aria-label="${name} 产品详情">↗</a></button>`).join("")
      // 切换到别的方案的产品卡（11-12 用户：点 A02 切到分户计费）：方案写 switchTo: [{ product, seq, label }]
      + (P.switchTo ?? []).map((w) => `<button type="button" class="pcard alt" data-lib-switch="${w.seq}" title="切换到：${esc(w.label)}"><img src="../../thumbs/${w.product.replaceAll("/", "_")}.png" alt=""><span>${esc(w.name ?? w.product)}</span><em class="lib-sw">切换 · ${esc(w.label)}</em></button>`).join("");
  }

  function renderPlayer() {
    const P = S.seq && PLANS[S.seq];
    stages.hidden = !P;
    prevBtn.hidden = nextBtn.hidden = !P;
    if (!P) return void (detail.innerHTML = "");
    const st = stageOf(P, S.stage);
    const steps = stepsOf(P), n = Math.max(1, steps.length);
    const list = blocksOf(P), at = list.indexOf(S.stage);
    let eye = `${NUM[at]} ${nameOf(P, S.stage)} · ${at + 1} / ${list.length}`;
    let say = st.say ?? "";
    let more = "";
    try { more += extra(LIB) || ""; } catch (err) { console.warn("方案库：步骤条没画上，已跳过：", err); } // 场景自己的步骤条（11-13 照 12 号分体机）
    if (S.stage === 4 && steps.length) (eye += ` · 第 ${S.step + 1} / ${n} 步`), (say = steps[S.step].text);
    if (S.stage === 6)
      more += `<div class="lib-calc">${P.calc.map((c) => `<div class="lib-qrow"><span>${esc(c.label)}</span><span class="lib-stepper"><button type="button" data-lib-dec="${c.key}" aria-label="减一">−</button><input type="text" inputmode="numeric" value="${S.qty[S.seq][c.key]}" data-lib-qty="${c.key}" aria-label="${esc(c.label)}"><button type="button" data-lib-inc="${c.key}" aria-label="加一">+</button></span></div>`).join("")}</div>
        <div class="lib-bom">${bomRows(S.seq)}</div>`;
    detail.innerHTML = `<div class="lib-eye"><span>${eye}</span>${planTabs()}${S.stage >= 2 ? wayHtml(P) : ""}</div><p class="lib-say">${esc(say)}</p>${more}`;
    prevBtn.disabled = at <= 0 && !(S.stage === 4 && S.step > 0);
    nextBtn.disabled = at >= list.length - 1 && !(S.stage === 4 && S.step + 1 < n);
    prevBtn.title = S.stage === 4 && S.step > 0 ? "上一步（←）" : "上一块（←）";
    nextBtn.title = S.stage === 4 && S.step + 1 < n ? "下一步（→）" : at < list.length - 1 ? `下一块：${nameOf(P, list[at + 1])}（→）` : "";
    stages.style.gridTemplateColumns = `repeat(${list.length}, minmax(0, 1fr))`;
    stages.innerHTML = list.map((k, i) => {
      const fill = i < at ? 100 : i > at ? 0 : k === 4 ? Math.round(((S.step + 1) / n) * 100) : 100;
      return `<button type="button" class="lib-chip${S.stage === k ? " on" : i < at ? " done" : ""}" data-lib-stage="${k}" style="--p:${fill}%"><span>${NUM[i]}</span>${nameOf(P, k)}</button>`;
    }).join("");
  }

  function apply({ move = true } = {}) {
    const P = S.seq && PLANS[S.seq];
    Object.assign(LIB, { plan: P || null, stage: S.stage, step: S.step, way: P ? wayOf(S.seq)?.key ?? null : null, qty: P ? S.qty[S.seq] : {} });
    banner.innerHTML = P ? bannerHtml(P) : "";
    banner.classList.toggle("on", !!(LIB.open && P && S.stage === 5 && banner.innerHTML));
    renderPlayer();
    renderKit();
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
    const st = t.closest("[data-lib-stage]");
    // 点进度条上的块：有动画的块（stages[n].play）点了就播（11-12 用户：点「原本状态」才开始播；打开页面、左右翻块不播）
    if (st) {
      setStage(Number(st.dataset.libStage));
      if (stageOf(PLANS[S.seq], S.stage).play) try { onPlay(LIB); } catch (err) { console.warn("方案库：播放出错，已跳过：", err); }
      return;
    }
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
    inp.value = inp.value.replace(/\D/g, "").slice(0, 4);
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

  window.__lib = { open, close, select, setStage, setStep, setWay, back, fwd, S, LIB };
  return { open, close, renderKit, get isOpen() { return LIB.open; } };
}
