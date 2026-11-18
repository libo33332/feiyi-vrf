// 方案库 · 序号 3 ⑥ 配套数量用的「冷冻泵一排 + 水系统一排」（照 lib-row.js 的写法，只给 plans/a3.js 用；2026-11-09，01-2 号窗口）。
// 进 ⑥ 后原来的 3 台冷冻泵藏起来，换成一排复制的：按 LIB.qty.pumps 台排开（1～8 台，3 台正好在原来的位置；新加的从上面落下来，减掉的缩回去；每 3 台里 1 台备用，灰色）；
//   每 2 台泵中间立一个落地小控制箱，里面 1 个 FQ24（FQ24 = 台数 ÷ 2 向上取整），绿色 485 线接到这两台泵的变频器（示意：真线在配电室 4# 柜里）。
// 泵后面按 LIB.qty.systems 排水系统（1～4 个）：每个水系统一段供水（蓝）、回水（橙）总管，各装一支温度传感器（和总管上的同一个模型）。
//   有 FQ31 时（第 3 条）：水系统 s 的 FQ31 装进第 s 个 FQ24 箱（和 ③ 的水泵控制箱一样：FQ24 + FQ31 + 开关电源，默认 2 台泵 1 个水系统正好一个箱子）；
//   FQ24 箱不够时，多出来的水系统在总管旁边自己立一个落地小箱装 FQ31。温度传感器的 485 线接进装 FQ31 的箱子，FQ31 经 4G 连到云平台（蓝色飞线）。
//   每个装飞奕产品的箱子（FQ24 箱、单独的 FQ31 箱）留一个开关电源的位置（ctx.psu，共用部分画；变频器箱不配，变频器用 380V）。boxes(n, ns) 给清单算箱子个数。
//   线的粗细（11-10 用户：太粗像水管）：箱外 485 线半径 0.007。
// 用法：const row = mountPumpRow(ctx, { modes: [6] })；每帧 row.tick(dt, mode)；镜头 VIEW.xx = row.view；⑥ 那一块写 row: true、cloudAt: row.cloud。
// 第 4 条（方案号 7，原文没有 FQ31）：mountPumpRow(ctx, { modes: [6, 7], fq31: (mode) => mode === 6 })。fq31 返回 false 时水系统那组不画 FQ31 箱和天线、不画蓝色上云线、不画云朵，
// 第 7 条（方案号 11，定频增加变频器）：mountPumpRow(ctx, { modes: [11], fq31: () => false, vfd: () => true })。vfd 返回 true 时每台常用泵后面一个落地小箱装变频器；
//   FQ24 箱只配给带变频器的常用泵（⌈常用 ÷ 2⌉ 个，11-10 口径），备用泵那头不立 FQ24 箱
//   （常用台数 = LIB.qty.duty，排在前面，后面的是备用泵、灰色、标「定频」）。变频器小箱放在泵的南头（电机那头、镜头这边），FQ24 的 485 线接过去，电机线（深色）接到泵电机。
//   泵超过 4 台时第 3、7 条也自动用短牌（不然牌子挤成一团）。
//   compact: true（第 4、5 条 ⑥，水泵和主机、房间一起出，牌子多）：泵名缩成「1#」，FQ24 牌缩成「FQ24 × 1」、水系统牌只写「水系统 n」，供 / 回水小牌收起，相邻的牌高低错开。默认关，第 3、7 条不变。
//   sysZ：水系统那一排的 z（默认在泵后面 2.3 m；和主机一排同时出现时会挨着 1# 主机，可以挪）。
//   两支温度传感器的线改接到水泵一排的 FQ24 箱（水系统 1 接泵 1#、2# 那个，水系统 2 接泵 3#、4# 那个……FQ24 不够就都接最后一个）。原文第 4 条没写温度传感器怎么接，标「待核」。
// 第 3 条方式一「原有柜子里加装」（11-10，inCab 返回 true）：不立新箱子，每 2 台泵中间画一个客户原有的变频柜（两台变频器，不贴飞奕标），FQ24、FQ31、开关电源装进柜里；
//   水系统 s 的 FQ31 装进第 min(s, 柜数 − 1) 个柜（水系统比柜多时，多出来的都装进最后一个柜），温度传感器的线接进那个柜；柜里 3 件以上开关电源换 120W。cabLoads(泵, 水系统) 给清单算每个柜几件。
// 第 7 条方式一「原有柜子里加装」（11-11，vfd 和 inCab 都返回 true，下面叫 vcab）：不立变频器小箱、不立 FQ24 箱，每 2 台常用泵中间画一个客户原有的启动柜（oldCab 那个柜子，不贴飞奕标），
//   柜里变频器（常用泵每台一个，单数台的最后一个柜只有一台）+ FQ24 + 开关电源 50W，电机线（深色）从柜子接到常用泵；备用泵那头不画柜子。只有 vfd + inCab 同时为真才走到，别的组合照旧。
// 这一块原来装好的控制箱、总管上的传感器、线和云平台图标由 a3.js 用 stages[6].hide 收起来，云平台图标这里自己画一个（不会出现两朵云）。第 4 条要用时 modes 写 [6, 7]。
import { THREE } from '../kit/exhibit-kit.js';
import { block, cyl, pipe, mat, M as MAT, SUP, RET } from '../kit/equipment.js';
import { waves, link, BLUE, GREEN } from '../signals.js';
import { cloneVisual, sprite, drawCloud } from '../lib-icons.js';
import { tempSensor } from './a7-parts.js';
import { loc1, B1, PD } from './loc-tag.js'; // 牌子先写在哪（11-17）：只给第 3 条（方案号 6）加，第 7 条照旧

