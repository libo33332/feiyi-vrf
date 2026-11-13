// 方案库第 1 条「单控主机 + 天气预报」方式二「新加飞奕箱」的三维件（2026-11-13 用户清单，a1.js 的 ways[1] 用）。
// 用户原话：「安装流程多了一个外加一个飞奕柜子，就放在主机旁边就行」；清单：箱子 × 1（标准箱）、30W电源 × 1、每台主机一个 W01P；南向 4G。
// 摆法：B1 机房 1# 主机控制柜（c1，装在 1# 主机筒体上方）南边挨着挂一个飞奕标准箱（门上贴飞奕标），和原有柜子排成一排：门都朝东、底边对齐、前脸齐平，中间空 2 cm。
//   不找远处的空地（用户纠正过）。箱子和主机南头的端盖法兰之间只有三十来厘米，所以箱子做成 0.30 × 0.40 × 0.16 m。
// 箱里一条导轨（安装板坐标 y 0.13，箱子自带）：右头（挨着 1# 主机控制柜那头）30W开关电源 × 1，往左一排 W01P（每台主机一个，1# 挨着电源，再往左 2#、3#、4#）。
//   220V：从旁边 1# 主机控制柜端子排引来，穿两边侧板进箱，接 30W开关电源；30W 出 24V（红、黑线）沿 W01P 顶上走，给每个 W01P。
//   485：1# 主机控制柜主控板的 485 口沿线槽走到南侧板，穿到箱里接 W01P 1#；2# 主机控制柜的 485 线出柜顶、沿上方（离地 2.45 m）拉到箱顶，进箱接 W01P 2#。
//   箱顶每个 W01P 一根 4G 吸盘天线（天线线照第 4 条方式二的画法，从 W01P 顶上直接往上出箱顶）。
//   原有主机控制柜里不装我们的东西（原厂开关电源照旧在）。空气开关：用户清单里没写，先不画（大脑去问用户）。
// 步骤键：fyspot（② 预留位）fybox（挂空箱）fyin（30W + W01P）fypow（220V、24V）fy485（1# 的 485 线）fy485b（2# 的 485 线）fyant（天线）。
//   ③ 的配套牌、说明牌按巡看第几站出（seg3），不占步骤键。
// ⑥ 配套数量：主机换成一排复制的（lib-row.js），箱子跟着这一排的 1# 走（3 台以上 1# 在东头 x -5.2，照 lib-row.js 默认的排法），
//   箱里 W01P 按主机台数加减（最多画 4 个，多的写在牌子上），30W开关电源一直 1 个；箱外的 485、220V 线收起（一排复制的主机柜里没有这些线）。
// 柜门：1# 主机控制柜的门合页在南边，开到 112° 时正好挡在飞奕箱前面，所以看飞奕箱（或预留位）的时候 1# 主机控制柜关着门；②、③ 两块按巡看第几站开关（tick）。
// 数字都是教学示意。
import { pipe, block, cyl, M as MAT } from '../kit/equipment.js';
import { W01G_LEDS } from '../chiller-panels.js';
import { led } from '../parts.js';

