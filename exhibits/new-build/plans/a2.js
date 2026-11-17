// 方案库 · 水冷机组 · 小投资 · 序号 2「主机 + 室内温度计」（原文 10%*50%：W01P 每台主机一个；4G温湿度 每个典型房间装一个）。A 楼，方案号 5。
// 2026-11-09 01-1 窗口照 plans/a1.js 改成「画面为主」（v2）。只装原文这两样：W01P（主机自己的控制柜里，和第 1 条一样）+ 4G 温湿度（3F、4F 两间典型客房）。
// 故事：① 客房其实已经够凉，主机出水还是常年 7 ℃（机房看不到房间温度）→ ② 主控板有 485 口、客房床头右边墙上有插座（两种温度计挂上比一比）→ ③ 两样产品各就各位 →
//   ④ 先装主机（照第 1 条）、再装客房、最后上云 → ⑤ 客房实测 → 蓝线上云 → 橙线下发 W01P → 485 进主控板 → 出水 7 → 9 ℃、主机功率约降 15% →
//   ⑥ 主机台数、典型房间数都能改，机房里的主机（lib-row.js）、楼上的客房（plans/a2-rooms.js）跟着加减。
// 镜头：主机在 B1、客房在 3F / 4F，一屏装不下又看得清，所以 ①②③⑤ 用「巡看」（stages[n].tour）：先看一处，镜头自己走到另一处，右侧的圆点也能点；④ 每一步凑近正在装的东西；⑥ 一屏。
// 镜头名都带 b2 前缀：VIEW 是各条方案共用的一张表，重名会改掉别的条的镜头（第 1 条也有 row）。
// 共用件见 lib-a.js；本条新做的客房件在 plans/a2-rooms.js（第 4 条也能用，方案号 [5, 7]）。
// 数字（客房 24.5 ℃ · 58%、出水 7 → 9 ℃、功率 168 → 143 kW、负荷 60 → 51 %）都是教学示意，不是实测；功率、负荷按表里「主机节能 15%」算（plan-fx-table.js，11-16 新表；11-09 旧表 10% 时是 151 kW、54 %）。
// ③ 讲解是表里「节能原理」按原话缩写的短句（11-17 用户定两行以内，见 plan-fx-table.js；2026-11-16 用户：③ 先出单项节能率，再演示原理；结果小牌、换算横条在 plan-library.js，进 ③ 就全显示）。
// 两种装法（2026-11-15 用户：「主机+室内温度计……也要参考单控主机+天气预报，把预设安装的两种方式给加上，需要加上的这一个是飞奕的小柜子」；
//   照第 1 条 a1.js 的 ways，plan-library.js 切换，当前装法在 LIB.way）：
//   方式一 old「原有柜子里加装」：W01P + 30W开关电源装进每台主机自己的控制柜（stages 就是它的）。2026-11-16 用户：原有柜子里的飞奕产品都装在柜子下部，
//     改到柜子下部 I/O 板右边加的一段导轨上（lib-a.js 的 W01 段，和第 1 条一样），镜头用 in1lo / ant1v / in2lo。
//   方式二 new「新加飞奕箱」：每台主机控制柜旁边各挂一个飞奕标准箱，箱里 30W开关电源 × 1 + W01P × 1，220V、485 各从旁边那台主机控制柜引，箱顶 4G 天线；
//     原有主机控制柜里不装我们的东西，只走线。三维件就是第 1 条的 a1-box.js（mountBoxes），步骤键、柜门名、镜头名换成 b2fy 前缀，⑤ 的时间照本条的时间线。
//   客房的温度计两种装法一样（2026-11-17 10:5x 起：床头右边墙上两种并排、上面一张对比卡，选一种保留；a2-rooms.js）。方式二在 ways[1].stages 里按块覆盖。
//   南向通讯 4G；用户交互：飞奕云平台 + 小程序（一起交付，⑤ 配套清单最后两行，11-13 用户定，四条小投资统一）。
import { mountRow } from '../lib-row.js';
import { loc, loc1, B1 } from './loc-tag.js'; // 牌子先写在哪（11-17 用户：标签描述增加位置指引）
import { roomExtras, mountRooms, sensorPick, useSensor, sensorOf, SENSOR, sensorBox, roomSteps } from './a2-rooms.js';
import { mountBoxes } from './a1-box.js';
import { mountFx2, FX2_T } from './a2-fx.js';
import { FX_TABLE } from '../plan-fx-table.js';

