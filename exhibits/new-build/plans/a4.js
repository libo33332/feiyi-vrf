// 方案库 · 水冷机组 · 小投资 · 序号 4「主机 + 已有变频器 + 室内温度计」（原文 10%*80%：W01L 每台主机一个；4G温湿度 每个典型房间装一个；FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套）。A 楼 B1，方案号 7。原文第 25-34 行。
// 画面为主（v2），写法照 plans/a1.js。这一条 = 第 1 条（W01L 进主机控制柜）+ 第 2 条（客房 4G 温湿度）+ 第 3 条（水泵控制箱 FQ24 + 总管温度传感器）合起来，只装原文写的：原文这一条没有 FQ31。
// 共用件都在 lib-a.js：W01L（rail1 / w1 / w1w / ant1、rail2 / w2 / w2w / ant2）、客房（r1 / r1p、r2 / r2p）、水泵控制箱 pb 和线 pbw、总管温度传感器 tCS / tEV 和线 tCSw / tEVw、云平台 cloud。
// 水泵控制箱、温度传感器的数据怎么上云，原文没写，待核：画面里水泵这边不画 4G，只画本地的一条线 温度传感器 → FQ24 → 变频器（温度传感器怎么接进 FQ24，也待核）。
// 数字（出水 7 → 9 ℃、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、主机功率 168 → 151 kW）都是教学示意，不是实测。
// ⑥ 主机台数用 lib-row.js，典型房间数用 01-1 的 a2-rooms.js，水泵台数、水系统个数用 01-2 的 a3-pumps.js（不画 FQ31），三维里都跟着加减。
// 并行开发：一个窗口只改自己那条的 plans/aN.js；lib-a.js、plan-library.js、main.js 是共用的，要改先说。
import { mountRow } from '../lib-row.js';
import { mountRooms } from './a2-rooms.js';
import { mountPumpRow } from './a3-pumps.js'; // 01-2 做的水泵一排、水系统一排（第 4 条没有 FQ31：fq31 关掉，温度传感器的线接 FQ24，待核） // 01-1 做的客房件：插座、24V 线接到温湿度出线口、说明牌、⑥ 一排典型房间

export const META = { mode: 7, name: '水冷机组 · 主机 + 已有变频器 + 室内温度计', products: ['W01L', '4G温湿度', 'FQ24', '温度传感器'] };

