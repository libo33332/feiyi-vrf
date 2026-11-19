// 方案库 · 水冷机组 · 中投资 · 序号 5「机房群控系统」（原文 20%*100%：FQ11 每个项目每800个点一个；W01P 每台主机一个；4G温湿度 每个典型房间装一个；FQ24 每2台水泵一个；进回水温度+变送器 每个水系统一套）。A 楼 B1，方案号 9。原文第 36-47 行。
// 画面为主（v2）：第 4 条的四样（W01P、4G 温湿度、FQ24、温度传感器）再加一台 FQ11 群控主控器，把主机、水泵、房间的数据汇到一起、统一调度。原文没有 FQ31、WTEE，不画。
// 两种装法（2026-11-11 用户经大脑，plan.ways，当前装法 LIB.way）：
//   方式一 old「原有柜子里加装」：W01P + 30W开关电源照第 1 条装进 1#、2# 主机原有控制柜的下部（共用件 rail / w / w w / ant，柜顶 4G 天线）；
//     FQ11、FQ24 × 1、75W开关电源装进配电室 4# 柜（客户原有的变频器柜，不贴飞奕标）下排导轨的空位：电源 x 0.06、FQ24 x 0.19、FQ11 x 0.29；
//     FQ24 顶上「下行」485 手拉手接冷冻泵 1#、2# 两台变频器，「上行」到 FQ11 一段短线（组网方式待核）；温度传感器的线拉回 4# 柜接 FQ24（接法待核）；
//     FQ11 从 4# 柜顶经网络连飞奕云平台（待核）。步骤键 o5*。
//   方式二 new「新加飞奕箱」：B1 后墙东段的预留位挂一台新的机房群控柜（门上贴飞奕标），FQ11、FQ24、W01P × 2、30W开关电源 × 2、75W开关电源全装在里面；
//     两台主机主控板的 485 线沿顶板拉到群控柜接 W01P（主机控制柜里不装东西）；FQ24 的 485 线沿后墙顶上拉到 4# 柜接两台变频器；
//     两支温度传感器的线拉回群控柜接 FQ24（接法待核）；柜顶两根 4G 吸盘天线（两台 W01P），FQ11 经网络上云（待核）。步骤键 g5* / n5*。
//   两种都有：3F、4F 客房各一台 4G 温湿度（共用件 r1 / r2）；冷冻水供、回水总管各一支温度传感器（共用件 tCS / tEV，线由本条自己画）。
// 2026-11-18 晚照小投资第 1～4 条的标准改（用户：「参考着这里的标准进行优化其他的小场景」，标准清单见公司知识库 18 号方法页）：
//   牌子先写在哪（loc-tag.js）；镜头不隔楼板（从南边看剖面 S_DIR、近景仰角 0.16）；云挪到 A 楼东墙外（照第 4 条 CLOUD2）；
//   ② 用到的产品浅蓝忽闪（plan.std 打开 lib-a.js 那几样，blinkMore 交 75W开关电源）；
//   ③ 改成点着翻的 9 步（plans/a5-fx.js，一步一跳、变频器调整单独一步、485 走线不画弧线）；
//   ④ 第 1 步总览「要装 N 处」（不闪原有柜子、安装位浅蓝一亮一暗），之后「第 N 处｜」，产品照第 1 条卡导轨，挂新柜子那步闪两下，最后「N 处都装好」上云。
// 数字（出水 7 → 9 ℃、负荷 60 → 50 %、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、机房总功率 210 → 168 kW、项目点位数 300）都是教学示意，不是实测。
// ⑥：主机台数 lib-row.js（方式二复制的主机柜里不放 W01P），典型房间数 a2-rooms.js，水泵台数、水系统个数 plans/a5-parts.js；「项目点位数」只变清单和牌子（FQ11 = 点位数 ÷ 800 向上取整）。
import { mountRow } from '../lib-row.js';
import { roomExtras, mountRooms } from './a2-rooms.js';
import { pumpRow5 } from './a5-parts.js';
import { pipe, cyl, M as MAT, SUP, RET } from '../kit/equipment.js';
import { lcd } from './a7-parts.js';
import { span } from '../fx-steps.js';
import { FX_TABLE } from '../plan-fx-table.js';
import { TL, S5, fx5, fx5Way, inSpan, camAt } from './a5-fx.js';
import { loc, loc1, B1, PD } from './loc-tag.js';
import { fq24Port, fq24Pair } from './fq24-ctl.js';
import { createGuide } from '../fx-guide.js';
import { redrawScreen } from '../chiller-panels.js';
import { SCREEN } from '../chiller-cabs.js';

export const META = { mode: 9, name: '水冷机组 · 机房群控系统', products: ['FQ11', 'W01P', '30W开关电源', '4G温湿度', 'FQ24', '温度传感器'] }; // 30W开关电源：每台主机一个，给 W01P 供电（11-12 用户定）

