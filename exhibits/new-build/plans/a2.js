// 方案库 · 水冷机组 · 小投资 · 序号 2「主机 + 室内温度计」（原文 10%*50%：W01P 每台主机一个；4G温湿度 每个典型房间装一个）。A 楼，方案号 5。
// 2026-11-09 01-1 窗口照 plans/a1.js 改成「画面为主」（v2）。只装原文这两样：W01P（主机自己的控制柜里，和第 1 条一样）+ 4G 温湿度（3F、4F 两间典型客房）。
// 故事：① 客房其实已经够凉，主机出水还是常年 7 ℃（机房看不到房间温度）→ ② 主控板有 485 口、客房床头有插座 → ③ 两样产品各就各位 →
//   ④ 先装主机（照第 1 条）、再装客房、最后上云 → ⑤ 客房实测 → 蓝线上云 → 橙线下发 W01P → 485 进主控板 → 出水 7 → 9 ℃、主机功率约降 10% →
//   ⑥ 主机台数、典型房间数都能改，机房里的主机（lib-row.js）、楼上的客房（plans/a2-rooms.js）跟着加减。
// 镜头：主机在 B1、客房在 3F / 4F，一屏装不下又看得清，所以 ①②③⑤ 用「巡看」（stages[n].tour）：先看一处，镜头自己走到另一处，右侧的圆点也能点；④ 每一步凑近正在装的东西；⑥ 一屏。
// 镜头名都带 b2 前缀：VIEW 是各条方案共用的一张表，重名会改掉别的条的镜头（第 1 条也有 row）。
// 共用件见 lib-a.js；本条新做的客房件在 plans/a2-rooms.js（第 4 条也能用，方案号 [5, 7]）。
// 数字（客房 24.5 ℃ · 58%、出水 7 → 9 ℃、功率 168 → 151 kW、负荷 60 → 54 %）都是教学示意，不是实测。
import { mountRow } from '../lib-row.js';
import { roomExtras, mountRooms } from './a2-rooms.js';

// ⑥ 清单：每台主机一个 W01P + 一个 30W开关电源（11-12 用户定，原来每台主机控制柜 1 个 50W 开关电源不要了）；客房 4G 温湿度插适配器，不配电源

export const META = { mode: 5, name: '水冷机组 · 主机 + 室内温度计', products: ['W01P', '30W开关电源', '4G温湿度'] };

