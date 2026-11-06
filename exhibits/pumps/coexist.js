// 方案 5「控制系统并存」：现场按钮（本地）、原有集控、飞奕集控三套控制并存，靠「转换开关 + 切换继电器」决定谁说了算。手动操作，不自动播放：
// 点 4# 柜门上的转换开关（或流程图里的旋钮、面板按钮）切本地 / 远程；远程时点面板按钮让继电器失电 / 得电，在原有集控和飞奕集控之间切换。
// 右侧流程图从上往下：空开 → 转换开关 SA（本地 → 现场按钮）→ 切换继电器 K → 两个支路：常闭接原有集控、常开接飞奕集控。
// 2026-11-06 调整（用户：「还是原本的那个结构表达得清晰」，流程图保留原样）：
//   面板挪到页面右侧；切到「原有集控」镜头跳到原有集控箱（DDC）并开门，切到「飞奕集控」跳到 1# 智能模块控制柜（W01G + WTEE）并开门；
//   转换开关 SA 用 4# 柜门上两台泵（冷冻水泵 1#、冷却水泵 1#）各自的转换开关（本地 = 手动、远程 = 自动），切换时镜头跳到 4# 柜门；
//   冷机控制柜门上的触摸屏跟着显示现在听谁的。
import { THREE } from "./kit/exhibit-kit.js";
import { makeSpot } from "./spot.js";

// 流程图（SVG，380 × 430）
function diagram() {
  const box = (k, x, y, w, h, t1, t2 = "") => `<g class="cx-mod" data-m="${k}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/><text x="${x + w / 2}" y="${y + (t2 ? h / 2 - 3 : h / 2 + 5)}" class="t1">${t1}</text>${t2 ? `<text x="${x + w / 2}" y="${y + h / 2 + 15}" class="t2">${t2}</text>` : ""}</g>`;
  const ln = (k, d) => `<path class="ln" data-k="${k}" d="${d}"/>`;
  return `<svg viewBox="0 0 380 430" class="cx-svg">
    ${ln("qf", "M190 54 V96")}${ln("loc", "M130 136 H60 V214")}${ln("rem", "M190 176 V222")}
    ${ln("old", "M170 300 V322 H95 V360")}${ln("fy", "M210 300 V322 H285 V360")}
    ${box("qf", 130, 10, 120, 44, "空开 QF", "总电源")}
    <g class="cx-mod cx-sa" data-m="sa"><rect x="130" y="96" width="120" height="80" rx="8"/>
      <text x="152" y="114" class="pin">本地</text><text x="228" y="114" class="pin">远程</text>
      <circle cx="190" cy="136" r="17" class="knob"/><line x1="190" y1="136" x2="190" y2="121" class="pointer" data-knob style="transform-origin:190px 136px"/>
      <text x="190" y="169" class="t2">SA · 点击切换</text></g>
    ${box("local", 4, 214, 112, 44, "现场按钮", "本地启停")}
    <g class="cx-mod cx-relay" data-m="relay"><rect x="130" y="222" width="120" height="78" rx="8"/>
      ${ln("rem", "M190 222 V236")}${ln("old", "M170 286 V300")}${ln("fy", "M210 286 V300")}
      <circle cx="190" cy="238" r="3.5" class="dot"/><circle cx="170" cy="284" r="3" class="dot"/><circle cx="210" cy="284" r="3" class="dot"/>
      <line x1="190" y1="240" x2="171" y2="281" class="blade" data-blade/>
      <rect x="224" y="232" width="18" height="14" rx="3" class="coil" data-coil/>
      <text x="158" y="262" class="pin">NC</text><text x="224" y="270" class="pin">NO</text><text x="157" y="240" class="t2 cx-tip">点击切换</text></g>
    <text x="258" y="266" class="cx-k">切换继电器 K</text>
    ${box("old", 20, 360, 150, 56, "原有集控", "BA / DDC · 继电器失电")}
    ${box("fy", 210, 360, 150, 56, "飞奕集控", "FQ24 · 继电器得电")}
    <text class="cx-x" data-x="rem" x="190" y="205">✕</text><text class="cx-x" data-x="loc" x="95" y="131">✕</text>
    <text class="cx-x" data-x="old" x="95" y="348">✕</text><text class="cx-x" data-x="fy" x="285" y="348">✕</text>
  </svg>`;
}

