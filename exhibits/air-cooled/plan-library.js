// 方案库 · 03 风冷模块类小机房（2026-11-12 01-1 窗口从 01 全品类空调群控的 plan-library.js 复制改的，不 import 01 的文件）。
// 网址带 lib=N 打开第 N 条（首页方案库嵌着时就是这样打开的），不带 lib 还是原来的场景。界面和 01 一样是「播放条」：
//   左上角路径条 + 方案小卡（嵌在首页时首页会藏掉）、底部讲解条：左右翻块、这一块讲什么、产品卡片、①～⑤ 进度。
//   5 块顺序 ① 原本状态 ② 推荐产品 ③ 节能效益 ④ 预设与安装 ⑤ 配套数量（11-11 用户定，见下面 ORDER）；方案文件里 stages 的编号照 01 那套（1 原本 2 预设 3 推荐 4 安装 5 节能 6 配套）。
//   ④ 先预设场景（现场有什么能直接用），再一步一步装：每一步把这一步要装的东西摆出来（一路点下一步进来也一样）。
// 和 01 不一样的地方：没有园区（虚化范围是整个场景 world）；退出方案库回到场景「总览」；柜门可以是 X.cabinet() 的柜子，也可以是带 set(开/关) 的对象（模块电控箱的门）。
// 样式在 kit/fullscreen.css「方案库」两节。首页联动只认 window.__lib、.lib-calc [data-lib-qty]、.lib-crumbbar / .lib-tree / .lib-veil（名字别改）。
import { PLANS as INDEX } from "./plan-index.js";
import { LIB, LIB_MODE } from "./lib-ac.js";
import { THREE } from "./kit/exhibit-kit.js";

// 块的先后（2026-11-11 用户：顺序改成 ① 原本状态 ② 推荐产品 ③ 节能效益 ④ 预设与安装 ⑤ 配套数量——原来的 ② 预设场景、④ 安装过程合成一块，
//   先看预设场景（现场有什么能直接用），再一步一步装；后面各场景的方案库都照这个顺序）。
//   方案文件里 stages 的编号照旧不动（1 原本状态 2 预设场景 3 推荐产品 4 安装过程 5 节能效益 6 配套数量），S.stage、LIB.stage、首页发来的 setStage(6) 也都还是这套；
//   这里只管显示第几块、左右按钮先翻到哪一块。
const STAGES = ["原本状态", "预设场景", "推荐产品", "安装过程", "节能效益", "配套数量"]; // 按方案文件里的编号
const ORDER = [[1], [3], [5], [2, 4], [6]]; // 显示的第 i 块 → 方案文件里的哪几块
const SLOT = ["原本状态", "推荐产品", "节能效益", "预设与安装", "配套数量"];
const NUM = ["①", "②", "③", "④", "⑤"];
const slotOf = (stage) => ORDER.findIndex((ks) => ks.includes(stage)); // 显示第几块（从 0 起）
const NEXT = { 1: 3, 3: 5, 5: 2 }, PREV = { 3: 1, 5: 3, 2: 5 }; // 2 → 4 第 1 步、4 最后一步 → 6、6 → 4 最后一步，在 fwd / back / setStep 里
const pct = (v) => `${+v.toFixed(2)}%`;
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const INVESTS = ["小投资", "中投资", "大投资", "非节能需求", "未标注"];

