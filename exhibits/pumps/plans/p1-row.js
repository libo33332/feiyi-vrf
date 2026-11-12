// 方案库序号 1（176 定频冷却泵加变频器）⑤ 配套数量用的「冷却泵一排 + 柜子 + 水系统一排」（2026-11-12 01-2 号窗口，照 01 的 plans/a3-pumps.js 的思路重写，只给 p1.js 用）。
// 进 ⑤ 几帧后，原来的冷却泵、冷冻泵藏起来，换成一排复制的冷却泵：按 LIB.qty.pumps 台排开（1～8 台，3 台以内正好在原来冷却泵的位置；新加的从上面落下来，减掉的缩回去）；
//   前 LIB.qty.duty 台是常用泵（彩色、带变频器），后面的是备用泵（灰色、定频，FQ24 管启停）。
// 泵后面一排柜子：每 4 台泵一个柜（rowCabs），柜里放这几台常用泵的变频器、FQ24（每 2 台水泵一个）、开关电源 50W；方式一叫「原有启动柜」，方式二叫「新变频柜」。
//   电机线（深色）从柜顶接到每台常用泵的电机。FQ24 的个数用 p1.js 的 COUNT 算，和清单一致。
// 泵一排东头竖着排水系统（1～4 个，按 LIB.qty.systems）：每个一段冷却供水、冷却回水管，各装一支温度传感器，485 线（绿）接到第 min(s, 柜数 − 1) 个柜的第一个 FQ24。
//   （放在泵后面时，水系统的牌子和柜子的牌子在画面上叠成一团，11-12 改到东头；冷冻泵在这一块里收起，东头空着）
// 用法：const row = mountP1Row(ctx, { modes: [6], count: COUNT, old: () => 方式一? })；每帧 row.tick(dt, mode)；镜头 VIEW.xx = row.view；⑤ 那一块写 row: true。
import { THREE } from '../kit/exhibit-kit.js';
import { block, pipe, mat, M as MAT, COOL_S, COOL_R } from '../kit/equipment.js';
import { cloneVisual } from '../lib-icons.js';
import { tempSensor } from './lib-parts.js';

export const PUMP_MAX = 8;
export const SYS_MAX = 4;
export const PER_CAB = 4; // 画成每个柜管 4 台泵（示意）
export const rowCabs = (pumps) => Math.ceil(Math.max(1, Math.min(PUMP_MAX, Math.round(Number(pumps) || 1))) / PER_CAB);

