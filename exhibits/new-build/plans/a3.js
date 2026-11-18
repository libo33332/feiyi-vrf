// 方案库 · 水冷机组 · 小投资 · 序号 3「单控水泵已有变频器」（原文 10%*30%：FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套；FQ31 没写配套原则）。A 楼 B1，方案号 6。
// 画面为主（v2，照 plans/a1.js 写）。故事：① 冷冻泵有变频器却一直 50 Hz，温差只有 2.5 ℃ → ② 4# 柜门每台变频器一个转换开关、柜里客户原有的两台变频器（485 / 端子）、总管上有位置 →
//   ③ FQ24 × 1 + FQ31 + 开关电源 + 两支温度传感器 → ④ 照施工顺序一步步装（485 线绿、上云蓝、云平台下发橙）→
//   ⑤ 温度传感器测温差 → FQ31 上云 → 云平台判断、下发 → FQ24 经 485 把变频器 50 → 40 Hz → 冷冻泵转慢、温差回升 → ⑥ 水泵、FQ24、水系统按填的数加减（a3-pumps.js）。
// 两种装法（11-10 用户：「一个是基于现有场地柜子直接加装，第二个是直接新加一个箱子增加飞奕的产品，这分两种安装方式要体现出来过程」；plan.ways，plan-library.js 切换，当前装法在 LIB.way）：
//   方式一 old「原有柜子里加装」：75W开关电源、FQ31、FQ24 从左到右并排卡在客户原有 4# 柜（变频器柜，不贴飞奕标）下面那根导轨左头（2026-11-16 用户：原有柜子上部满、
//     产品都装在柜子下部；同一个柜子里的飞奕产品要挨在一起；三件并排，左头不够宽就把 1# 变频器的出线改成先往右、再往下）；
//     485 短线在柜里手拉手接两台变频器，温度传感器的线拉回 4# 柜接 FQ31，开关电源接柜里原有的 220V（X0 控制电源端子），线都走线槽，
//     4G 天线装在 4# 柜顶；不另挂箱子。步骤键 oSpot / o24 / o485 / otw / opw / oant / pRuleO。
//   方式二 new「新加飞奕箱」：配电室西墙、4# 柜南边的预留位先挂空的水泵控制箱（门上贴飞奕标，pbBox），再往里卡 FQ24、FQ31、开关电源（pb），485 线拉到 4# 柜。
//     步骤键 nSpot / pbBox / pb / pbw / tCSw / tEVw / ppw / pant / pRuleBox（pb / pbw / tCSw / tEVw / pant 的箱外件在 lib-a.js，共用部分，不改名）。
//   两种都有：tCS / tEV 两支温度传感器、cloud 上云、knobOn 转换开关打到自动。
// 产品怎么连（产品知识库 15 的 FQ24-KZ PRD，待核）：FQ24 经 RS-485 接变频器，自己没有 4G；温度传感器（485 / 模拟量）接 FQ31；上云靠 FQ31。FQ31 和 FQ24 之间怎么连，手册没写，待核（画面里画一根示意线）。
// 11-10 用户定的口径：4# 柜里两台变频器是冷冻泵 1#、2# 的，3# 备用；两台泵共用 1 个 FQ24（485 手拉手接两台变频器）；装我们产品的箱子 / 柜子配 1 个开关电源（ctx.psu）；
//   485 线变细（箱外 0.007、柜里 0.004，高亮用闪烁和光点，不加粗）。
// 总管上带青环的灰色件是原有「冷冻出水总管电动阀」（main.js），不是我们装的：region 里把总管区在它那里断开，让它被虚化。
// 数字（50 → 40 Hz、2.5 → 4.5 ℃、30 → 21 kW）都是教学示意，不是实测；21 kW 按表里「水泵节能 30%」算（plan-fx-table.js，11-16 新表；11-09 旧表「水泵自己省 10%」时是 27 kW），不是按水泵相似定律算。
// ③ 讲解是表里「节能原理」的原话（2026-11-16 用户：③ 先出单项节能率，再演示原理；结果小牌、换算横条在 plan-library.js，进 ③ 就全显示）。
// ③ 第三版（2026-11-17 晚，照第 2 条 a2-fx.js）：进 ③ 全显示、点「▶ 演示原理」放 6 步（全局 + 局部、一步一跳、「牌子 → 产品 → 效果」指引）。
//   步骤表、时间线 TL（按步名 S3 取）在 plans/a3-fx.js；这里 ③ 的牌子、光点、上云 / 下发、读数滚动都按 TL 和 inCloud（云出现：第 3 步 + 第 4 步全局段）/
//   inLink（第 4 步局部：FQ31、FQ24、变频器）走，不按巡看站号（tourI）。
// 哪一站 / 哪一步出什么牌子，按镜头名（camNow）和这一步装的键（stepIs）判断，不按序号：两种装法的步数、巡看站数不一样。
// 柜门按钮的控制线（2026-11-15 用户：「连接柜门的按钮的接线……表现的形式比较差」「FQ24 的接线参照图片 1 比 1 还原」「只有 485 连接的需要改，别的地方都要还原」）：
//   照 FQ24 接线图重做，零件在 plans/fq24-ctl.js（第 4 条也用）：4 个插板各出一红一蓝 8 根线，蓝线各接自己的「工频 / 变频」旋钮、启动按钮，红线都接这台泵的「本地 / 飞奕」旋钮；
//   485 照用户红笔改的：从 FQ24 顶上「下行」口出，接两台变频器（原来就是这样画的，没动）。
//   方式一：octl 插板出线进下线槽（柜里）→ octlDoor 从左边竖线槽出来穿过门波纹软管到门背面，接到按钮的触点块；
//   方式二：nctlBox 箱里插板 → X2（8 位）→ 并成 8 芯控制线 → nctl 顺墙进 4# 柜南侧板、进左边竖线槽 → nctlDoor 过门软管、门背面（和方式一同一套）。
import { pipe, SUP, RET, M as MAT, cyl } from '../kit/equipment.js';
import { mountPumpRow, rowBoxes, cabLoads, PUMP_MAX, SYS_MAX } from './a3-pumps.js';
import { lcd, labelHider } from './a7-parts.js';
import { Parts } from '../parts.js';
import { FX_TABLE } from '../plan-fx-table.js';
import { span } from '../fx-steps.js';
import { TL, S3, fx3, fx3Way, inSpan, camAt } from './a3-fx.js';
import { loc, loc1, B1, PD } from './loc-tag.js'; // 牌子先写在哪（11-17 用户：标签描述增加位置指引）
import { plugDrops, plugCaption, x2Terminals, x2Tail, X2_TOP, doorLabels, doorHarness, cableRun, ductTrace, CT_R, CT_B, BOX_DUCT, boxDucts, box220, fq24Port, fq24Pair, BOX_TOP, viaTop, boxTopTrace, knobFocus } from './fq24-ctl.js';
import { createGuide } from '../fx-guide.js';

export const META = { mode: 6, name: '水冷机组 · 单控水泵已有变频器', products: ['FQ24', '温度传感器', 'FQ31'] };

