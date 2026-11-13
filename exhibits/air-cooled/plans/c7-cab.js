// 方案库 · 03 第 7、8 条用的「原有水泵启动柜」（2026-11-12 01-2 号窗口，照 04 的 plans/p1-cab5.js 改）。
// 为什么要它：lib-ac.js 里共用的原有水泵柜（LPC）画的是「已经有两台变频器」的柜子（第 4～6 条用），和第 7、8 条「水泵原来是定频的」对不上。
//   这里另建一台同位置、同尺寸、能开门的：进线开关 + 两路「分路开关 → 接触器 → 热继电器」工频直接启动（冷冻水泵 1#、2#），不贴飞奕标。
//   只在调用它的方案里显示；调用的方案每帧把 LPC 收起（共用部分每帧先把 LPC 打开，方案的 tick 在后面跑，再关掉）。
// 用法：const sc = mountStarterCab(ctx, { modes: [方案号], show: () => LIB.stage !== 6, doorName: 'scab' })；每帧 sc.tick(现在是不是本条)。
//   sc.cab 柜子（X.cabinet 的记录）；sc.starters[i] 第 i 路启动器（一个组，拆的时候整组挪走）；sc.km[i] 第 i 路接触器线圈端子（柜内坐标，FQ24 的启停线接这里）；
//   sc.panel 门上「工频直接启动」面板；sc.addPanel(draw) 再贴一块同位置的面板（改造后的样子）；sc.panelDraw(after, moved) 画面板。
// 柜内坐标（sc.cab.inside）：x 往东、y 离地、z 离安装板（柜门朝南 +z）；两路在 x = SCAB.slots（1# 在西、2# 在东），启动器那一排 y SCAB.row，下排空导轨 y SCAB.rail。
import { THREE } from '../kit/exhibit-kit.js';
import { Parts, decal, FONT, duct, rail, terminals } from './c7-parts.js';

export const SCAB = { x: 3.4, z: 3.5, w: 0.95, h: 2.2, d: 0.65, slots: [-0.2, 0.2], row: [1.1, 1.52], qf: 1.575, rail: 0.72, panel: [0.475, 0.98] };
const PH = ['#e8c22a', '#2fa14a', '#c8302b'], COPPER = '#c9824a', DARK = '#2b2f33', LUG = [-0.018, 0, 0.018];

// 门面板：两台泵各一组「运行灯 · 停止灯 · 启动 / 停止按钮」。after：1# 已经不走工频启动了，这一组灯灭、下面标一行字 moved
export function panelDraw(after, moved = '已改成变频', title = '冷冻水泵启动柜 · 工频直接启动') {
  return (c, W, H) => {
    c.fillStyle = '#e3e6e8';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#7d848a';
    c.lineWidth = 4;
    c.strokeRect(3, 3, W - 6, H - 6);
    c.fillStyle = '#2a3036';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `bold ${H * 0.11}px ${FONT}`;
    c.fillText(title, W / 2, H * 0.12);
    for (let i = 0; i < 2; i++) {
      const cx = W * (0.3 + i * 0.4), gone = after && i === 0, run = !gone && i === 0;
      const dot = (x, y, r, col) => (c.beginPath(), c.arc(x, y, r, 0, Math.PI * 2), (c.fillStyle = col), c.fill());
      dot(cx - W * 0.06, H * 0.36, H * 0.07, run ? '#3dff6e' : '#2c5a3a');
      dot(cx + W * 0.06, H * 0.36, H * 0.07, !run && !gone ? '#ff4a3d' : '#5a2c2c');
      dot(cx - W * 0.06, H * 0.58, H * 0.06, '#2f9e4f');
      dot(cx + W * 0.06, H * 0.58, H * 0.06, '#c8302b');
      c.fillStyle = '#2a3036';
      c.font = `${H * 0.075}px ${FONT}`;
      c.fillText('运行   停止', cx, H * 0.47);
      c.font = `bold ${H * 0.09}px ${FONT}`;
      c.fillText(`${i + 1}# 泵${i ? '（备用）' : ''}`, cx, H * 0.75);
      if (gone) (c.fillStyle = '#c2410c'), (c.font = `bold ${H * 0.075}px ${FONT}`), c.fillText(moved, cx, H * 0.88);
    }
  };
}