export default function planA4(ctx) {
  const { X, THREE, LIB, world, item, c1, c2, CLOUDV, SIG, W01, cabBox, ptBox, union, chlBox, link, pulse, ORANGE, VIEW, KW_AT, ROOMS, HDR, AX0, CHWP, DUTY4, pbox, FLOORS, box: rbox } = ctx;
  const M = META.mode;
  const TG = 'tag tag-main tag-lib';
  const path = (pts) => {
    const c = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(new THREE.Vector3(...pts[i - 1]), new THREE.Vector3(...pts[i])));
    return c;
  };

  // ---------- 本条自己的三维：读数牌（前后两个值按时间换）、客房现状牌、指令牌 ----------
  // ⑤ 时间线（秒）：0～1.8 客房读数、蓝线上云；1.8～3.0 橙线 云平台 → 两台 W01L；3.0 起指令牌、3.0～3.8 485 光点 W01L → 主控板；3.9 主机功率降；
  //   4.2 镜头转到机房全景；4.4～5.4 温度传感器 → FQ24；5.4 起指令牌、5.4～6.4 FQ24 → 变频器；6.0 冷冻泵降频；7.0 温差回升；7.6 放完
  const T_KW = 3.9, T_HZ = 6.0, T_DT = 7.0;
  const S5 = () => LIB.stage === 5 && LIB.fx;
  const now = (t) => () => LIB.stage === 1 || (S5() && LIB.fxT < t);
  const after = (t) => () => S5() && LIB.fxT >= t;
  // 水泵读数只在 ⑤ 后半段（镜头转到水泵那段，4.2 秒起）出现，前半段远景里不和主机的指令牌挤在一起
  const pumpNow = (t) => () => (LIB.stage === 1 && (LIB.tourI ?? 0) === 2) || (S5() && LIB.fxT >= 4.2 && LIB.fxT < t); // ① 只在巡看到「水泵」那一站出（前两站镜头框不到泵，牌子会被底部面板切掉）
  // 水泵读数挂在 1# 冷冻泵正上方（11-09 走查：原来在 1.75 m，从水泵镜头看飘在后面的主机上）；温差牌放到冷冻水回水总管东头，和水泵牌左右分开（⑤ 里两块原来叠在一起）
  const PZ = CHWP[0].g.position.z;
  const hzAt = [CHWP[0].gx, 1.15, PZ + 0.35], dtAt = [-3.7, 3.45, HDR?.EV?.exit?.[2] ?? 3.1];
  item('a4rooms', [M], ...ROOMS.map((r, i) => X.tag(world, `${i + 3}F 客房 <b>24.5 ℃</b> · 已经够凉，没人看得到`, r.at, `${TG} tag-warn`)));
  item(now(3.0), [M], X.tag(world, '1# 主机功率 <b>168 kW</b>', KW_AT, TG)); // 3.0～3.9 秒先出指令牌、功率牌让开（远看两块挨着，11-09 走查）
  item(after(T_KW), [M], X.tag(world, '1# 主机功率 <b>151 kW ↓ 约 10%</b>', KW_AT, `${TG} tag-cmd`));
  item(pumpNow(T_HZ), [M], X.tag(world, '冷冻泵 <b>50 Hz（满转）</b>', hzAt, TG));
  item(after(T_HZ), [M], X.tag(world, '冷冻泵 <b>40 Hz ↓</b>', hzAt, `${TG} tag-cmd`));
  item(pumpNow(T_DT), [M], X.tag(world, '冷冻水供 / 回水温差 <b>2.5 ℃</b>', dtAt, TG));
  item(after(T_DT), [M], X.tag(world, '冷冻水供 / 回水温差 <b>4.5 ℃</b>', dtAt, `${TG} tag-cmd`));
  item(() => S5() && LIB.fxT >= 3.0 && LIB.fxT < T_KW, [M], X.tag(c1.g, 'W01L → 主控板：出水设定 <b>7 → 9 ℃</b>', [0, c1.h + 0.7, -c1.d / 2 - 0.9], `${TG} tag-cmd`)); // 柜子西边上方（功率牌在东边），远看也不叠（11-09 走查）
  // ⑤ 第 1 段：两间客房的实测读数（原来 ⑤ 里只有温湿度自带的小牌，远看不显示）
  for (const [i, r] of ROOMS.entries()) item(() => S5() && LIB.fxT > 0.15 && LIB.fxT < 4.2, [M], X.tag(world, `${i + 3}F 客房实测 <b>24.5 ℃</b> · 已经够凉`, [r.at[0], r.at[1] + 0.6, r.at[2]], TG));
  item(after(5.4), [M], X.tag(world, 'FQ24 → 变频器：频率 <b>50 → 40 Hz</b>', [AX0 + 0.5, 3.3, -0.3], `${TG} tag-cmd`));
  // ③ FQ24、温度传感器两段的配套原则牌和说明牌（11-09 走查：别的段都有，这两段没有）；只在巡看到那一段时出现，免得在别的段的画面边上露出来
  const seg3 = (i) => () => LIB.stage === 3 && (LIB.tourI ?? 0) === i;
  item(seg3(3), [M], X.tag(pbox.g, '<b>FQ24 × 2</b> · 每 2 台水泵一个', [0, pbox.h + 0.3, pbox.d / 2 + 0.05], `${TG} tag-rule`));
  item(seg3(3), [M], X.tag(pbox.g, '<b>FQ24 电机控制器</b><br>485 接冷冻泵的变频器<br>按供回水温差调水泵频率', [-pbox.w / 2 - 0.42, pbox.h * 0.55, pbox.d / 2 + 0.12], `${TG} tag-note tag-rec`));
  const csAt = () => HDR?.CS?.g ? HDR.CS.g.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(-5.0, 3.0, 0.55);
  const evAt = () => HDR?.EV?.g ? HDR.EV.g.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(-5.1, 3.0, 3.1);
  { const c = csAt();
    item(seg3(4), [M], X.tag(world, '<b>温度传感器 × 2</b> · 每个水系统一套（进、回各 1 支）', [c.x, c.y + 0.85, c.z], `${TG} tag-rule`));
    item(seg3(4), [M], X.tag(world, '<b>温度传感器</b>（进回水温度 + 变送器）<br>插在冷冻水供、回水总管上<br>测供回水温差', [c.x + 1.3, c.y + 0.45, c.z], `${TG} tag-note tag-rec`)); }

  // 橙色下发线（云平台 → 两台 W01L 的天线）、绿色本地信号光点（温度传感器 → 水泵控制箱、水泵控制箱 → 4# 柜变频器，路线和 lib-a.js 里画的线一致）
  const down = W01.map((w) => link(SIG, CLOUDV, w.ctl.antennaTip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }));
  const PBZ = -0.85; // 水泵控制箱的位置（lib-a.js 里的 PB.z）
  const DOT = '#b8ffcf';
  const sensorWires = [['CS', -0.05], ['EV', 0.05]].filter(([k]) => HDR && HDR[k]).map(([k, dz]) => {
    const [ex, ey, ez] = HDR[k].exit;
    return pulse(SIG, path([[ex, ey, ez], [ex, 3.55, ez], [ex, 3.55, PBZ + dz], [AX0 + 0.06, 3.55, PBZ + dz], [AX0 + 0.06, 1.91, PBZ + dz]]), { color: DOT, r: 0.05 });
  });
  const toVfd = pulse(SIG, path([[AX0 + 0.16, 1.91, PBZ - 0.12], [AX0 + 0.16, 2.36, PBZ - 0.12], [AX0 + 0.16, 2.36, 1.09], [AX0 + 0.16, 2.2, 1.09]]), { color: DOT, r: 0.05 });
  // 客房件用 01-1 的 a2-rooms.js：插座、24V 线接头、rsock / rrule / rrec 三块牌由 plans/a2.js 的 roomExtras(ctx, [5, 7]) 一并给本条登记，这里不再调（调两次会叠两套）
  const rooms = mountRooms(ctx, { modes: [M], count: () => LIB.qty?.rooms ?? 2 }); // ⑥ 一排典型房间，填几间亮几间
  const row = mountRow(ctx, { modes: [M] });
  // 水系统那一排放到水泵前面（z = 6.4），默认在水泵后面会叠在 1# 主机前面、牌子挤在一起
  const prow = mountPumpRow(ctx, { modes: [M], fq31: () => false, sysZ: 6.4, compact: true }); // compact：短牌、高低错开（11-09 走查：⑥ 水泵上方 6 块牌叠成一团）

  // ---------- 镜头 ----------
  VIEW.a4chl = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.35), cabBox(c2, 0.35)), dir: [1, 0.42, 0.62] });
  // ① 水泵：3 台冷冻泵自动取景（原来写死的 pumps 镜头，左边那台被方案库面板挡、右边那台下半截被底部面板挡）
  VIEW.a4pumps = () => ({ box: union(new THREE.Box3(new THREE.Vector3(CHWP[2].gx - 0.9, 0, PZ - 0.9), new THREE.Vector3(CHWP[0].gx + 0.9, 1.5, PZ + 0.9)), ptBox(hzAt, 0.25), ptBox(dtAt, 0.3)), dir: [0.35, 0.45, 1] });
  // ④ 第 8 步、③ FQ24 段：水泵控制箱按 cabBox 取景，上方留出余量（11-09 走查：写死的 pbox 镜头太近，引导框压住 FQ24）
  VIEW.a4pb = () => ({ box: union(cabBox(pbox, 0.55), ptBox(pbox.g.localToWorld(new THREE.Vector3(-pbox.w / 2 - 0.42, pbox.h * 0.55, pbox.d / 2 + 0.12)).toArray(), 0.3)), dir: [1, 0.22, -0.3] });
  // ④ 第 10、11 步：供水、回水总管上的温度传感器各自一个镜头（原来都是 hdr，第 11 步镜头没动）
  VIEW.a4cs = () => { const c = csAt(); return { box: new THREE.Box3(new THREE.Vector3(c.x - 0.8, c.y - 0.5, c.z - 0.5), new THREE.Vector3(c.x + 0.8, 3.75, c.z + 0.5)), dir: [0.3, 0.95, 1] }; };
  VIEW.a4ev = () => { const c = evAt(); return { box: new THREE.Box3(new THREE.Vector3(c.x - 0.8, c.y - 0.5, c.z - 0.5), new THREE.Vector3(c.x + 0.8, 3.75, c.z + 0.5)), dir: [0.3, 0.45, 1] }; };
  // ③ 温度传感器段：供水、回水两支 + 牌子一起入画
  VIEW.a4hdr3 = () => { const c = csAt(), e = evAt(); return { box: union(new THREE.Box3(c.clone().subScalar(0.5), c.clone().addScalar(0.5)), new THREE.Box3(e.clone().subScalar(0.5), e.clone().addScalar(0.5)), ptBox([c.x, c.y + 0.85, c.z], 0.2), ptBox([c.x + 1.3, c.y + 0.45, c.z], 0.4)), dir: [0.05, 0.6, 1] }; }; // 从正南看，西边 1# 主机柜的牌子不进画面
  VIEW.row ??= row.view;
  // ⑥ 主机一排 + 水泵一排 + 水系统一排一起框进来（改主机、水泵、水系统任一个数都用这个镜头）
  VIEW.a4row6 = () => { const a = row.view(), b = prow.view(); return { box: a.box.clone().union(b.box), dir: [0.2, 0.4, 1] }; };
  VIEW.a4pump6 = () => ({ ...prow.view(), dir: [0.2, 0.5, 1] }); // 改水泵台数、水系统个数：镜头拉近水泵和水系统
  // ⑥ 改房间数时云平台挪到这排房间正上方（不然云在机房里、在画面外），镜头把一排房间和云一起框进来
  const ROOMS_CLOUD = [-13.5, FLOORS[3] + 3.5, -1.0];
  const CLOUD5 = [-3.4, 6.2, 0.8]; // ⑤ 云平台：A 楼东侧、1F 高度（离 B1 主机近：第 2 段把云和主机一起框进来；第 1 段只看客房，蓝线往下飞向云）
  VIEW.rooms6 = () => ({ box: union(rooms.box(), ptBox(ROOMS_CLOUD, 0.7)), dir: [0.15, 0.2, 1] });
  // ③ 客房产品近景：4G 温湿度、下面的插座和 24V 电源、说明牌一起入画（3F、4F 各一处）
  for (const [k, fi] of [['a4rm3', 2], ['a4rm4', 3]]) VIEW[k] = () => ({ box: new THREE.Box3(new THREE.Vector3(-8.7, FLOORS[fi] + 0.85, -3.0), new THREE.Vector3(-6.2, FLOORS[fi] + 2.3, -2.5)), dir: [0.12, 0.1, 1] }); // ⑥ 改房间数：3F、4F 一排房间都框进来
  VIEW.a4sock = () => ({ box: new THREE.Box3(new THREE.Vector3(-9.0, FLOORS[2] + 0.8, -3.0), new THREE.Vector3(-6.6, FLOORS[3] + 2.0, -2.5)), dir: [0.12, 0.1, 1] }); // ② 两间客房床头的插座
  // ② 4# 柜里的原有变频器；④ 第 9 步变频器和上面的水泵控制箱一起入画（柜门朝东，从东、略偏北看）
  VIEW.a4vfd = () => ({ box: cabBox(DUTY4, 0.1), dir: [1, 0.2, -0.3] });
  VIEW.a4wire = () => ({ box: union(cabBox(DUTY4, 0.1), cabBox(pbox, 0.1)), dir: [1, 0.25, -0.3] });
  // ⑤ 两段镜头：房间 → 云平台 → 主机；温度传感器 → FQ24 → 变频器（按左右面板中间空出来的地方取景，牌子不被面板挡）
  VIEW.a4up = () => ({ box: union(ptBox(ROOMS[0].at, 0.6), ptBox(ROOMS[1].at, 0.6), ptBox([ROOMS[1].at[0], ROOMS[1].at[1] + 0.7, ROOMS[1].at[2]], 0.3)), dir: [0.35, 0.2, 1] }); // ⑤ 第 1 段：两间客房实测（蓝线往下飞向云平台）
  VIEW.a4dn = () => ({ box: union(chlBox(0), cabBox(c1, 0.8), ptBox(KW_AT, 0.25), ptBox(CLOUD5, 0.6)), dir: [0.75, 0.3, 1] }); // ⑤ 第 2 段：云平台 → 主机
  VIEW.a4pump = () => ({ box: union(chlBox(0), cabBox(c1, 0.3), cabBox(pbox, 0.1), ptBox(hzAt, 0.6), ptBox(dtAt, 0.6), ptBox([AX0 + 0.5, 3.3, -0.3], 0.5)), dir: [0.55, 0.5, 1] });

  const plan = {
    v2: true,
    mode: M,
    item: '主机 + 水泵',
    fxFlow: 0.8,
    cloudAt: null,
    roles: { W01L: '接主机控制板 485 口，按房间温度远程调出水温度；自带 4G 上云', '4G温湿度': '装在典型房间，测实际温湿度，4G 直接上云（24V 供电）', FQ24: '装在水泵控制箱里，接变频器，按供回水温差调水泵频率', '温度传感器': '冷冻水供水、回水总管各一支，测温差（进回水温度 + 变送器）' },
    gap: '原文这一条没有 FQ31。水泵控制箱和温度传感器的数据怎么上云，原文没写，待核；画面里水泵这边不画 4G。',
    stages: {
      1: { say: '主机出水温度常年 7 ℃，水泵一直满转 50 Hz，客房其实已经够凉，却没人看得到。', keys: ['out7', 'a4rooms'], doors: [], cam: 'a4chl', quiet: true, tour: [{ label: '主机', cam: 'a4chl', hold: 3.2 }, { label: '客房', cam: 'rooms', hold: 3.2 }, { label: '水泵', cam: 'a4pumps', hold: 3.2 }] },
      2: { say: '主机主控板有 485 口，4# 柜里冷冻泵已有变频器，客房有插座，都能直接接。', keys: ['has485', 'rsock'], doors: ['c1', 'duty4'], cam: 'in1', tour: [{ label: '主机 485 口', cam: 'in1', hold: 3.4 }, { label: '4# 柜 · 原有变频器', cam: 'a4vfd', hold: 3.4 }, { label: '客房 · 床头插座', cam: 'a4sock', hold: 3.2 }] },
      3: { say: '四样产品：主机柜里的 W01L、客房的 4G 温湿度、水泵控制箱里的 FQ24、总管上的温度传感器。', keys: ['rail1', 'w1', 'w1w', 'ant1', 'rail2', 'w2', 'w2w', 'ant2', 'rule', 'rec', 'r1', 'r1p', 'r2', 'r2p', 'pb', 'pbw', 'tCS', 'tEV', 'tCSw', 'tEVw', 'rrule', 'rrec'], doors: ['c1', 'c2', 'pbox'], cam: 'rec1', quiet: true, tour: [{ label: 'W01L · 主机柜', cam: 'rec1', hold: 3.2 }, { label: '4G 温湿度 · 3F 客房', cam: 'a4rm3', hold: 3 }, { label: '4G 温湿度 · 4F 客房', cam: 'a4rm4', hold: 3 }, { label: 'FQ24 · 水泵控制箱', cam: 'a4pb', hold: 3 }, { label: '温度传感器 · 总管', cam: 'a4hdr3', hold: 3 }] },
      4: { say: '跟着中上方「下一步」一步步装。', quiet: true, cloudScale: 2.0 },
      5: { say: '房间够凉 → 云平台让 W01L 调高出水温度；供回水温差小 → FQ24 让水泵降频。', keys: ['cloud'], doors: [], cam: 'a4up', fx: true, quiet: true, cloudAt: CLOUD5, cloudScale: 1.8, tour: [{ label: '房间 → 云平台', cam: 'a4up', hold: 1.8 }, { label: '云平台 → 主机', cam: 'a4dn', hold: 2.4 }, { label: '温度传感器 → FQ24 → 变频器', cam: 'a4pump', hold: 3.4 }] },
      6: { say: '点 − / + 改台数，机房里的主机、水泵、客房里的典型房间跟着加减，清单跟着变。', keys: ['cloud'], hide: ['pb', 'pbw', 'tCS', 'tEV', 'tCSw', 'tEVw'], roomRow: true, doors: ['c1', 'c2'], cam: 'a4row6', row: true, quiet: true, hideUplink: true, cloudAt: row.cloud, cloudScale: 1.6 },
    },
    steps: [
      { text: '打开 1# 主机控制柜，在主控板右边装一段导轨', show: ['rail1'], cam: 'in1', doors: ['c1'] },
      { text: 'W01L 卡上导轨（每台主机一个）', show: ['w1'], cam: 'in1', doors: ['c1'] },
      { text: '接 485 通讯线：W01L 的 RTU 口 → 主控板 485 口', show: ['w1w'], cam: 'in1', doors: ['c1'], hand: true },
      { text: '柜顶装 4G 吸盘天线，天线线接到 W01L；接上 12～24V 电源，指示灯亮', show: ['ant1'], cam: 'top1', doors: ['c1'] },
      { text: '2# 主机同样装一套：导轨、W01L、485 线、4G 天线', show: ['rail2', 'w2', 'w2w', 'ant2'], cam: 'in2', doors: ['c1', 'c2'] },
      { text: '3F 客房后墙 1.5 m 装一台 4G 温湿度；下面插座插上 24V 电源，线顺墙接到温湿度出线口', show: ['r1', 'r1p'], cam: 'b2rm3', doors: [] },
      { text: '4F 客房同样装一台（每个典型房间一个）', show: ['r2', 'r2p'], cam: 'b2rm4', doors: [] },
      { text: '配电室 6# 柜上方挂水泵控制箱：里面 FQ24 × 2（每 2 台泵一个）', show: ['pb'], cam: 'a4pb', doors: ['pbox'] },
      { text: 'FQ24 的 485 线接到 4# 柜里冷冻泵的变频器', show: ['pbw'], cam: 'a4wire', doors: ['pbox', 'duty4'] },
      { text: '冷冻水供水总管装一支温度传感器，线拉回水泵控制箱', show: ['tCS', 'tCSw'], cam: 'a4cs', doors: [] },
      { text: '冷冻水回水总管同样装一支（进、回各一支 = 一套）', show: ['tEV', 'tEVw'], cam: 'a4ev', doors: [] },
      { text: '通电上云：W01L、4G 温湿度经 4G 连到飞奕云平台（水泵控制箱怎么上云，原文没写，待核）', show: ['cloud'], cam: 'upAll', doors: [] },
    ],
    fx: { text: '房间够凉 → 云平台让 W01L 把出水从 7 调到 9 ℃；供回水温差只有 2.5 ℃ → FQ24 把冷冻泵从 50 降到 40 Hz', dur: 7.6, screen: { out: '9.0 ℃', load: '52 %', hi: true } },
    calc: [
      { key: 'chillers', label: '主机台数', def: 2, min: 1, max: 8, cam: 'a4row6' },
      { key: 'rooms', label: '典型房间数', def: 2, min: 1, max: 8, cam: 'rooms6' },
      { key: 'pumps', label: '带变频器的水泵台数', def: 3, min: 1, max: 8, cam: 'a4pump6' },
      { key: 'systems', label: '水系统个数', def: 1, min: 1, max: 4, cam: 'a4pump6' },
    ],
    bom: (v) => [['W01L', v.chillers, '每台主机一个'], ['4G温湿度', v.rooms, '每个典型房间装一个'], ['FQ24', Math.ceil(v.pumps / 2), '每 2 台水泵一个'], ['温度传感器', v.systems * 2, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）']],
  };
  if (!plan.cloudAt) delete plan.cloudAt;

  // ---------- 每帧（每帧都会调，不管现在是不是本条） ----------
  let T = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, fx = on && LIB.fx, t = LIB.fxT;
    const dn = fx && t > 1.8 && t < 3.0 ? 1 : 0;
    for (const d of down) d(dt, dn, X.camera);
    let u = null;
    if (on && LIB.handOn) {
      const k = (T % 1.6) / 0.8;
      u = k <= 1 ? k : 2 - k;
    }
    if (fx && t > 3.0 && t < 3.8) u = 1 - (t - 3.0) / 0.8;
    if (u !== null) W01[0].hand(u);
    if (fx && t > 3.0 && t < 3.8) W01[1].hand(1 - (t - 3.0) / 0.8);
    const k1 = fx && t > 4.4 && t < 5.4 ? t - 4.4 : null;
    for (const w of sensorWires) w(k1);
    toVfd(fx && t > 5.4 && t < 6.4 ? t - 5.4 : null);
    row.tick(dt, mode);
    // ⑥ 一排典型房间只在改房间数时出现（11-09 走查：默认镜头看主机和水泵，楼上房间的上云线从画面上沿伸出去）
    rooms.tick(dt, LIB.stage === 6 && LIB.qtyKey !== 'rooms' ? -1 : mode);
    prow.tick(dt, mode);
    if (LIB.stage !== 6) LIB.qtyKey = null;
    plan.stages[6].cloudAt = LIB.qtyKey === 'rooms' ? ROOMS_CLOUD : row.cloud; // ⑥ 改房间数时云去房间上方，其余时候在机房
  }
  return { plan, tick, region: ['chillers', 'pumps', 'duty', 'headers', ...[2, 3].flatMap((fi) => [rbox(-12.6, FLOORS[fi], -3.0, -6.9, FLOORS[fi] + 3.0, 0.8), rbox(-6.9, FLOORS[fi] + 2.4, -3.0, -4.6, FLOORS[fi] + 3.0, 0.8)])] };
}
