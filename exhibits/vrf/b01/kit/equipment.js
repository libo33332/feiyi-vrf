// 本场景自己的一份设备零件库，可以随意改，不影响其他场景。
// 场景里共用的暖通设备：剖开的楼体、风冷模块、水冷主机、冷却塔、水泵、风机盘管、组合式空调箱、多联机 / 分体机 / 风管机、阀门、传感器。
// 单位：米，y 向上。每个函数返回设备的 Group，必要时附带接口坐标或动画句柄。
import { THREE, COLORS, mat, box, block, cyl, ball, pipe, flange, loadModel, fit, canvasTexture, label } from "../../../../src/scene-kit.js";
import { Parts } from "../parts.js";

export const M = {
  wall: mat(COLORS.wall, { rough: 0.95 }),
  conc: mat(COLORS.concrete, { rough: 0.95 }),
  slab: mat(COLORS.slab, { rough: 0.9 }),
  white: mat(COLORS.white, { rough: 0.55 }),
  panel: mat(COLORS.panel, { rough: 0.6 }),
  steel: mat(COLORS.steel, { rough: 0.45, metal: 0.4 }),
  dark: mat(COLORS.dark, { rough: 0.6 }),
  wood: mat(COLORS.wood, { rough: 0.8 }),
  fabric: mat(COLORS.fabric, { rough: 1 }),
  soil: mat(COLORS.soil, { rough: 1 }),
  grass: mat("#c7d1b4", { rough: 1 }),
  base: mat("#e2dfd8", { rough: 0.9 }),
};
export const SUP = COLORS.supply;
export const RET = COLORS.ret;
export const COOL_S = "#1fb5a8"; // 冷却水供水（去冷却塔）：青色
export const COOL_R = "#7a5af0"; // 冷却水回水：紫色
export const DRAIN = "#c9ced2";
export const CABLE = "#2b2f33";
export const REFRIG = "#b87333"; // 冷媒铜管

// 三通 / 弯头球
export const tee = (parent, at, color, r = 0.09) => ball(parent, r * 1.35, at, mat(color, { rough: 0.4 }));

// ---------- 剖开的楼体 ----------
// floors: [{ y, label }]（楼面标高，从低到高）；b1：是否有地下一层（地下室底面为 0，室外地坪 grade）
export function building(parent, { x0 = -6, x1 = 6, z0 = -3, z1 = 3, floors, roof, grade = 3.8, b1 = true, b1Label = "B1 · 机房", roofLabel = "屋面", back = true }) {
  // back = false：不画后墙（连同地下室后墙外的土层），由调用方自己做会落下的后墙
  const slab = 0.25;
  block(parent, [x0 - 3.6, -0.55, z0 - 2.8], [x1 + 1.4, -0.1, z1 + 0.8], M.base);
  if (b1) {
    block(parent, [x0 - 3.6, -0.1, z0 - 2.8], [x0 - 0.2, grade, z1], M.soil);
    if (back) block(parent, [x0 - 0.2, -0.1, z0 - 2.8], [x1, grade, z0 - 0.2], M.soil);
    block(parent, [x0 - 3.6, grade, z0 - 2.8], [x0 - 0.2, grade + 0.06, z1], M.grass);
    if (back) block(parent, [x0 - 0.2, grade, z0 - 2.8], [x1, grade + 0.06, z0 - 0.2], M.grass);
    block(parent, [x0 - 0.2, -0.1, z0 - 0.2], [x1, 0, z1], M.slab);
    if (back) block(parent, [x0 - 0.2, 0, z0 - 0.2], [x1, grade, z0], M.conc);
    block(parent, [x0 - 0.2, 0, z0], [x0, grade, z1], M.conc);
  } else {
    block(parent, [x0 - 3.6, -0.1, z0 - 2.8], [x1 + 1.4, 0, z1 + 0.8], M.grass);
  }
  const g0 = b1 ? grade : 0;
  if (back) block(parent, [x0 - 0.2, g0, z0 - 0.2], [x1, roof + 0.9, z0], M.wall);
  block(parent, [x0 - 0.2, g0, z0], [x0, roof + 0.9, z1], M.wall);
  for (const f of floors) if (f.y > 0.01) block(parent, [x0, f.y - slab, z0], [x1, f.y, z1], M.slab);
  block(parent, [x0, roof - slab, z0], [x1, roof, z1], M.slab);
  // 屋面前沿栏杆单独成组返回，场景可以在镜头贴近时把它藏起来（照 03）
  const parapet = new THREE.Group();
  parent.add(parapet);
  for (let x = x0 + 0.4; x < x1; x += 2.6) cyl(parapet, 0.03, 0.9, [x, roof + 0.45, z1 - 0.1], M.steel, { segments: 8 });
  block(parapet, [x0, roof + 0.86, z1 - 0.14], [x1, roof + 0.92, z1 - 0.06], M.steel);
  return { slab, b1Label, roofLabel, parapet };
}

