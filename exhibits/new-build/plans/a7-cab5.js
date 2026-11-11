// 方案库 · 配电室 5# 柜能开门的版本（01-2 号窗口，2026-11-11）。客户原有的水泵启动柜：进线开关 + 三路「分路开关 → 接触器 → 热继电器」工频直接启动，不贴飞奕标。
// 为什么要它：main.js 里 5# 柜是个实心壳（shellCabinet），没有门、打不开。第 7 条方式一「原有柜子里加装」要打开 5# 柜、拆掉启动器、装变频器，
//   所以这里另建一台同位置、同尺寸、能开门的柜子，只在调用它的方案里显示；显示时把 main.js 那个实心壳（柜体、门板、把手三块）临时收起，不显示时原样放回；
//   「配电室 5# 柜」灰字牌在调用它的方案打开期间一直收起。main.js 不动；别的方案里 5# 柜照旧是实心壳。5# 柜门上的 3 块电表是产品件，方案库里本来就不显示，这里不碰。
// 单独一个文件、一个导出函数：别的条（例如第 9 条换水泵接回原有柜子）要用同一台柜子可以直接调，各条用自己的门名（doorName）。
// 用法：const c5 = mountCab5(ctx, { modes: [方案号], show: () => LIB.stage !== 6 })；每帧 c5.tick(现在是不是本条)。
//   c5.cab 柜子（X.cabinet 的记录：g / inside / pivot / t …）；c5.starters[i] 第 i 路的启动器（接触器 + 热继电器 + 它的接线，一个组，拆的时候整组挪走）；
//   c5.panel 门上的「工频直接启动」面板；c5.addPanel(draw) 再贴一块同位置的面板（改造后的样子），由调用的方案自己按步骤开关。
// 柜内坐标（c5.cab.inside）：x 往北、y 离地、z 离安装板；三路在 x = CAB5.slots，启动器那一排 y CAB5.row，下排空导轨 y CAB5.rail。
import { THREE } from '../kit/exhibit-kit.js';
import { Parts, decal, FONT } from '../parts.js';
import { duct, rail } from '../chiller-panels.js';
import { terminals, startPanelDraw } from './a7-parts.js';

export const CAB5 = { dx: 0.325, z: 0.12, w: 0.95, h: 2.2, d: 0.65, slots: [-0.28, 0, 0.28], row: [1.1, 1.52], qf: 1.575, rail: 0.72, panel: [0.475, 0.98] };
const PH = ['#e8c22a', '#2fa14a', '#c8302b'], COPPER = '#c9824a', DARK = '#2b2f33', LUG = [-0.018, 0, 0.018];

