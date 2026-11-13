// 方案库 · 水冷机组 · 中投资 · 序号 5「机房群控系统」（原文 20%*100%：FQ11 每个项目每800个点一个；W01P 每台主机一个；4G温湿度 每个典型房间装一个；FQ24 每2台水泵一个；进回水温度+变送器 每个水系统一套）。A 楼 B1，方案号 9。原文第 36-47 行。
// 画面为主（v2），写法照 plans/a3.js、a4.js：第 4 条的四样（W01P、4G 温湿度、FQ24、温度传感器）再加一台 FQ11 群控主控器，把主机、水泵、房间的数据汇到一起、统一调度。原文没有 FQ31、WTEE，不画。
// 2026-11-11 用户（经大脑）：第 5 条也做两种装法（plan.ways，plan-library.js 切换，当前装法 LIB.way）：
//   方式一 old「原有柜子里加装」：W01P 照旧装进 1#、2# 主机原有的控制柜（共用件 w1 / w2，柜里各 50W 开关电源、柜顶 4G 天线）；
//     FQ11、FQ24 × 1、开关电源 120W 装进配电室 4# 柜（客户原有的变频器柜，不贴飞奕标）下排导轨的空位（和第 3、4 条方式一同一条导轨）：
//     开关电源 x 0.06、FQ24 x 0.19、FQ11 x 0.29；FQ24 的 485 短线在柜里手拉手接冷冻泵 1#、2# 两台变频器，FQ24 → FQ11 柜里一段短网线（组网方式待核），
//     220V 取自柜里 X1 端子排；温度传感器的线拉回 4# 柜接 FQ24（接法待核）；FQ11 从 4# 柜顶经网络连飞奕云平台（待核）。不挂群控柜、不用水泵控制箱。步骤键 o5*。
//   方式二 new「新加飞奕箱」：B1 后墙东段的预留位（绿色虚线框）挂一台新的机房群控柜（门上贴飞奕标），FQ11、FQ24、W01P × 2、开关电源 120W 全装在里面：
//     上排导轨 开关电源 + W01P × 2（⑥ 最多 8 个，往右排），下排导轨 FQ11 + FQ24（⑥ 最多 4 个，往右排）；
//     两台主机主控板的 485 线从主机控制柜顶出来沿顶板拉到群控柜接 W01P（主机控制柜里不装 W01P、柜顶不装天线）；FQ24 的 485 线沿后墙顶上拉到 4# 柜接两台变频器；
//     两支温度传感器的线拉回群控柜接 FQ24（接法待核）；柜顶两根 4G 吸盘天线（两台 W01P），FQ11 经网络上云（待核）。步骤键 g5* / n5*。
//   两种都有：3F、4F 客房各一台 4G 温湿度（共用件 r1 / r2）；冷冻水供、回水总管各一支温度传感器（共用件 tCS / tEV，线由本条自己画，不用 lib-a.js 拉到水泵控制箱的 tCSw / tEVw）。
// 后墙上几根线的高度（避开总管 2.9 m、桥架 3.72 m）：主机 485 3.22 / 3.26 m，温度传感器 3.38 / 3.42 m，FQ24 → 4# 柜 3.56 m；离后墙的距离也错开（z -2.91 / -2.88 / -2.92）。
// 数字（出水 7 → 9 ℃、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、机房总功率 210 → 168 kW、项目点位数 300）都是教学示意，不是实测。
// ⑥：主机台数 lib-row.js（方式二复制的主机柜里不放 W01P），典型房间数 a2-rooms.js，水泵台数、水系统个数 plans/a5-parts.js（方式一每 2 台泵一个原有变频柜、第 1 个是 4# 柜带 FQ11；
//   方式二泵这边不立柜子，FQ24 都在群控柜里）；「项目点位数」只变清单和牌子（FQ11 = 点位数 ÷ 800 向上取整）。
import { mountRow } from '../lib-row.js';
import { roomExtras, mountRooms } from './a2-rooms.js';
import { pumpRow5 } from './a5-parts.js';
import { pipe, cyl, M as MAT, SUP, RET } from '../kit/equipment.js';

export const META = { mode: 9, name: '水冷机组 · 机房群控系统', products: ['FQ11', 'W01P', '30W开关电源', '4G温湿度', 'FQ24', '温度传感器'] }; // 30W开关电源：每台主机一个，给 W01P 供电（11-12 用户定）