// ---------- 风冷模块（冷水主机）：按用户给的参考图，上半截 V 形冷凝盘管罩网罩，下半截钣金，顶部两台风机 ----------
const meshTex = canvasTexture(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = "#e9ebec";
  g.lineWidth = 3;
  for (let i = 0; i <= w; i += 16) (g.beginPath(), g.moveTo(i, 0), g.lineTo(i, h), g.stroke(), g.beginPath(), g.moveTo(0, i), g.lineTo(w, i), g.stroke());
});
const finTex = canvasTexture(256, 64, (g, w, h) => {
  g.fillStyle = "#4a5157";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#6f777d";
  g.lineWidth = 1.5;
  for (let i = 0; i < w; i += 4) (g.beginPath(), g.moveTo(i, 0), g.lineTo(i, h), g.stroke());
});
finTex.wrapS = finTex.wrapT = THREE.RepeatWrapping;
const guardTex = canvasTexture(256, 256, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.strokeStyle = "#cfd3d5";
  g.lineWidth = 3;
  for (let r = 20; r < 128; r += 18) (g.beginPath(), g.arc(128, 128, r, 0, Math.PI * 2), g.stroke());
  for (let a = 0; a < 8; a++) (g.beginPath(), g.moveTo(128, 128), g.lineTo(128 + Math.cos((a * Math.PI) / 4) * 126, 128 + Math.sin((a * Math.PI) / 4) * 126), g.stroke());
});
const warnTex = canvasTexture(128, 128, (g, w) => {
  g.fillStyle = "#e7e8e6"; g.fillRect(0, 0, w, w);
  g.fillStyle = "#f2c230"; g.strokeStyle = "#222"; g.lineWidth = 5;
  g.beginPath(); g.moveTo(w / 2, 34); g.lineTo(w / 2 + 26, 80); g.lineTo(w / 2 - 26, 80); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#222"; g.font = "bold 30px sans-serif"; g.textAlign = "center"; g.fillText("!", w / 2, 74);
});

// 一台风机：导风圈 + 防护网 + 三叶转子；返回转子
export function fanStack(parent, [x, y, z], r = 0.44, h = 0.4) {
  cyl(parent, r, h, [x, y + h / 2, z], M.white, { segments: 48, open: true });
  cyl(parent, r * 0.97, 0.02, [x, y + 0.012, z], M.dark, { segments: 48 }); // 底盘比导风圈小一圈、离机顶 2 毫米，免得和导风圈侧面、机顶面重合闪烁
  const guard = new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ map: guardTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }));
  guard.rotation.x = -Math.PI / 2;
  guard.position.set(x, y + h, z);
  parent.add(guard);
  const rotor = new THREE.Group();
  rotor.position.set(x, y + h * 0.55, z);
  parent.add(rotor);
  cyl(rotor, r * 0.14, 0.08, [0, 0, 0], M.dark);
  for (let b = 0; b < 3; b++) {
    const blade = box(rotor, [r * 0.82, 0.012, r * 0.25], [0, 0, 0], mat("#5c6369", { rough: 0.5 }));
    blade.geometry.translate(r * 0.48, 0, 0);
    blade.rotation.set(0.25, (b * Math.PI * 2) / 3, 0);
  }
  return rotor;
}

