// 方案库 · 水冷机组 · 小投资 · 序号 3「单控水泵已有变频器」（原文 10%*30%：FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套；FQ31 没写配套原则）。A 楼 B1，方案号 6。
// 画面为主（v2，照 plans/a1.js 写）。故事：① 冷冻泵有变频器却一直 50 Hz，温差只有 2.5 ℃ → ② 4# 柜门每台变频器一个转换开关、柜里客户原有的两台变频器（485 / 端子）、总管上有位置 →
//   ③ FQ24 × 1 + FQ31 + 开关电源 + 两支温度传感器 → ④ 照施工顺序一步步装（485 线绿、上云蓝、云平台下发橙）→
//   ⑤ 温度传感器测温差 → FQ31 上云 → 云平台判断、下发 → FQ24 经 485 把变频器 50 → 40 Hz → 冷冻泵转慢、温差回升 → ⑥ 水泵、FQ24、水系统按填的数加减（a3-pumps.js）。
// 两种装法（11-10 用户：「一个是基于现有场地柜子直接加装，第二个是直接新加一个箱子增加飞奕的产品，这分两种安装方式要体现出来过程」；plan.ways，plan-library.js 切换，当前装法在 LIB.way）：
//   方式一 old「原有柜子里加装」：FQ24 + FQ31 + 开关电源卡在客户原有 4# 柜（变频器柜，不贴飞奕标）下排导轨的空位上，485 短线在柜里手拉手接两台变频器，
//     温度传感器的线拉回 4# 柜接 FQ31，开关电源接柜里原有的 220V（X1 端子排），4G 天线装在 4# 柜顶；不另挂箱子。步骤键 oSpot / o24 / o485 / otw / opw / oant / pRuleO。
//   方式二 new「新加飞奕箱」：配电室西墙、4# 柜南边的预留位先挂空的水泵控制箱（门上贴飞奕标，pbBox），再往里卡 FQ24、FQ31、开关电源（pb），485 线拉到 4# 柜。
//     步骤键 nSpot / pbBox / pb / pbw / tCSw / tEVw / ppw / pant / pRuleBox（pb / pbw / tCSw / tEVw / pant 的箱外件在 lib-a.js，共用部分，不改名）。
//   两种都有：tCS / tEV 两支温度传感器、cloud 上云、knobOn 转换开关打到自动。
// 产品怎么连（产品知识库 15 的 FQ24-KZ PRD，待核）：FQ24 经 RS-485 接变频器，自己没有 4G；温度传感器（485 / 模拟量）接 FQ31；上云靠 FQ31。FQ31 和 FQ24 之间怎么连，手册没写，待核（画面里画一根示意线）。
// 11-10 用户定的口径：4# 柜里两台变频器是冷冻泵 1#、2# 的，3# 备用；两台泵共用 1 个 FQ24（485 手拉手接两台变频器）；装我们产品的箱子 / 柜子配 1 个开关电源（ctx.psu）；
//   485 线变细（箱外 0.007、柜里 0.004，高亮用闪烁和光点，不加粗）。
// 总管上带青环的灰色件是原有「冷冻出水总管电动阀」（main.js），不是我们装的：region 里把总管区在它那里断开，让它被虚化。
// 数字（50 → 40 Hz、2.5 → 4.5 ℃、30 → 27 kW）都是教学示意，不是实测；27 kW 按原文「水泵自己省 10%」算，不是按水泵相似定律算。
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
import { plugDrops, plugCaption, x2Terminals, x2Tail, X2_TOP, doorLabels, doorHarness, cableRun, ductTrace, CT_R, CT_B } from './fq24-ctl.js';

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
  const CLOUD = [AX0 + 0.9, 3.35, PB.z + 1.2]; // 本条的云（方式二）：控制箱南边偏东的上方，让开顶板上的线
  const OCLOUD = [AX0 + 1.3, 3.3, 0.15]; // 方式一的云：4# 柜顶天线的东北边（离天线约 1.5 m，上云的蓝线看得出来）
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
  let plan = null; // 下面定义；判断函数里每帧读（装法切换后 plan.steps 换成那种装法的）

  // ---------- 现在在哪一块 / 哪一站 / 哪一步（牌子只在相关那一站出，免得被面板切半、互相压） ----------
  const tourI = () => LIB.tourI ?? 0;
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1); // 安装第几步（0 起）
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[stepNow()]?.show?.includes(k); // 这一步装的是不是 k
  const camNow = () => {
    if (LIB.stage === 4) return plan?.steps?.[stepNow()]?.cam ?? null;
    const st = plan?.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };
  const camIn = (...k) => k.includes(camNow());
  const fxNow = () => LIB.stage === 5 && LIB.fx;
  const onPumps = () => camIn('p3pumps'); // 镜头在冷冻泵这边（① 第 1 站、⑤ 第 1、4 站）
  const onHdr = () => camIn('p3hdr', 'p3sCS', 'p3sEV'); // 镜头在总管上
  const onBox = () => camIn('p3box', 'p3boxIn', 'p3nBoxCtl'); // 镜头只框飞奕箱（4# 柜的牌会被切在画面边上）
  // ⑤ 时间线（秒）。镜头巡看四站：总管 0～2.8 → 装产品的柜子和云平台 2.8～5.8 → 变频器 5.8～9.0 → 水泵 9.0 起（tour 的 hold 照这个排）
  //   0.4～2.4 温度读数（485 绿光点）跑回装 FQ31 的箱 / 柜；3.2 起 FQ31 上云（蓝）；3.9 起云平台判断；4.0～5.2 云平台 → FQ31（橙，下发）；
  //   6.9～8.2 FQ24 → 变频器（485）；7.6～8.6 变频器 50 → 40 Hz（4# 柜这一站里掉下去）；9.9～11.0 水泵转慢、功率降；10.8～12.4 温差回升；13.0 放完（出节能横条）
  const TL = { s: [2.8, 5.8, 9.0], dots: [0.4, 2.4], say: 3.9, dn: [4.0, 5.2], vfd: [6.9, 8.2], hz0: 7.6, pump0: 9.9, dt0: 10.8, dur: 13.0 };

  // ---------- 读数牌（动态：tick 里按 ⑤ 的时间线改字；一开始就是改造前的样子） ----------
  // 三台泵挨得近，每台一块牌会叠成一团（11-09 01-1 走查）：合成一块，放在 1#、2# 中间上方；⑤ 里功率也写进这一块（pPow 步骤键只用来判断写不写功率）
  const pumpText = (hz, kw) => `冷冻泵 1#、2# · <b>${hz} Hz</b>${hz >= 50 ? ' 满转' : ' ↓'}${kw ? ` · 合计 <b>${kw}</b>（示意）` : ''}<br>3# 备用 · 停`;
  const pumpTag = X.tag(world, '', [(CHWP[0].gx + CHWP[1].gx) / 2, 1.7, PZ + 0.3], TG);
  setTag(pumpTag, pumpText(50), true);
  item('pHz', B6, pumpTag);
  const dtText = (dT) => `供水 7 ℃ → 回水 ${(7 + dT).toFixed(1)} ℃<br>供回水温差 <b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? '偏小，水量过大' : '合适，水量够用'}`;
  const dtTag = X.tag(world, '', mid(), TG);
  setTag(dtTag, dtText(2.5), true);
  item(() => has('pDt') && !(LIB.stage === 5 && !onPumps()), B6, dtTag); // ⑤ 只在看总管、水泵那两站出（回水传感器 11-10 西移后，这块牌在云平台那一站会露在画面边上）

  // ---------- 4# 柜（2026-11-13 换成照现场照片的挂墙变频器柜，main.js 的 DUTY4.lay；柜子局部坐标：x 往北（画面右边）、y 从柜底算、z 往东（柜门那边）） ----------
  //   上面一根导轨（客户原有 QF1、QF2、X0、中间继电器、X2，中间空位给我们装），下面两台变频器占满宽度，再下面 X1 动力端子
  const L = DUTY4?.lay ?? (DUTY4 && console.warn('方案库 3：4# 柜没有 lay（要用 ?lib=3 打开才是挂墙小柜），按原来的落地柜估位置'), { rail: 0.68, ductUp: 0.95, ductLow: 0.55, ductBot: 0.2, sideX: 0.4, vfdX: [-0.2, 0.2], vfdTop: 1.732, vfdBot: 1.29, vfdFront: 0.115, lcdY: 1.705, x1Y: 0.95, spot: [0.04, 0.4] });
  const CW = DUTY4?.w ?? 0.95, CH = DUTY4?.h ?? 2.2, CD = DUTY4?.d ?? 0.65;
  const VX = L.vfdX, PY485 = L.vfdBot + 0.027, PZ485 = L.vfdFront + 0.009; // 变频器 485 口（正面下沿，位置是示意）
  const vfdTag = DUTY4 ? X.tag(DUTY4.g, '', [0, L.vfdTop + 0.045, L.vfdFront + 0.02], TG) : null; // 两台变频器中间顶上
  const vfdText = (hz) => `冷冻泵 1#、2# 变频器 <b>${hz} Hz</b>${hz >= 50 ? ' 满转' : ' ↓'}`;
  if (vfdTag) (setTag(vfdTag, vfdText(50), true), item(() => has('vfdHz') && !onPumps() && !(LIB.stage === 5 && tourI() !== 2) && !(LIB.stage === 2 && !camIn('p3vfd', 'p3vfdO')), B6, vfdTag)); // ② 只在开门那一站出
  // ② 变频器自带 485 口：下方端子一闪一闪（位置是示意，不按产品模型里的零件找）
  const PORT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.7, toneMapped: false }); // 要写深度：柜里的变频器比它后画，不写深度会被整块盖掉
  // 485 线进变频器那一段（两种装法共用）：从右边竖线槽下来 → 往前到变频器正面 → 2# 变频器 485 口 → 手拉手到 1# 变频器 485 口
  const ZW = (DUTY4?.inside.position.z ?? -0.295) + 0.03; // 柜里走线的 z（安装板前面 3 cm，线槽里）
  const tail485 = [[L.sideX, L.ductUp, ZW], [L.sideX, PY485, ZW], [L.sideX - 0.02, PY485, PZ485], [VX[1], PY485, PZ485], [VX[0], PY485, PZ485]];
  // 线槽盖板前面（柜子坐标 z）：线在线槽里看不见，盖板上贴一串虚线标出走向（fq24-ctl.js 的 ductTrace；11-15 用户：485、柜门按钮的接线要看得出怎么连）
  const ZC = (DUTY4?.inside.position.z ?? -0.295) + 0.0488;
  const trace485 = (x0) => ductTrace(DUTY4.g, [[x0, L.ductUp - 0.016, ZC], [x0, L.ductUp, ZC], [L.sideX, L.ductUp, ZC], [L.sideX, PY485 + 0.03, ZC]], [GREEN]); // 485：上线槽 → 右边竖线槽 → 变频器那么高
  if (DUTY4) {
    const ports = VX.map((x) => {
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.012), PORT);
      port.position.set(x, PY485, PZ485 - 0.003);
      port.renderOrder = 20;
      DUTY4.g.add(port);
      return port;
    });
    item(() => has('vfd485') && !(LIB.stage === 2 && tourI() !== 1), B6, ...ports, X.tag(DUTY4.g, '两台变频器各自带 <b>485</b> 口（也支持端子控制）', [0, L.vfdBot - 0.045, L.vfdFront], `${TG} tag-note`)); // ② 只在开门那一站出
    // 方式二：485 线从 4# 柜顶（lib-a.js 的 pbw 线落在柜顶北边 x 0.3）进柜，沿上线槽到右边竖线槽，下来接两台变频器
    item('pbw', B6, thin(DUTY4.g, [[0.3, CH, -CD / 2 + 0.13], [0.3, L.ductUp, -CD / 2 + 0.13], [0.3, L.ductUp, ZW], ...tail485], GREEN, 0.0018), trace485(0.3));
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
    return X.tag(world, `<b>这里</b>装温度传感器（${k === 'CS' ? '供' : '回'}水）`, [p[0], 3.5, p[2]], `${TG} tag-note`);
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
  item('slots', B6, ...slotTags, ...rings);
  // ② 第 1 站（门关着）：柜门上两套转换开关（共用部分 main.js 画在门板 x 0.285、0.665，y 0.58）上方一块说明牌
  if (DUTY4) item(() => LIB.stage === 2 && tourI() === 0, B6, X.tag(DUTY4.pivot, '每台变频器一组按钮：<b>本地 / 飞奕</b>、<b>工频 / 变频</b>旋钮，启动、停止，运行、故障灯<br>本地 = 柜门按钮说了算 · 飞奕 = 交给 FQ24（接好线以后）', [CW / 2, 0.76, 0.05], `${TG} tag-note`));
  item('pRuleSen', B6, X.tag(world, '<b>温度传感器 × 2</b> · 每个水系统一套<br>供水、回水总管各一支，485 接到 FQ31', ruleAt(), `${TG} tag-rule`));

  // =====================================================================================================
  // 方式一「原有柜子里加装」：产品装进客户原有的 4# 柜导轨中间的空位（L.spot），和现场照片一样紧挨着一排：
  //   2026-11-13 用户：「柜子里的东西紧凑一些，空气开关、开关电源都参考第三方的产品库模型，接到 FQ24，变频器正确连接」。从左到右：
  //   空气开关（产品库没有普通空开，借「4G开关」的外形，就是一个 2P 空开）→ 75W开关电源 → FQ24 → FQ31。
  //   接线照用户给的 FQ24 接线图（「两台工 / 变频切换一拖一控制箱」）：
  //     220V：客户原有的 X0 控制电源端子 → 空气开关下口 → 上口 → 75W开关电源顶上 L、N；24V（红 +、黑 −）→ FQ24 顶上 DC24V、FQ31 底下（opw）
  //     485：FQ24 顶上「下行」口 → 上线槽 → 右边竖线槽 → 手拉手两台变频器的 485 口；FQ24「上行 HBS」→ FQ31（示意，手册没写，待核）（o485）
  //     柜门按钮：FQ24 下面 4 个插板——旋钮插板 × 2 接两台泵的「工频 / 变频」旋钮，启停插板 × 2 接启动按钮；「本地 / 飞奕」旋钮也接进来（红线）。
  //       11-15 照接线图重做（plans/fq24-ctl.js）：每个插板一红一蓝 8 根线直着进下线槽（octl）→ 左边竖线槽出来穿过门软管 → 门背面接到触点块（octlDoor，两种装法共用）
  // =====================================================================================================
  const S0 = L.spot[0];
  // 11-13 用户：「柜子里已经有空气开关了，就不要再加了」——柜里左边原有 QF1、QF2 两只空气开关，后面是 X0 控制电源端子；我们不加空开，220V 从 X0 取，
  //   75W开关电源紧挨着 X0 右边，后面 FQ24、FQ31（电源宽 0.032、FQ24 0.072、FQ31 0.032，中间各留 4～6 mm）
  const OX = { psu: S0 + 0.02, fq24: S0 + 0.078, fq31: S0 + 0.134, rail: L.rail, x0: S0 - 0.018, qf: -0.267 }; // 空开宽 0.036、电源 0.032、FQ24 0.072、FQ31 0.032，中间各留 4～6 mm
  const BRK_H = 0.0795; // 空气开关（4G开关模型 1 倍）高；宽 0.036、深 0.076
  const ZP = DUTY4 ? DUTY4.inside.position.z : -0.295; // 安装板（inside）在柜子坐标里的 z
  const L_C = '#8a4b2a', N_C = '#2457c5', P_C = '#d8322b', M_C = '#1d1f22'; // 220V 棕 / 蓝，24V 红 / 黑（控制线蓝 / 红在 fq24-ctl.js）
  const oParts = [];
  const FT = L.rail - 0.051 + 0.104; // FQ24 顶上端子
  if (DUTY4) {
    // ② 柜里的空位：半透明绿框（一闪一闪）+ 牌子
    const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
    const SP0 = S0 + 0.002; // 空位从 X0 端子右边起
    const spot = new THREE.Mesh(new THREE.BoxGeometry(L.spot[1] - SP0, 0.17, 0.07), SPOT);
    spot.position.set((SP0 + L.spot[1]) / 2, OX.rail, 0.036);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(spot.geometry), new THREE.LineBasicMaterial({ color: '#1f9a50', toneMapped: false }));
    spot.add(edge);
    DUTY4.inside.add(spot);
    oParts.SPOT = SPOT;
    item(() => has('oSpot') && !(LIB.stage === 2 && tourI() !== 1), B6, spot, (oParts.spotTag = X.tag(DUTY4.inside, '<b>已有：</b>导轨上留着空位（左边是原有空气开关、X0 端子）', [(SP0 + L.spot[1]) / 2, OX.rail - 0.13, 0.1], `${TG} tag-note`))); // ② 只在开门那一站出
    // ③～⑥ 产品：FQ24、FQ31 卡在导轨上（din：自带产品件和名字牌，背面贴导轨）
    const din = (name, x, h, text, labelAt) => { // h：产品高（FQ24 约 0.102 m、FQ31 约 0.14 m），中心对准导轨
      const g = X.din(DUTY4, name, [x, OX.rail - h / 2], { scale: 1, text, labelAt });
      g.position.z = 0;
      tagLib(g, 'o24', B6);
      g.userData.libOnly = true;
      oParts.push(g);
      return g;
    };
    oParts.fq24 = din('FQ24', OX.fq24, 0.102, 'FQ24 · 冷冻泵 1#、2#', [0, 0.17, 0.1]);
    oParts.fq31 = din('FQ31', OX.fq31, 0.14, 'FQ31 · 温度采集 + 4G', [0.04, -0.03, 0.12]);
    // 柜里原有的空气开关就是左边的 QF1、QF2（kit/cabinet-interior.js 的 DUTY-4-LIB），这里只给它们一块说明牌（11-13 用户：已经有了，不要再加）
    oParts.brkTag = X.tag(DUTY4.inside, '原有空气开关 QF1、QF2 · 后面是 X0 控制电源端子', [OX.qf, OX.rail + 0.15, 0.1], 'tag tag-dim tag-lib');
    item(() => camIn('p3vfdO', 'p3oIn', 'p3oIn4', 'p3oPow'), B6, oParts.brkTag);
    // 75W开关电源（11-12 只用产品库 30W / 75W 两款）：io real = 照模型的端子（11-13 核过：220V「N L」在底下、24V「−V +V」在顶上），24V 线下面自己画
    const ps = typeof ctx.psu === 'function' ? ctx.psu(DUTY4.inside, [OX.psu, OX.rail, 0], { watt: 75, scale: 1, key: 'o24', schemes: B6, to: [], io: 'real' }) : null;
    if (ps?.tag) ps.tag.position.set(0, -ps.h / 2 - 0.05, 0.08), (oParts.psuTag = ps.tag);
    const PH = ps?.h ?? 0.129, PT = OX.rail + PH / 2, PB0 = OX.rail - PH / 2, PW = 0.032; // 电源顶、底；N、L 引线在底下 x −w·0.15 / +w·0.25（ctx.psu 画的那两小截，下端在 PB0 − 0.035）
    const PN = OX.psu - PW * 0.15, PLx = OX.psu + PW * 0.25, PVm = OX.psu - PW * 0.25, PVp = OX.psu + PW * 0.25; // 电源底下 N、L，顶上 −V、+V
    const F31 = { p: OX.fq31 - 0.012, m: OX.fq31 - 0.006, hbs: OX.fq31 + 0.002 }; // FQ31 顶上：24V +、−，上行 HBS（温度传感器的线在 +0.008 / +0.013）
    item('opw', B6,
      // 我们接的：原有 X0 控制电源端子下口（原有空气开关后面）→ 往下 → 往右 → 电源底下 N、L
      thin(DUTY4.inside, [[OX.x0 - 0.004, OX.rail - 0.023, 0.03], [OX.x0 - 0.004, PB0 - 0.05, 0.05], [PN, PB0 - 0.05, 0.07], [PN, PB0 - 0.035, 0.07]], N_C),
      thin(DUTY4.inside, [[OX.x0 + 0.004, OX.rail - 0.023, 0.036], [OX.x0 + 0.004, PB0 - 0.044, 0.056], [PLx, PB0 - 0.044, 0.07], [PLx, PB0 - 0.035, 0.07]], L_C),
      // 24V：电源顶上 +V（红）、−V（黑）→ 往上 → 往右 → FQ24 顶上 DC24V
      thin(DUTY4.inside, [[PVp, PT, 0.07], [PVp, FT + 0.025, 0.07], [OX.fq24 - 0.029, FT + 0.025, 0.07], [OX.fq24 - 0.029, FT + 0.025, 0.02], [OX.fq24 - 0.029, FT, 0.02]], P_C),
      thin(DUTY4.inside, [[PVm, PT, 0.074], [PVm, FT + 0.031, 0.074], [OX.fq24 - 0.023, FT + 0.031, 0.074], [OX.fq24 - 0.023, FT + 0.031, 0.02], [OX.fq24 - 0.023, FT, 0.02]], M_C),
      // 24V → FQ31 顶上（从 FQ24 上方过去）
      thin(DUTY4.inside, [[PVp, PT, 0.066], [PVp, FT + 0.039, 0.066], [F31.p, FT + 0.039, 0.066], [F31.p, OX.rail + 0.07, 0.03]], P_C),
      thin(DUTY4.inside, [[PVm, PT, 0.062], [PVm, FT + 0.045, 0.062], [F31.m, FT + 0.045, 0.062], [F31.m, OX.rail + 0.07, 0.03]], M_C),
    );
    item(() => has('opw') && stepIs('opw'), B6, (oParts.pwTag = X.tag(DUTY4.inside, '220V：柜里原有的 X0 控制电源端子（原有空气开关后面）→ 75W开关电源底下（N L）<br>电源顶上（−V +V）出 24V → FQ24、FQ31', [OX.x0 - 0.05, OX.rail - 0.17, 0.1], `${TG} tag-note`)));
    // FQ24 上行 HBS → FQ31（示意）
    item('o485', B6, thin(DUTY4.inside, [[OX.fq24 - 0.017, FT, 0.03], [OX.fq24 - 0.017, FT + 0.012, 0.03], [F31.hbs, FT + 0.012, 0.03], [F31.hbs, OX.rail + 0.07, 0.03]], GREEN, 0.0016));
    // 柜门按钮的线（柜里，fq24-ctl.js）：8 根线从 4 个插板直着往下进下线槽（在线槽里走到左边竖线槽，看不见），线槽盖上贴一条插板名
    item('octl', B6, ...plugDrops(ctx, DUTY4.g, [OX.fq24, OX.rail - 0.051 + 0.008, ZP + 0.036], L.ductLow + 0.008), plugCaption(DUTY4.g, [OX.fq24, L.ductLow, ZP + 0.0493]),
      ductTrace(DUTY4.g, [[OX.fq24 - 0.046, L.ductLow, ZC], [-L.sideX + 0.014, L.ductLow, ZC]], [CT_R, CT_B])); // 红蓝虚线：8 根线在下线槽里走到左边竖线槽
    item(() => has('octl') && (stepIs('octl') || (LIB.stage === 3 && OLD() && camIn('p3oCtl'))), B6, (oParts.ctlTag = X.tag(DUTY4.inside, '4 个插板：旋钮插板 × 2、启停插板 × 2<br>每个插板一<b class="lib-red">红</b>一<b class="lib-blue">蓝</b>，直着进下面的线槽<br><b class="lib-blue">蓝线</b> → 它自己的旋钮 / 启动按钮<br><b class="lib-red">红线</b> → 这台泵的「本地 / 飞奕」旋钮<br>线槽盖上的虚线：线在线槽里的走向', [OX.fq24 - 0.16, L.ductLow + 0.04, 0.08], `${TG} tag-note`)));
  }
  // 485（柜里，半径 0.004）：FQ24 顶上「下行」口 → 往上进上线槽 → 往右到右边竖线槽 → 下来接两台变频器（tail485）
  const O485 = [[OX.fq24 - 0.004, FT, ZP + 0.03], [OX.fq24 - 0.004, L.ductUp, ZP + 0.03], ...tail485];
  if (DUTY4) item('o485', B6, thin(DUTY4.g, O485, GREEN, 0.0018), trace485(OX.fq24 - 0.004));
  // 说明牌放在柜子右侧板外面、右边竖线槽半腰那么高，牌子左边对着这个点往右排（11-16：原来放在竖线槽上，从远处看正好压在 2# 变频器正面上；
  //   放柜里右上角又和 FQ24 的名字牌挨着，被自动收起）；只在接 485 那一步出
  const TRACE_AT = [CW / 2 + 0.03, (L.ductUp + PY485) / 2, ZC + 0.02];
  if (DUTY4) {
    oParts.traceTag = X.tag(DUTY4.g, '← 绿色虚线：485 线在线槽里的走向', TRACE_AT, 'tag tag-dim tag-lib');
    oParts.traceTag.center.set(0, 0.5);
    item(() => (has('o485') && stepIs('o485')) || (has('pbw') && stepIs('pbw')), B6, oParts.traceTag);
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
    item(() => hasDoor() && camIn('p3door3'), B6, (oParts.doorTag = X.tag(DUTY4.pivot, '线穿过门软管到门背面，照接线图接到触点块：<br><b class="lib-blue">蓝线</b> → 各自的「工频 / 变频」旋钮、启动按钮<br><b class="lib-red">红线</b> → 这台泵的「本地 / 飞奕」旋钮', [0.37, L.ductLow - 0.047, -0.02], `${TG} tag-note`))); // 那一排线的上方、两组按钮中间
  }
  // 温度传感器的 485 线：总管 → 顶板 → 4# 柜顶（北半边 x 0.2 进线，让开柜顶天线和方式二的 485 线）→ 上线槽 → FQ31 顶上
  const OIN = { CS: 0.2, EV: 0.212 };
  const oTop = (k) => (DUTY4 ? V(DUTY4, [OIN[k], CH + 0.02, -CD / 2 + 0.1]) : [AX0 + 0.16, 2.22, 1.09 - OIN[k]]);
  const oOut = (k) => {
    const e = HDR[k].exit, t = oTop(k);
    return [[e[0], e[1], e[2]], [e[0], 3.55, e[2]], [e[0], 3.55, t[2]], [t[0], 3.55, t[2]], t];
  };
  const oIn = (k) => [[OIN[k], CH, -CD / 2 + 0.1], [OIN[k], L.ductUp + 0.006, -CD / 2 + 0.1], [OIN[k], L.ductUp + 0.006, ZP + 0.035], [OX.fq31 + (k === 'CS' ? 0.008 : 0.013), L.ductUp + 0.006, ZP + 0.035], [OX.fq31 + (k === 'CS' ? 0.008 : 0.013), OX.rail + 0.07, ZP + 0.035]];
  const senKeys = ['CS', 'EV'].filter((k) => HDR[k]);
  // 顶板那一段（总管 → 4# 柜上方）和落进柜顶那一段分开画：镜头在 4# 柜这边（从东往西看）时，顶板那段正好朝镜头伸过来、斜着劈开画面，这时只收起它（tick 里）
  const oRuns = [];
  if (DUTY4) for (const k of senKeys) {
    const pts = oOut(k), run = pipe(world, pts.slice(0, 4), WR, GREEN);
    oRuns.push(run);
    item('otw', B6, run, pipe(world, pts.slice(3), WR, GREEN), thin(DUTY4.g, oIn(k), GREEN, 0.0018));
  }
  // 4G 天线：4# 柜顶（北半边，让开温度传感器进线和柜顶风扇）
  const OANT = DUTY4 ? new V3(...V(DUTY4, [0.12, CH + 0.21, -0.1])) : new V3();
  if (DUTY4) item('oant', B6, cyl(DUTY4.g, 0.008, 0.2, [0.12, CH + 0.1, -0.1], MAT.dark, { segments: 8 }));
  // 牌子：③ 第 1 站、配套原则、⑤ 指令
  const RULE = (where) => `<b>FQ24 × 1</b> · 每 2 台水泵一个（管冷冻泵 1#、2#）<br><b>FQ31 × 1</b> · 每个水系统一个<br>${where === '柜子' ? '<b>75W开关电源 × 1</b> · 每个装飞奕产品的柜子一个（空气开关用柜里原有的）' : '<b>空气开关 + 75W开关电源</b> · 每个飞奕箱各一个'}`;
  if (DUTY4) {
    item(() => LIB.stage === 3 && OLD() && camIn('p3oIn'), B6, (oParts.noteTag = X.tag(DUTY4.g, '装进客户原有的 <b>4# 柜</b> · 不另加箱子', [OX.fq24, L.rail + 0.2, L.vfdFront], `${TG} tag-note`)));
    item(() => has('pRuleO') && camIn('p3oIn'), B6, (oParts.ruleTag = X.tag(DUTY4.g, RULE('柜子'), [0, L.vfdBot - 0.08, L.vfdFront + 0.05], `${TG} tag-rule`))); // 柜里下排线槽下面；只在镜头框住 4# 柜下半截时出
    item(() => fxNow() && OLD() && tourI() === 2 && LIB.fxT > TL.s[1] + 0.8 && LIB.fxT < TL.s[2] + 0.3, B6, (oParts.cmdTag = X.tag(DUTY4.g, '<b>FQ31 → FQ24 → 变频器</b><br>降到 40 Hz', [OX.fq24, L.rail + 0.2, L.vfdFront], `${TG} tag-cmd`)));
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
    world.add(g);
    item('nSpot', B6, g);
    item(() => has('nSpot') && camIn('p3spot'), B6, X.tag(world, '<b>预留</b> · 水泵控制箱挂这里（墙上有位置、旁边 4# 柜有电源）', [AX0 + 0.1, H1 + 0.2, PB.z], `${TG} tag-note`)); // 只在这一站出（别的站会露在画面边上）
  }
  // ③ 配套原则牌、第 1 站说明牌
  item(() => has('pRuleBox') && !camIn('p3nCab', 'p3door3'), B6, X.tag(pbox.g, RULE('箱子'), [0.55, 0.3, 0.12], `${TG} tag-rule`)); // 看箱外控制线、门背面那两站不出（会盖在 4# 柜的铭牌上）
  item(() => LIB.stage === 3 && !OLD() && onBox(), B6, X.tag(pbox.g, '新加<b>飞奕箱</b> · 产品单独装、单独接线 · 门上贴飞奕标', [0.22, 0.66, 0.12], `${TG} tag-note`)); // 放在箱子右上方（左边会被方案库面板挡住，下面是 220V 牌）
  item(() => fxNow() && !OLD() && tourI() === 2 && LIB.fxT > TL.s[1] + 0.8 && LIB.fxT < TL.s[2] + 0.3, B6, X.tag(pbox.g, '<b>FQ31 → FQ24 → 变频器</b><br>降到 40 Hz', [0, 0.62, 0.14], `${TG} tag-cmd`));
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
      return g;
    };
    nParts.fq24 = din('FQ24', NB.fq24, 0.102, 'FQ24 · 冷冻泵 1#、2#', [0, 0.14, 0.1]);
    nParts.fq31 = din('FQ31', NB.fq31, 0.14, 'FQ31 · 温度采集 + 4G', [0.04, -0.035, 0.12]);
    const brk = new THREE.Group();
    brk.position.set(NB.brk, NB.R - BRK_H / 2, 0);
    brk.add(X.product('4G开关', 1));
    pbox.inside.add(brk);
    item('pb', B6, brk, (nParts.brkTag = X.tag(pbox.inside, '空气开关 · 220V 进线', [NB.brk - 0.02, 0.45, 0.1], 'tag tag-dim tag-lib')));
    const ps = typeof ctx.psu === 'function' ? ctx.psu(pbox.inside, [NB.psu, NB.R, 0], { watt: 75, scale: 1, key: 'pb', schemes: B6, to: [], io: 'real' }) : null; // 照模型的端子：220V 底下进、24V 顶上出
    if (ps?.tag) ps.tag.position.set(0, -ps.h / 2 - 0.03, 0.08), (nParts.psuTag = ps.tag);
    // 下导轨的接线端子 X2（fq24-ctl.js）：8 位，正对着 FQ24 的 4 个插板，一个插板占 2 位（红、蓝），端子中间贴一条插板名
    const TB = x2Terminals(pbox.inside, [NB.fq24, NB.R2]);
    item('pb', B6, TB, (nParts.x2Tag = X.tag(pbox.inside, '接线端子 X2（8 位）· 接柜门按钮', [NB.fq24 - 0.2, NB.R2, 0.06], 'tag tag-dim tag-lib')));
    const PH = ps?.h ?? 0.129, PT = NB.R + PH / 2, PB0 = NB.R - PH / 2, PW = 0.032;
    const BT = NB.R + BRK_H / 2 - 0.002, BB = NB.R - BRK_H / 2 + 0.003, FT = NB.R - 0.051 + 0.104;
    const PN = NB.psu - PW * 0.15, PLx = NB.psu + PW * 0.25, PVm = NB.psu - PW * 0.25, PVp = NB.psu + PW * 0.25;
    const F31 = { p: NB.fq31 - 0.012, m: NB.fq31 - 0.006, hbs: NB.fq31 + 0.002 };
    const GX = NB.brk - 0.033; // 220V 进箱的格兰头（空开左边）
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
      BI([[GX + 0.003, 0.012, 0.05], [GX + 0.003, BT + 0.02, 0.05], [NB.brk - 0.009, BT + 0.02, 0.05], [NB.brk - 0.009, BT, 0.05]], N_C),
      BI([[GX - 0.003, 0.012, 0.056], [GX - 0.003, BT + 0.026, 0.056], [NB.brk + 0.009, BT + 0.026, 0.056], [NB.brk + 0.009, BT, 0.056]], L_C),
      BI([[NB.brk - 0.009, BB, 0.05], [NB.brk - 0.009, PB0 - 0.05, 0.05], [PN, PB0 - 0.05, 0.07], [PN, PB0 - 0.035, 0.07]], N_C),
      BI([[NB.brk + 0.009, BB, 0.056], [NB.brk + 0.009, PB0 - 0.044, 0.056], [PLx, PB0 - 0.044, 0.07], [PLx, PB0 - 0.035, 0.07]], L_C),
      // 24V：电源顶上 +V、−V → FQ24 顶上 DC24V、FQ31 顶上
      BI([[PVp, PT, 0.07], [PVp, FT + 0.025, 0.07], [NB.fq24 - 0.029, FT + 0.025, 0.07], [NB.fq24 - 0.029, FT + 0.025, 0.02], [NB.fq24 - 0.029, FT, 0.02]], P_C),
      BI([[PVm, PT, 0.074], [PVm, FT + 0.031, 0.074], [NB.fq24 - 0.023, FT + 0.031, 0.074], [NB.fq24 - 0.023, FT + 0.031, 0.02], [NB.fq24 - 0.023, FT, 0.02]], M_C),
      BI([[PVp, PT, 0.066], [PVp, FT + 0.039, 0.066], [F31.p, FT + 0.039, 0.066], [F31.p, NB.R + 0.07, 0.03]], P_C),
      BI([[PVm, PT, 0.062], [PVm, FT + 0.045, 0.062], [F31.m, FT + 0.045, 0.062], [F31.m, NB.R + 0.07, 0.03]], M_C),
    );
    item(() => has('ppw') && ((LIB.stage === 3 && onBox()) || stepIs('ppw')), B6, X.tag(pbox.g, '220V：取自旁边的 4# 柜 → 空气开关 → 75W开关电源底下（N L）· 顶上出 24V', [0.2, -0.1, 0.12], `${TG} tag-note`));
    // 485（绿）：FQ24「下行」→ 箱顶出线（箱外到 4# 柜那段在 lib-a.js 的 pbw）；FQ24「上行 HBS」→ FQ31（示意）
    item('pbw', B6, BI([[NB.fq24 - 0.004, FT, 0.03], [NB.fq24 - 0.004, 0.405, 0.03], [0.12, 0.405, 0.03], [0.12, 0.405, 0.12], [0.12, 0.46, 0.12]], GREEN, 0.0018),
      BI([[NB.fq24 - 0.017, FT, 0.025], [NB.fq24 - 0.017, FT + 0.012, 0.025], [NB.fq31 + 0.002, FT + 0.012, 0.025], [NB.fq31 + 0.002, NB.R + 0.07, 0.025]], GREEN, 0.0016));
    // 控制线（fq24-ctl.js）。nctlBox 箱里：4 个插板各出一红一蓝，直着往下接 X2 上口；X2 下口 8 芯收拢成一根深灰护套的控制线，从箱底格兰头出箱
    item('nctlBox', B6, ...plugDrops(ctx, pbox.inside, [NB.fq24, NB.R - 0.051 + 0.008, 0.036], NB.R2 + X2_TOP), ...x2Tail(ctx, pbox.inside, [NB.fq24, NB.R2], 0.012, 0.03));
    item(() => has('nctlBox') && stepIs('nctlBox'), B6, (nParts.boxCtlTag = X.tag(pbox.inside, 'X2 从左到右：1、2 位 旋钮插板 1# 泵 · 3、4 位 旋钮插板 2# 泵<br>5、6 位 启停插板 1# 泵 · 7、8 位 启停插板 2# 泵<br>每个插板一<b class="lib-red">红</b>一<b class="lib-blue">蓝</b>，直着接到 X2；下口并成一根 8 芯控制线出箱', [NB.fq24 + 0.235, 0.15, 0.06], `${TG} tag-note`)));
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
    item(() => has('nctl') && (stepIs('nctl') || (LIB.stage === 3 && !OLD() && camIn('p3nCab'))), B6, X.tag(world, '上面灰色这根：<b>8 芯控制线</b>，飞奕箱 X2 → 顺墙（管卡固定）→ 4# 柜南侧板进柜<br>下面黑色那根：220V 电源线，从 4# 柜引到飞奕箱', [XW + 0.05, YC - 0.17, (W0.z + SOUTH) / 2 + 0.05], `${TG} tag-note`));
  }

  // 温度传感器线进箱（箱顶 x ±0.05 进来，lib-a.js 的箱外线到箱顶为止）→ FQ31 顶上
  const MINE = new Set([item('tCSw', B6, BI([[0.05, 0.46, 0.02], [0.05, 0.44, 0.02], [NB.fq31 + 0.008, 0.44, 0.02], [NB.fq31 + 0.008, NB.R + 0.07, 0.02]], GREEN, 0.0018)), item('tEVw', B6, BI([[-0.05, 0.46, 0.02], [-0.05, 0.447, 0.02], [NB.fq31 + 0.013, 0.447, 0.02], [NB.fq31 + 0.013, NB.R + 0.07, 0.02]], GREEN, 0.0018))]);
  // 4# 柜自带的「变频器 × 2 · 冷冻泵 / 冷却泵」牌（p1-cabinets.js markProducts）和本条的「冷冻泵变频器 50 Hz」叠在一起：本条里收起它
  const vfdLabels = () => (X.pieces['变频器'] ?? []).filter((g) => g.userData.cabinet === DUTY4).map((g) => g.userData.label).filter(Boolean);
  let vfdHid = false;

  // ---------- 两种装法共用的牌子 ----------
  const cloudIcon = sprite(drawCloud, 1.2, 0.72); // ⑤ 云平台（本条自己画：这一块把 lib-a 的云收起来，云只在「…和云平台」那一站出现）
  cloudIcon.position.copy(CVN);
  SIG.add(cloudIcon);
  item(() => fxNow() && tourI() === 1, B6, cloudIcon);
  const cloudSay = X.tag(SIG, '<b>云平台：</b>温差偏小，水量过大<br>→ 把冷冻泵降到 40 Hz', [CLOUD[0], CLOUD[1] + 0.65, CLOUD[2]], `${TG} tag-cmd`); // tick 里按装法挪到那种装法的云上
  item(() => fxNow() && tourI() === 1 && LIB.fxT > TL.say, B6, cloudSay);
  if (DUTY4) item(() => has('knobOn') && LIB.stage === 4, B6, X.tag(DUTY4.g, '<b>两个「本地 / 飞奕」旋钮 → 飞奕</b><br>FQ24 先存好两台变频器原有参数再接管', [0, 0.84, CD / 2 + 0.12], `${TG} tag-note`));
  item(() => has('tCSw') && stepIs('tCSw'), B6, X.tag(world, '温度传感器的 <b>485 线</b> → 控制箱 FQ31', [-12, 4.05, PB.z], TG));
  item(() => has('otw') && stepIs('otw'), B6, X.tag(world, '温度传感器的 <b>485 线</b> → 4# 柜 FQ31', [-12, 4.05, oTop('CS')[2]], TG));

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
  item(() => has('tCSw') && stepIs('tCSw'), B6, ...senKeys.map((k) => glow(senPts(k))));
  if (DUTY4) item(() => has('otw') && stepIs('otw'), B6, ...senKeys.map((k) => glow(oOut(k))));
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
  const upN = mkUp(ANT, CVN, 0.8), upO = mkUp(OANT, CVO, 0.5);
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
  item(() => has('tCSw') && hideRun && LIB.stage !== 5 && !stepIs('pant'), B6, X.tag(world, '温度传感器的 485 线（来自供 / 回水总管）', [AX0 + 0.06, 2.62, PB.z], `${TG} tag-note`)); // 上云那一步、⑤ 云平台那一站不出：会压在云图标上

  // ---------- 镜头（自动取景） ----------
  VIEW.p3pumps = () => ({ box: union(bx(-8.8, 0, PZ - 1.1, -3.9, 3.7, PZ + 1.0), ptBox(sp('CS'), 0.5)), dir: [0.45, 0.5, 1] });
  VIEW.p3duty = () => ({ box: cabBox(DUTY4, 0.1), dir: [1, 0.25, -0.3] });
  VIEW.p3vfd = () => ({ box: union(ptBox(V(DUTY4, [VX[0], (L.vfdTop + L.vfdBot) / 2, 0]), 0.27), ptBox(V(DUTY4, [VX[1], (L.vfdTop + L.vfdBot) / 2, 0]), 0.27), ptBox(V(DUTY4, [0, L.vfdBot - 0.045, L.vfdFront]), 0.12), ptBox(V(DUTY4, [0, L.vfdTop + 0.045, L.vfdFront]), 0.1)), dir: [1, 0.15, -0.25] }); // ② 两台变频器近景，看得清 485 口
  VIEW.p3vfdO = () => ({ box: union(VIEW.p3vfd().box, ptBox(V(DUTY4, [(L.spot[0] + L.spot[1]) / 2, L.rail, ZP]), 0.14)), dir: [1, 0.15, 0.06] }); // 方式一 ②：485 口 + 导轨上的空位
  VIEW.p3spot = () => ({ box: union(bx(AX0, 1.3, PB.z - 0.4, AX0 + 0.25, 2.25, PB.z + 0.4), ptBox([AX0 + 0.1, 2.11, PB.z], 0.25)), dir: [1, 0.2, -0.2], pad: 1.3 }); // 方式二 ②：4# 柜南边西墙上的预留位
  VIEW.p3box = () => ({ box: union(cabBox(pbox, 0.25), ptBox(V(pbox, [0.55, 0.3, 0.12]), 0.2)), dir: [1, 0.2, -0.25], pad: 1.04 }); // 连旁边的配套原则牌一起框；镜头别超过 4.5 m，柜里产品的名字牌才显示
  VIEW.p3oIn = () => ({ box: union(ptBox(V(DUTY4, [OX.fq24 - 0.03, L.rail, ZP]), 0.13), ptBox(V(DUTY4, [OX.fq24, L.rail + 0.2, L.vfdFront]), 0.06), ptBox(V(DUTY4, [0, L.vfdBot - 0.08, L.vfdFront + 0.05]), 0.08)), dir: [1, 0.2, 0.1], pad: 1.05 }); // 方式一：导轨上那四件 + 说明牌、配套原则牌
  VIEW.p3oIn4 = () => ({ box: union(ptBox(V(DUTY4, [OX.fq24 - 0.03, L.rail, ZP]), 0.12), ptBox(V(DUTY4, [OX.fq24, L.rail + 0.17, ZP + 0.1]), 0.04)), dir: [1, 0.2, 0.1], pad: 1.05 }); // 方式一 ④ 第 1 步：只框导轨上那四件
  VIEW.p3oPow = () => ({ box: union(ptBox(V(DUTY4, [OX.psu, L.rail, ZP]), 0.11), ptBox(V(DUTY4, [OX.x0, L.rail, ZP]), 0.04), ptBox(V(DUTY4, [OX.x0 - 0.05, L.rail - 0.17, ZP + 0.1]), 0.06)), dir: [1, 0.15, 0.12], pad: 1.05 }); // 方式一 接电：X0 → 空开 → 电源 → FQ24、FQ31（连那块说明牌）
  // 方式一 插板出线：正对着 FQ24 下面 4 个插板、8 根线、下线槽盖上的插板名，连下面那块说明牌
  VIEW.p3oCtl = () => ({ box: bxc(DUTY4, [OX.fq24 - 0.07, L.ductLow - 0.02, ZP], [OX.fq24 + 0.07, L.rail - 0.012, ZP + 0.07]), dir: [1, 0.1, 0.04], pad: 1.0 });
  // 过门 + 门背面：柜门开着（约 112°），门里面朝北偏东；从门里面那一侧看，沿侧板的软管、过门那一段余量、门背面一排线和两组按钮一屏
  VIEW.p3door3 = () => {
    const o = V(DUTY4, [0, 0, 0]), n = V(DUTY4, [-Math.sin(-1.95), 0, -Math.cos(-1.95)]);
    return { box: union(...[[0, 0.455], [0, 0.845], [0.64, 0.455], [0.64, 0.845]].map(([u, y]) => ptBox(V(DUTY4, doorPt(u, y)), 0.01))), dir: [n[0] - o[0], 0.2, n[2] - o[2]], pad: 1.0 }; // 从门轴（过门软管）框到 2# 泵那组按钮，上面留出说明牌的位置；首页嵌着时框更大、镜头更近，也要框得住
  };
  VIEW.p3oVfd = () => ({ box: union(ptBox(V(DUTY4, [OX.fq24, L.rail, ZP]), 0.08), ptBox(V(DUTY4, [VX[0], PY485, PZ485]), 0.1), ptBox(V(DUTY4, [VX[1], PY485, PZ485]), 0.1), ptBox(V(DUTY4, [L.sideX, (L.ductUp + PY485) / 2, ZW]), 0.06)), dir: [1, 0.15, 0.08] }); // 方式一：FQ24 → 两台变频器的 485 线（右上角那块「绿色虚线」说明牌不算进取景：算进去镜头就退到 4.5 m 以外，FQ24、FQ31 的名字牌不出了）
  VIEW.p3hdr = () => ({ box: union(ptBox(sp('CS'), 0.7), ptBox(sp('EV'), 0.7), ptBox(ruleAt(), 0.35)), dir: [0.45, 0.55, 1], pad: 1.25 });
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
  VIEW.p3oLink = () => ({ box: union(ptBox(V(DUTY4, [OX.fq24, L.rail, ZP]), 0.08), ptBox(V(DUTY4, [VX[0], PY485 + 0.1, PZ485]), 0.14), ptBox(V(DUTY4, [VX[1], PY485 + 0.1, PZ485]), 0.14), ptBox(V(DUTY4, [0, L.vfdTop + 0.045, L.vfdFront]), 0.08)), dir: [1, 0.15, 0.08] }); // 方式一 ⑤：同一个柜里 FQ24 → 变频器（连变频器上的读数牌）
  VIEW.p3wires = () => ({ box: union(cabBox(pbox, 0.2), ptBox(sp('CS'), 0.4), ptBox(sp('EV'), 0.4), bx(-20.2, 1.4, -1.1, -4.6, 4.2, 3.4)), dir: [0.12, 0.32, 1] }); // 从南边略高处看：顶板上那段线横着穿过画面
  VIEW.p3oWires = () => ({ box: union(cabBox(DUTY4, 0.2), ptBox(sp('CS'), 0.4), ptBox(sp('EV'), 0.4), bx(-20.2, 1.4, -0.4, -4.6, 4.2, 3.4)), dir: [0.12, 0.32, 1] });
  VIEW.p3fx = () => ({ box: union(cabBox(pbox, 0.15), ptBox([CLOUD[0], CLOUD[1] + 0.5, CLOUD[2]], 0.7)), dir: [1, 0.3, -0.3] });
  VIEW.p3oFx = () => ({ box: union(ptBox(V(DUTY4, [OX.fq24 - 0.03, L.rail, ZP]), 0.13), ptBox(OANT.toArray(), 0.15), ptBox([OCLOUD[0], OCLOUD[1] + 0.35, OCLOUD[2]], 0.55)), dir: [1, 0.25, 0.05] }); // 方式一：4# 柜里那四件、柜顶天线 + 云平台
  VIEW.p3row = row.view;

  const stage5 = (doors, cams, labels) => ({ doors, tour: [{ label: labels[0], cam: cams[0], hold: TL.s[0] }, { label: labels[1], cam: cams[1], hold: TL.s[1] - TL.s[0] }, { label: labels[2], cam: cams[2], hold: TL.s[2] - TL.s[1] }, { label: labels[3], cam: cams[3] }] });
  const doorStop = { label: '4# 柜门 · 每台变频器一组按钮', cam: 'p3door2', hold: 3.2 };
  const hdrStop = { label: '总管上的安装位', cam: 'p3hdr' };
  const sensorSteps = [
    { text: '冷冻水供水、回水总管各装一支温度传感器（进回水温度 + 变送器，一个水系统一套）', show: ['tCS', 'tEV'], cam: 'p3hdr', doors: [] },
  ];
  const knobStep = (cab) => ({ text: `${cab}两个「本地 / 飞奕」旋钮打到「飞奕」：FQ24 先存好两台变频器原有的参数，再接管调频（打回「本地」就是原来的柜门按钮控制）`, show: ['knobOn'], cam: 'p3door', doors: [] });
  plan = {
    v2: true,
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: '水泵',
    fxFlow: 1, // 看效果时水流跟着变慢：tick 里按降频进度改这个数
    cloudAt: CLOUD,
    roles: {
      FQ24: '顶上「下行」485 口手拉手接冷冻泵 1#、2# 两台变频器，按温差调水泵频率；下面 4 个插板接柜门上的「工频 / 变频」旋钮和启停按钮，「本地 / 飞奕」旋钮切谁说了算；每 2 台水泵一个（自己没有 4G）。方式一装进客户原有的 4# 柜，方式二装进新加的飞奕箱',
      '温度传感器': '装在冷冻水供水、回水总管上，测温差判断水量够不够（进回水温度 + 变送器）；485 接 FQ31',
      FQ31: '收两支温度传感器的 485 信号，经 4G 上云，再把云平台的指令转给 FQ24；每个水系统一个',
    },
    gap: 'FQ31 和 FQ24 怎么连手册没写，画面里 FQ24「上行 HBS」到 FQ31 是一根示意线（待核）。',
    stages: {
      1: { say: '冷冻泵配了变频器，却一直 50 Hz 满转；供回水温差只有约 2.5 ℃，水量过大。', keys: ['pHz', 'pDt', 'vfdHz'], doors: ['duty4'], cam: 'p3pumps', quiet: true, tour: [{ label: '冷冻泵和总管', cam: 'p3pumps', hold: 3.6 }, { label: '4# 柜里的变频器', cam: 'p3duty' }] },
      2: { keys: ['vfdHz', 'vfd485', 'slots'], doors: [], cam: 'p3door2', quiet: true },
      3: { keys: [], cam: 'p3box', quiet: true },
      4: { say: '一步一步装。', quiet: true, cloudScale: 1.8 },
      5: { say: '温度传感器测到温差偏小 → 云平台下发 → FQ24 把冷冻泵降频。', keys: ['pHz', 'pDt', 'vfdHz', 'pPow'], hide: ['cloud'], cam: 'p3pumps', fx: true, quiet: true },
      6: { keys: [], doors: [], cam: 'p3row', row: true, quiet: true, hideUplink: true, cloudAt: row.cloud, cloudScale: 1.4 },
    },
    ways: [
      {
        key: 'old',
        name: '原有柜子里加装',
        stages: {
          2: { say: '4# 柜是客户原有的柜子：柜门上每台变频器一组按钮（本地 / 飞奕、工频 / 变频旋钮，启停按钮）；柜里下面两台变频器管冷冻泵 1#、2#，自带 485 口；上面一根导轨左边是原有的空气开关（QF1、QF2）和 X0 控制电源端子，中间留着空位；总管上有位置装温度传感器。', keys: ['vfdHz', 'vfd485', 'slots', 'oSpot'], tour: [doorStop, { label: '4# 柜 · 485 口和柜里的空位', cam: 'p3vfdO', hold: 3.6 }, hdrStop] },
          3: { say: '75W开关电源、FQ24、FQ31 紧挨着装进客户原有的 4# 柜（不另加箱子，空气开关用柜里原有的），柜门按钮的线接到 FQ24；总管上再加两支温度传感器。', keys: ['o24', 'opw', 'o485', 'octl', 'octlDoor', 'tCS', 'tEV', 'otw', 'oant', 'pRuleO', 'pRuleSen'], doors: ['duty4'], cam: 'p3oIn', tour: [{ label: '4# 柜 · 装在原有柜子里', cam: 'p3oIn', hold: 3.4 }, { label: 'FQ24 插板出线', cam: 'p3oCtl', hold: 3.4 }, { label: '过门 · 接柜门按钮', cam: 'p3door3', hold: 3.8 }, { label: '总管上的温度传感器', cam: 'p3hdr' }] },
          4: { cloudAt: OCLOUD },
          5: stage5(['duty4'], ['p3pumps', 'p3oFx', 'p3oLink', 'p3pumps'], ['总管测温差', '4# 柜和云平台', '变频器降频', '水泵转慢']),
          6: { say: '点 − / + 改水泵台数、水系统个数：每 2 台泵一个原有变频柜，75W开关电源、FQ24、FQ31 装进柜里（不另加箱子，空气开关用柜里原有的），温度传感器跟着加减，清单跟着变。', hide: ['o24', 'opw', 'o485', 'octl', 'octlDoor', 'tCS', 'tEV', 'otw', 'oant', 'cloud', 'knobOn'] },
        },
        steps: [
          { text: '打开客户原有的 4# 柜（变频器柜），上面导轨原有空气开关、X0 端子右边的空位，从左到右紧挨着卡上：75W开关电源、FQ24 × 1（每 2 台泵一个，管冷冻泵 1#、2#）、FQ31，不另加箱子', show: ['o24'], cam: 'p3oIn4', doors: ['duty4'] },
          { text: '接电：从柜里原有的 X0 控制电源端子（原有空气开关后面）引 220V，接 75W开关电源底下（N L），不另加空气开关；电源出 24V（红 +、黑 −）接 FQ24 顶上的 DC24V 和 FQ31', show: ['opw'], cam: 'p3oPow', doors: ['duty4'] },
          { text: '接 485：FQ24 顶上的「下行」485 口进上线槽，沿右边竖线槽下来，手拉手接冷冻泵 1#、2# 两台变频器的 485 口；FQ24「上行」接 FQ31', show: ['o485'], cam: 'p3oVfd', doors: ['duty4'], hand: true },
          { text: '接柜门按钮（柜里）：FQ24 下面 4 个插板（旋钮插板 × 2、启停插板 × 2）各出一红一蓝两根线，直着往下进下面的线槽，在线槽里走到左边竖线槽', show: ['octl'], cam: 'p3oCtl', doors: ['duty4'] },
          { text: '接柜门按钮（过门、门背面）：线从竖线槽出来穿进过门软管（留一段余量，开关门不扯线），到门背面照接线图接：蓝线各接自己的「工频 / 变频」旋钮、启动按钮，红线都接这台泵的「本地 / 飞奕」旋钮', show: ['octlDoor'], cam: 'p3door3', doors: ['duty4'] },
          ...sensorSteps,
          { text: '两支温度传感器的 485 线沿顶板拉到 4# 柜，从柜顶进线，沿柜里右边下来接 FQ31', show: ['otw'], cam: 'p3oWires', doors: ['duty4'] },
          { text: '4G 天线装在 4# 柜顶，通电上云：FQ31 经 4G 连到飞奕云平台，飞奕小程序上也能看、能控', show: ['oant', 'cloud'], cam: 'p3oFx', doors: ['duty4'] },
          knobStep('关上 4# 柜门，'),
        ],
        fx: { text: '温差只有 2.5 ℃ → 4# 柜里的 FQ31 把读数送上云平台 → 云平台判断水量过大，下发 → 同一个柜里的 FQ24 经 485 把冷冻泵 1#、2# 的变频器从 50 Hz 降到 40 Hz → 两台泵转慢，温差回到约 4.5 ℃（数字是示意）', dur: TL.dur },
      },
      {
        key: 'new',
        name: '新加飞奕箱',
        stages: {
          2: { say: '4# 柜是客户原有的柜子：柜门上每台变频器一组按钮（本地 / 飞奕、工频 / 变频旋钮，启停按钮）；柜里两台变频器管冷冻泵 1#、2#，自带 485 口；4# 柜南边的西墙上留着挂飞奕箱的位置，总管上有位置装温度传感器。', keys: ['vfdHz', 'vfd485', 'slots', 'nSpot'], tour: [doorStop, { label: '4# 柜 · 变频器的 485 口', cam: 'p3vfd', hold: 3.4 }, { label: '4# 柜南边 · 飞奕箱预留位', cam: 'p3spot', hold: 3.2 }, hdrStop] },
          3: { say: '新加一个飞奕箱，单独接线：空气开关、75W开关电源、FQ24、FQ31 紧挨着装在里面；FQ24 的 485 线、柜门按钮的 8 芯控制线拉到 4# 柜；总管上再加两支温度传感器。', keys: ['pb', 'ppw', 'pbw', 'nctlBox', 'nctl', 'nctlDoor', 'tCS', 'tEV', 'tCSw', 'tEVw', 'pant', 'pRuleBox', 'pRuleSen'], doors: ['pbox'], cam: 'p3box', tour: [{ label: '新加的飞奕箱', cam: 'p3box', hold: 3.4 }, { label: '控制线 · 飞奕箱 → 4# 柜', cam: 'p3nCab', hold: 3.4 }, { label: '过门 · 接柜门按钮', cam: 'p3door3', hold: 3.8 }, { label: '总管上的温度传感器', cam: 'p3hdr' }] },
          5: stage5(['pbox', 'duty4'], ['p3pumps', 'p3fx', 'p3link', 'p3pumps'], ['总管测温差', '飞奕箱和云平台', '变频器降频', '水泵转慢']),
          6: { say: '点 − / + 改水泵台数、水系统个数，画面里的水泵、飞奕箱（空气开关、75W开关电源、FQ24、FQ31）、温度传感器跟着加减，清单跟着变。', hide: ['pb', 'pbBox', 'ppw', 'pbw', 'nctlBox', 'nctl', 'nctlDoor', 'tCS', 'tEV', 'tCSw', 'tEVw', 'pant', 'cloud', 'knobOn'] },
        },
        steps: [
          { text: '配电室西墙、4# 柜南边的预留位挂一个新的飞奕箱（门上贴飞奕标），先挂空箱子', show: ['pbBox'], cam: 'p3box', doors: ['pbox'] },
          { text: '箱里上面导轨从左到右紧挨着卡上：空气开关、75W开关电源、FQ24 × 1（每 2 台泵一个）、FQ31；下面导轨装一排接线端子 X2', show: ['pb'], cam: 'p3boxIn', doors: ['pbox'] },
          { text: '接电：220V 从旁边 4# 柜引过来，从箱底进空气开关，空开出来接 75W开关电源；电源出 24V（红 +、黑 −）接 FQ24 顶上的 DC24V 和 FQ31', show: ['ppw'], cam: 'p3boxIn', doors: ['pbox'] },
          { text: '接 485：FQ24 顶上的「下行」485 口从箱顶拉到 4# 柜，从柜顶进线，沿右边竖线槽下来，手拉手接冷冻泵 1#、2# 两台变频器的 485 口；FQ24「上行」接 FQ31', show: ['pbw'], cam: 'p3link', doors: ['pbox', 'duty4'], hand: true },
          { text: '接柜门按钮（箱里）：FQ24 下面 4 个插板（旋钮插板 × 2、启停插板 × 2）各出一红一蓝两根线，直着接到下面的接线端子 X2（8 位）；X2 下口并成一根 8 芯控制线，从箱底出箱', show: ['nctlBox'], cam: 'p3nBoxCtl', doors: ['pbox'] },
          { text: '拉控制线（飞奕箱 → 4# 柜）：8 芯控制线从箱底出来贴到墙上，顺墙往北用管卡固定，从 4# 柜南侧板的格兰头进柜，进左边竖线槽', show: ['nctl'], cam: 'p3nCab', doors: [] },
          { text: '接柜门按钮（过门、门背面）：线从竖线槽出来穿进过门软管（留一段余量，开关门不扯线），到门背面照接线图接：蓝线各接自己的「工频 / 变频」旋钮、启动按钮，红线都接这台泵的「本地 / 飞奕」旋钮', show: ['nctlDoor'], cam: 'p3door3', doors: ['duty4'] },
          ...sensorSteps,
          { text: '两支温度传感器的 485 线沿顶板拉回飞奕箱，接 FQ31', show: ['tCSw', 'tEVw'], cam: 'p3wires', doors: ['pbox'] },
          { text: '箱顶装 4G 天线，通电上云：FQ31 经 4G 连到飞奕云平台，飞奕小程序上也能看、能控', show: ['pant', 'cloud'], cam: 'p3fx', doors: ['pbox'] },
          knobStep('关上 4# 柜门，'),
        ],
        fx: { text: '温差只有 2.5 ℃ → 飞奕箱里的 FQ31 把读数送上云平台 → 云平台判断水量过大，下发 → FQ24 经 485 把冷冻泵 1#、2# 的变频器从 50 Hz 降到 40 Hz → 两台泵转慢，温差回到约 4.5 ℃（数字是示意）', dur: TL.dur },
      },
    ],
    fx: { text: '', dur: TL.dur },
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
        return [['飞奕箱', n, '新加的飞奕箱（FQ24 箱 + 水系统多出来的 FQ31 箱）'], ['空气开关', n, '每个飞奕箱一个'], ['75W开关电源', n, '每个飞奕箱一个（给 FQ24 / FQ31 供电）'], f24, sen, f31, ...soft];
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
  const atDuty = () => (LIB.stage !== 6 && camIn('p3duty', 'p3door2', 'p3box', 'p3boxIn', 'p3link', 'p3fx', 'p3door', 'p3vfdO', 'p3spot', 'p3oIn', 'p3oIn4', 'p3oPow', 'p3oCtl', 'p3nBoxCtl', 'p3nCab', 'p3door3', 'p3oVfd', 'p3oFx', 'p3oLink'));
  const atCabO = () => camIn('p3oIn', 'p3oIn4', 'p3oPow', 'p3oCtl', 'p3door3', 'p3oVfd', 'p3oFx', 'p3oLink', 'p3door'); // 方式一：镜头在 4# 柜前
  let T = 0, lastT = 0, doorOpen = null, lastSeg3 = null;
  function tick(dt, mode) {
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
    if (fx && t < lastT - 0.3) { // 点了「再放一遍」：镜头巡看也回到开头
      try {
        const L = window.__lib;
        if (L) (L.S.tour.auto = true), L.tourGo(0);
      } catch (err) {
        console.warn('方案库 3：重放时巡看没能回到开头', err);
      }
    }
    lastT = t;
    const kV = fx ? ease(clamp01((t - TL.hz0) / 1.0)) : 0; // 变频器 50 → 40 Hz
    const kP = fx ? ease(clamp01((t - TL.pump0) / 1.1)) : 0; // 水泵转慢、功率降
    const kD = fx ? ease(clamp01((t - TL.dt0) / 1.6)) : 0; // 温差回升
    const hzV = Math.round(50 - 10 * kV), hzP = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD;
    plan.fxFlow = 1 - 0.2 * kP;
    if (on) {
      setTag(pumpTag, pumpText(hzP, has('pPow') ? (kP > 0.5 ? '27 kW ↓ 约 10%' : '30 kW') : ''), hzP >= 49);
      setTag(dtTag, dtText(dT), dT < 3);
      setTag(vfdTag, vfdText(hzV), hzV >= 50);
    }
    // 柜子的「点击开门」牌：镜头在冷冻泵、总管或 ⑥ 时收起；水泵控制箱没挂上（方式一、方式二挂箱以前）也收起（用 pieceVis，不动 hidden，免得和虚化互相踩）
    const away = on && (onPumps() || onHdr() || LIB.stage === 6);
    if (DUTY4?.tag) DUTY4.tag.userData.pieceVis = !(away || (on && (onBox() || camIn('p3spot'))));
    pbox.tag.userData.pieceVis = !away && !(on && (old || !(has('pb') || has('pbBox')) || (LIB.stage === 3 && onBox())));
    // 顶板那两根线（方式二）：镜头贴近就收起（lib-a.js 的共用件在共用部分每帧先开好，这里本条再关掉，只在本条生效）
    runObjs ??= window.__libA?.ITEMS.filter((it) => (it.key === 'tCSw' || it.key === 'tEVw') && it.objs[0]?.geometry?.attributes?.along && !MINE.has(it.objs[0])).flatMap((it) => it.objs) ?? null; // 园区会把它们挪进「楼 A」组，按管子找、排除本条箱内那两根
    // 镜头在柜子这边（从东往西看）时，这两根线正好朝镜头伸过来、斜着劈开画面，也收起
    const atCab = onBox() || camIn('p3nCab', 'p3door3') || stepIs('pant') || (LIB.stage === 5 && (tourI() === 1 || tourI() === 2));
    hideRun = on && has('tCSw') && (nearRun() || atCab);
    if (hideRun) for (const o of runObjs ?? []) o.visible = false;
    if (old && atCabO()) for (const o of oRuns) o.visible = false;
    PORT.opacity = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(T * 5));
    if (oParts.SPOT) oParts.SPOT.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(T * 5));
    const hideMains = on && atDuty();
    if (hideMains || mainsHid) {
      mains ??= findMains();
      for (const m of mains) m.visible = !hideMains;
      mainsHid = hideMains;
    }
    if (on !== vfdHid) (vfdLabels().forEach((l) => (l.userData.hidden = on)), (vfdHid = on));
    // 方式一：4# 柜里的牌子，柜门没开时收起（牌子总在最上层，会透过柜门露出来；产品的名字牌 kit 自己会收）
    if (on && DUTY4 && DUTY4.t < 0.85) for (const k of ['spotTag', 'psuTag', 'brkTag', 'pwTag', 'ctlTag', 'doorTag', 'traceTag', 'noteTag', 'ruleTag', 'cmdTag']) if (oParts[k]) oParts[k].userData.hidden = true;
    // 方式二：飞奕箱里的牌子，箱门没开时也收起
    if (on && pbox.t < 0.85) for (const k of ['psuTag', 'brkTag', 'x2Tag', 'boxCtlTag']) if (nParts[k]) nParts[k].userData.hidden = true;
    // 浅色的小牌（开关电源、空气开关、X2 的名字）只在凑近看的那几步出：整柜、几个柜子一屏的远景里它们正好压在变频器、箱子正面上，看着脏（11-16）
    if (on && oParts.psuTag && !camIn('p3oIn', 'p3oIn4', 'p3oPow', 'p3oCtl')) oParts.psuTag.userData.hidden = true;
    if (on && !camIn('p3box', 'p3boxIn', 'p3nBoxCtl')) for (const k of ['psuTag', 'brkTag', 'x2Tag']) if (nParts[k]) nParts[k].userData.hidden = true;
    // 云平台图标和「云平台：…」牌：挪到这种装法的云上
    { const cv = old ? CVO : CVN;
      if (cloudIcon.position.distanceToSquared(cv) > 1e-6) cloudIcon.position.copy(cv), cloudSay.position.set(cv.x, cv.y + 0.65, cv.z); }
    if (on) {
      const turned = has('knobOn') || LIB.stage >= 5;
      knobU = has('knobOn') && LIB.stage === 4 ? Math.min(1, knobU + dt / 1.2) : turned ? 1 : 0;
      for (const sw of duty4Sw) sw.set?.(knobU);
      ensureVfdLcd();
      for (const l of vfdLcd ?? []) l(fx ? (50 - 10 * kV).toFixed(2) : '50.00');
    }
    RING.opacity = 0.25 + 0.4 * (0.5 + 0.5 * Math.sin(T * 5));
    GLOW.opacity = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(T * 6));
    // 485 光点：⑤ 按时间线单程；④ 接 485 那一步起 FQ24 → 变频器那根线里来回跑；④ 拉温度传感器线那一步温度读数一路跑回装 FQ31 的箱 / 柜
    const hand = on && LIB.handOn;
    const k = (T % 2.4) / 1.2, u = k <= 1 ? k : 2 - k;
    const wired = on && (stepIs('tCSw') || stepIs('otw')), w = (T % 2.6) / 2.2;
    const sen = (f, i) => f(fx && t > TL.dots[0] && t < TL.dots[1] + 0.6 ? (t - TL.dots[0]) / 2.0 - i * 0.15 : wired && w <= 1 ? w - i * 0.15 : null);
    senDots.forEach((ds) => ds.forEach((f, i) => (old ? f(null) : sen(f, i))));
    senDotsO.forEach((ds) => ds.forEach((f, i) => (old ? sen(f, i) : f(null))));
    const v485 = (f, i) => f(fx ? (t > TL.vfd[0] && t < TL.vfd[1] ? (t - TL.vfd[0]) / 1.3 - i * 0.12 : null) : hand && i === 0 ? u : null);
    pbwDots.forEach((f, i) => (old || !on ? f(null) : v485(f, i)));
    o485Dots.forEach((f, i) => (old ? v485(f, i) : f(null)));
    // 上云（蓝）和下发（橙）：④ 接电上云那一步、⑤ 「…和云平台」这一站才画；从这种装法的天线出发
    const s2 = fx && tourI() === 1;
    const upOn = on && ((LIB.stage === 4 && has('cloud') && (stepIs('pant') || stepIs('oant'))) || (s2 && t > TL.s[0] + 0.6)) ? 1 : 0;
    const dnOn = s2 && t > TL.dn[0] && t < TL.dn[1] ? 1 : 0;
    for (const [L, mine] of [[upN, !old], [upO, old]]) {
      L.wv(dt, mine ? upOn : 0, X.camera);
      L.up(dt, mine ? upOn : 0, X.camera);
      L.down(dt, mine ? dnOn : 0, X.camera);
    }
    row.tick(dt, mode);
  }

  // region：总管只留水泵这一段（回水总管从 -8.4 起：11-10 回水温度传感器挪到 x = -8.02 的总管段；x ≥ -9，近处那根通到主机的粗管虚化），并在原有「冷冻出水总管电动阀」（x = -4.4）那里断开，让阀被虚化；供水管 / 回水管只留冷冻水的颜色（和 lib-a.js 的 headers 一样）
  const HDRS = [];
  for (const [zc, xs] of [[Z.CS, [[-8.0, -4.8], [-4.0, -2]]], [Z.EV, [[-8.4, -2]]]]) for (const [x0, x1] of xs) HDRS.push([[x0, 2.7, zc - 0.15], [x1, 3.2, zc + 0.15], [SUP, RET]]);
  return { plan, tick, region: ['pumps', 'duty', ...HDRS] };
}