export default function planA2(ctx) {
  const { X, THREE, LIB, item, world, c1, W01, ROOMS, CHLS, CHL_Z, FLOORS, V, box, cabBox, ptBox, union, chlBox, link, ORANGE, VIEW, KW_AT } = ctx;
  const M = META.mode;
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const SX = -7.8; // 两间客房 4G 温湿度的 x（lib-a.js 的 ROOMS）
  // 云平台放在 A 楼外面（2026-11-13 用户：「云放在建筑外面，别让客户误以为是加装的」；A 楼 x −20～−2，原来 x −3.6 在东墙里面、3F 楼板边上，像装在楼里的设备）
  const CLOUD2 = [1.2, 10.6, 0.8]; // ④ 上云、⑤：A 楼东墙外 3 m、客房那么高的半空（前后一致）
  const CLOUD6 = [1.2, 7.6, 1.2]; // ⑥：同样在东墙外，高度在机房那排主机和楼上那排客房中间
  const NOSEE = [CHLS[0].gx, 3.7, CHL_Z]; // 「机房看不到房间多冷」牌：1# 主机正上方

  // ---------- 本条自己的三维 ----------
  roomExtras(ctx, [M, 7]); // 原有 220V 插座、适配器（转 24V）的线接头、② 已有插座牌、③ 4G 温湿度说明牌 / 配套牌（rsock / rrec / rrule）
  ROOMS.forEach((r) => r.g.userData.tag?.position.set(0, 0.3, 0.05)); // 读数牌抬高一点，不盖住温湿度的屏幕（lib-a.js 原来在 0.22）
  // ③ W01P 说明牌：放在打开的柜门外侧（门板是一块空的灰板），不盖柜顶天线和柜里的 W01P（lib-a.js 自带那块 rec 牌压在柜顶，本条用这块代替）
  const REC_AT = [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3];
  item('b2rec', [M, 7], X.tag(c1.g, '<b>W01P 水机控制器</b><br>接主控板 485 口 · 读运行数据<br>远程改出水温度 · 自带 4G 上云<br>30W开关电源供 24V', REC_AT, 'tag tag-main tag-lib tag-note tag-rec'));
  // ① 原本状态：客房其实已经够凉；机房看不到房间温度
  for (const fi of [2, 3]) item('rfeel', [M], X.tag(world, `${fi + 1}F 客房其实已经 <b>24.5 ℃</b> · 够凉了`, [-10.4, FLOORS[fi] + 1.75, -1.4], 'tag tag-main tag-lib'));
  item('nosee', [M], X.tag(world, '<b>？</b> 机房看不到房间多冷，只能一直按最热天供冷', NOSEE, 'tag tag-main tag-lib tag-warn'));
  // ⑤ 时间线（LIB.fxT 秒）：0.15 两间客房实测读数弹出（蓝线一直在上云）→ 1.0 云平台判断 → 2.6 巡看把镜头从客房带到主机 →
  //   3.2～4.5 橙色飞线 云平台 → 1# 主机 W01P → 4.0 指令牌，4.0～4.8 485 光点 W01P → 主控板 → 4.8 放完（门上屏幕出水 9 ℃、功率牌变、底部节能横条）
  const fxAt = (t) => () => LIB.fx && LIB.fxT > t;
  for (const fi of [2, 3]) item(fxAt(0.15), [M], X.tag(world, `${fi + 1}F 实测 <b data-screen='libRoom'></b>`, [SX, FLOORS[fi] + 2.25, -2.9], 'tag tag-main tag-lib'));
  item(fxAt(1.0), [M], X.tag(world, '两间客房都够凉 → 出水温度可以调高', [CLOUD2[0], CLOUD2[1] + 0.8, CLOUD2[2]], 'tag tag-main tag-lib'));
  item(fxAt(4.0), [M], X.tag(c1.g, 'W01P → 主控板：出水设定 <b>7 → 9 ℃</b>', [0, c1.h + 0.5, c1.d / 2 + 0.05], 'tag tag-main tag-lib tag-cmd'));
  // 1# 主机功率牌：本条自己登记一块（和 lib-a.js 的 kw 同位置、同读数），按巡看的站收起（2026-11-12 首页嵌着框窄：① 第 1 站客房和机房一屏、③ 第 2 站「云平台 → 主机」
  //   镜头远，功率牌和「主机出水 7 ℃」「W01P → 主控板」叠成一团）。这两站不出，① 第 2 站「主机」、③ 第 3 站「出水 7 → 9 ℃」近景照常出
  item(() => LIB.installed.has('b2kw') && !(LIB.stage === 1 && LIB.tourI === 0) && !(LIB.stage === 5 && LIB.tourI === 1), [M], X.tag(world, '1# 主机功率 <b data-screen="libKw"></b>', KW_AT, 'tag tag-main tag-lib'));
  const down = link(ctx.SIG, ctx.CLOUDV, W01[0].ctl.antennaTip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 });
  // ⑤ 客房 → 云平台的蓝色上云线：⑤ 里 hideUplink 把共用的上云线（主机天线、客房）都收了，这里只画客房这两路（3F、4F 温湿度 → 云平台）
  const roomUp = ROOMS.map((r) => link(ctx.SIG, new V3(...r.at), ctx.CLOUDV, { color: ctx.BLUE, lift: 1.0, dots: 4, speed: 0.45, opacity: 0.85, near: 0.04, far: 0.14 }));
  // ⑥ 配套数量：主机一排（lib-row.js）+ 客房一排（a2-rooms.js），房间数是 ⑥ 里填的数（LIB.qty.rooms）
  const row = mountRow(ctx, { modes: [M] });
  // tagY：⑥ 全景（b2row，主机一排和客房一排一屏）里同一层相邻两间的牌子挤在一起（房间 1 和房间 3），中间那一列（第 3、4 间）的牌子放低错开
  const rooms = mountRooms(ctx, { modes: [M], count: () => LIB.qty?.rooms ?? 2, tagY: (k) => (Math.floor(k / 2) === 1 ? 0.6 : 2.2) });

  // ---------- 镜头（自动取景：box 要框住的东西，dir 从哪个方向看） ----------
  const roomsBox = () => box3([-11.4, FLOORS[2] + 0.3, -3.0], [-7.2, FLOORS[3] + 2.3, -0.9]); // 两间客房：床、床头柜、后墙上的温湿度和插座
  const S_DIR = [0.22, 0.2, 1]; // 从南边、略偏东、略高看剖面（前墙落下）
  const rmView = (fi) => ({ box: box3([-8.45, FLOORS[fi] + 0.92, -3.0], [-7.15, FLOORS[fi] + 1.95, -2.5]), dir: [0.12, 0.1, 1] }); // ④ 贴着温湿度 + 插座 + 线
  const recView = (fi) => ({ box: box3([-8.5, FLOORS[fi] + 0.95, -3.0], [-6.6, FLOORS[fi] + 2.25, -2.5]), dir: [0.12, 0.12, 1] }); // ③ 再把说明牌、配套牌框进来
  const plinth0 = () => box3([CHLS[0].gx - 0.85, 0, CHL_Z - 1.7], [CHLS[0].gx + 0.85, 0.15, CHL_Z + 1.45]); // 1# 主机机座（chlBox 不含机座，不算进来主机下半截会被底部面板压住）
  VIEW.b2sec = () => ({ box: union(chlBox(0), plinth0(), cabBox(c1, 0.3), ptBox(KW_AT, 0.3), ptBox(NOSEE, 0.3), roomsBox()), dir: S_DIR, pad: 1.1 }); // ① 客房和机房一屏
  VIEW.b2chl1 = () => ({ box: union(chlBox(0), cabBox(c1, 0.4), ptBox(KW_AT, 0.25), ptBox(NOSEE, 0.3)), dir: [1, 0.42, 0.62] }); // ① 主机
  VIEW.b2sock = () => ({ box: box3([-9.0, FLOORS[2] + 0.8, -3.0], [-6.6, FLOORS[3] + 2.0, -2.5]), dir: [0.12, 0.1, 1] }); // ② 两间客房的插座
  VIEW.b2sock3 = () => ({ box: box3([-8.5, FLOORS[2] + 0.75, -3.0], [-7.1, FLOORS[2] + 1.75, -2.5]), dir: [0.12, 0.1, 1] }); // ② 3F 床头的插座拉近
  VIEW.b2rec1 = () => ({ box: union(cabBox(c1, 0.6), ptBox(V(c1, REC_AT), 0.4)), dir: [1, 0.26, -0.34], pad: 1.02 }); // ③ 主机柜 + 门外侧的说明牌（头上的配套牌也框进来）
  VIEW.b2rec3 = () => recView(2);
  VIEW.b2rm3 = () => rmView(2);
  VIEW.b2rm4 = () => rmView(3);
  VIEW.b2up = () => ({ box: union(chlBox(0), chlBox(1), roomsBox(), ptBox(CLOUD2, 0.9)), dir: S_DIR }); // ④ 上云：两台主机、两间客房、云平台
  VIEW.b2fxup = () => ({ box: union(roomsBox(), ptBox(CLOUD2, 0.9)), dir: S_DIR }); // ⑤ 前半：客房 → 云平台
  VIEW.b2fxchl = () => ({ box: union(cabBox(c1, 0.6), ptBox(KW_AT, 0.25)), dir: [1, 0.28, 0.42] }); // ⑤ 最后：主机出水 7 → 9 ℃ 的特写
  VIEW.b2fxdn = () => ({ box: union(chlBox(0), cabBox(c1, 0.6), ptBox(CLOUD2, 0.9)), dir: S_DIR }); // ⑤ 中间：云平台 → 主机的橙色飞线（云和主机一起框进来）
  VIEW.b2row = () => ({ box: union(row.view().box, rooms.box(), ptBox(CLOUD6, 0.6)), dir: [0.2, 0.24, 1] });
  VIEW.b2rooms6 = () => ({ box: union(rooms.box(), ptBox(CLOUD6, 0.6)), dir: [0.15, 0.2, 1] }); // 改房间数：只框客房一排（照第 4 条的 rooms6），牌子不挤
  VIEW.b2chl6 = row.view; // 改主机台数：只框主机一排（照第 5 条的 a5chl6；全景里 3 台主机的牌子就挤在一起）

  const W01P_KEYS = ['rail1', 'w1', 'w1w', 'ant1', 'rail2', 'w2', 'w2w', 'ant2'];
  const plan = {
    v2: true,
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: '主机',
    cloudAt: CLOUD2,
    roles: { W01P: '接主机控制板 485 口，读运行数据、按房间温度远程改出水温度；自带 4G 上云', '30W开关电源': '导轨电源，220V 转 24V，给 W01P 供电；每台主机一个，装在主机控制柜里 W01P 旁边的空位', '4G温湿度': '装在典型房间，测实际温湿度，4G 直接上云（插 220V 插座，适配器转 24V）' },
    stages: {
      1: { say: '客房其实已经够凉，主机出水还是常年 7 ℃：机房看不到房间温度，只能按最热天供冷。', keys: ['out7', 'b2kw', 'rfeel', 'nosee'], doors: [], cam: 'b2sec', quiet: true,
        tour: [{ label: '客房和机房', cam: 'b2sec', hold: 3.2 }, { label: '主机', cam: 'b2chl1' }] },
      2: { say: '主机控制板自带 485 口，W01P 直接接；客房床头有 220V 插座，4G 温湿度插上适配器（转 24V）就能用，不用布线。', keys: ['has485', 'rsock'], doors: ['c1'], cam: 'in1', quiet: true,
        tour: [{ label: '主机 · 485 口', cam: 'in1', hold: 3.4 }, { label: '客房 · 床头插座', cam: 'b2sock3', hold: 3.2 }, { label: '两间客房', cam: 'b2sock' }] },
      3: { say: '每台主机一套 W01P + 30W开关电源（装在主机控制柜里），每个典型房间一个 4G 温湿度。', keys: [...W01P_KEYS, 'rule', 'b2rec', 'r1', 'r1p', 'r2', 'r2p', 'rrule', 'rrec'], doors: ['c1', 'c2'], cam: 'b2rec1', quiet: true,
        tour: [{ label: '主机控制柜 · W01P', cam: 'b2rec1', hold: 3.6 }, { label: '客房 · 4G 温湿度', cam: 'b2rec3' }] },
      4: { say: '跟着中上方「下一步」一步步装：先装主机，再装客房，最后上云。', cloudScale: 3.2 },
      5: { say: '客房实测温度 → 云平台 → W01P 调高出水温度 → 主机少出力。', keys: ['b2kw', 'cloud'], doors: [], cam: 'b2fxup', fx: true, quiet: true, hideUplink: true, cloudScale: 2.0,
        tour: [{ label: '客房 → 云平台', cam: 'b2fxup', hold: 2.6 }, { label: '云平台 → 主机', cam: 'b2fxdn', hold: 1.9 }, { label: '出水 7 → 9 ℃', cam: 'b2fxchl' }] },
      6: { say: '改主机台数、典型房间数，机房里的主机、楼上的客房跟着加减，清单跟着变。', keys: ['cloud'], doors: ['c1', 'c2'], cam: 'b2row', row: true, roomRow: true, quiet: true, hideUplink: true, cloudAt: CLOUD6, cloudScale: 2.4 },
    },
    steps: [
      { text: '打开 1# 主机控制柜，主控板右边装一段导轨卡上 W01P；旁边的空位装一个 30W开关电源（每台主机一套）', show: ['rail1', 'w1'], cam: 'in1', doors: ['c1'] },
      { text: '接 485 通讯线（绿）：W01P 底下的 RTU 口 → 沿右边往上、走顶上线槽 → 从左边竖线槽下来 → 主控板 485 口', show: ['w1w'], cam: 'in1w', doors: ['c1'], hand: true },
      { text: '柜顶装 4G 吸盘天线，天线线接到 W01P；30W开关电源给 W01P 接上 24V，指示灯亮', show: ['ant1'], cam: 'top1', doors: ['c1'] },
      { text: '2# 主机同样装一套：导轨、W01P + 30W开关电源、485 线、4G 天线', show: ['rail2', 'w2', 'w2w', 'ant2'], cam: 'in2', doors: ['c1', 'c2'] },
      { text: '3F 客房：后墙离地 1.5 m、插座正上方装一台 4G 温湿度（每个典型房间一个）', show: ['r1'], cam: 'b2rm3', doors: ['c1', 'c2'] },
      { text: '插 220V 插座（适配器转 24V），线顺墙接到温湿度出线口，通电', show: ['r1p'], cam: 'b2rm3', doors: ['c1', 'c2'] },
      { text: '4F 客房同样装一台，插 220V 插座（适配器转 24V）', show: ['r2', 'r2p'], cam: 'b2rm4', doors: ['c1', 'c2'] },
      { text: '通电上云：两台 W01P、两台 4G 温湿度都经 4G 连到飞奕云平台', show: ['cloud'], cam: 'b2up', doors: ['c1', 'c2'] },
    ],
    fx: { text: '客房实测 24.5 ℃，已经够凉 → 云平台 → W01P 经 485 把 1# 主机出水温度从 7 ℃ 调到 9 ℃；房间热了再调回来', room: '24.5 ℃ · 58%', kw: ['168 kW', '151 kW ↓ 约 10%'], dur: 4.8, screen: { out: '9.0 ℃', load: '54 %', hi: true } },
    calc: [
      { key: 'chillers', label: '主机台数', def: 2, min: 1, max: 8, cam: 'b2chl6' },
      { key: 'rooms', label: '典型房间数', def: 2, min: 1, max: 20, cam: 'b2rooms6' },
    ],
    bom: (v) => [['W01P', v.chillers, '每台主机一个'], ['30W开关电源', v.chillers, '每台主机一个（给 W01P 供电）'], ['4G温湿度', v.rooms, '每个典型房间装一个']],
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  let T = 0, rowOn = false, lastFx = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M;
    const fx = on && LIB.fx;
    if (fx && LIB.fxT < lastFx - 0.5) window.__lib?.tourGo?.(0); // 点了「再放一遍」：镜头也回到客房
    lastFx = fx ? LIB.fxT : 0;
    down(dt, fx && LIB.fxT > 3.2 && LIB.fxT < 4.5 ? 1 : 0, X.camera);
    roomUp.forEach((l) => l(dt, fx && LIB.fxT > 0.15 && LIB.fxT < 3.4 ? 1 : 0, X.camera)); // 客房实测上云：0.15～3.4 秒，之后淡出，把画面让给云平台 → 主机
    // 485 通讯光点：接好 485 线以后来回跑（2# 接好后两台一起）；⑤ 4.0～4.8 秒 W01P → 主控板
    if (on && LIB.handOn) {
      const k = (T % 1.6) / 0.8, u = k <= 1 ? k : 2 - k;
      W01[0].hand(u);
      if (LIB.installed.has('w2w')) W01[1].hand(u);
    }
    if (fx && LIB.fxT > 4.0 && LIB.fxT < 4.8) W01[0].hand(1 - (LIB.fxT - 4.0) / 0.8);
    // 主机一排：第 1 条也有一排（lib-row.js 每个实例每帧都会按自己在不在把原来两台主机设成显示 / 不显示），所以只在本条里调；
    // 刚离开本条那一帧用一个大 dt 再调一次，把这一排、飞线一下收干净、原来的主机显示回来
    if (on) row.tick(dt, mode), (rowOn = true);
    else if (rowOn) row.tick(10, mode), (rowOn = false);
    rooms.tick(dt, mode);
  }
  // 保留范围：两台主机 + 3F、4F 客房（床、温湿度、插座、风盘）；客房里原有的 F18G 和插卡取电开关（x -6.75～-6.0 一带）和这条无关，虚化
  // z 从 -3.25 起：把客房后墙（z -3.2～-3.0）也留着，不然温湿度、插座像悬在半空（11-09 走查）
  const rooms2 = [2, 3].flatMap((fi) => [box(-12.6, FLOORS[fi], -3.25, -6.75, FLOORS[fi] + 3.0, 0.8), box(-6.0, FLOORS[fi], -3.25, -4.6, FLOORS[fi] + 3.0, 0.8)]);
  return { plan, tick, region: ['chillers', ...rooms2] };
}