// portEnd = 1 / -1：接管改到 +x / -x 端面（供水、回水左右错开 0.2 m，供水在离机组中线 +z·portEnd 一侧）
export function airCooledModule(parent, [cx, y, cz], { L = 2.2, W = 1.1, H = 2.0, portEnd = 0 } = {}) {
  const g = new THREE.Group();
  g.position.set(cx, y, cz);
  parent.add(g);
  const mid = H * 0.47;
  box(g, [L - 0.08, mid - 0.002, W - 0.08], [0, mid / 2 + 0.002, 0], M.panel); // 底面比底板抬 3 毫米：原来和底板底面同一个面，从下往上看会闪
  for (const z of [-W / 2 + 0.035, W / 2 - 0.035]) {
    for (const x of [-L / 4, L / 4]) box(g, [L / 2 - 0.12, mid - 0.12, 0.01], [x, mid / 2, z + Math.sign(z) * 0.01], mat("#e2e4e2", { rough: 0.5 }), { cast: false });
    box(g, [0.05, mid, 0.02], [0, mid / 2, z + Math.sign(z) * 0.015], M.white);
  }
  const coilH = H - mid - 0.1;
  for (const s of [-1, 1]) {
    const fins = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.16, coilH * 1.04), new THREE.MeshStandardMaterial({ map: finTex.clone(), roughness: 0.7, metalness: 0.3, side: THREE.DoubleSide }));
    fins.material.map.repeat.set(6, 1);
    fins.material.map.needsUpdate = true;
    fins.position.set(0, mid + coilH / 2, s * (W / 2 - 0.2));
    fins.rotation.x = s * 0.28;
    g.add(fins);
    for (const x of [-L / 4, L / 4]) {
      const grille = new THREE.Mesh(new THREE.PlaneGeometry(L / 2 - 0.1, coilH - 0.04), new THREE.MeshStandardMaterial({ map: meshTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 0.6 }));
      grille.position.set(x, mid + coilH / 2, s * (W / 2 - 0.02));
      g.add(grille);
    }
    box(g, [0.05, coilH, 0.04], [0, mid + coilH / 2, s * (W / 2 - 0.02)], M.white);
  }
  for (const x of [-L / 2 + 0.03, L / 2 - 0.03]) for (const z of [-W / 2 + 0.03, W / 2 - 0.03]) box(g, [0.06, H, 0.06], [x, H / 2, z], M.white);
  for (const yy of [mid, H - 0.05]) for (const z of [-W / 2 + 0.03, W / 2 - 0.03]) box(g, [L, 0.06, 0.06], [0, yy, z], M.white);
  box(g, [L, 0.06, W], [0, H - 0.03, 0], M.white);
  box(g, [L, 0.06, W], [0, 0.03, 0], M.white);
  box(g, [0.02, coilH, W - 0.08], [L / 2 - 0.02, mid + coilH / 2, 0], M.panel);
  box(g, [0.22, 0.6, 0.5], [L / 2 + 0.11, mid + coilH * 0.55, 0.18], M.white);
  const warn = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.16), new THREE.MeshBasicMaterial({ map: warnTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  warn.position.set(L / 2 + 0.222, mid + coilH * 0.6, 0.18);
  warn.rotation.y = Math.PI / 2;
  g.add(warn);
  const rotors = [-L / 4, L / 4].map((fx) => fanStack(g, [fx, H, 0]));
  for (const z of [-0.35, 0.35]) block(g, [-L / 2 + 0.05, -0.16, z - 0.06], [L / 2 - 0.05, 0, z + 0.06], M.steel); // 底座槽钢（放进机组组里，跟机组一起淡化）
  // 接管在前面（+z）下部，供水在上；返回接口端面坐标
  if (portEnd) {
    const e = portEnd, ports = { sup: [cx + e * (L / 2 + 0.18), y + 0.62, cz + 0.2 * e], ret: [cx + e * (L / 2 + 0.18), y + 0.3, cz - 0.2 * e] };
    for (const [key, color] of [["sup", SUP], ["ret", RET]]) {
      const [, py, pz] = ports[key];
      cyl(g, 0.07, 0.12, [e * (L / 2 + 0.06), py - y, pz - cz], mat(color, { rough: 0.4 }), { axis: "x", segments: 20 }).userData.keep = true;
      flange(g, [e * (L / 2 + 0.12), py - y, pz - cz], "x", 0.07, color).userData.keep = true;
    }
    return { g, rotors, ports };
  }
  const ports = { sup: [cx + 0.75, y + 0.62, cz + W / 2 + 0.18], ret: [cx + 0.75, y + 0.3, cz + W / 2 + 0.18] };
  for (const [key, color] of [["sup", SUP], ["ret", RET]]) {
    cyl(g, 0.09, 0.12, [0.75, ports[key][1] - y, W / 2 + 0.06], mat(color, { rough: 0.4 }), { axis: "z", segments: 20 }).userData.keep = true;
    flange(g, [0.75, ports[key][1] - y, W / 2 + 0.12], "z", 0.09, color).userData.keep = true;
  }
  return { g, rotors, ports };
}

// ---------- 水冷主机（冷机.glb，外滩源项目模型）：四个接管在 -x 端水室，蒸发器（+z 侧）、冷凝器（-z 侧）下进上出 ----------
// openPanels（2026-11-09 照 08 能效检测加的）：机组顶上两个柜子在 chiller.glb 里是整块实体，打不开；挖掉这两块的三角面，
// main.js 另按原位置、原大小做能开门的控制柜、配电柜（chiller-cabs.js）。范围按模型实测（模型坐标），按三角形中心判断。
const PANEL_BOX = { control: [[-10.63, 2.29, -14.94], [-7.27, 10.75, -6.23]], power: [[-10.63, 2.7, -0.62], [-4.19, 12.9, 10.95]] };
const PANEL_CUTS = [[[-10.7, 2.28, -14.95], [-7.26, 10.76, -6.22]], [[-11.3, 2.71, -0.63], [-4.18, 13.0, 10.96]]];
const cutCache = new WeakMap();
function cutPanels(model) {
  model.traverse((o) => {
    if (!o.isMesh) return;
    const src = o.geometry;
    if (!cutCache.has(src)) {
      const pos = src.getAttribute("position"), idx = src.index, keep = [];
      for (let t = 0; t < idx.count; t += 3) {
        const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
        const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3, cy = (pos.getY(a) + pos.getY(b) + pos.getY(c)) / 3, cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
        if (!PANEL_CUTS.some(([lo, hi]) => cx >= lo[0] && cx <= hi[0] && cy >= lo[1] && cy <= hi[1] && cz >= lo[2] && cz <= hi[2])) keep.push(a, b, c);
      }
      const geo = src.clone();
      geo.setIndex(keep);
      cutCache.set(src, geo);
    }
    o.geometry = cutCache.get(src);
  });
}
export function chiller(parent, [x, y, z], { length = 3.2, color = "#35b56e", openPanels = false } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const H = (length * 25.94) / 60.72;
  const W = (length * 27.49) / 60.72;
  // ready：模型加载后给出机组顶部电控箱顶面的中心（控制柜的通讯线从这里接入）
  const ready = loadModel("chiller.glb").then((model) => {
    if (openPanels) cutPanels(model);
    model.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) m.color?.set(color); });
    const holder = fit(model, length);
    holder.rotation.y = Math.PI / 2; // 模型长边沿 z，转 90° 让长边沿 x、水室（接管端）朝 -x
    g.add(holder);
    g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(g);
    return { boxTop: [x + length * 0.06, b.max.y, z] };
  });
  const px = x - 0.47 * length - 0.04;
  const pz = 0.202 * W;
  const low = y + 0.278 * H;
  const high = y + 0.456 * H;
  // panels：两个柜子原来的范围（和 ports 同一套坐标；+z 面是柜门外表面）。模型长 60.72（沿模型 z）、底面在模型 y = -12.97，模型绕 y 转了 90°：模型 z → +x，模型 -x → +z
  const s = length / 60.7234;
  const fromModel = ([mx, my, mz]) => [x + s * mz, y + s * (my + 12.9682), z - s * mx];
  const span = ([a, b]) => {
    const p = fromModel(a), q = fromModel(b);
    return { min: p.map((v, i) => Math.min(v, q[i])), max: p.map((v, i) => Math.max(v, q[i])) };
  };
  return { g, H, W, ready, ports: { evapIn: [px, low, z + pz], evapOut: [px, high, z + pz], condIn: [px, low, z - pz], condOut: [px, high, z - pz] }, panels: { control: span(PANEL_BOX.control), power: span(PANEL_BOX.power) } };
}