export default function planA5(ctx) {
  const { X, THREE, LIB, world, item, door, V, c1, CLOUDV, SIG, W01, cabBox, ptBox, union, chlBox, link, pulse, waves, ORANGE, BLUE, GREEN, VIEW, ROOMS, HDR, AX0, CHWP, DUTY4, FLOORS, tagLib, psu30, P30, psu, box: rbox } = ctx;
  const M = META.mode;
  const TG = 'tag tag-main tag-lib';
  const V3 = THREE.Vector3;
  const WR = ctx.WIRE_R ?? 0.007, WI = 0.004, NET = '#33507a', DOT = '#b8ffcf', NETDOT = '#dfe8f3';
  const has = (k) => LIB.installed.has(k);
  const isOld = () => LIB.way !== 'new', isNew = () => LIB.way === 'new';
  const tourI = () => LIB.tourI ?? 0;
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const html = (t, h) => t.element.dataset.h !== h && ((t.element.innerHTML = h), (t.element.dataset.h = h));
  const path = (pts) => {
    const c = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return c;
  };
  const toW = (obj, pts) => (obj.updateMatrixWorld(true), pts.map((p) => obj.localToWorld(new V3(...p)).toArray()));
  let plan = null; // 下面定义；判断函数里每帧读（装法切换后 plan.steps 换成那种装法的）
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1);
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[stepNow()]?.show?.includes(k);
  const camNow = () => {
    if (LIB.stage === 4) return plan?.steps?.[stepNow()]?.cam ?? null;
    const st = plan?.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };

  // =====================================================================================================
  // 方式一：配电室 4# 柜（客户原有）下排导轨装 75W开关电源 + FQ24 + FQ11（DUTY4.inside：x 往北、y 离地；下排导轨 y 0.68 方案库里整条空着）
  // =====================================================================================================
  const Q = { psu: 0.06, fq24: 0.19, fq11: 0.29, rail: 0.68 }, ZD = -0.255, D4I = DUTY4.inside; // ZD：柜里走线离柜子中心的 z（DUTY4.g 坐标，和第 3、4 条一样）
  const H24 = 0.103, H11 = 0.14; // 产品高（1 倍，11-11 量过）：中心对准导轨
  const oFq24 = X.din(DUTY4, 'FQ24', [Q.fq24, Q.rail - H24 / 2], { scale: 1, text: 'FQ24 · 冷冻泵 1#、2#', labelAt: [0, 0.15, 0.1] });
  const oFq11 = X.din(DUTY4, 'FQ11', [Q.fq11, Q.rail - H11 / 2], { scale: 1, text: 'FQ11 · 群控主控器', labelAt: [0.09, -0.05, 0.12] });
  for (const g of [oFq24, oFq11]) (g.position.z = 0), tagLib(g, 'o5', [M]), (g.userData.libOnly = true);
  const oPs = psu(D4I, [Q.psu, Q.rail, 0], { watt: 75, scale: 1, key: 'o5', schemes: [M], to: [[Q.fq24 + 0.01, Q.rail - H24 / 2 + 0.003, 0.03], [Q.fq11 + 0.008, Q.rail - H11 / 2 + 0.003, 0.03]] });
  if (oPs.tag) oPs.tag.position.set(-0.05, -oPs.h / 2 - 0.075, 0.08); // 牌子放电源左下（上面是 FQ24 的牌，右边是 FQ11 的牌）
  // 接线（柜里，半径 0.004）：220V 从电源顶上接到正上方 X1 端子排；FQ24 顶上 → 沿 X1 右边往上 → 两台变频器的 485 口（手拉手）；FQ24 → FQ11 短网线（顶上走）
  const O485 = [[0.17, Q.rail + 0.052, ZD], [0.17, 1.22, ZD], [0.17, 1.22, 0.124], [0.155, 1.22, 0.124], [0.155, 1.315, 0.124], [-0.155, 1.315, 0.124]];
  const ONET = [[0.212, Q.rail + 0.052, ZD], [0.212, 0.77, ZD], [0.29, 0.77, ZD], [0.29, Q.rail + H11 / 2 + 0.001, ZD]];
  item('o5w', [M], pipe(D4I, [[Q.psu - 0.008, Q.rail + 0.08, 0.045], [Q.psu - 0.008, 0.905, 0.045]], WI, '#2b2f33'), pipe(DUTY4.g, O485, WI, GREEN), pipe(DUTY4.g, ONET, WI, NET));
  // FQ11 上云的网线：FQ11 顶上 → 往北贴着柜子右边往上 → 柜顶（再往外经网络连云平台，怎么接网待核）
  const OUP = [[0.302, Q.rail + H11 / 2 + 0.001, ZD - 0.02], [0.302, 0.785, ZD - 0.02], [0.432, 0.785, ZD - 0.02], [0.432, 2.2, ZD - 0.02]];
  item('o5up', [M], pipe(DUTY4.g, OUP, WI, NET));
  const oUpTip = new THREE.Object3D();
  oUpTip.position.set(0.432, 2.26, ZD - 0.02);
  DUTY4.g.add(oUpTip);
  // ② 柜里的空位：半透明绿框（一闪一闪）+ 牌子；两台变频器自带 485 口
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
  {
    const spot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.07), SPOT);
    spot.position.set(0.19, Q.rail, 0.036);
    spot.add(new THREE.LineSegments(new THREE.EdgesGeometry(spot.geometry), new THREE.LineBasicMaterial({ color: '#1f9a50', toneMapped: false })));
    D4I.add(spot);
    item('o5spot', [M], spot, X.tag(D4I, '<b>已有：</b>下排导轨有空位', [0.19, 0.53, 0.1], `${TG} tag-note`));
  }
  item('a5vfd485', [M], X.tag(DUTY4.g, '<b>已有：</b>两台变频器（冷冻泵 1#、2#）自带 <b>485</b> 口', [0, 1.17, 0.15], `${TG} tag-note`));
  // 温度传感器的线（方式一）：总管 → 顶板 → 4# 柜顶北头（柜子局部 x 0.40 / 0.412 → 世界 z = 1.09 - x）→ 沿柜里右边下来 → FQ24 顶上（接法待核）
  const QIN = { CS: 0.4, EV: 0.412 };
  const senKeys = ['CS', 'EV'].filter((k) => HDR?.[k]);
  const oSen = senKeys.map((k) => {
    const e = HDR[k].exit, zw = 1.09 - QIN[k], dx = k === 'CS' ? -0.005 : 0.007;
    const out = [[e[0], e[1], e[2]], [e[0], 3.55, e[2]], [e[0], 3.55, zw], [AX0 + 0.16, 3.55, zw], [AX0 + 0.16, 2.22, zw]];
    const inn = [[QIN[k], 2.2, -0.165], [QIN[k], 0.8, -0.165], [QIN[k], 0.8, ZD], [Q.fq24 + dx, 0.8, ZD], [Q.fq24 + dx, Q.rail + 0.052, ZD]];
    item('o5tw', [M], pipe(world, out, WR, GREEN), pipe(DUTY4.g, inn, WI, GREEN));
    return [...out, ...toW(DUTY4.g, inn)];
  });

  // =====================================================================================================
  // 方式二：B1 后墙东段新挂的机房群控柜（柜门朝南 +z，门上贴飞奕标）。inside 坐标：x 往东、y 离柜底、z 离安装板
  // =====================================================================================================
  const CW5 = 0.84, CH5 = 1.0, CD5 = 0.28, R1 = 0.62, R2 = 0.3, SC = 1.3;
  const CAB_AT = [-5.85, 1.0, -3 + CD5 / 2];
  const gcab = X.cabinet({ at: CAB_AT, w: CW5, h: CH5, d: CD5, plate: ['机房群控', '系统控制柜'], name: '机房群控柜（新加）', near: true, fly: true, rails: [R1, R2] });
  item('g5cab', [M], gcab.g);
  door('g5', gcab);
  const GI = gcab.inside;
  const YC1 = R1 + 0.015, YC2 = R2 + 0.015; // 导轨中心
  const HW = 0.135 * SC, HF11 = H11 * SC, HF24 = 0.103 * SC; // W01P、FQ11、FQ24 高（1 倍 0.135 / 0.14 / 0.103 m）
  // 上排导轨（11-12 用户定 W01P 各配一个 30W开关电源）：最左 75W开关电源（给 FQ11、FQ24 供电），往右一套套 30W + W01P（电源在 W01P 左边），一套宽 0.085；
  //   右头 x 0.36 起是温度传感器的线下来的地方，所以最多画 G_MAX 套，主机再多只进清单（画面上出一块「另有 n 台」）。主机来的 485 线从 75W 和第一套中间下来。
  //   11-12 大脑走查：导轨上原来只隔 1.3 mm（不叠），但 W01P（深 112 mm）比 30W（深 76 mm）厚，斜着看挡住 30W。改成中间空 10 mm、两套之间空 6 mm（柜子不加宽、产品不缩）；
  //   第一套的 30W 左边留在 x -0.224（和原来一样，左边走主机来的 485 线），第 6 套 W01P 右边到 0.349；温度传感器的线从 x 0.3 挪到 0.36
  const G_MAX = 6, G30_DX = (0.035 + 0.0455) / 2 + 0.01; // 30W 中心在 W01P 中心左边多少（1.3 倍实测：W01P 宽 35 mm、30W 宽 45.5 mm，中间空 10 mm）
  const PSX = -0.3, WX = (k) => -0.1513 + k * 0.0965, G30X = (k) => WX(k) - G30_DX, F11X = -0.3, FX = (j) => -0.2 + j * 0.1;
  const WY = YC1 - HW / 2, F11Y = YC2 - HF11 / 2, F24Y = YC2 - HF24 / 2;
  const nPiece = (name, x, y, label, labelAt) => {
    const g = label ? X.din(gcab, name, [x, y], { scale: SC, text: label, labelAt }) : X.piece(name, GI);
    if (!label) g.position.set(x, y, 0.012), g.add(X.product(name, SC));
    tagLib(g, 'g5in', [M]);
    Object.assign(g.userData, { libOnly: true, lift: 0.12 });
    return g;
  };
  nPiece('W01P', WX(0), WY, 'W01P × 2 · 1#、2# 主机', [0.13, 0.17, 0.1]);
  nPiece('W01P', WX(1), WY);
  nPiece('FQ11', F11X, F11Y, 'FQ11 · 群控主控器', [-0.02, -0.07, 0.12]);
  nPiece('FQ24', FX(0), F24Y, 'FQ24 · 冷冻泵 1#、2#', [0.13, 0.04, 0.12]);
  [0, 1].forEach((k) => psu30(gcab, [G30X(k), YC1 - (P30.h * SC) / 2], { scale: SC, key: 'g5in', schemes: [M], to: [WX(k), WY + HW], label: k === 0 ? '30W开关电源 × 2 · 每台 W01P 一个' : false }));
  const gPs = psu(GI, [PSX, YC1, 0], { watt: 75, scale: SC, key: 'g5in', schemes: [M], to: [[F11X - 0.012, F11Y + HF11 + 0.002, 0.03], [FX(0), F24Y + HF24 + 0.002, 0.03]] });
  if (gPs.tag) gPs.tag.position.set(-0.02, gPs.h / 2 + 0.045, 0.14); // 牌子放电源头顶
  // ⑥ 多出来的：W01P 按主机台数（第 3～8 个，往右排），FQ24 按水泵台数（第 2～4 个）
  const extra = (name, x, y) => { const g = new THREE.Group(); g.position.set(x, y, 0.012); g.add(X.product(name, SC)); g.visible = false; GI.add(g); return g; };
  const gWMore = Array.from({ length: G_MAX - 2 }, (_, j) => extra('W01P', WX(j + 2), WY));
  const g30More = Array.from({ length: G_MAX - 2 }, (_, j) => { // 多出来的 W01P 各配一个 30W开关电源 + 24V 线
    const k = j + 2, x = G30X(k), y = YC1 - (P30.h * SC) / 2, top = P30.h * SC, up = WY + HW + 0.012 - y, g = extra('30W开关电源', x, y);
    for (const [col, dx, dz] of [['#d8322b', -0.005, 0.028], ['#1d1f22', 0.005, 0.034]]) g.add(pipe(g, [[dx, top, dz], [dx, up + (dx > 0 ? 0.004 : 0), dz], [WX(k) - x + dx * 0.8, up + (dx > 0 ? 0.004 : 0), dz], [WX(k) - x + dx * 0.8, WY + HW - y, dz]], 0.0018, col));
    return g;
  });
  const gMore = X.tag(GI, '', [0.12, (YC1 + YC2) / 2 - 0.02, 0.12], 'tag tag-dim tag-lib'); // 主机比柜里画得下的多：「另有 n 台」。次要牌（走近了才出）：⑤ 全景里柜子的牌已经写了台数
  const gFMore = Array.from({ length: 3 }, (_, j) => extra('FQ24', FX(j + 1), F24Y));
  // 柜里的线（GI 坐标，半径 0.004）：FQ11 ↔ FQ24 短网线（顶上走，组网待核）；FQ11 上云的网线从左侧面出来沿左壁上柜顶
  const ENT = { vfd: -0.39, up: -0.36, c: [-0.245, -0.257], sen: [0.36, 0.372] }; // 柜顶出线口的 x（c：主机来的 485，11-12 挪到 75W 电源和第一套 30W 中间）
  const gNet = [[F11X + 0.012, F11Y + HF11, 0.04], [F11X + 0.012, 0.43, 0.04], [FX(0) - 0.03, 0.43, 0.04], [FX(0) - 0.03, F24Y + HF24, 0.04]];
  item('g5in', [M], pipe(GI, gNet, WI, NET));
  const gUp = [[F11X - 0.023, YC2, 0.05], [ENT.up, YC2, 0.05], [ENT.up, CH5, 0.05]];
  item('g5up', [M], pipe(GI, gUp, WI, NET));
  const gUpTip = new THREE.Object3D();
  gUpTip.position.set(...toW(GI, [[ENT.up, CH5 + 0.06, 0.05]])[0]); // 世界坐标（SIG 不归楼）
  SIG.add(gUpTip);
  // 主机来的 485：柜顶 → 往下到上下两排导轨中间 → 往左到 W01P 底下的 485 端子（1# 在外圈，两根不交叉）
  const gIn485 = [0, 1].map((i) => { const y = i ? 0.495 : 0.485; return [[ENT.c[i], CH5, 0.06], [ENT.c[i], y, 0.06], [WX(i) + 0.006, y, 0.06], [WX(i) + 0.006, WY + 0.012, 0.06]]; });
  // FQ24 → 4# 柜的 485：FQ24 底下 → 往下 → 往左到左壁 → 沿左壁上柜顶
  const gVfdIn = [[FX(0) - 0.012, F24Y, 0.05], [FX(0) - 0.012, 0.2, 0.05], [ENT.vfd, 0.2, 0.05], [ENT.vfd, CH5, 0.05]];
  // 温度传感器：柜顶右边 → 往下到 FQ24 上方 → 往左 → FQ24 顶上
  const gSenIn = [0, 1].map((i) => { const y = i ? 0.44 : 0.45, x = FX(0) + 0.022 + i * 0.01; return [[ENT.sen[i], CH5, 0.08], [ENT.sen[i], y, 0.08], [x, y, 0.08], [x, F24Y + HF24, 0.08]]; });

  // 柜外（世界坐标）。主机控制柜里：主控板 485 口 → 竖线槽 → 上线槽 → 柜顶（照 a4.js 原来那根的走法，本条画成我们新拉的绿线）
  const top5 = (lx, lz) => toW(GI, [[lx, CH5, lz]])[0];
  const CHX = W01.map((w, i) => {
    const cc = w.cc, ctl = w.ctl, zp = cc.inside.position.z, zb = ctl.labelAt.port[2] - 0.03, EX = -0.17, TOP = cc.h + 0.02, zw = zp + 0.037;
    const inn = [[-0.065, 0.338, zb + 0.006], [-0.05, 0.338, zb + 0.006], [-0.05, 0.338, zw], [-0.043, 0.338, zw], [-0.043, 0.41, zw], [EX, 0.41, zw], [EX, TOP, zw]];
    const e = new V3(...V(cc, [EX, TOP, zw])), t = top5(ENT.c[i], 0.06), Y = 3.22 + 0.04 * i;
    const out = [e.toArray(), [e.x, Y, e.z], [e.x, Y, t[2]], [t[0], Y, t[2]], t];
    item('n5w485', [M], pipe(cc.g, inn, WI, GREEN), pipe(GI, gIn485[i], WI, GREEN));
    item(() => has('n5w485') && LIB.stage !== 6, [M], pipe(world, out, WR, GREEN));
    const full = [...toW(GI, gIn485[i]).reverse(), ...out.slice().reverse(), ...toW(cc.g, inn).reverse()]; // 光点：群控柜 W01P → 主机主控板
    return { cc, n: i + 1, full, dot: [0, 1].map(() => pulse(SIG, path(full), { color: DOT, r: 0.035 })) };
  });
  // FQ24 → 4# 柜：群控柜顶 → 3.56 m → 沿后墙往西 → 4# 柜正上方往南 → 落进 4# 柜顶 → 柜里手拉手接两台变频器（4# 柜里那段照 a3.js 的 pbw）
  const vTop = top5(ENT.vfd, 0.05), V4 = [AX0 + 0.16, 2.2, 1.09];
  const vOut = [vTop, [vTop[0], 3.56, vTop[2]], [V4[0], 3.56, vTop[2]], [V4[0], 3.56, V4[2]], V4];
  const v4In = [[0, 2.2, -0.165], [0, 2.2, 0.0], [0, 1.315, 0.0], [0, 1.315, 0.124], [-0.155, 1.315, 0.124]];
  item('n5vfd', [M], pipe(GI, gVfdIn, WI, GREEN));
  item(() => has('n5vfd') && LIB.stage !== 6, [M], pipe(world, vOut, WR, GREEN), pipe(DUTY4.g, v4In, WI, GREEN), pipe(DUTY4.g, [[0, 1.315, 0.124], [0.155, 1.315, 0.124]], WI, GREEN));
  const vFull = [...toW(GI, gVfdIn), ...vOut.slice(1), ...toW(DUTY4.g, v4In).slice(1)];
  item(() => has('n5vfd') && (stepIs('n5vfd') || (LIB.stage === 3 && tourI() === 0 && isNew())), [M], X.tag(world, 'FQ24 的 <b>485 线</b> → 配电室 4# 柜变频器', [-12.6, 3.72, vTop[2]], `${TG} tag-dim`));
  // 温度传感器 → 群控柜（方式二）：出线口 → 往上 → 往北到后墙 → 往东 / 西到柜顶右边 → 落进柜顶
  const nSen = senKeys.map((k, i) => {
    const e = HDR[k].exit, t = top5(ENT.sen[i], 0.08), Y = 3.38 + 0.04 * i;
    const out = [[e[0], e[1], e[2]], [e[0], Y, e[2]], [e[0], Y, t[2]], [t[0], Y, t[2]], t];
    item('n5tw', [M], pipe(GI, gSenIn[i], WI, GREEN));
    item(() => has('n5tw') && LIB.stage !== 6, [M], pipe(world, out, WR, GREEN));
    return [...out, ...toW(GI, gSenIn[i]).slice(1)];
  });
  // 220V 进线（示意）：从顶板下来，柜顶左边进柜，接开关电源顶上的进线端子（机房配电怎么引过来待现场定）
  { const t = top5(PSX, 0.03);
    item('n5pw', [M], pipe(world, [[t[0], 3.9, t[2]], t], WR, '#4a4f55'), pipe(GI, [[PSX, CH5, 0.03], [PSX, YC1 + 0.12, 0.03]], WI, '#4a4f55'));
    item(() => has('n5pw') && stepIs('n5pw'), [M], X.tag(world, '220V · 取自机房配电（示意）', [t[0] - 0.35, 2.35, t[2] + 0.1], `${TG} tag-dim`)); }
  // 柜顶两根 4G 吸盘天线（两台 W01P 各一根），天线线从 W01P 顶上直接往上出柜顶
  const gAnt = [0, 1].map((k) => {
    const b = toW(gcab.g, [[WX(k), CH5, -0.03]])[0];
    const tip = new THREE.Object3D();
    tip.position.set(b[0], b[1] + 0.2, b[2]);
    SIG.add(tip);
    item('n5ant', [M], cyl(world, 0.008, 0.2, [b[0], b[1] + 0.1, b[2]], MAT.dark, { segments: 8 }), pipe(GI, [[WX(k), WY + HW, 0.03], [WX(k), CH5, 0.03]], 0.0016, '#1d1f22'));
    return { tip, wv: waves(SIG, tip.position.toArray(), { size: 0.3 }), up: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.8, dots: 4, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 }), dn: link(SIG, CLOUDV, tip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }) };
  });
  // ② 后墙上预留群控柜的位置：一圈绿色虚线框 + 牌子（柜子挂上以后就不画了）
  {
    const g = new THREE.Group();
    const MS = new THREE.MeshBasicMaterial({ color: '#35c46a', transparent: true, opacity: 0.85, depthWrite: false });
    const [cx, cy, cz] = [CAB_AT[0], CAB_AT[1], -2.985], hw = CW5 / 2;
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) / 10;
      for (const [x, y, w, h] of [[cx - hw + u * CW5, cy + CH5, 0.05, 0.014], [cx - hw + u * CW5, cy, 0.05, 0.014], [cx - hw, cy + u * CH5, 0.014, 0.06], [cx + hw, cy + u * CH5, 0.014, 0.06]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MS);
        m.position.set(x, y, cz);
        g.add(m);
      }
    }
    world.add(g);
    item(() => has('g5spot') && !has('g5cab'), [M], g, X.tag(world, '<b>预留</b> · 机房群控柜挂这里（墙上有位置、附近有电源）', [cx, cy + CH5 + 0.2, -2.9], `${TG} tag-note`));
  }

  // =====================================================================================================
  // 牌子
  // =====================================================================================================
  const S5 = () => LIB.stage === 5 && LIB.fx;
  // ⑤ 时间线（秒）。镜头三段：0～4.4 数据汇总 → FQ11 统一算 → 调主机；4.4～6.6 FQ11 → FQ24 → 变频器；6.6 起水泵降频（tick 里按时间切镜头，照 a4.js）
  //   0.1～1.1 温度读数跑到装 FQ24 的柜子；0.9～1.5 FQ24 → FQ11（柜里短网线）；1.3～3.0「FQ11 统一算」牌；1.8～3.0 云平台 → W01P（橙）；3.0～4.0 W01P → 主控板（485）；
  //   4.6～5.2 FQ11 → FQ24；5.2～6.2 FQ24 → 变频器；5.9 变频器降到 40 Hz；7.0 冷冻泵 40 Hz；7.6 温差回升、机房总功率降；9.0 放完
  const T5 = { sen: [0.1, 1.1], net: [0.9, 1.5], calc: [1.3, 3.0], dn: [1.8, 3.0], w485: [3.0, 4.0], cmd: [3.0, 4.4], s1: 4.4, net2: [4.6, 5.2], vfd: [5.2, 6.2], hzV: 5.9, s2: 6.6, hzP: 7.0, dt: 7.6, dur: 9.0 };
  const TOUR5 = [0, T5.s1, T5.s2];
  const t5 = () => (S5() ? LIB.fxT : 0);
  const pumpNow = (t) => () => (LIB.stage === 1 && tourI() === 2) || (S5() && tourI() === 2 && LIB.fxT < t);
  const after = (t, seg = 2) => () => S5() && tourI() === seg && LIB.fxT >= t;
  const hzAt = [CHWP[1].gx, 1.15, 3.95], dtAt = [CHWP[1].gx, 2.5, 3.4], kwAt = [-12.6, 3.3, -1.3], kw5At = [CHWP[2].gx - 0.2, 1.95, 4.1]; // 机房总功率牌：① 放在两台主机上方，⑤ 最后一段放在泵上方
  item('a5rooms', [M], ...ROOMS.map((r, i) => X.tag(world, `${i + 3}F 客房 <b>24.5 ℃</b> · 已经够凉，机房不知道`, r.at, `${TG} tag-warn`)));
  item('a5alone', [M], X.tag(world, '主机、水泵各管各的 · 没有统一调度', [-9.5, 3.1, -0.6], `${TG} tag-warn`));
  item(() => (LIB.stage === 1 && tourI() === 0) || (S5() && tourI() === 0), [M], X.tag(world, '机房总功率 <b>210 kW</b>（主机 + 水泵，示意）', kwAt, TG));
  item(pumpNow(T5.hzP), [M], X.tag(world, '冷冻泵 <b>50 Hz（满转）</b>', hzAt, TG));
  item(after(T5.hzP), [M], X.tag(world, '冷冻泵 <b>40 Hz ↓</b>', hzAt, `${TG} tag-cmd`));
  item(() => S5() && tourI() === 2 && LIB.fxT < T5.dt, [M], X.tag(world, '冷冻水供 / 回水温差 <b>2.5 ℃</b>', dtAt, TG));
  item(after(T5.dt), [M], X.tag(world, '冷冻水供 / 回水温差 <b>4.5 ℃</b>', dtAt, `${TG} tag-cmd`));
  item(() => S5() && tourI() === 2 && LIB.fxT < T5.dt, [M], X.tag(world, '机房总功率 <b>210 kW</b>（示意）', kw5At, TG));
  item(after(T5.dt), [M], X.tag(world, '机房总功率 <b>168 kW ↓ 约 20%</b>', kw5At, `${TG} tag-cmd`));
  // 「FQ11 统一算」：从装 FQ11 的柜子头上出
  const calcTxt = 'FQ11 统一算：房间够凉、温差偏小<br>→ <b>出水调高 + 水泵降频</b>';
  const inCalc = () => S5() && tourI() === 0 && LIB.fxT >= T5.calc[0] && LIB.fxT < T5.calc[1];
  item(() => inCalc() && isOld(), [M], X.tag(DUTY4.g, `4# 柜里的 ${calcTxt}`, [0, 1.95, 0.3], `${TG} tag-cmd`)); // 11-12 从 2.6 放低到柜子上半截：首页嵌着框窄时和「机房总功率」牌叠
  item(() => inCalc() && isNew(), [M], X.tag(gcab.g, `群控柜里的 ${calcTxt}`, [0, CH5 + 0.55, 0.1], `${TG} tag-cmd`));
  item(() => S5() && tourI() === 0 && LIB.fxT >= T5.cmd[0] && LIB.fxT < T5.s1, [M], X.tag(c1.g, 'W01P → 主控板：出水设定 <b>7 → 9 ℃</b>', [0, c1.h + 0.5, c1.d / 2 + 0.05], `${TG} tag-cmd`));
  // 4# 柜两台变频器的读数（⑤ 第 2 段）；方式一另有柜里的指令牌，方式二在后墙那根 485 线上
  const vfdTag = X.tag(DUTY4.g, '', [0, 1.84, 0.15], TG);
  item(() => S5() && tourI() === 1, [M], vfdTag);
  item(() => S5() && tourI() === 1 && isOld() && LIB.fxT >= T5.net2[0], [M], X.tag(DUTY4.g, '<b>FQ11 → FQ24 → 变频器</b><br>同一个柜里，短线直接接', [-0.1, 0.42, 0.3], `${TG} tag-cmd`));
  item(() => S5() && tourI() === 1 && isNew() && LIB.fxT >= T5.net2[0], [M], X.tag(world, '群控柜 <b>FQ11 → FQ24 → 485</b> → 4# 柜变频器', [-14.5, 3.9, vTop[2]], `${TG} tag-cmd`));
  // ③ 配套原则牌、说明牌（tourTags 按站开关）
  item('o5rule', [M], X.tag(DUTY4.g, '<b>FQ11 × <span data-g5n>1</span></b> · 每个项目每 800 个点一个<br><b>FQ24 × 1</b> · 每 2 台水泵一个（冷冻泵 1#、2#）<br><b>75W开关电源 × 1</b> · 给 FQ11、FQ24 供电', [0.14, 0.36, 0.3], `${TG} tag-rule`));
  item('o5rec', [M], X.tag(DUTY4.g, '<b>装进配电室 4# 柜</b>（客户原有，不贴飞奕标）<br>FQ11 + FQ24 + 75W开关电源 · 卡在下排导轨空位<br>不挂群控柜、不另加箱子', [0.17, 1.1, 0.2], `${TG} tag-note tag-rec`));
  item('g5rule', [M], X.tag(gcab.g, '<b>FQ11 × <span data-g5n>1</span></b> · 每个项目每 800 个点一个　<b>W01P + 30W开关电源 × 2</b> · 每台主机一套<br><b>FQ24 × 1</b> · 每 2 台水泵一个　<b>75W开关电源 × 1</b> · 给 FQ11、FQ24', [0, 0.0, 0.25], `${TG} tag-rule`)); // 11-12 从柜顶上方（CH5 + 0.24）挪到柜子底边（下面导轨 FQ11 名字牌的下方）：原来贴着框顶，窄框里进了左上角「← 返回」那条；镜头往后拉又会离柜子超过 4.5 m，柜里的产品名字牌不显示
  item('g5rec', [M], X.tag(gcab.g, '<b>新加的机房群控柜</b> · 门上贴飞奕标<br>FQ11、FQ24、W01P + 30W开关电源 × 2、75W开关电源装在里面<br>主机控制柜、4# 柜不装东西，只拉线', [0.78, 0.55, 0.2], `${TG} tag-note tag-rec`));
  item(() => LIB.stage === 3 && isNew() && tourI() === 1, [M], X.tag(c1.g, '<b>原有主机控制柜 · 不装东西</b><br>主控板 485 线拉到机房群控柜接 W01P', [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3], `${TG} tag-note tag-rec`));
  const csAt = () => (HDR?.CS?.g ? HDR.CS.g.getWorldPosition(new V3()).toArray() : [-5.0, 3.0, 0.55]);
  { const c = csAt();
    item('a5srule', [M], X.tag(world, '<b>温度传感器 × 2</b> · 每个水系统一套（进、回各 1 支）', [c[0], c[1] + 0.85, c[2]], `${TG} tag-rule`));
    item(() => has('a5srule') && isOld(), [M], X.tag(world, '供、回水总管各一支<br>线拉回配电室 4# 柜接 FQ24（接法待核）', [c[0] + 1.3, c[1] + 0.45, c[2]], `${TG} tag-note tag-rec`));
    item(() => has('a5srule') && isNew(), [M], X.tag(world, '供、回水总管各一支<br>线拉回机房群控柜接 FQ24（接法待核）', [c[0] + 1.3, c[1] + 0.45, c[2]], `${TG} tag-note tag-rec`)); }
  // ④ 这一步的说明牌
  item(() => has('o5up') && stepIs('o5up'), [M], X.tag(DUTY4.g, 'FQ11 从 4# 柜<b>经网络</b>连飞奕云平台（怎么接网待核）', [0, 1.75, 0.45], `${TG} tag-note`)); // 贴在 4# 柜门前（柜顶上方会压楼层牌）
  item(() => has('g5up') && stepIs('g5up'), [M], X.tag(gcab.g, 'FQ11 <b>经网络</b>上云（待核）· 两台 W01P 经 4G', [0, CH5 + 0.55, 0.1], `${TG} tag-note`));
  item(() => has('o5tw') && stepIs('o5tw'), [M], X.tag(world, '温度传感器的 <b>485 线</b> → 4# 柜 FQ24（接法待核）', [-12.6, 3.7, 0.69], TG));
  item(() => has('n5tw') && stepIs('n5tw'), [M], X.tag(world, '温度传感器的 <b>485 线</b> → 群控柜 FQ24（接法待核）', [-7.0, 3.62, -1.0], TG));
  item(() => has('n5w485') && stepIs('n5w485'), [M], X.tag(world, '主机主控板的 <b>485 线</b> → 群控柜 W01P', [-11.5, 3.42, -2.9], TG));
  item(() => has('o5w') && stepIs('o5w'), [M], X.tag(D4I, '220V：取自 4# 柜里原有的电源', [-0.27, 0.8, 0.1], `${TG} tag-note`));
  // ⑥ 群控柜头上（方式二）
  const t6 = X.tag(gcab.g, '', [0.15, -1.25, 0.55], `${TG} tag-rule`); // 柜子前下方（柜顶上方、东边都会和 ⑥ 主机一排的 1# 主机牌叠）；11-12 从 -0.8 再往下：首页嵌着框窄时还蹭着 1# 主机牌
  const g5n = () => document.querySelectorAll('[data-g5n]');

  // =====================================================================================================
  // 信号：上云（蓝）、云平台下发（橙）、485 / 网线光点
  // =====================================================================================================
  const downOld = W01.map((w) => link(SIG, CLOUDV, w.ctl.antennaTip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }));
  const upO = link(SIG, oUpTip, CLOUDV, { color: BLUE, lift: 0.8, dots: 4, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 }); // FQ11 经网络（不画 4G 的发射弧）
  const upN = link(SIG, gUpTip, CLOUDV, { color: BLUE, lift: 0.8, dots: 4, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 });
  const dots3 = (pts, r = 0.045, color = DOT) => [0, 1, 2].map(() => pulse(SIG, path(pts), { color, r }));
  const senO = oSen.map((p) => dots3(p)), senN = nSen.map((p) => dots3(p));
  const netO = pulse(SIG, path(toW(DUTY4.g, ONET)), { color: NETDOT, r: 0.008 });
  const netN = pulse(SIG, path(toW(GI, gNet)), { color: NETDOT, r: 0.01 });
  const o485 = [0, 1, 2].map(() => pulse(SIG, path(toW(DUTY4.g, O485)), { color: DOT, r: 0.009 }));
  const v485 = dots3(vFull, 0.04);
  roomExtras(ctx, [M]); // 客房的插座、24V 线接头、rsock / rrule / rrec 三块牌（01-1 的 a2-rooms.js）
  const rooms = mountRooms(ctx, { modes: [M], count: () => LIB.qty?.rooms ?? 2 });
  const row = mountRow(ctx, { modes: [M], inCab: isOld, span: () => (isNew() ? [-7.3, -16.75] : [-5.2, -16.4]) }); // 方式二：复制的主机柜里不放 W01P（W01P 在群控柜里）；3 台以上往西排，让开后墙上的群控柜和打开的柜门
  const fq11N = () => Math.ceil((LIB.qty?.points ?? 300) / 800);
  const prow = pumpRow5(ctx, { modes: [M], old: isOld, sysZ: 7.3, fq11N, tags: () => ['a5pump6', 'a5fq6'].includes(window.__lib?.S?.cam), farTags: () => !['a5chl6', 'a5rooms6'].includes(window.__lib?.S?.cam), toCab: (s, i) => top5(0.24 - s * 0.03 - i * 0.012, 0.1 - i * 0.01) });

  // =====================================================================================================
  // 镜头
  // =====================================================================================================
  const bx = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const gBox = (up = 0) => { gcab.g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(gcab.g); b.max.y += up; return b; };
  const d4 = (p, r) => ptBox(V(DUTY4, p), r);
  VIEW.a5all = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.35), bx([-8.4, 0, 2.2], [-4.2, 1.6, 4.0])), dir: [0.55, 0.55, 1] });
  VIEW.a5pumps = () => ({ box: CHWP.map((P) => new THREE.Box3().setFromObject(P.g)).reduce((a, b) => a.union(b)).union(ptBox(hzAt, 0.3)).union(bx([-8.4, 2.6, 0.4], [-4.2, 3.2, 2.2])), dir: [0.3, 0.42, 1], pad: 1.15 });
  VIEW.a5in1 = () => ({ box: cabBox(c1), dir: [1, 0.32, -0.28], pad: 1.35 });
  VIEW.a5rec1 = () => ({ ...VIEW.rec1(), pad: 1.0 }); // 照第 4 条 ③ 的 rec1：柜子 + 门外侧的说明牌 + 头上的配套牌（框大了镜头会退到管子后面；11-12 rec1 把配套牌框进来以后，余量从 1.06 收到 1.0）
  VIEW.a5vfd = () => ({ box: union(d4([-0.2, 1.51, 0], 0.36), d4([0.2, 1.51, 0], 0.36), d4([0, 1.17, 0.15], 0.2)), dir: [1, 0.15, -0.25] }); // ② 两台变频器近景，看得清 485 口
  VIEW.a5oSpot = () => ({ box: union(VIEW.a5vfd().box, d4([0.19, 0.62, -0.25], 0.24)), dir: [1, 0.15, 0.06] }); // 方式一 ②：485 口 + 下排导轨的空位
  VIEW.a5oIn = () => ({ box: union(d4([0.19, 0.68, -0.22], 0.2), d4([0.19, 0.84, -0.1], 0.06)), dir: [1, 0.2, 0.1], pad: 1.05 }); // 方式一 ④：下排导轨上的三件（框小一点，镜头在 4.5 m 以内产品名字牌才显示）
  VIEW.a5oVfd = () => ({ box: union(d4([0.19, 0.7, -0.2], 0.14), d4([-0.155, 1.33, 0.12], 0.12), d4([0.155, 1.33, 0.12], 0.12), d4([-0.27, 0.8, 0.1], 0.08)), dir: [1, 0.15, 0.08] });
  VIEW.a5oRec = () => ({ box: union(d4([0.19, 0.68, -0.22], 0.2), d4([0.17, 1.1, 0.2], 0.08), d4([0.14, 0.36, 0.3], 0.1)), dir: [1, 0.2, 0.1], pad: 1.05 }); // 下排导轨上的三件 + 说明牌、配套原则牌（照 a3 的 p3oIn：离柜子 4.5 m 以内产品名字牌才显示）
  VIEW.a5oWires = () => ({ box: union(cabBox(DUTY4, 0.2), ...senKeys.map((k) => ptBox(HDR[k].exit, 0.4)), bx([-20.2, 1.4, -0.4], [-4.6, 4.2, 3.4])), dir: [0.12, 0.32, 1] });
  VIEW.a5hdr = () => ({ box: union(...senKeys.map((k) => ptBox(HDR[k].exit, 0.45)), ptBox([csAt()[0], csAt()[1] + 0.85, csAt()[2]], 0.2)), dir: [0.35, 0.45, 1], pad: 1.2 });
  VIEW.a5hdr3 = () => ({ box: union(VIEW.a5hdr().box, ptBox([csAt()[0] + 1.3, csAt()[1] + 0.45, csAt()[2]], 0.4)), dir: [0.2, 0.55, 1], pad: 1.1 });
  VIEW.a5sock = () => ({ box: bx([-9.0, FLOORS[2] + 0.8, -3.0], [-6.6, FLOORS[3] + 2.0, -2.5]), dir: [0.12, 0.1, 1] });
  for (const [k, fi] of [['a5rm3', 2], ['a5rm4', 3]]) VIEW[k] = () => ({ box: bx([-8.7, FLOORS[fi] + 0.85, -3.0], [-6.2, FLOORS[fi] + 2.3, -2.5]), dir: [0.12, 0.1, 1] });
  // 方式二：群控柜在后墙上，柜门朝南：从南边略偏东看（平视：总管都在 2.9 m 高，镜头放在柜子高度从总管下面看过去）
  VIEW.g5spot = () => ({ box: bx([CAB_AT[0] - 0.75, 0.6, -3.0], [CAB_AT[0] + 0.75, 2.5, -2.6]), dir: [0.18, 0.02, 1], pad: 1.3 });
  VIEW.g5box = () => ({ box: union(gBox(0.4), bx([CAB_AT[0] - 0.9, 0.8, -3.0], [CAB_AT[0] + 0.9, 2.6, -2.6])), dir: [0.18, 0.05, 1] });
  VIEW.g5in = () => ({ box: union(ptBox(toW(GI, [[-0.12, 0.45, 0.05]])[0], 0.36)), dir: [0.12, 0.04, 1], pad: 1.02 });
  VIEW.g5 = () => ({ box: union(bx([CAB_AT[0] - CW5 / 2, CAB_AT[1], -3.0], [CAB_AT[0] + CW5 / 2, CAB_AT[1] + CH5 + 0.05, -2.72]), ptBox(toW(gcab.g, [[0.78, 0.55, 0.2]])[0], 0.12)), dir: [0.12, 0.04, 1], pad: 1.0 }); // 只框柜身（不含开着的门）：离柜子 4.5 m 以内柜里产品的名字牌才显示；11-12 从 0.22 转正（偏 16° 时 W01P 挡住 30W 一条边）
  VIEW.a5n485 = () => ({ box: union(gBox(0.3), cabBox(W01[0].cc, 0.3), cabBox(W01[1].cc, 0.3), bx([-14.8, 3.1, -2.95], [-5.4, 3.4, -0.5])), dir: [0.35, 0.7, 1] });
  VIEW.a5nVfd = () => ({ box: union(gBox(0.3), cabBox(DUTY4, 0.2), bx([-19.9, 3.4, -2.95], [-5.4, 3.7, 1.2])), dir: [0.3, 0.75, 1] });
  VIEW.a5nWires = () => ({ box: union(gBox(0.3), ...senKeys.map((k) => ptBox(HDR[k].exit, 0.4)), bx([-8.3, 3.2, -2.95], [-5.0, 3.5, 3.0])), dir: [0.25, 0.7, 1] }); // 11-12 从 0.55 转正：偏 23° 时柜里 W01P 挡住 30W 一成多
  // ⑤
  const CLOUD_O = [-14.4, 4.7, 0.9], CLOUD_N = [-8.6, 5.4, 0.6];
  VIEW.a5oUp = () => ({ box: union(chlBox(0), chlBox(1), cabBox(DUTY4, 0.5), ptBox(CLOUD_O, 0.6), ptBox(kwAt, 0.3)), dir: [0.45, 0.42, 1] });
  VIEW.a5nUp = () => ({ box: union(chlBox(0), chlBox(1), gBox(0.7), ptBox(CLOUD_N, 0.6), ptBox(kwAt, 0.3)), dir: [0.5, 0.42, 1] });
  VIEW.a5oVfd5 = () => ({ box: union(d4([0.19, 0.68, -0.2], 0.18), d4([-0.2, 1.55, 0.1], 0.22), d4([0.2, 1.55, 0.1], 0.22), d4([0, 1.84, 0.15], 0.1), d4([-0.1, 0.42, 0.3], 0.12)), dir: [1, 0.15, 0.08] });
  VIEW.a5nVfd5 = () => ({ box: union(gBox(0.2), cabBox(DUTY4, 0.3), ptBox([-14.5, 3.9, vTop[2]], 0.3)), dir: [0.25, 0.55, 1] });
  VIEW.a5pumps5 = () => ({ box: union(CHWP.map((P) => new THREE.Box3().setFromObject(P.g)).reduce((a, b) => a.union(b)), ptBox(hzAt, 0.3), ptBox(dtAt, 0.3), ptBox(kw5At, 0.3)), dir: [0.35, 0.45, 1], pad: 1.1 });
  // ④ 最后一步上云：装产品的柜子 + 主机 + 客房 + 云平台（stage 4 的 cloudAt）
  const CLOUD4 = [-9.6, 6.4, 1.4];
  VIEW.a5up4o = () => ({ box: union(cabBox(DUTY4, 0.3), chlBox(0), ptBox(ROOMS[1].at, 0.5), ptBox(CLOUD4, 0.6)), dir: [0.3, 0.3, 1] });
  VIEW.a5up4n = () => ({ box: union(gBox(0.4), chlBox(0), chlBox(1), ptBox(ROOMS[1].at, 0.5), ptBox(CLOUD4, 0.6)), dir: [0.3, 0.3, 1] });
  // ⑥
  VIEW.a5row6 = () => { const a = row.view(); return { box: union(a.box, prow.box(), ...(isNew() ? [gBox(0.5)] : [])), dir: [0.25, 0.55, 1] }; };
  VIEW.a5chl6 = () => ({ box: union(row.view().box, ...(isNew() ? [gBox(0.5)] : [])), dir: [0.3, 0.55, 1] }); // 改主机台数：只框主机一排，8 台时牌子不挤
  VIEW.a5pump6 = () => ({ box: union(prow.box(), ...(isNew() ? [gBox(0.5)] : [])), dir: [0.2, 0.55, 1] });
  VIEW.a5fq6 = () => VIEW.a5pump6();
  const ROOMS_CLOUD = [-13.5, FLOORS[3] + 3.5, -1.0];
  VIEW.a5rooms6 = () => ({ box: union(rooms.box(), ptBox(ROOMS_CLOUD, 0.7)), dir: [0.15, 0.2, 1] });

  // =====================================================================================================
  // 方案
  // =====================================================================================================
  const W01P_KEYS = ['rail1', 'w1', 'w1w', 'ant1', 'rail2', 'w2', 'w2w', 'ant2'];
  const ROOM_KEYS = ['r1', 'r1p', 'r2', 'r2p'];
  const roomSteps = [
    { text: '3F 客房后墙 1.5 m 装一台 4G 温湿度；下面 220V 插座插上电源适配器（转 24V），线顺墙接到温湿度出线口', show: ['r1', 'r1p'], cam: 'b2rm3', doors: [] },
    { text: '4F 客房同样装一台（每个典型房间一个）', show: ['r2', 'r2p'], cam: 'b2rm4', doors: [] },
  ];
  const senStep = { text: '冷冻水供水、回水总管各装一支温度传感器（进回水温度 + 变送器，一个水系统一套）', show: ['tCS', 'tEV'], cam: 'a5hdr', doors: [] };
  const tour1 = [{ label: '机房', cam: 'a5all', hold: 3.4 }, { label: '客房', cam: 'rooms', hold: 3.2 }, { label: '水泵', cam: 'a5pumps', hold: 3.2 }];
  const fxTour = (o) => [{ label: o ? '数据汇到 4# 柜 FQ11 → 调主机' : '数据汇到群控柜 FQ11 → 调主机', cam: o ? 'a5oUp' : 'a5nUp', hold: 99 }, { label: o ? '4# 柜 FQ24 → 变频器' : '群控柜 FQ24 → 4# 柜变频器', cam: o ? 'a5oVfd5' : 'a5nVfd5', hold: 99 }, { label: '水泵降频', cam: 'a5pumps5' }];
  plan = {
    v2: true,
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: '整个机房',
    fxFlow: 0.8,
    roles: {
      FQ11: '群控主控器：汇总主机、水泵、房间的数据，统一算出水温度和水泵频率。方式一装进配电室 4# 柜，方式二装进新加的机房群控柜（组网方式待核）',
      W01P: '接主机控制板 485 口，读运行数据、改出水温度；自带 4G 上云。方式一装进主机原有的控制柜，方式二装进机房群控柜（485 线从主机拉过来）',
      '30W开关电源': '导轨电源，220V 转 24V，给 W01P 供电；每台主机一个：方式一装在主机控制柜里原来那个开关电源的位置，方式二在机房群控柜里每台 W01P 左边',
      '4G温湿度': '装在典型房间，测实际温湿度，4G 直接上云（插 220V 插座，适配器转 24V）',
      FQ24: '485 接冷冻泵 1#、2# 的变频器调水泵频率，网线接 FQ11（组网待核）。方式一装进 4# 柜，方式二装进机房群控柜',
      '温度传感器': '冷冻水供水、回水总管各一支，测温差（进回水温度 + 变送器）；线拉回装 FQ24 的柜子（接法待核）',
    },
    gap: '原文这一条没有 FQ31、WTEE。FQ11 和 W01P、FQ24 怎么组网，FQ11 怎么上云，温度传感器接哪件，手册都没写，待核：画面里 FQ24 经短网线接 FQ11、温度传感器接 FQ24，W01P、4G 温湿度照旧 4G 上云，FQ11 经网络连飞奕云平台。',
    stages: {
      1: { say: '主机出水常年 7 ℃、水泵一直 50 Hz 满转，客房够凉也没人知道：主机、水泵各管各的，整个机房没有统一调度。', keys: ['out7', 'a5rooms', 'a5alone'], doors: [], cam: 'a5all', quiet: true, tour: tour1 },
      2: { say: '', keys: [], doors: ['c1', 'duty4'], cam: 'a5in1' },
      3: { say: '', keys: [], doors: [], cam: 'a5rec1', quiet: true },
      4: { say: '跟着「下一步」一步步装。', quiet: true, cloudScale: 1.8, cloudAt: CLOUD4 },
      5: { say: '数据汇到 FQ11 → 统一算 → 同时调高出水温度、降低水泵频率，整个机房一起省。', keys: ['cloud'], hide: ['rule', 'rec', 'rrule', 'rrec', 'o5rule', 'o5rec', 'g5rule', 'g5rec', 'a5srule'], doors: [], cam: 'a5oUp', fx: true, quiet: true, tour: fxTour(true) },
      6: { say: '', keys: ['cloud'], hide: [], roomRow: true, doors: [], cam: 'a5row6', row: true, quiet: true, hideUplink: true, cloudScale: 1.6 },
    },
    ways: [
      {
        key: 'old',
        name: '原有柜子里加装',
        stages: {
          2: { say: '主机主控板有 485 口；配电室 4# 柜是客户原有的变频器柜，两台变频器管冷冻泵 1#、2#，自带 485 口，下排导轨还空着；客房有插座。', keys: ['has485', 'o5spot', 'a5vfd485', 'rsock'],
            tour: [{ label: '主机 485 口', cam: 'a5in1', hold: 3.4 }, { label: '4# 柜 · 变频器和空位', cam: 'a5oSpot', hold: 3.6 }, { label: '客房 · 床头插座', cam: 'a5sock' }] },
          3: { say: 'W01P 装进两台主机原有的控制柜；FQ11、FQ24 和 75W开关电源装进配电室 4# 柜（客户原有）下排导轨的空位，不挂群控柜、不另加箱子；客房 4G 温湿度、总管温度传感器照装。',
            keys: [...W01P_KEYS, 'rule', 'rec', 'o5', 'o5w', 'o5tw', 'o5up', 'tCS', 'tEV', ...ROOM_KEYS, 'rrule', 'rrec', 'o5rule', 'o5rec', 'a5srule'], doors: ['c1', 'c2', 'duty4'], cam: 'a5rec1',
            tour: [{ label: 'W01P · 主机控制柜', cam: 'a5rec1', hold: 3.4 }, { label: 'FQ11 + FQ24 · 4# 柜', cam: 'a5oRec', hold: 3.6 }, { label: '4G 温湿度 · 3F 客房', cam: 'a5rm3', hold: 3 }, { label: '温度传感器 · 总管', cam: 'a5hdr3' }] },
          5: { cloudAt: CLOUD_O, tour: fxTour(true), cam: 'a5oUp', doors: ['duty4'] },
          6: { say: '点 − / + 改台数：主机一排（柜里各一个 W01P）、水泵一排（每 2 台泵一个原有变频柜，FQ24 装在柜里；第 1 个就是 4# 柜，另有 FQ11）、水系统、客房跟着加减，清单跟着变。FQ11 按项目点位数配，每 800 个点一个。',
            hide: ['o5', 'o5w', 'o5tw', 'o5up', 'tCS', 'tEV', 'rule', 'rec', 'rrule', 'rrec', 'o5rule', 'o5rec', 'a5srule'] },
        },
        steps: [
          { text: '两台主机原有的控制柜里各装一套：主控板右边加一段导轨，卡上 W01P，柜里原来那个开关电源的位置换成 30W开关电源（每台主机一套），485 线接主控板', show: ['rail1', 'w1', 'w1w', 'rail2', 'w2', 'w2w'], cam: 'a5in1', doors: ['c1', 'c2'] },
          { text: '两台主机柜顶各装 4G 吸盘天线，接上电源，W01P 指示灯亮', show: ['ant1', 'ant2'], cam: 'top1', doors: ['c1'] },
          { text: '打开配电室 4# 柜（客户原有的变频器柜，不贴飞奕标），下排导轨空位卡上 75W开关电源、FQ24 × 1（冷冻泵 1#、2# 两台泵一个）和 FQ11 群控主控器', show: ['o5'], cam: 'a5oIn', doors: ['duty4'] },
          { text: '改接线：75W开关电源接柜里原有的 220V，出 24V 给 FQ24、FQ11；FQ24 的 485 短线手拉手接冷冻泵 1#、2# 两台变频器；FQ24 到 FQ11 一段短网线（组网方式待核）', show: ['o5w'], cam: 'a5oVfd', doors: ['duty4'] },
          senStep,
          { text: '两支温度传感器的线沿顶板拉回配电室 4# 柜，从柜顶进线，沿柜里右边下来接 FQ24（接法待核）', show: ['o5tw'], cam: 'a5oWires', doors: ['duty4'] },
          ...roomSteps,
          { text: '通电上云：W01P、4G 温湿度经 4G 连到飞奕云平台；FQ11 从 4# 柜经网络连飞奕云平台（怎么接网待核）', show: ['cloud', 'o5up'], cam: 'a5up4o', doors: [] },
        ],
        fx: { text: '主机、水泵、房间的数据汇到 4# 柜里的 FQ11 → 房间够凉、温差偏小 → 出水从 7 调到 9 ℃，同一个柜里的 FQ24 把冷冻泵从 50 降到 40 Hz → 机房总功率约降 20%（数字是示意）', dur: T5.dur, screen: { out: '9.0 ℃', load: '50 %', hi: true } },
      },
      {
        key: 'new',
        name: '新加飞奕箱',
        stages: {
          2: { say: '主机主控板有 485 口；4# 柜里两台变频器管冷冻泵 1#、2#，自带 485 口；客房有插座；B1 后墙东段留着挂机房群控柜的位置。', keys: ['has485', 'a5vfd485', 'rsock', 'g5spot'],
            tour: [{ label: '主机 485 口', cam: 'a5in1', hold: 3.4 }, { label: '4# 柜 · 原有变频器', cam: 'a5vfd', hold: 3.2 }, { label: '客房 · 床头插座', cam: 'a5sock', hold: 3.2 }, { label: '后墙 · 群控柜位置', cam: 'g5spot' }] },
          3: { say: '新加一台机房群控柜（门上贴飞奕标）：FQ11、FQ24、W01P + 30W开关电源 × 2、75W开关电源全装在里面；主机控制柜、4# 柜不装东西，只拉线。客房 4G 温湿度、总管温度传感器照装。',
            keys: ['g5cab', 'g5in', 'g5up', 'n5w485', 'n5vfd', 'n5tw', 'n5ant', 'n5pw', 'tCS', 'tEV', ...ROOM_KEYS, 'rrule', 'rrec', 'g5rule', 'g5rec', 'a5srule'], doors: ['g5', 'c1'], cam: 'g5',
            tour: [{ label: '机房群控柜（新加）', cam: 'g5', hold: 3.6 }, { label: '主机控制柜 · 只拉线', cam: 'a5rec1', hold: 3.2 }, { label: '4G 温湿度 · 3F 客房', cam: 'a5rm3', hold: 3 }, { label: '温度传感器 · 总管', cam: 'a5hdr3' }] },
          5: { cloudAt: CLOUD_N, tour: fxTour(false), cam: 'a5nUp', doors: ['g5', 'duty4'] },
          6: { say: '点 − / + 改台数：主机一排、水泵一排、水系统、客房跟着加减，机房群控柜里的 W01P + 30W开关电源、FQ24 跟着变（75W开关电源一直 1 个），清单跟着变。FQ11 按项目点位数配，每 800 个点一个。',
            hide: ['n5w485', 'n5vfd', 'n5tw', 'tCS', 'tEV', 'rrule', 'rrec', 'g5rule', 'g5rec', 'a5srule'], doors: ['g5'] },
        },
        steps: [
          { text: 'B1 后墙东段的预留位挂一台新的机房群控柜（飞奕柜，门上贴飞奕标），先挂空柜子', show: ['g5cab'], cam: 'g5box', doors: [] },
          { text: '往柜里装：上面导轨 75W开关电源、W01P + 30W开关电源 × 2 套（每台主机一套，30W 在 W01P 左边），下面导轨 FQ11 群控主控器、FQ24 × 1（冷冻泵 1#、2# 两台泵一个）；接好 24V 线（75W 给 FQ11、FQ24，30W 各给一台 W01P）和 FQ11 ↔ FQ24 的短网线（组网方式待核）', show: ['g5in'], cam: 'g5in', doors: ['g5'] },
          { text: '1#、2# 主机控制柜里主控板的 485 线沿顶板拉到群控柜，接 W01P（主机控制柜里不装 W01P、柜顶不装天线）', show: ['n5w485'], cam: 'a5n485', doors: ['g5', 'c1', 'c2'] },
          { text: 'FQ24 的 485 线从群控柜沿后墙顶上拉到配电室 4# 柜，进柜手拉手接冷冻泵 1#、2# 两台变频器', show: ['n5vfd'], cam: 'a5nVfd', doors: ['g5', 'duty4'] },
          senStep,
          { text: '两支温度传感器的线拉回群控柜，接 FQ24（接法待核）', show: ['n5tw'], cam: 'a5nWires', doors: ['g5'] },
          ...roomSteps,
          { text: '群控柜顶装两根 4G 吸盘天线（接两台 W01P），接 220V 电源（取自机房配电，示意），通电上云：W01P、4G 温湿度经 4G，FQ11 经网络连到飞奕云平台（怎么接网待核）', show: ['n5ant', 'n5pw', 'cloud', 'g5up'], cam: 'a5up4n', doors: [] },
        ],
        fx: { text: '主机、水泵、房间的数据汇到机房群控柜里的 FQ11 → 房间够凉、温差偏小 → 群控柜里的 W01P 把出水从 7 调到 9 ℃，FQ24 经 485 把冷冻泵从 50 降到 40 Hz → 机房总功率约降 20%（数字是示意）', dur: T5.dur, screen: { out: '9.0 ℃', load: '50 %', hi: true } },
      },
    ],
    fx: { text: '', dur: T5.dur },
    calc: [
      { key: 'points', label: '点位数（估）', def: 300, min: 100, max: 9900, step: 100, cam: 'a5fq6' },
      { key: 'chillers', label: '主机台数', def: 2, min: 1, max: 8, cam: 'a5chl6' },
      { key: 'rooms', label: '典型房间数', def: 2, min: 1, max: 8, cam: 'a5rooms6' },
      { key: 'pumps', label: '带变频器的水泵台数', def: 2, min: 1, max: 8, cam: 'a5pump6' },
      { key: 'systems', label: '水系统个数', def: 1, min: 1, max: 4, cam: 'a5pump6' },
    ],
    // 开关电源（11-12 只用产品库 30W / 75W 两款，和三维对得上）：30W开关电源每台主机一个（给 W01P）；
    //   75W开关电源每个装了 FQ11 / FQ24 的柜子一个——方式一 4# 柜 1 个 + 4# 柜以外每个装 FQ24 的原有变频柜 1 个；方式二只有机房群控柜 1 个
    bom: (v, way) => {
      const f11 = Math.ceil(v.points / 800), f24 = Math.ceil(v.pumps / 2), sen = ['温度传感器', v.systems * 2, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）'], rm = ['4G温湿度', v.rooms, '每个典型房间装一个'];
      if (way === 'new') return [
        ['FQ11', f11, '每个项目每 800 个点一个（装在新加的机房群控柜里）'],
        ['W01P', v.chillers, '每台主机一个（装在机房群控柜里，主机控制柜里不装）'],
        ['30W开关电源', v.chillers, '每台主机一个（给 W01P 供电）'],
        rm,
        ['FQ24', f24, '每 2 台水泵一个（装在机房群控柜里，485 线拉到变频器）'],
        sen,
        ['75W开关电源', 1, '每个装了 FQ11 / FQ24 的柜子一个（机房群控柜 1 个）'],
      ];
      return [
        ['FQ11', f11, '每个项目每 800 个点一个（装进配电室 4# 柜）'],
        ['W01P', v.chillers, '每台主机一个（装进原有主机控制柜）'],
        ['30W开关电源', v.chillers, '每台主机一个（给 W01P 供电）'],
        rm,
        ['FQ24', f24, `每 2 台水泵一个（装进原有变频柜：冷冻泵 1#、2# 的在 4# 柜${f24 > 1 ? `，另 ${f24 - 1} 个在别的变频柜` : ''}）`],
        sen,
        ['75W开关电源', f24, `每个装了 FQ11 / FQ24 的柜子一个（配电室 4# 柜 1 个${f24 > 1 ? `、别的变频柜 ${f24 - 1} 个` : ''}）`],
      ];
    },
  };

  // =====================================================================================================
  // 镜头和柜子之间的管子：看群控柜、4# 柜时先收起（总管、主机接管都从柜子前面经过），离开这几个镜头就放回来
  // =====================================================================================================
  const OCC = {
    g5: [gcab.g, [[0, 0.5, 0.14], [-0.38, 0.1, 0.14], [0.38, 0.1, 0.14], [-0.38, 0.95, 0.14], [0.38, 0.95, 0.14]]],
    d4: [DUTY4.g, [-0.4, -0.2, 0, 0.2, 0.4].flatMap((x) => [0.55, 0.85, 1.2, 1.55, 1.9].map((y) => [x, y, 0.1]))],
    c1: [c1.g, [[0, 0.22, 0], [-0.15, 0.35, 0], [0.15, 0.35, 0], [-0.15, 0.08, 0], [0.15, 0.08, 0]]],
  };
  const OCC_CAMS = { g5: ['g5', 'g5spot', 'g5box', 'g5in'], d4: ['a5oSpot', 'a5oIn', 'a5oVfd', 'a5oRec', 'a5oVfd5', 'a5vfd'], c1: ['a5rec1'] };
  const ray = new THREE.Raycaster(), hidOcc = new Set();
  let occT = 0;
  const restoreOcc = () => { for (const o of hidOcc) o.visible = true; hidOcc.clear(); };
  function hideOccluders(root, local) {
    restoreOcc();
    root.updateMatrixWorld(true);
    const cam = X.camera.position;
    for (const p of local.map((q) => root.localToWorld(new V3(...q)))) {
      const d = p.clone().sub(cam), far = d.length() - 0.05;
      ray.set(cam, d.normalize());
      ray.far = far;
      ray.camera = X.camera; // 场景里有图标（Sprite），射线要知道镜头
      for (const h of ray.intersectObject(world, true)) {
        const o = h.object;
        if (!o.isMesh || !o.visible || !o.geometry?.attributes?.along) continue; // 只收管子
        let mine = false;
        for (let x = o; x; x = x.parent) if (x === root) mine = true;
        if (!mine) (o.visible = false), hidOcc.add(o);
      }
    }
  }

  // 巡看时每一站只出这一站的牌（不然镜头在总管那站，FQ11、W01P 的牌也挤进来、被面板切掉）
  const TOUR_TAGS = {
    old: { 1: { 0: ['out7', 'a5alone'], 1: ['a5rooms'], 2: [] }, 2: { 0: ['has485'], 1: ['o5spot', 'a5vfd485'], 2: ['rsock'] }, 3: { 0: ['rule', 'rec'], 1: ['o5rule', 'o5rec'], 2: ['rrule', 'rrec'], 3: ['a5srule'] } },
    new: { 1: { 0: ['out7', 'a5alone'], 1: ['a5rooms'], 2: [] }, 2: { 0: ['has485'], 1: ['a5vfd485'], 2: ['rsock'], 3: ['g5spot'] }, 3: { 0: ['g5rule', 'g5rec'], 1: [], 2: ['rrule', 'rrec'], 3: ['a5srule'] } },
  };
  function tourTags() {
    const map = TOUR_TAGS[isOld() ? 'old' : 'new'][LIB.stage];
    if (!map) return;
    const all = new Set(Object.values(map).flat()), want = new Set(map[tourI()] ?? []);
    for (const k of all) want.has(k) ? LIB.installed.add(k) : LIB.installed.delete(k);
  }

  // 4# 柜自带的「变频器 × 2 · 冷冻泵 / 冷却泵」牌（p1-cabinets.js markProducts）和本条的牌叠在一起：本条里收起它
  const vfdLabels = () => (X.pieces['变频器'] ?? []).filter((g) => g.userData.cabinet === DUTY4).map((g) => g.userData.label).filter(Boolean);
  let vfdHid = false;

  let cPsu = null;
  const cPsuTags = () => (cPsu ??= W01.flatMap((w) => { const a = []; w.cc.inside.traverse((o) => o.isCSS2DObject && (o.element.textContent ?? '').startsWith('30W开关电源') && a.push(o)); return a; }));
  let mains = null, mainsHid = false;
  const findMains = () => (window.__scene?.PIPES ?? []).filter((e) => (e.color === SUP || e.color === RET) && e.r > 0.1 && e.points.some((p) => p.x < -15) && e.points.some((p) => p.x > -9)).map((e) => e.mesh);

  // =====================================================================================================
  // 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉）
  // =====================================================================================================
  let T = 0, shownN = -1, lastFx = 0, seg5 = -1;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, fx = on && S5(), t = t5(), old = on && isOld(), nw = on && isNew(), st = LIB.stage, row6 = on && st === 6;
    if (on) tourTags();
    // ⑤ 镜头跟着效果时间走：到了下一段的时间就切过去（只在跨段那一下切）；「再放一遍」回到第一段
    const want = fx ? TOUR5.filter((x) => t >= x).length - 1 : -1;
    if (fx && (want !== seg5 || t < lastFx - 0.5)) window.__lib?.tourGo?.(want);
    seg5 = want;
    lastFx = fx ? t : 0;
    // 上云：方式一 FQ11 从 4# 柜顶经网络；方式二 群控柜两根天线（W01P，4G）+ FQ11 经网络；⑥ 方式二群控柜照样连云
    const upAllowed = on && has('cloud') && (row6 || !LIB.plan?.stages?.[st]?.hideUplink);
    upO(dt, old && upAllowed && has('o5up') ? 1 : 0, X.camera);
    upN(dt, nw && upAllowed && has('g5up') ? 1 : 0, X.camera);
    const dnOn = fx && tourI() === 0 && t > T5.dn[0] && t < T5.dn[1];
    for (const a of gAnt) {
      const u = nw && upAllowed && has('n5ant') ? 1 : 0;
      a.wv(dt, u, X.camera), a.up(dt, u, X.camera), a.dn(dt, nw && dnOn ? 1 : 0, X.camera);
    }
    for (const d of downOld) d(dt, old && dnOn ? 1 : 0, X.camera);
    // 485 光点：方式一 W01P → 主控板（共用件 W01[i].hand，共用部分每帧先清掉）；方式二 群控柜 W01P → 沿顶板 → 主机主控板
    const k1 = (T % 1.6) / 0.8, u1 = k1 <= 1 ? k1 : 2 - k1;
    const w485 = fx && t > T5.w485[0] && t < T5.w485[1] ? (t - T5.w485[0]) / (T5.w485[1] - T5.w485[0]) : null;
    if (old) {
      const u = stepIs('w1w') ? u1 : w485 !== null ? 1 - w485 : null;
      if (u !== null) W01[0].hand(u), W01[1].hand(u);
    }
    const wire = (T % 2.4) / 2.4;
    for (const c of CHX) c.dot.forEach((f, i) => f(nw ? (stepIs('n5w485') ? wire - i * 0.5 : w485 !== null ? w485 - i * 0.12 : null) : null));
    // 温度读数 → 装 FQ24 的柜子（⑤ 开头；④ 拉线那一步来回跑）
    const sw = (T % 2.6) / 2.2;
    const sen = (f, i, step) => f(fx && t > T5.sen[0] && t < T5.sen[1] + 0.4 ? (t - T5.sen[0]) / (T5.sen[1] - T5.sen[0]) - i * 0.15 : stepIs(step) && sw <= 1 ? sw - i * 0.15 : null);
    senO.forEach((ds) => ds.forEach((f, i) => (old ? sen(f, i, 'o5tw') : f(null))));
    senN.forEach((ds) => ds.forEach((f, i) => (nw ? sen(f, i, 'n5tw') : f(null))));
    // FQ24 ⇄ FQ11 短网线：⑤ 0.9～1.5 数据上来、4.6～5.2 指令下去
    let n1 = null;
    if (fx && t > T5.net[0] && t < T5.net[1]) n1 = 1 - (t - T5.net[0]) / (T5.net[1] - T5.net[0]);
    if (fx && t > T5.net2[0] && t < T5.net2[1]) n1 = (t - T5.net2[0]) / (T5.net2[1] - T5.net2[0]);
    if (on && st === 4 && (stepIs('o5w') || stepIs('g5in'))) n1 = (T % 2.0) / 2.0;
    netO(old ? n1 : null);
    netN(nw ? n1 : null);
    // FQ24 → 变频器：方式一柜里短线；方式二群控柜 → 后墙 → 4# 柜
    const kv = fx && t > T5.vfd[0] && t < T5.vfd[1] ? (t - T5.vfd[0]) / (T5.vfd[1] - T5.vfd[0]) : null;
    o485.forEach((f, i) => f(old ? (kv !== null ? kv - i * 0.12 : stepIs('o5w') && i === 0 ? u1 : null) : null));
    v485.forEach((f, i) => f(nw ? (kv !== null ? kv - i * 0.12 : stepIs('n5vfd') ? wire - i * 0.33 : null) : null));
    // 变频器读数牌
    const hzV = Math.round(50 - 10 * (fx ? ease((t - T5.hzV) / 0.8) : 0));
    html(vfdTag, `冷冻泵 1#、2# 变频器 <b>${hzV} Hz</b>${hzV >= 50 ? ' 满转' : ' ↓'}`);
    vfdTag.element.classList.toggle('tag-cmd', hzV < 50);
    if (on !== vfdHid) (vfdLabels().forEach((l) => (l.userData.hidden = on)), (vfdHid = on));
    if (on && camNow() === 'top1') for (const tg of cPsuTags()) tg.userData.hidden = true;
    // 4# 柜、群控柜里的次要牌：门没开时收起（牌子总在最上层，会透过柜门露出来）
    for (const tg of [oPs.tag]) if (tg && (DUTY4.t ?? 1) < 0.85) tg.userData.hidden = true;
    for (const tg of [gPs.tag]) if (tg && (gcab.t ?? 1) < 0.85) tg.userData.hidden = true;
    // ⑥ 群控柜里多出来的 W01P、FQ24（方式二）
    const nc = row6 ? Math.max(1, Math.min(8, LIB.qty?.chillers ?? 2)) : 2, nf = row6 ? Math.max(1, Math.min(4, Math.ceil((LIB.qty?.pumps ?? 2) / 2))) : 1;
    gWMore.forEach((g, j) => (g.visible = nw && has('g5in') && j + 3 <= nc));
    g30More.forEach((g, j) => (g.visible = nw && has('g5in') && j + 3 <= nc));
    const moreN = row6 && nw && has('g5in') && (gcab.t ?? 1) > 0.85 ? nc - G_MAX : 0;
    gMore.userData.hidden = moreN <= 0;
    if (moreN > 0) html(gMore, `另有 <b>${moreN}</b> 台主机的 W01P + 30W开关电源<br>（柜里只画 ${G_MAX} 套，清单照填的数）`);
    gFMore.forEach((g, j) => (g.visible = nw && has('g5in') && j + 2 <= nf));
    t6.userData.hidden = !(row6 && nw && window.__lib?.S?.cam !== 'a5rooms6');
    if (row6 && nw) html(t6, `<b>机房群控柜</b> · FQ11 × ${fq11N()} · W01P + 30W开关电源 × ${nc}<br>FQ24 × ${nf} · 75W开关电源 × 1`);
    // 牌子上的「FQ11 × n」跟着填的点位数变
    const nF = fq11N();
    if (nF !== shownN) for (const el of g5n()) (el.textContent = nF), (shownN = nF);
    // ⑥ 一排
    row.tick(dt, mode);
    rooms.tick(dt, mode);
    prow.tick(dt, mode);
    if (st !== 6) LIB.qtyKey = null;
    plan.stages[6].cloudAt = LIB.qtyKey === 'rooms' ? ROOMS_CLOUD : row.cloud;
    // 挡镜头的管子
    const cam = on ? window.__lib?.S?.cam : null;
    const which = Object.keys(OCC_CAMS).find((k) => OCC_CAMS[k].includes(cam));
    if (which && (occT += dt) > 0.3) (occT = 0), hideOccluders(...OCC[which]);
    else if (!which && hidOcc.size) restoreOcc();
    const hideMains = which === 'd4' && st !== 6;
    if (hideMains || mainsHid) {
      mains ??= findMains();
      for (const m of mains) m.visible = !hideMains;
      mainsHid = hideMains;
    }
    SPOT.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(T * 5));
  }
  return { plan, tick, region: ['chillers', 'pumps', 'duty', 'headers', ...[2, 3].flatMap((fi) => [rbox(-12.6, FLOORS[fi], -3.0, -6.9, FLOORS[fi] + 3.0, 0.8), rbox(-6.9, FLOORS[fi] + 2.4, -3.0, -4.6, FLOORS[fi] + 3.0, 0.8)])] };
}
