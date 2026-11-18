// 方案库 · 水冷机组 · 小投资 · 序号 4「主机 + 已有变频器 + 室内温度计」（原文 10%*80%：W01P 每台主机一个；4G温湿度 每个典型房间装一个；FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套）。A 楼 B1，方案号 7。原文第 25-34 行。
// 2026-11-10 用户：第 4 条按 04 号水泵控制方案 5「控制系统并存」做；每条都演示两种装法（plan.ways，plan-library.js 切换，当前装法 LIB.way）；两种装法都不要切换继电器。
// 2026-11-15 用户：「这个场景下要调整的也很多，结合之前的场景文件，和已有的水机小投资的四个小场景的设定，完善一下」，照第 1～3 条 11-13 细化后的设定重做（01-1 窗口）。用户定的三件事：
//   ① 并存故事保留，「只换柜子和接线」：原有集控箱（DDC）、WTEE 三通、「飞奕接管、原有集控做备用」都留着；
//   ② 方式二「新加飞奕箱」照第 1、3 条分开挂：每台主机控制柜旁边一个飞奕标准箱（30W开关电源 + W01P，a1-box.js），配电室 4# 柜旁边一个飞奕箱（空气开关 + 75W开关电源 + FQ24，lib-a.js 的 pbox）；
//   ③ 产品不调整：「就严格按照场景的来做，列的是什么就怎么做」——不加 FQ31；FQ24 怎么上云原文没写（gap 里记着）。
//   2026-11-17 用户给了 FQ24 接线图：温度传感器选 485 输出款，两支温度传感器和两台变频器一起手拉手挂在 FQ24 顶上「下行」Y X 上（不加 FQ31），接法定了，不再标「待核」。
// 柜子：配电室 4# 柜是照现场照片的挂墙变频器柜（main.js 的 DUTY4.lay，和第 3 条同一台）；西墙从北到南一排：4# 柜 → 飞奕箱的位置（方式二才挂）→ 原有集控箱。
// 方式一 old「原有柜子里加装」：
//   主机控制柜（客户原有）：W01P + 30W开关电源照 lib-a.js 的画法（步骤键 rail n / w n / ant n）；另加 WTEE 三通转换器（原文没写，待核，不进清单）。
//     2026-11-16 用户：原有柜子里的飞奕产品都装在柜子下部——W01P、30W开关电源、WTEE 都卡在柜子下部 I/O 板右边加的那段导轨上（从左到右 WTEE、W01P、30W），
//     三根 485 线都从下面接 WTEE 底下的端子，互不交叉：主控板 485 口 → 竖线槽 → 中间线槽 → 下部竖线槽 → WTEE（绿）；
//       原来去原有集控箱的那根 485 线 → 顶上线槽 → 竖线槽 → 中间线槽 → 下部竖线槽 → WTEE（深色）；W01P 底下 485 端子 → 往左 → WTEE（绿）。
//   配电室 4# 柜（客户原有）：2026-11-16 改到下面那根导轨左头（X1 端子左边），FQ24、75W开关电源从左到右紧挨着（同一天用户：同一个柜子里的飞奕产品要挨在一起；
//     和第 3 条同一个角，第 3 条多一个 FQ31、电源只好放到正上方）；220V 取柜里原有的 X0 端子（沿左边竖线槽下到柜底线槽），不另加空气开关；
//     电源照模型的端子（220V 底下进、24V 顶上出）；485 从 FQ24 顶上「下行」Y X → 左边竖线槽往上 → 手拉手两台变频器，两支温度传感器也挂在这根下行 485 上；
//     柜门按钮照 FQ24 接线图（plans/fq24-ctl.js），插板出线进柜底线槽。
//   步骤键：q4spot（② 空位）q4（产品）q4p（接电）q4w（485）q4c（插板出线）q4d（过门、门背面，两种装法共用）q4cs / q4ev（温度传感器的线）。
// 方式二 new「新加飞奕箱」：
//   主机：mountBoxes（a1-box.js，前缀 PRE）。WTEE 装在这台主机的飞奕箱里（原有主机控制柜里不装我们的东西）：主控板来的 485（a1-box.js 画到箱子北侧板）、
//     改拉到箱顶进来的原有集控 485 线、W01P 的 485 线都接它（步骤键 a4wb n；a1-box.js 自己那段「北侧板 → W01P」的箱里 485 不用，键 PRE v n 不出现）。
//   水泵：pbox 里空气开关 + 75W开关电源 + FQ24 + 接线端子 X2（照第 3 条方式二，去掉 FQ31）。步骤键 nspot（② 预留位）pbBox（挂空箱，共用）a4pb（产品）a4ppw（接电）
//     pbw（485，共用的箱外线 + 本条箱里、柜里的线）a4nb（插板 → X2）a4nc（箱外 8 芯控制线）q4d（过门、门背面）tCSw / tEVw（温度传感器的线，共用的箱外线 + 本条箱里那一段）。
// 两种都有：tCS / tEV 两支温度传感器、r1 / r1p / r2 / r2p 客房（第 2 条登记的件，lib-a.js 的 NEEDS 4: [2]）、cloud 上云、knobOn 旋钮打到飞奕。
// 控制权（并存）：4# 柜门每台变频器一个「本地 / 飞奕」旋钮（main.js 画，ctrl-parts.js 的 pumpStation）。①～④ 在「本地」（柜门按钮说了算，原来的样子），
//   ④ 最后一步、⑤ 开头打到「飞奕」：FQ24 接管调频、W01P 改出水温度；原有集控箱的线一根没拆，打回「本地」就回到原来的控制方式（原有集控保留做备用）。
//   主机控制柜门上的屏（a4-parts.js doorScreen，盖在原来那块上）显示现在听谁的。旋钮在「本地」时原有集控还能不能控水泵，原文、接线图都没写，待核（画面里没演）。
// 云平台放在 A 楼外面（照第 2 条的 CLOUD2；11-13 用户：别让客户误以为云是装在楼里的设备）。
// 数字（出水 7 → 9 ℃、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、主机功率 168 → 147 kW、冷冻泵合计 30 → 21 kW）都是教学示意，不是实测。
//   2026-11-16 新表（plan-fx-table.js）这一条是「冷站节能 15%」（能耗基准冷站能耗、占系统能耗 100%），按它算、不按相似定律算：
//   冷站合计（运行的 1# 主机 + 冷冻泵 1#、2#）198 → 168 kW，约省 15%；冷冻泵照第 3 条（同样 50 → 40 Hz，水泵节能 30%）30 → 21 kW，剩下的算在主机上 168 → 147 kW。
//   主机、水泵这两块牌只写 kW 不写百分比，百分比只写在冷站合计上（表里只有冷站这一个数）；11-09 旧表时主机是 151 kW「↓ 约 10%」、水泵不写功率。
// ③ 讲解是表里「节能原理」（11-17 起按原话缩写，两行以内，见 plan-fx-table.js），两句分两站说：第 0～3 站（接管、客房 → 云平台 → 主机）第 1 句，第 4、5 站（变频器、水泵）第 2 句（stages[5].says）。
// ③ 第三版（2026-11-17 晚，照第 2 条 a2-fx.js）：进 ③ 全显示（讲解两句原话都放上），点「▶ 演示原理」放 8 步（全局停 2 秒、一步一跳，原来的「冷站一起少出力」拆进第 5、7 步）。
//   步骤表、时间线 TL（按步名 S4 取）在 plans/a4-fx.js；这里 ③ 的牌子、光点、读数、柜门都按 TL 和这一步的镜头（camNow）走，不按巡看站号。
// ⑥：主机一排 lib-row.js（方式二每台主机旁边一个飞奕箱，a1-box.js），典型房间 a2-rooms.js，水泵和水系统 a4-parts.js 的 pumpRow（每 2 台泵一个原有变频柜 / 飞奕箱）。
// 哪一站 / 哪一步出什么牌子、开哪扇门，按镜头名（camNow）判断：两种装法的步数、巡看站数不一样。
import { mountRow } from '../lib-row.js';
import { mountRooms, sensorPick, useSensor, sensorOf, SENSOR, sensorSpot, sensorBox, roomSteps } from './a2-rooms.js';
import { mountBoxes } from './a1-box.js';
import { wtee, doorScreen, pumpRow, PUMP_MAX, SYS_MAX } from './a4-parts.js';
import { lcd, labelHider } from './a7-parts.js';
import { loc, loc1, B1, PD } from './loc-tag.js'; // 牌子先写在哪（11-17 用户：标签描述增加位置指引）
import { plugDrops, plugCaption, x2Terminals, x2Tail, X2_TOP, doorLabels, doorHarness, cableRun, ductTrace, CT_R, CT_B, BOX_DUCT, boxDucts, box220, fq24Port, fq24Pair, BOX_TOP, viaTop, boxTopTrace, knobFocus } from './fq24-ctl.js';
import { pipe, block, mat } from '../kit/equipment.js';
import { FX_TABLE } from '../plan-fx-table.js';
import { span } from '../fx-steps.js';
import { TL, S4, fx4, fx4Way, inSpan, camAt, FX4_HOME_SAY } from './a4-fx.js';
import { createGuide } from '../fx-guide.js';
import { Parts } from '../parts.js';
import { W01G_AT } from '../chiller-panels.js';

export const META = { mode: 7, name: '水冷机组 · 主机 + 已有变频器 + 室内温度计', products: ['W01P', '30W开关电源', '4G温湿度', 'FQ24', '温度传感器'] }; // 30W开关电源：每台主机一个，给 W01P 供电（11-12 用户定）
const PRE = 'a4fy'; // 主机飞奕箱（a1-box.js）的步骤键 / 柜门名 / 镜头名前缀（VIEW、柜门是各条共用的一张表：第 1 条用 fy、第 2 条用 b2fy，打开本条时第 2 条也会建）