export function mountLibrary(X, { A, retro, lite = false }) {
  const { PLANS, CAM } = A;
  const full = (seq) => !!PLANS[seq];
  // 轻量打开（2026-11-12，照 01）：网址带 lib=N 时只建了第 N 条（main.js 的 LITE、lib-ac.js 的 only）。
  //   别的有 3D 的条没建，目录里照样标成 3D（has3D），点它整页打开那一条（?lib=M）；退出方案库整页打开原来的场景（不带 lib）
  const has3D = (seq) => full(seq) || (String(seq) !== "base" && String(seq) in LIB_MODE);
  const goFull = (q = "") => location.assign(location.pathname + q);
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
  // 顶部一行：‹ 风冷模块类小机房 / 方案库 · 风冷热泵（方案库里藏掉场景标题，tab 挪到正中）
  const crumb = document.createElement("nav");
  crumb.className = "lib-crumbbar";
  crumb.setAttribute("aria-label", "方案库位置");
  // 从本站别的页面带 lib=N 整页跳进来的：「‹」直接回上一页；否则退出方案库回场景
  const fromHome = (() => {
    try {
      const r = new URL(document.referrer);
      return new URLSearchParams(location.search).has("lib") && r.origin === location.origin && r.pathname !== location.pathname && history.length > 1;
    } catch {
      return false;
    }
  })();
  crumb.innerHTML = `<button type="button" class="lib-back" ${fromHome ? 'data-lib-home title="回到上一页" aria-label="回到上一页"' : 'data-lib-close title="退出方案库，回到场景" aria-label="退出方案库"'}>‹</button><button type="button" data-lib-close title="退出方案库，回到场景">${esc(X.$(".fs-title h1")?.textContent || "风冷模块类小机房")}</button><i>/</i><b>方案库 · 风冷热泵</b>`;
  // 左上角：当前这条方案（点名字展开目录换方案，S.menu）
  const tree = document.createElement("div");
  tree.className = "lib-tree";
  // ⑤ 节能效益：讲解条上面一条横条「单项省 a% × 占空调用电 b% ≈ 系统省 c%」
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
    const p = INDEX.find((x) => x.seq === S.seq);
    const g = p && groups.find((x) => x.list.includes(p));
    tree.classList.toggle("open", !!S.menu);
    const chips = p
      ? `<div class="lib-pick-chips"><span>${esc(p.invest)}</span>${p.c != null ? `<span class="sv">空调用电约省 ${pct(p.c)}</span>` : `<span>不算节能</span>`}${has3D(p.seq) ? "" : `<span>${p.empty ? "原文待补" : "3D 待做"}</span>`}</div>`
      : "";
    const menu = !S.menu ? "" : `<div class="lib-menu">
      ${groups.map((gr) => `<div class="lib-group${OPEN.has(gr.key) ? " open" : ""}">
        <button type="button" class="lib-gname" data-group="${esc(gr.key)}"><i>${OPEN.has(gr.key) ? "▾" : "▸"}</i>${esc(gr.key)}<em>${gr.list.length}</em></button>
        ${OPEN.has(gr.key) ? INVESTS.filter((iv) => gr.list.some((x) => x.invest === iv)).map((iv) => `<div class="lib-invest">${iv}</div>
          ${gr.list.filter((x) => x.invest === iv).map((x) => `<button type="button" class="lib-item${S.seq === x.seq ? " on" : ""}${has3D(x.seq) ? "" : " text"}" data-seq="${x.seq}">
            <span class="lib-no">${x.seq}</span><span class="lib-name">${esc(x.name)}</span>
            <span class="lib-rate">${has3D(x.seq) ? (x.c != null ? pct(x.c) : "—") : x.empty ? "待补" : "文字"}</span></button>`).join("")}`).join("") : ""}
      </div>`).join("")}
      <p class="lib-foot">百分比是空调用电约省多少（这一条自己省 × 占空调用电，推算值）；标「文字」的只有说明，3D 待做。</p></div>`;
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
    const p = INDEX.find((x) => x.seq === S.seq);
    const P = p && PLANS[p.seq];
    panel.classList.toggle("lib-textonly", !!p && !P);
    stages.hidden = !P;
    prevBtn.hidden = nextBtn.hidden = !P;
    if (!p) return void (detail.innerHTML = "");
    if (!P) {
      // 只有文字说明的条目：用什么、在园区哪里、节能怎么算
      const devs = p.devices.length ? p.devices.map((d) => `<b>${esc(d.name)}</b>${d.rule ? `（${esc(d.rule)}）` : ""}`).join("、") : "原文没列设备";
      detail.innerHTML = `<div class="lib-eye"><span>${p.empty ? "原文只有标题，内容待补充" : "这一条只有文字说明，3D 演示待做"}</span></div>
        <p class="lib-say">用什么：${devs}</p>
        <p class="lib-sub">${p.c != null ? `自己省 ${pct(p.a)} × 占空调用电 ${pct(p.b)} ≈ 空调用电省 ${pct(p.c)}（推算）` : "不算节能"}</p>
        ${p.notes.length ? `<p class="lib-sub">原文备注：${p.notes.map(esc).join("；")}</p>` : ""}`;
      return;
    }
    const st = P.stages?.[S.stage] ?? {};
    const n = P.steps.length;
    const cur = slotOf(S.stage);
    let eye = `${NUM[cur]} ${SLOT[cur]} · ${cur + 1} / ${ORDER.length}`;
    let say = st.say ?? "";
    let more = "";
    if (S.stage === 2) eye += ` · ${STAGES[1]}`;
    if (S.stage === 4) (eye += ` · 安装第 ${S.step + 1} / ${n} 步`), (say = P.steps[S.step].text);
    else more += tourHtml(st);
    // 节能效益：演示放着的时候是「跳过演示 ›」（直接到放完的样子，下面的计算卡片出来），放完是「再放一遍」；每帧按 LIB.fxDone 切（见 onFrame）
    const replay = S.stage === 5 && P.fx ? `<button type="button" class="lib-link" data-lib-skip title="不看演示，直接看节能计算">跳过演示 ›</button><button type="button" class="lib-link" data-lib-replay hidden>再放一遍</button>` : ""; // 演示说明和讲解文字基本是同一句，不再单列
    if (S.stage === 6)
      more += `<div class="lib-calc">${P.calc.map((c) => `<div class="lib-qrow"><span>${esc(c.label)}</span><span class="lib-stepper"><button type="button" data-lib-dec="${c.key}" aria-label="减一">−</button><input type="text" inputmode="numeric" value="${S.qty[p.seq][c.key]}" data-lib-qty="${c.key}" aria-label="${esc(c.label)}"><button type="button" data-lib-inc="${c.key}" aria-label="加一">+</button></span></div>`).join("")}</div>
        <div class="lib-bom">${bomRows(p.seq)}</div>`;
    detail.innerHTML = `<div class="lib-eye"><span>${eye}${replay}</span>${S.stage >= 2 ? wayHtml(P, "lib-ways") : ""}</div><p class="lib-say">${esc(say)}</p>${more}`;
    prevBtn.disabled = S.stage <= 1;
    nextBtn.disabled = S.stage >= 6;
    prevBtn.title = S.stage === 4 ? "上一步（←）" : "上一块（←）";
    nextBtn.title = S.stage === 4 && S.step + 1 < n ? "下一步（→）" : S.stage === 2 ? "下一步：开始安装（→）" : S.stage < 6 ? `下一块：${SLOT[slotOf(NEXT[S.stage] ?? 6)]}（→）` : "";
    // 进度：预设与安装这一块按「预设场景 + 每一步」算（预设场景算第 1 格）
    const sub = S.stage === 2 ? 1 : S.stage === 4 ? S.step + 2 : 0;
    stages.innerHTML = ORDER.map((ks, i) => {
      const fill = i < cur ? 100 : i > cur ? 0 : ks.length > 1 ? Math.round((sub / (n + 1)) * 100) : 100;
      return `<button type="button" class="lib-chip${i === cur ? " on" : i < cur ? " done" : ""}" data-lib-stage="${ks[0]}" style="--p:${fill}%"><span>${NUM[i]}</span>${SLOT[i]}</button>`;
    }).join("");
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
    if (S.stage === 4) return setStep(S.step - 1);
    if (S.stage === 6) return setStep(P.steps.length - 1);
    if (PREV[S.stage]) setStage(PREV[S.stage]);
  }
  function fwd() {
    const P = S.seq && PLANS[S.seq];
    if (!P) return;
    if (S.stage === 4) return setStep(S.step + 1);
    if (S.stage === 2) return setStep(0);
    if (NEXT[S.stage]) setStage(NEXT[S.stage]);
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
  const inside = (v, regs) => regs.some((r) => !r[2] && inBox(v, r)) && !A.DROP.some((r) => inBox(v, r)); // 带颜色表的区域只管管子（03 屋面那块管子区域把模块也框进去了）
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
    const root = A.ROOT;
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
        if (o.userData.hidden || (regs.length && cls.contains("tag-floor")) || isHero(o)) return;
        if (!inside(o.getWorldPosition(cc), regs)) (o.userData.hidden = true), (o.userData.ghostMuted = true), muted.push(o);
        return;
      }
      if (!o.isMesh || o.material === GHOST || isHero(o)) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).getCenter(cc);
      if (!o.geometry.attributes.along && inside(cc, regs)) return; // 管子只按上面那条规则判断
      if (o.geometry.attributes.along && pipeIn(o, regs)) return; // 管子：有一段在区域里就留着
      if (o.material?.isShaderMaterial || (o.material?.isMeshBasicMaterial && o.material.transparent)) { // 送风流线、半透明效果块这类：直接藏（11-12：demo2.js 每帧改房间「空气」块的颜色，换成共用的 GHOST 后整片虚化都被染成绿色）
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
  // 空出来的那块屏幕：左上角方案小卡下面、底部讲解条上面（⑤ 再让开节能横条），左右到屏幕边
  function freeRect() {
    const W = innerWidth, m = 22;
    const pick = tree.querySelector(".lib-pick")?.getBoundingClientRect();
    let y1 = panel.getBoundingClientRect().top;
    if (S.stage === 5 && banner.innerHTML) y1 -= 12 + (banner.offsetHeight || 118);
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
      // 柜门：doors 里写门名（A.DOORS：ebox 主控模块电控箱、pcab 原有水泵柜……，方案文件可用 ctx.door(名, 柜) 再登记；柜子是 X.cabinet() 建的，或者自己带 set(开/关)）
      const open = new Set(doors);
      for (const [name, d] of Object.entries(A.DOORS ?? {})) d.set ? d.set(open.has(name)) : X.toggle(d, open.has(name));
      // 虚化范围：这一块写了 region（R 里的名字或 box 范围）就用它，否则用这一条的 region（03 的 ⑤ 配套数量屋面那组模块是原来的，不像 01 整排复制，所以不再整片虚化）
      const reg = P.stages[S.stage].region;
      const gk = reg ? `st${S.stage}` : "plan";
      if (ghostKey !== gk) ghost(reg ? A.regionOf(reg) : A.REGIONS[S.seq]), (ghostKey = gk);
      banner.innerHTML = bannerHtml(INDEX.find((x) => x.seq === S.seq), P);
      renderTree();
      renderPlayer();
      X.refreshPanel();
      if (move) fly(cam);
      return;
    }
    LIB.fx = false; // 只有画面为主（v2）的做法

    renderTree();
    renderPlayer();
    X.refreshPanel();
  }
  function select(seq) {
    if (!full(seq) && has3D(seq)) return goFull(`?lib=${seq}`); // 这一条没建（只建了网址里那一条）：整页打开它
    S.seq = seq;
    S.menu = false;
    S.stage = 1;
    S.step = 0;
    const p = INDEX.find((x) => x.seq === seq);
    ghost(full(seq) ? A.REGIONS[seq] : null);
    ghostKey = "plan";
    OPEN.add(p.path.join(" › "));
    X.setMode(full(seq) ? PLANS[seq].mode : LIB_MODE.base);
    apply({ move: full(seq) });
    if (!full(seq)) fly("all");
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
    if (k < 0) return setStage(2); // 第 1 步往回：预设场景
    if (k >= P.steps.length) return setStage(6); // 最后一步往后：配套数量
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
  function close() {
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
    for (const d of Object.values(A.DOORS ?? {})) d.set ? d.set(false) : X.toggle(d, false);
    unghost();
    ghostKey = null;
    setRetro(false);
    for (const el of document.querySelectorAll(".lib-cut")) el.classList.remove("lib-cut");
    X.setMode(1);
  }
  // 展开的目录：高度到底部讲解条上沿为止
  function fit() {
    const menu = tree.querySelector(".lib-menu");
    if (menu) menu.style.maxHeight = `${Math.max(200, panel.getBoundingClientRect().top - menu.getBoundingClientRect().top - 14)}px`;
  }
  // 底部面板上沿：⑤ 节能横条按它摆（产品多时底部面板会变成两行）
  const panelTop = () => document.documentElement.style.setProperty("--fs-panel-top", `${Math.round(panel.getBoundingClientRect().top)}px`);
  panelTop();
  addEventListener("resize", () => (panelTop(), LIB.open && fit()));
  new ResizeObserver(() => (panelTop(), LIB.open && fit())).observe(panel);

  // ---------- 点击 ----------
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (S.menu && !tree.contains(t)) (S.menu = false), renderTree(); // 点目录外面：收起目录
    if (t.closest("[data-lib-home]")) return history.back();
    if (t.closest("[data-lib-close]")) return lite ? goFull() : close(); // 轻量打开时原来的场景没建全：整页打开它
    if (t.closest("[data-lib-menu]")) return (S.menu = !S.menu), renderTree();
    const g = t.closest("[data-group]");
    if (g) return OPEN.has(g.dataset.group) ? OPEN.delete(g.dataset.group) : OPEN.add(g.dataset.group), renderTree();
    const it = t.closest("[data-seq]");
    if (it && tree.contains(it)) return select(Number(it.dataset.seq));
    const st = t.closest("[data-lib-stage]");
    if (st && !st.disabled) return setStage(Number(st.dataset.libStage));
    const wy = t.closest("[data-lib-way]");
    if (wy) return setWay(Number(wy.dataset.libWay));
    if (t.closest("[data-lib-skip]")) return skipFx();
    if (t.closest("[data-lib-replay]")) return replayFx();
    const td = t.closest("[data-lib-tour]");
    if (td) return (S.tour.auto = false), tourGo(Number(td.dataset.libTour));
    if (t.closest("[data-lib-back]")) return back();
    if (t.closest("[data-lib-fwd]")) return fwd();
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
    GHOST.color.set("#dfe4ea"), (GHOST.opacity = 0.13); // 别人改了共用的虚化材质（例如上面那种每帧改颜色的效果块）：改回来
    banner.classList.toggle("on", !!(LIB.open && P && S.stage === 5 && (P.v2 ? LIB.fxDone : true) && banner.innerHTML));
    if (LIB.open && S.stage === 5) {
      const done = !P?.v2 || LIB.fxDone, sk = detail.querySelector("[data-lib-skip]"), rp = detail.querySelector("[data-lib-replay]");
      if (sk && sk.hidden !== done) sk.hidden = done;
      if (rp && rp.hidden !== !done) rp.hidden = !done;
    }
    // 近景时收起楼层牌（会被画面边缘、面板切成碎片）
    const near = LIB.open && X.camera.position.distanceTo(X.controls.target) < 11;
    if (document.body.classList.contains("lib-near") !== near) document.body.classList.toggle("lib-near", near);
    // 楼层牌、次要牌碰到画面边缘、或压在左上角小卡、节能横条、底部讲解条上的，单独收起（只剩半截字时看着像碎片）
    if (LIB.open && (floorT += dt) > 0.25) { // 近景也查（次要牌 tag-dim 近景里也会被面板切）；不在方案库里不管（原来的场景不动）
      floorT = 0;
      const W = innerWidth, H = innerHeight;
      const boxes = [crumb, tree, banner, panel].filter((el) => el !== banner || el.classList.contains("on")).map((el) => el.getBoundingClientRect());
      const hit = (r, b) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top;
      // 03 另加 .tag-lib（方案库自己的牌子，11-12 01-2 走查）：被左上角小卡、节能横条、底部讲解条压住或切在画面边上的，也收起，不露半截
      for (const el of document.querySelectorAll(".tag-floor, .tag-dim, .tag-lib")) {
        el.classList.remove("lib-cut");
        if (el.style.display === "none") continue;
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const topBar = 64; // 顶部一行路径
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
  window.__lib = { open, close, select, setStage, setStep, setWay, tourGo, back, fwd, S, LIB };
  return { open, close };
}
