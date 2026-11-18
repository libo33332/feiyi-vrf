// 04 水泵控制 · 方案库序号 1（原文 176 行，177～184）「定频冷却泵加变频器」· 中投资 · 空调 › 水系统 › 在每层 › 水冷柜机。方案号 6。
// 原文 10%*30%：FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套；变频柜 常用水泵对应一个。
// 2026-11-12 01-2 号窗口，照 01 的 plans/a7.js（定频增加变频器）改成冷却泵。画面为主（v2）。故事：
//   ① 冷却泵 1#、2# 原来是定频的，工频 50 Hz 直接启动，一直满转；冷却水供回水温差只有约 2.5 ℃，水量过大 → 配电室 5# 柜是客户原有的冷却泵启动柜 →
//   ② 推荐：变频器 × 2（常用泵每台一个）+ FQ24 × 2（每 2 台水泵一个：一个管 1#、2# 两台变频器，一个管 3# 备用泵的启停）+ 开关电源 + 两支温度传感器 →
//   ③ 节能：温度传感器测到温差偏小 → FQ24 让两台变频器 50 → 40 Hz → 冷却泵转慢、温差回到约 4.5 ℃ →
//   ④ 预设场景 + 照施工顺序一步步装 → ⑤ 水泵、常用泵、水系统按填的数加减（p1-row.js）。
// 两种装法（plan.ways，plan-library.js 切换，当前装法在 LIB.way）：
//   方式一 old「原有柜子里加装」：打开 5# 柜（客户原有，不贴飞奕标），拆掉 1#、2# 泵的工频启动器（接触器 + 热继电器），原位装 2 台变频器，
//     下排空导轨卡 FQ24 × 2 + 开关电源 50W，485 线在柜里接两台变频器，第二个 FQ24 的启停线接 3# 泵的接触器，柜门每台变频器加一个转换开关；温度传感器的线拉进 5# 柜。
//   方式二 new「新加变频柜」：5# 柜北边的空位（挨着 5# 柜、靠西墙排成一排）先放空柜（门上贴飞奕标），再装变频器、FQ24、开关电源，
//     电源从 5# 柜原有冷却泵回路引来，变频器出线接 1#、2# 冷却泵电机，第二个 FQ24 的启停线拉到 5# 柜接 3# 泵的接触器；温度传感器的线拉回新变频柜。
// 台数算法只写在 COUNT（2026-11-12 大脑：FQ24 口径还在等用户定，先照右边配置清单算 ⌈水泵 ÷ 2⌉；改成 ⌈常用 ÷ 2⌉ 只改这一处，第二个 FQ24 和它那几步会自己不画）。
// 原文没写上云，这里画 FQ24 在本地按温差调频；温度传感器怎么接进 FQ24 原文没写，画成接 FQ24 的下行口（接线那一步的牌子上标「接法待核」）。
// 数字（50 → 40 Hz、温差 2.5 → 4.5 ℃、11 → 9.9 kW）都是教学示意，不是实测；9.9 kW 按原文「水泵自己省 10%」算。
// 哪一站 / 哪一步出什么牌子，按镜头名（camIn）和这一步装的键（stepIs）判断，不按序号：两种装法的步数、巡看站数不一样。
// 2026-11-18 晚（bbx-04）照 01 第 3 条（plans/a3.js + a3-fx.js，18 号方法页第三节）改：
//   ③ 进来先全显示，点「▶ 演示原理」放 6 步、点着翻（步骤表 / 时间线在 plans/p1-fx.js）：问题 → 传感器量供回水 → 读数沿 485 线（接线）到 FQ24 →
//   变频器调整（单独一步：485 光点到 → 屏幕闪两下新设定 → 输出连续降）→ 冷却泵少出力 → 结果。这一条没有 4G 产品（FQ24 没有 4G 口，清单里没有 FQ31），
//   是现场闭环：不画云、不画上云 / 下发的弧线；传感器 → FQ24、FQ24 → 变频器都是线亮 + 光点贴着线跑。
//   指引用 fx-guide.js 的气泡（牌子挪到产品正上方，产品自己发浅蓝光），画面不蒙白；泵、变频器、原有柜子不是飞奕的产品，做气泡目标时 glow: false。
//   牌子先写在哪（plans/loc-tag.js 的 loc / loc1）；近景镜头压低到 B1 层高以内（LOW），全局从南边看剖面（S_DIR），不隔着 1F 楼板。
import { pipe, COOL_S, COOL_R } from '../kit/equipment.js';
import { pumpStation } from '../ctrl-parts.js';
import { Parts, decal, FONT } from '../parts.js';
import { duct, rail } from '../chiller-panels.js';
import { lcd, tray, startPanelDraw, terminals, labelHider, tempSensor, dashedBox } from './lib-parts.js';
import { mountCab5, CAB5 } from './p1-cab5.js';
import { mountP1Row, PUMP_MAX, SYS_MAX, rowCabs } from './p1-row.js';
import { span } from '../fx-steps.js';
import { FX_TABLE } from '../plan-fx-table.js';
import { TL, S1, fx1, fx1Way, inSpan, camAt } from './p1-fx.js';
import { loc, loc1, B1, PD } from './loc-tag.js';
import { createGuide } from '../fx-guide.js';

export const META = { mode: 6, name: '定频冷却泵加变频器', products: ['FQ24', '变频器', '温度传感器'] };

// 台数算法只写在这里（右边配置清单的算法：原文「每2台水泵一个」= ⌈水泵台数 ÷ 2⌉，水泵台数含备用）
export const COUNT = (v) => ({
  fq: Math.ceil(v.pumps / 2), // FQ24：每 2 台水泵一个
  vfd: v.duty, // 变频器（变频柜）：常用水泵对应一个（照右边清单，不跟水泵台数比）
  sens: v.systems * 2, // 进回水温度 + 变送器：每个水系统一套 = 进、回水各 1 支
});
const PRESET = { pumps: 3, duty: 2, systems: 1 }; // 场景里的现场：冷却泵 3 台（1#、2# 常用，3# 备用），一个冷却水系统
const N0 = COUNT(PRESET);
const TWO = N0.fq >= 2; // 预设现场要不要第二个 FQ24（管 3# 备用泵）