// ---------- 横流冷却塔（照外滩源项目的建模）：底座、塔体、两侧进风百叶、顶部风筒和风机 ----------
export function coolingTower(parent, [x, y, z], { w = 2.0, d = 2.0, h = 2.4 } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const white = mat("#eef1f2", { rough: 0.5 });
  const frame = mat("#dfe3e5", { rough: 0.5 });
  const slat = mat("#d5dadd", { rough: 0.5 });
  const baseH = h * 0.13;
  box(g, [w * 0.94, baseH, d * 0.94], [0, baseH / 2, 0], mat("#5e676d"));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, [0.07, baseH, 0.07], [sx * (w / 2 - 0.035), baseH / 2, sz * (d / 2 - 0.035)], frame);
  const bodyH = h * 0.7;
  box(g, [w, bodyH, d], [0, baseH + bodyH / 2, 0], white);
  // 集水盘（水面）和两侧进风百叶
  for (const side of [-1, 1]) {
    const face = side * (w / 2 + 0.01);
    const lb = baseH + 0.3, lt = baseH + bodyH - 0.12;
    for (let yy = lb; yy < lt; yy += 0.07) {
      const s = box(g, [0.06, 0.01, d - 0.2], [face + side * 0.02, yy, 0], slat, { cast: false });
      s.rotation.z = -side * 0.55;
    }
    for (const zz of [-(d - 0.2) / 2, 0, (d - 0.2) / 2]) box(g, [0.06, lt - lb, 0.04], [face + side * 0.03, (lb + lt) / 2, zz], frame);
    box(g, [0.12, 0.04, d], [side * (w / 2 + 0.06), baseH + 0.02, 0], frame);
    box(g, [0.11, 0.005, d - 0.02], [side * (w / 2 + 0.06), baseH + 0.2, 0], mat("#5b8fa0", { rough: 0.2 }), { cast: false });
  }
  // 顶部：风筒 + 风机
  const top = baseH + bodyH;
  box(g, [w + 0.02, 0.05, d + 0.02], [0, top, 0], white);
  const rotor = fanStack(g, [0, top + 0.02, 0], Math.min(w, d) * 0.34, 0.55);
  // 布水槽盖板
  for (const side of [-1, 1]) box(g, [0.32, 0.08, d - 0.1], [side * (w / 2 - 0.2), top + 0.06, 0], frame);
  return { g, rotor, top: y + top, inlet: [x - w / 2 + 0.2, y + top + 0.1, z + d / 2 - 0.05], outlet: [x, y + baseH * 0.6, z + d / 2 + 0.05] };
}

