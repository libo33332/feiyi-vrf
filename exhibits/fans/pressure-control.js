// 场景 01：正压 / 负压环境的恒压差控制。
// 两只空气压差变送器：室外侧（室外新风吸入口）、室内侧（BT-RA-202 回风口旁），ΔP = 室内 − 室外。
//   正压房间：新风为主负荷，新风风机按人员 / 换气次数固定风量，只调排风——
//             压差偏高（正压太大）→ 加大排风；压差偏低（正压不足）→ 减小排风
//   负压房间：排风为主负荷，排风风机按换气次数固定，只调新风补风——
//             负压不够（ΔP 没那么负）→ 减小新风补风；负压过大 → 加大新风补风
// 控制链：面板设定目标压差 → 两只压差变送器 485 → FQ31 算 ΔP、和目标比 → 给 FQ24 下指令 → FQ24 给变频器频率 → 风机转速。
// 教学示意：ΔP ≈ (新风 − 排风) / (40 × 渗漏系数)，渗漏系数 正常 1、开门 4.5、门窗密闭 0.35；
//           风机 50 Hz ≈ 5000 m³/h（风量 ∝ 频率），固定一侧 32 Hz；被调一侧每 Pa 偏差每秒改 0.9 Hz。
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { installPressureFx } from "./pressure-fx.js";
import { installFq22 } from "./fq22-control.js";
import { sensorAsset } from "./kit/sensors.js";

const P0 = 101325; // 室外大气压（示意）
const QHZ = 100; // 每 Hz 风量 m³/h（50 Hz ≈ 5000 m³/h）
const FIX_HZ = 32; // 固定一侧的频率
const FIXED = FIX_HZ * QHZ;
const LEAK = { normal: [1, "正常"], door: [4.5, "开门"], tight: [0.35, "门窗密闭"] };

