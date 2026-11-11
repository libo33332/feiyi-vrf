// 场景 03：变风量 / 定风量系统控制（同一栋正压 / 负压房间，目标都是室内温度）。
//   变风量 VAV：送风温度固定（冷水阀固定开度，送风约 16 ℃），改变风量——FQ11 按室温调组空风机变频器转速；
//               室温高 → 风机加速、风量加大；室温低 → 降速、风量减小（风机功率 ∝ 转速³，部分负荷很省电）。
//   定风量 CAV：风量固定（风机 50 Hz 不变，保证正负压所需的换气量），改变送风温度——FQ11 调冷热源电动调节阀；
//               室温高 → 阀门开大、送风更冷；室温低 → 阀门关小、送风变暖。
//   FQ22（IO 管理单元）采集回风温度、送风温度、阀位、风机运行反馈，上传 FQ11；FQ11（大型边缘终端）做 PI 计算并下发。
// 教学示意：房间热容按演示压缩为 5 kW·s/℃；人员负荷 少 3 / 正常 6 / 多 10 kW；冷量 = 1.2 × 风量/3600 × (室温 − 送风温度)。
import * as THREE from "three";
import { installPeople } from "./people.js";

const QMAX = 5863; // 风机 50 Hz 时的送风量 m³/h
const HEAD = { low: 2, mid: 6, high: 12 }; // 每种负荷房间里的人数
const LOAD = { low: [3.5, "人少"], mid: [6, "正常"], high: [10, "人多"] };