// ---------- 立式端吸泵（水泵.glb，外滩源项目模型）：进口在 +x 端、出口在泵壳顶部 ----------
// 水泵：卧式单级离心泵（一端进水、顶上出水）。整台按 1.5 m 长画：电机（散热筋、后风罩、接线盒、铭牌）→ 联轴器护罩 → 轴承架 → 泵体（涡壳，带压力表）→ 锥形吸入口 → 进水法兰。
// 进水端的法兰（局部 +x 端）和顶上的出水法兰，位置和原来的 pump.glb 一样，接管不用改；泵底在 g 的 y = 0，轴线离泵底 0.32 m。
// 运行染色（X.running → scene-kit 的 runLook）会把没打 userData.keep 的网格整个刷成运行色 / 停机灰：泵体、电机这些大件跟着变，
// 法兰、螺栓、底座、护罩、接线盒、铭牌这些细节（Parts 合并出来的网格）打了 keep，颜色不变，细节才看得出来。
// 返回 { g, ready, inlet, outlet }：零件是直接画出来的，ready 是一个已经完成的 Promise（外面的代码还在 .then 里等它）。
export function pump(parent, [x, y, z], { rotY = Math.PI / 2, length = 1.5, color = '#7d8994', plinth = true } = {}) {
  if (plinth) block(parent, [x - 1.0, y, z - 0.4], [x + 0.9, y + 0.12, z + 0.4], M.conc);
  const g = new THREE.Group();
  g.position.set(x, y + 0.12, z);
  parent.add(g);
  const k = length / 1.5, AX = 0.32;
  const h = new THREE.Group();
  h.scale.setScalar(k);
  h.rotation.y = rotY - Math.PI / 2; // 零件已经按长边沿 x 画好，rotY 取默认值（π/2）时不再转
  g.add(h);
  const body = mat(color, { rough: 0.45, metal: 0.35 });
  const axial = (r, len, cx, extra = {}) => cyl(h, r, len, [cx, AX, 0], body, { axis: 'x', segments: 40, ...extra });
  // ---- 随运行变色的大件 ----
  axial(0.165, 0.46, -0.39); // 电机机身
  for (let i = 0; i < 6; i++) axial(0.177, 0.016, -0.585 + i * 0.075); // 散热筋
  axial(0.158, 0.13, -0.685, { r2: 0.12 }); // 后风罩（尾部收小）
  axial(0.1, 0.12, 0.03); // 轴承架
  axial(0.215, 0.2, 0.19, { segments: 48 }); // 泵体（涡壳）
  for (const cx of [0.092, 0.288]) axial(0.224, 0.012, cx, { segments: 48 }); // 泵体两面的凸缘
  cyl(h, 0.075, 0.17, [0.19, 0.49, 0], body, { segments: 32 }); // 出水口短管（朝上）
  axial(0.085, 0.4, 0.49, { r2: 0.16 }); // 吸入口：从泵体渐缩到管径
  axial(0.085, 0.05, 0.715, { segments: 32 }); // 进水法兰前的直管
  // ---- 细节：合并成几个网格，打 keep，不随运行变色 ----
  const P = new Parts();
  const STEEL = '#aab3bb', DARK = '#2b2f33', FRAME = '#4d555d', YELLOW = '#e3b93c';
  P.block([-0.72, 0, -0.34], [0.72, 0.045, 0.34], FRAME); // 底座
  for (const s of [-1, 1]) P.block([-0.56, 0.045, Math.min(s * 0.13, s * 0.2)], [-0.22, 0.16, Math.max(s * 0.13, s * 0.2)], FRAME); // 电机机脚
  P.block([0.08, 0.045, -0.1], [0.3, 0.12, 0.1], FRAME); // 泵体支脚
  P.block([-0.02, 0.045, -0.05], [0.08, 0.24, 0.05], FRAME); // 轴承架支脚
  for (const sx of [-0.66, 0.66]) for (const sz of [-0.28, 0.28]) P.cyl([sx, 0.055, sz], 0.014, 0.02, STEEL, { seg: 6, kind: 'metal' }); // 地脚螺栓
  P.cyl([-0.095, AX, 0], 0.122, 0.13, YELLOW, { axis: 'x', seg: 32 }); // 联轴器护罩
  for (const cx of [-0.155, -0.035]) P.cyl([cx, AX, 0], 0.126, 0.01, '#9aa2a9', { axis: 'x', seg: 32, kind: 'metal' }); // 护罩两端的箍
  P.box([-0.36, 0.535, 0], [0.14, 0.07, 0.11], DARK); // 接线盒
  P.box([-0.36, 0.575, 0], [0.15, 0.01, 0.12], '#3a4046'); // 接线盒盖
  P.cyl([-0.36, 0.535, 0.07], 0.014, 0.03, '#1b1e21', { axis: 'z', seg: 12 }); // 进线格兰
  P.box([-0.4, AX + 0.02, 0.1665], [0.11, 0.065, 0.004], '#d8dde0'); // 电机铭牌
  P.cyl([-0.752, AX, 0], 0.03, 0.008, DARK, { axis: 'x', seg: 16 }); // 风罩尾部中心
  P.cyl([0.12, 0.52, 0.13], 0.006, 0.07, STEEL, { seg: 8, kind: 'metal' }); // 压力表接管
  P.cyl([0.12, 0.575, 0.124], 0.039, 0.012, DARK, { axis: 'z', seg: 24, kind: 'metal' }); // 表壳
  P.cyl([0.12, 0.575, 0.133], 0.033, 0.012, '#eef0f1', { axis: 'z', seg: 24 }); // 表盘
  P.box([0.123, 0.58, 0.14], [0.003, 0.028, 0.002], '#d8432e'); // 指针
  P.cyl([0.19, 0.575, 0], 0.115, 0.024, STEEL, { seg: 40, kind: 'metal' }); // 出水法兰（顶面 0.587，管子从这里往上）
  P.cyl([0.738, AX, 0], 0.115, 0.024, STEEL, { axis: 'x', seg: 40, kind: 'metal' }); // 进水法兰（端面 0.75，管子从这里往外）
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, c = Math.cos(a) * 0.093, d = Math.sin(a) * 0.093;
    P.cyl([0.19 + c, 0.59, d], 0.009, 0.012, DARK, { seg: 6 }); // 出水法兰螺栓
    P.cyl([0.75, AX + c, d], 0.009, 0.012, DARK, { axis: 'x', seg: 6 }); // 进水法兰螺栓
  }
  for (const m of P.build(h, { shadow: true })) m.userData.keep = true;
  return { g, ready: Promise.resolve(), inlet: [x + 0.75 * k, y + 0.44 * k, z], outlet: [x + 0.19 * k, y + 0.707 * k, z - 0.005 * k] };
}

