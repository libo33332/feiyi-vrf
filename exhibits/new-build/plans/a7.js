// 方案库 · 水冷机组 · 中投资 · 序号 7「定频增加变频器」（原文 10%*30%：FQ24 每2台水泵一个；变频器 常用水泵对应一个；进回水温度+变送器 每个水系统一套）。A 楼，方案号 11。原文第 52-59 行。
// 画面为主（v2，照 plans/a1.js、a3.js 写；2026-11-09，01-2 号窗口）。故事：
//   ① 冷冻泵原来是定频，工频 50 Hz 直接启动，改造前没有变频器；温差只有 2.5 ℃ → ② 配电室 5# 柜是原有的冷冻泵启动柜；总管上有位置装温度传感器 →
//   ③ 变频器 × 2（常用泵 1#、2# 每台一个）+ FQ24 × 1（每 2 台水泵一个）+ 开关电源 50W + 两支温度传感器 → ④ 照施工顺序一步步装 →
//   ⑤ 温度传感器测到温差偏小 → FQ24 → 变频器 50 → 40 Hz → 冷冻泵转慢、温差回升 → ⑥ 水泵、变频器、FQ24、水系统按填的数加减（a3-pumps.js 的 vfd 开关）。
// 两种装法（11-11 用户定：中投资以后各条都做两种装法；plan.ways，plan-library.js 切换，当前装法在 LIB.way）：
//   方式一 old「原有柜子里加装」：打开配电室 5# 柜（客户原有的冷冻泵启动柜，不贴飞奕标；能开门的那台在 a7-cab5.js），拆掉 1#、2# 泵原来的工频启动器（接触器 + 热继电器），
//     原位装 2 台变频器（进线接原来的分路开关、出线接原来的电机线），下排空导轨卡 FQ24 × 1 + 开关电源，485 短线在柜里接两台变频器，柜门每台变频器加一个转换开关；
//     温度传感器的线拉到 5# 柜顶进线接 FQ24。不另加柜子。步骤键 o5spot / oRm / oVfd / oFq / o485 / oSw / otw / p7RuleO。
//   方式二 new「新加变频柜」：配电室里 4# 柜南边的空位（和原有 5#、4# 柜一排、靠西墙）先放一台空的新变频柜（柜里有 FQ24，门上贴飞奕标），再装变频器、FQ24、开关电源，再接线：
//     电源从 5# 柜原有冷冻泵回路引来，变频器出线接 1#、2# 冷冻泵电机。步骤键 p7Site / vcBox / vc / vfq / v485 / vpw / vmo / tSw / p7Rule。
//   两种都有：tS 两支温度传感器、vgo 调试（转换开关打到自动）。
// 原文这一条没有 FQ31，上云怎么走没写（待核）：画面里不画 4G、不画云平台，⑤ 画成 FQ24 在本地按温差调频；温度传感器怎么接进 FQ24 也没写（待核），画面里线拉到 FQ24。
// 场景里配电室 4# 柜画的是「已经有变频器」的柜子（第 3、4 条用），和这一条「原来定频」对不上：这一条不打开、不保留 4# 柜（虚化）。
// 本条三维件只给方案 11；温度传感器自己新建一套（位置和总管上第 3、4 条那两支一样），不动共用件。
// 11-10 口径（用户：「我们只是演示，备用泵就放在那就行，主要就体现 FQ24 每 2 台水泵一个就够了」）：FQ24 个数 = ⌈常用（带变频器）台数 ÷ 2⌉，③ ⑥ 都是 1 个；
//   牌子、清单照原文写「每 2 台水泵一个」，备用泵照旧摆着（灰色），不专门标注。
// 11-10 用户口径：装飞奕产品的柜子配 1 个开关电源（ctx.psu，共用部分画；柜里只算吃 24V 的 FQ24，变频器走 380V 不算；11-12 起只用产品库的 75W开关电源）；柜门每台变频器一个转换开关（照 04 的 pumpStation，ctrl-parts.js）；
//   485 线变细（箱外 ctx.WIRE_R 0.007、柜里 0.004，高亮用光点不加粗）。
// 数字（50 → 40 Hz、2.5 → 4.5 ℃、30 → 27 kW）都是教学示意，不是实测；27 kW 按原文「水泵自己省 10%」算。
// 哪一站 / 哪一步出什么牌子，按镜头名（camIn）和这一步装的键（stepIs）判断，不按序号：两种装法的步数、巡看站数不一样。
// 2026-11-18 晚照小投资第 1～4 条的标准改（用户：「参考着这里的标准进行优化其他的小场景」，标准清单见公司知识库 18 号方法页）：
//   牌子先写在哪（loc-tag.js）；镜头不隔楼板（全局从南边看剖面、B1 近景仰角 0.16）；② 用到的产品浅蓝忽闪（plan.std，4# 柜原有的变频器不闪：blinkSkip）；
//   ③ 改成点着翻的 6 步（plans/a7-fx.js，一步一跳，变频器调整单独一步，485 走线不画弧线）；
//   ④ 第 1 步总览「要装 2 处」（不闪原有柜子、安装位浅蓝一亮一暗），之后「第 N 处｜」，FQ24、开关电源、变频器照第 1 条卡装、线一根根接，新变频柜落位闪两下，最后「2 处都装好」。
//   柜里的线改用 ctx.wire（细导线，④ 那一步从起点长到终点）；75W开关电源改照模型的端子（220V 底下进、24V 顶上出），FQ24 的 24V、485 插进端子孔（fq24-ctl.js）。
import { pipe, SUP, RET } from '../kit/equipment.js';
import { mountPumpRow, PUMP_MAX, SYS_MAX } from './a3-pumps.js';
import { pumpStation } from '../ctrl-parts.js';
import { Parts, decal, FONT } from '../parts.js';
import { duct, rail } from '../chiller-panels.js';
import { lcd, tray, startPanelDraw, terminals, labelHider, tempSensor, dashedBox } from './a7-parts.js';
import { mountCab5, CAB5 } from './a7-cab5.js';
import { span } from '../fx-steps.js';
import { FX_TABLE } from '../plan-fx-table.js';
import { TL, S7, fx7, fx7Way, inSpan, camAt } from './a7-fx.js';
import { loc, loc1, B1, PD } from './loc-tag.js';
import { fq24Port, fq24Pair } from './fq24-ctl.js';
import { createGuide } from '../fx-guide.js';

export const META = { mode: 11, name: '水冷机组 · 定频增加变频器', products: ['FQ24', '变频器', '温度传感器'] };