export function mountCab5(ctx, { modes, show = () => true, doorName = 'cab5', title = '冷冻泵启动柜 · 工频直接启动', names = ['1# 泵', '2# 泵', '3# 泵（备用）'] }) {
  const { X, world, item, door, AX0 } = ctx;
  const { w, h, d } = CAB5;
  const cab = X.cabinet({ at: [AX0 + CAB5.dx, 0, CAB5.z], rotY: Math.PI / 2, w, h, d, plate: ['一期配电室', '5# 柜'], logo: false, name: '配电室 5# 柜', near: true, fly: true }); // 客户原有的柜子：不贴飞奕标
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
    rail(P, [-0.4, 0.4], 1.62, 0); // 三路分路开关那根导轨
    rail(P, [-0.4, 0.4], CAB5.rail, 0); // 下排导轨：原来就空着
    P.block([-0.36, 0.1, 0.0], [-0.1, 0.12, 0.012], COPPER, 'metal'); // 接地铜排
    // 三路分路开关（小型断路器 3P，留着不拆）：白壳 + 深色手柄；上口从线槽取电
    for (const x of CAB5.slots) {
      P.block([x - 0.027, CAB5.qf, 0.008], [x + 0.027, 1.665, 0.07], '#e9ebec');
      P.block([x - 0.02, 1.612, 0.07], [x + 0.02, 1.63, 0.079], '#3d4247');
      LUG.forEach((dx, k) => P.tube([[x + dx, 1.74, 0.04], [x + dx, 1.665, 0.04]], 0.0035, PH[k]));
    }
    // 三根出线电缆（去水泵电机）：从右边竖线槽顶上出柜顶
    for (const x of [0.423, 0.435, 0.447]) P.tube([[x, 2.1, 0.02], [x, 2.18, 0.02]], 0.005, DARK);
    P.build(cab.inside);
    terminals(cab.inside, [-0.38, 0.38], 0.28); // 出线端子排 X1
    decal(cab.inside, 0.09, 0.022, [0, 1.808, 0.0905], (c, W, H) => {
      c.fillStyle = '#f2f4f5'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a3036'; c.font = `bold ${H * 0.6}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('QF 进线 380V', W / 2, H / 2 + 1);
    }, { px: 192 });
    // 每一路的名字：贴在进线开关下面那根线槽的盖板上
    CAB5.slots.forEach((x, i) => decal(cab.inside, 0.16, 0.03, [x, 1.765, 0.0408], (c, W, H) => {
      c.fillStyle = '#f2f4f5'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a3036'; c.font = `bold ${H * 0.62}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(names[i], W / 2, H / 2 + 1);
    }, { px: 256 }));
  }
  // ---------- 三路工频启动器（每路一个组：接触器 KM + 热继电器 FR + 分路开关到它、它到出线线槽的线）。拆的时候整组挪走 ----------
  const starters = CAB5.slots.map((x, i) => {
    const g = new THREE.Group();
    cab.inside.add(g);
    const P = new Parts();
    P.block([x - 0.045, 1.34, 0.008], [x + 0.045, 1.5, 0.095], '#3d4247'); // 接触器
    P.block([x - 0.034, 1.385, 0.095], [x + 0.034, 1.455, 0.1], '#d9dcde');
    P.block([x - 0.012, 1.405, 0.1], [x + 0.012, 1.435, 0.106], '#1d1f22');
    P.block([x - 0.04, 1.17, 0.008], [x + 0.04, 1.325, 0.08], '#5a6066'); // 热继电器
    P.block([x - 0.022, 1.225, 0.08], [x - 0.008, 1.243, 0.087], '#c8302b');
    P.block([x + 0.008, 1.225, 0.08], [x + 0.022, 1.243, 0.087], '#2457c5');
    LUG.forEach((dx, k) => {
      for (const y of [1.49, 1.35, 1.18]) P.box([x + dx * 1.5, y, 0.097 - (y < 1.3 ? 0.015 : 0)], [0.012, 0.012, 0.004], COPPER, 'metal');
      P.tube([[x + dx, CAB5.qf, 0.04], [x + dx, 1.5, 0.04]], 0.0035, PH[k]); // 分路开关下口 → 接触器
      P.tube([[x + dx * 1.5, 1.17, 0.04], [x + dx * 1.5, 1.05, 0.04]], 0.004, DARK); // 热继电器下口 → 出线线槽（去电机）
    });
    P.build(g);
    decal(g, 0.08, 0.018, [x, 1.42, 0.1066], (c, W, H) => {
      c.fillStyle = '#e9ebec'; c.font = `bold ${H * 0.7}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`KM${i + 1}`, W / 2, H / 2 + 1);
    }, { px: 160 });
    return g;
  });

  // ---------- 柜门：三台泵的「运行 / 停止灯 + 启动 / 停止按钮」面板（门外面 z = 0.02，在标识牌下面、把手左边） ----------
  const addPanel = (draw) => decal(cab.pivot, 0.56, 0.36, [CAB5.panel[0], CAB5.panel[1], 0.0206], draw, { px: 512 });
  const panel = addPanel(startPanelDraw(false, '', title));

  // ---------- main.js 的实心壳：本柜显示时收起，不显示时放回 ----------
  // 按三块盒子的位置和大小找（柜体、门板、把手），不按名字、不按先后；找不齐就不动它，只提示一声
  const z0 = CAB5.z - 0.475, z1 = CAB5.z + 0.475, x1 = AX0 + 0.65;
  const WANT = [
    [[AX0, 0, z0], [x1, h, z1]],
    [[x1, 0.05, z0 + 0.03], [x1 + 0.015, h - 0.05, z1 - 0.03]],
    [[x1 + 0.015, h * 0.45, z0 + 0.08], [x1 + 0.03, h * 0.45 + 0.15, z0 + 0.1]],
  ];
  const bb = new THREE.Box3();
  const same = (b, [a, c]) => Math.abs(b.min.x - a[0]) + Math.abs(b.min.y - a[1]) + Math.abs(b.min.z - a[2]) + Math.abs(b.max.x - c[0]) + Math.abs(b.max.y - c[1]) + Math.abs(b.max.z - c[2]) < 0.012;
  let shell = null, hid = false;
  const findShell = () => {
    const list = [];
    let root = world;
    while (root.parent) root = root.parent;
    root.updateMatrixWorld(true);
    const walk = (o) => {
      if (o === cab.g) return; // 自己这台不算
      if (o.isMesh && o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        if (WANT.some((r) => same(bb, r))) list.push(o);
      }
      for (const c of o.children) walk(c);
    };
    walk(root);
    if (list.length !== WANT.length) console.warn(`方案库 5# 柜：main.js 的实心壳应该有 ${WANT.length} 块，找到 ${list.length} 块`);
    return list;
  };
  // 「配电室 5# 柜」灰字牌：调用它的方案打开期间一直收起（⑥ 里也收：那一块全场虚化，不该单独冒一块牌）。
  // 用 pieceVis 收，不动 hidden：方案库的虚化按 hidden 记账（切方案时先虚化、后跑这里），动 hidden 会让这块牌在别的方案里漏出来
  let nameTags = null, tagHid = false;
  function tick(on) {
    if (!!on !== tagHid) {
      if (!nameTags) (nameTags = []), world.traverse((o) => o.isCSS2DObject && o.element.textContent === '配电室 5# 柜' && nameTags.push(o));
      for (const t of nameTags) on ? (t.userData.pieceVis = false) : delete t.userData.pieceVis;
      tagHid = !!on;
    }
    const want = !!on && !!show();
    if (want === hid) return;
    shell ??= findShell();
    for (const m of shell) m.visible = !want;
    hid = want;
  }
  return { cab, starters, panel, addPanel, tick };
}
