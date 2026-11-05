// 外夹式热量表安装特写（11-04 用户：探头在大场景里不好表达，单独拿一根管子当个例演示）。
// 画在左边的特写窗口里（主画布按窗口的位置再画一遍这个小场景，和 09 直膨机的画中画一样），不放进机房。
// 这根管子：一根冷冻水供水管 DN200（外径 219 mm，D ≈ 0.22 m），从上面竖着下来、经弯头转平，平着走过一段直管，再过一只电动阀；
//   整根包着保温棉（30 mm 橡塑）+ 铝皮保护壳，右头剖开一截，钢管、保温棉、铝皮三层看得清。
//   弯头直管起点 → 上游探头 2.0 m（≥ 10D），下游探头 → 阀门法兰 1.0 m（≥ 5D）：两只探头夹在这段直管中间、管子侧面（水平方向）。
// 安装：拆一小段铝皮 → 剥开保温棉 → 打磨除锈 → 按表头算的间距画线 → 涂耦合剂 → 塞入探头、卡带收紧 → 探头线引到表头。
// 这是 7 天的临时检测（11-05 用户）：检测期间开口一直敞着，拆下的铝皮、保温棉收好放在地上；检测结束先取下探头、擦掉耦合剂，再把保温棉、铝皮装回去，接缝贴铝箔胶带。
// D 是管道直径（DN200 ≈ 0.2 m）：「前 10D、后 5D」= 测点上游要有 10 倍管径（2 m）、下游要有 5 倍管径（1 m）长的直管。
// 坐标：这个小场景自己的（米），管子沿 x、水从左往右流，管中心 y = 0；探头装在 +z 那一侧（朝镜头）。
// 动画都用调用方给的 tw(几秒后, 用时, (u) => {})，所以「下一步」快进、重播都照常。
import * as THREE from "three";
import { insulation, cleanBand, pasteDab, INS_T, ORIG, OPEN, RESTORED } from "./insulation.js";
import { clampTransducer } from "./thermal-kit.js";
import { polyline, growWire } from "./parts.js";
import { valveModel } from "./waitanyuan-parts.js";

const R = 0.11, D = 0.219; // 管外半径（和机房里的总管一样）、外径
const RO = R + INS_T, RJ = RO + 0.0012; // 保温棉外半径、铝皮外半径
const XE = -2.45, RB = 0.3, X0 = XE + RB; // 竖管的 x、弯头半径、直管起点
const PX = [-0.125, 0.125]; // 上游、下游探头（间距 250 mm）
const XV = 1.3, VF = 0.15; // 阀门中心、阀门半长（到法兰外面）
const XJ = 1.62, XF = 1.72, XP = 1.86; // 剖开那头：铝皮到这里、保温棉到这里、钢管到这里
const OPEN_X = [-0.35, 0.35], OPEN_L = OPEN_X[1] - OPEN_X[0]; // 要拆开的那一段保温
const YTOP = 2.4, YD = RJ + 0.26; // 竖管顶、尺寸线高度
const e3 = (u) => 1 - (1 - Math.min(1, Math.max(0, u))) ** 3;
const FLOOR = -0.95; // 地面（管中心离地 0.95 m）

// 选位置、装探头两段的时间轴（小步骤名给说明条用）
export const CU_SEL = { dur: 13.0, sub: [[0, "管子三层：钢管 · 保温棉 · 铝皮"], [1.8, "D = 管道直径"], [2.8, "弯头、阀门会扰动水流"], [4.2, "✗ 紧挨弯头 / 阀门"], [6.0, "上游 ≥ 10D = 2 m"], [7.3, "下游 ≥ 5D = 1 m"], [8.5, "✓ 定测点"], [9.8, "探头装侧面"]] };
export const CU_INS = { dur: 13.0, sub: [[0, "到测点"], [1.0, "拆一小段铝皮"], [2.1, "剥开保温棉"], [3.2, "打磨除锈"], [4.8, "按间距画线"], [6.0, "涂耦合剂"], [7.0, "塞入探头 × 2"], [8.6, "引线到表头"], [9.8, "开口先不包回"], [11.4, "信号合格"]] };
export const CU_WAIT = { dur: 5.5, sub: [[0, "检测 7 天"], [2.6, "开口一直敞着"]] };
export const CU_REM = { dur: 9.8, sub: [[0, "检测结束"], [1.0, "取下探头"], [2.5, "擦掉耦合剂"], [3.8, "装回保温棉"], [5.0, "装回铝皮"], [6.2, "接缝贴铝箔胶带"], [7.2, "恢复原样"]] };

