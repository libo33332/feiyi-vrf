// 方案库 · 水冷机组 · 小投资 · 序号 4「主机 + 已有变频器 + 室内温度计」（原文 10%*80%：W01P 每台主机一个；4G温湿度 每个典型房间装一个；FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套）。A 楼 B1，方案号 7。原文第 25-34 行。
// 2026-11-10 用户：第 4 条按 04 号水泵控制方案 5「控制系统并存」做；每条都演示两种装法（plan.ways，plan-library.js 切换，当前装法 LIB.way）；两种装法都不要切换继电器。
// 2026-11-15 用户：「这个场景下要调整的也很多，结合之前的场景文件，和已有的水机小投资的四个小场景的设定，完善一下」，照第 1～3 条 11-13 细化后的设定重做（01-1 窗口）。用户定的三件事：
//   ① 并存故事保留，「只换柜子和接线」：原有集控箱（DDC）、WTEE 三通、「飞奕接管、原有集控做备用」都留着；
//   ② 方式二「新加飞奕箱」照第 1、3 条分开挂：每台主机控制柜旁边一个飞奕标准箱（30W开关电源 + W01P，a1-box.js），配电室 4# 柜旁边一个飞奕箱（空气开关 + 75W开关电源 + FQ24，lib-a.js 的 pbox）；
//   ③ 产品不调整：「就严格按照场景的来做，列的是什么就怎么做」——不加 FQ31；温度传感器怎么接进 FQ24、FQ24 怎么上云，原文没写，画面里标「待核」。
// 柜子：配电室 4# 柜是照现场照片的挂墙变频器柜（main.js 的 DUTY4.lay，和第 3 条同一台）；西墙从北到南一排：4# 柜 → 飞奕箱的位置（方式二才挂）→ 原有集控箱。
// 方式一 old「原有柜子里加装」：
//   主机控制柜（客户原有）：W01P + 30W开关电源照 lib-a.js 的画法（步骤键 rail n / w n / ant n）；另加 WTEE 三通转换器（原文没写，待核，不进清单）。
//     WTEE 放在竖线槽和 30W开关电源中间那条空位（0.52 倍），三根线都从下面的线槽上来接它底下的端子，和 lib-a.js 的 220V、24V 线互不交叉：
//       主控板 485 口 → 往下 → 中间线槽 → WTEE（绿）；原来去原有集控箱的那根 485 线 → 往下 → 中间线槽 → WTEE（深色）；
//       W01P 底下 485 端子 → 沿右边往上、顶上线槽、左边竖线槽下来（就是第 1 条那条路）→ 中间线槽 → WTEE（绿）。
//   配电室 4# 柜（客户原有）：导轨上 X0 端子右边的空位紧挨着卡 75W开关电源、FQ24（和第 3 条同一个位置，没有 FQ31）；220V 取柜里原有的 X0 端子，不另加空气开关；
//     电源照模型的端子（220V 底下进、24V 顶上出）；485 从 FQ24 顶上「下行」口 → 上线槽 → 右边竖线槽 → 手拉手两台变频器；柜门按钮照 FQ24 接线图（plans/fq24-ctl.js）。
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
// 数字（出水 7 → 9 ℃、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、主机功率 168 → 151 kW）都是教学示意，不是实测。
// ⑥：主机一排 lib-row.js（方式二每台主机旁边一个飞奕箱，a1-box.js），典型房间 a2-rooms.js，水泵和水系统 a4-parts.js 的 pumpRow（每 2 台泵一个原有变频柜 / 飞奕箱）。
// 哪一站 / 哪一步出什么牌子、开哪扇门，按镜头名（camNow）判断：两种装法的步数、巡看站数不一样。
import { mountRow } from '../lib-row.js';
import { mountRooms } from './a2-rooms.js';
import { mountBoxes } from './a1-box.js';
import { wtee, doorScreen, pumpRow, PUMP_MAX, SYS_MAX } from './a4-parts.js';
import { lcd, labelHider } from './a7-parts.js';
import { plugDrops, plugCaption, x2Terminals, x2Tail, X2_TOP, doorLabels, doorHarness, cableRun, ductTrace, CT_R, CT_B } from './fq24-ctl.js';
import { pipe } from '../kit/equipment.js';
import { Parts } from '../parts.js';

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
  let plan = null; // 下面定义；判断函数里每帧读（装法切换后 plan.steps 换成那种装法的）

  // ---------- 现在在哪一块 / 哪一站 / 哪一步 ----------
  const tourI = () => LIB.tourI ?? 0;
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1);
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[stepNow()]?.show?.includes(k);
  const camNow = () => {
    if (LIB.stage === 4) return plan?.steps?.[stepNow()]?.cam ?? null;
    const st = plan?.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };
  const camIn = (...k) => k.includes(camNow());
  const S5 = () => LIB.stage === 5 && LIB.fx;
  // ⑤ 时间线（秒），六站（镜头按效果时间走，见 tick）：
  //   0～2.6 4# 柜门：0.9～1.7 两个「本地 / 飞奕」旋钮打到飞奕；2.6～5.0 客房 → 云平台：2.9 两间客房实测读数、蓝线上云，3.8 云平台判断；
  //   5.0～7.0 云平台 → 主机：5.2～6.8 橙线下发到 W01P 的天线；7.0～9.4 主机柜门：7.2 指令牌、485 光点，7.9 门上屏出水 9 ℃、控制权飞奕，8.3 功率降；
  //   9.4～12.0 4# 柜：9.7～10.5 温度读数 → FQ24，10.5～11.3 FQ24 → 变频器，10.9 起变频器 50 → 40 Hz；12.0～14.6 水泵：12.4 降频，13.0 温差回升
  const TL = { sw: [0.9, 1.7], s: [2.6, 5.0, 7.0, 9.4, 12.0], room: 2.9, say: 3.8, dn: [5.2, 6.8], cmd: 7.2, out: 7.9, kw: 8.3, sens: [9.7, 10.5], vfd: [10.5, 11.3], hz: 10.9, pump: 12.4, dt: 13.0, dur: 14.6 };
  const ft = () => (S5() ? LIB.fxT : 0);
  const seg5 = (i) => S5() && tourI() === i;

  // =====================================================================================================
  // 原有集控箱 DDC（客户原有：门上只有「原有 集控箱」铭牌，不贴飞奕标）。配电室西墙，在飞奕箱预留位（lib-a.js 的 pbox，z 2.0）南边；箱顶和飞奕箱齐平（1.91 m）
  // =====================================================================================================
  const DDC = X.cabinet({ at: [AX0 + 0.11, 1.91 - 0.8, 2.85], rotY: Math.PI / 2, w: 0.7, h: 0.8, d: 0.22, interior: 'DDC-OLD', plate: ['原有', '集控箱'], logo: false, name: '原有集控箱 · DDC', near: true, fly: true });
  DDC.g.userData.lib = B; // 聚焦时不虚化
  door('ddc', DDC);
  item(() => LIB.stage !== 6, B, DDC.g);
  const DI = DDC.inside; // 安装板坐标：x 左右（-0.35～0.35，+x 往北）、y 离柜底、z 离安装板
  const top = (lx) => new V3(...V(DDC, [lx, DDC.h + 0.02, -0.04])); // 柜顶出线口（世界坐标）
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
    const XA = -0.0615, XO = -0.0575, XB = -0.051; // 主控板和竖线槽中间的两道（主控板 485、原有 485），竖线槽最左一道（W01P 的 485，第 1 条那条路）
    const p0 = ctl.rs485.getPoint(0); // W01P 底下的 485 端子
    // 原来：主控板 485 口 → 往上 → 顶上线槽 → 往左 → 柜顶出去（接原有集控箱）
    const wO = thin(cc.g, [[-0.065, 0.333, zb + 0.006], [XO, 0.333, zb + 0.006], [XO, 0.333, zl], [XO, 0.409, zl], [EX, 0.409, zl], [EX, TOP, zl]], OLD, 0.0016);
    item(() => !has(`wt${n}`) && !has(WB_KEY(n)), B, wO);
    // 方式一：WTEE（54 × 82 × 32 mm，0.52 倍示意）在竖线槽和 30W开关电源中间的空位里，底下 4 位端子；三根线在中间线槽前面排三道，外道的接右边的端子，互不交叉
    const WS = 0.52, WW = 0.054 * WS, WH = 0.082 * WS, WX = -0.0155, WBOT = 0.2085, zt = zp + 0.032 * WS * 0.7;
    const T = wtee(cc.g, [WX, WBOT + WH / 2, zp], WS, `${n}#`);
    const pin = (k) => WX + WW * (-0.33 + 0.22 * k);
    const into = (x) => [[x, WBOT - 0.005, zl], [x, WBOT - 0.005, zt], [x, WBOT + 0.003, zt]]; // 到端子正下方 → 往里 → 往上进端子
    const A = [[-0.065, 0.311, zb + 0.006], [XA, 0.311, zb + 0.006], [XA, 0.311, zl], [XA, 0.19, zl], [pin(2), 0.19, zl], ...into(pin(2))]; // 主控板 485 → WTEE
    const C = [[EX, TOP, zl], [EX, 0.409, zl], [XO, 0.409, zl], [XO, 0.194, zl], [pin(1), 0.194, zl], ...into(pin(1))]; // 原有集控箱来的 485 → WTEE
    const Bw = [[p0.x, p0.y, p0.z], [p0.x, p0.y - 0.007, p0.z], [0.19, p0.y - 0.007, p0.z], [0.19, p0.y - 0.007, zl], [0.19, 0.417, zl], [XB, 0.417, zl], [XB, 0.198, zl], [pin(0), 0.198, zl], ...into(pin(0))]; // W01P → WTEE
    item(`wt${n}`, B, T.g, g485(cc.g, A), g485(cc.g, Bw), thin(cc.g, C, OLD, 0.0016));
    const hand = pulse(cc.g, path([...Bw, ...A.slice().reverse()]), { color: DOT, r: 0.005 }); // 485 光点：W01P → WTEE → 主控板
    const scr = doorScreen(cc.pivot, { w: cc.w, h: cc.h });
    item(() => true, B, scr.mesh);
    return { cc, ctl, n, on: w.C.on, scr, hand, zp, zb, exit: new V3(...V(cc, [EX, TOP, zl])) };
  });
  const WT_AT = [-0.016, 0.156, CH[0].zp + 0.07]; // 柜里中间线槽下面（原来放柜子下方，被讲解条挡住；这里只盖住 I/O 板上沿）
  const wtTag = X.tag(c1.g, '<b>WTEE 三通转换器</b>（待核）<br>主控板 485 同时接原有集控和 W01P', WT_AT, `${TG} tag-note`);
  item(() => stepIs('wt1'), B, wtTag); // 只在装它那一步出（③ 推荐产品里它不算产品，也会和 W01P 说明牌叠）
  // ③ W01P 配套牌、说明牌只在看主机柜那一站出（lib-a 的 rule / rec 整块都在，看别处时露在画面边上）
  for (const c of CH) item(() => LIB.stage === 3 && camIn('rec1'), B, X.tag(c.cc.g, '<b>W01P × 1</b> + <b>30W开关电源 × 1</b> · 每台主机一套', [0, c.cc.h + 0.42, 0], `${TG} tag-rule`));
  item(() => LIB.stage === 3 && camIn('rec1'), B, X.tag(c1.g, '<b>W01P 水机控制器</b><br>装进原有主机控制柜 · 读运行数据<br>远程改出水温度 · 自带 4G 上云<br>30W开关电源供 24V', [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3], `${TG} tag-note tag-rec`));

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
  // 485 线进变频器那一段（两种装法共用）：从右边竖线槽下来 → 往前到变频器正面 → 2# 变频器 485 口 → 手拉手到 1# 变频器 485 口
  const tail485 = [[L.sideX, L.ductUp, ZW], [L.sideX, PY485, ZW], [L.sideX - 0.02, PY485, PZ485], [VX[1], PY485, PZ485], [VX[0], PY485, PZ485]];
  const trace485 = (x0) => ductTrace(DUTY4.g, [[x0, L.ductUp - 0.016, ZC], [x0, L.ductUp, ZC], [L.sideX, L.ductUp, ZC], [L.sideX, PY485 + 0.03, ZC]], [GREEN]); // 485：上线槽 → 右边竖线槽 → 变频器那么高
  // ② 变频器自带 485 口：下方端子一闪一闪（位置是示意，不按产品模型里的零件找）
  const PORT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.7, toneMapped: false });
  const ports = VX.map((x) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.012), PORT);
    m.position.set(x, PY485, PZ485 - 0.003);
    m.renderOrder = 20;
    DUTY4.g.add(m);
    return m;
  });
  item(() => has('vfd485') && camIn('a4vfd', 'a4vfdO'), B, ...ports, d4tag(X.tag(DUTY4.g, '已有：两台变频器（冷冻泵 1#、2#）各自带 <b>485</b> 口', [0, L.vfdBot - 0.045, L.vfdFront], `${TG} tag-note`)));
  // ② 柜门（门关着）：每台变频器一组按钮
  item(() => has('a4btn') && camIn('a4door2'), B, X.tag(DUTY4.pivot, '已有：每台变频器一组按钮——<b>本地 / 飞奕</b>、<b>工频 / 变频</b>旋钮，启动、停止，运行、故障灯<br>本地 = 照原来的方式控制（柜门按钮说了算）· 飞奕 = 交给 FQ24（接好线以后）', [CW / 2, 0.76, 0.05], `${TG} tag-note`));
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
  item(() => has('q4d') && camIn('a4door3'), B, d4tag(X.tag(DUTY4.pivot, '线穿过门软管到门背面，照接线图接到触点块：<br><b class="lib-blue">蓝线</b> → 各自的「工频 / 变频」旋钮、启动按钮<br><b class="lib-red">红线</b> → 这台泵的「本地 / 飞奕」旋钮', [0.37, L.ductLow - 0.047, -0.02], `${TG} tag-note`))); // 那一排线的上方、两组按钮中间（照第 3 条）
  // ④ 最后一步：旋钮打到飞奕
  item(() => has('knobOn') && LIB.stage === 4, B, X.tag(DUTY4.g, '<b>两个「本地 / 飞奕」旋钮 → 飞奕</b>：飞奕接管<br>打回「本地」= 回到原来的控制方式 · 原有集控保留做备用', [0, 0.84, CD / 2 + 0.12], `${TG} tag-note`));

  // =====================================================================================================
  // 方式一：4# 柜导轨上 X0 端子右边的空位，紧挨着卡 75W开关电源、FQ24（和第 3 条同一个位置；柜里原有的 QF1、QF2 空气开关和 X0 控制电源端子在左边，不另加空开）
  // =====================================================================================================
  const S0 = L.spot[0];
  const OX = { psu: S0 + 0.02, fq24: S0 + 0.078, rail: L.rail, x0: S0 - 0.018, qf: -0.267 }; // 电源宽 0.032、FQ24 宽 0.072，中间留 6 mm
  const FT = L.rail - 0.051 + 0.104; // FQ24 顶上端子
  const D4I = DUTY4.inside;
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
  {
    // ② 柜里的空位：半透明绿框（一闪一闪）+ 牌子
    const SP0 = S0 + 0.002;
    const spot = new THREE.Mesh(new THREE.BoxGeometry(L.spot[1] - SP0, 0.17, 0.07), SPOT);
    spot.position.set((SP0 + L.spot[1]) / 2, OX.rail, 0.036);
    spot.add(new THREE.LineSegments(new THREE.EdgesGeometry(spot.geometry), new THREE.LineBasicMaterial({ color: '#1f9a50', toneMapped: false })));
    D4I.add(spot);
    item(() => has('q4spot') && camIn('a4vfdO'), B, spot, d4tag(X.tag(D4I, '<b>已有：</b>导轨上留着空位（左边是原有空气开关、X0 控制电源端子）', [(SP0 + L.spot[1]) / 2, OX.rail + 0.15, 0.1], `${TG} tag-note`)));
  }
  // 产品：FQ24 卡在导轨上（din：自带产品件和名字牌，背面贴导轨）；75W开关电源照模型的端子（220V「N L」在底下、24V「−V +V」在顶上）
  const q4 = X.din(DUTY4, 'FQ24', [OX.fq24, OX.rail - 0.051], { scale: 1, text: 'FQ24 · 冷冻泵 1#、2#', labelAt: [0, 0.17, 0.1] });
  q4.position.z = 0;
  tagLib(q4, 'q4', B);
  q4.userData.libOnly = true;
  const q75 = ctx.psu(D4I, [OX.psu, OX.rail, 0], { watt: 75, scale: 1, key: 'q4', schemes: B, to: [], io: 'real' });
  if (q75.tag) q75.tag.position.set(0, -q75.h / 2 - 0.05, 0.08), d4tag(q75.tag); // 只在装产品、接电两步的近景出（tick；看整柜时这块浅色牌压在变频器正面上，看着脏）
  item(() => camIn('a4vfdO', 'a4q4', 'a4q4p'), B, d4tag(X.tag(D4I, '原有空气开关 QF1、QF2 · 后面是 X0 控制电源端子', [OX.qf, OX.rail + 0.15, 0.1], 'tag tag-dim tag-lib')));
  {
    const PH = q75.h ?? 0.129, PT = OX.rail + PH / 2, PB0 = OX.rail - PH / 2, PW = 0.032; // 电源顶、底；N、L 引线在底下（ctx.psu 画的那两小截，下端在 PB0 − 0.035）
    const PN = OX.psu - PW * 0.15, PLx = OX.psu + PW * 0.25, PVm = OX.psu - PW * 0.25, PVp = OX.psu + PW * 0.25;
    item('q4p', B,
      // 220V：原有 X0 控制电源端子下口 → 往下 → 往右 → 电源底下 N、L
      thin(D4I, [[OX.x0 - 0.004, OX.rail - 0.023, 0.03], [OX.x0 - 0.004, PB0 - 0.05, 0.05], [PN, PB0 - 0.05, 0.07], [PN, PB0 - 0.035, 0.07]], N_C),
      thin(D4I, [[OX.x0 + 0.004, OX.rail - 0.023, 0.036], [OX.x0 + 0.004, PB0 - 0.044, 0.056], [PLx, PB0 - 0.044, 0.07], [PLx, PB0 - 0.035, 0.07]], L_C),
      // 24V：电源顶上 +V（红）、−V（黑）→ 往上 → 往右 → FQ24 顶上 DC24V
      thin(D4I, [[PVp, PT, 0.07], [PVp, FT + 0.025, 0.07], [OX.fq24 - 0.029, FT + 0.025, 0.07], [OX.fq24 - 0.029, FT + 0.025, 0.02], [OX.fq24 - 0.029, FT, 0.02]], P_C),
      thin(D4I, [[PVm, PT, 0.074], [PVm, FT + 0.031, 0.074], [OX.fq24 - 0.023, FT + 0.031, 0.074], [OX.fq24 - 0.023, FT + 0.031, 0.02], [OX.fq24 - 0.023, FT, 0.02]], M_C),
    );
    item(() => has('q4p') && stepIs('q4p'), B, d4tag(X.tag(D4I, '220V：柜里原有的 X0 控制电源端子（原有空气开关后面）→ 75W开关电源底下（N L）<br>电源顶上（−V +V）出 24V → FQ24 顶上的 DC24V', [OX.x0 - 0.05, OX.rail - 0.17, 0.1], `${TG} tag-note`)));
  }
  // 485（方式一）：FQ24 顶上「下行」口 → 往上进上线槽 → 往右到右边竖线槽 → 下来接两台变频器
  const O485 = [[OX.fq24 - 0.004, FT, ZW], [OX.fq24 - 0.004, L.ductUp, ZW], ...tail485];
  item('q4w', B, g485(DUTY4.g, O485, 0.0018), trace485(OX.fq24 - 0.004));
  // 说明牌照第 3 条（a3.js 的 TRACE_AT，11-16 大脑定）：放在柜子右侧板外面、右边竖线槽半腰那么高，牌子左边对着这个点往右排；只在接 485 那一步出。
  //   放竖线槽上会压住 2# 变频器正面，放柜里右上角会和 FQ24 的名字牌挨着被自动收起；也不算进这一步的取景（算进去镜头退到 4.5 m 以外，FQ24 的名字牌就不出了）
  { const t = d4tag(X.tag(DUTY4.g, '← 绿色虚线：485 线在线槽里的走向', [CW / 2 + 0.03, (L.ductUp + PY485) / 2, ZC + 0.02], 'tag tag-dim tag-lib'));
    t.center.set(0, 0.5);
    item(() => (has('q4w') && stepIs('q4w')) || (has('pbw') && stepIs('pbw')), B, t); }
  // 柜门按钮的线（柜里，fq24-ctl.js）：8 根线从 4 个插板直着往下进下线槽（在线槽里走到左边竖线槽，看不见），线槽盖上贴一条插板名、红蓝虚线标走向
  item('q4c', B, ...plugDrops(ctx, DUTY4.g, [OX.fq24, OX.rail - 0.051 + 0.008, ZP + 0.036], L.ductLow + 0.008), plugCaption(DUTY4.g, [OX.fq24, L.ductLow, ZP + 0.0493]),
    ductTrace(DUTY4.g, [[OX.fq24 - 0.046, L.ductLow, ZC], [-L.sideX + 0.014, L.ductLow, ZC]], [CT_R, CT_B]));
  item(() => has('q4c') && stepIs('q4c'), B, d4tag(X.tag(D4I, '4 个插板：旋钮插板 × 2、启停插板 × 2<br>每个插板一<b class="lib-red">红</b>一<b class="lib-blue">蓝</b>，直着进下面的线槽<br><b class="lib-blue">蓝线</b> → 它自己的旋钮 / 启动按钮<br><b class="lib-red">红线</b> → 这台泵的「本地 / 飞奕」旋钮<br>线槽盖上的虚线：线在线槽里的走向', [OX.fq24 - 0.16, L.ductLow + 0.04, 0.08], `${TG} tag-note`)));
  // ③ 牌子：装在原有柜子里 + 配套原则
  item(() => LIB.stage === 3 && isOld() && camIn('a4q4rec'), B, d4tag(X.tag(DUTY4.g, '装进客户原有的 <b>4# 柜</b> · 不另加箱子、不贴飞奕标', [OX.fq24, L.rail + 0.2, L.vfdFront], `${TG} tag-note`)));
  item(() => LIB.stage === 3 && isOld() && camIn('a4q4rec'), B, d4tag(X.tag(DUTY4.g, '<b>FQ24 × 1</b> · 每 2 台水泵一个（管冷冻泵 1#、2#）<br><b>75W开关电源 × 1</b> · 每个装 FQ24 的柜子一个（空气开关用柜里原有的）', [0, L.vfdBot - 0.08, L.vfdFront + 0.05], `${TG} tag-rule`)));

  // =====================================================================================================
  // 柜外的线（不归楼的组；世界坐标）
  // =====================================================================================================
  const G = new THREE.Group();
  G.userData.campusSkip = true;
  G.userData.lib = B;
  world.add(G);
  const not6 = (f) => () => LIB.stage !== 6 && (f ? f() : true);
  // 原有 485 总线：原有集控箱 → 沿顶板 → 2#、1# 主机控制柜上方 → 往下进柜顶。方式二装了 WTEE 以后，每台主机那一截改落到它的飞奕箱顶（见下面 boxes）
  const YB = 3.62, ZB = CH[0].exit.z, b0 = top(-0.2);
  //   分两截画：出原有集控箱顶、沿西墙那一截一直在；横穿机房去主机的那一截和各台主机的落线记在 busFar 里——镜头在配电室这边时，
  //   镜头其实退在机房中间，这几根线正好从镜头前面斜穿过去（11-16 大脑走查），这时先收起（见 tick）
  const busFar = [];
  item(not6(), B, pipe(G, [b0.toArray(), [b0.x, YB, b0.z], [b0.x, YB, ZB]], WR, OLD));
  busFar.push(item(not6(), B, pipe(G, [[b0.x, YB, ZB], [CH[0].exit.x, YB, ZB]], WR, OLD)));
  CH.forEach((c) => busFar.push(item(not6(() => !has(WB_KEY(c.n))), B, pipe(G, [[c.exit.x, YB, ZB], c.exit.toArray()], WR, OLD))));
  // 原有控制线：原有集控箱 → 4# 柜顶（南头）。两种装法都不动
  { const k0 = top(0.29), d4 = new V3(...V(DUTY4, [-0.3, CHT + 0.02, -CD / 2 + 0.1]));
    item(not6(), B, pipe(G, [k0.toArray(), [k0.x, 2.5, k0.z], [k0.x, 2.5, d4.z], [d4.x, 2.5, d4.z], d4.toArray()], WR, OLD)); }
  // 方式一：总管两支温度传感器 → 沿顶板 → 4# 柜顶（北半边 x 0.2 进线）→ 上线槽 → FQ24 顶上（接法待核）
  const OIN = { CS: 0.2, EV: 0.212 };
  const senKeys = ['CS', 'EV'].filter((k) => HDR?.[k]);
  const oOut = (k) => { const e = HDR[k].exit, t = V(DUTY4, [OIN[k], CHT + 0.02, -CD / 2 + 0.1]); return [[e[0], e[1], e[2]], [e[0], 3.55, e[2]], [e[0], 3.55, t[2]], [t[0], 3.55, t[2]], t]; };
  const oIn = (k) => { const tx = OX.fq24 + (k === 'CS' ? 0.012 : 0.022); return [[OIN[k], CHT, -CD / 2 + 0.1], [OIN[k], L.ductUp + 0.006, -CD / 2 + 0.1], [OIN[k], L.ductUp + 0.006, ZP + 0.035], [tx, L.ductUp + 0.006, ZP + 0.035], [tx, FT, ZP + 0.035]]; };
  // 顶板那一段（总管 → 4# 柜上方）和落进柜顶那一段分开画：镜头在 4# 柜这边（从东往西看）时，顶板那段正好朝镜头伸过来、斜着劈开画面，这时只收起它（tick 里）
  const oRuns = [];
  for (const k of senKeys) {
    const pts = oOut(k), run = pipe(G, pts.slice(0, 4), WR, GREEN);
    oRuns.push(run);
    item(k === 'CS' ? 'q4cs' : 'q4ev', B, run, pipe(G, pts.slice(3), WR, GREEN), g485(DUTY4.g, oIn(k), 0.0018));
  }
  const senDotsO = senKeys.map((k) => pulse(SIG, path([...oOut(k), ...oIn(k).map((p) => V(DUTY4, p))]), { color: DOT, r: 0.035 })); // ④ 拉线那一步：从总管一路跑到 FQ24
  // ⑤ 镜头在柜里，顶板那一段收着（见 tick）：光点只跑从柜顶进来到 FQ24 这一段，小一号
  const senDotsO5 = senKeys.map((k) => pulse(SIG, path([oOut(k)[3], ...oIn(k).map((p) => V(DUTY4, p))]), { color: DOT, r: 0.012 }));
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
  const boxes = mountBoxes(ctx, { M, isNew, pre: PRE, fxDown: TL.dn, fxHand: [1e9, 1e9 + 1], rowTag: 'under' });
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
    busFar.push(item(not6(() => has(WB_KEY(n))), B, pipe(G, [[e.x, YB, ZB], [e.x, YB, e.z], e.toArray()], WR, OLD)));
    // 485 光点：W01P → WTEE → 北侧板 → 两个柜子中间 → 主机控制柜里中间线槽 → 竖线槽 → 主控板 485 口（柜里那一段照 a1-box.js 的 aCab，同一条路）
    const SW = -cc.w / 2, GAP = 0.02, BWALL = SW - GAP, zw = c.zp + 0.034;
    const aCab = [[-0.065, 0.322, c.zb + 0.006], [-0.05, 0.322, c.zb + 0.006], [-0.05, 0.322, zw], [-0.043, 0.322, zw], [-0.043, 0.19, zw], [SW - GAP / 2, 0.19, zw], [SW - GAP / 2, BOX.Y485, zw], [BWALL, BOX.Y485, zw]].map((q) => V(cc, q));
    const dot = pulse(SIG, path([...B2.slice().reverse(), ...IN.slice().reverse()].map((q) => V(FB, [q[0], q[1], q[2] + FZP])).concat(aCab.slice().reverse())), { color: DOT, r: 0.007 });
    return { n, dot, FB };
  });
  item(() => has(WB_KEY(1)) && stepIs(WB_KEY(1)), B, X.tag(boxes.FB1.g, '<b>WTEE 三通转换器</b>（待核）· 主控板 485 同时接原有集控和 W01P', [0, -0.035, 0.16 / 2 + 0.06], `${TG} tag-note`)); // 贴着箱底（再往下被讲解条挡住）

  // =====================================================================================================
  // 方式二 · 水泵：配电室西墙、4# 柜南边的飞奕箱（lib-a.js 的 pbox，门上贴飞奕标）。照第 3 条方式二，去掉 FQ31
  //   pbox.inside 坐标：x 往北（画面右边，4# 柜那边）、y 从箱底算、z 在安装板前面；上导轨中心 y 0.305、下导轨 0.115（箱宽 0.52、高 0.46）
  //   上导轨从左到右紧挨着：空气开关（产品库没有普通空开，借「4G开关」的外形）→ 75W开关电源 → FQ24；下导轨 FQ24 正下方 8 位接线端子 X2
  // =====================================================================================================
  const PB = { x: pbox.g.position.x, z: pbox.g.position.z };
  const NBX = { brk: -0.092, psu: -0.05, fq24: 0.018, R: 0.305, R2: 0.115 };
  const BRK_H = 0.0795;
  const BI = (pts, col, r = 0.0011) => thin(pbox.inside, pts, col, r);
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
    G.add(g);
    item(() => has('nspot') && !has('pbBox'), B, g);
    item(() => has('nspot') && !has('pbBox') && camIn('a4spot'), B, X.tag(world, '<b>预留</b> · 飞奕箱挂这里（4# 柜和原有集控箱中间，旁边 4# 柜有电源）', [AX0 + 0.1, H1 + 0.2, PB.z], `${TG} tag-note`));
  }
  {
    const fq = X.din(pbox, 'FQ24', [NBX.fq24, NBX.R - 0.051], { scale: 1, text: 'FQ24 · 冷冻泵 1#、2#', labelAt: [0, 0.14, 0.1] });
    fq.position.z = 0;
    tagLib(fq, 'a4pb', B);
    fq.userData.libOnly = true;
    const brk = new THREE.Group();
    brk.position.set(NBX.brk, NBX.R - BRK_H / 2, 0);
    brk.add(X.product('4G开关', 1));
    pbox.inside.add(brk);
    item('a4pb', B, brk, pbdim(X.tag(pbox.inside, '空气开关 · 220V 进线', [NBX.brk - 0.02, 0.45, 0.1], 'tag tag-dim tag-lib')));
    const ps = ctx.psu(pbox.inside, [NBX.psu, NBX.R, 0], { watt: 75, scale: 1, key: 'a4pb', schemes: B, to: [], io: 'real' }); // 照模型的端子：220V 底下进、24V 顶上出
    if (ps.tag) ps.tag.position.set(0, -ps.h / 2 - 0.03, 0.08), pbdim(ps.tag);
    // 下导轨的接线端子 X2（fq24-ctl.js）：8 位，正对着 FQ24 的 4 个插板
    item('a4pb', B, x2Terminals(pbox.inside, [NBX.fq24, NBX.R2]), pbdim(X.tag(pbox.inside, '接线端子 X2（8 位）· 接柜门按钮', [NBX.fq24 - 0.2, NBX.R2, 0.06], 'tag tag-dim tag-lib')));
    const PH = ps.h ?? 0.129, PT = NBX.R + PH / 2, PB0 = NBX.R - PH / 2, PW = 0.032;
    const BT = NBX.R + BRK_H / 2 - 0.002, BB = NBX.R - BRK_H / 2 + 0.003, FTB = NBX.R - 0.051 + 0.104;
    const PN = NBX.psu - PW * 0.15, PLx = NBX.psu + PW * 0.25, PVm = NBX.psu - PW * 0.25, PVp = NBX.psu + PW * 0.25;
    const GX = NBX.brk - 0.033; // 220V 进箱的格兰头（空开左边）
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
      BI([[GX + 0.003, 0.012, 0.05], [GX + 0.003, BT + 0.02, 0.05], [NBX.brk - 0.009, BT + 0.02, 0.05], [NBX.brk - 0.009, BT, 0.05]], N_C),
      BI([[GX - 0.003, 0.012, 0.056], [GX - 0.003, BT + 0.026, 0.056], [NBX.brk + 0.009, BT + 0.026, 0.056], [NBX.brk + 0.009, BT, 0.056]], L_C),
      BI([[NBX.brk - 0.009, BB, 0.05], [NBX.brk - 0.009, PB0 - 0.05, 0.05], [PN, PB0 - 0.05, 0.07], [PN, PB0 - 0.035, 0.07]], N_C),
      BI([[NBX.brk + 0.009, BB, 0.056], [NBX.brk + 0.009, PB0 - 0.044, 0.056], [PLx, PB0 - 0.044, 0.07], [PLx, PB0 - 0.035, 0.07]], L_C),
      // 24V：电源顶上 +V、−V → FQ24 顶上 DC24V
      BI([[PVp, PT, 0.07], [PVp, FTB + 0.025, 0.07], [NBX.fq24 - 0.029, FTB + 0.025, 0.07], [NBX.fq24 - 0.029, FTB + 0.025, 0.02], [NBX.fq24 - 0.029, FTB, 0.02]], P_C),
      BI([[PVm, PT, 0.074], [PVm, FTB + 0.031, 0.074], [NBX.fq24 - 0.023, FTB + 0.031, 0.074], [NBX.fq24 - 0.023, FTB + 0.031, 0.02], [NBX.fq24 - 0.023, FTB, 0.02]], M_C),
    );
    item(() => has('a4ppw') && stepIs('a4ppw'), B, X.tag(pbox.g, '220V：取自旁边的 4# 柜 → 空气开关 → 75W开关电源底下（N L）· 顶上出 24V → FQ24', [0.2, -0.1, 0.12], `${TG} tag-note`));
    // 485（绿）：FQ24「下行」→ 箱顶出线（箱外到 4# 柜顶那段是 lib-a.js 的 pbw）→ 4# 柜顶进线 → 上线槽 → 右边竖线槽 → 两台变频器
    item('pbw', B, Object.assign(BI([[NBX.fq24 - 0.004, FTB, 0.03], [NBX.fq24 - 0.004, 0.405, 0.03], [0.12, 0.405, 0.03], [0.12, 0.405, 0.12], [0.12, 0.46, 0.12]], GREEN, 0.0018), { material: W485 }),
      g485(DUTY4.g, [[0.3, CHT, -CD / 2 + 0.13], [0.3, L.ductUp, -CD / 2 + 0.13], [0.3, L.ductUp, ZW], ...tail485], 0.0018), trace485(0.3));
    // 控制线（fq24-ctl.js）。a4nb 箱里：4 个插板各出一红一蓝，直着往下接 X2 上口；X2 下口 8 芯收拢成一根灰色护套的控制线，从箱底格兰头出箱
    item('a4nb', B, ...plugDrops(ctx, pbox.inside, [NBX.fq24, NBX.R - 0.051 + 0.008, 0.036], NBX.R2 + X2_TOP), ...x2Tail(ctx, pbox.inside, [NBX.fq24, NBX.R2], 0.012, 0.03));
    item(() => has('a4nb') && stepIs('a4nb'), B, pbtag(X.tag(pbox.inside, 'X2 从左到右：1、2 位 旋钮插板 1# 泵 · 3、4 位 旋钮插板 2# 泵<br>5、6 位 启停插板 1# 泵 · 7、8 位 启停插板 2# 泵<br>每个插板一<b class="lib-red">红</b>一<b class="lib-blue">蓝</b>，直着接到 X2；下口并成一根 8 芯控制线出箱', [NBX.fq24 + 0.235, 0.15, 0.06], `${TG} tag-note`)));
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
    item(() => has('a4nc') && stepIs('a4nc'), B, X.tag(world, '上面灰色这根：<b>8 芯控制线</b>，飞奕箱 X2 → 顺墙（管卡固定）→ 4# 柜南侧板进柜<br>下面黑色那根：220V 电源线，从 4# 柜引到飞奕箱', [XW + 0.05, YC - 0.17, (W0.z + SOUTH) / 2 + 0.05], `${TG} tag-note`));
    // 温度传感器线进箱（箱顶 x ±0.05 进来，lib-a.js 的箱外线到箱顶为止）→ FQ24 顶上（接法待核）
    //   （下面 nIn 是同一条路，给 ⑤ 的光点用）
    item('tCSw', B, Object.assign(BI([[0.05, 0.46, 0.02], [0.05, 0.44, 0.02], [NBX.fq24 + 0.012, 0.44, 0.02], [NBX.fq24 + 0.012, FTB, 0.02]], GREEN, 0.0018), { material: W485 }));
    item('tEVw', B, Object.assign(BI([[-0.05, 0.46, 0.02], [-0.05, 0.447, 0.02], [NBX.fq24 + 0.022, 0.447, 0.02], [NBX.fq24 + 0.022, FTB, 0.02]], GREEN, 0.0018), { material: W485 }));
  }
  // ③ 牌子：新加飞奕箱 + 配套原则
  //   两块牌都放在箱子正上方的墙面上（箱顶 0.46；原来配套牌在箱子北边，盖住了 4# 柜的铭牌，还和 FQ24 的名字牌挨着——11-16 大脑走查）
  item(() => LIB.stage === 3 && isNew() && camIn('a4box'), B, X.tag(pbox.g, '新加<b>飞奕箱</b> · 产品单独装、单独接线 · 门上贴飞奕标', [0, 1.0, 0.12], `${TG} tag-note`));
  item(() => LIB.stage === 3 && isNew() && camIn('a4box'), B, X.tag(pbox.g, '<b>FQ24 × 1</b> · 每 2 台水泵一个（管冷冻泵 1#、2#）<br><b>空气开关 + 75W开关电源</b> · 每个飞奕箱各一个', [0, 0.76, 0.12], `${TG} tag-rule`));
  // 方式二的通讯光点：温度读数沿 lib-a.js 那两根线跑回飞奕箱；FQ24 → 4# 柜变频器（箱外那段和 lib-a.js 的 pbw 线同一条路）
  const senPts = (k) => { const e = HDR[k].exit, dz = k === 'CS' ? -0.05 : 0.05; return [[e[0], e[1], e[2]], [e[0], 3.55, e[2]], [e[0], 3.55, PB.z + dz], [AX0 + 0.06, 3.55, PB.z + dz], [AX0 + 0.06, 1.91, PB.z + dz]]; };
  const senDotsN = senKeys.map((k) => pulse(SIG, path(senPts(k)), { color: DOT, r: 0.035 })); // ④ 拉线那一步
  // 镜头在配电室这边时顶板上那两根线收着（见 tick），箱顶换成两小段接头；⑤ 光点只跑 接头 → 箱里 → FQ24 这一段
  const STUB_Y = 2.45, nIn = { CS: [[0.05, 0.46, 0.02], [0.05, 0.44, 0.02], [NBX.fq24 + 0.012, 0.44, 0.02], [NBX.fq24 + 0.012, NBX.R - 0.051 + 0.104, 0.02]], EV: [[-0.05, 0.46, 0.02], [-0.05, 0.447, 0.02], [NBX.fq24 + 0.022, 0.447, 0.02], [NBX.fq24 + 0.022, NBX.R - 0.051 + 0.104, 0.02]] };
  const stubPts = (k) => { const q = senPts(k)[4]; return [[q[0], STUB_Y, q[2]], q]; };
  let hideRunN = false;
  item(() => has('tCSw') && hideRunN, B, ...senKeys.map((k) => pipe(G, stubPts(k), WR, GREEN)));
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
  item(() => has('ddc1') && camIn('a4ddc'), B, X.tag(DDC.g, '<b>原有集控箱 · DDC</b><br>现在管着主机、水泵<br>只按固定设定跑', [0, DDC.h + 0.42, 0.12], `${TG} tag-note`));
  item(() => has('a4rooms') && camIn('rooms'), B, ...ROOMS.map((r, i) => X.tag(world, `${i + 3}F 客房 <b>24.5 ℃</b> · 已经够凉，没人看得到`, r.at, `${TG} tag-warn`)));
  item(() => LIB.stage === 1 && camIn('a4chl'), B, X.tag(world, '1# 主机功率 <b>168 kW</b>', KW_AT, TG));
  item(() => LIB.stage === 1 && camIn('a4chl'), B, X.tag(c1.g, '主机出水 <b>7 ℃</b> · 常年不调', [0, c1.h + 0.22, c1.d / 2 + 0.05], `${TG} tag-warn`)); // lib-a.js 的 out7 整块都在，看水泵那一站时挨着温差牌
  const pumpTag = X.tag(world, '', hzAt, TG);
  item(() => (LIB.stage === 1 && camIn('a4pumps')) || seg5(5), B, pumpTag);
  const dtTag = X.tag(world, '', dtAt, TG);
  item(() => (LIB.stage === 1 && camIn('a4pumps')) || seg5(5), B, dtTag);
  // ②
  item(() => has('pre485') && camIn('in1'), B, X.tag(c1.g, '这根 485 线原来就接到原有集控箱', [-0.17, c1.h + 0.12, c1.inside.position.z + 0.03], TG));
  // ③ 温度传感器
  const ruleAt = [sp('EV')[0] + 1.5, 3.4, sp('EV')[2]];
  item(() => LIB.stage === 3 && camIn('a4hdr'), B, X.tag(world, '<b>温度传感器 × 2</b> · 每个水系统一套（进回水温度 + 变送器）<br>供水、回水总管各一支，线接 FQ24（接法待核）', ruleAt, `${TG} tag-rule`));
  // ④ 拉线那一步：这两根线又长又细，说明牌
  item(() => stepIs('q4cs') || stepIs('tCSw'), B, X.tag(world, '温度传感器的线 → FQ24（接法待核）', [-12, 4.05, 1.4], TG));
  // ⑤
  const swAt = V(DUTY4, [0, 0.86, CD / 2 + 0.12]);
  const tSw = X.tag(world, '', swAt, TG);
  const SXR = -7.8; // 两间客房 4G 温湿度的 x（lib-a.js 的 ROOMS）
  for (const fi of [2, 3]) item(() => seg5(1) && ft() > TL.room, B, X.tag(world, `${fi + 1}F 实测 <b>24.5 ℃ · 58%</b>`, [SXR, FLOORS[fi] + 2.25, -2.9], TG));
  item(() => S5() && ft() > TL.say && ft() < TL.s[2] && tourI() <= 2, B, X.tag(G, '<b>云平台：</b>两间客房都够凉 → 出水温度可以调高', [CLOUD2[0], CLOUD2[1] + 0.8, CLOUD2[2]], `${TG} tag-cmd`)); // 挂在不归楼的组里：云在楼外，挂 world 会被园区按坐标归到别的楼、跟着藏掉
  // 指令牌、功率牌放在柜子右边（北边，压在旁边主机配电柜的门上）：⑤ 讲解条占了下半屏，镜头被高度卡住，牌子放柜子上下的话柜门上的屏只剩三十来像素高
  const TAGX = c1.w / 2 + 0.44, CMD_AT = [TAGX, c1.h * 0.8, c1.d / 2 + 0.05], KW5 = [TAGX, c1.h * 0.36, c1.d / 2 + 0.05];
  item(() => seg5(3) && isOld() && ft() >= TL.cmd, B, X.tag(c1.g, 'W01P → WTEE → 主控板：出水设定 <b>7 → 9 ℃</b>', CMD_AT, `${TG} tag-cmd`));
  item(() => seg5(3) && isNew() && ft() >= TL.cmd, B, X.tag(c1.g, '飞奕箱 W01P → WTEE → 主控板：出水设定 <b>7 → 9 ℃</b>', CMD_AT, `${TG} tag-cmd`));
  item(() => seg5(3) && ft() < TL.kw, B, X.tag(c1.g, '1# 主机功率 <b>168 kW</b>', KW5, TG));
  item(() => seg5(3) && ft() >= TL.kw, B, X.tag(c1.g, '1# 主机功率 <b>151 kW ↓ 约 10%</b>', KW5, `${TG} tag-cmd`));
  const SENS5 = '总管温度传感器 → FQ24：供回水温差 <b>2.5 ℃</b>，偏小';
  item(() => seg5(4) && isOld() && ft() < TL.vfd[0], B, d4tag(X.tag(DUTY4.g, SENS5, [OX.fq24 + 0.1, L.rail + 0.2, L.vfdFront], `${TG} tag-warn`)));
  item(() => seg5(4) && isOld() && ft() >= TL.vfd[0], B, d4tag(X.tag(DUTY4.g, '<b>FQ24 → 变频器</b>：按供回水温差降到 <b>40 Hz</b>', [OX.fq24 + 0.1, L.rail + 0.2, L.vfdFront], `${TG} tag-cmd`)));
  item(() => seg5(4) && isNew() && ft() < TL.vfd[0], B, X.tag(pbox.g, SENS5, [0, 0.62, 0.14], `${TG} tag-warn`));
  item(() => seg5(4) && isNew() && ft() >= TL.vfd[0], B, X.tag(pbox.g, '<b>FQ24 → 变频器</b>：按供回水温差降到 <b>40 Hz</b>', [0, 0.62, 0.14], `${TG} tag-cmd`));

  // ---------- 下发、上云 ----------
  const down = link(SIG, CLOUDV, W01[0].ctl.antennaTip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }); // 方式一：云平台 → 1# 主机柜顶天线
  const roomUp = ROOMS.map((r) => link(SIG, new V3(...r.at), CLOUDV, { color: BLUE, lift: 1.0, dots: 4, speed: 0.45, opacity: 0.85, near: 0.04, far: 0.14 })); // ⑤ 客房 → 云平台（⑤ 里共用的上云线都收了）

  // ---------- ⑥：主机一排（方式二每台旁边一个飞奕箱，a1-box.js 自己画）、典型房间一排、水泵和水系统 ----------
  const rooms = mountRooms(ctx, { modes: B, count: () => LIB.qty?.rooms ?? 2 });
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
  const pumpsBox = () => box3([CHWP[2].gx - 0.9, 0, PZ - 0.9], [CHWP[0].gx + 0.9, 1.5, PZ + 0.9]);
  VIEW.a4ddc = () => ({ box: union(cabBox(DDC, 0.6), cabBox(DUTY4, 0.1)), dir: [1, 0.3, 0.25] }); // ① 原有集控箱 + 北边的 4# 变频器柜
  VIEW.a4chl = () => ({ box: union(chlBox(0), chlBox(1), cabBox(CH[0].cc, 0.35), cabBox(CH[1].cc, 0.35)), dir: [1, 0.42, 0.62] });
  VIEW.a4pumps = () => ({ box: union(pumpsBox(), ptBox(hzAt, 0.3), ptBox(dtAt, 0.35)), dir: [0.4, 0.5, 1] });
  VIEW.a4door2 = () => ({ box: union(ptBox(V(DUTY4, [0, 0.52, CD / 2 + 0.02]), 0.26), ptBox(V(DUTY4, [0, 0.76, CD / 2 + 0.02]), 0.1)), dir: [1, 0.15, -0.2], pad: 1.05 }); // ② 4# 柜门正面（门关着）
  const vfdBox = () => union(ptBox(V(DUTY4, [VX[0], (L.vfdTop + L.vfdBot) / 2, 0]), 0.27), ptBox(V(DUTY4, [VX[1], (L.vfdTop + L.vfdBot) / 2, 0]), 0.27), ptBox(V(DUTY4, [0, L.vfdBot - 0.045, L.vfdFront]), 0.12));
  VIEW.a4vfd = () => ({ box: vfdBox(), dir: [1, 0.15, -0.25] }); // ② 两台变频器近景，看得清 485 口
  VIEW.a4vfdO = () => ({ box: union(vfdBox(), ptBox(V(DUTY4, [(L.spot[0] + L.spot[1]) / 2, L.rail + 0.08, ZP]), 0.16)), dir: [1, 0.15, 0.06] }); // 方式一 ②：485 口 + 导轨上的空位
  VIEW.a4spot = () => ({ box: union(box3([AX0, 1.3, PB.z - 0.4], [AX0 + 0.25, 2.25, PB.z + 0.4]), ptBox([AX0 + 0.1, 2.11, PB.z], 0.25)), dir: [1, 0.2, -0.2], pad: 1.3 }); // 方式二 ②：4# 柜南边西墙上的预留位
  VIEW.a4sock = () => ({ box: box3([-9.0, FLOORS[2] + 0.8, -3.0], [-6.6, FLOORS[3] + 2.0, -2.5]), dir: [0.12, 0.1, 1] });
  VIEW.a4wt = () => ({ box: bxc(c1, [-0.09, 0.125, CH[0].zp], [0.06, 0.36, CH[0].zp + 0.05]), dir: [1, 0.12, -0.1], pad: 1.0 }); // ④ WTEE 那一步：主控板 485 口、WTEE 和中间线槽拉近
  VIEW.a4q4 = () => ({ box: union(ptBox(V(DUTY4, [OX.fq24 - 0.03, L.rail, ZP]), 0.12), ptBox(V(DUTY4, [OX.fq24, L.rail + 0.17, ZP + 0.1]), 0.04)), dir: [1, 0.2, 0.1], pad: 1.05 }); // 方式一 ④：只框导轨上那几件
  VIEW.a4q4rec = () => ({ box: union(ptBox(V(DUTY4, [OX.fq24 - 0.03, L.rail, ZP]), 0.13), ptBox(V(DUTY4, [OX.fq24, L.rail + 0.2, L.vfdFront]), 0.06), ptBox(V(DUTY4, [0, L.vfdBot - 0.08, L.vfdFront + 0.05]), 0.08)), dir: [1, 0.2, 0.1], pad: 1.05 }); // 方式一 ③：导轨上那几件 + 说明牌、配套原则牌
  VIEW.a4q4p = () => ({ box: union(ptBox(V(DUTY4, [OX.psu + 0.02, L.rail, ZP]), 0.11), ptBox(V(DUTY4, [OX.x0, L.rail, ZP]), 0.04), ptBox(V(DUTY4, [OX.x0 - 0.05, L.rail - 0.17, ZP + 0.1]), 0.06)), dir: [1, 0.15, 0.12], pad: 1.05 }); // 方式一 接电
  VIEW.a4q4w = () => ({ box: union(ptBox(V(DUTY4, [OX.fq24, L.rail, ZP]), 0.08), ptBox(V(DUTY4, [VX[0], PY485, PZ485]), 0.1), ptBox(V(DUTY4, [VX[1], PY485, PZ485]), 0.1), ptBox(V(DUTY4, [L.sideX, (L.ductUp + PY485) / 2, ZW]), 0.06)), dir: [1, 0.15, 0.08] }); // 方式一：FQ24 → 两台变频器的 485 线
  VIEW.a4q4c = () => ({ box: bxc(DUTY4, [OX.fq24 - 0.07, L.ductLow - 0.02, ZP], [OX.fq24 + 0.07, L.rail - 0.012, ZP + 0.07]), dir: [1, 0.1, 0.04], pad: 1.0 }); // 方式一 插板出线
  VIEW.a4door3 = () => { // 过门 + 门背面：柜门开着，从门里面那一侧看，沿侧板的软管、过门那一段余量、门背面一排线和两组按钮一屏
    const o = V(DUTY4, [0, 0, 0]), n = V(DUTY4, [-Math.sin(-1.95), 0, -Math.cos(-1.95)]);
    return { box: union(...[[0, 0.455], [0, 0.845], [0.64, 0.455], [0.64, 0.845]].map(([u, y]) => ptBox(V(DUTY4, doorPt(u, y)), 0.01))), dir: [n[0] - o[0], 0.2, n[2] - o[2]], pad: 1.0 }; // 从门轴（过门软管）框到 2# 泵那组按钮，上面留出说明牌的位置（照第 3 条）
  };
  VIEW.a4door = () => ({ box: union(ptBox(V(DUTY4, [0, 0.52, CD / 2 + 0.02]), 0.24), ptBox(V(DUTY4, [0, 0.86, CD / 2 + 0.12]), 0.12)), dir: [1, 0.18, -0.25], pad: 1.1 }); // 柜门近景：两个「本地 / 飞奕」旋钮
  VIEW.a4hdr = () => ({ box: union(ptBox(sp('CS'), 0.7), ptBox(sp('EV'), 0.7), ptBox(ruleAt, 0.35)), dir: [0.45, 0.55, 1], pad: 1.25 });
  VIEW.a4wires = () => ({ box: union(cabBox(DUTY4, 0.2), ptBox(sp('CS'), 0.4), ptBox(sp('EV'), 0.4), box3([-20.2, 1.4, -0.4], [-4.6, 4.2, 3.4])), dir: [0.12, 0.32, 1] }); // 从南边略高处看：顶板上那段线横着穿过画面
  VIEW.a4wires2 = () => ({ box: union(cabBox(pbox, 0.2), ptBox(sp('CS'), 0.4), ptBox(sp('EV'), 0.4), box3([-20.2, 1.4, -1.1], [-4.6, 4.2, 3.4])), dir: [0.12, 0.32, 1] });
  for (const [k, fi] of [['a4rm3', 2], ['a4rm4', 3]]) VIEW[k] = () => ({ box: box3([-8.7, FLOORS[fi] + 0.85, -3.0], [-6.2, FLOORS[fi] + 2.3, -2.5]), dir: [0.12, 0.1, 1] });
  VIEW.a4up = () => ({ box: union(chlBox(0), chlBox(1), roomsBox(), ptBox(CLOUD2, 0.9)), dir: S_DIR }); // ④ 上云：两台主机、两间客房、楼外的云平台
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
  VIEW.a4up2 = () => ({ box: union(chlBox(0), chlBox(1), cabBox(FBS[0], 0.4), cabBox(FBS[1], 0.4), roomsBox(), ptBox(CLOUD2, 0.9)), dir: S_DIR });
  // ⑤
  VIEW.a4fxup = () => ({ box: union(roomsBox(), ptBox(CLOUD2, 0.9)), dir: S_DIR }); // 客房 → 云平台
  VIEW.a4fxdn = () => ({ box: union(chlBox(0), cabBox(c1, 0.6), ptBox(CLOUD2, 0.9)), dir: S_DIR }); // 云平台 → 主机的橙色飞线
  VIEW.a4fxchl = () => ({ box: union(cabBox(c1, 0.05), ptBox(V(c1, [TAGX, c1.h * 0.58, c1.d / 2]), 0.06)), dir: [1, 0.2, 0.22], pad: 1.0 }); // 主机柜门：门上的屏，右边指令牌、功率牌
  VIEW.a4fxchl2 = () => ({ box: union(cabBox(c1, 0.05), cabBox(FBS[0], 0.05), ptBox(V(c1, [TAGX, c1.h * 0.58, c1.d / 2]), 0.06)), dir: [1, 0.2, 0.22], pad: 1.0 });
  VIEW.a4pump5 = () => ({ box: union(pumpsBox(), ptBox(hzAt, 0.3), ptBox(dtAt, 0.35)), dir: [0.4, 0.5, 1] });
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

  // =====================================================================================================
  // 方案
  // =====================================================================================================
  const W01P_KEYS = ['rail1', 'w1', 'ant1', 'rail2', 'w2', 'ant2']; // 不用 w1w / w2w（那根是 W01P 直接接主控板，本条经 WTEE）
  const DOOR_TXT = '接柜门按钮（过门、门背面）：线从竖线槽出来穿进过门软管（留一段余量，开关门不扯线），到门背面照接线图接：蓝线各接自己的「工频 / 变频」旋钮、启动按钮，红线都接这台泵的「本地 / 飞奕」旋钮';
  const sensorStep = { text: '冷冻水供水、回水总管各装一支温度传感器（进回水温度 + 变送器，一个水系统一套）', show: ['tCS', 'tEV'], cam: 'a4hdr', doors: [] };
  const roomSteps = [
    { text: '3F 客房后墙 1.5 m 装一台 4G 温湿度，插 220V 插座（适配器转 24V），线顺墙接到温湿度出线口', show: ['r1', 'r1p'], cam: 'b2rm3', doors: [] },
    { text: '4F 客房同样装一台（每个典型房间一个）', show: ['r2', 'r2p'], cam: 'b2rm4', doors: [] },
  ];
  const knobStep = { text: '关上 4# 柜门，两个「本地 / 飞奕」旋钮打到「飞奕」：飞奕接管（FQ24 先存好两台变频器原有的参数）；打回「本地」就回到原来的控制方式，原有集控保留做备用', show: ['knobOn'], cam: 'a4door', doors: [] };
  const tour5 = (chl, link5) => [{ label: '4# 柜门 · 打到飞奕', cam: 'a4door', hold: 99 }, { label: '客房 → 云平台', cam: 'a4fxup', hold: 99 }, { label: '云平台 → 主机', cam: 'a4fxdn', hold: 99 }, { label: '出水 7 → 9 ℃', cam: chl, hold: 99 }, { label: '温差 → FQ24 → 变频器', cam: link5, hold: 99 }, { label: '水泵 50 → 40 Hz', cam: 'a4pump5' }];
  const HIDE6 = ['q4d', 'tCS', 'tEV', 'knobOn']; // ⑥ 换成一排一排的：配电室里装好的东西、总管上的传感器先收起
  plan = {
    v2: true,
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: '主机 + 水泵',
    fxFlow: 0.8,
    cloudAt: CLOUD2,
    roles: {
      W01P: '485 经 WTEE 三通和原有集控一起接主机主控板，按房间温度远程调出水温度；自带 4G 上云。每台主机一个：方式一装进主机自己的控制柜，方式二装在这台主机旁边新加的飞奕箱里',
      '30W开关电源': '导轨电源，220V 转 24V，只给同一台主机的 W01P 供电。每台主机一个：方式一装在主机控制柜里 W01P 旁边的空位，方式二装在这台主机的飞奕箱里',
      '4G温湿度': '装在典型房间，测实际温湿度，4G 直接上云（插 220V 插座，适配器转 24V）',
      FQ24: '顶上「下行」485 口手拉手接冷冻泵 1#、2# 两台变频器，按供回水温差调水泵频率；下面 4 个插板接柜门上的「工频 / 变频」旋钮和启停按钮，「本地 / 飞奕」旋钮切谁说了算；每 2 台水泵一个。方式一装进客户原有的 4# 柜，方式二装进 4# 柜旁边新加的飞奕箱',
      '温度传感器': '冷冻水供水、回水总管各一支，测温差（进回水温度 + 变送器），线接 FQ24（接法待核）',
    },
    gap: 'WTEE 三通转换器原文没写（照 04 号「控制系统并存」画，待核，不进清单）；温度传感器怎么接进 FQ24、FQ24 怎么上云，原文没写，待核；旋钮在「本地」时原有集控还能不能控水泵，待核。',
    stages: {
      1: { say: '原有集控箱（DDC）管着主机和水泵：出水常年 7 ℃、冷冻泵一直 50 Hz，客房其实已经够凉。', keys: ['a4rooms', 'ddc1'], doors: [], cam: 'a4ddc', quiet: true,
        tour: [{ label: '原有集控箱', cam: 'a4ddc', hold: 3.2 }, { label: '主机', cam: 'a4chl', hold: 3.0 }, { label: '客房', cam: 'rooms', hold: 3.0 }, { label: '水泵', cam: 'a4pumps' }] },
      2: { say: '现成能用的：主控板 485 口、4# 柜门按钮、变频器 485 口、导轨空位和 X0 电源端子、客房 220V 插座。', keys: ['has485', 'pre485', 'a4btn', 'vfd485', 'q4spot', 'rsock'], doors: ['c1'], quiet: true,
        tour: [{ label: '主机 485 口', cam: 'in1', hold: 3.2 }, { label: '4# 柜门按钮', cam: 'a4door2', hold: 3.4 }, { label: '4# 柜 · 485 口和空位', cam: 'a4vfdO', hold: 3.6 }, { label: '客房插座', cam: 'a4sock' }] },
      3: { say: '产品装进原有柜子：主机控制柜 W01P、4# 柜 FQ24，各配开关电源；客房 4G 温湿度、总管温度传感器。',
        keys: [...W01P_KEYS, 'wt1', 'wt2', 'q4', 'q4p', 'q4w', 'q4c', 'q4d', 'tCS', 'tEV', 'q4cs', 'q4ev', 'r1', 'r1p', 'r2', 'r2p', 'rrule', 'rrec'], doors: ['c1', 'c2'], cam: 'rec1', quiet: true,
        tour: [{ label: 'W01P · 主机控制柜', cam: 'rec1', hold: 3.4 }, { label: 'FQ24 · 4# 柜', cam: 'a4q4rec', hold: 3.4 }, { label: '过门 · 接柜门按钮', cam: 'a4door3', hold: 3.8 }, { label: '4G 温湿度 · 客房', cam: 'a4rm3', hold: 3.0 }, { label: '温度传感器 · 总管', cam: 'a4hdr' }] },
      4: { say: '跟着「下一步」一步步装。', quiet: true, cloudScale: 3.2 },
      5: { say: '旋钮打到「飞奕」→ 飞奕接管（原有集控保留做备用）：W01P 调高出水温度，FQ24 让水泵降频。', keys: ['cloud'], doors: [], cam: 'a4door', fx: true, quiet: true, hideUplink: true, cloudScale: 2.0, tour: tour5('a4fxchl', 'a4q4w') },
      6: { say: '点 − / + 改台数，画面和清单跟着变；每 2 台泵一个原有变频柜，里面加装 FQ24 + 75W开关电源。', keys: ['cloud'], hide: [...HIDE6, 'q4', 'q4p', 'q4w', 'q4c', 'q4cs', 'q4ev'], roomRow: true, doors: ['c1', 'c2'], cam: 'a4row6', row: true, quiet: true, hideUplink: true, cloudAt: CLOUD6, cloudScale: 2.4 },
    },
    ways: [
      { key: 'old', name: '原有柜子里加装', steps: [
        { text: '打开 1# 主机控制柜（客户原有），主控板右边装一段导轨卡上 W01P，下面的空位装一个 30W开关电源（每台主机一套）', show: ['rail1', 'w1'], cam: 'in1', doors: ['c1'] },
        { text: '装 WTEE 三通转换器（待核）：主控板 485 口、原来去原有集控箱的 485 线、W01P 的 485 线都接到它底下的端子', show: ['wt1'], cam: 'a4wt', doors: ['c1'], hand: true },
        { text: '柜顶装 4G 吸盘天线，天线线接到 W01P；30W开关电源给 W01P 接上 24V，指示灯亮', show: ['ant1'], cam: 'top1', doors: ['c1'] },
        { text: '2# 主机同样装一套：导轨、W01P + 30W开关电源、WTEE、4G 天线', show: ['rail2', 'w2', 'wt2', 'ant2'], cam: 'in2', doors: ['c1', 'c2'] },
        { text: '打开配电室 4# 柜（客户原有的变频器柜），导轨上 X0 端子右边的空位紧挨着卡上 75W开关电源、FQ24 × 1（冷冻泵 1#、2# 共用），不另加箱子', show: ['q4'], cam: 'a4q4', doors: ['duty4'] },
        { text: '接电：从柜里原有的 X0 控制电源端子引 220V 接 75W开关电源底下（N L），不另加空气开关；电源顶上出 24V（红 +、黑 −）接 FQ24 顶上的 DC24V', show: ['q4p'], cam: 'a4q4p', doors: ['duty4'] },
        { text: '接 485：FQ24 顶上的「下行」口进上线槽，沿右边竖线槽下来，手拉手接冷冻泵 1#、2# 两台变频器的 485 口', show: ['q4w'], cam: 'a4q4w', doors: ['duty4'] },
        { text: '接柜门按钮（柜里）：FQ24 下面 4 个插板（旋钮插板 × 2、启停插板 × 2）各出一红一蓝两根线，直着往下进下面的线槽，在线槽里走到左边竖线槽', show: ['q4c'], cam: 'a4q4c', doors: ['duty4'] },
        { text: DOOR_TXT, show: ['q4d'], cam: 'a4door3', doors: ['duty4'] },
        sensorStep,
        { text: '两支温度传感器的线沿顶板拉到 4# 柜，从柜顶进线，接 FQ24（接法待核）', show: ['q4cs', 'q4ev'], cam: 'a4wires', doors: ['duty4'] },
        ...roomSteps,
        { text: '通电上云：W01P、4G 温湿度经 4G 连到楼外的飞奕云平台（FQ24 怎么上云，原文没写，待核）', show: ['cloud'], cam: 'a4up', doors: [] },
        knobStep,
      ] },
      { key: 'new', name: '新加飞奕箱', steps: [
        { text: '1# 主机控制柜旁边挂一个飞奕标准箱（门上贴飞奕标），和原有柜子挨着成排；一台主机一个箱子，原有主机控制柜里不装我们的东西，只走线', show: [P('b1')], cam: P('box'), doors: [] },
        { text: '打开飞奕箱，导轨上卡 30W开关电源 × 1 + W01P × 1（这台主机专用）', show: [P('i1')], cam: P('in'), doors: [P('1')] },
        { text: '接电：220V 护套线从旁边 1# 主机控制柜引来，进箱底接 30W开关电源底下（N L）；30W 顶上出 24V（红 +、黑 −）接 W01P 顶上的电源插头', show: [P('p1')], cam: P('in'), doors: [P('1')] },
        { text: '拉 485 线：1# 主机控制柜主控板的 485 口出一根绿线，沿柜里中间的线槽走到南侧板，穿过侧板进旁边的飞奕箱', show: [P('w1')], cam: P('485a'), doors: ['c1'], hand: true },
        { text: '箱里装 WTEE 三通转换器（待核）：主控板来的 485 线、原来去原有集控箱的 485 线（改从箱顶进来）、W01P 的 485 线都接到它底下的端子', show: [WB_KEY(1)], cam: P('in'), doors: [P('1')] },
        { text: 'W01P 的天线口接一根细黑线，贴着安装板从箱顶穿出去，接 4G 吸盘天线；通电后指示灯亮', show: [P('a1')], cam: P('ant'), doors: [P('1')] },
        { text: '2# 主机同样一套：控制柜旁边挂飞奕箱，30W开关电源 + W01P、WTEE、220V、485 线、4G 天线', show: [P('b2'), P('i2'), P('p2'), P('w2'), WB_KEY(2), P('a2')], cam: P('2'), doors: [P('2')] },
        { text: '配电室西墙、4# 柜南边的预留位挂一个飞奕箱（门上贴飞奕标），和 4# 柜、原有集控箱排成一排；先挂空箱子', show: ['pbBox'], cam: 'a4hang', doors: ['pbox'] },
        { text: '箱里上面导轨从左到右紧挨着卡上：空气开关、75W开关电源、FQ24 × 1（冷冻泵 1#、2# 共用）；下面导轨装一排接线端子 X2', show: ['a4pb'], cam: 'a4boxIn', doors: ['pbox'] },
        { text: '接电：220V 从旁边 4# 柜引过来，顺墙进箱底接空气开关，空开出来接 75W开关电源底下（N L）；电源顶上出 24V（红 +、黑 −）接 FQ24 顶上的 DC24V', show: ['a4ppw'], cam: 'a4boxIn', doors: ['pbox'] },
        { text: '接 485：FQ24 顶上的「下行」口从箱顶拉到 4# 柜，从柜顶进线，沿右边竖线槽下来，手拉手接冷冻泵 1#、2# 两台变频器的 485 口', show: ['pbw'], cam: 'a4link', doors: ['pbox', 'duty4'] },
        { text: '接柜门按钮（箱里）：FQ24 下面 4 个插板（旋钮插板 × 2、启停插板 × 2）各出一红一蓝两根线，直着接到接线端子 X2（8 位）；X2 下口并成一根 8 芯控制线，从箱底出箱', show: ['a4nb'], cam: 'a4nBoxCtl', doors: ['pbox'] },
        { text: '拉控制线（飞奕箱 → 4# 柜）：8 芯控制线从箱底出来贴到墙上，顺墙往北用管卡固定，从 4# 柜南侧板的格兰头进柜，进左边竖线槽', show: ['a4nc'], cam: 'a4nCab', doors: [] },
        { text: DOOR_TXT, show: ['q4d'], cam: 'a4door3', doors: ['duty4'] },
        sensorStep,
        { text: '两支温度传感器的线沿顶板拉回飞奕箱，接 FQ24（接法待核）', show: ['tCSw', 'tEVw'], cam: 'a4wires2', doors: ['pbox'] },
        ...roomSteps,
        { text: '通电上云：两个主机飞奕箱里的 W01P、客房的 4G 温湿度经 4G 连到楼外的飞奕云平台（FQ24 怎么上云，原文没写，待核）', show: ['cloud'], cam: 'a4up2', doors: [] },
        knobStep,
      ], stages: {
        2: { say: '现成能用的：主控板 485 口、4# 柜门按钮、变频器 485 口、客房插座，主机柜旁和 4# 柜旁的挂箱位。', keys: ['has485', 'pre485', 'a4btn', 'vfd485', P('spot'), 'nspot', 'rsock'],
          tour: [{ label: '主机 485 口', cam: 'in1', hold: 3.2 }, { label: '主机旁 · 箱位', cam: P('spot'), hold: 3.2 }, { label: '4# 柜门按钮', cam: 'a4door2', hold: 3.4 }, { label: '变频器 485 口', cam: 'a4vfd', hold: 3.2 }, { label: '4# 柜旁 · 箱位', cam: 'a4spot', hold: 3.2 }, { label: '客房插座', cam: 'a4sock' }] },
        3: { say: '新加飞奕箱：每台主机旁一个装 W01P，4# 柜旁一个装 FQ24，原有柜子只走线；客房、总管照装。',
          keys: [P('b1'), P('i1'), P('p1'), P('w1'), WB_KEY(1), P('a1'), P('b2'), P('i2'), P('p2'), P('w2'), WB_KEY(2), P('a2'), 'pbBox', 'a4pb', 'a4ppw', 'pbw', 'a4nb', 'a4nc', 'q4d', 'tCS', 'tEV', 'tCSw', 'tEVw', 'r1', 'r1p', 'r2', 'r2p', 'rrule', 'rrec'],
          doors: [P('1'), P('2')], cam: P('all'),
          tour: [{ label: '主机飞奕箱 × 2', cam: P('all'), hold: 3.6 }, { label: '1# 飞奕箱', cam: P('rec'), hold: 3.6 }, { label: '主机柜只走线', cam: P('c1'), hold: 3.2 }, { label: '4# 柜旁飞奕箱', cam: 'a4box', hold: 3.4 }, { label: '客房 4G 温湿度', cam: 'a4rm3', hold: 3.0 }, { label: '总管温度传感器', cam: 'a4hdr' }] },
        5: { tour: tour5('a4fxchl2', 'a4link5') },
        6: { say: '点 − / + 改台数，画面和清单跟着变；每台主机旁一个飞奕箱，每 2 台泵一个飞奕箱。', hide: [...HIDE6, 'pbBox', 'a4pb', 'a4ppw', 'pbw', 'a4nb', 'a4nc', 'tCSw', 'tEVw'], doors: [] },
      } },
    ],
    fx: { text: '旋钮打到「飞奕」→ 飞奕接管（原有集控保留做备用）：W01P 把出水从 7 调到 9 ℃，FQ24 把冷冻泵从 50 降到 40 Hz', dur: TL.dur, screen: { out: '9.0 ℃', load: '52 %', hi: true } },
    calc: [
      { key: 'chillers', label: '主机台数', def: 2, min: 1, max: 8, cam: 'a4chl6' },
      { key: 'rooms', label: '典型房间数', def: 2, min: 1, max: 8, cam: 'a4rooms6' },
      { key: 'pumps', label: '带变频器的水泵台数', def: 2, min: 1, max: PUMP_MAX, cam: 'a4pump6' },
      { key: 'systems', label: '水系统个数', def: 1, min: 1, max: SYS_MAX, cam: 'a4pump6' },
    ],
    // 交付清单（口径照第 1、3 条）：方式一 每 2 台泵一个原有变频柜，每柜一个 75W开关电源（空气开关用柜里原有的）；
    //   方式二 每台主机一个标准箱（30W开关电源 + W01P），每 2 台泵一个飞奕箱（空气开关 + 75W开关电源 + FQ24）。两种装法最后都加飞奕云平台、小程序（一起交付，不是产品库型号）
    bom: (v, way) => {
      const f = Math.ceil(v.pumps / 2);
      const room = ['4G温湿度', v.rooms, '每个典型房间装一个'];
      const sen = ['温度传感器', v.systems * 2, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）'];
      const soft = [['飞奕云平台', 1, '飞奕管理平台，一起交付'], ['小程序', 1, '飞奕小程序，一起交付']];
      if (way === 'new') {
        return [
          ['标准箱', v.chillers, '每台主机一个（装 30W开关电源 + W01P）'],
          ['30W开关电源', v.chillers, '每台主机一个'],
          ['W01P', v.chillers, '每台主机一个'],
          room,
          ['飞奕箱', f, '每 2 台水泵一个（装空气开关 + 75W开关电源 + FQ24）'],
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
    in1: ['c1'], rec1: ['c1', 'c2'], a4vfd: ['duty4'], a4vfdO: ['duty4'], a4q4rec: ['duty4'], a4door3: ['duty4'], a4q4w: ['duty4'],
    [P('all')]: [P('1'), P('2')], [P('rec')]: [P('1'), P('2')], [P('c1')]: ['c1'], a4box: ['pbox'], a4link: ['pbox', 'duty4'], a4link5: ['pbox', 'duty4'], a4fxchl2: [P('1')],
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
  const CHL_CAMS = ['a4chl', 'in1', 'in1w', 'rec1', 'a4wt', 'top1', 'in2', 'a4fxdn', 'a4fxchl', 'a4fxchl2', ...['spot', 'box', 'in', '485a', 'ant', '2', 'all', 'rec', 'c1'].map(P)];
  const DUTY_CAMS = ['a4ddc', 'a4door2', 'a4vfd', 'a4vfdO', 'a4spot', 'a4q4', 'a4q4rec', 'a4q4p', 'a4q4w', 'a4q4c', 'a4door3', 'a4door', 'a4box', 'a4hang', 'a4boxIn', 'a4nBoxCtl', 'a4nCab', 'a4link', 'a4link5'];
  const atDuty = () => LIB.stage !== 6 && camIn(...DUTY_CAMS);
  let T = 0, lastFx = 0, lastSeg = -1, lastCam = null, knobU = 0, wasOn = false, lastWay6 = null;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, fx = on && S5(), t = ft(), st = LIB.stage, row6 = on && st === 6, old = isOld();
    // ⑤ 镜头跟着效果时间走：到了下一段的时间就切过去（只在跨段那一下切，中途点圆点看别处不会被拉回来）；「再放一遍」回到第一段
    const want = fx ? TL.s.filter((x) => t >= x).length : -1;
    if (fx && (want !== lastSeg || t < lastFx - 0.5)) window.__lib?.tourGo?.(want);
    lastSeg = want;
    lastFx = fx ? t : 0;
    // 柜门跟着镜头走（只在换镜头那一下摆，中途自己点柜门开关不会被拉回来）
    const cam = on && st !== 6 && st !== 4 ? camNow() : null;
    if (cam && cam !== lastCam && (st === 2 || st === 3 || st === 5)) {
      const open = DOORS_AT[cam] ?? [];
      for (const [name, cab] of Object.entries(MY_DOORS)) X.toggle(cab, open.includes(name));
    }
    lastCam = cam;
    // 4# 柜门两个「本地 / 飞奕」旋钮（共用部分每帧先摆回本地）：④ 最后一步打到飞奕，⑤ 开头 0.9～1.7 秒打过去，⑥ 在飞奕
    if (on) {
      knobU = st === 4 ? (has('knobOn') ? Math.min(1, knobU + dt / 1.2) : 0) : fx ? ease((t - TL.sw[0]) / (TL.sw[1] - TL.sw[0])) : st >= 5 ? 1 : 0;
      for (const s of duty4Sw) s.set?.(knobU);
      ensureVfdLcd();
      const hz = fx ? 50 - 10 * ease((t - TL.hz) / 1.0) : st === 6 ? 40 : 50;
      for (const l of vfdLcd ?? []) l(hz.toFixed(2));
    }
    // 主机柜门屏：现在听谁的（④ 旋钮打到飞奕以后、⑤ W01P 下了指令以后、⑥ 飞奕在控）
    const fy = on && ((st === 4 && has('knobOn')) || (fx && t >= TL.cmd) || row6), hi = on && ((fx && t >= TL.out) || row6);
    for (const c of CH) {
      const out = c.on ? (hi ? ['9.0 ℃', '#7ff0b0'] : ['7.0 ℃']) : ['—'];
      c.scr.set([`冷机 ${c.n}# · ${c.on ? '运行' : '备用'}`, ['冷冻出水', out[0], out[1]], ['负荷', c.on ? (hi ? '52 %' : '60 %') : '0 %'], ['控制权', fy ? '飞奕' : '原有集控', fy ? '#9fe6ff' : '#ffc874']]);
    }
    // ⑤ 云平台只在「客房 → 云平台」「云平台 → 主机」两站出（别的站镜头在机房里，楼外的云正好落在页面顶上的标签栏旁边，像个多出来的图标）
    if (fx) (tourI() === 1 || tourI() === 2 ? LIB.installed.add('cloud') : LIB.installed.delete('cloud'));
    // ⑤ 第 1 站牌子：旋钮
    const s0 = fx && tourI() === 0;
    tSw.userData.hidden = !(s0 && t > 0.15);
    if (s0) {
      const local = t < TL.sw[1];
      html(tSw, local ? '两个旋钮在<b>本地</b>：柜门按钮说了算（原来的样子）' : '打到<b>飞奕</b> → 飞奕接管 · 原有集控保留做备用');
      tSw.element.classList.toggle('tag-warn', local);
      tSw.element.classList.toggle('tag-cmd', !local);
    }
    // 水泵频率、温差牌（① 第 4 站是改造前的数；⑤ 最后一站降频、温差回升）
    if (on) {
      const kP = fx ? ease((t - TL.pump) / 0.9) : 0, kD = fx ? ease((t - TL.dt) / 1.4) : 0, hz = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD;
      html(pumpTag, `冷冻泵 1#、2# · <b>${hz} Hz</b>${hz >= 50 ? ' 满转' : ' ↓'}<br>3# 备用 · 停`);
      pumpTag.element.classList.toggle('tag-warn', hz >= 50);
      html(dtTag, `供水 7 ℃ → 回水 ${(7 + dT).toFixed(1)} ℃<br>供回水温差 <b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? '偏小，水量过大' : '合适，水量够用'}`);
      dtTag.element.classList.toggle('tag-warn', dT < 3);
    }
    // 下发（橙）：方式一 云平台 → 1# 主机柜顶天线（方式二是 a1-box.js 画到 1# 箱顶天线）；⑤ 客房实测上云（蓝）
    down(dt, fx && old && t > TL.dn[0] && t < TL.dn[1] ? 1 : 0, X.camera);
    roomUp.forEach((l) => l(dt, fx && t > TL.room && t < TL.s[1] + 0.4 ? 1 : 0, X.camera));
    // 485 光点（主机）：④ 接好以后来回跑，⑤ 下指令时 W01P → WTEE → 主控板跑一趟
    const kk = (T % 1.6) / 0.8, uu = kk <= 1 ? kk : 2 - kk, cmdU = fx && t > TL.cmd && t < TL.out ? (t - TL.cmd) / (TL.out - TL.cmd) : null;
    CH.forEach((c) => c.hand(!on || !old ? null : cmdU !== null ? (c.n === 1 ? cmdU : null) : LIB.handOn && has(`wt${c.n}`) ? uu : null));
    NB485.forEach((b) => b.dot(!on || old ? null : cmdU !== null ? (b.n === 1 ? cmdU : null) : LIB.handOn && has(WB_KEY(b.n)) && has(P(`w${b.n}`)) ? uu : null));
    // 温度读数 → FQ24；FQ24 → 变频器（④ 接 485 那一步起来回跑，⑤ 按时间线单程）
    const kS = fx && t > TL.sens[0] && t < TL.sens[1] ? (t - TL.sens[0]) / (TL.sens[1] - TL.sens[0]) : null;
    const wired = on && (stepIs('q4cs') || stepIs('tCSw')), wS = (T % 2.6) / 2.2;
    const wU = wired && wS <= 1 ? wS : null;
    senDotsO.forEach((p) => p(on && old ? wU : null));
    senDotsN.forEach((p) => p(on && !old ? wU : null));
    senDotsO5.forEach((p) => p(on && old ? kS : null));
    senDotsN5.forEach((p) => p(on && !old ? kS : null));
    const kV = fx && t > TL.vfd[0] && t < TL.vfd[1] ? (t - TL.vfd[0]) / (TL.vfd[1] - TL.vfd[0]) : null;
    const vU = kV ?? (on && st === 4 && (stepIs('q4w') || stepIs('pbw')) ? uu : null);
    o485Dot(on && old ? vU : null);
    pbwDot(on && !old ? vU : null);
    if (on !== vfdHid) (vfdLabels().forEach((l) => (l.userData.hidden = on)), (vfdHid = on));
    // 一闪一闪的预留位、485 口
    PORT.opacity = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(T * 5));
    SPOT.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(T * 5));
    // 柜门没开时，柜里的牌子别透过门显示出来（照 kit 产品名字牌的做法：门开到 0.85 以上才出）
    if (on && DUTY4.t < 0.85) for (const tg of d4Tags) tg.userData.hidden = true;
    if (on && pbox.t < 0.85) for (const tg of pbTags) tg.userData.hidden = true;
    // 浅色的次要牌只在近景出（11-16 大脑走查：看整柜、几个柜子一屏时它们压在变频器正面、柜门上）
    if (on && q75.tag && !camIn('a4q4', 'a4q4p', 'a4q4c')) q75.tag.userData.hidden = true;
    if (on && !camIn('a4boxIn', 'a4nBoxCtl')) for (const tg of pbDim) tg.userData.hidden = true;
    // 柜子自己的「点击开门」牌：飞奕箱没挂上（方式一、方式二挂箱以前）、⑥ 时收起（用 pieceVis，不动 hidden，免得和虚化互相踩）
    //   只在镜头对着配电室时出：镜头在主机那边拉近时，配电室在正后方，这几块牌会隔着墙露出来
    if (on) {
      const here = atDuty();
      pbox.tag.userData.pieceVis = here && !old && has('pbBox') && !camIn('a4box', 'a4hang', 'a4door3', 'a4door', 'a4door2');
      DDC.tag.userData.pieceVis = here && camIn('a4ddc');
      if (DUTY4.tag) DUTY4.tag.userData.pieceVis = here && !camIn('a4spot', 'a4box', 'a4hang', 'a4boxIn', 'a4nBoxCtl', 'a4nCab', 'a4door2', 'a4door', 'a4door3', 'a4q4', 'a4q4p', 'a4q4c'); // 柜里近景：这块牌在画面顶上、被页面的标签栏切一半
    } else if (wasOn) (pbox.tag.userData.pieceVis = true), DUTY4.tag && (DUTY4.tag.userData.pieceVis = true);
    wasOn = on;
    // 顶板上的温度传感器线、粗的冷冻水总管：镜头在配电室柜子这边时收起
    const atCab = on && atDuty();
    if (on && old && atCab) for (const o of oRuns) o.visible = false;
    runObjs ??= window.__libA?.ITEMS.filter((it) => (it.key === 'tCSw' || it.key === 'tEVw') && it.schemes !== B && it.objs[0]?.geometry?.attributes?.along).flatMap((it) => it.objs) ?? null;
    hideRunN = on && !old && atCab && has('tCSw');
    if (hideRunN) for (const o of runObjs ?? []) o.visible = false;
    const offA = atCab || (on && st !== 6 && camIn(...CHL_CAMS)), offB = atCab;
    if (offA || offB || hidA || hidB) {
      if (!pipesA) findPipes();
      if (offA || hidA) for (const m of pipesA) m.visible = !offA;
      if (offB || hidB) for (const m of pipesB) m.visible = !offB;
      (hidA = offA), (hidB = offB);
    }
    hdrNames(offA);
    if (atCab || hidC) {
      for (const o of chlAll) o.visible = !atCab;
      hidC = atCab;
    }
    if (atCab) { // 这几件每帧由共用部分按步骤键开好，这里本条再关掉
      for (const o of [FBS[0].g, FBS[1].g, ...busFar]) o.visible = false;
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