export function mountBox(ctx, { M, isNew }) {
  const { X, THREE, LIB, world, item, anim, door, c1, c2, W01, V, CAM, SIG, CLOUDV, link, waves, pulse, BLUE, ORANGE, GREEN, WIRE_R, psu30, P30, CHLS, cabBox, ptBox, union, VIEW } = ctx;
  const V3 = THREE.Vector3;
  const has = (k) => LIB.installed.has(k);
  const TG = 'tag tag-main tag-lib';
  const DOT = '#b8ffcf';
  const path = (pts) => {
    const c = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return c;
  };
  const html = (t, h) => t.element.innerHTML !== h && (t.element.innerHTML = h);
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));

  // ---------- 箱子 ----------
  const W = 0.3, H = 0.4, D = 0.16, GAP = 0.02, R = 0.13, K = 1.2, MAX = 4; // K：产品放大倍数（和主机控制柜里的 W01P 一样 1.2 倍）；MAX：箱里最多画几个 W01P
  const BX = -(c1.w / 2 + GAP + W / 2), BZ = c1.d / 2 - D / 2; // 箱子中心在 1# 主机控制柜坐标里的位置（柜子局部 x 往北，负的往南；z 往东，前脸对齐）
  const FB = X.cabinet({ at: V(c1, [BX, 0, BZ]), rotY: Math.PI / 2, w: W, h: H, d: D, plate: ['飞奕', '标准箱'], name: '飞奕箱（新加）', near: true, fly: true });
  FB.g.userData.lib = [M];
  door('fybox', FB);
  item('fybox', [M], FB.g);
  const FI = FB.inside, FZP = FI.position.z; // 安装板坐标：x -0.15～0.15（+x 往北，挨着 1# 主机控制柜那头）、y 离箱底、z 离安装板
  const HOME = FB.g.position.clone();
  block(FI, [-0.118, R, 0], [0.118, R + 0.03, 0.012], MAT.steel); // 导轨（标准箱自带）
  for (const x of [-0.105, 0.105]) block(FB.g, [x - 0.012, -0.07, -D / 2], [x + 0.012, 0, -D / 2 + 0.03], MAT.steel); // 底下两个支架，落在主机筒体上（和旁边控制柜一样）
  let drop = 0; // 挂箱那一步：箱子从上面落到位
  anim('fybox', [M], (u) => (drop = 1 - ease(u)), 0.9);
  // 箱子安装板坐标 → 1# 主机控制柜坐标 → 世界（箱子在原位时）
  const B2C = ([x, y, z]) => [x + BX, y, FZP + z + BZ];
  const CW = (p) => V(c1, p), BW = (p) => V(c1, B2C(p));

  // ---------- 箱里的产品：30W开关电源 × 1、W01P × 主机台数 ----------
  const PS_X = 0.084, PS_W = P30.w * K, PS_TOP = R + P30.h * K;
  const WP_W = 0.0324, W_TOP = R + 0.135 * K; // W01P 1.2 倍：宽 32 mm、高 162 mm
  const WX = (k) => PS_X - PS_W / 2 - 0.012 - WP_W / 2 - k * (WP_W + 0.008); // 第 k 个 W01P 的中心 x（0 是 1#，挨着电源）
  const nBox = () => (LIB.stage === 6 ? Math.max(1, Math.min(MAX, Math.round(LIB.qty?.chillers ?? 2))) : 2);
  const nAll = () => (LIB.stage === 6 ? Math.max(1, Math.round(LIB.qty?.chillers ?? 2)) : 2);
  psu30(FB, [PS_X, R], { scale: K, key: 'fyin', schemes: [M], label: '30W开关电源 × 1 · 供 24V' });
  const fw = Array.from({ length: MAX }, (_, k) => {
    let g;
    if (k === 0) g = X.din(FB, 'W01P', [WX(0), R], { scale: K, text: 'W01P × 2 · 每台主机一个', labelAt: [-0.03, 0.272, 0.12] }); // 牌子贴着箱顶（下面 W01P 顶上走 24V 红黑线，别压住）
    else {
      g = X.piece('W01P', FI);
      g.position.set(WX(k), R, 0.012);
      g.add(X.product('W01P', K));
      g.userData.cabinet = FB;
    }
    Object.assign(g.userData, { lib: [M], libOnly: true, lift: 0.12, when: () => has('fyin') && k < nBox() });
    const leds = W01G_LEDS.map((p, i) => led(g, p, ['#52f07a', '#52f07a', '#3fb6ff', '#ff3b2f'][i], { size: [0.0034, 0.0016] }));
    return { g, leds };
  });
  // 24V（红、黑）：电源顶上出来，沿 W01P 顶上走，到每个 W01P 往下接；每个 W01P 一段（第 k 段从上一个 W01P 接过来），跟着 W01P 加减
  const RED = '#d8322b', BLK = '#1d1f22', YB = W_TOP + 0.012;
  const v24 = Array.from({ length: MAX }, (_, k) => {
    const g = new THREE.Group();
    FI.add(g);
    for (const [col, dx, dy, z] of [[RED, -0.004, 0, 0.04], [BLK, 0.004, 0.004, 0.046]]) {
      const from = k === 0 ? [[PS_X + dx * 1.2, PS_TOP, z], [PS_X + dx * 1.2, YB + dy, z]] : [[WX(k - 1) + dx, YB + dy, z]];
      pipe(g, [...from, [WX(k) + dx, YB + dy, z], [WX(k) + dx, W_TOP, z]], 0.0018, col);
    }
    return g;
  });
  // 220V 进 30W开关电源顶上：棕（L）、蓝（N）两根短线，接从 1# 主机控制柜来的电源线
  const p220 = [['#8a4b2a', PS_X - PS_W * 0.3], ['#2457c5', PS_X]].map(([col, x]) => pipe(FI, [[x, PS_TOP, 0.061], [x, 0.258, 0.061]], 0.0018, col));
  item('fypow', [M], ...p220);

  // ---------- 箱外、跨柜子的线（不归楼的组，世界坐标；⑥ 一排复制的主机柜里没有这些线，收起）----------
  const G = new THREE.Group();
  G.userData.campusSkip = true;
  G.userData.lib = [M];
  world.add(G);
  const not6 = (k) => () => has(k) && LIB.stage !== 6;
  // 柜里、箱里的 485 线：发光的绿（照 lib-a.js 方式一的 W485），柜里线细，不发光看不出来
  const W485 = new THREE.MeshStandardMaterial({ color: GREEN, emissive: GREEN, emissiveIntensity: 0.55, roughness: 0.5 });
  const wire485 = (pts) => Object.assign(pipe(G, pts, 0.004, GREEN), { material: W485 }); // 柜里的线 0.004（lib-a.js 的统一粗细）
  const GLAND = MAT.dark;
  const gland = (p, axis = 'z') => cyl(G, 0.008, 0.014, p, GLAND, { axis, segments: 12 }); // 穿线的格兰头（柜子侧板上）
  const zp1 = c1.inside.position.z, zb1 = W01[0].ctl.labelAt.port[2] - 0.03, zw1 = zp1 + 0.036; // 1# 主机控制柜：安装板、主控板、线槽盖的 z
  const SW = -c1.w / 2, BWALL = W / 2 + BX; // 1# 主机控制柜南侧板外面、飞奕箱北侧板外面（1# 主机控制柜坐标 x）
  // 220V：1# 主机控制柜端子排 → 柜里底下往南 → 穿南侧板 → 飞奕箱北侧板 → 箱里往上 → 30W开关电源顶上
  const Z61 = B2C([0, 0, 0.061])[2];
  const pow = [[0.039, 0.087, zp1 + 0.048], [0.039, 0.062, zp1 + 0.048], [0.039, 0.062, zp1 + 0.03], [0.124 + BX, 0.062, zp1 + 0.03], [0.124 + BX, 0.062, Z61], [0.124 + BX, 0.258, Z61], [PS_X - PS_W * 0.15 + BX, 0.258, Z61]];
  item(not6('fypow'), [M], pipe(G, pow.map(CW), 0.0035, '#4a4f55'), gland(CW([SW, 0.062, zp1 + 0.03])), gland(CW([BWALL, 0.062, zp1 + 0.03])));
  // 485（1# 主机）：主控板 485 口 → 竖线槽 → 中间线槽往南 → 穿南侧板 → 飞奕箱北侧板 → 箱里往下、从导轨底下往左 → W01P 1# 底下的 485 端子
  const ZT = B2C([0, 0, 0.0508])[2]; // W01P 485 端子的 z（模型实测：背面往前 32 mm × 1.2）
  const a485 = [[-0.065, 0.322, zb1 + 0.006], [-0.05, 0.322, zb1 + 0.006], [-0.05, 0.322, zw1], [-0.043, 0.322, zw1], [-0.043, 0.19, zw1], [0.118 + BX, 0.19, zw1], [0.118 + BX, 0.108, zw1], [WX(0) + BX, 0.108, zw1], [WX(0) + BX, 0.108, ZT], [WX(0) + BX, R + 0.0136, ZT]].map(CW);
  item(not6('fy485'), [M], wire485(a485), gland(CW([SW, 0.19, zw1])), gland(CW([BWALL, 0.19, zw1])));
  const hand1 = pulse(G, path([...a485].reverse()), { color: DOT, r: 0.008 }); // 光点：0 在 W01P 1#、1 在主控板
  // 485（2# 主机）：主控板 485 口 → 上线槽 → 柜顶出去 → 往上到 2.45 m → 往东到飞奕箱正上方 → 往下进箱顶（南头）→ 沿南侧板下来、从导轨底下往右 → W01P 2#
  const c2l = (p) => V(c2, p);
  const zp2 = c2.inside.position.z, zb2 = W01[1].ctl.labelAt.port[2] - 0.03, zw2 = zp2 + 0.037, EX = -0.17, TOP2 = c2.h + 0.02, Y2 = 2.45;
  const b485in2 = [[-0.065, 0.333, zb2 + 0.006], [-0.05, 0.333, zb2 + 0.006], [-0.05, 0.333, zw2], [-0.043, 0.333, zw2], [-0.043, 0.41, zw2], [EX, 0.41, zw2], [EX, TOP2, zw2]].map(c2l);
  const e2 = b485in2[b485in2.length - 1], t2 = BW([-0.122, H + 0.02, 0.03]);
  const b485out = [e2, [e2[0], Y2, e2[2]], [t2[0], Y2, e2[2]], [t2[0], Y2, t2[2]], t2];
  const b485box = [[-0.122, H + 0.02, 0.03], [-0.122, 0.102, 0.03], [WX(1), 0.102, 0.03], [WX(1), 0.102, 0.0508], [WX(1), R + 0.0136, 0.0508]].map(BW);
  item(not6('fy485b'), [M], wire485(b485in2), pipe(G, b485out, WIRE_R, GREEN), wire485(b485box), gland(e2, 'y'), gland(t2, 'y'));
  const hand2 = pulse(G, path([...b485box].reverse().concat([...b485out].reverse().slice(1), [...b485in2].reverse().slice(1))), { color: DOT, r: 0.016 }); // 0 在 W01P 2#、1 在 2# 主机主控板

  // ---------- 箱顶 4G 吸盘天线（每个 W01P 一根）、天线线；上云 / 下发飞线 ----------
  const ZA = FZP + 0.025;
  const ant = Array.from({ length: MAX }, (_, k) => {
    const g = new THREE.Group();
    FB.g.add(g);
    cyl(g, 0.014, 0.008, [WX(k), H + 0.024, ZA], MAT.dark, { segments: 16 }); // 吸盘
    cyl(g, 0.005, 0.18, [WX(k), H + 0.118, ZA], MAT.dark, { segments: 8 });
    const wire = pipe(g, [[WX(k), W_TOP, ZA], [WX(k), H + 0.02, ZA]], 0.0016, '#16181a'); // 天线线：W01P 顶上直接往上穿出箱顶（照第 4 条方式二）
    const tip = new THREE.Object3D();
    tip.position.set(WX(k), H + 0.21, ZA);
    g.add(tip);
    return { g, wire, tip, up: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.8, dots: 3, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 }) };
  });
  const wv = waves(FB.g, [(WX(0) + WX(1)) / 2, H + 0.21, ZA], { size: 0.3 });
  const down = link(SIG, CLOUDV, ant[0].tip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 });

  // ---------- ② 预留位：箱子大小的半透明白块 + 12 条亮绿棱（只画绿色半透明块，落在绿色主机上看不出来，11-13 截图查到）+ 牌子 ----------
  const spot = new THREE.Group();
  spot.position.copy(HOME).add(new V3(0, H / 2, 0));
  spot.quaternion.copy(FB.g.quaternion);
  G.add(spot);
  spot.add(new THREE.Mesh(new THREE.BoxGeometry(W, H, D), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false })));
  { const EDGE = new THREE.MeshBasicMaterial({ color: '#35c46a', toneMapped: false }), t = 0.008;
    for (const [sx, sy, sz] of [[W, t, t], [t, H, t], [t, t, D]]) {
      const ax = sx > t ? 0 : sy > t ? 1 : 2;
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const p = [0, 0, 0], o = [0, 1, 2].filter((k) => k !== ax), half = [W / 2, H / 2, D / 2];
        p[o[0]] = a * half[o[0]];
        p[o[1]] = b * half[o[1]];
        const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), EDGE);
        m.position.set(...p);
        spot.add(m);
      }
    } }
  const tourI = () => LIB.tourI ?? 0;
  const SPOT_TAG = BW([-W / 2 - 0.3, H * 0.7, 0.1]); // 预留位南边（画面左边）：上面是 1# 主机控制柜的「已有：主控板 485 通讯口」牌，放上面会叠（11-13 截图查到）
  item(() => has('fyspot') && !has('fybox') && !(LIB.stage === 2 && tourI() === 0), [M], spot, X.tag(G, '<b>预留</b> · 飞奕箱挂在这里<br>1# 主机控制柜旁边，挨着排成一排', SPOT_TAG, `${TG} tag-note`)); // ② 第 1 站看 485 口时不出（会露在画面边上）

  // ---------- 牌子 ----------
  // ③ 巡看第 1 站：配套牌（箱子头上）、说明牌（箱门外侧，往南让开开着的门）；第 2 站：原有主机控制柜只拉 485 线
  const seg3 = (i) => () => LIB.stage === 3 && tourI() === i;
  item(seg3(0), [M], X.tag(FB.g, '<b>标准箱 × 1</b> · <b>30W开关电源 × 1</b> · <b>W01P × 2</b>（每台主机一个）', [0, H + 0.36, 0], `${TG} tag-rule`));
  const REC_AT = [-W / 2 - 0.42, H * 0.5, D / 2 + 0.24];
  item(seg3(0), [M], X.tag(FB.g, '<b>新加飞奕标准箱</b> · 门上贴飞奕标<br>挂在 1# 主机控制柜旁边<br>W01P 接主控板 485 口 · 4G 上云<br>30W开关电源给每个 W01P 供 24V', REC_AT, `${TG} tag-note tag-rec`));
  const NOTE_C1 = [0.04, c1.h + 0.2, c1.d / 2 + 0.05]; // 1# 主机控制柜头上（这一块 quiet，柜子自己的「点击开门」牌收着；放北边会挡住柜里右半边，11-13 截图查到）
  item(seg3(1), [M], X.tag(c1.g, '<b>原有主机控制柜 · 不装东西</b><br>主控板 485 线拉到旁边飞奕箱', NOTE_C1, `${TG} tag-note tag-rec`));
  // ④ 这一步装的线
  const stepIs = (k) => () => LIB.stage === 4 && LIB.anim.has(k);
  item(stepIs('fypow'), [M], X.tag(G, '220V · 从旁边 1# 主机控制柜引来', CW([SW - GAP / 2, -0.06, c1.d / 2 + 0.1]), `${TG}`));
  item(stepIs('fy485'), [M], X.tag(c1.g, '485 线：主控板 485 口 → 穿侧板 → 飞奕箱 W01P 1#', [-0.06, c1.h + 0.14, c1.d / 2 + 0.05], `${TG}`));
  item(stepIs('fy485b'), [M], X.tag(G, '485 线：2# 主机控制柜 → 沿上方 → 飞奕箱 W01P 2#', [t2[0], Y2 - 0.5, t2[2]], `${TG}`)); // 挂在往下落到飞奕箱那一段旁边（放线中间会被画面上沿切掉）
  // ⑥ 箱子东边（头上是一排主机的「1# 主机」牌，放上面、下面都会叠；11-13 截图查到）：W01P 几个、30W开关电源 1 个
  const t6 = X.tag(FB.g, '', [-0.6, -0.5, D / 2 + 1.1], `${TG} tag-rule`); // 往南、往下、往东挪：一排主机的牌子都在主机头上

  // ---------- 镜头（柜门朝东；箱子在 1# 主机控制柜南边。看柜子里面从东边略偏北看：两个柜门的合页都在南边，往东南开） ----------
  // 预留位：框 1# 主机控制柜、预留位（箱子还没挂，FB 这时在上面 0.3 m 等着落下来，不能用 cabBox(FB)）和南边的牌子
  VIEW.fyspot = () => ({ box: union(cabBox(c1, 0.05), new THREE.Box3().setFromObject(spot), ptBox(SPOT_TAG, 0.15)), dir: [1, 0.3, 0.42] });
  VIEW.fybox = () => ({ box: union(cabBox(c1, 0.15), cabBox(FB, 0.3)), dir: [1, 0.3, 0.38] });
  VIEW.fyin = () => ({ box: cabBox(FB, 0.05), dir: [1, 0.12, -0.2], pad: 1.02 });
  VIEW.fypow = () => ({ box: union(cabBox(FB, 0.05), ptBox(CW([SW - GAP / 2, -0.04, c1.d / 2 + 0.1]), 0.06)), dir: [1, 0.16, -0.24] });
  VIEW.fy485a = () => ({ box: union(cabBox(c1, 0.15), ptBox(CW([SW - GAP / 2, 0.19, zw1]), 0.08)), dir: [1, 0.3, -0.3] });
  // 2# 的 485 线：写死的镜头（自动取景要把 6 m 外的 2# 主机控制柜和飞奕箱一起框进讲解条上面那一小块，两个柜子都缩成一点；11-13 试了东南、正东几个方向，
  //   从东南偏东高处、透视着看最清楚：上面远处 2# 主机控制柜开着门，线从柜顶上去、沿上方过来，落进近处开着门的飞奕箱）
  CAM.fy485b = [[-4.0, 3.55, 1.2], [-11.0, 1.05, -0.6]];
  VIEW.fyrec = () => ({ box: union(cabBox(FB, 0.4), ptBox(V(FB, REC_AT), 0.22)), dir: [1, 0.2, -0.2] });
  VIEW.fyc1 = () => ({ box: union(cabBox(c1, 0.1), cabBox(FB, 0), ptBox(V(c1, NOTE_C1), 0.12)), dir: [1, 0.26, -0.42] }); // ③ 第 2 站：1# 主机控制柜开着门、头上的说明牌

  // ---------- 每帧 ----------
  let T = 0, dx = 0, lastSeg = null;
  function tick(dt, mode, { fxT, fx }) {
    T += dt;
    const on = LIB.open && mode === M && isNew(), st = LIB.stage, row6 = on && st === 6, n = nBox();
    // ⑥ 箱子跟着一排主机的 1# 走（lib-row.js：1、2 台时 1# 在原位，3 台以上 1# 在东头 x -5.2）
    const want = row6 ? (nAll() <= 2 ? 0 : -5.2 - CHLS[0].gx) : 0;
    dx = row6 ? dx + (want - dx) * (1 - Math.exp(-dt / 0.25)) : 0;
    FB.g.position.set(HOME.x + dx, HOME.y + drop * 0.3, HOME.z);
    // 1# 主机控制柜的门跟着巡看走（门合页在南边，开着正好挡在飞奕箱 / 预留位前面）：
    //   ② 预设场景 第 1 站看主控板 485 口开门、第 2 站看旁边的预留位关门；③ 推荐产品 第 1 站看飞奕箱关门、第 2 站看柜里的 485 线开门。
    //   只在换站那一下摆（中途自己点柜门开关不会被拉回来）
    const seg = on && (st === 2 || st === 3) ? `${st}:${tourI()}` : null;
    if (seg && seg !== lastSeg) X.toggle(c1, st === 2 ? tourI() === 0 : tourI() === 1);
    lastSeg = seg;
    // 箱里多出来的 24V 线、天线跟着 W01P 个数
    v24.forEach((g, k) => (g.visible = on && has('fypow') && k < n));
    ant.forEach((a, k) => (a.g.visible = on && has('fyant') && k < n));
    // 指示灯：接上 24V 后电源常亮、运行慢闪；装了天线上云后 4G 灯快闪
    const powered = on && has('fypow'), up = powered && has('fyant') && has('cloud');
    for (const w of fw) {
      w.leds[0](powered ? 1 : 0);
      w.leds[1](powered ? (Math.sin(T * 3) > 0 ? 1 : 0.2) : 0);
      w.leds[2](up ? (Math.sin(T * 9) > 0 ? 1 : 0.2) : 0);
      w.leds[3](0);
    }
    // 上云（蓝）：箱顶每根天线连云平台；⑤ 下发（橙）：云平台 → W01P 1# 的天线
    const upOn = on && has('fyant') && has('cloud') && (row6 || !LIB.plan?.stages?.[st]?.hideUplink) ? 1 : 0;
    ant.forEach((a, k) => a.up(dt, upOn && k < n ? 1 : 0, X.camera));
    wv(dt, upOn, X.camera);
    down(dt, on && fx && fxT > 1.6 && fxT < 2.9 ? 1 : 0, X.camera);
    // 485 光点：④ 线接好以后来回跑；⑤ 2.6～3.4 秒 W01P 1# → 主控板
    let u1 = null, u2 = null;
    if (on && LIB.handOn) {
      const k = (T % 1.6) / 0.8;
      if (has('fy485')) u1 = k <= 1 ? k : 2 - k;
      if (has('fy485b')) u2 = (T % 3.2) / 3.2;
    }
    if (on && fx && fxT > 2.6 && fxT < 3.4) u1 = (fxT - 2.6) / 0.8;
    hand1(u1);
    hand2(u2);
    // 牌子：W01P 个数；⑥ 箱子东边那块
    const lb = fw[0].g.userData.label;
    if (lb) html(lb, `W01P × ${nAll()} · 每台主机一个${nAll() > MAX ? `（箱里画 ${MAX} 个）` : ''}`);
    t6.userData.hidden = !(row6 && has('fybox'));
    if (row6) html(t6, `<b>飞奕箱</b> W01P × ${nAll()} · 30W开关电源 × 1${nAll() > MAX ? `<br>（箱里画 ${MAX} 个 W01P，清单照填的数）` : ''}`);
  }
  return { FB, tick };
}
