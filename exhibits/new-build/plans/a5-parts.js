// 方案库 · 序号 5「机房群控系统」⑥ 配套数量用的「冷冻泵一排 + 水系统一排」（2026-11-11 大脑窗口，照 a3-pumps.js 的写法，只给 plans/a5.js 用，不改共用的 a3-pumps.js）。
// 进 ⑥ 后原来的 3 台冷冻泵藏起来，换成一排复制的：按 LIB.qty.pumps 台排开（1～8 台，都带变频器，头上「n# 变频」），新加的从上面落下来，减掉的缩回去。
// 两种装法（old()：方式一「原有柜子里加装」）：
//   方式一：每 2 台泵中间一个客户原有的变频柜（不贴飞奕标，正面敞开）：两台变频器 + FQ24 + 开关电源，485 短线接两台变频器，电机线（深色）接到泵电机。
//     第 1 个柜就是配电室 4# 柜（冷冻泵 1#、2#）：里面另有 FQ11 群控主控器，开关电源 120W，柜顶经网络连飞奕云平台（待核）；其余的柜子只有 FQ24，开关电源 50W（照 a3 方式一的算法：柜里 1～2 件 50W）。
//     水系统 s 的两支温度传感器接到第 min(s, 柜数 − 1) 个柜的 FQ24（接法待核）。
//   方式二：泵这边不立柜子（FQ24 都在后墙的机房群控柜里，plans/a5.js 画），水系统的温度传感器线拉回机房群控柜（toCab(s, i) 给入口的世界坐标）。
// 水系统按 LIB.qty.systems 排（1～4 个，在 sysZ 那一排）：每个一段供水（蓝）、回水（橙）总管，各装一支温度传感器（产品库模型）。
// 用法：const prow = pumpRow5(ctx, { modes: [9], old: () => 是不是方式一, sysZ: 7.3, fq11N: () => FQ11 个数, toCab: (s, i) => [x, y, z], tags: () => 泵号牌出不出, farTags: () => 变频柜、水系统的牌出不出 })；每帧 prow.tick(dt, mode)；
//   镜头 prow.view()；⑥ 那一块写 row: true。
import { THREE } from '../kit/exhibit-kit.js';
import { block, pipe, mat, M as MAT, SUP, RET } from '../kit/equipment.js';
import { waves, link, BLUE, GREEN } from '../signals.js';
import { cloneVisual } from '../lib-icons.js';
import { tempSensor } from './a7-parts.js';

export const PUMP_MAX = 8;
export const SYS_MAX = 4;