export function mountStarterCab(ctx, { modes, show = () => true, doorName = 'scab', names = ['冷冻水泵 1#', '冷冻水泵 2#（备用）'] }) {
  const { X, item, door, ROOF, LPC } = ctx;
  const { w, h, d } = SCAB;
  const cab = X.cabinet({ fly: true, at: [SCAB.x, ROOF, SCAB.z], w, h, d, plate: ['风冷机房', '水泵柜'], logo: false, name: '水泵柜（原有 · 工频启动）', near: true }); // 客户原有的柜子：不贴飞奕标
  door(doorName, cab);
  item(() => !!show(), modes, cab.g);

  // ---------- 柜里原有的东西（不随方案变的部分） ----------
  {
    const P = new Parts();
    // 进线开关（塑壳断路器）：深灰壳 + 面板 + 手柄 + 上下各三个铜接线端子
    P.block([-0.075, 1.84, 0], [0.075, 2.08, 0.09], '#3d4247');
    P.block([-0.064, 1.9, 0.09], [0.064, 2.02, 0.1], '#545a60');
    P.box([0, 1.975, 0.112], [0.026, 0.04, 0.024], '#1d1f22');
    P.box([0, 1.92, 0.1006], [0.08, 0.012, 0.001], '#e9ebec');
    for (const y of [1.828, 2.092]) for (const x of [-0.04, 0, 0.04]) P.box([x, y, 0.05], [0.02, 0.022, 0.026], COPPER, 'metal');
    [-0.04, 0, 0.04].forEach((x, k) => {
      P.tube([[x, 2.103, 0.05], [x, 2.17, 0.05]], 0.006, PH[k]); // 进线（从柜顶下来）
      P.tube([[x, 1.817, 0.05], [x, 1.79, 0.05]], 0.0045, PH[k]); // 进线开关下口 → 下面的线槽
    });
    // 线槽：左右两根竖的；进线开关下面、启动器下面、空导轨下面各一根横的
    duct(P, [-0.455, 0.12], [-0.415, 2.1], 0, 0.04);
    duct(P, [0.415, 0.12], [0.455, 2.1], 0, 0.04);
    duct(P, [-0.41, 1.74], [0.41, 1.79], 0, 0.04);
    duct(P, [-0.41, 1.0], [0.41, 1.05], 0, 0.04);
    duct(P, [-0.41, 0.42], [0.41, 0.47], 0, 0.04);
    rail(P, [-0.4, 0.4], 1.62, 0); // 两路分路开关那根导轨
    rail(P, [-0.4, 0.4], SCAB.rail, 0); // 下排导轨：原来就空着
    P.block([-0.36, 0.1, 0.0], [-0.1, 0.12, 0.012], COPPER, 'metal'); // 接地铜排
    for (const x of SCAB.slots) {
      P.block([x - 0.027, SCAB.qf, 0.008], [x + 0.027, 1.665, 0.07], '#e9ebec'); // 分路开关（小型断路器 3P，留着不拆）
      P.block([x - 0.02, 1.612, 0.07], [x + 0.02, 1.63, 0.079], '#3d4247');
      LUG.forEach((dx, k) => P.tube([[x + dx, 1.74, 0.04], [x + dx, 1.665, 0.04]], 0.0035, PH[k]));
    }
    // 出线电缆（去两台水泵电机）：从左边竖线槽底下出柜底（main.js 原来那根电机电缆就是从柜底往西走的）
    for (const x of [-0.423, -0.435]) P.tube([[x, 0.12, 0.02], [x, 0.0, 0.02]], 0.005, DARK);
    P.build(cab.inside);
    terminals(cab.inside, [-0.38, 0.38], 0.28); // 出线端子排 X1
    decal(cab.inside, 0.09, 0.022, [0, 1.808, 0.0905], (c, W, H) => {
      c.fillStyle = '#f2f4f5'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a3036'; c.font = `bold ${H * 0.6}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('QF 进线 380V', W / 2, H / 2 + 1);
    }, { px: 192 });
    SCAB.slots.forEach((x, i) => decal(cab.inside, 0.2, 0.03, [x, 1.765, 0.0408], (c, W, H) => {
      c.fillStyle = '#f2f4f5'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a3036'; c.font = `bold ${H * 0.55}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(names[i], W / 2, H / 2 + 1);
    }, { px: 256 }));
  }
  // ---------- 两路工频启动器（每路一个组：接触器 KM + 热继电器 FR + 进出的线）。拆的时候整组挪走 ----------
  const starters = SCAB.slots.map((x, i) => {
    const g = new THREE.Group();
    cab.inside.add(g);
    const P = new Parts();
    P.block([x - 0.045, 1.34, 0.008], [x + 0.045, 1.5, 0.095], '#3d4247'); // 接触器
    P.block([x - 0.034, 1.385, 0.095], [x + 0.034, 1.455, 0.1], '#d9dcde');
    P.block([x - 0.012, 1.405, 0.1], [x + 0.012, 1.435, 0.106], '#1d1f22');
    P.block([x - 0.04, 1.17, 0.008], [x + 0.04, 1.325, 0.08], '#5a6066'); // 热继电器
    P.block([x - 0.022, 1.225, 0.08], [x - 0.008, 1.243, 0.087], '#c8302b');
    P.block([x + 0.008, 1.225, 0.08], [x + 0.022, 1.243, 0.087], '#2457c5');
    P.block([x + 0.045, 1.4, 0.03], [x + 0.055, 1.44, 0.07], '#c9a13b', 'metal'); // 线圈接线端子（A1 / A2，在接触器右侧）
    LUG.forEach((dx, k) => {
      for (const y of [1.49, 1.35, 1.18]) P.box([x + dx * 1.5, y, 0.097 - (y < 1.3 ? 0.015 : 0)], [0.012, 0.012, 0.004], COPPER, 'metal');
      P.tube([[x + dx, SCAB.qf, 0.04], [x + dx, 1.5, 0.04]], 0.0035, PH[k]); // 分路开关下口 → 接触器
      P.tube([[x + dx * 1.5, 1.17, 0.04], [x + dx * 1.5, 1.05, 0.04]], 0.004, DARK); // 热继电器下口 → 出线线槽（去电机）
    });
    P.build(g);
    decal(g, 0.08, 0.018, [x, 1.42, 0.1066], (c, W, H) => {
      c.fillStyle = '#e9ebec'; c.font = `bold ${H * 0.7}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`KM${i + 1}`, W / 2, H / 2 + 1);
    }, { px: 160 });
    return g;
  });
  const km = SCAB.slots.map((x) => [x + 0.055, 1.42, 0.05]);

  // ---------- 柜门面板（门外面 z = 0.02） ----------
  const addPanel = (draw) => decal(cab.pivot, 0.56, 0.36, [SCAB.panel[0], SCAB.panel[1], 0.0206], draw, { px: 512 });
  const panel = addPanel(panelDraw(false));

  // 共用的原有水泵柜（LPC，有变频器的那台）：本条里每帧收起（共用部分每帧先按「在不在方案库」打开它，方案的 tick 在后面跑）
  const tick = (on) => {
    if (on && LPC?.g) LPC.g.visible = false;
  };
  return { cab, starters, km, panel, addPanel, panelDraw, tick };
}