export default function planA4(ctx) {
  const { X, THREE, LIB, world, item, c1, c2, CLOUDV, SIG, W01, cabBox, ptBox, union, chlBox, link, pulse, ORANGE, GREEN, BLUE, VIEW, KW_AT, ROOMS, HDR, AX0, Z, CHWP, CHLS, CHL_Z, DUTY4, FLOORS, V, door, pbox, duty4Sw = [], tagLib, box: rbox } = ctx;
  const M = META.mode, B = [M];
  if (!DUTY4) return console.warn('方案库 4：场景里没有配电室 4# 柜，这一条先不建'), {};
  const TG = 'tag tag-main tag-lib';
  const V3 = THREE.Vector3;
  const WR = ctx.WIRE_R ?? 0.007;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const bxc = (cab, a, b) => new THREE.Box3().setFromPoints([a, b, [a[0], a[1], b[2]], [b[0], b[1], a[2]]].map((q) => new V3(...V(cab, q)))); // 柜子局部坐标里的长方体（给两个对角）→ 世界包围盒
  const has = (k) => LIB.installed.has(k);
  const isOld = () => LIB.way !== 'new', isNew = () => LIB.way === 'new'; // 方式一「原有柜子里加装」/ 方式二「新加飞奕箱」
  const P = (k) => `${PRE}${k}`;
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const path = (pts) => {
    const c = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return c;
  };
  const OLD = '#3a3f44'; // 原有的线：深色（我们新接的 485 线是绿色）
  const DOT = '#b8ffcf';
  const L_C = '#8a4b2a', N_C = '#2457c5', P_C = '#d8322b', M_C = '#1d1f22'; // 220V 棕 / 蓝，24V 红 / 黑
  const html = (t, h) => t.element.innerHTML !== h && (t.element.innerHTML = h);
  // 柜里、箱里的线用共用部分的细导线（ctx.wire：横平竖直、圆弧拐角）；485 绿线略粗、带一点自发光（照 a1-box.js：比 GREEN 深一点，浅绿发光在白色安装板上发白）
  const W485 = new THREE.MeshStandardMaterial({ color: '#1fa855', emissive: '#1fa855', emissiveIntensity: 0.35, roughness: 0.5 });
  const thin = (parent, pts, col, r = 0.0011) => ctx.wire(parent, pts, r, col);
  const g485 = (parent, pts, r = 0.0016) => Object.assign(ctx.wire(parent, pts, r, GREEN), { material: W485 });
  const OVT = { d4spot: [], nspot: null, rings: [], rooms: [] }; // ④ 总览要指的安装位（下面画好了填进来；11-18 照第 3 条，气泡尖角指着它们）
  let xrayOn = false; // ④ 总览：安装位透过柜门 / 管子看得见（tick）
  const ADDED = []; // ② 推荐产品时跟着一起闪的加装件（不在 roles 里：75W开关电源、飞奕箱里的空气开关），plan.blinkMore 交给 lib-a.js（11-18，照第 3 条）
  let plan = null; // 下面定义；判断函数里每帧读（装法切换后 plan.steps 换成那种装法的）

  // ---------- 现在在哪一块 / 哪一站 / 哪一步 ----------
  const tourI = () => LIB.tourI ?? 0;
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1);
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[stepNow()]?.show?.includes(k);
  const camNow = () => {
    if (LIB.stage === 4) return plan?.steps?.[stepNow()]?.cam ?? null;
    if (LIB.stage === 5) { const c = camAt(LIB, M); if (c) return c; } // ③ 分步演示：这一步的镜头（a4-fx.js）
    const st = plan?.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };
  const camIn = (...k) => k.includes(camNow());
  const S5 = () => LIB.stage === 5 && LIB.fx;
  // ③ 时间线 TL 在 plans/a4-fx.js（11-17 晚第三版：8 步，按步名 S4 取）；全显示时 LIB.fxT ≥ TL.dur，读数都是放完的值
  const ft = () => (S5() ? LIB.fxT : 0);
  const full5 = () => S5() && ft() >= TL.dur; // ③ 全显示（进 ③、放完、跳过、切装法）
  const at5 = (...k) => S5() && camIn(...k); // ③ 镜头在这几处（分步演示时是这一步的镜头，全显示时是 stages[5].cam）

  // =====================================================================================================
  // 原有集控箱 DDC（客户原有：门上只有「原有 集控箱」铭牌，不贴飞奕标）。配电室西墙，在飞奕箱预留位（lib-a.js 的 pbox，z 2.0）南边；箱顶和飞奕箱齐平（1.91 m）
  // =====================================================================================================
  const DDC = X.cabinet({ at: [AX0 + 0.11, 1.91 - 0.8, 2.85], rotY: Math.PI / 2, w: 0.7, h: 0.8, d: 0.22, interior: 'DDC-OLD', plate: ['原有', '集控箱'], logo: false, name: '原有集控箱 · DDC', near: true, fly: true });
  DDC.g.userData.lib = B; // 聚焦时不虚化
  door('ddc', DDC);
  item(() => LIB.stage !== 6, B, DDC.g);
  const DI = DDC.inside; // 安装板坐标：x 左右（-0.35～0.35，+x 往北）、y 离柜底、z 离安装板
  const top = (lx) => new V3(...V(DDC, [lx, DDC.h + 0.02, -0.085])); // 柜顶出线口（世界坐标）：箱顶靠墙那一半（11-16 两根线从这里直接上墙上的线槽，见「柜外的线」）
  // 柜里原有的线（深色）：主机来的 485 线进 DDC 主控器，继电器组出来的控制线出柜顶去 4# 柜（两种装法都不动）
  item(() => true, B, thin(DI, [[-0.2, 0.79, 0.07], [-0.2, 0.605, 0.07], [-0.16, 0.605, 0.07], [-0.16, 0.545, 0.07]], OLD, 0.0025),
    thin(DI, [[0.084, 0.508, 0.05], [0.084, 0.6, 0.05], [0.084, 0.6, 0.07], [0.29, 0.6, 0.07], [0.29, 0.79, 0.07]], OLD, 0.0025));

  // =====================================================================================================
  // 主机控制柜（客户原有）：原来接原有集控箱的 485 线、方式一的 WTEE、门上的屏
  //   柜里已有的东西（chiller-panels.js，柜子坐标）：主控板 x −0.198～−0.064、485 口在板子右边 x −0.074～−0.065 / y 0.302～0.342；竖线槽 x −0.054～−0.032；
  //   中间横线槽 y 0.178～0.2；顶上横线槽 y 0.398～0.42；电流模块板 x −0.012 起、y 0.302 起；30W开关电源 x 0.001～0.043 / y 0.196～0.304（lib-a.js）。
  //   lib-a.js 的线：24V 从电源顶上往左进竖线槽（x −0.047 / −0.039）、上到顶上线槽（y 0.413 / 0.405）往右；220V 从下面端子排上来、在中间线槽里往左进电源底下。
  // =====================================================================================================
  const WB_KEY = (n) => `a4wb${n}`; // 方式二：这台主机的飞奕箱里装好了 WTEE（原来去原有集控箱的 485 线改拉到箱顶）
  const CH = W01.map((w, i) => {
    const cc = w.cc, ctl = w.ctl, n = i + 1, zp = cc.inside.position.z, zb = ctl.labelAt.port[2] - 0.03, h = cc.h;
    const zl = zp + 0.036, EX = -0.17, TOP = h + 0.02; // 线走在线槽盖外面一点（和 chiller-panels.js 的 485 线同一层）；EX：原有 485 线出柜顶的位置
    const XO = -0.0575, W01G_RAIL = W01G_AT.rail; // XO：主控板和竖线槽中间那一道（原有 485 去原有集控箱）；W01G_RAIL：柜子下部那段导轨的中心 y（W01P、WTEE 都卡在上面）
    const p0 = ctl.rs485.getPoint(0); // W01P 底下的 485 端子
    // 原来：主控板 485 口 → 往上 → 顶上线槽 → 往左 → 柜顶出去（接原有集控箱）
    const wO = thin(cc.g, [[-0.065, 0.333, zb + 0.006], [XO, 0.333, zb + 0.006], [XO, 0.333, zl], [XO, 0.409, zl], [EX, 0.409, zl], [EX, TOP, zl]], OLD, 0.0016);
    item(() => !has(`wt${n}`) && !has(WB_KEY(n)), B, wO);
    // 方式一：WTEE（54 × 82 × 32 mm，0.52 倍示意）。2026-11-16 用户：原有柜子里的东西都装在柜子下部——跟 W01P 一起挪到柜子下部，卡在同一段导轨上、
    //   W01P 左边（下部竖线槽和 W01P 中间；第 1、2 条这一格空着）。底下 4 位端子，三根线都从下面上来接，互不交叉：
    //   主控板 485（绿）：485 口 → 竖线槽（左道）往下 → 中间线槽往左 → 下部竖线槽（左道）往下 → 出线槽往右 → 第 2 位；
    //   原有集控箱来的 485（深色）：柜顶进来 → 顶上线槽往右 → 竖线槽（右道）往下 → 中间线槽（低一道）往左 → 下部竖线槽（右道）往下 → 出线槽往右 → 第 1 位；
    //   W01P 的 485（绿）：W01P 底下 485 端子 → 往下 → 往左 → 第 3 位。线在线槽里那几段看不见，线槽盖上贴虚线标走向（fq24-ctl.js 的 ductTrace）
    const WS = 0.52, WW = 0.054 * WS, WH = 0.082 * WS, WX = -0.0595, WBOT = W01G_RAIL - WH / 2, zt = zp + 0.012 + 0.032 * WS * 0.7, zd = zp + 0.014, zc = zp + 0.0285;
    const T = wtee(cc.g, [WX, WBOT + WH / 2, zp + 0.012], WS, `${n}#`);
    const pin = (k) => WX + WW * (-0.33 + 0.22 * k);
    const into = (x, z = zd) => [[x, WBOT - 0.005, z], [x, WBOT - 0.005, zt], [x, WBOT + 0.003, zt]]; // 到端子正下方 → 往前 → 往上进端子
    const A = [[-0.065, 0.311, zb + 0.006], [-0.047, 0.311, zd], [-0.047, 0.193, zd], [-0.093, 0.193, zd], [-0.093, 0.066, zd], [pin(1), 0.066, zd], ...into(pin(1))]; // 主控板 485 → WTEE
    const C = [[EX, TOP, zl], [EX, 0.426, zl], [EX, 0.426, zd], [EX, 0.409, zd], [-0.039, 0.409, zd], [-0.039, 0.185, zd], [-0.083, 0.185, zd], [-0.083, 0.072, zd], [pin(0), 0.072, zd], ...into(pin(0))]; // 原有集控箱来的 485 → WTEE
    const Bw = [[p0.x, p0.y, p0.z], [p0.x, p0.y - 0.007, p0.z], [pin(2), p0.y - 0.007, p0.z], ...into(pin(2), p0.z)]; // W01P → WTEE
    item(`wt${n}`, B, T.g, g485(cc.g, A), g485(cc.g, Bw), thin(cc.g, C, OLD, 0.0016),
      ductTrace(cc.g, [[-0.047, 0.305, zc], [-0.047, 0.193, zc], [-0.093, 0.193, zc], [-0.093, 0.07, zc]], [GREEN], { w: 0.003, dash: 0.01, gap: 0.006 }),
      ductTrace(cc.g, [[EX, 0.409, zc], [-0.039, 0.409, zc], [-0.039, 0.185, zc], [-0.083, 0.185, zc], [-0.083, 0.076, zc]], [OLD], { w: 0.003, dash: 0.01, gap: 0.006 }));
    const hand = pulse(cc.g, path([...Bw, ...A.slice().reverse()]), { color: DOT, r: 0.005 }); // 485 光点：W01P → WTEE → 主控板
    const scr = doorScreen(cc.pivot, { w: cc.w, h: cc.h });
    item(() => true, B, scr.mesh);
    return { cc, ctl, n, on: w.C.on, scr, hand, zp, zb, exit: new V3(...V(cc, [EX, TOP, zl])), at485: [(p0.x + pin(2)) / 2, p0.y - 0.007, p0.z] }; // at485：③ 演示里 485 小标签挂的地方（W01P → WTEE 那一段中间）
  });
  const WT_AT = [-c1.w / 2 - 0.015, 0.12, CH[0].zp + 0.07]; // 柜子左侧板外面、往左排（11-17 01-2 互查：原来在 I/O 板上，盖住 WTEE 本体只露顶）
  const wtTag = X.tag(c1.g, loc(`${B1} · 1# 主机控制柜下部`, '<b>WTEE 三通转换器</b>：主控板 485 同时接原有集控和 W01P'), WT_AT, `${TG} tag-note`);
  wtTag.center.set(1, 0.5);
  item(() => stepIs('wt1'), B, wtTag); // 只在装它那一步出（③ 推荐产品里它不算产品，也会和 W01P 说明牌叠）
  // ③ W01P 配套牌、说明牌只在看主机柜那一站出（lib-a 的 rule / rec 整块都在，看别处时露在画面边上）
  for (const c of CH) item(() => LIB.stage === 3 && camIn('rec1'), B, X.tag(c.cc.g, loc(`${B1} · ${c.n}# 主机控制柜下部`, '<b>W01P × 1</b> + <b>30W开关电源 × 1</b> · 每台主机一套'), [0, c.cc.h + 0.42, 0], `${TG} tag-rule`));
  item(() => LIB.stage === 3 && camIn('rec1'), B, X.tag(c1.g, loc(`${B1} · 1# 主机控制柜下部`, '<b>W01P 水机控制器</b>：读主机运行数据、远程改出水温度，4G 上云'), [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3], `${TG} tag-note tag-rec`));

  // =====================================================================================================
  // 配电室 4# 柜（main.js 的挂墙变频器柜；柜子局部坐标：x 往北（画面右边）、y 从柜底算、z 往东（柜门那边））。两种装法共用的部分
  // =====================================================================================================
  const L = DUTY4.lay ?? (console.warn('方案库 4：4# 柜没有 lay（要用 ?lib=4 打开才是挂墙小柜），按原来的落地柜估位置'), { rail: 0.68, ductUp: 0.95, ductLow: 0.55, ductBot: 0.2, sideX: 0.4, vfdX: [-0.2, 0.2], vfdTop: 1.732, vfdBot: 1.29, vfdFront: 0.115, lcdY: 1.705, x1Y: 0.95, spot: [0.04, 0.4] });
  const CW = DUTY4.w, CHT = DUTY4.h, CD = DUTY4.d, ZP = DUTY4.inside.position.z; // ZP：安装板在柜子坐标里的 z
  const ZW = ZP + 0.03, ZC = ZP + 0.0488; // 柜里线槽里走线的 z；线槽盖板前面（线在线槽里看不见，盖板上贴一串虚线标出走向，fq24-ctl.js 的 ductTrace）
  const VX = L.vfdX, PY485 = L.vfdBot + 0.027, PZ485 = L.vfdFront + 0.009; // 变频器 485 口（正面下沿，位置是示意）
  const SOUTH = DUTY4.g.position.z + CW / 2; // 4# 柜南侧板的世界 z（柜子转了 90°：局部 −x 朝南）
  const doorPt = (u, y) => [-CW / 2 + u * Math.cos(-1.95), y, CD / 2 - u * Math.sin(-1.95)]; // 柜门开着（约 112°）时门板上一点在柜子坐标里的位置：u 离合页多远
  const d4Tags = []; // 柜里的牌子：柜门没开时收起（牌子总在最上层，会透过柜门露出来）
  const d4tag = (t) => (d4Tags.push(t), t);
  // 485 线进变频器那一段。2026-11-17（01-2 互查，照第 3 条 a3.js 一起改）：原来出了竖线槽往前斜拉到变频器正面下沿、再横贴两台变频器正面走，悬空、压变频器正面。
  //   改成从底下进：出了竖线槽在变频器底面下面横过去，到靠外那一头（XE，在底部压线板外面，不碰原有出线的格兰头）直着往上进机壳；两台之间手拉手那段走线槽，线槽盖上画虚线
  const XE = [VX[0] - 0.125, VX[1] + 0.125], Y2 = L.vfdBot - 0.0355, Y1 = L.vfdBot - 0.0165, YDB = (L.ductBot ?? 0.12) - 0.004; // 进线的 x（1#、2#）；右、左两边横过去的高度；柜底线槽里
  const up2 = [[L.sideX, Y2, ZW], [XE[1], Y2, ZW], [XE[1], L.vfdBot + 0.004, ZW]]; // 右边竖线槽 → 2# 变频器底下
  const up1 = [[-L.sideX, Y1, ZW], [XE[0], Y1, ZW], [XE[0], L.vfdBot + 0.004, ZW]]; // 左边竖线槽 → 1# 变频器底下
  const chain21 = [[XE[1] + 0.008, L.vfdBot + 0.004, ZW], [XE[1] + 0.008, Y2 - 0.006, ZW], [L.sideX, Y2 - 0.006, ZW], [L.sideX, YDB, ZW], [-L.sideX, YDB, ZW], ...up1]; // 方式二手拉手：2# → 1#
  const chain12 = [[XE[0] - 0.008, L.vfdBot + 0.004, ZW], [XE[0] - 0.008, Y1 + 0.006, ZW], [-L.sideX, Y1 + 0.006, ZW], [-L.sideX, YDB, ZW], [L.sideX, YDB, ZW], ...up2]; // 方式一手拉手：1# → 2#
  const tail485 = [[L.sideX, L.ductUp, ZW], ...up2]; // 方式二：从上线槽到右边竖线槽，下来接 2#
  const traceDB = (yA, yB) => ductTrace(DUTY4.g, [[-L.sideX + 0.006, yA, ZC], [-L.sideX + 0.006, YDB - 0.006, ZC], [L.sideX - 0.006, YDB - 0.006, ZC], [L.sideX - 0.006, yB, ZC]], [GREEN]); // 手拉手那段：左边竖线槽 ↔ 柜底线槽 ↔ 右边竖线槽
  const trace485 = (x0) => ductTrace(DUTY4.g, [[x0, L.ductUp - 0.016, ZC], [x0, L.ductUp, ZC], [L.sideX, L.ductUp, ZC], [L.sideX, Y2 + 0.004, ZC]], [GREEN]); // 485：上线槽 → 右边竖线槽 → 2# 那么高
  // ② 变频器自带 485 口：下方端子一闪一闪（位置是示意，不按产品模型里的零件找）
  const PORT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.7, toneMapped: false });
  const ports = XE.map((x) => { // 485 口的位置标在机壳正面靠外那一头的下沿，正对底下进线的地方（11-17 原来在正面正中）
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.012), PORT);
    m.position.set(x - Math.sign(x) * 0.003, PY485, PZ485 - 0.003);
    m.renderOrder = 20;
    DUTY4.g.add(m);
    return m;
  });
  item(() => has('vfd485') && camIn('a4vfd', 'a4vfdO'), B, ...ports, d4tag(X.tag(DUTY4.g, loc(`${PD} · 4# 柜里`, '<b>已有</b>：两台变频器（冷冻泵 1#、2#）各带 485 口'), [0, L.vfdBot - 0.045, L.vfdFront], `${TG} tag-note`)));
  // ② 柜门（门关着）：每台变频器一组按钮
  item(() => has('a4btn') && camIn('a4door2'), B, X.tag(DUTY4.pivot, loc(`${PD} · 4# 柜门（每台泵一组按钮）`, '<b>已有</b>：「本地 / 飞奕」旋钮——本地照原来的柜门按钮，飞奕交给 FQ24'), [CW / 2, 0.76, 0.05], `${TG} tag-note`));
  // 变频器自己的液晶屏：读数跟着 ⑤ 变（贴在变频器外面，位置按射线找到的正面，不按柜内零件找）
  let vfdLcd = null, lcdTried = 0;
  const isDoor = (o) => { for (let x = o; x; x = x.parent) if (x === DUTY4.pivot) return true; return false; };
  function ensureVfdLcd() {
    if (vfdLcd || lcdTried > 30) return;
    lcdTried++;
    DUTY4.g.updateMatrixWorld(true);
    const zs = VX.map((x) => {
      const from = DUTY4.g.localToWorld(new V3(x, L.lcdY, 0.8)), to = DUTY4.g.localToWorld(new V3(x, L.lcdY, -0.5));
      const rc = new THREE.Raycaster(from, to.clone().sub(from).normalize(), 0, 1.3);
      const hit = rc.intersectObject(DUTY4.inside.parent, true).find((q) => q.object.visible && !isDoor(q.object) && !q.object.isCSS2DObject);
      return hit ? DUTY4.g.worldToLocal(hit.point.clone()).z : null;
    });
    if (zs.some((z) => z === null)) return;
    vfdLcd = VX.map((x, i) => lcd(DUTY4.g, 0.08, 0.032, [x, L.lcdY, zs[i] + 0.004]));
    item(() => LIB.stage !== 6, B, ...vfdLcd.map((l) => l.mesh));
  }
  // 门背面每个件的小标签（客户原有柜子自带的）、过门软管 + 门背面的线（两种装法共用，fq24-ctl.js）。过门那一段是按门开到位画的，门没开到位时先收着
  item(() => LIB.stage !== 6, B, ...doorLabels(DUTY4, duty4Sw));
  const HN = doorHarness(ctx, DUTY4, duty4Sw, { y: L.ductLow, sideX: L.sideX });
  item('q4d', B, ...HN.inner, ...HN.door);
  item(() => has('q4d') && DUTY4.t > 0.97, B, ...HN.loop);
  item(() => has('q4d') && camIn('a4door3'), B, d4tag(X.tag(DUTY4.pivot, loc(`${PD} · 4# 柜门背面`, '<b class="lib-blue">蓝线</b> → 「工频 / 变频」旋钮、启动按钮 · <b class="lib-red">红线</b> → 「本地 / 飞奕」旋钮'), [0.37, L.ductLow - 0.047, -0.02], `${TG} tag-note`))); // 那一排线的上方、两组按钮中间（照第 3 条）
  // ④ 最后一步：旋钮打到飞奕
  const knobTag = item(() => has('knobOn') && stepIs('knobOn'), B, X.tag(DUTY4.g, loc(`${PD} · 4# 柜门`, '<b>「本地 / 飞奕」旋钮 → 飞奕</b>：飞奕接管 · 打回本地照旧，原有集控做备用'), [0, 0.84, CD / 2 + 0.12], `${TG} tag-note`));
  // ④ 这一步的高亮（fq24-ctl.js 的 knobFocus：两个旋钮外沿橙圈脉动 → 转到飞奕 → 「飞奕」挡位字亮，柜门别的按钮变淡）+ 牌子拉橙色箭头落到两个旋钮上（fx-guide.js，和 ③ 一个样子）
  const knobHL = knobFocus(ctx, duty4Sw);
  const knobAt = () => LIB.stage === 4 && stepIs('knobOn');
  const knobGuide = createGuide(ctx).arrow(knobAt, knobTag, () => duty4Sw[0]?.lever).arrow(knobAt, knobTag, () => duty4Sw[1]?.lever);

  // =====================================================================================================
  // 方式一：4# 柜下面那根导轨（2026-11-16 用户：原有柜子上部满、飞奕产品都装在柜子下部；原来在上面那根导轨 X0 端子右边的空位）。
  //   下面那根导轨中间是原有 X1 动力端子，上方是变频器往 X1 去的出线，导轨左头空着约 12 cm（左边竖线槽到 1# 变频器最外那根出线）。
  //   同一天用户又要求「原有柜子里的飞弈产品都应该挨在一起」（原来 FQ24 在左头、电源在右头，中间隔着 X1）：左头从左到右紧挨着 FQ24（离左边竖线槽 4 mm）、
  //   75W开关电源（隔 4 mm），两件 10.8 cm 放得下；右头空着不用。（第 3 条多一个 FQ31，三件放不下一排，电源装到它们正上方，见 plans/a3.js）
  //   220V 取柜里原有的 X0 控制电源端子（原有空气开关后面），不另加空开。线全走线槽：
  //     220V：X0 下口 → 下面的横线槽 → 左边竖线槽 → 柜底线槽 → 电源底下「N L」；24V：电源顶上「−V +V」→ 往上 → 往左进左边竖线槽 → 往下出来 → FQ24 顶上 DC24V
  //     485：FQ24 顶上「下行」Y X（一股双芯插进插头）→ 左边竖线槽 → 在线槽里分两路：往上手拉手 1#、2# 变频器；往上进顶上线槽、出柜顶接两支温度传感器
  //       （2026-11-17：用户给了 FQ24 接线图，FQ24 能接现场仪表的只有「下行」485；温度传感器选 485 输出款，和两台变频器一起手拉手挂在下行上，不加 FQ31）
  //     柜门按钮：插板 → 柜底线槽 → 左边竖线槽往上 → 过门软管（fq24-ctl.js）
  //   FQ24 顶上的线（照接线图：红 / 黑插进 DC24V「+ −」，485 插进下行「Y X」，线头竖直插进孔里）都往左进竖线槽，离线槽越远的口拐得越高，互不交叉；
  //   线槽里看不见的那几段在线槽盖上贴虚线（柜门按钮、485 一直在，其余只在接这根线的那一步出）
  // =====================================================================================================
  const S0 = L.spot[0];
  const RL = L.x1Y ?? 0.22, DB = L.ductBot ?? 0.12, DU = L.ductUp, SX = L.sideX; // 下面那根导轨、柜底线槽、顶上线槽的中心 y；左右竖线槽中心 |x|
  const OX = { psu: -SX + 0.116, fq24: -SX + 0.06, rail: RL, x0: S0 - 0.018, qf: -0.267 }; // FQ24 宽 0.072（离左边竖线槽 4 mm）、电源宽 0.032（紧挨着 FQ24 右边，隔 4 mm）
  const O24 = [OX.fq24, RL - 0.051, 0]; // FQ24 产品原点（安装板坐标）；顶上的口见 fq24-ctl.js 的 FQ24_TOP
  const D4I = DUTY4.inside;
  const ZI = 0.03, DBT = DB + 0.02, XL = -SX + 0.006; // 线槽里走线的 z（安装板坐标）；柜底线槽上沿；左边竖线槽里
  const TOPS = { dcP: RL + 0.052, dcM: RL + 0.0545, dn: RL + 0.0585 }; // FQ24 顶上的线往左拐的高度：「+」最左、最低，下行 485 最右、最高（FQ24 顶 RL + 0.048）
  const toLeft = (p, h) => [p, [p[0], h, p[2]], [p[0], h, ZI], [XL, h, ZI]]; // 孔（或双芯分叉点）→ 往上 → 往前 → 往左进左边竖线槽（安装板坐标）
  const dnYX = fq24Pair(ctx, D4I, O24, ['Y', 'X']); // 下行 485：一股双芯，在插头正上方分两根芯插进 Y X
  const upOut = (x, zt, yEnd) => [[x, DB + 0.008, ZI], [x, DBT + 0.006, ZI], [x, DBT + 0.006, zt], [x, yEnd, zt]]; // 从柜底线槽里出来 → 往前 → 往上接到端子底下
  const DASH = { w: 0.0035 };
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
  {
    // ② 柜里的空位：下面那根导轨左头一个半透明绿框（一闪一闪）+ 牌子（11-16 两件挨着都装左头，右头不用）
    const spots = [[-SX + 0.022, -0.21]].map(([a, b]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.15, 0.07), SPOT);
      m.position.set((a + b) / 2, RL, 0.036);
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: '#1f9a50', toneMapped: false })));
      D4I.add(m);
      return m;
    });
    // ④ 总览（方式一）：这块空位也出、换浅蓝，透过柜门看得见（不再闪整个柜子，11-18 用户看第 3 条：「柜门闪容易误会成是新装柜子呢」）
    item(() => (has('q4spot') && camIn('a4vfdO')) || (isOld() && !!ctx.ovNow?.()), B, ...spots);
    spots.forEach((m) => ctx.ovSpot?.(m));
    OVT.d4spot = spots;
    item(() => has('q4spot') && camIn('a4vfdO'), B, d4tag(X.tag(D4I, loc(`${PD} · 4# 柜下导轨左头`, '<b>已有空位</b>：上导轨装满了，FQ24 装这里（右边是原有 X1 端子）'), [-0.12, -0.06, 0.1], `${TG} tag-note`)));
  }
  // 产品：FQ24 卡在导轨上（din：自带产品件和名字牌，背面贴导轨）；75W开关电源照模型的端子（220V「N L」在底下、24V「−V +V」在顶上），
  //   lead 0：底下不画那两小截引线（电源底边离柜底线槽只有 1.5 cm），220V 下面自己从线槽里接上来
  const q4 = X.din(DUTY4, 'FQ24', [OX.fq24, OX.rail - 0.051], { scale: 1, text: loc(`${PD} · 4# 柜下导轨左头`, '<b>FQ24</b>：按供回水温差调冷冻泵 1#、2# 频率'), labelAt: [-0.085, 0.05, 0.02] }); // 名字牌往左排在柜子左壁上（不压左边竖线槽，头顶留给顶上的线；照第 3 条）
  q4.userData.label?.center.set(1, 0.5);
  q4.position.z = 0;
  tagLib(q4, 'q4', B);
  q4.userData.libOnly = true;
  q4.userData.key = 'q4'; // ④ 卡装那一步「挂上沿 → 压下卡扣」，卡好了再接线（lib-a.js sharedTick；11-18 照第 1、3 条）
  const q75 = ctx.psu(D4I, [OX.psu, OX.rail, 0], { watt: 75, scale: 1, key: 'q4', schemes: B, to: [], io: 'real', lead: 0 });
  if (q75?.g) ADDED.push(q75.g), ctx.snapAlso?.(q75.g, 'q4');
  if (q75.tag) q75.tag.position.set(0.022, -0.055, 0.08), q75.tag.center.set(0, 0.5), d4tag(q75.tag), (q75.tag.element.innerHTML = loc(`${PD} · 4# 柜下导轨左头`, '<b>75W开关电源</b>：220V 转 24V，给 FQ24 供电')); // 往右排在电源右边、导轨下面（上面是变频器往 X1 的出线；下面柜底线槽盖上是插板名）。只在装产品接电（11-18 并成一步）、插板两步的近景出（tick）
  item(() => camIn('a4vfdO', 'a4q4p'), B, d4tag(X.tag(D4I, loc(`${PD} · 4# 柜上导轨`, '原有空气开关 QF1、QF2 · 后面是 X0 控制电源端子'), [OX.qf, L.rail + 0.15, 0.1], 'tag tag-dim tag-lib')));
  {
    const PH = q75.h ?? 0.129, PT = OX.rail + PH / 2, PB0 = OX.rail - PH / 2, PW = 0.032; // 电源顶、底
    const PN = OX.psu - PW * 0.15, PLx = OX.psu + PW * 0.25, PVm = OX.psu - PW * 0.25, PVp = OX.psu + PW * 0.25;
    item('q4p', B,
      // 220V：原有 X0 控制电源端子下口（原有空气开关后面）→ 往下进下面的横线槽（线槽里走到左边竖线槽、下到柜底线槽，看不见）→ 从柜底线槽出来接电源底下 N、L
      thin(D4I, [[OX.x0 - 0.004, L.rail - 0.023, 0.036], [OX.x0 - 0.004, L.ductLow + 0.012, 0.036]], N_C),
      thin(D4I, [[OX.x0 + 0.004, L.rail - 0.023, 0.036], [OX.x0 + 0.004, L.ductLow + 0.012, 0.036]], L_C),
      thin(D4I, upOut(PN, 0.07, PB0), N_C),
      thin(D4I, upOut(PLx, 0.07, PB0), L_C),
      // 24V：电源顶上 −V（黑）、+V（红）→ 往上（比 FQ24 顶上那几根线都高）→ 往左进左边竖线槽（−V 离线槽近，拐得低）→ 线槽里往下 → 出来接 FQ24 顶上 DC24V
      thin(D4I, [[PVp, PT, 0.07], [PVp, 0.3085, 0.07], [PVp, 0.3085, ZI], [XL, 0.3085, ZI]], P_C),
      thin(D4I, [[PVm, PT, 0.07], [PVm, 0.3045, 0.07], [PVm, 0.3045, ZI], [XL, 0.3045, ZI]], M_C),
      thin(D4I, toLeft(fq24Port(O24, '+'), TOPS.dcP), P_C), // 红 → DC24V「+」
      thin(D4I, toLeft(fq24Port(O24, '-'), TOPS.dcM), M_C), // 黑 → DC24V「−」
    );
    item(() => has('q4p') && stepIs('q4p'), B,
      ductTrace(DUTY4.g, [[OX.x0, L.ductLow + 0.006, ZC], [-SX + 0.012, L.ductLow + 0.006, ZC], [-SX + 0.012, DB + 0.009, ZC], [OX.psu + 0.016, DB + 0.009, ZC]], [L_C, N_C], DASH),
      ductTrace(DUTY4.g, [[-SX + 0.001, 0.311, ZC], [-SX + 0.001, TOPS.dcP - 0.002, ZC]], [P_C, M_C], DASH));
    // 说明牌往左排在柜子左壁外面、FQ24 名字牌上方（这一步镜头对着柜子左下角拉近，右侧板外面、导轨右头都出了画面；左边是开着的柜门下半截，空着）
    { const t = d4tag(X.tag(D4I, loc(`${PD} · 4# 柜里`, '220V：X0 → 电源底下 N L · 24V：电源顶上 → FQ24 DC24V'), [-SX - 0.06, RL + 0.1, 0.02], `${TG} tag-note`));
      t.center.set(1, 0.5);
      item(() => has('q4p') && stepIs('q4p'), B, t); }
  }
  // 485（方式一，柜子坐标）：FQ24 顶上「下行」Y X → 往上 → 往左进左边竖线槽 → 在线槽里往上 → 从底下进 1# 变频器（up1）→ 手拉手沿线槽绕到 2#（chain12）
  //   （方式二照旧走右边，tail485）。两支温度传感器的线也挂在这根下行 485 上：从柜顶进来、沿左边竖线槽下到这根线进竖线槽那里（看下面 oIn）
  const O485 = [...toLeft(dnYX.mid, TOPS.dn).map(([x, y, z]) => [x, y, z + ZP]).slice(0, 3), [-L.sideX, TOPS.dn, ZW], ...up1];
  item('q4w', B, ...dnYX.cores, g485(DUTY4.g, O485, 0.0018), g485(DUTY4.g, chain12, 0.0018), ductTrace(DUTY4.g, [[-L.sideX, TOPS.dn + 0.004, ZC], [-L.sideX, Y1 - 0.004, ZC]], [GREEN]), traceDB(Y1 - 0.002, Y2 - 0.004));
  // 说明牌照第 3 条（a3.js 的 TRACE_AT）：都放在柜子右侧板外面，方式一在 485 进左边竖线槽那么高、方式二在右边竖线槽半腰；只在接 485 那一步出。
  //   也不算进这一步的取景（算进去镜头退到 4.5 m 以外，FQ24 的名字牌就不出了）
  { const t = d4tag(X.tag(DUTY4.g, loc(`${PD} · 4# 柜里`, '← 绿色虚线：485 线在线槽里，从柜顶下来接 2#、1# 变频器'), [CW / 2 + 0.03, (L.ductUp + PY485) / 2, ZC + 0.02], 'tag tag-dim tag-lib'));
    t.center.set(0, 0.5);
    item(() => has('pbw') && stepIs('pbw'), B, t);
    const tl = d4tag(X.tag(DUTY4.g, loc(`${PD} · 4# 柜里`, '← 绿色虚线：485 线在线槽里，FQ24 → 1# → 2# 变频器（手拉手）'), [CW / 2 + 0.03, (L.ductBot + Y2) / 2, ZC + 0.02], 'tag tag-dim tag-lib')); // 左侧板外面是开着的柜门，牌子会压在门背面的按钮上，所以放右边；字里写全两边（11-17 01-2 互查：原来只说左边，牌子却在右边）
    tl.center.set(0, 0.5);
    item(() => has('q4w') && stepIs('q4w'), B, tl); }
  // 柜门按钮的线（柜里，fq24-ctl.js）：8 根线从 4 个插板直着往下进柜底线槽（在线槽里走到左边竖线槽、往上到过门软管，看不见），线槽盖上贴一条插板名、红蓝虚线标走向
  item('q4c', B, ...plugDrops(ctx, DUTY4.g, [OX.fq24, OX.rail - 0.051 + 0.008, ZP + 0.036], DB + 0.012), plugCaption(DUTY4.g, [OX.fq24, DB, ZP + 0.0493]),
    ductTrace(DUTY4.g, [[OX.fq24 - 0.038, DB + 0.002, ZC], [-L.sideX - 0.008, DB + 0.002, ZC], [-L.sideX - 0.008, L.ductLow - 0.014, ZC]], [CT_R, CT_B]));
  item(() => has('q4c') && stepIs('q4c'), B, d4tag(X.tag(D4I, loc(`${PD} · 4# 柜 · FQ24 下面 4 块插板`, '旋钮 × 2、启停 × 2，各一<b class="lib-red">红</b>一<b class="lib-blue">蓝</b> → 柜底线槽（虚线）→ 去柜门'), [OX.fq24 + 0.1, -0.075, 0.08], `${TG} tag-note`)));
  // ③ 牌子：装在原有柜子里 + 配套原则（放在柜子下面：柜里下部就是装产品的地方，牌子放柜里会压住产品和线）
  item(() => LIB.stage === 3 && isOld() && camIn('a4q4rec'), B, d4tag(X.tag(DUTY4.g, loc(`${PD} · 客户原有 4# 柜下导轨左头`, '<b>FQ24 + 75W开关电源</b>挨着装 · 不另加箱子、不贴飞奕标'), [0, -0.05, CD / 2], `${TG} tag-note`)));
  item(() => LIB.stage === 3 && isOld() && camIn('a4q4rec'), B, d4tag(X.tag(DUTY4.g, '<b>FQ24 × 1</b> · 每 2 台水泵一个（管冷冻泵 1#、2#）<br><b>75W开关电源 × 1</b> · 每个装 FQ24 的柜子一个（空气开关用柜里原有的）', [0, -0.17, CD / 2], `${TG} tag-rule`)));

  // =====================================================================================================
  // 柜外的线（不归楼的组；世界坐标）
  // =====================================================================================================
  const G = new THREE.Group();
  G.userData.campusSkip = true;
  G.userData.lib = B;
  world.add(G);
  const not6 = (f) => () => LIB.stage !== 6 && (f ? f() : true);
  // 原有集控箱引出的两根原有线（2026-11-16 用户：「原有集控柜的黑线引的看的毫无意义，调整修改一下」——原来两根光秃秃的黑管从箱顶直直冒出来，
  //   一根直上顶板再横着伸出画面，一根拱过飞奕箱顶落到 4# 柜顶）。改成现场的走法，两种装法一样：
  //   西墙上一段横线槽（WD：离地 2.30～2.36 m，在集控箱、飞奕箱、4# 柜顶上面，也高过北边 5# 柜顶 2.2 m），两根线都从集控箱顶出来直接进线槽：
  //     原有控制线（集控箱 → 4# 柜）：在线槽里往北，到 4# 柜南头上方落下来进柜顶；
  //     原有 485 总线（集控箱 → 两台主机控制柜）：在线槽里一直往北到 5# 柜北边，竖线槽（RISER）升到顶板下面，再沿顶板线槽（CEIL）往东进机房，
  //       到每台主机控制柜正上方落下进柜顶；方式二装了 WTEE 的主机，那一截改落到它的飞奕箱顶（WB_KEY，原来的逻辑）。
  //   线在线槽里看不见，线槽盖上画深色虚线标走向；露在外面的几小段用细导线（ctx.wire，圆弧拐角），颜色还是原有线的深色 OLD。
  //   顶板线槽和落到主机的线记在 busFar 里：镜头在配电室这边时它们从镜头前面斜穿过去，这时收起（见 tick，和原来一样）
  const YB = 3.62, ZB = CH[0].exit.z, b0 = top(-0.2), k0 = top(0.29);
  const busFar = [];
  const DUCT_B = mat('#c5c9cc', { rough: 0.6 }), DUCT_C = mat('#d6d9db', { rough: 0.55 });
  const WD = { y0: 2.3, y1: 2.36, x0: AX0, x1: AX0 + 0.05, zs: b0.z + 0.06, zn: ZB }; // 墙上线槽：x 贴墙 5 cm 深；z 从集控箱南边的出线口往北到竖线槽（竖线槽、顶板线槽都对着 z = ZB，主机控制柜出线口那一排）
  const XD = (WD.x0 + WD.x1) / 2, YD = (WD.y0 + WD.y1) / 2; // 线槽中心（线在里面走）
  // 线槽：槽体 + 朝外的盖板（墙上那两段盖板朝东，比槽体大 2 mm、凸出 3 mm；顶板那段盖板朝下）
  const wallDuctPart = (a, b) => { const g = new THREE.Group();
    block(g, a, b, DUCT_B);
    block(g, [b[0], a[1] - 0.002, a[2] - 0.002], [b[0] + 0.003, b[1] + 0.002, b[2] + 0.002], DUCT_C);
    return g; };
  const wallDuct = wallDuctPart([WD.x0, WD.y0, WD.zn - 0.03], [WD.x1, WD.y1, WD.zs]);
  const riser = wallDuctPart([WD.x0, WD.y1, WD.zn - 0.03], [WD.x1, YB + 0.03, WD.zn + 0.03]);
  const ceilX1 = Math.max(...CH.map((c) => c.exit.x)) + 0.08;
  const ceil = new THREE.Group();
  block(ceil, [WD.x0, YB - 0.03, ZB - 0.03], [ceilX1, YB + 0.03, ZB + 0.03], DUCT_B);
  block(ceil, [WD.x0, YB - 0.033, ZB - 0.032], [ceilX1, YB - 0.03, ZB + 0.032], DUCT_C);
  for (const o of [wallDuct, riser, ceil]) G.add(o);
  item(not6(), B, wallDuct, riser);
  busFar.push(item(not6(), B, ceil));
  // 盖板上的虚线：线在线槽里看不见，盖板（墙前 x = WD.x1 + 3 mm）上画走向。用一个转了 90° 的组，让 ductTrace 画的平面朝东：组里 (lx, y, lz) = 世界 (lz, y, −lx)
  const WG = new THREE.Group();
  WG.rotation.y = Math.PI / 2;
  G.add(WG);
  const CX = WD.x1 + 0.0032, DASHW = { w: 0.007, dash: 0.03, gap: 0.02 };
  const onCover = (pts) => pts.map(([y, z]) => [-z, y, CX]); // [高, 世界 z] → 组里坐标
  //   485（上一道）：集控箱顶进线槽 → 往北 → 竖线槽往上；控制线（下一道）：集控箱顶进线槽 → 往北 → 4# 柜上方出线槽
  const d4in = new V3(...V(DUTY4, [-0.3, CHT + 0.02, -CD / 2 + 0.1])); // 4# 柜顶南头的进线口（原来的位置，柜里不动）
  item(not6(), B,
    ductTrace(WG, onCover([[WD.y0 + 0.006, b0.z], [YD + 0.012, b0.z], [YD + 0.012, WD.zn], [YB - 0.02, WD.zn]]), [OLD], DASHW),
    ductTrace(WG, onCover([[WD.y0 + 0.006, k0.z], [YD - 0.012, k0.z], [YD - 0.012, d4in.z], [WD.y0 + 0.006, d4in.z]]), [OLD], DASHW));
  // 露在外面的几小段：集控箱顶 → 线槽底；线槽底 → 4# 柜顶；（顶板线槽 → 主机控制柜顶，busFar）
  const wireO = (pts) => ctx.wire(G, pts.map((q) => (q.toArray ? q.toArray() : q)), 0.005, OLD);
  item(not6(), B, wireO([b0, [b0.x, WD.y0 + 0.01, b0.z]]), wireO([k0, [k0.x, WD.y0 + 0.01, k0.z]]),
    wireO([[XD, WD.y0 + 0.01, d4in.z], [XD, d4in.y + 0.06, d4in.z], [d4in.x, d4in.y + 0.06, d4in.z], d4in])); // 出线槽贴着墙落下，到柜顶上面 6 cm 往前进柜顶进线口
  CH.forEach((c) => busFar.push(item(not6(() => !has(WB_KEY(c.n))), B, wireO([[c.exit.x, YB - 0.025, ZB], c.exit]))));
  // 近景才出的说明（① 讲「原有集控箱管着主机和水泵」、④ 挂飞奕箱那一步都看得到这两根线）
  const T485 = loc(`${PD} · 西墙线槽`, '原有 485 → 机房主机控制柜');
  const t485 = X.tag(G, T485, [WD.x1 + 0.02, WD.y1 + 0.26, (d4in.z + ZB) / 2], 'tag tag-dim tag-lib'); // ①：放在 4# 柜和竖线槽中间偏上（集控箱顶上是它自己的大牌，会把这块挤掉）
  //   ④ 挂飞奕箱那步：镜头只框到 4# 柜南半边，墙上线槽在画面最上沿，牌子放线槽上方会出框（首页宽度时被收起，11-17 回归走查）——挂到线槽下面（牌子顶边对着锚点）
  const t485h = X.tag(G, T485, [WD.x1 + 0.02, WD.y0 - 0.02, b0.z], TG); // 用主牌（tag-dim 9 米内才显示，首页宽度时镜头退到 9 米外，这两块不出）
  const TCTL = loc(`${PD} · 西墙线槽`, '原有控制线 → 4# 柜（管水泵）');
  const tCtl = X.tag(G, TCTL, [WD.x1 + 0.02, WD.y1 + 0.1, d4in.z], 'tag tag-dim tag-lib');
  const tCtlh = X.tag(G, TCTL, [WD.x1 + 0.02, WD.y0 - 0.02, (k0.z + d4in.z) / 2], TG);
  for (const t of [t485h, tCtlh]) t.center.set(0.5, 0);
  item(() => LIB.stage !== 6 && camIn('a4ddc'), B, t485, tCtl);
  item(() => LIB.stage !== 6 && camIn('a4hang'), B, t485h, tCtlh);
  // 方式一：总管两支温度传感器（485 输出）→ 沿顶板 → 4# 柜顶（北半边 x 0.2 进线）→ 顶上线槽 → 左边竖线槽 → 往下到下行 485 进竖线槽那里，和去变频器的那根并在一起接 FQ24「下行」Y X（11-17）
  const OIN = { CS: 0.2, EV: 0.212 };
  const senKeys = ['CS', 'EV'].filter((k) => HDR?.[k]);
  //   11-16 西墙上加了原有线的线槽（见上面「原有集控箱引出的两根原有线」）：顶板下来贴着墙、从线槽里穿过去（oOut 到线槽顶，oBelow 从线槽底出来），
  //   不再从 4# 柜正上方竖着落、挡在线槽前面
  const oOut = (k) => { const e = HDR[k].exit, t = V(DUTY4, [OIN[k], CHT + 0.02, -CD / 2 + 0.1]); return [[e[0], e[1], e[2]], [e[0], 3.55, e[2]], [e[0], 3.55, t[2]], [XD, 3.55, t[2]], [XD, WD.y1, t[2]]]; };
  const oBelow = (k) => { const t = V(DUTY4, [OIN[k], CHT + 0.02, -CD / 2 + 0.1]); return [[XD, WD.y0, t[2]], [XD, t[1] + 0.06, t[2]], [t[0], t[1] + 0.06, t[2]], t]; };
  const oIn = (k) => { const xl = -L.sideX + (k === 'CS' ? 0.004 : -0.004), zw = ZP + ZI;
    return [[OIN[k], CHT, -CD / 2 + 0.1], [OIN[k], DU + 0.006, -CD / 2 + 0.1], [OIN[k], DU + 0.006, zw], [xl, DU + 0.006, zw], [xl, TOPS.dn + 0.003, zw]]; }; // 线在左边竖线槽里到下行 485 那么高为止（看不见）
  const toFq = () => O485.slice(0, 4).reverse(); // 光点接着从竖线槽沿下行 485 那根线跑到 FQ24 顶上
  // 顶板那一段（总管 → 4# 柜上方）和落进柜顶那一段分开画：镜头在 4# 柜这边（从东往西看）时，顶板那段正好朝镜头伸过来、斜着劈开画面，这时只收起它（tick 里）
  const oRuns = [];
  for (const k of senKeys) {
    const pts = oOut(k), run = pipe(G, pts.slice(0, 4), WR, GREEN);
    oRuns.push(run);
    item(k === 'CS' ? 'q4cs' : 'q4ev', B, run, pipe(G, pts.slice(3), WR, GREEN), pipe(G, oBelow(k), WR, GREEN), g485(DUTY4.g, oIn(k), 0.0018));
  }
  item(() => stepIs('q4cs'), B, ductTrace(DUTY4.g, [[OIN.CS + 0.006, DU, ZC], [-L.sideX + 0.012, DU, ZC], [-L.sideX + 0.012, TOPS.dn + 0.004, ZC]], [GREEN], DASH)); // 线槽里的走向（只在拉线那一步出）
  const senDotsO = senKeys.map((k) => pulse(SIG, path([...oOut(k), ...oBelow(k), ...[...oIn(k), ...toFq()].map((p) => V(DUTY4, p))]), { color: DOT, r: 0.035 })); // ④ 拉线那一步：从总管一路跑到 FQ24
  // ⑤ 镜头在柜里，顶板那一段收着（见 tick）：光点只跑从柜顶进来到 FQ24 这一段，小一号
  const senDotsO5 = senKeys.map((k) => pulse(SIG, path([...oBelow(k), ...[...oIn(k), ...toFq()].map((p) => V(DUTY4, p))]), { color: DOT, r: 0.012 }));
  const o485Dot = pulse(SIG, path(O485.map((p) => V(DUTY4, p))), { color: DOT, r: 0.02 }); // 方式一：柜里的短线，光点小一号

  // =====================================================================================================
  // 方式二 · 主机：每台主机控制柜旁边一个飞奕标准箱（a1-box.js）；WTEE 装在箱里
  //   箱子安装板坐标（a1-box.js）：x −0.15～0.15（+x 往北，挨着主机控制柜那头；内壁在 ±0.13）、y 离箱底；W01P x −0.03、30W开关电源 x 0.045、导轨 y 0.13；
  //   24V 线在 y 0.31 / 0.316（电源顶上 → W01P 顶上），220V 从箱底 x 0.11 进来、在 y 0.084 / 0.09 往南进电源底下；主控板来的 485 从北侧板 y 0.33 进箱。
  //   WTEE（0.6 倍）放在 W01P 南边的空位（x −0.088、y 0.19～0.24；放北边会被箱子北侧板挡住：看箱里的镜头在东北边），三根线从它下面上来接端子，互不交叉：
  //     北侧板进来的（主控板 485）→ 沿箱顶下面、24V 线上面往南 → WTEE 和 W01P 中间下来 → WTEE；
  //     箱顶北半边进来的原有集控 485（深色）→ 在它上面一道并排往南 → 同一个空当里靠 WTEE 那一道下来 → WTEE；WTEE → 往下、往北 → W01P 底下的 485 端子。
  // =====================================================================================================
  //   ⑤ 橙色下发线照本条的时间线（TL.dn）；485 光点本条自己画（经 WTEE），a1-box.js 那个不放；⑥「飞奕箱 × n」牌挂在 1# 主机脚下（本条 ⑥ 是远景，放箱子旁边会把 1# 主机盖住）
  const boxes = mountBoxes(ctx, { M, isNew, pre: PRE, fxDown: TL.dn, fxHand: [1e9, 1e9 + 1], fxDownSpeed: TL.dotSpeed, rowTag: 'under' }); // fxDownSpeed：③ 下发点和方式一一样快（a4-fx.js 的 TL.dotSpeed，11-17 提速）
  const FBS = [boxes.FB1, boxes.FB2];
  const BOX = { W: 0.3, H: 0.4, R: 0.13, K: 1.2, WP_X: -0.03, Y485: 0.33 }; // 照 a1-box.js 的尺寸（它改了这里跟着改）
  const NB485 = FBS.map((FB, i) => {
    const c = CH[i], cc = c.cc, n = c.n, FI = FB.inside, FZP = FI.position.z;
    const B2C = V(cc, [0, 0, 0]), B2B = V(FB, [0, 0, 0]); // 两个柜子原点的世界坐标（都朝东，局部 x → 世界 −z、局部 z → 世界 x）
    const toB = (zc) => zc + (B2C[0] - B2B[0]) - FZP; // 主机控制柜的 z → 箱子安装板的 z
    const ZL = toB(c.zp + 0.034); // a1-box.js 的 485 线进箱那一层
    const WS = 0.6, WW = 0.054 * WS, WH = 0.082 * WS, WX = -0.088, WBOT = 0.19, zt = 0.032 * WS * 0.7;
    const T = wtee(FI, [WX, WBOT + WH / 2, 0], WS, `${n}#`);
    const pin = (k) => WX + WW * (-0.33 + 0.22 * k);
    const into = (x, z = ZL) => [[x, WBOT - 0.005, z], [x, WBOT - 0.005, zt], [x, WBOT + 0.003, zt]];
    const T485 = [BOX.WP_X, BOX.R + 0.0136, 0.012 + 0.0323 * BOX.K]; // W01P 底下 485 端子（a1-box.js）
    const XIN = -0.057, CX = -0.066, CTOP = 0.1; // WTEE 和 W01P 中间的两道：靠 W01P 的是主控板来的 485，靠 WTEE 的是原有集控的 485
    const IN = [[0.15, BOX.Y485, ZL], [XIN, BOX.Y485, ZL], [XIN, 0.166, ZL], [pin(1), 0.166, ZL], ...into(pin(1))];
    // 原有集控的 485 线从箱顶北半边（30W开关电源北边，x 0.1）进箱：南半边箱顶上是 4G 吸盘天线，线挨着它下来像一根很长的天线（11-15 截图查到）。
    //   进箱后在主控板那根 485 的上面一道（高 8 mm）并排往南，到 WTEE 和 W01P 中间下来
    const C = [[CTOP, BOX.H, ZL], [CTOP, BOX.Y485 + 0.008, ZL], [CX, BOX.Y485 + 0.008, ZL], [CX, 0.171, ZL], [pin(2), 0.171, ZL], ...into(pin(2))];
    const B2 = [[pin(0), WBOT + 0.003, zt], [pin(0), WBOT - 0.005, zt], [pin(0), WBOT - 0.005, ZL], [pin(0), 0.16, ZL], [BOX.WP_X - 0.022, 0.16, ZL], [BOX.WP_X - 0.022, 0.115, ZL], [BOX.WP_X, 0.115, ZL], [BOX.WP_X, 0.115, T485[2]], T485];
    const gl = new THREE.Group();
    FB.g.add(gl);
    { const Q = new Parts(); Q.cyl([CTOP, BOX.H + 0.004, FZP + ZL], 0.008, 0.012, '#2b2f33', { seg: 12 }); Q.build(gl); } // 箱顶格兰头（原有集控的 485 线进箱）
    item(WB_KEY(n), B, T.g, gl, g485(FI, IN), g485(FI, B2), thin(FI, C, OLD, 0.0016));
    // 原有 485 总线这一截：改从顶板落到箱顶
    const e = new V3(...V(FB, [CTOP, BOX.H + 0.02, FZP + ZL]));
    busFar.push(item(not6(() => has(WB_KEY(n))), B, wireO([[e.x, YB - 0.025, ZB], [e.x, YB - 0.06, ZB], [e.x, YB - 0.06, e.z], e]))); // 从顶板线槽底出来，往南到箱顶正上方落下
    // 485 光点：W01P → WTEE → 北侧板 → 两个柜子中间 → 主机控制柜里中间线槽 → 竖线槽 → 主控板 485 口（柜里那一段照 a1-box.js 的 aCab，同一条路）
    const SW = -cc.w / 2, GAP = 0.02, BWALL = SW - GAP, zw = c.zp + 0.034;
    const aCab = [[-0.065, 0.322, c.zb + 0.006], [-0.05, 0.322, c.zb + 0.006], [-0.05, 0.322, zw], [-0.043, 0.322, zw], [-0.043, 0.19, zw], [SW - GAP / 2, 0.19, zw], [SW - GAP / 2, BOX.Y485, zw], [BWALL, BOX.Y485, zw]].map((q) => V(cc, q));
    const dot = pulse(SIG, path([...B2.slice().reverse(), ...IN.slice().reverse()].map((q) => V(FB, [q[0], q[1], q[2] + FZP])).concat(aCab.slice().reverse())), { color: DOT, r: 0.007 });
    return { n, dot, FB, at485: [BOX.WP_X - 0.022, 0.14, FZP + ZL] }; // at485：③ 演示里 485 小标签挂的地方（W01P 出来往 WTEE 那一段）
  });
  item(() => has(WB_KEY(1)) && stepIs(WB_KEY(1)), B, X.tag(boxes.FB1.g, loc(`${B1} · 1# 主机控制柜旁 · 飞奕标准箱`, '<b>WTEE 三通转换器</b>：主控板 485 同时接原有集控和 W01P'), [0, -0.035, 0.16 / 2 + 0.06], `${TG} tag-note`)); // 贴着箱底（再往下被讲解条挡住）

  // =====================================================================================================
  // 方式二 · 水泵：配电室西墙、4# 柜南边的飞奕箱（lib-a.js 的 pbox，门上贴飞奕标）。照第 3 条方式二，去掉 FQ31
  //   pbox.inside 坐标：x 往北（画面右边，4# 柜那边）、y 从箱底算、z 在安装板前面；上导轨中心 y 0.305、下导轨 0.115（箱宽 0.52、高 0.46）
  //   上导轨从左到右紧挨着：空气开关（产品库没有普通空开，借「4G开关」的外形）→ 75W开关电源 → FQ24；下导轨 FQ24 正下方 8 位接线端子 X2
  // =====================================================================================================
  const PB = { x: pbox.g.position.x, z: pbox.g.position.z };
  const NBX = { brk: -0.092, psu: -0.05, fq24: 0.018, R: 0.305, R2: 0.115 };
  const BRK_H = 0.0795;
  const BI = (pts, col, r = 0.0011) => thin(pbox.inside, pts, col, r);
  const O24B = [NBX.fq24, NBX.R - 0.051, 0]; // 箱里 FQ24 的原点（顶上的口见 fq24-ctl.js 的 FQ24_TOP）
  const dnB = fq24Pair(ctx, pbox.inside, O24B, ['Y', 'X']); // 下行 485：一股双芯，在插头正上方分两根芯插进 Y X
  const pbTags = [], pbDim = []; // 箱里的牌子：箱门没开时收起；pbDim 浅色的次要牌（空气开关、开关电源、X2）只在看箱里的近景出，几个柜子一屏的镜头里收起
  const pbtag = (t) => (pbTags.push(t), t), pbdim = (t) => (pbDim.push(t), pbtag(t));
  const nParts = {};
  {
    // ② 墙上预留位：一圈绿色虚线框 + 牌子（框和箱子一样大，贴在西墙上，正面朝东）
    const g = new THREE.Group();
    const MS = new THREE.MeshBasicMaterial({ color: '#35c46a', transparent: true, opacity: 0.85, depthWrite: false });
    const W2 = 0.26, H0 = 1.45, H1 = 1.91, xw = AX0 + 0.015;
    for (let i = 0; i < 8; i++) {
      const u = (i + 0.5) / 8;
      for (const [zc, y, dz, hh] of [[PB.z - W2 + u * 2 * W2, H1, 0.04, 0.014], [PB.z - W2 + u * 2 * W2, H0, 0.04, 0.014], [PB.z - W2, H0 + u * (H1 - H0), 0.014, 0.035], [PB.z + W2, H0 + u * (H1 - H0), 0.014, 0.035]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(dz, hh), MS);
        m.rotation.y = Math.PI / 2;
        m.position.set(xw, y, zc);
        g.add(m);
      }
    }
    { const f = new THREE.Mesh(new THREE.PlaneGeometry(2 * W2, H1 - H0), new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.4, depthWrite: false })); // 总览时框里补一块半透明底，远看才看得见（ovOnly）
      f.rotation.y = Math.PI / 2; f.position.set(xw + 0.002, (H0 + H1) / 2, PB.z); f.userData.ovOnly = true; f.visible = false; g.add(f); }
    G.add(g);
    item(() => (has('nspot') || (isNew() && !!ctx.ovNow?.())) && !has('pbBox'), B, g); // ④ 总览那一步（方式二）也出，换成浅蓝占位框（11-18 用户，lib-a.js 的 ovSpot）
    ctx.ovSpot?.(g);
    OVT.nspot = g;
    item(() => has('nspot') && !has('pbBox') && camIn('a4spot'), B, X.tag(world, loc(`${PD} · 西墙 4# 柜南边`, '<b>预留</b>：飞奕箱挂这里（旁边 4# 柜有电源）'), [AX0 + 0.1, H1 + 0.2, PB.z], `${TG} tag-note`));
  }
  {
    const fq = X.din(pbox, 'FQ24', [NBX.fq24, NBX.R - 0.051], { scale: 1, text: loc(`${PD} · 飞奕箱上导轨`, '<b>FQ24</b>：按供回水温差调冷冻泵 1#、2# 频率'), labelAt: [0.042, 0.085, 0.1] }); // 名字牌放在 FQ24 右边（右边空着）：11-17 顶上的线改成竖直进顶上横线槽，原来压在 FQ24 头顶的牌会压线
    fq.userData.label?.center.set(0, 0.5);
    fq.position.z = 0;
    tagLib(fq, 'a4pb', B);
    fq.userData.libOnly = true;
    fq.userData.key = 'a4pb'; // ④ 箱里卡装那一步「挂上沿 → 压下卡扣」（同方式一）
    const brk = new THREE.Group();
    brk.position.set(NBX.brk, NBX.R - BRK_H / 2, 0);
    brk.add(X.product('4G开关', 1));
    pbox.inside.add(brk);
    ADDED.push(brk), ctx.snapAlso?.(brk, 'a4pb');
    item('a4pb', B, brk, pbdim(((t) => (t.center.set(0, 0.5), t))(X.tag(pbox.inside, loc(`${PD} · 飞奕箱上导轨（从左到右）`, '空气开关：220V 进线 · 75W开关电源：转 24V'), [NBX.brk - 0.03, 0.45, 0.1], 'tag tag-dim tag-lib'))));
    const ps = ctx.psu(pbox.inside, [NBX.psu, NBX.R, 0], { watt: 75, scale: 1, key: 'a4pb', schemes: B, to: [], io: 'real', label: false }); if (ps?.g) ADDED.push(ps.g), ctx.snapAlso?.(ps.g, 'a4pb'); // 照模型的端子：220V 底下进、24V 顶上出。名字写进上面空气开关那块牌（11-17：单独一块写了位置变宽，盖在接线上）
    // 下导轨的接线端子 X2（fq24-ctl.js）：8 位，正对着 FQ24 的 4 个插板
    item('a4pb', B, x2Terminals(pbox.inside, [NBX.fq24, NBX.R2]), pbdim(((t) => (t.center.set(0, 0.5), t))(X.tag(pbox.inside, loc(`${PD} · 飞奕箱下导轨`, '接线端子 X2（8 位）：接 4# 柜门按钮'), [NBX.fq24 + 0.045, NBX.R2 - 0.02, 0.06], 'tag tag-dim tag-lib')))); // 左边对着 X2 右头往右排（照第 3 条）
    const PH = ps.h ?? 0.129, PT = NBX.R + PH / 2, PB0 = NBX.R - PH / 2, PW = 0.032;
    const BT = NBX.R + BRK_H / 2 - 0.002, BB = NBX.R - BRK_H / 2 + 0.003;
    const PN = NBX.psu - PW * 0.15, PLx = NBX.psu + PW * 0.25, PVm = NBX.psu - PW * 0.25, PVp = NBX.psu + PW * 0.25;
    const GX = (BOX_DUCT.x[0] + BOX_DUCT.x[1]) / 2; // 220V 进箱的格兰头：左边竖线槽正下方（11-17 加了线槽，照第 3 条）
    item('a4pb', B, boxDucts(pbox.inside));
    // 220V 护套线（箱外，fq24-ctl.js 的 cableRun）：箱底格兰头 → 往下、贴到墙上 → 顺墙往北（两个管卡）→ 4# 柜南侧板的格兰头进柜
    const PG = new THREE.Group();
    pbox.inside.add(PG);
    { const Q = new Parts();
      Q.cyl([GX, 0.004, 0.045], 0.011, 0.016, '#2b2f33', { seg: 16 }); // 箱底电缆格兰头（220V）
      Q.cyl([NBX.fq24, 0.004, 0.03], 0.009, 0.016, '#2b2f33', { seg: 16 }); // 箱底格兰头（控制线）
      Q.build(PG); }
    const WP = new V3(...V(pbox, [GX, 0, pbox.inside.position.z + 0.045]));
    const YP = WP.y - 0.12, XWL = AX0 + 0.012, XINP = DUTY4.g.position.x + ZP + 0.02;
    const pOut = cableRun(ctx, G, [[WP.x, WP.y, WP.z], [WP.x, YP, WP.z], [XWL, YP, WP.z], [XWL, YP, SOUTH + 0.05], [XINP, YP, SOUTH + 0.05], [XINP, YP, SOUTH - 0.006]], {
      r: 0.005, color: '#1f2226', clamps: [{ at: [XWL, YP, WP.z - 0.2], along: 'z', wall: [-1, 0, 0] }, { at: [XWL, YP, SOUTH + 0.11], along: 'z', wall: [-1, 0, 0] }],
    });
    const GP = new THREE.Group();
    G.add(GP);
    { const Q = new Parts(); Q.cyl([XINP, YP, SOUTH + 0.007], 0.011, 0.016, '#2b2f33', { axis: 'z', seg: 16 }); Q.build(GP); } // 4# 柜南侧板上的格兰头（220V 出柜）
    item('a4ppw', B, PG, ...pOut, GP,
      ...box220(ctx, pbox.inside, { brk: NBX.brk, PN, PLx, BT, BB, PB0, gx: GX }), // 220V 走线槽（fq24-ctl.js），空开左极接 L、右极接 N，不交叉
      // 24V（11-17 照 FQ24 接线图，走顶上横线槽，照第 3 条）：电源顶上 +V、−V → 竖直进顶上横线槽 → 槽里横走 → 竖直下来，红 → FQ24 顶上 DC24V「+」、黑 →「−」
      BI(viaTop([PVp, PT, 0.07], fq24Port(O24B, '+')), P_C),
      BI(viaTop([PVm, PT, 0.07], fq24Port(O24B, '-')), M_C),
    );
    item(() => has('a4ppw') && stepIs('a4ppw'), B, boxTopTrace(pbox.inside, PVm, O24B[0] - 0.0235, [P_C, M_C]));
    item(() => has('a4ppw') && stepIs('a4ppw'), B, X.tag(pbox.g, loc(`${PD} · 4# 柜旁飞奕箱`, '220V：4# 柜 → 空气开关 → 75W开关电源 · 24V → FQ24 顶上 DC24V'), [0, 0.06, 0.12], `${TG} tag-note`));
    // 485（绿）：FQ24「下行」Y X（一股双芯插进插头）→ 竖直进顶上横线槽 → 槽里往右 → 箱顶出线（箱外到 4# 柜顶那段是 lib-a.js 的 pbw）→ 4# 柜顶进线 → 上线槽 → 右边竖线槽 → 两台变频器。
    //   两支温度传感器从箱顶进来、进顶上横线槽，在槽里并到这根下行 485 上（11-17：温度传感器选 485 输出款，和变频器手拉手挂在 FQ24 下行上）
    item('pbw', B, ...dnB.cores, Object.assign(BI(viaTop(dnB.mid, [0.12, 0.46, 0.12]), GREEN, 0.0018), { material: W485 }), boxTopTrace(pbox.inside, dnB.mid[0], 0.12, [GREEN], 0.006),
      g485(DUTY4.g, [[0.3, CHT, -CD / 2 + 0.13], [0.3, L.ductUp, -CD / 2 + 0.13], [0.3, L.ductUp, ZW], ...tail485], 0.0018), g485(DUTY4.g, chain21, 0.0018), trace485(0.3), traceDB(Y1 - 0.004, Y2 - 0.01));
    // 控制线（fq24-ctl.js）。a4nb 箱里：4 个插板各出一红一蓝，直着往下接 X2 上口；X2 下口 8 芯收拢成一根灰色护套的控制线，从箱底格兰头出箱
    item('a4nb', B, ...plugDrops(ctx, pbox.inside, [NBX.fq24, NBX.R - 0.051 + 0.008, 0.036], NBX.R2 + X2_TOP), ...x2Tail(ctx, pbox.inside, [NBX.fq24, NBX.R2], 0.012, 0.03));
    item(() => has('a4nb') && stepIs('a4nb'), B, pbtag(X.tag(pbox.inside, loc(`${PD} · 飞奕箱下导轨 X2`, '1～4 位接旋钮插板、5～8 位接启停插板（各一<b class="lib-red">红</b>一<b class="lib-blue">蓝</b>）· 下口并成 8 芯线出箱'), [NBX.fq24 + 0.235, 0.15, 0.06], `${TG} tag-note`)));
    // a4nc 箱外：箱底格兰头 → 往下、贴到墙上 → 顺墙往北（两个管卡）→ 4# 柜南侧板的格兰头进柜，进左边竖线槽（柜里那一段在线槽里，看不见；出线槽以后是过门软管）
    const W0 = new V3(...V(pbox, [NBX.fq24, 0, pbox.inside.position.z + 0.03]));
    const YC = W0.y - 0.07, XW = AX0 + 0.011, XIN = DUTY4.g.position.x + ZP + 0.02; // 进柜的位置：柜子左边竖线槽里（安装板前 2 cm）
    Object.assign(nParts, { W0, YC });
    const outside = cableRun(ctx, G, [[W0.x, W0.y, W0.z], [W0.x, YC, W0.z], [XW, YC, W0.z], [XW, YC, SOUTH + 0.05], [XIN, YC, SOUTH + 0.05], [XIN, YC, SOUTH - 0.006]], {
      clamps: [{ at: [XW, YC, W0.z - 0.13], along: 'z', wall: [-1, 0, 0] }, { at: [XW, YC, SOUTH + 0.11], along: 'z', wall: [-1, 0, 0] }],
    });
    const G4 = new THREE.Group();
    G.add(G4);
    { const Q = new Parts(); Q.cyl([XIN, YC, SOUTH + 0.007], 0.011, 0.016, '#2b2f33', { axis: 'z', seg: 16 }); Q.build(G4); } // 4# 柜南侧板上的格兰头（控制线进柜）
    item('a4nc', B, ...outside, G4, ductTrace(DUTY4.g, [[-L.sideX, YC - DUTY4.g.position.y + 0.004, ZC], [-L.sideX, L.ductLow - 0.014, ZC]], [CT_R, CT_B])); // 进柜后在左边竖线槽里往上走到过门软管的出口
    item(() => has('a4nc') && stepIs('a4nc'), B, X.tag(world, loc(`${PD} · 西墙，飞奕箱和 4# 柜之间`, '灰：<b>8 芯控制线</b> 飞奕箱 X2 → 4# 柜 · 黑：220V 电源线 4# 柜 → 飞奕箱'), [XW + 0.05, YC - 0.17, (W0.z + SOUTH) / 2 + 0.05], `${TG} tag-note`));
    // 温度传感器线进箱（箱顶 x ±0.05 进来，lib-a.js 的箱外线到箱顶为止）→ 竖直进顶上横线槽（在槽里并到下行 485 上，看不见）；盖板上的虚线标到 FQ24 下行那根线上去的地方
    //   （下面 nIn 是同一条路再沿下行 485 下到 FQ24，给 ⑤ 的光点用）
    item('tCSw', B, Object.assign(BI([[0.05, 0.46, BOX_TOP.z], [0.05, (BOX_TOP.y[0] + BOX_TOP.y[1]) / 2 + 0.004, BOX_TOP.z]], GREEN, 0.0018), { material: W485 }));
    item('tEVw', B, Object.assign(BI([[-0.05, 0.46, BOX_TOP.z], [-0.05, (BOX_TOP.y[0] + BOX_TOP.y[1]) / 2 - 0.004, BOX_TOP.z]], GREEN, 0.0018), { material: W485 }));
    item(() => has('tCSw') && stepIs('tCSw'), B, boxTopTrace(pbox.inside, -0.05, dnB.mid[0], [GREEN], -0.006));
  }
  // ③ 牌子：新加飞奕箱 + 配套原则
  //   两块牌都放在箱子正上方的墙面上（箱顶 0.46；原来配套牌在箱子北边，盖住了 4# 柜的铭牌，还和 FQ24 的名字牌挨着——11-16 大脑走查）
  item(() => LIB.stage === 3 && isNew() && camIn('a4box'), B, X.tag(pbox.g, loc(`${PD} · 西墙 4# 柜南边`, '新加<b>飞奕箱</b>：FQ24 单独装、单独接线 · 门上贴飞奕标'), [0, 1.0, 0.12], `${TG} tag-note`));
  item(() => LIB.stage === 3 && isNew() && camIn('a4box'), B, X.tag(pbox.g, '<b>FQ24 × 1</b> · 每 2 台水泵一个（管冷冻泵 1#、2#）<br><b>空气开关 + 75W开关电源</b> · 每个飞奕箱各一个', [0, 0.76, 0.12], `${TG} tag-rule`));
  // 方式二的通讯光点：温度读数沿 lib-a.js 那两根线跑回飞奕箱；FQ24 → 4# 柜变频器（箱外那段和 lib-a.js 的 pbw 线同一条路）
  //   11-16 西墙上加了原有线的线槽（「原有集控箱引出的两根原有线」那一段）：lib-a.js 那两根共用的线在 x AX0 + 0.06 竖着落到箱顶，正好从线槽盖前面 7 mm 经过，
  //   本条方式二里把它们收起（tick），自己画一套：顶板 → 贴墙落下（x XD，从线槽里穿过去）→ 出线槽底再落到箱顶。senCeil 是顶板那一段（镜头在配电室时收起），senWall 是墙上那几段
  const senZ = (k) => PB.z + (k === 'CS' ? -0.05 : 0.05);
  const senCeil = (k) => { const e = HDR[k].exit, z = senZ(k); return [[e[0], e[1], e[2]], [e[0], 3.55, e[2]], [e[0], 3.55, z], [XD, 3.55, z]]; };
  const senWall = (k) => { const z = senZ(k); return [[[XD, 3.55, z], [XD, WD.y1, z]], [[XD, WD.y0, z], [XD, 1.99, z], [AX0 + 0.06, 1.99, z], [AX0 + 0.06, 1.91, z]]]; };
  const senPts = (k) => [...senCeil(k), ...senWall(k).flat().slice(1)];
  const senDotsN = senKeys.map((k) => pulse(SIG, path(senPts(k)), { color: DOT, r: 0.035 })); // ④ 拉线那一步
  // 镜头在配电室这边时顶板上那两根线收着（见 tick），箱顶换成两小段接头；⑤ 光点只跑 接头 → 箱里 → FQ24 这一段
  const TYB = (BOX_TOP.y[0] + BOX_TOP.y[1]) / 2, dnM = dnB.mid;
  const nIn = Object.fromEntries(['CS', 'EV'].map((k) => { const x0 = k === 'CS' ? 0.05 : -0.05; return [k, [[x0, 0.46, BOX_TOP.z], [x0, TYB, BOX_TOP.z], [dnM[0], TYB, BOX_TOP.z], [dnM[0], BOX_TOP.y[0] - 0.006, BOX_TOP.z], [dnM[0], BOX_TOP.y[0] - 0.006, dnM[2]], dnM]]; }));
  const stubPts = (k) => senWall(k).flat(); // ⑤ 光点从墙上那几段跑（顶板那段镜头在配电室时收着）
  let hideRunN = false;
  item(() => has('tCSw') && isNew() && !hideRunN, B, ...senKeys.map((k) => pipe(G, senCeil(k), WR, GREEN)));
  item(() => has('tCSw') && isNew(), B, ...senKeys.flatMap((k) => senWall(k).map((pts) => pipe(G, pts, WR, GREEN))));
  const senDotsN5 = senKeys.map((k) => pulse(SIG, path([...stubPts(k), ...nIn[k].map((q) => V(pbox, [q[0], q[1], q[2] + pbox.inside.position.z]))]), { color: DOT, r: 0.012 }));
  const D4T = V(DUTY4, [0.3, CHT, -CD / 2 + 0.13]), PBWY = Math.max(2.36, D4T[1] + 0.16) - (DUTY4.lay ? 0.25 : 0);
  const pbwPts = [[AX0 + 0.16, 1.91, PB.z - 0.12], [AX0 + 0.16, PBWY, PB.z - 0.12], [AX0 + 0.16, PBWY, D4T[2]], [D4T[0], PBWY, D4T[2]], D4T, ...[[0.3, L.ductUp, -CD / 2 + 0.13], [0.3, L.ductUp, ZW], ...tail485].map((q) => V(DUTY4, q))]
    .filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1], q[2] - a[i - 1][2]) > 1e-4);
  const pbwDot = pulse(SIG, path(pbwPts), { color: DOT, r: 0.03 });
  // 顶板上那两根温度传感器线（lib-a.js 画的，一直走到飞奕箱顶）：镜头在柜子这边时会从眼前斜穿过画面，这时先收起（照第 3 条）
  let runObjs = null;
  // 4# 柜自带的「变频器 × 2 · 冷冻泵 1#、2#」牌（p1-cabinets.js markProducts）：和本条的牌、线槽盖上的插板名叠在一起，本条里收起（照第 3 条）
  const vfdLabels = () => (X.pieces['变频器'] ?? []).filter((g) => g.userData.cabinet === DUTY4).map((g) => g.userData.label).filter(Boolean);
  let vfdHid = false;

  // =====================================================================================================
  // 牌子
  // =====================================================================================================
  const PZ = CHWP[0].g.position.z;
  const sp = (k) => (HDR?.[k] ? HDR[k].g.position.toArray() : [-5.05, 3.0, k === 'CS' ? Z.CS : Z.EV]); // 总管温度传感器的位置
  const hzAt = [(CHWP[0].gx + CHWP[1].gx) / 2, 1.7, PZ + 0.3], dtAt = [(sp('CS')[0] + sp('EV')[0]) / 2, 3.55, (sp('CS')[2] + sp('EV')[2]) / 2];
  const CLOUD2 = [1.2, 10.6, 0.8]; // ④ 上云、⑤：A 楼东墙外 3 m、客房那么高的半空（照第 2 条）
  // ⑥：同样在东墙外。⑥ 讲解条占了大半屏，镜头被高度卡住：看机房里几排时云放低（B1 顶板那么高），改房间数、看楼上那排客房时放到客房那么高
  const CLOUD6 = [1.2, 3.0, 1.5], CLOUD6R = [1.2, FLOORS[3] - 0.6, 1.2];
  // ①
  item(() => has('ddc1') && camIn('a4ddc'), B, X.tag(DDC.g, loc(`${PD} · 西墙`, '<b>原有集控箱 · DDC</b>：管着主机、水泵，只按固定设定跑'), [0, DDC.h + 0.42, 0.12], `${TG} tag-note`));
  item(() => has('a4rooms') && camIn('rooms'), B, ...ROOMS.map((r, i) => X.tag(world, `${i + 3}F 客房 <b>24.5 ℃</b> · 已经够凉，没人看得到`, r.at, `${TG} tag-warn`)));
  item(() => LIB.stage === 1 && camIn('a4chl'), B, X.tag(world, loc1(`${B1} · 1# 主机`, '功率 <b>168 kW</b>'), KW_AT, TG));
  item(() => LIB.stage === 1 && camIn('a4chl'), B, X.tag(c1.g, loc1(`${B1} · 1# 主机`, '出水 <b>7 ℃</b> · 常年不调'), [0, c1.h + 0.22, c1.d / 2 + 0.05], `${TG} tag-warn`)); // ① 写位置（11-17）；③ 那块归 01-1，字照旧
  const out7Fx = item(() => at5('a4fx5'), B, X.tag(c1.g, 'B1 机房 · 1# 主机｜出水 <b>7 ℃</b>，常年不调', [0, c1.h + 0.22, c1.d / 2 + 0.05], `${TG} tag-warn`)); // ③ 第 1 步（11-17 起 ③ 的牌子先写在哪；① 那块归 ①，分开两块）
  const pumpTag = X.tag(world, '', hzAt, TG);
  item(() => (LIB.stage === 1 && camIn('a4pumps')) || at5('a4pump5', 'a4fx5'), B, pumpTag);
  const dtTag = X.tag(world, '', dtAt, TG);
  item(() => (LIB.stage === 1 && camIn('a4pumps')) || at5('a4pump5', 'a4fx5'), B, dtTag);
  // ⑤ 最后一站，水泵降完频：冷站合计（表里这一条的数就是冷站节能 15%，见开头）。放在温差牌正上方 1.7 m（整页 1280 宽镜头最远时也隔得开）：水泵那块牌加了功率变宽，放泵旁边、下面，整页 1280 宽镜头远时会叠上、挡住泵
  const zhanAt = [dtAt[0], 5.25, dtAt[2]];
  item(() => S5() && ft() >= TL.at[S4.end], B, X.tag(world, 'B1 机房 · 冷站合计（1# 主机 + 冷冻泵 1#、2#）<br><b>198 → 168 kW ↓ 约 15%</b>（示意）', zhanAt, `${TG} tag-cmd`));
  // ②
  item(() => has('pre485') && camIn('in1'), B, X.tag(c1.g, loc1(`${B1} · 1# 主机控制柜顶`, '<b>已有</b> 485 线：原来接配电室原有集控箱'), [-0.17, c1.h + 0.12, c1.inside.position.z + 0.03], TG));
  // ③ 温度传感器
  const ruleAt = [sp('EV')[0] + 1.5, 3.4, sp('EV')[2]];
  item(() => LIB.stage === 3 && camIn('a4hdr'), B, X.tag(world, loc(`${B1} · 冷冻水供水、回水总管各一支`, '<b>温度传感器 × 2</b> · 每个水系统一套：测供回水温差<br>读数走 <b>485 信号线（接线，不是无线）</b>到 FQ24「下行」'), ruleAt, `${TG} tag-rule`));
  // ④ 装温度传感器那一步：镜头离总管远，传感器自己的名字牌（main.js，12 米内才出）看不到，补一块说在哪、干嘛用（11-17 用户：标签描述增加位置指引）
  item(() => LIB.stage === 4 && stepIs('tCS'), B, X.tag(world, loc(`${B1} · 冷冻水供水、回水总管各一支`, '<b>温度传感器</b>（485 输出）：测供回水温差，告诉 FQ24 水量够不够'), dtAt, TG));
  // ④ 拉线那一步：这两根线又长又细，说明牌
  item(() => stepIs('q4cs'), B, X.tag(world, loc(`${B1} · 顶板下`, '温度传感器的线（485）→ 配电室 4# 柜 FQ24「下行」'), [-12, 4.05, 1.4], TG));
  item(() => stepIs('tCSw'), B, X.tag(world, loc(`${B1} · 顶板下`, '温度传感器的线（485）→ 配电室飞奕箱 FQ24「下行」'), [-12, 4.05, 1.4], TG));
  // ⑤
  const swAt = V(DUTY4, [0, 0.86, CD / 2 + 0.12]);
  const tSw = X.tag(world, '', swAt, TG);
  const SXR = -7.8; // 两间客房 4G 温湿度的 x（lib-a.js 的 ROOMS）
  const wideAt = (i) => S5() && ft() >= TL.at[i] && ft() < TL.at[i + 1] && ft() < TL.dur && camIn('a4fxwide'); // ③ 演示第 i 步（0 起）的全局那段
  const roomTags = [2, 3].map((fi) => item(() => (at5('a4fxup') || wideAt(S4.up)) && ft() > TL.room, B, X.tag(world, `${fi + 1}F 客房 · <i data-sensor-name>4G 低功耗温湿度</i>｜实测 <b>24.5 ℃ · 58%</b>`, [SXR, FLOORS[fi] + 2.25, -2.9], TG)));
  item(() => (at5('a4fxup', 'a4fxdn') || wideAt(S4.up) || wideAt(S4.down)) && ft() > TL.say, B, X.tag(G, '楼外 · 飞奕云平台｜两间客房都够凉 → 出水可以调高', [CLOUD2[0], CLOUD2[1] + 0.8, CLOUD2[2]], `${TG} tag-cmd`)); // 挂在不归楼的组里：云在楼外，挂 world 会被园区按坐标归到别的楼、跟着藏掉
  // 指令牌、功率牌放在柜子右边（北边，压在旁边主机配电柜的门上）：⑤ 讲解条占了下半屏，镜头被高度卡住，牌子放柜子上下的话柜门上的屏只剩三十来像素高
  const TAGX = c1.w / 2 + 0.44, CMD_AT = [TAGX, c1.h * 0.47, c1.d / 2 + 0.05], KW5 = [TAGX, c1.h * 0.36, c1.d / 2 + 0.05]; // 指令牌 0.8 → 0.47：原来横压在配电柜门「有电危险」几个字上（11-16 第二轮互查），挪到门牌「主机配电柜 380 V」下面、功率牌上面那块空的
  // 指令牌：出水设定一格一格变（tick 里改字）；功率牌：第 5 步 168 → 147 kW 滚动（只写 kW：表里这一条的百分比是冷站合计，见开头）
  const cmdOld5 = item(() => (at5('a4fxchl', 'a4fxchl2', 'a4fxeff', 'a4fxeffb') || full5()) && isOld() && ft() >= TL.hand[0], B, X.tag(c1.g, 'W01P → WTEE → 主控板：出水设定 <b>7 → 9 ℃</b>', CMD_AT, `${TG} tag-cmd`));
  const cmdNew5 = item(() => (at5('a4fxchl', 'a4fxchl2', 'a4fxeff', 'a4fxeffb') || full5()) && isNew() && ft() >= TL.hand[0], B, X.tag(c1.g, '飞奕箱 W01P → WTEE → 主控板：出水设定 <b>7 → 9 ℃</b>', CMD_AT, `${TG} tag-cmd`));
  // 主机效果牌（柜旁，照 a2-fx.js 的效果牌）：第 4 步局部（168 kW）、第 5 步负荷和功率一起滚、全显示留着；第 1 步不出（远景里和柜顶「主机出水 7 ℃」叠在一起，11-16 自查）
  const kw5 = item(() => at5('a4fxeff', 'a4fxeffb') || full5(), B, X.tag(c1.g, 'B1 机房 · 1# 主机｜功率 <b>168 kW</b>', KW5, TG)); // 11-18 自查：第 4 步不出（原来挂在主机配电柜门上，镜头为了框它把控制柜挤到画面左边；第 5 步起做成气泡贴在主机上）
  // ③ 的牌子先写在哪、再写干嘛（2026-11-17 用户：「演示过程中的标签描述 增加位置指引」）
  const SENS5 = (where) => `${where}｜温度传感器 → FQ24：温差 <b>2.5 ℃</b>，偏小`;
  const VFD5 = (where) => `${where}｜<b>FQ24 → 变频器</b>：决定降到 <b>40 Hz</b>`;
  // 方式一：挂在下面那根导轨上 FQ24 的正下方、柜底线槽下面（11-16 自查：原来挂在上面那根导轨上方，FQ24 挪到柜子下部以后镜头框的是下半截，牌子出了画面顶）
  const SENS_AT = () => [OX.fq24 + 0.14, DB - 0.06, L.vfdFront];
  const sensO = item(() => at5('a4q4w5') && isOld() && ft() < TL.sen5[1], B, d4tag(X.tag(DUTY4.g, SENS5('B1 配电室 · 4# 柜下部'), SENS_AT(), `${TG} tag-warn`)));
  const vfdO = item(() => at5('a4q4w5') && isOld() && ft() >= TL.sen5[1], B, d4tag(X.tag(DUTY4.g, VFD5('B1 配电室 · 4# 柜下部'), SENS_AT(), `${TG} tag-cmd`)));
  const sensN = item(() => at5('a4link5') && isNew() && ft() < TL.sen5[1], B, X.tag(pbox.g, SENS5('B1 配电室 · 4# 柜旁的飞奕箱'), [0, 0.62, 0.14], `${TG} tag-warn`));
  const vfdN = item(() => at5('a4link5') && isNew() && ft() >= TL.sen5[1], B, X.tag(pbox.g, VFD5('B1 配电室 · 4# 柜旁的飞奕箱'), [0, 0.62, 0.14], `${TG} tag-cmd`));
  // ③ 全局（a4-fx.js 第 1、3、4 步开头，镜头 a4fxwide）里两头的位置牌：只挂这一步的起点、终点（11-17 统一标准），先写在哪
  //   第 1 步 原有集控箱 → 1# 主机、冷冻泵；第 3 步 起点是上面两间客房的实测牌，终点在 1# 主机柜那头；第 4 步 冷冻水总管的温度传感器 → FQ24
  const WT_DDC = [0, DDC.h + 0.9, 0.12], WT_CHL = [0, c1.h + 2.3, c1.d / 2], WT_HDR = [sp('CS')[0], sp('CS')[1] + 0.9, sp('CS')[2]], WT_D4 = [0, CHT + 0.45, 0], WT_PB = [0, pbox.h + 0.45, 0];
  item(() => wideAt(S4.ddc), B, X.tag(DDC.g, `${PD} · 原有集控箱｜按固定设定管主机、水泵`, WT_DDC, `${TG} tag-warn`));
  item(() => wideAt(S4.ddc), B, X.tag(c1.g, `${B1} · 1# 主机、冷冻泵｜常年出 <b>7 ℃</b> 水 · <b>50 Hz</b> 满转`, WT_CHL, `${TG} tag-warn`));
  item(() => wideAt(S4.down) && isOld(), B, X.tag(c1.g, `${B1} · 1# 主机控制柜｜W01P 收到云平台的指令`, WT_CHL, `${TG} tag-cmd`));
  item(() => wideAt(S4.down) && isNew(), B, X.tag(c1.g, `${B1} · 1# 主机旁的飞奕箱｜W01P 收到云平台的指令`, WT_CHL, `${TG} tag-cmd`));
  item(() => wideAt(S4.pump), B, X.tag(world, `${B1} · 冷冻水总管｜温度传感器：温差 <b>2.5 ℃</b>，偏小<br>读数沿 <b>485 线（接线）</b>送到配电室`, WT_HDR, `${TG} tag-warn`));
  item(() => wideAt(S4.pump) && isOld(), B, X.tag(DUTY4.g, `${PD} · 4# 柜｜FQ24 收到温差`, WT_D4, `${TG} tag-cmd`));
  item(() => wideAt(S4.pump) && isNew(), B, X.tag(pbox.g, `${PD} · 4# 柜旁的飞奕箱｜FQ24 收到温差`, WT_PB, `${TG} tag-cmd`));
  // 11-17 晚：第 2 步（机房 → 配电室旋钮）、第 7 步（配电室 FQ24 → 机房冷冻泵）换地方先全局，只挂两头位置牌、不画光点（第 2 步只是换地方，第 7 步走的是电）
  item(() => wideAt(S4.knob), B, X.tag(c1.g, `${B1} · 主机、冷冻泵｜原有集控按固定设定管着`, WT_CHL, `${TG} tag-warn`));
  item(() => wideAt(S4.knob), B, X.tag(DUTY4.g, `${PD} · 4# 柜｜两个旋钮在柜门上`, WT_D4, TG));
  const PUMP_WIDE = [hzAt[0], 2.7, hzAt[2]];
  const pdOld = item(() => wideAt(S4.slow) && isOld(), B, X.tag(DUTY4.g, `${PD} · 4# 柜｜FQ24 让变频器降到 <b>40 Hz</b>`, WT_D4, `${TG} tag-cmd`));
  const pdNew = item(() => wideAt(S4.slow) && isNew(), B, X.tag(pbox.g, `${PD} · 飞奕箱｜FQ24 让变频器降到 <b>40 Hz</b>`, WT_PB, `${TG} tag-cmd`));
  const pumpWide = item(() => wideAt(S4.slow), B, X.tag(world, `${B1} · 冷冻泵｜跟着转慢`, PUMP_WIDE, TG));

  // ---------- 下发、上云 ----------
  const down = link(SIG, CLOUDV, W01[0].ctl.antennaTip, { color: ORANGE, lift: 0.6, dots: 3, speed: TL.dotSpeed, opacity: 0.95, near: 0.05, far: 0.18 }); // 方式一：云平台 → 1# 主机柜顶天线（11-17 提速，a4-fx.js）
  const roomUp = ROOMS.map((r) => link(SIG, r.upV ?? new V3(...r.at), CLOUDV, { color: BLUE, lift: 1.0, dots: 4, speed: TL.dotSpeed, opacity: 0.9, near: 0.06, far: 0.2 })); // ③ 客房 → 云平台（③ 里共用的上云线都收了）

  // ---------- ⑥：主机一排（方式二每台旁边一个飞奕箱，a1-box.js 自己画）、典型房间一排、水泵和水系统 ----------
  // tagY：第 3、4 间（再往西那一列）头上的牌子放低到房间里 0.6 m，照第 2 条（a2.js）。原来都在 2.2 m，整页 1280 宽填 3～6 间时
  //   「房间 3」压「房间 1」、「房间 4」压「房间 2」……（每对叠 15 × 16 px 左右，11-16 第二轮 01-2 量的；首页框窄，镜头角度不同，不叠）
  const rooms = mountRooms(ctx, { modes: B, count: () => LIB.qty?.rooms ?? 2, tagY: (k) => (Math.floor(k / 2) === 1 ? 0.6 : 2.2), floorTag: true });
  const row = mountRow(ctx, { modes: B, inCab: isOld }); // 方式二：复制的主机柜里不放 W01P（W01P 在飞奕箱里）；排法用默认的（a1-box.js 的一排箱子照默认排法摆）
  const detail6 = () => LIB.qtyKey === 'pumps' || LIB.qtyKey === 'systems'; // 正在改水泵 / 水系统数：镜头拉近水泵一排
  const prow = pumpRow(ctx, { modes: B, inCab: isOld, detail: detail6 }); // 平时水泵一排只出一块汇总牌，镜头拉近这一排时出每台泵、每个柜的牌
  // 主机飞奕箱那块「飞奕箱 × n · 每台主机一个」牌（a1-box.js 里的，挂在 1# 主机脚下）：镜头拉近水泵一排时它正好落在泵和柜子的牌中间，这时先收起。
  //   a1-box.js 没把它交出来，这里按结构找（它自己那个不归楼的组里唯一一块配套牌）；找不到就照原样显示，只是牌子会叠
  let boxGroup, boxRowTag, boxRowWarned = false;
  const isRowTag = (c) => c.isCSS2DObject && c.element.classList.contains('tag-rule');
  const findBoxGroup = () => {
    const g = world.children.find((x) => x !== G && x.userData.campusSkip && x.userData.lib?.includes(M) && x.children.some(isRowTag));
    if (!g && !boxRowWarned) console.warn('方案库 4：没找到主机飞奕箱那个组（a1-box.js 改了？），⑥ 改水泵台数时「飞奕箱 × n」牌不会收起'), (boxRowWarned = true);
    return g ?? null;
  };
  const findBoxRowTag = () => (boxGroup ??= findBoxGroup())?.children.find(isRowTag) ?? null;

  // =====================================================================================================
  // 镜头（自动取景）。柜门朝东、合页在南：往柜里看时从东、略偏北看，开着的门不挡
  // =====================================================================================================
  const roomsBox = () => box3([-11.4, FLOORS[2] + 0.3, -3.0], [-7.2, FLOORS[3] + 2.3, -0.9]); // 两间客房：床、床头柜、后墙上的温湿度和插座
  const S_DIR = [0.22, 0.2, 1]; // 从南边、略偏东、略高看剖面
  // 镜头不隔着楼板看 B1（11-18 照第 1、3 条：用户「初始化 默认的角度不行，前面有遮挡物（虽然做了透明处理）」；公司笔记 11-17 量过本条开场 66/77 条视线穿过半透明的 1F 楼板）：
  //   全局、最后上云从南边看剖面（S_DIR，前墙落下）；开场和 ① ③ 的近景仰角压到约 0.16，镜头留在 B1 层高（1F 楼板 4.25 m）以内
  const LOW = [0.3, 0.16, 1];
  const pumpsBox = () => box3([CHWP[2].gx - 0.9, 0, PZ - 0.9], [CHWP[0].gx + 0.9, 1.5, PZ + 0.9]);
  VIEW.a4ddc = () => ({ box: union(cabBox(DDC, 0.6), cabBox(DUTY4, 0.1)), dir: [1, 0.16, 0.25] }); // ① 开场：原有集控箱 + 北边的 4# 变频器柜。11-18：原来 [1, 0.3, 0.25]，镜头高过 1F 楼板往下看
  VIEW.a4chl = () => ({ box: union(chlBox(0), chlBox(1), cabBox(CH[0].cc, 0.35), cabBox(CH[1].cc, 0.35)), dir: [1, 0.16, 0.3] }); // 11-18 照第 1 条 chl1：原来 [1, 0.42, 0.62]（第 1 条量过：0.62 时正前方隔着虚化的水泵立管）
  VIEW.a4pumps = () => ({ box: union(pumpsBox(), ptBox(hzAt, 0.3), ptBox(dtAt, 0.35)), dir: LOW }); // 11-18 照第 3 条 p3pumps：原来 [0.4, 0.5, 1]
  VIEW.a4door2 = () => ({ box: union(ptBox(V(DUTY4, [0, 0.52, CD / 2 + 0.02]), 0.26), ptBox(V(DUTY4, [0, 0.76, CD / 2 + 0.02]), 0.1)), dir: [1, 0.15, -0.2], pad: 1.05 }); // ② 4# 柜门正面（门关着）
  const vfdBox = () => union(ptBox(V(DUTY4, [VX[0], (L.vfdTop + L.vfdBot) / 2, 0]), 0.27), ptBox(V(DUTY4, [VX[1], (L.vfdTop + L.vfdBot) / 2, 0]), 0.27), ptBox(V(DUTY4, [0, L.vfdBot - 0.045, L.vfdFront]), 0.12));
  VIEW.a4vfd = () => ({ box: vfdBox(), dir: [1, 0.15, -0.25] }); // ② 两台变频器近景，看得清 485 口
  VIEW.a4vfdFx = () => ({ box: vfdBox(), dir: [1, 0.12, -0.15], pad: 1.08 }); // ③ 第 7 步「变频器调整」：两台变频器正面（屏幕、485 口、顶上的牌），差不多正对着屏幕（照第 3 条 p3vfdFx，11-18）
  // 2026-11-16 产品挪到柜子下部后，看柜子下部的镜头都从略低处平着看：两台变频器很深（伸出 0.43 m），从上往下看会挡住它们下面那根导轨
  VIEW.a4vfdO = () => ({ box: union(vfdBox(), bxc(DUTY4, [-L.sideX, -0.09, ZP], [L.sideX, OX.rail + 0.08, ZP + 0.07])), dir: [1, -0.04, 0.06] }); // 方式一 ②：485 口 + 下面那根导轨左头的空位（连下面那块牌）
  VIEW.a4spot = () => ({ box: union(box3([AX0, 1.3, PB.z - 0.4], [AX0 + 0.25, 2.25, PB.z + 0.4]), ptBox([AX0 + 0.1, 2.11, PB.z], 0.25)), dir: [1, 0.2, -0.2], pad: 1.3 }); // 方式二 ②：4# 柜南边西墙上的预留位
  VIEW.a4sock = () => ({ box: box3([-9.0, FLOORS[2] + 0.8, -3.0], [-6.6, FLOORS[3] + 2.0, -2.5]), dir: [0.12, 0.1, 1] });
  VIEW.a4wt = () => ({ box: bxc(c1, [-0.2, 0.02, CH[0].zp], [0.03, 0.335, CH[0].zp + 0.06]), dir: [1, 0.12, -0.14], pad: 1.0 }); // ④ WTEE 那一步：主控板 485 口、线槽、柜子下部的 WTEE 和 W01P（连左边那块说明牌）
  VIEW.a4q4rec = () => ({ box: union(bxc(DUTY4, [-L.sideX - 0.02, OX.rail - 0.13, ZP], [L.sideX + 0.02, OX.rail + 0.12, ZP + 0.08]), ptBox(V(DUTY4, [0, -0.05, CD / 2]), 0.05), ptBox(V(DUTY4, [0, -0.17, CD / 2]), 0.06)), dir: [1, -0.04, 0.1], pad: 1.05 }); // 方式一 ③：柜子下部 + 柜子下面的说明牌、配套原则牌
  VIEW.a4q4p = () => ({ box: bxc(DUTY4, [-L.sideX - 0.07, DB - 0.02, ZP], [-0.12, OX.rail + 0.12, ZP + 0.08]), dir: [1, -0.03, 0.04], pad: 1.02 }); // 方式一 卡装两件 + 接电（11-18 并成一步，原来卡装那步的 a4q4 去掉）：柜子左下角（电源、FQ24 顶上、左边竖线槽和柜底线槽盖上的虚线），拉近到线分得清；说明牌在柜子左壁外面；上面的 X0 端子在 ② 看过
  VIEW.a4q4w = () => ({ box: union(ptBox(V(DUTY4, [OX.fq24, OX.rail, ZP]), 0.08), ptBox(V(DUTY4, SENS_AT()), 0.03), ptBox(V(DUTY4, [-L.sideX, PY485, ZW]), 0.05), ptBox(V(DUTY4, [VX[0], PY485, PZ485]), 0.1), ptBox(V(DUTY4, [VX[1], PY485, PZ485]), 0.1)), dir: [1, -0.02, 0.08] }); // 方式一：FQ24 → 左边竖线槽 → 两台变频器的 485 线
  // ③ 第 6 步局部（方式一）：11-18 用户截图「第6步第二个画面比例再小一些，看不到变频器变化」——原来和 ④ 接 485 共用 a4q4w，只框到变频器下半截的 485 口，
  //   液晶屏（50 → 40 Hz）贴在画面顶上、被演示讲解条压着。另起一个镜头（a4q4w 还给 ④ 用）：两台变频器整台连液晶屏、下面的 FQ24 和它的牌子一屏，退远一点
  VIEW.a4q4w5 = () => ({ box: union(vfdBox(), ptBox(V(DUTY4, [VX[0], L.lcdY, L.vfdFront]), 0.08), ptBox(V(DUTY4, [VX[1], L.lcdY, L.vfdFront]), 0.08), ptBox(V(DUTY4, [OX.fq24, OX.rail, ZP]), 0.08), ptBox(V(DUTY4, SENS_AT()), 0.03)), dir: [1, -0.02, 0.08], pad: 1.15 });
  VIEW.a4q4c = () => ({ box: bxc(DUTY4, [-L.sideX - 0.02, -0.13, ZP], [OX.fq24 + 0.2, OX.rail + 0.06, ZP + 0.07]), dir: [1, -0.04, 0.04], pad: 1.0 }); // 方式一 插板出线：柜子左下角（插板、柜底线槽、左边竖线槽），连柜子下面那块牌
  VIEW.a4door3 = () => { // 过门 + 门背面：柜门开着，从门里面那一侧看，沿侧板的软管、过门那一段余量、门背面一排线和两组按钮一屏
    const o = V(DUTY4, [0, 0, 0]), n = V(DUTY4, [-Math.sin(-1.95), 0, -Math.cos(-1.95)]);
    return { box: union(...[[0, 0.455], [0, 0.845], [0.64, 0.455], [0.64, 0.845]].map(([u, y]) => ptBox(V(DUTY4, doorPt(u, y)), 0.01))), dir: [n[0] - o[0], 0.2, n[2] - o[2]], pad: 1.0 }; // 从门轴（过门软管）框到 2# 泵那组按钮，上面留出说明牌的位置（照第 3 条）
  };
  // ③ 第 2 步（11-17）：两组「本地 / 飞奕」旋钮 + 头上的旋钮牌，比 a4door 近一倍，旋钮高亮、转动、「飞奕」挡位字亮看得清
  VIEW.a4knob = () => ({ box: union(...levers.map((l) => ptBox(l.getWorldPosition(new V3()).toArray(), 0.07)), ptBox(swAt, 0.06)), dir: [1, 0.18, -0.25], pad: 1.15 });
  VIEW.a4door = () => ({ box: union(ptBox(V(DUTY4, [0, 0.52, CD / 2 + 0.02]), 0.24), ptBox(V(DUTY4, [0, 0.86, CD / 2 + 0.12]), 0.12)), dir: [1, 0.18, -0.25], pad: 1.1 }); // 柜门近景：两个「本地 / 飞奕」旋钮
  VIEW.a4hdr = () => ({ box: union(ptBox(sp('CS'), 0.7), ptBox(sp('EV'), 0.7), ptBox(ruleAt, 0.35)), dir: LOW, pad: 1.25 }); // 11-18 照第 3 条 p3hdr：原来 [0.45, 0.55, 1]
  VIEW.a4wires = () => ({ box: union(cabBox(DUTY4, 0.2), ptBox(sp('CS'), 0.4), ptBox(sp('EV'), 0.4), box3([-20.2, 1.4, -0.4], [-4.6, 4.2, 3.4])), dir: [0.04, 0.22, 1], pad: 1.0 }); // 从南边略高处看：顶板上那段线横着穿过画面（11-18 自查：原来偏东 0.12、俯 0.32，线和柜子挤在画面左半边，改成正对南边、平一点）
  VIEW.a4wires2 = () => ({ box: union(cabBox(pbox, 0.2), ptBox(sp('CS'), 0.4), ptBox(sp('EV'), 0.4), box3([-20.2, 1.4, -1.1], [-4.6, 4.2, 3.4])), dir: [0.12, 0.32, 1] });
  for (const [k, fi] of [['a4rm3', 2], ['a4rm4', 3]]) VIEW[k] = () => ({ box: box3([-8.7, FLOORS[fi] + 0.85, -3.0], [-6.2, FLOORS[fi] + 2.3, -2.5]), dir: [0.12, 0.1, 1] });
  VIEW.a4up = () => ({ box: union(chlBox(0), chlBox(1), roomsBox(), sensorBox(THREE, LIB, FLOORS), ptBox(CLOUD2, 0.9)), dir: S_DIR }); // ④ 上云：两台主机、两间客房、楼外的云平台
  // 方式二
  VIEW.a4box = () => ({ box: cabBox(pbox, 0.66), dir: [1, 0.2, -0.25], pad: 1.04 }); // 连箱子上方的说明牌、配套牌一起框
  VIEW.a4hang = () => ({ box: union(cabBox(pbox, 0.2), cabBox(DDC, 0.1), ptBox(V(DUTY4, [-0.3, 0.9, CD / 2]), 0.25)), dir: [1, 0.2, -0.2], pad: 1.04 }); // ④ 挂空箱：原有集控箱、飞奕箱、4# 柜南半边一屏，看得出挨着成排
  VIEW.a4boxIn = () => ({ box: ptBox(V(pbox, [-0.03, 0.27, -0.05]), 0.2), dir: [1, 0.15, -0.06], pad: 1.0 }); // 箱里装产品、接电：正对着箱子里面看
  VIEW.a4nBoxCtl = () => ({ box: bxc(pbox, [NBX.fq24 - 0.09, 0.0, pbox.inside.position.z], [NBX.fq24 + 0.09, NBX.R - 0.01, pbox.inside.position.z + 0.06]), dir: [1, 0.1, -0.04], pad: 1.0 }); // 箱里接 X2
  // 箱外的控制线：比线低一点的地方往上看（从上面看，线被飞奕箱的箱底挡住）。第 3 条从东南边看；本条飞奕箱南边还挂着原有集控箱，太偏南它会挡在前面，所以只偏南一点
  VIEW.a4nCab = () => ({ box: box3([AX0, nParts.YC - 0.2, SOUTH - 0.06], [AX0 + 0.24, nParts.W0.y + 0.2, PB.z + 0.27]), dir: [1, -0.1, 0.35], pad: 1.0 });
  VIEW.a4link = () => ({ box: box3([AX0, DUTY4.g.position.y + L.vfdBot - 0.05, DUTY4.g.position.z - CW / 2 - 0.05], [AX0 + 0.5, PBWY + 0.1, PB.z + 0.3]), dir: [1, 0.3, -0.1], pad: 1.0 }); // 飞奕箱、箱顶到 4# 柜顶的 485 线、4# 柜里两台变频器的 485 口
  // ⑤ 用的同一个取景，镜头压低：⑤ 讲解条和节能横条占了大半屏，镜头要退到十米外才框得下，照 a4link 的俯角会升到 B1 顶板上面、隔着虚化的楼板往下看（11-16 查到）
  VIEW.a4link5 = () => ({ ...VIEW.a4link(), dir: [1, 0.12, -0.1] });
  VIEW.a4up2 = () => ({ box: union(chlBox(0), chlBox(1), cabBox(FBS[0], 0.4), cabBox(FBS[1], 0.4), roomsBox(), sensorBox(THREE, LIB, FLOORS), ptBox(CLOUD2, 0.9)), dir: S_DIR });
  // ⑤
  VIEW.a4fxup = () => ({ box: union(roomsBox(), sensorBox(THREE, LIB, FLOORS), ptBox(CLOUD2, 0.9), ptBox([sensorSpot(LIB, FLOORS, 3)[0] - 1.3, FLOORS[3] + 2.45, -2.9], 0.1), ptBox([sensorSpot(LIB, FLOORS, 3)[0], FLOORS[3] + 2.6, -2.9], 0.1)), dir: S_DIR }); // 客房 → 云平台（电池款挂在床的另一侧，也框进来）；
  //   最后两项：4F 实测牌放大后三百多像素宽、以温度计为中心，电池款在客房西头（画面左边），往左（西）留 1.3 m、往上留一截，牌子不压左上角方案小卡、对比条（11-16 自查）
  VIEW.a4fxdn = () => ({ box: union(chlBox(0), cabBox(c1, 0.6), ptBox(CLOUD2, 0.9)), dir: S_DIR }); // 云平台 → 主机的橙色飞线
  // 主机柜门：门上的屏，右边指令牌、功率牌。指令牌字多（约 250 像素宽、以挂点为中心），挂点往右再框 0.32 m，不然右半截出画面被收起（11-16 自查：第 3 步看不到指令牌）

  // 11-17 起柜门 / 飞奕箱门开着、从东北边看进去（照第 2 条 b2fxcab）：W01P 看得见，指令牌拉箭头指到它（用户：「得引导到是什么产品达到的这样的效果」）
  // 11-18 自查（用户截图「第 4 步画面中，产品不居中」）：指令牌已经是气泡顶在 W01P 上、功率牌第 4 步不出，镜头不再框主机配电柜门上那两块牌的位置，控制柜（方式二连飞奕箱）居中
  VIEW.a4fxchl = () => ({ box: cabBox(c1, 0.12), dir: [1, 0.2, -0.42], pad: 1.12 });
  VIEW.a4fxchl2 = () => ({ box: union(cabBox(c1, 0.08), cabBox(FBS[0], 0.08)), dir: [1, 0.2, -0.32], pad: 1.1 });
  VIEW.a4fx5 = () => ({ box: union(cabBox(c1, 0.6), ptBox(V(c1, KW5), 0.15), pumpsBox(), ptBox(hzAt, 0.3), ptBox(dtAt, 0.35)), dir: LOW }); // 11-18：原来 [0.4, 0.5, 1]。③ 第 1 步：1# 主机（出水、功率牌）+ 冷冻泵（频率、温差牌）一屏
  // ③ 第 5 步（11-17 晚，照第 2 条 b2fxeff / b2fxeffb）：柜门开着，W01P、指令牌、柜子旁边的主机效果牌一屏（原来第 6 步的 a4fx5z 随那一步取消，删了）
  // 1# 主机筒体上、控制柜后上方那一点（控制柜局部坐标，11-18 从第 5 步镜头打射线量的）：第 5 步效果牌做成气泡指着它——11-18 用户截图圈了挂在主机配电柜门上的效果牌：「容易看不出是指向哪里，怕人误会」（第 1 条同一台主机、同一点）
  // 11-18 用户截图圈了柜子里面：「这一步的画面位置不好」——原来框到柜顶上 0.3 m、气泡上方 0.85 + 0.3 m，柜子挤在画面下沿、上半屏全是管子，镜头还从上往下看。
  //   改成和第 4 步（a4fxchl / a4fxchl2）一样框柜子和指令牌，只在主机筒体那一点上方留出气泡的地方（SHELL_TOP），柜子里的 W01P 在画面中间
  const SHELL = [-0.31, 0.44, -0.64], SHELL_TOP = [-0.31, 0.6, -0.64];
  VIEW.a4fxeff = () => ({ box: union(cabBox(c1, 0.08), ptBox(V(c1, SHELL_TOP), 0.12)), dir: [1, 0.2, -0.42], pad: 1.08 });
  VIEW.a4fxeffb = () => ({ box: union(cabBox(FBS[0], 0.08), cabBox(c1, 0.08), ptBox(V(c1, SHELL_TOP), 0.12)), dir: [1, 0.2, -0.32], pad: 1.08 });
  VIEW.a4pump5 = () => ({ box: union(pumpsBox(), ptBox(hzAt, 0.3), ptBox(dtAt, 0.35), ptBox(zhanAt, 0.4)), dir: LOW }); // ③ 第 7 步局部、全显示。11-18：原来 [0.4, 0.5, 1]
  // ③ 全局（a4-fx.js 的 fx.wide0；方案顶层 P.wide 补上以后用那个）：这一条涉及的几处一屏——两台主机和 1# 控制柜、冷冻泵、冷冻水总管、配电室原有集控箱和 4# 柜
  //   （方式二连 4# 柜旁的飞奕箱、1# 主机旁的飞奕箱）、3F / 4F 客房和温度计、楼外的云，连全局那几块位置牌；从南边看剖面（S_DIR）
  VIEW.a4fxwide = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.3), pumpsBox(), hdrBox(), cabBox(DDC, 0.2), cabBox(DUTY4, 0.2), ...(isNew() ? [cabBox(pbox, 0.2), cabBox(FBS[0], 0.2)] : []), roomsBox(), sensorBox(THREE, LIB, FLOORS), ptBox(CLOUD2, 0.9),
    ptBox(V(DDC, WT_DDC), 0.2), ptBox(V(c1, WT_CHL), 0.2), ptBox(WT_HDR, 0.2), ptBox(V(DUTY4, WT_D4), 0.2)), dir: S_DIR }); // 冷站合计那块牌也框进来（11-16 第二轮：首页嵌着框矮、③ 全显示改用 side 取景后，不框进来它出画面顶上、被 tidy 收掉；原来不框是怕镜头退太远，side 取景高了一半，泵照样够大）
  // ⑥
  // 主机一排的范围照 lib-row.js 的排法自己算（它的 view() 还把它默认的云位置框进去，本条的云不在那里）
  const chlBox6 = () => {
    const n = Math.max(1, Math.min(8, LIB.rowN ?? 2)), xs = n === 1 ? [CHLS[0].gx] : n === 2 ? CHLS.map((c) => c.gx) : [-5.2, -16.4];
    const b = box3([Math.min(...xs) - 1.3, 0, CHL_Z - 1.75], [Math.max(...xs) + 1.3, n >= 5 ? 3.7 : 3.2, CHL_Z + 1.5]);
    // 方式二：「飞奕箱 × n」牌挂在 1# 主机脚下，在这一排的最下沿之外；框往下多留一截，不然牌子落到讲解条后面被收起（照第 2 条的 rowViewB）
    if (isNew()) b.expandByPoint(new V3(b.max.x, b.min.y - b.getSize(new V3()).length() * 0.07, b.max.z));
    return b;
  };
  VIEW.a4row6 = () => ({ box: union(chlBox6(), prow.box(), prow.sysBox(), ptBox(CLOUD6, 0.45)), dir: [0.2, 0.3, 1] });
  VIEW.a4chl6 = () => ({ box: union(chlBox6(), ptBox(CLOUD6, 0.45)), dir: [0.2, 0.42, 1] });
  VIEW.a4pump6 = () => ({ box: union(prow.box(), prow.sysBox()), dir: [0.2, 0.5, 1] });
  VIEW.a4rooms6 = () => ({ box: union(rooms.box(), ptBox(CLOUD6R, 0.6)), dir: [0.15, 0.2, 1] });

  // ---------- ③ 演示的「牌子 → 产品 → 效果」指引（fx-guide.js；2026-11-17 12:1x 用户：「原理展示的表现 不够明显，得引导到是什么产品达到的这样的效果」） ----------
  //   讲产品动作的牌子拉橙色箭头落到那台产品上，主角描边发亮、别处淡一层：第 3 步 W01P（方式一主机柜门开着、方式二飞奕箱门开着），
  //   第 4 步 FQ24（方式一 4# 柜下部、方式二飞奕箱里）→ 变频器 → 冷冻泵；第 1、5 步现状 / 效果牌指到主机屏幕、冷冻泵、总管
  const pieceIn = (name, root) => (X.pieces?.[name] ?? []).find((g) => { for (let p = g; p; p = p.parent) if (p === root) return true; return false; }) ?? null;
  const W01P_O = pieceIn('W01P', c1.g), W01P_N = FBS[0] ? pieceIn('W01P', FBS[0].g) : null, FQ24_N = pieceIn('FQ24', pbox.g);
  if (!W01P_O || !W01P_N || !FQ24_N) console.warn('方案库 4 ③：没找到 W01P / 飞奕箱里的 FQ24，指引少画一段');
  const playing5 = () => S5() && ft() < TL.dur, step5i = (i) => playing5() && ft() >= TL.at[i] && ft() < TL.at[i + 1];
  const hdrBox = () => union(ptBox(sp('CS'), 0.12), ptBox(sp('EV'), 0.12));
  // ③ 全局里的弧线（a4-fx.js 的 TL.ddc / TL.wire）：第 1 步 原有集控箱 → 1# 主机、冷冻泵（黄色，和主机屏幕「控制权 原有集控」同色）；第 4 步 总管温度传感器 → FQ24（485，绿色）
  const ARC = { lift: 1.2, dots: 3, speed: TL.dotSpeed, opacity: 0.9, near: 0.06, far: 0.2 };
  const ddcTop = new V3(...V(DDC, [0, DDC.h, 0]));
  const ddcArcs = [V(c1, [0, c1.h, 0]), [hzAt[0], 1.2, PZ]].map((p) => link(SIG, ddcTop, new V3(...p), { ...ARC, color: '#ffc874' }));
  // 第 6 步全局：总管温度传感器 → FQ24 不再画飞过去的绿色弧线（11-18 用户问第 3 条「温度传感器测出来的数据是无线传递还是接线？」——是 485 接线，弧线看着像无线）：
  //   这一步两根 485 线叠一层一闪一闪的亮绿线，光点贴着线从总管跑到配电室（tick 里按 TL.wire）；FQ24 收到以后局部段光点再跑进 FQ24（TL.sen5）
  const WGLOW = new THREE.MeshBasicMaterial({ color: '#7dffa8', transparent: true, opacity: 0.9, toneMapped: false });
  const wglow = (pts) => Object.assign(pipe(G, pts, 0.01, GREEN), { material: WGLOW });
  const wireOn = () => inSpan(LIB, M, [TL.wire[0] - 0.3, TL.wire[1] + 0.4]);
  item(() => wireOn() && isOld(), B, ...senKeys.map((k) => wglow([...oOut(k), ...oBelow(k)])));
  item(() => wireOn() && isNew(), B, ...senKeys.map((k) => wglow(senPts(k))));
  const levers = duty4Sw.map((s) => s.lever).filter(Boolean);
  // ③ 第 2 步「本地 / 飞奕」旋钮高亮（11-17 用户：「这按钮变化，最好加一个高亮，人眼能够抓到」，截图里那圈黄的是「工频 / 变频」旋钮自带的黄色挡位牌，不是高亮）：
  //   旋钮外面一圈橙色亮环，镜头到位后脉动几下，旋钮 0.7 秒从「本地」转到「飞奕」，转完「飞奕」两个字底下亮一块橙色；这一步柜门上别的按钮被指引层蒙淡（fx-guide.js 的 hole）
  const HL_RING = new THREE.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const HL_TEXT = new THREE.MeshBasicMaterial({ color: '#ff9a3d', transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const knobHL3 = duty4Sw.filter((s) => s.lever && s.g).map((s) => { // ③ 用（④ 的是 bbx-bottom-2 的 knobHL，fq24-ctl.js 的 knobFocus）
    const p = s.lever.position;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0045, 10, 40), HL_RING);
    ring.position.set(p.x, p.y, 0.02);
    const txt = new THREE.Mesh(new THREE.PlaneGeometry(0.034, 0.017), HL_TEXT); // 「飞奕」挡位字在旋钮右下（ctrl-parts.js 的 pumpStation：XL + 0.03, R1 − 0.028），画在字后面（面板画布是透明的）
    txt.position.set(p.x + 0.03, p.y - 0.028, 0.0008);
    for (const m of [ring, txt]) (m.renderOrder = 6), (m.visible = false), s.g.add(m);
    return { ring, txt };
  });
  // 第 7 步「变频器调整」的牌：两台变频器中间顶上，气泡顶在两台变频器上（tick 里写设定 / 输出）
  const vfdTag5 = item(() => at5('a4vfdFx') && ft() >= TL.at[S4.vfd] && ft() < TL.at[S4.slow], B, d4tag(X.tag(DUTY4.g, '', [0, L.vfdTop + 0.045, L.vfdFront + 0.02], TG)));
  const vfdG = () => (X.pieces['变频器'] ?? []).filter((g) => { for (let o = g; o; o = o.parent) if (o === DUTY4.g) return true; return false; });
  const vfdPorts = () => union(ptBox(V(DUTY4, [VX[0], PY485, PZ485]), 0.035), ptBox(V(DUTY4, [VX[1], PY485, PZ485]), 0.035)); // 两台变频器底下的 485 口
  const TG485 = `${TG} tag-485`;
  const l485o = item(() => at5('a4fxchl', 'a4fxeff') && isOld() && ft() >= TL.hand[0] && ft() < TL.at[S4.pump], B, X.tag(c1.g, '485', CH[0].at485, TG485));
  const l485n = NB485[0] && item(() => at5('a4fxchl2', 'a4fxeffb') && isNew() && ft() >= TL.hand[0] && ft() < TL.at[S4.pump], B, X.tag(FBS[0].g, '485', NB485[0].at485, TG485));
  const guide = createGuide(ctx)
    .arrow(() => step5i(S4.ddc) && at5('a4fx5'), out7Fx, () => CH[0].scr.mesh) // 第 1 步局部：「出水 7 ℃」→ 主机控制柜门上的屏幕
    // 冷冻泵、总管不是我们的产品：牌子只做气泡贴上去、不发浅蓝光（照第 3 条，11-18）。pumpsBox / hdrBox 是范围框，本来就不发光，这里写明白，以后换成三维件也不会亮
    .arrow(() => step5i(S4.ddc) && at5('a4fx5'), pumpTag, pumpsBox, { glow: false })
    .arrow(() => step5i(S4.ddc) && at5('a4fx5'), dtTag, hdrBox, { glow: false })
    .arrow(() => step5i(S4.knob) && at5('a4knob') && ft() > TL.knobOn, tSw, () => levers[0]) // 第 2 步局部：旋钮牌 → 两个「本地 / 飞奕」旋钮（镜头一到就出）
    .arrow(() => step5i(S4.knob) && at5('a4knob') && ft() > TL.knobOn, tSw, () => levers[1])
    .focus(() => step5i(S4.knob) && at5('a4knob') && ft() > TL.knobOn, levers, { glow: false, hole: 14, box: false }) // 不描框：旋钮自己的亮环就是高亮
    .arrow(() => ((step5i(S4.down) && at5('a4fxchl') && ft() >= TL.hand[0]) || (step5i(S4.eff) && at5('a4fxeff'))) && isOld(), cmdOld5, () => W01P_O) // 第 5 步也顶在 W01P 上（照第 1 条，11-18 自查：原来第 5 步挂回主机配电柜门上） // 第 4 步局部：指令牌 → W01P
    .arrow(() => ((step5i(S4.down) && at5('a4fxchl2') && ft() >= TL.hand[0]) || (step5i(S4.eff) && at5('a4fxeffb'))) && isNew(), cmdNew5, () => W01P_N)
    .focus(() => ((step5i(S4.down) && at5('a4fxchl') && ft() >= TL.hand[0]) || (step5i(S4.eff) && at5('a4fxeff'))) && isOld(), [W01P_O].filter(Boolean))
    .focus(() => ((step5i(S4.down) && at5('a4fxchl2') && ft() >= TL.hand[0]) || (step5i(S4.eff) && at5('a4fxeffb'))) && isNew(), [W01P_N].filter(Boolean))
    .arrow(() => step5i(S4.eff) && at5('a4fxeff', 'a4fxeffb'), kw5, () => V(c1, SHELL), { glow: false, dim: false }) // 这一步画面不蒙白（照第 1 条，11-18）。第 5 步：效果牌做成气泡贴在 1# 主机上（负荷、功率跟着降；11-18 起，原来是 W01P → 柜旁效果牌的箭头）
    .arrow(() => step5i(S4.pump) && at5('a4q4w5') && isOld(), () => (ft() < TL.sen5[1] ? sensO : vfdO), () => q4) // 第 6 步局部：温度传感器 → FQ24 牌 → FQ24
    .arrow(() => step5i(S4.pump) && at5('a4link5') && isNew(), () => (ft() < TL.sen5[1] ? sensN : vfdN), () => FQ24_N)
    .focus(() => step5i(S4.pump) && at5('a4q4w5') && isOld(), [q4].filter(Boolean))
    .focus(() => step5i(S4.pump) && at5('a4link5') && isNew(), [FQ24_N].filter(Boolean))
    // 第 7 步「变频器调整」（11-18 照第 3 条拆出来）：变频器牌做成气泡顶在两台变频器上（变频器是客户原有的，不发光）
    .arrow(() => step5i(S4.vfd) && at5('a4vfdFx'), vfdTag5, () => vfdG()[0], { glow: false })
    .arrow(() => step5i(S4.vfd) && at5('a4vfdFx'), vfdTag5, () => vfdG()[1], { glow: false })
    // ① 原本状态看冷冻泵那一站：泵牌、温差牌做成气泡贴在泵、总管上（11-18 用户看第 3 条：「其实根本看不到标签……用户现找着理解比较难」）
    .arrow(() => LIB.open && LIB.stage === 1 && LIB.plan?.mode === M && camIn('a4pumps'), pumpTag, pumpsBox, { glow: false })
    .arrow(() => LIB.open && LIB.stage === 1 && LIB.plan?.mode === M && camIn('a4pumps'), dtTag, hdrBox, { glow: false })
    .arrow(() => wideAt(S4.slow) && isOld(), pdOld, pumpWide) // 第 7 步全局：配电室写着 FQ24 那块 → 泵旁那块（FQ24 关在柜里，全局里只剩几个像素）
    .arrow(() => wideAt(S4.slow) && isNew(), pdNew, pumpWide)
    // 第 7 步局部：泵旁效果牌 → 冷冻泵（降频、温差回升）。dim false：这一步讲的是泵转慢，画面不蒙白（照第 5 步、第 3 条，11-18 用户：「为什么页面整体漂白？」）
    .arrow(() => step5i(S4.slow) && at5('a4pump5'), pumpTag, pumpsBox, { dash: () => ft() < TL.pump[1], glow: false, dim: false })
    .arrow(() => step5i(S4.slow) && at5('a4pump5'), dtTag, hdrBox, { glow: false, dim: false })
    .focus(() => step5i(S4.slow) && at5('a4pump5'), pumpsBox, { glow: false, dim: false });

  // =====================================================================================================
  // 方案
  // =====================================================================================================
  const W01P_KEYS = ['rail1', 'w1', 'ant1', 'rail2', 'w2', 'ant2']; // 不用 w1w / w2w（那根是 W01P 直接接主控板，本条经 WTEE）
  const DOOR_TXT = '线穿过门软管接到门背面：蓝线接「工频 / 变频」旋钮和启动按钮，红线接「本地 / 飞奕」旋钮';
  // ④ 预设与安装（2026-11-17 晚照第 2 条 a2.js：第 1 步总览「要装 6 处」，之后每步开头「第 N 处｜」，旋钮之后最后一步「6 处都装好」上云）
  //   ① ② 两台主机（方式一主机控制柜里、方式二主机旁的飞奕箱）、③ 配电室（4# 柜下部 / 4# 柜旁的飞奕箱；方式二 4# 柜只进线、拨旋钮，不单算一处）、
  //   ④ 冷冻水总管（两支温度传感器，传感器的线算这一处）、⑤ ⑥ 3F、4F 客房。装的顺序不改，最后回第 3 处拨旋钮（只回跳这一次）
  const siteStep = (n, st) => ({ ...st, text: `第 ${n} 处｜${st.text}` }); // 全角竖线：plan-library.js 安装进度卡的正则只认全角
  const sensorStep = { text: '冷冻水供水、回水总管各装一支温度传感器（进回水温度 + 变送器，一个水系统一套）', show: ['tCS', 'tEV'], cam: 'a4hdr', at: 'B1 机房', doors: [], phase: '总管装温度传感器' };
  // 客房两步照第 2 条（a2-rooms.js 的 roomSteps，11-17 下午）：先在 3F 对比卡前选一种、点「确认」，再装 3F 那台（4F 一起装上，不另讲）
  const ROOM_STEPS = roomSteps([], '第 5、6 处｜');
  const knobStep = { text: '关上 4# 柜门，两个旋钮打到「飞奕」：FQ24 存好变频器原参数后接管；打回「本地」照旧，原有集控留作备用', show: ['knobOn'], cam: 'a4door', at: 'B1 配电室', doors: [], phase: '旋钮打到「飞奕」' };
  const ovOn = () => LIB.stage === 4 && LIB.plan?.mode === M && LIB.anim?.has('a4ov');
  {
    const wp = new V3();
    c2.g.getWorldPosition(wp);
    const OV12 = [wp.x - 3.2, wp.y + 2.7, wp.z]; // 11-18 从 + 1.5 抬到 + 2.7：一屏 6 处时和「③ 4# 柜下部」那块叠在一起（截图核过）； 两台主机合一块牌（照 a2.js：一屏里两台主机挨着，两块牌怎么摆都压主机名）
    const NOTE = `${TG} tag-note`;
    item(() => ovOn() && isOld(), B, X.tag(world, loc(`${B1} · 1#、2# 主机控制柜里面`, '<b>①</b> <b>②</b> 各一套 W01P + WTEE + 30W开关电源'), OV12, NOTE));
    item(() => ovOn() && isNew(), B, X.tag(world, loc(`${B1} · 1#、2# 主机旁边的飞奕箱里`, '<b>①</b> <b>②</b> 各一套 W01P + WTEE + 30W开关电源'), OV12, NOTE));
    item(() => ovOn() && isOld(), B, X.tag(DUTY4.g, loc(`${PD} · 4# 柜下部`, '<b>③</b> FQ24 + 75W开关电源'), [0, -0.3, 0], NOTE)); // 挂到柜子下面（11-18：原来在柜顶上方，6 处一屏时和 ① ② 那块叠在一起）
    item(() => ovOn() && isNew(), B, X.tag(world, loc(`${PD} · 4# 柜旁的飞奕箱`, '<b>③</b> FQ24 + 75W开关电源'), V(pbox, [0, -0.45, 0]), NOTE)); // 同上，挂到箱子下面；挂在 world 上：总览时箱子还没挂（pbox.g 藏着），挂在箱子上这块牌一直不出（11-18 查出）
    item(() => ovOn(), B, X.tag(world, loc(`${B1} · 冷冻水供水、回水总管`, '<b>④</b> 温度传感器 × 2'), [WT_HDR[0], WT_HDR[1] + 1.3, WT_HDR[2]], NOTE)); // 抬高 1.3 m：原来正压在总管两圈浅蓝环上（11-18）
    item(() => ovOn(), B, X.tag(world, loc('3F 客房 · 床头右边墙上', '<b>⑤</b> 4G 温湿度'), [-10.2, FLOORS[2] + 1.15, -2.95], NOTE)); // 客房的牌挂到床脚这一头、两层之间（照 a2.js）
    item(() => ovOn(), B, X.tag(world, loc('4F 客房 · 床头右边墙上', '<b>⑥</b> 4G 温湿度'), [-10.2, FLOORS[3] + 1.15, -2.95], NOTE));
    // 总管上两圈环、两间客房温度计的位置：只在总览出的浅蓝占位（② 现场预设没有这几块）
    const RING_M = new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    OVT.rings = senKeys.map((k) => { const p = sp(k), m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 28, 1, true), RING_M);
      m.rotation.z = Math.PI / 2; m.position.set(p[0], p[1] - 0.11, p[2]); m.scale.setScalar(2.2); world.add(m); return m; }); // 6 处一屏镜头远，放大 2.2 倍才看得出
    const ROOM_M = new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
    OVT.rooms = [2, 3].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), ROOM_M); SIG.add(m); return m; }); // 挂在 SIG（云、飞线那一层）：放在 world 里会被楼上的虚化一起藏掉
    item(() => !!ctx.ovNow?.(), B, ...OVT.rings, ...OVT.rooms);
    for (const m of [...OVT.rings, ...OVT.rooms]) ctx.ovSpot?.(m, { xray: true });
    // 总览把要装的地方指准（11-18 用户看第 3 条：「柜门闪容易误会成是新装柜子呢，温度计没有高亮的地方没突出出来」，照第 3 条）：
    //   不闪柜子（plan.ovCabBlink false）；安装位换浅蓝一亮一暗，柜里的透过柜门看得见——方式一两台主机控制柜里的空位（lib-a.js 的 W01[i].spot）、4# 柜里的空位，
    //   方式二两个主机飞奕箱、配电室飞奕箱的预留位（a1-box.js / 上面 nspot），总管两圈环，两间客房温度计的位置
    const ovLive = () => ovOn() && !LIB.installWide;
    //   第 4 条 6 处一屏，B1 那 3 处（两台主机、4# 柜、总管）在画面里挤在一起，做成气泡都挪到安装位正上方会叠成一团（11-18 截图核过）：
    //   B1 的编号牌照原来的位置（原来就排开了），只靠浅蓝占位标出装在哪；客房两处离得远，做成气泡指着温度计的位置
    //   客房两处做成气泡也试过：两层客房上下挨着，4F 那块气泡顶到画面最上沿、压在安装进度卡底下，3F 那块挪到 4F 的位置，反而看错（11-18 截图核过），也不做气泡
    void ovLive;
  }
  // 总览镜头（④ 第 1 步云还没装，不框云；照 a2.js 的 b2inst0）：两台主机和控制柜（方式二两个主机飞奕箱）、配电室 4# 柜（方式二连飞奕箱）、总管、两间客房，从南边看剖面
  VIEW.a4inst0 = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.3), cabBox(c2, 0.3), ...(isNew() ? [cabBox(FBS[0], 0.35), cabBox(FBS[1], 0.35), cabBox(pbox, 0.2)] : []), cabBox(DUTY4, 0.2), hdrBox(), roomsBox(), sensorBox(THREE, LIB, FLOORS)), dir: S_DIR, pad: 1.06 });
  const OV_STEP = (way) => ({ text: way === 'new' ? '这一条要装 6 处：两台主机旁、配电室各挂飞奕箱，总管装温度传感器，两间客房装温度计；一步步看' : '这一条要装 6 处：两台主机柜里加 W01P，4# 柜加 FQ24，总管装传感器，两间客房装温度计；一步步看',
    show: ['a4ov'], cam: 'a4inst0', doors: [], phase: '先看全楼：要装 6 处' });
  const HIDE6 = ['q4d', 'tCS', 'tEV', 'knobOn']; // ⑥ 换成一排一排的：配电室里装好的东西、总管上的传感器先收起
  plan = {
    ovCabBlink: false, // ④ 总览不闪原有柜子（看上面 OVT 的浅蓝占位 + 气泡）
    blinkMore: () => ADDED, // ② 跟着一起闪（lib-a.js 的 blinkList）
    v2: true,
    wide: 'a4fxwide', // 全局镜头（④ 换地方先看全局、③ 演示的全局段都用这一个；plan-library.js 的 installWide / wideOf，11-17） 主机和控制柜、冷冻泵、总管、配电室原有集控箱和 4# 柜（方式二连两个飞奕箱）、客房、楼外的云一屏（上面 VIEW.a4fxwide）
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: '主机 + 水泵',
    fxFlow: 0.8,
    cloudAt: CLOUD2,
    roles: {
      W01P: '485 经 WTEE 三通和原有集控一起接主机主控板，按房间温度远程调出水温度；自带 4G 上云。每台主机一个：方式一装进主机自己控制柜的下部，方式二装在这台主机旁边新加的飞奕箱里',
      '30W开关电源': '导轨电源，220V 转 24V，只给同一台主机的 W01P 供电。每台主机一个：方式一装在主机控制柜下部、W01P 旁边，方式二装在这台主机的飞奕箱里',
      '4G温湿度': SENSOR.wired.role,
      '4G低功耗温湿度': SENSOR.battery.role,
      FQ24: '顶上「下行」485 口手拉手接冷冻泵 1#、2# 两台变频器，按供回水温差调水泵频率；下面 4 个插板接柜门上的「工频 / 变频」旋钮和启停按钮，「本地 / 飞奕」旋钮切谁说了算；每 2 台水泵一个。方式一装进客户原有 4# 柜下面那根导轨左头（和 75W开关电源挨着），方式二装进 4# 柜旁边新加的飞奕箱',
      '温度传感器': '冷冻水供水、回水总管各一支，测温差（进回水温度 + 变送器）；选 485 输出款，和两台变频器一起手拉手接 FQ24「下行」',
    },
    // 室内温度计二选一（2026-11-16 用户，默认 4G低功耗电池款；照第 2 条，a2-rooms.js 的 useSensor）：两种装法都能选，选了电池款客房那几步、讲解跟着换
    pick: sensorPick((P, key) => useSensor(P, key, LIB.way), LIB), // ②④ 两种都挂在墙上比（对比卡），讲解不分款；从 ④ 安装起按选的那款
    gap: 'WTEE 三通转换器原文没写（照 04 号「控制系统并存」画，待核，不进清单）；FQ24 怎么上云，原文没写，待核；旋钮在「本地」时原有集控还能不能控水泵，待核。',
    stages: {
      1: { say: '原有集控箱（DDC）管着主机和水泵：出水常年 7 ℃、冷冻泵一直 50 Hz，客房其实已经够凉。', keys: ['a4rooms', 'ddc1'], doors: [], cam: 'a4ddc', quiet: true,
        tour: [{ label: '原有集控箱', cam: 'a4ddc', hold: 3.2 }, { label: '主机', cam: 'a4chl', hold: 3.0 }, { label: '客房', cam: 'rooms', hold: 3.0 }, { label: '水泵', cam: 'a4pumps' }] },
      2: { say: '现成能用的：主控板和变频器的 485 口、4# 柜门按钮、柜子下部空位和 X0 端子；客房两种温度计挂上比一比，选一种。', keys: ['has485', 'w1spot', 'pre485', 'a4btn', 'vfd485', 'q4spot', 'rsock'], doors: ['c1'], quiet: true,
        tour: [{ label: '主机 485 口', cam: 'in1', hold: 3.2 }, { label: '4# 柜门按钮', cam: 'a4door2', hold: 3.4 }, { label: '4# 柜 · 485 口和下面的空位', cam: 'a4vfdO', hold: 3.6 }, { label: '客房 · 两种温度计选一种', cam: 'a4sock' }] },
      3: { say: '产品装进原有柜子的下部：主机控制柜 W01P、4# 柜 FQ24，各配开关电源；客房 4G 温湿度、总管温度传感器。',
        keys: [...W01P_KEYS, 'wt1', 'wt2', 'q4', 'q4p', 'q4w', 'q4c', 'q4d', 'tCS', 'tEV', 'q4cs', 'q4ev', 'r1', 'r1p', 'r2', 'r2p', 'rrule', 'rrec'], doors: ['c1', 'c2'], cam: 'rec1', quiet: true,
        tour: [{ label: 'W01P · 主机控制柜', cam: 'rec1', hold: 3.4 }, { label: 'FQ24 · 4# 柜', cam: 'a4q4rec', hold: 3.4 }, { label: '过门 · 接柜门按钮', cam: 'a4door3', hold: 3.8 }, { label: '温度计 · 客房（两种选一）', cam: 'a4rm3', hold: 3.0 }, { label: '温度传感器 · 总管', cam: 'a4hdr' }] },
      4: { say: '跟着「下一步」一步步装。', quiet: true, cloudScale: 3.2 },
      5: { say: FX4_HOME_SAY, keys: ['cloud'], doors: [], cam: 'a4pump5', fx: true, quiet: true, hideUplink: true, cloudScale: 2.0 }, // ③ 全显示看水泵、温差、冷站合计；分步演示的每步镜头在 a4-fx.js
      //   两种装法全显示同一个镜头（11-16 自查试过方式二把 1# 主机和飞奕箱也框进来：主机、水泵隔着七八米，讲解条又高，三维只剩二百来像素，功率、温差、冷站合计三块牌叠成一团，退回来了）
      6: { say: '点 − / + 改台数，画面和清单跟着变；每 2 台泵的原有变频柜里加装 FQ24 + 75W开关电源。', keys: ['cloud'], hide: [...HIDE6, 'q4', 'q4p', 'q4w', 'q4c', 'q4cs', 'q4ev'], roomRow: true, doors: ['c1', 'c2'], cam: 'a4row6', row: true, quiet: true, hideUplink: true, cloudAt: CLOUD6, cloudScale: 2.4 },
    },
    ways: [
      { key: 'old', name: '原有柜子里加装', steps: [
        OV_STEP('old'),
        // 11-18 照第 1 条（a1.js，第 1 条照第 2 条 OLD_STEPS）：卡导轨、挂 W01P + 30W开关电源、接电一句话说完，话和第 1 条一字不差（本条原来就是一步，只是话没说接线）
        siteStep(1, { text: '打开 1# 主机控制柜，下部空位卡导轨、挂上 W01P 和 30W开关电源，再接线：原有端子排 220V → 电源 → 24V → W01P', show: ['rail1', 'w1'], cam: 'in1lo', at: 'B1 机房', doors: ['c1'], phase: '卡装 W01P + 30W开关电源，接电' }),
        siteStep(1, { text: 'W01P 左边装 WTEE 三通转换器：主控板、原有集控箱、W01P 三路 485 线都接它，原有集控照常能读主机', show: ['wt1'], cam: 'a4wt', at: 'B1 机房', doors: ['c1'], hand: true, phase: '装 WTEE 三通转换器' }),
        siteStep(1, { text: '柜顶装 4G 吸盘天线，天线线沿柜壁引到 W01P；通电后 W01P 指示灯亮', show: ['ant1'], cam: 'ant1v', at: 'B1 机房', doors: ['c1'], phase: '装 4G 天线，通电' }),
        siteStep(2, { text: '2# 主机同样在控制柜下部装一套：导轨、W01P + 30W开关电源、WTEE、4G 天线', show: ['rail2', 'w2', 'wt2', 'ant2'], cam: 'in2lo', at: 'B1 机房', doors: ['c1', 'c2'], phase: '2# 主机同样一套' }),
        // 11-18 照第 1、3 条：卡装产品和接电并成一步，先卡好两件、再一根根接线（lib-a.js sharedTick：产品卡好了再长线）；镜头用接电那步的 a4q4p，原来卡装那步的 a4q4 去掉
        siteStep(3, { text: '打开配电室 4# 变频器柜，下面导轨左头卡上 FQ24（冷冻泵 1#、2# 共用）和 75W开关电源，再接线：原有 X0 端子 220V → 电源 → 24V → FQ24', show: ['q4', 'q4p'], cam: 'a4q4p', at: 'B1 配电室', doors: ['duty4'], phase: '卡装 FQ24 + 75W开关电源，接电' }),
        siteStep(3, { text: '接 485：FQ24 顶上「下行」Y X 进左边竖线槽，手拉手接 1#、2# 变频器', show: ['q4w'], cam: 'a4q4w', at: 'B1 配电室', doors: ['duty4'], phase: '接 485 线' }),
        siteStep(3, { text: '接柜门按钮：FQ24 下面 4 块插板（旋钮 × 2、启停 × 2）的线沿线槽走到左边，准备过门', show: ['q4c'], cam: 'a4q4c', at: 'B1 配电室', doors: ['duty4'], phase: 'FQ24 插板出线' }),
        siteStep(3, { text: DOOR_TXT, show: ['q4d'], cam: 'a4door3', at: 'B1 配电室', doors: ['duty4'], phase: '过门接柜门按钮' }),
        siteStep(4, sensorStep),
        siteStep(4, { text: '两支温度传感器（485 输出）的线沿顶板拉进 4# 柜，并到下行 485 上，和变频器一起接 FQ24「下行」Y X', show: ['q4cs', 'q4ev'], cam: 'a4wires', at: 'B1 配电室', pt: () => V(DUTY4, [0, CHT, 0]), doors: ['duty4'], phase: '传感器线拉进 4# 柜' }),
        ...ROOM_STEPS,
        siteStep(3, knobStep),
        { text: '6 处都装好：W01P、4G 温度计经 4G 连到楼外的飞奕云平台，FQ24 按温差调冷冻泵', show: ['cloud'], cam: 'a4up', at: '楼外 · 飞奕云平台', pt: CLOUD2, doors: [], phase: '通电上云' },
      ] },
      { key: 'new', name: '新加飞奕箱', steps: [
        OV_STEP('new'),
        siteStep(1, { text: '1# 主机控制柜旁边挂一个飞奕箱，和原有柜子排成一排；一台主机一个，原有柜子里只走线', show: [P('b1')], cam: P('box'), at: 'B1 机房', doors: [], phase: '挂飞奕箱' }),
        siteStep(1, { text: '打开飞奕箱，导轨上卡 30W开关电源 × 1 + W01P × 1（这台主机专用）', show: [P('i1')], cam: P('in'), at: 'B1 机房', doors: [P('1')], phase: '箱里卡装 30W开关电源 + W01P' }),
        siteStep(1, { text: '接电：220V 从旁边 1# 主机控制柜引进箱底，经 30W开关电源转成 24V 给 W01P 供电', show: [P('p1')], cam: P('in'), at: 'B1 机房', doors: [P('1')], phase: '接电 220V → 24V' }),
        siteStep(1, { text: '拉 485 线（绿）：从 1# 主机控制柜主控板的 485 口沿线槽走，穿过侧板进旁边的飞奕箱', show: [P('w1')], cam: P('485a'), at: 'B1 机房', doors: ['c1'], hand: true, phase: '拉 485 线' }),
        siteStep(1, { text: '箱里装 WTEE 三通转换器：主控板、原有集控箱、W01P 三路 485 线都接它，原有集控照常能读主机', show: [WB_KEY(1)], cam: P('in'), at: 'B1 机房', doors: [P('1')], phase: '箱里装 WTEE' }),
        siteStep(1, { text: 'W01P 的天线线从箱顶穿出去，接 4G 吸盘天线；通电后指示灯亮', show: [P('a1')], cam: P('ant'), at: 'B1 机房', doors: [P('1')], phase: '装 4G 天线，通电' }),
        siteStep(2, { text: '2# 主机同样一套：控制柜旁边挂飞奕箱，30W开关电源 + W01P、WTEE、220V、485 线、4G 天线', show: [P('b2'), P('i2'), P('p2'), P('w2'), WB_KEY(2), P('a2')], cam: P('2'), at: 'B1 机房', doors: [P('2')], phase: '2# 主机同样一套' }),
        siteStep(3, { text: '配电室西墙、4# 柜南边的预留位挂一个飞奕箱，和 4# 柜、原有集控箱排成一排', show: ['pbBox'], cam: 'a4hang', at: 'B1 配电室', doors: ['pbox'], phase: '配电室挂飞奕箱' }),
        siteStep(3, { text: '箱里上面导轨卡上空气开关、75W开关电源、FQ24（冷冻泵 1#、2# 共用），下面导轨装端子 X2', show: ['a4pb'], cam: 'a4boxIn', at: 'B1 配电室', doors: ['pbox'], phase: '箱里卡装产品' }),
        siteStep(3, { text: '接电：220V 从 4# 柜引进箱底空气开关、接 75W开关电源，电源出 24V（红 +、黑 −）接 FQ24 顶上 DC24V', show: ['a4ppw'], cam: 'a4boxIn', at: 'B1 配电室', doors: ['pbox'], phase: '接电 220V → 24V' }),
        siteStep(3, { text: '接 485：FQ24 顶上「下行」Y X 从箱顶拉进 4# 柜，手拉手接 2#、1# 变频器', show: ['pbw'], cam: 'a4link', at: 'B1 配电室', doors: ['pbox', 'duty4'], phase: '接 485 线' }),
        siteStep(3, { text: '接柜门按钮（箱里）：FQ24 下面 4 块插板（旋钮 × 2、启停 × 2）的线接到端子 X2，并成一根 8 芯控制线出箱', show: ['a4nb'], cam: 'a4nBoxCtl', at: 'B1 配电室', doors: ['pbox'], phase: '箱里接 X2 控制线' }),
        siteStep(3, { text: '拉控制线：8 芯线出箱后顺墙往北、用管卡固定，从 4# 柜南侧板的格兰头进柜', show: ['a4nc'], cam: 'a4nCab', at: 'B1 配电室', doors: [], phase: '拉控制线进 4# 柜' }),
        siteStep(3, { text: DOOR_TXT, show: ['q4d'], cam: 'a4door3', at: 'B1 配电室', doors: ['duty4'], phase: '过门接柜门按钮' }),
        siteStep(4, sensorStep),
        siteStep(4, { text: '两支温度传感器（485 输出）的线沿顶板拉回飞奕箱，并到下行 485 上，和变频器一起接 FQ24「下行」Y X', show: ['tCSw', 'tEVw'], cam: 'a4wires2', at: 'B1 配电室', pt: () => V(pbox, [0, 0.46, 0]), doors: ['pbox'], phase: '传感器线拉回飞奕箱' }),
        ...ROOM_STEPS,
        siteStep(3, knobStep),
        { text: '6 处都装好：飞奕箱里的 W01P、4G 温度计经 4G 连到楼外的飞奕云平台，FQ24 按温差调冷冻泵', show: ['cloud'], cam: 'a4up2', at: '楼外 · 飞奕云平台', pt: CLOUD2, doors: [], phase: '通电上云' },
      ], stages: {
        2: { say: '现成能用的：主控板、变频器的 485 口，4# 柜门按钮，主机柜旁、4# 柜旁的挂箱位；客房两种温度计比一比。', keys: ['has485', 'pre485', 'a4btn', 'vfd485', P('spot'), 'nspot', 'rsock'],
          tour: [{ label: '主机 485 口', cam: 'in1', hold: 3.2 }, { label: '主机旁 · 箱位', cam: P('spot'), hold: 3.2 }, { label: '4# 柜门按钮', cam: 'a4door2', hold: 3.4 }, { label: '变频器 485 口', cam: 'a4vfd', hold: 3.2 }, { label: '4# 柜旁 · 箱位', cam: 'a4spot', hold: 3.2 }, { label: '客房 · 两种温度计选一种', cam: 'a4sock' }] },
        3: { say: '新加飞奕箱：每台主机旁一个装 W01P，4# 柜旁一个装 FQ24，原有柜子只走线；客房、总管照装。',
          keys: [P('b1'), P('i1'), P('p1'), P('w1'), WB_KEY(1), P('a1'), P('b2'), P('i2'), P('p2'), P('w2'), WB_KEY(2), P('a2'), 'pbBox', 'a4pb', 'a4ppw', 'pbw', 'a4nb', 'a4nc', 'q4d', 'tCS', 'tEV', 'tCSw', 'tEVw', 'r1', 'r1p', 'r2', 'r2p', 'rrule', 'rrec'],
          doors: [P('1'), P('2')], cam: P('all'),
          tour: [{ label: '主机飞奕箱 × 2', cam: P('all'), hold: 3.6 }, { label: '1# 飞奕箱', cam: P('rec'), hold: 3.6 }, { label: '主机柜只走线', cam: P('c1'), hold: 3.2 }, { label: '4# 柜旁飞奕箱', cam: 'a4box', hold: 3.4 }, { label: '客房温度计（两种选一）', cam: 'a4rm3', hold: 3.0 }, { label: '总管温度传感器', cam: 'a4hdr' }] },
        6: { say: '点 − / + 改台数，画面和清单跟着变；每台主机旁一个飞奕箱，每 2 台泵一个飞奕箱。', hide: [...HIDE6, 'pbBox', 'a4pb', 'a4ppw', 'pbw', 'a4nb', 'a4nc', 'tCSw', 'tEVw'], doors: [] },
      }, fx: fx4Way('new') }, // ③ 方式二只换步骤表（a4-fx.js）
    ],
    fx: fx4('旋钮打到「飞奕」→ 飞奕接管（原有集控保留做备用）：W01P 把出水从 7 调到 9 ℃，FQ24 把冷冻泵从 50 降到 40 Hz', { out: '9.0 ℃', load: '52 %', hi: true }), // ③ 分步演示：步骤表、对比条（a4-fx.js）
    calc: [
      { key: 'chillers', label: '主机台数', def: 2, min: 1, max: 8, cam: 'a4chl6' },
      { key: 'rooms', label: '典型房间数', def: 2, min: 1, max: 8, cam: 'a4rooms6' },
      { key: 'pumps', label: '带变频器的水泵台数', def: 2, min: 1, max: PUMP_MAX, cam: 'a4pump6' },
      { key: 'systems', label: '水系统个数', def: 1, min: 1, max: SYS_MAX, cam: 'a4pump6' },
    ],
    // 交付清单（口径照第 1、3 条）：方式一 每 2 台泵一个原有变频柜，每柜一个 75W开关电源（空气开关用柜里原有的）；
    //   方式二 每台主机一个标准箱（30W开关电源 + W01P），每 2 台泵一个飞奕箱（空气开关 + 75W开关电源 + FQ24）。两种装法最后都加飞奕云平台、小程序（一起交付，不是产品库型号）
    bom: (v, way, pick) => {
      const f = Math.ceil(v.pumps / 2);
      const room = [sensorOf(pick).id, v.rooms, '每个典型房间装一个']; // 选的哪种温度计就是哪种（默认 4G低功耗温湿度）
      const sen = ['温度传感器', v.systems * 2, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）'];
      const soft = [['飞奕云平台', 1, '飞奕管理平台，一起交付'], ['小程序', 1, '飞奕小程序，一起交付']];
      if (way === 'new') {
        return [
          ['飞奕标准箱（外箱）', v.chillers, '每台主机一个（箱里装 30W开关电源 + W01P）'], // 11-17：叫法和 3D 牌子、首页清单一致（首页价格键照旧「标准箱」「飞奕箱」）
          ['30W开关电源', v.chillers, '每台主机一个'],
          ['W01P', v.chillers, '每台主机一个'],
          room,
          ['飞奕箱（外箱）', f, '每 2 台水泵一个（箱里装空气开关 + 75W开关电源 + FQ24）'],
          ['空气开关', f, '每个飞奕箱一个'],
          ['75W开关电源', f, '每个飞奕箱一个（给 FQ24 供电）'],
          ['FQ24', f, '每 2 台水泵一个'],
          sen, ...soft,
        ];
      }
      return [
        ['W01P', v.chillers, '每台主机一个（装进原有主机控制柜）'],
        ['30W开关电源', v.chillers, '每台主机一个（给 W01P 供电）'],
        room,
        ['FQ24', f, '每 2 台水泵一个（装进原有变频柜）'],
        ['75W开关电源', f, '每个装了 FQ24 的原有变频柜一个（空气开关用柜里原有的，不另配）'],
        sen, ...soft,
      ];
    },
  };

  // =====================================================================================================
  // 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉）
  // =====================================================================================================
  // 巡看 / 安装时每个镜头开哪几扇门（②③⑤ 一块里要看好几处，stages[n].doors 只管进这一块时的样子）
  const MY_DOORS = { c1, c2, duty4: DUTY4, pbox, ddc: DDC, [P('1')]: FBS[0], [P('2')]: FBS[1] };
  const DOORS_AT = {
    in1: ['c1'], rec1: ['c1', 'c2'], a4vfd: ['duty4'], a4vfdO: ['duty4'], a4q4rec: ['duty4'], a4door3: ['duty4'], a4q4w5: ['duty4'], a4vfdFx: ['duty4'],
    [P('all')]: [P('1'), P('2')], [P('rec')]: [P('1'), P('2')], [P('c1')]: ['c1'], a4box: ['pbox'], a4link: ['pbox', 'duty4'], a4link5: ['pbox', 'duty4'], a4fxchl: ['c1'], a4fxchl2: [P('1')], a4fxeff: ['c1'], a4fxeffb: [P('1')],
  };
  // 镜头在配电室这边（从东往西看 4# 柜、飞奕箱）时，镜头要退到 2# 主机那么远才框得下，这一带的水管正好横在镜头前面：冷冻水供、回水总管（照第 3 条），
  //   还有 2# 主机的几根支管（x −15.3～−14.7；本条保留区里有主机，它们没被虚化）。这几站先收起
  //   看主机控制柜、主机飞奕箱的那些镜头（从东北 / 东南边看）也一样：冷冻水供、回水两根总管（r 0.11，整根是一个网格，本条要留着它装温度传感器，没法只虚化一段）
  //   正好从镜头前面斜穿过去（第 1、2 条的保留区里没有总管，它们是虚化的），这几站也先收起
  let pipesA = null, pipesB = null, hidA = false, hidB = false; // A：两根总管；B：2# 主机的支管
  //   两台主机自己也一样（连机座、控制柜、配电柜、方式二旁边的飞奕箱和箱外的线）：⑤ 讲解条占了下半屏，要退到七八米、十来米外才框得下 4# 柜和飞奕箱，
  //   镜头正好退到 2# 主机旁边、1# 主机头顶上，它们的一角露在画面右下（11-16 大脑走查）。这几站里主机不是要看的东西，先收起
  const chlAll = [0, 1].flatMap((i) => [CHLS[i]?.g, CHLS[i]?.plinth, W01[i]?.cc.g, W01[i]?.C?.pc?.g]).filter(Boolean);
  let hidC = false;
  //   11-17（第二轮互查）：原来一换到配电室那几站就整批收起，可镜头这时还停在主机那边（例：② 巡看「主机 485 口」→「4# 柜门按钮」、④ 装完 2# 主机 → 打开 4# 柜），
  //   眼前的主机、控制柜一下没了，开头 0.4 秒画面大片白 / 灰，像穿墙。改成飞行途中只收已经落到镜头身后的（飞过去了，收不收看不出来），镜头停稳后再全收（最后的画面和原来一样）；
  const chlC = new Map(), camLast = new V3(), camDir = new V3(), camTmp = new V3();
  let camStill = 0, wasAtCab = false;
  //   飞过去的时候镜头离它不到 0.6 m 的也先收（直线飞会从主机、控制柜中间穿过去，留着就是穿模）
  const behindCam = (o) => {
    let b = chlC.get(o);
    if (!b) chlC.set(o, (b = new THREE.Box3().setFromObject(o)));
    X.camera.getWorldDirection(camDir);
    return b.distanceToPoint(X.camera.position) < 0.6 || camTmp.copy(b.getCenter(camTmp)).sub(X.camera.position).dot(camDir) < 0;
  };
  // 总管收起时，它们的名字牌（main.js 的「冷冻水供水总管」「冷冻水回水总管」灰字）也收起，不然飘在半空（只还原自己收起的）
  const hdrNames = labelHider(world, (t) => /^冷冻水(供|回)水总管$/.test(t.trim()));
  const findPipes = () => {
    const S = window.__scene, all = S?.PIPES ?? [];
    const A = new Set(all.filter((e) => e.r >= 0.1 && e.points.some((q) => q.y < 3.4) && e.points.some((q) => q.x < -13.6)).map((e) => e.mesh));
    // 支管：两台主机的进出水支管都算（x 到 −6：⑤ 方式二看飞奕箱那一站镜头退到 1# 主机东边，1# 的支管就在镜头前，11-16 首页宽度查到）
    const Bs = new Set(all.filter((e) => e.r > 0.05 && e.r < 0.1 && e.points.some((q) => q.x > -18.6 && q.x < -6 && q.y < 3.4)).map((e) => e.mesh));
    // 管子的弯头、堵头是另外的小网格（球、圆柱），不在 PIPES 里：总管上的按颜色和高度找，配电室门口这一带的按位置找（只找小件，不碰 2# 主机本体：它在 z 0.4 以北）
    const colA = new Set([...A].map((m) => (m.userData.preGhost ?? m.material)?.color?.getHex?.())), colB = new Set([...Bs].map((m) => (m.userData.preGhost ?? m.material)?.color?.getHex?.())), bb = new THREE.Box3(), c = new V3(), sz = new V3();
    let bld = null;
    S?.scene?.traverse((o) => { if (!bld && o.name === '楼 A') bld = o; });
    bld?.updateMatrixWorld(true);
    bld?.traverse((o) => {
      if (!o.isMesh || A.has(o) || Bs.has(o) || !/Sphere|Cylinder/.test(o.geometry?.type ?? '')) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).getCenter(c);
      if (bb.getSize(sz).length() > 1.2) return;
      if (colA.has((o.userData.preGhost ?? o.material)?.color?.getHex?.()) && c.y > 2.6 && c.y < 3.3 && c.x < -3) A.add(o);
      else if (c.x > -18.6 && c.x < -6 && c.z > 0.45 && c.z < 3.8 && c.y > 0.2 && c.y < 3.5 && colB.has((o.userData.preGhost ?? o.material)?.color?.getHex?.())) Bs.add(o); // 支管的弯头（同颜色的小件）
    });
    (pipesA = [...A]), (pipesB = [...Bs]);
  };
  const CHL_CAMS = ['a4chl', 'in1', 'in1w', 'rec1', 'a4wt', 'top1', 'in2', 'in1lo', 'in2lo', 'ant1v', 'a4fxdn', 'a4fxchl', 'a4fxchl2', 'a4fxeff', 'a4fxeffb', ...['spot', 'box', 'in', '485a', 'ant', '2', 'all', 'rec', 'c1'].map(P)];
  const DUTY_CAMS = ['a4ddc', 'a4door2', 'a4vfd', 'a4vfdO', 'a4spot', 'a4q4rec', 'a4q4p', 'a4q4w', 'a4q4w5', 'a4vfdFx', 'a4q4c', 'a4door3', 'a4door', 'a4knob', 'a4box', 'a4hang', 'a4boxIn', 'a4nBoxCtl', 'a4nCab', 'a4link', 'a4link5'];
  const atDuty = () => LIB.stage !== 6 && camIn(...DUTY_CAMS);
  let T = 0, lastCam = null, knobU = 0, wasOn = false, lastWay6 = null;
  // ②④ 不出顶上那组「室内温度计」切换（11-18 用户看 5211 截图：「温度计选择重复了，取消上面的吧」「预设与安装也是同样有重复的问题」）：
  //   ② 巡看「温度计 · 客房（两种选一）」、④「选室内温度计」那步的对比卡上都能点着选（a2-rooms.js），顶上这组重复了。
  //   这组按钮是共用的 plan-library.js 按 plan.pick 画的；pick 不能去掉（选中哪款、对比卡、交付清单、首页联动都靠它），本条只把这组藏起来，第 2 条照旧。
  //   ③ 本来就不出（plan-library.js）；⑤ 配套数量没有对比卡，照旧出。讲解条每次重画都是新的一组，每帧找一次
  let pickBar = null;
  const hidePickBar = (on) => {
    const bar = on && [2, 3, 4].includes(LIB.stage) ? document.querySelector('.lib-picks') : null;
    if (bar !== pickBar) (pickBar && (pickBar.style.display = '')), (pickBar = bar);
    if (bar && bar.style.display !== 'none') bar.style.display = 'none';
  };
  function tick(dt, mode) {
    T += dt;
    guide.tick(dt); // ③ 演示的指引（fx-guide.js）
    { // ③ 第 2 步旋钮高亮：局部镜头到位（TL.knobOn，11-17 晚起前面多了 2 秒全局）起亮环脉动，转完「飞奕」字底下亮；减少动态效果时不脉动
      const on2 = step5i(S4.knob) && at5('a4knob'), still = matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const show = on2 && ft() > TL.knobOn, done = on2 && ft() >= TL.sw[1];
      const k = still ? 1 : ft() < TL.sw[0] ? 0.5 + 0.5 * Math.sin((ft() - TL.knobOn) * Math.PI * 4 - Math.PI / 2) : 0.75 + 0.25 * Math.sin(T * 5);
      HL_RING.opacity = show ? 0.45 + 0.55 * k : 0;
      HL_TEXT.opacity = done ? 0.9 : 0;
      for (const h of knobHL3) {
        h.ring.visible = show;
        h.txt.visible = done;
        h.ring.scale.setScalar(show && !still && ft() < TL.sw[0] ? 1 + 0.3 * k : 1);
      }
    }
    knobGuide.tick(dt); // ④ 旋钮那一步的箭头
    const on = LIB.open && mode === M, fx = on && S5(), t = ft(), st = LIB.stage, row6 = on && st === 6, old = isOld();
    hidePickBar(on);
    if (!on) knobHL.tick(dt, false); // 不是本条：高亮收起（本条时在下面摆旋钮那里每帧调）
    // ③ 读数（a4-fx.js 的 TL；全显示时 t ≥ dur，都是放完的值）：出水设定 7 → 9 ℃ 一格 0.5 ℃（第 4 步）；主机功率、负荷第 5 步一起滚；水泵第 7 步
    const kOut = fx ? Math.round(4 * span(t, ...TL.set)) / 4 : 0, outV = 7 + 2 * kOut, kR = fx ? span(t, ...TL.roll) : 0;
    // 柜门跟着镜头走（只在换镜头那一下摆，中途自己点柜门开关不会被拉回来）
    const cam = on && st !== 6 && st !== 4 ? camNow() : null;
    if (cam && cam !== lastCam && (st === 2 || st === 3 || st === 5)) {
      const open = DOORS_AT[cam] ?? [];
      for (const [name, cab] of Object.entries(MY_DOORS)) X.toggle(cab, open.includes(name));
    }
    lastCam = cam;
    // 4# 柜门两个「本地 / 飞奕」旋钮（共用部分每帧先摆回本地）：④ 最后一步打到飞奕，⑤ 开头 0.9～1.7 秒打过去，⑥ 在飞奕
    if (on) {
      const kq = knobHL.tick(dt, st === 4 && stepIs('knobOn'), LIB.anim); // ④ 最后一步：脉动以后 0.7 秒转过去（knobFocus）
      knobU = st === 4 ? (kq ?? (has('knobOn') ? 1 : 0)) : fx ? span(t, ...TL.sw) : st >= 5 ? 1 : 0;
      for (const s of duty4Sw) s.set?.(knobU);
      ensureVfdLcd();
      // ③ 第 7 步「变频器调整」（11-18 照第 3 条）：485 指令一到先闪两下「40.00」（收到新的设定），再按减速时间把输出 50.00 连续降到 40.00
      const hzS = fx ? 50 - 10 * span(t, ...TL.hz) : st === 6 ? 40 : 50, setOn = fx && t >= TL.vset[0] && t < TL.vset[1];
      for (const l of vfdLcd ?? []) l(setOn ? (Math.floor((t - TL.vset[0]) / 0.2) % 2 ? '' : '40.00') : hzS.toFixed(2));
      if (vfdTag5) { const hzR = Math.round(hzS), set = fx && t >= TL.vset[0];
        html(vfdTag5, `B1 配电室 · 4# 柜｜冷冻泵 1#、2# 变频器 ${set ? '设定 <b>40 Hz</b> · 输出 ' : ''}<b>${hzR} Hz</b>${hzR >= 50 ? ' 满转' : ' ↓'}`);
        vfdTag5.element.classList.toggle('tag-warn', hzR >= 50); }
    }
    // 主机柜门屏：现在听谁的（④ 旋钮打到飞奕以后、⑤ W01P 下了指令以后、⑥ 飞奕在控）
    const fy = on && ((st === 4 && has('knobOn')) || (fx && t >= TL.hand[0]) || row6), hi = on && ((fx && kOut > 0) || row6);
    const outS = row6 ? '9.0 ℃' : `${outV.toFixed(1)} ℃`, load = row6 ? 52 : Math.round(60 - 8 * kR); // ③ 出水一格一格变，负荷第 5 步 60 → 52 %
    for (const c of CH) {
      const out = c.on ? (hi ? [outS, '#7ff0b0'] : ['7.0 ℃']) : ['—'];
      c.scr.set([`冷机 ${c.n}# · ${c.on ? '运行' : '备用'}`, ['冷冻出水', out[0], out[1]], ['负荷', c.on ? `${load} %` : '0 %'], ['控制权', fy ? '飞奕' : '原有集控', fy ? '#9fe6ff' : '#ffc874']]);
    }
    if (on) {
      const cmdHtml = `出水设定 <b>${kOut >= 1 ? '7 → 9 ℃' : kOut > 0 ? `7 → ${outV.toFixed(1)} ℃` : '7 ℃'}</b>`;
      html(cmdOld5, `B1 机房 · 1# 主机控制柜｜W01P → WTEE → 主控板：${cmdHtml}`);
      html(cmdNew5, `B1 机房 · 主机旁飞奕箱｜W01P → WTEE → 主控板：${cmdHtml.replace('出水设定', '出水')}`); // 比方式一短一截：首页嵌着框窄，加了位置后右头出画面被收起（11-17 自测）
      html(kw5, `B1 机房 · 1# 主机｜负荷 <b>${load} %</b> · 功率 <b>${kR >= 1 ? 147 : Math.round(168 - 21 * kR)} kW</b>${kR > 0 ? ' ↓' : ''}`); // 第 5 步负荷、功率一起滚（原来负荷挂在第 6 步）
      kw5.element.classList.toggle('tag-cmd', kR > 0);
      roomTags[1].element.classList.toggle('tag-a4hot', fx && camIn('a4fxup') && t > TL.room && t < TL.dn[0]); // 11-17 起第 3 步前半是全局（a4fxwide），客房很小，不放大（放大牌三百多像素宽，会压云旁的牌） // 4F 那间（效果最差的房间）读数放大（读数单独一行，牌子不变太宽，fullscreen.css）
      // 实测牌在那台温度计正上方（电池款挂在床的另一侧，a2-rooms.js）：平常牌子中心在机身上方 0.75 m；4F 那块放大时（tag-a4hot，fullscreen.css 让它底边对着挂点）
      //   底边离机身 0.35 m（插电款的牌子再高就碰到整页顶上的标签栏）——原来放大的牌子中心还在 0.75 m，七十来像素高，下半截正好盖住电池款那台和上云蓝线的起点（11-16 第二轮互查，01-2）
      roomTags.forEach((tg, j) => { const [x, y] = sensorSpot(LIB, FLOORS, j + 2), hy = y + (tg.element.classList.contains('tag-a4hot') ? 0.35 : 0.75); if (tg.position.x !== x || tg.position.y !== hy) tg.position.set(x, hy, tg.position.z); });
    }
    // ⑤ 云平台只在「客房 → 云平台」「云平台 → 主机」两站出（别的站镜头在机房里，楼外的云正好落在页面顶上的标签栏旁边，像个多出来的图标）
    if (fx) (camIn('a4fxup', 'a4fxdn', 'a4fxwide') ? LIB.installed.add('cloud') : LIB.installed.delete('cloud')); // 全局（a4fxwide）里也出：整条涉及的几处都在一屏
    // ③ 第 2 步的牌子：旋钮
    const s0 = fx && camIn('a4door', 'a4knob');
    tSw.userData.hidden = !(s0 && t > 0.15);
    if (s0) {
      const local = t < TL.sw[1];
      html(tSw, local ? 'B1 配电室 · 4# 柜门｜两个旋钮在<b>本地</b>：柜门按钮说了算' : 'B1 配电室 · 4# 柜门｜打到<b>飞奕</b> → 飞奕接管 · 原有集控做备用');
      tSw.element.classList.toggle('tag-warn', local);
      tSw.element.classList.toggle('tag-cmd', !local);
    }
    // 水泵频率、温差牌（① 第 4 站是改造前的数；⑤ 最后一站降频、温差回升）
    if (on) {
      const kP = fx ? span(t, ...TL.pump) : 0, kD = fx ? span(t, ...TL.dt) : 0, hz = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD;
      if (LIB.stage === 1) html(pumpTag, loc(`${B1} · 冷冻水泵`, `冷冻泵 1#、2# <b>${hz} Hz</b> 满转 · 3# 备用 · 停`));
      else html(pumpTag, `${fx ? 'B1 机房 · 冷冻泵 1#、2#｜' : '冷冻泵 1#、2# · '}<b>${hz} Hz</b>${hz >= 50 ? ' 满转' : ' ↓'}${fx ? ` · 合计 <b>${kP >= 1 ? 21 : Math.round(30 - 9 * kP)} kW</b>（示意）` : ''}<br>3# 备用 · 停`); // ③ 加功率：30 → 21 kW 照第 3 条（见开头）。跟着频率一起降（第 4 步），不等第 5 步——原来第 4 步写「40 Hz · 合计 30 kW」前后对不上（11-16 第二轮互查）
      pumpTag.element.classList.toggle('tag-warn', hz >= 50);
      if (LIB.stage === 1) html(dtTag, loc(`${B1} · 冷冻水供水、回水总管`, `供水 7 ℃ → 回水 ${(7 + dT).toFixed(1)} ℃ · 温差 <b>${dT.toFixed(1)} ℃</b> 偏小，水量过大`));
      else { // 11-18 照第 3 条（用户：「温度变化 在标签通过文字变化表述不够明显」）：温差条（0～5 ℃）、变了以后原来的数划掉、正在变时外圈橙色一闪一闪（样式在 kit/fullscreen.css）
        const up = dT >= 2.55, bar = `<span class="a3dt"><i style="width:${Math.round((Math.min(5, dT) / 5) * 100)}%"></i></span>`, was = (v) => `<s class="a3old">${v}</s> → `;
        html(dtTag, `${fx ? 'B1 机房 · 冷冻水总管｜' : ''}供水 7 ℃ → 回水 ${up ? was('9.5') : ''}<b>${(7 + dT).toFixed(1)} ℃</b><br>供回水温差 ${bar}${up ? was('2.5') : ''}<b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? '偏小，水量过大' : '合适，水量够用'}`);
      }
      dtTag.element.classList.toggle('tag-warn', dT < 3);
      const moving = fx && inSpan(LIB, M, TL.dt);
      dtTag.element.classList.toggle('tag-a3moving', moving);
      // 总管上两支传感器的名字牌（main.js 画的，别的条也用）：③ 里换成实时读数，回水那支跟着升；出了 ③ 换回原来的名字
      for (const [k, f] of [['CS', () => '冷冻供水 <b>7.0 ℃</b>'], ['EV', () => `冷冻回水 <b>${(7 + dT).toFixed(1)} ℃</b>${moving ? ' ↑' : ''}`]]) {
        const el = HDR?.[k]?.g?.userData?.tag?.element;
        if (!el) continue;
        if (fx) { const h = f(); el.dataset.a4orig ??= el.innerHTML; if (el.dataset.a4h !== h) (el.innerHTML = h), (el.dataset.a4h = h); el.classList.toggle('tag-a3moving', moving && k === 'EV'); }
        else if (el.dataset.a4h) (el.innerHTML = el.dataset.a4orig), delete el.dataset.a4h, el.classList.remove('tag-a3moving');
      }
      for (const c of [cmdOld5, cmdNew5]) c?.element.classList.toggle('tag-a3moving', fx && inSpan(LIB, M, TL.set)); // 出水设定 7 → 9 ℃ 正在变
    }
    // 下发（橙）：方式一 云平台 → 1# 主机柜顶天线（方式二是 a1-box.js 画到 1# 箱顶天线）；⑤ 客房实测上云（蓝）
    down(dt, fx && old && t > TL.dn[0] && t < TL.dn[1] ? 1 : 0, X.camera);
    roomUp.forEach((l) => l(dt, inSpan(LIB, M, TL.up) ? 1 : 0, X.camera));
    ddcArcs.forEach((l) => l(dt, on && inSpan(LIB, M, TL.ddc) ? 1 : 0, X.camera)); // ③ 全局：第 1 步 原有集控箱 → 主机、水泵；第 4 步 总管温度传感器 → FQ24
    WGLOW.opacity = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(T * 6));
    // 485 光点（主机）：④ 接好以后来回跑，⑤ 下指令时 W01P → WTEE → 主控板跑一趟
    const kk = (T % 1.6) / 0.8, uu = kk <= 1 ? kk : 2 - kk, cmdU = fx && t > TL.hand[0] && t < TL.hand[1] ? (t - TL.hand[0]) / (TL.hand[1] - TL.hand[0]) : null;
    CH.forEach((c) => c.hand(!on || !old ? null : cmdU !== null ? (c.n === 1 ? cmdU : null) : LIB.handOn && has(`wt${c.n}`) ? uu : null));
    NB485.forEach((b) => b.dot(!on || old ? null : cmdU !== null ? (b.n === 1 ? cmdU : null) : LIB.handOn && has(WB_KEY(b.n)) && has(P(`w${b.n}`)) ? uu : null));
    // 温度读数 → FQ24；FQ24 → 变频器（④ 接 485 那一步起来回跑，⑤ 按时间线单程）
    const wired = on && (stepIs('q4cs') || stepIs('tCSw')), wS = (T % 2.6) / 2.2;
    const w3 = fx && inSpan(LIB, M, TL.wire) ? (t - TL.wire[0]) / (TL.wire[1] - TL.wire[0]) : null; // ③ 第 6 步全局：从总管贴线跑到配电室（11-18 起替掉绿色弧线）
    const wU = w3 ?? (wired && wS <= 1 ? wS : null);
    senDotsO.forEach((p) => p(on && old ? wU : null));
    senDotsN.forEach((p) => p(on && !old ? wU : null));
    const w5 = fx && inSpan(LIB, M, TL.sen5) ? (t - TL.sen5[0]) / (TL.sen5[1] - TL.sen5[0]) : null; // 局部：从柜顶 / 箱顶进来跑到 FQ24
    senDotsO5.forEach((p) => p(on && old ? w5 : null));
    senDotsN5.forEach((p) => p(on && !old ? w5 : null));
    const kV = fx && t > TL.vfd[0] && t < TL.vfd[1] ? (t - TL.vfd[0]) / (TL.vfd[1] - TL.vfd[0]) : null;
    const vU = kV ?? (on && st === 4 && (stepIs('q4w') || stepIs('pbw')) ? uu : null);
    o485Dot(on && old ? vU : null);
    pbwDot(on && !old ? vU : null);
    if (on !== vfdHid) (vfdLabels().forEach((l) => (l.userData.hidden = on)), (vfdHid = on));
    // 一闪一闪的预留位、485 口
    PORT.opacity = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(T * 5));
    SPOT.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(T * 5));
    { const ov = on && !!ctx.ovNow?.();
      if (ov) OVT.rooms.forEach((m, j) => { const [x, y, z] = sensorSpot(LIB, FLOORS, j + 2); m.position.set(x, y, z + 0.02); });
      if (ov !== xrayOn) { xrayOn = ov; for (const o of OVT.d4spot) o.traverse((x) => { if (x.material) (x.material.depthTest = !ov), (x.renderOrder = ov ? 30 : 0); }); } }
    // 柜门没开时，柜里的牌子别透过门显示出来（照 kit 产品名字牌的做法：门开到 0.85 以上才出）
    if (on && DUTY4.t < 0.85) for (const tg of d4Tags) tg.userData.hidden = true;
    if (on && pbox.t < 0.85) for (const tg of pbTags) tg.userData.hidden = true;
    // 浅色的次要牌只在近景出（11-16 大脑走查：看整柜、几个柜子一屏时它们压在变频器正面、柜门上）
    if (on && q75.tag && !camIn('a4q4p', 'a4q4c')) q75.tag.userData.hidden = true;
    if (on && !camIn('a4boxIn', 'a4nBoxCtl')) for (const tg of pbDim) tg.userData.hidden = true;
    // 柜子自己的「点击开门」牌：飞奕箱没挂上（方式一、方式二挂箱以前）、⑥ 时收起（用 pieceVis，不动 hidden，免得和虚化互相踩）
    //   只在镜头对着配电室时出：镜头在主机那边拉近时，配电室在正后方，这几块牌会隔着墙露出来
    if (on) {
      const here = atDuty();
      pbox.tag.userData.pieceVis = here && !old && has('pbBox') && !camIn('a4box', 'a4hang', 'a4door3', 'a4door', 'a4knob', 'a4door2');
      DDC.tag.userData.pieceVis = here && camIn('a4ddc');
      if (DUTY4.tag) DUTY4.tag.userData.pieceVis = here && !camIn('a4spot', 'a4box', 'a4hang', 'a4boxIn', 'a4nBoxCtl', 'a4nCab', 'a4door2', 'a4door', 'a4knob', 'a4door3', 'a4q4p', 'a4q4c'); // 柜里近景：这块牌在画面顶上、被页面的标签栏切一半
    } else if (wasOn) (pbox.tag.userData.pieceVis = true), DUTY4.tag && (DUTY4.tag.userData.pieceVis = true);
    wasOn = on;
    // 顶板上的温度传感器线、粗的冷冻水总管：镜头在配电室柜子这边时收起
    //   11-17（01-2 走查）：镜头在主机那几站（③ 推荐产品「主机飞奕箱 × 2」等）时，顶板上那段线从配电室一路横过来，正好从镜头前面斜穿半个画面，像一根没收起来的 485 线——也收起
    const atCab = on && atDuty(), atChl = on && st !== 6 && camIn(...CHL_CAMS);
    if (on && old && (atCab || atChl)) for (const o of oRuns) o.visible = false;
    runObjs ??= window.__libA?.ITEMS.filter((it) => (it.key === 'tCSw' || it.key === 'tEVw') && it.schemes !== B && it.objs[0]?.geometry?.attributes?.along).flatMap((it) => it.objs) ?? null;
    hideRunN = on && !old && (atCab || atChl) && has('tCSw');
    if (on && !old) for (const o of runObjs ?? []) o.visible = false; // lib-a.js 共用的那两根：本条方式二一直收起，用上面自己画的（从墙上线槽里穿过去）
    const offA = atCab || atChl, offB = atCab;
    if (offA || offB || hidA || hidB) {
      if (!pipesA) findPipes();
      if (offA || hidA) for (const m of pipesA) m.visible = !offA;
      if (offB || hidB) for (const m of pipesB) m.visible = !offB;
      (hidA = offA), (hidB = offB);
    }
    hdrNames(offA);
    // 镜头还在飞（或刚换站、还没起飞）：连续 10 帧没动才算停稳
    camStill = X.camera.position.distanceToSquared(camLast) > 1e-6 || (atCab && !wasAtCab) ? 0 : camStill + 1;
    camLast.copy(X.camera.position);
    wasAtCab = atCab;
    const camMoving = camStill < 10;
    if (atCab || hidC) {
      for (const o of chlAll) o.visible = !atCab || (camMoving && !behindCam(o));
      hidC = atCab;
    }
    if (atCab) { // 这几件每帧由共用部分按步骤键开好，这里本条再关掉（主机旁边的飞奕箱照主机的收法：飞行途中还在镜头前面的先留着）
      for (const o of [FBS[0].g, FBS[1].g]) if (!(camMoving && o.visible && !behindCam(o))) o.visible = false;
      for (const o of busFar) o.visible = false;
      for (const o of (boxGroup ??= findBoxGroup())?.children ?? []) if (!o.isCSS2DObject) o.visible = false; // 主机飞奕箱箱外的线、格兰头（a1-box.js 画在它自己那个组里）
    }
    // 方式二：主机飞奕箱（不是方式二时它自己收掉）
    boxes.tick(dt, mode, { fx, fxT: LIB.fxT });
    if (row6 && !old && detail6() && (boxRowTag ??= findBoxRowTag())) boxRowTag.userData.hidden = true;
    // ⑥ 一排一排
    // 在 ⑥ 里直接换装法：lib-row.js 会把主机一排重新复制一遍、原来那一排直接丢掉，但那一排连云平台的蓝色飞线和光点还亮着、没人再管，
    //   会一直留在画面里（光点是按远景放大的，之后镜头凑近看主机就是一个浅蓝色大圆片；2026-11-16 首页嵌着走查查到，第 1 条也有）。
    //   共用件由大脑改；本条先在换装法那一帧用一个大 dt、不是本条的方案号调一次，把原来那一排的飞线一下收干净（照第 2 条离开本条时的做法）
    if (row6 && lastWay6 !== null && lastWay6 !== LIB.way) (row.tick(10, -1), (LIB.qtyKey = null)); // 换装法后镜头回到全景（plan-library.js），「正在改哪个数」也清掉，牌子回到汇总牌
    lastWay6 = row6 ? LIB.way : null;
    row.tick(dt, mode);
    rooms.tick(dt, st === 6 && LIB.qtyKey !== 'rooms' ? -1 : mode); // 一排典型房间只在改房间数时出现
    prow.tick(dt, mode);
    if (st !== 6) LIB.qtyKey = null;
    plan.stages[6].cloudAt = LIB.qtyKey === 'rooms' ? CLOUD6R : CLOUD6;
  }
  return { plan, tick, region: ['chillers', 'pumps', 'duty', 'headers', ...[2, 3].flatMap((fi) => [rbox(-12.6, FLOORS[fi], -3.0, -6.9, FLOORS[fi] + 3.0, 0.8), rbox(-6.9, FLOORS[fi] + 2.4, -3.0, -4.6, FLOORS[fi] + 3.0, 0.8)])] };
}
