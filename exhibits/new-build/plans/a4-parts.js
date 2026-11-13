// 方案库 · 序号 4「控制系统并存」用的小件（2026-11-10 01-1 窗口，照 04 号水泵控制方案 5 的做法画，不 import 04 的文件）。
//   wtee(父组, [x, y, z], 缩放, 编号)：WTEE 中央空调三通转换器（54 × 82 × 32 mm，黑壳、白编号贴纸、两颗灯、底部绿色 4 位端子），z 是背面，正面朝父组 +z。
//     原文、产品库都没有 WTEE，画面里标「待核」，不进清单。
//   relayK(父组, [x, y, z])：切换继电器（导轨底座 + 黄色透明壳继电器 + 线圈指示灯 + 「K」字），返回 { g, set(得电) }。原文没写，待核，不进清单。
//   doorScreen(柜门 pivot, { w, h })：盖在主机控制柜门原来那块屏上的一块屏（同一个位置、同样大小），本条用它显示「现在听谁的」；返回 { mesh, set(lines) }。
//   pumpRow(ctx, { modes })：⑥ 「带变频器的水泵台数」一排冷冻泵（复制原来 1# 冷冻泵的样子），每台头上「n# · 变频」；FQ24 装在原有集控箱里，这里不另画箱子。
import { THREE } from '../kit/exhibit-kit.js';
import { block, cyl, mat, M as MAT } from '../kit/equipment.js';
import { screenDraw } from '../chiller-panels.js';
import { cloneVisual } from '../lib-icons.js';

const FONT = '"PingFang SC","Microsoft YaHei",sans-serif';

function canvasMesh(w, h, px, draw, { basic = true } = {}) {
  const cv = document.createElement('canvas');
  cv.width = px;
  cv.height = Math.round((px * h) / w);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const m = basic ? new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  const redraw = (fn = draw) => (fn(cv.getContext('2d'), cv.width, cv.height), (tex.needsUpdate = true));
  redraw();
  return { mesh, redraw };
}

const LED_ON = new THREE.MeshBasicMaterial({ color: '#52f07a', toneMapped: false });
export function wtee(parent, [x, y, z], s = 0.8, n = '1#') {
  const W = 0.054 * s, H = 0.082 * s, D = 0.032 * s;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  block(g, [-W / 2, -H / 2, 0], [W / 2, H / 2, D], mat('#1f2326', { rough: 0.45 }));
  const face = canvasMesh(W * 0.8, H * 0.42, 96, (c, cw, ch) => {
    c.fillStyle = '#f2f2ee';
    c.fillRect(0, 0, cw, ch * 0.55);
    c.fillStyle = '#c8302b';
    c.font = `bold ${ch * 0.36}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(n, cw / 2, ch * 0.28);
    c.fillStyle = '#1f2326';
    c.fillRect(0, ch * 0.55, cw, ch * 0.45);
    c.fillStyle = '#d9dde0';
    c.font = `bold ${ch * 0.26}px ${FONT}`;
    c.fillText('WTEE', cw / 2, ch * 0.78);
  }, { basic: false });
  face.mesh.position.set(0, H * 0.06, D + 0.0006);
  g.add(face.mesh);
  for (const dx of [-W * 0.2, W * 0.2]) {
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.0022, 10), LED_ON);
    l.position.set(dx, H / 2 - 0.006, D + 0.0007);
    g.add(l);
  }
  block(g, [-W / 2 + 0.002, -H / 2, D * 0.45], [W / 2 - 0.002, -H / 2 + 0.011, D + 0.002], mat('#2f9a4a', { rough: 0.5 })); // 底部绿色 4 位端子
  for (let i = 0; i < 4; i++) cyl(g, 0.0015, 0.001, [-W * 0.33 + i * W * 0.22, -H / 2 + 0.0055, D + 0.0026], MAT.steel, { axis: 'z', segments: 8 });
  return { g, W, H, D };
}

export function relayK(parent, [x, y, z]) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  block(g, [-0.014, -0.036, 0], [0.014, 0.036, 0.022], mat('#3a3f44', { rough: 0.5 })); // 导轨底座
  for (const yy of [-0.03, 0.03]) for (const dx of [-0.007, 0.007]) cyl(g, 0.0022, 0.002, [dx, yy, 0.0225], MAT.steel, { axis: 'z', segments: 8 });
  const shell = new THREE.MeshStandardMaterial({ color: '#e7c34a', roughness: 0.25, transparent: true, opacity: 0.88 });
  block(g, [-0.012, -0.022, 0.022], [0.012, 0.022, 0.05], shell);
  const k = canvasMesh(0.016, 0.016, 64, (c, cw, ch) => {
    c.clearRect(0, 0, cw, ch);
    c.fillStyle = '#2b2f33';
    c.font = `bold ${ch * 0.8}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('K', cw / 2, ch * 0.55);
  }, { basic: false });
  k.mesh.material.transparent = true;
  k.mesh.position.set(0, -0.004, 0.0506);
  g.add(k.mesh);
  const ledM = new THREE.MeshStandardMaterial({ color: '#3a1410', emissive: '#ff4a3a', emissiveIntensity: 0, roughness: 0.4 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.003, 10, 8), ledM);
  led.position.set(0, 0.015, 0.051);
  g.add(led);
  return { g, set: (on) => (ledM.emissiveIntensity = on ? 2.2 : 0, ledM.color.set(on ? '#ff6a5a' : '#3a1410')) };
}

