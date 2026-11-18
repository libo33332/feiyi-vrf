// 方案库 · 03 第 7 条（129 定频泵增加变频器）⑤ 配套数量用的「水泵一排 + 柜子 + 水系统一列」（2026-11-12 01-2 号窗口，照 04 的 plans/p1-row.js 改成屋面上的布置，只给 c7.js 用）。
// 进 ⑤ 几帧后，屋面原来两台冷冻水泵藏起来，换成一排复制的：按 LIB.qty.pumps 台沿 x 排开（1～8 台；2 台正好在原来的位置，多了整排往中间挪、间距收紧；新加的从上面落下来）；
//   前 LIB.qty.duty 台是常用泵（彩色、带变频器），后面的是备用泵（灰色、定频，FQ24 管启停）。
// 泵北边一排柜子（正面敞开朝南）：每 4 台泵一个柜（rowCabs），柜里放这几台常用泵的变频器、FQ24（每 2 台水泵一个，总数 = c7.js 的 COUNT）、75W开关电源；
//   方式一叫「原有启动柜」，方式二叫「新变频柜」。电机线（深色）从柜顶接到每台常用泵的电机（电机在泵的北头）。
// 泵一排东边竖着排水系统（1～4 个，按 LIB.qty.systems）：每个一段供水、回水管，各装一支温度传感器，485 线（绿）接到第 min(s, 柜数 − 1) 个柜的第一个 FQ24。
// 柜子、水系统第一次进 ⑤ 时才建。用法：const row = mountC7Row(ctx, { modes: [14], count: COUNT, old: () => 方式一? })；每帧 row.tick(dt, mode)；镜头 VIEW.xx = row.view；⑤ 那一块写 row: true。
import { THREE } from '../kit/exhibit-kit.js';
import { block, pipe, mat, M as MAT, SUP, RET } from '../kit/equipment.js';

export const PUMP_MAX = 8;
export const SYS_MAX = 4;
export const PER_CAB = 4; // 画成每个柜管 4 台泵（示意）
export const rowCabs = (pumps) => Math.ceil(Math.max(1, Math.min(PUMP_MAX, Math.round(Number(pumps) || 1))) / PER_CAB);

