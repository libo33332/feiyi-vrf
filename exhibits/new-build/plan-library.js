// 方案库（2026-11-09 用户：按《产品方案库索引》把「系统级 › 空调 › 水系统」做进 01，先把水冷机组小投资 4 条做全）。
// 进 A 楼 → 右侧「方案库 · 水系统」：左边目录（照索引的层级，水系统 37 条）；点一条：
//   其余 33 条：右侧文字卡（指标拆解、用什么 + 配套原则、对应园区哪里），三维标「待做」。
// A 楼进方案库时变回改造前（RETRO 里的群控加装件藏掉），退出时恢复；园区原来的 3 个方案不受影响。
// 安装过程照 09 / 10 的做法：一步一步翻，每一步把这一步要装的东西摆出来（一路点下一步进来也一样，不靠跳步时的准备）。
// 11-10 用户从三种样稿里选了「播放条」：顶部一行路径、左上角一张小卡（点名字展开目录换方案）、底部一条讲解条（左右翻块、这一块讲什么、产品、①～⑥ 进度）；
//   原来的左边大目录、右边讲解卡、中上方引导框都并进这两块。样式在 kit/fullscreen.css「播放条」一节。
import { PLANS as INDEX, PLAN_PATH } from "./plan-index.js";
import { LIB, LIB_MODE } from "./lib-a.js";
import { THREE } from "./kit/exhibit-kit.js";

import { STAGE_NAMES as STAGES, INSTALLATION_FLOW, LEGACY_FLOW, installationNavigation, installationProgress } from "../../src/installation-presentation.js";
import { createInstallationPlayback } from "../../src/installation-playback.js";
import { createInstallationTransitions } from "../../src/installation-transitions.js";

const pct = (v) => `${+v.toFixed(2)}%`;
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const INVESTS = ["小投资", "中投资", "大投资", "非节能需求", "未标注"];

