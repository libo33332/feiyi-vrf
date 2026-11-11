// 风机控制柜（原 1F 电表柜搬到夹层组空旁边，加宽加厚到 1000×1100×450 mm）：
//   上排：4G 开关、电表；中排导轨：FQ31（万能通讯模块）、FQ24（电机控制器）、FQ22（IO 管理单元，场景 03 用）、FQ11（场景 03 装）；
//   下排：两台变频器——新风风机变频器、排风机变频器。
// 恒压差控制链：两只空气压差变送器 →（485）→ FQ31 算 ΔP、和目标压差比 →（HBS 指令）→ FQ24 → 变频器 → 风机频率。
// 画面上：读数线跑青色脉冲，指令线跑橙色脉冲；正在讲的那一段跑得快、柜子发光，柜顶浮标写这一步在做什么。
import * as THREE from "three";

export function installFq22(X, { cab, S, status, label, outPos, inPos }) {
  if (!cab) { console.warn("风机控制柜：没找到电表柜，跳过"); return { pos: null }; }
  const DECK = 4.9, LIFT = 0.3;
  cab.g.position.set(3.4, DECK + LIFT, -0.45);
  cab.g.rotation.set(0, 0, 0);
  cab.g.updateMatrixWorld(true);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(cab.w * 0.9, LIFT, cab.d * 0.8), new THREE.MeshStandardMaterial({ color: "#9ea3a8", metalness: 0.4, roughness: 0.5 }));
  stand.position.set(3.4, DECK + LIFT / 2, -0.45);
  X.scene.add(stand);

  // ---------- 柜内产品（坐标是安装板局部：x 居中，y 从柜底算） ----------
  const at = { FQ31: [-0.36, 0.54], FQ24: [-0.19, 0.54], FQ22: [0.02, 0.54], vfdO: [0.13, 0.15], vfdE: [0.33, 0.15] };
  function put(id, [x, y], scale) {
    try { const o = X.product(id, scale); o.position.set(x, y, 0.012); cab.inside.add(o); return o; }
    catch (e) { console.warn(`${id} 造型加载失败`, e); return null; }
  }
  const fq31 = put("FQ31", at.FQ31, 1.2), fq24 = put("FQ24", at.FQ24, 1.2), fqObj = put("FQ22", at.FQ22, 1.2);
  const vfdO = put("变频器", at.vfdO, 1.3), vfdE = put("变频器", at.vfdE, 1.3);
  X.toggle?.(cab, true); // 柜门打开，看得到里面
  // 安装 / 接线进度（0～1）：平时都是 1；正负压动画里从 0 播起——模块从柜门外飞进导轨卡好，线从传感器那头一点点铺到模块
  S.inst = { fq31: 1, fq24: 1, wOut: 1, wIn: 1, wCmd: 1, wV: 1 };
  const home = new Map([[fq31, fq31?.position.clone()], [fq24, fq24?.position.clone()]]);
  const ease = (k) => 1 - Math.pow(1 - THREE.MathUtils.clamp(k, 0, 1), 3);
  function mount(o, k) {
    if (!o) return;
    o.visible = k > 0;
    const e = ease(k), h = home.get(o);
    o.position.set(h.x, h.y + 0.22 * (1 - e), h.z + 0.6 * (1 - e)); // 从柜门前上方推进去
    o.rotation.y = 0.6 * (1 - e);
  }
  cab.g.updateMatrixWorld(true);
  const L = (x, y, z = 0.03) => cab.inside.localToWorld(new THREE.Vector3(x, y, z)).toArray();
  const P = cab.g.localToWorld(new THREE.Vector3(0, cab.h / 2, cab.d / 2));
  const fqTag = label("", [P.x, P.y + cab.h / 2 + 0.55, P.z], "pc-fq");
  const vfdTag = { O: label("", L(0.23, 0.5, 0.26), "pc-vfd"), E: label("", L(0.23, 0.43, 0.26), "pc-vfd") }; // 两块上下叠放，不互相挡
  const glow = new THREE.Mesh(new THREE.BoxGeometry(cab.w + 0.12, cab.h + 0.12, cab.d + 0.1), new THREE.MeshBasicMaterial({ color: "#2a78d6", transparent: true, opacity: 0, depthWrite: false }));
  glow.position.copy(cab.g.localToWorld(new THREE.Vector3(0, cab.h / 2, 0)));
  X.scene.add(glow);

  // ---------- 信号线 + 脉冲 ----------
  const center = (name) => { const o = X.world.getObjectByName(name); return o ? new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()) : null; };
  const lineM = new THREE.MeshBasicMaterial({ color: "#2b3036" });
  function wire(pts, color, r = 0.018) {
    const v = pts.map((p) => new THREE.Vector3(...p)).filter((p, i, a) => !i || p.distanceTo(a[i - 1]) > 1e-4);
    const path = new THREE.CurvePath();
    for (let i = 1; i < v.length; i++) path.add(new THREE.LineCurve3(v[i - 1], v[i]));
    const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 160, r, 6), lineM);
    X.scene.add(tube);
    const dots = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(r < 0.01 ? r * 1.7 : r * 2.6, 12, 8), new THREE.MeshBasicMaterial({ color })); X.scene.add(m); return m; });
    return { tube, dots, path, t: 0, n: tube.geometry.index.count };
  }
  const H = cab.h, top = cab.g.localToWorld(new THREE.Vector3(0, H, 0)).y + 0.35;
  // 传感器读数 → FQ31：贴安装板背后、沿左侧线槽，室外传感器从柜顶进、室内传感器从柜底进
  const UP = [L(at.FQ31[0], 0.6), L(at.FQ31[0], 0.6, -0.02), L(-0.46, 0.6, -0.02), L(-0.46, H + 0.06, -0.02)];
  const DOWN = [L(at.FQ31[0], 0.6), L(at.FQ31[0], 0.6, -0.02), L(-0.46, 0.6, -0.02), L(-0.46, -0.06, -0.02)];
  const wires = {
    out: wire([outPos, [outPos[0], top + 0.2, outPos[2]], [UP[3][0], top + 0.2, outPos[2]], [UP[3][0], top + 0.2, UP[3][2]], ...UP.slice().reverse()], "#1fd1c1"),
    in: wire([inPos, [inPos[0], DECK + 0.05, inPos[2]], [DOWN[3][0], DECK + 0.05, inPos[2]], [DOWN[3][0], DECK + 0.05, DOWN[3][2]], ...DOWN.slice().reverse()], "#1fd1c1"),
    // FQ31 → FQ24（HBS 指令），FQ24 → 两台变频器（启停 + 频率给定）：都在柜内正面走
    cmd: wire([L(at.FQ31[0], 0.555), L(at.FQ31[0], 0.505), L(at.FQ24[0], 0.505), L(at.FQ24[0], 0.555)], "#ff8a1f", 0.008),
    vO: wire([L(at.FQ24[0] - 0.02, 0.545), L(at.FQ24[0] - 0.02, 0.47), L(at.vfdO[0], 0.47), L(at.vfdO[0], 0.41)], "#ff8a1f", 0.008),
    vE: wire([L(at.FQ24[0] + 0.02, 0.545), L(at.FQ24[0] + 0.02, 0.455), L(at.vfdE[0], 0.455), L(at.vfdE[0], 0.41)], "#ff8a1f", 0.008),
  };
  // 变频器 → 风机（电机电源线）：从变频器背后沿右侧线槽出柜顶
  const OUT = (x, dx) => [L(x, 0.3, 0.02), L(x, 0.3, -0.02), L(0.47 - dx, 0.3, -0.02), L(0.47 - dx, H + 0.06, -0.02)];
  let fanWires = null;
  function buildFanWires() {
    const ahu = center("detail-ahu"), ef = center("EF-101-inline-exhaust-fan");
    if (!ahu || !ef) return;
    const o = OUT(at.vfdO[0], 0.03), e = OUT(at.vfdE[0], 0);
    fanWires = {
      qo: wire([...o, [o[3][0], top, o[3][2]], [ahu.x + 1.2, top, o[3][2]], [ahu.x + 1.2, top, ahu.z + 0.75], [ahu.x + 1.2, ahu.y + 0.4, ahu.z + 0.75]], "#ff8a1f"), // 新风变频器 → 组空新风风机
      qe: wire([...e, [e[3][0], top + 0.1, e[3][2]], [ef.x, top + 0.1, e[3][2]], [ef.x, top + 0.1, ef.z], [ef.x, ef.y + 0.25, ef.z]], "#ff8a1f"), // 排风变频器 → 排风机
    };
  }

  // ---------- 每帧 ----------
  let ft = 0, last = performance.now();
  const sgn = (v) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}`;
  function reveal(w, k) { const c = Math.round(THREE.MathUtils.clamp(k, 0, 1) * w.n / 36) * 36; w.tube.geometry.setDrawRange(0, c); w.full = k >= 1; } // 36 = 一节管子的索引数
  function run(w, on, dt, speed) {
    on = on && w.full !== false;
    w.t = (w.t + dt * speed) % 1;
    w.dots.forEach((d, i) => { d.visible = on; if (on) d.position.copy(w.path.getPointAt((w.t + i / w.dots.length) % 1)); });
  }
  X.onFrame(() => {
    const now = performance.now(), dt = Math.min(0.2, (now - last) / 1000);
    last = now;
    const on = X.world.visible, pcOn = on && !document.body.classList.contains("scene-03"); // 场景 03 不显示恒压差这条链
    stand.visible = on;
    glow.visible = fqTag.visible = vfdTag.O.visible = vfdTag.E.visible = pcOn;
    for (const w of [...Object.values(wires), ...Object.values(fanWires ?? {})]) { w.tube.visible = pcOn; if (!pcOn) w.dots.forEach((d) => (d.visible = false)); }
    if (!pcOn) return;
    if (!fanWires) buildFanWires();
    const I = S.inst;
    mount(fq31, I.fq31); mount(fq24, I.fq24);
    reveal(wires.out, I.wOut); reveal(wires.in, I.wIn); reveal(wires.cmd, I.wCmd); reveal(wires.vO, I.wV); reveal(wires.vE, I.wV);
    fqTag.visible = I.fq31 >= 1;
    ft += dt;
    const pos = S.room === "pos", [, cls] = status(), off = cls !== "ok", hot = S.hot ?? ""; // hot：动画正在讲的那一段
    const sp = (k, base) => (hot.includes(k) ? 1.3 : off ? base * 2 : base);
    run(wires.out, !S.noAir || hot.includes("out"), dt, sp("out", 0.35));
    run(wires.in, !S.noAir || hot.includes("in"), dt, sp("in", 0.35));
    run(wires.cmd, !S.noAir || hot.includes("cmd"), dt, sp("cmd", 0.5));
    run(wires.vE, !S.noAir || hot.includes("vfd"), dt, pos ? sp("vfd", 0.5) : 0.3);
    run(wires.vO, !S.noAir || hot.includes("vfd"), dt, pos ? 0.3 : sp("vfd", 0.5));
    if (fanWires) {
      run(fanWires.qe, !S.noAir, dt, (S.hzE / 50) * (pos && off ? 1.6 : 0.6));
      run(fanWires.qo, !S.noAir, dt, (S.hzO / 50) * (!pos && off ? 1.6 : 0.6));
    }
    glow.material.opacity = off || hot ? 0.1 + 0.1 * Math.abs(Math.sin(ft * (off ? 6 : 3))) : 0.03;
    glow.material.color.set(off ? "#ff8a1f" : "#2a78d6");
    const target = pos ? "排风变频器" : "新风变频器", hz = pos ? S.hzE : S.hzO;
    const act = cls === "hi" ? "↑ 升频" : "↓ 降频";
    fqTag.element.dataset.s = off ? "act" : "ok";
    fqTag.element.innerHTML = I.wIn < 1 ? "<b>FQ31</b> 已装好 · 接线中…" : `<b>FQ31</b> ΔP <em>${sgn(S.dp)}</em> / 目标 <em>${sgn(S.set)} Pa</em>` + (I.wV < 1 ? (off ? ` · 偏差 ${sgn(S.dp - S.set)} Pa，等 FQ24` : "") : ` → <b>FQ24</b> → ${target} ${off && S.ctrl !== false ? act : "保持"} <em>${hz.toFixed(1)} Hz</em>`);
    for (const [k, name, h, adj] of [["O", "新风风机变频器", S.hzO, !pos], ["E", "排风机变频器", S.hzE, pos]]) {
      const el = vfdTag[k].element;
      el.dataset.s = adj ? (off ? "act" : "adj") : "fix";
      el.innerHTML = `${name} <b>${h.toFixed(1)} Hz</b>${adj ? (off ? ` ${act}` : " 调节") : " 固定"}`;
    }
  });
  return { pos: P.toArray(), obj: fqObj, cab, fq31, fq24, vfdO, vfdE, L };
}
