// 方案库（2026-11-09 用户：按《产品方案库索引》把「系统级 › 空调 › 水系统」做进 01，先把水冷机组小投资 4 条做全）。
// 进 A 楼 → 右侧「方案库 · 水系统」：左边目录（照索引的层级，水系统 37 条）；点一条：
//   其余 33 条：右侧文字卡（指标拆解、用什么 + 配套原则、对应园区哪里），三维标「待做」。
// A 楼进方案库时变回改造前（RETRO 里的群控加装件藏掉），退出时恢复；园区原来的 3 个方案不受影响。
// 安装过程照 09 / 10 的做法：一步一步翻，每一步把这一步要装的东西摆出来（一路点下一步进来也一样，不靠跳步时的准备）。
// 11-10 用户从三种样稿里选了「播放条」：顶部一行路径、左上角一张小卡（点名字展开目录换方案）、底部一条讲解条（左右翻块、这一块讲什么、产品、①～⑥ 进度）；
//   原来的左边大目录、右边讲解卡、中上方引导框都并进这两块。样式在 kit/fullscreen.css「播放条」一节。
import { PLANS as INDEX, PLAN_PATH } from "./plan-index.js";
import { FX_TABLE } from "./plan-fx-table.js";
import { stepAt, stepStart, reducedMotion as fxReduced, PACE } from "./fx-steps.js";
import { LIB, LIB_MODE } from "./lib-a.js";
import { THREE } from "./kit/exhibit-kit.js";

import { STAGE_NAMES as STAGES, INSTALLATION_FLOW, LEGACY_FLOW, installationNavigation, installationProgress } from "../../src/installation-presentation.js";
import { createInstallationPlayback } from "../../src/installation-playback.js";
import { benefitResult, benefitPlayButton, createBenefitsPresentation } from "../../src/benefits-presentation.js";
import { createInstallationTransitions } from "../../src/installation-transitions.js";

const pct = (v) => `${+v.toFixed(2)}%`;
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const INVESTS = ["小投资", "中投资", "大投资", "非节能需求", "未标注"];

import { createInstallWide, whereOf } from "./install-wide.js";