export function mountP1Row(ctx, { modes, count, old = () => false }) {
  const { X, world, LIB, CWP, CHWP, ptBox, union, GREEN } = ctx;
  const V3 = THREE.Vector3;
  const WR = ctx.WIRE_R ?? 0.007;
  const PZ = CWP[0].g.position.z, X0 = CWP[0].gx, GAP = Math.abs(CWP[1].gx - CWP[0].gx) || 1.6;
  const CZ = PZ - 1.45, CW = 1.2, CH = 1.5, CD = 0.36; // 柜子的 z（在泵后面）、宽、高、深
  const DZ = 0.22, PY = 0.95, PR = 0.08; // 水系统：供回水管间距、管高、管半径
  const sz = (s) => PZ - 0.45 - 0.75 * s; // 第 s 个水系统的 z（从泵那一排往北排）
  const DARK = '#2b2f33';
  const nP = () => Math.max(1, Math.min(PUMP_MAX, Math.round(Number(LIB.qty?.pumps ?? 3))));
  const nD = () => Math.max(0, Math.min(nP(), Math.round(Number(LIB.qty?.duty ?? 2))));
  const nS = () => Math.max(1, Math.min(SYS_MAX, Math.round(Number(LIB.qty?.systems ?? 1))));
  // 泵的 x：3 台以内在原来冷却泵的位置往西排；多了整排往东挪（最多 8 台：-5.2 ～ -16.4，不过配电室隔墙）
  const px = (n) => Array.from({ length: n }, (_, k) => X0 + Math.max(0, n - 3) * 1.0 - GAP * k);
  const cabX = (n, c) => {
    const xs = px(n).slice(c * PER_CAB, c * PER_CAB + PER_CAB);
    return (Math.max(...xs) + Math.min(...xs)) / 2;
  };
  const colX = (n) => px(n)[0] + 1.9; // 水系统那一列的 x：最东边那台泵再往东 1.9 m（跟着台数挪）
  const html = (t, h) => {
    if (t.element.dataset.h !== h) (t.element.innerHTML = h), (t.element.dataset.h = h);
  };
  const G = new THREE.Group();
  G.userData.lib = modes; // 方案库自己的件：虚化时不碰
  G.visible = false;
  world.add(G);
  const BOX = mat('#d3d6d8', { rough: 0.5, metal: 0.1 }), PLATE = mat('#eef0ee', { rough: 0.6 });

  // ---------- 柜子（建一次，最多 2 个）：正面敞开朝南（镜头这边）；上排 4 个变频器位、下排 2 个 FQ24 + 开关电源 ----------
  const VX = [-0.42, -0.14, 0.14, 0.42], FX = [-0.36, -0.2];
  // 柜子、水系统都在第一次进 ⑤ 时才建（2026-11-12 轻量打开：不进 ⑤ 就不占内存）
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
    // 485（绿）：第一个 FQ24 → 这个柜里的变频器（手拉手，示意）；画一根横线，按这个柜里有几台变频器截短
    const bus = VX.map((x, i) => pipe(g, i ? [[VX[i - 1], 0.69, zp + 0.04], [x, 0.69, zp + 0.04], [x, 0.75, zp + 0.04]] : [[FX[0], 0.46, zp + 0.04], [FX[0], 0.69, zp + 0.04], [x, 0.69, zp + 0.04], [x, 0.75, zp + 0.04]], 0.005, GREEN));
    let psuTag = null;
    try {
      const r = ctx.psu(g, [0.3, 0.42, zp], { watt: 75, scale: 1.6, to: FX.map((x) => [x, 0.3, zp + 0.03]), label: false }); // 75W开关电源（11-12），和柜里的 FQ24 一样 1.6 倍；中心 0.42：高 0.21，底边在 FQ24 那一排
      psuTag = r?.g ?? null;
    } catch (err) {
      console.warn('方案库 p1 ⑤：柜里的开关电源没画出来', err);
    }
    const tag = X.tag(g, '', [0, CH + 0.45, 0], 'tag tag-main tag-lib tag-rule');
    return { g, vfds, fqs, bus, psu: psuTag, tag };
  });

  // ---------- 水系统（建一次）：一段供水、回水管，各一支温度传感器 ----------
  const makeSys = () => Array.from({ length: SYS_MAX }, (_, s) => {
    const g = new THREE.Group();
    g.visible = false;
    G.add(g);
    const sens = [];
    for (const [dz, color] of [[-DZ, COOL_S], [DZ, COOL_R]]) {
      pipe(g, [[-0.6, PY, dz], [0.6, PY, dz]], PR, color);
      for (const x of [-0.45, 0.45]) block(g, [x - 0.025, 0, dz - 0.05], [x + 0.025, PY - PR, dz + 0.05], MAT.steel); // 管架
      const t = tempSensor(X, g, [0.15, PY + PR, dz]);
      sens.push({ dz, exit: t.exit });
    }
    const tag = X.tag(g, '', [1.25, 1.15, 0], 'tag tag-main tag-lib tag-rule'); // 放在管子东边
    const sub = [['冷却供水', -DZ], ['冷却回水', DZ]].map(([n, dz]) => X.tag(g, n, [-0.85, PY + 0.2, dz], 'tag tag-main tag-lib'));
    return { g, s, tag, sub, sens };
  });

  // ---------- 冷却泵（进 ⑤ 几帧后复制：模型都加载完了才复制得全） ----------
  const meshes = (o) => {
    let n = 0;
    o.traverse((x) => x.isMesh && n++);
    return n;
  };
  const S = { pumps: null, sig: 0, frames: 0, hid: false, key: '' };
  function build() {
    if (!CABS.length) (CABS = makeCabs()), (SYS = makeSys());
    const sig = meshes(CWP[0].g) + meshes(CWP[2].g);
    if (S.pumps && S.sig === sig) return;
    for (const sl of S.pumps ?? []) G.remove(sl.g);
    S.sig = sig;
    S.pumps = Array.from({ length: PUMP_MAX }, (_, k) => {
      const g = new THREE.Group();
      G.add(g);
      // 运行泵（彩色）、备用泵（灰色）各复制一台，按哪台是备用切换
      const [runCl, stbCl] = [CWP[0].g, CWP[2].g].map((src) => {
        src.updateMatrixWorld(true);
        const cl = cloneVisual(src, new Map());
        if (cl) cl.position.set(0, 0, 0), cl.scale.set(1, 1, 1), (cl.visible = true), g.add(cl);
        return cl;
      });
      block(g, [-0.4, 0, -0.85], [0.4, 0.12, 0.85], MAT.conc);
      const tag = X.tag(g, '', [0, 1.25, 0.55], 'tag tag-main tag-lib');
      return { g, x: px(3)[Math.min(k, 2)], s: 0, tag, runCl, stbCl };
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
    // 电机线：柜顶（这台泵在柜里那个变频器位的上方）→ 往上 → 往南到泵的电机（电机在泵的南头）
    for (let k = 0; k < nd; k++) {
      const c = Math.floor(k / PER_CAB), vx = cabX(n, c) + VX[k % PER_CAB], y = 1.85 + (k % 2) * 0.06;
      pipe(LINES, [[vx, CH, CZ - 0.05], [vx, y, CZ - 0.05], [vx, y, CZ + 0.6], [xs[k] + 0.1, y, CZ + 0.6], [xs[k] + 0.1, y, PZ + 0.45], [xs[k] + 0.1, 0.62, PZ + 0.45]], 0.011, DARK);
    }
    // 温度传感器的 485 线：出线口 → 往上 → 往南到柜子后面 → 横到柜子 → 下到柜顶（接第一个 FQ24）
    // 温度传感器的 485 线：出线口 → 往上 → 沿 z 到柜子后面 → 往西横到柜子 → 下到柜顶（接第一个 FQ24）
    const cx = colX(n);
    for (let s = 0; s < ns; s++) {
      const c = Math.min(s, nc - 1), tx = cabX(n, c) + FX[0] + 0.03 * s;
      SYS[s].sens.forEach(({ dz, exit }, i) => {
        const x0 = cx + exit[0] - 0.05, z0 = sz(s) + dz, y = 1.7 + i * 0.05 + s * 0.1, zc = CZ - 0.1 - i * 0.04;
        pipe(LINES, [[cx + exit[0] + 0.01, exit[1], z0], [x0, exit[1], z0], [x0, y, z0], [x0, y, zc], [tx, y, zc], [tx, CH, zc]], WR, GREEN);
      });
    }
  }

  function tick(dt, mode) {
    const want = LIB.open && modes.includes(mode) && !!LIB.plan?.stages?.[LIB.stage]?.row;
    S.frames = want ? S.frames + 1 : 0;
    if (want && S.frames === 4) build();
    const live = !!(want && S.pumps && S.frames >= 4);
    if (live || S.hid) { // 只在自己藏过原来的泵时才还原
      for (const P of [...CWP, ...CHWP]) if (P.g.visible === live) P.g.visible = !live;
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
      sl.g.position.set(sl.x, (1 - sl.s) * 1.4, PZ);
      sl.tag.userData.hidden = !(on && sl.s > 0.9);
      sl.tag.position.y = n > 4 ? 1.05 + (k % 2) * 0.22 : 1.25; // 泵多时相邻两台高低错开
      const sb = k >= nd;
      if (sl.runCl) sl.runCl.visible = !sb;
      if (sl.stbCl) sl.stbCl.visible = sb;
      html(sl.tag, n > 4 ? `<b>${k + 1}#</b>${sb ? ' 备用' : ''}` : `<b>${k + 1}# 泵</b> · ${sb ? '备用 定频' : '变频'}`);
    });
    // 柜子：第 c 个柜管泵 4c+1 ～ 4c+4；FQ24 按「每 2 台水泵一个」排在管这两台泵的柜里（总数 = COUNT 的 fq）
    let fqLeft = N.fq;
    CABS.forEach((cb, c) => {
      const on = c < nc;
      cb.g.visible = on;
      cb.tag.userData.hidden = !on;
      if (!on) return;
      cb.g.position.set(cabX(n, c), 0, CZ);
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
      sl.g.position.set(colX(n), 0, sz(s));
      sl.tag.userData.hidden = !on;
      for (const t of sl.sub) t.userData.hidden = !on || ns > 1;
      html(sl.tag, `<b>水系统 ${s + 1}</b> · 温度传感器 × 2`);
    });
  }

  // 镜头：按现在的台数、系统数取景（数一变，plan-library.js 重新取景）
  const view = () => {
    const n = nP(), xs = px(n);
    const x0 = Math.min(...xs) - 1.0, x1 = colX(n) + 2.0;
    return { box: union(new THREE.Box3(new V3(x0, 0, Math.min(CZ - 0.4, sz(nS() - 1) - 0.4)), new V3(x1, 2.4, PZ + 1.0)), ptBox([(x0 + x1) / 2, 2.1, CZ], 0.3)), dir: [0.1, 0.8, 1] };
  };
  return { tick, view };
}
