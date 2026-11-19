// 方案库 · 序号 4「控制系统并存」用的小件（2026-11-10 01-1 窗口，照 04 号水泵控制方案 5 的做法画，不 import 04 的文件）。
//   wtee(父组, [x, y, z], 缩放, 编号)：WTEE 中央空调三通转换器（54 × 82 × 32 mm，黑壳、白编号贴纸、两颗灯、底部绿色 4 位端子），z 是背面，正面朝父组 +z。
//     原文、产品库都没有 WTEE，画面里标「待核」，不进清单。
//   relayK(父组, [x, y, z])：切换继电器（导轨底座 + 黄色透明壳继电器 + 线圈指示灯 + 「K」字），返回 { g, set(得电) }。原文没写，待核，不进清单。
//   doorScreen(柜门 pivot, { w, h })：盖在主机控制柜门原来那块屏上的一块屏（同一个位置、同样大小），本条用它显示「现在听谁的」；返回 { mesh, set(lines) }。
//   pumpRow(ctx, { modes, inCab, sysZ })：⑥ 「带变频器的水泵台数」「水系统个数」。一排冷冻泵（复制原来 1# 冷冻泵的样子），每台头上「n# · 变频」；
//     2026-11-15 照第 3 条的口径改：每 2 台泵中间一个柜 / 箱——方式一（inCab 返回 true）是客户原有的变频柜（两台变频器 + 我们加的 75W开关电源、FQ24，不贴飞奕标），
//     方式二是新加的飞奕箱（空气开关 + 75W开关电源 + FQ24）；泵前面一排水系统（供、回水管各一支温度传感器，线接到这一排的 FQ24，接法待核）。
//     原来 FQ24 多了就在配电室 4# 柜的导轨上多画几个（4# 柜换成挂墙小柜以后放不下，也不合实际：一个变频柜只有两台变频器）。
import { THREE } from '../kit/exhibit-kit.js';
import { block, cyl, pipe, mat, M as MAT, SUP, RET } from '../kit/equipment.js';
import { screenDraw } from '../chiller-panels.js';
import { cloneVisual } from '../lib-icons.js';
import { tempSensor } from './a7-parts.js';
import { loc1, B1, PD } from './loc-tag.js'; // 牌子先写在哪（11-17）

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


