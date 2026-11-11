// 恒压差动画的视觉表现：房间压力着色、门开时漏风粒子、调节中的风机发光 + 「↑ 升频 / ↓ 降频」浮标、左侧 ΔP 仪表。
// 由 pressure-control.js 调用，读它的状态 S（room / set / leak / qo / qe / dp）。
import * as THREE from "three";

export function installPressureFx(X, { S, status, label, inPos }) {
  const bb = new THREE.Box3().setFromObject(X.world.getObjectByName("coordinated-building"));
  // 房间压力着色：正压淡蓝、负压淡紫，偏离设定时一闪一闪（偏高橙、偏低红）
  const tintM = new THREE.MeshBasicMaterial({ color: "#2a78d6", transparent: true, opacity: 0.05, depthWrite: false });
  const tint = new THREE.Mesh(new THREE.BoxGeometry(bb.max.x - bb.min.x - 0.3, 2.9, bb.max.z - bb.min.z - 0.3), tintM);
  tint.position.set((bb.min.x + bb.max.x) / 2, 1.5, (bb.min.z + bb.max.z) / 2);
  X.scene.add(tint);
  const tintEdge = new THREE.LineSegments(new THREE.EdgesGeometry(tint.geometry), new THREE.LineBasicMaterial({ color: "#2a78d6", transparent: true, opacity: 0.5 }));
  tint.add(tintEdge);
  const roomTag = label("", [bb.min.x + 1.6, 3.2, bb.max.z - 0.3], "pc-room");

  // 门：前墙一扇门，开门时转开，门口有漏风粒子（正压往外冒、负压往里灌）
  const DX = inPos[0] - 1.6, DZ = bb.max.z;
  const door = new THREE.Group();
  door.position.set(DX - 0.5, 0, DZ);
  door.name = "pc-door";
  X.scene.add(door);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.1, 0.05), new THREE.MeshStandardMaterial({ color: "#c8d6e2", roughness: 0.3, transparent: true, opacity: 0.85 }));
  leaf.position.set(0.5, 1.05, 0);
  door.add(leaf);
  const frameM = new THREE.MeshStandardMaterial({ color: "#7a8a99" });
  const frame = new THREE.Group();
  frame.position.copy(door.position);
  X.scene.add(frame);
  for (const [w, h, x, y] of [[0.06, 2.2, -0.03, 1.1], [0.06, 2.2, 1.03, 1.1], [1.12, 0.06, 0.5, 2.18]]) {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), frameM);
    f.position.set(x, y, 0);
    frame.add(f);
  }
  const doorTag = label("门", [DX, 2.55, DZ + 0.2], "pc-door");
  const NL = 300, lp = new Float32Array(NL * 3), leakP = [];
  for (let i = 0; i < NL; i++) leakP.push({ t: Math.random(), y: 0.2 + Math.random() * 1.8, x: (Math.random() - 0.5) * 0.9, sp: 0.6 + Math.random() * 0.8 });
  const leakGeo = new THREE.BufferGeometry();
  leakGeo.setAttribute("position", new THREE.BufferAttribute(lp, 3));
  const leakPts = new THREE.Points(leakGeo, new THREE.PointsMaterial({ color: "#2a78d6", size: 0.12, transparent: true, opacity: 0, depthWrite: false }));
  leakPts.frustumCulled = false;
  X.scene.add(leakPts);

  // 风机高亮：发光球 + 浮标
  const halo = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); X.scene.add(m); return m; };
  const FANS = [
    { key: "qo", name: "新风风机", find: () => X.world.getObjectByName("detail-ahu"), size: 2.6, lift: 1.6, base: "#16a885", h: halo(), tg: label("", [0, 0, 0], "pc-fan") },
    { key: "qe", name: "排风机 EF-101", find: () => X.world.getObjectByName("EF-101-inline-exhaust-fan"), size: 0.75, lift: 0.8, dx: -2.2, base: "#cf7356", h: halo(), tg: label("", [0, 0, 0], "pc-fan") },
  ];
  FANS.forEach((f) => { f.prev = S[f.key]; f.trend = 0; });

  // ΔP 仪表（画面左侧）
  const gauge = document.createElement("div");
  gauge.className = "pc-gauge";
  document.body.append(gauge);
  const G = (v) => Math.PI * (1 - (THREE.MathUtils.clamp(v, -30, 30) + 30) / 60);
  const gp = (a, r) => `${(60 + r * Math.cos(a)).toFixed(1)} ${(62 - r * Math.sin(a)).toFixed(1)}`;
  const sgn = (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}`;
  function drawGauge() {
    const [st, cls] = status(), col = cls === "ok" ? "#0151A4" : cls === "hi" ? "#d98a00" : "#d03b3b";
    const a = G(S.dp), as = G(S.set);
    gauge.dataset.s = cls;
    gauge.style.color = col;
    gauge.innerHTML = `<svg viewBox="0 0 120 74"><path d="M ${gp(Math.PI, 48)} A 48 48 0 0 1 ${gp(0, 48)}" stroke="#e6ebf2" stroke-width="9" fill="none" stroke-linecap="round"/>
      <path d="M ${gp(as + 0.12, 48)} A 48 48 0 0 1 ${gp(as - 0.12, 48)}" stroke="#1baf7a" stroke-width="9" fill="none"/>
      <line x1="60" y1="62" x2="${(60 + 40 * Math.cos(a)).toFixed(1)}" y2="${(62 - 40 * Math.sin(a)).toFixed(1)}" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/><circle cx="60" cy="62" r="5" fill="${col}"/>
      <text x="6" y="73" font-size="8" fill="#8a94a6">−30</text><text x="98" y="73" font-size="8" fill="#8a94a6">+30</text></svg>
      <b>${sgn(S.dp)} Pa</b><small>室内 − 室外 · 设定 ${S.set > 0 ? "+" : "−"}${Math.abs(S.set)} Pa</small><span>${st}</span>`;
  }

  let ft = 0, last = performance.now();
  const c = new THREE.Vector3();
  X.onFrame(() => {
    const now = performance.now(), dt = Math.min(0.2, (now - last) / 1000);
    last = now;
    const on = X.world.visible;
    for (const o of [tint, roomTag, door, frame, doorTag, leakPts, ...FANS.flatMap((f) => [f.h, f.tg])]) o.visible = on;
    if (gauge.hidden !== !on) { gauge.hidden = !on; dispatchEvent(new Event("resize")); } // 仪表出现 / 消失时重算画面中心
    if (!on) { X.state.airBoost = null; X.state.airSpeed = 1; return; }
    ft += dt;
    const pos = S.room === "pos", [, cls] = status(), off = cls !== "ok";
    X.state.airSpeed = 2.4; // 粒子整体跑快一些
    // 被调节的那股风更快、更亮：正压只调排风，负压只调新风补风
    // 风量变化要看得出来：被调节那股风的粒子速度 ∝ (风量 / 3200)^3，减小时明显变慢、加大时明显变快
    const qAdj = pos ? (S.qeA ?? S.qe) : (S.qoA ?? S.qo), k = Math.min(7, Math.max(0.25, 2.6 * Math.pow(qAdj / 3200, 3)));
    X.state.airBoost = S.demo || off ? (pos ? { exhaust: k, return: 0.4 + 0.6 * k, supply: 1, recirculated: 0.6 } : { outdoor: k, mixed: 0.5 + 0.5 * k, supply: 1.2, return: 0.8 }) : null;
    // 房间着色
    tintM.color.set(off ? (cls === "hi" ? "#d98a00" : "#d03b3b") : pos ? "#2a78d6" : "#8a63d2");
    tintEdge.material.color.copy(tintM.color);
    tintM.opacity = off ? 0.07 + 0.08 * Math.abs(Math.sin(ft * 4)) : 0.06;
    roomTag.element.innerHTML = `${pos ? "正压房间" : "负压房间"} <b>${sgn(S.dp)} Pa</b>`;
    roomTag.element.dataset.s = cls;
    // 门和漏风
    const open = S.leak === "door";
    door.rotation.y += ((open ? -1.25 : 0) - door.rotation.y) * Math.min(1, dt * 3);
    doorTag.element.textContent = open ? (pos ? "门开着 · 室内空气往外跑" : "门开着 · 室外空气往里灌") : S.leak === "tight" ? "门窗关严 · 不漏风" : "门";
    doorTag.element.dataset.s = S.leak;
    leakPts.material.opacity += ((open ? 0.9 : 0) - leakPts.material.opacity) * Math.min(1, dt * 3);
    leakPts.material.color.set(pos ? "#2a78d6" : "#16a885");
    if (leakPts.material.opacity > 0.02) {
      leakP.forEach((p, i) => {
        p.t = (p.t + dt * p.sp * 0.8) % 1;
        const k = pos ? p.t : 1 - p.t; // 正压往外（+z），负压往里（−z）
        lp[i * 3] = DX + p.x * (1 + k * 1.6);
        lp[i * 3 + 1] = p.y + Math.sin(p.t * 6 + i) * 0.08;
        lp[i * 3 + 2] = DZ - 1.4 + k * 3.4;
      });
      leakGeo.attributes.position.needsUpdate = true;
    }
    // 风机发光 + 加大 / 减小浮标
    for (const f of FANS) {
      const q = S[f.key];
      if (dt > 0) f.trend += ((q - f.prev) / dt - f.trend) * 0.15;
      f.prev = q;
      const obj = f.find();
      if (!obj) { f.h.visible = f.tg.visible = false; continue; }
      new THREE.Box3().setFromObject(obj).getCenter(c);
      const adjusting = f.key === "qe" ? pos : !pos, up = adjusting && f.trend > 15, down = adjusting && f.trend < -15;
      f.h.position.copy(c);
      f.h.scale.setScalar(f.size * (1 + 0.08 * Math.sin(ft * 5)));
      f.h.material.color.set(up ? "#1baf7a" : down ? "#e0372b" : f.base);
      f.h.material.opacity = adjusting ? (up || down ? 0.24 + 0.12 * Math.sin(ft * 8) : 0.1) : 0;
      f.tg.position.copy(c).add(new THREE.Vector3(f.dx ?? 0, f.lift, 0));
      const broken = f.key === "qe" && S.fault?.exFan;
      if (broken) { f.h.material.color.set("#e0372b"); f.h.material.opacity = 0.2 + 0.2 * Math.abs(Math.sin(ft * 6)); f.tg.element.dataset.s = "down"; f.tg.element.innerHTML = `${f.name} <b>✕ 故障停转</b> 实际 0 m³/h`; continue; }
      f.tg.element.dataset.s = up ? "up" : down ? "down" : adjusting ? "adj" : "fix";
      const hz = q / 100; // 恒压差：风量跟变频器频率走（50 Hz ≈ 5000 m³/h）
      f.tg.element.innerHTML = `${f.name} <b>${up ? "↑ 升频" : down ? "↓ 降频" : adjusting ? "调节中" : "固定"}</b> ${hz.toFixed(1)} Hz · ${Math.round(q).toLocaleString()} m³/h`;
    }
    drawGauge();
  });
}