export function installPressureControl(X, { supply = 5863, cab } = {}) {
  const S = { room: "pos", set: 10, leak: "normal", qo: FIXED, qe: FIXED - 400, hzO: FIX_HZ, hzE: FIX_HZ - 4, dp: 10, log: [], demo: null, hot: "" };
  const log = (text, l = "info") => { const d = new Date(); S.log.unshift({ t: d.toTimeString().slice(0, 8), text, l }); S.log.length = Math.min(S.log.length, 6); };

  // ---------- 三维：两只压力传感器 + 排风出口红色箭头 ----------
  const label = (html, pos, cls = "") => {
    const el = document.createElement("div");
    el.className = `tag pc-tag ${cls}`;
    el.innerHTML = html;
    const o = new CSS2DObject(el);
    o.position.set(...pos);
    X.scene.add(o); // 挂在 scene 上，不受「离近才显示」的规则影响
    return o;
  };
  function sensor(pos, color) {
    const g = new THREE.Group();
    g.position.set(...pos);
    X.scene.add(g);
    // 空气压差变送器：用「设备精看」里同一个模型（kit/sensors.js 的 air-dp），放大一些便于看清
    try { sensorAsset(g, "air-dp", [0, 0, 0], { scale: 2.2 }); }
    catch (e) { console.warn("空气压差变送器模型加载失败，用方块代替", e); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.1), new THREE.MeshStandardMaterial({ color: "#f4f6f8" }))); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.018, 8, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0 }));
    g.add(ring);
    return { g, ring };
  }
  const W = new THREE.Vector3();
  const ra = X.world.getObjectByName("bluetooth-temperature-BT-RA-202");
  const inPos = ra ? ra.getWorldPosition(W).clone().add(new THREE.Vector3(0.45, -0.15, 0.1)).toArray() : [4.9, 3.6, 1.45];
  const outPos = [-2.8, 7.75, -5.45]; // 室外新风吸入口（防雨百叶外侧上方）
  const sOut = sensor(outPos, "#16a885"), sIn = sensor(inPos, "#2a78d6");
  const tOut = label("", [outPos[0], outPos[1] + 0.45, outPos[2]], "pc-out");
  const tIn = label("", [inPos[0], inPos[1] + 0.45, inPos[2]], "pc-in");
  // 排风出口箭头（参考图 24 红色箭头）：从回风立管顶部指向室外
  const arrow = new THREE.Group();
  arrow.position.set(-6.05, 7.65, -5.35);
  X.scene.add(arrow);
  const am = new THREE.MeshStandardMaterial({ color: "#e0372b", emissive: "#e0372b", emissiveIntensity: 0.5 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 12), am);
  shaft.rotation.x = -Math.PI / 2;
  arrow.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 16), am);
  head.rotation.x = -Math.PI / 2;
  head.position.z = -0.6;
  arrow.add(head);
  const tEx = label("排风 → 室外 <b></b>", [-7.6, 7.3, -5.8], "pc-ex");

  // ---------- 控制 ----------
  const leakK = () => LEAK[S.leak][0];
  // 场景 04 的故障：过滤网堵 / 新风阀卡死让实际新风量变小，排风机故障让实际排风量为 0（qoA / qeA 是实际风量）
  const actual = () => { const f = S.fault ?? {}; S.qoA = S.qo * (1 - 0.55 * (f.filter ?? 0)) * (f.damper ? 0.2 : 1); S.qeA = f.exFan ? 0 : S.qe; };
  const dpEq = () => (actual(), (S.qoA - S.qeA) / (40 * leakK()));
  function step(dt) {
    S.dp += (dpEq() - S.dp) * Math.min(1, dt / 1.2);
    const e = S.dp - S.set; // 正压：e>0 正压太大 → 加大排风；负压：e>0 负压不够 → 减小新风补风
    // FQ31 → FQ24 → 变频器：只改被调那台风机的频率，风量跟着频率走
    const k = S.ctrl === false ? 0 : S.gain ?? 0.9; // ctrl=false：FQ24 还没下发，频率不动
    if (S.room === "pos") { S.hzO = FIX_HZ; S.hzE = THREE.MathUtils.clamp(S.hzE + k * e * dt, 5, 50); }
    else { S.hzE = FIX_HZ; S.hzO = THREE.MathUtils.clamp(S.hzO - k * e * dt, 5, 50); }
    S.qo = S.hzO * QHZ; S.qe = S.hzE * QHZ;
    X.state.airOverride = S.noAir ? { outdoor: 0, exhaust: 0, supply: 0, return: 0, recirculated: 0, mixed: 0 } : { outdoor: S.qoA, exhaust: S.qeA, supply: S.supplyQ ?? supply, return: S.supplyQ ?? supply, recirculated: Math.max(0, (S.supplyQ ?? supply) - S.qoA), mixed: S.supplyQ ?? supply } // 场景 03 变风量时送风量由 vav-cav.js 给;
  }
  const status = () => {
    const e = S.dp - S.set;
    if (Math.abs(e) < 1) return ["稳定", "ok"];
    if (S.room === "pos") return e > 0 ? ["正压太大 → 排风机升频", "hi"] : ["正压不足 → 排风机降频", "lo"];
    return e > 0 ? ["负压不够 → 新风风机降频", "lo"] : ["负压过大 → 新风风机升频", "hi"];
  };

  // ---------- 右侧面板 ----------
  const card = document.createElement("section");
  card.className = "pc-card";
  document.querySelector(".scene-switch")?.after(card);
  const seg = (k, items) => `<span class="pc-seg">${items.map(([v, n]) => `<button type="button" data-pc="${k}" data-v="${v}" aria-pressed="${S[k] === v}">${n}</button>`).join("")}</span>`;
  function render() {
    const [st, cls] = status(), pos = S.room === "pos";
    card.innerHTML = `
      <header><h3>恒压差控制</h3><span class="fq">FQ31 计算 · FQ24 调频</span></header>
      <button type="button" class="fplay" data-pc="play" aria-pressed="${!!S.demo}">${S.demo ? "■ 停止动画" : "▶ 播放动画"}</button>
      <div class="pc-row">${seg("room", [["pos", "正压房间"], ["neg", "负压房间"]])}</div>
      <div class="fk"><div><small>室外压力</small><b>${Math.round(P0).toLocaleString()} Pa</b></div><div><small>室内压力</small><b>${Math.round(P0 + S.dp).toLocaleString()} Pa</b></div></div>
      <div class="pc-dp" data-s="${cls}"><small>压差 ΔP</small><b>${S.dp >= 0 ? "+" : "−"}${Math.abs(S.dp).toFixed(1)} Pa</b><span>目标 ${S.set > 0 ? "+" : "−"}${Math.abs(S.set)} Pa · ${st}</span></div>
      <div class="pc-row"><span class="pc-l">目标压差</span><span class="pc-seg"><button type="button" data-pc="set" data-v="-1">−</button><button type="button" aria-pressed="true">${S.set > 0 ? "+" : "−"}${Math.abs(S.set)} Pa</button><button type="button" data-pc="set" data-v="1">+</button></span></div>
      <div class="fr"><b>新风风机</b><span>${pos ? "固定频率" : "FQ24 调频"}</span><em>${S.hzO.toFixed(1)} Hz</em><em data-adj="${!pos}">${Math.round(S.qo).toLocaleString()} m³/h</em></div>
      <div class="fr"><b>排风风机</b><span>${pos ? "FQ24 调频" : "固定频率"}</span><em>${S.hzE.toFixed(1)} Hz</em><em data-adj="${pos}">${Math.round(S.qe).toLocaleString()} m³/h</em></div>
      <div class="pc-row"><span class="pc-l">房间工况</span>${seg("leak", Object.entries(LEAK).map(([v, [, n]]) => [v, n]))}</div>
      <p class="fnote">${pos ? "正压房间（洁净室等）：设定目标压差，两只压差变送器把压力传给 FQ31，FQ31 算出 ΔP 和目标比，给 FQ24 下指令，FQ24 调排风机变频器的频率；新风风机固定 32 Hz。压差偏高 → 排风升频；偏低 → 排风降频。" : "负压房间（隔离、实验室等）：排风机固定 32 Hz，FQ31 → FQ24 只调新风风机变频器。负压不够 → 新风降频；负压过大 → 新风升频。"}</p>
      <ol class="flog">${S.log.map((e) => `<li data-l="${e.l}"><time>${e.t}</time>${e.text}</li>`).join("")}</ol>`;
  }
  function setRoom(r) {
    S.room = r; S.set = r === "pos" ? 10 : -10;
    if (r === "pos") S.hzE = FIX_HZ - 4; else S.hzO = FIX_HZ - 4;
    log(r === "pos" ? "切到正压房间：新风 32 Hz 固定，FQ24 调排风频率，目标 +10 Pa" : "切到负压房间：排风 32 Hz 固定，FQ24 调新风频率，目标 −10 Pa");
  }
  card.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pc]");
    if (!b) return;
    const k = b.dataset.pc;
    if (k === "play") { S.demo ? stopDemo() : startDemo(); render(); return; }
    if (S.demo) stopDemo();
    if (k === "room" && S.room !== b.dataset.v) setRoom(b.dataset.v);
    if (k === "set") { const a = THREE.MathUtils.clamp(Math.abs(S.set) + Number(b.dataset.v) * (S.set > 0 ? 1 : -1), 5, 25); S.set = S.set > 0 ? a : -a; log(`目标压差改为 ${S.set > 0 ? "+" : "−"}${a} Pa`); }
    if (k === "leak" && S.leak !== b.dataset.v) { S.leak = b.dataset.v; log(`房间工况：${LEAK[S.leak][1]}`); }
    render();
  });

  // ---------- 播放动画 ----------
  const banner = document.createElement("div");
  banner.className = "demo-banner pc-banner";
  banner.hidden = true;
  document.body.append(banner);
  const view = (p, t) => X.setView(p, t);
  const ALL = [[11, 10.5, 31], [-0.6, 4.6, 0.1]];
  const pulse = (s) => { S.pulseOn = s; };
  const centerOf = (name, fb) => { const o = X.world.getObjectByName(name); return o ? new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).toArray() : fb; };
  const ROOM = () => { const c = [inPos[0] - 1.6, 1.4, 2.2]; return [[c[0] + 5, 4.5, c[2] + 9], c]; };
  const AHU = () => { const c = centerOf("detail-ahu", [0, 6, -2]); return [[c[0] + 5, c[1] + 3.5, c[2] + 9], c]; };
  const EF = () => { const c = centerOf("EF-101-inline-exhaust-fan", [-6, 7.6, -4]); return [[c[0] + 4.5, c[1] + 2.5, c[2] + 7], c]; };
  const FQ = () => { const c = fq.pos ?? [3.4, 5.9, -0.3]; return [[c[0] + 1.6, c[1] + 0.9, c[2] + 3.6], c]; };
  const CAB = () => { const c = fq.pos ?? [3.4, 5.9, -0.3]; return [[c[0] + 0.5, c[1] + 0.35, c[2] + 2.1], [c[0], c[1] - 0.05, c[2] - 0.2]]; }; // 拉近看柜内 FQ31 / FQ24 / 变频器
  // 镜头 → 要闪的产品（房间镜头闪门，FQ 镜头闪 FQ31 / FQ24，风机镜头闪风机）
  queueMicrotask(() => { TARGET.set(FQ, () => [fq.fq31, fq.fq24]); TARGET.set(EF, fanObj("EF-101-inline-exhaust-fan")); TARGET.set(AHU, fanObj("detail-ahu")); TARGET.set(ROOM, () => [X.scene.getObjectByName("pc-door")]); });
  // 产品闪烁：被讲到的产品材质换成会发光的副本，橙色一闪一闪；换下一个时还原
  const flashing = [];
  function flashOn(...objs) {
    for (const f of flashing.splice(0)) f.o.material = f.orig;
    for (const root of objs) root?.traverse((o) => {
      if (!o.isMesh || !o.material || o.userData.noFlash) return;
      const orig = o.material, copy = [].concat(orig).map((m) => { const c = m.clone(); if (!c.emissive) return c; c.emissive = new THREE.Color(S.flashColor ?? "#ff8a1f"); return c; });
      o.material = Array.isArray(orig) ? copy : copy[0];
      flashing.push({ o, orig, copy });
    });
  }
  const fanObj = (name) => () => [X.world.getObjectByName(name)];
  const TARGET = new Map();
  // shots：[秒, 镜头, 闪哪些产品, 哪段信号线跑快（out/in/cmd/vfd）]
  const cabO = (...k) => () => k.map((n) => fq[n]);
  const EFO = fanObj("EF-101-inline-exhaust-fan"), AHO = fanObj("detail-ahu"), DOOR = () => [X.scene.getObjectByName("pc-door")];
  // 大字提示牌（画面上方居中）：目标压差、FQ31 检测结果、风机频率
  const big = document.createElement("div");
  big.className = "pc-big";
  big.hidden = true;
  document.body.append(big);
  const sg = (v, n = 1) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(n)}`;
  const clamp01 = (v) => THREE.MathUtils.clamp(v, 0, 1);
  const I = () => S.inst ?? {};
  const MED = () => { const c = fq.pos ?? [3.4, 5.9, -0.3]; return [[c[0] + 2.2, c[1] + 1.6, c[2] + 6.5], [c[0] - 1.5, c[1] - 0.6, c[2]]]; };
  const OUTV = () => [[outPos[0] + 3, outPos[1] + 1.4, outPos[2] + 5], outPos], INV = () => [[inPos[0] + 2.5, inPos[1] + 0.9, inPos[2] + 4], inPos];
  let hz0 = FIX_HZ;
  // shots：[秒, 镜头, 闪哪些产品, 哪段信号线跑快（out/in/cmd/vfd）]；tick(t)：每帧推进安装 / 接线进度；big(t)：大字提示牌内容
  const DEMO = [
    { d: 8, text: "① 设定目标压差：洁净室要比室外高一点，脏空气才渗不进来——目标定为 +10 Pa",
      go() { S.leak = "normal"; setRoom("pos"); S.ctrl = false; S.hzE = FIX_HZ; S.dp = 0; Object.assign(S.inst, { fq31: 0, fq24: 0, wOut: 0, wIn: 0, wCmd: 0, wV: 0 }); },
      shots: [[0, ROOM, () => []]],
      tick(t) { S.set = Math.max(1, Math.round(clamp01((t - 1) / 2.5) * 10)); },
      big: (t) => `<small>设定目标压差 · 正压房间</small><b class="pc-big-n${t > 3.5 ? " done" : ""}">${sg(S.set, 0)} Pa</b><span>室内 − 室外；现在实际 ${sg(S.dp)} Pa</span>` },
    { d: 11, text: "② 安装 FQ31 万能通讯模块：卡上导轨，再把室外、室内两只压差变送器的 485 线接进来",
      shots: [[0, CAB, () => [fq.fq31]], [2.6, OUTV, () => [sOut.g]], [5.8, INV, () => [sIn.g]], [9, CAB, () => [fq.fq31]]],
      tick(t) { Object.assign(S.inst, { fq31: clamp01(t / 2), wOut: clamp01((t - 2.6) / 3), wIn: clamp01((t - 5.8) / 3) }); },
      big: (t) => `<small>安装 FQ31 · 接线</small><b>${t < 2 ? "上导轨…" : t < 5.8 ? "接室外变送器" : t < 8.8 ? "接室内变送器" : "接线完成 ✓"}</b><i style="--p:${Math.round(clamp01(t / 8.8) * 100)}%"></i>` },
    { d: 8, text: "③ FQ31 开始检测：读两只变送器，算出 ΔP = 室内 − 室外，和目标 +10 Pa 比——差了 10 Pa",
      shots: [[0, MED, () => [sOut.g, sIn.g], "out in"], [3.5, CAB, () => [fq.fq31], "out in"]],
      big: () => `<small>FQ31 检测</small><b>ΔP ${sg(S.dp)} Pa</b><span>目标 ${sg(S.set, 0)} Pa · 偏差 <em>${sg(S.dp - S.set)} Pa</em>，正压不够</span>` },
    { d: 7.5, text: "④ 安装 FQ24 电机控制器：卡上导轨，接 FQ31 的指令线，再接到排风机变频器",
      shots: [[0, CAB, () => [fq.fq24]]],
      tick(t) { Object.assign(S.inst, { fq24: clamp01(t / 2), wCmd: clamp01((t - 2.2) / 1.8), wV: clamp01((t - 4.2) / 2) }); },
      big: (t) => `<small>安装 FQ24 · 接线</small><b>${t < 2.2 ? "上导轨…" : t < 4.2 ? "接 FQ31 指令线" : t < 6.2 ? "接变频器" : "接线完成 ✓"}</b><i style="--p:${Math.round(clamp01(t / 6.2) * 100)}%"></i>` },
    { d: 7, text: "⑤ FQ31 把「正压不够，少排一点」下发给 FQ24，FQ24 给排风机变频器下发降频指令",
      go() { hz0 = S.hzE; },
      shots: [[0, CAB, () => [fq.fq31], "cmd"], [2.3, CAB, () => [fq.fq24], "cmd vfd"], [4.6, CAB, () => [fq.vfdE], "vfd"]],
      big: (t) => `<small>下发指令</small><b class="pc-big-flow"><span${t < 2.3 ? " class=on" : ""}>FQ31</span> → <span${t >= 2.3 && t < 4.6 ? " class=on" : ""}>FQ24</span> → <span${t >= 4.6 ? " class=on" : ""}>排风变频器</span></b><span>排风机 ↓ 降频</span>` },
    { d: 15, text: "⑥ 排风机变频器降频，排风量变小，房间压差一点点升到目标 +10 Pa",
      go() { S.ctrl = true; S.gain = 0.28; },
      shots: [[0, EF, EFO, "vfd"], [7.5, () => ALL, EFO, "in cmd vfd"]],
      big: () => { const p = clamp01(S.dp / S.set); return `<small>排风机变频器</small><b class="pc-big-hz">${hz0.toFixed(1)} <em>→</em> ${S.hzE.toFixed(1)} Hz</b><span>排风 ${Math.round(S.qe).toLocaleString()} m³/h · 压差 ${sg(S.dp)} / ${sg(S.set, 0)} Pa</span><i style="--p:${Math.round(p * 100)}%"></i>`; } },
    { d: 5, text: "⑦ 压差稳定在目标 +10 Pa：FQ31 一直检测，FQ24 一直微调排风机频率",
      go() { S.gain = undefined; view(...ALL); },
      big: () => `<small>稳定</small><b class="pc-big-n done">${sg(S.dp)} Pa</b><span>目标 ${sg(S.set, 0)} Pa · 排风机 ${S.hzE.toFixed(1)} Hz</span>` },
  ];
  function startDemo() { S.demo = { i: -1, t: 0 }; S.noAir = false; nextDemo(); }
  function nextDemo() {
    const d = S.demo;
    d.i++; d.t = 0;
    if (d.i >= DEMO.length) return stopDemo(true);
    flashOn();
    DEMO[d.i].go?.();
    render();
  }
  function stopDemo(done) { S.demo = null; S.noAir = false; S.hot = ""; S.ctrl = undefined; S.gain = undefined; big.hidden = true; if (S.inst) Object.assign(S.inst, { fq31: 1, fq24: 1, wOut: 1, wIn: 1, wCmd: 1, wV: 1 }); if (Math.abs(S.set) < 5) S.set = S.room === "pos" ? 10 : -10; flashOn(); banner.hidden = true; pulse(null); if (done) log("动画播放完毕", "ok"); render(); }

  // ---------- 每帧 ----------
  let last = performance.now(), acc = 0, sig = "", t = 0;
  X.onFrame(() => {
    const now = performance.now(), dt = Math.min(0.6, (now - last) / 1000);
    last = now;
    t += dt;
    const on = X.world.visible; // 切到场景 02 时整组隐藏
    for (const o of [sOut.g, sIn.g, tOut, tIn, arrow, tEx]) o.visible = on;
    banner.hidden = !on || !S.demo;
    if (!on || !S.demo) big.hidden = true;
    if (!on) { X.state.airOverride = null; return; }
    step(dt);
    for (const s of [sOut, sIn]) {
      const p = S.pulseOn === s;
      s.ring.material.opacity = p ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
      s.ring.scale.setScalar(p ? 1 + 0.25 * Math.sin(t * 6) : 1);
      s.g.scale.setScalar(p ? 1.35 : 1);
    }
    const fl = 0.35 + 0.65 * Math.abs(Math.sin(t * 5));
    for (const f of flashing) for (const m of f.copy) if (m.emissive) m.emissiveIntensity = fl * 0.9;
    head.position.z = -0.6 - 0.15 * Math.abs(Math.sin(t * 3)) * (S.qe / 4000);
    tOut.element.innerHTML = `室外空气压差变送器 <b>${Math.round(P0).toLocaleString()} Pa</b>`;
    tIn.element.innerHTML = `室内空气压差变送器 <b>${(S.dp >= 0 ? "+" : "−") + Math.abs(S.dp).toFixed(1)} Pa</b>`;
    tIn.element.dataset.s = status()[1];
    tEx.element.querySelector("b").textContent = `${S.hzE.toFixed(1)} Hz · ${Math.round(S.qe).toLocaleString()} m³/h`;
    // 原来风路标签上的新风 / 排风读数也换成恒压差控制的风量
    for (const [k, q] of [["air-outdoor", S.qo], ["air-exhaust", S.qe]]) document.querySelectorAll(`[data-screen="${k}"]`).forEach((el) => (el.textContent = `${Math.round(q)} m³/h`));
    if (S.demo) {
      for (const [at, v, fl, hot] of DEMO[S.demo.i].shots ?? []) if ((at > 0 && S.demo.t <= at && S.demo.t + dt > at) || (at === 0 && S.demo.t === 0)) { view(...v()); flashOn(...((fl ?? TARGET.get(v))?.() ?? [])); S.hot = hot ?? ""; }
      const D = DEMO[S.demo.i];
      D.tick?.(S.demo.t);
      if (D.big) { big.hidden = false; big.innerHTML = D.big(S.demo.t); } else big.hidden = true;
      S.demo.t += dt;
      banner.innerHTML = `<span>${S.demo.i + 1} / ${DEMO.length}</span>${DEMO[S.demo.i].text}`;
      if (S.demo.t > (DEMO[S.demo.i].d2 ?? DEMO[S.demo.i].d)) nextDemo();
    }
    if ((acc += dt) > 0.3) {
      acc = 0;
      const s = [S.room, S.leak, S.set, !!S.demo, Math.round(S.dp * 2), Math.round(S.hzO * 5), Math.round(S.hzE * 5), S.log.length, S.log[0]?.t].join();
      if (s !== sig) { sig = s; render(); }
    }
  });
  installPressureFx(X, { S, status, label, inPos });
  const fq = installFq22(X, { cab, S, status, label, outPos, inPos });
  log("恒压差控制投入：正压房间，目标 +10 Pa", "ok");
  render();
  return { card, S, status, label, fq, flashOn, view, ROOM, AHU, EF, FQ, ALL, setRoom, stopDemo: () => S.demo && stopDemo() };
}