export function mountCoexist(X, { MODE, CS, CHLS, STATIONS, DDC, P1C1, DUTY4, PUMPS, PUMP_ON, CHL_ON }) {
  const { tag } = X;
  const st = X.state;
  const spot = makeSpot(X);
  const SA4 = [STATIONS[0], STATIONS[3]]; // 4# 柜门上冷冻水泵 1#、冷却水泵 1# 的转换开关

  // ---------- 右侧流程图 + 操作按钮 ----------
  const card = document.createElement("div");
  card.className = "cx-card";
  card.innerHTML = `
    <div class="cx-head">控制系统并存 · 控制权切换</div>
    <div class="cx-body">${diagram()}</div>
    <div class="cx-ops">
      <div class="cx-op"><span>转换开关 SA</span><div class="cx-seg"><button type="button" data-sa="local">本地</button><button type="button" data-sa="remote">远程</button></div></div>
      <div class="cx-op"><span>远程控制源（切换继电器 K）</span><div class="cx-seg"><button type="button" data-src="old">原有集控</button><button type="button" data-src="fy">飞奕集控</button></div><small data-hint></small></div>
      <div class="cx-now">当前控制权<b data-now></b></div>
    </div>`;
  document.body.appendChild(card);
  const $ = (q) => card.querySelector(q), $$ = (q) => [...card.querySelectorAll(q)];

  // knob：本地 / 远程；relay：继电器得电（飞奕集控）
  const S = { knob: "remote", relay: false };
  // 切本地 / 远程：镜头到 4# 柜门看两只转换开关转过去；切原有 / 飞奕：镜头到对应的箱子、开门
  const setKnob = (k) => {
    if (S.knob !== k) (S.knob = k), SA4.forEach((s) => spot(s.g));
    X.toggle(DUTY4, false);
    X.flyTo(...VIEW.door);
  };
  const setRelay = (on) => {
    if (S.knob !== "remote") return;
    if (S.relay !== on) (S.relay = on), spot(on ? P1C1.g : DDC.g);
    X.toggle(DDC, !on);
    X.toggle(P1C1, on);
    X.flyTo(...(on ? VIEW.fy : VIEW.ddc));
  };
  $$("[data-sa]").forEach((b) => b.addEventListener("click", () => setKnob(b.dataset.sa)));
  $$("button[data-src]").forEach((b) => b.addEventListener("click", () => setRelay(b.dataset.src === "fy")));
  $(".cx-sa").addEventListener("click", () => setKnob(S.knob === "local" ? "remote" : "local"));
  $(".cx-relay").addEventListener("click", () => setRelay(!S.relay)); // 流程图里的继电器也能直接点（本地模式下无效）
  // 4# 柜门上两只转换开关、启停按钮也能点（只在本方案起作用；别的方案点了是镜头拉近）
  const live = [];
  SA4.forEach((s, j) => {
    const k = [0, 3][j];
    live.push(X.focusable(s.lever, { dir: [1, 0.1, 0], dist: 0.6, action: () => setKnob(S.knob === "local" ? "remote" : "local") }));
    for (const [b, on] of [[s.start, true], [s.stop, false]]) live.push(X.focusable(b, { dir: [1, 0.1, 0], dist: 0.6, action: () => ((s.pressed = b), (s.press = 0.25), S.knob === "local" && (CS.hand[k] = on)) }));
  });
  // 冷机控制柜门上的触摸屏：点屏切这台冷机的本地 / 远程
  const toggleChl = (i) => (CS.chl[i] = CS.chl[i] === "local" ? "remote" : "local");

  // 镜头：面板在右边，设备放在画面左半边
  const VIEW = {
    door: [[-17.75, 0.85, 0.82], [-19.33, 0.6, 0.82]], // 4# 柜门（两只转换开关）
    ddc: [[-7.49, 1.55, -0.62], [-7.49, 1.42, -2.85]], // 原有集控箱
    fy: [[-4.66, 1.8, 0.45], [-4.66, 1.66, -2.85]], // 1# 智能模块控制柜（W01G + WTEE + FQ12）
  };
  const fly = () => X.flyTo([-16.6, 1.3, 0.75], [-19.3, 0.95, 0.75]); // 4# 柜在画面左边，右边留给流程图
  window.__coexist = { S, CS, VIEW, setKnob, setRelay, DDC, P1C1, DUTY4, CHLS }; // 调试用
  let lastMode = null, shown = "";
  const NOW = { local: "现场按钮（本地）", old: "原有集控", fy: "飞奕集控" };
  // 各状态下接通的线、亮起的模块、打叉的支路
  const PATH = {
    local: { lit: ["qf", "loc"], mods: ["qf", "sa", "local"], x: ["rem"] },
    old: { lit: ["qf", "rem", "old"], mods: ["qf", "sa", "relay", "old"], x: ["loc", "fy"] },
    fy: { lit: ["qf", "rem", "fy"], mods: ["qf", "sa", "relay", "fy"], x: ["loc", "old"] },
  };
  X.onFrame((dt) => {
    const on = st.mode === MODE;
    if (st.mode !== lastMode) {
      card.classList.toggle("on", on);
      if (on && lastMode !== null && !location.search.includes("thumb")) fly();
      lastMode = st.mode;
    }
    live.forEach((e) => (e.toggleOnly = on));
    const src = S.knob === "local" ? "local" : S.relay ? "fy" : "old";
    // 冷机触摸屏：显示现在听谁的（别的方案按「远程、原有集控 + 飞奕」显示）
    CHLS.forEach((c, i) => {
      if (!c.hmi) return;
      c.hmi.entry.toggleOnly = on;
      c.hmi.entry.action = () => toggleChl(i);
      const local = on && CS.chl[i] === "local";
      const who = !on ? ["原有集控 + 飞奕", "#7fe0d0"] : local ? ["本地 · 触屏操作", "#7ff0b0"] : S.relay ? ["飞奕集控", "#9fe6ff"] : ["原有集控", "#ffc874"];
      c.hmi.set({ n: c.n, run: CHL_ON(i), mode: local ? "local" : "remote", who: who[0], whoColor: who[1], note: local ? "群控只能看，不能控" : "" });
    });
    if (!on) return;
    // 4# 柜两台泵的转换开关：本地 = 手动（听柜门按钮）、远程 = 自动（听集控）
    for (const k of [0, 3]) CS.sa[k] = S.knob === "local" ? "hand" : "auto";
    CS.sys = S.relay ? "fy" : "old";
    STATIONS.forEach((s, k) => (s.sa = CS.sa[k]));
    const key = `${S.knob}|${S.relay}|${CS.chl}`;
    if (key === shown) return;
    shown = key;
    const P = PATH[src];
    $(".cx-body").dataset.src = src;
    $$(".ln").forEach((l) => l.classList.toggle("lit", P.lit.includes(l.dataset.k)));
    $$(".cx-mod").forEach((m) => (m.classList.toggle("lit", P.mods.includes(m.dataset.m)), m.classList.toggle("off", !P.mods.includes(m.dataset.m))));
    $$(".cx-x").forEach((x) => x.classList.toggle("on", P.x.includes(x.dataset.x)));
    $("[data-knob]").style.transform = `rotate(${S.knob === "local" ? -45 : 45}deg)`;
    $("[data-blade]").setAttribute("x2", S.relay ? 209 : 171); // 失电搭常闭（左下）、得电搭常开（右下）
    $("[data-coil]").classList.toggle("lit", S.relay);
    $$("[data-sa]").forEach((b) => b.classList.toggle("active", b.dataset.sa === S.knob));
    $$("button[data-src]").forEach((b) => (b.classList.toggle("active", (b.dataset.src === "fy") === S.relay), (b.disabled = S.knob === "local")));
    $("[data-hint]").textContent = S.knob === "local" ? "本地模式下远程两路都断开，这里切换无效" : S.relay ? "继电器得电吸合，常开触点接通飞奕集控" : "继电器失电，常闭触点接通原有集控（默认）";
    $("[data-now]").textContent = NOW[src];
  });
}