export function pumpRow5(ctx, { modes, old, sysZ, fq11N = () => 1, toCab = null, tags = () => true, farTags = () => true }) {
  const { X, world, LIB, CHWP, SIG, CLOUDV, union } = ctx;
  const V3 = THREE.Vector3;
  const WR = ctx.WIRE_R ?? 0.007;
  // 间距 11-12 拉开（首页嵌着框窄：⑥ 画面被高度卡住，原来 1.6 m 的泵间距上「n# 变频」牌挤在一起）：泵 1.6 → 2.2 m，水系统 2.8 → 3.6 m；8 台泵一排 15.4 m，到配电室西墙为止
  const PZ = CHWP[0].g.position.z, X0 = CHWP[0].gx, GAP = 2.2;
  const SZ = sysZ, SGAP = 3.6, PY = 0.95, PR = 0.09, DZ = 0.5;
  const num = (v, d, a, b) => Math.max(a, Math.min(b, Math.round(Number(v ?? d)) || d));
  const nP = () => num(LIB.qty?.pumps, 2, 1, PUMP_MAX);
  const nS = () => num(LIB.qty?.systems, 1, 1, SYS_MAX);
  const px = (k) => X0 - GAP * k;
  const sx = (s) => X0 - 0.2 - SGAP * s;
  const html = (t, h) => t.element.dataset.h !== h && ((t.element.innerHTML = h), (t.element.dataset.h = h));
  const meshes = (o) => {
    let n = 0;
    o.traverse((x) => x.isMesh && n++);
    return n;
  };
  const G = new THREE.Group();
  G.userData.campusSkip = true; // 不归到哪栋楼里（园区按坐标归楼）
  G.visible = false;
  world.add(G);
  const BOX = mat('#d3d6d8', { rough: 0.5, metal: 0.1 });

  // ---------- 方式一：客户原有的变频柜（正面敞开、朝 +z，不贴飞奕标）：底部中心在 (0, 0, 0)；第 1 个是 4# 柜，另有 FQ11 ----------
  const CW = 0.6, CH = 1.5, CD = 0.32, CZ = -CD / 2 + 0.016, CY = 0.42; // 柜宽、高、深，产品背面的 z、产品底边高
  function oldCab(j) {
    const g = new THREE.Group();
    g.visible = false;
    block(g, [-CW / 2, 0, -CD / 2], [CW / 2, CH, -CD / 2 + 0.015], BOX);
    block(g, [-CW / 2, 0, -CD / 2], [-CW / 2 + 0.015, CH, CD / 2], BOX);
    block(g, [CW / 2 - 0.015, 0, -CD / 2], [CW / 2, CH, CD / 2], BOX);
    block(g, [-CW / 2, CH - 0.015, -CD / 2], [CW / 2, CH, CD / 2], BOX);
    block(g, [-CW / 2 - 0.03, 0, -CD / 2 - 0.03], [CW / 2 + 0.03, 0.05, CD / 2 + 0.03], MAT.conc);
    for (const x of [-0.13, 0.13]) {
      const p = X.product('变频器', 2.0);
      p.position.set(x, 0.9, CZ);
      g.add(p);
    }
    const fq = X.product('FQ24', 1.8);
    fq.position.set(-0.19, CY, CZ);
    g.add(fq);
    const zw = CZ + 0.05;
    pipe(g, [[-0.19, CY + 0.17, zw], [-0.19, 0.8, zw], [0.13, 0.8, zw], [0.13, 0.9, zw]], 0.005, GREEN); // 485：FQ24 → 两台变频器（手拉手）
    pipe(g, [[-0.13, 0.8, zw], [-0.13, 0.9, zw]], 0.005, GREEN);
    const to = [[-0.19, CY, CZ + 0.03]];
    if (j === 0) { // 4# 柜：FQ11 在 FQ24 右边，两件之间一段短网线（组网方式待核），柜顶经网络上云（待核）
      const f11 = X.product('FQ11', 1.8);
      f11.position.set(-0.05, CY, CZ);
      g.add(f11);
      pipe(g, [[-0.16, CY - 0.01, zw], [-0.16, CY - 0.05, zw], [-0.05, CY - 0.05, zw], [-0.05, CY - 0.01, zw]], 0.004, '#33507a');
      to.push([-0.05, CY, CZ + 0.03]);
    }
    if (typeof ctx.psu === 'function') {
      try {
        ctx.psu(g, [0.19, 0.18, CZ - 0.002], { watt: 75, scale: 1.8, to }); // 75W开关电源（11-12 只用产品库 30W / 75W 两款），和柜里产品一样 1.8 倍；不跟步骤键：牌子跟着柜子显示
      } catch (err) {
        console.warn('方案库 5 ⑥：开关电源没画出来', err);
      }
    }
    const tip = new THREE.Object3D();
    tip.position.set(0.12, CH + 0.05, -0.05);
    g.add(tip);
    const tag = X.tag(g, '', [0, CH + 0.6, 0], 'tag tag-main tag-lib tag-rule');
    return { g, tag, tip };
  }

  // ---------- 水系统（建一次；温度传感器用产品库模型，模型加载完再摆） ----------
  const SYS = Array.from({ length: SYS_MAX }, (_, s) => {
    const g = new THREE.Group();
    g.position.set(sx(s), 0, SZ);
    g.visible = false;
    G.add(g);
    for (const [dz, color] of [[-DZ, SUP], [DZ, RET]]) {
      pipe(g, [[-0.8, PY, dz], [0.8, PY, dz]], PR, color);
      for (const x of [-0.6, 0.6]) block(g, [x - 0.025, 0, dz - 0.05], [x + 0.025, PY - PR, dz + 0.05], MAT.steel); // 管架
    }
    const tag = X.tag(g, `<b>水系统 ${s + 1}</b>`, [0, 2.1 + (s % 2) * 0.3, 0], 'tag tag-main tag-lib tag-rule');
    const ex = [-DZ, DZ].map((dz) => {
      const t = tempSensor(X, g, [0.15, PY + PR, dz]);
      return t.exit;
    });
    return { g, s, tag, ex, wOld: null, wNew: null };
  });
  // 方式一：接到第 k 个变频柜顶（台数、系统数变了重画）
  function wireOld(sl, k) {
    const want = `${nP()}|${k}`;
    if (sl.wOld?.key === want) return sl.wOld;
    if (sl.wOld) for (const m of sl.wOld.objs) G.remove(m), m.geometry.dispose();
    const bx = px(2 * k) - GAP / 2;
    const objs = sl.ex.map(([ex, ey], i) => {
      const dz = i ? DZ : -DZ, x0 = sx(sl.s) + ex - 0.05, y = 1.7 + i * 0.05, zx = PZ - 0.04 + i * 0.08;
      return pipe(G, [[x0 + 0.06, ey, SZ + dz], [x0, ey, SZ + dz], [x0, y, SZ + dz], [x0, y, zx], [bx, y, zx], [bx, CH, zx]], WR, GREEN);
    });
    return (sl.wOld = { key: want, objs });
  }
  // 方式二：拉回后墙的机房群控柜（入口坐标不变，建一次）
  function wireNew(sl) {
    if (sl.wNew || !toCab) return sl.wNew;
    const objs = sl.ex.map(([ex, ey], i) => {
      const dz = i ? DZ : -DZ, x0 = sx(sl.s) + ex - 0.05, [tx, ty, tz] = toCab(sl.s, i), y = 2.3 + sl.s * 0.08 + i * 0.04;
      return pipe(G, [[x0 + 0.06, ey, SZ + dz], [x0, ey, SZ + dz], [x0, y, SZ + dz], [tx, y, SZ + dz], [tx, y, tz], [tx, ty, tz]], WR, GREEN);
    });
    return (sl.wNew = { objs });
  }

  // ---------- 冷冻泵（进 ⑥ 几帧后复制：模型都加载完了才复制得全） ----------
  const S = { pumps: null, sig: 0, frames: 0, hid: false };
  let up = null;
  function build() {
    const sig = meshes(CHWP[0].g);
    if (S.pumps && S.sig === sig) return;
    for (const sl of S.pumps ?? []) G.remove(sl.g);
    S.sig = sig;
    S.pumps = Array.from({ length: PUMP_MAX }, (_, k) => {
      const g = new THREE.Group();
      G.add(g);
      const src = CHWP[0].g;
      src.updateMatrixWorld(true);
      const cl = cloneVisual(src, new Map());
      if (cl) (cl.position.set(0, 0, 0), cl.scale.set(1, 1, 1), (cl.visible = true), g.add(cl));
      block(g, [-0.42, 0, -0.87], [0.42, 0.125, 0.87], MAT.conc);
      const tag = X.tag(g, `<b>${k + 1}#</b> 变频`, [0, 1.05 + (k % 2) * 0.42, 0.55], 'tag tag-main tag-lib');
      // 方式一：泵 ← 原有变频柜里的变频器（电机线，深色）；柜子在偶数号泵（0 起）的西边
      const mx = k % 2 === 0 ? -(GAP / 2 - CW / 2) : GAP / 2 - CW / 2;
      const mot = pipe(g, [[mx, 0.95, 0], [0.09, 0.95, 0], [0.09, 0.95, 0.55], [0.09, 0.62, 0.55]], 0.011, '#2b2f33');
      mot.visible = false;
      let oc = null;
      if (k % 2 === 0) {
        oc = oldCab(k / 2);
        oc.g.position.set(-GAP / 2, 0, 0);
        g.add(oc.g);
      }
      return { g, x: X0 - GAP * Math.min(k, 1), s: k < 2 ? 1 : 0, tag, mot, oc };
    });
    const first = S.pumps[0].oc;
    up = { wv: waves(first.g, first.tip.position.toArray(), { size: 0.3 }), ln: link(SIG, first.tip, CLOUDV, { color: BLUE, lift: 0.9, dots: 4, speed: 0.45, opacity: 0.9, near: 0.04, far: 0.16 }) };
  }

  function tick(dt, mode) {
    const want = LIB.open && modes.includes(mode) && !!LIB.plan?.stages?.[LIB.stage]?.row;
    S.frames = want ? S.frames + 1 : 0;
    if (want && S.frames === 4) build();
    const live = !!(want && S.pumps && S.frames >= 4);
    if (live || S.hid) { // 只在自己藏过原来的泵时才还原（几条方案各有一排，不能互相把对方藏起来的泵又显示出来）
      for (const P of CHWP) if (P.g.visible === live) P.g.visible = !live;
      S.hid = live;
    }
    G.visible = live;
    const isOld = !!old();
    const n = nP(), ns = nS(), nCab = Math.ceil(n / 2);
    S.pumps?.forEach((sl, k) => {
      const on = live && k < n;
      if (on && sl.s < 0.02) sl.x = px(k); // 新加的一台：直接在自己的位置落下来
      if (on) sl.x += (px(k) - sl.x) * (1 - Math.exp(-dt / 0.25));
      sl.s += ((on ? 1 : 0) - sl.s) * (1 - Math.exp(-dt / 0.18));
      sl.g.visible = sl.s > 0.02;
      sl.g.position.set(sl.x, (1 - sl.s) * 1.3, PZ);
      sl.tag.userData.hidden = !(on && sl.s > 0.9 && tags()); // 泵号牌：只在看水泵一排时出（远看主机一排时挤成一团）
      html(sl.tag, n > 5 ? `<b>${k + 1}#</b>` : `<b>${k + 1}#</b> 变频`); // 泵多了只写号
      sl.mot.visible = on && isOld;
      if (!sl.oc) return;
      const j = k / 2, single = k + 1 >= n;
      sl.oc.g.visible = isOld;
      sl.oc.tag.userData.hidden = !(on && sl.s > 0.9 && isOld && farTags());
      const pumpsOf = single ? `泵 ${k + 1}#` : `泵 ${k + 1}#、${k + 2}#`;
      const cmp = n > 4 || nS() > 2; // 泵多了：短牌，相邻的高低错开（照 a3-pumps.js 的 compact）
      sl.oc.tag.position.y = CH + (cmp ? 0.35 + (j % 2) * 0.3 : 0.6);
      if (isOld) html(sl.oc.tag, cmp ? (j === 0 ? `<b>4# 柜</b> FQ11 + FQ24` : `<b>FQ24 × 1</b>`) : j === 0 ? `<b>原有 4# 柜</b> · ${pumpsOf}<br>FQ11 × ${fq11N()} + FQ24 × 1 · 75W开关电源` : `<b>原有变频柜</b> · ${pumpsOf}<br>FQ24 × 1 · 75W开关电源`);
    });
    if (up) {
      const u = live && isOld ? 1 : 0;
      up.wv(dt, u, X.camera);
      up.ln(dt, u, X.camera);
    }
    SYS.forEach((sl, s) => {
      const on = live && s < ns;
      sl.g.visible = on;
      sl.tag.userData.hidden = !(on && farTags()); // 只看主机一排 / 客房时收起（会被底部面板切成半截）
      if (on && isOld) wireOld(sl, Math.min(s, nCab - 1));
      if (on && !isOld) wireNew(sl);
      for (const m of sl.wOld?.objs ?? []) m.visible = on && isOld;
      for (const m of sl.wNew?.objs ?? []) m.visible = on && !isOld;
    });
  }

  // 镜头：按现在的台数、系统数取景（数一变，plan-library.js 重新取景）
  const box = () => {
    const xs = Array.from({ length: nP() }, (_, k) => px(k));
    const x0 = Math.min(Math.min(...xs) - 1.1, sx(nS() - 1) - 1.0);
    return union(new THREE.Box3(new V3(x0, 0, Math.min(SZ, PZ) - 0.9), new V3(Math.max(...xs) + 1.1, old() ? CH + 0.6 : 2.6, Math.max(SZ, PZ) + 0.9)));
  };
  const view = () => ({ box: box(), dir: [0.15, 0.62, 1] });
  return { tick, view, box, n: nP };
}