export function mountC7Row(ctx, { modes, count, old = () => false }) {
  const { X, world, LIB, PUMPS, ROOF, PZ, PXS, ptBox, union, GREEN, cloneVisual } = ctx;
  const V3 = THREE.Vector3;
  const WR = ctx.WIRE_R ?? 0.007;
  const CZ = 1.9, CW = 1.2, CH = 1.5, CD = 0.36; // 柜子的 z（泵北边，正面朝南）、宽、高、深
  const DZ = 0.22, PY = 0.95, PR = 0.08; // 水系统：供回水管间距、管高（离屋面）、管半径
  const sz = (s) => PZ - 0.45 - 0.75 * s; // 第 s 个水系统的 z（从泵那一排往北排）
  const DARK = '#2b2f33';
  const nP = () => Math.max(1, Math.min(PUMP_MAX, Math.round(Number(LIB.qty?.pumps ?? 2))));
  const nD = () => Math.max(0, Math.min(nP(), Math.round(Number(LIB.qty?.duty ?? 1))));
  const nS = () => Math.max(1, Math.min(SYS_MAX, Math.round(Number(LIB.qty?.systems ?? 1))));
  // 泵的 x：2 台以内在原来的位置（1# 在西、2# 在东）；多了间距收到 1.3 m、整排以 x -1.5 为中心
  const gap = (n) => (n <= 2 ? PXS[1] - PXS[0] : 1.3);
  const px = (n) => Array.from({ length: n }, (_, k) => (n <= 2 ? PXS[0] : -1.5 - (gap(n) * (n - 1)) / 2) + gap(n) * k);
  const cabX = (n, c) => {
    const xs = px(n).slice(c * PER_CAB, c * PER_CAB + PER_CAB);
    return (Math.max(...xs) + Math.min(...xs)) / 2;
  };
  const colX = (n) => Math.max(px(n)[n - 1] + 2.0, 2.0); // 水系统那一列的 x：最东边那台泵再往东 2 m（不压屋面右列模块）
  const html = (t, h) => {
    if (t.element.dataset.h !== h) (t.element.innerHTML = h), (t.element.dataset.h = h);
  };
  const G = new THREE.Group();
  G.userData.lib = modes; // 方案库自己的件：虚化时不碰
  G.visible = false;
  world.add(G);
  const BOX = mat('#d3d6d8', { rough: 0.5, metal: 0.1 }), PLATE = mat('#eef0ee', { rough: 0.6 });

  // ---------- 柜子（最多 2 个）：正面敞开朝南；上排 4 个变频器位、下排 2 个 FQ24 + 75W开关电源 ----------
  const VX = [-0.42, -0.14, 0.14, 0.42], FX = [-0.36, -0.2];
  let CABS = [], SYS = [];
  const makeCabs = () => Array.from({ length: Math.ceil(PUMP_MAX / PER_CAB) }, () => {
    const g = new THREE.Group();
    g.visible = false;
    G.add(g);
    const zb = -CD / 2;
    block(g, [-CW / 2, 0, zb], [CW / 2, CH, zb + 0.015], BOX); // 背板
    block(g, [-CW / 2 + 0.03, 0.05, zb + 0.015], [CW / 2 - 0.03, CH - 0.05, zb + 0.022], PLATE); // 安装板
    block(g, [-CW / 2, 0, zb], [-CW / 2 + 0.015, CH, CD / 2], BOX);
    block(g, [CW / 2 - 0.015, 0, zb], [CW / 2, CH, CD / 2], BOX);
    block(g, [-CW / 2, CH - 0.015, zb], [CW / 2, CH, CD / 2], BOX);
    block(g, [-CW / 2 - 0.03, 0, zb - 0.03], [CW / 2 + 0.03, 0.05, CD / 2 + 0.03], MAT.conc);
    const zp = zb + 0.024;
    const vfds = VX.map((x) => {
      const p = X.product('变频器', 1.5);
      p.position.set(x, 0.75, zp);
      g.add(p);
      return p;
    });
    const fqs = FX.map((x) => {
      const p = X.product('FQ24', 1.6);
      p.position.set(x, 0.3, zp);
      g.add(p);
      return p;
    });
    // 485（绿）：第一个 FQ24 → 这个柜里的变频器（手拉手，示意）；按这个柜里有几台变频器显示几段
    const bus = VX.map((x, i) => pipe(g, i ? [[VX[i - 1], 0.69, zp + 0.04], [x, 0.69, zp + 0.04], [x, 0.75, zp + 0.04]] : [[FX[0], 0.46, zp + 0.04], [FX[0], 0.69, zp + 0.04], [x, 0.69, zp + 0.04], [x, 0.75, zp + 0.04]], 0.005, GREEN));
    try {
      ctx.psu(g, [0.3, 0.35, zp], { to: FX.map((x) => [x, 0.3, zp + 0.03]), scale: 1.5, label: false }); // 75W开关电源，和这一排的产品一样放大 1.5 倍
    } catch (err) {
      console.warn('方案库 c7 ⑤：柜里的开关电源没画出来', err);
    }
    const tag = X.tag(g, '', [0, CH + 0.45, 0], 'tag tag-main tag-lib tag-rule');
    return { g, vfds, fqs, bus, tag };
  });

  // ---------- 水系统：一段供水、回水管，各一支温度传感器（产品库模型） ----------
  const makeSys = () => Array.from({ length: SYS_MAX }, (_, s) => {
    const g = new THREE.Group();
    g.visible = false;
    G.add(g);
    const sens = [];
    for (const [dz, color] of [[-DZ, SUP], [DZ, RET]]) {
      pipe(g, [[-0.6, PY, dz], [0.6, PY, dz]], PR, color);
      for (const x of [-0.45, 0.45]) block(g, [x - 0.025, 0, dz - 0.05], [x + 0.025, PY - PR, dz + 0.05], MAT.steel); // 管架
      const t = new THREE.Group();
      t.position.set(0.15, PY + PR, dz);
      t.add(X.product('温度传感器', 1.4));
      g.add(t);
      sens.push({ dz, exit: [0.15, PY + PR + 0.32, dz] });
    }
    const tag = X.tag(g, '', [0.75, 1.15, 0], 'tag tag-main tag-lib tag-rule'); // 放在管子东边
    tag.center.set(0, 0.5); // 牌子左边对着管子东头往右排（11-18 bbx-03b：原来居中挂，左半截压在西头的「供水」小牌上）
    // 供水牌在管子上方、回水牌在管子下方：两张都放上方时（两根管只隔 0.44 m）从 ⑤ 的视角看贴在一起（11-12 嵌在首页 1100 宽查到）。
    //   右边对着管子西头往左排（11-18：不和东边的「水系统 1」牌碰）
    const sub = [['供水', -DZ, PY + 0.2], ['回水', DZ, PY - 0.3]].map(([n, dz, y]) => { const t = X.tag(g, n, [-0.7, y, dz], 'tag tag-main tag-lib'); t.center.set(1, 0.5); return t; });
    return { g, s, tag, sub, sens };
  });

  // ---------- 水泵（进 ⑤ 几帧后复制：模型都加载完了才复制得全） ----------
  const meshes = (o) => {
    let n = 0;
    o.traverse((x) => x.isMesh && n++);
    return n;
  };
  const S = { pumps: null, sig: 0, frames: 0, hid: false, key: '' };
  // 2 台以上（11-18 起，原来 3 台以上）：每台一张小牌会横着挤在一起（11-12 嵌在首页 1100 / 800 宽查到），合成整排一张：「1#～3# 泵 · 变频 / 4# 泵 · 备用 定频」（常用泵彩色、备用泵灰色，画面上分得出）
  const rowTag = X.tag(G, '', [0, ROOF + 1.25, PZ + 0.55], 'tag tag-main tag-lib');
  const rng = (a, b) => (a === b ? `${a}#` : `${a}#～${b}#`);
  function build() {
    if (!CABS.length) (CABS = makeCabs()), (SYS = makeSys());
    const sig = meshes(PUMPS[0].g) + meshes(PUMPS[1].g);
    if (S.pumps && S.sig === sig) return;
    for (const sl of S.pumps ?? []) G.remove(sl.g);
    S.sig = sig;
    S.pumps = Array.from({ length: PUMP_MAX }, (_, k) => {
      const g = new THREE.Group();
      G.add(g);
      // 运行泵（彩色）、备用泵（灰色）各复制一台，按哪台是备用切换
      const [runCl, stbCl] = [PUMPS[0].g, PUMPS[1].g].map((src) => {
        src.updateMatrixWorld(true);
        const cl = cloneVisual(src, new Map());
        if (cl) cl.position.set(0, 0, 0), cl.scale.set(1, 1, 1), (cl.visible = true), g.add(cl);
        return cl;
      });
      block(g, [-0.4, 0, -0.85], [0.4, 0.12, 0.85], MAT.conc);
      const tag = X.tag(g, '', [0, 1.25, 0.55], 'tag tag-main tag-lib');
      return { g, x: PXS[Math.min(k, 1)], s: 0, tag, runCl, stbCl };
    });
  }
  // 线（电机线、温度传感器的 485 线）：台数、常用数、系统数变了重画
  const LINES = new THREE.Group();
  G.add(LINES);
  function rewire(n, nd, ns) {
    const key = `${n}|${nd}|${ns}`;
    if (S.key === key) return;
    S.key = key;
    for (const m of [...LINES.children]) LINES.remove(m), m.geometry.dispose();
    const xs = px(n), nc = rowCabs(n);
    // 电机线：柜顶（这台泵在柜里那个变频器位的上方）→ 往上 → 往南到泵的电机（电机在泵的北头）→ 下到接线盒
    for (let k = 0; k < nd; k++) {
      const c = Math.floor(k / PER_CAB), vx = cabX(n, c) + VX[k % PER_CAB], y = ROOF + 1.85 + (k % 2) * 0.06;
      pipe(LINES, [[vx, ROOF + CH, CZ - 0.05], [vx, y, CZ - 0.05], [vx, y, CZ + 0.45], [xs[k] + 0.1, y, CZ + 0.45], [xs[k] + 0.1, y, PZ - 0.65], [xs[k] + 0.1, ROOF + 0.62, PZ - 0.65]], 0.011, DARK);
    }
    // 温度传感器的 485 线：出线口 → 往上 → 沿 z 到柜子后面 → 往西横到柜子 → 下到柜顶（接第一个 FQ24）
    const cx = colX(n);
    for (let s = 0; s < ns; s++) {
      const c = Math.min(s, nc - 1), tx = cabX(n, c) + FX[0] + 0.03 * s;
      SYS[s].sens.forEach(({ dz, exit }, i) => {
        const x0 = cx + exit[0], z0 = sz(s) + dz, y = ROOF + 1.7 + i * 0.05 + s * 0.1, zc = CZ - 0.1 - i * 0.04;
        pipe(LINES, [[x0, ROOF + exit[1], z0], [x0, y, z0], [x0, y, zc], [tx, y, zc], [tx, ROOF + CH, zc]], WR, GREEN);
      });
    }
  }

  function tick(dt, mode) {
    const want = LIB.open && modes.includes(mode) && !!LIB.plan?.stages?.[LIB.stage]?.row;
    S.frames = want ? S.frames + 1 : 0;
    if (want && S.frames === 4) build();
    const live = !!(want && S.pumps && S.frames >= 4);
    if (live || S.hid) { // 只在自己藏过原来的泵时才还原
      for (const P of PUMPS) if (P.g.visible === live) P.g.visible = !live;
      S.hid = live;
    }
    G.visible = live;
    if (!live) return;
    const n = nP(), nd = nD(), ns = nS(), xs = px(n), nc = rowCabs(n), isOld = !!old();
    const N = count({ pumps: n, duty: nd, systems: ns });
    rewire(n, nd, ns);
    S.pumps.forEach((sl, k) => {
      const on = k < n;
      if (on && sl.s < 0.02) sl.x = xs[k]; // 新加的一台：直接在自己的位置落下来
      if (on) sl.x += (xs[k] - sl.x) * (1 - Math.exp(-dt / 0.25));
      sl.s += ((on ? 1 : 0) - sl.s) * (1 - Math.exp(-dt / 0.18));
      sl.g.visible = sl.s > 0.02;
      sl.g.position.set(sl.x, ROOF + (1 - sl.s) * 1.4, PZ);
      sl.tag.userData.hidden = !(on && sl.s > 0.9 && n <= 1); // 2 台起合成整排一张（11-18 bbx-03b：两台泵只隔 1.7 m，⑤ 远景里两张小牌左右叠一半）
      const sb = k >= nd;
      if (sl.runCl) sl.runCl.visible = !sb;
      if (sl.stbCl) sl.stbCl.visible = sb;
      html(sl.tag, `<b>${k + 1}# 泵</b> · ${sb ? '备用 定频' : '变频'}`);
    });
    rowTag.userData.hidden = n <= 1;
    if (n > 1) {
      rowTag.position.x = (xs[0] + xs[n - 1]) / 2;
      html(rowTag, [nd > 0 && `<b>${rng(1, nd)} 泵</b> · 变频`, nd < n && `<b>${rng(nd + 1, n)} 泵</b> · 备用 定频`].filter(Boolean).join('<br>'));
    }
    // 柜子：第 c 个柜管泵 4c+1 ～ 4c+4；FQ24 按「每 2 台水泵一个」排在管这几台泵的柜里（总数 = COUNT 的 fq）
    let fqLeft = N.fq;
    CABS.forEach((cb, c) => {
      const on = c < nc;
      cb.g.visible = on;
      cb.tag.userData.hidden = !on;
      if (!on) return;
      cb.g.position.set(cabX(n, c), ROOF, CZ);
      const k0 = c * PER_CAB, k1 = Math.min(n, k0 + PER_CAB), inCab = k1 - k0;
      const v = Math.max(0, Math.min(nd, k1) - k0); // 这个柜里的变频器（常用泵）台数
      const f = Math.min(fqLeft, Math.ceil(inCab / 2), FX.length);
      fqLeft -= f;
      cb.vfds.forEach((p, i) => (p.visible = i < v));
      cb.bus.forEach((m, i) => (m.visible = i < v));
      cb.fqs.forEach((p, i) => (p.visible = i < f));
      const pumpsOf = inCab > 1 ? `泵 ${k0 + 1}#～${k1}#` : `泵 ${k0 + 1}#`;
      html(cb.tag, `<b>${isOld ? '原有启动柜' : '新变频柜'}</b> · ${pumpsOf}<br>变频器 × ${v} · FQ24 × ${f} · 75W开关电源`);
    });
    SYS.forEach((sl, s) => {
      const on = s < ns;
      sl.g.visible = on;
      sl.g.position.set(colX(n), ROOF, sz(s));
      sl.tag.userData.hidden = !on;
      for (const t of sl.sub) t.userData.hidden = !on || ns > 1;
      html(sl.tag, `<b>水系统 ${s + 1}</b> · 温度传感器 × 2`);
    });
  }

  // 镜头：按现在的台数、系统数取景（数一变，plan-library.js 重新取景）
  const view = () => {
    const n = nP(), xs = px(n);
    const x0 = Math.min(...xs) - 1.0, x1 = colX(n) + 2.0;
    // 柜子头上的牌（离柜顶 0.45 m）也框进来，留出牌子自己的高度：讲解条高的时候（窄框）它不会顶到左上角「← 返回」那一条
    const tags = Array.from({ length: rowCabs(n) }, (_, c) => ptBox([cabX(n, c), ROOF + CH + 0.55, CZ], 0.6));
    return { box: union(new THREE.Box3(new V3(x0, ROOF, Math.min(CZ - 0.4, sz(nS() - 1) - 0.4)), new V3(x1, ROOF + 2.4, PZ + 1.0)), ...tags), dir: [0.1, 0.8, 1] };
  };
  return { tick, view };
}
