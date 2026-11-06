// 方案 5「控制系统并存」：现场按钮（本地）、原有集控、飞奕集控三套控制并存，靠「转换开关 + 切换继电器」决定谁说了算。手动操作，不自动播放：
// 点柜门上的转换开关（或流程图里的旋钮、面板按钮）切本地 / 远程；远程时点面板按钮让继电器失电 / 得电，在原有集控和飞奕集控之间切换。
// 左侧流程图从上往下：空开 → 转换开关 SA（本地 → 现场按钮）→ 切换继电器 K → 两个支路：常闭接原有集控、常开接飞奕集控。
import { THREE, ease } from "./kit/exhibit-kit.js";
import { block, cyl, mat } from "./kit/equipment.js";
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

export function mountCoexist(X, { cab, MODE }) {
  const { tag } = X;
  const st = X.state;
  const spot = makeSpot(X);
  const { w, h } = cab;

  // ---------- 4# 柜门上的转换开关 SA（本地 / 远程）+ 启动、停止按钮，只在本方案出现 ----------
  const panel = new THREE.Group();
  panel.position.set(w * 0.5, h * 0.27, 0.02);
  cab.pivot.add(panel);
  block(panel, [-0.17, -0.07, 0], [0.17, 0.07, 0.004], mat("#3a3f44", { rough: 0.5 })); // 面板底牌
  const knob = new THREE.Group();
  knob.position.set(-0.09, -0.005, 0.004);
  panel.add(knob);
  cyl(knob, 0.032, 0.012, [0, 0, 0.006], mat("#c9ccce", { rough: 0.35, metal: 0.4 }), { axis: "z", segments: 28 });
  const lever = new THREE.Group();
  knob.add(lever);
  block(lever, [-0.009, -0.03, 0.012], [0.009, 0.03, 0.03], mat("#1d2023", { rough: 0.4 }));
  block(lever, [-0.003, 0.012, 0.03], [0.003, 0.026, 0.031], mat("#f4f4f0", { rough: 0.4 })); // 指示白线
  const BTN = [["#2fb35a", 0.04], ["#d8322b", 0.11]].map(([c, x]) => {
    cyl(panel, 0.022, 0.01, [x, -0.005, 0.009], mat("#9ea4a8", { rough: 0.4, metal: 0.3 }), { axis: "z", segments: 22 });
    return cyl(panel, 0.016, 0.014, [x, -0.005, 0.02], new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: 0.4 }), { axis: "z", segments: 22 });
  });
  // 面板上的字：本地 / 远程、启动 / 停止
  {
    const cv = document.createElement("canvas");
    cv.width = 512, cv.height = 212;
    const g = cv.getContext("2d");
    g.fillStyle = "#fff";
    g.font = 'bold 30px "PingFang SC","Microsoft YaHei",sans-serif';
    g.textAlign = "center";
    g.fillText("本地", 78, 44), g.fillText("远程", 196, 44), g.fillText("启动", 323, 196), g.fillText("停止", 429, 196);
    g.font = '24px "PingFang SC",sans-serif';
    g.fillText("转换开关 SA", 136, 196);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.14), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    m.position.z = 0.0045;
    panel.add(m);
  }
  const knobTag = tag(panel, "转换开关 SA · 点击切换本地 / 远程", [-0.09, 0.13, 0.03], "tag tag-near");
  knobTag.element.style.pointerEvents = "none";

  // ---------- 左侧流程图 + 操作按钮 ----------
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
  const setKnob = (k) => { if (S.knob !== k) (S.knob = k), spot(knob); };
  const setRelay = (on) => { if (S.knob === "remote" && S.relay !== on) (S.relay = on), spot(cab.g); };
  $$("[data-sa]").forEach((b) => b.addEventListener("click", () => setKnob(b.dataset.sa)));
  $$("button[data-src]").forEach((b) => b.addEventListener("click", () => setRelay(b.dataset.src === "fy")));
  $(".cx-sa").addEventListener("click", () => setKnob(S.knob === "local" ? "remote" : "local"));
  $(".cx-relay").addEventListener("click", () => setRelay(!S.relay)); // 流程图里的继电器也能直接点（本地模式下无效）
  // 柜门上的旋钮本身也能点
  const entry = X.focusable(knob, { action: () => setKnob(S.knob === "local" ? "remote" : "local") });
  entry.toggleOnly = true;

  const fly = () => X.flyTo([-16.6, 1.3, 1.65], [-19.3, 0.95, 1.65]); // 4# 柜在画面右边，左边留给流程图
  let lastMode = null, shown = "", knobA = 0.6;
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
    panel.visible = on;
    knobA = ease(knobA, S.knob === "local" ? -0.6 : 0.6, dt, 0.12);
    lever.rotation.z = -knobA;
    if (!on) return;
    const src = S.knob === "local" ? "local" : S.relay ? "fy" : "old";
    BTN[0].material.emissiveIntensity = src === "local" ? 0.8 : 0;
    const key = `${S.knob}|${S.relay}`;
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