// ⑥ 清单：每台主机一个 W01P + 一个 30W开关电源（11-12 用户定，原来每台主机控制柜 1 个 50W 开关电源不要了；方式二再加每台主机一个标准箱）；客房 4G 温湿度插适配器，不配电源

export const META = { mode: 5, name: '水冷机组 · 主机 + 室内温度计', products: ['W01P', '30W开关电源', '4G温湿度'] };

export default function planA2(ctx) {
  const { X, THREE, LIB, item, world, c1, c2, W01, ROOMS, CHLS, CHL_Z, FLOORS, V, box, cabBox, ptBox, union, chlBox, link, ORANGE, VIEW, KW_AT } = ctx;
  const M = META.mode;
  const isOld = () => LIB.way !== 'new', isNew = () => LIB.way === 'new'; // 方式一「原有柜子里加装」/ 方式二「新加飞奕箱」
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  // 云平台放在 A 楼外面（2026-11-13 用户：「云放在建筑外面，别让客户误以为是加装的」；A 楼 x −20～−2，原来 x −3.6 在东墙里面、3F 楼板边上，像装在楼里的设备）
  const CLOUD2 = [1.2, 10.6, 0.8]; // ④ 上云、⑤：A 楼东墙外 3 m、客房那么高的半空（前后一致）
  const CLOUD6 = [1.2, 7.6, 1.2]; // ⑥：同样在东墙外，高度在机房那排主机和楼上那排客房中间
  const NOSEE = [CHLS[0].gx, 3.7, CHL_Z]; // 「机房看不到房间多冷」牌：1# 主机正上方

  // ---------- 本条自己的三维 ----------
  const rx = roomExtras(ctx, [M, 7], { same: true }); // 原有 220V 插座、适配器（转 24V）的线接头、两种温度计并排 + 对比卡、②④ 的牌（rsock / rrec / rrule）
  ROOMS.forEach((r) => r.g.userData.tag?.position.set(0, 0.3, 0.05)); // 读数牌抬高一点，不盖住温湿度的屏幕（lib-a.js 原来在 0.22）
  // ③ W01P 说明牌：放在打开的柜门外侧（门板是一块空的灰板），不盖柜顶天线和柜里的 W01P（lib-a.js 自带那块 rec 牌压在柜顶，本条用这块代替）
  const REC_AT = [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3];
  item('b2rec', [M, 7], X.tag(c1.g, loc(`${B1} · 1# 主机控制柜下部`, '<b>W01P 水机控制器</b>：接主控板 485 口读主机数据、远程改出水温度，4G 上云'), REC_AT, 'tag tag-main tag-lib tag-note tag-rec'));
  // ① 原本状态：客房其实已经够凉；机房看不到房间温度
  for (const fi of [2, 3]) item('rfeel', [M], X.tag(world, `${fi + 1}F 客房其实已经 <b>24.5 ℃</b> · 够凉了`, [-10.4, FLOORS[fi] + 1.75, -1.4], 'tag tag-main tag-lib'));
  item('nosee', [M], X.tag(world, loc1(`${B1} · 1# 主机`, '<b>？</b> 看不到客房多冷，只能一直按最热天供冷'), NOSEE, 'tag tag-main tag-lib tag-warn'));
  // ③ 节能效益的分步演示（2026-11-16 用户同意的 5 步，照第 1 条）：步骤表、镜头、实测牌、云旁的牌、指令牌、飞线、读数滚动都在 a2-fx.js（mountFx2 在镜头那段后面调）
  // 1# 主机功率牌：本条自己登记一块（和 lib-a.js 的 kw 同位置、同读数；③ 的读数跟着 a2-fx.js 的分步演示滚动），按巡看的站收起（2026-11-12 首页嵌着框窄：
  //   ① 第 1 站客房和机房一屏，功率牌和「主机出水 7 ℃」叠成一团）。这一站不出，① 第 2 站「主机」近景照常出
  // ① 远景（第 1 站）收起；巡看换到「主机」站、镜头还在远处往里飞的那一段也收起（远景里它和「主机出水 7 ℃」两块牌叠在一起，11-17 回归走查）。远景第 1 站镜头离它约 70 m，「主机」站约 19 m，取 30 m
  const KW_V = new THREE.Vector3(...KW_AT);
  const kwOn = () => LIB.installed.has('b2kw') && !(LIB.stage === 1 && (LIB.tourI === 0 || X.camera.position.distanceTo(KW_V) > 30));
  item(() => kwOn() && LIB.stage === 1, [M], X.tag(world, loc1(`${B1} · 1# 主机`, '功率 <b data-screen="libKw"></b>'), KW_AT, 'tag tag-main tag-lib')); // ① 写位置（11-17）
  const kwTag = item(() => kwOn() && LIB.stage !== 1, [M], X.tag(world, '1# 主机功率 <b data-screen="libKw"></b>', KW_AT, 'tag tag-main tag-lib')); // ③ 那块归 01-1，字照旧；③ 演示第 2～4 步由 a2-fx.js 收起，换成挂在柜子旁边的效果牌
  // ⑥ 配套数量：主机一排（lib-row.js）+ 客房一排（a2-rooms.js），房间数是 ⑥ 里填的数（LIB.qty.rooms）
  const row = mountRow(ctx, { modes: [M], inCab: isOld }); // 方式二：复制的主机柜里不放 W01P（W01P 在飞奕箱里）
  // 方式二的飞奕箱（第 1 条的 a1-box.js）：前缀 b2fy；③ 橙色下发、485 光点的时间照 a2-fx.js 的分步演示（FX2_T）；
  //   ⑥「飞奕箱 × n」牌挂在 1# 主机脚下（rowTag: 'under'。本条 ⑥ 先看全景，主机很小，放第 1 条那个位置会把 1# 主机盖住）
  const FY = 'b2fy';
  const boxes = mountBoxes(ctx, { M, isNew, pre: FY, fxDown: FX2_T.down, fxHand: FX2_T.hand, fxDownSpeed: FX2_T.downSpeed, rowTag: 'under' });
  const { FB1, FB2 } = boxes;
  // tagY：⑥ 全景（b2row，主机一排和客房一排一屏）里同一层相邻两间的牌子挤在一起（房间 1 和房间 3），中间那一列（第 3、4 间）的牌子放低错开
  const rooms = mountRooms(ctx, { modes: [M], count: () => LIB.qty?.rooms ?? 2, tagY: (k) => (Math.floor(k / 2) === 1 ? 0.6 : 2.2), floorTag: true });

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
  VIEW.b2up = () => ({ box: union(chlBox(0), chlBox(1), roomsBox(), sensorBox(THREE, LIB, FLOORS), ptBox(CLOUD2, 0.9)), dir: S_DIR }); // ④ 上云：两台主机、两间客房、云平台
  VIEW.b2fxup = () => ({ box: union(roomsBox(), sensorBox(THREE, LIB, FLOORS), ptBox(CLOUD2, 0.9)), dir: S_DIR }); // ③ 第 3 步前半：客房 → 云平台
  // 方式二 ⑥：「飞奕箱 × n」牌挂在 1# 主机脚下，也就是主机一排取景框的最下沿之外；镜头按框取景时牌子正好落到讲解条后面、被自动收起
  //   （11-15 首页嵌着、主机 4 台时查到）。所以方式二这一排的框往下多留一截（按框的大小算，远近都够放一行牌子）；方式一照旧用 row.view()
  const rowViewB = () => {
    const v = row.view();
    if (!isNew()) return v;
    const b = v.box.clone();
    b.expandByPoint(new V3(b.max.x, b.min.y - b.getSize(new V3()).length() * 0.07, b.max.z));
    return { ...v, box: b };
  };
  VIEW.b2row = () => ({ box: union(rowViewB().box, rooms.box(), ptBox(CLOUD6, 0.6)), dir: [0.2, 0.24, 1] });
  VIEW.b2rooms6 = () => ({ box: union(rooms.box(), ptBox(CLOUD6, 0.6)), dir: [0.15, 0.2, 1] }); // 改房间数：只框客房一排（照第 4 条的 rooms6），牌子不挤
  VIEW.b2chl6 = rowViewB; // 改主机台数：只框主机一排（照第 5 条的 a5chl6；全景里 3 台主机的牌子就挤在一起）
  // 方式二：把飞奕箱（连箱顶天线）也框进来
  // ④ 第 1 步「全局总览：要装 4 处」：两台主机 + 两个控制柜 + 两间客房 + 温度计一屏（方式二换成两个飞奕箱），从南边看剖面
  VIEW.b2inst0 = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.3), cabBox(c2, 0.3), ...(isNew() && FB1 && FB2 ? [cabBox(FB1, 0.35), cabBox(FB2, 0.35)] : []), roomsBox(), sensorBox(THREE, LIB, FLOORS)), dir: S_DIR, pad: 1.06 });
  VIEW.b2upb = () => ({ box: union(chlBox(0), chlBox(1), cabBox(FB1, 0.55), cabBox(FB2, 0.55), roomsBox(), sensorBox(THREE, LIB, FLOORS), ptBox(CLOUD2, 0.9)), dir: S_DIR }); // ④ 上云：两台主机、两个飞奕箱、两间客房、云平台
  // ③ 节能效益的分步演示（a2-fx.js）：要用上面的 roomsBox、plinth0、S_DIR，所以放在镜头这段后面
  const fx2 = mountFx2(ctx, { M, isOld, isNew, FB1, path485: boxes.path485, roomsBox, plinth0, S_DIR, CLOUD2, batTags: rx.map((r) => r.batTag), kwTag });

  // ④ 第 1 步全局总览：要装的 4 处各挂一块编号牌（先写在哪、再写装什么）。
  //   第 2 条一台主机一套：1#、2# 主机控制柜下部各一套 W01P（方式二是两只并排的飞奕箱），3F、4F 客房床头右边墙各一台温度计。
  //   小白看完这一步就知道「总共 4 处、分别在楼上楼下哪儿」，后面每一步开头再写「第几处」
  const ovOn = () => LIB.stage === 4 && LIB.anim?.has('ov');
  {
    const y3 = FLOORS[3];
    // 1# / 2# 两块柜的牌合成一块（2026-11-17 自查：全局一屏里两台主机挨着，两块牌怎么摆都要压到「离心式冷水机组」的主机名），
    //   挂在两台控制柜外侧的空白处、比柜顶高一点；客房的牌挂到床脚这一头、两层之间（原来挂在温度计上方，把 3F / 4F 楼层牌压住了）
    {
      const wp = new THREE.Vector3();
      c2.g.getWorldPosition(wp);
      item(ovOn, [M], X.tag(world, loc(`${B1} · 1#、2# 主机控制柜里面`, '<b>①</b> <b>②</b> 各一套 W01P + 30W开关电源'), [wp.x - 3.2, wp.y + 1.5, wp.z], 'tag tag-main tag-lib tag-note'));
    }
    // 客房的牌挂到床脚这一头、两层之间（原来挂在温度计上方，把 3F / 4F 楼层牌压住了）
    item(ovOn, [M], X.tag(world, loc('3F 客房 · 床头右边墙上', '<b>③</b> 4G 温湿度'), [-10.2, FLOORS[2] + 1.15, -2.95], 'tag tag-main tag-lib tag-note'));
    item(ovOn, [M], X.tag(world, loc('4F 客房 · 床头右边墙上', '<b>④</b> 4G 温湿度'), [-10.2, y3 + 1.15, -2.95], 'tag tag-main tag-lib tag-note'));
  }
  const OV_STEP = { text: '这一条要装 4 处：B1 机房两台主机各加一套 W01P，3F、4F 客房各装一台 4G 温度计；一步步看', show: ['ov'], cam: 'b2inst0', doors: [], phase: '先看全楼：要装 4 处' };
  const W01P_KEYS = ['rail1', 'w1', 'w1w', 'ant1', 'rail2', 'w2', 'w2w', 'ant2'];
  const FY_KEYS = [1, 2].flatMap((n) => ['b', 'i', 'p', 'w', 'v', 'a'].map((k) => `${FY}${k}${n}`)); // 方式二两个飞奕箱的全套：箱子、箱里产品、220V + 24V、485 柜里那段、485 箱里那段、天线
  // 方式一的安装步骤（原来顶层的 steps，内容没动）
  const OLD_STEPS = [
    OV_STEP,
    { text: '第 1 处｜打开 1# 主机控制柜，下部空位卡导轨、挂上 W01P 和 30W开关电源，再接线：原有端子排 220V → 电源 → 24V → W01P', show: ['rail1', 'w1'], cam: 'in1lo', at: 'B1 机房', doors: ['c1'], phase: '卡装 W01P + 30W开关电源，接电' },
    { text: '第 1 处｜接 485 线（绿）：W01P 底下 485 端子沿线槽接到主控板 485 口，读主机运行数据、改出水温度', show: ['w1w'], cam: 'in1w', at: 'B1 机房', doors: ['c1'], hand: true, phase: '接 485 线' },
    { text: '第 1 处｜柜顶装 4G 吸盘天线，天线线沿柜壁引到 W01P；通电后 W01P 指示灯亮', show: ['ant1'], cam: 'ant1v', at: 'B1 机房', doors: ['c1'], phase: '装 4G 天线，通电' },
    { text: '第 2 处｜2# 主机同样在控制柜下部装一套：导轨、W01P + 30W开关电源、485 线、4G 天线', show: ['rail2', 'w2', 'w2w', 'ant2'], cam: 'in2lo', at: 'B1 机房', doors: ['c1', 'c2'], phase: '2# 主机同样一套' },
    // 客房两步（a2-rooms.js 的 roomSteps，第 4 条同一份）：先在 3F 对比卡前选一种、点「确认」；再装 3F 那台（4F 那台一起装上，不另讲，11-17 下午用户：「4F 客房的安装 重复了 不要了」）
    ...roomSteps(['c1', 'c2'], '第 3、4 处｜'),
    { text: '4 处都装好：两台 W01P、两台 4G 温湿度都经 4G 连到飞奕云平台，房间里凉不凉机房看得到', show: ['cloud'], cam: 'b2up', at: '楼外 · 飞奕云平台', pt: CLOUD2, doors: ['c1', 'c2'], phase: '通电上云' },
  ];
  // 方式二的安装步骤：前 7 步照第 1 条方式二（a1.js，键和镜头换成 b2fy 前缀），再接客房两步（先选、装 3F，柜门都关着），最后上云
  const NEW_STEPS = [
    OV_STEP,
    { text: '第 1 处｜1# 主机控制柜旁边挂一个飞奕箱，和原有柜子排成一排；一台主机一个，原有柜子里不装我们的东西', show: [`${FY}b1`], cam: `${FY}box`, at: 'B1 机房', doors: [], phase: '挂飞奕箱' },
    { text: '第 1 处｜打开飞奕箱，导轨上卡 30W开关电源 × 1 + W01P × 1（这台主机专用）', show: [`${FY}i1`], cam: `${FY}in`, at: 'B1 机房', doors: [`${FY}1`], phase: '箱里卡装 30W开关电源 + W01P' },
    { text: '第 1 处｜接电：220V 从旁边 1# 主机控制柜引进箱底，经 30W开关电源转成 24V 给 W01P 供电', show: [`${FY}p1`], cam: `${FY}in`, at: 'B1 机房', doors: [`${FY}1`], phase: '接电 220V → 24V' },
    // 485 分两步看：主机控制柜的门合页在南边，开着正好挡在飞奕箱前面，柜里、箱里没法一个镜头看全
    { text: '第 1 处｜拉 485 线（绿）：从 1# 主机控制柜主控板的 485 口沿线槽走，穿过侧板进旁边的飞奕箱', show: [`${FY}w1`], cam: `${FY}485a`, at: 'B1 机房', doors: ['c1'], hand: true, phase: '拉 485 线' },
    { text: '第 1 处｜箱里绿线接 W01P 底下的 485 端子：W01P 从这里读主机运行数据、改出水温度', show: [`${FY}v1`], cam: `${FY}in`, at: 'B1 机房', doors: [`${FY}1`], phase: '箱里接 485 端子' },
    { text: '第 1 处｜W01P 的天线线从箱顶穿出去，接 4G 吸盘天线；通电后指示灯亮', show: [`${FY}a1`], cam: `${FY}ant`, at: 'B1 机房', doors: [`${FY}1`], phase: '装 4G 天线，通电' },
    { text: '第 2 处｜2# 主机同样一套：控制柜旁边挂飞奕箱，30W开关电源 + W01P、220V、485 线、4G 天线', show: FY_KEYS.slice(6), cam: `${FY}2`, at: 'B1 机房', doors: [`${FY}2`], phase: '2# 主机同样一套' },
    ...roomSteps([], '第 3、4 处｜'), // 先选温度计、装 3F 那台（4F 一起装上）
    { text: '4 处都装好：两个飞奕箱里的 W01P、两台 4G 温湿度都经 4G 连到飞奕云平台，房间里凉不凉机房看得到', show: ['cloud'], cam: 'b2upb', at: '楼外 · 飞奕云平台', pt: CLOUD2, doors: [], phase: '通电上云' },
  ];
  const plan = {
    v2: true,
    wide: 'b2fxwide', // 全局镜头（④ 换地方先看全局、③ 演示的全局段都用这一个；plan-library.js 的 installWide / wideOf，11-17） 两台主机、1# 主机控制柜（方式二连 1# 飞奕箱）、两间客房和温度计、楼外的云一屏，镜头定义在 a2-fx.js（01-1 的 ③ 原来就用它）
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: '主机',
    cloudAt: CLOUD2,
    roles: {
      W01P: '接主机控制板 485 口，读运行数据、按房间温度远程改出水温度；自带 4G 上云。每台主机一个：方式一装在主机自己控制柜的下部，方式二装在这台主机旁边新加的飞奕箱里',
      '30W开关电源': '导轨电源，220V 转 24V，只给同一台主机的 W01P 供电。每台主机一个：方式一装在主机控制柜下部、W01P 旁边，方式二装在这台主机的飞奕箱里',
      '4G温湿度': SENSOR.wired.role,
      '4G低功耗温湿度': SENSOR.battery.role,
    },
    // 室内温度计二选一（2026-11-16 用户，默认 4G低功耗电池款；plan-library.js 的 pick、a2-rooms.js 的 useSensor）：两种装法都能选，选了电池款客房那几步、讲解跟着换
    pick: sensorPick((P, key) => useSensor(P, key, LIB.way), LIB), // ②④ 两种都挂在墙上比（对比卡），讲解不分款；从 ④ 安装起按选的那款
    // stages 是方式一的（原来那套）；方式二在 ways[1].stages 里按块覆盖
    stages: {
      1: { say: '客房其实已经够凉，主机出水还是常年 7 ℃：机房看不到房间温度，只能按最热天供冷。', keys: ['out7', 'b2kw', 'rfeel', 'nosee'], doors: [], cam: 'b2sec', quiet: true,
        tour: [{ label: '客房和机房', cam: 'b2sec', hold: 3.2 }, { label: '主机', cam: 'b2chl1' }] },
      2: { say: '主控板自带 485 口，W01P 装柜子下部空位直接接；客房床头右边墙上两种温度计挂着比一比，看对比卡选一种。', keys: ['has485', 'w1spot', 'rsock'], doors: ['c1'], cam: 'in1', quiet: true,
        // 「主机控制柜下部 · W01P 的空位」（2026-11-16 自查轮）：方式一要装的地方；方式二切回方式一时，跳转规则（plan-library.js 的 retour）飞到这一站
        tour: [{ label: '主机 · 485 口', cam: 'in1', hold: 3.4 }, { label: '主机控制柜下部 · W01P 的空位', cam: 'in1lo', hold: 3.2 }, { label: '客房 · 两种温度计选一种', cam: 'b2sock3', hold: 3.2 }, { label: '两间客房', cam: 'b2sock' }] },
      3: { say: '每台主机一套 W01P + 30W开关电源（装在主机控制柜下部），每个典型房间一个 4G 温湿度。', keys: [...W01P_KEYS, 'rule', 'b2rec', 'r1', 'r1p', 'r2', 'r2p', 'rrule', 'rrec'], doors: ['c1', 'c2'], cam: 'b2rec1', quiet: true,
        tour: [{ label: '主机控制柜 · W01P', cam: 'b2rec1', hold: 3.6 }, { label: '客房 · 温度计（两种选一）', cam: 'b2rec3' }] },
      4: { say: '跟着中上方「下一步」一步步装：先装主机，再装客房，最后上云。', cloudScale: 3.2 },
      // ③ 进来、放完是全显示（1# 主机 + 控制柜 + 功率牌，b2fxall）；点「▶ 演示原理」按 fx.steps 分 5 步放（a2-fx.js）
      5: { say: FX_TABLE[2].why[0], keys: ['b2kw', 'cloud'], doors: [], cam: 'b2fxall', fx: true, quiet: true, hideUplink: true, cloudScale: 2.0 },
      6: { say: '改主机台数、典型房间数，机房里的主机、楼上的客房跟着加减，清单跟着变。', keys: ['cloud'], doors: ['c1', 'c2'], cam: 'b2row', row: true, roomRow: true, quiet: true, hideUplink: true, cloudAt: CLOUD6, cloudScale: 2.4 },
    },
    ways: [
      { key: 'old', name: '原有柜子里加装', steps: OLD_STEPS },
      { key: 'new', name: '新加飞奕箱', steps: NEW_STEPS, stages: {
        // 讲解词压成一行：首页嵌着框窄，两行时讲解条变高，三维剩下的地方太小
        // 巡看前两站的顺序不能变：a1-box.js 的 tick 按第 1 / 2 站开关 1# 主机控制柜的门、出预留位牌
        2: { say: '主控板自带 485 口；每台主机控制柜旁挂得下一个飞奕箱；客房床头右边两种温度计比一比，选一种。', keys: ['has485', 'rsock', `${FY}spot`],
          tour: [{ label: '主机 · 485 口', cam: 'in1', hold: 3.4 }, { label: '旁边 · 飞奕箱的位置', cam: `${FY}spot`, hold: 3.2 }, { label: '客房 · 两种温度计选一种', cam: 'b2sock3', hold: 3.2 }, { label: '两间客房', cam: 'b2sock' }] },
        // 巡看前三站的顺序同第 1 条（a1-box.js 按第 1 / 2 / 3 站出配套牌、说明牌，第 3 站开 1# 主机控制柜的门）
        3: { say: '每台主机一个飞奕标准箱（30W开关电源 + W01P），每个典型房间一个 4G 温湿度。', keys: [...FY_KEYS, 'r1', 'r1p', 'r2', 'r2p', 'rrule', 'rrec'], doors: [`${FY}1`, `${FY}2`], cam: `${FY}all`,
          tour: [{ label: '两台主机 · 各一个飞奕箱', cam: `${FY}all`, hold: 3.6 }, { label: '1# 主机的飞奕箱', cam: `${FY}rec`, hold: 3.6 }, { label: '原有主机控制柜 · 只走线', cam: `${FY}c1`, hold: 3.2 }, { label: '客房 · 温度计（两种选一）', cam: 'b2rec3' }] },
        5: { cam: 'b2fxallb' }, // ③ 讲解两种装法一样（表里的节能原理），只换全显示的镜头（把飞奕箱框进来）；分步演示的步骤表在 fx（a2-fx.js 的 fxNew）
        // ⑥ 嵌在首页时讲解词前面还会加一句「在右边「交付清单」里」（scene-shell.css 的 lib-sync），连它一起一行放得下
        6: { say: '改主机台数、典型房间数，主机和飞奕箱、楼上的客房跟着加减，清单跟着变。', doors: [] },
      }, fx: fx2.fxNew },
    ],
    fx: fx2.fx, // ③ 分步演示的步骤表、读数（a2-fx.js；客房 24.5 ℃ · 58%、出水 7 → 9 ℃、功率 168 → 143 kW、负荷 60 → 51 %，都按表里主机节能 15%）
    calc: [
      { key: 'chillers', label: '主机台数', def: 2, min: 1, max: 8, cam: 'b2chl6' },
      { key: 'rooms', label: '典型房间数', def: 2, min: 1, max: 20, cam: 'b2rooms6' },
    ],
    // 11-15：方式二每台主机一个标准箱（30W开关电源 + W01P）；两种装法最后都加飞奕云平台、小程序（一起交付，不是产品库型号，照第 1 条）
    bom: (v, way, pick) => [
      ...(way === 'new'
        ? [['飞奕标准箱（外箱）', v.chillers, '每台主机一个（箱里装 30W开关电源 + W01P）'], ['30W开关电源', v.chillers, '每台主机一个'], ['W01P', v.chillers, '每台主机一个']]
        : [['W01P', v.chillers, '每台主机一个'], ['30W开关电源', v.chillers, '每台主机一个（给 W01P 供电）']]),
      [sensorOf(pick).id, v.rooms, '每个典型房间装一个'], // 选的哪种温度计就是哪种（默认 4G低功耗温湿度）
      ['飞奕云平台', 1, '飞奕管理平台，一起交付'],
      ['小程序', 1, '飞奕小程序，一起交付'],
    ],
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  let T = 0, rowOn = false;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M;
    const fx = on && LIB.fx;
    fx2.tick(dt, mode); // ③ 分步演示（a2-fx.js）
    // 485 通讯光点（方式一，主机控制柜里那根）：接好 485 线以后来回跑（2# 接好后两台一起；③ 的光点在 a2-fx.js）
    if (on && isOld() && LIB.handOn) {
      const k = (T % 1.6) / 0.8, u = k <= 1 ? k : 2 - k;
      W01[0].hand(u);
      if (LIB.installed.has('w2w')) W01[1].hand(u);
    }
    boxes.tick(dt, mode, { fx, fxT: LIB.fxT }); // 方式二：飞奕箱、箱里的指示灯、485 光点、橙色下发线（不是方式二 / 不是本条时它自己收掉）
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