export default function planA5(ctx) {
  const { X, THREE, LIB, world, item, door, V, c1, CLOUDV, SIG, W01, cabBox, ptBox, union, chlBox, link, pulse, waves, ORANGE, BLUE, GREEN, VIEW, ROOMS, HDR, CHWP, DUTY4, FLOORS, tagLib, psu30, P30, psu, box: rbox } = ctx;
  const M = META.mode, B = [M];
  const TG = 'tag tag-main tag-lib', NOTE = `${TG} tag-note`;
  const V3 = THREE.Vector3;
  const WR = ctx.WIRE_R ?? 0.007, NET = '#33507a', DOT = '#b8ffcf', NETDOT = '#dfe8f3';
  // 柜里的线用共用部分的细导线（ctx.wire：横平竖直、圆弧拐角；④ 接线那一步从起点长到终点，lib-a.js 的 growWire）；485 绿线略粗、带一点自发光
  const wire = ctx.wire ?? ((parent, pts, r, col) => pipe(parent, pts, r, col));
  const thin = (parent, pts, col, r = 0.0011) => wire(parent, pts, col === GREEN ? Math.max(r, 0.0016) : r, col, { glow: col === GREEN ? 0.5 : 0 });
  const has = (k) => LIB.installed.has(k);
  const isOld = () => LIB.way !== 'new', isNew = () => LIB.way === 'new';
  const tourI = () => LIB.tourI ?? 0;
  const html = (t, h) => t && t.element.dataset.h !== h && ((t.element.innerHTML = h), (t.element.dataset.h = h));
  const path = (pts) => {
    const c = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return c;
  };
  const toW = (obj, pts) => (obj.updateMatrixWorld(true), pts.map((p) => obj.localToWorld(new V3(...p)).toArray()));
  const S_DIR = [0.22, 0.2, 1], LOW = [0.3, 0.16, 1]; // 全局从南边、略偏东、略高看剖面（前墙落下）；B1 近景仰角 0.16，镜头在本层以内（照第 3、4 条）
  // 云挪到 A 楼东墙外 3 m、客房那么高的半空（照第 4 条 CLOUD2；11-13 用户：「云放在建筑外面，别让客户误以为是加装的」）。原来在 B1 机房里（-9.6, 6.4, 1.4）
  const CLOUD5 = [1.2, 10.6, 0.8];
  const ADDED = []; // ② 推荐产品时跟着一起闪的加装件（不在 roles 里：75W开关电源），plan.blinkMore 交给 lib-a.js
  let plan = null; // 下面定义；判断函数里每帧读（装法切换后 plan.steps 换成那种装法的）
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1);
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[stepNow()]?.show?.includes(k);
  const camNow = () => {
    if (LIB.stage === 4) return plan?.steps?.[stepNow()]?.cam ?? null;
    if (LIB.stage === 5) { const c = camAt(LIB, M); if (c) return c; } // ③ 分步演示：这一步的镜头（a5-fx.js）
    const st = plan?.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };
  const camIn = (...k) => k.includes(camNow());
  // ③ 现在放到哪（时间线在 a5-fx.js）
  const fxNow = () => LIB.open && LIB.stage === 5 && LIB.fx && LIB.plan?.mode === M;
  const ft = () => LIB.fxT;
  const playing5 = () => fxNow() && ft() < TL.dur;
  const fxFull = () => fxNow() && ft() >= TL.dur; // ③ 全显示（进 ③、放完、跳过、切装法）
  const wide5 = () => playing5() && !!LIB.fxWide; // 演示里的全局镜头（plan-library.js 的 fxAim 写 LIB.fxWide）
  const inStep5 = (i) => inSpan(LIB, M, [TL.at[i], TL.at[i + 1]]);
  const local5 = (i) => playing5() && !LIB.fxWide && inStep5(i);
  const after5 = (t) => fxNow() && ft() >= t;

  // =====================================================================================================
  // 方式一：配电室 4# 柜（客户原有）下排导轨装 75W开关电源 + FQ24 + FQ11（DUTY4.inside：x 往北、y 离柜底；下排导轨 y 0.68 方案库里整条空着）
  // =====================================================================================================
  const Q = { psu: 0.06, fq24: 0.19, fq11: 0.29, rail: 0.68 }, ZD = -0.255, D4I = DUTY4.inside, ZP = D4I.position.z; // ZD：柜里走线离柜子中心的 z（DUTY4.g 坐标）
  const H24 = 0.103, H11 = 0.14; // 产品高（1 倍，11-11 量过）：中心对准导轨
  const O24 = [Q.fq24, Q.rail - H24 / 2, 0]; // FQ24 产品原点（安装板坐标，端子位置按它算：fq24-ctl.js）
  const leftTag = (t) => (t?.center.set(0, 0.5), t); // 牌子左边对着锚点往右排
  // 名字牌：三件挨着，一件一块会叠在一起（照第 3 条 4# 柜那三件）：合成一块挂在三件下面（下面的横线槽上），FQ11、电源自己的名字牌收起
  const oFq24 = X.din(DUTY4, 'FQ24', [Q.fq24, Q.rail - H24 / 2], { scale: 1, text: loc(`${PD} · 4# 柜下排导轨（从左到右）`, '<b>75W开关电源</b> · <b>FQ24</b>：调冷冻泵 1#、2# · <b>FQ11</b>：群控主控器'), labelAt: [-0.15, -0.16, 0.12] });
  leftTag(oFq24.userData.label);
  const oFq11 = X.din(DUTY4, 'FQ11', [Q.fq11, Q.rail - H11 / 2], { scale: 1, text: 'FQ11 · 群控主控器', labelAt: [0.09, -0.05, 0.12] });
  for (const g of [oFq24, oFq11]) (g.position.z = 0), tagLib(g, 'o5', B), (g.userData.libOnly = true), (g.userData.key = 'o5'); // key：④ 卡装那一步「挂上沿 → 压下卡扣」（lib-a.js sharedTick）
  const oPs = psu(D4I, [Q.psu, Q.rail, 0], { watt: 75, scale: 1, key: 'o5', schemes: B, to: [], io: 'real', label: false }); // 照模型的端子：220V「N L」底下进、24V「−V +V」顶上出（11-13 核过）
  if (oPs?.g) ADDED.push(oPs.g), ctx.snapAlso?.(oPs.g, 'o5');
  const L_C = '#8a4b2a', N_C = '#2457c5', P_C = '#d8322b', M_C = '#1d1f22'; // 220V 棕 / 蓝，24V 红 / 黑
  { // 接电（o5p）：220V 从 X1 端子排下口（原有电源，示意）往下绕到电源左边、从底下接「N L」；24V 从电源顶上「+V −V」接 FQ24 顶上 DC24V（照 FQ24 接线图）、FQ11 顶上（示意）
    const PT = Q.rail + (oPs?.h ?? 0.129) / 2, LEAD = Q.rail - (oPs?.h ?? 0.129) / 2 - 0.035; // 电源顶、底下两小截引线的下头
    const PLx = Q.psu + 0.008, PN = Q.psu - 0.0048, PVp = Q.psu + 0.008, PVm = Q.psu - 0.008;
    const p24 = fq24Port(O24, '+'), m24 = fq24Port(O24, '-');
    item('o5p', B,
      thin(D4I, [[0.056, 0.905, 0.07], [0.056, 0.88, 0.07], [0.03, 0.88, 0.07], [0.03, 0.56, 0.07], [PLx, 0.56, 0.07], [PLx, LEAD, 0.07]], L_C),
      thin(D4I, [[0.064, 0.905, 0.074], [0.064, 0.87, 0.074], [0.036, 0.87, 0.074], [0.036, 0.567, 0.074], [PN, 0.567, 0.074], [PN, LEAD, 0.074]], N_C),
      thin(D4I, [[PVp, PT, 0.07], [PVp, 0.778, 0.07], [p24[0], 0.778, 0.07], [p24[0], p24[1] + 0.012, 0.07], [p24[0], p24[1] + 0.012, p24[2]], p24], P_C),
      thin(D4I, [[PVm, PT, 0.074], [PVm, 0.79, 0.074], [m24[0], 0.79, 0.074], [m24[0], m24[1] + 0.012, 0.074], [m24[0], m24[1] + 0.012, m24[2]], m24], M_C),
      thin(D4I, [[PVp + 0.003, PT, 0.09], [PVp + 0.003, 0.8, 0.09], [Q.fq11 - 0.012, 0.8, 0.09], [Q.fq11 - 0.012, Q.rail + H11 / 2 - 0.002, 0.09]], P_C), // FQ11 的 24V：走在前面一层（z 0.09），不压 FQ24 那两根
      thin(D4I, [[PVm - 0.003, PT, 0.094], [PVm - 0.003, 0.806, 0.094], [Q.fq11 - 0.004, 0.806, 0.094], [Q.fq11 - 0.004, Q.rail + H11 / 2 - 0.002, 0.094]], M_C));
  }
  // 485、到 FQ11 的线（o5w，DUTY4.g 坐标）：FQ24 顶上「下行」Y X（一股双芯）→ 往上到 X1 右边 → 往前 → 两台变频器底下的 485 口（手拉手）；「上行」P1 P2 → FQ11 顶上（组网方式待核，示意）
  const dnYX = fq24Pair(ctx, D4I, O24, ['Y', 'X']), upP = fq24Pair(ctx, D4I, O24, ['P1', 'P2'], { up: 0.003, color: NET });
  const O485 = [[dnYX.mid[0], dnYX.mid[1], dnYX.mid[2] + ZP], [dnYX.mid[0], 0.82, dnYX.mid[2] + ZP], [dnYX.mid[0], 0.82, ZD], [0.17, 0.82, ZD], [0.17, 1.22, ZD], [0.17, 1.22, 0.124], [0.155, 1.22, 0.124], [0.155, 1.315, 0.124], [-0.155, 1.315, 0.124]];
  const ONET = [[upP.mid[0], upP.mid[1], upP.mid[2]], [upP.mid[0], 0.765, upP.mid[2]], [Q.fq11 + 0.01, 0.765, upP.mid[2]], [Q.fq11 + 0.01, Q.rail + H11 / 2 - 0.002, upP.mid[2]]];
  item('o5w', B, ...dnYX.cores, ...upP.cores, thin(DUTY4.g, O485, GREEN, 0.0018), thin(D4I, ONET, NET, 0.0016));
  // FQ11 上网的网线：FQ11 顶上 → 往北贴着柜子右边往上 → 柜顶（再往外经网络连云平台，怎么接网待核）
  const OUP = [[0.302, Q.rail + H11 / 2 + 0.001, ZD - 0.02], [0.302, 0.785, ZD - 0.02], [0.432, 0.785, ZD - 0.02], [0.432, 2.2, ZD - 0.02]];
  item('o5up', B, thin(DUTY4.g, OUP, NET, 0.0016));
  const oUpTip = new THREE.Object3D();
  oUpTip.position.set(0.432, 2.26, ZD - 0.02);
  DUTY4.g.add(oUpTip);
  // ② 柜里的空位：半透明绿框（一闪一闪）+ 牌子；④ 总览那一步换成浅蓝占位（lib-a.js 的 ovSpot，透过柜门看得见）
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
  const OVT = { o: null, g: null, rings: [], rooms: [] }; // ④ 总览要指的安装位
  {
    const spot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.07), SPOT);
    spot.position.set(0.19, Q.rail, 0.036);
    spot.add(new THREE.LineSegments(new THREE.EdgesGeometry(spot.geometry), new THREE.LineBasicMaterial({ color: '#1f9a50', toneMapped: false })));
    D4I.add(spot);
    item(() => has('o5spot') || (isOld() && !!ctx.ovNow?.()), B, spot);
    ctx.ovSpot?.(spot, { xray: true });
    OVT.o = spot;
    item('o5spot', B, X.tag(D4I, loc(`${PD} · 4# 柜下排导轨`, '<b>已有空位</b>：FQ11、FQ24 装这里'), [0.19, 0.53, 0.1], NOTE));
  }
  item('a5vfd485', B, X.tag(DUTY4.g, loc(`${PD} · 4# 柜里`, '<b>已有</b>：两台变频器（冷冻泵 1#、2#）自带 <b>485</b> 口'), [0, 1.17, 0.15], NOTE));
  // 温度传感器的线（方式一）：总管 → 顶板 → 4# 柜顶北头（柜子局部 x 0.40 / 0.412 → 世界 z = 1.09 - x）→ 沿柜里右边下来 → FQ24 顶上（接法待核）
  const QIN = { CS: 0.4, EV: 0.412 };
  const senKeys = ['CS', 'EV'].filter((k) => HDR?.[k]);
  const AX = DUTY4.g.position.x; // 4# 柜中心的世界 x
  const oSen = senKeys.map((k) => {
    const e = HDR[k].exit, zw = DUTY4.g.position.z - QIN[k], dx = k === 'CS' ? -0.005 : 0.007;
    const out = [[e[0], e[1], e[2]], [e[0], 3.55, e[2]], [e[0], 3.55, zw], [AX - 0.165, 3.55, zw], [AX - 0.165, 2.22, zw]];
    const inn = [[QIN[k], 2.2, -0.165], [QIN[k], 0.84, -0.165], [QIN[k], 0.84, ZD], [Q.fq24 + dx, 0.84, ZD], [Q.fq24 + dx, Q.rail + 0.052, ZD]];
    item('o5tw', B, pipe(world, out, WR, GREEN), thin(DUTY4.g, inn, GREEN, 0.0018));
    return { out, all: [...out, ...toW(DUTY4.g, inn)] };
  });

  // =====================================================================================================
  // 方式二：B1 后墙东段新挂的机房群控柜（柜门朝南 +z，门上贴飞奕标）。inside 坐标：x 往东、y 离柜底、z 离安装板
  // =====================================================================================================
  const CW5 = 0.84, CH5 = 1.0, CD5 = 0.28, R1 = 0.62, R2 = 0.3, SC = 1.3;
  const CAB_AT = [-5.85, 1.0, -3 + CD5 / 2];
  const gcab = X.cabinet({ at: CAB_AT, w: CW5, h: CH5, d: CD5, plate: ['机房群控', '系统控制柜'], name: '机房群控柜（新加）', near: true, fly: true, rails: [R1, R2] });
  item(() => has('g5cab'), B, gcab.g);
  item('g5cab', B);
  door('g5', gcab);
  ctx.newBox?.('g5cab', gcab.g, () => true, 700); // ④ 挂柜子那一步：镜头飞到以后浅蓝闪两下，表示是新加的（照第 1、3 条）
  const GI = gcab.inside;
  const YC1 = R1 + 0.015, YC2 = R2 + 0.015; // 导轨中心
  const HW = 0.135 * SC, HF11 = H11 * SC, HF24 = 0.103 * SC; // W01P、FQ11、FQ24 高（1 倍 0.135 / 0.14 / 0.103 m）
  // 上排导轨：最左 75W开关电源（给 FQ11、FQ24 供电），往右一套套 30W + W01P（电源在 W01P 左边）；下排导轨 FQ11 + FQ24。⑥ 主机多了往右排，最多 G_MAX 套
  const G_MAX = 6, G30_DX = (0.035 + 0.0455) / 2 + 0.01;
  const PSX = -0.3, WX = (k) => -0.1513 + k * 0.0965, G30X = (k) => WX(k) - G30_DX, F11X = -0.3, FX = (j) => -0.2 + j * 0.1;
  const WY = YC1 - HW / 2, F11Y = YC2 - HF11 / 2, F24Y = YC2 - HF24 / 2;
  const nPiece = (name, x, y, label, labelAt) => {
    const g = label ? X.din(gcab, name, [x, y], { scale: SC, text: label, labelAt }) : X.piece(name, GI);
    if (!label) g.position.set(x, y, 0.012), g.add(X.product(name, SC));
    tagLib(g, 'g5in', B);
    Object.assign(g.userData, { libOnly: true, lift: 0.12, key: 'g5in' });
    return g;
  };
  const gW = [nPiece('W01P', WX(0), WY, loc(`${B1} · 后墙群控柜上排导轨`, '<b>W01P × 2</b>：接 1#、2# 主机主控板'), [0.13, 0.17, 0.1]), nPiece('W01P', WX(1), WY)];
  leftTag(gW[0].userData.label);
  const gF11 = nPiece('FQ11', F11X, F11Y, loc(`${B1} · 后墙群控柜下排导轨`, '<b>FQ11</b>：群控主控器 · <b>FQ24</b>：调冷冻泵 1#、2#'), [-0.02, -0.1, 0.12]);
  const gF24 = nPiece('FQ24', FX(0), F24Y);
  [0, 1].forEach((k) => psu30(gcab, [G30X(k), YC1 - (P30.h * SC) / 2], { scale: SC, key: 'g5in', schemes: B, to: [WX(k), WY + HW], label: false })); // 名字写在 W01P 那块牌和配套牌里（小字看不清，照第 1 条收起）
  const gPs = psu(GI, [PSX, YC1, 0], { watt: 75, scale: SC, key: 'g5in', schemes: B, to: [], io: 'real', label: false });
  if (gPs?.g) ADDED.push(gPs.g), ctx.snapAlso?.(gPs.g, 'g5in');
  // ⑥ 多出来的：W01P 按主机台数（第 3～8 个，往右排），FQ24 按水泵台数（第 2～4 个）
  const extra = (name, x, y) => { const g = new THREE.Group(); g.position.set(x, y, 0.012); g.add(X.product(name, SC)); g.visible = false; GI.add(g); return g; };
  const gWMore = Array.from({ length: G_MAX - 2 }, (_, j) => extra('W01P', WX(j + 2), WY));
  const g30More = Array.from({ length: G_MAX - 2 }, (_, j) => {
    const k = j + 2, x = G30X(k), y = YC1 - (P30.h * SC) / 2, top = P30.h * SC, up = WY + HW + 0.012 - y, g = extra('30W开关电源', x, y);
    for (const [col, dx, dz] of [['#d8322b', -0.005, 0.028], ['#1d1f22', 0.005, 0.034]]) g.add(pipe(g, [[dx, top, dz], [dx, up + (dx > 0 ? 0.004 : 0), dz], [WX(k) - x + dx * 0.8, up + (dx > 0 ? 0.004 : 0), dz], [WX(k) - x + dx * 0.8, WY + HW - y, dz]], 0.0018, col));
    return g;
  });
  const gMore = X.tag(GI, '', [0.12, (YC1 + YC2) / 2 - 0.02, 0.12], 'tag tag-dim tag-lib');
  const gFMore = Array.from({ length: 3 }, (_, j) => extra('FQ24', FX(j + 1), F24Y));
  // 柜里的线（GI 坐标）：FQ24「上行」→ FQ11（组网待核）；FQ11 上网的网线从左侧面出来沿左壁上柜顶
  const ENT = { vfd: -0.39, up: -0.36, c: [-0.245, -0.257], sen: [0.36, 0.372] }; // 柜顶出线口的 x（c：主机来的 485）
  const O24G = [FX(0), F24Y, 0]; // 群控柜里 FQ24 的产品原点（1.3 倍）
  const upG = fq24Pair(ctx, GI, O24G, ['P1', 'P2'], { k: SC, up: 0.004, color: NET }), dnG = fq24Pair(ctx, GI, O24G, ['Y', 'X'], { k: SC });
  const gNet = [upG.mid, [upG.mid[0], 0.43, upG.mid[2]], [F11X + 0.012, 0.43, upG.mid[2]], [F11X + 0.012, F11Y + HF11 - 0.002, upG.mid[2]]];
  item('g5in', B, ...upG.cores, thin(GI, gNet, NET, 0.0016));
  const gUp = [[F11X - 0.023, YC2, 0.05], [ENT.up, YC2, 0.05], [ENT.up, CH5, 0.05]];
  item('g5up', B, thin(GI, gUp, NET, 0.0016));
  const gUpTip = new THREE.Object3D();
  gUpTip.position.set(...toW(GI, [[ENT.up, CH5 + 0.06, 0.05]])[0]); // 世界坐标（SIG 不归楼）
  SIG.add(gUpTip);
  // 接电（n5pw）：220V 从顶板下来进柜顶左边，沿左壁下到电源底下接「N L」；24V 从电源顶上「+V −V」往右、从电源和第一套 30W 中间下去，接 FQ11、FQ24 顶上（FQ24 照接线图插 DC24V）
  { const t = toW(GI, [[-0.34, CH5, 0.09]])[0], ph = gPs?.h ?? 0.129 * SC, PT = YC1 + ph / 2, LEAD = YC1 - ph / 2 - 0.035, w = 0.032 * SC;
    const PLx = PSX + w * 0.25, PN = PSX - w * 0.15, PVp = PSX + w * 0.25, PVm = PSX - w * 0.25;
    const p24 = fq24Port(O24G, '+', SC), m24 = fq24Port(O24G, '-', SC);
    item('n5pw', B, pipe(world, [[t[0], 3.9, t[2]], t], WR, '#4a4f55'),
      thin(GI, [[-0.345, CH5, 0.091], [-0.345, 0.495, 0.091], [PLx, 0.495, 0.091], [PLx, LEAD, 0.091]], L_C, 0.0014),
      thin(GI, [[-0.335, CH5, 0.095], [-0.335, 0.505, 0.095], [PN, 0.505, 0.095], [PN, LEAD, 0.095]], N_C, 0.0014),
      thin(GI, [[PVp, PT, 0.09], [PVp, PT + 0.014, 0.09], [-0.268, PT + 0.014, 0.09], [-0.268, 0.445, 0.09], [F11X - 0.014, 0.445, 0.09], [F11X - 0.014, F11Y + HF11 - 0.002, 0.09]], P_C, 0.0014),
      thin(GI, [[PVm, PT, 0.094], [PVm, PT + 0.02, 0.094], [-0.272, PT + 0.02, 0.094], [-0.272, 0.451, 0.094], [F11X - 0.006, 0.451, 0.094], [F11X - 0.006, F11Y + HF11 - 0.002, 0.094]], M_C, 0.0014),
      thin(GI, [[PVp, PT, 0.1], [PVp, PT + 0.026, 0.1], [-0.262, PT + 0.026, 0.1], [-0.262, 0.418, 0.1], [p24[0], 0.418, 0.1], [p24[0], p24[1] + 0.012, 0.1], [p24[0], p24[1] + 0.012, p24[2]], p24], P_C, 0.0014),
      thin(GI, [[PVm, PT, 0.104], [PVm, PT + 0.032, 0.104], [-0.258, PT + 0.032, 0.104], [-0.258, 0.424, 0.104], [m24[0], 0.424, 0.104], [m24[0], m24[1] + 0.012, 0.104], [m24[0], m24[1] + 0.012, m24[2]], m24], M_C, 0.0014));
    item(() => has('n5pw') && stepIs('n5pw'), B, X.tag(world, loc(`${B1} · 后墙群控柜`, '220V 取自机房配电（示意）→ 75W开关电源 · 24V → FQ11、FQ24'), [t[0] - 0.35, 2.35, t[2] + 0.1], NOTE)); }
  // 主机来的 485：柜顶 → 往下到上下两排导轨中间 → 往右到 W01P 底下的 485 端子（1# 在外圈，两根不交叉）
  const gIn485 = [0, 1].map((i) => { const y = i ? 0.495 : 0.485; return [[ENT.c[i], CH5, 0.06], [ENT.c[i], y, 0.06], [WX(i) + 0.006, y, 0.06], [WX(i) + 0.006, WY + 0.012, 0.06]]; });
  // FQ24 → 4# 柜的 485：FQ24 顶上「下行」→ 往前 → 往下绕到 FQ24 底下 → 往左到左壁 → 沿左壁上柜顶
  const gVfdIn = [dnG.mid, [dnG.mid[0], dnG.mid[1] + 0.012, dnG.mid[2]], [dnG.mid[0], dnG.mid[1] + 0.012, 0.075], [FX(0) + 0.06, dnG.mid[1] + 0.012, 0.075], [FX(0) + 0.06, 0.2, 0.075], [ENT.vfd, 0.2, 0.075], [ENT.vfd, CH5, 0.075]];
  // 温度传感器：柜顶右边 → 往下到 FQ24 上方 → 往左 → FQ24 顶上（接法待核）
  const gSenIn = [0, 1].map((i) => { const y = i ? 0.44 : 0.45, x = FX(0) + 0.022 + i * 0.01; return [[ENT.sen[i], CH5, 0.08], [ENT.sen[i], y, 0.08], [x, y, 0.08], [x, F24Y + HF24, 0.08]]; });

  // 柜外（世界坐标）。主机控制柜里：主控板 485 口 → 竖线槽 → 上线槽 → 柜顶（本条画成我们新拉的绿线）
  const top5 = (lx, lz) => toW(GI, [[lx, CH5, lz]])[0];
  const CHX = W01.map((w, i) => {
    const cc = w.cc, ctl = w.ctl, zp = cc.inside.position.z, zb = ctl.labelAt.port[2] - 0.03, EX = -0.17, TOP = cc.h + 0.02, zw = zp + 0.037;
    const inn = [[-0.065, 0.338, zb + 0.006], [-0.05, 0.338, zb + 0.006], [-0.05, 0.338, zw], [-0.043, 0.338, zw], [-0.043, 0.41, zw], [EX, 0.41, zw], [EX, TOP, zw]];
    const e = new V3(...V(cc, [EX, TOP, zw])), t = top5(ENT.c[i], 0.06), Y = 3.22 + 0.04 * i;
    const out = [e.toArray(), [e.x, Y, e.z], [e.x, Y, t[2]], [t[0], Y, t[2]], t];
    item('n5w485', B, thin(cc.g, inn, GREEN, 0.0018), thin(GI, gIn485[i], GREEN, 0.0018));
    item(() => has('n5w485') && LIB.stage !== 6, B, pipe(world, out, WR, GREEN));
    const full = [...toW(GI, gIn485[i]).reverse(), ...out.slice().reverse(), ...toW(cc.g, inn).reverse()]; // 光点：群控柜 W01P → 主机主控板
    return { cc, n: i + 1, full, dot: [0, 1].map(() => pulse(SIG, path(full), { color: DOT, r: 0.035 })) };
  });
  // FQ24 → 4# 柜：群控柜顶 → 3.56 m → 沿后墙往西 → 4# 柜正上方往南 → 落进 4# 柜顶 → 柜里手拉手接两台变频器
  const vTop = top5(ENT.vfd, 0.075), V4 = [AX - 0.165, 2.2, DUTY4.g.position.z];
  const vOut = [vTop, [vTop[0], 3.56, vTop[2]], [V4[0], 3.56, vTop[2]], [V4[0], 3.56, V4[2]], V4];
  const v4In = [[0, 2.2, -0.165], [0, 2.2, 0.0], [0, 1.315, 0.0], [0, 1.315, 0.124], [-0.155, 1.315, 0.124]];
  item('n5vfd', B, ...dnG.cores, thin(GI, gVfdIn, GREEN, 0.0018));
  item(() => has('n5vfd') && LIB.stage !== 6, B, pipe(world, vOut, WR, GREEN), thin(DUTY4.g, v4In, GREEN, 0.0018), thin(DUTY4.g, [[0, 1.315, 0.124], [0.155, 1.315, 0.124]], GREEN, 0.0018));
  const vFull = [...toW(GI, gVfdIn), ...vOut.slice(1), ...toW(DUTY4.g, v4In).slice(1)];
  item(() => has('n5vfd') && stepIs('n5vfd'), B, X.tag(world, loc(`${B1} · 后墙顶上`, 'FQ24 的 <b>485 线</b> → 配电室 4# 柜两台变频器'), [-12.6, 3.72, vTop[2]], TG));
  // 温度传感器 → 群控柜（方式二）：出线口 → 往上 → 往北到后墙 → 往东 / 西到柜顶右边 → 落进柜顶
  const nSen = senKeys.map((k, i) => {
    const e = HDR[k].exit, t = top5(ENT.sen[i], 0.08), Y = 3.38 + 0.04 * i;
    const out = [[e[0], e[1], e[2]], [e[0], Y, e[2]], [e[0], Y, t[2]], [t[0], Y, t[2]], t];
    item('n5tw', B, thin(GI, gSenIn[i], GREEN, 0.0018));
    item(() => has('n5tw') && LIB.stage !== 6, B, pipe(world, out, WR, GREEN));
    return { out, all: [...out, ...toW(GI, gSenIn[i]).slice(1)] };
  });
  // 柜顶两根 4G 吸盘天线（两台 W01P 各一根），天线线从 W01P 顶上直接往上出柜顶
  const gAnt = [0, 1].map((k) => {
    const b = toW(gcab.g, [[WX(k), CH5, -0.03]])[0];
    const tip = new THREE.Object3D();
    tip.position.set(b[0], b[1] + 0.2, b[2]);
    SIG.add(tip);
    item('n5ant', B, cyl(world, 0.008, 0.2, [b[0], b[1] + 0.1, b[2]], MAT.dark, { segments: 8 }), thin(GI, [[WX(k), WY + HW, 0.03], [WX(k), CH5, 0.03]], '#1d1f22', 0.0016));
    return { tip, wv: waves(SIG, tip.position.toArray(), { size: 0.3 }), up: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.8, dots: 4, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 }) };
  });
  // ② 后墙上预留群控柜的位置：一圈绿色虚线框 + 牌子；④ 总览那一步（方式二）换成浅蓝占位框（lib-a.js 的 ovSpot）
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
    { const f = new THREE.Mesh(new THREE.PlaneGeometry(CW5, CH5), new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.4, depthWrite: false })); // 总览时框里补一块半透明底，远看才看得见（ovOnly）
      f.position.set(cx, cy + CH5 / 2, cz + 0.002); f.userData.ovOnly = true; f.visible = false; g.add(f); }
    world.add(g);
    item(() => (has('g5spot') && !has('g5cab')) || (isNew() && !!ctx.ovNow?.()), B, g);
    ctx.ovSpot?.(g);
    OVT.g = g;
    item(() => has('g5spot') && !has('g5cab'), B, X.tag(world, loc(`${B1} · 后墙东段`, '<b>预留</b>：机房群控柜挂这里（墙上有位置、附近有电源）'), [cx, cy + CH5 + 0.2, -2.9], NOTE));
  }

  // =====================================================================================================
  // ①②③④ 的牌子（先写在哪、再写干嘛，loc-tag.js）
  // =====================================================================================================
  const PZ = CHWP[0].g.position.z;
  const sp = (k) => (HDR?.[k] ? HDR[k].g.position.toArray() : [-5.05, 3.0, 0.55]);
  const hzAt = [(CHWP[0].gx + CHWP[1].gx) / 2, 1.7, PZ + 0.3], dtAt = [(sp('CS')[0] + sp('EV')[0]) / 2, 3.55, (sp('CS')[2] + sp('EV')[2]) / 2];
  const kwAt = [-12.6, 3.3, -1.3], totAt = [dtAt[0], 5.25, dtAt[2]]; // ① 机房总功率挂在两台主机上方；③ 结果（主机 + 冷冻泵合计）挂在温差牌正上方（照第 4 条的冷站合计）
  item('a5rooms', B, ...ROOMS.map((r, i) => X.tag(world, loc1(`${i + 3}F 客房`, '<b>24.5 ℃</b> · 已经够凉，机房不知道'), r.at, `${TG} tag-warn`)));
  item('a5alone', B, X.tag(world, loc(B1, '主机、水泵各管各的 · 没有统一调度'), [-9.5, 3.1, -0.6], `${TG} tag-warn`));
  item(() => LIB.stage === 1 && tourI() === 0, B, X.tag(world, loc1(B1, '机房总功率 <b>210 kW</b>（主机 + 水泵，示意）'), kwAt, TG));
  // 冷冻泵牌（①、③ 共用，tick 里按读数改字）：③ 演示里先写在哪（照第 3 条 pumpText）
  const pumpText = (hz, fx) => (!fx ? loc(`${B1} · 冷冻水泵`, `冷冻泵 1#、2# <b>${hz} Hz</b>${hz >= 50 ? ' 满转' : ' ↓'} · 3# 备用 · 停`) : `B1 机房 · 冷冻泵 1#、2#｜<b>${hz} Hz</b>${hz >= 50 ? ' 满转' : ' ↓'}<br>3# 备用 · 停`);
  const pumpTag = X.tag(world, '', hzAt, TG);
  html(pumpTag, pumpText(50, false));
  item(() => (LIB.stage === 1 && tourI() === 2) || (fxNow() && (camIn('a5fx1', 'a5fxpump', 'a5fxhome') || fxFull()) && !wide5()), B, pumpTag);
  // 温差牌（③ 照第 3 条：温差条、变了以后旧值划掉、正在变时外圈橙色一闪一闪，样式在 kit/fullscreen.css）
  const old_ = (v) => `<s class="a3old">${v}</s> → `;
  const dtFx = (dT) => {
    const up = dT >= 2.55, bar = `<span class="a3dt"><i style="width:${Math.round((Math.min(5, dT) / 5) * 100)}%"></i></span>`;
    return `B1 机房 · 冷冻水总管｜供水 7 ℃ → 回水 ${up ? old_('9.5') : ''}<b>${(7 + dT).toFixed(1)} ℃</b><br>供回水温差 ${bar}${up ? old_('2.5') : ''}<b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? '偏小，水量过大' : '合适，水量够用'}`;
  };
  const dtTag = X.tag(world, '', dtAt, TG);
  html(dtTag, dtFx(2.5));
  item(() => fxNow() && (camIn('a5fx1', 'a5fxpump', 'a5fxhome') || fxFull()) && !wide5(), B, dtTag);
  const SEN_LIVE = [['CS', () => '冷冻供水 <b>7.0 ℃</b>'], ['EV', (dT, mv) => `冷冻回水 <b>${(7 + dT).toFixed(1)} ℃</b>${mv ? ' ↑' : ''}`]]; // ③ 里传感器名字牌换成读数（tick）
  // ③ 推荐产品的配套原则牌、说明牌（tourTags 按站开关）
  item('o5rule', B, X.tag(DUTY4.g, '<b>FQ11 × <span data-g5n>1</span></b> · 每个项目每 800 个点一个<br><b>FQ24 × 1</b> · 每 2 台水泵一个 · <b>75W开关电源 × 1</b> · 给 FQ11、FQ24', [0.14, 0.36, 0.3], `${TG} tag-rule`));
  item('o5rec', B, X.tag(DUTY4.g, loc(`${PD} · 客户原有 4# 柜下排导轨`, '<b>FQ11 + FQ24 + 75W开关电源</b>并排装 · 不挂群控柜、不另加箱子'), [0.17, 1.1, 0.2], `${NOTE} tag-rec`));
  item('g5rule', B, X.tag(gcab.g, '<b>FQ11 × <span data-g5n>1</span></b> · 每个项目每 800 个点一个　<b>W01P + 30W开关电源 × 2</b> · 每台主机一套<br><b>FQ24 × 1</b> · 每 2 台水泵一个　<b>75W开关电源 × 1</b> · 给 FQ11、FQ24', [0, 0.0, 0.25], `${TG} tag-rule`));
  item('g5rec', B, X.tag(gcab.g, loc(`${B1} · 后墙东段（新加）`, '<b>机房群控柜</b>：门上贴飞奕标，FQ11、FQ24、W01P 都装在里面'), [0.78, 0.55, 0.2], `${NOTE} tag-rec`));
  item(() => LIB.stage === 3 && isNew() && tourI() === 1, B, X.tag(c1.g, loc(`${B1} · 1# 主机控制柜`, '<b>原有柜子不装东西</b>：主控板 485 线拉到群控柜接 W01P'), [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3], `${NOTE} tag-rec`));
  const csAt = () => sp('CS');
  { const c = csAt();
    item('a5srule', B, X.tag(world, loc(`${B1} · 冷冻水供水、回水总管各一支`, '<b>温度传感器 × 2</b> · 每个水系统一套（进、回各 1 支）'), [c[0], c[1] + 0.85, c[2]], `${TG} tag-rule`));
    item(() => has('a5srule') && isOld(), B, X.tag(world, loc(`${B1} · 总管上方`, '<b>485 信号线（接线）</b>拉回配电室 4# 柜接 FQ24（接法待核）'), [c[0] + 1.3, c[1] + 0.45, c[2]], `${NOTE} tag-rec`));
    item(() => has('a5srule') && isNew(), B, X.tag(world, loc(`${B1} · 总管上方`, '<b>485 信号线（接线）</b>拉回后墙群控柜接 FQ24（接法待核）'), [c[0] + 1.3, c[1] + 0.45, c[2]], `${NOTE} tag-rec`)); }
  // ④ 这一步的说明牌
  item(() => has('o5up') && stepIs('o5up'), B, X.tag(DUTY4.g, loc(`${PD} · 4# 柜顶`, 'FQ11 <b>经网络</b>连飞奕云平台（怎么接网待核）'), [0, 2.45, 0.2], NOTE));
  item(() => has('g5up') && stepIs('g5up'), B, X.tag(gcab.g, loc(`${B1} · 后墙群控柜顶`, 'FQ11 <b>经网络</b>上云（待核）· 两台 W01P 经 4G'), [0, CH5 + 0.55, 0.1], NOTE));
  item(() => has('n5ant') && stepIs('n5ant'), B, X.tag(gcab.g, loc(`${B1} · 后墙群控柜顶`, '<b>4G 吸盘天线 × 2</b>：接两台 W01P'), [0, CH5 + 0.4, 0.1], NOTE));
  item(() => has('o5tw') && stepIs('o5tw'), B, X.tag(world, loc(`${B1} · 顶板下`, '温度传感器的 <b>485 线</b> → 配电室 4# 柜 FQ24（接法待核）'), [-12.6, 2.45, 0.69], TG)); // 11-18 晚从 3.95 放低到线下面：首页嵌着时贴着顶板的那块被顶上的安装进度卡压 31%
  item(() => has('n5tw') && stepIs('n5tw'), B, X.tag(world, loc(`${B1} · 顶板下`, '温度传感器的 <b>485 线</b> → 后墙群控柜 FQ24（接法待核）'), [-7.0, 3.85, -1.0], TG));
  item(() => has('n5w485') && stepIs('n5w485'), B, X.tag(world, loc(`${B1} · 后墙顶上`, '主机主控板的 <b>485 线</b> → 群控柜 W01P'), [-11.5, 3.6, -2.9], TG));
  item(() => has('o5p') && stepIs('o5p'), B, leftTag(X.tag(D4I, loc(`${PD} · 4# 柜里`, '220V：柜里原有电源（示意）→ 电源 N L · 24V → FQ24、FQ11'), [-0.4, 0.62, 0.1], NOTE)));
  item(() => has('o5w') && stepIs('o5w'), B, leftTag(X.tag(DUTY4.g, loc(`${PD} · 4# 柜里`, 'FQ24「下行」485 → 两台变频器（手拉手）· 「上行」→ FQ11'), [0.5, 1.0, 0.1], NOTE)));
  item(() => stepIs('tCS'), B, X.tag(world, loc(`${B1} · 冷冻水供水、回水总管各一支`, '<b>温度传感器</b>（485 输出）：测供回水温差，接 FQ24'), dtAt, TG));
  // ⑥ 群控柜头上（方式二）
  const t6 = X.tag(gcab.g, '', [1.9, -0.6, 0.55], `${TG} tag-rule`); // 11-18 晚：原来在柜子正下方 [0.15, ...]，⑤ 方式二和「1# 主机」牌叠 36%（0118-audit），挪到柜子东边、往右排
  t6.center.set(0, 0.5);
  const g5n = () => document.querySelectorAll('[data-g5n]');

  // =====================================================================================================
  // ③ 节能效益：分步演示（步骤表、时间线在 plans/a5-fx.js）
  // =====================================================================================================
  const c1W = new V3(); c1.g.getWorldPosition(c1W);
  const WT_CHL = [0, c1.h + 2.3, c1.d / 2], WT_D4 = [0, 2.65, 0], WT_G5 = [0, CH5 + 0.5, 0.1], WT_HDR = [sp('CS')[0], sp('CS')[1] + 0.9, sp('CS')[2]], PUMP_WIDE = [hzAt[0], 2.7, hzAt[2]];
  const ROOM_WIDE = [-9.5, FLOORS[3] + 2.7, -2.9];
  const SXR = -7.8; // 两间客房 4G 温湿度的 x（lib-a.js 的 ROOMS）
  const wideAt = (i) => wide5() && inStep5(i);
  // 第 1 步全局：三块位置牌（没连上，不画光点）
  item(() => wideAt(S5.now), B, X.tag(c1.g, `${B1} · 1# 主机｜常年出 <b>7 ℃</b> 水`, WT_CHL, `${TG} tag-warn`));
  item(() => wideAt(S5.now), B, X.tag(world, `${B1} · 冷冻泵｜一直 <b>50 Hz</b> 满转`, PUMP_WIDE, `${TG} tag-warn`));
  item(() => wideAt(S5.now), B, X.tag(world, '3F、4F 客房｜<b>24.5 ℃</b>，已经够凉', ROOM_WIDE, `${TG} tag-warn`));
  // 第 1 步局部：主机出水牌（贴在 1# 主机控制柜顶）
  const out7 = item(() => local5(S5.now), B, X.tag(c1.g, 'B1 机房 · 1# 主机｜出水 <b>7 ℃</b>，常年不调', [0, c1.h + 0.22, c1.d / 2 + 0.05], `${TG} tag-warn`));
  // 第 2 步：客房实测牌 → 蓝点上云；云旁牌
  item(() => inStep5(S5.room) && ft() > TL.at[S5.room] + TL.fly + 0.1, B, ...[2, 3].map((fi) => X.tag(world, `${fi + 1}F 客房 · 4G 温湿度｜实测 <b>24.5 ℃ · 58%</b>`, [SXR, FLOORS[fi] + 2.25, -2.9], TG)));
  const cloudSay = item(() => inStep5(S5.room) && ft() > TL.say, B, X.tag(SIG, '楼外 · 飞奕云平台｜两间客房都够凉', [CLOUD5[0], CLOUD5[1] + 0.8, CLOUD5[2]], `${TG} tag-cmd`));
  // 第 3 步：全局两头（总管 → 装 FQ24 的柜子）；局部 FQ24 → FQ11 的牌子做成气泡顶在 FQ11 上
  item(() => wideAt(S5.sen), B, X.tag(world, `${B1} · 冷冻水总管｜温差只有 <b>2.5 ℃</b><br>读数沿 <b>485 线（接线）</b>送到 FQ24`, WT_HDR, `${TG} tag-warn`));
  item(() => wideAt(S5.sen) && isOld(), B, X.tag(DUTY4.g, `${PD} · 4# 柜｜FQ24 收到温差`, WT_D4, `${TG} tag-cmd`));
  item(() => wideAt(S5.sen) && isNew(), B, X.tag(gcab.g, `${B1} · 后墙群控柜｜FQ24 收到温差`, WT_G5, `${TG} tag-cmd`));
  const senOld = item(() => local5(S5.sen) && isOld(), B, X.tag(D4I, 'B1 配电室 · 4# 柜下排导轨｜<b>FQ24 → FQ11</b>：温差 <b>2.5 ℃</b>，偏小', [0.25, 0.86, 0.1], `${TG} tag-warn`));
  const senNew = item(() => local5(S5.sen) && isNew(), B, X.tag(GI, 'B1 机房 · 后墙群控柜｜<b>FQ24 → FQ11</b>：温差 <b>2.5 ℃</b>，偏小', [-0.25, 0.5, 0.1], `${TG} tag-warn`));
  // 第 4 步：全局 云 → 装 FQ11 的柜子（经网络）；局部「FQ11 统一算」弹出
  item(() => wideAt(S5.calc), B, X.tag(SIG, '楼外 · 飞奕云平台｜把两间客房的温度交给 FQ11', [CLOUD5[0], CLOUD5[1] + 0.8, CLOUD5[2]], `${TG} tag-cmd`));
  item(() => wideAt(S5.calc) && isOld(), B, X.tag(DUTY4.g, `${PD} · 4# 柜｜FQ11 经网络拿到客房温度`, WT_D4, `${TG} tag-cmd`));
  item(() => wideAt(S5.calc) && isNew(), B, X.tag(gcab.g, `${B1} · 后墙群控柜｜FQ11 经网络拿到客房温度`, WT_G5, `${TG} tag-cmd`));
  const CALC = '｜<b>FQ11 统一算</b>：房间够凉、温差偏小<br>→ 出水调到 <b>9 ℃</b> · 冷冻泵降到 <b>40 Hz</b>';
  const calcOld = item(() => (local5(S5.calc) && isOld() && ft() >= TL.calc[0]), B, X.tag(D4I, `B1 配电室 · 4# 柜${CALC}`, [0.25, 0.86, 0.1], `${TG} tag-cmd`));
  const calcNew = item(() => (local5(S5.calc) && isNew() && ft() >= TL.calc[0]), B, X.tag(GI, `B1 机房 · 后墙群控柜${CALC}`, [-0.25, 0.5, 0.1], `${TG} tag-cmd`));
  // 第 5 步：全局 云 → W01P 天线；局部指令牌（出水设定一格格变）
  item(() => wideAt(S5.down), B, X.tag(SIG, '楼外 · 飞奕云平台｜把 FQ11 算好的出水设定发给 W01P', [CLOUD5[0], CLOUD5[1] + 0.8, CLOUD5[2]], `${TG} tag-cmd`));
  item(() => wideAt(S5.down) && isOld(), B, X.tag(c1.g, `${B1} · 1# 主机控制柜｜W01P 收到指令`, WT_CHL, `${TG} tag-cmd`));
  item(() => wideAt(S5.down) && isNew(), B, X.tag(gcab.g, `${B1} · 后墙群控柜｜W01P 收到指令`, WT_G5, `${TG} tag-cmd`));
  const CMD_AT = [0, c1.h + 0.95, c1.d / 2 + 0.05]; // 柜顶上方：全显示时和下面冷冻泵那块牌错开（11-18 截图核过）
  const cmdOld = item(() => fxNow() && isOld() && ((playing5() && !LIB.fxWide && ft() >= TL.hand[0] && ft() < TL.at[S5.vfd]) || ft() >= TL.at[S5.end] || fxFull()), B, X.tag(c1.g, 'B1 机房 · 1# 主机控制柜下部｜W01P → 主控板：出水设定 <b>7 → 9 ℃</b>', CMD_AT, `${TG} tag-cmd`));
  const cmdNew = item(() => fxNow() && isNew() && ((playing5() && !LIB.fxWide && ft() >= TL.hand[0] && ft() < TL.at[S5.vfd]) || ft() >= TL.at[S5.end] || fxFull()), B, X.tag(c1.g, 'B1 机房 · 后墙群控柜｜W01P 经 485 线 → 主控板：出水设定 <b>7 → 9 ℃</b>', CMD_AT, `${TG} tag-cmd`));
  // 第 6 步：效果牌做成气泡贴在 1# 主机筒体上（主机不是我们的产品，不发光）
  const SHELL = [-0.31, 0.44, -0.64], SHELL_UP = [-0.31, 0.85, -0.64]; // 1# 主机筒体上、控制柜后上方那一点（控制柜局部坐标，照第 1 条 a1-fx.js）
  const effTag = item(() => local5(S5.eff), B, X.tag(c1.g, '', [c1.w / 2 + 0.44, c1.h * 0.36, c1.d / 2 + 0.05], TG));
  // 第 7 步：全局两头；局部变频器牌做成气泡顶在两台变频器上
  item(() => wideAt(S5.vfd), B, X.tag(c1.g, `${B1} · 1# 主机｜出水已调到 <b>9 ℃</b>`, WT_CHL, TG));
  item(() => wideAt(S5.vfd) && isOld(), B, X.tag(DUTY4.g, `${PD} · 4# 柜｜FQ11 → FQ24：冷冻泵降到 <b>40 Hz</b>`, WT_D4, `${TG} tag-cmd`));
  item(() => wideAt(S5.vfd) && isNew(), B, X.tag(gcab.g, `${B1} · 后墙群控柜｜FQ24 经 485 线发「降到 40 Hz」`, WT_G5, `${TG} tag-cmd`));
  item(() => wideAt(S5.vfd) && isNew(), B, X.tag(DUTY4.g, `${PD} · 4# 柜｜两台变频器收到`, WT_D4, TG));
  const vfdTag = X.tag(DUTY4.g, '', [0, 1.84, 0.15], TG);
  item(() => LIB.stage === 2 ? false : fxNow() && (camIn('a5vfdFx') || (inStep5(S5.vfd) && !LIB.fxWide)), B, vfdTag);
  const vfdText = (hz, set) => `B1 配电室 · 4# 柜｜冷冻泵 1#、2# 变频器 ${set < 50 ? `设定 <b>${set} Hz</b> · 输出 ` : ''}<b>${hz} Hz</b>${hz >= 50 ? ' 满转' : ' ↓'}`;
  // 第 8 步：全局两头（配电室 → 机房冷冻泵，走的是电，不画光点）
  item(() => wideAt(S5.slow), B, X.tag(DUTY4.g, `${PD} · 4# 柜｜变频器降到 <b>40 Hz</b>`, WT_D4, `${TG} tag-cmd`));
  item(() => wideAt(S5.slow), B, X.tag(world, `${B1} · 冷冻泵｜跟着转慢`, PUMP_WIDE, TG));
  // 第 9 步 + 全显示：机房总功率
  item(() => after5(TL.at[S5.end]) && !LIB.fxWide, B, X.tag(world, 'B1 机房 · 主机 + 冷冻泵 1#、2#｜总功率<br><b>210 → 168 kW ↓ 约 20%</b>（示意）', totAt, `${TG} tag-cmd`));
  // 云：本条 ③ 自己画云图标（lib-a 的云只按步骤键开关；③ 只在第 2～5 步全局段出）
  const cloudIcon = ctx.sprite(ctx.drawCloud, 1.2, 0.72);
  cloudIcon.position.set(...CLOUD5);
  SIG.add(cloudIcon);
  item(() => inSpan(LIB, M, TL.cloud), B, cloudIcon);

  // ---------- ③ 光点、飞线 ----------
  const ARC = { dots: 3, speed: TL.dotSpeed, opacity: 0.95, near: 0.06, far: 0.22 };
  const CV5 = new V3(...CLOUD5);
  const roomUp = ROOMS.map((r) => link(SIG, r.upV ?? new V3(...r.at), CV5, { ...ARC, color: BLUE, lift: 1.0 })); // 第 2 步：客房 → 云（4G，弧线）
  const cdnO = link(SIG, CV5, oUpTip, { ...ARC, color: ORANGE, lift: 0.8 }), cdnN = link(SIG, CV5, gUpTip, { ...ARC, color: ORANGE, lift: 0.8 }); // 第 4 步：云 → FQ11 所在的柜子（经网络）
  const dnO = link(SIG, CV5, W01[0].ctl.antennaTip, { ...ARC, color: ORANGE, lift: 0.6 }), dnN = link(SIG, CV5, gAnt[0].tip, { ...ARC, color: ORANGE, lift: 0.6 }); // 第 5 步：云 → W01P 天线（4G）
  const dots3 = (pts, r = 0.045, color = DOT) => [0, 1, 2].map(() => pulse(SIG, path(pts), { color, r }));
  const senO = oSen.map((s) => dots3(s.all)), senN = nSen.map((s) => dots3(s.all)); // 485 线上跑的光点（接线，不画弧线）
  const netO = pulse(SIG, path(toW(D4I, ONET).reverse()), { color: NETDOT, r: 0.008 }); // FQ24 → FQ11（反过来走：ONET 从 FQ24 出发）
  const netN = pulse(SIG, path(toW(GI, gNet)), { color: NETDOT, r: 0.012 });
  const o485 = [0, 1, 2].map(() => pulse(SIG, path(toW(DUTY4.g, O485)), { color: DOT, r: 0.01 }));
  const v485 = dots3(vFull, 0.04);
  // 485 大光点（照第 1 条：近景里看得清，不被柜里器件挡）
  const bigDot = (parent, curve) => {
    if (!parent || !curve) return () => {};
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: '#16e06e', toneMapped: false, depthTest: false, transparent: true }));
    m.scale.setScalar(0.02);
    m.renderOrder = 13;
    m.visible = false;
    parent.add(m);
    return (u) => { m.visible = u !== null; if (m.visible) m.position.copy(curve.getPointAt(Math.min(1, Math.max(0, u)))); };
  };
  const handO = bigDot(W01[0].cc.g, W01[0].ctl.rs485);
  const handN = bigDot(SIG, path(CHX[0].full));
  // 4# 柜两台变频器自己的液晶屏（照第 3 条：贴在变频器外面，位置按射线找到的正面，不按柜内零件找）。这台是原来的落地柜：变频器 x ±0.2、屏幕 y 1.705
  const VX = [-0.2, 0.2], LCD_Y = 1.705;
  let vfdLcd = null, lcdTried = 0;
  const isDoor = (o) => { for (let x = o; x; x = x.parent) if (x === DUTY4.pivot) return true; return false; };
  function ensureVfdLcd() {
    if (vfdLcd || lcdTried > 30) return;
    lcdTried++;
    DUTY4.g.updateMatrixWorld(true);
    const zs = VX.map((x) => {
      const from = DUTY4.g.localToWorld(new V3(x, LCD_Y, 0.8)), to = DUTY4.g.localToWorld(new V3(x, LCD_Y, -0.5));
      const rc = new THREE.Raycaster(from, to.clone().sub(from).normalize(), 0, 1.3);
      const hit = rc.intersectObject(DUTY4.inside.parent, true).find((h) => h.object.visible && !isDoor(h.object));
      return hit ? DUTY4.g.worldToLocal(hit.point.clone()).z : null;
    });
    if (zs.some((z) => z === null)) return;
    vfdLcd = VX.map((x, i) => lcd(DUTY4.g, 0.08, 0.032, [x, LCD_Y, zs[i] + 0.004]));
    item(() => LIB.stage !== 6, B, ...vfdLcd.map((l) => l.mesh));
  }

  // ---------- ③「牌子 → 产品 → 效果」指引（fx-guide.js，照第 3、4 条：牌子做成气泡顶在产品上，我们的产品浅蓝发光，不是我们的不发光） ----------
  const W01P_C1 = (X.pieces?.W01P ?? []).find((g) => { for (let p = g; p; p = p.parent) if (p === c1.g) return true; return false; }) ?? null;
  const vfdG = () => (X.pieces['变频器'] ?? []).filter((g) => { for (let o = g; o; o = o.parent) if (o === DUTY4.g) return true; return false; });
  const guide = createGuide(ctx)
    .arrow(() => LIB.open && LIB.stage === 1 && LIB.plan?.mode === M && tourI() === 2, pumpTag, () => CHWP[0]?.g, { glow: false })
    .arrow(() => LIB.open && LIB.stage === 1 && LIB.plan?.mode === M && tourI() === 2, pumpTag, () => CHWP[1]?.g, { glow: false })
    .arrow(() => local5(S5.now), out7, () => W01[0].C?.screen, { glow: false }) // 第 1 步：出水牌 → 主机控制柜门上的屏幕
    .arrow(() => local5(S5.now), pumpTag, () => CHWP[0]?.g, { glow: false })
    .arrow(() => local5(S5.now), pumpTag, () => CHWP[1]?.g, { glow: false })
    .arrow(() => local5(S5.sen) && isOld(), senOld, oFq11).focus(() => local5(S5.sen) && isOld(), [oFq24, oFq11])
    .arrow(() => local5(S5.sen) && isNew(), senNew, gF11).focus(() => local5(S5.sen) && isNew(), [gF24, gF11])
    .arrow(() => local5(S5.calc) && isOld() && ft() >= TL.calc[0], calcOld, oFq11)
    .arrow(() => local5(S5.calc) && isNew() && ft() >= TL.calc[0], calcNew, gF11)
    .arrow(() => playing5() && !LIB.fxWide && inStep5(S5.down) && ft() >= TL.hand[0] && isOld(), cmdOld, () => W01P_C1)
    .arrow(() => playing5() && !LIB.fxWide && inStep5(S5.down) && ft() >= TL.hand[0] && isNew(), cmdNew, () => gW[0])
    .arrow(() => local5(S5.eff), effTag, () => V(c1, SHELL), { glow: false, dim: false })
    .arrow(() => local5(S5.vfd), vfdTag, () => vfdG()[0], { glow: false })
    .arrow(() => local5(S5.vfd), vfdTag, () => vfdG()[1], { glow: false })
    .arrow(() => local5(S5.slow), pumpTag, () => CHWP[0]?.g, { dash: () => ft() < TL.pump[1], glow: false, dim: false })
    .arrow(() => local5(S5.slow), pumpTag, () => CHWP[1]?.g, { dash: () => ft() < TL.pump[1], glow: false, dim: false });
  void SHELL_UP;

  // =====================================================================================================
  // ④ 第 1 步总览「要装 N 处」（照第 3、4 条：编号牌写在哪 + 装什么；不闪原有柜子，安装位浅蓝一亮一暗）
  // =====================================================================================================
  const ovOn = () => LIB.stage === 4 && LIB.plan?.mode === M && LIB.anim?.has('a5ov');
  { const wp = new V3();
    W01[1].cc.g.getWorldPosition(wp);
    const OV12 = [wp.x - 4.0, wp.y + 2.7, wp.z]; // 2# 主机再往西：一屏 6 处时不压 ④ 总管那块（11-18 截图核过）
    item(() => ovOn() && isOld(), B, X.tag(world, loc(`${B1} · 1#、2# 主机控制柜下部`, '<b>①</b> <b>②</b> 各一套 W01P + 30W开关电源'), OV12, NOTE));
    item(() => ovOn() && isOld(), B, X.tag(DUTY4.g, loc(`${PD} · 4# 柜下排导轨`, '<b>③</b> FQ11 + FQ24 + 75W开关电源'), [0, -0.3, 0], NOTE));
    item(() => ovOn() && isNew(), B, X.tag(world, loc(`${B1} · 后墙东段（新挂群控柜）`, '<b>①</b> FQ11 + FQ24 + W01P × 2 + 电源'), [CAB_AT[0] - 0.5, CAB_AT[1] + 0.5, -2.6], NOTE)).center.set(1, 0.5); // 挂在柜子位置西边、右边对着锚点往左排：② 总管那块往右排，两块分开（11-18 晚截图核过；原来放柜顶上方、右下方都和 ② 叠）
    // 一屏 6 处挤在一起，只挪开叠住的（照第 4 条，11-18 晚协调窗口复核 au5-0-i1：「①②」右半截被总管这块压住、3F / 4F 两块挨得很紧）：
    //   总管这块左边对着锚点往右排、锚点挪到总管东边一点，让开「①②」；3F 那块放低、4F 那块也略低（首页嵌着时 4F 那块在顶上的进度卡底下，不能再抬高），两层之间拉开
    { const t = X.tag(world, loc(`${B1} · 冷冻水供水、回水总管`, `<b>${'④'}</b> 温度传感器 × 2`), [sp('CS')[0] + 0.6, sp('CS')[1] + 1.0, sp('CS')[2]], NOTE);
      t.center.set(0, 0.5); item(() => ovOn(), B, t).element.dataset.ovSen = '1'; }
    // 两块都是牌子顶边挂在锚点、往下排（center.y 0）：4F 那块顶边压到 4F 房间半腰以下——首页嵌着时画面顶上是安装进度卡，原来挂在 4F 中间被压 41%；
    //   3F 那块跟着往下让，整页时两块不叠（11-18 晚两种宽度截图核过）
    for (const fi of [2, 3]) { const t = X.tag(world, '', [-10.2, FLOORS[fi] + (fi === 2 ? 0.4 : 1.0), -2.95], NOTE); t.center.set(0.5, 0); item(() => ovOn(), B, t).element.dataset.ovRoom = String(fi); }
    const RING_M = new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    OVT.rings = senKeys.map((k) => { const p = sp(k), m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 28, 1, true), RING_M);
      m.rotation.z = Math.PI / 2; m.position.set(p[0], p[1] - 0.11, p[2]); m.scale.setScalar(2.2); world.add(m); return m; });
    const ROOM_M = new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
    OVT.rooms = [2, 3].map((fi) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), ROOM_M); m.position.set(SXR, FLOORS[fi] + 1.5, -2.94); SIG.add(m); return m; }); // 挂在 SIG：放在 world 里会被楼上的虚化一起藏掉
    item(() => !!ctx.ovNow?.() && LIB.plan?.mode === M, B, ...OVT.rings, ...OVT.rooms);
    for (const m of [...OVT.rings, ...OVT.rooms]) ctx.ovSpot?.(m, { xray: true }); }
  const ovTxt = (el, way) => { // 编号牌：方式一 6 处、方式二 4 处，总管、客房的号跟着变
    if (el.dataset.ovSen) html({ element: el }, loc(`${B1} · 冷冻水供水、回水总管`, `<b>${way === 'new' ? '②' : '④'}</b> 温度传感器 × 2`));
    if (el.dataset.ovRoom) { const fi = +el.dataset.ovRoom, n = way === 'new' ? (fi === 2 ? '③' : '④') : (fi === 2 ? '⑤' : '⑥'); html({ element: el }, loc(`${fi + 1}F 客房 · 床头右边墙上`, `<b>${n}</b> 4G 温湿度`)); }
  };

  // ---------- ⑥ ----------
  roomExtras(ctx, B); // 客房的插座、24V 线接头、rsock / rrule / rrec 三块牌（a2-rooms.js）
  const rooms = mountRooms(ctx, { modes: B, count: () => LIB.qty?.rooms ?? 2 });
  const row = mountRow(ctx, { modes: B, inCab: isOld, span: () => (isNew() ? [-7.3, -16.75] : [-5.2, -16.4]) }); // 方式二：复制的主机柜里不放 W01P（W01P 在群控柜里）
  const fq11N = () => Math.ceil((LIB.qty?.points ?? 300) / 800);
  const prow = pumpRow5(ctx, { modes: B, old: isOld, sysZ: 7.3, fq11N, tags: () => ['a5pump6', 'a5fq6'].includes(window.__lib?.S?.cam), farTags: () => !['a5chl6', 'a5rooms6'].includes(window.__lib?.S?.cam), toCab: (s, i) => top5(0.24 - s * 0.03 - i * 0.012, 0.1 - i * 0.01) });

  // =====================================================================================================
  // 镜头（B1 里的近景仰角 0.16、镜头在本层以内；全局从南边看剖面）
  // =====================================================================================================
  const bx = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const gBox = (up = 0) => { gcab.g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(gcab.g); b.max.y += up; return b; };
  const d4 = (p, r) => ptBox(V(DUTY4, p), r);
  const pumpsBox = () => bx([CHWP[2].gx - 0.9, 0, PZ - 0.9], [CHWP[0].gx + 0.9, 1.5, PZ + 0.9]);
  const hdrBox = () => union(ptBox(sp('CS'), 0.12), ptBox(sp('EV'), 0.12));
  const roomsBox = () => bx([-11.4, FLOORS[2] + 0.3, -3.0], [-7.2, FLOORS[3] + 2.3, -0.9]);
  VIEW.a5all = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.35), pumpsBox(), ptBox(kwAt, 0.3)), dir: S_DIR }); // 11-18：原来 [0.55, 0.55, 1] 从东南高处隔着 1F 楼板看
  VIEW.a5pumps = () => ({ box: union(pumpsBox(), ptBox(hzAt, 0.3)), dir: LOW, pad: 1.15 });
  VIEW.a5in1 = () => ({ box: cabBox(c1), dir: [1, 0.32, -0.28], pad: 1.35 });
  VIEW.a5rec1 = () => ({ ...VIEW.rec1(), pad: 1.0 });
  VIEW.a5vfd = () => ({ box: union(d4([-0.2, 1.51, 0], 0.36), d4([0.2, 1.51, 0], 0.36), d4([0, 1.17, 0.15], 0.2)), dir: [1, 0.15, -0.25] });
  VIEW.a5oSpot = () => ({ box: union(VIEW.a5vfd().box, d4([0.19, 0.62, -0.25], 0.24)), dir: [1, 0.15, 0.06] });
  VIEW.a5oIn = () => ({ box: union(d4([0.19, 0.68, -0.22], 0.2), d4([0.19, 0.84, -0.1], 0.06)), dir: [1, 0.12, 0.1], pad: 1.05 });
  VIEW.a5oPow = () => ({ box: union(d4([0.17, 0.72, -0.22], 0.17), d4([0.05, 0.9, -0.2], 0.03)), dir: [1, 0.1, 0.08], pad: 1.0 }); // 卡装三件 + 接电（上面 X1 端子的 220V 取电点框进来） // 卡装三件 + 接电（左边的说明牌框进来）
  VIEW.a5oVfd = () => ({ box: union(d4([0.19, 0.7, -0.2], 0.14), d4([-0.155, 1.33, 0.12], 0.12), d4([0.155, 1.33, 0.12], 0.12), d4([0.55, 1.0, 0.1], 0.08)), dir: [1, 0.12, 0.08] });
  VIEW.a5oRec = () => ({ box: union(d4([0.19, 0.68, -0.22], 0.2), d4([0.17, 1.1, 0.2], 0.08), d4([0.14, 0.36, 0.3], 0.1)), dir: [1, 0.12, 0.1], pad: 1.05 });
  VIEW.a5oWires = () => ({ box: union(cabBox(DUTY4, 0.2), ...senKeys.map((k) => ptBox(HDR[k].exit, 0.4)), bx([-20.2, 1.4, -0.4], [-4.6, 4.0, 3.4])), dir: S_DIR });
  VIEW.a5hdr = () => ({ box: union(...senKeys.map((k) => ptBox(HDR[k].exit, 0.45)), ptBox([csAt()[0], csAt()[1] + 0.85, csAt()[2]], 0.2)), dir: LOW, pad: 1.2 });
  VIEW.a5hdr3 = () => ({ box: union(VIEW.a5hdr().box, ptBox([csAt()[0] + 1.3, csAt()[1] + 0.45, csAt()[2]], 0.4)), dir: LOW, pad: 1.1 });
  VIEW.a5sock = () => ({ box: bx([-9.0, FLOORS[2] + 0.8, -3.0], [-6.6, FLOORS[3] + 2.0, -2.5]), dir: [0.12, 0.1, 1] });
  for (const [k, fi] of [['a5rm3', 2], ['a5rm4', 3]]) VIEW[k] = () => ({ box: bx([-8.7, FLOORS[fi] + 0.85, -3.0], [-6.2, FLOORS[fi] + 2.3, -2.5]), dir: [0.12, 0.1, 1] });
  // 方式二：群控柜在后墙上，柜门朝南：从南边略偏东平视（总管都在 2.9 m 高，镜头放在柜子高度从总管下面看过去）
  VIEW.g5spot = () => ({ box: bx([CAB_AT[0] - 0.75, 0.6, -3.0], [CAB_AT[0] + 0.75, 2.5, -2.6]), dir: [0.18, 0.02, 1], pad: 1.3 });
  VIEW.g5box = () => ({ box: union(gBox(0.4), bx([CAB_AT[0] - 0.9, 0.8, -3.0], [CAB_AT[0] + 0.9, 2.6, -2.6])), dir: [0.18, 0.05, 1] });
  VIEW.g5in = () => ({ box: union(ptBox(toW(GI, [[-0.16, 0.47, 0.05]])[0], 0.3)), dir: [0.12, 0.04, 1], pad: 1.0 });
  VIEW.g5 = () => ({ box: union(bx([CAB_AT[0] - CW5 / 2, CAB_AT[1], -3.0], [CAB_AT[0] + CW5 / 2, CAB_AT[1] + CH5 + 0.05, -2.72]), ptBox(toW(gcab.g, [[0.78, 0.55, 0.2]])[0], 0.12)), dir: [0.12, 0.04, 1], pad: 1.0 });
  VIEW.g5ant = () => ({ box: union(gBox(0.35), ptBox(gAnt[0].tip.position.toArray(), 0.12)), dir: [0.18, -0.02, 1], pad: 1.1 }); // 平着略往上看：从上往下看时总管正好横在柜顶天线前面
  VIEW.a5n485 = () => ({ box: union(gBox(0.3), cabBox(W01[0].cc, 0.3), cabBox(W01[1].cc, 0.3), bx([-14.8, 3.1, -2.95], [-5.4, 3.4, -0.5])), dir: S_DIR });
  VIEW.a5nVfd = () => ({ box: union(gBox(0.3), cabBox(DUTY4, 0.2), bx([-19.9, 3.4, -2.95], [-5.4, 3.7, 1.2])), dir: S_DIR });
  VIEW.a5nWires = () => ({ box: union(gBox(0.3), ...senKeys.map((k) => ptBox(HDR[k].exit, 0.4)), bx([-8.3, 3.2, -2.95], [-5.0, 3.5, 3.0])), dir: S_DIR });
  // ③
  VIEW.a5wide = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.3), pumpsBox(), hdrBox(), cabBox(DUTY4, 0.2), ...(isNew() ? [gBox(0.4)] : []), roomsBox(), ptBox(CLOUD5, 0.9), ptBox(ROOM_WIDE, 0.3), ptBox(PUMP_WIDE, 0.3)), dir: S_DIR });
  VIEW.a5fx1 = () => ({ box: union(cabBox(c1, 0.6), pumpsBox(), ptBox(hzAt, 0.3), ptBox(dtAt, 0.35)), dir: LOW });
  VIEW.a5fxq = () => ({ box: union(d4([0.19, 0.7, -0.22], 0.2), d4([0.25, 0.86, 0.1], 0.05)), dir: [1, 0.12, 0.1], pad: 1.1 }); // 4# 柜下排导轨：FQ24、FQ11 + 头上的牌
  VIEW.a5fxqn = () => ({ box: union(ptBox(toW(GI, [[-0.25, YC2 + 0.05, 0.05]])[0], 0.24), ptBox(toW(GI, [[-0.25, 0.5, 0.1]])[0], 0.05)), dir: [0.12, 0.06, 1], pad: 1.1 }); // 群控柜下排导轨：FQ11、FQ24
  VIEW.a5fxchl = () => ({ box: union(cabBox(c1, 0.36), ptBox(V(c1, CMD_AT), 0.1)), dir: [1, 0.2, -0.42], pad: 1.04 }); // 1# 主机控制柜（开门）：W01P、485 线、主控板、门上屏幕
  VIEW.a5fxeff = () => ({ box: union(cabBox(c1, 0.3), ptBox(V(c1, SHELL_UP), 0.3)), dir: [1, 0.2, -0.42], pad: 1.04 });
  VIEW.a5fxgw = () => ({ box: union(gBox(0.15), cabBox(c1, 0.3), ptBox(V(c1, SHELL_UP), 0.2)), dir: [0.3, 0.12, 1], pad: 1.04 }); // 挡在前面的总管、立管在 tick 里收起（OCC 的 gw） // 方式二：群控柜里的 W01P 和 1# 主机控制柜一屏（485 线沿顶板走过去）
  VIEW.a5vfdFx = () => ({ box: union(d4([-0.2, 1.51, 0], 0.27), d4([0.2, 1.51, 0], 0.27), d4([0, 1.29, 0.12], 0.1), d4([0, 1.84, 0.15], 0.1)), dir: [1, 0.12, -0.15], pad: 1.08 }); // 两台变频器正面（屏幕、485 口、顶上的牌）
  VIEW.a5fxpump = () => ({ box: union(pumpsBox(), ptBox(hzAt, 0.3), ptBox(dtAt, 0.35)), dir: LOW });
  VIEW.a5fxhome = () => ({ box: union(cabBox(c1, 0.3), ptBox(V(c1, CMD_AT), 0.2), pumpsBox(), ptBox(hzAt, 0.3), ptBox(dtAt, 0.35), ptBox(totAt, 0.4)), dir: LOW }); // ③ 全显示：1# 主机（指令牌）、冷冻泵、温差、总功率
  // ④
  VIEW.a5inst0 = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.3), cabBox(W01[1].cc, 0.3), ...(isNew() ? [bx([CAB_AT[0] - 0.6, 0.8, -3.0], [CAB_AT[0] + 0.6, 2.6, -2.6])] : []), cabBox(DUTY4, 0.2), hdrBox(), roomsBox()), dir: S_DIR, pad: 1.06 });
  VIEW.a5up4o = () => ({ box: union(cabBox(DUTY4, 0.3), chlBox(0), roomsBox(), ptBox(CLOUD5, 0.9)), dir: S_DIR });
  VIEW.a5up4n = () => ({ box: union(gBox(0.4), chlBox(0), chlBox(1), roomsBox(), ptBox(CLOUD5, 0.9)), dir: S_DIR });
  // ⑥
  VIEW.a5row6 = () => { const a = row.view(); return { box: union(a.box, prow.box(), ...(isNew() ? [gBox(0.5), ptBox(toW(gcab.g, [[3.4, -0.6, 0.55]])[0], 0.3)] : [])), dir: [0.25, 0.55, 1] }; };
  VIEW.a5chl6 = () => ({ box: union(row.view().box, ...(isNew() ? [gBox(0.5)] : [])), dir: [0.3, 0.55, 1] });
  VIEW.a5pump6 = () => ({ box: union(prow.box(), ...(isNew() ? [gBox(0.5)] : [])), dir: [0.2, 0.55, 1] });
  VIEW.a5fq6 = () => VIEW.a5pump6();
  const ROOMS_CLOUD = [-13.5, FLOORS[3] + 3.5, -1.0];
  VIEW.a5rooms6 = () => ({ box: union(rooms.box(), ptBox(ROOMS_CLOUD, 0.7)), dir: [0.15, 0.2, 1] });

  // =====================================================================================================
  // 方案
  // =====================================================================================================
  const W01P_KEYS = ['rail1', 'w1', 'w1w', 'ant1', 'rail2', 'w2', 'w2w', 'ant2'];
  const ROOM_KEYS = ['r1', 'r1p', 'r2', 'r2p'];
  const siteStep = (n, st) => ({ ...st, text: `第 ${n} 处｜${st.text}` }); // 全角竖线：plan-library.js 安装进度卡的正则只认全角
  const roomStep = (n, fi) => ({ text: `第 ${n} 处｜${fi + 1}F 客房后墙 1.5 m 装一台 4G 温湿度；下面 220V 插座插上电源适配器（转 24V），线顺墙接到温湿度出线口`, show: fi === 2 ? ['r1', 'r1p'] : ['r2', 'r2p'], cam: fi === 2 ? 'b2rm3' : 'b2rm4', at: `${fi + 1}F 客房`, doors: [], phase: `${fi + 1}F 客房装 4G 温湿度` });
  const senStep = (n) => siteStep(n, { text: '冷冻水供水、回水总管各装一支温度传感器（进回水温度 + 变送器，一个水系统一套）', show: ['tCS', 'tEV'], cam: 'a5hdr', at: 'B1 机房', doors: [], phase: '总管装温度传感器' });
  const OV_STEP = (way) => ({ text: way === 'new' ? '这一条要装 4 处：后墙挂一台机房群控柜（FQ11、FQ24、W01P 都在里面），总管装温度传感器，两间客房装温度计；一步步看' : '这一条要装 6 处：两台主机柜里加 W01P，4# 柜加 FQ11 + FQ24，总管装温度传感器，两间客房装温度计；一步步看',
    show: ['a5ov'], cam: 'a5inst0', doors: [], phase: way === 'new' ? '先看全楼：要装 4 处' : '先看全楼：要装 6 处' });
  const tour1 = [{ label: '机房', cam: 'a5all', hold: 3.4 }, { label: '客房', cam: 'rooms', hold: 3.2 }, { label: '水泵', cam: 'a5pumps', hold: 3.2 }];
  const F5 = FX_TABLE[5];
  plan = {
    v2: true,
    std: true, // 打开 lib-a.js 里照小投资第 1～4 条做的那几样：牌子写位置、② 产品忽闪、④ 卡装 + 线一根根接、说明不被进度卡挡（11-18 晚加的开关）
    ovKey: 'a5ov', // ④ 总览那一步的步骤键（lib-a.js 的 ovNow 认它：安装位浅蓝一亮一暗、主机控制柜里的空位透过柜门看得见）
    ovCabBlink: false, // ④ 总览不闪原有柜子（看安装位的浅蓝占位）
    blinkMore: () => ADDED, // ② 跟着一起闪（lib-a.js 的 blinkList）
    wide: 'a5wide', // ③ 演示的全局段
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: '整个机房',
    fxFlow: 0.8,
    cloudAt: CLOUD5,
    roles: {
      FQ11: '群控主控器：汇总主机、水泵、房间的数据，统一算出水温度和水泵频率。方式一装进配电室 4# 柜，方式二装进新加的机房群控柜（组网方式待核）',
      W01P: '接主机控制板 485 口，读运行数据、改出水温度；自带 4G 上云。方式一装进主机原有控制柜的下部，方式二装进机房群控柜（485 线从主机拉过来）',
      '30W开关电源': '导轨电源，220V 转 24V，给 W01P 供电；每台主机一个：方式一装在主机控制柜下部 W01P 旁边，方式二在机房群控柜里每台 W01P 左边',
      '4G温湿度': '装在典型房间，测实际温湿度，4G 直接上云（插 220V 插座，适配器转 24V）',
      FQ24: '顶上「下行」485 口手拉手接冷冻泵 1#、2# 的变频器调水泵频率，「上行」接 FQ11（组网待核）。方式一装进 4# 柜，方式二装进机房群控柜',
      '温度传感器': '冷冻水供水、回水总管各一支，测温差（进回水温度 + 变送器）；485 线拉回装 FQ24 的柜子（接法待核）',
    },
    gap: '原文这一条没有 FQ31、WTEE。FQ11 和 W01P、FQ24 怎么组网，FQ11 怎么上云，温度传感器接哪件，手册都没写，待核：画面里 FQ24「上行」接 FQ11、温度传感器接 FQ24，W01P、4G 温湿度照旧 4G 上云，FQ11 经网络连飞奕云平台。',
    stages: {
      1: { say: '主机出水常年 7 ℃、水泵一直 50 Hz 满转，客房够凉也没人知道：主机、水泵各管各的，整个机房没有统一调度。', keys: ['out7', 'a5rooms', 'a5alone'], doors: [], cam: 'a5all', quiet: true, tour: tour1 },
      2: { say: '', keys: [], doors: ['c1', 'duty4'], cam: 'a5in1', quiet: true }, // quiet：看 4# 柜、客房那两站「离心式冷水机组 1#」牌在画面外（11-18 晚 0118-audit），这一块收起主机、柜子的名字牌
      3: { say: '', keys: [], doors: [], cam: 'a5rec1', quiet: true },
      4: { say: '跟着「下一步」一步步装。', quiet: true, cloudScale: 3.2, cloudAt: CLOUD5 },
      5: { say: F5.why[0], keys: ['cloud'], hide: ['rule', 'rec', 'rrule', 'rrec', 'o5rule', 'o5rec', 'g5rule', 'g5rec', 'a5srule', 'o5spot'], doors: [], cam: 'a5fxhome', fx: true, quiet: true, hideUplink: true, cloudScale: 2.0, cloudAt: CLOUD5 },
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
            keys: [...W01P_KEYS, 'rule', 'rec', 'o5', 'o5p', 'o5w', 'o5tw', 'o5up', 'tCS', 'tEV', ...ROOM_KEYS, 'rrule', 'rrec', 'o5rule', 'o5rec', 'a5srule'], doors: ['c1', 'c2', 'duty4'], cam: 'a5rec1',
            tour: [{ label: 'W01P · 主机控制柜', cam: 'a5rec1', hold: 3.4 }, { label: 'FQ11 + FQ24 · 4# 柜', cam: 'a5oRec', hold: 3.6 }, { label: '4G 温湿度 · 3F 客房', cam: 'a5rm3', hold: 3 }, { label: '温度传感器 · 总管', cam: 'a5hdr3' }] },
          5: { doors: [] },
          6: { say: '点 − / + 改台数：主机一排（柜里各一个 W01P）、水泵一排（每 2 台泵一个原有变频柜，FQ24 装在柜里；第 1 个就是 4# 柜，另有 FQ11）、水系统、客房跟着加减，清单跟着变。FQ11 按项目点位数配，每 800 个点一个。',
            hide: ['o5', 'o5p', 'o5w', 'o5tw', 'o5up', 'tCS', 'tEV', 'rule', 'rec', 'rrule', 'rrec', 'o5rule', 'o5rec', 'a5srule'] },
        },
        steps: [
          OV_STEP('old'),
          siteStep(1, { text: '打开 1# 主机控制柜，下部空位卡导轨、挂上 W01P 和 30W开关电源，再接线：原有端子排 220V → 电源 → 24V → W01P', show: ['rail1', 'w1'], cam: 'in1lo', at: 'B1 机房', doors: ['c1'], phase: '卡装 W01P + 30W开关电源，接电' }),
          siteStep(1, { text: '接 485 线（绿）：W01P 底下 485 端子沿线槽接到主控板 485 口，读主机运行数据、改出水温度', show: ['w1w'], cam: 'in1w', at: 'B1 机房', doors: ['c1'], hand: true, phase: '接 485 线' }),
          siteStep(1, { text: '柜顶装 4G 吸盘天线，天线线沿柜壁引到 W01P；通电后 W01P 指示灯亮', show: ['ant1'], cam: 'ant1v', at: 'B1 机房', doors: ['c1'], phase: '装 4G 天线，通电' }),
          siteStep(2, { text: '2# 主机同样在控制柜下部装一套：导轨、W01P + 30W开关电源、485 线、4G 天线', show: ['rail2', 'w2', 'w2w', 'ant2'], cam: 'in2lo', at: 'B1 机房', doors: ['c1', 'c2'], phase: '2# 主机同样一套' }),
          siteStep(3, { text: '打开配电室 4# 柜，下排导轨空位卡上 75W开关电源、FQ24（冷冻泵 1#、2# 共用）、FQ11，再接线：柜里原有 220V → 电源 → 24V → FQ24、FQ11', show: ['o5', 'o5p'], cam: 'a5oPow', at: 'B1 配电室', doors: ['duty4'], phase: '卡装电源、FQ24、FQ11，接电' }),
          siteStep(3, { text: '接 485：FQ24 顶上「下行」Y X 沿柜里右边上去，手拉手接 1#、2# 变频器；「上行」接 FQ11（组网方式待核）', show: ['o5w'], cam: 'a5oVfd', at: 'B1 配电室', doors: ['duty4'], hand: true, phase: '接 485 线' }),
          senStep(4),
          siteStep(4, { text: '两支温度传感器的 485 线沿顶板拉回配电室 4# 柜，从柜顶进线，沿柜里右边下来接 FQ24（接法待核）', show: ['o5tw'], cam: 'a5oWires', at: 'B1 配电室', doors: ['duty4'], phase: '传感器线拉进 4# 柜' }),
          roomStep(5, 2),
          roomStep(6, 3),
          { text: '6 处都装好：W01P、4G 温湿度经 4G 连到楼外的飞奕云平台，FQ11 从 4# 柜经网络连云（怎么接网待核）', show: ['cloud', 'o5up'], cam: 'a5up4o', at: '楼外 · 飞奕云平台', pt: CLOUD5, doors: [], phase: '通电上云' },
        ],
        fx: fx5Way('old', '主机、水泵、房间的数据汇到 4# 柜里的 FQ11 → 房间够凉、温差偏小 → 出水从 7 调到 9 ℃，同一个柜里的 FQ24 把冷冻泵从 50 降到 40 Hz → 机房总功率约降 20%（数字是示意）'),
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
          5: { doors: ['g5'] },
          6: { say: '点 − / + 改台数：主机一排、水泵一排、水系统、客房跟着加减，机房群控柜里的 W01P + 30W开关电源、FQ24 跟着变（75W开关电源一直 1 个），清单跟着变。FQ11 按项目点位数配，每 800 个点一个。',
            hide: ['n5w485', 'n5vfd', 'n5tw', 'tCS', 'tEV', 'rrule', 'rrec', 'g5rule', 'g5rec', 'a5srule'], doors: ['g5'] },
        },
        steps: [
          OV_STEP('new'),
          siteStep(1, { text: 'B1 后墙东段的预留位挂一台新的机房群控柜（门上贴飞奕标），先挂空柜子', show: ['g5cab'], cam: 'g5box', at: 'B1 机房', doors: [], phase: '挂机房群控柜' }),
          siteStep(1, { text: '柜里卡装：上排导轨 75W开关电源、30W开关电源 + W01P × 2 套（每台主机一套），下排导轨 FQ11、FQ24（冷冻泵 1#、2# 共用）', show: ['g5in'], cam: 'g5in', at: 'B1 机房', doors: ['g5'], phase: '柜里卡装产品' }),
          siteStep(1, { text: '接电：220V 取自机房配电（示意）进柜顶，接 75W开关电源，出 24V 给 FQ11、FQ24 的 DC24V；两个 30W开关电源各给一台 W01P', show: ['n5pw'], cam: 'g5in', at: 'B1 机房', doors: ['g5'], phase: '接电 220V → 24V' }),
          siteStep(1, { text: '1#、2# 主机控制柜里主控板的 485 线沿顶板拉到群控柜，接两台 W01P（主机控制柜里不装东西）', show: ['n5w485'], cam: 'a5n485', at: 'B1 机房', doors: ['g5', 'c1', 'c2'], hand: true, phase: '主机 485 线拉到群控柜' }),
          siteStep(1, { text: 'FQ24 顶上「下行」的 485 线从群控柜沿后墙顶上拉到配电室 4# 柜，进柜手拉手接 1#、2# 变频器', show: ['n5vfd'], cam: 'a5nVfd', at: 'B1 机房', doors: ['g5', 'duty4'], phase: 'FQ24 的 485 线拉到 4# 柜' }),
          senStep(2),
          siteStep(2, { text: '两支温度传感器的 485 线沿顶板拉回群控柜，接 FQ24（接法待核）', show: ['n5tw'], cam: 'a5nWires', at: 'B1 机房', doors: ['g5'], phase: '传感器线拉回群控柜' }),
          roomStep(3, 2),
          roomStep(4, 3),
          siteStep(1, { text: '群控柜顶装两根 4G 吸盘天线，天线线引进柜里接两台 W01P', show: ['n5ant'], cam: 'g5ant', at: 'B1 机房', doors: [], phase: '装 4G 天线' }),
          { text: '4 处都装好：W01P、4G 温湿度经 4G 连到楼外的飞奕云平台，FQ11 经网络连云（怎么接网待核）', show: ['cloud', 'g5up'], cam: 'a5up4n', at: '楼外 · 飞奕云平台', pt: CLOUD5, doors: [], phase: '通电上云' },
        ],
        fx: fx5Way('new', '主机、水泵、房间的数据汇到机房群控柜里的 FQ11 → 房间够凉、温差偏小 → 群控柜里的 W01P 把出水从 7 调到 9 ℃，FQ24 经 485 把冷冻泵从 50 降到 40 Hz → 机房总功率约降 20%（数字是示意）'),
      },
    ],
    fx: fx5({ text: '', screen: { out: '9.0 ℃', load: '50 %', hi: true } }), // ③ 分步演示（a5-fx.js）；screen：放完的主机屏幕（lib-a.js 画），演示中一格一格的在下面 tick 里画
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

  // ③ 自查：步骤表里的镜头名都在 VIEW 里（@wide 由 plan-library.js 换成全局镜头）
  try {
    for (const w of plan.ways) w.fx.steps.forEach((s, i) => {
      for (const c of [s.cam, ...(s.cams ?? []).map((x) => x[1])]) if (c && c !== '@wide' && !VIEW[c]) console.warn(`第 5 条 ③［FX5-CAM］：${w.name}第 ${i + 1} 步镜头 ${c} 在 VIEW 里没有。改 plans/a5.js 的 VIEW，刷新 5202 再看`);
    });
    for (const w of plan.ways) w.steps.forEach((s, i) => { if (s.cam && !VIEW[s.cam] && !ctx.CAM?.[s.cam]) console.warn(`第 5 条 ④［FX5-CAM］：${w.name}第 ${i + 1} 步镜头 ${s.cam} 没有（可能是借用的条没建）`); });
  } catch (err) { console.warn('第 5 条 ③ 自查本身出错，跳过', err); }

  // =====================================================================================================
  // 镜头和柜子之间的管子：看群控柜、4# 柜时先收起（总管、主机接管都从柜子前面经过），离开这几个镜头就放回来
  // =====================================================================================================
  const OCC = {
    g5: [gcab.g, [[0, 0.5, 0.14], [-0.38, 0.1, 0.14], [0.38, 0.1, 0.14], [-0.38, 0.95, 0.14], [0.38, 0.95, 0.14]]],
    d4: [DUTY4.g, [-0.4, -0.2, 0, 0.2, 0.4].flatMap((x) => [0.55, 0.85, 1.2, 1.55, 1.9].map((y) => [x, y, 0.1]))],
    c1: [c1.g, [[0, 0.22, 0], [-0.15, 0.35, 0], [0.15, 0.35, 0], [-0.15, 0.08, 0], [0.15, 0.08, 0]]],
  };
  OCC.g5[1].push([0, CH5 + 0.12, 0.05], [-0.15, CH5 + 0.18, -0.03], [-0.05, CH5 + 0.18, -0.03]); // 柜顶天线（④ 装天线那一步）
  OCC.gw = [...OCC.g5, ...OCC.c1, world, CHX[0].full.filter((_, i, a) => i % 2 === 0 || i === a.length - 1)]; // 方式二 ③ 第 5、6 步：群控柜和 1# 主机控制柜一屏，两头和中间顶板那段 485 线前面的管子都收（world 坐标就是世界坐标）
  const OCC_CAMS = { g5: ['g5', 'g5spot', 'g5box', 'g5in', 'a5fxqn', 'g5ant'], d4: ['a5oSpot', 'a5oIn', 'a5oPow', 'a5oVfd', 'a5oRec', 'a5vfd', 'a5vfdFx', 'a5fxq'], c1: ['a5rec1', 'a5fxchl', 'a5fxeff'], gw: ['a5fxgw'] };
  const ray = new THREE.Raycaster(), hidOcc = new Set();
  let occT = 0;
  const restoreOcc = () => { for (const o of hidOcc) o.visible = true; hidOcc.clear(); };
  function hideOccluders(...pairs) { // [柜子, 柜子坐标里的几个点] 一对或几对：镜头到这些点之间的管子收起
    restoreOcc();
    const cam = X.camera.position;
    for (let j = 0; j < pairs.length; j += 2) {
    const root = pairs[j], local = pairs[j + 1];
    root.updateMatrixWorld(true);
    for (const p of local.map((q) => root.localToWorld(new V3(...q)))) {
      const d = p.clone().sub(cam), far = d.length() - 0.05;
      ray.set(cam, d.normalize());
      ray.far = far;
      ray.camera = X.camera;
      for (const h of ray.intersectObject(world, true)) {
        const o = h.object;
        if (!o.isMesh || !o.visible || !o.geometry?.attributes?.along) continue; // 只收管子
        let mine = false;
        if (root !== world) for (let x = o; x; x = x.parent) if (x === root) mine = true; // 按世界坐标给的点（root 是 world）：所有管子都在 world 下，不算「柜子自己的」
        if (!mine) (o.visible = false), hidOcc.add(o);
      }
    }
    }
  }

  // 巡看时每一站只出这一站的牌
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
  let mains = null, mainsHid = false;
  const findMains = () => (window.__scene?.PIPES ?? []).filter((e) => (e.color === SUP || e.color === RET) && e.r > 0.1 && e.points.some((p) => p.x < -15) && e.points.some((p) => p.x > -9)).map((e) => e.mesh);
  const wires485 = (W01[0].ctl.kit?.items ?? []).filter((it) => it.phase === 'w485').map((it) => it.mesh?.material).filter(Boolean);

  // =====================================================================================================
  // 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉）
  // =====================================================================================================
  // ② 看 3F 客房那一站：4F 那块「4G 温湿度 × 1」配套牌在画面外（11-18 晚 0118-audit），这一站收起（a2-rooms.js 的牌，每帧按步骤键开，这里同一帧再关）。
  //   试过两间一起框：3F 的配套牌和说明牌叠在一起，不如只看 3F
  let rule4F = null;
  const hide4F = (want) => {
    rule4F ??= (() => { const a = []; world.traverse((o) => o.isCSS2DObject && /^4F 客房 · 4G (低功耗)?温湿度 × 1/.test(o.element.textContent ?? '') && a.push(o)); return a; })();
    if (want) for (const o of rule4F) o.userData.hidden = true;
  };
  let T = 0, shownN = -1, drawn = null, ovWay = null;
  function tick(dt, mode) {
    T += dt;
    guide.tick(dt);
    const on = LIB.open && mode === M, fx = on && fxNow(), t = fx ? ft() : 0, playing = on && playing5(), old = on && isOld(), nw = on && isNew(), st = LIB.stage, row6 = on && st === 6;
    if (on) tourTags();
    hide4F(on && LIB.stage === 3 && camNow() === 'a5rm3');
    // ---------- ③ 读数（全显示时 t ≥ dur，都是放完的值）----------
    const kSet = fx ? Math.round(4 * span(t, ...TL.set)) : 0, out = 7 + kSet * 0.5; // 出水设定一格（0.5 ℃）一格变：7 → 9
    const kLoad = fx ? span(t, ...TL.roll) : 0, load = Math.round(60 - 10 * kLoad);
    const kHz = fx ? span(t, ...TL.hz) : 0, kP = fx ? span(t, ...TL.pump) : 0, kD = fx ? span(t, ...TL.dt) : 0;
    const hzP = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD;
    plan.fxFlow = 1 - 0.2 * kP;
    if (on) {
      html(pumpTag, pumpText(fx ? hzP : 50, fx));
      pumpTag.element.classList.toggle('tag-warn', !fx || hzP >= 49);
      pumpTag.element.classList.toggle('tag-cmd', fx && hzP < 49);
      html(dtTag, dtFx(dT));
      dtTag.element.classList.toggle('tag-warn', dT < 3);
      const moving = fx && inSpan(LIB, M, TL.dt);
      dtTag.element.classList.toggle('tag-a3moving', moving);
      for (const [k, f] of SEN_LIVE) { // 总管两支温度传感器的名字牌：③ 里换成实时读数（main.js 画的牌，别的条也用，出了 ③ 换回原来的名字）
        const el = HDR[k]?.g?.userData?.tag?.element;
        if (!el) continue;
        if (fx) { const h = f(dT, moving); el.dataset.a3orig ??= el.innerHTML; if (el.dataset.a3h !== h) (el.innerHTML = h), (el.dataset.a3h = h); el.classList.toggle('tag-a3moving', moving && k === 'EV'); }
        else if (el.dataset.a3h) (el.innerHTML = el.dataset.a3orig), delete el.dataset.a3h, el.classList.remove('tag-a3moving');
      }
      const cmd = old ? cmdOld : cmdNew, cb = cmd.element.querySelector('b');
      const ct = !playing || kSet >= 4 ? '7 → 9 ℃' : t < TL.set[0] ? '7 ℃' : `7 → ${+out.toFixed(1)} ℃`;
      if (cb && cb.innerHTML !== ct) cb.innerHTML = ct;
      html(effTag, `B1 机房 · 1# 主机｜出水 <b>9 ℃</b> · 负荷 ${kLoad > 0 ? old_('60 %') : ''}<b>${load} %</b>`);
      effTag.element.classList.toggle('tag-cmd', kLoad > 0);
      ensureVfdLcd();
      const setOn = fx && t >= TL.vset[0] && t < TL.vset[1];
      const hzV = fx ? (50 - 10 * kHz) : 50;
      for (const l of vfdLcd ?? []) l(setOn ? (Math.floor((t - TL.vset[0]) / 0.15) % 2 ? '' : '40.00') : hzV.toFixed(2), 'Hz');
      html(vfdTag, vfdText(Math.round(hzV), fx && t >= TL.vset[0] ? 40 : 50));
      vfdTag.element.classList.toggle('tag-cmd', fx && t >= TL.vset[0]);
      // 主机屏幕：第 5 步起冷冻出水跟着变、第 6 步负荷滚动（演示前、放完由 lib-a.js 按 fx.screen 画，这里不碰）
      const key = playing && t >= TL.set[0] ? `${out.toFixed(1)}|${load}` : null;
      const W = W01[0];
      if (key && key !== drawn) {
        const [o, l] = key.split('|');
        try { if (redrawScreen(W.C.screen, SCREEN(W.n, W.C.on, { out: `${o} ℃`, load: `${l} %`, hi: kSet > 0 }))) drawn = key; } catch (err) { console.warn('第 5 条 ③：主机屏幕没画上，跳过', err); drawn = key; }
      }
      if (!key && drawn) W.screenState = null; // 刚停下：让 lib-a.js 下一帧按它自己的规则重画
      if (!key) drawn = null;
      if (playing && old && t > TL.hand[0] - 0.1 && t < TL.hand[1] + 0.2) for (const m of wires485) m.emissiveIntensity = 1.2 + 0.6 * Math.sin(T * 14); // 485 线加亮
    }
    // ---------- ③ 光点、飞线 ----------
    const inW = (w) => playing && t > w[0] && t < w[1];
    roomUp.forEach((l) => l(dt, inW(TL.up) ? 1 : 0, X.camera));
    cdnO(dt, old && inW(TL.cdn) ? 1 : 0, X.camera);
    cdnN(dt, nw && inW(TL.cdn) ? 1 : 0, X.camera);
    dnO(dt, old && inW(TL.dn) ? 1 : 0, X.camera);
    dnN(dt, nw && inW(TL.dn) ? 1 : 0, X.camera);
    const hk = inW(TL.hand) ? span(t, ...TL.hand) : null; // 0 → 1：W01P → 主控板（单程）
    handO(old && hk !== null ? 1 - hk : null);
    handN(nw && hk !== null ? hk : null);
    // ---------- 上云（④ 最后一步、⑥）：方式一 FQ11 从 4# 柜顶经网络；方式二群控柜两根天线（W01P，4G）+ FQ11 经网络 ----------
    const upAllowed = on && has('cloud') && st !== 5 && (row6 || !LIB.plan?.stages?.[st]?.hideUplink);
    for (const a of gAnt) { const u = nw && upAllowed && has('n5ant') ? 1 : 0; a.wv(dt, u, X.camera), a.up(dt, u, X.camera); }
    // 485 光点：方式一 W01P → 主控板（共用件 W01[i].hand，共用部分每帧先清掉）；方式二 群控柜 W01P → 沿顶板 → 主机主控板（④ 拉线那一步来回跑）
    const k1 = (T % 1.6) / 0.8, u1 = k1 <= 1 ? k1 : 2 - k1, wv = (T % 2.4) / 2.4;
    if (old && stepIs('w1w')) W01[0].hand(u1), W01[1].hand(u1);
    for (const c of CHX) c.dot.forEach((f, i) => f(nw && stepIs('n5w485') ? wv - i * 0.5 : null));
    // 温度读数 → 装 FQ24 的柜子：③ 第 3 步全局单程；④ 拉线那一步来回跑
    const sw = (T % 2.6) / 2.2;
    const sen3 = inW(TL.sen) ? (t - TL.sen[0]) / (TL.sen[1] - TL.sen[0]) : null;
    const sen = (f, i, step) => f(sen3 !== null ? sen3 * 1.3 - i * 0.15 : stepIs(step) && sw <= 1 ? sw - i * 0.15 : null);
    senO.forEach((ds) => ds.forEach((f, i) => (old ? sen(f, i, 'o5tw') : f(null))));
    senN.forEach((ds) => ds.forEach((f, i) => (nw ? sen(f, i, 'n5tw') : f(null))));
    // FQ24 → FQ11：③ 第 3 步局部单程；④ 接线那一步来回跑；③ 第 7 步局部 FQ11 → FQ24（反着走）
    let n1 = inW(TL.net) ? span(t, ...TL.net) : null;
    if (n1 === null && inW(TL.vfd)) n1 = 1 - span(t, ...TL.vfd);
    if (on && st === 4 && (stepIs('o5w') || stepIs('g5in'))) n1 = (T % 2.0) / 2.0;
    netO(old ? n1 : null);
    netN(nw ? n1 : null);
    // FQ24 → 变频器：方式一柜里短线（③ 第 7 步局部单程）；方式二群控柜 → 后墙 → 4# 柜（③ 第 7 步全局单程，局部最后一段再跑一趟）
    const kv = inW(TL.vfd) ? span(t, ...TL.vfd) : null, kw = inW(TL.vwide) ? span(t, ...TL.vwide) : null;
    o485.forEach((f, i) => f(old ? (kv !== null ? kv * 1.24 - i * 0.12 : stepIs('o5w') && i === 0 ? u1 : null) : null));
    v485.forEach((f, i) => f(nw ? (kw !== null ? kw * 1.24 - i * 0.12 : kv !== null ? 0.88 + 0.12 * kv - i * 0.04 : stepIs('n5vfd') ? wv - i * 0.33 : null) : null));
    if (on !== vfdHid) (vfdLabels().forEach((l) => (l.userData.hidden = on)), (vfdHid = on));
    // 4# 柜里的牌子：柜门没开时收起（牌子总在最上层，会透过柜门露出来）；FQ11 自己的名字牌一直收起（名字写在 FQ24 那块里）
    if (on) { const lb = oFq11.userData.label; if (lb) lb.userData.hidden = true; }
    if (on && (DUTY4.t ?? 1) < 0.85) for (const tg of [oFq24.userData.label, senOld, calcOld]) if (tg) tg.userData.hidden = true;
    if (on && (gcab.t ?? 1) < 0.85) for (const tg of [senNew, calcNew, gW[0].userData.label, gF11.userData.label]) if (tg) tg.userData.hidden = true;
    // ④ 总览：编号牌按装法写；安装位透过柜门、管子看得见（4# 柜里的空位）
    if (on && LIB.way !== ovWay) { ovWay = LIB.way; document.querySelectorAll('[data-ov-sen], [data-ov-room]').forEach((el) => ovTxt(el, LIB.way)); }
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
