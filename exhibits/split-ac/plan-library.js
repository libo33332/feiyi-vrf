// 方案库播放条（2026-11-12 照 11 多联机 exhibits/vrf/plan-library.js 复制改的，那份又是照 01 exhibits/new-build/plan-library.js 改的；不 import 别的场景）。
// 网址带 lib=N 打开本场景方案库第 N 条：场景原来的底部面板换成讲解条——左右两个圆按钮翻（键盘 ← →，④ 里一步一步翻）、
// 中间这一块讲什么、方式一 / 方式二切换、产品小卡、下面 ①～⑤ 进度、⑤ 填台数出清单；③ 放完演示后讲解条上面出节能横条。
// 不带 lib 就是原来的场景，这里什么都不做。
// 块的先后照 01（docs/方案库拆解分工-20261111.md：① 原本状态 ② 推荐产品 ③ 节能效益 ④ 预设与安装 ⑤ 配套数量）：
//   方案文件里 stages 的编号照 01 那套不动（1 原本状态 2 预设场景 3 推荐产品 4 安装过程 5 节能效益 6 配套数量），S.stage、setStage(6) 也是这套；
//   ORDER 只管显示第几块：预设场景（2）和安装过程（4）合成「④ 预设与安装」，先看预设场景、再一步一步装。
// 首页联动的约定（同上文档三）：window.__lib = { open, close, select, setStage, setStep, setWay, S, LIB }，
//   配套数量的台数框 .lib-calc 里的 <input data-lib-qty="key">，改值发 change 生效。名字别改。
// 每条方案写在 plans/sN.js：{ name, invest, metric, item, products, stages, steps 或 ways, calc, bom }。

const STAGES = ["原本状态", "预设场景", "推荐产品", "安装过程", "节能效益", "配套数量"]; // 按方案文件里的编号
const ORDER = [[1], [3], [5], [2, 4], [6]]; // 显示的第 i 块 → 方案文件里的哪几块
const SLOT = ["原本状态", "推荐产品", "节能效益", "预设与安装", "配套数量"];
const NUM = ["①", "②", "③", "④", "⑤"];
const WAY_NO = ["方式一", "方式二", "方式三"];
const pct = (v) => `${+Number(v).toFixed(2)}%`;
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// 方案库运行状态：open 开着没有；plan 当前方案；stage 第几块（方案文件编号）；step ④ 第几步；way 当前装法 key；qty 配套数量填的数
export const LIB = { open: false, plan: null, stage: 1, step: 0, way: null, qty: {} };