export default function planA3(ctx) {
  const { X, THREE, LIB, item, world, pbox, DUTY4, HDR, duty4Sw = [], AX0, Z, CHWP, VIEW, V, cabBox, ptBox, union, link, waves, pulse, sprite, drawCloud, SIG, GREEN, BLUE, ORANGE, tagLib } = ctx;
  const M = META.mode, B6 = [M];
  const V3 = THREE.Vector3, TG = 'tag tag-main tag-lib';
  const WR = ctx.WIRE_R ?? 0.007;
  // 柜里的线用共用部分的细导线（ctx.wire：横平竖直、圆弧拐角，11-13 用户「连接线不要这么粗糙」）；485 绿线略粗、带一点自发光
  const wire = ctx.wire ?? ((parent, pts, r, col) => pipe(parent, pts, r, col));
  const thin = (parent, pts, col, r = 0.0011) => wire(parent, pts, col === GREEN ? Math.max(r, 0.0016) : r, col, { glow: col === GREEN ? 0.5 : 0 });
  const bx = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new V3(x0, y0, z0), new V3(x1, y1, z1));
  const bxc = (cab, a, b) => new THREE.Box3().setFromPoints([a, b, [a[0], a[1], b[2]], [b[0], b[1], a[2]]].map((q) => new V3(...V(cab, q)))); // 柜子局部坐标里的长方体（给两个对角）→ 世界包围盒（镜头取景用）
  const PB = { x: pbox.g.position.x, z: pbox.g.position.z }; // 水泵控制箱的位置（lib-a.js 里定的；11-10 挪到 4# 柜南边的西墙上，z 2.0）
  const PZ = CHWP[0].g.position.z; // 冷冻泵所在的 z
  const sp = (k) => (HDR[k] ? HDR[k].g.position.toArray() : [-5.05, 3.0, k === 'CS' ? Z.CS : Z.EV]); // 冷冻水供 / 回水总管温度传感器的位置
  const mid = () => {
    const a = sp('CS'), b = sp('EV');
    return [(a[0] + b[0]) / 2, 3.55, (a[2] + b[2]) / 2];
  };
  const ruleAt = () => [sp('EV')[0] + 1.5, 3.4, sp('EV')[2]]; // 「温度传感器 × 2」规则牌：放在回水那支的东边，不压住两支传感器自己的牌
  // 本条的云挪到楼外（2026-11-17 晚照第 2、4 条：11-13 用户「云放在建筑外面，别让客户误以为是加装的」；原来在配电室里、天线旁边）：
  //   配电室那一侧——A 楼西墙（x = AX0）外 2.2 m，约 B1 顶板高（照 a4.js 的 CLOUD6 那样低、近）；云图标、飞线都不被墙挡（depthTest 关）
  //   11-18 照第 1 条抬高：原来 3.3 m 比室外地坪（3.8 m）还低，从南边看剖面像埋在地下；抬到地坪上面 1.4 m
  const CLOUD = [AX0 - 2.2, 5.2, PB.z + 0.4]; // 方式二：飞奕箱那一段西墙外
  const OCLOUD = [AX0 - 2.2, 5.2, 0.2]; // 方式一：4# 柜那一段西墙外
  // 镜头不隔着楼板看 B1（11-18 照第 1 条：用户「初始化 默认的角度不行，前面有遮挡物（虽然做了透明处理）」）：
  //   全局、最后上云从南边、略偏东、略高看剖面（前墙落下，照第 2 条 a2.js 的 S_DIR）；冷冻泵、总管的近景压低到 B1 层高（4 m）以内
  const S_DIR = [0.22, 0.2, 1], LOW = [0.3, 0.16, 1];
  const CVN = new V3(...CLOUD), CVO = new V3(...OCLOUD);
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => x * x * (3 - 2 * x);
  const has = (k) => LIB.installed.has(k);
  const OLD = () => LIB.way === 'old';
  const setTag = (t, h, warn) => {
    if (!t) return;
    if (t.element.dataset.h !== h) (t.element.innerHTML = h), (t.element.dataset.h = h);
    t.element.classList.toggle('tag-warn', !!warn);
  };
  const path = (pts) => {
    const p = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) p.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return p;
  };
  const SEN_LIVE = [['CS', () => '冷冻供水 <b>7.0 ℃</b>'], ['EV', (dT, mv) => `冷冻回水 <b>${(7 + dT).toFixed(1)} ℃</b>${mv ? ' ↑' : ''}`]]; // ③ 里传感器名字牌换成读数（tick）
  const OVT = { spots: [], nspot: null }; // ④ 总览要指的安装位（方式一 4# 柜里的空位、方式二墙上的预留位），下面画好了填进来
  const ADDED = []; // ② 推荐产品时跟着一起闪的加装件（不在 roles 里：75W开关电源、飞奕箱里的空气开关），plan.blinkMore 交给 lib-a.js
  let xrayOn = false; // ④ 总览时安装位透过柜门看得见（tick）
  let plan = null; // 下面定义；判断函数里每帧读（装法切换后 plan.steps 换成那种装法的）

  // ---------- 现在在哪一块 / 哪一站 / 哪一步（牌子只在相关那一站出，免得被面板切半、互相压） ----------
  const tourI = () => LIB.tourI ?? 0;
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1); // 安装第几步（0 起）
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[stepNow()]?.show?.includes(k); // 这一步装的是不是 k
  const camNow = () => {
    if (LIB.stage === 4) return plan?.steps?.[stepNow()]?.cam ?? null;
    if (LIB.stage === 5) { const c = camAt(LIB, M); if (c) return c; } // ③ 分步演示：这一步的镜头（a3-fx.js）
    const st = plan?.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };
  const camIn = (...k) => k.includes(camNow());
  const fxNow = () => LIB.stage === 5 && LIB.fx;
  const inCloud = () => inSpan(LIB, M, TL.cloud), inLink = () => inSpan(LIB, M, TL.link); // ③ 云出现（第 3 步 + 第 4 步全局段）、第 4 步局部（看 FQ31、FQ24）
  const inVfd = () => inSpan(LIB, M, TL.vstep); // ③ 第 5 步「变频器调整」（11-18 加）：看两台变频器
  const fxFull = () => fxNow() && LIB.plan?.mode === M && LIB.fxT >= TL.dur; // ③ 全显示（进 ③、放完、跳过、切装法）
  const wide3 = () => fxNow() && LIB.plan?.mode === M && LIB.fxT < TL.dur && !!LIB.fxWide; // ③ 演示里的全局镜头（plan-library.js 的 fxAim 写 LIB.fxWide）
  const inStep3 = (i) => inSpan(LIB, M, [TL.at[i], TL.at[i + 1]]);
  const onPumps = () => camIn('p3pumps'); // 镜头在冷冻泵这边（① 第 1 站、⑤ 第 1、4 站）
  const onHdr = () => camIn('p3hdr', 'p3sCS', 'p3sEV'); // 镜头在总管上
  const onBox = () => camIn('p3box', 'p3boxIn', 'p3nBoxCtl'); // 镜头只框飞奕箱（4# 柜的牌会被切在画面边上）
  // ③ 时间线 TL 在 plans/a3-fx.js（11-16 第二版：5 步分步讲解，原来的巡看四站、13 秒那套去掉了）

  // ---------- 读数牌（动态：tick 里按 ⑤ 的时间线改字；一开始就是改造前的样子） ----------
  // 三台泵挨得近，每台一块牌会叠成一团（11-09 01-1 走查）：合成一块，放在 1#、2# 中间上方；⑤ 里功率也写进这一块（pPow 步骤键只用来判断写不写功率）
  // fx：③ 演示里先写在哪（2026-11-17 用户：「演示过程中的标签描述 增加位置指引」）；① 共用这几块牌，不加
  const pumpText = (hz, kw, fx) => (LIB.stage !== 5 && !kw && !fx ? loc(`${B1} · 冷冻水泵`, `冷冻泵 1#、2# <b>${hz} Hz</b>${hz >= 50 ? ' 满转' : ' ↓'} · 3# 备用 · 停`) : `${fx ? 'B1 机房 · 冷冻泵 1#、2#｜' : '冷冻泵 1#、2# · '}<b>${hz} Hz</b>${hz >= 50 ? ' 满转' : ' ↓'}${kw ? ` · 合计 <b>${kw}</b>（示意）` : ''}<br>3# 备用 · 停`); // ①② 写位置（bbx-bottom-2）；③ 演示里的位置照 01-1
  const pumpTag = X.tag(world, '', [(CHWP[0].gx + CHWP[1].gx) / 2, 1.7, PZ + 0.3], TG);
  setTag(pumpTag, pumpText(50), true);
  item('pHz', B6, pumpTag);
  const dtText = (dT, fx) => (LIB.stage !== 5 && !fx ? loc(`${B1} · 冷冻水供水、回水总管`, `供水 7 ℃ → 回水 ${(7 + dT).toFixed(1)} ℃ · 温差 <b>${dT.toFixed(1)} ℃</b> ${dT < 3 ? '偏小，水量过大' : '合适'}`) : dtFx(dT, fx));
  // ③ 里的温差牌（11-18 用户截图：「温度变化 在标签通过文字变化表述不够明显，优化一下」）：多一根温差条（0～5 ℃，跟着读数变长），
  //   变了以后原来的数划掉写在前面（9.5 → 11.5、2.5 → 4.5）；正在变的那 1.2 秒牌子外面一圈橙色一闪一闪（tick 里加 tag-a3moving，样式在 kit/fullscreen.css）
  const old_ = (v) => `<s class="a3old">${v}</s> → `;
  function dtFx(dT, fx) {
    const up = dT >= 2.55, bar = `<span class="a3dt"><i style="width:${Math.round((Math.min(5, dT) / 5) * 100)}%"></i></span>`;
    return `${fx ? 'B1 机房 · 冷冻水总管｜' : ''}供水 7 ℃ → 回水 ${up ? old_('9.5') : ''}<b>${(7 + dT).toFixed(1)} ℃</b><br>供回水温差 ${bar}${up ? old_('2.5') : ''}<b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? '偏小，水量过大' : '合适，水量够用'}`;
  }
  const dtTag = X.tag(world, '', mid(), TG);
  setTag(dtTag, dtText(2.5), true);
  item(() => has('pDt') && !(LIB.stage === 5 && !onPumps() && !onHdr()), B6, dtTag); // ③ 只在看水泵、总管时出（回水传感器 11-10 西移后，这块牌在云平台那一步会露在画面边上）

  // ---------- 4# 柜（2026-11-13 换成照现场照片的挂墙变频器柜，main.js 的 DUTY4.lay；柜子局部坐标：x 往北（画面右边）、y 从柜底算、z 往东（柜门那边）） ----------
  //   上面一根导轨（客户原有 QF1、QF2、X0、中间继电器、X2，中间空位给我们装），下面两台变频器占满宽度，再下面 X1 动力端子
  const L = DUTY4?.lay ?? (DUTY4 && console.warn('方案库 3：4# 柜没有 lay（要用 ?lib=3 打开才是挂墙小柜），按原来的落地柜估位置'), { rail: 0.68, ductUp: 0.95, ductLow: 0.55, ductBot: 0.2, sideX: 0.4, vfdX: [-0.2, 0.2], vfdTop: 1.732, vfdBot: 1.29, vfdFront: 0.115, lcdY: 1.705, x1Y: 0.95, spot: [0.04, 0.4] });
  const CW = DUTY4?.w ?? 0.95, CH = DUTY4?.h ?? 2.2, CD = DUTY4?.d ?? 0.65;
  const VX = L.vfdX, PY485 = L.vfdBot + 0.027, PZ485 = L.vfdFront + 0.009; // 变频器 485 口（正面下沿，位置是示意）
  const vfdTag = DUTY4 ? X.tag(DUTY4.g, '', [0, L.vfdTop + 0.045, L.vfdFront + 0.02], TG) : null; // 两台变频器中间顶上
  // set：③ 里 FQ24 经 485 改过的设定频率（第 5 步收到以后是 40，之前 50）；改了以后牌子分「设定 / 输出」两样写：设定一下就到 40，输出按减速时间慢慢降（11-18 加第 5 步）
  const vfdText = (hz, fx, set = 50) => (LIB.stage !== 5 && !fx ? loc1(`${PD} · 4# 柜`, `冷冻泵 1#、2# 变频器 <b>${hz} Hz</b>${hz >= 50 ? ' 满转' : ' ↓'}`) : `${fx ? 'B1 配电室 · 4# 柜｜' : ''}冷冻泵 1#、2# 变频器 ${set < 50 ? `设定 <b>${set} Hz</b> · 输出 ` : ''}<b>${hz} Hz</b>${hz >= 50 ? ' 满转' : ' ↓'}`);
  if (vfdTag) (setTag(vfdTag, vfdText(50), true), item(() => has('vfdHz') && !onPumps() && !(LIB.stage === 5 && !inLink() && !inVfd()) && !(LIB.stage === 2 && !camIn('p3vfd', 'p3vfdO')), B6, vfdTag)); // ② 只在开门那一站出；③ 只在第 3 步后半（看变频器）出
  // ② 变频器自带 485 口：下方端子一闪一闪（位置是示意，不按产品模型里的零件找）
  const PORT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.7, toneMapped: false }); // 要写深度：柜里的变频器比它后画，不写深度会被整块盖掉
  // 485 线进变频器那一段（两种装法共用）。2026-11-17（01-2 互查）：原来出了右边竖线槽往前斜拉到变频器正面下沿、再横贴两台变频器正面走，悬空、压变频器正面。
  //   照实际改成从底下进：变频器的 485 端子在机壳里面，线从机壳底下进。出了竖线槽在变频器底面下面横过去，到靠外那一头（XE，在底部压线板外面，不碰原有出线的格兰头）
  //   直着往上进机壳；两台之间手拉手那一段走线槽（2# → 右边竖线槽 → 柜底线槽 → 左边竖线槽 → 1#），线槽盖上画虚线
  const ZW = (DUTY4?.inside.position.z ?? -0.295) + 0.03; // 柜里走线的 z（安装板前面 3 cm，线槽里）
  const XE = [VX[0] - 0.125, VX[1] + 0.125], Y2 = L.vfdBot - 0.0355, Y1 = L.vfdBot - 0.0165, YDB = (L.ductBot ?? 0.12) - 0.004; // 进线的 x（1#、2#）；右、左两边横过去的高度；柜底线槽里
  const up2 = [[L.sideX, Y2, ZW], [XE[1], Y2, ZW], [XE[1], L.vfdBot + 0.004, ZW]]; // 右边竖线槽 → 2# 变频器底下
  const chain21 = [[XE[1] + 0.008, L.vfdBot + 0.004, ZW], [XE[1] + 0.008, Y2 - 0.006, ZW], [L.sideX, Y2 - 0.006, ZW], [L.sideX, YDB, ZW], [-L.sideX, YDB, ZW], [-L.sideX, Y1, ZW], [XE[0], Y1, ZW], [XE[0], L.vfdBot + 0.004, ZW]]; // 手拉手：2# → 1#
  const tail485 = [[L.sideX, L.ductUp, ZW], ...up2]; // 方式二：从上线槽到右边竖线槽，下来接 2#
  // 线槽盖板前面（柜子坐标 z）：线在线槽里看不见，盖板上贴一串虚线标出走向（fq24-ctl.js 的 ductTrace；11-15 用户：485、柜门按钮的接线要看得出怎么连）
  const ZC = (DUTY4?.inside.position.z ?? -0.295) + 0.0488;
  const traceChain = () => ductTrace(DUTY4.g, [[L.sideX - 0.006, Y2 - 0.01, ZC], [L.sideX - 0.006, YDB - 0.006, ZC], [-L.sideX + 0.006, YDB - 0.006, ZC], [-L.sideX + 0.006, Y1 - 0.004, ZC]], [GREEN]); // 手拉手那段：右边竖线槽 → 柜底线槽 → 左边竖线槽
  const trace485 = (x0) => ductTrace(DUTY4.g, [[x0, L.ductUp - 0.016, ZC], [x0, L.ductUp, ZC], [L.sideX, L.ductUp, ZC], [L.sideX, Y2 + 0.004, ZC]], [GREEN]); // 485：上线槽 → 右边竖线槽 → 2# 那么高
  if (DUTY4) {
    const ports = XE.map((x) => { // 485 口的位置标在机壳正面靠外那一头的下沿，正对底下进线的地方（11-17 原来在正面正中）
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.012), PORT);
      port.position.set(x - Math.sign(x) * 0.003, PY485, PZ485 - 0.003);
      port.renderOrder = 20;
      DUTY4.g.add(port);
      return port;
    });
    item(() => has('vfd485') && !(LIB.stage === 2 && tourI() !== 1), B6, ...ports, X.tag(DUTY4.g, loc(`${PD} · 4# 柜里`, '<b>已有</b>：两台变频器各带 485 口（也支持端子控制）'), [0, L.vfdBot - 0.045, L.vfdFront], `${TG} tag-note`)); // ② 只在开门那一站出
    // 方式二：485 线从 4# 柜顶（lib-a.js 的 pbw 线落在柜顶北边 x 0.3）进柜，沿上线槽到右边竖线槽，下来接两台变频器
    item('pbw', B6, thin(DUTY4.g, [[0.3, CH, -CD / 2 + 0.13], [0.3, L.ductUp, -CD / 2 + 0.13], [0.3, L.ductUp, ZW], ...tail485], GREEN, 0.0018), thin(DUTY4.g, chain21, GREEN, 0.0018), trace485(0.3), traceChain());
  }
  // 4# 柜门上每台变频器一组按钮（共用部分画，ctx.duty4Sw，ctrl-parts.js 的 pumpStation）：④ 最后一步两个「本地 / 飞奕」都打到「飞奕」，FQ24 先存好变频器原有参数再接管
  //   共用部分每帧先摆回 0（本地），本条 tick 每帧再 set
  let knobU = 0;
  // 4# 柜冷冻泵变频器自己的液晶屏：读数跟着 ⑤ 变（贴在变频器外面，位置按射线找到的正面，不按柜内零件找）
  let vfdLcd = null, lcdTried = 0; // 两台变频器各一块（数组）
  const LCD_Y = L.lcdY; // 变频器模型自带的小屏在顶上（顶边往下约 3 cm），读数贴在它上面
  function ensureVfdLcd() {
    if (vfdLcd || !DUTY4 || lcdTried > 30) return;
    lcdTried++;
    DUTY4.g.updateMatrixWorld(true);
    const zs = VX.map((x) => {
      const from = DUTY4.g.localToWorld(new V3(x, LCD_Y, 0.8)), to = DUTY4.g.localToWorld(new V3(x, LCD_Y, -0.5));
      const rc = new THREE.Raycaster(from, to.clone().sub(from).normalize(), 0, 1.3);
      const hit = rc.intersectObject(DUTY4.inside.parent, true).find((h) => h.object.visible && h.object.parent !== DUTY4.pivot && !DUTY4.pivot.children.includes(h.object) && !isDoor(h.object));
      return hit ? DUTY4.g.worldToLocal(hit.point.clone()).z : null;
    });
    if (zs.some((z) => z === null)) return;
    vfdLcd = VX.map((x, i) => lcd(DUTY4.g, 0.08, 0.032, [x, LCD_Y, zs[i] + 0.004]));
    item(() => LIB.stage !== 6, B6, ...vfdLcd.map((l) => l.mesh));
  }
  const isDoor = (o) => { for (let x = o; x; x = x.parent) if (x === DUTY4.pivot) return true; return false; };
  // 柜门开着（门转 1.95 弧度，约 112°）时门板上一点在柜子坐标里的位置：u 是离合页多远（米），y 高度（镜头取景用）
  const doorPt = (u, y) => [-CW / 2 + u * Math.cos(-1.95), y, CD / 2 - u * Math.sin(-1.95)];
  // ② 总管上要装传感器的位置：一圈绿色半透明的环，一闪一闪
  const slotTags = ['CS', 'EV'].map((k) => {
    const p = sp(k);
    return X.tag(world, loc(`${B1} · 冷冻水${k === 'CS' ? '供' : '回'}水总管`, '<b>这里</b>装温度传感器'), [p[0], 3.5, p[2]], `${TG} tag-note`);
  });
  const RING = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const rings = ['CS', 'EV'].map((k) => {
    const p = sp(k);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 28, 1, true), RING);
    m.rotation.z = Math.PI / 2; // 套在沿 x 走的总管上
    m.position.set(p[0], p[1] - 0.11, p[2]);
    world.add(m);
    return m;
  });
  item('slots', B6, ...slotTags);
  // 环：② 现场预设照旧绿色；④ 总览那一步（两种装法）也出，换成浅蓝占位（lib-a.js 的 ovSpot；11-18 用户：「温度计没有高亮的地方没突出出来」）
  item(() => has('slots') || !!ctx.ovNow?.(), B6, ...rings);
  rings.forEach((m) => ctx.ovSpot?.(m));
  // ② 第 1 站（门关着）：柜门上两套转换开关（共用部分 main.js 画在门板 x 0.285、0.665，y 0.58）上方一块说明牌
  if (DUTY4) item(() => LIB.stage === 2 && tourI() === 0, B6, X.tag(DUTY4.pivot, loc(`${PD} · 4# 柜门（每台泵一组按钮）`, '<b>已有</b>：「本地 / 飞奕」旋钮——本地照原来的柜门按钮，飞奕交给 FQ24'), [CW / 2, 0.76, 0.05], `${TG} tag-note`));
  item('pRuleSen', B6, X.tag(world, loc(`${B1} · 冷冻水供水、回水总管各一支`, '<b>温度传感器 × 2</b> · 每个水系统一套：测供回水温差<br>读数走 <b>485 信号线（接线，不是无线）</b>到 FQ31'), ruleAt(), `${TG} tag-rule`));

  // =====================================================================================================
  // 方式一「原有柜子里加装」：产品装进客户原有的 4# 柜（不另加箱子、不加空气开关：柜里左上原有 QF1、QF2 两只空气开关，220V 从 X0 控制电源端子取）。
  //   2026-11-16 用户：「原有柜子的飞弈产品，应该都是基于箱子的下面安装，因为原有柜子的东西应该会很多的，有位置一般也都是底下了」——
  //   原来卡在上面那根导轨中间的空位（X0 端子右边），改到柜子下部。同一天用户又要求「原有柜子里的飞弈产品都应该挨在一起」，再选了「三件并排」：
  //   下面那根导轨中间是原有的 X1 动力端子，左头原来只空着约 12.5 cm（1# 变频器往 X1 去的 6 根出线从格兰头竖着落到导轨上方 4.5 cm 才横走），三件并排要 13.9 cm。
  //   变频器、X1 都不挪，只把 1# 变频器那 6 根出线改成出了格兰头先往右、贴着格兰头下面成一束横走到 X1 上方再落下（kit/cabinet-interior.js 的 feedHigh，
  //   第 4 条同一台柜子也跟着变），导轨左头腾出约 14 cm：从左到右 75W开关电源、FQ31、FQ24 紧挨着。
  //   线全走线槽，线槽里看不见的那几段在线槽盖上贴虚线（fq24-ctl.js 的 ductTrace；柜门按钮的线、485 一直在，其余只在接这根线的那一步出）：
  //     220V：原有 X0 控制电源端子下口 → 下面的横线槽 → 左边竖线槽 → 柜底线槽 → 75W开关电源底下「N L」
  //     24V：电源顶上「−V +V」→ 往左进左边竖线槽 → 往上：FQ31 顶上；往下进柜底线槽、往右：从 FQ24 右边上来接 FQ24 顶上 DC24V
  //     485：FQ24 顶上「下行」→ 往右出 FQ24 右边落进柜底线槽 → 右边竖线槽往上 → 手拉手 2#、1# 变频器的 485 口；
  //       FQ24「上行 HBS」→ 同样往右落进柜底线槽 → 往左 → FQ31 底下（示意，手册没写，待核）
  //     柜门按钮：FQ24 下面 4 个插板 → 柜底线槽 → 左边竖线槽往上 → 过门软管、门背面（fq24-ctl.js，和原来一样）
  //     温度传感器：柜顶进线 → 顶上线槽 → 左边竖线槽 → 柜底线槽 → FQ31 底下「A B」；4G：FQ31 顶上天线口 → 左边竖线槽 → 顶上线槽 → 柜顶天线
  //   FQ24 左边是 FQ31、电源，它顶上的线往右落进柜底线槽；FQ31 顶上的线往左进竖线槽，高过电源那两根 24V。离线槽越远的端子拐得越高，互不交叉
  // =====================================================================================================
  const S0 = L.spot[0];
  const RL = L.x1Y ?? 0.22, DB = L.ductBot ?? 0.12, DU = L.ductUp, SX = L.sideX; // 下面那根导轨、柜底线槽、顶上线槽的中心 y；左右竖线槽中心 |x|
  // 下面那根导轨左头从左到右紧挨着：75W开关电源（宽 0.032、高 0.129）→ FQ31（0.032、0.14）→ FQ24（0.072、0.102），离左边竖线槽 1 mm、互相 1.5 mm，
  //   三件 13.9 cm，右边到 −0.19。FQ24 放最右边：它最矮（顶上端子 0.273），头顶上是 1# 变频器往 X1 去的那束出线（最低一根 0.2855，kit/cabinet-interior.js 的 feedHigh）。
  //   x0：X0 端子（上面那根导轨），qf：原有空开
  const G1 = 0.0015, X0L = -SX + 0.021;
  const OX = { psu: X0L + 0.016, fq31: X0L + 0.032 + G1 + 0.016, fq24: X0L + 0.064 + 2 * G1 + 0.036, rail: RL, x0: S0 - 0.018, qf: -0.267 };
  const FQ24R = OX.fq24 + 0.036; // FQ24 右边
  const BRK_H = 0.0795; // 空气开关（4G开关模型 1 倍）高；宽 0.036、深 0.076（方式二飞奕箱里用）
  const ZP = DUTY4 ? DUTY4.inside.position.z : -0.295; // 安装板（inside）在柜子坐标里的 z
  const L_C = '#8a4b2a', N_C = '#2457c5', P_C = '#d8322b', M_C = '#1d1f22'; // 220V 棕 / 蓝，24V 红 / 黑（控制线蓝 / 红在 fq24-ctl.js）
  const oParts = [];
  const F31T = RL + 0.07, F31B = RL - 0.07; // FQ31 顶、底
  const ZI = 0.03, DBT = DB + 0.02, XL = -SX + 0.006; // 线槽里走线的 z（安装板坐标，线槽体里、盖板后面）；柜底线槽上沿；左边竖线槽里
  // FQ31 顶上的线往左进左边竖线槽：[端子 x, 拐弯的高度]（都高过左边电源顶上那两根 24V 线）
  const TOPS = { p31: [OX.fq31 - 0.012, 0.299], m31: [OX.fq31 - 0.006, 0.3035], ant: [OX.fq31 + 0.008, 0.308] };
  // FQ24 顶上的线（2026-11-17 照 FQ24 接线图：24V 红 / 黑插进 DC24V「+ −」、485 一股双芯插进下行「Y X」、上行 HBS 一股双芯插进「P1 P2」，线头竖直插进孔里，fq24-ctl.js 的 fq24Port / fq24Pair）
  //   都往右：从孔里竖直上来 → 到拐弯高度往前到线槽那一层 → 往右出 FQ24 右边 → 落进柜底线槽（左边是 FQ31、电源，往左走不过去）。[拐弯高度, 往下落的 x]：
  //   离右边越近的口拐得越低、落得越靠里，互不交叉；最高一根 0.2805（+ 半径）也在头顶那束变频器出线（最低 0.2855）下面
  const O24 = [OX.fq24, OX.rail - 0.051, 0]; // FQ24 产品原点（安装板坐标）
  const TOPR = { dn: [0.2715, FQ24R + 0.0035], hbs: [0.275, FQ24R + 0.007], dcM: [0.278, FQ24R + 0.0098], dcP: [0.2805, FQ24R + 0.0123] };
  const toLeft = ([x, h], y0, zt) => [[x, y0, zt], [x, h, zt], [x, h, ZI], [XL, h, ZI]]; // 端子 → 往上 → 往左进左边竖线槽（安装板坐标）
  const fromTop = (p, [h, xd]) => [p, [p[0], h, p[2]], [p[0], h, ZI], [xd, h, ZI], [xd, DB + 0.008, ZI]]; // 孔（或双芯分叉点）→ 往上 → 往前 → 往右 → 落进柜底线槽（安装板坐标）
  const upOut = (x, zt, yEnd) => [[x, DB + 0.008, ZI], [x, DBT + 0.006, ZI], [x, DBT + 0.006, zt], [x, yEnd, zt]]; // 从柜底线槽里出来 → 往前 → 往上接到端子底下
  const S31 = { CS: OX.fq31, EV: OX.fq31 + 0.007, hbs: OX.fq31 - 0.009 }; // FQ31 底下的端子（温度传感器接「A B」，FQ24 的 HBS 接旁边那个，示意）
  const DASH = { w: 0.0035 }; // 线槽盖上的虚线（细一点：几根并排走）
  const ANTW = '#16181a';
  const leftTag = (t) => (t.center.set(0, 0.5), t); // 牌子左边对着锚点往右排
  const wallTag = (t) => (t.center.set(1, 0.5), t); // 牌子右边对着锚点往左排（放在柜子左壁上的牌：不压产品和左边竖线槽）
  const WALL_X = -SX - 0.06; // 柜子左壁上放牌子的 x（左边竖线槽再往左）
  if (DUTY4) {
    // ② 柜里的空位：下面那根导轨左头（左边竖线槽到 FQ24 右边那么宽）一个半透明绿框（一闪一闪）+ 牌子
    const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
    const spots = [[X0L, FQ24R + 0.002]].map(([a, b]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.15, 0.07), SPOT);
      m.position.set((a + b) / 2, RL, 0.036);
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: '#1f9a50', toneMapped: false })));
      DUTY4.inside.add(m);
      return m;
    });
    oParts.SPOT = SPOT;
    // ④ 总览那一步（方式一）：柜门打开，这块空位换成浅蓝占位框（不再闪整个柜子，11-18 用户：「柜门闪容易误会成是新装柜子呢」）
    item(() => (has('oSpot') && !(LIB.stage === 2 && tourI() !== 1)) || (OLD() && !!ctx.ovNow?.()), B6, ...spots);
    spots.forEach((m) => ctx.ovSpot?.(m));
    OVT.spots = spots;
    item(() => has('oSpot') && !(LIB.stage === 2 && tourI() !== 1), B6, (oParts.spotTag = X.tag(DUTY4.inside, loc(`${PD} · 4# 柜下导轨左头`, '<b>已有空位</b>：上导轨装满了，飞奕产品装这里（右边是原有 X1 端子）'), [-0.12, -0.06, 0.1], `${TG} tag-note`))); // ② 只在开门那一站出
    // ③～⑥ 产品：FQ24、FQ31 卡在导轨上（din：自带产品件和名字牌，背面贴导轨）
    const din = (name, x, h, text, labelAt) => { // h：产品高（FQ24 约 0.102 m、FQ31 约 0.14 m），中心对准导轨
      const g = X.din(DUTY4, name, [x, OX.rail - h / 2], { scale: 1, text, labelAt });
      g.position.z = 0;
      tagLib(g, 'o24', B6);
      g.userData.libOnly = true;
      g.userData.key = 'o24'; // ④ 卡装那一步「挂上沿 → 压下卡扣」，卡好了再接线（lib-a.js sharedTick；11-18 用户：「这一步 产品直接就在上面了，应该学习场景一的效果凸显安装」）
      oParts.push(g);
      return g;
    };
    // 名字牌：三件各宽 3～7 cm 挨着，一件一块牌要么叠在一起、要么只能放到柜子左壁上（离产品远，FQ31 那块正对着 75W，容易认错——11-17 01-2 互查）。
    //   改成一块牌放在三件右边（FQ24 右边、X1 端子下面那块空地），按从左到右的顺序写清；FQ31、75W 自己的名字牌收起
    oParts.fq24 = din('FQ24', OX.fq24, 0.102, loc(`${PD} · 4# 柜下导轨左头（从左到右）`, '<b>75W开关电源</b> · <b>FQ31</b>：温度采集 + 4G · <b>FQ24</b>：调冷冻泵 1#、2#'), [FQ24R + 0.02 - OX.fq24, 0.166 - (RL - 0.051), 0.1]);
    oParts.fq24.userData.label && leftTag(oParts.fq24.userData.label);
    oParts.fq31 = din('FQ31', OX.fq31, 0.14, 'FQ31 · 温度采集 + 4G', [0, 0, 0]);
    oParts.fq31Label = oParts.fq31.userData.label; // 名字写在 FQ24 那块牌里，这块在 tick 里一直收起
    // 柜里原有的空气开关就是左边的 QF1、QF2（kit/cabinet-interior.js 的 DUTY-4-LIB），这里只给它们一块说明牌（11-13 用户：已经有了，不要再加）
    oParts.brkTag = X.tag(DUTY4.inside, loc(`${PD} · 4# 柜上导轨`, '原有空气开关 QF1、QF2 · 后面是 X0 控制电源端子'), [OX.qf, L.rail + 0.15, 0.1], 'tag tag-dim tag-lib');
    item(() => camIn('p3vfdO', 'p3oPow'), B6, oParts.brkTag);
    // 75W开关电源（11-12 只用产品库 30W / 75W 两款）：io real = 照模型的端子（11-13 核过：220V「N L」在底下、24V「−V +V」在顶上）；
    //   lead 0：底下不画那两小截引线（电源底边离柜底线槽只有 1.5 cm），220V 自己从线槽里接上来
    const ps = typeof ctx.psu === 'function' ? ctx.psu(DUTY4.inside, [OX.psu, OX.rail, 0], { watt: 75, scale: 1, key: 'o24', schemes: B6, to: [], io: 'real', lead: 0 }) : null;
    if (ps?.tag) oParts.psuTag = ps.tag; // 名字写在 FQ24 那块牌里（见上面），这块在 tick 里一直收起
    if (ps?.g) ADDED.push(ps.g), ctx.snapAlso?.(ps.g, 'o24');
    const PH = ps?.h ?? 0.129, PT = OX.rail + PH / 2, PB0 = OX.rail - PH / 2, PW = 0.032; // 电源顶、底
    const PN = OX.psu - PW * 0.15, PLx = OX.psu + PW * 0.25, PVm = OX.psu - PW * 0.25, PVp = OX.psu + PW * 0.25; // 电源底下 N、L，顶上 −V、+V
    const Y_VM = PT + 0.005, Y_VP = PT + 0.009; // 电源顶上两根 24V 往左进竖线槽的高度（−V 离线槽近，拐得低）；FQ31 顶上的线从 0.299 起，在它们上面
    item('opw', B6,
      // 220V：原有 X0 控制电源端子下口（原有空气开关后面）→ 往下进下面的横线槽（线槽里走到左边竖线槽、下到柜底线槽，看不见）
      thin(DUTY4.inside, [[OX.x0 - 0.004, L.rail - 0.023, 0.036], [OX.x0 - 0.004, L.ductLow + 0.012, 0.036]], N_C),
      thin(DUTY4.inside, [[OX.x0 + 0.004, L.rail - 0.023, 0.036], [OX.x0 + 0.004, L.ductLow + 0.012, 0.036]], L_C),
      // → 从柜底线槽出来，往上接电源底下 N、L
      thin(DUTY4.inside, upOut(PN, 0.07, PB0), N_C),
      thin(DUTY4.inside, upOut(PLx, 0.07, PB0), L_C),
      // 24V：电源顶上 −V（黑）、+V（红）→ 往上 → 往左进左边竖线槽
      thin(DUTY4.inside, [[PVp, PT, 0.07], [PVp, Y_VP, 0.07], [PVp, Y_VP, ZI], [XL, Y_VP, ZI]], P_C),
      thin(DUTY4.inside, [[PVm, PT, 0.07], [PVm, Y_VM, 0.07], [PVm, Y_VM, ZI], [XL, Y_VM, ZI]], M_C),
      // → 左边竖线槽里往上：FQ31 顶上；往下进柜底线槽、往右：从 FQ24 右边上来接 FQ24 顶上 DC24V
      thin(DUTY4.inside, toLeft(TOPS.p31, F31T, 0.03), P_C),
      thin(DUTY4.inside, toLeft(TOPS.m31, F31T, 0.03), M_C),
      thin(DUTY4.inside, fromTop(fq24Port(O24, '+'), TOPR.dcP), P_C), // 红 → DC24V「+」
      thin(DUTY4.inside, fromTop(fq24Port(O24, '-'), TOPR.dcM), M_C), // 黑 → DC24V「−」
    );
    // 线槽盖上的虚线（只在接电这一步出）：220V 棕蓝（下面的横线槽 → 左边竖线槽 → 柜底线槽 → 电源底下），24V 红黑（左边竖线槽 → 柜底线槽 → FQ24 右边）
    item(() => has('opw') && stepIs('opw'), B6,
      ductTrace(DUTY4.g, [[OX.x0, L.ductLow + 0.006, ZC], [-SX + 0.012, L.ductLow + 0.006, ZC], [-SX + 0.012, DB + 0.009, ZC], [OX.psu + 0.012, DB + 0.009, ZC]], [L_C, N_C], DASH),
      ductTrace(DUTY4.g, [[-SX + 0.001, 0.305, ZC], [-SX + 0.001, DB - 0.007, ZC], [TOPR.dcP[1] + 0.003, DB - 0.007, ZC]], [P_C, M_C], DASH));
    // 说明牌放在柜子左壁上、电源名字牌下面（这一步镜头对着柜子左下角拉近；放高了会被画面左上角的方案小卡挡住）
    item(() => has('opw') && stepIs('opw'), B6, (oParts.pwTag = wallTag(X.tag(DUTY4.inside, loc(`${PD} · 4# 柜里`, '220V：X0 → 电源 N L · 24V → FQ31、FQ24'), [WALL_X, DB - 0.03, 0.02], `${TG} tag-note`))));
    // FQ24 上行 HBS「P1 P2」（一股双芯）→ 往右落进柜底线槽 → 往左 → FQ31 底下（示意）
    const hbs = fq24Pair(ctx, DUTY4.inside, O24, ['P1', 'P2'], { up: 0.003 });
    item('o485', B6, ...hbs.cores, thin(DUTY4.inside, fromTop(hbs.mid, TOPR.hbs), GREEN, 0.0016), thin(DUTY4.inside, upOut(S31.hbs, 0.045, F31B), GREEN, 0.0016));
    item(() => has('o485') && stepIs('o485'), B6, ductTrace(DUTY4.g, [[TOPR.hbs[1], DB + 0.011, ZC], [S31.hbs, DB + 0.011, ZC]], [GREEN], DASH));
    // 柜门按钮的线（柜里，fq24-ctl.js）：8 根线从 4 个插板直着往下进柜底线槽（在线槽里走到左边竖线槽、往上到过门软管，看不见），线槽盖上贴一条插板名
    item('octl', B6, ...plugDrops(ctx, DUTY4.g, [OX.fq24, OX.rail - 0.051 + 0.008, ZP + 0.036], DB + 0.012), plugCaption(DUTY4.g, [OX.fq24, DB, ZP + 0.0493]),
      ductTrace(DUTY4.g, [[OX.fq24 - 0.038, DB + 0.002, ZC], [-SX - 0.008, DB + 0.002, ZC], [-SX - 0.008, L.ductLow - 0.014, ZC]], [CT_R, CT_B])); // 红蓝虚线：8 根线在柜底线槽、左边竖线槽里的走向
    item(() => has('octl') && (stepIs('octl') || (LIB.stage === 3 && OLD() && camIn('p3oCtl'))), B6, (oParts.ctlTag = X.tag(DUTY4.inside, loc(`${PD} · 4# 柜 · FQ24 下面 4 块插板`, '旋钮 × 2、启停 × 2，各一<b class="lib-red">红</b>一<b class="lib-blue">蓝</b> → 柜底线槽（虚线）→ 去柜门'), [OX.fq24 + 0.1, -0.075, 0.08], `${TG} tag-note`))); // 柜子下面（挂墙柜，下面是空墙）
  }
  // 485（柜里，柜子坐标）：FQ24 顶上「下行」Y X（一股双芯插进去）→ 往上 → 往右出 FQ24 右边 → 落进柜底线槽 → 往右 → 右边竖线槽往上 → 从底下进 2# 变频器（up2，和方式二同一段）
  //   → 手拉手沿线槽绕到 1#（chain21）
  const dnYX = DUTY4 ? fq24Pair(ctx, DUTY4.inside, O24, ['Y', 'X']) : { mid: [O24[0] - 0.0035, O24[1] + 0.099, 0.014], cores: [] };
  const O485 = [...fromTop(dnYX.mid, TOPR.dn).slice(0, 4).map(([x, y, z]) => [x, y, z + ZP]), [TOPR.dn[1], DB - 0.004, ZW], [L.sideX, DB - 0.004, ZW], ...up2];
  if (DUTY4) item('o485', B6, ...dnYX.cores, thin(DUTY4.g, O485, GREEN, 0.0018), thin(DUTY4.g, chain21, GREEN, 0.0018), ductTrace(DUTY4.g, [[TOPR.dn[1], DB - 0.008, ZC], [L.sideX, DB - 0.008, ZC], [L.sideX, Y2 + 0.004, ZC]], [GREEN]), traceChain());
  // 说明牌：放在柜子右侧板外面（11-16：放竖线槽上会压住变频器正面），方式一在右边竖线槽下半截（485 从柜底线槽上来那一段）、方式二在右边竖线槽半腰。只在接 485 那一步出
  const TRACE_AT = [CW / 2 + 0.03, (L.ductUp + PY485) / 2, ZC + 0.02];
  if (DUTY4) {
    oParts.traceTag = X.tag(DUTY4.g, loc(`${PD} · 4# 柜里`, '← 绿色虚线：485 线在线槽里，从柜顶下来接 2#、1# 变频器'), TRACE_AT, 'tag tag-dim tag-lib');
    oParts.traceTag.center.set(0, 0.5);
    item(() => has('pbw') && stepIs('pbw'), B6, oParts.traceTag);
    oParts.traceTagL = X.tag(DUTY4.g, loc(`${PD} · 4# 柜里`, '← 绿色虚线：485 线在线槽里，FQ24 → 2# → 1# 变频器（手拉手）'), [CW / 2 + 0.03, (DB + PY485) / 2, ZC + 0.02], 'tag tag-dim tag-lib'); // 左侧板外面是开着的柜门，牌子会压在门背面的按钮上，所以放右边（右边竖线槽半腰）
    oParts.traceTagL.center.set(0, 0.5);
    item(() => has('o485') && stepIs('o485'), B6, oParts.traceTagL);
  }
  // 过门软管 + 门背面的线、门背面每个件的小标签（两种装法共用，fq24-ctl.js）：线从左边竖线槽出来穿黑色波纹软管，沿侧板到门轴，留一段下垂的余量过门，
  //   到门背面贴着门板排成一排，分到每台泵那组按钮的触点块上。过门那一段是按门开到位画的，门没开到位时先收着
  const hasDoor = () => has('octlDoor') || has('nctlDoor');
  if (DUTY4) {
    item(() => true, B6, ...doorLabels(DUTY4, duty4Sw)); // 客户原有柜子自带的标签，本条里一直在（第 8、9、10 条会连本条一起建，那几条里不出：它们的 4# 柜是另一台落地柜）
    const H = doorHarness(ctx, DUTY4, duty4Sw, { y: L.ductLow, sideX: L.sideX });
    item(hasDoor, B6, ...H.inner, ...H.door);
    item(() => hasDoor() && DUTY4.t > 0.97, B6, ...H.loop);
    // 门背面那一步的牌子（两种装法共用）
    item(() => hasDoor() && camIn('p3door3'), B6, (oParts.doorTag = X.tag(DUTY4.pivot, loc(`${PD} · 4# 柜门背面`, '<b class="lib-blue">蓝线</b> → 「工频 / 变频」旋钮、启动按钮 · <b class="lib-red">红线</b> → 「本地 / 飞奕」旋钮'), [0.37, L.ductLow - 0.047, -0.02], `${TG} tag-note`))); // 那一排线的上方、两组按钮中间
  }
  // 温度传感器的 485 线：总管 → 顶板 → 4# 柜顶（北半边 x 0.2 进线，让开柜顶天线和方式二的 485 线）→ 顶上线槽 → 左边竖线槽 → 柜底线槽 → FQ31 底下「A B」
  const OIN = { CS: 0.2, EV: 0.212 };
  const oTop = (k) => (DUTY4 ? V(DUTY4, [OIN[k], CH + 0.02, -CD / 2 + 0.1]) : [AX0 + 0.16, 2.22, 1.09 - OIN[k]]);
  const oOut = (k) => {
    const e = HDR[k].exit, t = oTop(k);
    return [[e[0], e[1], e[2]], [e[0], 3.55, e[2]], [e[0], 3.55, t[2]], [t[0], 3.55, t[2]], t];
  };
  const oIn = (k) => { const xl = -L.sideX + (k === 'CS' ? 0.004 : -0.004), yb = DB + (k === 'CS' ? 0.004 : -0.004), zw = ZP + ZI, x = S31[k];
    return [[OIN[k], CH, -CD / 2 + 0.1], [OIN[k], DU + 0.006, -CD / 2 + 0.1], [OIN[k], DU + 0.006, zw], [xl, DU + 0.006, zw], [xl, yb, zw], [x, yb, zw], [x, DBT + 0.006, zw], [x, DBT + 0.006, ZP + 0.045], [x, F31B, ZP + 0.045]]; };
  const senKeys = ['CS', 'EV'].filter((k) => HDR[k]);
  // 顶板那一段（总管 → 4# 柜上方）和落进柜顶那一段分开画：镜头在 4# 柜这边（从东往西看）时，顶板那段正好朝镜头伸过来、斜着劈开画面，这时只收起它（tick 里）
  const oRuns = [];
  if (DUTY4) for (const k of senKeys) {
    const pts = oOut(k), run = pipe(world, pts.slice(0, 4), WR, GREEN);
    oRuns.push(run);
    item('otw', B6, run, pipe(world, pts.slice(3), WR, GREEN), thin(DUTY4.g, oIn(k), GREEN, 0.0018));
  }
  if (DUTY4) item(() => has('otw') && stepIs('otw'), B6, ductTrace(DUTY4.g, [[OIN.CS + 0.006, DU, ZC], [-L.sideX + 0.012, DU, ZC], [-L.sideX + 0.012, DB + 0.011, ZC], [S31.EV + 0.004, DB + 0.011, ZC]], [GREEN], DASH)); // 线槽里的走向（只在拉线那一步出）
  // 4G 天线：4# 柜顶（北半边，让开温度传感器进线和柜顶风扇）。天线线：FQ31 顶上天线口 → 往上 → 往左进左边竖线槽 → 顶上线槽 → 柜顶穿线孔 → 天线
  const OANT = DUTY4 ? new V3(...V(DUTY4, [0.12, CH + 0.21, -0.1])) : new V3();
  if (DUTY4) {
    item('oant', B6, cyl(DUTY4.g, 0.008, 0.2, [0.12, CH + 0.1, -0.1], MAT.dark, { segments: 8 }), cyl(DUTY4.g, 0.007, 0.012, [0.12, CH + 0.004, -0.1], MAT.dark, { segments: 12 }),
      thin(DUTY4.inside, toLeft(TOPS.ant, F31T, 0.03), ANTW, 0.0018),
      thin(DUTY4.g, [[0.12, DU + 0.012, ZW], [0.12, CH - 0.03, ZW], [0.12, CH - 0.03, -0.1], [0.12, CH, -0.1]], ANTW, 0.0018));
    item(() => has('oant') && stepIs('oant'), B6, ductTrace(DUTY4.g, [[-L.sideX + 0.012, TOPS.ant[1] + 0.004, ZC], [-L.sideX + 0.012, DU - 0.008, ZC], [0.12, DU - 0.008, ZC]], [ANTW], DASH));
  }
  // 牌子：③ 第 1 站、配套原则、⑤ 指令
  const RULE_BOX = [0.22, 0.9, 0.12]; // 方式二 ② 配套原则牌：箱子上方「新加飞奕箱」说明牌（y 0.66）再往上
  const RULE = (where) => `<b>FQ24 × 1</b> · 每 2 台水泵一个 · <b>FQ31 × 1</b> · 每个水系统一个<br>${where === '柜子' ? '<b>75W开关电源 × 1</b> · 每个装飞奕产品的柜子一个（空开用柜里原有的）' : '<b>空气开关 + 75W开关电源</b> · 每个飞奕箱各一个'}`; // 11-17 缩成两行（牌子两行以内）
  if (DUTY4) {
    // ③ 两块牌放在柜子下面（挂墙柜，柜底下是空墙；柜里下部就是装产品的地方，牌子放柜里会压住产品和线）
    item(() => LIB.stage === 3 && OLD() && camIn('p3oIn'), B6, (oParts.noteTag = X.tag(DUTY4.g, loc(`${PD} · 客户原有 4# 柜下导轨左头`, '<b>75W开关电源 + FQ31 + FQ24</b>并排装 · 不另加箱子'), [-0.16, -0.03, CD / 2], `${TG} tag-note`)));
    item(() => has('pRuleO') && camIn('p3oIn'), B6, (oParts.ruleTag = X.tag(DUTY4.g, RULE('柜子'), [-0.16, -0.1, CD / 2], `${TG} tag-rule`)));
    item(() => fxNow() && OLD() && (inLink() || fxFull()), B6, (oParts.cmdTag = X.tag(DUTY4.g, 'B1 配电室 · 4# 柜下部｜<b>FQ31 → FQ24 → 变频器</b><br>降到 40 Hz', [OX.fq24 + 0.1, DB - 0.06, L.vfdFront], `${TG} tag-cmd`))); // ③ 第 3 步后半的牌：挂在下面那根导轨上 FQ24 的正下方、柜底线槽下面（11-16 自查：原来挂在上面那根导轨上方，FQ24 挪到柜子下部以后镜头框的是下半截，牌子出了画面顶）
  }
  // =====================================================================================================
  // 方式二「新加飞奕箱」：配电室西墙、4# 柜南边的水泵控制箱（lib-a.js 共用部分，门上贴飞奕标）
  // =====================================================================================================
  // ② 墙上预留位：一圈绿色虚线框 + 牌子（照 a5.js 的 g5spot；框和箱子一样大，贴在西墙上，正面朝东）
  {
    const g = new THREE.Group();
    const MS = new THREE.MeshBasicMaterial({ color: '#35c46a', transparent: true, opacity: 0.85, depthWrite: false });
    const W2 = 0.26, H0 = 1.45, H1 = 1.91, xw = AX0 + 0.015;
    for (let i = 0; i < 8; i++) {
      const u = (i + 0.5) / 8;
      for (const [zc, y, dz, h] of [[PB.z - W2 + u * 2 * W2, H1, 0.04, 0.014], [PB.z - W2 + u * 2 * W2, H0, 0.04, 0.014], [PB.z - W2, H0 + u * (H1 - H0), 0.014, 0.035], [PB.z + W2, H0 + u * (H1 - H0), 0.014, 0.035]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(dz, h), MS);
        m.rotation.y = Math.PI / 2;
        m.position.set(xw, y, zc);
        g.add(m);
      }
    }
    { const f = new THREE.Mesh(new THREE.PlaneGeometry(2 * W2, H1 - H0), new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.4, depthWrite: false })); // 总览时框里补一块半透明底，远看才看得见（ovOnly）
      f.rotation.y = Math.PI / 2; f.position.set(xw + 0.002, (H0 + H1) / 2, PB.z); f.userData.ovOnly = true; f.visible = false; g.add(f); }
    world.add(g);
    item('nSpot', B6); // 按名字登记步骤键（借用自查用），显示按下面这行
    item(() => has('nSpot') || (!OLD() && !!ctx.ovNow?.()), B6, g); // ④ 总览那一步（方式二）也出，换成浅蓝占位框（11-18 用户，lib-a.js 的 ovSpot）
    ctx.ovSpot?.(g);
    OVT.nspot = g;
    item(() => has('nSpot') && camIn('p3spot'), B6, X.tag(world, loc(`${PD} · 西墙 4# 柜南边`, '<b>预留</b>：飞奕箱挂这里（旁边 4# 柜有电源）'), [AX0 + 0.1, H1 + 0.2, PB.z], `${TG} tag-note`)); // 只在这一站出（别的站会露在画面边上）
  }
  // ③ 配套原则牌、第 1 站说明牌
  item(() => has('pRuleBox') && !camIn('p3nCab', 'p3door3'), B6, X.tag(pbox.g, RULE('箱子'), RULE_BOX, `${TG} tag-rule`)); // 看箱外控制线、门背面那两站不出。11-17（01-2 互查）：原来在箱子北边 [0.55, 0.3]，压着 FQ31、它的名字牌和 4# 柜铭牌上沿；挪到箱子上方那块说明牌再往上
  item(() => LIB.stage === 3 && !OLD() && onBox(), B6, X.tag(pbox.g, loc(`${PD} · 西墙 4# 柜南边`, '新加<b>飞奕箱</b>：FQ24、FQ31 单独装、单独接线 · 门上贴飞奕标'), [0.22, 0.66, 0.12], `${TG} tag-note`)); // 放在箱子右上方（左边会被方案库面板挡住，下面是 220V 牌）
  const nCmdTag = item(() => fxNow() && !OLD() && (inLink() || fxFull()), B6, X.tag(pbox.g, 'B1 配电室 · 4# 柜旁的飞奕箱｜<b>FQ31 → FQ24 → 变频器</b><br>降到 40 Hz', [-0.3, -0.14, 0.2], `${TG} tag-cmd`)); // 挂在飞奕箱左下（11-16 第二轮互查：原来在箱顶上方，整页压住箱顶 4G 天线和两根绿线）
  // 箱里（2026-11-13 用户：「飞奕的柜子里单独接线，也要有空气开关、开关电源、FQ24」）：共用部分 lib-a.js 只画箱壳、门、天线和箱外的线，箱里都在这里画。
  //   pbox.inside 坐标：x 往北（画面右边，4# 柜那边）、y 从箱底算、z 在安装板前面；上导轨中心 y 0.305、下导轨 0.115（箱宽 0.52、高 0.46）
  //   上导轨从左到右紧挨着：空气开关 → 75W开关电源 → FQ24 → FQ31（和方式一 4# 柜里同一个顺序）；下导轨 FQ24 正下方一排 6 个接线端子（X2），柜门按钮的控制线从这里出箱
  //   线：220V 从 4# 柜南侧板引过来、从箱底进空开下口 → 上口 → 电源 L、N（ppw）；24V → FQ24 顶上 DC24V、FQ31 底下（ppw）；
  //     FQ24「下行」485 → 箱顶 → 4# 柜两台变频器（pbw，箱外那段在 lib-a.js）；FQ24「上行 HBS」→ FQ31（pbw，示意）；
  //     FQ24 下面 4 个插板 → X2 → 一根多芯控制线从箱底出来，顺墙往下、往北进 4# 柜南侧板，过门轴接柜门按钮（nctl）
  const SOUTH = DUTY4 ? DUTY4.g.position.z + CW / 2 : 1.565; // 4# 柜南侧板的世界 z（柜子转了 90°：局部 −x 朝南）
  const NB = { brk: -0.092, psu: -0.05, fq24: 0.018, fq31: 0.08, R: 0.305, R2: 0.115 };
  const BI = (pts, col, r = 0.0011) => thin(pbox.inside, pts, col, r);
  const nParts = [];
  {
    const din = (name, x, h, text, labelAt) => {
      const g = X.din(pbox, name, [x, NB.R - h / 2], { scale: 1, text, labelAt });
      g.position.z = 0;
      tagLib(g, 'pb', B6);
      g.userData.libOnly = true;
      g.userData.key = 'pb'; // ④ 箱里卡装那一步「挂上沿 → 压下卡扣」（同方式一，11-18）
      return g;
    };
    nParts.fq24 = din('FQ24', NB.fq24, 0.102, loc(`${PD} · 飞奕箱上导轨`, '<b>FQ24</b>：调冷冻泵 1#、2# 频率'), [0, 0.14, 0.1]);
    nParts.fq31 = din('FQ31', NB.fq31, 0.14, loc(`${PD} · 飞奕箱上导轨`, '<b>FQ31</b>：温度采集 + 4G 上云'), [0.04, -0.035, 0.12]);
    const brk = new THREE.Group();
    brk.position.set(NB.brk, NB.R - BRK_H / 2, 0);
    brk.add(X.product('4G开关', 1));
    pbox.inside.add(brk);
    ADDED.push(brk), ctx.snapAlso?.(brk, 'pb');
    item('pb', B6, brk, (nParts.brkTag = ((t) => (t.center.set(0, 0.5), t))(X.tag(pbox.inside, loc(`${PD} · 飞奕箱上导轨（从左到右）`, '空气开关：220V 进线 · 75W开关电源：转 24V'), [NB.brk - 0.03, 0.45, 0.1], 'tag tag-dim tag-lib'))));
    const ps = typeof ctx.psu === 'function' ? ctx.psu(pbox.inside, [NB.psu, NB.R, 0], { watt: 75, scale: 1, key: 'pb', schemes: B6, to: [], io: 'real', label: false }) : null; // 照模型的端子：220V 底下进、24V 顶上出。名字写进上面空气开关那块牌（11-17：单独一块写了位置变宽，盖在接线上）
    if (ps?.tag) nParts.psuTag = ps.tag; // label: false 时没有这块（名字在空气开关那块牌里）
    if (ps?.g) ADDED.push(ps.g), ctx.snapAlso?.(ps.g, 'pb');
    // 下导轨的接线端子 X2（fq24-ctl.js）：8 位，正对着 FQ24 的 4 个插板，一个插板占 2 位（红、蓝），端子中间贴一条插板名
    const TB = x2Terminals(pbox.inside, [NB.fq24, NB.R2]);
    item('pb', B6, TB, (nParts.x2Tag = X.tag(pbox.inside, loc(`${PD} · 飞奕箱下导轨`, '接线端子 X2（8 位）：接 4# 柜门按钮'), [NB.fq24 + 0.045, NB.R2 - 0.02, 0.06], 'tag tag-dim tag-lib')));
    nParts.x2Tag.center.set(0, 0.5); // 左边对着 X2 右头往右排、低一点（11-17 协调窗口：往左排时压在左边竖线槽的虚线上）
    const PH = ps?.h ?? 0.129, PT = NB.R + PH / 2, PB0 = NB.R - PH / 2, PW = 0.032;
    const BT = NB.R + BRK_H / 2 - 0.002, BB = NB.R - BRK_H / 2 + 0.003, O24B = [NB.fq24, NB.R - 0.051, 0], F31T = NB.R + 0.07; // O24B：FQ24 产品原点；F31T：FQ31 顶
    const PN = NB.psu - PW * 0.15, PLx = NB.psu + PW * 0.25, PVm = NB.psu - PW * 0.25, PVp = NB.psu + PW * 0.25;
    const F31 = { p: NB.fq31 - 0.012, m: NB.fq31 - 0.006, hbs: NB.fq31 + 0.002 };
    const GX = (BOX_DUCT.x[0] + BOX_DUCT.x[1]) / 2; // 220V 进箱的格兰头：左边竖线槽正下方（11-17 加了线槽，原来在空开左边、线明走上来）
    item('pb', B6, boxDucts(pbox.inside));
    // 220V：4# 柜南侧板（箱子局部 x = PB.z − SOUTH）→ 箱底下面往南 → 空开左边的格兰头进箱 → 沿空开左边往上 → 空开上口；空开下口 → 电源底下 N、L
    const PG = new THREE.Group();
    pbox.inside.add(PG);
    {
      const P = new Parts();
      P.cyl([GX, 0.004, 0.045], 0.011, 0.016, '#2b2f33', { seg: 16 }); // 箱底电缆格兰头（220V）
      P.cyl([NB.fq24 + 0.0, 0.004, 0.03], 0.009, 0.016, '#2b2f33', { seg: 16 }); // 箱底格兰头（控制线）
      P.build(PG);
    }
    // 220V 护套线（箱外）：箱底格兰头 → 往下、贴到墙上 → 顺墙往北（两个管卡）→ 4# 柜南侧板的格兰头进柜（11-15：原来悬空从 4# 柜拉到箱底；控制线在它上面 5 cm，同一个走法）
    const WP = new V3(...V(pbox, [GX, 0, pbox.inside.position.z + 0.045]));
    const YP = WP.y - 0.12, XWL = AX0 + 0.012, XINP = (DUTY4?.g.position.x ?? AX0 + 0.255) + ZP + 0.02;
    const pOut = cableRun(ctx, world, [[WP.x, WP.y, WP.z], [WP.x, YP, WP.z], [XWL, YP, WP.z], [XWL, YP, SOUTH + 0.05], [XINP, YP, SOUTH + 0.05], [XINP, YP, SOUTH - 0.006]], {
      r: 0.005, color: '#1f2226', clamps: [{ at: [XWL, YP, WP.z - 0.2], along: 'z', wall: [-1, 0, 0] }, { at: [XWL, YP, SOUTH + 0.11], along: 'z', wall: [-1, 0, 0] }],
    });
    const GP = new THREE.Group();
    world.add(GP);
    { const P = new Parts();
      P.cyl([XINP, YP, SOUTH + 0.007], 0.011, 0.016, '#2b2f33', { axis: 'z', seg: 16 }); // 4# 柜南侧板上的格兰头（220V 出柜）
      P.build(GP); }
    item('ppw', B6, ...pOut, GP);
    item('ppw', B6, PG,
      ...box220(ctx, pbox.inside, { brk: NB.brk, PN, PLx, BT, BB, PB0, gx: GX }), // 220V 走线槽（fq24-ctl.js），空开左极接 L、右极接 N，不交叉
      // 24V（11-17 照 FQ24 接线图，走顶上横线槽）：电源顶上 +V、−V（各两个端子，一个去 FQ24、一个去 FQ31）→ 竖直进顶上横线槽 → 槽里横走 →
      //   竖直下来：红 → FQ24 顶上 DC24V「+」、黑 →「−」（线头插进端子孔）；FQ31 顶上照旧
      BI(viaTop([PVp - 0.003, PT, 0.07], fq24Port(O24B, '+')), P_C),
      BI(viaTop([PVm - 0.003, PT, 0.07], fq24Port(O24B, '-')), M_C),
      BI(viaTop([PVp + 0.003, PT, 0.07], [F31.p, F31T, 0.03]), P_C),
      BI(viaTop([PVm + 0.003, PT, 0.07], [F31.m, F31T, 0.03]), M_C),
    );
    item(() => has('ppw') && stepIs('ppw'), B6, boxTopTrace(pbox.inside, PVm, F31.m, [P_C, M_C])); // 顶上横线槽盖上的虚线：24V 在槽里的走向
    item(() => has('ppw') && ((LIB.stage === 3 && onBox()) || stepIs('ppw')), B6, X.tag(pbox.g, loc(`${PD} · 4# 柜旁飞奕箱`, '220V：4# 柜 → 空气开关 → 75W开关电源 · 24V → FQ24、FQ31'), [0, 0.06, 0.12], `${TG} tag-note`));
    // 485（绿，11-17 照 FQ24 接线图）：FQ24「下行」Y X（一股双芯，两根芯插进插头）→ 竖直进顶上横线槽 → 槽里往右 → 从线槽上沿出去 → 箱顶出线（箱外到 4# 柜那段在 lib-a.js 的 pbw）；
    //   FQ24「上行 HBS」P1 P2（一股双芯）→ 顶上横线槽 → FQ31 顶上（示意）
    const dnB = fq24Pair(ctx, pbox.inside, O24B, ['Y', 'X']), hbsB = fq24Pair(ctx, pbox.inside, O24B, ['P1', 'P2'], { up: 0.003 });
    item('pbw', B6, BI(viaTop(dnB.mid, [0.12, 0.46, 0.12]), GREEN, 0.0018), ...dnB.cores, BI(viaTop(hbsB.mid, [F31.hbs, F31T, 0.025]), GREEN, 0.0016), ...hbsB.cores);
    item(() => has('pbw') && stepIs('pbw'), B6, boxTopTrace(pbox.inside, dnB.mid[0], 0.12, [GREEN], 0.006), boxTopTrace(pbox.inside, hbsB.mid[0], F31.hbs, [GREEN], -0.006));
    // 控制线（fq24-ctl.js）。nctlBox 箱里：4 个插板各出一红一蓝，直着往下接 X2 上口；X2 下口 8 芯收拢成一根深灰护套的控制线，从箱底格兰头出箱
    item('nctlBox', B6, ...plugDrops(ctx, pbox.inside, [NB.fq24, NB.R - 0.051 + 0.008, 0.036], NB.R2 + X2_TOP), ...x2Tail(ctx, pbox.inside, [NB.fq24, NB.R2], 0.012, 0.03));
    item(() => has('nctlBox') && stepIs('nctlBox'), B6, (nParts.boxCtlTag = X.tag(pbox.inside, loc(`${PD} · 飞奕箱下导轨 X2`, '1～4 位接旋钮插板、5～8 位接启停插板（各一<b class="lib-red">红</b>一<b class="lib-blue">蓝</b>）· 下口并成 8 芯线出箱'), [NB.fq24 + 0.235, 0.15, 0.06], `${TG} tag-note`)));
    // nctl 箱外：箱底格兰头 → 往下、贴到墙上 → 顺墙往北（两个管卡）→ 4# 柜南侧板的格兰头进柜，进左边竖线槽（柜里那一段在线槽里，看不见；出线槽以后是过门软管）
    const W0 = new V3(...V(pbox, [NB.fq24, 0, pbox.inside.position.z + 0.03]));
    const YC = W0.y - 0.07, XW = AX0 + 0.011, XIN = (DUTY4?.g.position.x ?? AX0 + 0.255) + ZP + 0.02; // 进柜的位置：柜子左边竖线槽里（安装板前 2 cm）
    Object.assign(nParts, { W0, YC, XW, XIN });
    const outside = cableRun(ctx, world, [[W0.x, W0.y, W0.z], [W0.x, YC, W0.z], [XW, YC, W0.z], [XW, YC, SOUTH + 0.05], [XIN, YC, SOUTH + 0.05], [XIN, YC, SOUTH - 0.006]], {
      clamps: [{ at: [XW, YC, W0.z - 0.13], along: 'z', wall: [-1, 0, 0] }, { at: [XW, YC, SOUTH + 0.11], along: 'z', wall: [-1, 0, 0] }],
    });
    const G4 = new THREE.Group();
    world.add(G4);
    { const P = new Parts();
      P.cyl([XIN, YC, SOUTH + 0.007], 0.011, 0.016, '#2b2f33', { axis: 'z', seg: 16 }); // 4# 柜南侧板上的格兰头（控制线进柜）
      P.build(G4); }
    item('nctl', B6, ...outside, G4, ...(DUTY4 ? [ductTrace(DUTY4.g, [[-L.sideX, YC - DUTY4.g.position.y + 0.004, ZC], [-L.sideX, L.ductLow - 0.014, ZC]], [CT_R, CT_B])] : [])); // 进柜后在左边竖线槽里往上走到过门软管的出口
    item(() => has('nctl') && (stepIs('nctl') || (LIB.stage === 3 && !OLD() && camIn('p3nCab'))), B6, X.tag(world, loc(`${PD} · 西墙，飞奕箱和 4# 柜之间`, '灰：<b>8 芯控制线</b> 飞奕箱 X2 → 4# 柜 · 黑：220V 电源线 4# 柜 → 飞奕箱'), [XW + 0.05, YC - 0.17, (W0.z + SOUTH) / 2 + 0.05], `${TG} tag-note`));
  }

  // 温度传感器线进箱（箱顶 x ±0.05 进来，lib-a.js 的箱外线到箱顶为止）→ 竖直进顶上横线槽 → 槽里往右 → FQ31 顶上（11-17 原来明走在 FQ24 上方，和 485、24V 交叉）
  const TY = (BOX_TOP.y[0] + BOX_TOP.y[1]) / 2, TZ = BOX_TOP.z;
  const senIn = (x0, x1, dy) => [[x0, 0.46, TZ], [x0, TY + dy, TZ], [x1, TY + dy, TZ], [x1, BOX_TOP.y[0] - 0.006, TZ], [x1, NB.R + 0.07, TZ]];
  const MINE = new Set([item('tCSw', B6, BI(senIn(0.05, NB.fq31 + 0.008, 0.004), GREEN, 0.0018)), item('tEVw', B6, BI(senIn(-0.05, NB.fq31 + 0.013, -0.004), GREEN, 0.0018))]);
  item(() => has('tCSw') && stepIs('tCSw'), B6, boxTopTrace(pbox.inside, -0.05, NB.fq31 + 0.013, [GREEN], 0.0));
  // 4# 柜自带的「变频器 × 2 · 冷冻泵 / 冷却泵」牌（p1-cabinets.js markProducts）和本条的「冷冻泵变频器 50 Hz」叠在一起：本条里收起它
  const vfdLabels = () => (X.pieces['变频器'] ?? []).filter((g) => g.userData.cabinet === DUTY4).map((g) => g.userData.label).filter(Boolean);
  let vfdHid = false;

  // ---------- 两种装法共用的牌子 ----------
  const cloudIcon = sprite(drawCloud, 1.2, 0.72); // ⑤ 云平台（本条自己画：这一块把 lib-a 的云收起来，云只在「…和云平台」那一站出现）
  cloudIcon.position.copy(CVN);
  SIG.add(cloudIcon);
  item(() => inCloud(), B6, cloudIcon);
  const cloudSay = X.tag(SIG, '楼外 · 飞奕云平台｜温差小，水送多了 → 可以降频', [CLOUD[0], CLOUD[1] + 0.65, CLOUD[2]], `${TG} tag-cmd`); // tick 里按装法挪到那种装法的云上；和云图标同进同出（全显示云收起，它也收）
  item(() => inCloud() && LIB.fxT > TL.say, B6, cloudSay);
  const knobTag = DUTY4 && item(() => has('knobOn') && stepIs('knobOn'), B6, X.tag(DUTY4.g, loc(`${PD} · 4# 柜门`, '<b>「本地 / 飞奕」旋钮 → 飞奕</b>：FQ24 先存好变频器原参数再接管'), [0, 0.84, CD / 2 + 0.12], `${TG} tag-note`));
  // ④ 这一步的高亮（fq24-ctl.js 的 knobFocus：两个旋钮外沿橙圈脉动 → 转到飞奕 → 「飞奕」挡位字亮，柜门别的按钮变淡）+ 牌子拉橙色箭头落到两个旋钮上（fx-guide.js，和 ③ 一个样子）
  const knobHL = knobFocus(ctx, duty4Sw);
  const knobAt = () => LIB.stage === 4 && stepIs('knobOn');
  const knobGuide = createGuide(ctx).arrow(() => !!knobTag && knobAt(), knobTag, () => duty4Sw[0]?.lever).arrow(() => !!knobTag && knobAt(), knobTag, () => duty4Sw[1]?.lever);
  item(() => has('tCSw') && stepIs('tCSw'), B6, X.tag(world, loc(`${B1} · 顶板下`, '温度传感器的 <b>485 线</b> → 配电室飞奕箱 FQ31'), [-12, 4.05, PB.z], TG));
  item(() => has('otw') && stepIs('otw'), B6, X.tag(world, loc(`${B1} · 顶板下`, '温度传感器的 <b>485 线</b> → 配电室 4# 柜 FQ31'), [-12, 4.05, oTop('CS')[2]], TG));

  // ---------- 通讯光点和云平台下发 ----------
  const dots = (curve, color) => [0, 1, 2].map(() => pulse(SIG, curve, { color, r: 0.045 }));
  const senPts = (k) => {
    const e = HDR[k].exit, dz = k === 'CS' ? -0.05 : 0.05; // 和 lib-a.js 里 tCSw / tEVw 那根线同一条路
    return [[e[0], e[1], e[2]], [e[0], 3.55, e[2]], [e[0], 3.55, PB.z + dz], [AX0 + 0.06, 3.55, PB.z + dz], [AX0 + 0.06, 1.91, PB.z + dz]];
  };
  const senDots = senKeys.map((k) => dots(path(senPts(k)), '#b8ffcf'));
  const senDotsO = DUTY4 ? senKeys.map((k) => dots(path([...oOut(k), ...oIn(k).map((p) => V(DUTY4, p))]), '#b8ffcf')) : [];
  // ④ 拉线那一步：这两根线又长又细，叠一根一闪一闪的亮绿线（半径 0.01，不加粗：11-10 用户说粗线像水管），再加光点，镜头拉远了也看得出（只在这一步出，免得后面压住云平台）
  const GLOW = new THREE.MeshBasicMaterial({ color: '#7dffa8', transparent: true, opacity: 0.9, toneMapped: false });
  const glow = (pts) => {
    const m = pipe(world, pts, 0.01, GREEN);
    m.material = GLOW;
    return m;
  };
  //   ③ 第 3 步（11-18）：读数从传感器送往 FQ31 那一段也叠这根亮线，看得出数据是顺着线走的（接线，不是无线）；FQ31 往云上发（蓝色弧线）以后收起
  const senGlow3 = () => inSpan(LIB, M, [TL.at[S3.up], TL.up[0] + 0.2]);
  item(() => has('tCSw') && (stepIs('tCSw') || senGlow3()), B6, ...senKeys.map((k) => glow(senPts(k))));
  if (DUTY4) item(() => has('otw') && (stepIs('otw') || senGlow3()), B6, ...senKeys.map((k) => glow(oOut(k))));
  // 方式二：FQ24 → 4# 柜变频器（箱外那段和 lib-a.js 的 pbw 线同一条路，进柜后接 tail485）
  const D4T = DUTY4 ? V(DUTY4, [0.3, CH, -CD / 2 + 0.13]) : [AX0 + 0.16, 2.2, 1.09], PBWY = Math.max(2.36, D4T[1] + 0.16) - (DUTY4?.lay ? 0.25 : 0);
  const pbwPts = [[AX0 + 0.16, 1.91, PB.z - 0.12], [AX0 + 0.16, PBWY, PB.z - 0.12], [AX0 + 0.16, PBWY, D4T[2]], [D4T[0], PBWY, D4T[2]], D4T,
    ...(DUTY4 ? [[0.3, L.ductUp, -CD / 2 + 0.13], [0.3, L.ductUp, ZW], ...tail485].map((q) => V(DUTY4, q)) : [])].filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1], q[2] - a[i - 1][2]) > 1e-4);
  const pbwDots = dots(path(pbwPts), '#b8ffcf');
  const o485Dots = DUTY4 ? [0, 1, 2].map(() => pulse(SIG, path(O485.map((p) => V(DUTY4, p))), { color: '#b8ffcf', r: 0.02 })) : []; // 方式一：柜里的短线，光点小一号
  const ANT = new V3(AX0 + 0.16, 1.45 + 0.46 + 0.02 + 0.2, PB.z + 0.2); // 方式二：控制箱天线尖
  const mkUp = (from, cv, lift) => ({
    wv: waves(SIG, from.toArray(), { size: 0.4 }),
    up: link(SIG, from, cv, { color: BLUE, lift, dots: 5, speed: 0.5, opacity: 1, near: 0.05, far: 0.2 }), // FQ31 → 云平台（蓝色：上云），比 lib-a 的那根粗亮
    down: link(SIG, cv, from, { color: ORANGE, lift: lift * 0.6, dots: 4, speed: 0.6, opacity: 1, near: 0.05, far: 0.2 }), // 云平台 → FQ31（橙色：下发）
  });
  // ④ 装天线、装温度传感器这两步原来画面上没有牌（镜头离得远，产品自己的名字牌 12 米内才出）：补一块说在哪、干嘛用（11-17 用户：标签描述增加位置指引）
  item(() => has('oant') && stepIs('oant'), B6, X.tag(world, loc(`${PD} · 4# 柜顶`, '<b>4G 吸盘天线</b>：接 FQ31'), [OANT.x, OANT.y + 0.12, OANT.z], TG));
  item(() => has('pant') && stepIs('pant'), B6, X.tag(world, loc(`${PD} · 飞奕箱顶`, '<b>4G 吸盘天线</b>：接 FQ31'), [ANT.x, ANT.y + 0.12, ANT.z], TG));
  item(() => stepIs('tCS'), B6, X.tag(world, loc(`${B1} · 冷冻水供水、回水总管各一支`, '<b>温度传感器</b>（485 输出）：测供回水温差，接 FQ31'), mid(), TG));
  const upN = mkUp(ANT, CVN, 0.8), upO = mkUp(OANT, CVO, 0.5);
  // ③ 分步演示用的上云（第 3 步）、下发（第 4 步全局段）：全局里看得见的大点，一趟约 0.87 秒（TL.dotSpeed 1.15，照第 2 条），④ 照旧用上面那两根
  const slowUp = (from, cv, lift) => ({
    up: link(SIG, from, cv, { color: BLUE, lift: lift + 0.4, dots: 3, speed: TL.dotSpeed, opacity: 0.95, near: 0.07, far: 0.24 }),
    down: link(SIG, cv, from, { color: ORANGE, lift: lift * 0.6 + 0.3, dots: 3, speed: TL.dotSpeed, opacity: 0.95, near: 0.06, far: 0.22 }),
  });
  const fxN = slowUp(ANT, CVN, 0.8), fxO = slowUp(OANT, CVO, 0.5);
  // ---------- ③ 全局段的弧线、位置牌、指引（2026-11-17 晚照第 2 条） ----------
  const PC = { o31: oParts.fq31 ?? null, o24: oParts.fq24 ?? null, n31: nParts.fq31 ?? null, n24: nParts.fq24 ?? null }; // 柜里 / 箱里的 FQ31、FQ24（上面 din 建的产品件）
  if (!PC.n31 || !PC.n24 || (DUTY4 && (!PC.o31 || !PC.o24))) console.warn('方案库 3 ③：没找到柜里 / 飞奕箱里的 FQ31、FQ24，指引、弧线少画一段');
  const fq24 = () => (OLD() ? PC.o24 : PC.n24);
  const PUMPS_AT = [(CHWP[0].gx + CHWP[1].gx) / 2, 1.2, PZ];
  const ARC = { dots: 3, speed: TL.dotSpeed, opacity: 0.9, near: 0.07, far: 0.24 };
  const flowArc = link(SIG, new V3(...PUMPS_AT), new V3(...sp('CS')), { ...ARC, color: SUP, lift: 0.8 }); // 第 1 步：冷冻泵 → 冷冻水总管（供水色）
  // 第 3 步：总管传感器 → FQ31 不再画飞过去的绿色弧线（11-18 用户两次问「温度传感器测出来的数据是无线传递还是接线？」——弧线看着像无线）：
  //   改成光点沿着真实的 485 线跑（tick 里的 senDots / senDotsO），这一步线不收起；FQ31 → 云那段 4G 照旧画弧线（那段真是无线）
  // ② 看总管那一站、③ 第 2 步：线旁边写明是 485 信号线（接线），光点沿线往配电室跑
  const wireNote = () => LIB.open && LIB.plan?.mode === M && ((LIB.stage === 3 && onHdr()) || (fxNow() && inStep3(S3.hdr)));
  item(() => wireNote() && (has('tCSw') || has('otw')), B6, X.tag(world, loc(`${B1} · 总管上方`, '<b>485 信号线 · 接线</b>：温度读数沿这根线送到配电室 FQ31，FQ31 再经 4G 上云'), [sp('EV')[0] - 2.8, 3.85, sp('EV')[2]], `${TG} tag-note`)); // 往西挪开，不和右边的「温度传感器 × 2」配套牌叠
  // 全局里两头的位置牌（只在全局镜头时出）
  const PUMP_TOP = [PUMPS_AT[0], 2.6, PZ + 0.3], HDR_TOP = [mid()[0], 3.95, mid()[2]];
  const CAB_TOP = DUTY4 ? V(DUTY4, [0, CH + 0.45, 0]) : [AX0 + 0.3, 2.6, 1.0], BOX_TOP3 = [ANT.x, ANT.y + 0.35, ANT.z], OANT_TOP = [OANT.x, OANT.y + 0.35, OANT.z];
  item(() => wide3() && inStep3(S3.pump), B6, X.tag(world, 'B1 机房 · 冷冻泵｜<b>50 Hz</b> 满转', PUMP_TOP, `${TG} tag-warn`));
  item(() => wide3() && inStep3(S3.pump), B6, X.tag(world, 'B1 机房 · 冷冻水总管｜供回水只差 <b>2.5 ℃</b>，水送多了', HDR_TOP, `${TG} tag-warn`));
  item(() => wide3() && inStep3(S3.up), B6, X.tag(world, 'B1 机房 · 冷冻水总管｜供 7 ℃、回 9.5 ℃', HDR_TOP, TG)); // 第 3 步起点（终点是云旁牌；中间的 FQ31 不挂牌，讲解里点名）
  item(() => wide3() && inStep3(S3.down) && OLD(), B6, X.tag(world, 'B1 配电室 · 4# 柜｜FQ31 收到云平台的指令', OANT_TOP, `${TG} tag-cmd`)); // 第 4 步终点（起点是云旁牌）
  item(() => wide3() && inStep3(S3.down) && !OLD(), B6, X.tag(world, 'B1 配电室 · 4# 柜旁的飞奕箱｜FQ31 收到云平台的指令', BOX_TOP3, `${TG} tag-cmd`));
  // 第 5 步：配电室（FQ24 在柜里 / 箱里，全局里只剩几个像素）→ 机房冷冻泵，走的是电，不画光点；从写着 FQ24 的位置牌拉箭头到泵旁那块牌
  const pdOld = item(() => wide3() && inStep3(S3.slow) && OLD(), B6, X.tag(world, 'B1 配电室 · 4# 柜｜FQ24 让变频器降到 <b>40 Hz</b>', CAB_TOP, `${TG} tag-cmd`));
  const pdNew = item(() => wide3() && inStep3(S3.slow) && !OLD(), B6, X.tag(world, 'B1 配电室 · 飞奕箱｜FQ24 让变频器降到 <b>40 Hz</b>', BOX_TOP3, `${TG} tag-cmd`));
  const pumpWide = item(() => wide3() && inStep3(S3.slow), B6, X.tag(world, 'B1 机房 · 冷冻泵｜跟着转慢', PUMP_TOP, TG));
  // 「牌子 → 产品 → 效果」指引（fx-guide.js）
  const playing3 = () => fxNow() && LIB.plan?.mode === M && LIB.fxT < TL.dur;
  const local3 = (i) => playing3() && !wide3() && inStep3(i);
  const hdrG = () => senKeys.map((k) => HDR[k]?.g).filter(Boolean);
  const vfdG = () => (X.pieces['变频器'] ?? []).filter((g) => { for (let o = g; o; o = o.parent) if (o === DUTY4?.g) return true; return false; }); // 4# 柜里的两台变频器
  const fxGuide = createGuide(ctx)
    // ① 原本状态看冷冻泵那一站：泵牌也做成气泡顶在 1#、2# 泵正上方（11-18 用户截图圈了这块：「其实根本看不到标签，所有用户现找着理解比较难」——
    //   原来悬在半空、压在橙色立管中间，浅黄底和管子一个色，也看不出说的是哪两台）；不发光、不蒙白
    .arrow(() => LIB.open && LIB.stage === 1 && LIB.plan?.mode === M && onPumps(), pumpTag, () => CHWP[0]?.g, { glow: false, dim: false })
    .arrow(() => LIB.open && LIB.stage === 1 && LIB.plan?.mode === M && onPumps(), pumpTag, () => CHWP[1]?.g, { glow: false, dim: false })
    // 冷冻泵不是我们的产品：泵牌只做气泡贴在泵上、泵不发浅蓝光（照第 1 条贴在主机上的效果牌，11-18）
    .arrow(() => local3(S3.pump), pumpTag, () => CHWP[0]?.g, { glow: false }) // 第 1 步局部：泵牌 → 冷冻泵 1#、2#（11-18 自查：原来只对着 1#，牌子写的是两台）
    .arrow(() => local3(S3.pump), pumpTag, () => CHWP[1]?.g, { glow: false })
    .arrow(() => playing3() && LIB.fxT >= TL.hot[0] && inStep3(S3.hdr), dtTag, () => HDR.CS?.g) // 第 2 步：温差牌 → 两支温度传感器
    .arrow(() => playing3() && LIB.fxT >= TL.hot[0] && inStep3(S3.hdr), dtTag, () => HDR.EV?.g)
    .focus(() => playing3() && LIB.fxT >= TL.hot[0] && inStep3(S3.hdr), hdrG())
    .arrow(() => inLink() && OLD(), () => oParts.cmdTag, fq24) // 第 4 步局部：指令牌 → FQ24；FQ31、FQ24 一起描边发亮
    .arrow(() => inLink() && !OLD(), nCmdTag, fq24)
    .focus(() => inLink() && OLD(), [PC.o31, PC.o24].filter(Boolean))
    .focus(() => inLink() && !OLD(), [PC.n31, PC.n24].filter(Boolean))
    // 第 5 步「变频器调整」：变频器牌做成气泡顶在两台变频器上（变频器是客户原有的，不发光）
    .arrow(() => inVfd() && !!vfdTag, vfdTag, () => vfdG()[0], { glow: false })
    .arrow(() => inVfd() && !!vfdTag, vfdTag, () => vfdG()[1], { glow: false })
    .arrow(() => wide3() && inStep3(S3.slow) && OLD(), pdOld, pumpWide) // 第 5 步全局：配电室 FQ24 那块 → 泵旁那块
    .arrow(() => wide3() && inStep3(S3.slow) && !OLD(), pdNew, pumpWide)
    // 第 5 步局部：效果牌 → 两台泵。dim false：这一步讲的是泵转慢，画面不蒙白（照第 1 条，11-18 用户：「为什么页面整体漂白？」）
    .arrow(() => local3(S3.slow), pumpTag, () => CHWP[0]?.g, { dash: () => LIB.fxT < TL.pump[1], glow: false, dim: false })
    .arrow(() => local3(S3.slow), pumpTag, () => CHWP[1]?.g, { dash: () => LIB.fxT < TL.pump[1], glow: false, dim: false });
  const row = mountPumpRow(ctx, { modes: [M], inCab: () => OLD(), breaker: true }); // breaker：⑤ 一排里每个柜 / 箱也画空气开关（11-13）
  // 顶板上那两根温度传感器线（lib-a.js 画的，一直走到控制箱顶）：镜头贴着它时会从眼前斜穿过画面，这时先收起，箱顶换成两小段接头 + 说明牌
  const RUN = { x0: AX0 + 0.06, x1: sp('CS')[0], y: 3.55, z: PB.z }, cp = new V3();
  const nearRun = () => {
    const c = X.camera.position, x = Math.max(RUN.x0, Math.min(RUN.x1, c.x));
    return cp.set(x, RUN.y, RUN.z).distanceTo(c) < 2.4;
  };
  let runObjs = null, hideRun = false;
  const stubs = [-0.05, 0.05].map((dz) => pipe(world, [[AX0 + 0.06, 1.91, PB.z + dz], [AX0 + 0.06, 2.5, PB.z + dz]], WR, GREEN));
  item(() => has('tCSw') && hideRun, B6, ...stubs);
  item(() => has('tCSw') && hideRun && LIB.stage !== 5 && !stepIs('cloud') && !stepIs('knobOn'), B6, X.tag(world, loc(`${PD} · 西墙`, '温度传感器的 485 线（来自机房供 / 回水总管）'), [AX0 + 0.06, 2.62, PB.z], `${TG} tag-note`)); // 上云那一步、⑤ 云平台那一站不出：会压在云图标上

  // ---------- 镜头（自动取景） ----------
  VIEW.p3pumps = () => ({ box: union(bx(-8.8, 0, PZ - 1.1, -3.9, 3.7, PZ + 1.0), ptBox(sp('CS'), 0.5)), dir: LOW }); // 11-18：原来 [0.45, 0.5, 1] 镜头在 14.7 m 高，隔着 1F 楼板看泵
  VIEW.p3duty = () => ({ box: cabBox(DUTY4, 0.1), dir: [1, 0.25, -0.3] });
  // 全局（P.wide）：这一条涉及的地方——B1 机房的冷冻泵和供 / 回水总管（装温度传感器的地方）、B1 配电室的 4# 柜（方式二连 4# 柜旁的飞奕箱）、那种装法的云。
  //   从东南上方看，配电室在画面左边、机房在右边；④ 在「总管 ↔ 配电室」换地方时先看它（plan-library.js 的 installWide）
  //   ③ 的全局段用它：云在楼外，只在上云 / 下发那两步（第 3、4 步）框进来（VIEW 是飞镜头时才算的函数，按当前步决定）
  VIEW.p3wide = () => {
    const t = LIB.fxT + 0.05, sky = fxNow() && LIB.plan?.mode === M && t >= TL.at[S3.up] && t < TL.at[S3.slow];
    return { box: union(VIEW.p3pumps().box, ptBox(sp('CS'), 0.6), ptBox(sp('EV'), 0.6), ptBox(HDR_TOP, 0.3), ptBox(PUMP_TOP, 0.3), cabBox(DUTY4, 0.2), ...(OLD() ? [] : [cabBox(pbox, 0.2)]), ...(sky ? [ptBox(OLD() ? OCLOUD : CLOUD, 0.8)] : [])), dir: S_DIR }; // 11-18：原来 [0.45, 0.62, 1] 从东南高处隔着 1F 楼板看
  };
  VIEW.p3vfd = () => ({ box: union(ptBox(V(DUTY4, [VX[0], (L.vfdTop + L.vfdBot) / 2, 0]), 0.27), ptBox(V(DUTY4, [VX[1], (L.vfdTop + L.vfdBot) / 2, 0]), 0.27), ptBox(V(DUTY4, [0, L.vfdBot - 0.045, L.vfdFront]), 0.12), ptBox(V(DUTY4, [0, L.vfdTop + 0.045, L.vfdFront]), 0.1)), dir: [1, 0.15, -0.25] }); // ② 两台变频器近景，看得清 485 口
  // 2026-11-16 产品挪到柜子下部后，看柜子下部的镜头都从略低处平着看：两台变频器很深（伸出 0.43 m），从上往下看会挡住它们下面那根导轨
  VIEW.p3vfdFx = () => ({ box: VIEW.p3vfd().box, dir: [1, 0.12, -0.15], pad: 1.08 }); // ③ 第 5 步「变频器调整」：两台变频器正面（屏幕、485 口、顶上的牌），差不多正对着看屏幕（11-18）
  VIEW.p3vfdO = () => ({ box: union(VIEW.p3vfd().box, bxc(DUTY4, [-L.sideX, -0.09, ZP], [L.sideX, OX.rail + 0.08, ZP + 0.07])), dir: [1, -0.04, 0.06] }); // 方式一 ②：485 口 + 下面那根导轨左头的空位（连下面那块牌）
  VIEW.p3spot = () => ({ box: union(bx(AX0, 1.3, PB.z - 0.4, AX0 + 0.25, 2.25, PB.z + 0.4), ptBox([AX0 + 0.1, 2.11, PB.z], 0.25)), dir: [1, 0.2, -0.2], pad: 1.3 }); // 方式二 ②：4# 柜南边西墙上的预留位
  VIEW.p3box = () => ({ box: union(cabBox(pbox, 0.25), ptBox(V(pbox, RULE_BOX), 0.12)), dir: [1, 0.2, -0.25], pad: 1.04 }); // 连旁边的配套原则牌一起框；镜头别超过 4.5 m，柜里产品的名字牌才显示
  // 柜子左下角那三件（11-16 并排装在下面那根导轨左头）：从略低处、偏左一点看（两台变频器很深，从上往下看会挡住它们下面那根导轨）
  const LBX = [-L.sideX - 0.07, -0.13]; // 取景盒左右（柜子坐标 x）：左壁上的名字牌到 FQ24 右边落进线槽的那几根线
  VIEW.p3oIn = () => ({ box: union(bxc(DUTY4, [LBX[0], OX.rail - 0.1, ZP], [LBX[1], OX.rail + 0.1, ZP + 0.08]), ptBox(V(DUTY4, [-0.16, -0.03, CD / 2]), 0.02), ptBox(V(DUTY4, [-0.16, -0.1, CD / 2]), 0.035)), dir: [1, -0.03, 0.06], pad: 1.05 }); // 方式一 ③：柜子左下角三件 + 柜子下面的说明牌、配套原则牌
  VIEW.p3oPow = () => ({ box: bxc(DUTY4, [LBX[0], DB - 0.02, ZP], [LBX[1], OX.rail + 0.15, ZP + 0.08]), dir: [1, -0.03, 0.06], pad: 1.02 }); // 方式一 卡装三件 + 接电（11-18 并成一步，原来卡装那步的 p3oIn4 去掉）：柜子左下角（电源、FQ31 / FQ24 顶上、左边竖线槽和柜底线槽盖上的虚线），拉近到线分得清；上面的 X0 端子在 ② 看过
  // 方式一 插板出线：正对着 FQ24 下面 4 个插板、8 根线、下线槽盖上的插板名，连下面那块说明牌
  VIEW.p3oCtl = () => ({ box: bxc(DUTY4, [-L.sideX - 0.02, -0.13, ZP], [OX.fq24 + 0.2, OX.rail + 0.06, ZP + 0.07]), dir: [1, -0.04, 0.04], pad: 1.0 }); // 柜子左下角：FQ24 的 4 个插板、柜底线槽、左边竖线槽，连柜子下面那块牌
  // 过门 + 门背面：柜门开着（约 112°），门里面朝北偏东；从门里面那一侧看，沿侧板的软管、过门那一段余量、门背面一排线和两组按钮一屏
  VIEW.p3door3 = () => {
    const o = V(DUTY4, [0, 0, 0]), n = V(DUTY4, [-Math.sin(-1.95), 0, -Math.cos(-1.95)]);
    return { box: union(...[[0, 0.455], [0, 0.845], [0.64, 0.455], [0.64, 0.845]].map(([u, y]) => ptBox(V(DUTY4, doorPt(u, y)), 0.01))), dir: [n[0] - o[0], 0.2, n[2] - o[2]], pad: 1.0 }; // 从门轴（过门软管）框到 2# 泵那组按钮，上面留出说明牌的位置；首页嵌着时框更大、镜头更近，也要框得住
  };
  VIEW.p3oVfd = () => ({ box: union(ptBox(V(DUTY4, [OX.fq24, OX.rail, ZP]), 0.08), ptBox(V(DUTY4, [L.sideX, DB, ZW]), 0.04), ptBox(V(DUTY4, [L.sideX, PY485, ZW]), 0.05), ptBox(V(DUTY4, [VX[0], PY485, PZ485]), 0.1), ptBox(V(DUTY4, [VX[1], PY485, PZ485]), 0.1)), dir: [1, -0.02, 0.06] }); // 方式一：FQ24 → 左边竖线槽 → 柜底线槽 → 右边竖线槽 → 两台变频器的 485 线（右边那块「绿色虚线」说明牌不算进取景）
  VIEW.p3hdr = () => ({ box: union(ptBox(sp('CS'), 0.7), ptBox(sp('EV'), 0.7), ptBox(ruleAt(), 0.35)), dir: LOW, pad: 1.25 }); // 11-18：原来 [0.45, 0.55, 1]
  VIEW.p3sCS = () => ({ box: ptBox(sp('CS'), 0.9), dir: [0.3, 0.45, 1] });
  VIEW.p3sEV = () => ({ box: ptBox(sp('EV'), 0.9), dir: [0.3, 0.45, 1] });
  VIEW.p3door2 = () => ({ box: union(ptBox(V(DUTY4, [0, 0.52, CD / 2 + 0.02]), 0.26), ptBox(V(DUTY4, [0, 0.76, CD / 2 + 0.02]), 0.1)), dir: [1, 0.15, -0.2], pad: 1.05 }); // ② 4# 柜门正面（门关着）：每台变频器一组按钮
  VIEW.p3door = () => ({ box: union(ptBox(V(DUTY4, [0, 0.52, CD / 2 + 0.02]), 0.24), ptBox(V(DUTY4, [0, 0.84, CD / 2 + 0.12]), 0.12)), dir: [1, 0.18, -0.25], pad: 1.1 }); // ④ 最后一步：柜门近景，看得清两个「本地 / 飞奕」旋钮转到「飞奕」
  // 方式二 箱里接 X2：正对着箱子里面，FQ24 的插板、X2、箱底的格兰头一屏
  VIEW.p3nBoxCtl = () => ({ box: bxc(pbox, [NB.fq24 - 0.09, 0.0, pbox.inside.position.z], [NB.fq24 + 0.09, NB.R - 0.01, pbox.inside.position.z + 0.06]), dir: [1, 0.1, -0.04], pad: 1.0 });
  // 方式二 箱外的控制线：两个柜门都关着，从东南边、比线低一点的地方往上看（从上面看，线被飞奕箱的箱底挡住），飞奕箱、箱底出来顺墙的线、4# 柜南侧板的进线口一屏
  VIEW.p3nCab = () => ({ box: bx(AX0, nParts.YC - 0.2, SOUTH - 0.06, AX0 + 0.24, nParts.W0.y + 0.2, PB.z + 0.27), dir: [0.6, -0.1, 0.75], pad: 1.0 });
  VIEW.p3boxIn = () => ({ box: union(ptBox(V(pbox, [-0.03, 0.27, -0.05]), 0.2)), dir: [1, 0.15, -0.06], pad: 1.0 }); // 方式二 箱里装产品、接电：正对着箱子里面看
  VIEW.p3link = () => ({ box: bx(AX0, DUTY4.g.position.y + L.vfdBot - 0.05, DUTY4.g.position.z - CW / 2 - 0.05, AX0 + 0.5, PBWY + 0.1, PB.z + 0.3), dir: [1, 0.3, -0.1], pad: 1.0 }); // 飞奕箱、箱顶到 4# 柜顶的 485 线、4# 柜里两台变频器的 485 口
  VIEW.p3oLink = () => ({ box: union(ptBox(V(DUTY4, [OX.fq24, OX.rail, ZP]), 0.08), ptBox(V(DUTY4, [OX.fq24 + 0.1, DB - 0.06, L.vfdFront]), 0.03), ptBox(V(DUTY4, [VX[0], PY485 + 0.1, PZ485]), 0.14), ptBox(V(DUTY4, [VX[1], PY485 + 0.1, PZ485]), 0.14), ptBox(V(DUTY4, [0, L.vfdTop + 0.045, L.vfdFront]), 0.08)), dir: [1, 0.15, 0.08] }); // 方式一 ⑤：同一个柜里 FQ24 → 变频器（连变频器上的读数牌）
  VIEW.p3wires = () => ({ box: union(cabBox(pbox, 0.2), ptBox(sp('CS'), 0.4), ptBox(sp('EV'), 0.4), bx(-20.2, 1.4, -1.1, -4.6, 4.2, 3.4)), dir: [0.12, 0.32, 1] }); // 从南边略高处看：顶板上那段线横着穿过画面
  VIEW.p3oWires = () => ({ box: union(cabBox(DUTY4, 0.2), ptBox(sp('CS'), 0.4), ptBox(sp('EV'), 0.4), bx(-20.2, 1.4, -0.4, -4.6, 4.2, 3.4)), dir: [0.12, 0.32, 1] });
  // ④ 装天线那一步（11-17 晚起只接 FQ31，云挪到楼外、在最后一步才出）：方式二飞奕箱连箱顶天线；方式一 4# 柜里那三件 + 柜顶天线
  VIEW.p3fx = () => ({ box: union(cabBox(pbox, 0.15), ptBox(ANT.toArray(), 0.2)), dir: [1, 0.3, -0.3] });
  VIEW.p3oFx = () => ({ box: union(ptBox(V(DUTY4, [OX.fq24 - 0.03, OX.rail, ZP]), 0.13), ptBox(OANT.toArray(), 0.15)), dir: [1, 0.25, 0.05] });
  // ④ 最后一步「2 处都装好」（照 a4.js 的 a4up：框这种装法的天线和楼外的云）：从东边、略高处看，西墙外的云在天线后面（云、飞线不被墙挡）
  VIEW.p3up = () => ({ box: union(cabBox(pbox, 0.25), ptBox(ANT.toArray(), 0.2), ptBox(CLOUD, 0.9)), dir: S_DIR }); // 11-18 照第 1 条 up1 从南边看剖面（原来从东边高处 [1, 0.35, 0.3]）
  VIEW.p3upO = () => ({ box: union(cabBox(DUTY4, 0.15), ptBox(OANT.toArray(), 0.2), ptBox(OCLOUD, 0.9)), dir: S_DIR });
  // ④ 第 1 步总览「要装 2 处」：配电室 4# 柜（方式二连飞奕箱）+ 机房冷冻水总管两支传感器 + 两块编号牌，不框云（④ 第 1 步云还没装，照 a2.js 的 b2inst0）
  VIEW.p3inst0 = () => ({ box: union(cabBox(DUTY4, 0.2), ...(OLD() ? [] : [cabBox(pbox, 0.2)]), ptBox(sp('CS'), 0.6), ptBox(sp('EV'), 0.6), ptBox(OLD() ? CAB_TOP : BOX_TOP3, 0.3), ptBox(HDR_TOP, 0.3)), dir: [0.45, 0.62, 1], pad: 1.06 });
  VIEW.p3row = row.view;

  const doorStop = { label: '4# 柜门 · 每台变频器一组按钮', cam: 'p3door2', hold: 3.2 };
  const hdrStop = { label: '总管上的安装位', cam: 'p3hdr' };
  const sensorSteps = [
    { text: '冷冻水供水、回水总管各装一支温度传感器（进回水温度 + 变送器，一个水系统一套）', show: ['tCS', 'tEV'], cam: 'p3hdr', at: 'B1 机房', doors: [], phase: '总管装温度传感器' },
  ];
  // ---------- ④ 预设与安装（2026-11-17 晚照第 2 条 a2.js：第 1 步总览「要装 2 处」，之后每步开头「第 N 处｜」，最后「2 处都装好」上云） ----------
  //   第 1 处 = 配电室（方式一 4# 柜下部，方式二 4# 柜旁的飞奕箱；方式二 4# 柜只进线、拨旋钮，不单算一处），第 2 处 = 机房冷冻水总管（两支温度传感器，传感器的线算这一处）。
  //   装的顺序不改，最后回第 1 处装天线、拨旋钮（只回跳这一次）
  const ovOn = () => LIB.stage === 4 && LIB.plan?.mode === M && LIB.anim?.has('p3ov');
  const ovCab = item(() => ovOn() && OLD(), B6, X.tag(world, loc(`${PD} · 4# 柜下部`, '<b>①</b> FQ24 + FQ31 + 75W开关电源'), CAB_TOP, `${TG} tag-note`));
  const ovBox = item(() => ovOn() && !OLD(), B6, X.tag(world, loc(`${PD} · 4# 柜旁的飞奕箱`, '<b>①</b> FQ24 + FQ31 + 75W开关电源'), BOX_TOP3, `${TG} tag-note`));
  const ovHdr = item(() => ovOn(), B6, X.tag(world, loc(`${B1} · 冷冻水供水、回水总管`, '<b>②</b> 温度传感器 × 2'), HDR_TOP, `${TG} tag-note`));
  // 总览把要装的地方指准（11-18 用户看第 3 条：「柜门闪容易误会成是新装柜子呢，温度计没有高亮的地方没突出出来」）：
  //   不闪柜子（plan.ovCabBlink false）；两块编号牌做成气泡（fx-guide.js），尖角指着安装位——方式一 4# 柜里那块空位（柜门关着，tick 里让它透过柜门看得见）、
  //   方式二墙上的预留位、总管上两圈环；安装位都换浅蓝一亮一暗（lib-a.js 的 ovSpot）
  const ovLive = () => ovOn() && !LIB.installWide;
  fxGuide
    .arrow(() => ovLive() && OLD(), ovCab, () => OVT.spots[0], { glow: false })
    .arrow(() => ovLive() && !OLD(), ovBox, () => OVT.nspot, { glow: false })
    .arrow(() => ovLive(), ovHdr, () => rings[0], { glow: false })
    .arrow(() => ovLive(), ovHdr, () => rings[1], { glow: false });
  const OV_STEP = (way) => ({ text: way === 'new' ? '这一条要装 2 处：B1 配电室挂飞奕箱装 FQ24、FQ31 和电源，冷冻水总管装两支温度传感器；一步步看' : '这一条要装 2 处：B1 配电室 4# 柜里加 FQ24、FQ31 和电源，冷冻水总管装两支温度传感器；一步步看',
    show: ['p3ov'], cam: 'p3inst0', doors: [], phase: '先看全局：要装 2 处' });
  const siteStep = (n, st) => ({ ...st, text: `第 ${n} 处｜${st.text}` }); // 全角竖线：plan-library.js 安装进度卡的正则只认全角
  const knobStep = (cab) => ({ text: `${cab}两个「本地 / 飞奕」旋钮打到「飞奕」：FQ24 存好变频器原参数后接管调频；打回「本地」照旧用柜门按钮`, show: ['knobOn'], cam: 'p3door', at: 'B1 配电室', doors: [], phase: '旋钮打到「飞奕」' });
  plan = {
    v2: true,
    ovCabBlink: false, // ④ 总览不闪 4# 柜（看上面 spots / rings 的浅蓝占位）
    blinkMore: () => ADDED, // ② 跟着一起闪（lib-a.js 的 blinkList）
    wide: 'p3wide', // 全局镜头（④ 换地方先看全局、③ 演示的全局段都用这一个；plan-library.js 的 installWide / wideOf，11-17）
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: '水泵',
    fxFlow: 1, // 看效果时水流跟着变慢：tick 里按降频进度改这个数
    cloudAt: CLOUD,
    roles: {
      FQ24: '顶上「下行」485 口手拉手接冷冻泵 1#、2# 两台变频器，按温差调水泵频率；下面 4 个插板接柜门上的「工频 / 变频」旋钮和启停按钮，「本地 / 飞奕」旋钮切谁说了算；每 2 台水泵一个（自己没有 4G）。方式一和 FQ31、75W开关电源并排装进客户原有 4# 柜下面那根导轨左头，方式二装进新加的飞奕箱',
      '温度传感器': '装在冷冻水供水、回水总管上，测温差判断水量够不够（进回水温度 + 变送器）；485 接 FQ31',
      FQ31: '收两支温度传感器的 485 信号，经 4G 上云，再把云平台的指令转给 FQ24；每个水系统一个',
    },
    gap: 'FQ31 和 FQ24 怎么连手册没写，画面里 FQ24「上行 HBS」到 FQ31 是一根示意线（待核）。',
    stages: {
      1: { say: '冷冻泵配了变频器，却一直 50 Hz 满转；供回水温差只有约 2.5 ℃，水量过大。', keys: ['pHz', 'pDt', 'vfdHz'], doors: ['duty4'], cam: 'p3pumps', quiet: true, tour: [{ label: '冷冻泵和总管', cam: 'p3pumps', hold: 3.6 }, { label: '4# 柜里的变频器', cam: 'p3duty' }] },
      2: { keys: ['vfdHz', 'vfd485', 'slots'], doors: [], cam: 'p3door2', quiet: true },
      3: { keys: [], cam: 'p3box', quiet: true },
      4: { say: '一步一步装。', quiet: true, cloudScale: 1.8 },
      5: { say: FX_TABLE[3].why[0], keys: ['pHz', 'pDt', 'vfdHz', 'pPow'], hide: ['cloud'], cam: 'p3pumps', fx: true, quiet: true },
      6: { keys: [], doors: [], cam: 'p3row', row: true, quiet: true, hideUplink: true, cloudAt: row.cloud, cloudScale: 1.4 },
    },
    ways: [
      {
        key: 'old',
        name: '原有柜子里加装',
        stages: {
          2: { say: '4# 柜是客户原有的：两台变频器自带 485 口，柜门每台一组按钮；下面导轨左头空着，总管上留了温度传感器的位置。', keys: ['vfdHz', 'vfd485', 'slots', 'oSpot'], tour: [doorStop, { label: '4# 柜 · 485 口和下面导轨左头的空位', cam: 'p3vfdO', hold: 3.6 }, hdrStop] },
          3: { say: 'FQ24、FQ31 和 75W开关电源并排装进 4# 柜下面导轨左头，不另加箱子；总管上加两支温度传感器。', keys: ['o24', 'opw', 'o485', 'octl', 'octlDoor', 'tCS', 'tEV', 'otw', 'oant', 'pRuleO', 'pRuleSen'], doors: ['duty4'], cam: 'p3oIn', tour: [{ label: '4# 柜 · 三件并排装在下面导轨左头', cam: 'p3oIn', hold: 3.4 }, { label: 'FQ24 插板出线', cam: 'p3oCtl', hold: 3.4 }, { label: '过门 · 接柜门按钮', cam: 'p3door3', hold: 3.8 }, { label: '总管上的温度传感器', cam: 'p3hdr' }] },
          4: { cloudAt: OCLOUD },
          5: { doors: ['duty4'] }, // ③ 分步演示的每一步镜头在 a3-fx.js（fx.steps）
          6: { say: '点 − / + 改水泵台数、水系统个数：每 2 台泵的变频柜里装一套，温度传感器、清单跟着变。', hide: ['o24', 'opw', 'o485', 'octl', 'octlDoor', 'tCS', 'tEV', 'otw', 'oant', 'cloud', 'knobOn'] },
        },
        steps: [
          OV_STEP('old'),
          // 11-18 照第 1 条（第 1 条照第 2 条 OLD_STEPS）：卡装产品和接电并成一步，先卡好三件、再一根根接线（lib-a.js sharedTick：产品卡好了再长线）
          siteStep(1, { text: '打开 4# 变频器柜，下面导轨左头卡上 75W开关电源、FQ31、FQ24，再接线：原有 X0 端子 220V → 电源 → 24V → FQ31、FQ24', show: ['o24', 'opw'], cam: 'p3oPow', at: 'B1 配电室', doors: ['duty4'], phase: '卡装电源、FQ31、FQ24，接电' }),
          siteStep(1, { text: '接 485：FQ24 顶上「下行」Y X 经线槽手拉手接 2#、1# 变频器；「上行」P1 P2 接 FQ31', show: ['o485'], cam: 'p3oVfd', at: 'B1 配电室', doors: ['duty4'], hand: true, phase: '接 485 线' }),
          siteStep(1, { text: '接柜门按钮：FQ24 下面 4 块插板（旋钮 × 2、启停 × 2）的线沿线槽走到左边，准备过门', show: ['octl'], cam: 'p3oCtl', at: 'B1 配电室', doors: ['duty4'], phase: 'FQ24 插板出线' }),
          siteStep(1, { text: '线穿过门软管接到门背面：蓝线接「工频 / 变频」旋钮和启动按钮，红线接「本地 / 飞奕」旋钮', show: ['octlDoor'], cam: 'p3door3', at: 'B1 配电室', doors: ['duty4'], phase: '过门接柜门按钮' }),
          ...sensorSteps.map((st) => siteStep(2, st)),
          siteStep(2, { text: '两支温度传感器的 485 线沿顶板拉进 4# 柜，接 FQ31', show: ['otw'], cam: 'p3oWires', at: 'B1 配电室', pt: () => V(DUTY4, [0, CH, 0]), doors: ['duty4'], phase: '传感器线拉进 4# 柜' }),
          siteStep(1, { text: '4# 柜顶装 4G 吸盘天线，天线线引进柜里接 FQ31', show: ['oant'], cam: 'p3oFx', at: 'B1 配电室', doors: ['duty4'], phase: '装 4G 天线' }),
          siteStep(1, knobStep('关上 4# 柜门，')),
          { text: '2 处都装好：FQ31 经 4G 连到飞奕云平台，FQ24 按温差调冷冻泵，小程序上能看、能控', show: ['cloud'], cam: 'p3upO', at: '楼外 · 飞奕云平台', pt: OCLOUD, doors: [], phase: '通电上云' },
        ],
        fx: fx3Way('old', '温差只有 2.5 ℃ → 4# 柜里的 FQ31 把读数送上云平台 → 云平台判断水量过大，下发 → 同一个柜里的 FQ24 经 485 把冷冻泵 1#、2# 的变频器从 50 Hz 降到 40 Hz → 两台泵转慢，温差回到约 4.5 ℃（数字是示意）'),
      },
      {
        key: 'new',
        name: '新加飞奕箱',
        stages: {
          2: { say: '4# 柜是客户原有的：两台变频器自带 485 口，柜门每台一组按钮；柜南边墙上能挂飞奕箱，总管上能装温度传感器。', keys: ['vfdHz', 'vfd485', 'slots', 'nSpot'], tour: [doorStop, { label: '4# 柜 · 变频器的 485 口', cam: 'p3vfd', hold: 3.4 }, { label: '4# 柜南边 · 飞奕箱预留位', cam: 'p3spot', hold: 3.2 }, hdrStop] },
          3: { say: '新加一个飞奕箱装 FQ24、FQ31 和电源，485 线、柜门按钮的控制线拉到 4# 柜；总管上加两支温度传感器。', keys: ['pb', 'ppw', 'pbw', 'nctlBox', 'nctl', 'nctlDoor', 'tCS', 'tEV', 'tCSw', 'tEVw', 'pant', 'pRuleBox', 'pRuleSen'], doors: ['pbox'], cam: 'p3box', tour: [{ label: '新加的飞奕箱', cam: 'p3box', hold: 3.4 }, { label: '控制线 · 飞奕箱 → 4# 柜', cam: 'p3nCab', hold: 3.4 }, { label: '过门 · 接柜门按钮', cam: 'p3door3', hold: 3.8 }, { label: '总管上的温度传感器', cam: 'p3hdr' }] },
          5: { doors: ['pbox', 'duty4'] }, // ③ 分步演示的每一步镜头在 a3-fx.js（fx.steps）
          6: { say: '点 − / + 改水泵台数、水系统个数：水泵、飞奕箱、温度传感器跟着加减，清单跟着变。', hide: ['pb', 'pbBox', 'ppw', 'pbw', 'nctlBox', 'nctl', 'nctlDoor', 'tCS', 'tEV', 'tCSw', 'tEVw', 'pant', 'cloud', 'knobOn'] },
        },
        steps: [
          OV_STEP('new'),
          siteStep(1, { text: '配电室西墙、4# 柜南边的预留位挂一个新的飞奕箱（门上贴飞奕标），先挂空箱子', show: ['pbBox'], cam: 'p3box', at: 'B1 配电室', doors: ['pbox'], phase: '挂飞奕箱' }),
          siteStep(1, { text: '箱里上面导轨卡上空气开关、75W开关电源、FQ24（每 2 台泵一个）、FQ31，下面导轨装端子 X2', show: ['pb'], cam: 'p3boxIn', at: 'B1 配电室', doors: ['pbox'], phase: '箱里卡装产品' }),
          siteStep(1, { text: '接电：220V 从 4# 柜引进箱底空气开关、接 75W开关电源，电源出 24V（红 +、黑 −）接 FQ24、FQ31 的 DC24V', show: ['ppw'], cam: 'p3boxIn', at: 'B1 配电室', doors: ['pbox'], phase: '接电 220V → 24V' }),
          siteStep(1, { text: '接 485：FQ24 顶上「下行」Y X 从箱顶拉进 4# 柜，手拉手接 2#、1# 变频器；「上行」P1 P2 接 FQ31', show: ['pbw'], cam: 'p3link', at: 'B1 配电室', doors: ['pbox', 'duty4'], hand: true, phase: '接 485 线' }),
          siteStep(1, { text: '接柜门按钮（箱里）：FQ24 下面 4 块插板（旋钮 × 2、启停 × 2）的线接到端子 X2，并成一根 8 芯控制线出箱', show: ['nctlBox'], cam: 'p3nBoxCtl', at: 'B1 配电室', doors: ['pbox'], phase: '箱里接 X2 控制线' }),
          siteStep(1, { text: '拉控制线：8 芯线出箱后顺墙往北、用管卡固定，从 4# 柜南侧板的格兰头进柜', show: ['nctl'], cam: 'p3nCab', at: 'B1 配电室', doors: [], phase: '拉控制线进 4# 柜' }),
          siteStep(1, { text: '线穿过门软管接到门背面：蓝线接「工频 / 变频」旋钮和启动按钮，红线接「本地 / 飞奕」旋钮', show: ['nctlDoor'], cam: 'p3door3', at: 'B1 配电室', doors: ['duty4'], phase: '过门接柜门按钮' }),
          ...sensorSteps.map((st) => siteStep(2, st)),
          siteStep(2, { text: '两支温度传感器的 485 线沿顶板拉回飞奕箱，接 FQ31', show: ['tCSw', 'tEVw'], cam: 'p3wires', at: 'B1 配电室', pt: () => V(pbox, [0, 0.46, 0]), doors: ['pbox'], phase: '传感器线拉回飞奕箱' }),
          siteStep(1, { text: '箱顶装 4G 吸盘天线，天线线引进箱里接 FQ31', show: ['pant'], cam: 'p3fx', at: 'B1 配电室', doors: ['pbox'], phase: '装 4G 天线' }),
          siteStep(1, knobStep('关上 4# 柜门，')),
          { text: '2 处都装好：FQ31 经 4G 连到飞奕云平台，FQ24 按温差调冷冻泵，小程序上能看、能控', show: ['cloud'], cam: 'p3up', at: '楼外 · 飞奕云平台', pt: CLOUD, doors: [], phase: '通电上云' },
        ],
        fx: fx3Way('new', '温差只有 2.5 ℃ → 飞奕箱里的 FQ31 把读数送上云平台 → 云平台判断水量过大，下发 → FQ24 经 485 把冷冻泵 1#、2# 的变频器从 50 Hz 降到 40 Hz → 两台泵转慢，温差回到约 4.5 ℃（数字是示意）'),
      },
    ],
    fx: fx3(''), // ③ 分步演示：步骤表、对比条（a3-fx.js；两种装法的步骤表在 ways[i].fx）
    calc: [
      { key: 'pumps', label: '带变频器的水泵台数', def: 2, min: 1, max: PUMP_MAX, cam: 'p3row' }, // 11-10：4# 柜里两台变频器（冷冻泵 1#、2#），3# 备用不算
      { key: 'systems', label: '水系统个数', def: 1, min: 1, max: SYS_MAX, cam: 'p3row' },
    ],
    // 75W开关电源个数 = ⑥ 一排里装了飞奕产品的箱子 / 柜子个数（和三维对得上；11-12 只用 30W / 75W 两款，没有 W01P 就全是 75W）：
    //   方式一 每 2 台泵一个原有变频柜（cabLoads 的个数）；方式二 rowBoxes（FQ24 箱 + 不够时单独的 FQ31 箱）
    // 交付清单（2026-11-13 用户：「云平台 + 小程序」是飞奕的管理平台和小程序，会一起交付；右边配置清单改叫交付清单，场景涉及到的都加上）。
    //   和首页右边「交付清单」一模一样（main 窗口同一天按这个口径改的首页）：
    //   方式一 每 2 台泵一个原有变频柜（cabLoads 的个数），每柜一个空气开关 + 75W开关电源；方式二 飞奕箱 rowBoxes 个（FQ24 箱 + 不够时单独的 FQ31 箱），每箱一个空气开关 + 75W开关电源
    bom: (v, way) => {
      const f24 = ['FQ24', Math.ceil(v.pumps / 2), way === 'old' ? '每 2 台水泵一个（装进原有变频柜）' : '每 2 台水泵一个'];
      const sen = ['温度传感器', v.systems * 2, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）'];
      const f31 = ['FQ31', v.systems, '每个水系统一个'];
      const soft = [['飞奕云平台', 1, '飞奕管理平台，一起交付'], ['小程序', 1, '飞奕小程序，一起交付']];
      if (way !== 'old') {
        const n = rowBoxes(v.pumps, v.systems);
        return [['飞奕箱（外箱）', n, '新加的飞奕箱（FQ24 箱 + 水系统多出来的 FQ31 箱），箱里装空气开关 + 75W开关电源 + FQ24 / FQ31'], ['空气开关', n, '每个飞奕箱一个'], ['75W开关电源', n, '每个飞奕箱一个（给 FQ24 / FQ31 供电）'], f24, sen, f31, ...soft];
      }
      const n = cabLoads(v.pumps, v.systems).length;
      return [f24, sen, f31, ['75W开关电源', n, '每个装了 FQ24 / FQ31 的原有变频柜一个（空气开关用柜里原有的，不另配）'], ...soft];
    },
  };

  // 镜头贴近总管时，场景原有的「冷冻水泵 1#」这类灰字牌会飘在管子上：这几站先收起
  const pumpNames = labelHider(world, (t) => /^冷冻水泵|^冷却水泵|^冷冻泵进水管|^冷却泵出水管/.test(t));
  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  // 冷冻水供、回水总管（main.js 画的整根粗管，一头在保留区里所以不虚化）：镜头在配电室、控制箱这边时正好横在镜头前面，这几站先收起
  let mains = null, mainsHid = false;
  const findMains = () => (window.__scene?.PIPES ?? []).filter((e) => (e.color === SUP || e.color === RET) && e.r > 0.1 && e.points.some((p) => p.x < -15) && e.points.some((p) => p.x > -9)).map((e) => e.mesh);
  const atDuty = () => (LIB.stage !== 6 && camIn('p3duty', 'p3door2', 'p3box', 'p3boxIn', 'p3link', 'p3fx', 'p3door', 'p3vfdO', 'p3spot', 'p3oIn', 'p3oPow', 'p3oCtl', 'p3nBoxCtl', 'p3nCab', 'p3door3', 'p3oVfd', 'p3oFx', 'p3oLink', 'p3vfdFx', 'p3up', 'p3upO'));
  const atCabO = () => camIn('p3oIn', 'p3oPow', 'p3oCtl', 'p3door3', 'p3oVfd', 'p3oFx', 'p3oLink', 'p3vfdFx', 'p3door', 'p3upO'); // 方式一：镜头在 4# 柜前
  let T = 0, doorOpen = null, lastSeg3 = null;
  function tick(dt, mode) {
    knobGuide.tick(dt); // ④ 旋钮那一步的箭头
    if (!(LIB.open && mode === M)) knobHL.tick(dt, false); // 不是本条：高亮收起（本条时在下面摆旋钮那里每帧调）
    // ② 第 1 站看柜门（关着，看转换开关），第 2 站开门看变频器的 485 口（stages[2].doors 是空的，这里按站开关门）
    const wantDoor = LIB.open && mode === M && LIB.stage === 2 ? tourI() === 1 : null;
    if (wantDoor !== null && wantDoor !== doorOpen && DUTY4) X.toggle(DUTY4, wantDoor);
    doorOpen = wantDoor;
    // ③ 巡看：每一站开哪扇门（stages[3].doors 只管进这一块时的样子）。看箱外控制线那一站两扇门都关着，看过门、门背面那一站开 4# 柜门
    const seg3 = LIB.open && mode === M && LIB.stage === 3 ? camNow() : null;
    if (seg3 && seg3 !== lastSeg3) {
      if (DUTY4) X.toggle(DUTY4, ['p3oIn', 'p3oCtl', 'p3door3'].includes(seg3));
      X.toggle(pbox, LIB.way !== 'old' && ['p3box', 'p3nBoxCtl'].includes(seg3));
    }
    lastSeg3 = seg3;
    const on = LIB.open && mode === M, fx = on && fxNow(), t = fx ? LIB.fxT : 0;
    const old = on && OLD();
    pumpNames(on && onHdr());
    T += dt;
    // ③ 读数（时间线 TL 在 a3-fx.js；全显示时 t ≥ dur，都是放完的值）：变频器 50 → 40 Hz 一格（1 Hz）一格降；水泵转慢、合计 30 → 21 kW 滚动；温差回升
    const kV = fx ? Math.round(10 * span(t, ...TL.hz)) / 10 : 0, kVs = fx ? span(t, ...TL.hz) : 0; // kVs 不取整：变频器屏幕上的输出频率连续降
    const kP = fx ? span(t, ...TL.pump) : 0;
    const kD = fx ? span(t, ...TL.dt) : 0;
    const hzV = Math.round(50 - 10 * kV), hzP = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD;
    plan.fxFlow = 1 - 0.2 * kP;
    if (on) {
      setTag(pumpTag, pumpText(hzP, has('pPow') ? (kP >= 1 ? '21 kW ↓ 约 30%' : `${Math.round(30 - 9 * kP)} kW`) : '', fx), hzP >= 49);
      setTag(dtTag, dtText(dT, fx), dT < 3);
      const moving = fx && inSpan(LIB, M, TL.dt);
      dtTag.element.classList.toggle('tag-a3moving', moving);
      // 总管上两支温度传感器的名字牌：③ 里换成实时读数（回水那支跟着升、正在变时也一闪一闪），出了 ③ / 换条换回原来的名字（main.js 画的牌，别的条也用）
      for (const [k, f] of SEN_LIVE) {
        const tg = HDR[k]?.g?.userData?.tag, el = tg?.element;
        if (!el) continue;
        if (fx) { const h = f(dT, moving); el.dataset.a3orig ??= el.innerHTML; if (el.dataset.a3h !== h) (el.innerHTML = h), (el.dataset.a3h = h); el.classList.toggle('tag-a3moving', moving && k === 'EV'); }
        else if (el.dataset.a3h) (el.innerHTML = el.dataset.a3orig), delete el.dataset.a3h, el.classList.remove('tag-a3moving');
      }
      dtTag.element.classList.toggle('tag-a3hot', inSpan(LIB, M, TL.hot)); // ③ 第 2 步：温差牌放大
      setTag(vfdTag, vfdText(hzV, fx, fx && t >= TL.set[0] ? 40 : 50), hzV >= 50);
    }
    // 柜子的「点击开门」牌：镜头在冷冻泵、总管或 ⑥ 时收起；水泵控制箱没挂上（方式一、方式二挂箱以前）也收起（用 pieceVis，不动 hidden，免得和虚化互相踩）
    const away = on && (onPumps() || onHdr() || LIB.stage === 6);
    if (DUTY4?.tag) DUTY4.tag.userData.pieceVis = !(away || (on && (onBox() || camIn('p3spot'))));
    pbox.tag.userData.pieceVis = !away && !(on && (old || !(has('pb') || has('pbBox')) || (LIB.stage === 3 && onBox())));
    // 顶板那两根线（方式二）：镜头贴近就收起（lib-a.js 的共用件在共用部分每帧先开好，这里本条再关掉，只在本条生效）
    runObjs ??= window.__libA?.ITEMS.filter((it) => (it.key === 'tCSw' || it.key === 'tEVw') && it.objs[0]?.geometry?.attributes?.along && !MINE.has(it.objs[0])).flatMap((it) => it.objs) ?? null; // 园区会把它们挪进「楼 A」组，按管子找、排除本条箱内那两根
    // 镜头在柜子这边（从东往西看）时，这两根线正好朝镜头伸过来、斜着劈开画面，也收起
    const atCab = onBox() || camIn('p3nCab', 'p3door3') || stepIs('pant') || stepIs('cloud') || (LIB.stage === 5 && ((inCloud() && !inStep3(S3.up)) || inLink() || inVfd())); // ③ 第 3 步不收：光点要贴着这两根线跑（11-18）
    hideRun = on && has('tCSw') && (nearRun() || atCab);
    if (hideRun) for (const o of runObjs ?? []) o.visible = false;
    if (old && atCabO()) for (const o of oRuns) o.visible = false;
    PORT.opacity = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(T * 5));
    if (oParts.SPOT) oParts.SPOT.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(T * 5));
    { const ov = on && ovLive(); // ④ 总览：安装位不被柜门、管子挡（关深度测试、最后画），总管上的环放大 1.5 倍，远处看得见；离开总览还原
      if (ov !== xrayOn) {
        xrayOn = ov;
        for (const o of [...OVT.spots, ...rings]) o.traverse((x) => { if (x.material) (x.material.depthTest = !ov), (x.renderOrder = ov ? 30 : 0); });
        for (const m of rings) m.scale.setScalar(ov ? 1.5 : 1);
      } }
    const hideMains = on && atDuty();
    if (hideMains || mainsHid) {
      mains ??= findMains();
      for (const m of mains) m.visible = !hideMains;
      mainsHid = hideMains;
    }
    if (on !== vfdHid) (vfdLabels().forEach((l) => (l.userData.hidden = on)), (vfdHid = on));
    // 方式一：4# 柜里的牌子，柜门没开时收起（牌子总在最上层，会透过柜门露出来；产品的名字牌 kit 自己会收）
    if (on && DUTY4 && DUTY4.t < 0.85) for (const k of ['spotTag', 'psuTag', 'brkTag', 'pwTag', 'ctlTag', 'doorTag', 'traceTag', 'traceTagL', 'noteTag', 'ruleTag', 'cmdTag']) if (oParts[k]) oParts[k].userData.hidden = true;
    // 方式二：飞奕箱里的牌子，箱门没开时也收起
    if (on && pbox.t < 0.85) for (const k of ['psuTag', 'brkTag', 'x2Tag', 'boxCtlTag']) if (nParts[k]) nParts[k].userData.hidden = true;
    // 浅色的小牌（开关电源、空气开关、X2 的名字）只在凑近看的那几步出：整柜、几个柜子一屏的远景里它们正好压在变频器、箱子正面上，看着脏（11-16）。
    //   11-17（01-2 互查）：方式二 ② 推荐产品 / ④ 挂箱那一站（p3box，箱子连旁边 4# 柜一屏）也算远景，收起
    // 11-17：方式一 4# 柜三件的名字合成一块牌（FQ24 那块），电源、FQ31 自己的名字牌一直收起
    if (on && oParts.psuTag) oParts.psuTag.userData.hidden = true;
    if (on && oParts.fq31Label) oParts.fq31Label.userData.hidden = true;
    if (on && !camIn('p3boxIn', 'p3nBoxCtl')) for (const k of ['psuTag', 'brkTag', 'x2Tag']) if (nParts[k]) nParts[k].userData.hidden = true;
    // 云平台图标和「云平台：…」牌：挪到这种装法的云上
    { const cv = old ? CVO : CVN;
      if (cloudIcon.position.distanceToSquared(cv) > 1e-6) cloudIcon.position.copy(cv), cloudSay.position.set(cv.x, cv.y + 0.65, cv.z); }
    if (on) {
      const turned = has('knobOn') || LIB.stage >= 5;
      const kq = knobHL.tick(dt, LIB.stage === 4 && stepIs('knobOn'), LIB.anim); // ④ 最后一步：脉动以后 0.7 秒转过去（fq24-ctl.js 的 knobFocus）
      knobU = kq ?? (turned ? 1 : 0);
      for (const sw of duty4Sw) sw.set?.(knobU);
      ensureVfdLcd();
      // 变频器屏幕（11-18 第 5 步）：485 指令一到，先闪两下「40.00」（收到新的设定；单位那格只放得下两个字，不写 SET，牌子上写「设定 40 Hz」），再按减速时间显示输出频率，50.00 连续降到 40.00
      const setOn = fx && t >= TL.set[0] && t < TL.set[1];
      for (const l of vfdLcd ?? []) l(setOn ? (Math.floor((t - TL.set[0]) / 0.2) % 2 ? '' : '40.00') : fx ? (50 - 10 * kVs).toFixed(2) : '50.00', 'Hz');
    }
    RING.opacity = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(T * 5));
    GLOW.opacity = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(T * 6));
    // 485 光点：⑤ 按时间线单程；④ 接 485 那一步起 FQ24 → 变频器那根线里来回跑；④ 拉温度传感器线那一步温度读数一路跑回装 FQ31 的箱 / 柜
    const hand = on && LIB.handOn;
    const k = (T % 2.4) / 1.2, u = k <= 1 ? k : 2 - k;
    // 传感器 → FQ31 的 485 光点贴着线跑：④ 拉线那一步、② 看总管那一站、③ 第 2 步（来回循环）；③ 第 3 步按时间线 TL.sen 单程跑一趟（11-18 起替掉原来的绿色弧线）
    const wired = on && (stepIs('tCSw') || stepIs('otw') || wireNote()), w = (T % 2.6) / 2.2;
    const sen3 = fx && inSpan(LIB, M, TL.sen) ? (t - TL.sen[0]) / (TL.sen[1] - TL.sen[0]) : null;
    const sen = (f, i) => f(sen3 !== null ? sen3 * 1.3 - i * 0.15 : wired && w <= 1 ? w - i * 0.15 : null);

    senDots.forEach((ds) => ds.forEach((f, i) => (old ? f(null) : sen(f, i))));
    senDotsO.forEach((ds) => ds.forEach((f, i) => (old ? sen(f, i) : f(null))));
    // ③ 第 5 步（11-18 前是第 4 步局部末尾）：FQ24 → 变频器单程，三颗点前后差 0.12，最后一颗在 TL.vfd 结束时正好到（到了变频器才开始一格格降）
    const v485 = (f, i) => f(fx ? (t > TL.vfd[0] && t < TL.vfd[1] + 0.05 ? Math.min(1.24, (1.24 * (t - TL.vfd[0])) / (TL.vfd[1] - TL.vfd[0])) - i * 0.12 : null) : hand && i === 0 ? u : null);
    pbwDots.forEach((f, i) => (old || !on ? f(null) : v485(f, i)));
    o485Dots.forEach((f, i) => (old ? v485(f, i) : f(null)));
    // 上云（蓝）和下发（橙）：④ 最后「2 处都装好」那一步（upN / upO）、③ 第 3 步前半（fxN / fxO，点慢一倍）才画；从这种装法的天线出发
    const upOn = on && LIB.stage === 4 && has('cloud') && stepIs('cloud') ? 1 : 0; // ④ 最后一步「2 处都装好」才上云（天线那步只接 FQ31，不显示云）
    const fxUp = inSpan(LIB, M, TL.up) ? 1 : 0, fxDn = inSpan(LIB, M, TL.dn) ? 1 : 0;
    for (const [L, S2, mine] of [[upN, fxN, !old], [upO, fxO, old]]) {
      L.wv(dt, mine ? Math.max(upOn, fxUp) : 0, X.camera);
      L.up(dt, mine ? upOn : 0, X.camera);
      L.down(dt, 0, X.camera);
      S2.up(dt, mine ? fxUp : 0, X.camera);
      S2.down(dt, mine ? fxDn : 0, X.camera);
    }
    // ③ 全局段的弧线（a3-fx.js 的 TL.flow / TL.sen）、指引；全局里泵那块读数牌收起（只挂两头的位置牌；lib-a.js 每帧先按步骤键开好，这里同一帧再关）
    flowArc(dt, fx && inSpan(LIB, M, TL.flow) ? 1 : 0, X.camera);
    if (on && wide3()) pumpTag.userData.hidden = true;
    fxGuide.tick(dt);
    row.tick(dt, mode);
  }

  // region：总管只留水泵这一段（回水总管从 -8.4 起：11-10 回水温度传感器挪到 x = -8.02 的总管段；x ≥ -9，近处那根通到主机的粗管虚化），并在原有「冷冻出水总管电动阀」（x = -4.4）那里断开，让阀被虚化；供水管 / 回水管只留冷冻水的颜色（和 lib-a.js 的 headers 一样）
  const HDRS = [];
  for (const [zc, xs] of [[Z.CS, [[-8.0, -4.8], [-4.0, -2]]], [Z.EV, [[-8.4, -2]]]]) for (const [x0, x1] of xs) HDRS.push([[x0, 2.7, zc - 0.15], [x1, 3.2, zc + 0.15], [SUP, RET]]);
  return { plan, tick, region: ['pumps', 'duty', ...HDRS] };
}
