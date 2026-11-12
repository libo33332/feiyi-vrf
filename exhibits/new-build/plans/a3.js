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
import { pipe, SUP, RET, M as MAT, cyl } from '../kit/equipment.js';
import { mountPumpRow, rowBoxes, cabLoads, PUMP_MAX, SYS_MAX } from './a3-pumps.js';
import { lcd, labelHider } from './a7-parts.js';
import { Parts } from '../parts.js';

export const META = { mode: 6, name: '水冷机组 · 单控水泵已有变频器', products: ['FQ24', '温度传感器', 'FQ31'] };

export default function planA3(ctx) {
  const { X, THREE, LIB, item, world, pbox, DUTY4, HDR, duty4Sw = [], AX0, Z, CHWP, VIEW, V, cabBox, ptBox, union, link, waves, pulse, sprite, drawCloud, SIG, GREEN, BLUE, ORANGE, tagLib } = ctx;
  const M = META.mode, B6 = [M];
  const V3 = THREE.Vector3, TG = 'tag tag-main tag-lib';
  const WR = ctx.WIRE_R ?? 0.007;
  const bx = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new V3(x0, y0, z0), new V3(x1, y1, z1));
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
  const onBox = () => camIn('p3box'); // 镜头只框水泵控制箱（4# 柜的牌会被切在画面边上）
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

  // ---------- 4# 柜里客户原有的变频器（柜子局部坐标：x 往北、z 往东；两台变频器在 x = ±0.2、y 约 1.29～1.73） ----------
  const vfdTag = DUTY4 ? X.tag(DUTY4.g, '', [0, 1.82, 0.15], TG) : null; // 牌子放在两台变频器模型中间顶上
  const vfdText = (hz) => `冷冻泵 1#、2# 变频器 <b>${hz} Hz</b>${hz >= 50 ? ' 满转' : ' ↓'}`;
  if (vfdTag) (setTag(vfdTag, vfdText(50), true), item(() => has('vfdHz') && !onPumps() && !(LIB.stage === 5 && tourI() !== 2) && !(LIB.stage === 2 && !camIn('p3vfd', 'p3vfdO')), B6, vfdTag)); // ② 只在开门那一站出
  // ② 变频器自带 485 口：下方端子一闪一闪（位置是示意，不按产品模型里的零件找）
  const PORT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.7, toneMapped: false }); // 要写深度：柜里的变频器比它后画，不写深度会被整块盖掉
  if (DUTY4) {
    const ports = [-0.2, 0.2].map((x) => {
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.012), PORT);
      port.position.set(x, 1.315, 0.124); // 变频器底部出线处（按模型外形：底边 1.29 m、正面 z 0.115），贴在正面前面
      port.renderOrder = 20;
      DUTY4.g.add(port);
      return port;
    });
    item(() => has('vfd485') && !(LIB.stage === 2 && tourI() !== 1), B6, ...ports, X.tag(DUTY4.g, '两台变频器各自带 <b>485</b> 口（也支持端子控制）', [0, 1.17, 0.15], `${TG} tag-note`)); // ② 只在开门那一站出
    // 方式二 ④ 第 3 步：485 线从 4# 柜顶（lib-a.js 的 pbw 线到这里为止）接进柜里，从两台变频器中间下来，手拉手接两台变频器的 485 口（柜里的线半径 0.004）
    item('pbw', B6, pipe(DUTY4.g, [[0, 2.2, -0.165], [0, 2.2, 0.0], [0, 1.315, 0.0], [0, 1.315, 0.124], [-0.155, 1.315, 0.124]], 0.004, GREEN), pipe(DUTY4.g, [[0, 1.315, 0.124], [0.155, 1.315, 0.124]], 0.004, GREEN));
  }
  // 4# 柜门上每台变频器一个转换开关（共用部分画，ctx.duty4Sw，照 04 的 pumpStation）：④ 最后一步两个都切到「飞奕」，FQ24 先存好变频器原有参数再接管；切回「本地」恢复柜门控制（FQ24 说明书草稿，产品知识库 15，待核）
  //   共用部分每帧先摆回 0（本地），本条 tick 每帧再 set
  let knobU = 0;
  // 4# 柜冷冻泵变频器自己的液晶屏：读数跟着 ⑤ 变（贴在变频器外面，位置按射线找到的正面，不按柜内零件找）
  let vfdLcd = null, lcdTried = 0; // 两台变频器各一块（数组）
  const LCD_Y = 1.705; // 变频器模型自带的小屏在顶上（按外形：顶边 1.732 m 往下约 3 cm），读数贴在它上面
  function ensureVfdLcd() {
    if (vfdLcd || !DUTY4 || lcdTried > 30) return;
    lcdTried++;
    DUTY4.g.updateMatrixWorld(true);
    const zs = [-0.2, 0.2].map((x) => {
      const from = DUTY4.g.localToWorld(new V3(x, LCD_Y, 0.8)), to = DUTY4.g.localToWorld(new V3(x, LCD_Y, -0.5));
      const rc = new THREE.Raycaster(from, to.clone().sub(from).normalize(), 0, 1.3);
      const hit = rc.intersectObject(DUTY4.inside.parent, true).find((h) => h.object.visible && h.object.parent !== DUTY4.pivot && !DUTY4.pivot.children.includes(h.object) && !isDoor(h.object));
      return hit ? DUTY4.g.worldToLocal(hit.point.clone()).z : null;
    });
    if (zs.some((z) => z === null)) return;
    vfdLcd = [-0.2, 0.2].map((x, i) => lcd(DUTY4.g, 0.075, 0.03, [x, LCD_Y, zs[i] + 0.004]));
    item(() => LIB.stage !== 6, B6, ...vfdLcd.map((l) => l.mesh));
  }
  const isDoor = (o) => { for (let x = o; x; x = x.parent) if (x === DUTY4.pivot) return true; return false; };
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
  if (DUTY4) item(() => LIB.stage === 2 && tourI() === 0, B6, X.tag(DUTY4.pivot, '每台变频器一个<b>转换开关</b><br>手动 = 柜门本地控制 · 自动 = 远程（接 FQ24 后由飞奕调频）', [0.475, 0.86, 0.05], `${TG} tag-note`));
  item('pRuleSen', B6, X.tag(world, '<b>温度传感器 × 2</b> · 每个水系统一套<br>供水、回水总管各一支，485 接到 FQ31', ruleAt(), `${TG} tag-rule`));

  // =====================================================================================================
  // 方式一「原有柜子里加装」：产品全装进客户原有的 4# 柜（DUTY4.inside 坐标：x 往北、y 离地、z 离安装板约 1 cm；下排导轨 y 0.68 整条空着，上排 y 0.95 中间是 X1 端子排 x -0.15～0.15）
  //   下排导轨从左到右：开关电源 50W（x 0.06，在 X1 正下方，220V 从 X1 取）、FQ24（x 0.19）、FQ31（x 0.31，温度传感器的线从柜顶沿右边下来接它）
  // =====================================================================================================
  const OX = { psu: 0.06, fq24: 0.19, fq31: 0.31, rail: 0.68 };
  const ZD = -0.255; // 柜里走线离柜子中心的 z（DUTY4.g 坐标：安装板正面约 -0.307，产品正面约 -0.22）
  const oParts = [];
  if (DUTY4) {
    // ② 柜里的空位：半透明绿框（一闪一闪）+ 牌子
    const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
    const spot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.07), SPOT);
    spot.position.set(0.19, OX.rail, 0.036);
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(spot.geometry), new THREE.LineBasicMaterial({ color: '#1f9a50', toneMapped: false }));
    spot.add(edge);
    DUTY4.inside.add(spot);
    oParts.SPOT = SPOT;
    item(() => has('oSpot') && !(LIB.stage === 2 && tourI() !== 1), B6, spot, (oParts.spotTag = X.tag(DUTY4.inside, '<b>已有：</b>柜里有空位', [0.19, 0.53, 0.1], `${TG} tag-note`))); // ② 只在开门那一站出
    // ③～⑥ 产品：FQ24、FQ31 卡在下排导轨上（din：自带产品件和名字牌，背面贴导轨）
    const din = (name, x, h, text, labelAt) => { // h：产品高（FQ24 约 0.102 m、FQ31 约 0.14 m），中心对准导轨
      const g = X.din(DUTY4, name, [x, OX.rail - h / 2], { scale: 1, text, labelAt });
      g.position.z = 0;
      tagLib(g, 'o24', B6);
      g.userData.libOnly = true;
      oParts.push(g);
      return g;
    };
    oParts.fq24 = din('FQ24', OX.fq24, 0.102, 'FQ24 · 冷冻泵 1#、2#', [0, 0.15, 0.1]);
    oParts.fq31 = din('FQ31', OX.fq31, 0.14, 'FQ31 · 温度采集 + 4G', [0, -0.05, 0.12]);
    // 开关电源 50W（柜里 FQ24 + FQ31 两件），红、黑 24V 线接到两件产品底下的端子；名字牌挪到电源下面（上面是 FQ24 的牌）
    const ps = typeof ctx.psu === 'function' ? ctx.psu(DUTY4.inside, [OX.psu, OX.rail, 0], { watt: 50, key: 'o24', schemes: B6, to: [[OX.fq24, OX.rail - 0.048, 0.03], [OX.fq31, OX.rail - 0.07, 0.03]] }) : null;
    if (ps?.tag) ps.tag.position.set(0, -0.045 - 0.075, 0.08), (oParts.psuTag = ps.tag);
    // 220V：从电源顶上接到正上方 X1 端子排的底下（柜里原有的电源）
    item('opw', B6, pipe(DUTY4.inside, [[OX.psu - 0.008, OX.rail + 0.08, 0.045], [OX.psu - 0.008, 0.905, 0.045]], 0.004, '#2b2f33'));
    item(() => has('opw') && stepIs('opw'), B6, (oParts.pwTag = X.tag(DUTY4.inside, '220V：取自 4# 柜里原有的电源', [-0.27, 0.8, 0.1], `${TG} tag-note`)));
  }
  // 485 短线（柜里，半径 0.004）：FQ24 顶上 → 沿 X1 右边往上 → 变频器底下 → 2# 变频器 485 口 → 手拉手到 1# 变频器 485 口
  const O485 = [[0.2, OX.rail + 0.053, ZD], [0.2, 1.22, ZD], [0.2, 1.22, 0.124], [0.155, 1.22, 0.124], [0.155, 1.315, 0.124], [-0.155, 1.315, 0.124]];
  if (DUTY4) item('o485', B6, pipe(DUTY4.g, O485, 0.004, GREEN));
  // 温度传感器的 485 线：总管 → 顶板 → 4# 柜顶（柜子北头 x 0.40 / 0.41 进线）→ 沿柜里右边下来 → FQ31 顶上
  const OIN = { CS: 0.4, EV: 0.412 };
  const oOut = (k) => {
    const e = HDR[k].exit, zw = 1.09 - OIN[k]; // 柜子局部 x → 世界 z = 1.09 - x
    return [[e[0], e[1], e[2]], [e[0], 3.55, e[2]], [e[0], 3.55, zw], [AX0 + 0.16, 3.55, zw], [AX0 + 0.16, 2.22, zw]];
  };
  const oIn = (k) => [[OIN[k], 2.2, -0.165], [OIN[k], 0.8, -0.165], [OIN[k], 0.8, ZD], [OX.fq31 + (k === 'CS' ? -0.008 : 0.008), 0.8, ZD], [OX.fq31 + (k === 'CS' ? -0.008 : 0.008), OX.rail + 0.075, ZD]];
  const senKeys = ['CS', 'EV'].filter((k) => HDR[k]);
  // 顶板那一段（总管 → 4# 柜上方）和落进柜顶那一段分开画：镜头在 4# 柜这边（从东往西看）时，顶板那段正好朝镜头伸过来、斜着劈开画面，这时只收起它（tick 里）
  const oRuns = [];
  if (DUTY4) for (const k of senKeys) {
    const pts = oOut(k), run = pipe(world, pts.slice(0, 4), WR, GREEN);
    oRuns.push(run);
    item('otw', B6, run, pipe(world, pts.slice(3), WR, GREEN), pipe(DUTY4.g, oIn(k), 0.004, GREEN));
  }
  // 4G 天线：4# 柜顶（柜子北半边，让开 485 进线）
  const OANT = DUTY4 ? new V3(...V(DUTY4, [0.25, 2.44, -0.05])) : new V3();
  if (DUTY4) item('oant', B6, cyl(DUTY4.g, 0.008, 0.2, [0.25, 2.33, -0.05], MAT.dark, { segments: 8 }));
  // 牌子：③ 第 1 站、配套原则、⑤ 指令
  if (DUTY4) {
    item(() => LIB.stage === 3 && OLD() && camIn('p3oIn'), B6, (oParts.noteTag = X.tag(DUTY4.g, '装进客户原有的 <b>4# 柜</b> · 不另加箱子', [0.17, 1.1, 0.2], `${TG} tag-note`)));
    item(() => has('pRuleO') && camIn('p3oIn'), B6, (oParts.ruleTag = X.tag(DUTY4.g, '<b>FQ24 × 1</b> · 每 2 台水泵一个（管冷冻泵 1#、2#）<br><b>FQ31 × 1</b> · 每个水系统一个（待核）<br><b>开关电源 50W × 1</b> · 每个装飞奕产品的柜子一个（装在 4# 柜里）', [0.14, 0.34, 0.3], `${TG} tag-rule`))); // 柜里下排线槽下面；只在镜头框住 4# 柜下半截时出
    item(() => fxNow() && OLD() && tourI() === 2 && LIB.fxT > TL.s[1] + 0.8 && LIB.fxT < TL.s[2] + 0.3, B6, (oParts.cmdTag = X.tag(DUTY4.g, '<b>FQ31 → FQ24 → 变频器</b><br>降到 40 Hz', [0.17, 1.1, 0.2], `${TG} tag-cmd`)));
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
  // ③ 配套原则牌（原文照抄；FQ31 原文没写配套原则，标待核）、第 1 站说明牌
  item('pRuleBox', B6, X.tag(pbox.g, '<b>FQ24 × 1</b> · 每 2 台水泵一个（管冷冻泵 1#、2#）<br><b>FQ31 × 1</b> · 每个水系统一个（待核）<br><b>开关电源 50W × 1</b> · 每个装飞奕产品的箱子一个', [0.55, 0.3, 0.12], `${TG} tag-rule`));
  item(() => LIB.stage === 3 && !OLD() && onBox(), B6, X.tag(pbox.g, '新加<b>飞奕水泵控制箱</b> · 产品单独装在里面 · 门上贴飞奕标', [0.22, 0.66, 0.12], `${TG} tag-note`)); // 放在箱子右上方（左边会被方案库面板挡住，下面是 220V 牌）
  item(() => fxNow() && !OLD() && tourI() === 2 && LIB.fxT > TL.s[1] + 0.8 && LIB.fxT < TL.s[2] + 0.3, B6, X.tag(pbox.g, '<b>FQ31 → FQ24 → 变频器</b><br>降到 40 Hz', [0, 0.62, 0.14], `${TG} tag-cmd`));
  // 控制箱里的线（箱外的线在 lib-a.js）：温度传感器线进 FQ31（绿），FQ24 的 485 线从箱顶出去（绿）
  // pbox.inside 的局部坐标：x 往北、y 从箱底算、z 在安装板前面；FQ24 在 x = -0.12（y 0.31～0.4），FQ31 在 x = 0（y 0.12～0.25），开关电源在右下角 x 0.17
  const W = (pts) => pipe(pbox.inside, pts, 0.004, GREEN);
  const MINE = new Set([item('tCSw', B6, W([[0.05, 0.46, 0.02], [0.05, 0.44, 0.02], [0.015, 0.44, 0.02], [0.015, 0.248, 0.02]])), item('tEVw', B6, W([[-0.05, 0.46, 0.02], [-0.05, 0.44, 0.02], [-0.015, 0.44, 0.02], [-0.015, 0.248, 0.02]]))]);
  item('pbw', B6, W([[-0.12, 0.4, 0.02], [-0.12, 0.425, 0.02], [0.12, 0.425, 0.02], [0.12, 0.425, 0.12], [0.12, 0.46, 0.12]]));
  // 开关电源 50W：共用部分 lib-a.js 画好了（pbox.inside [0.17, 0.13, 0]，跟着 pb 出）。本条只画 220V 进线：从箱底格兰头穿进来，接到电源顶上的进线；箱底往下一点再往北，从侧板进旁边的 4# 柜取电（11-10 6# 柜删了）
  const PG = new THREE.Group();
  pbox.inside.add(PG);
  {
    const P = new Parts();
    P.cyl([0.205, 0.004, 0.045], 0.011, 0.016, '#2b2f33', { seg: 16 }); // 箱底电缆格兰头
    P.cyl([PB.z - 1.565 - 0.008, -0.12, 0.045], 0.011, 0.016, '#2b2f33', { axis: 'x', seg: 16 }); // 4# 柜南侧板上的格兰头（4# 柜南沿 z 1.565 → 箱子局部 x = PB.z − 1.565）
    P.build(PG);
  }
  pipe(PG, [[PB.z - 1.565 + 0.01, -0.12, 0.045], [0.205, -0.12, 0.045], [0.205, 0.214, 0.045], [0.158, 0.214, 0.045]], 0.005, '#2b2f33'); // 220V 电源线：4# 柜南侧板 → 箱底 → 开关电源进线
  item('ppw', B6, PG);
  item(() => has('ppw') && ((LIB.stage === 3 && onBox()) || stepIs('ppw')), B6, X.tag(pbox.g, '220V 电源线：取自旁边的 4# 柜', [0.2, -0.1, 0.12], `${TG} tag-note`));
  // FQ24 名字牌（lib-a.js 的 din 牌子并排时互相压）：本条里藏掉原来的，换成自己的
  const fqLabels = (X.pieces.FQ24 ?? []).filter((g) => g.userData.cabinet === pbox).map((g) => g.userData.label).filter(Boolean);
  let fqHid = false;
  // 4# 柜自带的「变频器 × 2 · 冷冻泵 / 冷却泵」牌（p1-cabinets.js markProducts）和本条的「冷冻泵变频器 50 Hz」叠在一起：本条里收起它
  const vfdLabels = () => (X.pieces['变频器'] ?? []).filter((g) => g.userData.cabinet === DUTY4).map((g) => g.userData.label).filter(Boolean);
  let vfdHid = false;
  const myFq = [X.tag(pbox.inside, 'FQ24 · 冷冻泵 1#、2#', [-0.12, 0.52, 0.12], TG)];
  // FQ31 ↔ FQ24：箱内通讯（手册没写 FQ24 上行 HBS 是不是接 FQ31，待核，这里只画示意线）
  item('pb', B6, W([[-0.03, 0.25, 0.02], [-0.03, 0.285, 0.02], [-0.12, 0.285, 0.02], [-0.12, 0.31, 0.02]]));

  // ---------- 两种装法共用的牌子 ----------
  const cloudIcon = sprite(drawCloud, 1.2, 0.72); // ⑤ 云平台（本条自己画：这一块把 lib-a 的云收起来，云只在「…和云平台」那一站出现）
  cloudIcon.position.copy(CVN);
  SIG.add(cloudIcon);
  item(() => fxNow() && tourI() === 1, B6, cloudIcon);
  const cloudSay = X.tag(SIG, '<b>云平台：</b>温差偏小，水量过大<br>→ 把冷冻泵降到 40 Hz', [CLOUD[0], CLOUD[1] + 0.65, CLOUD[2]], `${TG} tag-cmd`); // tick 里按装法挪到那种装法的云上
  item(() => fxNow() && tourI() === 1 && LIB.fxT > TL.say, B6, cloudSay);
  if (DUTY4) item(() => has('knobOn') && LIB.stage === 4, B6, X.tag(DUTY4.g, '<b>两个转换开关：手动 → 自动（飞奕）</b><br>FQ24 先存好两台变频器原有参数再接管<br><span style="color:#8a5a00">做法照 FQ24 说明书草稿（待核）</span>', [-0.3, 1.05, 0.45], `${TG} tag-note`));
  item(() => has('tCSw') && stepIs('tCSw'), B6, X.tag(world, '温度传感器的 <b>485 线</b> → 控制箱 FQ31', [-12, 4.05, PB.z], TG));
  item(() => has('otw') && stepIs('otw'), B6, X.tag(world, '温度传感器的 <b>485 线</b> → 4# 柜 FQ31', [-12, 4.05, 1.09 - OIN.CS], TG));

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
  const pbwDots = dots(path([[AX0 + 0.16, 1.91, PB.z - 0.12], [AX0 + 0.16, 2.36, PB.z - 0.12], [AX0 + 0.16, 2.36, 1.09], [AX0 + 0.16, 2.2, 1.09]]), '#b8ffcf'); // 方式二：FQ24 → 4# 柜变频器
  const o485Dots = DUTY4 ? [0, 1, 2].map(() => pulse(SIG, path(O485.map((p) => V(DUTY4, p))), { color: '#b8ffcf', r: 0.02 })) : []; // 方式一：柜里的短线，光点小一号
  const ANT = new V3(AX0 + 0.16, 1.45 + 0.46 + 0.02 + 0.2, PB.z + 0.2); // 方式二：控制箱天线尖
  const mkUp = (from, cv, lift) => ({
    wv: waves(SIG, from.toArray(), { size: 0.4 }),
    up: link(SIG, from, cv, { color: BLUE, lift, dots: 5, speed: 0.5, opacity: 1, near: 0.05, far: 0.2 }), // FQ31 → 云平台（蓝色：上云），比 lib-a 的那根粗亮
    down: link(SIG, cv, from, { color: ORANGE, lift: lift * 0.6, dots: 4, speed: 0.6, opacity: 1, near: 0.05, far: 0.2 }), // 云平台 → FQ31（橙色：下发）
  });
  const upN = mkUp(ANT, CVN, 0.8), upO = mkUp(OANT, CVO, 0.5);
  const row = mountPumpRow(ctx, { modes: [M], inCab: () => OLD() });
  // 顶板上那两根温度传感器线（lib-a.js 画的，一直走到控制箱顶）：镜头贴着它时会从眼前斜穿过画面，这时先收起，箱顶换成两小段接头 + 说明牌
  const RUN = { x0: AX0 + 0.06, x1: sp('CS')[0], y: 3.55, z: PB.z }, cp = new V3();
  const nearRun = () => {
    const c = X.camera.position, x = Math.max(RUN.x0, Math.min(RUN.x1, c.x));
    return cp.set(x, RUN.y, RUN.z).distanceTo(c) < 2.4;
  };
  let runObjs = null, hideRun = false;
  const stubs = [-0.05, 0.05].map((dz) => pipe(world, [[AX0 + 0.06, 1.91, PB.z + dz], [AX0 + 0.06, 2.5, PB.z + dz]], WR, GREEN));
  item(() => has('tCSw') && hideRun, B6, ...stubs);
  item(() => has('tCSw') && hideRun && LIB.stage !== 5 && !stepIs('ppw'), B6, X.tag(world, '温度传感器的 485 线（来自供 / 回水总管）', [AX0 + 0.06, 2.62, PB.z], `${TG} tag-note`)); // 上云那一步、⑤ 云平台那一站不出：会压在云图标上

  // ---------- 镜头（自动取景） ----------
  VIEW.p3pumps = () => ({ box: union(bx(-8.8, 0, PZ - 1.1, -3.9, 3.7, PZ + 1.0), ptBox(sp('CS'), 0.5)), dir: [0.45, 0.5, 1] });
  VIEW.p3duty = () => ({ box: cabBox(DUTY4, 0.1), dir: [1, 0.25, -0.3] });
  VIEW.p3vfd = () => ({ box: union(ptBox(V(DUTY4, [-0.2, 1.51, 0]), 0.36), ptBox(V(DUTY4, [0.2, 1.51, 0]), 0.36), ptBox(V(DUTY4, [-0.2, 1.17, 0.15]), 0.2), ptBox(V(DUTY4, [-0.2, 1.82, 0.15]), 0.15)), dir: [1, 0.15, -0.25] }); // ② 两台变频器近景，看得清 485 口
  VIEW.p3vfdO = () => ({ box: union(VIEW.p3vfd().box, ptBox(V(DUTY4, [0.19, 0.62, -0.25]), 0.24)), dir: [1, 0.15, 0.06] }); // 方式一 ②：485 口 + 下排导轨的空位
  VIEW.p3spot = () => ({ box: union(bx(AX0, 1.3, PB.z - 0.4, AX0 + 0.25, 2.25, PB.z + 0.4), ptBox([AX0 + 0.1, 2.11, PB.z], 0.25)), dir: [1, 0.2, -0.2], pad: 1.3 }); // 方式二 ②：4# 柜南边西墙上的预留位
  VIEW.p3box = () => ({ box: union(cabBox(pbox, 0.25), ptBox(V(pbox, [0.55, 0.3, 0.12]), 0.2)), dir: [1, 0.2, -0.25], pad: 1.04 }); // 连旁边的配套原则牌一起框；镜头别超过 4.5 m，柜里产品的名字牌才显示
  VIEW.p3oIn = () => ({ box: union(ptBox(V(DUTY4, [0.19, 0.68, -0.22]), 0.2), ptBox(V(DUTY4, [0.17, 1.1, 0.2]), 0.08), ptBox(V(DUTY4, [0.14, 0.34, 0.3]), 0.1)), dir: [1, 0.2, 0.1], pad: 1.05 }); // 方式一：下排导轨上的三件 + 说明牌、配套原则牌（从东略偏南看：三件在柜子北半边，偏北看会被北侧板挡住；离柜子 4.5 m 以内产品名字牌才显示）
  VIEW.p3oIn4 = () => ({ box: union(ptBox(V(DUTY4, [0.19, 0.66, -0.2]), 0.17), ptBox(V(DUTY4, [0.19, 0.84, -0.1]), 0.06)), dir: [1, 0.2, 0.1], pad: 1.05 }); // 方式一 ④ 第 1 步：只框下排导轨上的三件（中上方有引导框，框大了镜头会拉到 4.5 m 外，产品名字牌就不显示）
  VIEW.p3oVfd = () => ({ box: union(ptBox(V(DUTY4, [0.19, 0.7, -0.2]), 0.14), ptBox(V(DUTY4, [-0.155, 1.33, 0.12]), 0.12), ptBox(V(DUTY4, [0.155, 1.33, 0.12]), 0.12)), dir: [1, 0.15, 0.08] }); // 方式一：FQ24 → 两台变频器的 485 短线
  VIEW.p3hdr = () => ({ box: union(ptBox(sp('CS'), 0.7), ptBox(sp('EV'), 0.7), ptBox(ruleAt(), 0.35)), dir: [0.45, 0.55, 1], pad: 1.25 });
  VIEW.p3sCS = () => ({ box: ptBox(sp('CS'), 0.9), dir: [0.3, 0.45, 1] });
  VIEW.p3sEV = () => ({ box: ptBox(sp('EV'), 0.9), dir: [0.3, 0.45, 1] });
  VIEW.p3door2 = () => ({ box: cabBox(DUTY4, 0.12), dir: [1, 0.15, -0.2], pad: 1.05 }); // ② 4# 柜门正面（门关着）：两个转换开关
  VIEW.p3door = () => ({ box: union(ptBox(V(DUTY4, [0, 0.62, 0.35]), 0.42), ptBox(V(DUTY4, [-0.3, 1.05, 0.45]), 0.25)), dir: [1, 0.18, -0.25], pad: 1.1 }); // ④ 最后一步：柜门下半截近景，看得清两个转换开关的手柄转到「自动」
  VIEW.p3link = () => ({ box: union(cabBox(pbox, 0.5), cabBox(DUTY4, 0.1), ptBox(V(pbox, [0, 0.62, 0.14]), 0.55)), dir: [1, 0.3, -0.1] });
  VIEW.p3oLink = () => ({ box: union(ptBox(V(DUTY4, [0.19, 0.7, -0.2]), 0.14), ptBox(V(DUTY4, [-0.2, 1.55, 0.1]), 0.22), ptBox(V(DUTY4, [0.2, 1.55, 0.1]), 0.22), ptBox(V(DUTY4, [0, 1.82, 0.15]), 0.1)), dir: [1, 0.15, 0.08] }); // 方式一 ⑤：同一个柜里 FQ24 → 变频器（连变频器上的读数牌）
  VIEW.p3wires = () => ({ box: union(cabBox(pbox, 0.2), ptBox(sp('CS'), 0.4), ptBox(sp('EV'), 0.4), bx(-20.2, 1.4, -1.1, -4.6, 4.2, 3.4)), dir: [0.12, 0.32, 1] }); // 从南边略高处看：顶板上那段线横着穿过画面
  VIEW.p3oWires = () => ({ box: union(cabBox(DUTY4, 0.2), ptBox(sp('CS'), 0.4), ptBox(sp('EV'), 0.4), bx(-20.2, 1.4, -0.4, -4.6, 4.2, 3.4)), dir: [0.12, 0.32, 1] });
  VIEW.p3fx = () => ({ box: union(cabBox(pbox, 0.15), ptBox([CLOUD[0], CLOUD[1] + 0.5, CLOUD[2]], 0.7)), dir: [1, 0.3, -0.3] });
  VIEW.p3oFx = () => ({ box: union(ptBox(V(DUTY4, [0.19, 0.75, -0.2]), 0.18), ptBox(OANT.toArray(), 0.15), ptBox([OCLOUD[0], OCLOUD[1] + 0.35, OCLOUD[2]], 0.55)), dir: [1, 0.25, 0.05] }); // 方式一：4# 柜里的三件、柜顶天线 + 云平台
  VIEW.p3row = row.view;

  const PSU_NOTE = '柜里 1～2 件用 50W，3 件以上用 120W，按柜内实际供电核定';
  const stage5 = (doors, cams, labels) => ({ doors, tour: [{ label: labels[0], cam: cams[0], hold: TL.s[0] }, { label: labels[1], cam: cams[1], hold: TL.s[1] - TL.s[0] }, { label: labels[2], cam: cams[2], hold: TL.s[2] - TL.s[1] }, { label: labels[3], cam: cams[3] }] });
  const doorStop = { label: '4# 柜门 · 每台变频器一个转换开关', cam: 'p3door2', hold: 3.2 };
  const hdrStop = { label: '总管上的安装位', cam: 'p3hdr' };
  const sensorSteps = [
    { text: '冷冻水供水总管装一支温度传感器（进回水温度的「进」）', show: ['tCS'], cam: 'p3sCS', doors: [] },
    { text: '冷冻水回水总管装一支温度传感器（同一套的另一支）', show: ['tEV'], cam: 'p3sEV', doors: [] },
  ];
  const knobStep = (cab) => ({ text: `${cab}两个转换开关从「手动」（本地）切到「自动」（飞奕）：FQ24 先存好两台变频器原有的参数，再接管调频（切回「手动」恢复原来的柜门控制；做法照 FQ24 说明书草稿，待核）`, show: ['knobOn'], cam: 'p3door', doors: [] });
  plan = {
    v2: true,
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: '水泵',
    fxFlow: 1, // 看效果时水流跟着变慢：tick 里按降频进度改这个数
    cloudAt: CLOUD,
    roles: {
      FQ24: '485 线手拉手接冷冻泵 1#、2# 两台变频器，按温差调水泵频率；每 2 台水泵一个（自己没有 4G）。方式一装进客户原有的 4# 柜，方式二装进新加的水泵控制箱',
      '温度传感器': '装在冷冻水供水、回水总管上，测温差判断水量够不够（进回水温度 + 变送器）；485 接 FQ31',
      FQ31: '收两支温度传感器的 485 信号，经 4G 上云，再把云平台的指令转给 FQ24（新版索引加的，配套原则原文没写）',
    },
    gap: 'FQ31 和 FQ24 怎么连、掉电后变频器怎么回到原控制，手册没写，待核；画面里 FQ31 和 FQ24 之间只画一根示意线。',
    stages: {
      1: { say: '冷冻泵配了变频器，却一直 50 Hz 满转；供回水温差只有约 2.5 ℃，水量过大。', keys: ['pHz', 'pDt', 'vfdHz'], doors: ['duty4'], cam: 'p3pumps', quiet: true, tour: [{ label: '冷冻泵和总管', cam: 'p3pumps', hold: 3.6 }, { label: '4# 柜里的变频器', cam: 'p3duty' }] },
      2: { keys: ['vfdHz', 'vfd485', 'slots'], doors: [], cam: 'p3door2', quiet: true },
      3: { keys: [], cam: 'p3box', quiet: true },
      4: { say: '跟着中上方「下一步」一步步装。', quiet: true, cloudScale: 1.8 },
      5: { say: '温度传感器测到温差偏小 → 云平台下发 → FQ24 把冷冻泵降频。', keys: ['pHz', 'pDt', 'vfdHz', 'pPow'], hide: ['cloud'], cam: 'p3pumps', fx: true, quiet: true },
      6: { keys: [], doors: [], cam: 'p3row', row: true, quiet: true, hideUplink: true, cloudAt: row.cloud, cloudScale: 1.4 },
    },
    ways: [
      {
        key: 'old',
        name: '原有柜子里加装',
        stages: {
          2: { say: '4# 柜是客户原有的柜子：柜门上每台变频器一个转换开关（手动 / 停止 / 自动）；柜里两台变频器管冷冻泵 1#、2#，自带 485 口、也支持端子控制，下排导轨还空着；总管上有位置装温度传感器。', keys: ['vfdHz', 'vfd485', 'slots', 'oSpot'], tour: [doorStop, { label: '4# 柜 · 485 口和柜里的空位', cam: 'p3vfdO', hold: 3.6 }, hdrStop] },
          3: { say: 'FQ24 × 1 + FQ31 + 开关电源直接装进客户原有的 4# 柜，不另加箱子；再加两支温度传感器。', keys: ['o24', 'o485', 'tCS', 'tEV', 'otw', 'opw', 'oant', 'pRuleO', 'pRuleSen'], doors: ['duty4'], cam: 'p3oIn', tour: [{ label: '4# 柜 · 装在原有柜子里', cam: 'p3oIn', hold: 3.4 }, { label: '总管上的温度传感器', cam: 'p3hdr' }] },
          4: { cloudAt: OCLOUD },
          5: stage5(['duty4'], ['p3pumps', 'p3oFx', 'p3oLink', 'p3pumps'], ['总管测温差', '4# 柜和云平台', '变频器降频', '水泵转慢']),
          6: { say: '点 − / + 改水泵台数、水系统个数：每 2 台泵一个原有变频柜，FQ24、FQ31、开关电源装进柜里（不另加箱子），温度传感器跟着加减，清单跟着变。', hide: ['o24', 'o485', 'tCS', 'tEV', 'otw', 'opw', 'oant', 'cloud', 'knobOn'] },
        },
        steps: [
          { text: '打开客户原有的 4# 柜（变频器柜），在下排导轨的空位上卡上 FQ24 × 1（每 2 台泵一个，管冷冻泵 1#、2#）、FQ31 和开关电源，不另加箱子', show: ['o24'], cam: 'p3oIn4', doors: ['duty4'] },
          { text: '改接线：FQ24 的 485 短线在柜里沿端子排右边往上，手拉手接冷冻泵 1#、2# 两台变频器的 485 口', show: ['o485'], cam: 'p3oVfd', doors: ['duty4'], hand: true },
          ...sensorSteps,
          { text: '两支温度传感器的 485 线沿顶板拉到 4# 柜，从柜顶进线，沿柜里右边下来接 FQ31', show: ['otw'], cam: 'p3oWires', doors: ['duty4'] },
          { text: '接电：开关电源接柜里原有的 220V（50W，转 24V，红、黑线接 FQ24、FQ31）；4G 天线装在 4# 柜顶，通电上云：FQ31 经 4G 连到飞奕云平台', show: ['opw', 'oant', 'cloud'], cam: 'p3oFx', doors: ['duty4'] },
          knobStep('关上 4# 柜门，'),
        ],
        fx: { text: '温差只有 2.5 ℃ → 4# 柜里的 FQ31 把读数送上云平台 → 云平台判断水量过大，下发 → 同一个柜里的 FQ24 经 485 把冷冻泵 1#、2# 的变频器从 50 Hz 降到 40 Hz → 两台泵转慢，温差回到约 4.5 ℃（数字是示意）', dur: TL.dur },
      },
      {
        key: 'new',
        name: '新加飞奕箱',
        stages: {
          2: { say: '4# 柜是客户原有的柜子：柜门上每台变频器一个转换开关（手动 / 停止 / 自动）；柜里两台变频器管冷冻泵 1#、2#，自带 485 口、也支持端子控制；4# 柜南边的西墙上留着挂控制箱的位置，总管上有位置装温度传感器。', keys: ['vfdHz', 'vfd485', 'slots', 'nSpot'], tour: [doorStop, { label: '4# 柜 · 变频器的 485 口', cam: 'p3vfd', hold: 3.4 }, { label: '4# 柜南边 · 控制箱预留位', cam: 'p3spot', hold: 3.2 }, hdrStop] },
          3: { say: '新加一个飞奕水泵控制箱（FQ24 × 1 + FQ31 + 开关电源），再加两支温度传感器，就是这一条要装的全部。', keys: ['pb', 'pbw', 'tCS', 'tEV', 'tCSw', 'tEVw', 'ppw', 'pant', 'pRuleBox', 'pRuleSen'], doors: ['pbox'], cam: 'p3box', tour: [{ label: '新加的水泵控制箱', cam: 'p3box', hold: 3.4 }, { label: '总管上的温度传感器', cam: 'p3hdr' }] },
          5: stage5(['pbox', 'duty4'], ['p3pumps', 'p3fx', 'p3link', 'p3pumps'], ['总管测温差', '控制箱和云平台', '变频器降频', '水泵转慢']),
          6: { say: '点 − / + 改水泵台数、水系统个数，画面里的水泵、飞奕箱（FQ24、FQ31、开关电源）、温度传感器跟着加减，清单跟着变。', hide: ['pb', 'pbBox', 'pbw', 'tCS', 'tEV', 'tCSw', 'tEVw', 'ppw', 'pant', 'cloud', 'knobOn'] },
        },
        steps: [
          { text: '配电室西墙、4# 柜南边的预留位挂一台新的水泵控制箱（飞奕箱，门上贴飞奕标），先挂空箱子', show: ['pbBox'], cam: 'p3box', doors: ['pbox'] },
          { text: '往箱里卡 FQ24 × 1（每 2 台泵一个，管冷冻泵 1#、2#）、FQ31，再装开关电源', show: ['pb'], cam: 'p3box', doors: ['pbox'] },
          { text: 'FQ24 的 485 线（绿）从控制箱拉到 4# 柜，进柜手拉手接冷冻泵 1#、2# 两台变频器的 485 口', show: ['pbw'], cam: 'p3link', doors: ['pbox', 'duty4'], hand: true },
          ...sensorSteps,
          { text: '两支温度传感器的 485 线沿顶板拉回控制箱，接 FQ31', show: ['tCSw', 'tEVw'], cam: 'p3wires', doors: ['pbox'] },
          { text: '接电：220V 电源线从旁边的 4# 柜引过来，接箱里的开关电源（50W，转 24V，红、黑两根线接 FQ24、FQ31）；装 4G 天线，通电上云：FQ31 经 4G 连到飞奕云平台', show: ['ppw', 'pant', 'cloud'], cam: 'p3fx', doors: ['pbox'] },
          knobStep('关上 4# 柜门，'),
        ],
        fx: { text: '温差只有 2.5 ℃ → 控制箱里的 FQ31 把读数送上云平台 → 云平台判断水量过大，下发 → FQ24 经 485 把冷冻泵 1#、2# 的变频器从 50 Hz 降到 40 Hz → 两台泵转慢，温差回到约 4.5 ℃（数字是示意）', dur: TL.dur },
      },
    ],
    fx: { text: '', dur: TL.dur },
    calc: [
      { key: 'pumps', label: '带变频器的水泵台数', def: 2, min: 1, max: PUMP_MAX, cam: 'p3row' }, // 11-10：4# 柜里两台变频器（冷冻泵 1#、2#），3# 备用不算
      { key: 'systems', label: '水系统个数', def: 1, min: 1, max: SYS_MAX, cam: 'p3row' },
    ],
    // 开关电源个数 = ⑥ 一排里装了飞奕产品的箱子 / 柜子个数（和三维对得上）：
    //   方式一 每 2 台泵一个原有变频柜（cabLoads 给每个柜里几件产品：FQ24 + 分到这个柜的 FQ31），3 件以上用 120W；方式二 rowBoxes（FQ24 箱 + 不够时单独的 FQ31 箱，都是 50W）
    bom: (v, way) => {
      const rows = [['FQ24', Math.ceil(v.pumps / 2), way === 'old' ? '每 2 台水泵一个（装进原有变频柜）' : '每 2 台水泵一个'], ['温度传感器', v.systems * 2, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）'], ['FQ31', v.systems, '原文没写配套原则，先按每个水系统 1 个（待核）']];
      if (way !== 'old') return [...rows, ['开关电源 50W', rowBoxes(v.pumps, v.systems), '每个新加的飞奕箱 1 个（箱里 1～2 件产品用 50W，按实际供电核定）']];
      const loads = cabLoads(v.pumps, v.systems), n120 = loads.filter((n) => n >= 3).length;
      rows.push(['开关电源 50W', loads.length - n120, `每个装了飞奕产品的原有变频柜 1 个（${PSU_NOTE}）`]);
      if (n120) rows.push(['开关电源 120W', n120, '原有变频柜里 3 件以上（FQ24 + 2 个以上 FQ31）']);
      return rows;
    },
  };

  // 镜头贴近总管时，场景原有的「冷冻水泵 1#」这类灰字牌会飘在管子上：这几站先收起
  const pumpNames = labelHider(world, (t) => /^冷冻水泵|^冷却水泵|^冷冻泵进水管|^冷却泵出水管/.test(t));
  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  // 冷冻水供、回水总管（main.js 画的整根粗管，一头在保留区里所以不虚化）：镜头在配电室、控制箱这边时正好横在镜头前面，这几站先收起
  let mains = null, mainsHid = false;
  const findMains = () => (window.__scene?.PIPES ?? []).filter((e) => (e.color === SUP || e.color === RET) && e.r > 0.1 && e.points.some((p) => p.x < -15) && e.points.some((p) => p.x > -9)).map((e) => e.mesh);
  const atDuty = () => (LIB.stage !== 6 && camIn('p3duty', 'p3door2', 'p3box', 'p3link', 'p3fx', 'p3door', 'p3vfdO', 'p3spot', 'p3oIn', 'p3oIn4', 'p3oVfd', 'p3oFx', 'p3oLink'));
  const atCabO = () => camIn('p3oIn', 'p3oIn4', 'p3oVfd', 'p3oFx', 'p3oLink', 'p3door'); // 方式一：镜头在 4# 柜前
  let T = 0, lastT = 0, doorOpen = null;
  // 水泵控制箱里共用部分那块「开关电源 50W」牌（在电源顶上）和 FQ31 的名字牌叠在一起：本条里挪到电源下面，出了本条挪回去
  let psuTag = null, psuAt0 = null, psuLow = false;
  function tick(dt, mode) {
    // ② 第 1 站看柜门（关着，看转换开关），第 2 站开门看变频器的 485 口（stages[2].doors 是空的，这里按站开关门）
    const wantDoor = LIB.open && mode === M && LIB.stage === 2 ? tourI() === 1 : null;
    if (wantDoor !== null && wantDoor !== doorOpen && DUTY4) X.toggle(DUTY4, wantDoor);
    doorOpen = wantDoor;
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
    const atCab = onBox() || stepIs('ppw') || (LIB.stage === 5 && (tourI() === 1 || tourI() === 2));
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
    // FQ24 名字牌：本条换成自己的
    if (on !== fqHid) (fqLabels.forEach((l) => (l.userData.hidden = on)), (fqHid = on));
    if (on !== vfdHid) (vfdLabels().forEach((l) => (l.userData.hidden = on)), (vfdHid = on));
    if (!psuTag) pbox.inside.traverse((o) => !psuTag && o.isCSS2DObject && (o.element.textContent ?? '').startsWith('开关电源') && (psuTag = o));
    if (psuTag && on !== psuLow) {
      psuAt0 ??= psuTag.position.clone();
      if (on) psuTag.position.set(psuAt0.x, -(psuAt0.y - 0.05) - 0.03, psuAt0.z); // 原来在电源顶上 h/2 + 0.05：挪到底边下面 3 cm
      else psuTag.position.copy(psuAt0);
      psuLow = on;
    }
    for (const tg of myFq) tg.userData.hidden = !(on && has('pb') && onBox()); // 只在镜头框住控制箱的那几站出（拉远了两块牌会叠在一起）
    // 方式一：4# 柜里的牌子，柜门没开时收起（牌子总在最上层，会透过柜门露出来；产品的名字牌 kit 自己会收）
    if (on && DUTY4 && DUTY4.t < 0.85) for (const k of ['spotTag', 'psuTag', 'pwTag', 'noteTag', 'ruleTag', 'cmdTag']) if (oParts[k]) oParts[k].userData.hidden = true;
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
    const upOn = on && ((LIB.stage === 4 && has('cloud') && (stepIs('ppw') || stepIs('opw'))) || (s2 && t > TL.s[0] + 0.6)) ? 1 : 0;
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