// ---------- 卧式暗装风机盘管（吊顶内）+ 送风口 / 回风口 + 冷凝水管；返回机身与 LED ----------
export function ceilingFcu(parent, [x, yFloor, z], { ceil = 2.55, slabUnder = 2.97 } = {}) {
  const top = yFloor + slabUnder;
  const g = new THREE.Group();
  g.position.set(x, top - 0.3, z);
  parent.add(g);
  box(g, [1.1, 0.28, 0.6], [0, 0.14, 0], M.white);
  box(g, [0.9, 0.04, 0.5], [0, -0.02, 0], mat("#d5d8d8"), { cast: false });
  for (const dx of [-0.5, 0.5]) for (const dz of [-0.25, 0.25]) cyl(g, 0.01, 0.26, [dx, 0.23, dz], M.steel, { segments: 6 });
  block(parent, [x - 0.5, yFloor + ceil, z + 0.3], [x + 0.5, top - 0.1, z + 0.7], M.white);
  block(parent, [x - 0.5, yFloor + ceil - 0.015, z + 0.33], [x + 0.5, yFloor + ceil, z + 0.67], M.dark, { cast: false });
  block(parent, [x - 0.5, yFloor + ceil - 0.015, z - 0.3], [x + 0.5, yFloor + ceil, z + 0.05], mat("#c8ccce"), { cast: false });
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.02, 1.6), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, roughness: 0.9, depthWrite: false }));
  ceiling.position.set(x, yFloor + ceil - 0.03, z + 0.2);
  parent.add(ceiling);
  const led = ball(g, 0.02, [0.5, 0.06, 0.301], mat(COLORS.green, { emissive: COLORS.green, emissiveIntensity: 0 }).clone());
  return { g, led, outlet: [x, yFloor + ceil - 0.02, z + 0.5], supPort: [x + 0.55, top - 0.18, z - 0.15], retPort: [x + 0.55, top - 0.18, z + 0.15], drain: [x + 0.5, top - 0.32, z - 0.05] };
}

// ---------- 客房家具 ----------
export function guestRoom(parent, x, y, z = -3) {
  block(parent, [x, y, z], [x + 1.6, y + 0.3, z + 2.1], M.wood);
  block(parent, [x + 0.05, y + 0.3, z + 0.05], [x + 1.55, y + 0.52, z + 2.05], mat("#fbfbf9", { rough: 1 }));
  block(parent, [x - 0.05, y, z], [x + 1.65, y + 1.05, z + 0.08], M.wood);
  for (const dx of [0.4, 1.2]) box(parent, [0.6, 0.1, 0.32], [x + dx, y + 0.58, z + 0.35], M.fabric);
  block(parent, [x, y + 0.52, z + 1.4], [x + 1.6, y + 0.55, z + 2.08], mat("#d9dde2", { rough: 1 }));
  block(parent, [x + 1.75, y, z], [x + 2.25, y + 0.55, z + 0.45], M.wood);
  cyl(parent, 0.08, 0.22, [x + 2.0, y + 0.66, z + 0.2], mat("#f2e6cf", { rough: 0.7 }));
}

// 办公桌椅一组
export function officeDesk(parent, x, y, z) {
  block(parent, [x, y + 0.72, z], [x + 1.4, y + 0.75, z + 0.7], M.wood);
  for (const [dx, dz] of [[0.05, 0.05], [1.35, 0.05], [0.05, 0.65], [1.35, 0.65]]) box(parent, [0.04, 0.72, 0.04], [x + dx, y + 0.36, z + dz], M.steel);
  box(parent, [0.5, 0.32, 0.02], [x + 0.7, y + 0.95, z + 0.12], M.dark);
  box(parent, [0.48, 0.45, 0.48], [x + 0.7, y + 0.22, z + 1.0], M.fabric);
  box(parent, [0.48, 0.5, 0.06], [x + 0.7, y + 0.7, z + 1.22], M.fabric);
}

// ---------- 组合式空调箱（组空）：进风段、过滤段（滤网）、表冷段、风机段、送风段；返回风机叶轮 ----------
export function ahu(parent, [x, y, z], { L = 4.2, W = 1.4, H = 1.6 } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const sections = [0.6, 0.6, 0.8, 1.4, 0.8];
  const names = ["新回风混合段", "初效过滤段", "表冷段", "风机段", "送风段"];
  let at = -L / 2;
  const doors = [];
  sections.forEach((len, i) => {
    const s = (len / sections.reduce((a, b) => a + b, 0)) * L;
    box(g, [s - 0.02, H, W], [at + s / 2, H / 2 + 0.15, 0], mat(i % 2 ? "#e9ebea" : "#e2e5e4", { rough: 0.5 }));
    box(g, [s - 0.16, H - 0.25, 0.02], [at + s / 2, H / 2 + 0.15, W / 2 + 0.01], mat("#d7dbdb", { rough: 0.5 }));
    box(g, [0.04, 0.12, 0.04], [at + s - 0.14, H / 2 + 0.15, W / 2 + 0.04], M.dark);
    doors.push({ name: names[i], x: at + s / 2 });
    at += s;
  });
  box(g, [L, 0.15, W], [0, 0.075, 0], M.steel);
  // 风机段不画叶轮：组空风机在箱体里面，外面看不到（2026-11-06 用户：风扇这里去掉）
  // 过滤段窗口里的滤网
  const filter = new THREE.Mesh(new THREE.PlaneGeometry(0.4, H - 0.4), new THREE.MeshStandardMaterial({ color: "#efe6c9", roughness: 1 }));
  filter.position.set(doors[1].x, H / 2 + 0.15, W / 2 + 0.025);
  g.add(filter);
  // 表冷段接管
  const coilX = x + doors[2].x;
  return { g, filter, doors, coil: { sup: [coilX - 0.15, y + 0.6, z + W / 2 + 0.01], ret: [coilX + 0.15, y + 1.2, z + W / 2 + 0.01] }, supplyAir: [x + L / 2, y + 1.1, z], returnAir: [x - L / 2, y + 1.1, z] };
}

