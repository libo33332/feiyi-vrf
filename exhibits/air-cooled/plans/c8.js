// 方案库 · 风冷热泵 · 中投资 · 第 8 条「实现单台机组启停控制，配合电动阀控制关闭多余水路」（原文第 137 行，5%*50%）。网址 ?lib=8，方案号 15。
// 原文设备：W01P（每个系统一个）、WTEE（每台一个）、电动阀（每台一个）、变频器（常用水泵一个）。2026-11-12 01-2 号窗口写，画面为主（v2）。
// 口径（11-12 大脑定，依据产品知识库 03：WTEE「两主一从」、建议每个从机单元一个；W01P 只有 1 路 RTU、没有开关量输出）：
//   - 「台」= 每台模块。WTEE 每台模块一个：主 1 = 原有主控模块，主 2 = W01P，从 = 这台模块；W01P 的 485 手拉手接各个 WTEE，能单独启停每一台模块。
//   - 电动阀每台模块一个，装在它的进水（回水）支管上，接这台模块电控箱里的水阀输出：模块停了自己关阀（接法待核，只在接线那一步标）。
//   - 变频器（常用水泵一个）：W01P 经 485（和 WTEE 同一路手拉手）调频率（待核，只在接线那一步标）。WTEE 是 DC12V，取电按现场核（只在装 WTEE 那一步标）。
// 故事：① 8 台模块并成一组整组开、出水 7 ℃，负荷低时也 8 台全开，水泵 50 Hz 定频满转 → ② 推荐：W01P + 每台模块 WTEE + 每台模块电动阀 + 变频器 →
//   ③ 节能：平台 / W01P 判断负荷低 → 经 WTEE 停掉 3#、4#、7# 三台 → 这三台的电动阀关掉、不走水 → 水量要得少 → W01P 让变频器 50 → 38 Hz → 机组 + 水泵少用电（约省 5%）→
//   ④ 预设场景 + 一步步装 → ⑤ 系统数、主机台数（每台模块）、常用水泵台数。
// 两种装法：
//   方式一 old「原有柜子里加装」：W01P + 30W开关电源装进 8# 主控模块的电控箱（同第 1 条）；WTEE 装进每台模块自己的电控箱；变频器装进原有水泵柜（拆 1# 泵的工频启动器，同第 7 条方式一）。
//   方式二 new「新加柜子」：8# 主控模块旁边挂一个新的飞奕箱（W01P + 30W开关电源、8 个 WTEE + 75W开关电源），各台模块的 485 线沿屋面桥架走成一束拉到箱里；
//     变频器进新变频柜（同第 7 条方式二：原有水泵柜西边挨着放）。
// 这一条自己画：每台模块能开门的电控箱（8# 用 main.js 的 EBOX，另外 7 台本条里把实心箱收起、换成能开门的）、W01P 一套、WTEE、电动阀、桥架和线、工频启动柜（c7-cab.js）、新变频柜、飞奕箱。
//   不借用别的条的件（lib-ac.js 的 W_S、PUMP_S 都不用加 15）。WTEE 不在产品库：照 01 的 plans/a4-parts.js 自己画，不走 piece()，清单里照原文列。
// 2026-11-18 晚（bbx-03b）照 01 小投资第 3、4 条 11-18 定型的做法改（plan.std18）：
//   ③ 改成点着翻的 9 步（plans/c8-fx.js）：问题 → W01P 上云 → 云下发 → 485 总线到 WTEE → WTEE 停三台（设备调整）→ 电动阀关 → 变频器调整 → 少出力 → 结果；
//     只有 W01P 的 4G 画弧线，485 都是光点贴着线跑；云挪到楼外（东墙外、比屋面高 1.6 m，ctx.CLOUD_OUT；原来在屋面正上方）。
//   ④ 第 1 步总览「要装 4 处」（方式二 3 处），安装位浅蓝一亮一暗；之后「第 N 处｜…」，最后「N 处都装好」上云 + 调试；WTEE、开关电源照第 1 条卡装；新飞奕箱、新变频柜落位后闪两下。
// 数字（120 → 114 kW、50 → 38 Hz、出水 7 ℃）都是教学示意，不是实测。
import { THREE } from '../kit/exhibit-kit.js';
import { pipe, block, cyl, mat, M as MAT, SUP, RET } from '../kit/equipment.js';
import { circuit } from '../../../src/scene-kit.js';
import { eValve } from '../valve-glb.js';
import { Parts, decal, FONT, duct, rail, pumpStation, lcd, terminals, dashedBox } from './c7-parts.js';
import { mountStarterCab, SCAB } from './c7-cab.js';
import { span } from '../fx-steps.js';
import { FX_TABLE } from '../plan-fx-table.js';
import { TL, S8, fx8, fx8Way, inSpan, camAt } from './c8-fx.js';
import { createGuide } from '../fx-guide.js';
import { doorShim } from './door-shim.js';
import { spreadTags } from './ov-spread.js';

export const META = { mode: 15, name: '风冷热泵 · 单台机组启停 + 电动阀关多余水路', products: ['W01P', '30W开关电源', '电动阀', '变频器'] };
// 台数算法（右边配置清单：W01P = 系统数，WTEE、电动阀 = 主机台数（每台模块），变频器 = 常用水泵台数）
export const COUNT = (v) => ({ w01: v.systems, wtee: v.chillers, valve: v.chillers, vfd: v.duty });
const PRESET = { systems: 1, chillers: 8, duty: 1 };
const STOP = [2, 3, 6]; // ③ 里停掉的三台：3#、4#、7#（8# 是主控模块，照常开）