// 主机控制柜门上的屏（chiller-panels.js controlDoor 那块：门板坐标 [0.52 w, 0.66 h]，0.185 × 0.128）：盖一块同样大小的，本条自己画
export function doorScreen(pivot, { w, h }) {
  let last = '';
  const s = canvasMesh(0.185, 0.128, 420, () => {});
  s.mesh.position.set(w * 0.52, h * 0.66, 0.0252);
  pivot.add(s.mesh);
  return {
    mesh: s.mesh,
    set(lines) {
      const key = JSON.stringify(lines);
      if (key === last) return;
      last = key;
      s.redraw(screenDraw(lines));
    },
  };
}

// ---------- ⑥ 一排冷冻泵（带变频器的），按 LIB.qty.pumps 排开，1～8 台 ----------
export const PUMP_MAX = 8;
export function pumpRow(ctx, { modes }) {
  const { X, world, LIB, CHWP } = ctx;
  // 间距（2026-11-12 首页嵌着框窄）：⑥ 的镜头要把配电室 4# 柜也框进来，画面很宽、泵很小，原来 1.6 m 的间距在画面上只有三十来像素，「n# 变频」牌挤成一团。
  //   拉到 2.56 m（原来的 1.6 倍）；台数多了收一点，一排最长 12.5 m，8 台也不伸进配电室
  const PZ = CHWP[0].g.position.z, X0 = CHWP[0].gx, GAP = (m) => (m <= 1 ? 2.56 : Math.min(2.56, 12.5 / (m - 1)));
  const n = () => Math.max(1, Math.min(PUMP_MAX, Math.round(Number(LIB.qty?.pumps ?? 2))));
  const xs = (m) => Array.from({ length: m }, (_, k) => X0 - GAP(m) * k);
  const G = new THREE.Group();
  G.userData.campusSkip = true;
  G.visible = false;
  world.add(G);
  const S = { slots: null, frames: 0, hid: false };
  function build() {
    const src = CHWP[0].g;
    src.updateMatrixWorld(true);
    S.slots = Array.from({ length: PUMP_MAX }, (_, k) => {
      const g = new THREE.Group();
      G.add(g);
      const cl = cloneVisual(src, new Map());
      if (cl) (cl.position.set(0, 0, 0), cl.scale.set(1, 1, 1), (cl.visible = true), g.add(cl));
      block(g, [-0.42, 0, -0.87], [0.42, 0.125, 0.87], MAT.conc); // 基础（比原来的大一点点，免得和虚化的原基础面重合闪烁）
      const tag = X.tag(g, '', [0, 1.35 + (k % 2) * 0.25, 0.55], 'tag tag-main tag-lib'); // 11-12 从 1.05 抬高：和前面一排的水系统牌拉开；文字在 tick 里按台数写
      return { g, tag, x: X0 - GAP(2) * Math.min(k, 1), s: k < 2 ? 1 : 0 };
    });
  }
  function tick(dt, mode) {
    const want = LIB.open && modes.includes(mode) && LIB.stage === 6;
    S.frames = want ? S.frames + 1 : 0;
    if (want && S.frames === 4 && !S.slots) build();
    const live = !!(want && S.slots && S.frames >= 4);
    if (live || S.hid) {
      for (const P of CHWP) if (P.g.visible === live) P.g.visible = !live;
      S.hid = live;
    }
    G.visible = live;
    if (!S.slots) return;
    const m = n(), x = xs(m);
    S.slots.forEach((sl, k) => {
      const on = live && k < m;
      if (on && sl.s < 0.02) sl.x = x[k];
      if (on) sl.x += (x[k] - sl.x) * (1 - Math.exp(-dt / 0.25));
      sl.s += ((on ? 1 : 0) - sl.s) * (1 - Math.exp(-dt / 0.18));
      sl.g.visible = sl.s > 0.02;
      sl.g.position.set(sl.x, (1 - sl.s) * 1.3, PZ);
      sl.tag.userData.hidden = !(on && sl.s > 0.9);
      const txt = m >= 6 ? `<b>${k + 1}#</b>` : `<b>${k + 1}#</b> 变频`; // 6 台以上间距小，牌子只写泵号（11-12 首页嵌着框窄）
      if (sl.tag.element.innerHTML !== txt) sl.tag.element.innerHTML = txt;
    });
  }
  const box = () => {
    const x = xs(n());
    return new THREE.Box3(new THREE.Vector3(Math.min(...x) - 0.7, 0, PZ - 0.9), new THREE.Vector3(Math.max(...x) + 0.7, 1.6, PZ + 0.9));
  };
  return { tick, box, n };
}