// 方形风管（送风 / 回风）
export function duct(parent, points, size, color = "#dfe4e6") {
  for (let i = 0; i < points.length - 1; i++) {
    const a = new THREE.Vector3(...points[i]);
    const b = new THREE.Vector3(...points[i + 1]);
    const len = a.distanceTo(b);
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], len + size[0] * 0.98), mat(color, { rough: 0.4, metal: 0.4 }));
    mesh.position.copy(a.clone().add(b).multiplyScalar(0.5));
    mesh.lookAt(b);
    mesh.castShadow = true;
    parent.add(mesh);
  }
}

// ---------- 多联机 / 分体机外机：白色箱体 + 正面风机（侧吹）；返回转子 ----------
export function outdoorUnit(parent, [x, y, z], { w = 1.0, h = 0.75, d = 0.38, fans = 1, rotY = 0, top = false } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  parent.add(g);
  box(g, [w, h, d], [0, h / 2, 0], M.white);
  const rotors = [];
  if (top) {
    for (let i = 0; i < fans; i++) rotors.push(fanStack(g, [(i - (fans - 1) / 2) * (w / fans), h, 0], Math.min(w / fans, d) * 0.42, 0.18));
  } else {
    for (let i = 0; i < fans; i++) {
      const cx = -w * 0.12 + (i - (fans - 1) / 2) * 0.4;
      const r = Math.min(h, w) * 0.36;
      const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.95, r, 40), M.dark);
      ring.position.set(cx, h / 2, d / 2 + 0.005);
      g.add(ring);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(r * 0.95, 40), mat("#2a2e33"));
      hole.position.set(cx, h / 2, d / 2 + 0.003);
      g.add(hole);
      const rotor = new THREE.Group();
      rotor.position.set(cx, h / 2, d / 2 + 0.01);
      g.add(rotor);
      for (let b = 0; b < 3; b++) {
        const blade = box(rotor, [r * 0.85, r * 0.3, 0.008], [0, 0, 0], mat("#9aa1a6"));
        blade.geometry.translate(r * 0.45, 0, 0);
        blade.rotation.z = (b * Math.PI * 2) / 3;
      }
      rotors.push({ rotation: rotor.rotation, axis: "z", rotor });
    }
    for (let i = 0; i < 9; i++) box(g, [w * 0.25, 0.012, 0.01], [w * 0.33, h * 0.2 + i * (h * 0.07), d / 2 + 0.006], mat("#cfd3d5"), { cast: false });
  }
  for (const dx of [-w / 2 + 0.08, w / 2 - 0.08]) box(g, [0.1, 0.06, d + 0.06], [dx, -0.03, 0], M.steel);
  return { g, rotors };
}

// 分体壁挂内机：返回出风口坐标（下沿）
export function wallSplit(parent, [x, y, z], { w = 0.9 } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, w - 0.24, 6, 16), M.white);
  body.rotation.z = Math.PI / 2;
  body.scale.set(1, 1, 0.85);
  body.position.set(0, 0, 0.11);
  body.castShadow = true;
  g.add(body);
  box(g, [w - 0.1, 0.02, 0.06], [0, -0.1, 0.2], mat("#cfd3d5"), { cast: false });
  const led = ball(g, 0.008, [w * 0.35, -0.02, 0.215], mat(COLORS.green, { emissive: COLORS.green, emissiveIntensity: 0 }).clone());
  return { g, led, outlet: [x, y - 0.1, z + 0.22] };
}

// 风管机（吊顶内机）：扁箱 + 送风口
export function ductedUnit(parent, [x, yFloor, z], { ceil = 2.55, slabUnder = 2.97, panel = true } = {}) {
  const top = yFloor + slabUnder;
  const g = new THREE.Group();
  g.position.set(x, top - 0.32, z);
  parent.add(g);
  box(g, [1.2, 0.26, 0.7], [0, 0.13, 0], mat("#f0f1ef", { rough: 0.5 }));
  box(g, [0.98, 0.18, 0.02], [0, 0.13, 0.36], mat("#cfd3d5"));
  for (const dx of [-0.55, 0.55]) for (const dz of [-0.3, 0.3]) cyl(g, 0.01, 0.36, [dx, 0.2, dz], M.steel, { segments: 6 });
  block(parent, [x - 0.5, yFloor + ceil, z + 0.36], [x + 0.5, top - 0.16, z + 0.8], M.white);
  block(parent, [x - 0.5, yFloor + ceil - 0.015, z + 0.4], [x + 0.5, yFloor + ceil, z + 0.76], M.dark, { cast: false });
  if (panel) {
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.02, 1.7), new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false }));
    ceiling.position.set(x, yFloor + ceil - 0.03, z + 0.25);
    parent.add(ceiling);
  }
  const led = ball(g, 0.015, [0.5, 0.2, 0.37], mat(COLORS.green, { emissive: COLORS.green, emissiveIntensity: 0 }).clone());
  return { g, led, outlet: [x, yFloor + ceil - 0.02, z + 0.58] };
}