// WTEE 中央空调三通转换器（54 × 82 × 32 mm，照 01 plans/a4-parts.js 的 wtee 画）：黑壳、编号贴纸、两颗灯、底部绿色端子；z 是背面，正面朝父组 +z
const WFONT = '"PingFang SC","Microsoft YaHei",sans-serif';
const LED_ON = new THREE.MeshBasicMaterial({ color: '#52f07a', toneMapped: false });
function wtee(parent, [x, y, z], s = 1, n = '1#') {
  const W = 0.054 * s, H = 0.082 * s, D = 0.032 * s;
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  block(g, [-W / 2, -H / 2, 0], [W / 2, H / 2, D], mat('#1f2326', { rough: 0.45 }));
  const cv = document.createElement('canvas');
  cv.width = 96;
  cv.height = Math.round((96 * 0.42 * H) / (0.8 * W));
  const c = cv.getContext('2d'), cw = cv.width, ch = cv.height;
  c.fillStyle = '#f2f2ee'; c.fillRect(0, 0, cw, ch * 0.55);
  c.fillStyle = '#c8302b'; c.font = `bold ${ch * 0.36}px ${WFONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, cw / 2, ch * 0.28);
  c.fillStyle = '#1f2326'; c.fillRect(0, ch * 0.55, cw, ch * 0.45);
  c.fillStyle = '#d9dde0'; c.font = `bold ${ch * 0.26}px ${WFONT}`; c.fillText('WTEE', cw / 2, ch * 0.78);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.8, H * 0.42), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
  face.position.set(0, H * 0.06, D + 0.0006);
  g.add(face);
  for (const dx of [-W * 0.2, W * 0.2]) {
    const l = new THREE.Mesh(new THREE.CircleGeometry(0.0022 * s, 10), LED_ON);
    l.position.set(dx, H / 2 - 0.006 * s, D + 0.0007);
    g.add(l);
  }
  block(g, [-W / 2 + 0.002, -H / 2, D * 0.45], [W / 2 - 0.002, -H / 2 + 0.011 * s, D + 0.002], mat('#2f9a4a', { rough: 0.5 }));
  return { g, W, H, D };
}

export default function planC8(ctx) {
  const { X, LIB, item, anim, world, door, libPiece, tagLib, ROOF, MODS, EBOX, EB, PUMPS, PXS, PZ, HR, VIEW, V, cabBox, ptBox, union, box3, ebBox, modsBox, pulse, link, waves, SIG, CLOUDV, BLUE, ORANGE, GREEN, DOT, TG } = ctx;
  const WR = ctx.WIRE_R ?? 0.007;
  // 本条自己画的线（11-18 照 01 第 1 条）：用 ctx.wire（横平竖直、圆弧拐角、哑光皮）——照 01 标准的条在 ④ 接这根线的那一步一根根长出来（lib-ac.js 的 growWire）；485 绿线带一点自发光
  const pipeW = (parent, pts, r, col) => (ctx.wire ? ctx.wire(parent, pts, r, col, { glow: col === GREEN ? 0.5 : 0 }) : pipe(parent, pts, r, col));
  const M = META.mode, ME = [M];
  doorShim(ctx); // ③ 分步演示开关柜门时 DOORS.ebox 会报错（plan-library.js 的 doorsTo），先垫上
  const L = ctx.loc ?? ((a, b) => `${a}<br>${b}`), RF = ctx.RF ?? '屋面';
  const V3 = THREE.Vector3;
  const N0 = COUNT(PRESET);
  const DARK = '#2b2f33', CORD = '#3a3f44', PH = ['#e8c22a', '#2fa14a', '#c8302b'];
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
  const tourI = () => LIB.tourI ?? 0;
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1);
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[stepNow()]?.show?.includes(k);
  const camNow = () => {
    if (LIB.stage === 4) return plan?.steps?.[stepNow()]?.cam ?? null;
    if (LIB.stage === 5) { const c = camAt(LIB, M); if (c) return c; } // ③ 分步演示：这一步的镜头（c8-fx.js）
    const st = plan?.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };
  const camIn = (...k) => k.includes(camNow());
  const fxNow = () => LIB.open && LIB.plan?.mode === M && LIB.stage === 5 && LIB.fx;
  const qty = (k, d) => Math.max(1, Math.round(Number(LIB.qty?.[k] ?? d)));
  // ③ 时间线 TL 在 plans/c8-fx.js（11-18 改成 9 步点着翻，原来巡看三站 10 秒那套去掉）
  const playing8 = () => fxNow() && LIB.fxT < TL.dur;
  const wide8 = () => playing8() && !!LIB.fxWide;
  const inStep8 = (i) => inSpan(LIB, M, [TL.at[i], TL.at[i + 1]]);
  const local8 = (i) => playing8() && !wide8() && inStep8(i);
  const RY = ROOF + 0.045;
  const YB = MODS[0].g.position.y; // 模块底座顶（ROOF + 0.16）

  // =====================================================================================================
  // 每台模块的电控箱（模块局部：东端 x 1.1～1.32、离底 1.168～1.768、z -0.07～0.43，门在东面、往东开；和 main.js 的 EBOX 同一个尺寸）
  //   8# 用 main.js 的 EBOX（ctx.EB 是箱里安装面）；另外 7 台本条里把实心箱、警示牌收起，换成空腔箱 + 一扇门 + 箱里一块模块控制板
  //   安装面 eb[k]（照 lib-ac.js 的 EB）：局部 +z 朝箱门（世界 +x），+x 往北（世界 -z）
  // =====================================================================================================
  const [bw, bh, bd, t] = [0.22, 0.6, 0.5, 0.012], EX = 1.21, EY = EBOX.ey, EZ = EBOX.ez;
  const [ex0, ex1, ey0, ey1, ez0, ez1] = [EX - bw / 2, EX + bw / 2, EY - bh / 2, EY + bh / 2, EZ - bd / 2, EZ + bd / 2];
  const BOXES = MODS.map((m, k) => {
    if (k === 7) return { k, m, eb: EB, door: null, solid: [], u: 0 };
    const solid = [];
    m.g.traverse((o) => {
      const p = o.geometry?.parameters;
      if (o.isMesh && o.geometry.type === 'BoxGeometry' && Math.abs(p.width - bw) < 1e-6 && Math.abs(p.height - bh) < 1e-6 && Math.abs(p.depth - bd) < 1e-6) solid.push(o);
      if (o.isMesh && o.geometry.type === 'PlaneGeometry' && Math.abs(o.position.x - (1.1 + 0.222)) < 1e-3) solid.push(o); // 警示牌
    });
    const g = new THREE.Group();
    m.g.add(g);
    for (const [a, b] of [[[ex0, ey0, ez0], [ex1, ey0 + t, ez1]], [[ex0, ey1 - t, ez0], [ex1, ey1, ez1]], [[ex0, ey0, ez0], [ex1, ey1, ez0 + t]], [[ex0, ey0, ez1 - t], [ex1, ey1, ez1]]]) block(g, a, b, MAT.white);
    block(g, [ex0, ey0, ez0], [ex0 + t, ey1, ez1], MAT.panel);
    const dr = new THREE.Group();
    dr.position.set(ex1, EY, ez0);
    g.add(dr);
    block(dr, [-t, -bh / 2, 0], [0, bh / 2, bd], MAT.white);
    const eb = new THREE.Group();
    eb.position.set(1.112, EY, EZ);
    eb.rotation.y = Math.PI / 2;
    g.add(eb);
    block(eb, [-0.215, 0.02, 0], [-0.005, 0.255, 0.01], mat('#1f6b45', { rough: 0.6 })); // 这台模块自己的控制板（客户原有）
    for (const [x0, y0, w, h] of [[-0.19, 0.17, 0.05, 0.05], [-0.12, 0.19, 0.035, 0.035], [-0.07, 0.15, 0.04, 0.025]]) block(eb, [x0, y0, 0.01], [x0 + w, y0 + h, 0.016], MAT.dark);
    block(eb, [-0.06, 0.03, 0.01], [-0.02, 0.06, 0.028], mat('#2fa35a', { rough: 0.5 })); // 485 端子
    block(eb, [0.06, 0.02, 0.01], [0.2, 0.08, 0.03], mat('#c9ced2', { rough: 0.5 })); // 水阀输出端子
    item(() => true, ME, g);
    return { k, m, eb, door: dr, solid, u: 0, g };
  });
  const boxW = (k, p) => V(BOXES[k].eb, p); // 电控箱安装面局部 → 世界
  const ebBottom = (k, dz = 0) => { const m = MODS[k].g.position; return [m.x + EX + 0.04, m.y + ey0, m.z + EZ + 0.08 + dz]; };
  // WTEE：每台模块电控箱里一个（方式一），装在控制板右边
  const WT_AT = [0.13, 0.11, 0.01];
  const wtO = BOXES.map((b) => {
    const w = wtee(b.eb, WT_AT, 1.2, `${b.k + 1}#`);
    item('wt', ME, w.g);
    ctx.snapAlso?.(w.g, 'wt'); // ④ 照第 1 条卡装：悬在上方 → 挂上沿 → 压卡扣
    return w;
  });
  // 电控箱门：8# 走 ctx 的 ebox 门（plan doors 里写 ebox）；另外 7 台每帧按 openAll() 转
  const openAll = () => (LIB.stage === 4 && (stepIs('wt') || stepIs('evw'))) || ((LIB.stage === 3 || LIB.stage === 2) && OLD() && camIn('c8boxes', 'c8box4'));
  item(() => stepIs('wt'), ME, X.tag(BOXES[3].eb, L(`${RF} · 每台模块电控箱（这是 4#）`, '装一个 <b>WTEE</b>：主控板 485 → 集控 1、这台 → 从机口（12V 取电按现场核）'), [-0.3, 0.55, 0.25], `${TG} tag-note`));

  // =====================================================================================================
  // 方式一：W01P 装进 8# 主控模块电控箱（同第 1 条的位置），30W开关电源、485 线、箱顶天线（本条自己一套，共用那套只给 W_S）
  // =====================================================================================================
  const RAIL_Y = -0.13, W_H = 0.135, W_X = 0.07;
  const rail8 = block(EB, [-0.215, RAIL_Y - 0.0175, 0], [0.215, RAIL_Y + 0.0175, 0.008], MAT.steel);
  item('w8', ME, rail8);
  const w01 = libPiece('W01P', 'w8', ME, EB);
  w01.position.set(W_X, RAIL_Y - W_H / 2, 0.008);
  w01.add(X.product('W01P', 1));
  w01.userData.lift = 0.08;
  w01.userData.tag = X.tag(w01, 'W01P 水机控制器', [0, W_H + 0.05, 0.06]);
  // 30W开关电源：原来那个开关电源的位置原地换成产品库的 30W开关电源（箱里只有 W01P 一件，11-12 用户定），24V 红黑线接到 W01P
  const psu8 = ctx.rail30(EB, [W_X, RAIL_Y - W_H / 2, 0.008], { key: 'w8', schemes: ME, railY: RAIL_Y, x: -0.12, labelAt: [0, -0.04, 0.08] });
  // 挂在导轨上方、主控板下沿（11-18 复核：镜头拉进箱里以后，原来挂在电控箱南边 0.7 m 外面会出画面）
  item(() => stepIs('w8'), ME, X.tag(EB, L(`${RF} · 8# 主控模块电控箱`, '<b>W01P + 30W开关电源</b> 卡上导轨，W01P 接主控板 485 口'), [-0.06, 0.06, 0.1], `${TG} tag-note`));
  // 8# 箱里：W01P → 主控板 485（原来就有的接法）；W01P → 箱底出去的总线（接各台 WTEE 的集控 2、变频器）
  item('w8', ME, pipeW(EB, [[W_X + 0.006, RAIL_Y - W_H / 2, 0.035], [W_X + 0.006, -0.245, 0.035], [-0.04, -0.245, 0.035], [-0.04, 0.03, 0.035], [-0.04, 0.03, 0.022]], 0.0028, GREEN));
  const ant8 = new THREE.Group();
  EB.add(ant8);
  cyl(ant8, 0.018, 0.012, [0.15, 0.3, 0.12], MAT.dark, { segments: 16 });
  cyl(ant8, 0.006, 0.2, [0.15, 0.4, 0.12], MAT.dark, { segments: 8 });
  pipe(ant8, [[W_X, RAIL_Y + W_H / 2, 0.03], [W_X, 0.27, 0.03], [0.15, 0.27, 0.03], [0.15, 0.27, 0.12], [0.15, 0.3, 0.12]], 0.0018, '#1d1f22');
  const tip8 = new THREE.Object3D();
  tip8.position.set(0.15, 0.5, 0.12);
  EB.add(tip8);
  item('ant8', ME, ant8);

  // =====================================================================================================
  // 屋面桥架 + 485 总线（两种装法共用一条走法）：左列模块电控箱东边一路（x -4.4）、右列东边一路（x 1.75），两路在模块南边 z 1.3 连起来，往东到飞奕箱
  //   每台模块：电控箱底下出线 → 落到屋面 → 进桥架。方式一总线从 8# 电控箱（W01P）出发；方式二各台的线都拉到飞奕箱
  // =====================================================================================================
  const TXL = MODS[0].g.position.x + 1.6, TXR = MODS[4].g.position.x + 1.6, TZ = 1.3;
  // 飞奕箱（11-12 大脑：产品不缩小，箱子按实际宽度加大）：下排 8 个 WTEE（54 mm 宽、间距 60 mm，共约 0.48 m），上排 W01P + 30W开关电源、75W开关电源，两边留线槽 → 箱宽 0.66 m
  const NB = { w: 0.66, h: 0.6, d: 0.22, stand: 0.9 };
  NB.x = TXR + 0.12 + NB.w / 2; NB.z = 1.15; // 8# 主控模块东南边：西沿离东边那路走线槽 12 cm，挨着主控模块
  const TRAY = mat('#9ea5aa', { rough: 0.45, metal: 0.4 });
  const trayRun = (a, b) => { // 贴屋面的走线槽（底板 + 两边挡板）
    const g = new THREE.Group();
    const along = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]);
    const [x0, x1] = [Math.min(a[0], b[0]) - (along ? 0 : 0.08), Math.max(a[0], b[0]) + (along ? 0 : 0.08)];
    const [z0, z1] = [Math.min(a[2], b[2]) - (along ? 0.08 : 0), Math.max(a[2], b[2]) + (along ? 0.08 : 0)];
    block(g, [x0, ROOF, z0], [x1, ROOF + 0.012, z1], TRAY);
    if (along) for (const z of [z0, z1 - 0.01]) block(g, [x0, ROOF, z], [x1, ROOF + 0.06, z + 0.01], TRAY);
    else for (const x of [x0, x1 - 0.01]) block(g, [x, ROOF, z0], [x + 0.01, ROOF + 0.06, z1], TRAY);
    world.add(g);
    return g;
  };
  const zMin = Math.min(...MODS.map((m) => m.g.position.z)) + EZ + 0.08;
  const trays = [trayRun([TXL, 0, zMin - 0.1], [TXL, 0, TZ]), trayRun([TXL, 0, TZ], [NB.x, 0, TZ]), trayRun([TXR, 0, zMin - 0.1], [TXR, 0, TZ])];
  const drop = (k) => { // 电控箱底下 → 屋面 → 桥架
    const b = ebBottom(k), tx = k < 4 ? TXL : TXR;
    return [b, [b[0], RY + 0.02, b[2]], [tx, RY + 0.02, b[2]]];
  };
  const drops = MODS.map((_, k) => pipeW(world, drop(k), WR, GREEN));
  const bundle = [pipeW(world, [[TXL, RY + 0.03, zMin], [TXL, RY + 0.03, TZ], [NB.x - 0.2, RY + 0.03, TZ]], 0.013, GREEN), pipeW(world, [[TXR, RY + 0.03, zMin], [TXR, RY + 0.03, TZ]], 0.013, GREEN)];
  for (const m of [...drops, ...bundle]) m.userData.growOn = () => LIB.anim.has('w485') || LIB.anim.has('nBus'); // 这几根登记的是函数键：告诉 growWire 哪一步长
  item(() => has('w485') || has('nBus'), ME, ...trays, ...drops, ...bundle);
  item(() => stepIs('w485'), ME, X.tag(world, L(`${RF} · 模块组南边的走线槽`, 'W01P 的 <b>485 线</b>（绿）手拉手接 8 个 WTEE 的集控 2，走成一束'), [TXR - 1.8, ROOF + 0.6, TZ], `${TG} tag-note`));
  item(() => stepIs('nBus'), ME, X.tag(world, L(`${RF} · 模块组南边的走线槽`, '8 台模块的 <b>485 线</b>拉到飞奕箱，走成一束'), [TXR - 1.8, ROOF + 0.6, TZ], `${TG} tag-note`));
  // ③ 第 4 步：总线旁说明（接线，不是无线）
  const busNote = item(() => local8(S8.bus), ME, X.tag(world, L(`${RF} · 模块组南边的走线槽`, '<b>485 总线 · 接线</b>：「停机」顺着线送到 3#、4#、7# 的 WTEE'), [TXR - 1.8, ROOF + 0.6, TZ], `${TG} tag-note`));
  // 485 光点：③ 停机指令从 W01P（方式一 8# 电控箱 / 方式二飞奕箱）沿总线跑到要停的三台
  const busTo = (k) => { const b = ebBottom(k), tx = k < 4 ? TXL : TXR; return [[tx, RY + 0.05, TZ], [tx, RY + 0.05, b[2]], [b[0], RY + 0.05, b[2]], b]; };
  const stopDots = {}; // 两种装法各一套：方式一从 8# 电控箱出发，方式二从飞奕箱出发
  stopDots.old = STOP.map((k) => pulse(SIG, path([ebBottom(7), [TXR, RY + 0.05, ebBottom(7)[2]], [TXR, RY + 0.05, TZ], ...busTo(k)]), { color: DOT, r: 0.04 }));
  stopDots.new = STOP.map((k) => pulse(SIG, path([[NB.x, ROOF + NB.stand, NB.z], [NB.x, RY + 0.05, NB.z], [NB.x, RY + 0.05, TZ], ...busTo(k)]), { color: DOT, r: 0.04 }));
  // ③ 第 4 步：W01P 到 3#、4#、7# 那几段 485 线亮起来（叠一根一亮一暗的亮绿，照 01 第 3 条「线亮 + 光点贴线跑」；ctx.wire 自己拆成横平竖直）
  const BUS_GLOW = new THREE.MeshBasicMaterial({ color: '#7dffa8', transparent: true, opacity: 0.9, toneMapped: false, depthTest: false, depthWrite: false }); // 不被走线槽挡板挡：线在槽里
  const glowBus = (pts) => { const m = ctx.wire ? ctx.wire(world, pts, 0.014, GREEN) : pipe(world, pts, 0.014, GREEN); m.material = BUS_GLOW; m.renderOrder = 8; return m; };
  const busGlow = {
    old: STOP.map((k) => glowBus([ebBottom(7), [ebBottom(7)[0], RY + 0.05, ebBottom(7)[2]], [TXR, RY + 0.05, ebBottom(7)[2]], [TXR, RY + 0.05, TZ], ...busTo(k)])),
    new: STOP.map((k) => glowBus([[NB.x, ROOF + NB.stand, NB.z], [NB.x, RY + 0.05, NB.z], [NB.x, RY + 0.05, TZ], ...busTo(k)])),
  };
  item(() => local8(S8.bus) && OLD(), ME, ...busGlow.old);
  item(() => local8(S8.bus) && !OLD(), ME, ...busGlow.new);

  // =====================================================================================================
  // 方式二：飞奕箱（新加，挂在支架上、门朝南、贴飞奕标）：上排导轨 75W开关电源 + 30W开关电源 + W01P，下排导轨 8 个 WTEE
  // =====================================================================================================
  const nb = X.cabinet({ fly: true, at: [NB.x, ROOF + NB.stand, NB.z], w: NB.w, h: NB.h, d: NB.d, stand: NB.stand, plate: ['飞奕', '集控箱'], name: '飞奕集控箱（新加）', near: true, rails: [0.42, 0.2] });
  door('nb8', nb);
  item(() => (has('nBox') || has('nIn')) && LIB.stage !== 6, ME, nb.g);
  const nW = libPiece('W01P', 'nIn', ME, nb.inside);
  nW.position.set(0.12, 0.42 - W_H / 2 + 0.015, 0.012);
  nW.add(X.product('W01P', 1));
  nW.userData.lift = 0.06;
  // 上排导轨：左边 75W开关电源（一个箱一个）给下排 8 个 WTEE（24V 线下到 WTEE 那排）；右边 W01P 另配一个 30W开关电源挨着它（11-12 用户定：方案库只用产品库的 30W / 75W）
  const nPsu = ctx.psu(nb.inside, [-0.14, 0.44, 0], { key: 'nIn', schemes: ME, to: [[-0.21, 0.215 + 0.045, 0.03]], labelAt: [-0.2, 0, 0.13] }); // 牌在电源左边（箱子外侧）：上面是「W01P + 30W开关电源」那张、下面是 WTEE 一排
  const n30 = ctx.rail30(nb.inside, [0.12, 0.42 - W_H / 2 + 0.015, 0.012], { key: 'nIn', schemes: ME, railY: 0.435, cab: nb, label: false }); // 名字写在上面「W01P + 30W开关电源」那张牌里
  const wtN = Array.from({ length: 8 }, (_, i) => wtee(nb.inside, [-0.21 + i * 0.06, 0.215, 0.012], 1, `${i + 1}#`)); // 1 倍（54 × 82 × 32 mm），中心对准下排导轨
  item('nIn', ME, ...wtN.map((w) => w.g));
  for (const w of wtN) ctx.snapAlso?.(w.g, 'nIn'); // ④ 照第 1 条卡装
  if (nPsu?.g) ctx.snapAlso?.(nPsu.g, 'nIn');
  item(() => has('nIn') && nb.t > 0.85 && camIn('c8nbIn', 'c8nb'), ME, X.tag(nb.inside, '<b>WTEE × 8</b> · 每台模块一个', [0, 0.11, 0.12], TG), X.tag(nb.inside, '<b>W01P + 30W开关电源</b> · 每个系统一套', [0.1, 0.53, 0.12], TG));
  const nbStepTag = item(() => stepIs('nIn'), ME, X.tag(nb.g, L(`${RF} · 8# 旁边的飞奕箱`, 'W01P + 30W、8 个 WTEE + 75W 装进箱里（WTEE 12V 取电按现场核）'), [0, NB.h + 0.02, 0.15], `${TG} tag-note`)); // 底边贴着箱顶（11-18：镜头拉近了，原来 0.3 m 高会出画面）
  nbStepTag.center.set(0.5, 1);
  item(() => stepIs('nBox'), ME, X.tag(nb.g, L(`${RF} · 8# 主控模块旁边`, '挂一个<b>空的飞奕箱</b>（门上贴飞奕标）'), [0, NB.h + 0.3, 0.15], `${TG} tag-note`));
  const nAnt = new THREE.Group();
  nb.g.add(nAnt);
  cyl(nAnt, 0.008, 0.2, [0.18, NB.h + 0.1, -0.04], MAT.dark, { segments: 8 });
  const tipN = new THREE.Object3D();
  tipN.position.set(0.18, NB.h + 0.2, -0.04);
  nb.g.add(tipN);
  item('nAnt', ME, nAnt);
  // 预留位（虚线框）
  item(() => has('n8Site') && !has('nBox') && camIn('c8nb'), ME, dashedBox(world, [NB.x - NB.w / 2, ROOF + NB.stand, NB.z - NB.d / 2], [NB.x + NB.w / 2, ROOF + NB.stand + NB.h, NB.z + NB.d / 2]),
    X.tag(world, '<b>预留</b> · 飞奕箱挂这里（挨着 8# 主控模块）', [NB.x, ROOF + NB.stand + NB.h + 0.3, NB.z], `${TG} tag-note`));

  // =====================================================================================================
  // 电动阀：每台模块一个，装在这台模块的进水（回水）支管上（main.js 那几个改造后的阀方案库里藏掉了，同一个位置）
  //   控制线（深色）：执行器 → 顺着支管 → 这台模块电控箱底下（接水阀输出，接法待核）
  // =====================================================================================================
  const VALVES = MODS.map((m, k) => {
    const e = m.e, rz = m.ports.ret[2], vx = e > 0 ? -3.5 : -1.7;
    const vp = libPiece('电动阀', 'ev', ME);
    delete vp.userData.key; // 阀装在管子上，不照导轨那样「挂上沿 → 压卡扣」（kit 自己的落下动画照旧）
    vp.position.set(vx, HR, rz);
    const v = eValve(vp, [0, 0, 0], 'x', 0.06);
    vp.userData.lift = 0.25;
    const b = ebBottom(k, -0.04), yw = HR + 0.2;
    const pts = e > 0
      ? [[vx, HR + 0.16, rz], [vx, yw, rz], [b[0], yw, rz], [b[0], yw, b[2]], b]
      : [[vx, HR + 0.16, rz], [vx, yw, rz], [-1.05, yw, rz], [-1.05, yw, m.g.position.z + 0.62], [b[0], yw, m.g.position.z + 0.62], [b[0], yw, b[2]], b];
    item('evw', ME, pipeW(world, pts, WR, CORD));
    const tag = X.tag(world, '', [vx, HR + 0.45, rz], 'tag tag-main tag-lib');
    return { k, vp, v, u: 1, tag, at: [vx, HR, rz] };
  });
  item(() => stepIs('ev'), ME, X.tag(world, L(`${RF} · 每台模块的进水支管`, '装一个<b>电动阀</b>（每台一个）'), [-2.6, HR + 0.9, -0.9], `${TG} tag-note`));
  item(() => stepIs('evw'), ME, X.tag(world, L(`${RF} · 进水支管 → 这台模块电控箱`, '电动阀接<b>水阀输出</b>：模块停了自己关阀（接法待核）'), [-2.6, HR + 0.9, -0.9], `${TG} tag-note`));
  item(() => LIB.stage === 2 && camIn('c8valves'), ME, X.tag(world, L(`${RF} · 每台模块的进水支管`, '<b>已有</b>一段直管，能装电动阀'), [-2.6, HR + 0.9, -0.9], `${TG} tag-note`));

  // =====================================================================================================
  // 变频器（常用水泵一个）：方式一装进原有水泵柜（工频启动柜，拆 1# 启动器，同第 7 条方式一）；方式二装进新变频柜（同第 7 条方式二）
  // =====================================================================================================
  const sc = mountStarterCab(ctx, { modes: ME, show: () => LIB.stage !== 6, doorName: 'scab8' });
  const SC = sc.cab;
  const IS = (p) => V(SC, [p[0], p[1], p[2] + SC.inside.position.z]);
  const openS = () => SC.t > 0.85;
  const WS = (pts, color = DARK, r = 0.004) => pipeW(SC.inside, pts, r, color);
  const SX = SCAB.slots, VY = SCAB.row[0], ZW = 0.03;
  const panelOld = sc.addPanel(sc.panelDraw(true, '已改成变频')), panelNew = sc.addPanel(sc.panelDraw(true, '已改接变频柜'));
  const panelNow = () => (OLD() ? (has('oVfd') ? 2 : 0) : has('vmo') ? 1 : 0);
  item(() => LIB.stage !== 6 && panelNow() === 0, ME, sc.panel);
  item(() => LIB.stage !== 6 && panelNow() === 1, ME, panelNew);
  item(() => LIB.stage !== 6 && panelNow() === 2, ME, panelOld);
  let uRm = 0;
  anim('oRm', ME, (u) => (uRm = u), 1.0);
  const hideDin = (g) => (g.userData.label && (g.userData.label.userData.hidden = true), g);
  const vfdS = hideDin(X.din(SC, '变频器', [SX[0], VY], { scale: 1.8, text: ' ', labelAt: [0, 0.5, 0.16] }));
  tagLib(vfdS, 'oVfd', ME);
  vfdS.userData.label = X.tag(SC.inside, '', [SX[0] - 0.2, 1.05, 0.34], TG);
  item(() => has('oVfd') && openS() && camIn('c8oRow', 'c8oFx', 'c8oIn'), ME, vfdS.userData.label);
  {
    const xv = SX[0], xr = xv + 0.115;
    item('oVfd', ME, ...[-0.018, 0, 0.018].map((dx, k) => WS([[xv + dx, SCAB.qf, ZW], [xv + dx, 1.545 - k * 0.008, ZW], [xr + k * 0.008, 1.545 - k * 0.008, ZW], [xr + k * 0.008, 1.085 - k * 0.007, ZW], [xv - 0.06 + k * 0.02, 1.085 - k * 0.007, ZW], [xv - 0.06 + k * 0.02, VY, ZW]], PH[k], 0.0035)), WS([[xv + 0.07, VY, 0.045], [xv + 0.07, 1.045, 0.045]], DARK, 0.007));
  }
  item(() => stepIs('oVfd') && openS(), ME, X.tag(SC.g, L(`${RF} · 原有水泵柜 1# 回路`, '拆接触器 + 热继电器，原位装<b>变频器</b>（进、出线接原来的）'), [1.1, 1.4, 0.3], `${TG} tag-note`));
  const swS = pumpStation(SC.pivot, [0.3, 0.52, 0.02], '1# 变频器');
  item('oVfd', ME, swS.g);
  // 方式一：W01P 的 485 → 变频器：8# 电控箱底下 → 东边桥架 → 往南到水泵柜下面 → 进柜底 → 沿柜里东边线槽上来 → 往西接变频器底下
  const sIn = [[0.39, 0.02, 0.05], [0.39, 0.9, 0.05], [SX[0] - 0.085, 0.9, 0.05], [SX[0] - 0.085, VY, 0.05]];
  const eS = IS(sIn[0]);
  const O485 = [[TXR, RY + 0.03, TZ], [TXR, RY + 0.03, eS[2]], [eS[0], RY + 0.03, eS[2]], eS, ...sIn.slice(1).map(IS)];
  item('v485', ME, pipeW(world, O485, WR, GREEN));
  const vfdNote = L(`${RF} · W01P → 水泵变频器`, '<b>485 线</b>（和 WTEE 同一路手拉手）接变频器（怎么调待核）');
  item(() => stepIs('v485'), ME, X.tag(world, vfdNote, [eS[0] - 1.2, ROOF + 0.8, eS[2] - 0.6], `${TG} tag-note`));
  // 方式二：新变频柜（原有水泵柜西边挨着，照第 7 条方式二），柜里断路器 + 变频器；电源从水泵柜 1# 回路引来、电机线接 1# 泵
  const VC = { w: 0.8, h: 2.0, d: 0.55 };
  VC.x = SCAB.x - SCAB.w / 2 - 0.03 - VC.w / 2;
  VC.z = SCAB.z + SCAB.d / 2 - VC.d / 2;
  const vc = X.cabinet({ fly: true, at: [VC.x, ROOF, VC.z], w: VC.w, h: VC.h, d: VC.d, plate: ['新增', '变频柜'], name: '新增变频柜', near: true, rails: [0.39] });
  door('vfdc8', vc);
  item(() => has('vc') && LIB.stage !== 6, ME, vc.g);
  const ZI = -VC.d / 2 + 0.06;
  const IW = (pts, color = DARK, r = 0.008) => pipeW(vc.g, pts, r, color);
  const at = (lx, y) => V(vc, [lx, y, ZI]);
  const LUG = [-0.04, 0, 0.04], COPPER = '#c9824a';
  {
    const P = new Parts();
    duct(P, [-0.375, 0.1], [-0.335, 1.9], 0, 0.04);
    duct(P, [0.335, 0.1], [0.375, 1.9], 0, 0.04);
    duct(P, [-0.33, 0.62], [0.33, 0.68], 0, 0.04);
    rail(P, [-0.32, 0.32], 0.405, 0);
    P.block([-0.075, 1.56, 0], [0.075, 1.8, 0.09], '#3d4247');
    P.block([-0.064, 1.62, 0.09], [0.064, 1.74, 0.1], '#545a60');
    P.box([0, 1.695, 0.112], [0.026, 0.04, 0.024], '#1d1f22');
    for (const y of [1.548, 1.812]) for (const x of LUG) P.box([x, y, 0.05], [0.02, 0.022, 0.026], COPPER, 'metal');
    P.build(vc.inside);
    terminals(vc.inside, [-0.3, 0.3], 0.2);
    decal(vc.inside, 0.09, 0.022, [0, 1.528, 0.0905], (c, W, H) => {
      c.fillStyle = '#f2f4f5'; c.fillRect(0, 0, W, H); c.fillStyle = '#2a3036'; c.font = `bold ${H * 0.6}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('QF 进线 380V', W / 2, H / 2 + 1);
    }, { px: 192 });
  }
  const vfdN = hideDin(X.din(vc, '变频器', [0, 0.95], { scale: 2.4, text: ' ', labelAt: [0, 0.56, 0.16] }));
  tagLib(vfdN, 'vc', ME);
  vfdN.userData.label = X.tag(vc.inside, '', [-0.28, 1.45, 0.16], TG);
  item(() => has('vc') && vc.t > 0.85 && camIn('c8vc', 'c8vcFx'), ME, vfdN.userData.label);
  item('vc', ME, ...LUG.map((lx, k) => IW([[lx, 1.548, ZI], [lx, 1.5 - k * 0.012, ZI], [0.19 + k * 0.012, 1.5 - k * 0.012, ZI], [0.19 + k * 0.012, 0.88 - k * 0.018, ZI], [-0.07 + k * 0.025, 0.88 - k * 0.018, ZI], [-0.07 + k * 0.025, 0.95, ZI]], PH[k], 0.0045)));
  const swN = pumpStation(vc.pivot, [0.4, 0.72, 0.02], '1# 变频器');
  item(() => stepIs('vc'), ME, X.tag(vc.g, L(`${RF} · 原有水泵柜西边`, '挨着放<b>新变频柜</b>：变频器（常用水泵一个）+ 进线开关'), [-1.2, 0.75, 0.3], `${TG} tag-note`));
  const PW_LX = 0.3, MO_LX = -0.355, SC_TOP = V(SC, [-0.3, SCAB.h, 0]), pwTop = at(PW_LX, VC.h), FY = ROOF + 2.45;
  item('vpw', ME, IW([[PW_LX, VC.h, ZI], [PW_LX, 1.9, ZI], [0.06, 1.9, ZI]], DARK, 0.016), ...LUG.map((lx, k) => IW([[0.06, 1.9, ZI], [0.04 - k * 0.004, 1.9 - k * 0.006, ZI], [lx, 1.87, ZI], [lx, 1.812, ZI]], PH[k], 0.006)),
    pipeW(world, [SC_TOP, [SC_TOP[0], FY, SC_TOP[2]], [pwTop[0], FY, SC_TOP[2]], [pwTop[0], FY, pwTop[2]], pwTop], 0.02, DARK),
    IW([[0.07, 0.95, ZI], [0.07, 0.83, ZI], [MO_LX, 0.83, ZI], [MO_LX, 0.0, ZI]], DARK, 0.012));
  const P1 = PUMPS[0], moBot = at(MO_LX, 0.0);
  P1.ready?.then(() => {
    try {
      P1.g.updateMatrixWorld(true);
      const hit = new THREE.Raycaster(new V3(P1.x + 0.08, ROOF + 0.4, 0), new V3(0, 0, 1)).intersectObject(P1.g, true)[0];
      const mz = hit ? hit.point.z + 0.005 : 2.45;
      item('vpw', ME, pipeW(world, [[moBot[0], ROOF + 0.03, moBot[2]], [moBot[0], ROOF + 0.03, 1.92], [P1.x + 0.08, ROOF + 0.03, 1.92], [P1.x + 0.08, ROOF + 0.03, 2.25], [P1.x + 0.08, ROOF + 0.4, 2.25], [P1.x + 0.08, ROOF + 0.4, mz]], 0.016, DARK));
    } catch (err) {
      console.warn('方案库 c8：电机线没画出来', err);
    }
  });
  item(() => stepIs('vpw'), ME, X.tag(world, L(`${RF} · 水泵柜 → 新变频柜 → 1# 泵`, '电源取原有 1# 回路 · 电机线接 1# 泵'), [(SC_TOP[0] + pwTop[0]) / 2, FY + 0.3, SC_TOP[2]], `${TG} tag-note`));
  // 方式二：W01P 的 485 → 新变频柜：飞奕箱底下 → 顺支架下到屋面 → 往南到新变频柜下面 → 进柜底 → 沿柜里东边线槽上来 → 接变频器底下
  const nIn = [[0.345, 0.02, ZI], [0.345, 0.8, ZI], [-0.06, 0.8, ZI], [-0.06, 0.95, ZI]];
  const eN = V(vc, nIn[0]);
  const N485 = [[NB.x, ROOF + NB.stand, NB.z], [NB.x, RY + 0.03, NB.z], [NB.x, RY + 0.03, eN[2]], [eN[0], RY + 0.03, eN[2]], eN, ...nIn.slice(1).map((p) => V(vc, p))];
  item('v485n', ME, pipeW(world, N485, WR, GREEN));
  // ③ 第 7 步「变频器调整」：W01P → 变频器那根 485 线也叠亮（照 01 第 3 条第 5 步：光点贴着亮起来的线跑）
  //   这一段要被柜门、柜壁挡住（不像屋面走线槽里那段要透出来），单独一份写深度的材质
  const V485_GLOW = new THREE.MeshBasicMaterial({ color: '#7dffa8', transparent: true, opacity: 0.9, toneMapped: false });
  const glowV = (pts) => { const m = glowBus(pts); m.material = V485_GLOW; m.renderOrder = 0; return m; };
  item(() => local8(S8.vfd) && OLD(), ME, glowV(O485));
  item(() => local8(S8.vfd) && !OLD(), ME, glowV(N485));
  item(() => stepIs('v485n'), ME, X.tag(world, vfdNote, [eN[0] - 1.2, ROOF + 0.8, eN[2] - 0.8], `${TG} tag-note`));
  const vDot = { old: pulse(SIG, path(O485), { color: DOT, r: 0.04 }), new: pulse(SIG, path(N485), { color: DOT, r: 0.04 }) };

  // =====================================================================================================
  // 牌子：机组、水泵读数；配套原则；调试；③ 指令
  // =====================================================================================================
  const MODS_C = ctx.MODS_C;
  const modTag = X.tag(world, '', [MODS_C[0] + 5.6, MODS_C[1] + 0.3, MODS_C[2] + 1.6], TG); // 模块组东边（中间是总管和电动阀的牌子）
  item('c8Mod', ME, modTag);
  const pumpTag = X.tag(world, '', [(PXS[0] + PXS[1]) / 2, ROOF + 1.6, PZ + 0.3], TG);
  item('c8Hz', ME, pumpTag);
  const RULE = `<b>W01P + 30W开关电源 × ${N0.w01}</b> · 每个系统一套 · <b>WTEE × ${N0.wtee}</b> · 每台模块一个<br><b>电动阀 × ${N0.valve}</b> · 每台模块一个 · <b>变频器 × ${N0.vfd}</b> · 常用水泵一个`; // 11-18 缩成两行（牌子两行以内）
  // 配套原则牌：放在两列模块中间上方，只在看得到整组模块的那几站出（11-12 嵌在首页里查到：挂在西列上方时，镜头看水泵柜那一站它跑到左上角「← 返回」那条、被切掉）
  const RULE_AT = [-2.6, ROOF + 2.9, -3.0];
  item(() => has('c8Rule') && camIn('c8valves', 'c8tray', 'c8mods'), ME, X.tag(world, RULE, RULE_AT, `${TG} tag-rule`));
  // ③ 牌子（先写在哪、再写干嘛；11-18 照 01 第 3 条）
  const STOP_AT = [-2.6, HR + 1.15, -0.2];
  const stopTag = item(() => local8(S8.stop), ME, X.tag(world, `${RF} · 风冷模块 3#、4#、7#｜WTEE 让这三台<b>停机</b>，剩下 5 台多出力`, STOP_AT, `${TG} tag-cmd`)); // 第 5 步：气泡顶在三台上
  const valveTag = item(() => local8(S8.valve), ME, X.tag(world, `${RF} · 3#、4#、7# 进水支管｜电动阀<b>关</b>：不再从停着的模块里走水`, STOP_AT, `${TG} tag-cmd`)); // 第 6 步：气泡顶在三个阀上
  const CLOUD8 = ctx.CLOUD_OUT ?? [10.8, ROOF + 1.6, 1.2]; // 楼外的云：东墙外、比屋面高 1.6 m（lib-ac.js；11-18 标准第 5 条）
  const CV8 = new V3(...CLOUD8);
  const cloudIcon = ctx.sprite(ctx.drawCloud, 1.2, 0.72);
  cloudIcon.position.copy(CV8);
  SIG.add(cloudIcon);
  item(() => inSpan(LIB, M, TL.cloud), ME, cloudIcon);
  const cloudSay = item(() => inSpan(LIB, M, TL.cloud) && LIB.fxT > TL.say, ME, X.tag(SIG, '', [CLOUD8[0], CLOUD8[1] + 0.75, CLOUD8[2]], `${TG} tag-cmd`));
  // 第 2、3 步全局：W01P 那头的位置牌（tick 里按装法挪到 8# 电控箱 / 飞奕箱顶上）；第 3 步局部：W01P 收到指令（气泡顶在 W01P 上）
  const wTop = item(() => wide8() && (inStep8(S8.up) || inStep8(S8.down)), ME, X.tag(world, '', [0, 0, 0], TG));
  const wCmd = item(() => local8(S8.down), ME, X.tag(world, '', [0, 0, 0], `${TG} tag-cmd`));
  // 第 1 步全局：模块组、冷冻泵两头的位置牌
  item(() => wide8() && inStep8(S8.prob), ME, X.tag(world, `${RF} · 冷冻泵｜<b>50 Hz</b> 定频满转`, [(PXS[0] + PXS[1]) / 2, ROOF + 1.9, PZ + 0.6], `${TG} tag-warn`));
  // 第 7 步：变频器降频的指令牌，气泡顶在这台变频器上（变频器不是我们的产品，不发光）
  const vcmdO = item(() => local8(S8.vfd) && OLD(), ME, X.tag(SC.g, '', [1.1, 1.75, 0.3], `${TG} tag-cmd`));
  const VCMD_N = [-1.15, 1.0, 0.3];
  const vcmdN = item(() => local8(S8.vfd) && !OLD(), ME, X.tag(vc.g, '', VCMD_N, `${TG} tag-cmd`));
  const GO = L(`${RF} · 调试`, 'W01P 逐台试启停 8 台模块、电动阀跟着开关；变频器 30～50 Hz、转换开关打到自动');
  item(() => has('go') && LIB.stage === 4, ME, X.tag(world, GO, [MODS_C[0] + 3.2, ROOF + 3.0, MODS_C[2] + 2.0], `${TG} tag-note`));

  // ---------- 上云：W01P（方式一 8# 箱顶 / 方式二飞奕箱顶）→ 云平台；③ 云平台 → W01P 的下发 ----------
  const upO = { wv: waves(EB, tip8.position.toArray(), { size: 0.32 }), ln: link(SIG, tip8, CLOUDV, { color: BLUE, lift: 0.9, dots: 4, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 }) };
  const upN = { wv: waves(nb.g, tipN.position.toArray(), { size: 0.32 }), ln: link(SIG, tipN, CLOUDV, { color: BLUE, lift: 0.9, dots: 4, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 }) };
  // ③ 上云 / 下发（只有 4G 画弧线）：全局里看得见的大点，一趟约 0.87 秒（照 01 第 3 条）
  const ARC = { dots: 3, speed: TL.dotSpeed, opacity: 0.95, near: 0.07, far: 0.24 };
  const fxArc = [tip8, tipN].map((tip) => ({ up: link(SIG, tip, CV8, { ...ARC, color: BLUE, lift: 1.0 }), dn: link(SIG, CV8, tip, { ...ARC, color: ORANGE, lift: 0.7 }) }));

  // ---------- ③ 指引（fx-guide.js 气泡；不是飞奕的产品 glow false；画面不蒙白） ----------
  const fxGuide = createGuide(ctx)
    .arrow(() => local8(S8.prob), modTag, () => ctx.modsBox(), { glow: false })
    .arrow(() => local8(S8.down), wCmd, () => (OLD() ? w01 : nW))
    .arrow(() => local8(S8.stop), stopTag, () => MODS[STOP[0]].g, { glow: false })
    .arrow(() => local8(S8.stop), stopTag, () => MODS[STOP[1]].g, { glow: false })
    .arrow(() => local8(S8.stop), stopTag, () => MODS[STOP[2]].g, { glow: false })
    .arrow(() => local8(S8.valve), valveTag, () => VALVES[STOP[0]].vp)
    .arrow(() => local8(S8.valve), valveTag, () => VALVES[STOP[1]].vp)
    .arrow(() => local8(S8.valve), valveTag, () => VALVES[STOP[2]].vp)
    .arrow(() => local8(S8.vfd) && OLD(), vcmdO, () => vfdS, { glow: false })
    .arrow(() => local8(S8.vfd) && !OLD(), vcmdN, () => vfdN, { glow: false })
    .arrow(() => local8(S8.less), pumpTag, () => PUMPS[0]?.g, { glow: false });

  // ---------- ④ 总览「要装 N 处」：安装位浅蓝一亮一暗（ctx.ovSpot，箱里的透过箱门看得见）；处数多、挤在屋面上，牌子不做气泡、分开挂 ----------
  const ovOn = () => LIB.open && LIB.stage === 4 && LIB.plan?.mode === M && LIB.anim?.has('ov');
  const SPOT_M = () => new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const plate = (parent, [x, y, z], [w, h], rotY = 0) => {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), SPOT_M());
    m.position.set(x, y, z); m.rotation.y = rotY; g.add(m); parent.add(g);
    ctx.ovSpot?.(g, { xray: true });
    return g;
  };
  const ringAt = (p) => {
    const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 24, 1, true), SPOT_M());
    m.rotation.z = Math.PI / 2; m.position.set(...p); g.add(m); world.add(g);
    ctx.ovSpot?.(g, { xray: true });
    return g;
  };
  const SP = {
    eb: plate(EB, [0, -0.13, 0.03], [0.4, 0.17]), // 8# 电控箱里主控板下面那块空地（W01P + 30W）
    boxes: BOXES.map((b) => plate(b.eb, [WT_AT[0], WT_AT[1], 0.02], [0.08, 0.11])), // 每台模块电控箱里 WTEE 的位置
    valves: VALVES.map((v) => ringAt(v.at)), // 每台模块进水支管上电动阀的位置
    sc: plate(SC.inside, [SX[0], VY, 0.05], [0.26, 0.42]), // 原有水泵柜 1# 回路（拆启动器、装变频器）
    nb: plate(world, [NB.x, ROOF + NB.stand + NB.h / 2, NB.z + NB.d / 2], [NB.w, NB.h]), // 8# 旁边飞奕箱的位置
    vc: plate(world, [VC.x, ROOF + VC.h / 2, VC.z + VC.d / 2], [VC.w, VC.h]), // 水泵柜西边新变频柜的位置
  };
  item(() => ovOn() && OLD(), ME, SP.eb, ...SP.boxes, SP.sc);
  item(() => ovOn() && !OLD(), ME, SP.nb, SP.vc);
  item(() => ovOn(), ME, ...SP.valves);
  const OVT = []; // ④ 总览的编号牌（tick 里让开彼此和面板，plans/ov-spread.js）
  const ovT = (html, at, way) => { const t = item(() => ovOn() && (way == null || (way === 'old') === OLD()), ME, X.tag(world, html, at, `${TG} tag-note`)); OVT.push(t); return t; };
  ovT(L(`${RF} · 8# 主控模块电控箱`, '<b>①</b> W01P + 30W开关电源'), [MODS[7].g.position.x + 2.6, ROOF + 3.0, MODS[7].g.position.z + 0.6], 'old');
  ovT(L(`${RF} · 8 台模块各自的电控箱`, '<b>②</b> WTEE × 8（每台一个）'), [-2.0, ROOF + 2.7, -3.6], 'old'); // 两列模块中间、后排上方（11-18 复核：原来 ROOF + 3.8，首页嵌着时被安装进度卡盖住）
  ovT(L(`${RF} · 原有水泵柜 1# 回路`, '<b>④</b> 变频器（换掉工频启动器）'), [SCAB.x + 1.6, ROOF + 1.9, SCAB.z + 0.4], 'old');
  ovT(L(`${RF} · 8# 主控模块旁边新加的飞奕箱`, '<b>①</b> W01P + 8 个 WTEE + 开关电源'), [NB.x + 2.2, ROOF + 3.2, NB.z], 'new');
  ovT(L(`${RF} · 原有水泵柜西边新加的变频柜`, '<b>③</b> 变频器（常用水泵一个）'), [VC.x - 1.6, ROOF + 1.9, VC.z + 0.4], 'new'); // 11-18 复核：原来 ROOF + 2.6，窄框里和 ① 叠
  const ovV = ovT('', [-6.4, ROOF + 2.4, 1.6]); // 电动阀（两种装法编号不一样，tick 里写字）
  // 新加的飞奕箱、新变频柜：落位后浅蓝闪两下（照 01 挂新飞奕箱那一步）
  ctx.newBox?.('nBox', nb.g, () => true, 900);
  ctx.newBox?.('vc', vc.g, () => true, 900);

  // ---------- 镜头 ----------
  const ebOf = (k, pad = 0) => { MODS[k].g.updateMatrixWorld(true); return new THREE.Box3().setFromPoints([[ex0 - 0.05, ey0 - 0.1, ez0 - 0.1], [ex1 + 0.5, ey1 + pad, ez1 + 0.1]].map((p) => MODS[k].g.localToWorld(new V3(...p)))); };
  const scbox = (a, b) => new THREE.Box3().setFromPoints([new V3(...V(SC, a)), new V3(...V(SC, b))]);
  const pumpsBox = () => box3([PXS[0] - 0.6, ROOF, PZ - 1.0], [PXS[1] + 0.6, ROOF + 1.8, PZ + 1.2]);
  const valvesBox = () => box3([-3.9, HR - 0.4, -4.0], [-1.3, HR + 0.9, 0.9]);
  VIEW.c8mods = () => ({ box: union(modsBox(), ptBox(modTag.position.toArray(), 0.4)), dir: [0.55, 0.6, 1] });
  VIEW.c8fx = () => ({ box: union(modsBox(), ptBox(CLOUDV.toArray(), 0.8)), dir: [0.45, 0.6, 1] });
  // 全局（③ 全局段、④ 总览 / 上云）：屋面整片（模块组、冷冻泵、水泵柜、方式二飞奕箱和新变频柜），上云 / 下发那两步把楼外的云框进来。屋面上的东西从南边高处看，不隔楼板
  const sky8 = () => { const t = LIB.fxT + 0.05; return fxNow() && t >= TL.at[S8.up] && t < TL.at[S8.bus]; };
  VIEW.c8wide = () => ({ box: union(modsBox(), pumpsBox(), cabBox(SC, 0.2), ...(OLD() ? [] : [cabBox(nb, 0.2), cabBox(vc, 0.1)]), ...(sky8() ? [ptBox(CLOUD8, 0.8)] : [])), dir: [0.3, 0.55, 1] });
  VIEW.c8fxW = () => ({ box: union(ebOf(7, 0.2), ptBox(V(EB, [0.07, -0.2, 0.04]), 0.12)), dir: [1, 0.3, 0.55], pad: 1.3 }); // 方式一：8# 电控箱开门看 W01P
  VIEW.c8fxWN = () => ({ box: cabBox(nb, 0.15), dir: [-0.2, 0.3, 1], pad: 1.05 }); // 方式二：飞奕箱开门看 W01P
  VIEW.c8fxAll = () => ({ box: union(modsBox(), pumpsBox(), ptBox(modTag.position.toArray(), 0.4)), dir: [0.35, 0.55, 1] }); // ③ 第 8 步、全显示：模块组 + 冷冻泵的结果牌
  // ④ 总览：头顶多框一截空（ROOF + 4.6）——首页嵌着时左上角方案小卡藏掉，取景从顶上 86 px 起，正好压在安装进度卡底下，编号牌会被它盖住（11-18 复核）
  VIEW.c8inst0 = () => ({ box: union(modsBox(), pumpsBox(), cabBox(SC, 0.6), ...(OLD() ? [] : [cabBox(nb, 0.6), cabBox(vc, 0.6)]), ptBox([-1.0, ROOF + 4.6, -2.0], 0.05)), dir: [0.3, 0.6, 1], pad: 1.03 });
  VIEW.c8upAll = () => ({ box: union(modsBox(), ...(OLD() ? [ebOf(7, 0.7)] : [cabBox(nb, 0.4)]), ptBox(CLOUD8, 0.8)), dir: [0.3, 0.45, 1] }); // ④ 最后「N 处都装好」上云
  VIEW.c8boxes = () => ({ box: union(...MODS.map((_, k) => ebOf(k, 0.2))), dir: [0.75, 1.0, 0.8] });
  VIEW.c8box4 = () => ({ box: union(ebOf(3, 0.6), ptBox(boxW(3, [-0.3, 0.55, 0.25]), 0.25)), dir: [1, 0.35, 0.55], pad: 1.4 });
  VIEW.c8valves = () => ({ box: union(valvesBox(), ptBox([-2.6, HR + 0.9, -0.9], 0.3), ptBox(STOP_AT, 0.3), ptBox(RULE_AT, 0.5)), dir: [0.3, 0.9, 1] });
  VIEW.c8valve4 = () => ({ box: union(ptBox(VALVES[3].at, 0.5), ebOf(3, 0.1), ptBox([-2.6, HR + 0.9, -0.9], 0.3)), dir: [0.45, 0.6, 1] });
  VIEW.c8tray = () => ({ box: union(box3([TXL - 0.4, ROOF, zMin - 0.3], [NB.x + 0.4, ROOF + 1.9, TZ + 0.4]), ptBox([TXR - 1.8, ROOF + 0.6, TZ], 0.3)), dir: [0.25, 1.4, 1] });
  VIEW.c8pumps = () => ({ box: union(pumpsBox(), ptBox(pumpTag.position.toArray(), 0.3)), dir: [0.35, 0.5, 1] });
  // ④ 预设「原有水泵柜」那一站：水泵和原有水泵柜都进画面（11-12：原来借用 ① 看水泵的镜头，柜子在画面外）；方式二再带上柜子西边留给新变频柜的空地
  VIEW.c8pumpCab = () => ({ box: union(pumpsBox(), cabBox(SC, 0.15), ...(OLD() ? [] : [cabBox(vc, 0.1)])), dir: [0.35, 0.5, 1] });
  VIEW.c8oRow = () => ({ box: union(scbox([-0.45, 0.95, -0.3], [0.42, 1.85, 0.1]), ptBox(V(SC, [1.1, 1.4, 0.3]), 0.28)), dir: [0.25, 0.12, 1], pad: 1.04 });
  VIEW.c8oIn = () => ({ box: union(scbox([-0.47, 0.1, -0.32], [0.47, 2.2, 0.33]), ptBox(V(SC, [1.1, 1.4, 0.3]), 0.4)), dir: [0.3, 0.12, 1], pad: 1.03 });
  VIEW.c8oFx = VIEW.c8oIn;
  VIEW.c8v485 = () => ({ box: union(ebOf(7, 0.1), cabBox(SC, 0.1), ptBox([eS[0] - 1.2, ROOF + 0.8, eS[2] - 0.6], 0.3)), dir: [0.3, 0.9, 1] });
  VIEW.c8nb = () => ({ box: union(cabBox(nb, 0.3), ebOf(7, 0.1), ptBox(V(nb, [0, NB.h + 0.3, 0.15]), 0.3)), dir: [-0.1, 0.7, 1], pad: 1.05 }); // 从南边高处看：东南是原有水泵柜、正南是新变频柜，平着看会被挡住
  // 接近正对、略往下看（11-12 大脑：左右偏不超过 10～15°，箱里 75W、30W、W01P 都完整露出来）。从西边偏约 11°：正南 2 m 是新变频柜（高 2 m），正对着看会被它挡住（② 推荐时变频柜已经装好）
  // 11-18 复核：拉进箱里，只框两排导轨（W01P + 30W、75W、8 个 WTEE）连箱顶那块说明牌，产品占画面主体（原来整个箱子带头顶 0.15 m）
  const nbIn8 = (a, b) => new THREE.Box3().setFromPoints([a, b, [a[0], a[1], b[2]], [b[0], b[1], a[2]]].map((p) => new V3(...V(nb.inside, p))));
  VIEW.c8nbIn = () => ({ box: union(nbIn8([-0.3, 0.13, 0], [0.3, 0.55, 0.06]), ptBox(V(nb.g, [0, NB.h, 0.15]), 0.02)), dir: [-0.15, 0.18, 1], pad: 1.03 }); // 箱顶那块说明牌在框外上方（底边贴箱顶）
  const ebIn8 = (a, b) => new THREE.Box3().setFromPoints([a, b, [a[0], a[1], b[2]], [b[0], b[1], a[2]]].map((p) => new V3(...V(EB, p))));
  VIEW.ebIn8 = () => ({ box: ebIn8([-0.22, -0.27, 0], [0.22, 0.12, 0.06]), dir: [1, 0.1, 0.3], pad: 1.12 }); // ④ 方式一卡装：拉进 8# 电控箱正对导轨（照 c6 的 ebIn6）
  VIEW.c8vc = () => ({ box: union(cabBox(vc, 0.2), ptBox(V(vc, [-1.2, 0.75, 0.3]), 0.3)), dir: [0.3, 0.12, 1], pad: 1.02 });
  VIEW.c8vcFx = () => ({ box: union(cabBox(vc, 0.2), ptBox(V(vc, VCMD_N), 0.35)), dir: [0.3, 0.12, 1], pad: 1.02 }); // 把挪下来的指令牌也框进来
  VIEW.c8feed = () => ({ box: union(cabBox(vc, 0.6), cabBox(SC, 0.6), pumpsBox()), dir: [0.25, 0.8, 1] });
  VIEW.c8v485n = () => ({ box: union(cabBox(nb, 0.1), cabBox(vc, 0.1), ptBox([eN[0] - 1.2, ROOF + 0.8, eN[2] - 0.8], 0.3)), dir: [0.3, 0.9, 1] });
  VIEW.c8up = () => ({ box: union(ebOf(7, 0.7), ptBox(CLOUDV.toArray(), 0.7)), dir: [0.8, 0.35, 1] });
  VIEW.c8upN = () => ({ box: union(cabBox(nb, 0.4), ptBox(CLOUDV.toArray(), 0.7)), dir: [0.5, 0.35, 1] });
  VIEW.c8row = () => ({ box: union(modsBox(), ptBox([MODS_C[0] - 2.2, ROOF + 3.3, MODS_C[2]], 0.4)), dir: [0.45, 0.7, 1] }); // ⑤ 看模块组（台数在模块上加减）

  const siteStep = (n, st) => ({ ...st, text: `第 ${n} 处｜${st.text}`, at: st.at ?? RF }); // 全角竖线：plan-library.js 安装进度卡的正则只认全角
  const evStep = (n) => siteStep(n, { text: '每台模块的进水（回水）支管上装一个电动阀（每台一个）', show: ['ev'], cam: 'c8valves', doors: [], phase: '装电动阀' });
  const evwStep = (n) => siteStep(n, { text: '电动阀的线接这台模块电控箱里的水阀输出：模块停了，它自己把阀关上（接法待核）', show: ['evw'], cam: 'c8valve4', doors: [], phase: '电动阀接线' });
  const OV_STEP = (way) => ({ text: way === 'new' ? '这一条要装 3 处：8# 主控模块旁边新加飞奕箱（W01P、8 个 WTEE），每台模块进水支管装电动阀，水泵柜西边新加变频柜；一步步看' : '这一条要装 4 处：8# 电控箱（W01P），每台模块电控箱（WTEE），每台模块进水支管（电动阀），原有水泵柜（变频器）；一步步看',
    show: ['ov'], cam: 'c8inst0', doors: [], phase: `先看全局：要装 ${way === 'new' ? 3 : 4} 处` });
  const doneStep = (n) => ({ text: `${n} 处都装好：W01P 经 4G 连到飞奕云平台；调试——逐台试启停、电动阀跟着开关，变频器 30～50 Hz，转换开关打到「自动」`, show: ['cloud', 'go'], cam: 'c8upAll', at: '楼外 · 飞奕云平台', pt: CLOUD8, doors: [], phase: '通电上云、调试' });
  const fx = (where) => ({ text: `平台判断负荷低 → 下发给 W01P → W01P 经 485 告诉 WTEE 停掉 3#、4#、7# 三台模块 → 这三台的电动阀关、不走水 → W01P 让${where}的变频器从 50 Hz 降到 38 Hz → 机组和水泵少用电（数字是示意）` });
  const PSU_NOTE = '产品库的 75W开关电源，原文没列，按实际供电核定';
  plan = {
    v2: true,
    std18: true, // 照 01 小投资四条 11-18 定型的做法（lib-ac.js）
    ovCabBlink: false, // ④ 总览不闪原有柜子（看浅蓝占位）
    blinkMore: () => [psu8?.g, n30?.g, nPsu?.g, ...wtO.map((w) => w.g), ...wtN.map((w) => w.g)].filter(Boolean), // ② 跟着一起闪：开关电源、WTEE（不在 roles 里，跟着飞奕产品后装的）
    wide: 'c8wide',
    tidy: true,
    mode: M,
    item: '主机',
    cloudAt: CLOUD8,
    fxFlow: 1,
    roles: {
      W01P: '接主控模块主控板的 485 口，读整组模块运行数据；经 WTEE 单独启停每一台模块，经 485 调水泵变频器（待核）；自带 4G 上云。每个系统一个',
      电动阀: '每台模块进水支管上一个：模块停了自己关阀，不让水从停着的模块里白走（接这台模块电控箱的水阀输出，待核）',
      变频器: '常用水泵一个：停的模块多了，水量要得少，W01P 让它降频',
    },
    stages: {
      1: { say: '8 台模块并成一组，负荷低时也 8 台全开，每台都在走水；水泵 50 Hz 定频满转。', keys: ['c8Mod', 'c8Hz'], doors: [], cam: 'c8mods', quiet: true, tour: [{ label: '模块组 · 8 台全开', cam: 'c8mods', hold: 3.6 }, { label: '水泵 · 定频满转', cam: 'c8pumps' }] },
      2: { keys: ['c8Mod'], doors: ['ebox'], cam: 'eb', quiet: true },
      3: { keys: [], cam: 'c8mods', quiet: true },
      4: { say: '跟着「下一步」一步步装。', quiet: true },
      5: { say: FX_TABLE[8].why[0], keys: ['c8Mod', 'c8Hz'], hide: ['cloud'], cam: 'c8fxAll', fx: true, quiet: true }, // ③ 分步演示的每一步镜头在 c8-fx.js
      6: { keys: [], doors: [], cam: 'c8row', row: true, quiet: true },
    },
    ways: [
      {
        key: 'old',
        name: '原有柜子里加装',
        stages: {
          2: { say: '8# 主控模块电控箱里的主控板有 485 口，W01P 能直接接；每台模块电控箱里都有自己的控制板，能装 WTEE；进水支管上有地方装电动阀；水泵柜是原有的工频启动柜。', keys: ['c8Mod'], doors: ['ebox'], tour: [{ label: '8# 电控箱 · 主控板 485 口', cam: 'eb', hold: 3.2 }, { label: '各台模块的电控箱', cam: 'c8boxes', hold: 3.2 }, { label: '进水支管 · 电动阀的位置', cam: 'c8valves', hold: 3.0 }, { label: '原有水泵柜', cam: 'c8pumpCab' }] },
          3: { say: 'W01P + 30W开关电源装进 8# 主控模块的电控箱，每台模块电控箱里装一个 WTEE，每台模块的进水支管装一个电动阀，原有水泵柜里 1# 泵换上变频器。', keys: ['w8', 'wt', 'w485', 'ev', 'evw', 'oRm', 'oVfd', 'v485', 'ant8', 'c8Rule'], doors: ['ebox'], cam: 'c8mods', tour: [{ label: '8# 电控箱 · W01P', cam: 'ebRec', hold: 3.2 }, { label: '每台模块 · WTEE', cam: 'c8box4', hold: 3.2 }, { label: '电动阀', cam: 'c8valves', hold: 3.0 }, { label: '水泵柜 · 变频器', cam: 'c8oIn' }] },
          5: { doors: [] },
          6: { say: '改系统数、主机台数（每台模块）、常用水泵台数：W01P、WTEE、电动阀、变频器跟着变，清单跟着变。', hide: [] },
        },
        steps: [
          OV_STEP('old'),
          siteStep(1, { text: '打开 8# 主控模块的电控箱，装导轨，W01P 和一个 30W开关电源卡上导轨，电源出 24V（红黑线）给 W01P，W01P 接主控板的 485 口（每个系统一套）', show: ['w8'], cam: 'ebIn8', doors: ['ebox'], phase: '卡装 W01P、30W，接 485' }),
          siteStep(2, { text: '打开每台模块的电控箱，各装一个 WTEE（每台一个）：主控模块到这台的 485 改接 WTEE 的集控 1，这台模块接从机口', show: ['wt'], cam: 'c8box4', doors: ['ebox'], phase: '每台模块装 WTEE' }),
          siteStep(2, { text: '屋面铺走线槽，W01P 的 485 线（绿）手拉手接 8 个 WTEE 的集控 2 口，到每台模块再分出去', show: ['w485'], cam: 'c8tray', doors: [], phase: '485 总线接 WTEE' }),
          evStep(3),
          evwStep(3),
          siteStep(4, { text: '打开原有水泵柜，断电，拆掉 1# 泵的工频启动器，原位装变频器（常用水泵一个），柜门加转换开关', show: ['oRm', 'oVfd'], cam: 'c8oRow', doors: ['scab8'], phase: '拆启动器、装变频器' }),
          siteStep(4, { text: 'W01P 的 485 线从 8# 电控箱沿走线槽拉到水泵柜，接变频器（和 WTEE 同一路手拉手；怎么调待核）', show: ['v485'], cam: 'c8v485', doors: [], phase: '485 接变频器' }),
          siteStep(1, { text: '8# 电控箱顶装 4G 吸盘天线，天线线接 W01P，关上箱门', show: ['ant8'], cam: 'c8up', doors: [], phase: '装 4G 天线' }),
          doneStep(4),
        ],
        fx: fx8Way('old', fx('原有水泵柜里').text),
      },
      {
        key: 'new',
        name: '新加柜子',
        stages: {
          2: { say: '8# 主控模块旁边有地方挂一个箱子；每台模块电控箱底下能出线；进水支管上有地方装电动阀；水泵柜西边空着，能放新变频柜。', keys: ['c8Mod', 'n8Site'], doors: [], tour: [{ label: '8# 旁边 · 飞奕箱预留位', cam: 'c8nb', hold: 3.2 }, { label: '进水支管 · 电动阀的位置', cam: 'c8valves', hold: 3.0 }, { label: '原有水泵柜', cam: 'c8pumpCab' }] },
          3: { say: '8# 主控模块旁边新挂一个飞奕箱（W01P + 30W开关电源、8 个 WTEE + 75W开关电源），各台模块的 485 线走成一束拉进来；每台模块装一个电动阀；水泵柜西边新放一台变频柜。', keys: ['nBox', 'nIn', 'nBus', 'ev', 'evw', 'vc', 'vpw', 'v485n', 'nAnt', 'c8Rule'], doors: ['nb8'], cam: 'c8nb', tour: [{ label: '飞奕箱 · W01P + 8 个 WTEE', cam: 'c8nbIn', hold: 3.4 }, { label: '485 线走成一束', cam: 'c8tray', hold: 3.0 }, { label: '电动阀', cam: 'c8valves', hold: 3.0 }, { label: '新变频柜', cam: 'c8vc' }] },
          5: { doors: [] },
          6: { say: '改系统数、主机台数（每台模块）、常用水泵台数：飞奕箱（W01P、WTEE）、电动阀、变频器跟着变，清单跟着变。', hide: [] },
        },
        steps: [
          OV_STEP('new'),
          siteStep(1, { text: '8# 主控模块旁边挂一个空的飞奕箱（支架立在屋面上，门上贴飞奕标），打开箱门', show: ['nBox'], cam: 'c8nb', doors: ['nb8'], phase: '挂飞奕箱' }),
          siteStep(1, { text: '箱里装 W01P + 30W开关电源（每个系统一套）、8 个 WTEE（每台模块一个）和给 WTEE 的 75W开关电源（按实际供电核定）', show: ['nIn'], cam: 'c8nbIn', doors: ['nb8'], phase: '箱里卡装产品' }),
          siteStep(1, { text: '屋面铺走线槽，8 台模块电控箱的 485 线拉到飞奕箱，走成一束、到每台模块再分出去（主控模块那一路也接进来，接 WTEE 的集控 1）', show: ['nBus'], cam: 'c8tray', doors: [], phase: '485 线拉进飞奕箱' }),
          evStep(2),
          evwStep(2),
          siteStep(3, { text: '原有水泵柜西边挨着放一台新变频柜（排成一排），柜里装变频器（常用水泵一个）和进线开关', show: ['vc'], cam: 'c8vc', doors: ['vfdc8'], phase: '放新变频柜' }),
          siteStep(3, { text: '从原有水泵柜 1# 回路引电源到新变频柜，变频器出线接 1# 泵电机', show: ['vpw'], cam: 'c8feed', doors: [], phase: '接电源、电机线' }),
          siteStep(3, { text: '飞奕箱里 W01P 的 485 线拉到新变频柜，接变频器（和 WTEE 同一路手拉手；怎么调待核）', show: ['v485n'], cam: 'c8v485n', doors: [], phase: '485 接变频器' }),
          siteStep(1, { text: '飞奕箱顶装 4G 天线，天线线接 W01P，关上箱门', show: ['nAnt'], cam: 'c8upN', doors: [], phase: '装 4G 天线' }),
          doneStep(3),
        ],
        fx: fx8Way('new', fx('新变频柜里').text),
      },
    ],
    fx: fx8('', { kw: ['120 kW', '114 kW ↓ 约 5%'], out: ['7 ℃ · 8 台全开', '7 ℃ · 开 5 台'] }),
    calc: [
      { key: 'systems', label: '系统数（一组模块算 1 个系统）', def: PRESET.systems, min: 1, max: 6, cam: 'c8row' },
      { key: 'chillers', label: '主机台数（每台模块）', def: PRESET.chillers, min: 1, max: 40, cam: 'c8row' },
      { key: 'duty', label: '常用水泵台数', def: PRESET.duty, min: 1, max: 8, cam: 'c8row' },
    ],
    bom: (v, way) => {
      const n = COUNT(v), old = way === 'old';
      return [
        ['W01P', n.w01, '每个系统一个'],
        ['30W开关电源', n.w01, '每个系统一个（给 W01P 供电）'],
        ['WTEE', n.wtee, old ? '每台模块一个（装进这台模块的电控箱）' : '每台模块一个（装进飞奕箱）'],
        ['电动阀', n.valve, '每台模块一个（进水支管上）'],
        ['变频器', n.vfd, old ? '常用水泵一个（装进原有水泵柜）' : '常用水泵一个（装进新变频柜）'],
        // 开关电源（11-12 用户定只用产品库的 30W / 75W）：方式一 8# 电控箱里只有 W01P，用它自己的 30W；方式二飞奕箱里 WTEE 另有一个 75W
        ...(old ? [] : [['75W开关电源', n.w01, `每个装了 WTEE 的飞奕箱一个（${PSU_NOTE}）`]]),
      ];
    },
  };

  // ---------- 停机的模块：风扇停、变灰、支管不走水；⑤ 填的台数以外的模块淡掉 ----------
  const GREY = new THREE.MeshStandardMaterial({ color: '#a3a8ad', roughness: 0.7 });
  const FADE = new THREE.MeshBasicMaterial({ color: '#dfe4ea', transparent: true, opacity: 0.18, depthWrite: false });
  const swapped = new Map(); // mesh → 原材质
  const mine = new Set(BOXES.map((b) => b.eb));
  const look = (k, matl) => { // matl：null 还原，否则换成它
    MODS[k].g.traverse((o) => {
      if (!o.isMesh) return;
      for (let p = o; p && p !== MODS[k].g; p = p.parent) if (mine.has(p)) return;
      if (matl) {
        if (!swapped.has(o)) swapped.set(o, o.material);
        o.material = matl;
      } else if (swapped.has(o)) (o.material = swapped.get(o)), swapped.delete(o);
    });
  };
  const lookNow = MODS.map(() => null);
  const ang = MODS.map((m) => m.rotors.map((r) => r.rotation.y)), spd = MODS.map(() => 9);
  const flowK = MODS.map(() => 1);
  // 屏幕
  const bb = new THREE.Box3(), inv = new THREE.Matrix4();
  const lcdOne = (cab, g, k) => {
    let f = null;
    return {
      ensure: () => {
        if (f || !g.visible || (g.userData.s ?? 0) < 0.98) return;
        cab.inside.updateMatrixWorld(true);
        bb.setFromObject(g);
        if (bb.isEmpty()) return;
        bb.applyMatrix4(inv.copy(cab.inside.matrixWorld).invert());
        const H = bb.max.y - bb.min.y;
        if (H < 0.1 * k) return;
        f = lcd(cab.inside, 0.029 * k, 0.0133 * k, [(bb.min.x + bb.max.x) / 2, bb.max.y - 0.1 * H, bb.max.z + 0.003]);
      },
      sync: () => f && (f.mesh.visible = g.visible && (g.userData.s ?? 0) > 0.9),
      set: (...a) => f && f(...a),
    };
  };
  const lcdO = lcdOne(SC, vfdS, 1.8), lcdN = lcdOne(vc, vfdN, 2.4);
  const leds = ['#52f07a', '#52f07a', '#3fb6ff'].map((c, k) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.0035, 12), new THREE.MeshBasicMaterial({ color: c, toneMapped: false, transparent: true, opacity: 0.2 }));
    m.position.set(-0.006 + k * 0.006, W_H * 0.82, 0.06);
    w01.add(m);
    return (v) => (m.material.opacity = 0.15 + 0.85 * v);
  });
  let knobU = 0, T = 0;

  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, old = on && OLD(), fx = on && fxNow(), t = fx ? LIB.fxT : 0, st = LIB.stage;
    sc.tick(on);
    // 电控箱：本条里另外 7 台换成能开门的
    for (const b of BOXES) {
      if (!b.door) continue;
      for (const o of b.solid) o.visible = !on;
      b.u += ((on && openAll() ? 1 : 0) - b.u) * (1 - Math.exp(-dt / 0.3));
      b.door.rotation.y = b.u * 1.75;
    }
    // ③ 停机（第 5 步：三台风扇慢下来、变灰）→ 电动阀关、支管不走水（第 6 步）→ 变频器 50 → 38 Hz（第 7 步）；全显示时都是放完的样子（时间线在 c8-fx.js）
    const kStop = fx ? span(t, ...TL.stop) : 0, kV = fx ? span(t, ...TL.valve) : 0, kHz = fx ? span(t, ...TL.hz) : 0, kKw = fx ? span(t, ...TL.kw) : 0;
    const nShow = st === 6 ? Math.min(8, qty('chillers', 8)) : 8;
    const inRow = (k) => (k === 7 ? 0 : k + 1) < nShow; // ⑤ 先算 8# 主控模块（W01P 在它身上），再按 1#、2# …… 往后数
    MODS.forEach((m, k) => {
      const stop = STOP.includes(k);
      const want = !on ? null : st === 6 ? (inRow(k) ? null : FADE) : stop && kStop > 0.5 ? GREY : null;
      if (want !== lookNow[k]) look(k, null), want && look(k, want), (lookNow[k] = want);
      const goal = on && ((stop && kStop > 0) || (st === 6 && !inRow(k))) ? 0 : 9;
      spd[k] += (goal - spd[k]) * (1 - Math.exp(-dt / 0.6));
      m.rotors.forEach((r, i) => {
        if (!on) return void (ang[k][i] = r.rotation.y);
        ang[k][i] += spd[k] * dt;
        r.rotation.y = ang[k][i];
      });
      const vOpen = on && ((stop && kV > 0) || (st === 6 && !inRow(k))) ? 1 - (st === 6 ? 1 : kV) : 1;
      VALVES[k].v.set(vOpen);
      if (on) {
        flowK[k] = vOpen;
        if (vOpen < 0.99) circuit(`mod${k}`).value = flowK[k];
      }
      setTag(VALVES[k].tag, vOpen < 0.5 ? `${k + 1}# 电动阀 · <b>关</b>` : `${k + 1}# 电动阀 · 开`);
      VALVES[k].tag.userData.hidden = !(on && has('ev') && camIn('c8valve4') && k === 3); // 只在接线那一步的近景给 4# 出一张；③ 停机的三台合成一张牌（上面 STOP_AT）
    });
    if (on) {
      const hz = Math.round(50 - 12 * kHz), done = st >= 5 || has('go');
      plan.fxFlow = 1 - 0.25 * kHz;
      const kw = Math.round(120 - 6 * kKw);
      setTag(modTag, fx && kStop > 0.5 ? `${RF} · 风冷模块组｜<b>开 5 台</b>（3#、4#、7# 停）<br>机组功率 ${kKw > 0 ? '<s class="a3old">120</s> → ' : ''}<b>${kw} kW</b>${kKw >= 1 ? ' ↓ 约 5%' : ''}` : `${RF} · 风冷模块组｜<b>8 台全开</b> · 出水 7 ℃<br>机组功率 <b>120 kW</b>`, !(fx && kStop > 0.5));
      modTag.element.classList.toggle('tag-cmd', fx && kStop > 0.5);
      modTag.element.classList.toggle('tag-a3moving', fx && inSpan(LIB, M, TL.kw));
      setTag(pumpTag, `${RF} · 冷冻水泵｜1# <b>${hz} Hz</b> ${st === 5 ? (hz < 49 ? '变频 ↓' : '变频') : '定频（工频直接启动）'} · 2# 备用`, hz >= 49 && st !== 5);
      const vt = done ? `1# 泵变频器 <b>${hz} Hz</b>${hz < 49 ? ' · 降频' : ''}` : '1# 泵变频器（新加）';
      setTag(vfdS.userData.label, vt), setTag(vfdN.userData.label, vt);
      knobU = stepIs('go') ? Math.min(1, knobU + dt / 1.2) : done ? 1 : 0;
      const powered = old ? has('oVfd') : has('vpw');
      const sw = old ? swS : swN;
      sw.update(dt, { running: knobU > 0.95 && powered }), sw.set(knobU);
      const LC = old ? lcdO : lcdN; // 别叫 L：会盖掉上面的 L（牌子先写位置，ctx.loc）
      LC.ensure();
      // ③ 第 7 步：485 指令一到，屏幕先闪两下「38.00」（收到新设定），再按减速时间显示输出频率 50.00 连续降到 38.00
      const setOn = fx && t >= TL.vset[0] && t < TL.vset[1];
      LC.set(!powered ? '' : setOn ? (Math.floor((t - TL.vset[0]) / 0.1) % 2 ? '' : '38.00') : done && knobU > 0.95 ? (50 - 12 * kHz).toFixed(2) : '0.00', powered ? 'Hz' : '');
      const vset = fx && t >= TL.vset[0];
      const vh = `${RF} · ${old ? '原有水泵柜' : '新变频柜'}｜1# 泵变频器 ${vset ? '设定 <b>38 Hz</b> · 输出 ' : ''}<b>${hz} Hz</b>${hz < 50 ? ' ↓' : ''}`;
      setTag(vcmdO, vh), setTag(vcmdN, vh);
      for (const tg of [vcmdO, vcmdN]) tg?.element.classList.toggle('tag-a3moving', fx && inSpan(LIB, M, [TL.vset[0], TL.hz[1]]));
      // ③ 第 2、3 步：W01P 那头的牌子、云旁牌
      const wWhere = old ? `${RF} · 8# 主控模块电控箱` : `${RF} · 8# 旁边的飞奕箱`;
      setTag(wTop, inStep8(S8.up) ? `${wWhere}｜W01P：8 台都开着，负荷低` : `${wWhere}｜W01P 收到云平台的指令`);
      wTop.element.classList.toggle('tag-cmd', inStep8(S8.down));
      wTop.position.set(...(old ? V(EB, [0.15, 0.85, 0.12]) : V(nb.g, [0.18, NB.h + 0.6, 0])));
      setTag(wCmd, `${wWhere}｜W01P 收到：停 <b>3#、4#、7#</b>`);
      wCmd.position.set(...(old ? V(EB, [0.07, 0.15, 0.1]) : V(nb.g, [0.12, NB.h * 0.8, 0.12])));
      setTag(cloudSay, inStep8(S8.up) ? '楼外 · 飞奕云平台｜负荷低：8 台只要开 5 台' : '楼外 · 飞奕云平台｜下发：停 3#、4#、7#');
      setTag(ovV, L(`${RF} · 每台模块的进水支管`, `<b>${old ? '③' : '②'}</b> 电动阀 × 8（每台一个）`));
      // 柜名牌（「点击开门」）：只在看水泵那一站出（11-12 嵌在首页里查到：其余站和步骤说明、别的柜名牌叠在一起）
      SC.tag.userData.pieceVis = camIn('c8pumps', 'c8pumpCab');
      vc.tag.userData.pieceVis = false;
      nb.tag.userData.pieceVis = false;
      // 读数牌：镜头不在模块组 / 水泵时收起（不然被框边切成半截）；③ 只在相关那几步出
      // 最后一步「结果」（还在放、镜头回全显示 c8fxAll）也出：和全显示一样（11-18 补看截图：第 9 步两块结果牌都没了）
      if (!camIn('c8pumps', 'c8mods', 'c8fx', 'c8fxAll') || (playing8() && !(local8(S8.less) || inStep8(S8.prob) || inStep8(S8.end)))) pumpTag.userData.hidden = true;
      if (st === 6 || !camIn('c8mods', 'c8fx', 'c8fxAll', 'c8wide') || (playing8() && !(inStep8(S8.prob) || local8(S8.less) || inStep8(S8.end)))) modTag.userData.hidden = true;
      if (w01.userData.tag && st === 5 && !local8(S8.down)) w01.userData.tag.userData.hidden = true;
      // W01P 指示灯：接上天线（通电）后亮、上云后 4G 灯快闪
      const pw = old ? has('ant8') : false;
      leds[0](pw ? 1 : 0), leds[1](pw ? (Math.sin(T * 3) > 0 ? 1 : 0.2) : 0), leds[2](pw && has('cloud') ? (Math.sin(T * 9) > 0 ? 1 : 0.2) : 0);
    }
    lcdO.sync(), lcdN.sync();
    if ((EBOX.t ?? 0) < 0.85 && psu8?.tag) psu8.tag.userData.hidden = true;
    if (nb.t < 0.85 && nPsu?.tag) nPsu.tag.userData.hidden = true;
    // 上云、下发、485 光点
    const upOn = on && has('cloud') && st !== 6;
    upO.wv(dt, upOn && old && has('ant8') ? 1 : 0, X.camera), upO.ln(dt, upOn && old && has('ant8') ? 1 : 0, X.camera);
    upN.wv(dt, upOn && !old && has('nAnt') ? 1 : 0, X.camera), upN.ln(dt, upOn && !old && has('nAnt') ? 1 : 0, X.camera);
    const fUp = inSpan(LIB, M, TL.up) ? 1 : 0, fDn = inSpan(LIB, M, TL.dn) ? 1 : 0;
    fxArc.forEach((a, i) => { const mine = on && (i === 0) === old; a.up(dt, mine ? fUp : 0, X.camera); a.dn(dt, mine ? fDn : 0, X.camera); });
    fxGuide.tick(dt);
    // ④ 总览：处数多、挤在屋面上，编号牌不做气泡；叠住了就只挪开叠住的那块（照 01 第 4 条；11-18 协调窗口复核：③ 电动阀那块被 ① 压住半截）
    spreadTags(OVT, [], undefined, on && ovOn());
    const bu = fx && t > TL.bus[0] && t < TL.bus[1] ? (t - TL.bus[0]) / (TL.bus[1] - TL.bus[0]) : null;
    stopDots.old.forEach((f) => f(old ? bu : null)), stopDots.new.forEach((f) => f(on && !old ? bu : null));
    BUS_GLOW.opacity = V485_GLOW.opacity = 0.35 + 0.6 * (0.5 + 0.5 * Math.sin(T * 6));
    const vu = fx && t > TL.vfd[0] && t < TL.vfd[1] ? (t - TL.vfd[0]) / (TL.vfd[1] - TL.vfd[0]) : null;
    vDot.old(old ? vu : null), vDot.new(on && !old ? vu : null);
    // ⑤ 牌子
    if (on && st === 6) {
      const ns = qty('systems', 1), nm = qty('chillers', 8), nd = qty('duty', 1);
      setTag(rowTag, `<b>主机 ${nm} 台</b>（每台模块）· WTEE × ${nm} · 电动阀 × ${nm}${nm > 8 ? `<br>画面只画 8 台，另有 ${nm - 8} 台照清单` : ''}<br><b>W01P + 30W开关电源 × ${ns}</b> · 每个系统一套${ns > 1 ? `（另有 ${ns - 1} 个系统没画）` : ''}<br><b>变频器 × ${nd}</b> · 常用水泵一个`);
    }
    rowTag.userData.hidden = !(on && st === 6);
  }
  const rowTag = X.tag(world, '', [MODS_C[0] - 2.2, ROOF + 3.3, MODS_C[2]], `${TG} tag-rule`);

  // region：模块组、屋面水管、水泵、原有水泵柜（本条自己的柜子、箱子、桥架不会虚化）
  return { plan, tick, region: ['mods', 'pipes', 'pumps', 'pcab'] };
}