export function installVavCav(X, pc, { valve } = {}) {
  const { S, label, fq, flashOn, view, ROOM, AHU, FQ, ALL, setRoom } = pc;
  const V = { on: false, mode: "vav", load: "mid", set: 24, T: 24, Ts: 16, hz: 36, valve: 0.6, iHz: 19, iV: 0.45, demo: null };

  // ---------- FQ11：装进同一个控制柜（下排导轨中间） ----------
  let fq11 = null;
  const cab = fq.cab;
  try { if (cab) { fq11 = X.product("FQ11", 1.0); fq11.position.set(0.27, 0.54, 0.012); cab.inside.add(fq11); fq11.visible = false; } }
  catch (e) { console.warn("FQ11 造型加载失败", e); }

  // ---------- 指令线：控制柜 → 组空变频器（VAV）/ 电动水阀（CAV），橙色脉冲 ----------
  const center = (o) => (o ? new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()) : null);
  const fqP = new THREE.Vector3(...(fq.pos ?? [3.4, 5.9, -0.3]));
  function wire(to, color) {
    const top = fqP.y + 0.9;
    const pts = [fqP.clone().setY(top - 0.3), fqP.clone().setY(top), new THREE.Vector3(to.x, top, fqP.z), new THREE.Vector3(to.x, top, to.z), to.clone()];
    const path = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 60, 0.016, 6), new THREE.MeshBasicMaterial({ color: "#2b3036" }));
    X.scene.add(tube);
    const dots = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), new THREE.MeshBasicMaterial({ color })); X.scene.add(m); return m; });
    return { tube, dots, path, t: 0 };
  }
  let wFan = null, wValve = null;

  // ---------- 室温仪表（左侧，压差仪表下面） ----------
  const card3d = document.createElement("div");
  card3d.className = "vc-temp";
  card3d.hidden = true;
  document.body.append(card3d);
  const tRoom = label("", [0, 0, 0], "vc-room");
  const tAhu = label("", [0, 0, 0], "vc-ahu");
  const tValve = label("", [0, 0, 0], "vc-valve");

  // ---------- 房间里的人：人多走进来、人少走出去 ----------
  const doorObj = X.scene.getObjectByName("pc-door");
  const bb = new THREE.Box3().setFromObject(X.world.getObjectByName("coordinated-building"));
  const dp = doorObj ? doorObj.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(3, 0, bb.max.z);
  const people = installPeople(X, { door: { x: dp.x + 0.5, z: dp.z }, room: { x0: bb.min.x + 0.8, x1: bb.max.x - 0.8, z0: bb.min.z + 0.6, z1: bb.max.z - 0.6 } });
  const tPeople = label("", [dp.x + 0.5, 3.8, dp.z + 0.6], "vc-people");

  // ---------- 面板 ----------
  const card = document.createElement("section");
  card.className = "pc-card vc-card";
  card.hidden = true;
  document.querySelector(".scene-switch")?.after(card);
  const seg = (k, items, cur) => `<span class="pc-seg">${items.map(([v, n]) => `<button type="button" data-vc="${k}" data-v="${v}" aria-pressed="${cur === v}">${n}</button>`).join("")}</span>`;
  const fanKw = () => 5.5 * Math.pow(V.hz / 50, 3);
  function render() {
    const vav = V.mode === "vav", e = V.T - V.set, st = Math.abs(e) < 0.3 ? "稳定" : e > 0 ? "偏热" : "偏冷";
    card.innerHTML = `
      <header><h3>变风量 / 定风量</h3><span class="fq">FQ22 采集 · FQ11 调节</span></header>
      <div class="vc-plays"><button type="button" class="fplay" data-vc="play" data-v="vav" aria-pressed="${V.demo?.kind === "vav"}">${V.demo?.kind === "vav" ? "■ 停止" : "▶ 播放 变风量"}</button><button type="button" class="fplay" data-vc="play" data-v="cav" aria-pressed="${V.demo?.kind === "cav"}">${V.demo?.kind === "cav" ? "■ 停止" : "▶ 播放 定风量"}</button></div>
      <div class="pc-row">${seg("mode", [["vav", "变风量 VAV"], ["cav", "定风量 CAV"]], V.mode)}</div>
      <div class="pc-row">${seg("room", [["pos", "正压房间"], ["neg", "负压房间"]], S.room)}</div>
      <div class="pc-dp" data-s="${st === "稳定" ? "ok" : e > 0 ? "hi" : "lo"}"><small>室内温度（目标）</small><b>${V.T.toFixed(1)} ℃</b><span>设定 ${V.set} ℃ · ${st}</span></div>
      <div class="fr"><b>组空风机</b><span>${vav ? "调节中" : "固定"}</span><em>${V.hz.toFixed(1)} Hz</em><em data-adj="${vav}">${Math.round((QMAX * V.hz) / 50).toLocaleString()} m³/h</em></div>
      <div class="fr"><b>冷水电动阀</b><span>${vav ? "固定" : "调节中"}</span><em>${Math.round(V.valve * 100)}%</em><em data-adj="${!vav}">送风 ${V.Ts.toFixed(1)} ℃</em></div>
      <div class="fk"><div><small>风机功率</small><b>${fanKw().toFixed(2)} kW</b></div><div><small>房间负荷</small><b>${LOAD[V.load][0]} kW</b></div></div>
      <div class="pc-row"><span class="pc-l">房间人数</span>${seg("load", Object.entries(LOAD).map(([v, [, n]]) => [v, n]), V.load)}</div>
      <div class="pc-row"><span class="pc-l">温度设定</span><span class="pc-seg"><button type="button" data-vc="set" data-v="-1">−</button><button type="button" aria-pressed="true">${V.set} ℃</button><button type="button" data-vc="set" data-v="1">+</button></span></div>
      <p class="fnote">${vav ? "变风量（VAV）：送风温度固定约 16 ℃，FQ22 采集回风温度上传 FQ11，FQ11 按室温调组空风机变频器转速——热了加大风量，凉了减小风量。风机功率和转速三次方成正比，人少时很省电。" : "定风量（CAV）：风机固定 50 Hz，风量不变，正负压房间要的换气量始终够；FQ11 按室温调冷热源电动调节阀——热了开大、送风更冷，凉了关小、送风变暖。"}</p>`;
  }
  card.addEventListener("click", (e) => {
    const b = e.target.closest("[data-vc]");
    if (!b) return;
    const k = b.dataset.vc;
    if (k === "play") { const same = V.demo?.kind === b.dataset.v; if (V.demo) stopDemo(); if (!same) startDemo(b.dataset.v); render(); return; }
    if (V.demo) stopDemo();
    if (k === "mode") V.mode = b.dataset.v;
    if (k === "room" && S.room !== b.dataset.v) setRoom(b.dataset.v);
    if (k === "load") V.load = b.dataset.v;
    if (k === "set") V.set = THREE.MathUtils.clamp(V.set + Number(b.dataset.v), 20, 28);
    render();
  });

  // ---------- 播放动画 ----------
  const banner = document.createElement("div");
  banner.className = "demo-banner vc-banner";
  banner.hidden = true;
  document.body.append(banner);
  const raObj = () => X.world.getObjectByName("bluetooth-temperature-BT-RA-202");
  const VALVE = () => { const c = center(valve?.g) ?? new THREE.Vector3(-0.6, 5.8, -1); return [[c.x + 3, c.y + 1.6, c.z + 4.5], c.toArray()]; };
  const ahuO = () => [X.world.getObjectByName("detail-ahu")];
  const DEMOS = {
    vav: [
      { d: 6, text: "① 变风量 VAV：FQ22 采集室内回风温度上传 FQ11，目标室内温度 24 ℃；冷水阀固定，送风约 16 ℃，只调风量", go() { V.mode = "vav"; V.load = "mid"; view(...FQ()); flashOn(fq.obj, fq11); } },
      { d: 14, text: "② 一群人走进房间（6 → 12 人）→ 室温升高 → FQ11 让组空风机提速，风量加大，把室温拉回 24 ℃", shots: [[0, ROOM], [6, AHU]], go() { V.load = "high"; flashOn(doorObj); }, flash: [[6, ahuO]] },
      { d: 14, text: "③ 人陆续离开（12 → 2 人）→ 室温下降 → 风机降速、风量减小，风机功率按转速三次方下降，很省电", shots: [[0, ROOM], [6, AHU]], go() { V.load = "low"; flashOn(doorObj); }, flash: [[6, ahuO]] },
      { d: 5, text: "④ 变风量：送风温度不变，风量跟着人数走，部分负荷时最省电", go() { V.load = "mid"; view(...ALL); flashOn(); } },
    ],
    cav: [
      { d: 6, text: "① 定风量 CAV：风机固定 50 Hz，风量不变，正负压房间的换气量始终够；FQ22 采集室温上传 FQ11，FQ11 调冷热源电动调节阀", go() { V.mode = "cav"; V.load = "mid"; view(...FQ()); flashOn(fq.obj, fq11); } },
      { d: 14, text: "② 一群人走进房间（6 → 12 人）→ 室温升高 → FQ11 把电动阀开大，送风更冷", shots: [[0, ROOM], [6, VALVE]], go() { V.load = "high"; flashOn(doorObj); }, flash: [[6, () => [valve?.g]]] },
      { d: 14, text: "③ 人陆续离开（12 → 2 人）→ 室温下降 → 电动阀关小，送风变暖，风量保持不变", shots: [[0, ROOM], [6, VALVE]], go() { V.load = "low"; flashOn(doorObj); }, flash: [[6, () => [valve?.g]]] },
      { d: 5, text: "④ 定风量：风量恒定、正负压换气稳定，改变送风温度来跟上人数变化", go() { V.load = "mid"; view(...ALL); flashOn(); } },
    ],
  };
  let DEMO = DEMOS.vav;
  function startDemo(kind) { DEMO = DEMOS[kind]; V.demo = { kind, i: -1, t: 0 }; nextDemo(); }
  function nextDemo() { const d = V.demo; d.i++; d.t = 0; if (d.i >= DEMO.length) return stopDemo(); flashOn(); DEMO[d.i].go(); render(); }
  function stopDemo() { V.demo = null; flashOn(); banner.hidden = true; render(); }

  // ---------- 每帧 ----------
  let last = performance.now(), acc = 0, sig = "", ft = 0;
  function run(w, on, dt, speed) {
    w.tube.visible = on;
    w.t = (w.t + dt * speed) % 1;
    w.dots.forEach((d, i) => { d.visible = on; if (on) d.position.copy(w.path.getPointAt((w.t + i / w.dots.length) % 1)); });
  }
  X.onFrame(() => {
    const now = performance.now(), dt = Math.min(0.6, (now - last) / 1000);
    last = now;
    const show = V.on && X.world.visible;
    card3d.hidden = !show;
    banner.hidden = !show || !V.demo;
    for (const o of [tRoom, tAhu, tValve, tPeople]) o.visible = show;
    people.hideAll(show);
    if (!show) people.set(0);
    if (fq11) fq11.visible = show;
    if (!show) { S.supplyQ = null; X.state.airTint = null; if (wFan) { run(wFan, false, 0, 0); run(wValve, false, 0, 0); } return; }
    ft += dt;
    people.set(HEAD[V.load]);
    const n = people.count(), walking = n !== HEAD[V.load];
    tPeople.element.dataset.s = V.load;
    tPeople.element.innerHTML = `房间人数 <b>${n} 人</b>${walking ? (n < HEAD[V.load] ? " · 有人进来" : " · 有人离开") : ""} · 负荷 ${LOAD[V.load][0]} kW`;
    // FQ11 PI 调节（演示时间压缩：负荷一变，几秒内就能看到室温偏离、FQ11 响应、室温回到目标）
    const e = V.T - V.set;
    if (V.mode === "vav") {
      V.valve += (0.6 - V.valve) * Math.min(1, dt * 2);
      V.iHz = THREE.MathUtils.clamp(V.iHz + 7 * e * dt, 10, 50);
      V.hz += (THREE.MathUtils.clamp(V.iHz + 14 * e, 10, 50) - V.hz) * Math.min(1, dt * 2.5); // 变频器有加减速时间
    } else {
      V.hz += (50 - V.hz) * Math.min(1, dt * 2);
      V.iV = THREE.MathUtils.clamp(V.iV + 0.09 * e * dt, 0.05, 1);
      V.valve += (THREE.MathUtils.clamp(V.iV + 0.22 * e, 0.05, 1) - V.valve) * Math.min(1, dt * 2); // 阀门执行器行程
    }
    const tw = 7; // 冷水供水温度
    const TsGoal = V.T - V.valve * (V.T - tw) * 0.75 * Math.min(1, 1.15 / Math.max(0.35, V.hz / 50));
    V.Ts += (Math.max(tw + 2, TsGoal) - V.Ts) * Math.min(1, dt * 1.5);
    const Q = (QMAX * V.hz) / 50, cool = (1.2 * Q) / 3600 * (V.T - V.Ts);
    V.T += ((LOAD[V.load][0] - cool) / 5) * dt; // 演示用小热容：负荷差 1 kW → 每秒约 0.2 ℃
    // 送风量 / 颜色联动粒子：风量大跑得快，送风越冷越蓝
    S.supplyQ = Q;
    const k = THREE.MathUtils.clamp((V.Ts - 10) / 12, 0, 1);
    X.state.airTint = { supply: new THREE.Color("#1f6fe0").lerp(new THREE.Color("#9fc4ec"), k) };
    X.state.airBoost = { ...(X.state.airBoost ?? {}), supply: Math.max(0.3, Math.pow(Q / 4000, 2.5) * 2) };
    // 组空、水阀标签 + 原来两块读数换成这里的值
    const ahu = X.world.getObjectByName("detail-ahu");
    const ca = center(ahu), cv = center(valve?.g);
    if (!wFan && ca && cv) { wFan = wire(ca.clone().add(new THREE.Vector3(1.4, 0.6, 0.6)), "#ff8a1f"); wValve = wire(cv.clone(), "#ff8a1f"); }
    if (wFan) { run(wFan, V.mode === "vav", dt, Math.abs(e) > 0.3 ? 1.1 : 0.4); run(wValve, V.mode === "cav", dt, Math.abs(e) > 0.3 ? 1.1 : 0.4); }
    if (ca) { tAhu.position.copy(ca).add(new THREE.Vector3(0, 1.6, 0)); tAhu.element.dataset.s = V.mode === "vav" ? "adj" : "fix"; tAhu.element.innerHTML = `组空风机 <b>${V.hz.toFixed(1)} Hz</b> ${Math.round(Q).toLocaleString()} m³/h${V.mode === "vav" ? " · FQ11 调速" : " · 固定"}`; }
    if (cv) { tValve.position.copy(cv).add(new THREE.Vector3(0, 0.55, 0)); tValve.element.dataset.s = V.mode === "cav" ? "adj" : "fix"; tValve.element.innerHTML = `电动调节阀 <b>${Math.round(V.valve * 100)}%</b> 送风 ${V.Ts.toFixed(1)} ℃${V.mode === "cav" ? " · FQ11 调阀" : " · 固定"}`; }
    if (valve?.pointer) valve.pointer.rotation.y = (1 - V.valve) * Math.PI / 2;
    const ra = raObj(), cr = center(ra);
    if (cr) { tRoom.position.copy(cr).add(new THREE.Vector3(0, -0.9, 0.4)); tRoom.element.dataset.s = Math.abs(e) < 0.3 ? "ok" : e > 0 ? "hi" : "lo"; tRoom.element.innerHTML = `室内温度 <b>${V.T.toFixed(1)} ℃</b> 目标 ${V.set} ℃`; }
    document.querySelectorAll('[data-screen="ahuValve"]').forEach((el) => (el.textContent = `${Math.round(V.valve * 100)}%`));
    document.querySelectorAll('[data-screen="ahu"]').forEach((el) => (el.textContent = `${V.hz.toFixed(1)} Hz`));
    // 左侧室温仪表
    const col = Math.abs(e) < 0.3 ? "#0151A4" : e > 0 ? "#d98a00" : "#2a78d6";
    card3d.style.color = col;
    card3d.innerHTML = `<small>室内温度 · FQ22 采集</small><b>${V.T.toFixed(1)} ℃</b><span>目标 ${V.set} ℃ · ${V.mode === "vav" ? `风机 ${V.hz.toFixed(0)} Hz` : `阀门 ${Math.round(V.valve * 100)}%`}</span><i style="--p:${THREE.MathUtils.clamp((V.T - 20) / 8, 0, 1) * 100}%"></i>`;
    if (V.demo) {
      const d = DEMO[V.demo.i];
      for (const [at, v] of d.shots ?? []) if ((at > 0 && V.demo.t <= at && V.demo.t + dt > at) || (at === 0 && V.demo.t === 0)) view(...v());
      for (const [at, f] of d.flash ?? []) if (V.demo.t <= at && V.demo.t + dt > at) flashOn(...f());
      V.demo.t += dt;
      banner.innerHTML = `<span>${V.demo.i + 1} / ${DEMO.length}</span>${d.text}`;
      if (V.demo.t > d.d) nextDemo();
    }
    if ((acc += dt) > 0.3) { acc = 0; const s = [V.mode, V.load, V.set, S.room, !!V.demo, V.T.toFixed(1), V.hz.toFixed(0), Math.round(V.valve * 100), V.Ts.toFixed(1)].join(); if (s !== sig) { sig = s; render(); } }
  });
  render();
  return {
    card,
    show(on) { V.on = on; card.hidden = !on; if (!on && V.demo) stopDemo(); },
    playing: () => !!V.demo,
  };
}
