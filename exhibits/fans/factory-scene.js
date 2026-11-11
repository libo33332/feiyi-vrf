// 场景 02：工艺设备送排风联动，以锅炉房为例（独立于场景 01 的空调系统，参考图 15）。
// B1 锅炉房：左墙一台轴流风机进风（补燃烧用空气），右墙一台轴流风机排风，两台卧式燃气热水锅炉 + 容积式换热器 + 循环泵，墙上 FQ24 控制箱。
// 联动逻辑（FQ24 本地）：锅炉启动 → 进风机、排风机同时启动；锅炉全部关闭 → 风机延时 15 s 后关闭；
// 延时中锅炉重新启动则风机继续运行；排风机故障 → 锅炉立即联锁熄火、进风机停。
// 教学示意：排风 8000 m³/h、进风 7200 m³/h（排风略大于进风，车间微负压，废气不外逸）；时间按演示缩短。
import * as THREE from "three";
import { CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

const L = 20, D = 12, H = 6; // 厂房长、深、高（米）
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1, depthWrite: o.opacity === undefined, emissive: o.emissive ?? "#000", emissiveIntensity: o.ei ?? 1 });
function box(parent, [w, h, d], [x, y, z], m) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = !m.transparent;
  parent.add(b);
  return b;
}
function cyl(parent, r, h, [x, y, z], m, axis = "y", seg = 24) {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m);
  c.position.set(x, y, z);
  if (axis === "x") c.rotation.z = Math.PI / 2;
  if (axis === "z") c.rotation.x = Math.PI / 2;
  parent.add(c);
  return c;
}
function tag(parent, html, pos, cls = "tag tag-air") {
  const el = document.createElement("div");
  el.className = cls;
  el.innerHTML = html;
  const o = new CSS2DObject(el);
  o.position.set(...pos);
  parent.add(o);
  return o;
}
// 墙上的轴流风机：方形墙框 + 圆形风筒 + 叶轮 + 电机；inward 为朝向室内的方向（+1 / −1，沿 x）
function wallFan(parent, x, inward, color, y = 3.4, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const steel = mat("#b9c2c9", { metal: 0.5, rough: 0.4 });
  box(g, [0.12, 1.7, 1.7], [0, 0, 0], steel);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.06, 12, 48), mat("#5b6670", { metal: 0.4 }));
  ring.rotation.y = Math.PI / 2;
  ring.position.x = inward * 0.08;
  g.add(ring);
  cyl(g, 0.7, 0.5, [inward * 0.3, 0, 0], mat(color, { opacity: 0.25 }), "x", 40);
  const rotor = new THREE.Group();
  rotor.position.x = inward * 0.12;
  g.add(rotor);
  const bladeM = mat("#7e8a94", { metal: 0.5, rough: 0.35 });
  for (let k = 0; k < 6; k++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.56, 0.2), bladeM);
    const a = (k / 6) * Math.PI * 2;
    b.position.set(0, Math.cos(a) * 0.32, Math.sin(a) * 0.32);
    b.rotation.x = -a;
    b.rotation.y = 0.45;
    rotor.add(b);
  }
  cyl(rotor, 0.13, 0.12, [0, 0, 0], mat("#3a4148", { metal: 0.4 }), "x");
  cyl(g, 0.16, 0.38, [inward * 0.42, 0, 0], mat("#3d6f9e", { metal: 0.3 }), "x");
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), mat("#888", { emissive: "#000" }));
  led.position.set(inward * 0.08, 0.72, 0.72);
  g.add(led);
  // 室外侧防雨百叶
  for (let k = 0; k < 6; k++) { const s = box(g, [0.04, 0.08, 1.6], [-inward * 0.1, -0.6 + k * 0.24, 0], steel); s.rotation.z = inward * 0.5; }
  return { g, rotor, led, spin: 0 };
}