export default function planP1(ctx) {
  const { X, THREE, LIB, item, anim, world, door, libPiece, tagLib, AX0, Z, HY, HR, CWP, VIEW, V, cabBox, ptBox, union, pulse, SIG, GREEN } = ctx;
  const WR = ctx.WIRE_R ?? 0.007; // 柜外 485 线半径（柜里 0.004）
  const M = META.mode, ME = [M];
  const V3 = THREE.Vector3, TG = 'tag tag-main tag-lib';
  const bx = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new V3(x0, y0, z0), new V3(x1, y1, z1));
  const PZ = CWP[0].g.position.z; // 冷却泵所在的 z
  const DARK = '#2b2f33'; // 动力电缆（电源进线、电机线）：深色，和 485 绿线分开
  const CTRL = '#2f6fd8'; // 启停控制线（FQ24 → 3# 泵接触器的线圈）：蓝色细线，和 485 绿线分开
  const PH = ['#e8c22a', '#2fa14a', '#c8302b']; // 相色线 A 黄 B 绿 C 红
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
  let plan = null; // 下面定义；判断函数里每帧读（装法切换后 plan.steps 换成那种装法的）

  // ---------- 现在在哪一块 / 哪一站 / 哪一步 ----------
  const tourI = () => LIB.tourI ?? 0;
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1);
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[stepNow()]?.show?.includes(k); // 这一步装的是不是 k
  const camNow = () => {
    if (LIB.stage === 4) return plan?.steps?.[stepNow()]?.cam ?? null;
    if (LIB.stage === 5) { const c = camAt(LIB, M); if (c) return c; } // ③ 分步演示：这一步的镜头（p1-fx.js；全局那段是 p1wide）
    const st = plan?.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };
  const camIn = (...k) => k.includes(camNow());
  const fxNow = () => LIB.stage === 5 && LIB.fx;
  // ③ 时间线 TL、步名 S1 在 plans/p1-fx.js（11-18 晚改成 6 步分步讲解，原来巡看三站、10 秒那套去掉了）
  const playing1 = () => fxNow() && LIB.plan?.mode === M && LIB.fxT < TL.dur; // ③ 演示放着（没在全显示）
  const wide1 = () => playing1() && !!LIB.fxWide; // ③ 演示里的全局镜头（plan-library.js 的 fxAim 写 LIB.fxWide）
  const inStep1 = (i) => inSpan(LIB, M, [TL.at[i], TL.at[i + 1]]);
  const local1 = (i) => playing1() && !wide1() && inStep1(i);
  const inJudge = () => inSpan(LIB, M, TL.judge), inVfd = () => inSpan(LIB, M, TL.vstep); // ③ 第 3 步局部（FQ24 判断）、第 4 步「变频器调整」
  const onPumps = () => camIn('p1pumps', 'p1hdr'); // 镜头在冷却泵、总管这边
  const atVc = () => camIn('p1cab', 'p1cabFx', 'p1door', 'p1vFq', 'p1vVfd'); // 镜头对着新变频柜
  const atC5 = () => camIn('p1oIn', 'p1oRow', 'p1oLow', 'p1oFx', 'p1oKm', 'p1km', 'p1oFq', 'p1oVfd'); // 镜头对着开着门的 5# 柜
  const westView = () => atVc() || atC5() || camIn('p1fix', 'p1site', 'p1feed', 'p1oDoor'); // 镜头在机房西头（配电室）

  // =====================================================================================================
  // 配电室 5# 柜（客户原有的冷却泵启动柜，两种装法都有；能开门的那台在 p1-cab5.js，⑤ 里收起）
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
  item(() => has('p1Fix') && westView() && !atC5(), ME, X.tag(world, loc(`${PD} · 5# 柜（原有冷却泵启动柜）`, '<b>工频直接启动</b> · 改造前没有变频器'), [C5TOP[0] + 0.3, 2.55, C5TOP[2] + 0.2], `${TG} tag-warn`));

  // =====================================================================================================
  // 方式一「原有柜子里加装」：全装进 5# 柜
  // =====================================================================================================
  const SX = CAB5.slots, RAIL = CAB5.rail, VY = CAB5.row[0], ZW = 0.03; // 变频器底边 y；柜里走线的 z（离安装板 3 cm）
  const FQX = TWO ? [-0.3, -0.18] : [-0.24], PSX = 0.1; // 下排导轨：FQ24（第一个管 1#、2#，第二个管 3#）、开关电源
  const psuTags = []; // [开关电源的牌子, 它所在的柜子]：柜门关着时它会透过门露出来，tick 里再收起
  const W5 = (pts, color = DARK, r = 0.004) => pipe(C5.inside, pts, r, color);
  // 预设场景：柜里的两处——1#、2# 泵的启动器（要换成变频器的位置）、下排空导轨（装 FQ24 和开关电源），淡绿半透明框（不闪）+ 牌子
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false });
  {
    const mk = (size, at) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...size), SPOT);
      m.position.set(...at);
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: '#1f9a50', toneMapped: false })));
      C5.inside.add(m);
      return m;
    };
    const show = () => has('o5spot') && camIn('p1oIn') && open5();
    item(show, ME, mk([0.44, 0.44, 0.02], [(SX[0] + SX[1]) / 2, 1.33, 0.115]), mk([0.5, 0.2, 0.07], [-0.12, RAIL, 0.036]),
      X.tag(C5.g, '冷却泵 1#、2# 的<b>工频启动器</b>（接触器 + 热继电器）<br>换成变频器，就装在这个位置', [1.3, 1.45, 0.42], `${TG} tag-note`),
      X.tag(C5.g, '<b>已有：</b>下排导轨空着<br>FQ24、开关电源装这里', [1.1, 0.72, 0.3], `${TG} tag-note`),
      X.tag(C5.g, '3# 备用泵的启动器留着', [0.95, 1.75, 0.35], `${TG} tag-note`));
  }
  // ④ 拆掉 1#、2# 泵原来的启动器（往外拔出来、往下落，然后收起）；3# 备用泵的不动
  let uRm = 0;
  anim('oRm', ME, (u) => (uRm = u), 1.0);
  item(() => stepIs('oRm') && open5(), ME, X.tag(C5.g, '拆掉 1#、2# 泵的<b>接触器 + 热继电器</b><br>分路开关、电机线留着；3# 备用泵不动', [1.0, 1.4, 0.42], `${TG} tag-note`));
  // 两台变频器（常用泵 1#、2# 每台一个）：装在拆掉启动器空出来的位置；柜里件的名字牌换成自己的（din 自带的牌子离柜子 4.5 m 以外就不显示）
  const hideDin = (g) => (g.userData.label && (g.userData.label.userData.hidden = true), g);
  const vfdNew = (i) => `${i + 1}# 泵变频器（新加）`;
  const vfdText = (i, hz, sub) => `${i + 1}# 泵变频器 <b>${hz} Hz</b>${sub ? ` · ${sub}` : ''}`;
  const vfds5 = [0, 1].map((i) => {
    const g = hideDin(X.din(C5, '变频器', [SX[i], VY], { scale: 1.8, text: ' ', labelAt: [0, 0.5, 0.16] })); // 1.8 倍：宽约 0.2 m、深约 0.31 m
    tagLib(g, 'oVfd', ME);
    g.userData.label = X.tag(C5.inside, '', [SX[i] + (i ? 0.08 : -0.1), 1.05 - i * 0.1, 0.34], TG); // 牌子放在变频器下面那根线槽前面，两块左右让开、上下错开
    setTag(g.userData.label, vfdNew(i));
    return g;
  });
  item(() => has('oVfd') && atC5() && open5() && !inJudge(), ME, ...vfds5.map((g) => g.userData.label)); // ③ 第 3 步看 FQ24 那一下收起（离镜头近，飘在画面左上）
  // 变频器的进线（接原来的分路开关下口，相色线从变频器右边绕到底下的进线端子）、出线（接原来的电机线：进下面的出线线槽）
  item('oVfd', ME, ...[0, 1].flatMap((i) => {
    const xv = SX[i], xr = xv + 0.115;
    return [
      ...[-0.018, 0, 0.018].map((dx, k) => W5([[xv + dx, CAB5.qf, ZW], [xv + dx, 1.545 - k * 0.008, ZW], [xr + k * 0.008, 1.545 - k * 0.008, ZW], [xr + k * 0.008, 1.085 - k * 0.007, ZW], [xv - 0.06 + k * 0.02, 1.085 - k * 0.007, ZW], [xv - 0.06 + k * 0.02, VY, ZW]], PH[k], 0.0035)),
      W5([[xv + 0.07, VY, 0.045], [xv + 0.07, 1.045, 0.045]], DARK, 0.007),
    ];
  }));
  item(() => stepIs('oVfd') && open5(), ME, X.tag(C5.g, '进线接原来的<b>分路开关</b><br>出线接原来的<b>电机线</b>（电缆不用重拉）', [1.0, 1.4, 0.42], `${TG} tag-note`));
  // FQ24（每 2 台水泵一个）+ 开关电源 50W：卡在下排空导轨上
  const fqName = (j) => (j ? 'FQ24 · 3# 泵（备用）启停' : 'FQ24 · 1#、2# 泵变频器');
  const fqO = []; // 5# 柜里的 FQ24（③ 指引用）
  FQX.forEach((x, j) => {
    const g = hideDin(X.din(C5, 'FQ24', [x, RAIL - 0.051], { scale: 1, text: ' ', labelAt: [0, 0.14, 0.12] }));
    g.position.z = 0;
    tagLib(g, 'oFq', ME);
    fqO.push(g);
    item(() => has('oFq') && atC5() && open5(), ME, X.tag(C5.inside, fqName(j), j ? [x - 0.02, 0.36, 0.14] : [x - 0.1, 0.62, 0.14], TG)); // 两块上下错开：第一块在导轨上方、第二块在下面那根线槽前
  });
  {
    const ps = ctx.psu(C5.inside, [PSX, RAIL, 0], { watt: 75, scale: 1, key: 'oFq', schemes: ME, to: FQX.map((x) => [x, RAIL - 0.048, 0.03]) }); // 75W开关电源（11-12 只用产品库 30W / 75W 两款），和 FQ24 一样 1 倍
    if (ps?.tag) ps.tag.position.set(0.17, -0.16, 0.08), psuTags.push([ps.tag, C5]); // 牌子挪到电源右下（上面是 485 线，左边是 FQ24 的牌子）
    item('oFq', ME, W5([[PSX - 0.008, RAIL + 0.08, 0.045], [PSX - 0.008, 1.0, 0.045]])); // 220V：电源顶上 → 上面的线槽（柜里原有的电源）
    item(() => stepIs('oFq') && open5(), ME, X.tag(C5.g, '75W开关电源的 220V：取自 5# 柜里原有的电源', [1.0, 0.95, 0.3], `${TG} tag-note`));
  }
  // 485 短线（柜里，半径 0.004）：第一个 FQ24 顶上 → 两台变频器底下
  const F0 = FQX[0];
  const O485 = [
    [[F0 - 0.012, RAIL + 0.051, 0.05], [F0 - 0.012, 0.9, 0.05], [SX[0] - 0.085, 0.9, 0.05], [SX[0] - 0.085, VY, 0.05]],
    [[F0 + 0.012, RAIL + 0.051, 0.05], [F0 + 0.012, 0.93, 0.05], [SX[1] - 0.085, 0.93, 0.05], [SX[1] - 0.085, VY, 0.05]],
  ];
  item('o485', ME, ...O485.map((pts) => W5(pts, GREEN, 0.004)));
  // 第二个 FQ24 的启停线（蓝）：FQ24 顶上 → 往上 → 右边走到 3# 泵接触器的线圈端子（3# 泵的启动器留着，FQ24 只管它启停）
  const KM3 = c5.km[2];
  const OKM = TWO ? [[FQX[1] + 0.01, RAIL + 0.051, 0.055], [FQX[1] + 0.01, 0.97, 0.055], [0.37, 0.97, 0.055], [0.37, KM3[1], 0.055], [KM3[0], KM3[1], 0.055]] : null;
  if (OKM) {
    item('oKm', ME, W5(OKM, CTRL, 0.004));
    item(() => stepIs('oKm') && open5(), ME, X.tag(C5.g, '第二个 FQ24 的<b>启停线</b>接 3# 泵接触器的线圈<br>3# 还是工频启动，FQ24 管它启停、故障时顶上', [0.95, 1.55, 0.35], `${TG} tag-note`));
  }
  // 柜门每台变频器加一个转换开关（照 04 的柜门操作单元；门板坐标：x 从合页起 0～w，门外面 z = 0.02）
  const sws5 = [0, 1].map((i) => pumpStation(C5.pivot, [0.285 + i * 0.38, 0.52, 0.02], `${i + 1}# 变频器`));
  item('oSw', ME, ...sws5.map((s) => s.g));
  item(() => stepIs('oSw'), ME, X.tag(C5.g, '柜门每台变频器加一个<b>转换开关</b><br>手动 = 柜门本地控制 · 自动 = FQ24 调频', [1.0, 0.75, 0.4], `${TG} tag-note`));
  // ② 说明牌、配套原则牌（原文照抄）
  const RULE = `<b>变频器 × ${N0.vfd}</b> · 常用水泵对应一个<br><b>FQ24 × ${N0.fq}</b> · 每 2 台水泵一个`;
  item(() => LIB.stage === 3 && OLD() && camIn('p1oIn') && open5(), ME, X.tag(C5.g, '装进客户原有的 <b>5# 柜</b> · 不另加柜子', [1.2, 2.1, 0.3], `${TG} tag-note`));
  item(() => has('p1RuleO') && camIn('p1oIn') && open5(), ME, X.tag(C5.g, `${RULE}<br><b>75W开关电源 × 1</b> · 装 FQ24 的柜子一个（装在 5# 柜里）`, [1.5, 1.6, 0.3], `${TG} tag-rule`));

  // =====================================================================================================
  // 方式二「新加变频柜」：配电室里，紧挨 5# 柜北边（和原有柜子一排、背贴西墙），门朝东。柜子局部坐标：x → 往北（-z）、y 往上、z → 往东（+x）
  // =====================================================================================================
  const VC = { w: 1.0, h: 2.0, d: 0.55 };
  VC.x = AX0 + VC.d / 2 + 0.005;
  VC.z = CAB5.z - CAB5.w / 2 - 0.03 - VC.w / 2; // 5# 柜北沿再往北 3 cm
  const vc = X.cabinet({ at: [VC.x, 0, VC.z], rotY: Math.PI / 2, w: VC.w, h: VC.h, d: VC.d, plate: ['新增', '变频柜'], name: '新增变频柜', near: true, fly: true, rails: [0.39], hinge: 'right' }); // 柜里有 FQ24：门上贴飞奕标。合页在北边（门往北开）：门开着时不挡南边挨着的 5# 柜
  door('vfdc', vc);
  item(() => (has('vcBox') || has('vc')) && LIB.stage !== 6, ME, vc.g); // 先放空柜（vcBox），再装变频器（vc）
  const ZI = -VC.d / 2 + 0.03 + 0.03; // 柜内走线的 z（安装板前 3 cm）
  const IW = (pts, color = DARK, r = 0.008) => pipe(vc.g, pts, r, color); // 柜内线（柜子坐标）
  const at = (lx, y, dz = 0) => V(vc, [lx, y, ZI + dz]); // 柜内某点 → 世界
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
    terminals(vc.inside, [-0.38, 0.38], 0.2); // 端子排 X1
    // 进线断路器（塑壳，跟变频器一起装）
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
  }
  const VFD_X = [-0.24, 0.24];
  const vfds = VFD_X.map((x, i) => {
    const g = hideDin(X.din(vc, '变频器', [x, 0.95], { scale: 2.4, text: ' ', labelAt: [0, 0.56, 0.16] }));
    tagLib(g, 'vc', ME);
    g.userData.label = X.tag(vc.inside, '', [x * 1.5, 1.45 + i * 0.13, 0.16], TG); // 两块牌子往两边让开、上下错开
    setTag(g.userData.label, vfdNew(i));
    return g;
  });
  // 断路器下口 → 两台变频器的电源进线端子：三根相色线顺着中间线槽下来，在变频器下面分到两边
  item('vc', ME, ...VFD_X.flatMap((x, i) => LUG.map((lx, k) => {
    const yb = 0.88 - k * 0.018, tx = x - 0.07 + k * 0.025;
    return IW([[lx, 1.548, ZI], [lx * 0.4, 1.5, ZI], [lx * 0.4 + (i ? 0.004 : -0.004), yb, ZI], [tx, yb, ZI], [tx, 0.95, ZI]], PH[k], 0.0045);
  })));
  // 电源进线（柜顶 → 断路器）、电机出线（变频器下口 → 柜顶）：和柜外那段电缆一起出现。电源在南头（挨着 5# 柜），电机线在北头
  const PW_LX = -0.42, MO_LX = [0.42, 0.46];
  item('vpw', ME, IW([[PW_LX, VC.h, ZI], [PW_LX, 1.9, ZI], [-0.06, 1.9, ZI]], DARK, 0.016), ...LUG.map((lx, k) => IW([[-0.06, 1.9, ZI], [-0.04 + k * 0.004, 1.9 - k * 0.006, ZI], [lx, 1.87, ZI], [lx, 1.812, ZI]], PH[k], 0.006)));
  item('vmo', ME, ...VFD_X.map((x, i) => IW([[x + 0.07, 0.95, ZI], [x + 0.07, 0.83 - i * 0.03, ZI], [MO_LX[i], 0.83 - i * 0.03, ZI], [MO_LX[i], VC.h, ZI]], DARK, 0.012)));
  // FQ24：导轨上，第一个管 1#、2# 两台变频器，第二个管 3# 备用泵
  const VFQ = TWO ? [-0.3, -0.15] : [-0.24];
  const fqN = []; // 新变频柜里的 FQ24（③ 指引用）
  VFQ.forEach((x, j) => {
    const g = hideDin(X.din(vc, 'FQ24', [x, 0.4], { scale: 0.9, text: ' ', labelAt: [0, 0.14, 0.12] }));
    tagLib(g, 'vfq', ME);
    fqN.push(g);
    item(() => has('vfq') && atVc() && vc.t > 0.85, ME, X.tag(vc.inside, fqName(j), j ? [x + 0.02, 0.18, 0.14] : [x - 0.08, 0.31, 0.14], TG)); // 上下错开
  });
  // 75W开关电源（共用部分 ctx.psu 画产品库模型，跟着 vfq 出）：导轨右头，红、黑 24V 线接 FQ24 底下；220V 进线（深色）从电源顶上进右边线槽
  const PSU_AT = [0.3, 0.44, 0];
  {
    const ps = ctx.psu(vc.inside, PSU_AT, { watt: 75, scale: 0.9, key: 'vfq', schemes: ME, to: VFQ.map((x) => [x + 0.01, 0.4, 0.02]) }); // 和柜里的 FQ24 一样 0.9 倍
    if (ps?.tag) ps.tag.position.set(0.22, 0, 0.08), psuTags.push([ps.tag, vc]); // 牌子放电源右边（11-12：正下方会被左边 FQ24 的牌子盖住半截）
  }
  item('vfq', ME, pipe(vc.inside, [[PSU_AT[0] - 0.008, PSU_AT[1] + 0.08, 0.045], [PSU_AT[0] - 0.008, 0.56, 0.045], [0.44, 0.56, 0.045]], 0.004, DARK)); // 220V：电源 → 右边线槽
  // 485（柜里）：第一个 FQ24 顶上 → 1# 变频器 → 2# 变频器（手拉手）
  const G0 = VFQ[0];
  const V485 = [[[G0 - 0.015, 0.485, ZI], [G0 - 0.015, 0.8, ZI], [-0.24, 0.8, ZI], [-0.24, 0.95, ZI]], [[G0 + 0.005, 0.485, ZI], [G0 + 0.005, 0.76, ZI], [0.24, 0.76, ZI], [0.24, 0.95, ZI]]];
  item('v485', ME, ...V485.map((pts) => IW(pts, GREEN, 0.004)));
  item(() => has('vc') && atVc() && vc.t > 0.85 && !inJudge(), ME, ...vfds.map((g) => g.userData.label));
  // 新变频柜的门：每台变频器一套柜门操作单元（运行 / 故障灯、手动 · 停止 · 自动转换开关、启停按钮），出厂就装在门上
  const sws = [0, 1].map((i) => pumpStation(vc.pivot, [-0.7 + i * 0.4, 0.72, 0.02], `${i + 1}# 变频器`)); // 合页在右：门板在 x -w～0
  // 预设场景的预留位：地上一块淡绿半透明的底 + 一圈和柜子一样大的绿色虚线框（不闪）+ 牌子
  const GLOW = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const site = new THREE.Mesh(new THREE.PlaneGeometry(VC.d + 0.2, VC.w + 0.2), GLOW);
  site.rotation.x = -Math.PI / 2;
  site.position.set(VC.x, 0.02, VC.z);
  world.add(site);
  item('p1Site', ME, site, dashedBox(world, [VC.x - VC.d / 2, 0.02, VC.z - VC.w / 2], [VC.x + VC.d / 2, VC.h, VC.z + VC.w / 2]));
  item(() => has('p1Site') && westView(), ME, X.tag(world, '<b>预留</b> · 新变频柜放这里（挨着 5# 柜，和原有柜子一排）', [VC.x + 0.2, VC.h + 0.25, VC.z], `${TG} tag-note`));
  item(() => stepIs('vcBox'), ME, X.tag(vc.g, '先放<b>空柜</b>（线槽、导轨、端子排）· 门上贴飞奕标', [-0.2, VC.h + 0.3, 0.3], `${TG} tag-note`));
  // 柜外的线（世界坐标）。电源：5# 柜（原有冷却泵回路）柜顶 → 往上 2.62 m → 往北到新变频柜南头 → 往下进柜顶（同在配电室，挨着）
  const top = (lx, dz = 0) => at(lx, VC.h, dz);
  const pwTop = top(PW_LX);
  const FY = 2.62;
  const feed = [C5TOP, [C5TOP[0], FY, C5TOP[2]], [C5TOP[0], FY, pwTop[2]], [pwTop[0], FY, pwTop[2]], pwTop];
  item('vpw', ME, pipe(world, feed, 0.02, DARK), tray(world, { axis: 'z', from: pwTop[2] - 0.1, to: C5TOP[2] + 0.1, y: FY - 0.05, at: C5TOP[0], width: 0.16 }));
  item(() => has('vpw') && stepIs('vpw'), ME, X.tag(world, '电源：5# 柜原有冷却泵回路 → 新变频柜', [C5TOP[0] + 0.25, FY + 0.3, (C5TOP[2] + pwTop[2]) / 2], `${TG} tag-note`));
  // 电机线：两台变频器（柜子北头出线）→ 往上 3.4 m → 往南到 4.05 → 往东到冷却泵 1#、2# → 下到电机接线盒（电机在泵的南头）
  const motorRuns = [0, 1].map((i) => {
    const s = top(MO_LX[i]), P = CWP[i], zr = 4.05 + i * 0.07, y = 3.4 - i * 0.06;
    return [s, [s[0], y, s[2]], [s[0], y, zr], [P.gx + 0.1, y, zr], [P.gx + 0.1, 1.0, zr], [P.gx + 0.1, 1.0, PZ + 0.45], [P.gx + 0.1, 0.62, PZ + 0.45]];
  });
  item('vmo', ME, ...motorRuns.map((pts) => pipe(world, pts, 0.016, DARK)));
  const mx = top(MO_LX[0])[0];
  item('vmo', ME, tray(world, { axis: 'z', from: top(MO_LX[1])[2] - 0.12, to: 4.2, y: 3.27, at: mx }), tray(world, { axis: 'x', from: mx - 0.1, to: CWP[0].gx + 0.3, y: 3.27, at: 4.085 }));
  item(() => has('vmo') && stepIs('vmo'), ME, X.tag(world, '电机线：变频器 → 冷却泵 1#、2#', [(VC.x + CWP[1].gx) / 2, 3.65, 4.05], `${TG} tag-note`));
  // 第二个 FQ24 的启停线（蓝）：柜里 FQ24 顶上 → 左边往上出柜顶（南头）→ 往南进 5# 柜顶 → 沿 5# 柜里右边线槽下来 → 3# 泵接触器线圈
  const CTL_LX = -0.395;
  if (TWO) {
    const k5 = I5([0.44, CAB5.h, 0.05]), t0 = top(CTL_LX, 0.012);
    item('vkm', ME,
      IW([[VFQ[1] + 0.01, 0.485, ZI + 0.012], [VFQ[1] + 0.01, 0.53, ZI + 0.012], [CTL_LX, 0.53, ZI + 0.012], [CTL_LX, VC.h, ZI + 0.012]], CTRL, 0.004),
      pipe(world, [t0, [t0[0], 2.45, t0[2]], [t0[0], 2.45, k5[2]], [k5[0], 2.45, k5[2]], k5], WR, CTRL),
      W5([[0.44, CAB5.h, 0.05], [0.44, KM3[1], 0.05], [KM3[0], KM3[1], 0.05]], CTRL, 0.004));
    item(() => stepIs('vkm') && open5(), ME, X.tag(C5.g, '新变频柜里第二个 FQ24 的<b>启停线</b><br>接 5# 柜里 3# 泵接触器的线圈（3# 还是工频启动）', [-1.05, 1.5, 0.4], `${TG} tag-note`));
  }
  item(() => has('p1Rule') && atVc() && vc.t > 0.85, ME, X.tag(vc.g, `${RULE}<br><b>75W开关电源 × 1</b> · 装 FQ24 的柜子一个`, [1.3, 0.8, 0.2], `${TG} tag-rule`));

  // =====================================================================================================
  // 两种装法都有的：温度传感器、读数牌、调试
  // =====================================================================================================
  // 温度传感器（产品库模型，插入式）：冷却供水（冷却塔出水管）、冷却回水管各一支，装在冷却泵 1#、2# 正上方那段（两根管上这里都没有三通）
  const SX0 = (CWP[0].gx + CWP[1].gx) / 2;
  const SPOTS = [['TW', '供水', '冷却供水（冷却塔来水）'], ['CW', '回水', '冷却回水（回冷却塔）']].map(([k, short, name]) => ({ k, short, name, p: [SX0, HY + HR, Z[k]] }));
  const SENS = SPOTS.map((s) => {
    const g = libPiece('温度传感器', 'tS', ME);
    const t = tempSensor(X, g, [0, 0, 0]);
    g.position.set(...s.p);
    g.userData.lift = 0.35;
    g.userData.tag = X.tag(g, `温度传感器 · ${s.name}`, [0, 0.5, 0]);
    return { ...s, g, exit: [s.p[0] + t.exit[0], s.p[1] + t.exit[1], s.p[2] + t.exit[2]] };
  });
  // 方式二：线沿顶板往北、再往西拉回新变频柜，从柜顶进，接第一个 FQ24（下行口）
  const senTop = top(0.0);
  const senPts = (s, i) => {
    const [ex, ey, ez] = s.exit, zz = senTop[2] + (i ? 0.04 : -0.04), xx = senTop[0] - 0.05 + i * 0.04;
    return [[ex + 0.01, ey, ez], [ex - 0.06, ey, ez], [ex - 0.06, 3.55, ez], [ex - 0.06, 3.55, zz], [xx, 3.55, zz], [xx, VC.h, zz], [xx, VC.h - 0.1, zz]];
  };
  item('tSw', ME, ...SENS.map((s, i) => pipe(world, senPts(s, i), WR, GREEN)), IW([[0.0, VC.h, ZI], [0.0, 1.9, ZI], [-0.09, 1.9, ZI], [-0.09, 0.58, ZI], [G0 + 0.025, 0.58, ZI], [G0 + 0.025, 0.485, ZI]], GREEN, 0.004));
  // 方式一：线沿顶板拉到 5# 柜，从柜顶进，沿柜里右边下来，接第一个 FQ24
  const SIN = [0.385, 0.397]; // 两根线在 5# 柜里的 x
  const senIn5 = (i) => [[SIN[i], CAB5.h - 0.02, 0.05], [SIN[i], 0.86 - i * 0.015, 0.05], [F0 + 0.024 + i * 0.008, 0.86 - i * 0.015, 0.05], [F0 + 0.024 + i * 0.008, RAIL + 0.051, 0.05]];
  const senOut5 = (s, i) => {
    const [ex, ey, ez] = s.exit, e = I5([SIN[i], CAB5.h, 0.05]);
    return [[ex + 0.01, ey, ez], [ex - 0.06, ey, ez], [ex - 0.06, 3.55 + i * 0.02, ez], [ex - 0.06, 3.55 + i * 0.02, e[2]], [e[0], 3.55 + i * 0.02, e[2]], [e[0], CAB5.h - 0.02, e[2]]];
  };
  const oRuns = SENS.map((s, i) => pipe(world, senOut5(s, i).slice(0, 5), WR, GREEN)); // 顶板那一段：镜头在 5# 柜前时它正好朝镜头伸过来，这时先收起（tick 里）
  item('otw', ME, ...oRuns, ...SENS.flatMap((s, i) => [pipe(world, senOut5(s, i).slice(4), WR, GREEN), W5(senIn5(i), GREEN, 0.004)]));
  const WIRE_NOTE = '温度传感器（带变送器）的线 → FQ24 下行口<br><span style="color:#8a5a00">原文没写怎么接，接法待核</span>';
  item(() => has('tSw') && stepIs('tSw'), ME, X.tag(world, WIRE_NOTE, [SX0 - 1.4, 3.2, (senTop[2] + Z.TW) / 2], `${TG} tag-note`));
  item(() => has('otw') && stepIs('otw'), ME, X.tag(world, WIRE_NOTE, [SX0 - 1.4, 3.2, (I5([SIN[0], CAB5.h, 0.05])[2] + Z.TW) / 2], `${TG} tag-note`));

  // 读数牌：冷却泵 1#、2# 合成一块，放在两台中间上方；③ 里功率也写进这一块（p1Pow 步骤键只用来判断写不写功率）
  // fx：③ 里先写在哪（照 01 第 3 条，11-17 用户：「演示过程中的标签描述 增加位置指引」）；①② 用 loc 两行（先写位置）
  const pumpTag = X.tag(world, '', [(CWP[0].gx + CWP[1].gx) / 2, 1.7, PZ + 0.3], TG);
  const pumpText = (hz, vfd, kw, fx) => (LIB.stage !== 5 && !fx
    ? loc(`${B1} · 冷却水泵`, `冷却泵 1#、2# <b>${hz} Hz</b> ${vfd ? '变频' : '定频（工频直接启动）'} · 3# 备用 · 停`)
    : `${fx ? `${B1} · 冷却泵 1#、2#｜` : '冷却泵 1#、2# · '}<b>${hz} Hz</b> ${hz < 49 ? '变频 ↓' : '满转'}${kw ? ` · 合计 <b>${kw}</b>（示意）` : ''}<br>3# 备用 · 停`);
  setTag(pumpTag, pumpText(50, false), true);
  item('p1Hz', ME, pumpTag);
  // ③ 里的温差牌（照 01 第 3 条，11-18 用户：「温度变化 在标签通过文字变化表述不够明显」）：多一根温差条（0～5 ℃），变了以后原来的数划掉写在前面，
  //   正在变的那 1.2 秒牌子外面一圈橙色一闪一闪（tag-a3moving，样式在 kit/fullscreen.css，类名照 01）
  const old_ = (v) => `<s class="a3old">${v}</s> → `;
  const dtFx = (dT, fx) => {
    const up = dT >= 2.55, bar = `<span class="a3dt"><i style="width:${Math.round((Math.min(5, dT) / 5) * 100)}%"></i></span>`;
    return `${fx ? `${B1} · 冷却水总管｜` : ''}供水 32 ℃ → 回水 ${up ? old_('34.5') : ''}<b>${(32 + dT).toFixed(1)} ℃</b><br>供回水温差 ${bar}${up ? old_('2.5') : ''}<b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? '偏小，水量过大' : '合适，水量够用'}`;
  };
  const dtText = (dT, fx) => (LIB.stage !== 5 && !fx ? loc(`${B1} · 冷却水供水、回水总管`, `供水 32 ℃ → 回水 ${(32 + dT).toFixed(1)} ℃ · 温差 <b>${dT.toFixed(1)} ℃</b> ${dT < 3 ? '偏小，水量过大' : '合适'}`) : dtFx(dT, fx));
  const dtTag = X.tag(world, '', [SX0 - 1.1, 3.75, (Z.TW + Z.CW) / 2], TG);
  setTag(dtTag, dtText(2.5), true);
  item(() => has('p1Dt') && !(LIB.stage === 5 && !onPumps()), ME, dtTag); // ③ 只在看水泵、总管时出（看配电室那几步它在画面外的远处）
  const SEN_LIVE = [() => '冷却供水 <b>32.0 ℃</b>', (dT, mv) => `冷却回水 <b>${(32 + dT).toFixed(1)} ℃</b>${mv ? ' ↑' : ''}`]; // ③ 里两支传感器的名字牌换成读数（tick）
  // 预设场景：总管上要装传感器的位置（牌子，不加光环）
  // 只在看总管、冷却泵的那几站出（11-12 嵌在首页 1100 宽里查到：看 5# 柜那一站这两张也在，被框边切掉半截）
  item(() => has('p1Slots') && camIn('p1hdr', 'p1pumps'), ME, ...SPOTS.map((s, i) => X.tag(world, `<b>这里</b>装温度传感器（${s.short}）`, [s.p[0] + (i ? 0.9 : -0.9), 3.45 + i * 0.25, s.p[2]], `${TG} tag-note`)));
  const ruleAt = [SX0 + 1.6, 3.45, Z.CW];
  item('p1RuleSen', ME, X.tag(world, `<b>温度传感器 × ${N0.sens}</b> · 每个水系统一套<br>冷却供水、回水各一支`, ruleAt, `${TG} tag-rule`));
  // 调试那一步
  const GO = '<b>调试</b>：上下限 30～50 Hz<br>两个转换开关：手动 → 自动，FQ24 接管<br>FQ24 在本地按温差调频';
  item(() => has('vgo') && LIB.stage === 4 && !OLD(), ME, X.tag(vc.g, GO, [1.3, 1.45, 0.2], `${TG} tag-note`));
  item(() => has('vgo') && LIB.stage === 4 && OLD(), ME, X.tag(C5.g, GO, [1.0, 1.45, 0.4], `${TG} tag-note`));
  // ③ 第 3 步局部：FQ24 判断牌（气泡顶在第一个 FQ24 上，FQ24 发浅蓝光）；第 4 步：两台变频器「设定 / 输出」牌（气泡顶在两台变频器上，不发光：变频器是第三方配套）
  const JUDGE = (where) => `${where}｜<b>FQ24</b>：温差 2.5 ℃ 偏小（现场自己算，不上云）<br>→ 两台变频器降到 <b>40 Hz</b>`;
  const judgeO = item(() => inJudge() && OLD() && open5(), ME, X.tag(C5.inside, JUDGE('B1 配电室 · 5# 柜下排'), [F0, RAIL - 0.15, 0.15], `${TG} tag-cmd`));
  const judgeN = item(() => inJudge() && !OLD() && vc.t > 0.85, ME, X.tag(vc.inside, JUDGE('B1 配电室 · 新变频柜'), [VFQ[0], 0.22, 0.15], `${TG} tag-cmd`));
  const vfdFxO = item(() => inVfd() && OLD() && open5(), ME, X.tag(C5.inside, '', [(SX[0] + SX[1]) / 2, 1.62, 0.34], `${TG} tag-cmd`));
  const vfdFxN = item(() => inVfd() && !OLD() && vc.t > 0.85, ME, X.tag(vc.inside, '', [0, 1.62, 0.4], `${TG} tag-cmd`));
  const vfdFxText = (where, set, out) => `${where}｜1#、2# 泵变频器 设定 <b>${set} Hz</b> · 输出 <b>${out} Hz</b>${out < 50 && out > set ? ' ↓' : ''}`;

  // ---------- 光点 ----------
  const senDots = SENS.map((s, i) => [0, 1, 2].map(() => pulse(SIG, path(senPts(s, i)), { color: '#b8ffcf', r: 0.06 })));
  const senDotsO = SENS.map((s, i) => [0, 1, 2].map(() => pulse(SIG, path([...senOut5(s, i), ...senIn5(i).map(I5)]), { color: '#b8ffcf', r: 0.06 })));
  const cmdDots = V485.map((pts) => pulse(vc.g, path(pts.map(([x, y, z]) => [x, y, z + 0.01])), { color: '#b8ffcf', r: 0.014 }));
  const cmdDotsO = O485.map((pts) => pulse(C5.inside, path(pts.map(([x, y, z]) => [x, y, z + 0.01])), { color: '#b8ffcf', r: 0.012 }));
  const row = mountP1Row(ctx, { modes: ME, count: COUNT, old: () => OLD() });

  // ---------- ③ 读数沿 485 线走（照 01 第 3 条，11-18 用户两次问「温度传感器测出来的数据是无线传递还是接线？」——不画飞过去的弧线） ----------
  //   第 3 步：传感器那两根线叠一根一闪一闪的亮绿线（半径 0.012，不加粗：11-10 01 用户说粗线像水管），光点贴着线跑；④ 拉线那一步也叠
  const GLOWM = new THREE.MeshBasicMaterial({ color: '#7dffa8', transparent: true, opacity: 0.9, toneMapped: false });
  const glow = (pts) => {
    const m = pipe(world, pts, 0.012, GREEN);
    m.material = GLOWM;
    return m;
  };
  const senGlow3 = () => inSpan(LIB, M, [TL.at[S1.wire], TL.judge[0]]);
  item(() => has('tSw') && !OLD() && (stepIs('tSw') || senGlow3()), ME, ...SENS.map((s, i) => glow(senPts(s, i))));
  item(() => has('otw') && OLD() && (stepIs('otw') || senGlow3()), ME, ...SENS.map((s, i) => glow(senOut5(s, i))));
  // ② 看总管那一站、③ 第 2 步：线旁边写明是 485 信号线（接线），光点沿线往配电室跑
  const wireNote = () => LIB.open && LIB.plan?.mode === M && ((LIB.stage === 3 && camIn('p1hdr')) || (fxNow() && inStep1(S1.hdr)));
  item(() => wireNote() && (has('tSw') || has('otw')), ME, X.tag(world, loc(`${B1} · 总管上方`, '<b>485 信号线 · 接线</b>：温度读数沿这根线送到配电室 FQ24'), [SX0 - 2.6, 3.85, Z.TW], `${TG} tag-note`));
  // ---------- ③ 全局段的位置牌（只在全局镜头时出；两头各一块，先写在哪） ----------
  const PUMP_TOP = [(CWP[0].gx + CWP[1].gx) / 2, 1.95, PZ + 0.3], HDR_TOP = [SX0, 3.95, (Z.TW + Z.CW) / 2];
  const CAB_TOP = () => (OLD() ? [C5TOP[0], CAB5.h + 0.45, C5TOP[2]] : V(vc, [0, VC.h + 0.45, 0]));
  const cabTop = X.tag(world, '', CAB_TOP(), `${TG} tag-cmd`);
  item(() => wide1() && inStep1(S1.pump), ME, X.tag(world, 'B1 机房 · 冷却泵 1#、2#｜<b>50 Hz</b> 满转', PUMP_TOP, `${TG} tag-warn`));
  item(() => wide1() && inStep1(S1.pump), ME, X.tag(world, 'B1 机房 · 冷却水总管｜供回水只差 <b>2.5 ℃</b>，水送多了', HDR_TOP, `${TG} tag-warn`));
  item(() => wide1() && inStep1(S1.wire), ME, X.tag(world, 'B1 机房 · 冷却水总管｜两支温度传感器 → 485 线', HDR_TOP, TG));
  const pumpWide = item(() => wide1() && inStep1(S1.slow), ME, X.tag(world, 'B1 机房 · 冷却泵｜跟着转慢', PUMP_TOP, TG));
  item(() => wide1() && (inStep1(S1.wire) || inStep1(S1.slow)), ME, cabTop);
  // 「牌子 → 产品 → 效果」指引（fx-guide.js 的气泡：牌子挪到产品正上方、尖角指着它；产品自己发浅蓝光，泵、变频器不是飞奕的产品不发光）
  const fxGuide = createGuide(ctx)
    // ① 原本状态看冷却泵那一站：泵牌也做成气泡顶在 1#、2# 泵正上方（照 01 第 3 条：悬在半空看不出说的是哪两台）；不发光、不蒙白
    .arrow(() => LIB.open && LIB.stage === 1 && LIB.plan?.mode === M && camIn('p1pumps'), pumpTag, () => CWP[0]?.g, { glow: false, dim: false })
    .arrow(() => LIB.open && LIB.stage === 1 && LIB.plan?.mode === M && camIn('p1pumps'), pumpTag, () => CWP[1]?.g, { glow: false, dim: false })
    .arrow(() => local1(S1.pump), pumpTag, () => CWP[0]?.g, { glow: false }) // 第 1 步局部：泵牌 → 冷却泵 1#、2#
    .arrow(() => local1(S1.pump), pumpTag, () => CWP[1]?.g, { glow: false })
    .arrow(() => playing1() && LIB.fxT >= TL.hot[0] && inStep1(S1.hdr), dtTag, () => SENS[0]?.g) // 第 2 步：温差牌 → 两支温度传感器（传感器发浅蓝光）
    .arrow(() => playing1() && LIB.fxT >= TL.hot[0] && inStep1(S1.hdr), dtTag, () => SENS[1]?.g)
    .arrow(() => inJudge() && OLD(), judgeO, () => fqO[0]) // 第 3 步局部：判断牌 → FQ24（发浅蓝光）
    .arrow(() => inJudge() && !OLD(), judgeN, () => fqN[0])
    .arrow(() => inVfd() && OLD(), vfdFxO, () => vfds5[0], { glow: false }) // 第 4 步：变频器牌 → 两台变频器（第三方配套，不发光）
    .arrow(() => inVfd() && OLD(), vfdFxO, () => vfds5[1], { glow: false })
    .arrow(() => inVfd() && !OLD(), vfdFxN, () => vfds[0], { glow: false })
    .arrow(() => inVfd() && !OLD(), vfdFxN, () => vfds[1], { glow: false })
    .arrow(() => wide1() && inStep1(S1.slow), cabTop, pumpWide) // 第 5 步全局：配电室那块 → 泵旁那块（牌子 → 牌子不做气泡，只是两头都亮着）
    // 第 5 步局部：效果牌 → 两台泵；dim false：讲的是泵转慢，画面不蒙白
    .arrow(() => local1(S1.slow), pumpTag, () => CWP[0]?.g, { dash: () => LIB.fxT < TL.pump[1], glow: false, dim: false })
    .arrow(() => local1(S1.slow), pumpTag, () => CWP[1]?.g, { dash: () => LIB.fxT < TL.pump[1], glow: false, dim: false });

  // ---------- 镜头（自动取景） ----------
  const sp = (i) => SPOTS[i].p;
  // 镜头不隔着楼板看 B1（照 01 第 1、3 条，11-18 用户：「初始化 默认的角度不行，前面有遮挡物（虽然做了透明处理）」）：
  //   冷却泵、总管的近景从南边低处看（LOW，镜头在 B1 层高 4.25 m 以内），全局从南边、略偏东、略高看剖面（S_DIR，机房前墙落下）
  const S_DIR = [0.22, 0.2, 1], LOW = [0.3, 0.16, 1];
  VIEW.p1pumps = () => ({ box: union(bx(-14.2, 0, PZ - 1.1, -9.4, 2.0, PZ + 1.0), ptBox(sp(0), 0.45), ptBox(sp(1), 0.45), ptBox(dtTag.position.toArray(), 0.3)), dir: LOW }); // 11-18：原来 [0.45, 0.5, 1] 从 1F 楼板上面往下看
  // ③ 全局（P.wide）：这一条涉及的地方——B1 机房的冷却泵和冷却水总管（装温度传感器的地方）、B1 配电室的 5# 柜（方式二连北边的新变频柜）
  VIEW.p1wide = () => ({ box: union(bx(-14.2, 0, PZ - 1.1, -9.4, 2.2, PZ + 1.0), ptBox(sp(0), 0.6), ptBox(sp(1), 0.6), ptBox(HDR_TOP, 0.3), ptBox(PUMP_TOP, 0.3), cabBox(C5, 0.2), ...(OLD() ? [] : [cabBox(vc, 0.2)]), ptBox(CAB_TOP(), 0.3)), dir: S_DIR });
  // ③ 第 3 步局部（FQ24 判断）、第 4 步（两台变频器正面）：方式一 5# 柜下排 / 启动器那一排，方式二新变频柜。都从东边、略低处差不多正对着看（柜门开着不挡）
  VIEW.p1oFq = () => ({ box: union(c5box([-0.45, 0.42, -0.3], [0.42, 1.05, 0.12]), ptBox(I5([F0, RAIL - 0.15, 0.15]), 0.05)), dir: [1, 0.1, -0.2], pad: 1.1 }); // 5# 柜下半截：下排导轨（FQ24、开关电源）连上面一点
  VIEW.p1oVfd = () => ({ box: union(c5box([-0.42, 0.66, -0.3], [0.13, 1.6, 0.35]), ptBox(I5([(SX[0] + SX[1]) / 2, 1.62, 0.34]), 0.05)), dir: [1, 0.1, -0.15], pad: 1.06 });
  VIEW.p1fix = () => ({ box: union(cabBox(C5, 0.1), ptBox([C5TOP[0] + 0.3, 2.55, C5TOP[2] + 0.2], 0.5)), dir: [1, 0.3, 0.35] });
  VIEW.p1site = () => ({ box: union(bx(VC.x - 0.4, 0, VC.z - 0.7, VC.x + 0.4, VC.h + 0.4, VC.z + 0.7), cabBox(C5, 0.1)), dir: [1, 0.5, 0.15] });
  VIEW.p1hdr = () => ({ box: union(ptBox(sp(0), 0.6), ptBox(sp(1), 0.6), ptBox(ruleAt, 0.35)), dir: [0.75, 0.2, 1], pad: 1.3 }); // 11-18：原来 [0.45, 0.55, 1] 从 1F 楼板上面看；改成东南边低处（两根总管错开，两支传感器不叠在一起）
  VIEW.p1cab = () => ({ box: union(cabBox(vc, 0.2), ptBox(V(vc, [1.3, 0.8, 0.2]), 0.3)), dir: [1, 0.1, 0.3], pad: 1.02 }); // 门往北开：从东、略偏南看
  const cbox = (a, b) => new THREE.Box3().setFromPoints([new V3(...V(vc, a)), new V3(...V(vc, b))]);
  VIEW.p1cabFx = () => ({ box: union(cbox([-0.45, 0.25, -0.2], [0.45, 1.7, 0.25]), ptBox(V(vc, [1.3, 1.35, 0.2]), 0.25)), dir: [1, 0.15, 0.25], pad: 1.02 });
  const vin = (p) => V(vc, [p[0], p[1], p[2] + vc.inside.position.z]); // 新变频柜柜内某点 → 世界
  VIEW.p1vFq = () => ({ box: union(cbox([-0.4, 0.3, -0.25], [0.4, 0.58, 0.05]), ptBox(vin([VFQ[0], 0.22, 0.15]), 0.05)), dir: [1, 0.1, 0.2], pad: 1.12 });
  VIEW.p1vVfd = () => ({ box: union(cbox([-0.45, 0.32, -0.25], [0.45, 1.6, 0.25]), ptBox(vin([0, 1.62, 0.4]), 0.05)), dir: [1, 0.1, 0.2], pad: 1.04 });
  VIEW.p1door = () => ({ box: union(cabBox(vc, 0.15), ptBox(V(vc, [1.3, 1.45, 0.2]), 0.4)), dir: [1, 0.12, 0.18], pad: 1.04 });
  VIEW.p1feed = () => ({ box: union(cabBox(vc, 0.3), cabBox(C5, 0.3), ptBox([C5TOP[0] + 0.25, FY + 0.3, (C5TOP[2] + pwTop[2]) / 2], 0.3)), dir: [0.9, 0.5, 0.55] }); // 5# 柜顶 → 新变频柜顶那段电源线
  VIEW.p1motor = () => ({ box: union(cabBox(vc, 0.2), bx(VC.x - 0.4, 0, VC.z - 0.8, VC.x + 0.5, 2.4, VC.z + 0.8), bx(-12.4, 0, PZ - 0.9, -9.6, 3.5, 4.2)), dir: [0.12, 0.7, 1], pad: 1.12 });
  VIEW.p1wires = () => ({ box: union(cabBox(vc, 0.2), ptBox(sp(0), 0.4), ptBox(sp(1), 0.4), bx(VC.x, 1.4, VC.z - 0.3, SX0, 4.0, Z.CW + 0.3)), dir: [0.12, 0.6, 1] });
  VIEW.p1km = () => ({ box: union(c5box([-0.47, 0.9, -0.32], [0.47, 2.55, 0.33]), c5box([0.5, 1.6, -0.3], [1.0, 2.55, 0.3]), ptBox(V(C5, [-1.05, 1.5, 0.4]), 0.35)), dir: [1, 0.32, -0.12], pad: 1.05 }); // 新变频柜顶 → 5# 柜里 3# 接触器（从东、略偏北看：5# 柜门往南开，不挡）
  // 方式一：5# 柜（柜门朝东、合页在南：往柜里看时从东、略偏北看，开着的门不挡）
  VIEW.p1oIn = () => ({ box: union(c5box([-0.47, 0.1, -0.32], [0.47, 2.2, 0.33]), ptBox(V(C5, [1.5, 1.6, 0.3]), 0.5)), dir: [1, 0.12, -0.28], pad: 1.03 });
  VIEW.p1oRow = () => ({ box: union(c5box([-0.45, 0.95, -0.3], [0.42, 1.85, 0.1]), ptBox(V(C5, [1.0, 1.4, 0.42]), 0.28)), dir: [1, 0.12, -0.25], pad: 1.04 });
  VIEW.p1oLow = () => ({ box: union(c5box([-0.45, 0.45, -0.3], [0.42, 1.55, 0.1]), ptBox(V(C5, [1.0, 0.95, 0.3]), 0.28)), dir: [1, 0.12, -0.25], pad: 1.04 });
  VIEW.p1oKm = () => ({ box: union(c5box([-0.45, 0.5, -0.3], [0.47, 1.75, 0.1]), ptBox(V(C5, [0.95, 1.55, 0.35]), 0.32)), dir: [1, 0.12, -0.25], pad: 1.04 });
  VIEW.p1oDoor = () => ({ box: union(cabBox(C5, 0.15), ptBox(V(C5, [1.0, 1.45, 0.4]), 0.35), ptBox(V(C5, [1.0, 0.75, 0.4]), 0.3)), dir: [1, 0.12, -0.18], pad: 1.04 });
  VIEW.p1oWires = () => ({ box: union(cabBox(C5, 0.2), ptBox(sp(0), 0.4), ptBox(sp(1), 0.4), bx(C5TOP[0], 1.4, -0.4, SX0, 4.0, Z.CW + 0.3)), dir: [0.12, 0.6, 1] });
  VIEW.p1oFx = () => ({ box: union(c5box([-0.45, 0.5, -0.3], [0.42, 1.6, 0.1]), ptBox(V(C5, [1.0, 1.3, 0.3]), 0.28)), dir: [1, 0.12, -0.25], pad: 1.04 });
  VIEW.p1row = row.view;

  const sensorStep = { text: '冷却供水、回水总管各装一支温度传感器（进回水温度 + 变送器，每个水系统一套），装在冷却泵正上方那段', show: ['tS'], cam: 'p1hdr', doors: [] };
  const goStep = (cab, cam) => ({ text: `调试：变频器设上下限 30～50 Hz，关上${cab}门，把每台变频器的转换开关从「手动」切到「自动」，FQ24 接管调频，通电试运行`, show: ['vgo'], cam, doors: [] });
  const hdrStop = { label: '总管上的安装位', cam: 'p1hdr' };
  const fqSay = TWO ? `FQ24 × ${N0.fq}（每 2 台水泵一个：一个管 1#、2# 的变频器，一个管 3# 备用泵启停）` : `FQ24 × ${N0.fq}（每 2 台水泵一个）`;
  plan = {
    v2: true,
    wide: 'p1wide', // 全局镜头（③ 演示的全局段用；plan-library.js 的 wideOf）
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: '冷却泵',
    fxFlow: 1, // 看效果时水流跟着变慢：tick 里按降频进度改
    roles: {
      FQ24: '电机控制器：485 线手拉手接新加的变频器，按冷却水温差调泵的频率；也管备用泵的启停。每 2 台水泵一个',
      变频器: '新加的变频柜（第三方配套）：常用冷却泵每台一个，让原来定频的泵能调速',
      温度传感器: '冷却供水、回水总管各一支（进回水温度 + 变送器），测温差判断冷却水量够不够',
    },
    stages: {
      1: { say: '冷却泵 1#、2# 原来是定频的，工频 50 Hz 直接启动，一直满转；冷却水供回水温差只有约 2.5 ℃，水量过大。', keys: ['p1Hz', 'p1Dt', 'p1Fix'], doors: [], cam: 'p1pumps', quiet: true, tour: [{ label: '冷却泵和冷却水总管', cam: 'p1pumps', hold: 3.6 }, { label: '配电室 5# 柜 · 原有启动回路', cam: 'p1fix' }] },
      2: { keys: ['p1Fix', 'p1Slots'], doors: [], cam: 'p1fix', quiet: true },
      3: { keys: [], cam: 'p1cab', quiet: true },
      4: { say: '跟着「下一步」一步步装。', quiet: true },
      5: { say: FX_TABLE[1].why[0], keys: ['p1Hz', 'p1Dt', 'p1Pow'], cam: 'p1pumps', fx: true, quiet: true }, // ③ 讲解是表里「节能原理」原话（plan-fx-table.js），进来全显示
      6: { keys: [], doors: [], cam: 'p1row', row: true, quiet: true, hideUplink: true },
    },
    ways: [
      {
        key: 'old',
        name: '原有柜子里加装',
        stages: {
          2: { say: '配电室 5# 柜是客户原有的冷却泵启动柜：柜里 1#、2#、3# 泵各一套工频启动器（接触器 + 热继电器），下排导轨还空着；冷却水总管上有位置装温度传感器。', keys: ['p1Fix', 'p1Slots', 'o5spot'], tour: [{ label: '5# 柜 · 原有启动柜', cam: 'p1fix', hold: 3.0 }, { label: '柜里 · 启动器和空导轨', cam: 'p1oIn', hold: 3.8 }, hdrStop] },
          3: { say: `不另加柜子：5# 柜里 1#、2# 泵的工频启动器换成 2 台变频器，下排空导轨装 ${fqSay}和 75W开关电源，柜门每台变频器加一个转换开关；再加两支温度传感器。`, keys: ['oRm', 'oVfd', 'oFq', 'o485', 'oKm', 'oSw', 'tS', 'otw', 'p1RuleO', 'p1RuleSen'], doors: ['cab5'], cam: 'p1oIn', tour: [{ label: '5# 柜 · 装在原有柜子里', cam: 'p1oIn', hold: 3.8 }, { label: '总管上的温度传感器', cam: 'p1hdr' }] },
          5: { doors: ['cab5'] }, // ③ 分步演示的每一步镜头在 p1-fx.js（fx.steps）
          6: { say: '点 − / + 改水泵台数、常用台数、水系统个数：变频器、FQ24、75W开关电源装进原有启动柜（画成每柜 4 台泵），温度传感器跟着水系统加减，清单跟着变。', hide: ['oRm', 'oVfd', 'oFq', 'o485', 'oKm', 'oSw', 'tS', 'otw', 'vgo'] },
        },
        steps: [
          { text: '打开客户原有的 5# 柜（冷却泵启动柜），断电，拆掉 1#、2# 泵原来的工频启动器（接触器 + 热继电器）；3# 备用泵的不动', show: ['oRm'], cam: 'p1oRow', doors: ['cab5'] },
          { text: '空出来的位置装 2 台变频器（常用水泵每台一个）：进线接原来的分路开关，出线接原来的电机线', show: ['oVfd'], cam: 'p1oRow', doors: ['cab5'] },
          { text: `下排空导轨卡上 ${fqSay}，再卡一个 75W开关电源（接柜里原有的 220V，转 24V，红、黑线接 FQ24）`, show: ['oFq'], cam: 'p1oLow', doors: ['cab5'] },
          { text: '接线：第一个 FQ24 的 485 线（绿）在柜里手拉手接两台变频器', show: ['o485'], cam: 'p1oLow', doors: ['cab5'] },
          ...(TWO ? [{ text: '接线：第二个 FQ24 的启停线（蓝）接 3# 备用泵接触器的线圈，3# 照旧工频启动，由 FQ24 管启停', show: ['oKm'], cam: 'p1oKm', doors: ['cab5'] }] : []),
          { text: '关上柜门，柜门上每台变频器加一个转换开关（手动 / 停止 / 自动）', show: ['oSw'], cam: 'p1oDoor', doors: [] },
          sensorStep,
          { text: '两支温度传感器的线沿顶板拉到 5# 柜，从柜顶进线，沿柜里右边下来，接第一个 FQ24', show: ['otw'], cam: 'p1oWires', doors: [] },
          goStep(' 5# 柜', 'p1oDoor'),
        ],
        fx: fx1Way('old', '冷却水温差只有 2.5 ℃ → 温度传感器经 485 线送到 5# 柜里的 FQ24 → FQ24 在现场算出该降频，经 485 让同一个柜里的两台变频器从 50 Hz 降到 40 Hz → 冷却泵转慢，温差回到约 4.5 ℃（数字是示意）'),
      },
      {
        key: 'new',
        name: '新加变频柜',
        stages: {
          2: { say: '配电室 5# 柜是客户原有的冷却泵启动柜，有冷却泵的电源；5# 柜北边空着，留给新变频柜（挨着 5# 柜，和原有柜子一排）；冷却水总管上有位置装温度传感器。', keys: ['p1Fix', 'p1Slots', 'p1Site'], cam: 'p1site', tour: [{ label: '5# 柜和北边的预留位', cam: 'p1site', hold: 3.4 }, hdrStop] },
          3: { say: `新加一台变频柜（门上贴飞奕标）：常用泵每台一个变频器、${fqSay}，柜里配一个 75W开关电源；柜门每台变频器一个转换开关；再加两支温度传感器。`, keys: ['vcBox', 'vc', 'vpw', 'vmo', 'vfq', 'v485', 'vkm', 'tS', 'tSw', 'p1Rule', 'p1RuleSen'], doors: ['vfdc'], cam: 'p1cab', tour: [{ label: '新变频柜', cam: 'p1cab', hold: 3.6 }, { label: '总管上的温度传感器', cam: 'p1hdr' }] },
          5: { doors: ['vfdc'] }, // ③ 分步演示的每一步镜头在 p1-fx.js（fx.steps）
          6: { say: '点 − / + 改水泵台数、常用台数、水系统个数：新变频柜（画成每柜 4 台泵，柜里变频器、FQ24、75W开关电源）、温度传感器跟着加减，清单跟着变。', hide: ['vcBox', 'vc', 'vpw', 'vmo', 'vfq', 'v485', 'vkm', 'tS', 'tSw', 'vgo'] },
        },
        steps: [
          { text: '5# 柜北边的空位（挨着 5# 柜，和原有柜子一排），先放一台空的新变频柜（门上贴飞奕标），打开柜门', show: ['vcBox'], cam: 'p1cab', doors: ['vfdc'] },
          { text: '柜里装 2 台变频器（常用水泵每台一个）和进线开关', show: ['vc'], cam: 'p1cab', doors: ['vfdc'] },
          { text: `柜里导轨卡上 ${fqSay}，再卡一个 75W开关电源（220V 转 24V，红、黑线接 FQ24）`, show: ['vfq'], cam: 'p1cab', doors: ['vfdc'] },
          { text: '接线：第一个 FQ24 的 485 线（绿）在柜里手拉手接两台变频器', show: ['v485'], cam: 'p1cab', doors: ['vfdc'] },
          { text: '从 5# 柜原有冷却泵回路引电源到新变频柜的进线开关（深色动力电缆）', show: ['vpw'], cam: 'p1feed', doors: ['vfdc'] },
          { text: '两台变频器出线接冷却泵 1#、2# 电机（1#、2# 不再走 5# 柜里的工频启动）', show: ['vmo'], cam: 'p1motor', doors: [] },
          ...(TWO ? [{ text: '第二个 FQ24 的启停线（蓝）从新变频柜顶拉到 5# 柜，接 3# 备用泵接触器的线圈，3# 照旧工频启动，由 FQ24 管启停', show: ['vkm'], cam: 'p1km', doors: ['cab5'] }] : []),
          sensorStep,
          { text: '两支温度传感器的线沿顶板拉回新变频柜，接第一个 FQ24', show: ['tSw'], cam: 'p1wires', doors: ['vfdc'] },
          goStep('新变频柜', 'p1door'),
        ],
        fx: fx1Way('new', '冷却水温差只有 2.5 ℃ → 温度传感器经 485 线送到新变频柜里的 FQ24 → FQ24 在现场算出该降频，经 485 让两台变频器从 50 Hz 降到 40 Hz → 冷却泵转慢，温差回到约 4.5 ℃（数字是示意）'),
      },
    ],
    fx: fx1(''), // ③ 分步演示：步骤表（p1-fx.js；两种装法的步骤表在 ways[i].fx）
    calc: [
      { key: 'pumps', label: '水泵台数（含备用）', def: PRESET.pumps, min: 1, max: PUMP_MAX, cam: 'p1row' },
      { key: 'duty', label: '常用水泵台数', def: PRESET.duty, min: 1, max: PUMP_MAX, cam: 'p1row' },
      { key: 'systems', label: '水系统个数', def: PRESET.systems, min: 1, max: SYS_MAX, cam: 'p1row' },
    ],
    // 产品小卡上的数和首页右边配置清单一样（COUNT）；开关电源是辅料，右边不列：每个装 FQ24 的柜子一个，⑤ 里按每柜 4 台泵画（rowCabs）
    bom: (v, way) => {
      const n = COUNT(v), old = way === 'old', cabs = rowCabs(v.pumps);
      return [
        ['FQ24', n.fq, old ? '每 2 台水泵一个（装进原有启动柜）' : '每 2 台水泵一个'],
        ['变频器', n.vfd, old ? '变频柜：常用水泵对应一个（换掉原有启动柜里的工频启动器）' : '变频柜：常用水泵对应一个'],
        ['温度传感器', n.sens, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）'],
        ['75W开关电源', cabs, '每个装了 FQ24 的柜子一个（画成每柜 4 台泵）'],
      ];
    },
  };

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
    // 屏幕贴在柜子的安装板那一层，不是变频器的子件：变频器没装 / 收起时屏幕跟着收
    const sync = () => arr.forEach((f, i) => f && (f.mesh.visible = list[i].visible && (list[i].userData.s ?? 0) > 0.9));
    return { arr, ensure, sync };
  };
  const lcdN = lcdSet(vc, vfds, 2.4), lcdO = lcdSet(C5, vfds5, 1.8);
  let knobU = 0, door5 = null;

  // 镜头贴近总管时，场景原有的「冷却水泵 1#」这类灰字牌会飘在管子上：这一站先收起
  const pumpNames = labelHider(world, (t) => /^冷却水泵|^冷却塔出水管|^冷却回水管|^冷却泵出水管/.test(t));
  // 冷却水管（main.js 画的总管、冷却泵和主机的支管，连三通、管帽；总管一头在保留区里，整根都不虚化）：镜头在机房西头看配电室时，
  //   镜头退到冷却泵那一带，这些管子正好挡在镜头前面，这几站先收起，别处再放出来。只收 main.js 直接放在场景里的（⑤ 一排里的水系统管子不碰）
  let mains = null, mainsHid = false;
  const COOL = new Set([COOL_S, COOL_R].map((c) => new THREE.Color(c).getHexString()));
  const findMains = () => {
    const list = (window.__scene?.PIPES ?? []).filter((e) => (e.color === COOL_S || e.color === COOL_R) && e.mesh.parent === world).map((e) => e.mesh);
    for (const o of world.children) {
      const m = o.isMesh && !o.geometry?.attributes?.along ? o.userData.preGhost ?? o.material : null;
      if (m?.color && COOL.has(m.color.getHexString())) list.push(o);
    }
    return list;
  };
  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  let T = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, old = on && OLD(), fx = on && fxNow(), t = fx ? LIB.fxT : 0;
    pumpNames(on && (camIn('p1hdr') || westView()));
    const hideMains = on && westView();
    if (hideMains || mainsHid) {
      mains ??= findMains();
      for (const m of mains) m.visible = !hideMains;
      mainsHid = hideMains;
    }
    // 方式一预设场景：第 1 站看 5# 柜门（关着），第 2 站开门看柜里的启动器和空导轨（stages[2].doors 是空的，这里按站开关门）
    const wantDoor = old && LIB.stage === 2 ? camIn('p1oIn') : null;
    if (wantDoor !== null && wantDoor !== door5) X.toggle(C5, wantDoor);
    door5 = wantDoor;
    // ③ 读数（时间线 TL 在 p1-fx.js；全显示时 t ≥ dur，都是放完的值）：变频器输出 50 → 40 Hz 连续降；水泵转慢、合计 11 → 9.9 kW 滚动；温差回升
    const kVs = fx ? span(t, ...TL.hz) : 0, kV = Math.round(10 * kVs) / 10; // kVs 不取整：变频器屏幕上的输出频率连续降
    const kP = fx ? span(t, ...TL.pump) : 0;
    const kD = fx ? span(t, ...TL.dt) : 0;
    const hzV = Math.round(50 - 10 * kV), hzP = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD;
    plan.fxFlow = 1 - 0.2 * kP;
    // 方式一：1#、2# 泵原来的启动器，拆的那一步往外拔出来、往下落，然后收起；不在本条时放回原位
    c5.starters.forEach((g, i) => {
      const u = i < 2 && on ? uRm : 0;
      g.position.set(0, -0.1 * u * u, 0.32 * u);
      g.visible = u < 0.999;
    });
    if (on) {
      const st = LIB.stage, done = st >= 5 || has('vgo'); // 调试完、在看效果：泵已经是变频的
      setTag(pumpTag, pumpText(fx ? hzP : 50, st === 5, has('p1Pow') ? (kP >= 1 ? '9.9 kW ↓ 约 10%' : `${(11 - 1.1 * kP).toFixed(1)} kW`) : '', fx), hzP >= 49);
      setTag(dtTag, dtText(dT, fx), dT < 3);
      const moving = fx && inSpan(LIB, M, TL.dt);
      dtTag.element.classList.toggle('tag-a3moving', moving);
      dtTag.element.classList.toggle('tag-a3hot', inSpan(LIB, M, TL.hot)); // ③ 第 2 步：温差牌放大
      // 总管上两支温度传感器的名字牌：③ 里换成实时读数（回水那支跟着升、正在变时也一闪一闪），出了 ③ 换回原来的名字
      SENS.forEach((s, i) => {
        const el = s.g.userData.tag?.element;
        if (!el) return;
        // 两支挨得近（两根总管只隔 0.36 m）：③ 里读数牌挪到传感器两边（供水往西、回水往东），不和顶上温差牌的气泡叠
        const tg = s.g.userData.tag;
        if (fx) { const h = SEN_LIVE[i](dT, moving); el.dataset.p1orig ??= el.innerHTML; if (el.dataset.p1h !== h) (el.innerHTML = h), (el.dataset.p1h = h); el.classList.toggle('tag-a3moving', moving && i === 1); tg.position.set(i ? 0.42 : -0.42, 0.12, 0); }
        else if (el.dataset.p1h) (el.innerHTML = el.dataset.p1orig), delete el.dataset.p1h, el.classList.remove('tag-a3moving'), tg.position.set(0, 0.5, 0);
      });
      // ③ 第 4 步「变频器调整」的牌：设定一下就到 40（485 光点到了以后），输出按减速时间慢慢降（照 01 第 3 条）
      const setHz = fx && t >= TL.set[0] ? 40 : 50, outHz = fx ? Math.round(50 - 10 * kVs) : 50;
      setTag(vfdFxO, vfdFxText('B1 配电室 · 5# 柜', setHz, outHz));
      setTag(vfdFxN, vfdFxText('B1 配电室 · 新变频柜', setHz, outHz));
      setTag(cabTop, OLD() ? (inStep1(S1.slow) ? 'B1 配电室 · 5# 柜｜变频器降到 <b>40 Hz</b>' : 'B1 配电室 · 5# 柜｜FQ24 收到读数') : inStep1(S1.slow) ? 'B1 配电室 · 新变频柜｜变频器降到 <b>40 Hz</b>' : 'B1 配电室 · 新变频柜｜FQ24 收到读数');
      cabTop.position.set(...CAB_TOP());
      const text = (i) => (done ? vfdText(i, fx ? hzV : 50, hzV < 49 ? '降频' : st === 4 ? '调试完成' : '') : vfdNew(i));
      for (const list of [vfds, vfds5]) list.forEach((g, i) => setTag(g.userData.label, text(i)));
      // 柜子「点击开门」牌：镜头在冷却泵、总管或 ⑤ 时收起；5# 柜那块和说明牌挨着，看 5# 柜里的时候也收起
      const away = onPumps() || st === 6;
      vc.tag.userData.pieceVis = !away && !atVc();
      C5.tag.userData.pieceVis = !away && !has('p1Fix') && !atC5() && !atVc() && !camIn('p1oDoor', 'p1door', 'p1feed', 'p1km'); // 看新变频柜那几站也收：嵌在首页 800 宽里这块牌落在左上角「← 返回」那一条
      // 柜门转换开关（调试那一步从「手动」转到「自动」）、运行灯（转到自动、变频器带泵跑起来才亮）、变频器屏幕
      knobU = stepIs('vgo') ? Math.min(1, knobU + dt / 1.2) : done ? 1 : 0;
      const powered = old ? has('oVfd') : has('vpw');
      for (const sw of old ? sws5 : sws) (sw.update(dt, { running: knobU > 0.95 && powered }), sw.set(knobU)); // update 会把手柄往挡位上拉，set 放在后面按本条的进度摆
      const L = old ? lcdO : lcdN;
      L.ensure();
      // 变频器屏幕（③ 第 4 步）：485 指令一到，先闪两下「40.00」（收到新的设定），再按减速时间显示输出频率，50.00 连续降到 40.00
      const setOn = fx && t >= TL.set[0] && t < TL.set[1];
      L.arr.forEach((f) => f && f(!powered ? '' : done && knobU > 0.95 ? (setOn ? (Math.floor((t - TL.set[0]) / 0.2) % 2 ? '' : '40.00') : (fx ? 50 - 10 * kVs : 50).toFixed(2)) : '0.00', powered ? 'Hz' : ''));
      // 方式一：温度传感器线在顶板上那一段，镜头在 5# 柜前时先收起（共用部分每帧先按步骤键开好，这里再关）
      if (old && (atC5() || camIn('p1oDoor'))) for (const o of oRuns) o.visible = false;
      // 镜头在配电室这边：冷却泵、温差两块读数牌在画面外的远处，收起（共用部分每帧先按步骤键开好，这里再关）
      if (westView()) pumpTag.userData.hidden = dtTag.userData.hidden = true;
      // ③ 全局段：只挂两头的位置牌，泵、温差两块读数牌收起（共用部分每帧先按步骤键开好，这里同一帧再关）
      if (wide1()) pumpTag.userData.hidden = dtTag.userData.hidden = true;
      if (camIn('p1hdr')) pumpTag.userData.hidden = true; // 看总管的近景：泵牌在画面下面外头（11-18 自查 ③ 第 2 步「出画面 100%」）
    }
    lcdN.sync(), lcdO.sync();
    for (const [tg, cab] of psuTags) if (on && cab.t < 0.85) tg.userData.hidden = true;
    // 光点（都贴着线跑，不画弧线）：③ 第 3 步温度读数 → FQ24 单程跑一趟（TL.sen），第 4 步 FQ24 → 变频器单程（TL.vfd，最后一颗到了才开始降）；
    //   ④ 传感器线接好那一步、② 看总管那一站、③ 第 2 步读数来回循环跑；接 485 那一步 FQ24 ↔ 变频器来回跑
    const wired = on && (stepIs('tSw') || stepIs('otw') || wireNote()), w = (T % 2.6) / 2.2;
    const sen3 = fx && inSpan(LIB, M, TL.sen) ? (t - TL.sen[0]) / (TL.sen[1] - TL.sen[0]) : null;
    const sen = (f, i) => f(sen3 !== null ? sen3 * 1.3 - i * 0.15 : wired && w <= 1 ? w - i * 0.12 : null);
    senDots.forEach((ds) => ds.forEach((f, i) => (on && !old ? sen(f, i) : f(null))));
    senDotsO.forEach((ds) => ds.forEach((f, i) => (old ? sen(f, i) : f(null))));
    const tune = on && (stepIs('v485') || stepIs('o485')), u = (T % 1.6) / 0.8 <= 1 ? (T % 1.6) / 0.8 : 2 - (T % 1.6) / 0.8;
    const cmd = (f) => f(fx ? (t > TL.vfd[0] && t < TL.vfd[1] + 0.05 ? Math.min(1, (t - TL.vfd[0]) / (TL.vfd[1] - TL.vfd[0])) : null) : tune ? u : null);
    cmdDots.forEach((f) => (on && !old ? cmd(f) : f(null)));
    cmdDotsO.forEach((f) => (old ? cmd(f) : f(null)));
    fxGuide.tick(dt);
    row.tick(dt, mode);
  }

  // region：冷却泵（含进出水支管）、冷却水总管（冷却塔出水管、冷却回水管、冷却泵出水管，只留冷却水颜色的管子）
  const HDRS = [Z.TW, Z.CW, Z.CD].map((zc) => [[-14.2, 2.7, zc - 0.15], [-9.4, 3.2, zc + 0.15], [COOL_S, COOL_R]]);
  return { plan, tick, region: [[[-14.2, 0, 2.1], [-9.4, 1.9, 4.1]], ...HDRS] };
}