// 多联机室内机（四面出风天花机）
export function cassette(parent, [x, yFloor, z], { ceil = 2.55 } = {}) {
  const g = new THREE.Group();
  g.position.set(x, yFloor + ceil, z);
  parent.add(g);
  box(g, [0.84, 0.3, 0.84], [0, 0.15, 0], mat("#e8eae9"));
  box(g, [0.95, 0.03, 0.95], [0, -0.01, 0], M.white);
  box(g, [0.5, 0.012, 0.5], [0, -0.03, 0], mat("#cfd3d5"), { cast: false });
  for (const [dx, dz, w, d] of [[0, 0.38, 0.6, 0.06], [0, -0.38, 0.6, 0.06], [0.38, 0, 0.06, 0.6], [-0.38, 0, 0.06, 0.6]]) box(g, [w, 0.012, d], [dx, -0.03, dz], M.dark, { cast: false });
  const led = ball(g, 0.012, [0.4, -0.03, 0.42], mat(COLORS.green, { emissive: COLORS.green, emissiveIntensity: 0 }).clone());
  return { g, led, outlets: [[x, yFloor + ceil - 0.04, z + 0.38, [0, 0, 1]], [x, yFloor + ceil - 0.04, z - 0.38, [0, 0, -1]], [x + 0.38, yFloor + ceil - 0.04, z, [1, 0, 0]], [x - 0.38, yFloor + ceil - 0.04, z, [-1, 0, 0]]] };
}

// ---------- 阀门：鼓形阀身 + 阀颈 + 安装盘；返回安装盘顶面（执行器装在上面） ----------
export function valveBody(parent, [x, y, z], { r = 0.075, along = "z" } = {}) {
  const body = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), mat("#9aa1a6", { rough: 0.35, metal: 0.6 }));
  body.scale.set(along === "x" ? 1.4 : 1, 1, along === "z" ? 1.4 : 1);
  body.position.set(x, y, z);
  body.castShadow = true;
  parent.add(body);
  cyl(parent, r * 0.27, r * 1.2, [x, y + r * 1.45, z], M.steel, { segments: 12 });
  cyl(parent, r * 0.66, 0.015, [x, y + r * 2.15, z], M.steel, { segments: 20 });
  return [x, y + r * 2.25, z];
}

// 电动执行器（开度指针）：返回 { g, pointer }
export function actuator(parent, [x, y, z]) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  box(g, [0.16, 0.13, 0.16], [0, 0.065, 0], mat("#f2f3f1", { rough: 0.5 }));
  box(g, [0.13, 0.01, 0.13], [0, 0.135, 0], mat("#d74e3b", { rough: 0.5 }));
  const pointer = new THREE.Group();
  pointer.position.set(0, 0.142, 0);
  g.add(pointer);
  box(pointer, [0.012, 0.008, 0.1], [0, 0, 0], M.dark);
  return { g, pointer };
}

// 管道上的插入式温度传感器 / 压力传感器（简化尺寸，便于在楼体比例下看见）
export function pipeSensor(parent, [x, y, z], { kind = "temp", r = 0.09, dir = [0, 1, 0] } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  parent.add(g);
  cyl(g, 0.014, 0.12, [0, r + 0.06, 0], M.steel, { segments: 10 });
  if (kind === "temp") cyl(g, 0.05, 0.07, [0, r + 0.15, 0], mat("#c9ccce", { metal: 0.6, rough: 0.35 }), { segments: 24 });
  else {
    cyl(g, 0.03, 0.16, [0, r + 0.2, 0], mat("#c9ccce", { metal: 0.7, rough: 0.3 }), { segments: 20 });
    cyl(g, 0.024, 0.04, [0, r + 0.3, 0], M.dark, { segments: 16 });
  }
  return g;
}

// 风管上的温度 / CO2 传感器盒
export function ductSensor(parent, [x, y, z], color = "#f1f1ee") {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  box(g, [0.12, 0.12, 0.06], [0, 0.06, 0], mat(color, { rough: 0.5 }));
  cyl(g, 0.008, 0.18, [0, -0.095, 0], M.steel, { segments: 8 });
  return g;
}

// 管道式热量表（heatmeter.glb）：模型里管轴沿 x、表头朝 +y，管中心在模型原点附近。
// 按管径缩放后把管轴对到管道中心线上；axis 为管道走向 "x" / "z" / "y"
export function inlineHeatMeter(parent, at, axis, pipeR) {
  const g = new THREE.Group();
  g.position.set(...at);
  parent.add(g);
  loadModel("heatmeter.glb").then((model) => {
    // 按包围盒找管中心：法兰半径 = z 向半宽，管中心高 = 底 + 法兰半径
    const b0 = new THREE.Box3().setFromObject(model);
    const flangeR = (b0.max.z - b0.min.z) / 2;
    const k = (pipeR * 1.9) / flangeR;
    const centre = new THREE.Vector3((b0.min.x + b0.max.x) / 2, b0.min.y + flangeR, (b0.min.z + b0.max.z) / 2);
    model.scale.multiplyScalar(k);
    model.position.sub(centre.multiplyScalar(k)).add(new THREE.Vector3(0, 0, 0));
    model.traverse((o) => o.isMesh && (o.castShadow = true));
    const holder = new THREE.Group();
    holder.add(model);
    if (axis === "z") holder.rotation.y = Math.PI / 2;
    if (axis === "y") holder.rotation.z = Math.PI / 2;
    g.add(holder);
  });
  return g;
}

// 冷凝水排水立管 + 地漏：从 top 一直下到 y0
export function drainRiser(parent, [x, z], top, y0 = 0.05) {
  pipe(parent, [[x, top, z], [x, y0, z]], 0.035, DRAIN);
  cyl(parent, 0.09, 0.02, [x, y0 - 0.04, z], M.dark, { segments: 20 });
}

export { pipe, cyl, box, block, ball, mat, COLORS, THREE, label };