export function buildFactoryScene(exhibit) {
  const root = new THREE.Group();
  root.name = "factory-scene-02";
  root.visible = false;
  exhibit.scene.add(root);

  // ---------- 厂房（弱化）----------
  const wall = mat("#e6eaee", { opacity: 0.22 }), glass = mat("#cfe0ea", { opacity: 0.12 });
  box(root, [L + 0.4, 0.2, D + 0.4], [0, -0.1, 0], mat("#d8dce0"));
  box(root, [L, 0.02, D], [0, 0.01, 0], mat("#cfd6dc", { opacity: 0.6 }));
  box(root, [L, H, 0.15], [0, H / 2, -D / 2], wall);
  box(root, [L, H, 0.06], [0, H / 2, D / 2], glass);
  for (const sx of [-1, 1]) box(root, [0.15, H, D], [(sx * L) / 2, H / 2, 0], wall);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L, H, D)), new THREE.LineBasicMaterial({ color: "#9aa6b2", transparent: true, opacity: 0.6 }));
  edge.position.y = H / 2;
  root.add(edge);
  for (const x of [-L / 2, 0, L / 2]) for (const z of [-D / 2, D / 2]) box(root, [0.3, H, 0.3], [x, H / 2, z], mat("#d3d8dd", { opacity: 0.5 }));
  tag(root, "B1 · 锅炉房", [0, 0.3, D / 2 - 0.8], "tag tag-floor");

  // ---------- 风机：左墙进风、右墙排风 ----------
  // 风机位置（参考图 17）：进风机在左墙靠后、高位；排风机在右墙靠后、低位（换热器旁）
  const IN = { y: 4.4, z: -4.3 }, EX = { y: 4.4, z: 3.6 }; // 排风机按参考图 19 放到右墙靠前、高位
  const fanIn = wallFan(root, -L / 2, 1, "#16a885", IN.y, IN.z);
  const fanEx = wallFan(root, L / 2, -1, "#cf7356", EX.y, EX.z);
  const inTag = tag(fanIn.g, "进风机 SF-1 <b></b>", [0.4, 1.25, 0]);
  const exTag = tag(fanEx.g, "排风机 EF-1 <b></b>", [-0.4, 1.25, 0]);
  inTag.element.classList.add("tag-air-outdoor");
  exTag.element.classList.add("tag-air-exhaust");

  // ---------- 锅炉房设备：两台燃气热水锅炉（卧式）+ 容积式换热器 + 循环泵 + 热水管；锅炉各带烟道和状态灯 ----------
  const machines = [];
  const pipeM = (c) => mat(c, { rough: 0.45, metal: 0.2 });
  const run = (pts, r, m) => { const path = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i - 1]), new THREE.Vector3(...pts[i]))); const t = new THREE.Mesh(new THREE.TubeGeometry(path, pts.length * 8, r, 12), m); t.castShadow = true; root.add(t); return t; };
  for (const [k, x, name] of [[0, -4.6, "1# 燃气热水锅炉"], [1, 0.6, "2# 燃气热水锅炉"]]) {
    const g = new THREE.Group();
    g.position.set(x, 0, -2.6);
    root.add(g);
    box(g, [3.4, 0.25, 1.6], [0, 0.125, 0], mat("#d6d9dc"));
    for (const sx of [-1, 1]) box(g, [0.3, 0.5, 1.3], [sx * 1.1, 0.5, 0], mat("#cfa79a"));
    const shellM = mat("#f0d8d0", { rough: 0.45, metal: 0.15, emissive: "#ff2a1a", ei: 0 }); // 启动时闪红
    const shell = cyl(g, 0.85, 3.2, [0, 1.45, 0], shellM, "x", 40);
    shell.castShadow = true;
    for (const sx of [-1, 1]) cyl(g, 0.86, 0.06, [sx * 1.0, 1.45, 0], mat("#e2c4b8"), "x", 40);
    cyl(g, 0.86, 0.12, [-1.66, 1.45, 0], mat("#e9cfc6"), "x", 40);
    // 燃烧器（前端）+ 观火窗
    cyl(g, 0.32, 0.6, [-2.0, 1.45, 0], mat("#5b6670", { metal: 0.4 }), "x");
    const glowM = mat("#5a2a10", { emissive: "#ff6a1f", ei: 0 });
    const glow = cyl(g, 0.14, 0.04, [-2.31, 1.45, 0], glowM, "x");
    box(g, [0.5, 0.36, 0.12], [-1.2, 2.45, 0.45], mat("#2d3338")); // 控制面板
    box(g, [0.36, 0.16, 0.01], [-1.2, 2.5, 0.52], mat("#bfe8ff", { emissive: "#7fd0ff", ei: 0.5 }));
    // 烟道：从锅炉尾部上去，穿屋面
    cyl(g, 0.22, 0.8, [1.3, 2.6, 0], mat("#aeb5bb", { metal: 0.5, rough: 0.35 }));
    const flue = run([[x + 1.3, 3.0, -2.6], [x + 1.3, H + 0.8, -2.6]], 0.22, mat("#aeb5bb", { metal: 0.5, rough: 0.35 }));
    const lampM = mat("#888", { emissive: "#000" });
    cyl(g, 0.07, 0.2, [-1.55, 2.55, 0.6], lampM);
    const t = tag(g, `${name} <b></b>`, [0, 3.0, 0.9], "tag tag-air");
    machines.push({ g, glowM, lampM, shellM, t, name, want: false, on: false, flue, flash: 0, was: false });
  }
  // 容积式换热器（立式罐）+ 两台循环泵 + 供回水管
  const tank = cyl(root, 0.95, 3.2, [5.6, 1.85, -2.8], mat("#a9b0b6", { metal: 0.5, rough: 0.35 }), "y", 40);
  tank.castShadow = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.95, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat("#a9b0b6", { metal: 0.5, rough: 0.35 }));
  cap.position.set(5.6, 3.45, -2.8);
  root.add(cap);
  tag(root, "容积式换热器", [5.6, 4.7, -2.0], "tag tag-air");
  for (const px of [2.9, 3.9]) {
    box(root, [0.8, 0.12, 0.5], [px, 0.06, -0.6], mat("#2d3338"));
    cyl(root, 0.18, 0.55, [px, 0.35, -0.6], mat("#1f5fbf", { metal: 0.3 }), "x");
    box(root, [0.25, 0.3, 0.3], [px - 0.35, 0.3, -0.6], mat("#1f5fbf", { metal: 0.3 }));
  }
  const red = pipeM("#e2553c"), orange = pipeM("#f0a63a");
  run([[-4.6 + 0.4, 2.3, -2.6], [-4.6 + 0.4, 4.2, -2.6], [5.6, 4.2, -2.6], [5.6, 3.6, -2.6]], 0.08, red); // 锅炉供水 → 换热器
  run([[0.6 + 0.4, 2.3, -2.6], [0.6 + 0.4, 4.2, -2.6]], 0.08, red);
  run([[4.8, 0.9, -2.8], [3.9, 0.9, -2.8], [3.9, 0.35, -2.8], [3.9, 0.35, -0.6]], 0.07, orange); // 换热器回水 → 泵
  run([[2.9, 0.35, -0.6], [-4.6, 0.35, -0.6], [-4.6, 0.6, -0.6], [-4.6, 0.6, -1.9]], 0.07, orange); // 泵 → 锅炉回水
  run([[0.6, 0.35, -0.6], [0.6, 0.6, -0.6], [0.6, 0.6, -1.9]], 0.07, orange);
  // 燃气管（黄色）+ 燃气泄漏报警器
  run([[-L / 2 + 0.3, 4.8, -5.2], [3.0, 4.8, -5.2]], 0.04, pipeM("#e8c21c"));
  for (const x of [-6.6, -1.4]) run([[x, 4.8, -5.2], [x, 1.45, -5.2], [x, 1.45, -2.6]], 0.04, pipeM("#e8c21c"));
  box(root, [0.18, 0.22, 0.08], [-2.0, 4.6, -D / 2 + 0.12], mat("#f4f6f8"));
  tag(root, "可燃气体报警器", [-2.0, 5.0, -D / 2 + 0.3], "tag tag-air");

  // ---------- 气流粒子：左侧进风（绿）→ 车间 → 右侧排风（橙）；设备运行时冒废气（褐），排风开着就被抽向右边 ----------
  const NA = 1500, N = NA + 200; // 前 1500 个是气流，后 200 个是锅炉散热
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), P = [];
  const cIn = new THREE.Color("#16a885"), cEx = new THREE.Color("#cf7356"), cFume = new THREE.Color("#e2553c");
  for (let i = 0; i < N; i++) P.push({ x: 0, y: 0, z: 0, kind: i < NA ? "air" : "fume", life: Math.random(), src: i % 2 });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.14, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }));
  pts.frustumCulled = false;
  root.add(pts);
  const reset = (p) => {
    if (p.kind === "air") { p.x = AX0 + Math.random() * 0.6; const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()); p.oy = Math.sin(a) * r; p.oz = Math.cos(a) * r; p.sp = 0.75 + Math.random() * 0.5; }
    else { const m = machines[p.src]; p.x = m.g.position.x + (Math.random() - 0.5) * 2.8; p.y = 2.2 + Math.random() * 0.4; p.z = m.g.position.z + (Math.random() - 0.5) * 1.2; } // 锅炉表面散出的热量
    p.life = 0;
  };
  const AX0 = -L / 2 - 3.5, AX1 = L / 2 + 3.5; // 气流从左墙外 3.5 m 吸入，到右墙外 3.5 m 排出
  P.forEach((p) => { reset(p); if (p.kind === "air") p.x = AX0 + Math.random() * (AX1 - AX0); });
  let front = AX0; // 风机刚启动时，气流前锋从左往右推进，看得出空气逐渐充满锅炉房
  // 气流截面：墙外向风机收拢、室内散开（中间往下沉一点），出了排风机再散开
  const airAt = (p) => { const x = p.x, t = Math.min(1, Math.max(0, (x + L / 2) / L)); let ry, rz, yc = IN.y + (EX.y - IN.y) * t, zc = IN.z + (EX.z - IN.z) * t; if (x < -L / 2) ry = rz = 0.55 + 0.22 * (-L / 2 - x); else if (x > L / 2) ry = rz = 0.55 + 0.3 * (x - L / 2); else { const k = Math.sin(t * Math.PI); ry = 0.55 + 1.8 * k; rz = 0.55 + 4.2 * k; yc -= 0.6 * k; zc += 1.8 * k; } const y = yc + p.oy * ry, z = zc + p.oz * rz; return x > -L / 2 && x < L / 2 ? [Math.min(H - 0.3, Math.max(0.3, y)), Math.min(D / 2 - 0.3, Math.max(-D / 2 + 0.3, z))] : [y, z]; };

  // ---------- FQ24 控制箱（后墙）----------
  const cab = new THREE.Group();
  cab.position.set(-6.5, 1.0, -D / 2 + 0.12);
  root.add(cab);
  box(cab, [0.9, 1.1, 0.22], [0, 0.55, 0.11], mat("#dcdcd8", { metal: 0.2, rough: 0.5 }));
  box(cab, [0.8, 1.0, 0.02], [0, 0.55, 0.23], mat("#f4f6f8"));
  try { const fq = exhibit.product("FQ24", 3); fq.position.set(0, 0.45, 0.24); cab.add(fq); } catch {}
  tag(cab, "FQ24 电机控制器 · 联锁", [0, 1.35, 0.3], "tag tag-air");
  // 信号线：控制箱 → 两台风机、两台设备
  const cableM = new THREE.LineBasicMaterial({ color: "#2b2f33" });
  const line = (pts) => root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(...p))), cableM));
  line([[-6.5, 2.1, -D / 2 + 0.2], [-6.5, 5.6, -D / 2 + 0.2], [-L / 2 + 0.2, 5.6, -D / 2 + 0.2], [-L / 2 + 0.2, 5.6, IN.z], [-L / 2 + 0.2, IN.y + 0.9, IN.z]]);
  line([[-6.4, 2.1, -D / 2 + 0.2], [-6.4, 5.7, -D / 2 + 0.2], [L / 2 - 0.2, 5.7, -D / 2 + 0.2], [L / 2 - 0.2, 5.7, EX.z], [L / 2 - 0.2, EX.y + 0.9, EX.z]]);
  for (const m of machines) line([[-6.3, 2.1, -D / 2 + 0.2], [-6.3, 5.5, -D / 2 + 0.2], [m.g.position.x, 5.5, -D / 2 + 0.2], [m.g.position.x, 5.5, -2.4], [m.g.position.x, 3.5, -2.4]]);

  // ---------- 控制逻辑 ----------
  const S = { seq: "idle", t: 0, inHz: 0, exHz: 0, exFault: false, voc: 26, log: [] };
  const DELAY = 15; // 风机延时关闭秒数
  const SEQ = [["run", "锅炉启动 · 风机同步启动"], ["purge", "锅炉关闭 · 风机延时"], ["idle", "风机关闭"]];
  const log = (text, l = "info") => { const d = new Date(); S.log.unshift({ t: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`, text, l }); S.log.length = Math.min(S.log.length, 8); };
  function step(dt) {
    const want = machines.some((m) => m.want);
    S.t += dt;
    const go = (s, text, l) => { S.seq = s; S.t = 0; S.touched = true; if (text) log(text, l); };
    if (S.exFault && S.seq === "run") {
      machines.forEach((m) => (m.want = false));
      go("lock", "排风机故障：锅炉联锁熄火，进风机同步停止", "alarm");
    }
    // 锅炉一启动，进排风机同时跟着启动；锅炉全部关闭后，风机延时 DELAY 秒再关（带走余热和残留燃气）
    if ((S.seq === "idle" || S.seq === "purge") && want) go("run", S.seq === "purge" ? "锅炉重新启动，取消延时关闭，风机继续运行" : "锅炉启动 → 进风机、排风机同时启动", "ok");
    else if (S.seq === "run" && !want) go("purge", `锅炉全部关闭 → 风机延时 ${DELAY} s 后关闭`);
    else if (S.seq === "purge" && S.t > DELAY) go("idle", "延时结束，进风机、排风机关闭", "ok");
    const fansOn = ["run", "purge"].includes(S.seq) && (!S.demo || S.demoFans); // 播放动画时由动画步骤决定风机什么时候开
    S.exHz += Math.max(-12 * dt, Math.min(12 * dt, (fansOn && !S.exFault && (!S.demo || S.demoEx) ? 50 : 0) - S.exHz));
    S.inHz += Math.max(-12 * dt, Math.min(12 * dt, (fansOn && !S.exFault ? 45 : 0) - S.inHz));
    machines.forEach((m) => (m.on = S.seq === "run" && m.want));
    const nOn = machines.filter((m) => m.on).length;
    S.voc = Math.max(26, S.voc + (nOn * 0.9 - (0.02 + (S.exHz / 50) * 0.12) * (S.voc - 26)) * dt); // 锅炉散热升温，排风越大降得越快
  }

  // ---------- 右侧面板卡片 ----------
  const card = document.createElement("section");
  card.className = "factory-card";
  card.hidden = true;
  document.querySelector(".scene-switch")?.after(card);
  const btn = (act, text, on, cls = "") => `<button type="button" class="fbtn ${cls}" data-f="${act}" aria-pressed="${!!on}">${text}</button>`;
  function render() {
    const i = SEQ.findIndex(([k]) => k === S.seq);
    const fanRow = (name, hz, q, fault) => `<div class="fr" ${fault ? "data-alarm" : ""}><b>${name}</b><span>${fault ? "故障" : hz > 1 ? "运行" : "停机"}</span><em>${hz.toFixed(0)} Hz</em><em>${Math.round((q * hz) / 50).toLocaleString()} m³/h</em></div>`;
    card.innerHTML = `
      <header><h3>锅炉房送排风联动</h3><span class="fq">FQ24 本地联锁</span></header>
      <button type="button" class="fplay" data-f="play" aria-pressed="${demo.on}">${demo.on ? "■ 停止动画" : "▶ 播放动画"}</button>
      <ol class="fseq fseq3">${SEQ.map(([k, n], j) => `<li data-st="${S.seq === "lock" ? "lock" : !S.touched ? "todo" : j < i ? "done" : j === i ? "now" : "todo"}"><b>${j + 1}</b>${n}${k === "purge" && S.seq === "purge" ? `<em>${Math.ceil(DELAY - S.t)} s</em>` : ""}</li>`).join("")}</ol>
      ${fanRow("排风机 EF-1 · 右墙", S.exHz, 8000, S.exFault)}
      ${fanRow("进风机 SF-1 · 左墙", S.inHz, 7200, false)}
      <div class="fm">${machines.map((m, k) => `<div><b>${m.name}</b><span data-s="${S.seq === "lock" ? "lock" : m.on ? "on" : m.want ? "wait" : "off"}">${S.seq === "lock" ? "联锁熄火" : m.on ? "燃烧中" : m.want ? "等待送排风" : "停炉"}</span>${btn("m" + k, m.want ? "停止" : "启动", m.want)}</div>`).join("")}</div>
      <div class="fk"><div><small>锅炉房温度</small><b ${S.voc > 40 ? "data-alarm" : ""}>${S.voc.toFixed(1)} ℃</b></div><div><small>锅炉房压差</small><b>${S.exHz > 1 ? (-((Math.max(0, 8000 * S.exHz - 7200 * S.inHz) / 50 / 900) ** 2) - 1).toFixed(1) : "0.0"} Pa</b></div></div>
      <div class="fa">${btn("fault", S.exFault ? "排风机故障已排除" : "模拟排风机故障", S.exFault, "warn")}${btn("reset", "复位", false)}</div>
      <p class="fnote">锅炉一启动，左墙进风机、右墙排风机马上跟着启动，补充燃烧用空气、排走热气；锅炉全部关闭后，风机不立刻停，而是延时 ${DELAY} 秒，把余热和残留燃气带走再关；延时中锅炉重新启动，风机直接继续运行。排风机故障时锅炉联锁熄火。</p>
      <ol class="flog">${S.log.map((e) => `<li data-l="${e.l}"><time>${e.t}</time>${e.text}</li>`).join("") || "<li>点上面的「启动」看联动过程</li>"}</ol>`;
  }
  // ---------- 播放动画：锅炉启动（闪红）→ 镜头拉到全貌、标出风机已启动 → 风带走热量 → 锅炉关闭、风机延时关闭 ----------
  const banner = document.createElement("div");
  banner.className = "demo-banner";
  banner.hidden = true;
  document.body.append(banner);
  const mark = (parent, html, pos, cls) => { const t = tag(parent, html, pos, `tag demo-mark ${cls}`); t.visible = false; return t; };
  const marks = {
    boiler: mark(machines[0].g, "① 锅炉启动", [0, 3.7, 0.9], "dm-hot"),
    fanIn: mark(fanIn.g, "② 进风机已启动 · 补充新风", [0.6, 1.9, 0], "dm-in"),
    fanEx: mark(fanEx.g, "② 排风机已启动 · 排出热气", [-0.6, 1.9, 0], "dm-ex"),
    heat: mark(root, "③ 锅炉散出的热量被气流带走", [-1, 4.9, -1.8], "dm-hot"),
    out: mark(fanEx.g, "③ 热空气从这里排出室外", [1.6, -1.0, 0], "dm-ex"),
  };
  const showMarks = (...keys) => Object.entries(marks).forEach(([k, t]) => { const on = keys.includes(k); if (on && !t.visible) { t.element.style.animation = "none"; void t.element.offsetWidth; t.element.style.animation = ""; } t.visible = on; }); // 标签渲染器每帧按 visible 改 display
  const VIEW_ALL = [[3, 15, 35], [1.2, 2.2, 0]];
  const b0 = machines[0].g.position;
  const fanView = (f) => { const p = f.g.position; exhibit.setView([p.x + (p.x < 0 ? 5 : -5), p.y + 1.5, p.z + 6], [p.x, p.y, p.z]); };
  const DEMO = [
    { d: 4, text: "① 锅炉启动：1# 燃气热水锅炉点火", enter() { S.demoFans = S.demoAir = false; exhibit.setView([b0.x + 3, 4.5, b0.z + 7.5], [b0.x, 1.6, b0.z]); machines.forEach((m, k) => (m.want = k === 0)); showMarks("boiler"); } },
    { d: 3, text: "② 锅炉启动完毕 → 左墙进风机启动", enter() { S.demoFans = true; S.demoEx = false; S.pulse = { f: fanIn, t: 3 }; fanView(fanIn); showMarks("fanIn"); marks.fanIn.element.textContent = "② 进风机启动"; } },
    { d: 3, text: "② 右墙排风机启动", enter() { S.demoEx = true; S.pulse = { f: fanEx, t: 3 }; fanView(fanEx); showMarks("fanEx"); marks.fanEx.element.textContent = "② 排风机启动"; } },
    { d: 6, text: "③ 风开始流进来：室外新风从左墙吸入，穿过锅炉房，从右墙排出", enter() { S.demoAir = true; exhibit.setView(...VIEW_ALL); showMarks("fanIn", "fanEx"); marks.fanIn.element.textContent = "③ 室外新风吸入"; marks.fanEx.element.textContent = "③ 空气从这里排出"; } },
    { d: 8, text: "④ 风带走热量：锅炉散出的热气被气流推向右墙，由排风机排出", enter() { S.heatDemo = true; showMarks("heat", "out"); } },
    { d: 2, text: "⑤ 锅炉关闭", enter() { S.heatDemo = false; machines.forEach((m) => (m.want = false)); exhibit.setView([b0.x + 3, 4.5, b0.z + 7.5], [b0.x, 1.6, b0.z]); showMarks("boiler"); marks.boiler.element.textContent = "⑤ 锅炉关闭"; } },
    { d: DELAY + 3, text: () => (S.seq === "purge" ? `⑥ 风机延时关闭：继续吹 ${Math.ceil(DELAY - S.t)} s，带走余热和残留燃气` : "⑥ 延时结束，风机关闭"), enter() { exhibit.setView(...VIEW_ALL); showMarks("fanIn", "fanEx"); marks.fanIn.element.textContent = "⑥ 进风机延时关闭中"; marks.fanEx.element.textContent = "⑥ 排风机延时关闭中"; } },
  ];
  const demo = { on: false, i: -1, t: 0 };
  function demoStart() {
    S.exFault = false; S.seq = "idle"; S.t = 0; S.inHz = S.exHz = 0; machines.forEach((m) => (m.want = m.on = false));
    marks.boiler.element.textContent = "① 锅炉启动"; marks.fanIn.element.textContent = "② 进风机已启动 · 补充新风"; marks.fanEx.element.textContent = "② 排风机已启动 · 排出热气";
    Object.assign(demo, { on: true, i: -1, t: 0 });
    S.demo = true;
    log("开始播放动画");
    demoNext();
  }
  function demoNext() {
    demo.i++; demo.t = 0;
    if (demo.i >= DEMO.length) return demoStop(true);
    DEMO[demo.i].enter();
    render();
  }
  function demoStop(done) {
    demo.on = false; S.demo = false; S.demoFans = S.demoAir = S.demoEx = false; S.pulse = null; S.heatDemo = false; showMarks(); banner.hidden = true;
    if (done) log("动画播放完毕", "ok");
    render();
  }
  function demoTick(dt) {
    if (!demo.on) return;
    demo.t += dt;
    const s = DEMO[demo.i];
    banner.hidden = false;
    banner.innerHTML = `<span>${demo.i + 1} / ${DEMO.length}</span>${typeof s.text === "function" ? s.text() : s.text}`;
    if (demo.t > s.d) demoNext();
  }
  card.addEventListener("click", (e) => {
    const a = e.target.closest("[data-f]")?.dataset.f;
    if (!a) return;
    if (a === "play") { demo.on ? demoStop(false) : demoStart(); return; }
    if (demo.on) demoStop(false); // 手动操作就停止动画
    if (a[0] === "m") { if (S.seq === "lock") return log("排风机故障未处理，锅炉禁止点火", "warn"); const m = machines[+a[1]]; m.want = !m.want; log(`${m.name}${m.want ? "请求启动" : "停止"}`); }
    if (a === "fault") { S.exFault = !S.exFault; if (!S.exFault) log("排风机故障已排除", "ok"); }
    if (a === "reset") { S.exFault = false; machines.forEach((m) => (m.want = false)); S.seq = "idle"; S.t = 0; log("复位，系统待机"); }
    render();
  });

  // ---------- 每帧 ----------
  const camPos = new THREE.Vector3(), tmp = new THREE.Vector3(), pc = new THREE.Color();
  let acc = 0, sig = "";
  let last = performance.now();
  exhibit.onFrame(() => {
    const now = performance.now(), dt = Math.min(0.6, (now - last) / 1000); // 用真实时间：演示播放器暂停时框架传进来的 dt 是 0
    last = now;
    if (!root.visible) return;
    step(dt);
    demoTick(dt);
    if (S.pulse && (S.pulse.t -= dt) <= 0) S.pulse = null;
    for (const f of [fanIn, fanEx]) f.g.scale.setScalar(S.pulse?.f === f ? 1 + 0.12 * Math.abs(Math.sin(S.pulse.t * 3.2)) : 1);
    for (const [f, hz, fault] of [[fanIn, S.inHz, false], [fanEx, S.exHz, S.exFault]]) {
      f.spin += (hz * 0.5 - f.spin) * Math.min(1, dt * 2);
      f.rotor.rotation.x += f.spin * dt;
      const c = fault ? "#e0372b" : hz > 1 ? "#22c06b" : "#888";
      f.led.material.color.set(c); f.led.material.emissive.set(hz > 1 || fault ? c : "#000");
    }
    inTag.element.querySelector("b").textContent = `${S.inHz.toFixed(0)} Hz · 进风${S.seq === "purge" ? ` · 延时 ${Math.ceil(DELAY - S.t)} s` : ""}`;
    exTag.element.querySelector("b").textContent = S.exFault ? "故障" : `${S.exHz.toFixed(0)} Hz · 排风${S.seq === "purge" ? ` · 延时 ${Math.ceil(DELAY - S.t)} s` : ""}`;
    machines.forEach((m) => {
      if (m.on && !m.was) m.flash = 3.5; // 锅炉启动时闪红 3.5 s
      m.was = m.on;
      m.flash = Math.max(0, m.flash - dt);
      m.shellM.emissiveIntensity = m.flash > 0 ? 1.1 * (0.5 + 0.5 * Math.sin(m.flash * 9)) : 0;
      m.glowM.emissiveIntensity += ((m.on ? 1.3 : 0) - m.glowM.emissiveIntensity) * Math.min(1, dt * 3);
      const c = S.seq === "lock" ? "#e0372b" : m.on ? "#22c06b" : m.want ? "#f2b33d" : "#888";
      m.lampM.color.set(c); m.lampM.emissive.set(c === "#888" ? "#000" : c);
      m.t.element.querySelector("b").textContent = S.seq === "lock" ? "联锁熄火" : m.on ? "燃烧中" : m.want ? "等待送排风" : "停炉";
    });
    // 粒子
    const vIn = S.inHz / 50, vEx = S.exHz / 50, v = (vIn + vEx) / 2;
    front = v < 0.02 || (S.demo && !S.demoAir) ? AX0 : Math.min(AX1 + 1, front + dt * (2 + 5 * v) * 0.8);
    P.forEach((p, i) => {
      if (p.kind === "air") {
        if (v < 0.02) { pos[i * 3 + 1] = -99; return; }
        const inRoom = p.x > -L / 2 && p.x < L / 2, k = inRoom ? Math.sin(((p.x + L / 2) / L) * Math.PI) : 0;
        p.x += dt * (2 + 5 * v) * p.sp * (1 - 0.45 * k); // 室内截面大，流速慢一些
        if (p.x > AX1) reset(p);
        if (p.x > front) { pos[i * 3 + 1] = -99; return; }
        const [y, z] = airAt(p);
        pos[i * 3] = p.x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
        pc.copy(cIn).lerp(cEx, Math.min(1, Math.max(0, (p.x + L / 2) / L)));
        col[i * 3] = pc.r; col[i * 3 + 1] = pc.g; col[i * 3 + 2] = pc.b;
        return;
      } else {
        const m = machines[p.src];
        if (!m.on && p.life === 0) { pos[i * 3 + 1] = -99; return; }
        p.life += dt;
        p.y += dt * 0.6;
        p.x += dt * vEx * 3.2 * Math.min(1, p.life);
        p.z += (EX.z - p.z) * dt * 0.25 * vEx; // 热气被气流推向右墙排风机
        if (p.y > EX.y + 0.6) p.y = EX.y + 0.6;
        if (p.life > 6 || p.x > L / 2 + 1.2 || p.y > H - 0.3) { reset(p); if (!m.on) { p.life = 0; pos[i * 3 + 1] = -99; return; } }
        pc.copy(cFume);
      }
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      col[i * 3] = pc.r; col[i * 3 + 1] = pc.g; col[i * 3 + 2] = pc.b;
    });
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    pts.material.size += ((S.heatDemo ? 0.2 : 0.14) - pts.material.size) * Math.min(1, dt * 3);
    // 标签和镜头联动：离得近才显示
    exhibit.camera.getWorldPosition(camPos);
    root.traverse((o) => { if (o.isCSS2DObject) o.element.style.opacity = o.element.classList.contains("demo-mark") || o.getWorldPosition(tmp).distanceTo(camPos) < 26 ? 1 : 0; });
    if ((acc += dt) > 0.25) {
      acc = 0;
      const s = S.seq + S.exFault + machines.map((m) => m.want + "" + m.on).join() + S.log.length + (S.log[0]?.t ?? "") + Math.round(S.inHz / 5) + Math.round(S.exHz / 5) + (S.seq === "purge" ? Math.ceil(DELAY - S.t) : "") + Math.round(S.voc);
      if (s !== sig) { sig = s; render(); }
    }
  });
  render();
  return {
    root, card,
    show(on) {
      root.visible = on;
      card.hidden = !on;
      root.traverse((o) => { if (o.isCSS2DObject && !o.element.classList.contains("demo-mark")) o.element.style.display = on ? "" : "none"; });
      if (!on && demo.on) demoStop(false);
      if (on) exhibit.setView([3, 15, 35], [1.2, 2.2, 0]);
    },
  };
}