export function mountLibrary(X, { A, retro, campus, lite = false }) {
  const { PLANS, CAM } = A;
  const full = (seq) => !!PLANS[seq];
  // 轻量打开（2026-11-12：网址带 lib=N 时 main.js 只建 A 楼和第 N 条，别的楼、别的条都不建，见 main.js 的 LITE、lib-a.js 的 only）：
  //   别的有 3D 的条没建，目录里照样标成 3D（has3D），点它整页打开那一条（?lib=M）；退出方案库、回园区、去别的楼，整页打开完整的 01（?b=楼号 直接进那栋楼）。
  //   完整的 01（不带 lib）一条都不建，A 楼面板的「方案库」整页打开 ?lib=1
  const has3D = (seq) => full(seq) || (String(seq) !== "base" && seq in LIB_MODE);
  const goFull = (q = "") => location.assign(location.pathname + q);
  const S = { seq: null, stage: 1, step: 0, qty: {}, way: {}, pick: {}, tour: { i: 0, t: 0, auto: false }, fxStep: -1 };
  const presentation = () => [6, 8].includes(S.seq) ? INSTALLATION_FLOW : LEGACY_FLOW;
  // 左上角小卡、目录里的数：第 1～4 条用《方案库整理-20261113》新表的单项节能率 N（plan-fx-table.js，2026-11-16 用户要和首页卡片的「节能率」口径一致）；
  //   第 6、8 条单项 a；别的条照旧是 plan-index.js（11-09 旧表）的系统估算 c
  const FX = (seq) => FX_TABLE[seq] ?? null;
  const savingsRate = (plan) => FX(plan.seq) ? FX(plan.seq).N : [6, 8].includes(plan.seq) ? plan.a : plan.c;
  const singleRate = (seq) => [6, 8].includes(seq) || !!FX(seq);
  // ③ 第二版（plan-fx-table.js 写了 manual: true 的条，2026-11-16 第 1～4 条都写了）：进 ③ 直接是放完的样子，点「▶ 演示原理」才放（点着翻，见 demoOn）
  const fxManual = (seq) => !!FX(seq)?.manual;
  const fxDur = (P) => P?.fx?.dur ?? 3.4; // 和 lib-a.js 算 fxDone 用的同一个数
  for (const [seq, p] of Object.entries(PLANS)) S.qty[seq] = Object.fromEntries(p.calc.map((c) => [c.key, c.def]));
  const playback = createInstallationPlayback(S, LIB, { stages: [2, 4], enabled: () => [6, 8].includes(S.seq), plan: () => PLANS[S.seq], setStep, refresh: refreshPlayback, isMoving: () => X.isFlying() });
  const transitions = createInstallationTransitions(X, { state: S, library: LIB, enabled: () => presentation().smooth });

  // 装法（11-10 用户：小投资第 3、4 条各演示两种装法——方式一「原有柜子里加装」、方式二「新加飞奕箱」，过程都要演示出来；之后第 1、2 条和中投资以后各条也照这个写）：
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
  // 选型（2026-11-16 用户：第 2、4 条室内温度计「可以根据需求选择连线的或者是自带 4G模块电池版的，默认用4G版，加在交付清单里，最终选的是什么就放什么」）：
  //   方案写 pick: { name: "室内温度计", of: "4G温湿度", opts: [{ key, name, id }, ...], use(P, key) }，第 0 个是默认。和装法互不影响（两种装法都能选）。
  //   选中的 key 放在 LIB.pick（客房件按它换模型），use(P, key) 在 useWay 之后改这一种的步骤、讲解（useWay 每次先把讲解还原，所以 use 里直接改就行）；
  //   产品卡片：这一条方案的 products 里把 of 换成选中的 id；bom(v, way, pick) 第三个参数也是它。
  //   嵌在首页时和右边交付清单联动，照装法：首页调 __lib.setPick(i)，3D 里点了发 { type: "bbx-lib-pick", seq, pick, key }
  const pickI = (seq) => Math.min(S.pick[seq] ?? 0, (PLANS[seq]?.pick?.opts.length ?? 1) - 1);
  const pickKey = (seq) => PLANS[seq]?.pick?.opts[pickI(seq)]?.key ?? null;
  function usePick(P) {
    const pk = P?.pick;
    if (!pk) return (LIB.pick = null);
    const o = pk.opts[pickI(S.seq)];
    try {
      pk.use?.(P, o.key);
    } catch (err) {
      console.warn("方案库：选型没换成（照原样显示）", err);
    }
    const m = X.modes?.find((x) => x.id === P.mode);
    if (m) {
      const ids = pk.opts.map((x) => x.id), at = m.products.findIndex((n) => ids.includes(n));
      if (at >= 0 && m.products[at] !== o.id) m.products[at] = o.id;
    }
    return (LIB.pick = o.key);
  }
  const pickHtml = (P) => (P?.pick ? `<div class="lib-ways lib-picks" title="${esc(P.pick.name)}"><span>${esc(P.pick.name)}</span>${P.pick.opts.map((o, i) => `<button type="button" class="${i === pickI(S.seq) ? "on" : ""}" data-lib-pick="${i}">${esc(o.name)}</button>`).join("")}</div>` : "");

  // ---------- 界面 ----------
  // 顶部一行：‹ 全品类空调群控 / A 楼 · 水机系统 / 方案库（方案库里藏掉场景标题、楼栋按钮，tab 挪到正中）
  const crumb = document.createElement("nav");
  crumb.className = "lib-crumbbar";
  crumb.setAttribute("aria-label", "方案库位置");
  // 从首页方案详情点「看 3D 演示」进来的（网址带 lib=N，上一页是本站别的页面）：「‹」直接回上一页；否则退出方案库回 A 楼
  const fromHome = (() => {
    try {
      const r = new URL(document.referrer);
      return new URLSearchParams(location.search).has("lib") && r.origin === location.origin && r.pathname !== location.pathname && history.length > 1;
    } catch {
      return false;
    }
  })();
  crumb.innerHTML = `<button type="button" class="lib-back" ${fromHome ? 'data-lib-home title="回到上一页（方案详情）" aria-label="回到上一页"' : 'data-lib-close title="退出方案库，回到 A 楼" aria-label="退出方案库"'}>‹</button><button type="button" data-lib-campus title="回园区全景">${esc(X.$(".fs-title h1")?.textContent || "全品类空调群控")}</button><i>/</i><button type="button" data-lib-close title="退出方案库，回到 A 楼">A 楼 · 水机系统</button><i>/</i><b>方案库</b>`;
  // 左上角：当前这条方案（点名字展开目录换方案，S.menu）
  const tree = document.createElement("div");
  tree.className = "lib-tree";
  const banner = document.createElement("div");
  banner.className = "lib-banner";
  // ③ 分步讲解的供需对比条（fx.steps 里写了 bars 的步才出，画面上方正中；fx-steps.js）
  const fxBars = document.createElement("div");
  fxBars.className = "lib-fxbars";
  fxBars.hidden = true;
  document.body.append(crumb, tree, banner, fxBars);
  // 底部讲解条：就是场景原来的底部面板（产品卡片照旧由场景画，点了飞到产品），方案库里换个排法：
  //   左右两个圆按钮翻块（④ 里一步一步翻）、中间这一块的讲解（detail）、右边产品卡片、下面 ①～⑥ 进度（stages）
  const panel = X.$("[data-panel]");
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
  panel.insertBefore(stages, X.$("[data-kit]"));
  panel.append(prevBtn, detail, nextBtn);
  const benefits = createBenefitsPresentation({ state: S, library: LIB, panel, detail, banner, prev: prevBtn, next: nextBtn, plan: () => PLANS[S.seq], enabled: () => [6, 8].includes(S.seq), refresh: renderPlayer });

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
    tree.dataset.benefits = presentation().smooth && S.stage !== 5 ? "later" : "visible";
    const p = INDEX.find((x) => x.seq === S.seq);
    const g = p && groups.find((x) => x.list.includes(p));
    tree.classList.toggle("open", !!S.menu);
    const chips = p
      ? `<div class="lib-pick-chips"><span>${esc(p.invest)}</span>${savingsRate(p) != null ? `<span class="sv">${presentation().smooth || FX(p.seq) ? "本项预计节能" : "系统约省"} ${pct(savingsRate(p))}</span>` : `<span>不算节能</span>`}${has3D(p.seq) ? "" : `<span>${p.empty ? "原文待补" : "3D 待做"}</span>`}</div>`
      : "";
    const menu = !S.menu ? "" : `<div class="lib-menu">
      ${groups.map((gr) => `<div class="lib-group${OPEN.has(gr.key) ? " open" : ""}">
        <button type="button" class="lib-gname" data-group="${esc(gr.key)}"><i>${OPEN.has(gr.key) ? "▾" : "▸"}</i>${esc(gr.key)}<em>${gr.list.length}</em></button>
        ${OPEN.has(gr.key) ? INVESTS.filter((iv) => gr.list.some((x) => x.invest === iv)).map((iv) => `<div class="lib-invest">${iv}</div>
          ${gr.list.filter((x) => x.invest === iv).map((x) => `<button type="button" class="lib-item${S.seq === x.seq ? " on" : ""}${has3D(x.seq) ? "" : " text"}" data-seq="${x.seq}">
            <span class="lib-no">${x.seq}</span><span class="lib-name">${esc(x.name)}</span>
            <span class="lib-rate">${has3D(x.seq) ? (savingsRate(x) != null ? `${singleRate(x.seq) ? "单项 " : ""}${pct(savingsRate(x))}` : "—") : x.empty ? "待补" : "文字"}</span></button>`).join("")}`).join("") : ""}
      </div>`).join("")}
      <p class="lib-foot">标「单项」的百分比为本项设备或系统的预估节能率，其余沿用原方案系统估算值；标「文字」的只有说明，3D 待做。</p></div>`;
    tree.innerHTML = `<div class="lib-pick"><button type="button" class="lib-pick-btn" data-lib-menu aria-expanded="${!!S.menu}" title="${S.menu ? "收起目录" : "换一条方案"}">
        <small>${g ? `${esc(g.key.replace(/ › /g, " · "))} · ${g.list.indexOf(p) + 1} / ${g.list.length} · 点名字换方案` : "方案库"}</small>
        <b><span>${p ? esc(p.name) : "选一条方案"}</span><i>${S.menu ? "▴" : "▾"}</i></b></button>${chips}</div>${menu}`;
    if (S.menu) fit();
  }

  function bomOf(seq) {
    return PLANS[seq].bom(S.qty[seq], wayKey(seq), pickKey(seq));
  }
  const bomRows = (seq) => bomOf(seq).map(([n, q, rule]) => `<b>${esc(n)}</b><span class="q">× ${q}</span><span title="${esc(rule)}">${esc(rule)}</span>`).join("");
  // 巡看：一块里要看好几处（例如 ③ 产品装在三个地方），镜头每隔 hold 秒自己走到下一处；点圆点直接去那一处
  //   小投资第 1～4 条（FX(seq) 有值）不自己走：停在第 1 站，点圆点才换（2026-11-17 用户：「这部分不要画面自动跳转，由用户手动点击切换」，见 apply 里 S.tour 那行）
  const tourHtml = (st) => (st.tour ? `<div class="lib-tour">${st.tour.map((t, i) => `<button type="button" class="${i === S.tour.i ? "on" : ""}" data-lib-tour="${i}"><i></i>${esc(t.label)}</button>`).join("")}</div>` : "");
  // 讲解：stages[n].says 按巡看到了第几站换（[{ from: 站号, text }]，例如第 4 条 ③ 的节能原理两句分两站说），没写就是 say
  const sayOf = (st) => (st.says ? (st.says.filter((s) => S.tour.i >= s.from).at(-1) ?? st.says[0]).text : st.say ?? "");
  function tourGo(i) {
    const st = PLANS[S.seq]?.stages?.[S.stage];
    if (!st?.tour?.[i]) return;
    tourSet(st, i);
    fly(st.tour[i].cam);
  }
  // 巡看停到第 i 站（圆点、讲解跟着换），镜头不动：tourGo 用；切温度计原地换时把站号放回去（setPick 的 stay）
  function tourSet(st, i) {
    S.tour = { i, t: 0, auto: S.tour.auto };
    LIB.tourI = i;
    detail.querySelectorAll("[data-lib-tour]").forEach((b, k) => b.classList.toggle("on", k === i));
    if (st.says && S.stage !== 4) {
      const t = detail.querySelector(".lib-say-t"), text = sayOf(st);
      if (t && t.textContent !== text) (t.textContent = text), requestAnimationFrame(fitBody);
    }
  }
  // 底部讲解条：第几块、这一块讲什么（安装过程是这一步装什么）、装法切换、巡看、节能效益演示说明、配套数量填台数出清单；左右按钮、①～⑤ 进度
  function renderPlayer() {
    const flow = presentation();
    const { order: ORDER, labels: SLOT, numbers: NUM, slotOf } = flow;
    panel.dataset.installationFlow = flow.smooth ? "five" : "legacy";
    panel.dataset.libraryStage = S.stage;
    if (benefits.enabled()) panel.dataset.benefitsFormat = "reference";
    else delete panel.dataset.benefitsFormat;
    const p = INDEX.find((x) => x.seq === S.seq);
    const P = p && PLANS[p.seq];
    panel.classList.toggle("lib-textonly", !!p && !P);
    // ① 原本状态不列产品卡片（2026-11-13 用户：「原本状态显示要加装的产品会让人误解」——那时候还没装，卡片从 ② 推荐产品起才出）
    panel.classList.toggle("lib-s1", !!P && S.stage === 1);
    stages.hidden = !P;
    prevBtn.hidden = nextBtn.hidden = !P;
    if (!p) return void (detail.innerHTML = "");
    if (!P) {
      // 只有文字说明的条目：用什么、在园区哪里、节能怎么算
      const devs = p.devices.length ? p.devices.map((d) => `<b>${esc(d.name)}</b>${d.rule ? `（${esc(d.rule)}）` : ""}`).join("、") : "原文没列设备";
      const go = p.go === "D" ? `<button type="button" class="lib-link" data-lib-go="D">去 D 楼看现有 3D 场景 ›</button>` : "";
      detail.innerHTML = `<div class="lib-eye"><span>${p.empty ? "原文只有标题，内容待补充" : "这一条只有文字说明，3D 演示待做"}</span></div>
        <p class="lib-say">用什么：${devs}</p>
        <p class="lib-sub">在园区哪里：${esc(p.where)}${p.c != null ? ` · 单项省 ${pct(p.a)} × 占空调用电 ${pct(p.b)} ≈ 系统省 ${pct(p.c)}（推算）` : ""}${go}</p>
        ${p.notes.length ? `<p class="lib-sub">原文备注：${p.notes.map(esc).join("；")}</p>` : ""}`;
      return;
    }
    const st = P.stages?.[S.stage] ?? {};
    const n = P.steps.length;
    const cur = slotOf(S.stage);
    let eye = `${NUM[cur]} ${SLOT[cur]} · ${cur + 1} / ${ORDER.length}`;
    let say = sayOf(st);
    let more = "";
    if (flow.grouped && [2, 3, 6].includes(S.stage)) eye += ` · ${STAGES[S.stage - 1]}`;
    else if (S.stage === 2) eye += ` · ${STAGES[1]}`;
    if (S.stage === 4) (eye += ` · 安装第 ${S.step + 1} / ${n} 步`), (say = P.steps[S.step].text);
    else more += tourHtml(st);
    // 节能效益：演示放着的时候是「跳过演示 ›」（直接到放完的样子，下面的计算卡片出来），放完是「再放一遍」；每帧按 LIB.fxDone 切（见 onFrame）
    const replay = S.stage === 5 && P.fx ? (benefits.enabled() ? benefitPlayButton() : fxManual(p.seq) ? fxPlayHtml(LIB.fxT < fxDur(P))
      : `<button type="button" class="lib-link" data-lib-skip title="不看演示，直接看节能计算">跳过演示 ›</button><button type="button" class="lib-link" data-lib-replay hidden>再放一遍</button>`) : ""; // 演示说明和讲解文字基本是同一句，不再单列
    if (playback.active() && S.stage === 4) eye += ` <button type="button" class="lib-link" data-lib-playback>${playbackLabel()}</button>`;
    if (S.stage === 4 && !playback.active()) {
      eye += ` <button type="button" class="lib-link" data-lib-step-replay>重放本步</button>`;
    }
    if (S.stage === 6)
      more += `<div class="lib-calc">${P.calc.map((c) => `<div class="lib-qrow"><span>${esc(c.label)}</span><span class="lib-stepper"><button type="button" data-lib-dec="${c.key}" aria-label="减一">−</button><input type="text" inputmode="numeric" value="${S.qty[p.seq][c.key]}" data-lib-qty="${c.key}" aria-label="${esc(c.label)}"><button type="button" data-lib-inc="${c.key}" aria-label="加一">+</button></span></div>`).join("")}</div>
        <div class="lib-bom">${bomRows(p.seq)}</div>`;
    // ③ 节能效益不出「室内温度计」切换（11-17 用户截图：「节能效益这里不需要显示 温度计的切换吧？」）：这一步讲的是原理，不看选了哪款；②④⑤ 照旧
    // 第 1～4 条的 ③：讲解是表里「节能原理」（按原话缩写，11-17 用户定两行以内），前面标一个「节能原理」（tourGo 换站时只换后面那段字，见 sayOf）
    // sayKey（plan-fx-table.js 可写，默认「节能原理」）：非节能的条（第 13 条本地系统）讲的不是省电，标「讲什么」（2026-11-18 晚加，第 1～4 条没写，照旧）
    const why = S.stage === 5 && (FX(p.seq) || benefits.enabled()) ? `<span class="lib-say-k">${esc(FX(p.seq)?.sayKey ?? "节能原理")}</span>` : "";
    detail.innerHTML = `${flow.grouped ? installationNavigation(S.stage) : ""}<div class="lib-eye"><span>${eye}${replay}</span>${S.stage >= 2 && (!flow.grouped || S.stage !== 5) ? `<span class="lib-opts">${wayHtml(P, "lib-ways")}${S.stage === 5 ? "" : pickHtml(P)}</span>` : ""}</div><p class="lib-say">${why}<span class="lib-say-t">${esc(say)}</span></p>${more}`;
    prevBtn.disabled = S.stage === 1;
    nextBtn.disabled = S.stage === flow.afterInstallation;
    prevBtn.title = S.stage === 4 ? "上一步（←）" : "上一块（←）";
    nextBtn.title = nextBtn.disabled ? "已到最后" : S.stage === 4 && S.step + 1 < n ? "下一步（→）" : S.stage === flow.beforeInstallation ? "下一步：开始施工演示（→）" : `下一步：${STAGES[(S.stage === 4 ? flow.afterInstallation : flow.next[S.stage]) - 1]}（→）`;
    prevBtn.setAttribute("aria-label", prevBtn.title);
    nextBtn.setAttribute("aria-label", nextBtn.title);
    S.demoKey = null; // ③ 演示中重画了讲解条：下一帧按演示的步再摆一次左右按钮（onFrame 的 demoButtons）
    const sub = S.stage === 2 ? 1 : S.stage === 4 ? S.step + 2 : 0;
    stages.innerHTML = ORDER.map((ks, i) => {
      const fill = i < cur ? 100 : i > cur ? 0 : ks.length > 1 ? flow.grouped ? installationProgress(S.stage, S.step, n) : Math.round((sub / (n + 1)) * 100) : 100;
      return `<button type="button" class="lib-chip${i === cur ? " on" : i < cur ? " done" : ""}" data-lib-stage="${ks[0]}" style="--p:${fill}%"><span>${NUM[i]}</span>${SLOT[i]}</button>`;
    }).join("");
    benefits.render();
    requestAnimationFrame(fitBody); // 产品卡片在这之后才换（X.refreshPanel），下一帧再量
  }
  // 讲解条放不下（⑤ 台数 + 清单行多、首页窄框）时只让上面的讲解和清单在自己那块里滚，①～⑤ 进度和产品卡片不动。
  //   11-13 用户截图：原来是整条讲解条滚动、进度那一行单独铺一块不透明的底色挡住滚上来的字，背后 3D 一变颜色（例如绿色主机）那一行就成了一块色差的长方形
  function fitBody() {
    detail.style.maxHeight = "";
    detail.classList.remove("lib-scroll");
    if (!LIB.open || panel.hasAttribute("data-folded")) return;
    const over = panel.scrollHeight - panel.clientHeight;
    if (over > 1) (detail.style.maxHeight = `${Math.max(56, detail.offsetHeight - over)}px`), detail.classList.add("lib-scroll"); // lib-scroll：底边渐隐，看得出下面还有
  }
  // ③ 第二版（fxManual 的条）的按钮：平时是「▶ 演示原理」（实心飞奕蓝，点了从头放）；放着的时候同一个位置换成浅底的「跳过演示 ›」（直接回到放完的样子，
  //   第 4 条那种巡看好几站的要放十几秒，讲到一半客户想看结论时用得上）。放完自己换回「▶ 演示原理」，再点就再从头放一遍。每帧按 fxT 切（onFrame）
  const FX_PLAY = `<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2.2 1.2 8.8 5 2.2 8.8z" fill="currentColor"/></svg>演示原理`;
  const fxPlayHtml = (playing) => `<button type="button" class="lib-fxplay${playing ? " playing" : ""}" data-lib-fxplay title="${playing ? "不看了，直接回到放完的样子" : "从头放一遍节能原理的动画"}">${playing ? "跳过演示 ›" : FX_PLAY}</button>`;
  // 节能效益：跳过演示 = 演示时间直接拨到结束（LIB.fxDone，计算卡片出来、各条的读数牌是放完的样子），镜头去巡看的最后一处（2026-11-11 用户）；
  //   再放一遍 = 时间拨回 0，巡看从第一处重新自己走（不然跳过以后再放，镜头会停在最后一处）
  //   第 1～4 条（11-16，fxManual）：「▶ 演示原理」就是 replayFx；演示中的「结束演示 ×」、最后一步点下一步就是 skipFx
  function skipFx() {
    if (benefits.enabled()) return benefits.finish();
    const P = S.seq && PLANS[S.seq];
    if (!P || S.stage !== 5) return;
    LIB.fxHold = false;
    LIB.fxT = Math.max(LIB.fxT, P.fx?.dur ?? 3.4);
    LIB.fxDone = true;
    const tour = P.stages[5]?.tour;
    S.tour.auto = false;
    if (tour && !presentation().smooth) tourGo(tour.length - 1);
    if (P.fx?.steps) enterStep(-1); // 分步讲解跳过：收回讲解、柜门、对比条，再飞回全显示的镜头（enterStep 里先收再取景，01-2 查到先飞后收镜头会小一圈）
  }
  function playbackLabel() {
    return S.playback.complete ? "重放本步" : S.playback.paused ? "继续本步" : "暂停本步";
  }
  function refreshPlayback() {
    const button = detail.querySelector("[data-lib-playback]");
    if (button) button.textContent = playbackLabel();
  }
  function replayFx() {
    if (benefits.enabled()) return benefits.start();
    const P = S.seq && PLANS[S.seq];
    LIB.fxT = 0;
    LIB.fxDone = false; // 马上改（lib-a.js 下一帧才重算）：同一帧里别处读到的还是「放完」
    const tour = P?.stages?.[5]?.tour;
    if (tour && !presentation().smooth) (S.tour.auto = true), tourGo(0);
    else if (fxManual(S.seq) && !P.fx?.steps && P.stages[5]?.cam) fly(P.stages[5].cam); // 第二版：全显示时可能转过视角，点「▶ 演示原理」先回到演示的镜头再放（分步讲解的条由第 1 步自己飞）
    LIB.fxHold = false;
  }
  // ---------- ③ 分步讲解（方案 fx 写了 steps，fx-steps.js；2026-11-16 第 1 条先用，第 2 条起照着配） ----------
  //   每帧（onFrame）按 LIB.fxT 算到第几步，换步时 enterStep：讲解条换成这一步的字（前面标「第 n / 共几 步」）、开关柜门、飞镜头（0.6 秒；减少动态效果时直接到位）。
  //   i = -1（放完、跳过、切装法、离开 ③）：讲解换回这一块原来的、柜门回到这一块的；
  //   镜头：自然放完时最后一步本来就停在这一块的镜头，跳过由 skipFx 飞回去，切装法 / 离开由 apply 摆
  // 全显示的镜头：进 ③ 时 apply 算好记在 S.fxHome，最后一步、放完、跳过都飞回这一个，不重算——fitView 的结果跟出发时的镜头有关
  //   （迭代没完全收敛：从 ② 进来和从第 4 步飞回来，算出来差几厘米～十几厘米），重算的话放完的画面和进来时对不上（方式二实测差约 20 像素）
  //   FX_HOMES（01-2 提议）：每条 × 每种装法第一次进 ③ 算出的全显示镜头存下来，之后切装法、离开 ③ 再回来都用这一个，不再随出发镜头差 5～15 像素；
  //   窗口大小变了（首页左栏展开 / 收起也会变 iframe 宽）就清掉重算
  const FX_HOMES = new Map();
  function flyHome(opts) {
    const k = PLANS[S.seq]?.stages?.[5]?.cam;
    if (!k) return;
    if (S.fxHome?.k === k && S.fxHome.seq === S.seq) return (CAM[k] = S.fxHome.at.map((v) => [...v])), fly(k, { ...opts, keep: true });
    fly(k, opts);
  }
  function doorsTo(doors = []) {
    const open = new Set(doors);
    for (const [name, cab] of Object.entries(A.DOORS ?? {})) X.toggle(cab, open.has(name));
  }
  function enterStep(i) {
    const P = S.seq && PLANS[S.seq], was = S.fxStep;
    S.fxStep = i;
    const step = i >= 0 && P?.fx?.steps?.[i];
    // 左上角供需对比条、下面「本项预计节能」+ 换算横条：整段演示都不出（2026-11-17 用户 u22 红框）。横条在 onFrame 里按 demoOn 收，
    //   对比条（fx.steps 里写了 bars 的步原来才出）不再出；最后一步原来让结果小牌亮一下（flash），也不出——讲解里已经有「节能约 N%」
    fxBars.hidden = true;
    if (!step) {
      // 放完 / 跳过：讲解（连「▶ 演示原理」按钮）换回来、柜门回到这一块的，讲解条按原话量好高度（原话两行时讲解条变高），再按全显示取景飞回去
      //   ——镜头和进 ③ 时一模一样（进来时 apply 也是先量再取景）。自然放完时最后一步本来就在这个镜头，这里只是按讲解条新的高度对准；离开 ③ / 切装法由 apply 摆
      if (was >= 0 && P && LIB.open && S.stage === 5) {
        demoSync(); // 先把演示条摆回底部（不等下一帧），下面量高度、取景按底部的讲解条
        renderPlayer(), doorsTo(P.stages[5].doors), fitBody();
        if (!P.stages[5].tour) flyHome({ snap: fxReduced() });
      }
      return;
    }
    const say = detail.querySelector(".lib-say");
    if (say) (say.innerHTML = `<button type="button" class="lib-fxend" data-lib-fxend title="不看了，回到全显示">结束演示 ×</button><span class="lib-say-k">第 ${i + 1} / ${P.fx.steps.length} 步</span><span class="lib-say-t">${esc(step.say)}</span>`), requestAnimationFrame(fitBody);
    doorsTo(step.doors ?? P.stages[5].doors);
    S.fxCamNow = undefined; // 这一步的镜头马上按 fxCam 飞（第 0 项）；这一步里到点换镜头在 onFrame 的 fxAim 里
    fxAim(P, i);
    // 隔两帧再对准一次（镜头从半路接着飞，看不出来）：讲解条按这一步的字量好高度、模型陆续加载完以后，取景按最新的算
    requestAnimationFrame(() => requestAnimationFrame(() => { if (S.fxStep === i && PLANS[S.seq] === P) (S.fxCamNow = undefined), fxAim(P, i); }));
  }
  // ---------- ③ 演示的全局 / 局部（2026-11-17 用户：「无论是演示 还是 安装的流程……不能只局部的跳转，还得考虑到全局的视角，结合着，做到怎么让人容易理解看懂」） ----------
  //   全局镜头每条一个，框住这条涉及的几处（例第 2 条：B1 两台主机、3F / 4F 客房、楼外的云），名字写在方案顶层 P.wide（④ 安装用同一个，bbx-bottom-2 补）；
  //   fx.wide 写了就用 fx 的，都没写用 fx.wide0（方案文件自己备的，P.wide 补上以前先用它），再没有就跳过全局那段。
  //   步骤表 cams 里写 "@wide" 的那一段就是全局，例 [[0, "@wide"], [2.2, "b2fxret"]]：先全局 1.5 秒（光点走完这一步的起点 → 终点），再 ≤ 0.7 秒飞到局部。
  //   什么时候出全局（11-17 统一标准）：第 1 步先出；信号 / 动作跨地方走的那一步出（客房 → 云 → 机房、机房 → 配电室）；同一个地方连着的几步不出，直接局部。
  //   现在用的镜头名放在 LIB.fxCam，是不是全局放在 LIB.fxWide（方案文件按它收放牌子：全局只挂两头的位置牌，局部的牌收起）
  const FX_WIDE = "@wide";
  const wideOf = (P) => P?.fx?.wide ?? P?.wide ?? P?.fx?.wide0 ?? null;
  function fxCam(P, si, t) {
    const st = P?.fx?.steps?.[si];
    if (!st) return null;
    const wide = wideOf(P);
    let k, first;
    for (const [at, c0] of st.cams ?? [[0, st.cam ?? null]]) {
      if (c0 === FX_WIDE && !wide) continue; // 没有全局镜头：跳过这段，先停在后面第一个局部镜头
      const c = c0 === FX_WIDE ? wide : c0;
      if (first === undefined) first = c;
      if (t >= at) k = c;
    }
    return k ?? first ?? null; // null：这一步没写镜头（最后一步）→ 回全显示的镜头
  }
  // 按 fxCam 对准：和现在的不一样才飞（每帧调；enterStep 先把 S.fxCamNow 清掉强制飞一次）
  function fxAim(P, si) {
    const want = fxCam(P, si, LIB.fxT - stepStart(P.fx, si));
    LIB.fxCam = want;
    LIB.fxWide = !!want && want === wideOf(P);
    if (want === S.fxCamNow) return;
    S.fxCamNow = want;
    const opts = { secs: PACE.fly - 0.1, snap: fxReduced() };
    if (want) fly(want, { ...opts, side: true }); // 这一步自己的镜头让开上方的演示条（freeRect 的 side）；飞 0.6 秒，第 0.7 秒起就开始动作（fx-steps.js 的 PACE）
    else if (panel.classList.contains("lib-demo") && P.stages[5]?.cam) fly(P.stages[5].cam, { ...opts, side: true }); // 没写（最后一步）：全显示的那个镜头，按上方的演示条重算（不然顶上一截压在演示条下面）；放完 flyHome 回记下的那个
    else flyHome(opts);
  }
  // ---------- ③ 演示原理时讲解条只留「上一步 / 下一步」（2026-11-16 16:37 用户：「当进入到原理演示的时候，这块把没用的隐藏掉，只显示原理演示的上一步下一步按钮，演示结束再还原」） ----------
  //   演示中（fxManual 的条、写了 fx.steps、LIB.fxT < dur）：讲解条根节点加 .lib-demo，CSS 把顶上「③ 节能效益 · 3 / 5」那行（连装法切换，和放在那一行的别的切换）、
  //   产品小卡、①～⑤ 进度藏掉，只剩「第 n / N 步」+ 讲解和一个小的「结束演示 ×」；左右两个大按钮换成演示的上一步 / 下一步（键盘 ← → 也是）。
  //   不再自己往下走：每一步放到 act（fx-steps.js，这一步的动作做完）就停住（LIB.fxHold），点「下一步」时间拨到下一步开头；「上一步」拨到上一步开头、重放那一步；
  //   最后一步点「下一步」或「结束演示 ×」= 跳过（skipFx），回到全显示、讲解条还原
  // 演示条挪到画面中上方、整体变小（2026-11-17 用户 u21）：演示中讲解条（.lib-demo）不在底部，放到顶上一行（路径条、标签栏、首页嵌着时左上角「← 返回」、
  //   右上「标注」那排）下面，左右居中；整页时左上角方案小卡还在，挡着就往右让开小卡（demoPlace 算好位置写进 --demo-top / --demo-x / --demo-w）。
  //   底部空出来，演示每一步的镜头按上方的演示条取景（freeRect 的 side）；牌子让路（tidy、lib-cut 的 boxes）量的是讲解条本身，挪到上面也照算
  function demoOn() {
    const P = S.seq && PLANS[S.seq];
    return !!(LIB.open && S.stage === 5 && P?.v2 && P.fx?.steps && fxManual(S.seq) && LIB.fxT < fxDur(P));
  }
  const DEMO_W = 760; // 演示条最宽多少（讲解最多两行，按这个宽度写）
  function demoPlace() {
    const W = innerWidth, m = 16, R = (el) => el?.getBoundingClientRect();
    const row = [crumb, document.querySelector(".toptabs"), document.querySelector(".embed-back"), document.querySelector(".fs-tools")].map(R).filter((r) => r?.width && r.top < 90);
    const y = Math.round(Math.max(14, ...row.map((r) => r.bottom + 10)));
    const pick = R(tree.querySelector(".lib-pick"));
    const x0 = pick?.width && pick.bottom > y ? pick.right + m : m, x1 = W - m;
    const w = Math.max(0, Math.min(DEMO_W, x1 - x0)), cx = Math.min(Math.max(W / 2, x0 + w / 2), x1 - w / 2);
    panel.style.setProperty("--demo-top", `${y}px`);
    panel.style.setProperty("--demo-x", `${Math.round(cx)}px`);
    panel.style.setProperty("--demo-w", `${Math.round(w)}px`);
  }
  // 讲解条换成 / 换回演示的样子（.lib-demo）；变了返回 true。每帧（onFrame）调；进 ③ 全显示时 apply 也先调一次，取景前讲解条就回到底部
  function demoSync() {
    const demo = demoOn();
    if (panel.classList.contains("lib-demo") === demo) return false;
    if (demo) demoPlace();
    panel.classList.toggle("lib-demo", demo);
    document.body.classList.toggle("lib-fxdemo", demo); // 演示中柜子 / 箱子的「点击开门」牌都收起（fullscreen.css）：演示不是让人点柜门的，牌子还常压在别的牌、方案小卡上（11-16 自查）
    if (!demo) panelTop(); // 回到底部：节能横条按讲解条上沿摆（演示时 ResizeObserver 不记上方的位置）
    return true;
  }
  function demoGo(d) {
    const P = PLANS[S.seq], n = P.fx.steps.length, i = Math.max(0, S.fxStep) + d;
    if (i < 0) return;
    if (i >= n) return skipFx();
    LIB.fxT = stepStart(P.fx, i);
    LIB.fxDone = false;
    LIB.fxHold = false;
    enterStep(i); // 马上换（不等下一帧）：同一步里点「上一步」不换步号，也要从这一步开头重放（镜头、讲解）
  }
  // 左右大按钮：演示中是上一步 / 下一步（第 1 步时上一步变灰；最后一步的下一步 = 结束演示），演示完由 renderPlayer 还原
  function demoButtons(i, n) {
    prevBtn.disabled = i <= 0;
    nextBtn.disabled = false;
    prevBtn.title = i <= 0 ? "已经是第 1 步" : "演示上一步（←）";
    nextBtn.title = i >= n - 1 ? "结束演示，回到全显示（→）" : "演示下一步（→）";
    prevBtn.setAttribute("aria-label", prevBtn.title);
    nextBtn.setAttribute("aria-label", nextBtn.title);
  }
  // 讲解条左右按钮（键盘 ← →）：平常一块一块翻（顺序见开头 ORDER）；预设与安装里先预设场景、再一步一步翻
  function back() {
    if (benefits.playing()) return benefits.go(-1);
    const P = S.seq && PLANS[S.seq];
    if (!P) return;
    if (demoOn()) return demoGo(-1); // ③ 演示中：演示上一步
    if (S.stage === 4) return setStep(S.step - 1);
    const flow = presentation();
    if (S.stage === flow.afterInstallation) return setStep(P.steps.length - 1);
    if (flow.prev[S.stage]) setStage(flow.prev[S.stage]);
  }
  function fwd() {
    if (benefits.playing()) return benefits.go(1);
    const P = S.seq && PLANS[S.seq];
    if (!P) return;
    if (demoOn()) return demoGo(1); // ③ 演示中：演示下一步（最后一步 = 结束演示）
    if (S.stage === 4) return setStep(S.step + 1);
    const flow = presentation();
    if (S.stage === flow.beforeInstallation) return setStep(0);
    if (flow.next[S.stage]) setStage(flow.next[S.stage]);
  }
  // 产品卡片角上标数量（⑥ 改了台数跟着变）
  X.onPanel((mode) => {
    if (!mode.lib || !S.seq || !full(S.seq)) return;
    const q = Object.fromEntries(bomOf(S.seq).map(([n, n2]) => [n, n2]));
    document.querySelectorAll("[data-kit] .pcard").forEach((b) => {
      b.querySelector(".lib-qty")?.remove();
      const alias = PLANS[S.seq].productAliases?.[b.dataset.product];
      if (alias) {
        b.querySelector("span").textContent = alias;
        b.title = `${alias} · 原文设备名，图为外形参考，型号与接口待核定`;
        b.querySelector("a")?.remove();
      }
      const count = q[alias ?? b.dataset.product];
      if (count != null) b.insertAdjacentHTML("beforeend", `<em class="lib-qty">× ${count}</em>`);
    });
  });

  // ---------- 聚焦：本条方案无关的东西虚化成半透明，标签收起（楼层标签、楼名留着认位置） ----------
  const GHOST = new THREE.MeshBasicMaterial({ color: "#dfe4ea", transparent: true, opacity: 0.13, depthWrite: false });
  // 虚化发绿 / 发暗（2026-11-12 修）：好几处效果每帧直接改「自己身上的材质」的颜色、透明度（4F 取电指示灯 main.js、parts.js 的 led()、a9 / a10 的进度条……），
  // 被虚化后那个材质已经换成这一份全场共用的 GHOST，一改整片虚化的东西都跟着变色（01-1、01-2 在 03、04 查到同样的原因）。
  // 共用一份是为了省内存，所以不复制：GHOST 的颜色、透明度锁住，谁来改都不生效（color.set / copy / lerp 改的是同一个 Color 对象，换成只读的那份）
  {
    const FIXED = GHOST.color.clone();
    const noop = function () { return this; };
    for (const k of ["set", "setHex", "setRGB", "setHSL", "setStyle", "setScalar", "copy", "lerp", "lerpColors", "multiply", "multiplyScalar", "add", "offsetHSL", "convertSRGBToLinear", "convertLinearToSRGB"]) GHOST.color[k] = noop;
    Object.defineProperties(GHOST.color, { r: { get: () => FIXED.r, set() {} }, g: { get: () => FIXED.g, set() {} }, b: { get: () => FIXED.b, set() {} } });
    Object.defineProperty(GHOST, "opacity", { get: () => 0.13, set() {} });
    Object.defineProperty(GHOST, "color", { value: GHOST.color, writable: false });
  }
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

  const AC_W = 62;
  // 第 1～4 条（11-16 用户：照新表「能耗基准 / 占系统能耗 M% / 系统整体节能率（换算值）」的说法，替掉原来的「空调用电」）：
  //   左边结果小牌、右边换算（fxManual 的条进 ③ 就全显示，banner.done）：上面一条整根是系统能耗、里面 M% 那一截是能耗基准、再里面省下的那一小截，
  //   右边算式「主机的能耗省 10% × 占系统能耗 50% ≈ 系统整体约 5%」。第 4 条 M = 100%（能耗基准就是系统能耗）：两根合成一根，不画两根一样长的
  const fxBannerHtml = (F) => {
    const whole = F.M >= 100;
    return `<div class="lib-fxbadge"><small>本项预计节能</small><span>${esc(F.short)}节能 <b>${pct(F.N)}</b></span><em>能耗基准：${esc(F.base)}</em></div>
    <div class="lib-fxconv"><div class="lib-nest">
      ${whole ? `<div class="it"><i style="width:100%"></i><span>${esc(F.base)} = 系统能耗（占 ${pct(F.M)}）</span></div>`
        : `<div class="ac"><i style="width:100%"></i><span>系统能耗（算 100%）</span></div><div class="it"><i style="width:${F.M}%"></i><span>${esc(F.base)} 占 ${pct(F.M)}</span></div>`}
      <div class="sv"><i style="width:max(3px, ${(F.M * F.N) / 100}%)"></i><span>省下 ${pct(F.N)} → 系统整体少 ${pct(F.sys)}</span></div></div>
      <div class="lib-eqn"><div><span>${esc(F.base)}省 <b>${pct(F.N)}</b></span><i>×</i><span>占系统能耗 <b>${pct(F.M)}</b></span><i>≈</i><span class="hl">系统整体约 <b>${pct(F.sys)}</b></span></div>
      <small>系统整体节能率是换算值，不是实测</small></div></div>`;
  };
  const bannerHtml = (p, P) => {
    if (FX(p.seq)) return FX(p.seq).N == null ? "" : fxBannerHtml(FX(p.seq)); // N 不写（非节能的条）：不出节能横条，左上角照旧「不算节能」（11-18 晚加，第 1～4 条都写了 N，照旧）
    if (benefits.enabled()) return benefitResult(p, P, S.qty[S.seq]);
    return p.c == null ? "" : `<div class="lib-nest">
      <div><i style="width:100%"></i><span>客户总用电</span></div>
      <div class="ac"><i style="width:${AC_W}%"></i><span>空调用电（算 100%）</span></div>
      <div class="it"><i style="width:${(AC_W * p.b) / 100}%"></i><span>${esc(P.item)} 占 ${pct(p.b)}</span></div>
      <div class="sv"><i style="width:max(3px, ${(AC_W * p.b * p.a) / 10000}%)"></i><span>省下 ${pct(p.a)} → 空调用电少 ${pct(p.c)}</span></div></div>
    <div class="lib-eqn"><div><span>${esc(P.item)}自己省 <b>${pct(p.a)}</b></span><i>×</i><span>占空调用电 <b>${pct(p.b)}</b></span><i>≈</i><span class="hl">空调用电省 <b>${pct(p.c)}</b></span></div>
      <small>省的是空调用电的 ${pct(p.c)}，不是客户总用电的；推算值，不是实测；几条不能直接相加</small></div>`;
  };

  // ---------- 状态 ----------
  // 空出来的那块屏幕：左上角方案小卡下面、底部讲解条上面（⑤ 再让开节能横条），左右到屏幕边
  //   side（③ 分步讲解每一步的镜头）：左上角方案小卡和它下面的对比条占着左边一列，这一步要看的东西放到这一列右边、从顶上标签栏下面开始，
  //   比整条宽、只用小卡下面那一截高出一半（整页 1280 × 800 时约 890 × 340，不然只有约 230 高，柜子里的 W01P 看不清）。全显示的镜头不用 side，和原来一样
  //   11-17 起演示中讲解条在上方（demoPlace）：side 取演示条 / 小卡下面到画面底边的整宽一块；进 ③ 全显示（讲解条在底部）还是上面这套
  function freeRect({ side = false } = {}) {
    const W = innerWidth, m = 22;
    const pick = tree.querySelector(".lib-pick")?.getBoundingClientRect();
    if (side && panel.classList.contains("lib-demo")) {
      // ③ 演示中：讲解条挪到了上方（demoPlace），下面的横条收着，对比条不出——从演示条和左上角方案小卡下面起，到画面底边，左右整宽
      const bar = panel.getBoundingClientRect();
      return { x0: m, x1: W - m, y0: Math.max(bar.bottom, pick?.height ? pick.bottom : 0, 64) + m, y1: innerHeight - m };
    }
    if (side) {
      let y1 = panel.getBoundingClientRect().top;
      if (banner.innerHTML) y1 -= 12 + (banner.offsetHeight || 118);
      const left = [pick, !fxBars.hidden && fxBars.getBoundingClientRect()].filter((r) => r?.width);
      return { x0: Math.max(m, ...left.map((r) => r.right + m)), x1: W - m, y0: 64 + m, y1: y1 - m };
    }
    let y1 = panel.getBoundingClientRect().top;
    if (S.stage === 5 && banner.innerHTML) y1 -= 12 + (banner.offsetHeight || 118);
    if (presentation().smooth && [2, 4].includes(S.stage)) y1 -= 65;
    const bars = !fxBars.hidden && fxBars.getBoundingClientRect(); // ③ 分步讲解的对比条（画面上方）
    return { x0: m, x1: W - m, y0: Math.max(pick?.bottom ?? 0, 64, bars ? bars.bottom : 0) + m, y1: y1 - m };
  }
  // 镜头：从 dir 方向看，把 box 里的东西正好放进空出来的那块屏幕（照 campus.js 的 viewFor 迭代）
  function fitView({ box, dir, pad = 1.06 }, opts) {
    const W = innerWidth, H = innerHeight, want = freeRect(opts);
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
  // secs：飞几秒（不给用 kit 默认 1.1 秒）；snap：直接到位（③ 分步讲解在减少动态效果时用）；side：取景让开左边一列（freeRect）
  //   keep：不重算，飞到 CAM[k] 现有的（③ 分步讲解回全显示时用进 ③ 时记下的那个，见 flyHome）
  const fly = (k, { secs, snap = false, side = false, keep = false } = {}) => {
    const installView = S.stage === 4 ? `${S.seq}|${wayKey(S.seq)}|${k}` : null;
    if (presentation().smooth && installView && S.installView === installView && !window.__libSnap && !S.snap && !snap) return;
    S.installView = installView;
    if (A.VIEW?.[k] && !keep) CAM[k] = fitView(A.VIEW[k](), { side }); // 每次现算：模型是陆续加载的，面板高度也会变
    if (!CAM[k]) return;
    S.cam = k;
    if (window.__libSnap || S.snap || snap) X.camera.position.set(...CAM[k][0]), X.controls.target.set(...CAM[k][1]), X.controls.update(); // 镜头直接到位（自测用 / 遮罩下打开）
    if (!presentation().smooth || window.__libSnap || S.snap || snap) return X.flyTo(...CAM[k], secs ? { duration: secs } : {});
    const position = new THREE.Vector3(...CAM[k][0]), target = new THREE.Vector3(...CAM[k][1]);
    const travel = X.camera.position.distanceTo(position) + X.controls.target.distanceTo(target);
    if (travel < .025) return;
    const distance = Math.max(1, X.camera.position.distanceTo(X.controls.target), position.distanceTo(target));
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? .01 : Math.min(1.35, .85 + travel / distance * .2);
    const guided = !S.playback.paused;
    playback.holdForView();
    X.flyTo(...CAM[k], { duration, paused: () => guided && S.playback.paused });
  };
  // ---------- ④ 安装换地方先全局、再拉近（2026-11-17 用户，install-wide.js；标准和 ③ 的 fxCam 一样，全局镜头同一个 P.wide） ----------
  //   只给小投资第 1～4 条（FX 有值）、方案写了 wide 的做。这一步在哪：步骤的 at，没写按 pt / 镜头框住的地方判断（whereOf）；
  //   第 1 步、和上一步（步骤表里的前一步，往回翻、重放本步也按这个比）不在一处时，先飞全局停 1.5 秒（两头位置牌 + 虚线箭头 + 光点），再 0.7 秒拉近
  const IW = createInstallWide(X, { LIB, fly: (k, o) => fly(k, o) });
  const stepPt = (st) => {
    if (!st) return null;
    const p = typeof st.pt === "function" ? st.pt() : st.pt;
    if (p) return new THREE.Vector3(...(p.toArray ? p.toArray() : p));
    const v = A.VIEW?.[st.cam]?.();
    if (v?.box && !v.box.isEmpty()) return v.box.getCenter(new THREE.Vector3());
    return CAM[st.cam] ? new THREE.Vector3(...CAM[st.cam][1]) : null;
  };
  const stepWhere = (st, pt) => st?.at ?? whereOf(pt, A.geo); // 名字别叫 stepAt：会盖掉 fx-steps.js 引进来的 stepAt（③ 演示算第几步用），③ 演示就永远进不了第 1 步（11-17 合并时查到）
  // 2026-11-17 16:1x 用户看了 ④：「这里何须多此一举跑一遍动画才能选择」「安装过程的重心必须是突出 安装的过程，以及接线 的细节」（参考 05 冷却塔方案库）——
  //   ④ 不再换地方先飞全局（INSTALL_WIDE = false）；全局只在第 2 条第 1 步「要装 4 处」那一屏看一次。代码留着，要再开改成 true
  const INSTALL_WIDE = false;
  function installWide(P, cam) {
    if (!INSTALL_WIDE || !cam || !FX(S.seq) || !P?.wide || !(A.VIEW?.[P.wide] || CAM[P.wide]) || window.__libSnap || S.snap || matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    try {
      const st = P.steps[S.step], prev = S.step > 0 ? P.steps[S.step - 1] : null;
      const to = stepPt(st), toAt = stepWhere(st, to);
      if (!to || !toAt) return false;
      const from = prev ? stepPt(prev) : null, fromAt = prev ? stepWhere(prev, from) : null;
      if (prev && (!fromAt || fromAt === toAt)) return false; // 同一个地方连着的几步：直接局部
      IW.start({ wide: P.wide, cam, from, to, fromAt, toAt, first: !prev });
      return true;
    } catch (err) { console.warn("④ 换地方先全局：没算出来，直接飞局部", err); IW.cancel(); return false; }
  }
  function apply({ move = true } = {}) {
    IW.cancel(); // 换块、换步、换装法：上一步没放完的全局先收掉
    const P = S.seq && PLANS[S.seq];
    LIB.pickPeek = null; // 切选型时飞去看墙上那一下（setPick 的 fly）：换块、换步、换装法都收掉
    useWay(P);
    usePick(P); // 选型在装法之后（use 改的是这一种装法的步骤、讲解）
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
        LIB.stepSerial = (LIB.stepSerial ?? 0) + 1; // 进这一步 / 重放本步：这一步的件从头装、线从头接（lib-a.js 的 sharedTick）
        S.instT = 0;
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
      S.tour = { i: 0, t: 0, auto: !!tour && !FX(S.seq) && !presentation().smooth };
      LIB.tourI = 0;
      if (tour) cam = tour[0].cam;
      // ③ 第二版（fxManual）：一进来（换装法也是）就是放完的样子——演示时间直接拨到头、巡看不自己走；点「▶ 演示原理」才从头放（replayFx）。
      //   fxDone 这里先设好，不等 lib-a.js 下一帧再算：第一帧的功率牌、主机屏幕就是放完的读数。时间拨到头以后接着走也没事（和放完、跳过以后一样）
      if (S.stage === 5 && fxManual(S.seq)) (LIB.fxT = fxDur(P)), (LIB.fxDone = true), (S.tour.auto = false);
      S.fxStep = -1; // 分步讲解：这里已经按这一块摆好（讲解、柜门、镜头），不用 enterStep(-1) 再收一遍
      fxBars.hidden = true;
      demoSync();
      benefits.reset(); // 演示条在上方时（演示中换块 / 换装法）先摆回底部，下面取景按底部的讲解条算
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
      banner.classList.toggle("lib-local-benefits", benefits.enabled());
      banner.classList.toggle("lib-fx4", !!FX(S.seq) || benefits.enabled()); // 第 1～4 条：结果小牌 + 换算（done 每帧按 LIB.fxDone 切）
      banner.classList.toggle("lib-fxfull", fxManual(S.seq)); // 第二版：小牌、换算一直全显示（done 常开），出来不淡入
      banner.classList.toggle("done", fxManual(S.seq));
      renderTree();
      renderPlayer();
      X.refreshPanel();
      if (presentation().smooth || S.stage === 5 && fxManual(S.seq)) fitBody();
      const homeKey = S.stage === 5 && P.fx?.steps && cam ? `${S.seq}|${wayKey(S.seq) ?? ""}|${cam}` : null;
      if (move && homeKey && FX_HOMES.has(homeKey)) (CAM[cam] = FX_HOMES.get(homeKey).map((v) => [...v])), fly(cam, { keep: true }); // 分步讲解：这条这种装法算过就用算过的
      // 第 1～4 条 ③ 全显示也用 side 取景（让开左边方案小卡那一列、从顶上标签栏下面开始）：原来只用小卡下沿到结果横条之间那一条（整页 1280 × 800 约 230 高），
      //   机房只占画面中间一小块、牌子字很小（11-16 第二轮互查 bbx-bottom-2）。首页嵌着时小卡藏着，side 和原来一样大，不变
      else if (move && !(S.stage === 4 && installWide(P, cam))) fly(cam, { side: S.stage === 5 && fxManual(S.seq), snap: S.stage === 4 && !!P.steps[S.step]?.cut }); // ④ 换地方：先全局再拉近（installWide 里飞）；步骤写了 cut（例：先选温度计）直接切过去，不飞（11-17 用户：「何须多此一举跑一遍动画才能选择」）
      if (homeKey && CAM[cam] && !FX_HOMES.has(homeKey)) FX_HOMES.set(homeKey, CAM[cam].map((v) => [...v]));
      S.fxHome = homeKey && CAM[cam] ? { seq: S.seq, k: cam, at: CAM[cam].map((v) => [...v]) } : null; // 分步讲解：记下全显示的镜头（flyHome）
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
    renderPlayer();
    X.refreshPanel();
  }
  function select(seq) {
    if (!full(seq) && has3D(seq)) return goFull(`?lib=${seq}`); // 这一条没建（只建了网址里那一条）：整页打开它
    S.seq = seq;
    playback.reset();
    S.menu = false;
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
    if (n !== S.stage) transitions.capture();
    if (n === 6 && benefits.enabled() && window.parent !== window) window.parent.postMessage({ bbx: "show-delivery", line: PLANS[S.seq].line }, location.origin);
    S.stage = n;
    S.step = 0;
    playback.reset();
    apply();
  }
  // ---------- 切装法 / 切选型时停在哪（2026-11-16 17:0x 用户看着 ④ 预设与安装里两个切换：「我发现这些都没能准确跳转」） ----------
  //   原来：④ 安装里一切就回到第 1 步（S.step = 0）；②、④ 现场预设这种巡看的块回到第 1 站重新自己走——两种装法第 1 站常常是同一个镜头（都看主机 485 口），看着像没动；
  //   ⑤、③ 飞到新装法这一块的镜头。现在（第 6、8 条的分组流程照旧，那两条有自动播放）：
  //   - ④ 安装：留在同一类的那一步（sameStep：步骤键有重合的最准；没有就按讲解里的关键词——485、天线、2# 主机、客房、接电……——再按在整套里的位置挑最近的；都对不上回第 1 步），镜头用新的这一步自己的
  //   - 巡看的块（②、④ 现场预设）：切装法时飞到新装法才有的那一站（例如「旁边 · 飞奕箱的位置」），没有就留在同名的那一站，再没有就第 1 站；停在那儿不自己往下走
  //   - 别的块：apply 飞这一块在新装法下的镜头
  const STEP_WORDS = ["客房", "3F", "4F", "温湿度", "插座", "上云", "2# 主机", "485", "天线", "接电", "24V", "导轨", "FQ24", "4# 柜", "温度传感器", "旋钮", "柜门按钮", "变频器", "WTEE", "空气开关", "控制线", "水泵"];
  function sameStep(from, steps, k0, n0) {
    if (!from || !steps?.length) return 0;
    const fs = new Set(from.show ?? []), words = STEP_WORDS.filter((w) => from.text?.includes(w));
    let best = -Infinity, bi = 0;
    steps.forEach((x, i) => {
      const shared = (x.show ?? []).filter((k) => fs.has(k)).length, hit = words.filter((w) => x.text?.includes(w)).length;
      if (!shared && !hit) return;
      const sc = shared * 10 + hit - 2 * Math.abs(i / steps.length - k0 / Math.max(1, n0));
      if (sc > best) (best = sc), (bi = i);
    });
    return bi;
  }
  // 换装法 / 选型之前记下现在在哪（④ 安装的这一步、巡看的这一站），换完按上面的规则对回去
  function spot(P) {
    const st = P.stages[S.stage];
    return { step: S.stage === 4 ? P.steps[S.step] : null, k: S.step, n: P.steps.length, labels: (st?.tour ?? []).map((t) => t.label), label: st?.tour?.[S.tour.i]?.label };
  }
  function restep(P, was) {
    if (S.stage !== 4 || presentation().smooth) return;
    useWay(P);
    usePick(P);
    S.step = Math.min(sameStep(was.step, P.steps, was.k, was.n), P.steps.length - 1);
  }
  function retour(P, was, { fresh }) {
    const tour = S.stage !== 4 && P.stages[S.stage]?.tour;
    if (!tour || presentation().smooth) return;
    let i = fresh ? tour.findIndex((t) => !was.labels.includes(t.label)) : -1;
    if (i < 0) i = tour.findIndex((t) => t.label === was.label);
    if (i < 0) i = 0;
    S.tour.auto = false;
    tourGo(i);
  }
  // user：用户自己点的（3D 讲解条上、首页清单上）；首页刚打开同步默认值时不带，镜头照 apply 摆
  function setWay(i, { user = false } = {}) {
    const P = S.seq && PLANS[S.seq];
    if (!P?.ways?.[i]) return;
    const was = spot(P);
    transitions.capture();
    S.way[S.seq] = i;
    if (S.stage === 4) S.step = 0;
    restep(P, was);
    playback.reset();
    apply();
    if (user) retour(P, was, { fresh: true });
  }
  // fly：用户自己点的切换（3D 讲解条上、或首页清单上）——镜头飞到装温度计的那面墙，看清换的是哪一款（2026-11-16 17:05 用户：「选择的时候应该对应到房间的墙上」）。
  //   方案的 pick.peek(key) 给出这时要摆出来的步骤键（这一块还没装到温度计也先摆上）和镜头名；停在那儿不自己飞回去（巡看不走），
  //   点上一步 / 下一步、进度条、换装法照常回到那一块的镜头（apply 先把 LIB.pickPeek 清掉）。刚打开、首页同步默认值（不带 fly）时镜头不动
  function setPick(i, { fly: go = false } = {}) {
    const P = S.seq && PLANS[S.seq];
    if (!P?.pick?.opts[i] || (i === pickI(S.seq) && !go)) return;
    // 原地换（2026-11-17 用户：两种温度计挂同一处，「可以看到一个切换的过程」）：切之前的镜头记下来，切完镜头留在原处，不重新取景
    //   （讲解换了一种款，讲解条高度变了，重算的镜头会差几十厘米，看着像跳了一下）。stay(true)：不管镜头名变没变都回原处（已经对着那面墙时）
    const camWas = S.cam, posWas = X.camera.position.clone(), tgtWas = X.controls.target.clone(), stageWas = S.stage, tourWas = S.tour.i;
    const stay = (force = false) => {
      if (!force && S.cam !== camWas) return;
      X.cancelFlight?.();
      X.camera.position.copy(posWas), X.controls.target.copy(tgtWas), X.controls.update();
      S.cam = camWas;
      const st = P.stages[S.stage]; // apply 把巡看拨回了第 1 站：放回切之前那一站（圆点、讲解对上镜头）
      if (S.stage === stageWas && st?.tour?.[tourWas] && S.tour.i !== tourWas) tourSet(st, tourWas);
    };
    if (i !== pickI(S.seq)) {
      const was = spot(P);
      transitions.capture();
      S.pick[S.seq] = i;
      if (S.stage === 4) S.step = 0;
      restep(P, was); // ④ 安装里留在同一步（客房那一步换成另一款的装法）
      playback.reset();
      apply();
    }
    // ④ 安装里正好在装温度计的那一步：留在这一步看另一款怎么装（这一步自己的镜头就是客房），不再飞去墙上
    if (S.stage === 4 && (P.steps[S.step]?.show ?? []).some((k) => /^r[12]p?$/.test(k))) return go ? stay() : undefined;
    if (!go || !P.pick.peek) return; // 首页同步（刚打开、不带 fly）照原来的规矩：不拉镜头（镜头可能正在飞，不能停在半路）
    try {
      const pk = P.pick.peek(pickKey(S.seq), camWas); // 第二个参数：切之前的镜头（已经对着温度计那面墙就不飞，原地换，a2-rooms.js 的 sensorPick）
      if (!pk) return stay();
      for (const k of pk.keys ?? []) LIB.installed.add(k);
      LIB.pickPeek = pickKey(S.seq);
      S.tour.auto = false;
      playback.pause?.();
      if (pk.cam) fly(pk.cam);
      else stay(true);
    } catch (err) {
      console.warn("方案库：选型的镜头没飞过去（换型号照常）", err);
    }
  }
  function setStep(k) {
    const P = PLANS[S.seq];
    if (k < 0) return setStage(presentation().beforeInstallation);
    if (k >= P.steps.length) return setStage(presentation().afterInstallation);
    if (S.stage !== 4) transitions.capture();
    S.stage = 4;
    S.step = k;
    playback.reset();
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
  // seq：直接打开第几条（首页方案库跳过来时网址带 lib=N，见 main.js）；不给就是上次看的那条。instant：镜头直接到位，不飞（遮罩下打开时用）
  function open(seq, { instant = false } = {}) {
    if (LIB.open) return;
    S.snap = instant;
    LIB.open = true;
    S.menu = false;
    document.body.classList.add("lib-open");
    if (panel.hasAttribute("data-folded")) X.$("[data-fold]")?.click(); // 底部面板收着：先展开（讲解条就在里面）
    setRetro(true);
    select(INDEX.some((x) => x.seq === seq) ? seq : S.seq ?? 1);
    S.snap = false;
  }
  function close({ toA = true } = {}) {
    if (!LIB.open) return;
    S.fxStep = -1;
    fxBars.hidden = true;
    LIB.open = false;
    LIB.installed = new Set();
    LIB.fx = false;
    LIB.plan = null;
    S.menu = false;
    document.body.classList.remove("lib-open", "lib-near");
    stages.hidden = true;
    detail.innerHTML = "";
    panel.classList.remove("lib-textonly");
    if (A.DUTY4) X.toggle(A.DUTY4, false);
    for (const [cab] of A.CABS) X.toggle(cab, false);
    unghost();
    ghostKey = null;
    setRetro(false);
    X.setMode(1);
    if (toA) campus.setFocus("A");
  }
  // 展开的目录：高度到底部讲解条上沿为止
  function fit() {
    const menu = tree.querySelector(".lib-menu");
    if (menu) menu.style.maxHeight = `${Math.max(200, panel.getBoundingClientRect().top - menu.getBoundingClientRect().top - 14)}px`;
  }
  // 底部面板上沿：右侧园区面板（A 楼 · 水机系统）按它限高，不压住底部面板的「收起」（产品多时底部面板会变成两行）
  //   ③ 演示中讲解条在上方（.lib-demo）：不记，节能横条那时收着；回到底部时 demoSync 再记一次
  function panelTop() {
    if (!panel.classList.contains("lib-demo")) document.documentElement.style.setProperty("--fs-panel-top", `${Math.round(panel.getBoundingClientRect().top)}px`);
  }
  panelTop();
  addEventListener("resize", () => (panelTop(), panel.classList.contains("lib-demo") && demoPlace(), LIB.open && fit(), fitBody(), FX_HOMES.clear(), S.installView = null));
  X.$("[data-reset]")?.addEventListener("click", () => { S.installView = null; });
  new ResizeObserver(() => (panelTop(), LIB.open && fit())).observe(panel);
  { const kitEl = X.$("[data-kit]"); if (kitEl) new ResizeObserver(() => fitBody()).observe(kitEl); } // 产品卡片换行、图片加载完变高时重新量

  // ---------- 点击 ----------
  // 捕获阶段：在方案库里点了楼号条 / 楼名（会换楼或回园区），先退出方案库，再让园区照常处理
  document.addEventListener("click", (e) => {
    const bld = LIB.open && (e.target.closest(".campus-bar [data-go]") || e.target.closest(".campus-bldtag"));
    if (bld && lite) return e.stopPropagation(), e.preventDefault(), goFull(bld.dataset.go ? `?b=${bld.dataset.go}` : ""); // 轻量打开时别的楼没建：整页打开完整的 01
    if (bld) close({ toA: false });
  }, true);
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (LIB.open && t.closest("[data-product]")) {
      playback.pause();
      S.tour.auto = false;
    }
    if (S.menu && !tree.contains(t)) (S.menu = false), renderTree(); // 点目录外面：收起目录
    if (t.closest("[data-lib-home]")) return history.back();
    if (t.closest("[data-lib-close]")) return lite ? goFull("?b=A") : close();
    if (t.closest("[data-lib-campus]")) return lite ? goFull() : (close({ toA: false }), campus.setFocus(null));
    if (t.closest("[data-lib-menu]")) return (S.menu = !S.menu), renderTree();
    const g = t.closest("[data-group]");
    if (g) return OPEN.has(g.dataset.group) ? OPEN.delete(g.dataset.group) : OPEN.add(g.dataset.group), renderTree();
    const it = t.closest("[data-seq]");
    if (it && tree.contains(it)) return select(Number(it.dataset.seq));
    const st = t.closest("[data-lib-stage]");
    if (st && !st.disabled) return setStage(Number(st.dataset.libStage));
    const installStage = t.closest("[data-lib-install-stage]");
    if (installStage) return setStage(Number(installStage.dataset.libInstallStage));
    const wy = t.closest("[data-lib-way]");
    if (wy) { // 点了 3D 里的装法按钮：嵌在首页时告诉首页（右边交付清单跟着换装法，2026-11-13 和 main 窗口约好的格式）；首页调 setWay 不走这里，不会来回发
      const i = Number(wy.dataset.libWay);
      setWay(i, { user: true });
      if (window.parent !== window) try { window.parent.postMessage({ type: "bbx-lib-way", seq: S.seq, way: wayI(S.seq), key: wayKey(S.seq) }, location.origin); } catch (err) { console.warn("方案库：装法没能告诉首页", err); }
      return;
    }
    const pk = t.closest("[data-lib-pick]");
    if (pk) { // 点了 3D 里的选型按钮（室内温度计）：嵌在首页时告诉首页，右边交付清单跟着换（照上面的装法）
      setPick(Number(pk.dataset.libPick), { fly: true });
      if (window.parent !== window) try { window.parent.postMessage({ type: "bbx-lib-pick", seq: S.seq, pick: pickI(S.seq), key: pickKey(S.seq) }, location.origin); } catch (err) { console.warn("方案库：选型没能告诉首页", err); }
      return;
    }
    if (t.closest("[data-lib-skip]")) return skipFx();
    if (t.closest("[data-lib-replay]")) return replayFx();
    if (t.closest("[data-lib-fxend]")) return skipFx(); // ③ 演示中讲解条上的「结束演示 ×」
    const fp = t.closest("[data-lib-fxplay]"); // 第二版：「▶ 演示原理」从头放 / 放着的时候「跳过演示 ›」（按点的时候看到的字走）
    if (fp) return fp.classList.contains("playing") ? skipFx() : replayFx();
    if (t.closest("[data-lib-playback]")) return playback.toggle();
    if (t.closest("[data-lib-step-replay]")) return setStep(S.step);
    const td = t.closest("[data-lib-tour]");
    if (td) return playback.pause(), (S.tour.auto = false), tourGo(Number(td.dataset.libTour));
    if (t.closest("[data-lib-back]")) return back();
    if (t.closest("[data-lib-fwd]")) return fwd();
    const go = t.closest("[data-lib-go]");
    if (go) return lite ? goFull(`?b=${go.dataset.libGo}`) : (close({ toA: false }), campus.setFocus(go.dataset.libGo));
  });
  addEventListener("keydown", (e) => {
    if (!LIB.open || e.altKey || e.metaKey || e.ctrlKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? "")) return;
    if (e.key === "ArrowLeft") back();
    else if (e.key === "ArrowRight") fwd();
    else if (e.key === "Escape" && S.menu) (S.menu = false), renderTree();
    else return;
    e.preventDefault();
  });
  // 配套数量：改台数只刷清单和卡片角标，不重画输入框（免得打字时丢焦点）
  function setQty(key, v, inp) {
    playback.pause();
    const spec = PLANS[S.seq].calc.find((c) => c.key === key) ?? {};
    S.qty[S.seq][key] = Math.max(spec.min ?? 0, Math.min(spec.max ?? 999, Math.round(Number(v) || 0)));
    const changed = S.qty[S.seq][key] !== LIB.qty?.[key + "_shown"];
    if (key === "chillers") LIB.rowN = S.qty[S.seq][key];
    LIB.qty = S.qty[S.seq];
    // 台数变了，镜头跟着把这一排框进来：calc 里写了 cam 就去那个镜头（例如改房间数去看客房），没写就按当前镜头重新取景
    if (S.stage === 6 && changed) {
      LIB.qtyKey = key;
      LIB.pickPeek = null; // 刚切过室内温度计（setPick 的 fly）又改台数：镜头飞去框整排，温度计旁那块近景说明牌收掉（11-16 第二轮：留着会压住「房间 1 · 4G × 1」牌）
      const want = spec.cam ?? (key === "chillers" ? "row" : S.cam);
      if (want) fly(want);
    }
    if (inp && inp.value !== String(S.qty[S.seq][key])) inp.value = S.qty[S.seq][key];
    const list = detail.querySelector(".lib-bom");
    if (list) list.innerHTML = bomRows(S.seq);
    X.refreshPanel();
    fitBody();
  }
  detail.addEventListener("focusin", event => {
    if (event.target.closest("[data-lib-qty]")) playback.pause();
  });
  detail.addEventListener("pointerdown", event => {
    if (event.target.closest("[data-lib-qty], [data-lib-inc], [data-lib-dec]")) playback.pause();
  });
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

  // 牌子让路（2026-11-12 首页嵌着框窄：框约 1100 宽、左栏展开约 800 宽，01-2 走查第 1～5、7、13 条查到柜门「点击开门」、开关电源这类次要牌
  //   压在主牌、讲解条、节能横条、左上角「← 返回」、右上按钮上，或被框边切成半截）。方案写 tidy: true 才做，没写的条（第 6、8、9、10 条）照旧。
  //   每 0.25 秒看一遍画面里的牌子：
  //   - 被框边切到、在左上角「← 返回」那条（16～50 px）或右上按钮上的，收起；
  //   - 压在讲解条 / 节能横条上的：次要牌（tag-dim 浅色说明、tag-cabinet 柜门提示、tag-floor 楼层）碰到就收，主牌被盖住四分之一以上才收（盖住了本来也看不全）；
  //   - 次要牌和留下来的主牌叠在一起，收次要牌。
  //   主牌之间叠、主牌被切，各条方案自己挪位置 / 改镜头（这里收起只是兜底）。收起用行内 visibility（kit 用 display / opacity 开关牌子，互不影响），每次先全部放开再看
  const minorTag = (el) => el.classList.contains("tag-dim") || el.classList.contains("tag-cabinet") || el.classList.contains("tag-floor");
  // 节能横条里看得见的那几块：第 1～4 条的横条本身是透明的，演示时只有左边结果小牌，放完再加右边的换算；别的条是整条
  const bannerParts = () => (!banner.classList.contains("on") ? [] : banner.classList.contains("lib-fx4") ? [banner.querySelector(".lib-fxbadge"), banner.classList.contains("done") && banner.querySelector(".lib-fxconv")].filter(Boolean) : [banner]);
  function tidy(on, W, H) {
    for (const el of document.querySelectorAll(".tag[data-lib-tidy]")) (el.style.visibility = ""), el.removeAttribute("data-lib-tidy");
    if (!on) return;
    const rect = (el) => el?.getBoundingClientRect();
    const ui = [panel, ...bannerParts(), !fxBars.hidden && fxBars].filter(Boolean).map(rect);
    // 顶部正中的「方案库 / AI 找方案 / 产品库 / 场景库」标签栏（新框架画的 .toptabs，嵌在首页时藏着）也算：牌子压在它下面只露半截
    //   （11-15 第 2 条配套数量改主机台数，楼上客房那排探进画面顶部，「房间 1」牌半截压在标签栏下面）
    const top = [X.$(".embed-back"), X.$(".fs-tools"), crumb, document.querySelector(".toptabs")].map(rect).filter((r) => r?.width);
    if (document.documentElement.classList.contains("embedded")) top.push({ left: 0, right: 160, top: 14, bottom: 52 }); // 左上角「← 返回」那一条
    const area = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const hide = (el) => ((el.style.visibility = "hidden"), el.setAttribute("data-lib-tidy", ""));
    const keep = [];
    for (const el of document.querySelectorAll(".tag")) {
      if (el.style.display === "none" || el.style.opacity === "0" || el.classList.contains("lib-cut")) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || r.right <= 0 || r.left >= W || r.bottom <= 0 || r.top >= H) continue;
      const minor = minorTag(el), s = r.width * r.height;
      if (r.left < 0 || r.top < 0 || r.right > W || r.bottom > H || top.some((b) => area(r, b) > 0) || ui.some((b) => area(r, b) > (minor ? 0 : 0.25 * s))) hide(el);
      else keep.push([el, r, minor, s]);
    }
    // 次要牌蹭到主牌（40 平方像素以上）就收；次要牌之间叠，留先排到的那块
    const kept = [];
    for (const [el, r, minor] of keep) {
      if (minor && (keep.some(([e2, r2, m2]) => !m2 && e2 !== el && area(r, r2) > 40) || kept.some((r2) => area(r, r2) > 40))) hide(el);
      else if (minor) kept.push(r);
    }
  }
  // ---------- ④ 安装进度卡（2026-11-17 用户参考 05 冷却塔的施工演示：「安装 n / N · 这一步装什么」+ 进度条） ----------
  //   只给小投资第 1～4 条（FX 有值）。阶段名：步骤写了 phase 用它；没写就从讲解里取（去掉「第 n 处｜」，到第一个「：」「，」为止）。
  //   进度条按这一步的动作走（INST_LEN 秒：装导轨 → 卡产品 → 接线；lib-a.js 的 sharedTick 也按这个顺序排）
  const instCard = document.createElement("div");
  instCard.className = "lib-instcard";
  instCard.hidden = true;
  document.body.append(instCard);
  const INST_LEN = 3.6;
  const phaseOf = (st) => st?.phase ?? String(st?.text ?? "").replace(/^第[^｜]*处｜/, "").split(/[：，（]/)[0].slice(0, 16);
  function instTick(dt) {
    const P = S.seq && PLANS[S.seq], on = !!(LIB.open && P && S.stage === 4 && FX(S.seq) && P.steps?.length && !P.steps[S.step]?.noCard); // noCard：这一步不是装东西（先选温度计），不出进度卡（会压住对比卡的标题）
    if (instCard.hidden === on) instCard.hidden = !on;
    if (!on) return;
    S.instT = (S.instT ?? 0) + dt;
    const st = P.steps[S.step], where = (String(st?.text ?? "").match(/^(第[^｜]*处)｜/) ?? [])[1];
    const html = `<small>安装 ${S.step + 1} / ${P.steps.length}${where ? ` · ${where}` : ""}</small><b>${esc(phaseOf(st))}</b><i></i>`;
    if (instCard.dataset.html !== html) (instCard.innerHTML = html), (instCard.dataset.html = html);
    instCard.style.setProperty("--k", Math.min(1, S.instT / (st?.dur ?? INST_LEN)).toFixed(3));
    // 放画面上方居中（顶上一行路径条 / 标签栏 / 嵌入时「← 返回」下面）：放在讲解条上面会压住柜子下部正在装的地方（11-17 自查截图）
    const row = [crumb, document.querySelector(".toptabs"), document.querySelector(".embed-back"), document.querySelector(".fs-tools")].map((el) => el?.getBoundingClientRect()).filter((b) => b?.width && b.top < 90);
    instCard.style.top = `${Math.round(Math.max(14, ...row.map((b) => b.bottom + 10)))}px`;
  }
  // 每帧开关方案库的件；出错只提醒一次，不让整个场景停下（帧循环里抛错会停掉后面所有刷新）
  let warned = false, iwWarned = false, floorT = 0;
  X.onFrame((dt, r, st) => {
    try { instTick(dt); } catch (err) { if (!iwWarned) console.warn("④ 安装进度卡出错，已跳过", err), (iwWarned = true); }
    try { IW.tick(dt); } catch (err) { if (!iwWarned) console.warn("④ 换地方先全局：每帧更新出错，已跳过", err), (iwWarned = true); } // ④ 换地方先全局（install-wide.js）；出错不能挡住后面这一帧（③ 演示换步、牌子让路都在后面）
    const P = S.seq && PLANS[S.seq];
    // LIB.fxHold（lib-a.js 每帧看它，为 true 时 fxT 不走）：③ 演示停在这一步（下面 demo 那段按 act 设）。每帧先放开，不在演示里就一直是 false
    //   （11-16 第 1～4 条原来的「结果卡」也用它；四条都改成全显示 + 点着翻以后，结果卡那套删了）
    if (benefits.enabled()) benefits.tick();
    else {
    LIB.fxHold = false;
    // ③ 演示中讲解条只留上一步 / 下一步、挪到上方（.lib-demo，见 demoOn / demoSync）：先换好讲解条的样子，下面换步时镜头按上方的演示条取景
    const demo = demoOn();
    if (demoSync()) {
      if (!demo) renderPlayer(); // 还原左右按钮的字、进度、讲解（离开 ③ 时 apply 也会重画，这里只管跳过 / 放完）
      requestAnimationFrame(fitBody);
    }
    // 节能横条：第 1～4 条（plan-fx-table.js）进 ③ 就出（结果小牌 + 换算）；别的条照旧放完才出。③ 演示中收起（11-17 用户 u22），结束演示、放完、跳过回到全显示照常出
    const fx4 = !!(P && FX(S.seq));
    banner.classList.toggle("on", !!(LIB.open && P && S.stage === 5 && !demo && (fx4 || (P.v2 ? LIB.fxDone : true)) && banner.innerHTML));
    const doneNow = fx4 && (fxManual(S.seq) || !!LIB.fxDone); // 第二版（fxManual）：演示放着的时候换算也不藏
    if (fx4 && banner.classList.contains("done") !== doneNow) banner.classList.toggle("done", doneNow);
    // ③ 分步讲解：算到第几步，换步时 enterStep
    { const ss = LIB.open && S.stage === 5 && P?.v2 && P.fx?.steps ? stepAt(P.fx, LIB.fxT) : null, si = ss && ss.i < ss.n ? ss.i : -1;
      if (si !== S.fxStep) enterStep(si);
      if (si >= 0) fxAim(P, si); // 一步里到点换镜头（cams：全局 → 局部、局部 → 局部）
      else (LIB.fxCam = null), (LIB.fxWide = false);
      // 演示中：这一步的动作做完（act）就停住，等点「下一步」；左右按钮按这一步摆
      if (si >= 0 && panel.classList.contains("lib-demo")) {
        const step = P.fx.steps[si], stop = stepStart(P.fx, si) + (step.act ?? step.t - 0.05);
        if (LIB.fxT >= stop) (LIB.fxT = stop), (LIB.fxHold = true);
        const key = `${si}/${P.fx.steps.length}`;
        if (S.demoKey !== key) (S.demoKey = key), demoButtons(si, P.fx.steps.length);
      } else S.demoKey = null; }
    if (LIB.open && S.stage === 5) {
      const fp = detail.querySelector("[data-lib-fxplay]"), playing = LIB.fxT < fxDur(P);
      if (fp && fp.classList.contains("playing") !== playing) fp.outerHTML = fxPlayHtml(playing);
      const done = !P?.v2 || LIB.fxDone, sk = detail.querySelector("[data-lib-skip]"), rp = detail.querySelector("[data-lib-replay]");
      if (sk && sk.hidden !== done) sk.hidden = done;
      if (rp && rp.hidden !== !done) rp.hidden = !done;
    }
    }
    // 近景时收起楼层牌（会被画面边缘、面板切成碎片）
    const near = LIB.open && X.camera.position.distanceTo(X.controls.target) < 11;
    if (document.body.classList.contains("lib-near") !== near) document.body.classList.toggle("lib-near", near);
    // 远景时：楼层牌碰到画面边缘、或压在左右面板、引导框、节能横条、场景按钮那一排上的，单独收起（只剩半截字时看着像碎片）。
    // 不在方案库里时也照做（园区、进楼看系统时右侧是园区面板）
    if ((floorT += dt) > 0.25) { // 近景也查（次要牌 tag-dim 近景里也会被面板切）
      floorT = 0;
      const W = innerWidth, H = innerHeight;
      const boxes = [...(LIB.open ? [crumb, tree] : []), ...bannerParts(), panel, ...(fxBars.hidden ? [] : [fxBars]), ...document.querySelectorAll(".demo-hud.on")].map((el) => el.getBoundingClientRect());
      const hit = (r, b) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top;
      for (const el of document.querySelectorAll(".tag-floor, .tag-dim")) {
        el.classList.remove("lib-cut");
        if (el.style.display === "none") continue;
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const topBar = LIB.open ? 64 : (document.querySelector(".campus-bar")?.getBoundingClientRect().bottom ?? 240) + 6; // 场景按钮那一排以上是标题区（方案库里是顶部一行路径）
        if (r.left < 4 || r.right > W - 4 || r.top < topBar || r.bottom > H - 4 || boxes.some((b) => hit(r, b))) el.classList.add("lib-cut");
      }
      tidy(LIB.open && !!P?.tidy, W, H);
    }
    const tour = LIB.open && P?.v2 && S.stage !== 4 && P.stages[S.stage]?.tour;
    if (tour && S.tour.auto && !document.hidden && !LIB.fxHold) {
      if (playback.enabled() && [2, 3, 6].includes(S.stage)) {
        const index = playback.tourIndex();
        if (S.playback.auto && index !== S.tour.i) tourGo(index);
      } else if (S.tour.i < tour.length - 1 && (S.tour.t += dt) > (tour[S.tour.i].hold ?? 3.2)) tourGo(S.tour.i + 1);
    }
    try {
      playback.tick();
      A.tick(dt, st.mode);
      transitions.tick();
    } catch (err) {
      if (!warned) console.warn("方案库每帧更新出错，已跳过：", err), (warned = true);
    }
  });
  X.controls.addEventListener?.("start", () => { IW.cancel(); playback.pause(); if (presentation().smooth) X.cancelFlight(); if (S.tour) S.tour.auto = false; });
  window.__lib = { replayFx, open, close, select, setStage, setStep, setWay, setPick, tourGo, back, fwd, pausePlayback: playback.pause, S, LIB };
  function prehide(seq) {
    setRetro(true);
    X.setMode(full(seq) ? PLANS[seq].mode : LIB_MODE.base);
  }
  return { open, close, prehide };
}
