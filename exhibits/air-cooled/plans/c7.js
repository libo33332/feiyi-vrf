// 方案库 · 风冷热泵 · 中投资 · 第 7 条「定频泵增加变频器」（原文第 129 行，10%*30%：FQ24 每2台水泵一个；进回水温度+变送器 每个水系统一套；变频柜 常用水泵对应一个）。
// 网址 ?lib=7，方案号 14。2026-11-12 01-2 号窗口，照 01 的 plans/a7.js 和 04 的 plans/p1.js（定频泵加变频器两种装法）改到 03 的屋面上。画面为主（v2）。
// 故事：① 屋面两台冷冻水泵（1# 用、2# 备）原来是定频的，工频 50 Hz 直接启动、一直满转；供回水温差只有约 2.5 ℃，水量过大 → 水泵柜是客户原有的工频启动柜 →
//   ② 推荐：变频器 × 1（常用泵对应一个）+ FQ24 × 1（每 2 台水泵一个：485 管 1# 的变频器，启停线管 2# 备用泵）+ 75W开关电源 + 两支温度传感器 →
//   ③ 节能：温度传感器测到温差偏小 → FQ24 让变频器 50 → 40 Hz → 1# 泵转慢、温差回到约 4.5 ℃ → ④ 预设场景 + 照施工顺序一步步装 → ⑤ 水泵、水系统、常用泵按填的数加减（c7-row.js）。
// 两种装法（plan.ways）：
//   方式一 old「原有柜子里加装」：打开原有水泵柜（工频启动柜，不贴飞奕标，c7-cab.js），拆掉 1# 泵的启动器（接触器 + 热继电器），原位装变频器；下排空导轨卡 FQ24 + 75W开关电源；
//     485 线接变频器，启停线（蓝）接 2# 泵接触器的线圈；柜门加一个转换开关；温度传感器的线拉进这个柜。
//   方式二 new「新加变频柜」：原有水泵柜西边挨着放一台新变频柜（门上贴飞奕标，正面和水泵柜齐平、排成一排；门往西开，开着不挡水泵柜），再装变频器、FQ24、75W开关电源；
//     电源从水泵柜原有 1# 回路引来，变频器出线接 1# 泵电机，FQ24 的启停线拉到水泵柜接 2# 泵接触器；温度传感器的线拉回新变频柜。
// 这一条自己画：工频启动柜（c7-cab.js，在 lib-ac.js 原有水泵柜 LPC 的位置，本条里把 LPC 收起）、两支温度传感器（位置和 lib-ac.js 的 tS / tR 一样）、新变频柜、读数牌。
//   不借用别的条的件（lib-ac.js 的 PUMP_S 不用加 14），只用 ctx 里的工具和位置数据。
// 台数算法只写在 COUNT（2026-11-12 大脑：FQ24 先照右边配置清单算 ⌈水泵（含备用）÷ 2⌉，用户定了只改这一处）。现场 2 台泵：⌈2 ÷ 2⌉ = ⌈1 ÷ 2⌉ = 1，两种算法一样。
// 原文没写上云：画 FQ24 在本地按温差调频；温度传感器怎么接进 FQ24 原文没写，只在接线那一步的牌子上标「接法待核」。
// 数字（50 → 40 Hz、温差 2.5 → 4.5 ℃、7.5 → 6.75 kW）都是教学示意，不是实测；6.75 kW 按原文「水泵自己省 10%」算。
// 2026-11-18 晚（bbx-03b）照 01 小投资第 3 条 11-18 定型的做法改（plan.std18）：
//   ③ 改成点着翻的 6 步（plans/c7-fx.js）：问题 → 温度传感器量到 → 温差经 485 线到 FQ24 → 变频器调整（新加的变频器，单独一步）→ 冷冻泵少出力 → 结果；
//     原文没写上云，不画云；485 都是线亮 + 光点贴线跑。
//   ④ 第 1 步总览「要装 2 处」（安装位浅蓝一亮一暗、编号牌做气泡）；之后「第 N 处｜…」，最后「2 处都装好」调试；FQ24、75W开关电源照第 1 条卡装，新变频柜落位后闪两下。
import { pipe, SUP, RET } from '../kit/equipment.js';
import { Parts, decal, FONT, duct, rail, pumpStation, lcd, tray, terminals, dashedBox } from './c7-parts.js';
import { mountStarterCab, SCAB } from './c7-cab.js';
import { mountC7Row, PUMP_MAX, SYS_MAX, rowCabs } from './c7-row.js';
import { span } from '../fx-steps.js';
import { FX_TABLE } from '../plan-fx-table.js';
import { TL, S7, fx7, fx7Way, inSpan, camAt } from './c7-fx.js';
import { createGuide } from '../fx-guide.js';

export const META = { mode: 14, name: '风冷热泵 · 定频泵增加变频器', products: ['FQ24', '变频器', '温度传感器'] };

// 台数算法只写在这里（右边配置清单的算法：原文「每2台水泵一个」= ⌈水泵台数 ÷ 2⌉，水泵台数含备用）
export const COUNT = (v) => ({
  fq: Math.ceil(v.pumps / 2), // FQ24：每 2 台水泵一个
  vfd: v.duty, // 变频器（变频柜）：常用水泵对应一个
  sens: v.systems * 2, // 进回水温度 + 变送器：每个水系统一套 = 进、回水各 1 支
});
const PRESET = { pumps: 2, duty: 1, systems: 1 }; // 屋面现场：冷冻水泵 2 台（1# 用、2# 备），一个水系统