// ---------- ⑥ 一排冷冻泵（带变频器的）+ 每 2 台泵一个柜 / 箱 + 一排水系统，按 LIB.qty.pumps（1～8）、LIB.qty.systems（1～4）排开 ----------
// 进 ⑥ 几帧后才建（模型都加载完了才复制得全；平时不占内存）。坐标：泵沿 x 往西排，柜 / 箱在每一对泵中间（同一排），水系统在泵的南边（sysZ）。
export const PUMP_MAX = 8, SYS_MAX = 4;
const GREEN = '#35c46a';
export function pumpRow(ctx, { modes, inCab = () => true, sysZ = 5.1, detail = () => true }) {
  const { X, world, LIB, CHWP } = ctx;
  const V3 = THREE.Vector3;
  const WR = ctx.WIRE_R ?? 0.007;
  // 间距（2026-11-12 首页嵌着框窄）：⑥ 的镜头要把主机一排也框进来，画面很宽、泵很小，原来 1.6 m 的间距在画面上只有三十来像素，「n# 变频」牌挤成一团。
  //   拉到 2.56 m（原来的 1.6 倍）；台数多了收一点，一排最长 12.5 m，8 台也不伸进配电室
  const PZ = CHWP[0].g.position.z, X0 = CHWP[0].gx, GAP = (m) => (m <= 1 ? 2.56 : Math.min(2.56, 12.5 / (m - 1)));
  const n = () => Math.max(1, Math.min(PUMP_MAX, Math.round(Number(LIB.qty?.pumps ?? 2))));
  const nSys = () => Math.max(1, Math.min(SYS_MAX, Math.round(Number(LIB.qty?.systems ?? 1))));
  const nSt = () => Math.ceil(n() / 2); // 柜 / 箱个数 = FQ24 个数：每 2 台泵一个
  const xs = (m) => Array.from({ length: m }, (_, k) => X0 - GAP(m) * k);
  const stX = (m, j) => xs(m)[2 * j] - GAP(m) / 2; // 第 j 个柜 / 箱：在第 2j、2j + 1 台泵中间（单数台的最后一台：在它西边）
  const SGAP = 4.0, sysX = (s) => X0 - 0.4 - SGAP * s; // 水系统间距 4 m（11-12 从 2.8 拉开：首页嵌着框窄，牌子叠）
  const G = new THREE.Group();
  G.userData.campusSkip = true;
  G.visible = false;
  world.add(G);
  const html = (t, h) => t.element.innerHTML !== h && (t.element.innerHTML = h);
  const BOX = mat('#d3d6d8', { rough: 0.5, metal: 0.1 });
  // 正面敞开的落地柜 / 箱（朝南 +z）：底部中心在 (0, 0, 0)
  const shell = (g, w, h, d) => {
    block(g, [-w / 2, 0, -d / 2], [w / 2, h, -d / 2 + 0.015], BOX);
    block(g, [-w / 2, 0, -d / 2], [-w / 2 + 0.015, h, d / 2], BOX);
    block(g, [w / 2 - 0.015, 0, -d / 2], [w / 2, h, d / 2], BOX);
    block(g, [-w / 2, h - 0.015, -d / 2], [w / 2, h, d / 2], BOX);
    block(g, [-w / 2 - 0.03, 0, -d / 2 - 0.03], [w / 2 + 0.03, 0.05, d / 2 + 0.03], MAT.conc);
  };
  const put = (g, name, k, [x, y, z]) => { const p = X.product(name, k); p.position.set(x, y, z); g.add(p); return p; };
  const psu75 = (g, at, k, to) => {
    try { return ctx.psu(g, at, { watt: 75, scale: k, to, io: 'real', label: false }); } catch (err) { console.warn('方案库 4 ⑥：开关电源没画出来', err); return null; }
  };
  // 方式一：客户原有的变频柜（不贴飞奕标）——上面两台变频器，下面左边我们加的 75W开关电源、FQ24，485 短线手拉手接两台变频器
  const CAB = { w: 0.6, h: 1.5, d: 0.32 }, BXH = 1.0;
  function oldCab(parent) {
    const g = new THREE.Group();
    parent.add(g);
    shell(g, CAB.w, CAB.h, CAB.d);
    const cz = -CAB.d / 2 + 0.016, zw = cz + 0.05, FY = 0.42, K = 1.8; // 产品背面的 z、柜里线的 z、FQ24 底边高、倍数
    const vfds = [-0.13, 0.13].map((x) => put(g, '变频器', 2.0, [x, 0.9, cz]));
    const FX = -0.106; // FQ24 中心 x：紧挨着电源右边（隔 6 mm；2026-11-16 照 ④ 4# 柜里「电源、FQ24 挨着」改，原来 -0.06，中间空 4.6 cm）
    put(g, 'FQ24', K, [FX, FY, cz]);
    psu75(g, [-0.2, FY + 0.129 * K / 2, cz], K, [[FX - 0.026 * K, FY + 0.102 * K, cz + 0.03]]); // 电源顶上 24V → FQ24 顶上 DC24V
    const w1 = ctx.wire(g, [[FX - 0.001 * K, FY + 0.102 * K, zw], [FX - 0.001 * K, 0.8, zw], [0.13, 0.8, zw], [0.13, 0.9, zw]], 0.005, GREEN); // 485：FQ24「下行」插头（11-17 照接线图在 x −1 mm）→ 两台变频器（手拉手）
    const w2 = ctx.wire(g, [[-0.13, 0.8, zw], [-0.13, 0.9, zw]], 0.005, GREEN); // 11-17 照规矩用 ctx.wire（原来 pipe）
    return { g, top: CAB.h, west: [vfds[0], w2] }; // west：西边那台变频器和它那一小段 485（单数台的最后一个柜只有一台泵时收起）
  }
  // 方式二：新加的飞奕箱（落地小箱，示意；③④ 里是挂墙的）——上面 FQ24，下面空气开关、75W开关电源
  function newBox(parent) {
    const g = new THREE.Group();
    parent.add(g);
    shell(g, 0.34, BXH, 0.2);
    const cz = -0.1 + 0.02, K = 2.2;
    put(g, 'FQ24', K, [0.02, 0.58, cz]);
    put(g, '4G开关', 1.8, [-0.085, 0.12, cz]); // 空气开关：产品库没有普通空开，借「4G开关」的外形（照第 3 条）
    psu75(g, [0.07, 0.12 + 0.129 * 1.8 / 2, cz], 1.8, [[0.02 - 0.026 * K, 0.58 + 0.102 * K, cz + 0.03]]);
    return { g, top: BXH, west: [] };
  }
  // 用到几台建几台（2026-11-15：一次把 8 台泵、4 个柜两种装法各一套、4 个水系统全建出来有 1700 多个网格，多数用不上）：
  //   泵、柜 / 箱、水系统都是填的数第一次用到它时才建；柜 / 箱只建当前装法那一种。first：进 ⑥ 时已经在的直接摆好，后来加的从上面落下来
  const mkPump = (k, first) => {
    const src = CHWP[0].g, g = new THREE.Group();
    src.updateMatrixWorld(true);
    G.add(g);
    const cl = cloneVisual(src, new Map());
    if (cl) (cl.position.set(0, 0, 0), cl.scale.set(1, 1, 1), (cl.visible = true), g.add(cl));
    block(g, [-0.42, 0, -0.87], [0.42, 0.125, 0.87], MAT.conc); // 基础（比原来的大一点点，免得和虚化的原基础面重合闪烁）
    const tag = X.tag(g, '', [0, 1.35, 0.55], 'tag tag-main tag-lib'); // 文字、高度在 tick 里按台数写
    const wire = pipe(g, [[0, 0.92, -0.5], [-1, 0.92, -0.5]], WR, GREEN); // 485（示意）：泵的变频器 ← 这一对泵中间的柜 / 箱；长度、方向在 tick 里摆
    return { g, tag, wire, x: xs(n())[k], s: first ? 1 : 0 };
  };
  const mkStation = (j, first) => {
    const g = new THREE.Group();
    G.add(g);
    const tag = X.tag(g, '', [0, CAB.h + 0.75, 0], 'tag tag-main tag-lib tag-rule'); // 位置、文字在 tick 里摆
    return { g, oc: null, nb: null, tag, x: stX(n(), j), s: first ? 1 : 0 };
  };
  const mkSys = (s) => {
    const g = new THREE.Group();
    g.position.set(sysX(s), 0, sysZ);
    G.add(g);
    const exits = [];
    for (const [dz, color] of [[-0.5, SUP], [0.5, RET]]) {
      pipe(g, [[-0.8, 0.95, dz], [0.8, 0.95, dz]], 0.09, color);
      for (const xx of [-0.6, 0.6]) block(g, [xx - 0.025, 0, dz - 0.05], [xx + 0.025, 0.86, dz + 0.05], MAT.steel);
      exits.push([...tempSensor(X, g, [0.15, 1.04, dz]).exit.slice(0, 2), dz]);
    }
    const tag = X.tag(g, '', [0, 0.3, 0.75], 'tag tag-main tag-lib tag-rule'); // 放在管子前面、靠下（泵和柜子的牌都在上面）；文字在 tick 里写
    return { g, tag, exits, wires: null, key: '' };
  };
  // 水系统 s 的两支温度传感器 → 第 min(s, 柜数 − 1) 个柜 / 箱里的 FQ24（接法待核）。台数、系统数、装法变了重画
  function wireSys(sl, s, m, cab) {
    const j = Math.min(s, Math.ceil(m / 2) - 1), bx = stX(m, j) + 0.1 + 0.03 * s, top = cab ? CAB.h : BXH, key = `${m}|${j}|${top}`;
    if (sl.key === key) return;
    for (const w of sl.wires ?? []) (G.remove(w), w.geometry.dispose());
    sl.key = key;
    // 11-17（01-2 走查：「一根绿线竖着冒出来，在半空拐了个弯」）：原来先升到 1.95 m 再横过去落进箱顶，箱顶上方竖着一大截、在半空拐弯。
    //   改成贴着箱 / 柜顶上面一点走（高出箱顶 8～14 cm，每个水系统、每根线错开），横平竖直落进箱顶；ctx.wire 圆弧拐角
    sl.wires = sl.exits.map(([ex, ey, dz], i) => {
      const x0 = sysX(s) + ex, y = top + 0.08 + 0.03 * s + i * 0.02, z0 = sysZ + dz, z1 = PZ - 0.06 + i * 0.05;
      return ctx.wire(G, [[x0, ey, z0], [x0, y, z0], [x0, y, z1], [bx + i * 0.012, y, z1], [bx + i * 0.012, top, z1]], WR, GREEN);
    });
  }
  const S = { slots: [], st: [], sys: [], frames: 0, hid: false, built: false };
  // 汇总牌：这一排东头（1# 泵东边，画面右边空着的地方），牌子左边对着锚点往东伸。镜头没拉近这一排时只出这一块：
  //   ⑥ 讲解条占了大半屏，全景里一台泵只有二十来像素宽，每台泵、每个柜各出一块牌会和主机一排的牌叠成一团（11-15 走查）
  const sum = X.tag(G, '', [X0 + 0.75, 0.75, PZ], 'tag tag-main tag-lib tag-rule');
  sum.center.set(0, 0.5);
  function tick(dt, mode) {
    const want = LIB.open && modes.includes(mode) && LIB.stage === 6;
    S.frames = want ? S.frames + 1 : 0;
    const live = want && S.frames >= 4; // 等几帧：模型都加载完了才复制得全
    if (live || S.hid) {
      for (const P of CHWP) if (P.g.visible === live) P.g.visible = !live;
      S.hid = live;
    }
    G.visible = live;
    const m = n(), x = xs(m), ns = nSys(), nst = Math.ceil(m / 2), cab = !!inCab(), full = !!detail(), k1 = 1 - Math.exp(-dt / 0.25), k2 = 1 - Math.exp(-dt / 0.18);
    if (live) {
      for (let k = 0; k < m; k++) S.slots[k] ??= mkPump(k, !S.built);
      for (let j = 0; j < nst; j++) {
        const st = (S.st[j] ??= mkStation(j, !S.built));
        if (cab) st.oc ??= oldCab(st.g);
        else st.nb ??= newBox(st.g);
      }
      for (let s = 0; s < ns; s++) S.sys[s] ??= mkSys(s);
      S.built = true;
    }
    S.slots.forEach((sl, k) => {
      const on = live && k < m;
      if (on && sl.s < 0.02) sl.x = x[k];
      if (on) sl.x += (x[k] - sl.x) * k1;
      sl.s += ((on ? 1 : 0) - sl.s) * k2;
      sl.g.visible = sl.s > 0.02;
      sl.g.position.set(sl.x, (1 - sl.s) * 1.3, PZ);
      sl.tag.userData.hidden = !(on && full && sl.s > 0.9);
      html(sl.tag, m >= 6 ? `<b>${k + 1}#</b>` : `<b>${k + 1}#</b> 变频`); // 6 台以上间距小，牌子只写泵号（11-12 首页嵌着框窄）
      sl.tag.position.y = 1.35 + (k % 2) * 0.25;
      // 485 示意线：从泵接到自己那个柜 / 箱（双数号泵的柜在西边，单数号的在东边）
      const dx = (k % 2 === 0 ? -1 : 1) * (GAP(m) / 2 - (cab ? CAB.w : 0.34) / 2);
      sl.wire.scale.x = Math.abs(dx);
      sl.wire.position.x = dx > 0 ? dx : 0;
    });
    S.st.forEach((st, j) => {
      const on = live && j < nst, sx = stX(m, j);
      if (on && st.s < 0.02) st.x = sx;
      if (on) st.x += (sx - st.x) * k1;
      st.s += ((on ? 1 : 0) - st.s) * k2;
      st.g.visible = st.s > 0.02;
      st.g.position.set(st.x, (1 - st.s) * 1.3, PZ);
      if (st.oc) st.oc.g.visible = cab;
      if (st.nb) st.nb.g.visible = !cab;
      const single = 2 * j + 2 > m; // 这个柜只管一台泵
      for (const o of st.oc?.west ?? []) o.visible = !single;
      st.tag.userData.hidden = !(on && full && st.s > 0.9);
      st.tag.position.y = CAB.h + 1.0 + (nst > 2 ? (j % 2) * 0.45 : 0); // 两种装法同一个高度（飞奕箱矮，按箱顶算会压着泵号牌）；3 个以上相邻的高低错开
      const pumps = single ? `${2 * j + 1}#` : `${2 * j + 1}#、${2 * j + 2}#`;
      // 两行都压在 150 像素以内：⑥ 讲解条占了大半屏，镜头被高度卡住，相邻两个柜在画面上只隔一百七八十像素
      //   3 个柜以上（5 台泵起）间距更小，缩成一行「FQ24 × 1 · 泵 n#、m#」（柜里装什么看讲解条和清单）
      html(st.tag, nst > 2 ? `<b>FQ24 × 1</b> · 泵 ${pumps}` : cab ? `${loc1(PD, `<b>原有变频柜</b> · 泵 ${pumps}`)}<br>加装 FQ24 + 75W开关电源` : `${loc1(PD, `<b>飞奕箱</b> · 泵 ${pumps}`)}<br>空开 + 75W开关电源 + FQ24`);
    });
    sum.userData.hidden = !(live && !full);
    if (live && !full) html(sum, cab ? `${loc1(PD, `<b>原有变频柜 × ${nst}</b> · 每 2 台泵一个`)}<br>加装 FQ24 + 75W开关电源` : `${loc1(PD, `<b>飞奕箱 × ${nst}</b> · 每 2 台泵一个`)}<br>空气开关 + 75W开关电源 + FQ24`);
    S.sys.forEach((sl, s) => {
      const on = live && s < ns;
      sl.g.visible = on;
      sl.tag.userData.hidden = !on;
      html(sl.tag, full ? loc1(`${B1} · 总管`, `<b>水系统 ${s + 1}</b> · 温度传感器 × 2`) : loc1(`${B1} · 总管`, `<b>水系统 ${s + 1}</b>`));
      if (on) wireSys(sl, s, m, cab);
      for (const w of sl.wires ?? []) w.visible = on;
    });
  }
  const box = () => {
    const x = xs(n()), m = n();
    return new THREE.Box3(new V3(Math.min(Math.min(...x) - 0.7, stX(m, Math.ceil(m / 2) - 1) - 0.5), 0, PZ - 0.9), new V3(Math.max(...x) + 0.7, 2.9, PZ + 0.9)); // 高度留到柜 / 箱的牌子
  };
  const sysBox = () => new THREE.Box3(new V3(sysX(nSys() - 1) - 1.0, 0, sysZ - 0.7), new V3(sysX(0) + 1.0, 2.5, sysZ + 0.7));
  return { tick, box, sysBox, n, nSt };
}