export default function planA7(ctx) {
  const { X, THREE, LIB, item, anim, world, door, libPiece, tagLib, HDR, AX0, Z, CHWP, VIEW, V, cabBox, ptBox, union, pulse, link, SIG, GREEN, DUTY4 } = ctx;
  const wire = ctx.wire ?? ((parent, pts, r, col) => pipe(parent, pts, r, col)); // 柜里的细导线（④ 接线那一步从起点长到终点，lib-a.js 的 growWire）
  const S_DIR = [0.22, 0.2, 1], LOW = [0.3, 0.16, 1]; // 全局从南边看剖面；B1 近景仰角 0.16（照第 3 条）
  const NOTE = 'tag tag-main tag-lib tag-note';
  const ADDED = []; // ② 跟着一起闪的加装件（75W开关电源、新变频柜里的进线开关），plan.blinkMore
  const WR = ctx.WIRE_R ?? 0.007; // 柜外 485 线半径（柜里 0.004）
  const M = META.mode, ME = [M];
  const V3 = THREE.Vector3, TG = 'tag tag-main tag-lib';
  const bx = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new V3(x0, y0, z0), new V3(x1, y1, z1));
  const PZ = CHWP[0].g.position.z; // 冷冻泵所在的 z
  const DARK = '#2b2f33'; // 动力电缆（电源进线、电机线）：深色，和 485 绿线分开
  const PH = ['#e8c22a', '#2fa14a', '#c8302b']; // 相色线 A 黄 B 绿 C 红
  const has = (k) => LIB.installed.has(k);
  const OLD = () => LIB.way === 'old';
  const setTag = (t, h, warn) => {
    if (!t) return;
    if (t.element.dataset.h !== h) (t.element.innerHTML = h), (t.element.dataset.h = h);
    if (warn !== undefined) t.element.classList.toggle('tag-warn', !!warn);
  };
  const sp = (k) => (HDR[k] ? HDR[k].g.position.toArray() : [-5.05, 3.0, k === 'CS' ? Z.CS : Z.EV]);
  const mid = () => {
    const a = sp('CS'), b = sp('EV');
    return [(a[0] + b[0]) / 2, 3.55, (a[2] + b[2]) / 2];
  };
  const path = (pts) => {
    const p = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) p.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return p;
  };
  let plan = null; // 下面定义；判断函数里每帧读（装法切换后 plan.steps 换成那种装法的）

  // ---------- 现在在哪一块 / 哪一站 / 哪一步 ----------
  const tourI = () => LIB.tourI ?? 0;
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1);
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[stepNow()]?.show?.includes(k); // 这一步装的是不是 k
  const camNow = () => {
    if (LIB.stage === 4) return plan?.steps?.[stepNow()]?.cam ?? null;
    if (LIB.stage === 5) { const c = camAt(LIB, M); if (c) return c; } // ③ 分步演示：这一步的镜头（a7-fx.js）
    const st = plan?.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };
  const camIn = (...k) => k.includes(camNow());
  const fxNow = () => LIB.stage === 5 && LIB.fx;
  // ③ 时间线 TL 在 plans/a7-fx.js（11-18 改成 6 步点着翻；原来的巡看三站、10 秒那套去掉了）
  const playing7 = () => LIB.open && fxNow() && LIB.plan?.mode === M && LIB.fxT < TL.dur;
  const fxFull = () => LIB.open && fxNow() && LIB.plan?.mode === M && LIB.fxT >= TL.dur;
  const wide7 = () => playing7() && !!LIB.fxWide;
  const inStep7 = (i) => inSpan(LIB, M, [TL.at[i], TL.at[i + 1]]);
  const local7 = (i) => playing7() && !LIB.fxWide && inStep7(i);
  const onPumps = () => camIn('p7pumps', 'p7fxhome'); // 镜头在冷冻泵、总管这边
  const atVc = () => camIn('p7cab', 'p7cab5', 'p7fxqn', 'p7vfdFxn'); // 镜头对着开着门的新变频柜
  const atC5 = () => camIn('p7oIn', 'p7oRow', 'p7oLow', 'p7oFx', 'p7fxq', 'p7vfdFx'); // 镜头对着开着门的 5# 柜
  const westView = () => atVc() || atC5() || camIn('p7fix', 'p7site', 'p7door', 'p7feed', 'p7oDoor'); // 镜头在机房西头（配电室、新变频柜）

  // =====================================================================================================
  // 配电室 5# 柜（客户原有的冷冻泵启动柜，两种装法都有；能开门的那台在 a7-cab5.js，⑥ 里收起）
  //   柜内坐标（C5.inside）：x 往北、y 离地、z 离安装板；1#、2#、3# 三路在 x = -0.28 / 0 / 0.28，启动器那一排 y 1.1～1.52，下排空导轨 y 0.72
  // =====================================================================================================
  const c5 = mountCab5(ctx, { modes: ME, show: () => LIB.stage !== 6 });
  const C5 = c5.cab;
  const I5 = (p) => V(C5, [p[0], p[1], p[2] + C5.inside.position.z]); // 5# 柜内某点 → 世界
  const open5 = () => C5.t > 0.85; // 柜门开着（柜里的牌子总在最上层，门关着时会透过柜门露出来）
  const c5box = (a, b) => new THREE.Box3().setFromPoints([new V3(...V(C5, a)), new V3(...V(C5, b))]);
  // 门上的面板：改造前「工频直接启动」；1#、2# 改成变频以后那两组灯灭（方式二电机线改接新变频柜以后 / 方式一变频器装上以后）
  const panelNew = c5.addPanel(startPanelDraw(true, '已改接变频柜')), panelOld = c5.addPanel(startPanelDraw(true, '已改成变频'));
  const panelNow = () => (OLD() ? (has('oVfd') ? 2 : 0) : has('vmo') ? 1 : 0);
  item(() => panelNow() === 0, ME, c5.panel);
  item(() => panelNow() === 1, ME, panelNew);
  item(() => panelNow() === 2, ME, panelOld);
  const C5TOP = [AX0 + CAB5.dx + 0.005, CAB5.h, CAB5.z]; // 5# 柜顶（方式二的电源从这里引出去）
  item(() => has('p7Fix') && westView() && LIB.stage !== 5, ME, X.tag(world, loc(`${PD} · 5# 柜（原有冷冻泵启动回路）`, '<b>工频直接启动 · 改造前没有变频器</b>'), [C5TOP[0] + 0.3, 2.55, C5TOP[2]], `${TG} tag-warn`)); // 只在镜头对着机房西头时出（看冷冻泵、总管时这块牌会被切半露在画面左上角）

  // =====================================================================================================
  // 方式一「原有柜子里加装」：全装进 5# 柜
  // =====================================================================================================
  const SX = CAB5.slots, FQX = -0.18, PSX = 0.1, RAIL = CAB5.rail, VY = CAB5.row[0], ZW = 0.03; // 变频器底边 y；柜里走线的 z（离安装板 3 cm）
  const psuTags = []; // [开关电源的牌子, 它所在的柜子]：共用部分按步骤键开关这块牌，柜门关着时它会透过门露出来，tick 里再收起
  const W5 = (pts, color = DARK, r = 0.004) => wire(C5.inside, pts, r, color);
  // ② 柜里的两处：1#、2# 泵的启动器（要换成变频器的位置）、下排空导轨（装 FQ24 和开关电源）——半透明绿框一闪一闪 + 牌子
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
  const OV7 = { o: [], n: null, rings: [] }; // ④ 总览要指的安装位
  {
    const mk = (size, at) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...size), SPOT);
      m.position.set(...at);
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: '#1f9a50', toneMapped: false })));
      C5.inside.add(m);
      return m;
    };
    const show = () => has('o5spot') && camIn('p7oIn') && open5();
    const m1 = mk([0.44, 0.44, 0.02], [(SX[0] + SX[1]) / 2, 1.33, 0.115]), m2 = mk([0.5, 0.2, 0.07], [-0.05, RAIL, 0.036]);
    item(show, ME, m1, m2);
    item(show, ME, X.tag(C5.g, loc(`${PD} · 5# 柜里`, '1#、2# 泵的<b>工频启动器</b>：换成变频器，就装在这个位置'), [1.3, 1.4, 0.3], `${TG} tag-note`),
      X.tag(C5.g, loc(`${PD} · 5# 柜下排导轨`, '<b>已有空位</b>：FQ24、开关电源装这里'), [1.1, 0.72, 0.3], `${TG} tag-note`));
    // ④ 总览那一步（方式一）：同样两块位置换成浅蓝占位，透过柜门看得见（lib-a.js 的 ovSpot xray；另做一份，不动 ② 的绿框）
    const OVB = new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false });
    OV7.o = [[0.44, 0.44, 0.02, (SX[0] + SX[1]) / 2, 1.33, 0.115], [0.5, 0.2, 0.07, -0.05, RAIL, 0.036]].map(([a, b, c, x, y, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), OVB); m.position.set(x, y, z); C5.inside.add(m); return m; });
    item(() => OLD() && !!ctx.ovNow?.(), ME, ...OV7.o);
    OV7.o.forEach((m) => ctx.ovSpot?.(m, { xray: true }));
  }
  // ④ 第 1 步：拆掉 1#、2# 泵原来的启动器（往外拔出来、往下落，然后收起）；3# 备用泵的不动
  let uRm = 0;
  anim('oRm', ME, (u) => (uRm = u), 1.0);
  item(() => stepIs('oRm') && open5(), ME, X.tag(C5.g, loc(`${PD} · 5# 柜里`, '拆掉 1#、2# 泵的<b>接触器 + 热继电器</b>（分路开关、电机线留着）'), [1.0, 1.35, 0.3], `${TG} tag-note`));
  // 两台变频器（常用泵 1#、2# 每台一个）：装在拆掉启动器空出来的位置；柜里件的名字牌换成自己的（din 自带的牌子镜头离柜子 4.5 m 以外就不显示）
  const hideDin = (g) => (g.userData.label && (g.userData.label.userData.hidden = true), g);
  const vfdNew = (i) => `${i + 1}# 泵变频器（新加）`;
  const vfdText = (i, hz, sub) => `${i + 1}# 泵变频器 <b>${hz} Hz</b>${sub ? ` · ${sub}` : ''}`;
  const vfds5 = [0, 1].map((i) => {
    const g = hideDin(X.din(C5, '变频器', [SX[i], VY], { scale: 1.8, text: ' ', labelAt: [0, 0.5, 0.16] })); // 1.8 倍：宽约 0.2 m、深约 0.31 m，两台之间留得出走线的缝
    tagLib(g, 'oVfd', ME);
    g.userData.libOnly = true;
    g.userData.key = 'oVfd'; // ④ 装变频器那一步「挂上去 → 压到位」（lib-a.js sharedTick，照第 1 条卡装）
    g.userData.label = X.tag(C5.inside, '', [SX[i] + (i ? 0.08 : -0.1), 1.07 - i * 0.14, 0.34], TG); // 牌子放在变频器下面那根线槽前面，两块左右让开、上下错开（11-12 错开 0.1 → 0.14 m：原来两块贴在一起）
    setTag(g.userData.label, vfdNew(i));
    return g;
  });
  item(() => has('oVfd') && atC5() && open5() && LIB.stage !== 5, ME, ...vfds5.map((g) => g.userData.label)); // ③ 里换成第 4 步那块气泡牌
  // 变频器的进线（接原来的分路开关下口，相色线从变频器右边绕到底下的进线端子）、出线（接原来的电机线：进下面的出线线槽）
  item('oVfd', ME, ...[0, 1].flatMap((i) => {
    const xv = SX[i], xr = xv + 0.115;
    return [
      ...[-0.018, 0, 0.018].map((dx, k) => W5([[xv + dx, CAB5.qf, ZW], [xv + dx, 1.545 - k * 0.008, ZW], [xr + k * 0.008, 1.545 - k * 0.008, ZW], [xr + k * 0.008, 1.085 - k * 0.007, ZW], [xv - 0.06 + k * 0.02, 1.085 - k * 0.007, ZW], [xv - 0.06 + k * 0.02, VY, ZW]], PH[k], 0.0035)),
      W5([[xv + 0.07, VY, 0.045], [xv + 0.07, 1.045, 0.045]], DARK, 0.007),
    ];
  }));
  item(() => stepIs('oVfd') && open5(), ME, X.tag(C5.g, loc(`${PD} · 5# 柜里`, '进线接原来的<b>分路开关</b> · 出线接原来的<b>电机线</b>（电缆不用重拉）'), [1.0, 1.35, 0.3], `${TG} tag-note`));
  // FQ24 × 1（每 2 台水泵一个）+ 75W开关电源：卡在下排空导轨上
  const O24 = [FQX, RAIL - 0.051, 0]; // FQ24 产品原点（5# 柜安装板坐标；端子位置按它算，fq24-ctl.js）
  const L_C = '#8a4b2a', N_C = '#2457c5', P_C = '#d8322b', M_C = '#1d1f22'; // 220V 棕 / 蓝，24V 红 / 黑
  const oFq = (() => {
    const g = hideDin(X.din(C5, 'FQ24', [FQX, RAIL - 0.051], { scale: 1, text: ' ', labelAt: [0, 0.14, 0.12] }));
    g.position.z = 0;
    tagLib(g, 'oFq', ME);
    g.userData.libOnly = true;
    g.userData.key = 'oFq'; // ④ 卡装「挂上沿 → 压下卡扣」
    item(() => has('oFq') && atC5() && open5() && LIB.stage === 4, ME, X.tag(C5.inside, loc(`${PD} · 5# 柜下排导轨`, '<b>FQ24</b>：调冷冻泵 1#、2#（左）· <b>75W开关电源</b>（右）'), [FQX - 0.08, 0.6, 0.14], TG));
    if (typeof ctx.psu === 'function') {
      try {
        // 照模型的端子（11-13 核过）：220V「N L」底下进、24V「−V +V」顶上出；24V 自己画（插进 FQ24 顶上 DC24V 的孔，fq24-ctl.js），不用 psu 的 to
        const ps = ctx.psu(C5.inside, [PSX, RAIL, 0], { watt: 75, scale: 1, key: 'oFq', schemes: ME, to: [], io: 'real', label: false });
        if (ps?.g) ADDED.push(ps.g), ctx.snapAlso?.(ps.g, 'oFq');
        const PT = RAIL + (ps?.h ?? 0.129) / 2, LB = RAIL - (ps?.h ?? 0.129) / 2 - 0.035, w = 0.032;
        const p24 = fq24Port(O24, '+'), m24 = fq24Port(O24, '-');
        item('oFq', ME,
          W5([[PSX + w * 0.25, LB, 0.07], [PSX + w * 0.25, 0.475, 0.07]], L_C, 0.0011), W5([[PSX - w * 0.15, LB, 0.07], [PSX - w * 0.15, 0.475, 0.07]], N_C, 0.0011), // 220V：底下进，从下面的线槽（柜里原有的电源）上来
          W5([[PSX + w * 0.25, PT, 0.07], [PSX + w * 0.25, 0.83, 0.07], [p24[0], 0.83, 0.07], [p24[0], p24[1] + 0.012, 0.07], [p24[0], p24[1] + 0.012, p24[2]], p24], P_C, 0.0011),
          W5([[PSX - w * 0.25, PT, 0.074], [PSX - w * 0.25, 0.838, 0.074], [m24[0], 0.838, 0.074], [m24[0], m24[1] + 0.012, 0.074], [m24[0], m24[1] + 0.012, m24[2]], m24], M_C, 0.0011));
      } catch (err) {
        console.warn('方案库 7：5# 柜里的开关电源没画出来', err);
      }
    }
    item(() => stepIs('oFq') && open5(), ME, X.tag(C5.g, loc(`${PD} · 5# 柜里`, '开关电源 220V 取自柜里原有电源（下面线槽）· 24V → FQ24'), [1.0, 0.95, 0.3], `${TG} tag-note`));
    return g;
  })();
  // 485（柜里）：FQ24 顶上「下行」Y X（一股双芯插进去）→ 往上 → 1# 变频器底下；1# → 2#（手拉手）
  const dnO = fq24Pair(ctx, C5.inside, O24, ['Y', 'X']);
  const O485 = [
    [dnO.mid, [dnO.mid[0], dnO.mid[1] + 0.01, dnO.mid[2]], [dnO.mid[0], dnO.mid[1] + 0.01, 0.05], [dnO.mid[0], 0.9, 0.05], [SX[0] - 0.085, 0.9, 0.05], [SX[0] - 0.085, VY, 0.05]],
    [[SX[0] - 0.075, VY, 0.05], [SX[0] - 0.075, 0.93, 0.05], [SX[1] - 0.085, 0.93, 0.05], [SX[1] - 0.085, VY, 0.05]],
  ];
  item('o485', ME, ...dnO.cores, ...O485.map((pts) => W5(pts, GREEN, 0.0016)));
  // 柜门每台变频器加一个转换开关（照 04 的 pumpStation；门板坐标：x 从合页起 0～w，门外面 z = 0.02）
  const sws5 = [0, 1].map((i) => pumpStation(C5.pivot, [0.285 + i * 0.38, 0.52, 0.02], `${i + 1}# 变频器`));
  item('oSw', ME, ...sws5.map((s) => s.g));
  item(() => stepIs('oSw'), ME, X.tag(C5.g, loc(`${PD} · 5# 柜门`, '每台变频器加一个<b>转换开关</b>：手动 = 柜门本地 · 自动 = FQ24 调频'), [1.0, 0.75, 0.4], `${TG} tag-note`));
  // ③ 说明牌、配套原则牌（原文照抄）
  item(() => LIB.stage === 3 && OLD() && camIn('p7oIn') && open5(), ME, X.tag(C5.g, loc(`${PD} · 客户原有的 5# 柜`, '变频器、FQ24 都装进去 · 不另加柜子'), [1.2, 1.75, 0.3], `${TG} tag-note`));
  item(() => has('p7RuleO') && camIn('p7oIn') && open5(), ME, ((t) => (t.center.set(0, 0.5), t))(X.tag(C5.g, '<b>变频器 × 2</b> · 常用水泵对应一个<br><b>FQ24 × 1</b> · 每 2 台水泵一个<br><b>75W开关电源 × 1</b> · 每个装 FQ24 的柜子一个（装在 5# 柜里）', [1.75, 0.55, 0.3], `${TG} tag-rule`))); // 11-12 从 1.45 往北挪：首页嵌着框窄时盖住「2# 泵变频器（新加）」；11-18 晚还叠 55%（0118-audit）：放低到柜子下半截、左边对着锚点往右排

  // =====================================================================================================
  // 方式二「新加变频柜」：配电室里，靠西墙、紧挨 4# 柜南边（和原有 5#、4# 柜一排），门朝东。柜子局部坐标：x → 往北（-z）、y 往上、z → 往东（+x）
  // 11-11 用户：「加新柜子位置不能乱加，保持和原有柜子附近」——原来放在机房西头、隔墙外 x -17.2、z 2.6，离原有柜子两米多；挪到 4# 柜（z 1.09，宽 0.95）南边留 3 cm，背贴西墙
  // =====================================================================================================
  const VC = { x: AX0 + 0.28, z: 2.1, w: 1.0, h: 2.0, d: 0.55 };
  const vc = X.cabinet({ at: [VC.x, 0, VC.z], rotY: Math.PI / 2, w: VC.w, h: VC.h, d: VC.d, plate: ['新增', '变频柜'], name: '新增变频柜', near: true, fly: true, rails: [0.39] }); // 柜里有 FQ24：门上贴飞奕标
  door('vfdc', vc);
  item(() => has('vcBox') || has('vc'), ME, vc.g); // 先放空柜（vcBox），再装变频器（vc）
  const ZI = -VC.d / 2 + 0.03 + 0.03; // 柜内走线的 z（安装板前 3 cm）
  const IW = (pts, color = DARK, r = 0.008) => wire(vc.g, pts, r, color); // 柜内线（柜子坐标，z = ZI 在安装板前 3 cm）
  const at = (lx, y) => V(vc, [lx, y, ZI]); // 柜内某点 → 世界
  // 画法照 08 的配电柜（chiller-panels.js 的 powerPanel）：塑壳断路器、相色线（A 黄 B 绿 C 红）、线槽、导轨、端子排
  const COPPER = '#c9824a', LUG = [-0.04, 0, 0.04];
  {
    // 空柜自带的：线槽（左右两根竖的、断路器下面一根横的、变频器下面一根横的）、导轨、接地铜排、端子排
    const P = new Parts();
    duct(P, [-0.475, 0.1], [-0.43, 1.9], 0, 0.04);
    duct(P, [0.43, 0.1], [0.475, 1.9], 0, 0.04);
    duct(P, [-0.03, 0.6], [0.03, 1.5], 0, 0.04);
    duct(P, [-0.42, 0.62], [0.42, 0.68], 0, 0.04);
    rail(P, [-0.4, 0.4], 0.405, 0); // FQ24、24V 电源那根导轨
    P.block([-0.36, 0.05, 0.0], [-0.1, 0.07, 0.012], COPPER, 'metal'); // 接地铜排
    P.build(vc.inside);
    terminals(vc.inside, [-0.38, 0.38], 0.2); // 端子排 X1（控制线、24V 进出都从这里过）
    // 进线断路器（塑壳，跟变频器一起装）：深灰壳 + 面板 + 拨动手柄 + 上下各三个铜接线端子
    const brk = new THREE.Group();
    vc.inside.add(brk);
    const B = new Parts();
    B.block([-0.075, 1.56, 0], [0.075, 1.8, 0.09], '#3d4247');
    B.block([-0.064, 1.62, 0.09], [0.064, 1.74, 0.1], '#545a60');
    B.box([0, 1.695, 0.112], [0.026, 0.04, 0.024], '#1d1f22');
    B.box([0, 1.64, 0.1006], [0.08, 0.012, 0.001], '#e9ebec');
    for (const y of [1.548, 1.812]) for (const x of LUG) B.box([x, y, 0.05], [0.02, 0.022, 0.026], COPPER, 'metal');
    B.build(brk);
    decal(brk, 0.08, 0.014, [0, 1.64, 0.1012], (c, W, H) => {
      c.fillStyle = '#2a3036'; c.font = `bold ${H * 0.62}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ON ▲  OFF ▼', W / 2, H / 2 + 1);
    }, { px: 192 });
    decal(brk, 0.09, 0.022, [0, 1.528, 0.0905], (c, W, H) => {
      c.fillStyle = '#f2f4f5'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a3036'; c.font = `bold ${H * 0.6}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('QF 进线 380V', W / 2, H / 2 + 1);
    }, { px: 192 });
    item('vc', ME, brk);
    ADDED.push(brk), ctx.snapAlso?.(brk, 'vc'); // 进线开关：跟变频器一起新装，② 一起闪、④ 一起卡装
  }
  const VFD_X = [-0.24, 0.24];
  const vfds = VFD_X.map((x, i) => {
    const g = hideDin(X.din(vc, '变频器', [x, 0.95], { scale: 2.4, text: ' ', labelAt: [0, 0.56, 0.16] }));
    tagLib(g, 'vc', ME);
    g.userData.libOnly = true;
    g.userData.key = 'vc'; // ④ 装变频器那一步「挂上去 → 压到位」
    g.userData.label = X.tag(vc.inside, '', [x * 1.5, 1.45 + i * 0.13, 0.16], TG); // 两块牌子往两边让开、上下错开，不压中间的断路器、也不横着挨在一起
    setTag(g.userData.label, vfdNew(i));
    return g;
  });
  // 断路器下口 → 两台变频器的电源进线端子（变频器的进线 R S T、出线 U V W 都在下面）：三根相色线顺着中间线槽下来，在变频器下面分到两边
  item('vc', ME, ...VFD_X.flatMap((x, i) => LUG.map((lx, k) => {
    const yb = 0.88 - k * 0.018, tx = x - 0.07 + k * 0.025;
    return IW([[lx, 1.548, ZI], [lx * 0.4, 1.5, ZI], [lx * 0.4 + (i ? 0.004 : -0.004), yb, ZI], [tx, yb, ZI], [tx, 0.95, ZI]], PH[k], 0.0045);
  })));
  // 电源进线（柜顶 → 断路器）、电机出线（变频器下口 → 柜顶）：和柜外那段电缆一起出现
  const PW_LX = -0.42, MO_LX = [0.42, 0.46];
  item('vpw', ME, IW([[PW_LX, VC.h, ZI], [PW_LX, 1.9, ZI], [-0.06, 1.9, ZI]], DARK, 0.016), ...LUG.map((lx, k) => IW([[-0.06, 1.9, ZI], [-0.04 + k * 0.004, 1.9 - k * 0.006, ZI], [lx, 1.87, ZI], [lx, 1.812, ZI]], PH[k], 0.006)));
  item('vmo', ME, ...VFD_X.map((x, i) => IW([[x + 0.07, 0.95, ZI], [x + 0.07, 0.83 - i * 0.03, ZI], [MO_LX[i], 0.83 - i * 0.03, ZI], [MO_LX[i], VC.h, ZI]], DARK, 0.012)));
  // FQ24 × 1（每 2 台水泵一个）：管 1#、2# 两台变频器
  const O24N = [-0.2, 0.4, 0], K24 = 0.9; // 新变频柜里 FQ24 的产品原点、放大倍数
  const vFq = (() => {
    const g = hideDin(X.din(vc, 'FQ24', [-0.2, 0.4], { scale: K24, text: ' ', labelAt: [0, 0.14, 0.12] }));
    tagLib(g, 'vfq', ME);
    g.userData.libOnly = true;
    g.userData.key = 'vfq';
    item(() => has('vfq') && atVc() && LIB.stage === 4, ME, X.tag(vc.inside, loc(`${PD} · 新变频柜导轨`, '<b>FQ24</b>：调冷冻泵 1#、2#（左）· <b>75W开关电源</b>（右）'), [-0.2, 0.3, 0.14], TG));
    return g;
  })();
  // 75W开关电源（照模型的端子：220V 底下进、24V 顶上出）：FQ24 那根导轨右头，24V 插进 FQ24 顶上 DC24V；220V 从电源底下进右边线槽，去断路器那边取电
  const PSU_AT = [0.3, 0.44, 0];
  if (typeof ctx.psu === 'function') {
    try {
      const ps = ctx.psu(vc.inside, PSU_AT, { watt: 75, scale: K24, key: 'vfq', schemes: ME, to: [], io: 'real', label: false });
      if (ps?.g) ADDED.push(ps.g), ctx.snapAlso?.(ps.g, 'vfq');
      const h = ps?.h ?? 0.129 * K24, w = 0.032 * K24, PT = PSU_AT[1] + h / 2, LB = PSU_AT[1] - h / 2 - 0.035 * K24;
      const p24 = fq24Port(O24N, '+', K24), m24 = fq24Port(O24N, '-', K24), VI = (pts, c) => wire(vc.inside, pts, 0.0012, c);
      item('vfq', ME,
        VI([[PSU_AT[0] + w * 0.25, LB, 0.06], [PSU_AT[0] + w * 0.25, 0.32, 0.06], [0.45, 0.32, 0.06]], L_C), VI([[PSU_AT[0] - w * 0.15, LB, 0.064], [PSU_AT[0] - w * 0.15, 0.31, 0.064], [0.45, 0.31, 0.064]], N_C), // 220V：底下进，往右进右边线槽
        VI([[PSU_AT[0] + w * 0.25, PT, 0.06], [PSU_AT[0] + w * 0.25, 0.56, 0.06], [p24[0], 0.56, 0.06], [p24[0], p24[1] + 0.012, 0.06], [p24[0], p24[1] + 0.012, p24[2]], p24], P_C),
        VI([[PSU_AT[0] - w * 0.25, PT, 0.064], [PSU_AT[0] - w * 0.25, 0.568, 0.064], [m24[0], 0.568, 0.064], [m24[0], m24[1] + 0.012, 0.064], [m24[0], m24[1] + 0.012, m24[2]], m24], M_C));
    } catch (err) {
      console.warn('方案库 7：开关电源没画出来', err);
    }
  }
  // 485（柜里）：FQ24 顶上「下行」Y X → 往上 → 1# 变频器底下；1# → 2#（手拉手）。线头那两根芯在 vc.inside 里，往上的线在 vc.g 里（z 差 inside 的偏移）
  const dnN = fq24Pair(ctx, vc.inside, O24N, ['Y', 'X'], { k: K24 }), ZIN = vc.inside.position.z;
  const V485 = [
    [[dnN.mid[0], dnN.mid[1], dnN.mid[2] + ZIN], [dnN.mid[0], dnN.mid[1] + 0.012, dnN.mid[2] + ZIN], [dnN.mid[0], dnN.mid[1] + 0.012, ZI], [dnN.mid[0], 0.8, ZI], [-0.24, 0.8, ZI], [-0.24, 0.95, ZI]],
    [[-0.23, 0.95, ZI], [-0.23, 0.76, ZI], [0.24, 0.76, ZI], [0.24, 0.95, ZI]],
  ];
  item('v485', ME, ...dnN.cores, ...V485.map((pts) => IW(pts, GREEN, 0.0016)));
  item(() => has('vc') && atVc() && LIB.stage !== 5, ME, ...vfds.map((g) => g.userData.label)); // ③ 里换成第 4 步那块气泡牌
  // 新变频柜的门（门外面 z = 0.02，合页在左，x 0～w）：每台变频器一套柜门操作单元（照 04 的 pumpStation：运行 / 故障灯、手动 · 停止 · 自动转换开关、启停按钮），出厂就装在门上
  // FQ24 说明书草稿（产品知识库 15，待核）：转换开关切到「自动」（远程 / 飞奕）后 FQ24 接管调频；切回「手动」恢复柜门按钮控制
  const sws = [0, 1].map((i) => pumpStation(vc.pivot, [0.3 + i * 0.4, 0.72, 0.02], `${i + 1}# 变频器`));
  // ② 预留位：地上一块绿色半透明的底 + 一圈和柜子一样大的绿色虚线框 + 牌子
  const GLOW = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const site = new THREE.Mesh(new THREE.PlaneGeometry(VC.d + 0.2, VC.w + 0.2), GLOW);
  site.rotation.x = -Math.PI / 2;
  site.position.set(VC.x, 0.02, VC.z);
  world.add(site);
  item('p7Site', ME, site, dashedBox(world, [VC.x - VC.d / 2, 0.02, VC.z - VC.w / 2], [VC.x + VC.d / 2, VC.h, VC.z + VC.w / 2]));
  item(() => has('p7Site') && westView(), ME, X.tag(world, loc(`${PD} · 4# 柜南边`, '<b>预留</b>：新变频柜放这里（和原有柜子一排）'), [VC.x + 0.2, VC.h + 0.25, VC.z], `${TG} tag-note`)); // 看总管那一站不出
  // ④ 总览那一步（方式二）：柜子要放的地方一个柜子大小的浅蓝占位（半透明块 + 浅蓝虚线框，一亮一暗；lib-a.js 的 ovSpot）
  { const g = new THREE.Group();
    const blk = new THREE.Mesh(new THREE.BoxGeometry(VC.d, VC.h, VC.w), new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false }));
    blk.position.set(VC.x, VC.h / 2, VC.z);
    g.add(blk);
    dashedBox(g, [VC.x - VC.d / 2, 0.02, VC.z - VC.w / 2], [VC.x + VC.d / 2, VC.h, VC.z + VC.w / 2], { color: '#8fd0ff' });
    world.add(g);
    item(() => !OLD() && !!ctx.ovNow?.(), ME, g);
    ctx.ovSpot?.(blk);
    OV7.n = blk; }
  // ④ 第 1 步：先放空柜（落位后浅蓝闪两下，表示是新加的：lib-a.js 的 newBox，照第 1、3 条）
  ctx.newBox?.('vcBox', vc.g, () => true, 700);
  item(() => stepIs('vcBox'), ME, X.tag(vc.g, loc(`${PD} · 4# 柜南边（新加）`, '先放<b>空柜</b>（线槽、导轨、端子排）· 门上贴飞奕标'), [1.0, 1.3, 0.2], `${TG} tag-note`));
  // 柜外的线（世界坐标）
  // 电源：配电室 5# 柜（原有冷冻泵启动回路）柜顶 → 往上 3.6 m → 往南越过 4# 柜 → 新变频柜顶（同在配电室，不用穿墙）
  const top = (lx) => at(lx, VC.h);
  const pwTop = top(PW_LX);
  const feed = [C5TOP, [C5TOP[0], 3.6, C5TOP[2]], [C5TOP[0], 3.6, pwTop[2]], [pwTop[0], 3.6, pwTop[2]], pwTop];
  item('vpw', ME, pipe(world, feed, 0.02, DARK));
  item(() => has('vpw') && stepIs('vpw'), ME, X.tag(world, loc(`${PD} · 柜顶上方`, '电源：5# 柜原有冷冻泵回路 → 新变频柜'), [(C5TOP[0] + pwTop[0]) / 2, 3.85, pwTop[2]], `${TG} tag-note`));
  // 电机线：两台变频器 → 往上 3.4 m → 往南到 4.05 → 往东到 1#、2# 冷冻泵 → 下到电机接线盒（电机在泵的南头）
  const motorRuns = [0, 1].map((i) => {
    const s = top(MO_LX[i]), P = CHWP[i], zr = 4.05 + i * 0.07, y = 3.4 - i * 0.06;
    return [s, [s[0], y, s[2]], [s[0], y, zr], [P.gx + 0.1, y, zr], [P.gx + 0.1, 1.0, zr], [P.gx + 0.1, 1.0, PZ + 0.45], [P.gx + 0.1, 0.62, PZ + 0.45]];
  });
  item('vmo', ME, ...motorRuns.map((pts) => pipe(world, pts, 0.016, DARK)));
  // 电缆桥架：电机线沿顶板走（先往南、再往东穿隔墙到冷冻泵上方），电源线在配电室里沿西墙过来；电缆躺在桥架里
  const mx = top(MO_LX[0])[0];
  item('vmo', ME, tray(world, { axis: 'z', from: top(MO_LX[1])[2] - 0.12, to: 4.2, y: 3.27, at: mx }), tray(world, { axis: 'x', from: mx - 0.1, to: CHWP[0].gx + 0.3, y: 3.27, at: 4.085 }));
  item('vpw', ME, tray(world, { axis: 'z', from: C5TOP[2] - 0.1, to: pwTop[2] + 0.1, y: 3.53, at: C5TOP[0], width: 0.16 }), tray(world, { axis: 'x', from: C5TOP[0] - 0.08, to: pwTop[0] + 0.08, y: 3.53, at: pwTop[2], width: 0.16 }));
  item(() => has('vmo') && stepIs('vmo'), ME, X.tag(world, loc(`${B1} · 顶板下的电缆桥架`, '电机线：新变频柜 → 1#、2# 冷冻泵'), [(VC.x + CHWP[1].gx) / 2, 3.65, 4.05], `${TG} tag-note`));
  // ③ 配套原则牌（原文照抄）
  item(() => has('p7Rule') && atVc(), ME, X.tag(vc.g, '<b>变频器 × 2</b> · 常用水泵对应一个<br><b>FQ24 × 1</b> · 每 2 台水泵一个<br><b>75W开关电源 × 1</b> · 每个装 FQ24 的柜子一个', [1.0, 0.8, 0.2], `${TG} tag-rule`));

  // =====================================================================================================
  // 两种装法都有的：温度传感器、读数牌、调试
  // =====================================================================================================
  // 温度传感器：自己新建一套（只给方案 11），位置和总管上第 3、4 条那两支一样
  const SENS = ['CS', 'EV'].filter((k) => HDR[k]).map((k) => {
    const g = libPiece('温度传感器', 'tS', ME);
    // 产品库的温度传感器模型（插入式，插杆插进管里）
    const p = HDR[k].g.position;
    const t = tempSensor(X, g, [0, 0, 0]);
    g.position.set(p.x, p.y, p.z);
    g.userData.lift = 0.35;
    g.userData.tag = X.tag(g, k === 'CS' ? '温度传感器 · 冷冻供水' : '温度传感器 · 冷冻回水', [0, 0.5, 0]);
    g.userData.tag.element.dataset.a7orig = g.userData.tag.element.innerHTML; // ③ 里换成实时读数（tick），出了 ③ 换回来
    return { k, g, exit: [p.x + t.exit[0], p.y + t.exit[1], p.z + t.exit[2]] };
  });
  // 方式二：线沿顶板拉回新变频柜，从柜顶进，接 FQ24
  const senTop = top(0.0);
  const senPts = (s, i) => {
    const [ex, ey, ez] = s.exit, zz = senTop[2] + (i ? 0.04 : -0.04), xx = senTop[0] - 0.05 + i * 0.04;
    return [[ex + 0.01, ey, ez], [ex - 0.06, ey, ez], [ex - 0.06, 3.55, ez], [ex - 0.06, 3.55, zz], [xx, 3.55, zz], [xx, VC.h, zz], [xx, VC.h - 0.1, zz]];
  };
  item('tSw', ME, ...SENS.map((s, i) => pipe(world, senPts(s, i), WR, GREEN)), IW([[0.0, VC.h, ZI], [0.0, 1.9, ZI], [-0.12, 1.9, ZI], [-0.12, 0.56, ZI], [-0.18, 0.56, ZI], [-0.18, 0.485, ZI]], GREEN, 0.004));
  item(() => has('tSw') && stepIs('tSw'), ME, X.tag(world, loc(`${B1} · 顶板下`, '温度传感器的 <b>485 线</b> → 新变频柜 FQ24（接法原文没写，待核）'), [(VC.x + sp('CS')[0]) / 2, 3.15, senTop[2]], TG));
  // 方式一：线沿顶板拉到 5# 柜，从柜顶进，沿柜里右边下来，接 FQ24
  const SIN = [0.385, 0.397]; // 两根线在 5# 柜里的 x
  const senIn5 = (i) => [[SIN[i], CAB5.h - 0.02, 0.05], [SIN[i], 0.86 - i * 0.015, 0.05], [FQX + 0.004 + i * 0.01, 0.86 - i * 0.015, 0.05], [FQX + 0.004 + i * 0.01, RAIL + 0.051, 0.05]];
  const senOut5 = (s, i) => {
    const [ex, ey, ez] = s.exit, e = I5([SIN[i], CAB5.h, 0.05]);
    return [[ex + 0.01, ey, ez], [ex - 0.06, ey, ez], [ex - 0.06, 3.55 + i * 0.02, ez], [ex - 0.06, 3.55 + i * 0.02, e[2]], [e[0], 3.55 + i * 0.02, e[2]], [e[0], CAB5.h - 0.02, e[2]]];
  };
  const oRuns = SENS.map((s, i) => pipe(world, senOut5(s, i).slice(0, 5), WR, GREEN)); // 顶板那一段：镜头在 5# 柜前（从东往西看）时它正好朝镜头伸过来，这时先收起（tick 里）
  item('otw', ME, ...oRuns, ...SENS.flatMap((s, i) => [pipe(world, senOut5(s, i).slice(4), WR, GREEN), W5(senIn5(i), GREEN, 0.004)]));
  item(() => has('otw') && stepIs('otw'), ME, X.tag(world, loc(`${B1} · 顶板下`, '温度传感器的 <b>485 线</b> → 5# 柜 FQ24（接法原文没写，待核）'), [(C5TOP[0] + sp('CS')[0]) / 2, 3.15, CAB5.z - SIN[0]], TG));

  // 读数牌：三台泵挨得近，每台一块牌会叠成一团（11-09 01-1 走查）：合成一块，放在 1#、2# 中间上方；⑤ 里功率也写进这一块（p7Pow 步骤键只用来判断写不写功率）
  const pumpTag = X.tag(world, '', [(CHWP[0].gx + CHWP[1].gx) / 2, 1.7, PZ + 0.3], TG);
  const pumpText = (hz, vfd, kw, fx) => `${fx ? 'B1 机房 · 冷冻泵 1#、2#｜' : '<span class="lib-loc" style="opacity:.72">B1 机房 · 冷冻水泵</span><br>冷冻泵 1#、2# · '}<b>${hz} Hz</b> ${vfd ? (hz < 49 ? '变频 ↓' : '变频') : '定频（工频直接启动）'}${kw ? ` · 合计 <b>${kw}</b>（示意）` : ''}<br>3# 备用 · 停`;
  setTag(pumpTag, pumpText(50, false), true);
  item(() => has('p7Hz') && onPumps(), ME, pumpTag); // 只在看泵时出（11-18 晚：① 看 5# 柜那一站它在画面外）
  item('p7Hz', ME);
  // 温差牌（③ 照第 3 条：温差条、变了以后旧值划掉写在前面、正在变的那 1.2 秒外圈橙色一闪一闪，样式在 kit/fullscreen.css 的 a3dt / a3old / tag-a3moving）
  const old_ = (v) => `<s class="a3old">${v}</s> → `;
  const dtText = (dT, fx) => {
    const up = dT >= 2.55, bar = `<span class="a3dt"><i style="width:${Math.round((Math.min(5, dT) / 5) * 100)}%"></i></span>`;
    return `${fx ? 'B1 机房 · 冷冻水总管｜' : '<span class="lib-loc" style="opacity:.72">B1 机房 · 冷冻水供水、回水总管</span><br>'}供水 7 ℃ → 回水 ${up ? old_('9.5') : ''}<b>${(7 + dT).toFixed(1)} ℃</b><br>供回水温差 ${fx ? bar : ''}${up ? old_('2.5') : ''}<b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? '偏小，水量过大' : '合适，水量够用'}`;
  };
  const dtTag = X.tag(world, '', mid(), TG);
  setTag(dtTag, dtText(2.5), true);
  item(() => has('p7Dt') && (onPumps() || camIn('p7hdr')), ME, dtTag);
  item('p7Dt', ME);
  // ② 总管上要装传感器的位置：绿环
  const rings = ['CS', 'EV'].map((k) => {
    const p = sp(k);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 28, 1, true), GLOW);
    m.rotation.z = Math.PI / 2;
    m.position.set(p[0], p[1] - 0.11, p[2]);
    world.add(m);
    return m;
  });
  item('p7Slots', ME, ...rings);
  item(() => has('p7Slots') && camIn('p7hdr'), ME, ...['CS', 'EV'].map((k) => X.tag(world, loc(`${B1} · 冷冻水${k === 'CS' ? '供' : '回'}水总管`, '<b>这里</b>装温度传感器'), [sp(k)[0], 3.5, sp(k)[2]], `${TG} tag-note`))); // 只在看总管那一站出（11-18 晚：看柜子那几站它在画面外）
  // ④ 总览：总管上两圈浅蓝环（另做一份，放大一点远处看得见；照第 4 条）
  { const RING_M = new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    OV7.rings = ['CS', 'EV'].map((k) => { const p = sp(k), m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 28, 1, true), RING_M);
      m.rotation.z = Math.PI / 2; m.position.set(p[0], p[1] - 0.11, p[2]); m.scale.setScalar(1.6); world.add(m); return m; });
    item(() => !!ctx.ovNow?.() && LIB.plan?.mode === M, ME, ...OV7.rings);
    OV7.rings.forEach((m) => ctx.ovSpot?.(m, { xray: true })); }
  const ruleAt = [sp('EV')[0] + 1.5, 3.4, sp('EV')[2]];
  item('p7RuleSen', ME);
  item(() => has('p7RuleSen') && camIn('p7hdr'), ME, X.tag(world, loc(`${B1} · 冷冻水供水、回水总管各一支`, '<b>温度传感器 × 2</b> · 每个水系统一套：读数走 <b>485 线（接线）</b>到 FQ24'), ruleAt, `${TG} tag-rule`));
  // ④ 调试那一步
  const GO = loc(`${PD} · 柜门`, '<b>调试</b>：上下限 30～50 Hz · 两个转换开关 手动 → 自动，FQ24 接管<br><span style="color:#8a5a00">做法照 FQ24 说明书草稿（待核）· 上云怎么走原文没写（待核）</span>');
  item(() => has('vgo') && stepIs('vgo') && !OLD(), ME, X.tag(vc.g, GO, [1.1, 1.45, 0.2], `${TG} tag-note`)); // 放在柜子北边：放南边会压住门上的飞奕标
  item(() => has('vgo') && stepIs('vgo') && OLD(), ME, X.tag(C5.g, GO, [1.0, 1.45, 0.4], `${TG} tag-note`));

  // =====================================================================================================
  // ③ 节能效益：分步演示（步骤表、时间线在 plans/a7-fx.js）
  // =====================================================================================================
  const PUMPS_AT = [(CHWP[0].gx + CHWP[1].gx) / 2, 1.2, PZ];
  const PUMP_TOP = [PUMPS_AT[0], 2.6, PZ + 0.3], HDR_TOP = [mid()[0], 3.95, mid()[2]];
  const C5_TOP = [C5TOP[0] + 0.2, 2.75, C5TOP[2]], VC_TOP = [VC.x + 0.2, VC.h + 0.55, VC.z];
  // 第 1 步全局：两头位置牌 + 供水色光点（泵 → 总管）
  item(() => wide7() && inStep7(S7.pump), ME, X.tag(world, 'B1 机房 · 冷冻泵｜定频 <b>50 Hz</b> 一直满转', PUMP_TOP, `${TG} tag-warn`));
  item(() => wide7() && inStep7(S7.pump), ME, X.tag(world, 'B1 机房 · 冷冻水总管｜供回水只差 <b>2.5 ℃</b>，水送多了', HDR_TOP, `${TG} tag-warn`));
  const flowArc = link(SIG, new V3(...PUMPS_AT), new V3(...sp('CS')), { dots: 3, speed: TL.dotSpeed, opacity: 0.9, near: 0.07, far: 0.24, color: SUP, lift: 0.8 });
  // 第 3 步全局：起点总管、终点装 FQ24 的柜子；局部 FQ24 判断牌（气泡顶在 FQ24 上）
  item(() => wide7() && inStep7(S7.sen), ME, X.tag(world, 'B1 机房 · 冷冻水总管｜温差 <b>2.5 ℃</b> · 读数沿 <b>485 线（接线）</b>送到 FQ24', HDR_TOP, `${TG} tag-warn`));
  item(() => wide7() && inStep7(S7.sen) && OLD(), ME, X.tag(world, 'B1 配电室 · 5# 柜｜FQ24 收到温差', C5_TOP, `${TG} tag-cmd`));
  item(() => wide7() && inStep7(S7.sen) && !OLD(), ME, X.tag(world, 'B1 配电室 · 新变频柜｜FQ24 收到温差', VC_TOP, `${TG} tag-cmd`));
  const SAY7 = '｜<b>FQ24</b>：温差 2.5 ℃ 偏小 → 两台变频器降到 <b>40 Hz</b><br><span style="opacity:.8">本地按温差调频（原文没写上云，待核）</span>';
  const fqOld = item(() => fxNow() && OLD() && ((local7(S7.sen) && LIB.fxT >= TL.say) || fxFull()) && open5(), ME, X.tag(C5.inside, `B1 配电室 · 5# 柜下排导轨${SAY7}`, [FQX + 0.12, 0.88, 0.14], `${TG} tag-cmd`));
  const fqNew = item(() => fxNow() && !OLD() && ((local7(S7.sen) && LIB.fxT >= TL.say) || fxFull()) && vc.t > 0.85, ME, X.tag(vc.inside, `B1 配电室 · 新变频柜${SAY7}`, [-0.05, 0.56, 0.14], `${TG} tag-cmd`));
  // 第 4 步：变频器牌（气泡顶在两台变频器上）：设定一下到 40，输出按减速时间慢慢降
  const vfdFxText = (hz, set) => `B1 配电室 · ${OLD() ? '5# 柜' : '新变频柜'}｜1#、2# 泵变频器 ${set < 50 ? `设定 <b>${set} Hz</b> · 输出 ` : ''}<b>${hz} Hz</b>${hz >= 50 ? ' 满转' : ' ↓'}`;
  const vfdFxO = item(() => inStep7(S7.vfd) && OLD(), ME, X.tag(C5.inside, '', [(SX[0] + SX[1]) / 2, 1.62, 0.36], TG));
  const vfdFxN = item(() => inStep7(S7.vfd) && !OLD(), ME, X.tag(vc.inside, '', [0, 1.5, 0.3], TG));
  // 第 5 步全局：两头位置牌（配电室 → 机房，走的是电，不画光点）
  item(() => wide7() && inStep7(S7.slow) && OLD(), ME, X.tag(world, 'B1 配电室 · 5# 柜｜变频器降到 <b>40 Hz</b>', C5_TOP, `${TG} tag-cmd`));
  item(() => wide7() && inStep7(S7.slow) && !OLD(), ME, X.tag(world, 'B1 配电室 · 新变频柜｜变频器降到 <b>40 Hz</b>', VC_TOP, `${TG} tag-cmd`));
  item(() => wide7() && inStep7(S7.slow), ME, X.tag(world, 'B1 机房 · 冷冻泵｜跟着转慢', PUMP_TOP, TG));
  // 「牌子 → 产品 → 效果」指引（fx-guide.js）：我们的产品（FQ24、温度传感器）发浅蓝光；泵、变频器不是我们的产品，只做气泡不发光
  const vfdsNow = () => (OLD() ? vfds5 : vfds);
  const guide = createGuide(ctx)
    .arrow(() => LIB.open && LIB.stage === 1 && LIB.plan?.mode === M && onPumps(), pumpTag, () => CHWP[0]?.g, { glow: false })
    .arrow(() => LIB.open && LIB.stage === 1 && LIB.plan?.mode === M && onPumps(), pumpTag, () => CHWP[1]?.g, { glow: false })
    .arrow(() => local7(S7.pump), pumpTag, () => CHWP[0]?.g, { glow: false })
    .arrow(() => local7(S7.pump), pumpTag, () => CHWP[1]?.g, { glow: false })
    .arrow(() => playing7() && LIB.fxT >= TL.hot[0] && inStep7(S7.hdr), dtTag, () => SENS[0]?.g)
    .arrow(() => playing7() && LIB.fxT >= TL.hot[0] && inStep7(S7.hdr), dtTag, () => SENS[1]?.g)
    .arrow(() => local7(S7.sen) && OLD() && LIB.fxT >= TL.say, fqOld, oFq)
    .arrow(() => local7(S7.sen) && !OLD() && LIB.fxT >= TL.say, fqNew, vFq)
    .arrow(() => inStep7(S7.vfd) && OLD(), vfdFxO, () => vfds5[0], { glow: false })
    .arrow(() => inStep7(S7.vfd) && OLD(), vfdFxO, () => vfds5[1], { glow: false })
    .arrow(() => inStep7(S7.vfd) && !OLD(), vfdFxN, () => vfds[0], { glow: false })
    .arrow(() => inStep7(S7.vfd) && !OLD(), vfdFxN, () => vfds[1], { glow: false })
    .arrow(() => local7(S7.slow), pumpTag, () => CHWP[0]?.g, { dash: () => LIB.fxT < TL.pump[1], glow: false, dim: false })
    .arrow(() => local7(S7.slow), pumpTag, () => CHWP[1]?.g, { dash: () => LIB.fxT < TL.pump[1], glow: false, dim: false });
  void vfdsNow;

  // =====================================================================================================
  // ④ 第 1 步总览「要装 2 处」+ 最后一步「2 处都装好」（照第 3 条）
  // =====================================================================================================
  const ovOn = () => LIB.stage === 4 && LIB.plan?.mode === M && LIB.anim?.has('a7ov');
  const ovLive = () => ovOn() && !LIB.installWide;
  const ovC5 = item(() => ovOn() && OLD(), ME, X.tag(world, loc(`${PD} · 5# 柜（原有启动柜）`, '<b>①</b> 变频器 × 2 + FQ24 + 75W开关电源'), C5_TOP, NOTE));
  const ovVc = item(() => ovOn() && !OLD(), ME, X.tag(world, loc(`${PD} · 4# 柜南边（新加变频柜）`, '<b>①</b> 变频器 × 2 + FQ24 + 75W开关电源'), VC_TOP, NOTE));
  const ovHdr = item(() => ovOn(), ME, X.tag(world, loc(`${B1} · 冷冻水供水、回水总管`, '<b>②</b> 温度传感器 × 2'), HDR_TOP, NOTE));
  guide
    .arrow(() => ovLive() && OLD(), ovC5, () => OV7.o[0], { glow: false })
    .arrow(() => ovLive() && !OLD(), ovVc, () => OV7.n, { glow: false })
    .arrow(() => ovLive(), ovHdr, () => OV7.rings[0], { glow: false })
    .arrow(() => ovLive(), ovHdr, () => OV7.rings[1], { glow: false });
  const doneOn = () => LIB.stage === 4 && LIB.plan?.mode === M && stepIs('p7done');
  item(() => doneOn() && OLD(), ME, X.tag(world, loc(`${PD} · 5# 柜`, '<b>①</b> 两台变频器 + FQ24 · 转换开关在「自动」'), C5_TOP, `${TG} tag-cmd`));
  item(() => doneOn() && !OLD(), ME, X.tag(world, loc(`${PD} · 新变频柜`, '<b>①</b> 两台变频器 + FQ24 · 转换开关在「自动」'), VC_TOP, `${TG} tag-cmd`));
  item(() => doneOn(), ME, X.tag(world, loc(`${B1} · 冷冻水总管`, '<b>②</b> 温度传感器 × 2 · 485 线接 FQ24'), HDR_TOP, `${TG} tag-cmd`));
  item('p7done', ME);

  // ---------- 光点 ----------
  const senDots = SENS.map((s, i) => [0, 1, 2].map(() => pulse(SIG, path(senPts(s, i)), { color: '#b8ffcf', r: 0.045 })));
  const senDotsO = SENS.map((s, i) => [0, 1, 2].map(() => pulse(SIG, path([...senOut5(s, i), ...senIn5(i).map(I5)]), { color: '#b8ffcf', r: 0.045 })));
  const cmdDots = V485.map((pts) => pulse(vc.g, path(pts.map(([x, y, z]) => [x, y, z + 0.01])), { color: '#b8ffcf', r: 0.02 })); // ③ 第 4 步要在近景里看得见：比原来大一号
  const cmdDotsO = O485.map((pts) => pulse(C5.inside, path(pts.map(([x, y, z]) => [x, y, z + 0.01])), { color: '#b8ffcf', r: 0.016 }));
  const row = mountPumpRow(ctx, { modes: ME, fq31: () => false, vfd: () => true, inCab: () => OLD(), sysZ: PZ - 3.4 }); // 11-12 从 PZ - 2.5 往后挪：和第 3 条一样拉开前后两排（a3-pumps.js 开头）

  // ---------- 镜头（自动取景） ----------
  VIEW.p7pumps = () => ({ box: union(bx(-8.8, 0, PZ - 1.1, -3.9, 3.7, PZ + 1.0), ptBox(sp('CS'), 0.5)), dir: LOW }); // 11-18：原来 [0.45, 0.5, 1] 从 1F 楼板上面隔着看
  VIEW.p7fxhome = () => ({ box: union(bx(-8.8, 0, PZ - 1.1, -3.9, 3.7, PZ + 1.0), ptBox(sp('CS'), 0.5), ptBox(mid(), 0.4)), dir: LOW }); // ③ 全显示：泵 + 总管温差
  VIEW.p7fix = () => ({ box: union(cabBox(C5, 0.1), ptBox([C5TOP[0] + 0.3, 2.55, C5TOP[2]], 0.5)), dir: [1, 0.3, 0.35] });
  VIEW.p7site = () => ({ box: union(bx(VC.x - 0.4, 0, VC.z - 0.7, VC.x + 0.4, VC.h + 0.4, VC.z + 0.7), ptBox([C5TOP[0], 2.4, C5TOP[2]], 0.4)), dir: [1, 0.3, 0.4] });
  VIEW.p7hdr = () => ({ box: union(ptBox(sp('CS'), 0.7), ptBox(sp('EV'), 0.7), ptBox(ruleAt, 0.35)), dir: LOW, pad: 1.25 }); // 11-18：原来 [0.45, 0.55, 1]
  VIEW.p7cab = () => ({ box: union(cabBox(vc, 0.2), ptBox(V(vc, [1.0, 0.8, 0.2]), 0.3)), dir: [1, 0.1, -0.3], pad: 1.02 });
  const cbox = (a, b) => new THREE.Box3().setFromPoints([new V3(...V(vc, a)), new V3(...V(vc, b))]);
  VIEW.p7cab5 = () => ({ box: union(cbox([-0.45, 0.25, -0.2], [0.45, 1.7, 0.25]), ptBox(V(vc, [1.0, 1.35, 0.2]), 0.25)), dir: [1, 0.15, -0.25], pad: 1.02 });
  VIEW.p7door = () => ({ box: union(cabBox(vc, 0.15), ptBox(V(vc, [1.1, 1.45, 0.2]), 0.4)), dir: [1, 0.12, -0.18], pad: 1.04 });
  VIEW.p7feed = () => ({ box: union(cabBox(vc, 0.3), bx(AX0 - 0.1, 1.6, C5TOP[2] - 0.3, AX0 + 0.7, 3.9, VC.z)), dir: [0.75, 0.45, 0.9] }); // 5# 柜顶 → 新变频柜顶那段电源线
  VIEW.p7motor = () => ({ box: union(cabBox(vc, 0.2), bx(VC.x - 0.4, 0, VC.z - 0.8, VC.x + 0.5, 2.4, VC.z + 0.8), bx(-8.4, 0, PZ - 0.9, -4.0, 3.5, 4.2)), dir: S_DIR, pad: 1.12 }); // 11-18：原来 [0.12, 0.7, 1] 从高处隔着 1F 楼板看
  VIEW.p7wires = () => ({ box: union(cabBox(vc, 0.2), ptBox(sp('CS'), 0.4), ptBox(sp('EV'), 0.4), bx(VC.x, 1.4, 0.3, -4.6, 4.0, 3.4)), dir: S_DIR });
  // 方式一：5# 柜（柜门朝东、合页在南：往柜里看时从东、略偏北看，开着的门不挡）
  VIEW.p7oIn = () => ({ box: union(c5box([-0.47, 0.1, -0.32], [0.47, 2.2, 0.33]), ptBox(V(C5, [2.4, 0.55, 0.3]), 0.3)), dir: [1, 0.12, -0.28], pad: 1.03 }); // 整个柜内 + 北边的配套原则牌（11-18 晚改成往右排，框到它的右头）
  VIEW.p7oRow = () => ({ box: union(c5box([-0.45, 0.95, -0.3], [0.42, 1.85, 0.1]), ptBox(V(C5, [1.0, 1.35, 0.3]), 0.28)), dir: [1, 0.12, -0.25], pad: 1.04 }); // 启动器 / 变频器那一排
  VIEW.p7oLow = () => ({ box: union(c5box([-0.45, 0.5, -0.3], [0.42, 1.55, 0.1]), ptBox(V(C5, [1.0, 0.95, 0.3]), 0.28)), dir: [1, 0.12, -0.25], pad: 1.04 }); // 下排导轨（FQ24、开关电源）到变频器底下
  VIEW.p7oDoor = () => ({ box: union(cabBox(C5, 0.15), ptBox(V(C5, [1.0, 1.45, 0.4]), 0.35), ptBox(V(C5, [1.0, 0.75, 0.4]), 0.3)), dir: [1, 0.12, -0.18], pad: 1.04 }); // 柜门正面（门关着）：两个转换开关
  VIEW.p7oWires = () => ({ box: union(cabBox(C5, 0.2), ptBox(sp('CS'), 0.4), ptBox(sp('EV'), 0.4), bx(C5TOP[0], 1.4, -0.4, -4.6, 4.0, 3.4)), dir: S_DIR });
  // ③
  VIEW.p7wide = () => ({ box: union(bx(-8.8, 0, PZ - 1.1, -3.9, 3.0, PZ + 1.0), ptBox(sp('CS'), 0.5), ptBox(sp('EV'), 0.5), ptBox(HDR_TOP, 0.3), ptBox(PUMP_TOP, 0.3), OLD() ? cabBox(C5, 0.2) : cabBox(vc, 0.2), ptBox(OLD() ? C5_TOP : VC_TOP, 0.3)), dir: S_DIR });
  VIEW.p7fxq = () => ({ box: union(c5box([-0.3, 0.6, -0.3], [0.22, 0.95, 0.1]), ptBox(I5([FQX + 0.12, 0.88, 0.14]), 0.06)), dir: [1, 0.12, -0.2], pad: 1.05 }); // 5# 柜下排导轨：FQ24、开关电源 + 上面的判断牌
  VIEW.p7fxqn = () => ({ box: union(cbox([-0.38, 0.3, -0.2], [0.42, 0.62, 0.25]), ptBox(V(vc, [-0.05, 0.56, -VC.d / 2 + 0.3]), 0.06)), dir: [1, 0.12, -0.25], pad: 1.05 }); // 新变频柜导轨：FQ24、开关电源
  VIEW.p7vfdFx = () => ({ box: union(c5box([-0.42, 0.85, -0.3], [0.2, 1.7, 0.22])), dir: [1, 0.1, -0.15], pad: 1.05 }); // 5# 柜两台新变频器正面（屏幕、底下的 485）
  VIEW.p7vfdFxn = () => ({ box: union(cbox([-0.45, 0.72, -0.2], [0.45, 1.6, 0.3])), dir: [1, 0.1, -0.15], pad: 1.05 }); // 新变频柜两台变频器正面
  // ④
  VIEW.p7inst0 = () => ({ box: union(bx(-8.8, 0, PZ - 1.1, -3.9, 3.0, PZ + 1.0), ptBox(sp('CS'), 0.6), ptBox(sp('EV'), 0.6), ptBox(HDR_TOP, 0.3), OLD() ? cabBox(C5, 0.2) : bx(VC.x - 0.4, 0, VC.z - 0.6, VC.x + 0.4, VC.h, VC.z + 0.6), ptBox(OLD() ? C5_TOP : VC_TOP, 0.3)), dir: S_DIR, pad: 1.06 });
  VIEW.p7done = () => VIEW.p7inst0();
  VIEW.p7oFx = () => ({ box: union(c5box([-0.45, 0.5, -0.3], [0.42, 1.6, 0.1]), ptBox(V(C5, [1.0, 1.3, 0.3]), 0.28), ptBox(V(C5, [1.0, 0.8, 0.3]), 0.28)), dir: [1, 0.12, -0.25], pad: 1.04 }); // ⑤ FQ24 → 变频器
  VIEW.p7row = row.view;

  const siteStep = (n, st) => ({ ...st, text: `第 ${n} 处｜${st.text}` }); // 全角竖线：plan-library.js 安装进度卡的正则只认全角
  const sensorStep = siteStep(2, { text: '冷冻水供、回水总管各装一支温度传感器（进回水温度 + 变送器，每个水系统一套）', show: ['tS'], cam: 'p7hdr', at: 'B1 机房', doors: [], phase: '总管装温度传感器' });
  const goStep = (cab, cam) => siteStep(1, { text: `调试：变频器设上下限 30～50 Hz，关上${cab}门，每台变频器的转换开关从「手动」切到「自动」，FQ24 接管调频`, show: ['vgo'], cam, at: 'B1 配电室', doors: [], phase: '调试：转换开关打到「自动」' });
  const OV_STEP = (way) => ({ text: way === 'new' ? '这一条要装 2 处：B1 配电室 4# 柜南边放一台新变频柜（变频器 + FQ24），冷冻水总管装两支温度传感器；一步步看' : '这一条要装 2 处：B1 配电室 5# 柜里换装变频器、加 FQ24，冷冻水总管装两支温度传感器；一步步看',
    show: ['a7ov'], cam: 'p7inst0', doors: [], phase: '先看全局：要装 2 处' });
  const DONE_STEP = { text: '2 处都装好：FQ24 按供回水温差调两台变频器，冷冻泵不再一直满转（原文没写上云，待核）', show: ['p7done'], cam: 'p7done', at: 'B1 配电室', doors: [], phase: '2 处都装好' };
  const hdrStop = { label: '总管上的安装位', cam: 'p7hdr' };
  plan = {
    v2: true,
    std: true, // 打开 lib-a.js 里照小投资第 1～4 条做的那几样（牌子写位置、② 产品忽闪、④ 卡装 + 线一根根接、说明不被进度卡挡）
    ovKey: 'a7ov', // ④ 总览那一步的步骤键（lib-a.js 的 ovNow：安装位浅蓝一亮一暗）
    ovCabBlink: false, // ④ 总览不闪原有柜子
    blinkMore: () => ADDED, // ② 75W开关电源、新变频柜的进线开关一起闪
    blinkSkip: (o) => { for (let x = o; x; x = x.parent) if (x === DUTY4?.g) return true; return false; }, // ② 配电室 4# 柜里原有的两台变频器不闪（这一条的变频器是新加的）
    wide: 'p7wide', // ③ 演示的全局段
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: '水泵',
    fxFlow: 1, // 看效果时水流跟着变慢：tick 里按降频进度改
    roles: {
      FQ24: '485 线手拉手接两台新变频器，按温差调水泵频率；每 2 台水泵一个（自己没有 4G）。方式一装进客户原有的 5# 柜，方式二装进新加的变频柜',
      变频器: '新加的：常用水泵每台一个，让原来定频的泵能调速（第三方配套）。方式一换掉 5# 柜里原来的工频启动器，方式二装进新加的变频柜',
      '温度传感器': '装在冷冻水供水、回水总管上，测温差判断水量够不够（进回水温度 + 变送器）；怎么接进 FQ24 原文没写，待核',
    },
    gap: '原文这一条没有 FQ31，上云怎么走没写（待核）：画面里只画本地 FQ24 按温差调频。温度传感器怎么接进 FQ24 也没写（待核）。',
    stages: {
      1: { say: '冷冻泵原来是定频的，工频 50 Hz 直接启动，一直满转；供回水温差只有约 2.5 ℃，水量过大。', keys: ['p7Hz', 'p7Dt', 'p7Fix'], doors: [], cam: 'p7pumps', quiet: true, tour: [{ label: '冷冻泵和总管', cam: 'p7pumps', hold: 3.6 }, { label: '配电室 5# 柜 · 原有启动回路', cam: 'p7fix' }] },
      2: { keys: ['p7Fix', 'p7Slots'], doors: [], cam: 'p7fix', quiet: true },
      3: { keys: [], cam: 'p7cab', quiet: true },
      4: { say: '跟着「下一步」一步步装。', quiet: true },
      5: { say: FX_TABLE[7].why[0], keys: ['p7Hz', 'p7Dt', 'p7Pow'], cam: 'p7fxhome', fx: true, quiet: true }, // ③ 分步演示的每一步镜头在 a7-fx.js
      6: { keys: [], doors: [], cam: 'p7row', row: true, quiet: true, hideUplink: true },
    },
    ways: [
      {
        key: 'old',
        name: '原有柜子里加装',
        stages: {
          2: { say: '配电室 5# 柜是客户原有的冷冻泵启动柜：柜里 1#、2#、3# 泵各一套工频启动器（接触器 + 热继电器），下排导轨还空着；总管上有位置装温度传感器。', keys: ['p7Fix', 'p7Slots', 'o5spot'], tour: [{ label: '5# 柜 · 原有启动柜', cam: 'p7fix', hold: 3.0 }, { label: '柜里 · 启动器和空导轨', cam: 'p7oIn', hold: 3.8 }, hdrStop] },
          3: { say: '不另加柜子：5# 柜里 1#、2# 泵的工频启动器换成 2 台变频器，下排空导轨装 FQ24 × 1 和开关电源，柜门每台变频器加一个转换开关；再加两支温度传感器。', keys: ['oRm', 'oVfd', 'oFq', 'o485', 'oSw', 'tS', 'otw', 'p7RuleO', 'p7RuleSen'], doors: ['cab5'], cam: 'p7oIn', tour: [{ label: '5# 柜 · 装在原有柜子里', cam: 'p7oIn', hold: 3.8 }, { label: '总管上的温度传感器', cam: 'p7hdr' }] },
          5: { doors: [] },
          6: { say: '点 − / + 改水泵台数、常用台数、水系统个数：每 2 台常用泵一个原有启动柜，变频器、FQ24、开关电源装进柜里（不另加柜子），温度传感器跟着加减，清单跟着变。', hide: ['oRm', 'oVfd', 'oFq', 'o485', 'oSw', 'tS', 'otw', 'vgo'] },
        },
        steps: [
          OV_STEP('old'),
          siteStep(1, { text: '打开客户原有的 5# 柜（冷冻泵启动柜），断电，拆掉 1#、2# 泵原来的工频启动器（接触器 + 热继电器）；3# 备用泵的不动', show: ['oRm'], cam: 'p7oRow', at: 'B1 配电室', doors: ['cab5'], phase: '拆掉工频启动器' }),
          siteStep(1, { text: '空出来的位置装 2 台变频器（常用水泵每台一个）：进线接原来的分路开关，出线接原来的电机线', show: ['oVfd'], cam: 'p7oRow', at: 'B1 配电室', doors: ['cab5'], phase: '装 2 台变频器' }),
          siteStep(1, { text: '下排空导轨卡上 FQ24（每 2 台水泵一个）和 75W开关电源，再接线：柜里原有 220V → 电源 → 24V → FQ24', show: ['oFq'], cam: 'p7oLow', at: 'B1 配电室', doors: ['cab5'], phase: '卡装 FQ24 + 75W开关电源，接电' }),
          siteStep(1, { text: '接 485：FQ24 顶上「下行」Y X 接 1# 变频器，再手拉手接 2# 变频器', show: ['o485'], cam: 'p7oLow', at: 'B1 配电室', doors: ['cab5'], phase: '接 485 线' }),
          siteStep(1, { text: '关上柜门，柜门上每台变频器加一个转换开关（手动 / 停止 / 自动）', show: ['oSw'], cam: 'p7oDoor', at: 'B1 配电室', doors: [], phase: '柜门加转换开关' }),
          sensorStep,
          siteStep(2, { text: '两支温度传感器的 485 线沿顶板拉到 5# 柜，从柜顶进线，沿柜里右边下来接 FQ24（接法原文没写，待核）', show: ['otw'], cam: 'p7oWires', at: 'B1 配电室', doors: [], phase: '传感器线拉进 5# 柜' }), // 门关着：从南边看时开着的门正好挡在柜子前面
          goStep(' 5# 柜', 'p7oDoor'),
          DONE_STEP,
        ],
        fx: fx7Way('old', '温差只有 2.5 ℃ → 温度传感器送到 5# 柜里的 FQ24 → FQ24 经 485 让同一个柜里的两台变频器从 50 Hz 降到 40 Hz → 冷冻泵转慢，温差回到约 4.5 ℃（数字是示意；原文没写上云，这里画本地控制）'),
      },
      {
        key: 'new',
        name: '新加飞奕箱', // 11-19 用户：和前四个标准小场景一样叫「新加飞奕箱」（原来叫「新加变频柜」；新柜子门上贴飞奕标）
        stages: {
          2: { say: '配电室 5# 柜有原来的冷冻泵电源；旁边 4# 柜南边空着，留给新变频柜（和原有柜子一排）；总管上有位置装温度传感器。', keys: ['p7Fix', 'p7Slots', 'p7Site'], cam: 'p7site', tour: [{ label: '新变频柜预留位', cam: 'p7site', hold: 3.4 }, hdrStop] },
          3: { say: '新加一台变频柜（门上贴飞奕标）：常用泵每台一个变频器，每 2 台水泵一个 FQ24，柜里配一个开关电源；柜门每台变频器一个转换开关；再加两支温度传感器。', keys: ['vcBox', 'vc', 'vpw', 'vmo', 'vfq', 'v485', 'tS', 'tSw', 'p7Rule', 'p7RuleSen'], doors: ['vfdc'], cam: 'p7cab', tour: [{ label: '新变频柜', cam: 'p7cab', hold: 3.6 }, { label: '总管上的温度传感器', cam: 'p7hdr' }] },
          5: { doors: [] },
          6: { say: '点 − / + 改水泵台数、常用台数、水系统个数，画面里的水泵、变频器、FQ24 箱（带开关电源）、温度传感器跟着加减，清单跟着变。', hide: ['vcBox', 'vc', 'vpw', 'vmo', 'vfq', 'v485', 'tS', 'tSw', 'vgo'] },
        },
        steps: [
          OV_STEP('new'),
          siteStep(1, { text: '配电室 4# 柜南边的空位（和原有柜子一排），先放一台空的新变频柜（门上贴飞奕标），打开柜门', show: ['vcBox'], cam: 'p7cab', at: 'B1 配电室', doors: ['vfdc'], phase: '放新变频柜' }),
          siteStep(1, { text: '柜里装 2 台变频器（常用水泵每台一个）和进线开关', show: ['vc'], cam: 'p7cab', at: 'B1 配电室', doors: ['vfdc'], phase: '装 2 台变频器 + 进线开关' }),
          siteStep(1, { text: '导轨卡上 FQ24（每 2 台水泵一个）和 75W开关电源，再接线：220V → 电源 → 24V → FQ24', show: ['vfq'], cam: 'p7cab', at: 'B1 配电室', doors: ['vfdc'], phase: '卡装 FQ24 + 75W开关电源，接电' }),
          siteStep(1, { text: '接 485：FQ24 顶上「下行」Y X 接 1# 变频器，再手拉手接 2# 变频器', show: ['v485'], cam: 'p7cab', at: 'B1 配电室', doors: ['vfdc'], phase: '接 485 线' }),
          siteStep(1, { text: '从配电室 5# 柜原有冷冻泵回路引电源到新变频柜的进线开关（深色动力电缆）', show: ['vpw'], cam: 'p7feed', at: 'B1 配电室', doors: ['vfdc'], phase: '引电源' }),
          siteStep(1, { text: '两台变频器出线沿顶板电缆桥架接到 1#、2# 冷冻泵电机', show: ['vmo'], cam: 'p7motor', at: 'B1 配电室', doors: [], phase: '电机线接冷冻泵' }),
          sensorStep,
          siteStep(2, { text: '两支温度传感器的 485 线沿顶板拉回新变频柜，接 FQ24（接法原文没写，待核）', show: ['tSw'], cam: 'p7wires', at: 'B1 配电室', doors: ['vfdc'], phase: '传感器线拉回新变频柜' }),
          goStep('新变频柜', 'p7door'),
          DONE_STEP,
        ],
        fx: fx7Way('new', '温差只有 2.5 ℃ → 温度传感器送到新变频柜里的 FQ24 → FQ24 经 485 让两台变频器从 50 Hz 降到 40 Hz → 冷冻泵转慢，温差回到约 4.5 ℃（数字是示意；原文没写上云，这里画本地控制）'),
      },
    ],
    fx: fx7({ text: '' }), // ③ 分步演示（a7-fx.js）
    calc: [
      { key: 'pumps', label: '水泵台数（含备用）', def: 3, min: 1, max: PUMP_MAX, cam: 'p7row' },
      { key: 'duty', label: '常用水泵台数', def: 2, min: 1, max: PUMP_MAX, cam: 'p7row' },
      { key: 'systems', label: '水系统个数', def: 1, min: 1, max: SYS_MAX, cam: 'p7row' },
    ],
    // 开关电源个数 = ⑥ 一排里装 FQ24 的柜子 / 箱子个数（没有 FQ31），和三维对得上：方式一 每 2 台常用泵一个原有启动柜；方式二 每个 FQ24 一个落地箱（变频器箱不配，变频器走 380V）
    bom: (v, way) => {
      const duty = Math.min(v.duty, v.pumps), nFq = Math.ceil(duty / 2), old = way === 'old'; // FQ24 个数按带变频器的常用泵数（11-10 口径）
      return [
        ['FQ24', nFq, old ? '每 2 台水泵一个（装进原有启动柜）' : '每 2 台水泵一个'],
        ['变频器', duty, old ? '常用水泵对应一个（换掉原有启动柜里的工频启动器）' : '常用水泵对应一个'],
        ['温度传感器', v.systems * 2, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）'],
        ['75W开关电源', nFq, old ? '每个装了 FQ24 的原有启动柜一个' : '每个装了 FQ24 的柜子一个'],
      ];
    },
  };

  // 冷冻水供、回水总管（main.js 画的整根管子，一头在保留区里，所以整根都不虚化）：镜头在机房西头时它们正好横在镜头前面，这几站先收起，别处再放出来
  let mains = null, mainsHid = false;
  const findMains = () => (window.__scene?.PIPES ?? []).filter((e) => (e.color === SUP || e.color === RET) && e.r > 0.1 && e.points.some((p) => p.x < -15) && e.points.some((p) => p.x > -9)).map((e) => e.mesh);

  // 变频器屏幕：贴在变频器模型外面（不按模型里的零件找）。模型是陆续加载的，等它长好了按包围盒放到正面靠上那块
  const bb = new THREE.Box3(), inv = new THREE.Matrix4();
  const lcdSet = (cab, list, k) => {
    const arr = [];
    const ensure = () => list.forEach((g, i) => {
      if (arr[i] || !g.visible || (g.userData.s ?? 0) < 0.98) return;
      cab.inside.updateMatrixWorld(true);
      bb.setFromObject(g);
      if (bb.isEmpty()) return;
      bb.applyMatrix4(inv.copy(cab.inside.matrixWorld).invert());
      const H = bb.max.y - bb.min.y;
      if (H < 0.1 * k) return;
      arr[i] = lcd(cab.inside, 0.029 * k, 0.0133 * k, [(bb.min.x + bb.max.x) / 2, bb.max.y - 0.1 * H, bb.max.z + 0.003]);
    });
    // 屏幕贴在柜子的安装板那一层，不是变频器的子件：变频器没装 / 收起时屏幕跟着收（两种装法的柜子都一直在场，都要管）
    const sync = () => arr.forEach((f, i) => f && (f.mesh.visible = list[i].visible && (list[i].userData.s ?? 0) > 0.9));
    return { arr, ensure, sync };
  };
  const lcdN = lcdSet(vc, vfds, 2.4), lcdO = lcdSet(C5, vfds5, 1.8);
  let knobU = 0, door5 = null;

  // 镜头贴近总管时，场景原有的「冷冻水泵 1#」这类灰字牌会飘在管子上：这几站先收起
  const pumpNames = labelHider(world, (t) => /^冷冻水泵|^冷却水泵|^冷冻泵进水管|^冷却泵出水管/.test(t));
  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  let T = 0, lastT = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, old = on && OLD(), fx = on && fxNow(), t = fx ? LIB.fxT : 0;
    c5.tick(on); // 本条里收起 main.js 那个实心的 5# 柜，换成能开门的这台；离开本条放回去
    pumpNames(on && camIn('p7hdr'));
    // 方式一 ②：第 1 站看 5# 柜门（关着），第 2 站开门看柜里的启动器和空导轨（stages[2].doors 是空的，这里按站开关门）
    const wantDoor = old && LIB.stage === 2 ? camIn('p7oIn') : null;
    if (wantDoor !== null && wantDoor !== door5) X.toggle(C5, wantDoor);
    door5 = wantDoor;
    lastT = t;
    guide.tick(dt);
    // ③ 读数（时间线 TL 在 a7-fx.js；全显示时 t ≥ dur，都是放完的值）
    const kVs = fx ? span(t, ...TL.hz) : 0, kV = kVs; // 变频器输出连续降（屏幕两位小数）
    const kP = fx ? span(t, ...TL.pump) : 0;
    const kD = fx ? span(t, ...TL.dt) : 0;
    const hzV = Math.round(50 - 10 * kV), hzP = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD;
    const setOn = fx && t >= TL.set[0] && t < TL.set[1], setHz = fx && t >= TL.set[0] ? 40 : 50;
    plan.fxFlow = 1 - 0.2 * kP;
    // 方式一：1#、2# 泵原来的启动器，拆的那一步往外拔出来、往下落，然后收起；不在本条时放回原位
    c5.starters.forEach((g, i) => {
      const u = i < 2 && on ? uRm : 0;
      g.position.set(0, -0.1 * u * u, 0.32 * u);
      g.visible = u < 0.999;
    });
    if (on) {
      const st = LIB.stage, done = st >= 5 || has('vgo'); // 调试完、在看效果：泵已经是变频的
      setTag(pumpTag, pumpText(fx ? hzP : 50, st === 5 && kP > 0, has('p7Pow') ? (kP >= 1 ? '27 kW ↓ 约 10%' : `${Math.round(30 - 3 * kP)} kW`) : '', fx), hzP >= 49);
      pumpTag.element.classList.toggle('tag-cmd', fx && hzP < 49);
      setTag(dtTag, dtText(dT, fx), dT < 3);
      const moving = fx && inSpan(LIB, M, TL.dt);
      dtTag.element.classList.toggle('tag-a3moving', moving);
      dtTag.element.classList.toggle('tag-a3hot', inSpan(LIB, M, TL.hot)); // ③ 第 2 步：温差牌放大
      // 两支温度传感器的名字牌：③ 里换成实时读数（回水那支跟着升，正在变时外圈闪），出了 ③ 换回原来的名字
      SENS.forEach((sn) => {
        const el = sn.g.userData.tag?.element;
        if (!el) return;
        const h = fx ? (sn.k === 'CS' ? '冷冻供水 <b>7.0 ℃</b>' : `冷冻回水 <b>${(7 + dT).toFixed(1)} ℃</b>${moving ? ' ↑' : ''}`) : el.dataset.a7orig;
        if (el.innerHTML !== h) el.innerHTML = h;
        el.classList.toggle('tag-a3moving', moving && sn.k === 'EV');
      });
      for (const [tg, hz] of [[vfdFxO, null], [vfdFxN, null]]) void hz, setTag(tg, vfdFxText(Math.round(50 - 10 * kVs), setHz), false);
      vfdFxO.element.classList.toggle('tag-cmd', setHz < 50), vfdFxN.element.classList.toggle('tag-cmd', setHz < 50);
      const text = (i) => (done ? vfdText(i, fx ? hzV : 50, hzV < 49 ? '降频' : st === 4 ? '调试完成' : '') : vfdNew(i));
      for (const list of [vfds, vfds5]) list.forEach((g, i) => setTag(g.userData.label, text(i)));
      // 柜子「点击开门」牌：镜头在冷冻泵、总管或 ⑥ 时收起；5# 柜那块和「原有启动回路」牌、柜里的说明牌挨着，这几站也收起
      const away = onPumps() || camIn('p7hdr') || st === 6;
      vc.tag.userData.pieceVis = !away;
      C5.tag.userData.pieceVis = !away && !has('p7Fix') && !atC5() && !camIn('p7oDoor');
      // 柜门转换开关（调试那一步从「手动」转到「自动」）、运行灯（转到自动、变频器带泵跑起来才亮）、变频器屏幕
      knobU = stepIs('vgo') ? Math.min(1, knobU + dt / 1.2) : done ? 1 : 0;
      const powered = old ? has('oVfd') : has('vpw');
      for (const sw of old ? sws5 : sws) (sw.update(dt, { running: knobU > 0.95 && powered }), sw.set(knobU)); // update 会把手柄往挡位上拉，set 放在后面按本条的进度摆
      const L = old ? lcdO : lcdN;
      L.ensure();
      // 变频器屏幕（③ 第 4 步）：485 指令一到，先闪两下「40.00」（收到新的设定），再按减速时间显示输出频率，50.00 连续降到 40.00
      L.arr.forEach((f) => f && f(!powered ? '' : setOn ? (Math.floor((t - TL.set[0]) / 0.2) % 2 ? '' : '40.00') : done && knobU > 0.95 ? (fx ? 50 - 10 * kVs : 50).toFixed(2) : '0.00', powered ? 'Hz' : ''));
      // 方式一：温度传感器线在顶板上那一段，镜头在 5# 柜前时先收起（共用部分每帧先按步骤键开好，这里再关）
      if (old && (atC5() || camIn('p7oDoor'))) for (const o of oRuns) o.visible = false;
    }
    lcdN.sync(), lcdO.sync();
    for (const [tg, cab] of psuTags) if (on && cab.t < 0.85) tg.userData.hidden = true;
    const hideMains = on && westView();
    if (hideMains || mainsHid) {
      mains ??= findMains();
      for (const m of mains) m.visible = !hideMains;
      mainsHid = hideMains;
    }
    GLOW.opacity = 0.2 + 0.3 * (0.5 + 0.5 * Math.sin(T * 5));
    SPOT.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(T * 5));
    // 光点：③ 第 3 步全局温度读数沿 485 线 → FQ24（单程，接线不画弧线），第 4 步 FQ24 → 1# → 2# 变频器（单程，前半段到 1#、后半段到 2#）；
    //   ④ 传感器线接好那一步温度读数一路跑回柜子，接 485 那一步 FQ24 ↔ 变频器来回跑
    const playing = on && playing7();
    const wired = on && (stepIs('tSw') || stepIs('otw')), w = (T % 2.6) / 2.2;
    const sen3 = playing && t > TL.sen[0] && t < TL.sen[1] + 0.3 ? (t - TL.sen[0]) / (TL.sen[1] - TL.sen[0]) : null;
    const sen = (f, i) => f(sen3 !== null ? sen3 * 1.3 - i * 0.15 : wired && w <= 1 ? w - i * 0.12 : null);
    senDots.forEach((ds) => ds.forEach((f, i) => (on && !old ? sen(f, i) : f(null))));
    senDotsO.forEach((ds) => ds.forEach((f, i) => (old ? sen(f, i) : f(null))));
    const tune = on && (stepIs('v485') || stepIs('o485')), u = (T % 1.6) / 0.8 <= 1 ? (T % 1.6) / 0.8 : 2 - (T % 1.6) / 0.8;
    const v4 = playing && t > TL.vfd[0] && t < TL.vfd[1] + 0.05 ? Math.min(1, (t - TL.vfd[0]) / (TL.vfd[1] - TL.vfd[0])) : null;
    const cmd = (f, j) => f(v4 !== null ? (j ? (v4 > 0.5 ? (v4 - 0.5) * 2 : null) : Math.min(1, v4 * 2)) : tune ? u : null);
    cmdDots.forEach((f, j) => (on && !old ? cmd(f, j) : f(null)));
    cmdDotsO.forEach((f, j) => (old ? cmd(f, j) : f(null)));
    flowArc(dt, playing && t > TL.flow[0] && t < TL.flow[1] ? 1 : 0, X.camera);
    if (on && wide7()) pumpTag.userData.hidden = true; // 全局里只挂两头的位置牌
    row.tick(dt, mode);
  }

  // region：冷冻泵、总管（只留水泵这一段，在原有电动阀那里断开）、配电室 5# 柜（原有启动回路）。4# 柜（画的是已有变频器的柜子）不留，虚化
  const HDRS = [];
  for (const [zc, xs] of [[Z.CS, [[-8.0, -4.8], [-4.0, -2]]], [Z.EV, [[-8.4, -2]]]]) for (const [x0, x1] of xs) HDRS.push([[x0, 2.7, zc - 0.15], [x1, 3.2, zc + 0.15], [SUP, RET]]);
  return { plan, tick, region: ['pumps', ...HDRS, [[-20.1, 0, -0.38], [-19.3, 2.7, 0.6]]] };
}