export default function planC7(ctx) {
  const { X, THREE, LIB, item, anim, world, door, libPiece, tagLib, ROOF, PUMPS, PXS, PZ, VIEW, V, cabBox, ptBox, union, box3, pulse, SIG, GREEN, DOT, TG, S_AT, R_AT } = ctx;
  const WR = ctx.WIRE_R ?? 0.007;
  // 本条自己画的线（11-18 照 01 第 1 条）：用 ctx.wire（横平竖直、圆弧拐角、哑光皮）——照 01 标准的条在 ④ 接这根线的那一步一根根长出来（lib-ac.js 的 growWire）；485 绿线带一点自发光
  const pipeW = (parent, pts, r, col) => (ctx.wire ? ctx.wire(parent, pts, r, col, { glow: col === GREEN ? 0.5 : 0 }) : pipe(parent, pts, r, col));
  const M = META.mode, ME = [M];
  const L = ctx.loc ?? ((a, b) => `${a}<br>${b}`), RF = ctx.RF ?? '屋面';
  const V3 = THREE.Vector3;
  const N0 = COUNT(PRESET);
  const DARK = '#2b2f33'; // 动力电缆
  const CTRL = '#2f6fd8'; // 启停控制线（FQ24 → 2# 泵接触器线圈）：蓝色细线，和 485 绿线分开
  const PH = ['#e8c22a', '#2fa14a', '#c8302b'];
  const has = (k) => LIB.installed.has(k);
  const OLD = () => LIB.way === 'old';
  const setTag = (t, h, warn) => {
    if (!t) return;
    if (t.element.dataset.h !== h) (t.element.innerHTML = h), (t.element.dataset.h = h);
    if (warn !== undefined) t.element.classList.toggle('tag-warn', !!warn);
  };
  const path = (pts) => {
    const p = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) p.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return p;
  };
  let plan = null;

  // ---------- 现在在哪一块 / 哪一站 / 哪一步（按镜头名、步骤键判断，不按序号） ----------
  const tourI = () => LIB.tourI ?? 0;
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1);
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[stepNow()]?.show?.includes(k);
  const camNow = () => {
    if (LIB.stage === 4) return plan?.steps?.[stepNow()]?.cam ?? null;
    if (LIB.stage === 5) { const c = camAt(LIB, M); if (c) return c; } // ③ 分步演示：这一步的镜头（c7-fx.js）
    const st = plan?.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };
  const camIn = (...k) => k.includes(camNow());
  const fxNow = () => LIB.open && LIB.plan?.mode === M && LIB.stage === 5 && LIB.fx;
  // ③ 时间线 TL 在 plans/c7-fx.js（11-18 改成 6 步点着翻，原来巡看三站 10 秒那套去掉）
  const playing7 = () => fxNow() && LIB.fxT < TL.dur;
  const wide7 = () => playing7() && !!LIB.fxWide;
  const inStep7 = (i) => inSpan(LIB, M, [TL.at[i], TL.at[i + 1]]);
  const local7 = (i) => playing7() && !wide7() && inStep7(i);
  const atVc = () => camIn('c7cab', 'c7cabFx', 'c7door', 'c7vfdN');
  const atSc = () => camIn('c7oIn', 'c7oRow', 'c7oLow', 'c7oFx', 'c7oKm', 'c7km', 'c7vfdO');
  const atCabs = () => atVc() || atSc() || camIn('c7fix', 'c7site', 'c7feed', 'c7oDoor');

  // =====================================================================================================
  // 原有水泵柜（客户原有的工频启动柜，两种装法都有；c7-cab.js。⑤ 里收起）
  //   柜内坐标（SC.inside）：x 往东、y 离地、z 离安装板（柜门朝南）；1#、2# 两路在 x = -0.2 / 0.2，启动器那一排 y 1.1～1.52，下排空导轨 y 0.72
  // =====================================================================================================
  const sc = mountStarterCab(ctx, { modes: ME, show: () => LIB.stage !== 6 });
  const SC = sc.cab;
  const IS = (p) => V(SC, [p[0], p[1], p[2] + SC.inside.position.z]); // 水泵柜内某点 → 世界
  const openS = () => SC.t > 0.85;
  const scbox = (a, b) => new THREE.Box3().setFromPoints([new V3(...V(SC, a)), new V3(...V(SC, b))]);
  const panelNew = sc.addPanel(sc.panelDraw(true, '已改接变频柜')), panelOld = sc.addPanel(sc.panelDraw(true, '已改成变频'));
  const panelNow = () => (OLD() ? (has('oVfd') ? 2 : 0) : has('vmo') ? 1 : 0);
  item(() => LIB.stage !== 6 && panelNow() === 0, ME, sc.panel);
  item(() => LIB.stage !== 6 && panelNow() === 1, ME, panelNew);
  item(() => LIB.stage !== 6 && panelNow() === 2, ME, panelOld);
  const SC_TOP = V(SC, [-0.3, SCAB.h, 0]); // 水泵柜顶（方式二的电源从这里引出去）
  item(() => has('c7Fix') && atCabs() && !atSc(), ME, X.tag(SC.g, L(`${RF} · 原有水泵柜`, '冷冻水泵工频启动 · <b>改造前没有变频器</b>'), [0.3, SCAB.h + 0.35, 0.2], `${TG} tag-warn`));

  // =====================================================================================================
  // 方式一「原有柜子里加装」：全装进原有水泵柜
  // =====================================================================================================
  const SX = SCAB.slots, RAIL = SCAB.rail, VY = SCAB.row[0], ZW = 0.03, F0 = -0.15, PSX = 0.12;
  const psuTags = [];
  const ADDED = []; // ② 推荐产品时跟着一起闪的加装件（75W开关电源，不在 roles 里），plan.blinkMore 交给 lib-ac.js
  const WS = (pts, color = DARK, r = 0.004) => pipeW(SC.inside, pts, r, color);
  // 预设：1# 泵的启动器（要换成变频器的位置）、下排空导轨（装 FQ24 和开关电源）——淡绿半透明框 + 牌子
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false });
  {
    const mk = (size, at) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...size), SPOT);
      m.position.set(...at);
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: '#1f9a50', toneMapped: false })));
      SC.inside.add(m);
      return m;
    };
    item(() => has('o5spot') && camIn('c7oIn') && openS(), ME, mk([0.22, 0.44, 0.02], [SX[0], 1.33, 0.115]), mk([0.5, 0.2, 0.07], [0.0, RAIL, 0.036]),
      X.tag(SC.g, L(`${RF} · 原有水泵柜 1# 回路`, '<b>工频启动器</b>（接触器 + 热继电器）：换成变频器'), [1.15, 1.5, 0.3], `${TG} tag-note`),
      X.tag(SC.g, L(`${RF} · 原有水泵柜下排导轨`, '<b>已有</b>空位：FQ24、75W开关电源装这里'), [1.0, 0.72, 0.3], `${TG} tag-note`),
      X.tag(SC.g, L(`${RF} · 原有水泵柜 2# 回路`, '备用泵的启动器留着'), [1.0, 1.9, 0.3], `${TG} tag-note`));
  }
  // 拆掉 1# 泵原来的启动器（往外拔出来、往下落，然后收起）
  let uRm = 0;
  anim('oRm', ME, (u) => (uRm = u), 1.0);
  item(() => stepIs('oRm') && openS(), ME, X.tag(SC.g, L(`${RF} · 原有水泵柜 1# 回路`, '拆掉<b>接触器 + 热继电器</b>（分路开关、电机线留着）'), [1.1, 1.4, 0.3], `${TG} tag-note`));
  // 变频器（常用泵 1# 一个）：装在拆掉启动器空出来的位置
  const hideDin = (g) => (g.userData.label && (g.userData.label.userData.hidden = true), g);
  const vfdText = (hz, sub) => `1# 泵变频器 <b>${hz} Hz</b>${sub ? ` · ${sub}` : ''}`;
  const vfdS = hideDin(X.din(SC, '变频器', [SX[0], VY], { scale: 1.8, text: ' ', labelAt: [0, 0.5, 0.16] }));
  tagLib(vfdS, 'oVfd', ME);
  vfdS.userData.label = X.tag(SC.inside, '', [SX[0] - 0.2, 1.05, 0.34], TG);
  setTag(vfdS.userData.label, '1# 泵变频器（新加）');
  item(() => has('oVfd') && atSc() && openS(), ME, vfdS.userData.label);
  {
    const xv = SX[0], xr = xv + 0.115;
    item('oVfd', ME,
      ...[-0.018, 0, 0.018].map((dx, k) => WS([[xv + dx, SCAB.qf, ZW], [xv + dx, 1.545 - k * 0.008, ZW], [xr + k * 0.008, 1.545 - k * 0.008, ZW], [xr + k * 0.008, 1.085 - k * 0.007, ZW], [xv - 0.06 + k * 0.02, 1.085 - k * 0.007, ZW], [xv - 0.06 + k * 0.02, VY, ZW]], PH[k], 0.0035)),
      WS([[xv + 0.07, VY, 0.045], [xv + 0.07, 1.045, 0.045]], DARK, 0.007));
  }
  item(() => stepIs('oVfd') && openS(), ME, X.tag(SC.g, L(`${RF} · 原有水泵柜 1# 回路`, '<b>变频器</b>：进线接原分路开关、出线接原电机线'), [1.1, 1.4, 0.3], `${TG} tag-note`));
  // FQ24 × 1（每 2 台水泵一个）+ 75W开关电源：卡在下排空导轨上
  const FQ_NAME = 'FQ24 · 1# 变频器 + 2# 启停';
  let fqO = null, fqN = null; // 两种装法的 FQ24（③ 气泡指它）
  {
    const g = (fqO = hideDin(X.din(SC, 'FQ24', [F0, RAIL - 0.051], { scale: 1, text: ' ', labelAt: [0, 0.14, 0.12] })));
    g.position.z = 0;
    tagLib(g, 'oFq', ME);
    item(() => has('oFq') && atSc() && openS() && !local7(S7.vfd), ME, X.tag(SC.inside, FQ_NAME, [F0 - 0.12, 0.6, 0.14], TG)); // ③ 第 4 步镜头只框变频器，这块在画面下沿外，收起
    const ps = ctx.psu(SC.inside, [PSX, RAIL, 0], { key: 'oFq', schemes: ME, to: [[F0, RAIL - 0.048, 0.03]], labelAt: [0.02, 0.13, 0.13] }); // 牌在电源上方：放下面会和左边的 FQ24 牌叠（11-12 嵌在首页 1100 宽查到）
    if (ps?.tag) psuTags.push([ps.tag, SC]);
    if (ps?.g) ctx.snapAlso?.(ps.g, 'oFq'), ADDED.push(ps.g); // ④ 照第 1 条卡装；② 跟着一起闪
    item('oFq', ME, WS([ps.bottom, [ps.right, ps.bottom[1], 0.045], [ps.right, 1.0, 0.045]])); // 220V：上面的线槽（柜里原有的电源）→ 顺电源右边下来 → 接电源底下的 N L
    item(() => stepIs('oFq') && openS(), ME, X.tag(SC.g, L(`${RF} · 原有水泵柜下排导轨`, 'FQ24 + 75W开关电源 · 220V 取柜里原有的电源'), [1.0, 0.95, 0.3], `${TG} tag-note`));
  }
  // 485 短线（柜里）：FQ24 顶上 → 1# 变频器底下
  const O485 = [[F0 - 0.012, RAIL + 0.051, 0.05], [F0 - 0.012, 0.9, 0.05], [SX[0] - 0.085, 0.9, 0.05], [SX[0] - 0.085, VY, 0.05]];
  item('o485', ME, WS(O485, GREEN, 0.004));
  // 启停线（蓝）：FQ24 顶上 → 往上到启动器下面那根线槽 → 往东 → 沿 2# 启动器东边上去 → 2# 接触器的线圈端子
  const KM2 = sc.km[1];
  const OKM = [[F0 + 0.012, RAIL + 0.051, 0.055], [F0 + 0.012, 0.97, 0.055], [0.37, 0.97, 0.055], [0.37, KM2[1], 0.055], [KM2[0], KM2[1], 0.055]];
  item('oKm', ME, WS(OKM, CTRL, 0.004));
  item(() => stepIs('oKm') && openS(), ME, X.tag(SC.g, L(`${RF} · 原有水泵柜 2# 回路`, 'FQ24 的<b>启停线</b>接 2# 接触器线圈（1# 故障时 2# 顶上）'), [1.1, 1.6, 0.3], `${TG} tag-note`));
  // 柜门加一个转换开关（1# 变频器：手动 / 停止 / 自动）
  const swS = pumpStation(SC.pivot, [0.3, 0.52, 0.02], '1# 变频器');
  item('oSw', ME, swS.g);
  item(() => stepIs('oSw'), ME, X.tag(SC.g, L(`${RF} · 原有水泵柜门`, '加<b>转换开关</b>：手动 = 柜门本地 · 自动 = FQ24 调频'), [1.0, 0.75, 0.4], `${TG} tag-note`));
  const RULE = `<b>变频器 × ${N0.vfd}</b> · 常用水泵对应一个<br><b>FQ24 × ${N0.fq}</b> · 每 2 台水泵一个`;
  item(() => LIB.stage === 3 && OLD() && camIn('c7oIn') && openS(), ME, X.tag(SC.g, L(`${RF} · 客户原有的水泵柜`, '变频器、FQ24 都装进来 · 不另加柜子'), [1.15, 2.05, 0.3], `${TG} tag-note`));
  item(() => has('c7RuleO') && camIn('c7oIn') && openS(), ME, X.tag(SC.g, `${RULE}<br><b>75W开关电源 × 1</b> · 装 FQ24 的柜子一个（装在水泵柜里）`, [1.35, 1.55, 0.3], `${TG} tag-rule`));

  // =====================================================================================================
  // 方式二「新加变频柜」：原有水泵柜西边挨着（留 3 cm），正面齐平、排成一排；门朝南、合页在西（门往西开，开着不挡水泵柜）
  //   柜子局部坐标：x 往东、y 往上、z 往南
  // =====================================================================================================
  const VC = { w: 0.8, h: 2.0, d: 0.55 };
  VC.x = SCAB.x - SCAB.w / 2 - 0.03 - VC.w / 2;
  VC.z = SCAB.z + SCAB.d / 2 - VC.d / 2;
  const vc = X.cabinet({ fly: true, at: [VC.x, ROOF, VC.z], w: VC.w, h: VC.h, d: VC.d, plate: ['新增', '变频柜'], name: '新增变频柜', near: true, rails: [0.39] }); // 柜里有 FQ24：门上贴飞奕标
  door('vfdc', vc);
  item(() => (has('vcBox') || has('vc')) && LIB.stage !== 6, ME, vc.g);
  const ZI = -VC.d / 2 + 0.06; // 柜内走线的 z（安装板前 3 cm）
  const IW = (pts, color = DARK, r = 0.008) => pipeW(vc.g, pts, r, color);
  const at = (lx, y) => V(vc, [lx, y, ZI]);
  const COPPER = '#c9824a', LUG = [-0.04, 0, 0.04];
  {
    const P = new Parts();
    duct(P, [-0.375, 0.1], [-0.335, 1.9], 0, 0.04);
    duct(P, [0.335, 0.1], [0.375, 1.9], 0, 0.04);
    duct(P, [-0.33, 0.62], [0.33, 0.68], 0, 0.04);
    rail(P, [-0.32, 0.32], 0.405, 0); // FQ24、开关电源那根导轨
    P.block([-0.3, 0.05, 0.0], [-0.06, 0.07, 0.012], COPPER, 'metal'); // 接地铜排
    P.build(vc.inside);
    terminals(vc.inside, [-0.3, 0.3], 0.2);
    const brk = new THREE.Group();
    vc.inside.add(brk);
    const B = new Parts();
    B.block([-0.075, 1.56, 0], [0.075, 1.8, 0.09], '#3d4247');
    B.block([-0.064, 1.62, 0.09], [0.064, 1.74, 0.1], '#545a60');
    B.box([0, 1.695, 0.112], [0.026, 0.04, 0.024], '#1d1f22');
    B.box([0, 1.64, 0.1006], [0.08, 0.012, 0.001], '#e9ebec');
    for (const y of [1.548, 1.812]) for (const x of LUG) B.box([x, y, 0.05], [0.02, 0.022, 0.026], COPPER, 'metal');
    B.build(brk);
    decal(brk, 0.09, 0.022, [0, 1.528, 0.0905], (c, W, H) => {
      c.fillStyle = '#f2f4f5'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a3036'; c.font = `bold ${H * 0.6}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('QF 进线 380V', W / 2, H / 2 + 1);
    }, { px: 192 });
    item('vc', ME, brk);
  }
  const vfdN = hideDin(X.din(vc, '变频器', [0, 0.95], { scale: 2.4, text: ' ', labelAt: [0, 0.56, 0.16] }));
  tagLib(vfdN, 'vc', ME);
  vfdN.userData.label = X.tag(vc.inside, '', [-0.28, 1.45, 0.16], TG);
  setTag(vfdN.userData.label, '1# 泵变频器（新加）');
  item(() => has('vc') && atVc() && vc.t > 0.85, ME, vfdN.userData.label);
  // 断路器下口 → 变频器底下的进线端子：三根相色线从断路器下来，沿变频器东边下去，在底下拐进端子
  item('vc', ME, ...LUG.map((lx, k) => IW([[lx, 1.548, ZI], [lx, 1.5 - k * 0.012, ZI], [0.19 + k * 0.012, 1.5 - k * 0.012, ZI], [0.19 + k * 0.012, 0.88 - k * 0.018, ZI], [-0.07 + k * 0.025, 0.88 - k * 0.018, ZI], [-0.07 + k * 0.025, 0.95, ZI]], PH[k], 0.0045)));
  // 电源进线（柜顶东头 → 断路器上口），电机出线（变频器底下 → 西边线槽 → 柜底出去）
  const PW_LX = 0.3;
  item('vpw', ME, IW([[PW_LX, VC.h, ZI], [PW_LX, 1.9, ZI], [0.06, 1.9, ZI]], DARK, 0.016), ...LUG.map((lx, k) => IW([[0.06, 1.9, ZI], [0.04 - k * 0.004, 1.9 - k * 0.006, ZI], [lx, 1.87, ZI], [lx, 1.812, ZI]], PH[k], 0.006)));
  const MO_LX = -0.355;
  item('vmo', ME, IW([[0.07, 0.95, ZI], [0.07, 0.83, ZI], [MO_LX, 0.83, ZI], [MO_LX, 0.0, ZI]], DARK, 0.012));
  // FQ24 × 1 + 75W开关电源
  const G0 = -0.2;
  {
    const g = (fqN = hideDin(X.din(vc, 'FQ24', [G0, 0.4], { scale: 0.9, text: ' ', labelAt: [0, 0.14, 0.12] })));
    tagLib(g, 'vfq', ME);
    item(() => has('vfq') && atVc() && vc.t > 0.85 && !local7(S7.vfd), ME, X.tag(vc.inside, FQ_NAME, [G0 - 0.08, 0.3, 0.14], TG));
    const ps = ctx.psu(vc.inside, [0.22, 0.44, 0], { key: 'vfq', schemes: ME, to: [[G0 + 0.01, 0.4, 0.02]], labelAt: [0, 0.11, 0.13] }); // 牌在电源上方，不和 FQ24 牌叠
    if (ps?.tag) psuTags.push([ps.tag, vc]);
    if (ps?.g) ctx.snapAlso?.(ps.g, 'vfq'), ADDED.push(ps.g);
    item('vfq', ME, pipeW(vc.inside, [ps.bottom, [0.34, ps.bottom[1], ps.bottom[2]]], 0.004, DARK)); // 220V：东边线槽 → 电源底下的 N L
  }
  // 485（柜里）：FQ24 顶上 → 变频器底下
  const V485 = [[G0 - 0.015, 0.485, ZI], [G0 - 0.015, 0.8, ZI], [-0.06, 0.8, ZI], [-0.06, 0.95, ZI]];
  item('v485', ME, IW(V485, GREEN, 0.004));
  // 柜门操作单元（转换开关），出厂就装在门上
  const swN = pumpStation(vc.pivot, [0.4, 0.72, 0.02], '1# 变频器');
  // 预设：地上一块淡绿半透明的底 + 和柜子一样大的绿色虚线框 + 牌子
  const GLOW = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const site = new THREE.Mesh(new THREE.PlaneGeometry(VC.w + 0.2, VC.d + 0.2), GLOW);
  site.rotation.x = -Math.PI / 2;
  site.position.set(VC.x, ROOF + 0.02, VC.z);
  world.add(site);
  item('c7Site', ME, site, dashedBox(world, [VC.x - VC.w / 2, ROOF + 0.02, VC.z - VC.d / 2], [VC.x + VC.w / 2, ROOF + VC.h, VC.z + VC.d / 2]));
  item(() => has('c7Site') && atCabs(), ME, X.tag(world, L(`${RF} · 原有水泵柜西边`, '<b>预留</b>：新变频柜放这里，排成一排'), [VC.x - 0.2, ROOF + VC.h + 0.3, VC.z], `${TG} tag-note`));
  item(() => stepIs('vcBox'), ME, X.tag(vc.g, L(`${RF} · 原有水泵柜西边`, '先放<b>空柜</b>（线槽、导轨、端子排）· 门上贴飞奕标'), [0, VC.h + 0.3, 0.3], `${TG} tag-note`));
  // 柜外的线（世界坐标）。电源：水泵柜顶（原有 1# 回路）→ 往上 → 往西到新变频柜顶东头 → 往下进柜
  const pwTop = at(PW_LX, VC.h), FY = ROOF + 2.45;
  item('vpw', ME, pipeW(world, [SC_TOP, [SC_TOP[0], FY, SC_TOP[2]], [pwTop[0], FY, SC_TOP[2]], [pwTop[0], FY, pwTop[2]], pwTop], 0.02, DARK), tray(world, { axis: 'x', from: pwTop[0] - 0.1, to: SC_TOP[0] + 0.1, y: FY - 0.05, at: SC_TOP[2], width: 0.16, ceil: FY + 0.3 }));
  item(() => has('vpw') && stepIs('vpw'), ME, X.tag(world, L(`${RF} · 水泵柜 → 新变频柜`, '电源取水泵柜原有 1# 回路'), [(SC_TOP[0] + pwTop[0]) / 2, FY + 0.3, SC_TOP[2]], `${TG} tag-note`));
  // 电机线：新变频柜底下 → 沿屋面往北到 z 1.92 → 往西到 1# 泵 → 上到电机（电机在泵的北头；模型加载完从北往南求交找电机尾部，照 main.js）
  const P1 = PUMPS[0], moBot = at(MO_LX, 0.0);
  const motor = (mz) => [[moBot[0], ROOF + 0.03, moBot[2]], [moBot[0], ROOF + 0.03, 1.92], [P1.x + 0.08, ROOF + 0.03, 1.92], [P1.x + 0.08, ROOF + 0.03, 2.25], [P1.x + 0.08, ROOF + 0.4, 2.25], [P1.x + 0.08, ROOF + 0.4, mz]];
  P1.ready?.then(() => {
    try {
      P1.g.updateMatrixWorld(true);
      const ray = new THREE.Raycaster(new V3(P1.x + 0.08, ROOF + 0.4, 0), new V3(0, 0, 1));
      const hit = ray.intersectObject(P1.g, true)[0];
      item('vmo', ME, pipeW(world, motor(hit ? hit.point.z + 0.005 : 2.45), 0.016, DARK));
    } catch (err) {
      console.warn('方案库 c7：电机线没画出来', err);
    }
  });
  item(() => has('vmo') && stepIs('vmo'), ME, X.tag(world, L(`${RF} · 新变频柜 → 1# 泵`, '电机线接 1# 泵电机'), [(VC.x + P1.x) / 2, ROOF + 0.6, 1.92], `${TG} tag-note`));
  // FQ24 的启停线（蓝）：FQ24 顶上 → 柜里西边上到柜顶 → 往东到水泵柜顶 → 沿水泵柜里西边线槽下来 → 进线开关下面那根线槽往东 → 2# 接触器线圈
  {
    const CTL_LX = -0.32, z2 = ZI + 0.012;
    const t0 = V(vc, [CTL_LX, VC.h, z2]), k5 = IS([-0.435, SCAB.h, 0.05]);
    item('vkm', ME,
      IW([[G0 + 0.01, 0.485, z2], [G0 + 0.01, 0.53, z2], [CTL_LX, 0.53, z2], [CTL_LX, VC.h, z2]], CTRL, 0.004),
      pipeW(world, [t0, [t0[0], ROOF + 2.3, t0[2]], [k5[0], ROOF + 2.3, t0[2]], [k5[0], ROOF + 2.3, k5[2]], k5], WR, CTRL),
      WS([[-0.435, SCAB.h, 0.05], [-0.435, 1.765, 0.05], [0.3, 1.765, 0.05], [0.3, KM2[1], 0.05], [KM2[0], KM2[1], 0.05]], CTRL, 0.004));
    item(() => stepIs('vkm') && openS(), ME, X.tag(SC.g, L(`${RF} · 新变频柜 → 原有水泵柜 2# 回路`, 'FQ24 的<b>启停线</b>接 2# 接触器线圈（2# 照旧工频）'), [1.1, 1.6, 0.3], `${TG} tag-note`));
  }
  item(() => has('c7Rule') && atVc() && vc.t > 0.85, ME, X.tag(vc.g, `${RULE}<br><b>75W开关电源 × 1</b> · 装 FQ24 的柜子一个`, [-1.15, 1.1, 0.3], `${TG} tag-rule`));

  // =====================================================================================================
  // 两种装法都有的：温度传感器、读数牌、调试
  // =====================================================================================================
  // 温度传感器（产品库模型）：供水（出水）总管、回水总管各一支，位置和 lib-ac.js 的 tS / tR 一样（那两支只给第 4～6 条，本条自己建一套）
  const SENS = [[S_AT, '供水', '温度传感器 · 供水（出水）总管'], [R_AT, '回水', '温度传感器 · 回水总管']].map(([p, short, name]) => {
    const g = libPiece('温度传感器', 'tS', ME);
    delete g.userData.key; // 装在管上，不照导轨那样「挂上沿 → 压卡扣」（kit 自己的落下动画照旧）
    g.position.set(...p);
    g.add(X.product('温度传感器', 1.4));
    g.userData.lift = 0.3;
    g.userData.tag = X.tag(g, name, [0, 0.55, 0]);
    return { p, short, g, exit: [p[0], p[1] + 0.32, p[2]] };
  });
  const RY = ROOF + 0.045;
  // 两支的线先落到屋面：供水那支沿 z 1.84 往东、回水那支沿 z 4.3 往东，到柜子下面再拐进柜底
  const toRoof = (i, dz) => {
    const [ex, ey, ez] = SENS[i].exit;
    return i === 0
      ? [[ex, ey, ez], [ex, ey, ez + 0.18], [ex, RY, ez + 0.18], [ex, RY, 1.84 + dz]]
      : [[ex, ey, ez], [ex + 0.2, ey, ez], [ex + 0.2, RY, ez], [ex + 0.2, RY, 4.3 + dz]];
  };
  // 方式一：进原有水泵柜（柜底 → 沿柜里东边线槽上来 → 接 FQ24 顶上）
  const SIN = [0.385, 0.397];
  const sIn = (i) => [[SIN[i], 0.02, 0.05], [SIN[i], 0.86 - i * 0.015, 0.05], [F0 + 0.024 + i * 0.008, 0.86 - i * 0.015, 0.05], [F0 + 0.024 + i * 0.008, RAIL + 0.051, 0.05]];
  const oRoute = (i) => {
    const r = toRoof(i, i * 0.012), last = r[r.length - 1], e = IS([SIN[i], 0.02, 0.05]);
    return [...r, [e[0], RY, last[2]], [e[0], RY, e[2]], e, ...sIn(i).slice(1).map(IS)];
  };
  // 方式二：进新变频柜（柜底 → 沿柜里东边线槽上来 → 接 FQ24 顶上）
  const NIN = [0.345, 0.357];
  const nIn = (i) => [[NIN[i], 0.02, ZI], [NIN[i], 0.58 - i * 0.012, ZI], [G0 + 0.025 + i * 0.008, 0.58 - i * 0.012, ZI], [G0 + 0.025 + i * 0.008, 0.485, ZI]];
  const nRoute = (i) => {
    const r = toRoof(i, i * 0.012), last = r[r.length - 1], e = V(vc, nIn(i)[0]);
    return [...r, [e[0], RY, last[2]], [e[0], RY, e[2]], e, ...nIn(i).slice(1).map((p) => V(vc, p))];
  };
  const oPts = [0, 1].map(oRoute), nPts = [0, 1].map(nRoute);
  item('otw', ME, ...oPts.map((p) => pipeW(world, p, WR, GREEN)));
  item('tSw', ME, ...nPts.map((p) => pipeW(world, p, WR, GREEN)));
  const WIRE_NOTE = L(`${RF} · 总管 → 装 FQ24 的柜子`, '温度传感器的 <b>485 线</b>接 FQ24（原文没写怎么接，待核）');
  item(() => (stepIs('otw') || stepIs('tSw')), ME, X.tag(world, WIRE_NOTE, [-1.0, ROOF + 0.9, 1.84], `${TG} tag-note`));

  // 读数牌：1#、2# 泵合成一块（放在两台中间上方）；③ 里功率也写进这一块
  const pumpTag = X.tag(world, '', [(PXS[0] + PXS[1]) / 2, ROOF + 1.6, PZ + 0.3], TG);
  const pumpText = (hz, vfd, kw) => `${RF} · 冷冻水泵｜1# <b>${hz} Hz</b> ${vfd ? (hz < 49 ? '变频 ↓' : '变频') : '定频（工频直接启动）'}${kw ? ` · <b>${kw}</b>（示意）` : ''} · 2# 备用`;
  setTag(pumpTag, pumpText(50, false), true);
  item('c7Hz', ME, pumpTag);
  // 温差牌（11-18 照 01 第 3 条）：温差条跟着读数变长，变了以后旧值划掉写在前面
  const old_ = (v) => `<s class="a3old">${v}</s> → `;
  const dtText = (dT) => { const up = dT >= 2.55; return `${RF} · 供、回水总管｜供水 7 ℃ → 回水 ${up ? old_('9.5') : ''}<b>${(7 + dT).toFixed(1)} ℃</b><br>温差 <span class="a3dt"><i style="width:${Math.round((Math.min(5, dT) / 5) * 100)}%"></i></span>${up ? old_('2.5') : ''}<b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? '偏小，水量过大' : '合适，水量够用'}`; };
  const DT_AT = [S_AT[0] + 1.6, S_AT[1] + 0.75, S_AT[2]];
  const dtTag = X.tag(world, '', DT_AT, TG);
  setTag(dtTag, dtText(2.5), true);
  item('c7Dt', ME, dtTag);
  // 「这里装」「配套原则」两种牌只在看总管、水泵的那几站出（11-12 嵌在首页里查到：看柜子那几站它们也在，被框边切掉、压在柜子的牌上）
  const atHdr = () => camIn('c7hdr', 'c7pumps');
  item(() => has('c7Slots') && atHdr(), ME, ...SENS.map((s) => X.tag(world, L(`${RF} · ${s.short}总管`, '<b>这里</b>装温度传感器'), [s.p[0], s.p[1] + 0.5, s.p[2]], `${TG} tag-note`)));
  const ruleAt = [R_AT[0] + 1.6, R_AT[1] + 0.9, R_AT[2]];
  item(() => has('c7RuleSen') && camIn('c7hdr'), ME, X.tag(world, `<b>温度传感器 × ${N0.sens}</b> · 每个水系统一套<br>供水、回水总管各一支`, ruleAt, `${TG} tag-rule`));
  const GO = L(`${RF} · 调试`, '上下限 30～50 Hz，转换开关打到自动：FQ24 在本地按温差调频');
  item(() => has('vgo') && LIB.stage === 4 && !OLD(), ME, X.tag(vc.g, GO, [-1.15, 1.45, 0.3], `${TG} tag-note`));
  item(() => has('vgo') && LIB.stage === 4 && OLD(), ME, X.tag(SC.g, GO, [1.1, 1.45, 0.4], `${TG} tag-note`));
  // ③ 牌子：第 3 步 FQ24 收到温差（气泡顶在 FQ24 上）、第 4 步变频器设定 / 输出（气泡顶在变频器上，变频器不发光）、第 1 步全局两头的位置牌
  const fqTagO = item(() => local7(S7.sen) && OLD() && LIB.fxT >= TL.fq, ME, X.tag(SC.g, `${RF} · 原有水泵柜下排导轨｜<b>FQ24</b>：温差 2.5 ℃ 偏小 → 降到 40 Hz`, [1.1, 1.3, 0.3], `${TG} tag-cmd`));
  const fqTagN = item(() => local7(S7.sen) && !OLD() && LIB.fxT >= TL.fq, ME, X.tag(vc.g, `${RF} · 新变频柜｜<b>FQ24</b>：温差 2.5 ℃ 偏小 → 降到 40 Hz`, [-1.15, 1.35, 0.3], `${TG} tag-cmd`));
  const vcmdO = item(() => local7(S7.vfd) && OLD(), ME, X.tag(SC.g, '', [1.1, 1.3, 0.3], `${TG} tag-cmd`));
  const vcmdN = item(() => local7(S7.vfd) && !OLD(), ME, X.tag(vc.g, '', [-1.15, 1.35, 0.3], `${TG} tag-cmd`));
  item(() => wide7() && inStep7(S7.prob), ME, X.tag(world, `${RF} · 冷冻泵｜1# 定频 <b>50 Hz</b> 满转`, [(PXS[0] + PXS[1]) / 2, ROOF + 1.9, PZ + 0.6], `${TG} tag-warn`));
  item(() => wide7() && inStep7(S7.prob), ME, X.tag(SC.g, `${RF} · 原有水泵柜｜工频直接启动 · 没有变频器`, [0.3, SCAB.h + 0.4, 0.2], `${TG} tag-warn`));
  // 第 3 步：两根传感器线亮起来（叠一根一亮一暗的亮绿，半径 0.01，不加粗），光点贴着线跑
  const GLOW7 = new THREE.MeshBasicMaterial({ color: '#7dffa8', transparent: true, opacity: 0.9, toneMapped: false }); // 别叫 GLOW：下面预留位那块淡绿底已经叫 GLOW
  const glowLine = (pts) => { const m = pipe(world, pts, 0.01, GREEN); m.material = GLOW7; return m; };
  item(() => local7(S7.sen) && OLD(), ME, ...oPts.map(glowLine));
  // ③ 第 4 步「变频器调整」：柜里 FQ24 → 变频器那段短 485 线也叠亮（照 01 第 3 条第 5 步：485 光点贴着亮起来的线跑）
  const glowIn = (parent, pts) => { const m = pipe(parent, pts, 0.0065, GREEN); m.material = GLOW7; m.renderOrder = 7; return m; };
  item(() => local7(S7.vfd) && OLD(), ME, glowIn(SC.inside, O485.map(([x, y, z]) => [x, y, z + 0.002])));
  item(() => local7(S7.vfd) && !OLD(), ME, glowIn(vc.g, V485.map(([x, y, z]) => [x, y, z + 0.002])));
  item(() => local7(S7.sen) && !OLD(), ME, ...nPts.map(glowLine));
  item(() => local7(S7.sen), ME, X.tag(world, L(`${RF} · 总管 → ${'装 FQ24 的柜子'}`, '<b>485 信号线 · 接线</b>：温度读数顺着线送到 FQ24'), [-1.0, ROOF + 0.9, 1.84], `${TG} tag-note`));

  // ---------- 光点 ----------
  const senDotsN = nPts.map((p) => [0, 1, 2].map(() => pulse(SIG, path(p), { color: DOT, r: 0.04 })));
  const senDotsO = oPts.map((p) => [0, 1, 2].map(() => pulse(SIG, path(p), { color: DOT, r: 0.04 })));
  const cmdN = pulse(vc.g, path(V485.map(([x, y, z]) => [x, y, z + 0.01])), { color: DOT, r: 0.014 });
  const cmdO = pulse(SC.inside, path(O485.map(([x, y, z]) => [x, y, z + 0.01])), { color: DOT, r: 0.012 });
  const row = mountC7Row(ctx, { modes: ME, count: COUNT, old: () => OLD() });

  // ---------- ③ 指引（fx-guide.js 气泡；泵、变频器不是飞奕的产品 glow false；画面不蒙白） ----------
  const fxGuide = createGuide(ctx)
    .arrow(() => local7(S7.prob), pumpTag, () => PUMPS[0]?.g, { glow: false })
    .focus(() => playing7() && inStep7(S7.hdr) && LIB.fxT >= TL.hot[0], SENS.map((sn) => sn.g)) // 第 2 步：两支传感器发浅蓝光（隔得远，温差牌不做气泡）
    .arrow(() => local7(S7.sen) && OLD() && LIB.fxT >= TL.fq, fqTagO, () => fqO)
    .arrow(() => local7(S7.sen) && !OLD() && LIB.fxT >= TL.fq, fqTagN, () => fqN)
    .arrow(() => local7(S7.vfd) && OLD(), vcmdO, () => vfdS, { glow: false })
    .arrow(() => local7(S7.vfd) && !OLD(), vcmdN, () => vfdN, { glow: false })
    .arrow(() => local7(S7.slow), pumpTag, () => PUMPS[0]?.g, { glow: false });

  // ---------- ④ 总览「要装 2 处」：安装位浅蓝一亮一暗（ctx.ovSpot，柜里的透过柜门看得见），编号牌做成气泡指着；不闪原有柜子 ----------
  const ovOn = () => LIB.open && LIB.stage === 4 && LIB.plan?.mode === M && LIB.anim?.has('ov');
  const SPOT_M = () => new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const plate = (parent, [x, y, z], [w, h]) => {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), SPOT_M());
    m.position.set(x, y, z); g.add(m); parent.add(g);
    ctx.ovSpot?.(g, { xray: true });
    return g;
  };
  const ringAt = (p) => {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 28, 1, true), SPOT_M());
    m.rotation.z = Math.PI / 2; m.position.set(p[0], p[1] - 0.09, p[2]); g.add(m); world.add(g);
    ctx.ovSpot?.(g, { xray: true });
    return g;
  };
  const SPO = [plate(SC.inside, [SX[0], 1.33, 0.12], [0.22, 0.44]), plate(SC.inside, [0.0, RAIL, 0.05], [0.5, 0.2])]; // 1# 启动器（换变频器）、下排空导轨（FQ24 + 75W）
  const SPN = plate(world, [VC.x, ROOF + VC.h / 2, VC.z + VC.d / 2], [VC.w, VC.h]); // 水泵柜西边新变频柜的位置
  const RINGS = SENS.map((sn) => ringAt(sn.p));
  item(() => ovOn() && OLD(), ME, ...SPO);
  item(() => ovOn() && !OLD(), ME, SPN);
  item(() => ovOn(), ME, ...RINGS);
  const ovCab = item(() => ovOn() && OLD(), ME, X.tag(SC.g, L(`${RF} · 原有水泵柜`, '<b>①</b> 1# 回路换变频器 · 下排导轨 FQ24 + 75W开关电源'), [0, SCAB.h + 0.5, 0.2], `${TG} tag-note`));
  const ovVc = item(() => ovOn() && !OLD(), ME, X.tag(world, L(`${RF} · 原有水泵柜西边`, '<b>①</b> 新变频柜：变频器 + FQ24 + 75W开关电源'), [VC.x, ROOF + VC.h + 0.5, VC.z], `${TG} tag-note`));
  const ovS = SENS.map((sn) => item(() => ovOn(), ME, X.tag(world, L(`${RF} · ${sn.short}总管`, '<b>②</b> 温度传感器'), [sn.p[0], sn.p[1] + 0.8, sn.p[2]], `${TG} tag-note`)));
  fxGuide
    .arrow(() => ovOn() && !LIB.installWide && OLD(), ovCab, () => SPO[0], { glow: false })
    .arrow(() => ovOn() && !LIB.installWide && OLD(), ovCab, () => SPO[1], { glow: false })
    .arrow(() => ovOn() && !LIB.installWide && !OLD(), ovVc, () => SPN, { glow: false })
    .arrow(() => ovOn() && !LIB.installWide, ovS[0], () => RINGS[0], { glow: false })
    .arrow(() => ovOn() && !LIB.installWide, ovS[1], () => RINGS[1], { glow: false });
  ctx.newBox?.('vcBox', vc.g, () => true, 900); // 新变频柜落位后浅蓝闪两下（照 01 挂新飞奕箱那一步）
  // 牌子先写在哪（lib-ac.js 的 locSwap：std18 的条里、不在 ③ 时换字）
  for (const sn of SENS) sn.g.userData.tag && ctx.locSwap?.(sn.g.userData.tag, L(`${RF} · ${sn.short}总管`, '温度传感器'));

  // ---------- 镜头（自动取景） ----------
  const bx = (a, b) => box3(a, b);
  VIEW.c7pumps = () => ({ box: union(bx([PXS[0] - 0.6, ROOF, PZ - 1.0], [PXS[1] + 0.6, ROOF + 1.8, PZ + 1.2]), ptBox(S_AT, 0.45), ptBox(R_AT, 0.45), ptBox(DT_AT, 0.3)), dir: [0.35, 0.5, 1] });
  VIEW.c7fix = () => ({ box: union(cabBox(SC, 0.5), ptBox(V(SC, [0.3, SCAB.h + 0.35, 0.2]), 0.3)), dir: [0.35, 0.3, 1] });
  VIEW.c7site = () => ({ box: union(bx([VC.x - 0.5, ROOF, VC.z - 0.4], [VC.x + 0.5, ROOF + VC.h + 0.4, VC.z + 0.4]), cabBox(SC, 0.1)), dir: [0.2, 0.4, 1] });
  VIEW.c7hdr = () => ({ box: union(ptBox(S_AT, 0.6), ptBox(R_AT, 0.6), ptBox(ruleAt, 0.6), ...SENS.map((s) => ptBox([s.p[0], s.p[1] + 0.5, s.p[2]], 0.9))), dir: [0.3, 0.65, 1], pad: 1.2 }); // 牌子横着有一米来宽，框进来，不然 800 宽时被切
  VIEW.c7cab = () => ({ box: union(cabBox(vc, 0.2), ptBox(V(vc, [-1.15, 1.1, 0.3]), 0.3)), dir: [0.3, 0.12, 1], pad: 1.02 });
  const cbox = (a, b) => new THREE.Box3().setFromPoints([new V3(...V(vc, a)), new V3(...V(vc, b))]);
  VIEW.c7cabFx = () => ({ box: union(cbox([-0.38, 0.25, -0.2], [0.38, 1.7, 0.25]), ptBox(V(vc, [-1.15, 1.35, 0.3]), 0.25)), dir: [0.25, 0.15, 1], pad: 1.02 });
  VIEW.c7door = () => ({ box: union(cabBox(vc, 0.15), ptBox(V(vc, [-1.15, 1.45, 0.3]), 0.4)), dir: [0.18, 0.12, 1], pad: 1.04 });
  VIEW.c7feed = () => ({ box: union(cabBox(vc, 0.6), cabBox(SC, 0.6)), dir: [0.4, 0.45, 1] });
  VIEW.c7motor = () => ({ box: union(cabBox(vc, 0.1), bx([PXS[0] - 0.6, ROOF, 1.7], [VC.x, ROOF + 1.5, PZ + 0.9])), dir: [0.15, 0.85, 1], pad: 1.08 });
  VIEW.c7wires = () => ({ box: union(cabBox(vc, 0.1), cabBox(SC, 0.1), ptBox(S_AT, 0.4), ptBox(R_AT, 0.4)), dir: [0.12, 0.9, 1] });
  VIEW.c7km = () => ({ box: union(scbox([-0.47, 0.9, -0.32], [0.47, 2.6, 0.33]), cbox([-0.4, 1.6, -0.27], [0.4, 2.0, 0.27]), ptBox(V(SC, [1.1, 1.6, 0.3]), 0.3)), dir: [0.35, 0.3, 1], pad: 1.05 });
  // 方式一：原有水泵柜（柜门朝南、合页在西：往柜里看时从南、略偏东看，开着的门不挡）
  VIEW.c7oIn = () => ({ box: union(scbox([-0.47, 0.1, -0.32], [0.47, 2.2, 0.33]), ptBox(V(SC, [1.35, 1.55, 0.3]), 0.5)), dir: [0.3, 0.12, 1], pad: 1.03 });
  VIEW.c7oRow = () => ({ box: union(scbox([-0.45, 0.95, -0.3], [0.42, 1.85, 0.1]), ptBox(V(SC, [1.1, 1.4, 0.3]), 0.28)), dir: [0.25, 0.12, 1], pad: 1.04 });
  VIEW.c7oLow = () => ({ box: union(scbox([-0.45, 0.45, -0.3], [0.42, 1.55, 0.1]), ptBox(V(SC, [1.0, 0.95, 0.3]), 0.28)), dir: [0.25, 0.12, 1], pad: 1.04 });
  VIEW.c7oKm = () => ({ box: union(scbox([-0.45, 0.5, -0.3], [0.47, 1.8, 0.1]), ptBox(V(SC, [1.1, 1.6, 0.3]), 0.32)), dir: [0.25, 0.12, 1], pad: 1.04 });
  VIEW.c7oDoor = () => ({ box: union(cabBox(SC, 0.15), ptBox(V(SC, [1.1, 1.45, 0.4]), 0.35), ptBox(V(SC, [1.0, 0.75, 0.4]), 0.3)), dir: [0.18, 0.12, 1], pad: 1.04 });
  VIEW.c7oWires = () => ({ box: union(cabBox(SC, 0.2), ptBox(S_AT, 0.4), ptBox(R_AT, 0.4)), dir: [0.12, 0.9, 1] });
  VIEW.c7oFx = () => ({ box: union(scbox([-0.45, 0.5, -0.3], [0.42, 1.6, 0.1]), ptBox(V(SC, [1.1, 1.3, 0.3]), 0.28)), dir: [0.25, 0.12, 1], pad: 1.04 });
  // ③ 第 4 步「变频器调整」（11-18 协调窗口复核：原来 c7oFx / c7cabFx 连右边 / 左边那块牌一起框，变频器挤在画面一边、柜顶被演示条切掉）：
  //   只框这台变频器本身（按它现在的外形取包围盒，不按模型里的零件找）+ 头顶留出气泡牌的高度，差不多正对着屏幕看（柜门往西开，从略偏东看不挡）
  const vfdView = (g, cab) => () => {
    const b = new THREE.Box3().setFromObject(g);
    if (b.isEmpty()) return VIEW[cab === vc ? 'c7cabFx' : 'c7oFx']();
    const s = b.getSize(new V3()), c = b.getCenter(new V3());
    b.expandByPoint(new V3(c.x, b.max.y + Math.max(0.12, s.y * 0.45), c.z)); // 头顶的气泡牌（设定 / 输出）
    b.expandByVector(new V3(s.x * 0.35, 0.02, 0));
    return { box: b, dir: [0.12, 0.06, 1], pad: 1.45 }; // 留一圈柜子里的东西，认得出是装在哪个柜里
  };
  VIEW.c7vfdO = vfdView(vfdS, SC);
  VIEW.c7vfdN = vfdView(vfdN, vc);
  VIEW.c7row = row.view;
  // 全局（③ 第 1 步、④ 总览）：屋面上冷冻泵、两支传感器、原有水泵柜（方式二连新变频柜），从南边高处看（屋面上的东西不隔楼板）
  const pumpsBox7 = () => bx([PXS[0] - 0.6, ROOF, PZ - 1.0], [PXS[1] + 0.6, ROOF + 1.8, PZ + 1.2]);
  VIEW.c7wide = () => ({ box: union(pumpsBox7(), ptBox(S_AT, 0.5), ptBox(R_AT, 0.5), cabBox(SC, 0.4), ...(OLD() ? [] : [cabBox(vc, 0.4)])), dir: [0.3, 0.55, 1] });
  VIEW.c7inst0 = () => ({ box: union(VIEW.c7wide().box, ...SENS.map((sn) => ptBox([sn.p[0], sn.p[1] + 0.8, sn.p[2]], 0.4))), dir: [0.3, 0.55, 1], pad: 1.04 });
  VIEW.c7fxS = () => ({ box: union(ptBox(S_AT, 0.6), ptBox(R_AT, 0.6), ptBox(DT_AT, 0.4)), dir: [0.3, 0.6, 1], pad: 1.15 }); // ③ 第 2 步：两支传感器 + 温差牌

  const siteStep = (n, st) => ({ ...st, text: `第 ${n} 处｜${st.text}`, at: st.at ?? RF }); // 全角竖线：plan-library.js 安装进度卡的正则只认全角
  const sensorStep = siteStep(2, { text: '供水（出水）总管、回水总管各装一支温度传感器（进回水温度 + 变送器，每个水系统一套）', show: ['tS'], cam: 'c7hdr', doors: [], phase: '总管装温度传感器' });
  const OV_STEP = (way) => ({ text: way === 'new' ? '这一条要装 2 处：原有水泵柜西边新加一台变频柜（变频器、FQ24），供水、回水总管各装一支温度传感器；一步步看' : '这一条要装 2 处：原有水泵柜里 1# 回路换变频器、下排导轨装 FQ24，供水、回水总管各装一支温度传感器；一步步看',
    show: ['ov'], cam: 'c7inst0', doors: [], phase: '先看全局：要装 2 处' });
  const goStep = (cab, cam) => ({ text: `2 处都装好：调试——变频器设上下限 30～50 Hz，关上${cab}门，转换开关从「手动」切到「自动」，FQ24 接管调频（原文没写上云）`, show: ['vgo'], cam, doors: [], phase: '调试、试运行' });
  const hdrStop = { label: '总管上的安装位', cam: 'c7hdr' };
  const fqSay = `FQ24 × ${N0.fq}（每 2 台水泵一个：485 管 1# 的变频器，启停线管 2# 备用泵）`;
  const PSU_NOTE = '产品库的 75W开关电源，原文没列，按实际供电核定';
  plan = {
    v2: true,
    std18: true, // 照 01 小投资四条 11-18 定型的做法（lib-ac.js）
    ovCabBlink: false, // ④ 总览不闪原有柜子（看浅蓝占位）
    blinkMore: () => ADDED, // ② 跟着一起闪：75W开关电源
    wide: 'c7wide',
    tidy: true,
    mode: M,
    item: '水泵',
    fxFlow: 1,
    roles: {
      FQ24: '电机控制器：485 线接新加的变频器，按温差调 1# 泵的频率；启停线管 2# 备用泵。每 2 台水泵一个',
      变频器: '新加的变频柜（第三方配套）：常用水泵对应一个，让原来定频的泵能调速',
      温度传感器: '供水（出水）、回水总管各一支（进回水温度 + 变送器），测温差判断水量够不够',
    },
    stages: {
      1: { say: '屋面两台冷冻水泵原来是定频的，1# 工频 50 Hz 直接启动、一直满转；供回水温差只有约 2.5 ℃，水量过大。', keys: ['c7Hz', 'c7Dt', 'c7Fix'], doors: [], cam: 'c7pumps', quiet: true, tour: [{ label: '水泵和总管', cam: 'c7pumps', hold: 3.6 }, { label: '原有水泵柜 · 工频启动', cam: 'c7fix' }] },
      2: { keys: ['c7Fix', 'c7Slots'], doors: [], cam: 'c7fix', quiet: true },
      3: { keys: [], cam: 'c7cab', quiet: true },
      4: { say: '跟着「下一步」一步步装。', quiet: true },
      5: { say: FX_TABLE[7].why[0], keys: ['c7Hz', 'c7Dt', 'c7Pow'], cam: 'c7pumps', fx: true, quiet: true }, // ③ 分步演示的每一步镜头在 c7-fx.js
      6: { keys: [], doors: [], cam: 'c7row', row: true, quiet: true, region: [] },
    },
    ways: [
      {
        key: 'old',
        name: '原有柜子里加装',
        stages: {
          2: { say: '屋面上的水泵柜是客户原有的工频启动柜：1#、2# 泵各一套启动器（接触器 + 热继电器），下排导轨还空着；供水、回水总管上有位置装温度传感器。', keys: ['c7Fix', 'c7Slots', 'o5spot'], tour: [{ label: '原有水泵柜', cam: 'c7fix', hold: 3.0 }, { label: '柜里 · 启动器和空导轨', cam: 'c7oIn', hold: 3.8 }, hdrStop] },
          3: { say: `不另加柜子：水泵柜里 1# 泵的工频启动器换成变频器，下排空导轨装 ${fqSay}和 75W开关电源，柜门加一个转换开关；再加两支温度传感器。`, keys: ['oRm', 'oVfd', 'oFq', 'o485', 'oKm', 'oSw', 'tS', 'otw', 'c7RuleO', 'c7RuleSen'], doors: ['scab'], cam: 'c7oIn', tour: [{ label: '水泵柜 · 装在原有柜子里', cam: 'c7oIn', hold: 3.8 }, { label: '总管上的温度传感器', cam: 'c7hdr' }] },
          5: { doors: [] },
          6: { say: '改水泵台数、水系统个数、常用台数：变频器、FQ24、75W开关电源装进原有启动柜（画成每柜 4 台泵），温度传感器跟着水系统加减，清单跟着变。', hide: ['oRm', 'oVfd', 'oFq', 'o485', 'oKm', 'oSw', 'tS', 'otw', 'vgo'] },
        },
        steps: [
          OV_STEP('old'),
          siteStep(1, { text: '打开客户原有的水泵柜（工频启动柜），断电，拆掉 1# 泵原来的工频启动器（接触器 + 热继电器）；2# 备用泵的不动', show: ['oRm'], cam: 'c7oRow', doors: ['scab'], phase: '拆 1# 工频启动器' }),
          siteStep(1, { text: '空出来的位置装变频器（常用水泵对应一个）：进线接原来的分路开关，出线接原来的电机线', show: ['oVfd'], cam: 'c7oRow', doors: ['scab'], phase: '装变频器' }),
          siteStep(1, { text: `下排空导轨卡上 ${fqSay}，再卡一个 75W开关电源（接柜里原有的 220V，转 24V，红、黑线接 FQ24）`, show: ['oFq'], cam: 'c7oLow', doors: ['scab'], phase: '卡装 FQ24、75W，接电' }),
          siteStep(1, { text: '接线：FQ24 的 485 线（绿）接变频器', show: ['o485'], cam: 'c7oLow', doors: ['scab'], hand: true, phase: '485 接变频器' }),
          siteStep(1, { text: '接线：FQ24 的启停线（蓝）接 2# 备用泵接触器的线圈，2# 照旧工频启动，由 FQ24 管启停', show: ['oKm'], cam: 'c7oKm', doors: ['scab'], phase: '启停线接 2#' }),
          siteStep(1, { text: '关上柜门，柜门上给变频器加一个转换开关（手动 / 停止 / 自动）', show: ['oSw'], cam: 'c7oDoor', doors: [], phase: '柜门加转换开关' }),
          sensorStep,
          siteStep(2, { text: '两支温度传感器的线落到屋面，沿屋面走到水泵柜，从柜底进线，沿柜里东边线槽上来接 FQ24', show: ['otw'], cam: 'c7oWires', doors: [], phase: '传感器线拉进水泵柜' }),
          goStep('水泵柜', 'c7oDoor'),
        ],
        fx: fx7Way('old', '温差只有 2.5 ℃ → 温度传感器经 485 线送到水泵柜里的 FQ24 → FQ24 经 485 让变频器从 50 Hz 降到 40 Hz → 1# 泵转慢，温差回到约 4.5 ℃（数字是示意）'),
      },
      {
        key: 'new',
        name: '新加飞奕箱', // 11-19 用户：和前四个标准小场景一样叫「新加飞奕箱」（原来叫「新加变频柜」；新柜子门上贴飞奕标）
        stages: {
          2: { say: '屋面上的水泵柜是客户原有的工频启动柜，有水泵的电源；它西边空着，留给新变频柜（挨着原有水泵柜，排成一排）；供水、回水总管上有位置装温度传感器。', keys: ['c7Fix', 'c7Slots', 'c7Site'], cam: 'c7site', tour: [{ label: '水泵柜和西边的预留位', cam: 'c7site', hold: 3.4 }, hdrStop] },
          3: { say: `新加一台变频柜（门上贴飞奕标）：常用泵对应一个变频器、${fqSay}，柜里配一个 75W开关电源，柜门一个转换开关；再加两支温度传感器。`, keys: ['vcBox', 'vc', 'vpw', 'vmo', 'vfq', 'v485', 'vkm', 'tS', 'tSw', 'c7Rule', 'c7RuleSen'], doors: ['vfdc'], cam: 'c7cab', tour: [{ label: '新变频柜', cam: 'c7cab', hold: 3.6 }, { label: '总管上的温度传感器', cam: 'c7hdr' }] },
          5: { doors: [] },
          6: { say: '改水泵台数、水系统个数、常用台数：新变频柜（画成每柜 4 台泵，柜里变频器、FQ24、75W开关电源）、温度传感器跟着加减，清单跟着变。', hide: ['vcBox', 'vc', 'vpw', 'vmo', 'vfq', 'v485', 'vkm', 'tS', 'tSw', 'vgo'] },
        },
        steps: [
          OV_STEP('new'),
          siteStep(1, { text: '原有水泵柜西边的空位（挨着它，排成一排），先放一台空的新变频柜（门上贴飞奕标），打开柜门', show: ['vcBox'], cam: 'c7cab', doors: ['vfdc'], phase: '放新变频柜' }),
          siteStep(1, { text: '柜里装变频器（常用水泵对应一个）和进线开关', show: ['vc'], cam: 'c7cab', doors: ['vfdc'], phase: '装变频器' }),
          siteStep(1, { text: `柜里导轨卡上 ${fqSay}，再卡一个 75W开关电源（220V 转 24V，红、黑线接 FQ24）`, show: ['vfq'], cam: 'c7cab', doors: ['vfdc'], phase: '卡装 FQ24、75W，接电' }),
          siteStep(1, { text: '接线：FQ24 的 485 线（绿）接变频器', show: ['v485'], cam: 'c7cab', doors: ['vfdc'], hand: true, phase: '485 接变频器' }),
          siteStep(1, { text: '从原有水泵柜的 1# 回路引电源到新变频柜的进线开关（深色动力电缆）', show: ['vpw'], cam: 'c7feed', doors: ['vfdc'], phase: '引电源' }),
          siteStep(1, { text: '变频器出线接 1# 泵电机（1# 不再走水泵柜里的工频启动）', show: ['vmo'], cam: 'c7motor', doors: [], phase: '电机线接 1# 泵' }),
          siteStep(1, { text: 'FQ24 的启停线（蓝）从新变频柜顶拉到原有水泵柜，接 2# 备用泵接触器的线圈，2# 照旧工频启动，由 FQ24 管启停', show: ['vkm'], cam: 'c7km', doors: ['scab'], phase: '启停线接 2#' }),
          sensorStep,
          siteStep(2, { text: '两支温度传感器的线落到屋面，沿屋面拉回新变频柜，从柜底进线接 FQ24', show: ['tSw'], cam: 'c7wires', doors: [], phase: '传感器线拉进新变频柜' }),
          goStep('新变频柜', 'c7door'),
        ],
        fx: fx7Way('new', '温差只有 2.5 ℃ → 温度传感器经 485 线送到新变频柜里的 FQ24 → FQ24 经 485 让变频器从 50 Hz 降到 40 Hz → 1# 泵转慢，温差回到约 4.5 ℃（数字是示意）'),
      },
    ],
    fx: fx7(''),
    // 名字以首页右边「项目规模」的名字开头：水泵、水系统、常用水泵（2026-11-12 大脑定的顺序）
    calc: [
      { key: 'pumps', label: '水泵台数（含备用）', def: PRESET.pumps, min: 1, max: PUMP_MAX, cam: 'c7row' },
      { key: 'systems', label: '水系统个数', def: PRESET.systems, min: 1, max: SYS_MAX, cam: 'c7row' },
      { key: 'duty', label: '常用水泵台数', def: PRESET.duty, min: 1, max: PUMP_MAX, cam: 'c7row' },
    ],
    // 产品小卡上的数和首页右边配置清单一样（COUNT）；75W开关电源是辅料，右边不列：每个装 FQ24 的柜子一个，⑤ 里按每柜 4 台泵画（rowCabs）
    bom: (v, way) => {
      const n = COUNT(v), old = way === 'old';
      return [
        ['FQ24', n.fq, old ? '每 2 台水泵一个（装进原有启动柜）' : '每 2 台水泵一个'],
        ['变频器', n.vfd, old ? '变频柜：常用水泵对应一个（换掉原有启动柜里的工频启动器）' : '变频柜：常用水泵对应一个'],
        ['温度传感器', n.sens, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）'],
        ['75W开关电源', rowCabs(v.pumps), `每个装了 FQ24 的柜子一个（画成每柜 4 台泵；${PSU_NOTE}）`],
      ];
    },
  };

  // 变频器屏幕：贴在变频器模型外面（不按模型里的零件找）。模型是陆续加载的，等它长好了按包围盒放到正面靠上那块
  const bb = new THREE.Box3(), inv = new THREE.Matrix4();
  const lcdOne = (cab, g, k) => {
    let f = null;
    const ensure = () => {
      if (f || !g.visible || (g.userData.s ?? 0) < 0.98) return;
      cab.inside.updateMatrixWorld(true);
      bb.setFromObject(g);
      if (bb.isEmpty()) return;
      bb.applyMatrix4(inv.copy(cab.inside.matrixWorld).invert());
      const H = bb.max.y - bb.min.y;
      if (H < 0.1 * k) return;
      f = lcd(cab.inside, 0.029 * k, 0.0133 * k, [(bb.min.x + bb.max.x) / 2, bb.max.y - 0.1 * H, bb.max.z + 0.003]);
    };
    const sync = () => f && (f.mesh.visible = g.visible && (g.userData.s ?? 0) > 0.9);
    return { ensure, sync, set: (...a) => f && f(...a) };
  };
  const lcdN = lcdOne(vc, vfdN, 2.4), lcdO = lcdOne(SC, vfdS, 1.8);
  // ⑤ 配套数量：屋面原来的供、回水管（立管穿过屋面楼板，lib-ac.js 每条都保留屋面那一块，整根管子就不虚化）横在复制的那一排中间，这一块先收起，别处放回来。
  //   只收 main.js 直接放在场景里的（⑤ 一排里水系统的管子挂在自己的组里，不碰）
  let mains = null, mainsHid = false;
  const findMains = () => (window.__scene?.PIPES ?? []).filter((e) => (e.color === SUP || e.color === RET) && e.mesh.parent === world).map((e) => e.mesh);
  let knobU = 0, doorS = null;

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  let T = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, old = on && OLD(), fx = on && fxNow(), t = fx ? LIB.fxT : 0;
    sc.tick(on); // 本条里收起 lib-ac.js 那台有变频器的原有水泵柜，换成工频启动柜
    // 方式一预设：第 1 站看柜门（关着），第 2 站开门看柜里
    const wantDoor = old && LIB.stage === 2 ? camIn('c7oIn') : null;
    if (wantDoor !== null && wantDoor !== doorS) X.toggle(SC, wantDoor);
    doorS = wantDoor;
    // ③ 读数（时间线在 c7-fx.js；全显示时都是放完的值）：变频器输出 50 → 40 Hz 连续降（第 4 步）；泵转慢、温差回升（第 5 步）
    const kV = fx ? span(t, ...TL.hz) : 0;
    const kP = fx ? span(t, ...TL.pump) : 0;
    const kD = fx ? span(t, ...TL.dt) : 0;
    const hzV = Math.round(50 - 10 * kV), hzP = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD;
    plan.fxFlow = 1 - 0.2 * kP;
    // 方式一：1# 泵原来的启动器，拆的那一步往外拔出来、往下落，然后收起；不在本条时放回原位
    sc.starters.forEach((g, i) => {
      const u = i === 0 && on ? uRm : 0;
      g.position.set(0, -0.1 * u * u, 0.32 * u);
      g.visible = u < 0.999;
    });
    if (on) {
      const st = LIB.stage, done = st >= 5 || has('vgo');
      const vfdOn = st === 5 && !(playing7() && t < TL.at[S7.vfd]); // ③ 第 1～3 步讲的是「原来定频」，泵牌照旧写定频
      setTag(pumpTag, pumpText(fx ? hzP : 50, vfdOn, has('c7Pow') ? (kP >= 1 ? '6.75 kW ↓ 约 10%' : `${(7.5 - 0.75 * kP).toFixed(2)} kW`) : ''), hzP >= 49 && !vfdOn);
      pumpTag.element.classList.toggle('tag-cmd', fx && hzP < 49);
      setTag(dtTag, dtText(dT), dT < 3);
      dtTag.element.classList.toggle('tag-a3hot', inSpan(LIB, M, TL.hot)); // ③ 第 2 步：温差牌放大
      dtTag.element.classList.toggle('tag-a3moving', fx && inSpan(LIB, M, TL.dt));
      dtTag.element.classList.toggle('tag-cmd', dT >= 3);
      const vh = (where) => `${RF} · ${where}｜1# 泵变频器 ${fx && t >= TL.vset[0] ? '设定 <b>40 Hz</b> · 输出 ' : ''}<b>${hzV} Hz</b>${hzV < 50 ? ' ↓' : ''}`;
      setTag(vcmdO, vh('原有水泵柜')), setTag(vcmdN, vh('新变频柜'));
      for (const tg of [vcmdO, vcmdN]) tg.element.classList.toggle('tag-a3moving', fx && inSpan(LIB, M, [TL.vset[0], TL.hz[1]]));
      // ③ 只在相关那几步出：泵牌第 1、5 步和全显示；温差牌第 1、2、5 步和全显示（lib-ac.js 每帧先按步骤键开好，这里同一帧再关）
      // 最后一步「结果」（还在放、镜头回全显示）也出：和全显示一样（11-18 补看截图：第 6 步两块结果牌都没了）
      if (playing7() && !(inStep7(S7.prob) || local7(S7.slow) || inStep7(S7.end))) pumpTag.userData.hidden = true;
      if (playing7() && !(local7(S7.prob) || inStep7(S7.hdr) || local7(S7.slow) || inStep7(S7.end))) dtTag.userData.hidden = true;
      if (wide7()) pumpTag.userData.hidden = dtTag.userData.hidden = true;
      const text = done ? vfdText(fx ? hzV : 50, hzV < 49 ? '降频' : st === 4 ? '调试完成' : '') : '1# 泵变频器（新加）';
      setTag(vfdS.userData.label, text), setTag(vfdN.userData.label, text);
      // 柜子「点击开门」牌：镜头不在柜子这边、或在 ⑤ 时收起
      const away = !atCabs() || st === 6;
      vc.tag.userData.pieceVis = !away && !atVc();
      SC.tag.userData.pieceVis = !away && !has('c7Fix') && !atSc() && !atVc() && !camIn('c7oDoor', 'c7feed'); // 看新变频柜时收：800 宽时这块牌压在右上角按钮上
      // 温度传感器自己的名字牌（产品件的牌子）：镜头在柜子那边时它在画面边上被切成半截，收起
      for (const sn of SENS) if (sn.g.userData.tag) sn.g.userData.tag.userData.hidden = atCabs();
      // ③ 里两支总管温度传感器自己的名字牌换成实时读数（照 01 第 3 条；这两支是本条自己建的，不走 lib-ac.js 的 senLive 钩子）：
      //   回水那支跟着温差升、正在变时外圈一闪一闪；出了 ③ 换回原字（locSwap 下一帧再换成「在哪 + 是什么」）
      SENS.forEach((sn, i) => {
        const el = sn.g.userData.tag?.element;
        if (!el) return;
        if (fx) {
          const mv = inSpan(LIB, M, TL.dt), h = i ? `${RF} · 回水总管｜<b>${(7 + dT).toFixed(1)} ℃</b>${mv ? ' ↑' : ''}` : `${RF} · 供水总管｜<b>7.0 ℃</b>`;
          el.dataset.c7orig ??= el.innerHTML;
          if (el.dataset.c7h !== h || el.innerHTML !== el.dataset.c7n) (el.innerHTML = h), (el.dataset.c7h = h), (el.dataset.c7n = el.innerHTML);
          el.classList.toggle('tag-a3moving', mv && i === 1);
        } else if (el.dataset.c7h != null) {
          el.innerHTML = el.dataset.c7orig;
          delete el.dataset.c7h, delete el.dataset.c7orig, delete el.dataset.c7n;
          el.classList.remove('tag-a3moving');
        }
      });
      // 转换开关（调试那一步从「手动」转到「自动」）、运行灯、变频器屏幕
      knobU = stepIs('vgo') ? Math.min(1, knobU + dt / 1.2) : done ? 1 : 0;
      const powered = old ? has('oVfd') : has('vpw');
      const sw = old ? swS : swN;
      sw.update(dt, { running: knobU > 0.95 && powered }), sw.set(knobU);
      const LC = old ? lcdO : lcdN; // 别叫 L：会盖掉上面的 L（牌子先写位置，ctx.loc）
      LC.ensure();
      // ③ 第 4 步：485 指令一到，屏幕先闪两下「40.00」（收到新设定），再按减速时间显示输出频率 50.00 连续降到 40.00
      const setOn = fx && t >= TL.vset[0] && t < TL.vset[1];
      LC.set(!powered ? '' : setOn ? (Math.floor((t - TL.vset[0]) / 0.1) % 2 ? '' : '40.00') : done && knobU > 0.95 ? (fx ? 50 - 10 * kV : 50).toFixed(2) : '0.00', powered ? 'Hz' : '');
      // 镜头在柜子这边：水泵、温差两块读数牌在远处，收起（共用部分每帧先按步骤键开好，这里再关）
      if (atCabs()) pumpTag.userData.hidden = dtTag.userData.hidden = true;
    }
    lcdN.sync(), lcdO.sync();
    const hideMains = on && LIB.stage === 6;
    if (hideMains || mainsHid) {
      mains ??= findMains();
      for (const m of mains) m.visible = !hideMains;
      mainsHid = hideMains;
    }
    for (const [tg, cab] of psuTags) if (on && cab.t < 0.85) tg.userData.hidden = true;
    // 光点：③ 温度读数 → FQ24、FQ24 → 变频器；④ 传感器线接好那一步读数一路跑回柜子，接 485 那一步 FQ24 ↔ 变频器来回跑
    const wired = on && (stepIs('tSw') || stepIs('otw')), w = (T % 2.6) / 2.2;
    const sen = (f, i) => f(fx && t > TL.sen[0] && t < TL.sen[1] + 0.4 ? ((t - TL.sen[0]) / (TL.sen[1] - TL.sen[0])) * 1.24 - i * 0.12 : wired && w <= 1 ? w - i * 0.12 : null);
    senDotsN.forEach((ds) => ds.forEach((f, i) => (on && !old ? sen(f, i) : f(null))));
    senDotsO.forEach((ds) => ds.forEach((f, i) => (old ? sen(f, i) : f(null))));
    const tune = on && (stepIs('v485') || stepIs('o485')), u = (T % 1.6) / 0.8 <= 1 ? (T % 1.6) / 0.8 : 2 - (T % 1.6) / 0.8;
    const cmd = (f) => f(fx && t > TL.vfd[0] && t < TL.vfd[1] + 0.05 ? Math.min(1, (t - TL.vfd[0]) / (TL.vfd[1] - TL.vfd[0])) : tune ? u : null);
    on && !old ? cmd(cmdN) : cmdN(null);
    old ? cmd(cmdO) : cmdO(null);
    GLOW7.opacity = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(T * 6));
    fxGuide.tick(dt);
    row.tick(dt, mode);
  }

  // region：两台水泵、屋面供回水管、原有水泵柜那一块（新变频柜、工频启动柜是本条自己的件，不会虚化）
  return { plan, tick, region: ['pumps', 'pipes', 'pcab'] };
}