// PLANS：{ 序号: 方案 }；fly(cam)：镜头去哪（cam 是方案里写的镜头名，场景自己认）；onChange(LIB)：块 / 步 / 装法 / 台数变了，场景按 LIB 刷三维；
// extra(LIB)：这一块讲解下面再加一段（例如 ③ 的演示步骤条），返回 html
export function mountLibrary({ PLANS, fly = () => {}, onChange = () => {}, extra = () => "" }) {
  const S = { seq: null, stage: 1, step: 0, qty: {}, way: {} };
  for (const [seq, p] of Object.entries(PLANS)) S.qty[seq] = Object.fromEntries(p.calc.map((c) => [c.key, c.def]));

  // ---------- 装法：ways: [{ key, name, steps, stages: { n: {...} }, products }]，选中的装法盖在方案上 ----------
  const wayI = (seq) => Math.min(S.way[seq] ?? 0, (PLANS[seq]?.ways?.length ?? 1) - 1);
  const wayOf = (seq) => PLANS[seq]?.ways?.[wayI(seq)] ?? null;
  const stageOf = (P, n) => ({ ...P.stages?.[n], ...wayOf(S.seq)?.stages?.[n] });
  const stepsOf = (P) => wayOf(S.seq)?.steps ?? P.steps ?? [];
  const productsOf = (P) => wayOf(S.seq)?.products ?? P.products ?? [];
  const wayHtml = (P) => (P.ways ? `<div class="lib-ways">${P.ways.map((w, i) => `<button type="button" class="${i === wayI(S.seq) ? "on" : ""}" data-lib-way="${i}"><b>${WAY_NO[i]}</b>${esc(w.name)}</button>`).join("")}</div>` : "");

  // 一页一页排开：每块一页，安装过程每一步一页；方案没写的块跳过。左右按钮就在这一串里前后走
  // 这一条有哪几块、什么顺序：方案写 blocks: [1, 3, 6, 5] 就按这个排（每块一格，名字用 STAGES）；不写就是 01 的 ORDER
  const groupsOf = (P) => (P.blocks ? P.blocks.map((k) => ({ ks: [k], name: STAGES[k - 1] })) : ORDER.map((ks, i) => ({ ks, name: SLOT[i] })));
  const has = (P, n) => (n === 4 ? stepsOf(P).length > 0 : !!(P.stages?.[n] || wayOf(S.seq)?.stages?.[n]));
  function pagesOf(P) {
    const list = [];
    groupsOf(P).forEach(({ ks }, slot) => ks.forEach((k) => {
      if (!has(P, k)) return;
      if (k === 4) stepsOf(P).forEach((_, i) => list.push({ slot, stage: 4, step: i }));
      else list.push({ slot, stage: k, step: 0 });
    }));
    return list;
  }
  const pageAt = (P) => pagesOf(P).findIndex((g) => g.stage === S.stage && g.step === (S.stage === 4 ? S.step : 0));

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
  // ③ 节能效益：讲解条上面一条横条「单项省 a% × 占空调用电 b% ≈ 系统省 c%」，演示放完才出来（场景调 setBanner(true)）
  const banner = document.createElement("div");
  banner.className = "lib-banner";
  document.body.append(banner);

  const AC_W = 62;
  const bannerHtml = (P) => {
    const m = P.metric;
    if (!m) return "";
    return `<div class="lib-nest">
      <div><i style="width:100%"></i><span>客户总用电</span></div>
      <div class="ac"><i style="width:${AC_W}%"></i><span>空调用电（算 100%）</span></div>
      <div class="it"><i style="width:${(AC_W * m.b) / 100}%"></i><span>${esc(P.item)} 占 ${pct(m.b)}</span></div>
      <div class="sv"><i style="width:max(3px, ${(AC_W * m.b * m.a) / 10000}%)"></i><span>省下 ${pct(m.a)} → 空调用电少 ${pct(m.c)}</span></div></div>
    <div class="lib-eqn"><div><span>${esc(P.item)}自己省 <b>${pct(m.a)}</b></span><i>×</i><span>占空调用电 <b>${pct(m.b)}</b></span><i>≈</i><span class="hl">空调用电省 <b>${pct(m.c)}</b></span></div>
      <small>省的是空调用电的 ${pct(m.c)}，不是客户总用电的；推算值，不是实测；几条不能直接相加</small></div>`;
  };
  const setBanner = (on) => banner.classList.toggle("on", !!(on && LIB.open && LIB.plan && S.stage === 5 && banner.innerHTML));

  const bomOf = (seq) => PLANS[seq].bom(S.qty[seq], wayOf(seq)?.key ?? null);
  const bomRows = (seq) => bomOf(seq).map(([n, q, rule]) => `<b>${esc(n)}</b><span class="q">× ${q}</span><span>${esc(rule)}</span>`).join("");

  // 产品小卡（图 + 型号 + 数量），场景每次重画底部面板时也调这个（见 main.js renderBottom）
  function renderKit() {
    const P = S.seq && PLANS[S.seq];
    if (!P) return void (kit.innerHTML = "");
    const q = Object.fromEntries(bomOf(S.seq).map(([n, n2]) => [n, n2]));
    kit.innerHTML = productsOf(P).map((name) => `<button type="button" class="pcard" data-product="${name}" title="${name}"><img src="../../thumbs/${name.replace(/\//g, "_")}.png" alt=""><span>${name}</span>${q[name] != null ? `<em class="lib-qty">× ${q[name]}</em>` : ""}<a href="../../products/?id=${encodeURIComponent(name)}" aria-label="${name} 产品详情">↗</a></button>`).join("");
  }

  function renderPlayer() {
    const P = S.seq && PLANS[S.seq];
    stages.hidden = !P;
    prevBtn.hidden = nextBtn.hidden = !P;
    if (!P) return void (detail.innerHTML = "");
    const st = stageOf(P, S.stage);
    const steps = stepsOf(P), n = steps.length;
    const pages = pagesOf(P), at = pageAt(P), cur = pages[at]?.slot ?? 0;
    const G = groupsOf(P), slots = G.map((g, i) => i).filter((i) => pages.some((g) => g.slot === i));
    let eye = `${NUM[slots.indexOf(cur)]} ${G[cur].name} · ${slots.indexOf(cur) + 1} / ${slots.length}`;
    let say = st.say ?? "";
    let more = "";
    if (S.stage === 2 && n) eye += ` · ${STAGES[1]}`;
    if (S.stage === 4) (eye += ` · 安装第 ${S.step + 1} / ${n} 步`), (say = steps[S.step].text);
    if (S.stage === 6)
      more += `<div class="lib-calc">${P.calc.map((c) => `<div class="lib-qrow"><span>${esc(c.label)}</span><span class="lib-stepper"><button type="button" data-lib-dec="${c.key}" aria-label="减一">−</button><input type="text" inputmode="numeric" value="${S.qty[S.seq][c.key]}" data-lib-qty="${c.key}" aria-label="${esc(c.label)}"><button type="button" data-lib-inc="${c.key}" aria-label="加一">+</button></span></div>`).join("")}</div>
        <div class="lib-bom">${bomRows(S.seq)}</div>`;
    more += extra(LIB) || "";
    detail.innerHTML = `<div class="lib-eye"><span>${eye}</span>${S.stage >= 2 ? wayHtml(P) : ""}</div><p class="lib-say">${esc(say)}</p>${more}`;
    const nx = pages[at + 1];
    prevBtn.disabled = at <= 0;
    nextBtn.disabled = at >= pages.length - 1;
    prevBtn.title = S.stage === 4 ? "上一步（←）" : "上一块（←）";
    nextBtn.title = !nx ? "" : nx.slot === cur ? (nx.stage === 4 ? (S.stage === 2 ? "下一步：开始安装（→）" : "下一步（→）") : "下一步（→）") : `下一块：${G[nx.slot].name}（→）`;
    // 进度：一块一格；预设与安装按「预设场景 + 每一步」填一截
    stages.style.gridTemplateColumns = `repeat(${slots.length}, minmax(0, 1fr))`;
    stages.innerHTML = slots.map((i, k) => {
      const mine = pages.filter((g) => g.slot === i), pos = mine.findIndex((g) => g === pages[at]);
      const fill = i < cur ? 100 : i > cur ? 0 : Math.round(((pos + 1) / mine.length) * 100);
      return `<button type="button" class="lib-chip${i === cur ? " on" : i < cur ? " done" : ""}" data-lib-slot="${i}" style="--p:${fill}%"><span>${NUM[k]}</span>${G[i].name}</button>`;
    }).join("");
  }

  function apply({ move = true } = {}) {
    const P = S.seq && PLANS[S.seq];
    Object.assign(LIB, { plan: P || null, stage: S.stage, step: S.step, way: P ? wayOf(S.seq)?.key ?? null : null, qty: P ? S.qty[S.seq] : {} });
    banner.innerHTML = P ? bannerHtml(P) : "";
    setBanner(false);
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
  const goPage = (g) => g && ((S.stage = g.stage), (S.step = g.step), apply());
  function select(seq) {
    if (!PLANS[seq]) return;
    S.seq = seq;
    const first = pagesOf(PLANS[seq])[0];
    S.stage = first?.stage ?? 1;
    S.step = 0;
    apply();
  }
  // n 是方案文件里的编号（首页发来的 setStage(6) 也是这套）；4 = 安装第 1 步
  function setStage(n) {
    if (!S.seq) return;
    goPage(pagesOf(PLANS[S.seq]).find((g) => g.stage === n));
  }
  function setStep(k) {
    if (!S.seq) return;
    const pages = pagesOf(PLANS[S.seq]), list = pages.filter((g) => g.stage === 4);
    if (!list.length) return;
    if (k < 0) return goPage(pages[pages.indexOf(list[0]) - 1]);
    if (k >= list.length) return goPage(pages[pages.indexOf(list.at(-1)) + 1]);
    goPage(list[k]);
  }
  function setWay(i) {
    const P = S.seq && PLANS[S.seq];
    if (!P?.ways?.[i]) return;
    S.way[S.seq] = i;
    if (S.stage === 4) S.step = 0;
    apply();
  }
  // 左右按钮（键盘 ← →）：在一页一页里前后走（④ 里一步一步翻）
  function back() {
    if (!S.seq) return;
    const P = PLANS[S.seq];
    goPage(pagesOf(P)[pageAt(P) - 1]);
  }
  function fwd() {
    if (!S.seq) return;
    const P = PLANS[S.seq];
    goPage(pagesOf(P)[pageAt(P) + 1]);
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
    const sl = t.closest("[data-lib-slot]");
    if (sl) return goPage(pagesOf(PLANS[S.seq]).find((g) => g.slot === Number(sl.dataset.libSlot)));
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
  // 配套数量：改台数只刷清单和卡片角标，不重画输入框（免得打字时丢焦点）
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

  // 底部面板上沿：③ 节能横条、演示字幕摆在它上面
  const panelTop = () => document.documentElement.style.setProperty("--fs-panel-top", `${Math.round(panel.getBoundingClientRect().top)}px`);
  addEventListener("resize", panelTop);
  new ResizeObserver(panelTop).observe(panel);
  panelTop();

  window.__lib = { open, close, select, setStage, setStep, setWay, back, fwd, S, LIB };
  return { open, close, renderKit, setBanner, get isOpen() { return LIB.open; } };
}