export const PUMP_MAX = 8;
export const SYS_MAX = 4;

// 一排里装飞奕产品的箱子个数（= 开关电源个数）：FQ24 箱 ⌈泵 ÷ 2⌉ 个；有 FQ31 时多出来的水系统各自再一个
export const rowBoxes = (pumps, systems, withFq31 = true) => Math.max(Math.ceil(pumps / 2), withFq31 ? systems : 0);
// 方式一（产品装进原有变频柜）：每个柜几个 FQ31（第 j 个柜；水系统比柜多时多出来的都在最后一个）、几件产品（FQ24 + FQ31）
const cab31 = (j, nCab, systems) => (j < nCab - 1 ? (j < systems ? 1 : 0) : Math.max(0, systems - (nCab - 1)));
export const cabLoads = (pumps, systems) => {
  const nCab = Math.ceil(pumps / 2);
  return Array.from({ length: nCab }, (_, j) => 1 + cab31(j, nCab, systems));
};

export function mountPumpRow(ctx, { modes, fq31 = () => true, vfd = () => false, inCab = () => false, sysZ = null, compact = false, breaker = false }) {
  const { X, world, LIB, CHWP, HDR, SIG, CLOUDV, ptBox, union } = ctx;
  const V3 = THREE.Vector3;
  // 间距（2026-11-12 首页嵌着框窄）：⑥ 讲解条占了下半屏，镜头被高度卡住，原来的泵间距（1.6 m）在画面上只有六十来像素，泵名牌、柜子牌挤成一团；
  //   左右空间是够的，所以这一排的泵间距拉到原来的 1.6 倍、水系统间距 2.8 → 5.8 m、水系统那一排默认往后挪到泵后面 3.4 m（原来 2.3 m；拉开前后两排，柜子牌、水系统牌上下才放得开）。
  //   示意的一排，不再和原来 3 台泵的位置重合
  const PZ = CHWP[0].g.position.z, X0 = CHWP[0].gx, GAP = (Math.abs(CHWP[1].gx - CHWP[0].gx) || 1.6) * 1.6;
  const SZ = sysZ ?? PZ - 3.4, SGAP = 5.8, BH = 1.0, PR = 0.09, PY = 0.95, DZ = 0.5, BX = -1.35; // 水系统那一排的 z（在泵后面）、系统间距、小控制箱高、管半径、管高、供回水管间距、FQ31 箱的 x
  const nP = () => Math.max(1, Math.min(PUMP_MAX, Math.round(Number(LIB.qty?.pumps ?? 3))));
  const nS = () => Math.max(1, Math.min(SYS_MAX, Math.round(Number(LIB.qty?.systems ?? 1))));
  const px = (n) => Array.from({ length: n }, (_, k) => X0 - GAP * k);
  const sx = (s) => X0 - 0.2 - SGAP * s;
  const cloud = [X0 + 2.6, 2.9, (PZ + SZ) / 2]; // 云平台位置（plan-library 每帧读这个数组）。11-12 从一排正中、4.2 m 高挪到东头 1# 泵外边、2.9 m：画面被高度卡住，云越高一排越小，放在正中还压着柜子牌、水系统牌
  const G = new THREE.Group();
  G.userData.campusSkip = true; // 不归到哪栋楼里（园区按坐标归楼）
  G.visible = false;
  world.add(G);
  const icon = sprite(drawCloud, 1.5, 0.9);
  icon.visible = false;
  SIG.add(icon);
  const html = (t, h) => {
    if (t.element.dataset.h !== h) (t.element.innerHTML = h), (t.element.dataset.h = h);
  };
  const meshes = (o) => {
    let n = 0;
    o.traverse((x) => x.isMesh && n++);
    return n;
  };
  const BOX = mat('#d3d6d8', { rough: 0.5, metal: 0.1 });
  const WR = ctx.WIRE_R ?? 0.007; // 箱外 485 线半径
  // 75W开关电源（共用部分的 ctx.psu 画产品库模型；11-12 只用 30W / 75W 两款，这一排没有 W01P，都是 75W）：放在小箱 / 柜子底部，红黑线接到箱里的产品
  const psuAt = (parent, at, to) => {
    if (typeof ctx.psu !== 'function') return null;
    try {
      return ctx.psu(parent, at, { watt: 75, to, scale: 1.8, io: breaker ? 'real' : 'legacy' }); // 第 3 条照模型的端子（11-13：24V 顶上出、220V 底下进），to 是产品顶上的电源端子 // 和原有变频柜里的产品一样 1.8 倍（小箱里的产品 2.2 倍，电源放在底部放不下 2.2 倍）
    } catch (err) {
      console.warn('方案库水泵一排：开关电源没画出来', err);
      return null;
    }
  };
  // 空气开关（2026-11-13 用户：装飞奕产品的柜子 / 箱子里「空气开关、开关电源都参考第三方的产品库模型」；产品库没有普通空开，借「4G开关」的外形，它就是一个 2P 空开的样子）：
  //   breaker: true 时（第 3 条）每个新加的飞奕箱在开关电源旁边放一个；原有变频柜里本来就有，不加（11-13）；不是产品件，不出产品卡片
  const brk = (parent, [x, y, z], scale) => {
    if (!breaker) return null;
    const p = X.product('4G开关', scale);
    p.position.set(x, y, z);
    parent.add(p);
    return p;
  };
  // 落地小控制箱（正面敞开，朝 +z）：底部中心在 (0, 0, 0)，下面一块小底座，没有立杆；里面装一个产品
  function stand(parent, [x, y, z], name, { w = 0.34, h = BH, d = 0.2, scale = 2.2, py = 0.58 } = {}) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    block(g, [-w / 2, 0, -d / 2], [w / 2, h, -d / 2 + 0.015], BOX);
    block(g, [-w / 2, 0, -d / 2], [-w / 2 + 0.015, h, d / 2], BOX);
    block(g, [w / 2 - 0.015, 0, -d / 2], [w / 2, h, d / 2], BOX);
    block(g, [-w / 2, h - 0.015, -d / 2], [w / 2, h, d / 2], BOX);
    block(g, [-w / 2 - 0.03, 0, -d / 2 - 0.03], [w / 2 + 0.03, 0.05, d / 2 + 0.03], MAT.conc);
    if (name) {
      const p = X.product(name, scale);
      p.position.set(0, py, -d / 2 + 0.02);
      g.add(p);
    }
    return g;
  }

  // 方式一：客户原有的变频柜（正面敞开，不贴飞奕标）：上面两台变频器（产品库模型），下面一排 FQ24 + FQ31（最多 SYS_MAX 个）+ 开关电源，485 短线接两台变频器；有 FQ31 时柜顶一根 4G 天线
  //   2026-11-16（④ 里原有柜子的飞奕产品都改到柜子下部、挨在一起）：这一排也改成同一高度紧挨着，从左到右 FQ31 × n → 75W开关电源 → FQ24
  //   （原来 FQ24 在左、FQ31 隔着 9.5 cm 一个、电源在柜底右下角）。FQ31 个数会变，往左加；FQ24 放最右边不动：
  //   电源顶上的 24V 往左接 FQ31、往右接 FQ24 左边的 DC24V，FQ24「下行」485 在 DC24V 右边往上去变频器，几根线不交叉（默认 1 个水系统时和 ④ 4# 柜里一样：FQ31、电源、FQ24 挨着）
  const CW = 0.6, CH = 1.5, CD = 0.32, CZ = -CD / 2 + 0.016, CY = 0.42; // 柜宽、高、深，产品背面的 z、产品底边高
  const FQ24X = 0.2, PSUX = 0.1, F31X = [0.036, -0.028, -0.092, -0.156]; // 1.8 倍：FQ24 宽 0.13、电源 0.058、FQ31 0.058，互相隔 6 mm
  function oldCab(parent) {
    const g = stand(parent, [-GAP / 2, 0, 0], null, { w: CW, h: CH, d: CD });
    g.visible = false;
    const vfdW = []; // 西边那台变频器和它那一小段 485（第 7 条方式一单数台的最后一个柜只有一台变频器时收起）
    for (const x of [-0.13, 0.13]) {
      const p = X.product('变频器', 2.0);
      p.position.set(x, 0.9, CZ);
      g.add(p);
      if (x < 0) vfdW.push(p);
    }
    const fq = X.product('FQ24', 1.8);
    fq.position.set(FQ24X, CY, CZ);
    g.add(fq);
    const f31s = F31X.map((x) => {
      const p = X.product('FQ31', 1.8);
      p.position.set(x, CY, CZ);
      g.add(p);
      return p;
    });
    const zw = CZ + 0.05;
    ctx.wire(g, [[FQ24X - 0.002, CY + 0.184, zw], [FQ24X - 0.002, 0.8, zw], [0.13, 0.8, zw], [0.13, 0.9, zw]], 0.005, GREEN); // 485：FQ24 顶上「下行」→ 东边那台变频器
    vfdW.push(ctx.wire(g, [[0.13, 0.8, zw], [-0.13, 0.8, zw], [-0.13, 0.9, zw]], 0.005, GREEN)); // → 手拉手到西边那台
    // 开关电源：按柜里几件产品各备一个（n31 = 0～4），tick 里只开对的那个；3 件以上 120W
    const psus = F31X.concat([null]).map((_, n31) => {
      const r = psuAt(g, [PSUX, CY + 0.129 * 1.8 / 2, CZ - 0.002], breaker ? [[FQ24X - 0.047, CY + 0.184, CZ + 0.03], ...F31X.slice(0, n31).map((x) => [x, CY + 0.252, CZ + 0.03])] : [[FQ24X, CY, CZ + 0.03], ...F31X.slice(0, n31).map((x) => [x, CY, CZ + 0.03])]); // 产品顶：FQ24 1.8 倍高 0.184、FQ31 0.252
      if (r?.g) r.g.visible = false;
      return r?.g ?? null;
    });
    // 原有变频柜里不加空气开关（11-13 用户：柜子里已经有空气开关了，就不要再加了）
    const ant = cyl(g, 0.008, 0.2, [0.2, CH + 0.1, -0.05], MAT.dark, { segments: 8 });
    const tip = new THREE.Object3D();
    tip.position.set(0.2, CH + 0.2, -0.05);
    g.add(tip);
    const tag = X.tag(g, '', [0, CH + 0.85, 0], 'tag tag-main tag-lib tag-rule'); // 挂在柜子上（FQ24 箱藏起来时，挂在箱子上的牌也跟着不显示）。11-12 从 CH + 0.4 抬高：不压泵名牌
    return { g, f31s, psus, ant, tag, vfdW, wv: waves(g, tip.position.toArray(), { size: 0.35 }), ln: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.9, dots: 5, speed: 0.5, opacity: 1, near: 0.05, far: 0.2 }) };
  }

  // ---------- 水系统（建一次；温度传感器复制总管上那支的样子，模型加载完再复制） ----------
  const SYS = Array.from({ length: SYS_MAX }, (_, s) => {
    const g = new THREE.Group();
    g.position.set(sx(s), 0, SZ);
    g.visible = false;
    G.add(g);
    for (const [dz, color] of [[-DZ, SUP], [DZ, RET]]) {
      pipe(g, [[-0.8, PY, dz], [0.8, PY, dz]], PR, color);
      for (const x of [-0.6, 0.6]) block(g, [x - 0.025, 0, dz - 0.05], [x + 0.025, PY - PR, dz + 0.05], MAT.steel); // 管架
    }
    const own = stand(g, [BX, 0, 0], 'FQ31');
    psuAt(own, [0.075, 0.17, -0.085], [breaker ? [0, 0.58 + 0.308, -0.06] : [0, 0.58, -0.06]]); // 中心 0.17：1.8 倍高 0.23，底边在箱底座上面；第 3 条接 FQ31 顶上（2.2 倍高 0.308）
    brk(own, [-0.075, 0.06, -0.085], 1.8);
    const fqBox = [own, cyl(g, 0.008, 0.2, [BX + 0.08, BH + 0.1, -0.04], MAT.dark, { segments: 8 })]; // 自己的 FQ31 箱（FQ24 箱不够时才出）+ 4G 天线
    const tag = X.tag(g, '', [0, 2.35, 0], 'tag tag-main tag-lib tag-rule');
    const sub = [['供水', -DZ], ['回水', DZ]].map(([n, dz]) => X.tag(g, n, [0.95, PY + 0.3, dz], 'tag tag-main tag-lib'));
    const tip = new THREE.Object3D();
    tip.position.set(BX + 0.08, BH + 0.2, -0.04);
    g.add(tip);
    return { g, s, tag, sub, fqBox, sens: null, toFq31: [], toFq24: null, wv: waves(g, tip.position.toArray(), { size: 0.35 }), ln: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.9, dots: 5, speed: 0.5, opacity: 1, near: 0.05, far: 0.2 }) };
  });
  function buildSensors() {
    for (const sl of SYS) {
      if (sl.sens) continue;
      sl.sens = [];
      for (const dz of [-DZ, DZ]) {
        const x = 0.15;
        // 产品库的温度传感器模型（插入式，插杆插进管里；11-09 用户：场景里有产品库的件就用产品库的）
        const t = tempSensor(X, sl.g, [x, PY + PR, dz]);
        sl.sens.push(t.g);
        const [ex, ey] = t.exit;
        // 485 线：出线口 → 往上 → 横到 FQ31 箱顶 → 往下接进去（sl.top 给第 4 条接 FQ24 用：线从这里往上走）
        sl.top = ey;
        sl.ex = ex;
        const w = pipe(sl.g, [[ex + 0.01, ey, dz], [ex - 0.05, ey, dz], [ex - 0.05, 1.6, dz], [ex - 0.05, 1.6, 0], [BX, 1.6, 0], [BX, BH, 0]], WR, GREEN);
        sl.sens.push(w);
        sl.toFq31.push(w);
      }
    }
  }

  // ---------- 冷冻泵（进 ⑥ 几帧后复制：模型都加载完了才复制得全） ----------
  const S = { pumps: null, sig: 0, frames: 0, hid: false };
  function build() {
    const sig = meshes(CHWP[0].g) + meshes(CHWP[2].g);
    if (S.pumps && S.sig === sig) return;
    for (const sl of S.pumps ?? []) G.remove(sl.g);
    S.sig = sig;
    S.pumps = Array.from({ length: PUMP_MAX }, (_, k) => {
      const g = new THREE.Group();
      G.add(g);
      // 运行泵（彩色）、备用泵（灰色）各复制一台，按哪台是备用切换（默认每 3 台里第 3 台备用；第 7 条按填的常用台数）
      const [runCl, stbCl] = [CHWP[0].g, CHWP[2].g].map((src) => {
        src.updateMatrixWorld(true);
        const cl = cloneVisual(src, new Map());
        if (cl) (cl.position.set(0, 0, 0), cl.scale.set(1, 1, 1), (cl.visible = true), g.add(cl)); // 只要朝向，位置由这一排管
        return cl;
      });
      block(g, [-0.4, 0, -0.85], [0.4, 0.12, 0.85], MAT.conc);
      const tag = X.tag(g, '', [0, 1.25, 0.55], 'tag tag-main tag-lib');
      // 第 7 条：泵后面一个落地小箱装变频器；FQ24 的 485 线（绿）接过来，电机线（深色）接到泵电机（电机在泵的 +z 那头）
      const vfdG = new THREE.Group();
      vfdG.visible = false;
      g.add(vfdG);
      const VZ = 1.3, VH = 0.8;
      stand(vfdG, [0, 0, VZ], '变频器', { w: 0.36, h: VH, d: 0.24, scale: 2.0, py: 0.22 });
      const bxx = k % 2 === 0 ? -GAP / 2 : GAP / 2, hy = k % 2 ? 1.16 : 1.1;
      pipe(vfdG, [[bxx, BH, 0.04], [bxx, hy, 0.04], [bxx, hy, VZ], [-0.06, hy, VZ], [-0.06, VH, VZ]], WR, GREEN); // 485：FQ24 箱 → 变频器
      pipe(vfdG, [[0.09, VH, VZ - 0.04], [0.09, 0.92, VZ - 0.04], [0.09, 0.92, 0.55], [0.09, 0.62, 0.55]], 0.011, '#2b2f33'); // 电机线：变频器 → 泵电机
      // 485 线（示意）：泵 → 横着接到这一对泵中间的 FQ24 箱（偶数号泵在东、奇数号在西）
      const dx = k % 2 === 0 ? -(GAP / 2 - 0.17) : GAP / 2 - 0.17;
      const wire = pipe(g, [[0, 0.9, 0], [dx, 0.9, 0]], WR, GREEN);
      // 方式一：泵 ← 原有变频柜里的变频器（电机线，深色）
      const mx = k % 2 === 0 ? -(GAP / 2 - CW / 2) : GAP / 2 - CW / 2;
      const mot = pipe(g, [[mx, 0.95, 0], [0.09, 0.95, 0], [0.09, 0.95, 0.55], [0.09, 0.62, 0.55]], 0.011, '#2b2f33');
      mot.visible = false;
      let fq = null, fqTag = null, f31 = null, oc = null;
      if (k % 2 === 0) {
        // FQ24 在上面；下面留给 FQ31（第 3 条这个箱子也装水系统的 FQ31）；最底下是开关电源
        fq = stand(g, [-GAP / 2, 0, 0], 'FQ24', { py: 0.68 });
        fqTag = X.tag(fq, '', [0, BH + 1.2, 0], 'tag tag-main tag-lib tag-rule');
        const p31 = X.product('FQ31', 2.2);
        p31.position.set(0, 0.3, -0.08);
        fq.add(p31);
        const ant = cyl(fq, 0.008, 0.2, [0.08, BH + 0.1, -0.04], MAT.dark, { segments: 8 }); // FQ31 的 4G 天线
        const tip = new THREE.Object3D();
        tip.position.set(0.08, BH + 0.2, -0.04);
        fq.add(tip);
        f31 = { objs: [p31, ant], wv: waves(fq, tip.position.toArray(), { size: 0.35 }), ln: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.9, dots: 5, speed: 0.5, opacity: 1, near: 0.05, far: 0.2 }) };
        psuAt(fq, [0.075, 0.17, -0.085], breaker ? [[-0.057, 0.68 + 0.224, -0.06], [0.01, 0.3 + 0.308, -0.06]] : [[-0.06, 0.68, -0.06], [0, 0.3, -0.06]]); // 接 FQ24 的线走 FQ31 左边，不从它正面穿过；第 3 条接产品顶上（FQ24 2.2 倍高 0.224、FQ31 0.308）
        brk(fq, [-0.075, 0.06, -0.085], 1.8);
        oc = oldCab(g);
      }
      return { g, x: X0 - GAP * Math.min(k, 2), s: 0, tag, wire, mot, fq, fqTag, f31, oc, runCl, stbCl, vfdG };
    });
  }

  // 没有 FQ31 时（第 4 条）：水系统 s 的两支温度传感器 → 泵一排里第 min(s, FQ24 个数 − 1) 个 FQ24 箱（待核）。台数、系统数变了重画
  const SX = 0.15; // 传感器在水系统组里的 x
  function wireToFq24(sl, n, nFq = Math.ceil(n / 2), topY = BH) {
    const k = Math.min(sl.s, nFq - 1) * 2; // 第 k 台泵头上那个箱子（方式一：那个变频柜，柜顶高 topY）
    const want = `${n}|${k}|${topY}`;
    if (sl.toFq24?.key === want) return sl.toFq24;
    if (sl.toFq24) for (const m of sl.toFq24.objs) G.remove(m), m.geometry.dispose();
    const bx = px(n)[k] - GAP / 2, x0 = sx(sl.s) + (sl.ex ?? SX) - 0.05, top = sl.top ?? PY + PR + 0.27;
    const objs = [-DZ, DZ].map((dz, i) => {
      const y = 1.7 + i * 0.05, zx = PZ - 0.04 + i * 0.08; // 两根线错开一点
      return pipe(G, [[x0 + 0.06, top, SZ + dz], [x0, top, SZ + dz], [x0, y, SZ + dz], [x0, y, zx], [bx, y, zx], [bx, topY, zx]], WR, GREEN);
    });
    return (sl.toFq24 = { key: want, objs });
  }

  function tick(dt, mode) {
    const want = LIB.open && modes.includes(mode) && !!LIB.plan?.stages?.[LIB.stage]?.row;
    S.frames = want ? S.frames + 1 : 0;
    if (want && S.frames === 4) build(), buildSensors();
    const live = !!(want && S.pumps && S.frames >= 4);
    if (live || S.hid) { // 只在自己藏过原来的泵时才还原
      for (const P of CHWP) if (P.g.visible === live) P.g.visible = !live;
      S.hid = live;
    }
    G.visible = live;
    const withFq = fq31(mode), withVfd = vfd(mode), cabs = !withVfd && inCab(mode);
    const vcab = withVfd && inCab(mode); // 第 7 条方式一：变频器、FQ24、开关电源装进原有启动柜
    const duty = withVfd ? Math.max(0, Math.min(nP(), Math.round(Number(LIB.qty?.duty ?? nP())))) : 0;
    const standby = (k) => (withVfd ? k >= duty : k % 3 === 2);
    if (live) (S.withFq = withFq), (S.withVfd = withVfd);
    icon.visible = live && withFq; // 第 4 条没有 FQ31：水泵这边不上云，不画云朵（也免得和主机一排的云重了）
    const n = nP(), ns = nS(), xs = px(n);
    const cmp = compact || n > 4; // 短牌：传了 compact，或者泵多了
    cloud[0] = xs[0] + 2.6; // 东头（见上面 cloud）
    icon.position.set(...cloud);
    const nFq = withVfd ? Math.max(1, Math.ceil(duty / 2)) : Math.ceil(n / 2); // FQ24 箱个数：第 7 条只按常用（带变频器）泵算
    const in24 = (s) => withFq && s < nFq; // 水系统 s 的 FQ31 装在第 s 个 FQ24 箱里
    S.pumps?.forEach((sl, k) => {
      const on = live && k < n;
      if (on && sl.s < 0.02) sl.x = xs[k]; // 新加的一台：直接在自己的位置落下来
      if (on) sl.x += (xs[k] - sl.x) * (1 - Math.exp(-dt / 0.25));
      sl.s += ((on ? 1 : 0) - sl.s) * (1 - Math.exp(-dt / 0.18));
      sl.g.visible = sl.s > 0.02;
      sl.g.position.set(sl.x, (1 - sl.s) * 1.4, PZ);
      sl.tag.userData.hidden = !(on && sl.s > 0.9);
      sl.tag.position.y = cmp ? 1.05 + (k % 2) * 0.22 : 1.2 - (k % 2) * 0.3; // 相邻两台高低错开（短牌错得少；长牌宽、多错一点，往下错，不顶到上面的柜子牌）
      { const cx = n === 2 && !cmp && withFq ? (k === 0 ? 0 : 1) : 0.5; if (sl.tag.center.x !== cx) sl.tag.center.x = cx; } // 2 台时（默认）1# 牌往右排、2# 往左排：远景里一高一低差得不多，两块牌左右挨在一起（11-17 01-2 互查）
      const sb = standby(k);
      if (sl.runCl) sl.runCl.visible = !sb;
      if (sl.stbCl) sl.stbCl.visible = sb;
      html(sl.tag, cmp ? `<b>${k + 1}#</b>${sb ? ' 备用' : ''}` : withVfd ? `<b>${k + 1}# 泵</b> · ${sb ? '备用 定频' : '变频'}` : `<b>${k + 1}# 冷冻泵</b>${sb ? ' · 备用' : ''}`);
      sl.vfdG.visible = on && withVfd && !sb && !vcab;
      sl.wire.visible = on && !withVfd && !cabs; // 第 7 条：485 线从 FQ24 接到变频器（在 vfdG 里），不直接画到泵上；方式一：泵接的是原有变频柜的电机线
      sl.mot.visible = on && (cabs || (vcab && !sb));
      if (sl.fq) {
        const last = withVfd ? duty : n, single = k + 1 >= last; // 单数台的最后一台：一个 FQ24 只管它一台
        sl.fq.visible = k / 2 < nFq && !cabs && !vcab; // 第 7 条：备用泵那头不立 FQ24 箱；方式一：不立新箱子，画原有变频柜
        const j = k / 2, m31 = on && !cabs && in24(j) && j < ns; // 这个箱子里也装了水系统 j 的 FQ31
        const n31 = cabs ? cab31(j, nFq, ns) : 0; // 方式一：这个柜里装几个 FQ31
        sl.oc.g.visible = (cabs || vcab) && k / 2 < nFq;
        for (const o of sl.oc.vfdW) o.visible = !(vcab && single); // vcab 单数台：这个柜只有东边那一台变频器
        sl.oc.f31s.forEach((p, i) => (p.visible = i < n31));
        sl.oc.psus.forEach((p, i) => p && (p.visible = i === n31));
        sl.oc.ant.visible = n31 > 0;
        sl.oc.wv(dt, on && cabs && n31 > 0 ? 1 : 0, X.camera);
        sl.oc.ln(dt, on && cabs && n31 > 0 ? 1 : 0, X.camera);
        for (const o of sl.f31.objs) o.visible = m31;
        sl.f31.wv(dt, m31 ? 1 : 0, X.camera);
        sl.f31.ln(dt, m31 ? 1 : 0, X.camera);
        sl.fqTag.userData.hidden = !(on && sl.s > 0.9 && sl.fq.visible);
        sl.oc.tag.userData.hidden = !(on && sl.s > 0.9 && sl.oc.g.visible);
        const pumpsOf = single ? `泵 ${k + 1}#` : `泵 ${k + 1}#、${k + 2}#`;
        const sysOf = n31 === 1 ? `水系统 ${j + 1}` : `水系统 ${Array.from({ length: n31 }, (_, i) => j + 1 + i).join('、')}`;
        if (vcab) html(sl.oc.tag, `<b>原有启动柜</b> · ${pumpsOf}<br><b>变频器 × ${single ? 1 : 2}</b> + <b>FQ24 × 1</b><br>75W开关电源`);
        else if (cabs) html(sl.oc.tag, mode === 6 ? `${loc1(PD, `<b>原有变频柜</b> · ${pumpsOf}`)}<br>加装 <b>FQ24</b>${n31 ? ` + <b>FQ31 × ${n31}</b>（${sysOf}）` : ''} + 75W开关电源` : `<b>原有变频柜</b> · ${pumpsOf}<br><b>FQ24 × 1</b>${n31 ? ` + <b>FQ31 × ${n31}</b>（${sysOf}）` : ''}<br>75W开关电源`); // 第 3 条写位置、缩成两行（11-17）；第 7 条照旧
        if (cabs && sl.oc.tag.center.y !== 1) sl.oc.tag.center.y = 1; // 第 3 条三行的牌：底边对着锚点往上排（原来居中，下半截盖在柜子顶上，11-17 01-2 互查）；第 7 条照旧（往上排会压「水系统」牌）
        else html(sl.fqTag, cmp ? (m31 ? '<b>FQ24 + FQ31</b>' : '<b>FQ24 × 1</b>') : `${mode === 6 ? loc1(PD, `<b>飞奕箱</b> · FQ24 × 1 · ${pumpsOf}`) : `<b>FQ24 × 1</b> · ${pumpsOf}`}${m31 ? `<br><b>FQ31 × 1</b> · 水系统 ${j + 1}（4G 上云）` : `<br>485 接${withVfd ? '变频器' : '各自变频器'}`}`);
        sl.fqTag.position.y = cmp ? BH + 0.35 + ((k / 2) % 2) * 0.25 : BH + 1.2; // 短牌时相邻的 FQ24 牌高低错开；长牌抬高到泵名牌上面（11-12，原来 BH + 0.5 压着泵名牌）
      }
    });
    SYS.forEach((sl, s) => {
      const on = live && s < ns;
      sl.g.visible = on;
      sl.tag.userData.hidden = !on;
      for (const t of sl.sub) t.userData.hidden = true; // 供 / 回水小牌（11-12 收起：框窄时压在柜子牌、水系统牌下面；管子颜色已经分得清）
      sl.tag.position.y = cmp ? 2.1 + (s % 2) * 0.3 : 2.35 + (ns > 2 ? (s % 2) * 0.4 : 0); // 3 个水系统以上相邻的牌高低错开
      //   第 3 条 1～2 个水系统（默认 1 个）：牌缩成一行、抬到柜子 / 箱子那块牌上面，底边对着锚点（11-17 01-2 互查：原来两行、和原有变频柜那块牌一样高，叠在一起，还压着东头云平台的字）
      const one = ns <= 2 && !cmp && withFq;
      if (one) sl.tag.position.y = 3.7 + (s % 2) * 0.35;
      if (sl.tag.center.y !== (one ? 1 : 0.5)) sl.tag.center.y = one ? 1 : 0.5;
      const own = withFq && !cabs && !in24(s); // FQ24 箱不够：自己立一个 FQ31 箱（方式一不立，FQ31 都装进原有变频柜）
      for (const o of sl.fqBox) o.visible = own;
      for (const o of sl.toFq31) o.visible = own;
      html(sl.tag, cmp ? `<b>水系统 ${s + 1}</b>` : mode === 6 && one ? loc1(`${B1} · 总管`, `<b>水系统 ${s + 1}</b> · 温度传感器 × 2`) : one ? `<b>水系统 ${s + 1}</b> · 温度传感器 × 2` : withFq ? `<b>水系统 ${s + 1}</b><br>温度传感器 × 2 · FQ31 × 1` : `<b>水系统 ${s + 1}</b><br>温度传感器 × 2 · 接 FQ24`);
      if (on && !own && sl.sens) wireToFq24(sl, n, nFq, cabs || vcab ? CH : BH);
      if (sl.toFq24) for (const o of sl.toFq24.objs) o.visible = on && !own;
      sl.wv(dt, on && own ? 1 : 0, X.camera);
      sl.ln(dt, on && own ? 1 : 0, X.camera);
    });
  }

  // 镜头：按现在的台数、系统数取景（数一变，plan-library.js 重新取景）
  const view = () => {
    const xs = px(nP());
    const x0 = Math.min(Math.min(...xs) - 1.1, sx(nS() - 1) - (S.withFq === false ? 1.0 : 1.8));
    const b = new THREE.Box3(new V3(x0, 0, SZ - 0.7), new V3(Math.max(...xs) + 1.1, 2.6, PZ + (S.withVfd ? 1.6 : 0.9)));
    return { box: S.withFq === false ? b : union(b, ptBox(cloud, 0.8)), dir: [0.15, 0.62, 1] }; // 不画云（第 7 条）就不框云（11-12：原来照样框进去，白占画面上面一截）
  };
  return { tick, view, cloud };
}