export function mountLibrary(X, { A, retro, campus, lite = false }) {
  const { PLANS, CAM } = A;
  const full = (seq) => !!PLANS[seq];
  // 轻量打开（2026-11-12：网址带 lib=N 时 main.js 只建 A 楼和第 N 条，别的楼、别的条都不建，见 main.js 的 LITE、lib-a.js 的 only）：
  //   别的有 3D 的条没建，目录里照样标成 3D（has3D），点它整页打开那一条（?lib=M）；退出方案库、回园区、去别的楼，整页打开完整的 01（?b=楼号 直接进那栋楼）。
  //   完整的 01（不带 lib）一条都不建，A 楼面板的「方案库」整页打开 ?lib=1
  const has3D = (seq) => full(seq) || (String(seq) !== "base" && seq in LIB_MODE);
  const goFull = (q = "") => location.assign(location.pathname + q);
  const S = { seq: null, stage: 1, step: 0, qty: {}, way: {}, tour: { i: 0, t: 0, auto: false } };
  const presentation = () => [6, 8].includes(S.seq) ? INSTALLATION_FLOW : LEGACY_FLOW;
  const savingsRate = (plan) => [6, 8].includes(plan.seq) ? plan.a : plan.c;
  for (const [seq, p] of Object.entries(PLANS)) S.qty[seq] = Object.fromEntries(p.calc.map((c) => [c.key, c.def]));
  const playback = createInstallationPlayback(S, LIB, { enabled: () => [6, 8].includes(S.seq), plan: () => PLANS[S.seq], setStep, advance: fwd, refresh: refreshPlayback, isMoving: () => X.isFlying(), finish: () => setStage(presentation().afterInstallation) });
  const transitions = createInstallationTransitions(X, { state: S, library: LIB, enabled: () => presentation().grouped });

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
  document.body.append(crumb, tree, banner);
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
    tree.dataset.benefits = presentation().grouped && S.stage !== 5 ? "later" : "visible";
    const p = INDEX.find((x) => x.seq === S.seq);
    const g = p && groups.find((x) => x.list.includes(p));
    tree.classList.toggle("open", !!S.menu);
    const chips = p
      ? `<div class="lib-pick-chips"><span>${esc(p.invest)}</span>${savingsRate(p) != null ? `<span class="sv">${presentation().grouped ? "本项预计节能" : "系统约省"} ${pct(savingsRate(p))}</span>` : `<span>不算节能</span>`}${has3D(p.seq) ? "" : `<span>${p.empty ? "原文待补" : "3D 待做"}</span>`}</div>`
      : "";
    const menu = !S.menu ? "" : `<div class="lib-menu">
      ${groups.map((gr) => `<div class="lib-group${OPEN.has(gr.key) ? " open" : ""}">
        <button type="button" class="lib-gname" data-group="${esc(gr.key)}"><i>${OPEN.has(gr.key) ? "▾" : "▸"}</i>${esc(gr.key)}<em>${gr.list.length}</em></button>
        ${OPEN.has(gr.key) ? INVESTS.filter((iv) => gr.list.some((x) => x.invest === iv)).map((iv) => `<div class="lib-invest">${iv}</div>
          ${gr.list.filter((x) => x.invest === iv).map((x) => `<button type="button" class="lib-item${S.seq === x.seq ? " on" : ""}${has3D(x.seq) ? "" : " text"}" data-seq="${x.seq}">
            <span class="lib-no">${x.seq}</span><span class="lib-name">${esc(x.name)}</span>
            <span class="lib-rate">${has3D(x.seq) ? (savingsRate(x) != null ? `${[6, 8].includes(x.seq) ? "单项 " : ""}${pct(savingsRate(x))}` : "—") : x.empty ? "待补" : "文字"}</span></button>`).join("")}`).join("") : ""}
      </div>`).join("")}
      <p class="lib-foot">标「单项」的百分比为本项设备或系统的预估节能率，其余沿用原方案系统估算值；标「文字」的只有说明，3D 待做。</p></div>`;
    tree.innerHTML = `<div class="lib-pick"><button type="button" class="lib-pick-btn" data-lib-menu aria-expanded="${!!S.menu}" title="${S.menu ? "收起目录" : "换一条方案"}">
        <small>${g ? `${esc(g.key.replace(/ › /g, " · "))} · ${g.list.indexOf(p) + 1} / ${g.list.length} · 点名字换方案` : "方案库"}</small>
        <b><span>${p ? esc(p.name) : "选一条方案"}</span><i>${S.menu ? "▴" : "▾"}</i></b></button>${chips}</div>${menu}`;
    if (S.menu) fit();
  }

  function bomOf(seq) {
    return PLANS[seq].bom(S.qty[seq], wayKey(seq));
  }
  const bomRows = (seq) => bomOf(seq).map(([n, q, rule]) => `<b>${esc(n)}</b><span class="q">× ${q}</span><span title="${esc(rule)}">${esc(rule)}</span>`).join("");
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
  // 底部讲解条：第几块、这一块讲什么（安装过程是这一步装什么）、装法切换、巡看、节能效益演示说明、配套数量填台数出清单；左右按钮、①～⑤ 进度
  function renderPlayer() {
    const flow = presentation();
    const { order: ORDER, labels: SLOT, numbers: NUM, slotOf } = flow;
    panel.dataset.installationFlow = flow.grouped ? "grouped" : "legacy";
    panel.dataset.libraryStage = S.stage;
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
    let say = st.say ?? "";
    let more = "";
    if (flow.grouped && [2, 3, 6].includes(S.stage)) eye += ` · ${STAGES[S.stage - 1]}`;
    else if (S.stage === 2) eye += ` · ${STAGES[1]}`;
    if (S.stage === 4) (eye += ` · 安装第 ${S.step + 1} / ${n} 步`), (say = P.steps[S.step].text);
    else more += tourHtml(st);
    // 节能效益：演示放着的时候是「跳过演示 ›」（直接到放完的样子，下面的计算卡片出来），放完是「再放一遍」；每帧按 LIB.fxDone 切（见 onFrame）
    const replay = S.stage === 5 && P.fx ? `<button type="button" class="lib-link" data-lib-skip title="不看演示，直接看节能计算">跳过演示 ›</button><button type="button" class="lib-link" data-lib-replay hidden>再放一遍</button>` : ""; // 演示说明和讲解文字基本是同一句，不再单列
    if (playback.enabled() && [2, 3, 6, 4].includes(S.stage)) eye += ` <button type="button" class="lib-link" data-lib-playback>${playbackLabel()}</button>`;
    if (S.stage === 4) {
      eye += ` <button type="button" class="lib-link" data-lib-step-replay>重放本步</button>`;
    }
    if (S.stage === 6)
      more += `<div class="lib-calc">${P.calc.map((c) => `<div class="lib-qrow"><span>${esc(c.label)}</span><span class="lib-stepper"><button type="button" data-lib-dec="${c.key}" aria-label="减一">−</button><input type="text" inputmode="numeric" value="${S.qty[p.seq][c.key]}" data-lib-qty="${c.key}" aria-label="${esc(c.label)}"><button type="button" data-lib-inc="${c.key}" aria-label="加一">+</button></span></div>`).join("")}</div>
        <div class="lib-bom">${bomRows(p.seq)}</div>`;
    detail.innerHTML = `${flow.grouped ? installationNavigation(S.stage) : ""}<div class="lib-eye"><span>${eye}${replay}</span>${S.stage >= 2 && (!flow.grouped || S.stage !== 5) ? wayHtml(P, "lib-ways") : ""}</div><p class="lib-say">${esc(say)}</p>${more}`;
    prevBtn.disabled = S.stage === 1;
    nextBtn.disabled = S.stage === flow.afterInstallation;
    prevBtn.title = S.stage === 4 ? "上一步（←）" : "上一块（←）";
    nextBtn.title = nextBtn.disabled ? "已到最后" : S.stage === 4 && S.step + 1 < n ? "下一步（→）" : S.stage === flow.beforeInstallation ? "下一步：开始施工演示（→）" : `下一步：${STAGES[(S.stage === 4 ? flow.afterInstallation : flow.next[S.stage]) - 1]}（→）`;
    prevBtn.setAttribute("aria-label", prevBtn.title);
    nextBtn.setAttribute("aria-label", nextBtn.title);
    const sub = S.stage === 2 ? 1 : S.stage === 4 ? S.step + 2 : 0;
    stages.innerHTML = ORDER.map((ks, i) => {
      const fill = i < cur ? 100 : i > cur ? 0 : ks.length > 1 ? flow.grouped ? installationProgress(S.stage, S.step, n) : Math.round((sub / (n + 1)) * 100) : 100;
      return `<button type="button" class="lib-chip${i === cur ? " on" : i < cur ? " done" : ""}" data-lib-stage="${ks[0]}" style="--p:${fill}%"><span>${NUM[i]}</span>${SLOT[i]}</button>`;
    }).join("");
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
  // 节能效益：跳过演示 = 演示时间直接拨到结束（LIB.fxDone，计算卡片出来、各条的读数牌是放完的样子），镜头去巡看的最后一处（2026-11-11 用户）；
  //   再放一遍 = 时间拨回 0，巡看从第一处重新自己走（不然跳过以后再放，镜头会停在最后一处）
  function skipFx() {
    const P = S.seq && PLANS[S.seq];
    if (!P || S.stage !== 5) return;
    LIB.fxT = Math.max(LIB.fxT, P.fx?.dur ?? 3.4);
    const tour = P.stages[5]?.tour;
    S.tour.auto = false;
    if (tour) tourGo(tour.length - 1);
  }
  function playbackLabel() {
    return S.playback.complete ? "重演安装" : S.playback.auto ? "暂停播放" : "继续播放";
  }
  function refreshPlayback() {
    const button = detail.querySelector("[data-lib-playback]");
    if (button) button.textContent = playbackLabel();
  }
  function replayFx() {
    const P = S.seq && PLANS[S.seq];
    LIB.fxT = 0;
    const tour = P?.stages?.[5]?.tour;
    if (tour) (S.tour.auto = true), tourGo(0);
  }
  // 讲解条左右按钮（键盘 ← →）：平常一块一块翻（顺序见开头 ORDER）；预设与安装里先预设场景、再一步一步翻
  function back() {
    const P = S.seq && PLANS[S.seq];
    if (!P) return;
    if (S.stage === 4) return setStep(S.step - 1, { auto: S.playback.auto });
    const flow = presentation();
    if (S.stage === flow.afterInstallation) return setStep(P.steps.length - 1);
    if (flow.prev[S.stage]) setStage(flow.prev[S.stage], { auto: S.playback.auto });
  }
  function fwd() {
    const P = S.seq && PLANS[S.seq];
    if (!P) return;
    if (S.stage === 4) return setStep(S.step + 1, { auto: true });
    const flow = presentation();
    if (S.stage === flow.beforeInstallation) return setStep(0, { auto: true });
    if (flow.next[S.stage]) setStage(flow.next[S.stage], { auto: true });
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
  const bannerHtml = (p, P) => {
    if ([6, 8].includes(p.seq)) return p.a == null || P.noEnergyPromise ? "" : `<div class="lib-eqn">
      <div><span>${esc(P.item)}预计节能率 <b>${pct(p.a)}</b></span></div>
      <small>原方案预估，实际节能效果以项目计量为准。</small></div>`;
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
  function freeRect() {
    const W = innerWidth, m = 22;
    const pick = tree.querySelector(".lib-pick")?.getBoundingClientRect();
    let y1 = panel.getBoundingClientRect().top;
    if (S.stage === 5 && banner.innerHTML) y1 -= 12 + (banner.offsetHeight || 118);
    if (presentation().grouped && [2, 3, 6, 4].includes(S.stage)) y1 -= 65;
    return { x0: m, x1: W - m, y0: Math.max(pick?.bottom ?? 0, 64) + m, y1: y1 - m };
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
    if (window.__libSnap || S.snap) X.camera.position.set(...CAM[k][0]), X.controls.target.set(...CAM[k][1]), X.controls.update(); // 镜头直接到位（自测用 / 遮罩下打开）
    if (!presentation().grouped || window.__libSnap || S.snap) return X.flyTo(...CAM[k]);
    const position = new THREE.Vector3(...CAM[k][0]), target = new THREE.Vector3(...CAM[k][1]);
    const travel = X.camera.position.distanceTo(position) + X.controls.target.distanceTo(target);
    if (travel < .025) return;
    const distance = Math.max(1, X.camera.position.distanceTo(X.controls.target), position.distanceTo(target));
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? .01 : Math.min(1.35, .85 + travel / distance * .2);
    const guided = !S.playback.paused;
    playback.holdForView();
    X.flyTo(...CAM[k], { duration, paused: () => guided && S.playback.paused });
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
      renderPlayer();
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
  function setStage(n, { auto = presentation().grouped } = {}) {
    if (!S.seq || !full(S.seq) || n < 1 || n > 6) return;
    if (n !== S.stage) transitions.capture();
    S.stage = n;
    S.step = 0;
    playback.reset(auto);
    apply();
  }
  function setWay(i) {
    const P = S.seq && PLANS[S.seq];
    if (!P?.ways?.[i]) return;
    transitions.capture();
    S.way[S.seq] = i;
    if (S.stage === 4) S.step = 0;
    playback.reset(S.playback.auto);
    apply();
  }
  function setStep(k, { auto = false } = {}) {
    const P = PLANS[S.seq];
    if (k < 0) return setStage(presentation().beforeInstallation, { auto });
    if (k >= P.steps.length) return setStage(presentation().afterInstallation);
    if (S.stage !== 4) transitions.capture();
    S.stage = 4;
    S.step = k;
    playback.reset(auto);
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
  const panelTop = () => document.documentElement.style.setProperty("--fs-panel-top", `${Math.round(panel.getBoundingClientRect().top)}px`);
  panelTop();
  addEventListener("resize", () => (panelTop(), LIB.open && fit(), fitBody()));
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
    if (installStage) return setStage(Number(installStage.dataset.libInstallStage), { auto: true });
    const wy = t.closest("[data-lib-way]");
    if (wy) { // 点了 3D 里的装法按钮：嵌在首页时告诉首页（右边交付清单跟着换装法，2026-11-13 和 main 窗口约好的格式）；首页调 setWay 不走这里，不会来回发
      const i = Number(wy.dataset.libWay);
      setWay(i);
      if (window.parent !== window) try { window.parent.postMessage({ type: "bbx-lib-way", seq: S.seq, way: wayI(S.seq), key: wayKey(S.seq) }, location.origin); } catch (err) { console.warn("方案库：装法没能告诉首页", err); }
      return;
    }
    if (t.closest("[data-lib-skip]")) return skipFx();
    if (t.closest("[data-lib-replay]")) return replayFx();
    if (t.closest("[data-lib-playback]")) return playback.toggle();
    if (t.closest("[data-lib-step-replay]")) return setStep(S.step, { auto: S.playback.auto });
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
  function tidy(on, W, H) {
    for (const el of document.querySelectorAll(".tag[data-lib-tidy]")) (el.style.visibility = ""), el.removeAttribute("data-lib-tidy");
    if (!on) return;
    const rect = (el) => el?.getBoundingClientRect();
    const ui = [panel, banner.classList.contains("on") && banner].filter(Boolean).map(rect);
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
  // 每帧开关方案库的件；出错只提醒一次，不让整个场景停下（帧循环里抛错会停掉后面所有刷新）
  let warned = false, floorT = 0;
  X.onFrame((dt, r, st) => {
    const P = S.seq && PLANS[S.seq];
    banner.classList.toggle("on", !!(LIB.open && P && S.stage === 5 && (P.v2 ? LIB.fxDone : true) && banner.innerHTML));
    if (LIB.open && S.stage === 5) {
      const done = !P?.v2 || LIB.fxDone, sk = detail.querySelector("[data-lib-skip]"), rp = detail.querySelector("[data-lib-replay]");
      if (sk && sk.hidden !== done) sk.hidden = done;
      if (rp && rp.hidden !== !done) rp.hidden = !done;
    }
    // 近景时收起楼层牌（会被画面边缘、面板切成碎片）
    const near = LIB.open && X.camera.position.distanceTo(X.controls.target) < 11;
    if (document.body.classList.contains("lib-near") !== near) document.body.classList.toggle("lib-near", near);
    // 远景时：楼层牌碰到画面边缘、或压在左右面板、引导框、节能横条、场景按钮那一排上的，单独收起（只剩半截字时看着像碎片）。
    // 不在方案库里时也照做（园区、进楼看系统时右侧是园区面板）
    if ((floorT += dt) > 0.25) { // 近景也查（次要牌 tag-dim 近景里也会被面板切）
      floorT = 0;
      const W = innerWidth, H = innerHeight;
      const boxes = [...(LIB.open ? [crumb, tree] : []), banner, panel, ...document.querySelectorAll(".demo-hud.on")].filter((el) => el !== banner || el.classList.contains("on")).map((el) => el.getBoundingClientRect());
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
    if (tour && S.tour.auto && !document.hidden) {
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
  X.controls.addEventListener?.("start", () => { playback.pause(); if (presentation().grouped) X.cancelFlight(); if (S.tour) S.tour.auto = false; });
  window.__lib = { open, close, select, setStage, setStep, setWay, tourGo, back, fwd, pausePlayback: playback.pause, S, LIB };
  function prehide(seq) {
    setRetro(true);
    X.setMode(full(seq) ? PLANS[seq].mode : LIB_MODE.base);
  }
  return { open, close, prehide };
}