export function heatMeterCloseup({ host, tw, environment, envIntensity = 0.55, pipeColor = "#2f7fe0" }) {
  const later = (t, fn) => tw(t, 0.001, (u) => u >= 1 && fn());
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#e8ecef");
  scene.environment = environment;
  scene.environmentIntensity = envIntensity;
  scene.add(new THREE.HemisphereLight("#ffffff", "#c9d0d6", 1.05));
  const sun = new THREE.DirectionalLight("#ffffff", 1.5);
  sun.position.set(2, 4, 3);
  scene.add(sun);
  const cam = new THREE.PerspectiveCamera(30, 1.6, 0.02, 40);
  // 地面、后墙（机房的样子，让管子有个参照）
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshStandardMaterial({ color: "#d4d8db", roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, FLOOR, 0.5);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), new THREE.MeshStandardMaterial({ color: "#eef0f1", roughness: 0.95 }));
  wall.position.set(0, 1.2, -0.75);
  scene.add(floor, wall);

  // ---- 管子（蓝色钢管，全程）----
  const steel = new THREE.MeshStandardMaterial({ color: pipeColor, roughness: 0.4, metalness: 0.15 });
  const pipePath = polyline([[XE, YTOP, 0], [XE, 0, 0], [XP, 0, 0]], RB);
  const pipeMesh = new THREE.Mesh(new THREE.TubeGeometry(pipePath, 220, R, 32, false), steel);
  scene.add(pipeMesh);
  // 剖开那头的端面：管壁一圈（钢）+ 里面的水
  const face = (x, r0, r1, m, dir = 1) => {
    const g = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48), m);
    g.rotation.y = (dir * Math.PI) / 2;
    g.position.x = x;
    scene.add(g);
    return g;
  };
  face(XP, R - 0.007, R, new THREE.MeshStandardMaterial({ color: "#8d959b", roughness: 0.4, metalness: 0.7, side: THREE.DoubleSide }));
  face(XP - 0.001, 0, R - 0.007, new THREE.MeshStandardMaterial({ color: "#1d4f8a", roughness: 0.15, metalness: 0.1, side: THREE.DoubleSide }));

  // ---- 固定的保温（不拆的部分）：铝皮外壳 + 两头端面露出保温棉 ----
  const jackM = new THREE.MeshStandardMaterial({ color: "#c3c9ce", roughness: 0.32, metalness: 0.8 });
  const foamM = new THREE.MeshStandardMaterial({ color: "#2c3034", roughness: 0.95, side: THREE.DoubleSide });
  const shell = (pts, r, m, bend = RB) => {
    const path = polyline(pts, bend);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(16, Math.ceil(path.getLength() / 0.02)), r, 40, false), m);
    scene.add(mesh);
    return mesh;
  };
  shell([[XE, YTOP - 0.06, 0], [XE, 0, 0], [OPEN_X[0], 0, 0]], RJ, jackM);
  shell([[OPEN_X[1], 0, 0], [XV - VF - 0.03, 0, 0]], RJ, jackM);
  shell([[XV + VF + 0.03, 0, 0], [XJ, 0, 0]], RJ, jackM);
  shell([[XJ - 0.01, 0, 0], [XF, 0, 0]], RO, foamM); // 剖开那截：只剩保温棉
  // 保温断开的地方露出保温棉的端面（深色一圈）
  for (const [x, dir] of [[OPEN_X[0], 1], [OPEN_X[1], -1], [XV - VF - 0.03, 1], [XV + VF + 0.03, -1], [XJ, 1], [XF, 1]]) face(x + dir * 0.0005, R, x === XF ? RO : RJ, foamM, dir);
  // 铝皮的搭接缝（一节节铝皮之间压一圈）
  const seamM = new THREE.MeshStandardMaterial({ color: "#aeb5ba", roughness: 0.3, metalness: 0.85 });
  for (const x of [-1.55, -0.85, 0.75]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(RJ + 0.001, 0.0035, 8, 48).rotateY(Math.PI / 2), seamM);
    ring.position.x = x;
    scene.add(ring);
  }
  {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(RJ + 0.001, 0.0035, 8, 48).rotateX(Math.PI / 2), seamM);
    ring.position.set(XE, 0.95, 0);
    scene.add(ring);
  }
  // 吊架：吊杆 + 管卡（卡在保温外面）
  const hangM = new THREE.MeshStandardMaterial({ color: "#7d868d", roughness: 0.45, metalness: 0.6 });
  for (const x of [-1.2, 0.95]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, YTOP - RJ), hangM);
    rod.position.set(x, (YTOP + RJ) / 2, 0);
    const clamp = new THREE.Mesh(new THREE.TorusGeometry(RJ + 0.007, 0.006, 8, 48).rotateY(Math.PI / 2), hangM);
    clamp.position.x = x;
    scene.add(rod, clamp);
  }
  // 电动阀（下游的扰动）
  const valve = valveModel(R, false);
  valve.position.set(XV, 0, 0);
  scene.add(valve);

  // ---- 要拆开的那一段保温 ----
  const sleeve = insulation(R, OPEN_L);
  scene.add(sleeve.g);

  // ---- 选位置用的标记 ----
  const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, depthTest: false, ...o });
  const RED = basic("#e5484d"), GRN = basic("#22a15a"), ORG = basic("#ff9f1a");
  const ringAt = (x, m, r = RJ + 0.014) => {
    const g = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 8, 56).rotateY(Math.PI / 2), m);
    g.position.x = x;
    g.renderOrder = 14;
    g.visible = false;
    scene.add(g);
    return g;
  };
  const bad = [ringAt(X0 + 0.22, RED), ringAt(XV - VF - 0.14, RED)];
  // 测点那段：一圈淡绿色的带子
  const zone = new THREE.Mesh(new THREE.CylinderGeometry(RJ + 0.012, RJ + 0.012, OPEN_X[1] - OPEN_X[0], 48, 1, true).rotateZ(Math.PI / 2), basic("#22a15a", { opacity: 0.32, side: THREE.DoubleSide }));
  zone.renderOrder = 13;
  zone.visible = false;
  scene.add(zone);
  // 尺寸线：两头竖线 + 中间一根，从左往右长出来
  const dims = [];
  const dimLine = (a, b, y = YD) => {
    const g = new THREE.Group();
    g.position.set(a, y, 0);
    const L = b - a;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 8).rotateZ(Math.PI / 2).translate(0.5, 0, 0), ORG);
    const t0 = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.12, 0.01), ORG), t1 = t0.clone();
    t0.position.y = t1.position.y = -0.04;
    for (const m of [bar, t0, t1]) (m.renderOrder = 15), g.add(m);
    scene.add(g);
    const set = (u) => {
      const e = e3(u);
      g.visible = u > 0.001;
      bar.scale.x = Math.max(1e-3, L * e);
      t1.position.x = L * e;
    };
    set(0);
    dims.push(set);
    return set;
  };
  const dimUp = dimLine(X0, PX[0]), dimDn = dimLine(PX[1], XV - VF);
  // 管径 D：剖开那头竖着一根
  const dMark = new THREE.Group();
  {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 2 * R), ORG);
    const c0 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.008), ORG), c1 = c0.clone();
    c0.position.y = R, c1.position.y = -R;
    for (const m of [bar, c0, c1]) (m.renderOrder = 15), dMark.add(m);
    dMark.position.set(XP + 0.06, 0, 0);
    dMark.visible = false;
    scene.add(dMark);
  }
  // 方位：测点那一圈，顶上、底下红（顶上积气、底下沉积），两侧绿（探头装水平方向）
  const orient = new THREE.Group();
  for (const [a0, a1, m] of [[60, 120, RED], [240, 300, RED], [150, 210, GRN], [-30, 30, GRN]]) {
    const geo = new THREE.TorusGeometry(RJ + 0.02, 0.011, 8, 24, THREE.MathUtils.degToRad(a1 - a0)).rotateZ(THREE.MathUtils.degToRad(a0)).rotateY(Math.PI / 2);
    const arc = new THREE.Mesh(geo, m);
    arc.renderOrder = 15;
    orient.add(arc);
  }
  orient.position.x = (PX[0] + PX[1]) / 2;
  orient.visible = false;
  scene.add(orient);

  // ---- 装探头用的东西 ----
  const prep = PX.map((x) => {
    const band = cleanBand(R, 0.1), paste = pasteDab(R, [0.07, 0.042]), s0 = paste.scale.clone();
    band.position.x = paste.position.x = x;
    const mark = new THREE.Mesh(new THREE.TorusGeometry(R + 0.0025, 0.0028, 8, 48).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
    mark.position.x = x;
    scene.add(band, paste, mark);
    return { band, paste, s0, mark };
  });
  // 砂纸块（打磨那一步来回擦）
  const pad = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.02), new THREE.MeshStandardMaterial({ color: "#b5793d", roughness: 0.9 }));
  pad.visible = false;
  scene.add(pad);
  // 擦耦合剂的抹布（拆的时候用）
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.012), new THREE.MeshStandardMaterial({ color: "#f1f2ee", roughness: 0.95 }));
  cloth.visible = false;
  scene.add(cloth);
  // 拆下的保温：检测期间收好放在管子下面的地上（保温棉两半、铝皮两半），测完拿起来装回去
  const stashF = new THREE.Group(), stashJ = new THREE.Group();
  {
    const LS = OPEN_L - 0.04;
    const fm = new THREE.MeshStandardMaterial({ color: "#2c3034", roughness: 0.95, side: THREE.DoubleSide });
    const jm = new THREE.MeshStandardMaterial({ color: "#c3c9ce", roughness: 0.32, metalness: 0.8, side: THREE.DoubleSide });
    const halfPipe = (r, m) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, LS, 28, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), m);
    [-1, 1].forEach((k) => {
      const f = halfPipe(RO, fm), fi = halfPipe(R + 0.001, fm);
      f.position.set(0.1, FLOOR + 0.002, 0.35 + k * 0.17);
      fi.position.copy(f.position);
      stashF.add(f, fi);
      const j = halfPipe(RJ, jm);
      j.position.set(0.1, FLOOR + 0.002, 0.35 + k * 0.17);
      j.scale.y = 0.2; // 铝皮压扁一点叠在上面，看得出是两层东西
      j.position.y = FLOOR + RO + 0.004;
      stashJ.add(j);
    });
    scene.add(stashF, stashJ);
  }
  const spacing = dimLine(PX[0], PX[1], R + 0.07);
  const probes = PX.map((x) => {
    const t = clampTransducer(R);
    t.g.position.x = x;
    scene.add(t.g);
    return t;
  });
  const setProbe = (i, u) => {
    const g = probes[i].g, e = e3(u);
    g.visible = u > 0.001;
    g.position.z = 0.32 * (1 - e);
    g.scale.setScalar(1 + 0.45 * (1 - e));
  };
  // 探头线：探头背上的格兰头 → 往下贴着管子 → 从保温棉底下的接缝出来 → 垂下去（去墙上的表头）
  const cables = PX.map((x, i) => {
    const o = [x + 0.024, -0.038, R + 0.02];
    return growWire(scene, [o, [o[0], -0.075, R + 0.026], [o[0], -R - 0.012, 0.05], [o[0], -RJ - 0.03, 0.05], [o[0] + 0.03 - i * 0.06, -0.62, 0.05]], 0.0045, "#1b1d20", { bend: 0.03, seg: 8 });
  });

  // ---- 标签（HTML，跟着三维位置走）----
  const LB = [];
  const lab = (text, at, cls = "") => {
    const el = document.createElement("i");
    el.className = `pl ${cls}`;
    el.textContent = text;
    host.appendChild(el);
    const L = { el, v: new THREE.Vector3(...at), on: false, set: (t) => (el.textContent = t) };
    LB.push(L);
    return L;
  };
  const T = {
    pipe: lab("钢管 DN200 · 外径 219 mm", [XF + 0.08, R + 0.06, 0.02], "up"),
    foam: lab("保温棉 30 mm（橡塑）", [(XJ + XF) / 2, -RO - 0.03, 0], "lo"),
    jacket: lab("铝皮保护壳", [XJ - 0.2, RJ + 0.05, 0], "up"),
    d: lab("D = 管道直径 ≈ 0.2 m（DN200）", [XP + 0.08, -R - 0.05, 0], "dim lo"),
    flow: lab("水流 →", [-1.0, -RJ - 0.04, 0.02], "lo"),
    elbow: lab("弯头（上游扰动）", [XE + 0.12, 0.5, 0.05]),
    valve: lab("电动阀（下游扰动）", [XV, 0.78, 0]),
    bad1: lab("✗ 紧挨弯头：水流还乱", [X0 + 0.22, RJ + 0.07, 0], "bad up"),
    bad2: lab("✗ 紧挨阀门", [XV - VF - 0.14, RJ + 0.07, 0], "bad up"),
    up: lab("上游直管 ≥ 10D = 10 × 0.2 m = 2 m", [(X0 + PX[0]) / 2, YD + 0.05, 0], "dim up"),
    dn: lab("下游 ≥ 5D = 5 × 0.2 m = 1 m", [(PX[1] + XV - VF) / 2, YD + 0.05, 0], "dim up"),
    ok: lab("✓ 测点：两只探头夹这段", [0, -RJ - 0.05, 0.05], "ok lo"),
    top: lab("顶上 ✗ 可能积气", [0, RJ + 0.06, 0], "bad up"),
    bottom: lab("底下 ✗ 可能有沉积", [0, -RJ - 0.06, 0], "bad lo"),
    side: lab("侧面（水平）✓ 探头装这里", [0, 0.02, RJ + 0.06], "ok"),
    gap: lab("间距 250 mm（表头按外径、壁厚算）", [0, R + 0.1, 0.02], "dim up"),
    probe: lab("超声波探头 × 2（V 法，同一侧）", [0.33, 0.08, R + 0.05], "hl"),
    wire: lab("→ 接到墙上的表头", [0.04, -0.55, 0.05], "lo"),
    stash: lab("拆下的铝皮、保温棉：收好放一边，测完装回", [0.1, FLOOR + 0.2, 0.35]),
    open: lab("检测期间开口敞着（7 天）", [-0.62, -RJ - 0.05, 0.05], "bad lo"),
    sig: lab("表头：信号强度 92% · 质量 86 ✓", [0, -RJ - 0.1, 0.1], "ok lo"),
  };
  const show = (keys, on = true) => keys.forEach((k) => (T[k].on = on));
  const only = (keys) => (LB.forEach((L) => (L.on = false)), show(keys));
  // 这一小步在干什么：窗口底下一条字幕（不跟三维位置走，免得被窗口边裁掉）
  const capEl = document.createElement("div");
  capEl.className = "cu-cap";
  capEl.hidden = true;
  host.appendChild(capEl);
  const say = (t) => ((capEl.textContent = t ?? ""), (capEl.hidden = !t));

  // ---- 镜头 ----
  const VIEWS = {
    over: { pos: [-0.3, 0.95, 5.75], target: [-0.32, 0.28, 0] },
    cut: { pos: [2.45, 0.38, 1.0], target: [1.66, 0.0, 0] },
    orient: { pos: [0.9, 0.22, 0.72], target: [0, 0, 0.03] },
    close: { pos: [0.12, 0.3, 1.32], target: [0, -0.05, 0] },
    test: { pos: [0.78, 0.08, 2.85], target: [0.05, -0.42, 0.15] },
  };
  const aim = (v) => (cam.position.set(...v.pos), cam.lookAt(new THREE.Vector3(...v.target)), (cur = { p: new THREE.Vector3(...v.pos), t: new THREE.Vector3(...v.target) }));
  let cur = null;
  aim(VIEWS.over);
  function fly(name, t0 = 0, dur = 1.0) {
    const v = VIEWS[name];
    let from = null;
    const P = new THREE.Vector3(...v.pos), Tg = new THREE.Vector3(...v.target);
    return tw(t0, dur, (u) => {
      from ??= { p: cur.p.clone(), t: cur.t.clone() };
      const e = u < 0.5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2;
      const p = from.p.clone().lerp(P, e), t = from.t.clone().lerp(Tg, e);
      cam.position.copy(p);
      cam.lookAt(t);
      cur = { p, t };
    });
  }

  // ---- 状态 ----
  // which："orig" 客户原来的样子（还没装）；"done" 检测期间（探头装着、开口敞着，平时显示这个）；"restored" 拆完、保温装回
  function reset(which) {
    const done = which === "done";
    sleeve.pose(done ? OPEN : which === "restored" ? RESTORED : ORIG);
    prep.forEach((p) => ((p.band.visible = done), (p.paste.visible = false), (p.mark.visible = false), (p.band.scale.x = 1), p.paste.scale.copy(p.s0)));
    pad.visible = cloth.visible = false;
    probes.forEach((_, i) => setProbe(i, done ? 1 : 0));
    cables.forEach((c) => c.set(done ? 1 : 0));
    bad.forEach((m) => (m.visible = false));
    zone.visible = orient.visible = dMark.visible = false;
    dims.forEach((d) => d(0));
    spacing(0);
    if (done) dimUp(1), dimDn(1);
    only(done ? ["probe", "up", "dn", "flow", "elbow", "valve", "stash", "open"] : []);
    say("");
    aim(done ? VIEWS.over : VIEWS.over);
  }
  // 选位置：先看管子三层 → 弯头、阀门 → 两处不能装 → 上游 ≥ 10D、下游 ≥ 5D → 定测点 → 侧面
  function seqSelect() {
    reset("orig");
    aim(VIEWS.over);
    fly("cut", 0, 1.1);
    later(0.2, () => say("冷冻水管外面：保温棉 + 铝皮保护壳（右头剖开看三层）"));
    later(0.9, () => (show(["pipe", "foam", "jacket", "d"]), (dMark.visible = true)));
    later(1.8, () => say("D 是管道直径：DN200 ≈ 0.2 m；10D、5D 就是 10 倍、5 倍管径长的直管"));
    fly("over", 2.6, 1.2);
    later(2.8, () => (only(["flow", "elbow", "valve"]), (dMark.visible = false), say("弯头、阀门后面的水流是乱的，超声波测不准")));
    later(4.2, () => ((bad[0].visible = true), show(["bad1"])));
    later(5.0, () => ((bad[1].visible = true), show(["bad2"])));
    later(6.0, () => (show(["up"]), (bad[0].visible = false), show(["bad1"], false), say("前 10D：测点上游要有 10 × 0.2 m = 2 m 的直管")));
    tw(6.0, 1.2, dimUp);
    later(7.3, () => (show(["dn"]), (bad[1].visible = false), show(["bad2"], false), say("后 5D：测点下游要有 5 × 0.2 m = 1 m 的直管")));
    tw(7.3, 1.0, dimDn);
    later(8.5, () => ((zone.visible = true), show(["ok"]), say("测点定在这段直管上")));
    fly("orient", 9.8, 1.0);
    later(10.3, () => ((zone.visible = false), only(["top", "bottom", "side"]), (orient.visible = true), say("探头装管子侧面：顶上可能积气、底下可能有沉积")));
    return CU_SEL.dur;
  }
  // 装探头
  function seqInstall() {
    orient.visible = zone.visible = false;
    dims.forEach((d) => d(0));
    only([]);
    fly("close", 0, 1.0);
    later(1.0, () => say("① 拆开这一小段铝皮保护壳（拆下的收好）"));
    tw(1.0, 0.9, (u) => sleeve.pose({ jacket: 1 - u, see: 0 }));
    later(2.1, () => say("② 剥开保温棉，露出管子"));
    tw(2.1, 0.9, (u) => sleeve.pose({ foam: 1 - u }));
    later(3.2, () => say("③ 砂纸打磨除锈，露出金属"));
    PX.forEach((x, i) => {
      tw(3.2 + i * 0.7, 0.7, (u) => {
        const p = prep[i];
        p.band.visible = u > 0.001;
        p.band.scale.x = Math.max(1e-3, e3(u));
        pad.visible = u < 1;
        pad.position.set(x + Math.sin(u * Math.PI * 6) * 0.035, 0, R + 0.012);
      });
    });
    later(4.8, () => (say("④ 按表头算出来的间距画线"), show(["gap"]), prep.forEach((p) => (p.mark.visible = true))));
    tw(4.8, 0.8, spacing);
    later(6.0, () => (say("⑤ 探头贴管子那面涂耦合剂（挤掉空气，超声波才传得过去）"), show(["gap"], false), spacing(0)));
    prep.forEach((p, i) => tw(6.0 + i * 0.3, 0.5, (u) => ((p.paste.visible = u > 0.001), p.paste.scale.copy(p.s0).multiplyScalar(Math.max(1e-3, e3(u))))));
    later(7.0, () => say("⑥ 塞入探头，卡带收紧（两只同一侧，V 法）"));
    PX.forEach((_, i) => tw(7.0 + i * 0.45, 0.9, (u) => setProbe(i, u)));
    later(7.9, () => (prep.forEach((p) => (p.mark.visible = false)), show(["probe"])));
    later(8.6, () => (say("⑦ 探头线引下来，接到墙上的表头"), show(["wire"])));
    cables.forEach((c, i) => tw(8.6 + i * 0.25, 1.0, c.set));
    later(9.8, () => (say("⑧ 7 天临时检测：开口先不包回，拆下的保温收好放一边，测完再装回"), show(["wire"], false), show(["stash", "open"])));
    fly("test", 9.8, 1.1);
    later(11.4, () => (show(["sig"]), say("表头信号强度 92%、质量 86：合格，开始测流量")));
    return CU_INS.dur;
  }
  // 检测期间（7 天）：开口一直敞着，探头一直夹着测
  function seqWait() {
    fly("test", 0, 0.8);
    only(["probe", "sig", "stash", "open"]);
    tw(0.3, 4.6, (u) => say(`检测中 · 第 ${1 + Math.min(6, Math.floor(u * 7))} / 7 天：开口敞着，探头一直夹着测`));
    return CU_WAIT.dur;
  }
  // 检测结束：先拆探头、擦掉耦合剂，再把收好的保温棉、铝皮装回去，接缝贴铝箔胶带
  function seqRemove() {
    reset("done");
    only([]);
    aim(VIEWS.test);
    fly("close", 0, 1.0);
    later(0.1, () => say("检测结束：先拆探头，再恢复保温"));
    later(1.0, () => say("① 松开卡带，取下两只探头"));
    cables.forEach((c, i) => tw(1.0 + i * 0.1, 0.6, (u) => c.set(1 - u)));
    PX.forEach((_, i) => tw(1.2 + i * 0.3, 0.8, (u) => setProbe(i, 1 - u)));
    later(2.5, () => say("② 擦掉管壁上的耦合剂"));
    PX.forEach((x, i) => {
      tw(2.5 + i * 0.55, 0.55, (u) => {
        const p = prep[i];
        p.paste.scale.copy(p.s0).multiplyScalar(Math.max(1e-3, 1 - e3(u)));
        p.paste.visible = u < 1;
        cloth.visible = u < 1;
        cloth.position.set(x + Math.sin(u * Math.PI * 5) * 0.03, 0, R + 0.012);
      });
    });
    fly("test", 3.6, 0.8);
    later(3.8, () => (say("③ 把收好的保温棉装回去"), show(["stash"])));
    tw(3.8, 0.9, (u) => sleeve.pose({ foam: u }));
    later(4.6, () => prep.forEach((p) => (p.band.visible = false))); // 打磨过的地方包在保温里面了
    later(5.0, () => say("④ 装回铝皮保护壳"));
    tw(5.0, 0.9, (u) => sleeve.pose({ jacket: u }));
    later(5.9, () => show(["stash"], false));
    fly("close", 5.6, 0.7);
    later(6.2, () => say("⑤ 两头接缝贴铝箔胶带（不留缝，防结露）"));
    tw(6.2, 0.6, (u) => sleeve.pose({ tape: u }));
    fly("over", 7.2, 1.2);
    later(7.2, () => (say("保温恢复原样，探头、表头装箱带走"), only(["flow", "elbow", "valve"])));
    return CU_REM.dur;
  }
  // 每次画之前：标签跟着三维位置走
  const tv = new THREE.Vector3();
  function placeLabels(rect, on = true) {
    stashF.visible = sleeve.state.foam < 0.5;
    stashJ.visible = sleeve.state.jacket < 0.5;
    T.stash.el.dataset.hide = stashF.visible || stashJ.visible ? "" : "1";
    T.open.el.dataset.hide = sleeve.state.jacket < 0.5 && sleeve.state.foam < 0.5 ? "" : "1";
    for (const L of LB) {
      const vis = on && L.on && !!L.el.textContent && !L.el.dataset.hide;
      if (!vis) {
        if (L.el.style.display !== "none") L.el.style.display = "none";
        continue;
      }
      tv.copy(L.v).project(cam);
      if (tv.z > 1) {
        L.el.style.display = "none";
        continue;
      }
      L.el.style.display = "";
      L.el.style.left = `${(((tv.x + 1) / 2) * rect.width).toFixed(0)}px`;
      L.el.style.top = `${(((1 - tv.y) / 2) * rect.height).toFixed(0)}px`;
    }
  }
  reset("done");
  // 窗口切到别的内容时，这边的标签、字幕都收起来
  const hideAll = () => (LB.forEach((L) => (L.el.style.display = "none")), (capEl.hidden = true));
  return { scene, cam, reset, seqSelect, seqInstall, seqWait, seqRemove, placeLabels, hideAll, fly, say, aim: (n) => aim(VIEWS[n]), VIEWS };
}
