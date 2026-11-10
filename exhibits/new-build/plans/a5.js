// 方案库 · 水冷机组 · 中投资 · 序号 5「机房群控系统」（原文 20%*100%：FQ11 每个项目每800个点一个；W01L 每台主机一个；4G温湿度 每个典型房间装一个；FQ24 每2台水泵一个；进回水温度+变送器 每个水系统一套）。A 楼 B1，方案号 9。原文第 36-47 行。
// 画面为主（v2），写法照 plans/a4.js：第 4 条的四样（W01L、4G 温湿度、FQ24、温度传感器）全用共用件，再加一台 FQ11 群控主控器，装在 B1 后墙东段新挂的「机房群控柜」里，
//   把主机、水泵、房间的数据汇到一起、统一调度（第 4 条是主机、水泵各调各的；这一条是整个机房一起算）。原文没有 FQ31。
// 待核：FQ11 和 W01L、FQ24 怎么组网，手册没写（产品知识库 03：「主控器 FQ11-ZJ 手册本身也没写它和哪些下级设备、用什么协议连接」）。
//   画面里画成：FQ24 经网线接到群控柜里的 FQ11（FQ24 有 LAN 口，PRD 写「向上接入群控系统」），W01L、4G 温湿度照旧 4G 上云，FQ11 经网络连飞奕云平台；牌子上标「组网方式待核」。
// 数字（出水 7 → 9 ℃、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、机房总功率 210 → 168 kW、项目点位数 300）都是教学示意，不是实测。
// ⑥：主机台数、典型房间数、水泵台数、水系统个数照第 4 条，三维里跟着加减；「项目点位数」只变清单（FQ11 = 点位数 ÷ 800 向上取整），群控柜上的牌子跟着变。
import { mountRow } from '../lib-row.js';
import { roomExtras, mountRooms } from './a2-rooms.js';
import { mountPumpRow, rowBoxes } from './a3-pumps.js';
import { pipe } from '../kit/equipment.js';

export const META = { mode: 9, name: '水冷机组 · 机房群控系统', products: ['FQ11', 'W01L', '4G温湿度', 'FQ24', '温度传感器'] };

export default function planA5(ctx) {
  const { X, THREE, LIB, world, item, door, V, c1, c2, CLOUDV, SIG, W01, cabBox, ptBox, union, chlBox, link, pulse, waves, ORANGE, BLUE, VIEW, KW_AT, ROOMS, HDR, AX0, CHWP, DUTY4, pbox, FLOORS, box: rbox } = ctx;
  const M = META.mode;
  const TG = 'tag tag-main tag-lib';
  const V3 = THREE.Vector3;
  const path = (pts) => {
    const c = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return c;
  };

  // ---------- 机房群控柜（FQ11）：B1 后墙东段挂墙（外滩源原来 3 台智能模块控制柜的位置，方案库「改造前」那 3 台是藏着的），柜门朝南（+z） ----------
  const CAB_AT = [-5.85, 1.0, -3 + 0.13];
  const gcab = X.cabinet({ at: CAB_AT, w: 0.78, h: 1.0, d: 0.26, plate: ['机房群控', 'FQ11 主控柜'], name: '机房群控柜', near: true, fly: true, rails: [0.55] });
  item('g5cab', [M], gcab.g);
  door('g5', gcab);
  {
    const g = X.din(gcab, 'FQ11', [0, 0.55], { scale: 1.0, text: 'FQ11 · 群控主控器', labelAt: [0, 0.16, 0.12] });
    Object.assign(g.userData, { lib: [M], libOnly: true, when: () => LIB.installed.has('g5cab') });
  }
  // 开关电源 120W（柜里有 FQ11，11-10 用户：连接产品的柜子都要加）：主控器右下方，24V 接 FQ11 底部
  ctx.psu(gcab.inside, [0.27, 0.3, 0], { watt: 120, key: 'g5cab', schemes: [M], to: [[0.03, 0.5, 0.03]] });
  const CAB_TOP = [CAB_AT[0] + 0.25, CAB_AT[1] + 1.0, CAB_AT[2] + 0.05];
  // FQ24（水泵控制箱，配电室西墙）→ 群控柜的网线：沿顶板下走（和桥架同高），到柜顶往下接进去
  // 11-10：6# 柜删了，水泵控制箱挪到 4# 柜南边的西墙上（lib-a.js 的 PB，01-2 改）；这里按箱子实际位置算，箱子挪了线跟着走
  const PBX = AX0 + 0.3, PBZ = pbox.g.position.z;
  const NET = [[PBX, 1.91, PBZ + 0.15], [PBX, 3.5, PBZ + 0.15], [PBX, 3.5, -2.75], [CAB_TOP[0], 3.5, -2.75], [CAB_TOP[0], CAB_TOP[1], -2.75]];
  item('g5net', [M], pipe(world, NET, 0.009, '#33507a')); // 网线（深蓝灰）：11-10 统一粗细，网线 0.009
  item('g5net', [M], X.tag(world, '网线 · FQ24 → FQ11（组网方式待核）', [-12.5, 3.62, -2.75], 'tag tag-dim tag-lib'));
  item('g5rule', [M], X.tag(gcab.g, '<b>FQ11 × <span data-g5n>1</span></b> · 每个项目每 800 个点一个', [0, 1.0 + 0.32, 0], `${TG} tag-rule`));
  item(() => LIB.installed.has('g5rec') && ((LIB.stage === 3 && LIB.tourI === 0) || (LIB.stage === 4 && LIB.anim.has('g5rec'))), [M], X.tag(gcab.g, '<b>FQ11 群控主控器</b><br>汇总主机、水泵、房间的数据<br>统一调度出水温度、水泵频率', [0.85, 0.7, 0.2], `${TG} tag-note tag-rec`));
  const g5n = () => document.querySelectorAll('[data-g5n]');
  // ② 后墙上预留群控柜的位置：一圈绿色虚线框 + 牌子（柜子装上以后就不画了）
  {
    const g = new THREE.Group();
    const M5 = new THREE.MeshBasicMaterial({ color: '#35c46a', transparent: true, opacity: 0.85, depthWrite: false });
    const [cx, cy, cz] = [CAB_AT[0], CAB_AT[1], -2.985];
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) / 10;
      for (const [x, y, w, h] of [[cx - 0.39 + u * 0.78, cy + 1.0, 0.05, 0.014], [cx - 0.39 + u * 0.78, cy, 0.05, 0.014], [cx - 0.39, cy + u * 1.0, 0.014, 0.06], [cx + 0.39, cy + u * 1.0, 0.014, 0.06]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), M5);
        m.position.set(x, y, cz);
        g.add(m);
      }
    }
    world.add(g);
    item(() => LIB.installed.has('g5spot') && !LIB.installed.has('g5cab'), [M], g, X.tag(world, '<b>预留</b> · 机房群控柜挂这里（墙上有位置、附近有电源）', [cx, cy + 1.2, -2.9], `${TG} tag-note`));
  }
  // ③ 水泵控制箱那一段的配套牌、说明牌（和群控柜那段一样）
  item(() => LIB.installed.has('a5pbrule') && LIB.stage === 3 && LIB.tourI === 3, [M], X.tag(pbox.g, '<b>FQ24 × 1</b> · 每 2 台水泵一个', [0, 0.46 + 0.3, 0], `${TG} tag-rule`));
  item(() => LIB.installed.has('a5pbrec') && LIB.stage === 3 && LIB.tourI === 3, [M], X.tag(pbox.g, '<b>FQ24 电机控制器</b><br>485 接变频器 · 调水泵频率<br>网线接 FQ11（组网待核）', [-0.55, 0.3, 0.2], `${TG} tag-note tag-rec`));

  // ---------- 本条自己的读数牌（前后两个值按时间换） ----------
  // ⑤ 时间线（秒）：0～1.6 主机、水泵、房间的数据汇到 FQ11（蓝线上云、网线光点）；1.4 起「FQ11 统一算」牌；1.8～3.0 橙线 云平台 → 两台 W01L；
  //   3.0～3.8 485 光点进主控板、出水设定牌；4.2 镜头转到水泵；4.4～5.4 FQ11 → FQ24 网线光点；5.4～6.4 FQ24 → 变频器；6.0 冷冻泵降频；7.0 温差回升、机房总功率降；7.6 放完
  const T_HZ = 6.0, T_DT = 7.0;
  const S5 = () => LIB.stage === 5 && LIB.fx;
  const now = (t) => () => LIB.stage === 1 || (S5() && LIB.fxT < t);
  const after = (t) => () => S5() && LIB.fxT >= t;
  const pumpNow = (t) => () => LIB.stage === 1 || (S5() && LIB.fxT >= 4.2 && LIB.fxT < t);
  const hzAt = [CHWP[1].gx, 1.15, 3.95], dtAt = [CHWP[1].gx, 2.5, 3.4], kwAt = [-12.6, 3.3, -1.3]; // 机房总功率牌放在两台主机上方，不和群控柜的牌子挤
  item('a5rooms', [M], ...ROOMS.map((r, i) => X.tag(world, `${i + 3}F 客房 <b>24.5 ℃</b> · 已经够凉，机房不知道`, r.at, `${TG} tag-warn`)));
  item('a5alone', [M], X.tag(world, '主机、水泵各管各的 · 没有统一调度', [-9.5, 3.1, -0.6], `${TG} tag-warn`));
  item(() => (LIB.stage === 1 && (LIB.tourI ?? 0) === 0) || (S5() && LIB.fxT < T_DT), [M], X.tag(world, '机房总功率 <b>210 kW</b>（主机 + 水泵，示意）', kwAt, TG));
  item(after(T_DT), [M], X.tag(world, '机房总功率 <b>168 kW ↓ 约 20%</b>', kwAt, `${TG} tag-cmd`));
  item(pumpNow(T_HZ), [M], X.tag(world, '冷冻泵 <b>50 Hz（满转）</b>', hzAt, TG));
  item(after(T_HZ), [M], X.tag(world, '冷冻泵 <b>40 Hz ↓</b>', hzAt, `${TG} tag-cmd`));
  item(pumpNow(T_DT), [M], X.tag(world, '冷冻水供 / 回水温差 <b>2.5 ℃</b>', dtAt, TG));
  item(after(T_DT), [M], X.tag(world, '冷冻水供 / 回水温差 <b>4.5 ℃</b>', dtAt, `${TG} tag-cmd`));
  item(() => S5() && LIB.fxT >= 1.2 && LIB.fxT < 3.0, [M], X.tag(gcab.g, 'FQ11 统一算：房间够凉、温差偏小 → <b>出水调高 + 水泵降频</b>', [0, 1.0 + 0.62, 0.1], `${TG} tag-cmd`));
  item(() => S5() && LIB.fxT >= 3.0 && LIB.fxT < 4.2, [M], X.tag(c1.g, 'W01L → 主控板：出水设定 <b>7 → 9 ℃</b>', [0, c1.h + 0.5, c1.d / 2 + 0.05], `${TG} tag-cmd`));
  item(after(5.4), [M], X.tag(world, 'FQ11 → FQ24 → 变频器：频率 <b>50 → 40 Hz</b>', [AX0 + 0.5, 3.3, -0.3], `${TG} tag-cmd`));

  // 信号：橙色下发（云平台 → 两台 W01L）、FQ11 上云（蓝）、网线光点（FQ24 ⇄ FQ11）、温度传感器 → 水泵控制箱、FQ24 → 4# 柜变频器
  const down = W01.map((w) => link(SIG, CLOUDV, w.ctl.antennaTip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }));
  const capTip = new THREE.Object3D();
  capTip.position.set(...CAB_TOP);
  SIG.add(capTip);
  const upW = waves(SIG, CAB_TOP, { size: 0.3 });
  const up = link(SIG, capTip, CLOUDV, { color: BLUE, lift: 0.8, dots: 4, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 });
  const DOT = '#b8ffcf', NETDOT = '#dfe8f3';
  const netDot = pulse(SIG, path(NET), { color: NETDOT, r: 0.05 });
  const sensorWires = [['CS', -0.05], ['EV', 0.05]].filter(([k]) => HDR && HDR[k]).map(([k, dz]) => {
    const [ex, ey, ez] = HDR[k].exit;
    return pulse(SIG, path([[ex, ey, ez], [ex, 3.55, ez], [ex, 3.55, PBZ + dz], [AX0 + 0.06, 3.55, PBZ + dz], [AX0 + 0.06, 1.91, PBZ + dz]]), { color: DOT, r: 0.05 });
  });
  const toVfd = pulse(SIG, path([[AX0 + 0.16, 1.91, PBZ - 0.12], [AX0 + 0.16, 2.36, PBZ - 0.12], [AX0 + 0.16, 2.36, 1.09], [AX0 + 0.16, 2.2, 1.09]]), { color: DOT, r: 0.05 });
  roomExtras(ctx, [M]); // 客房的插座、24V 线接头、rsock / rrule / rrec 三块牌（01-1 的 a2-rooms.js；a2.js 只给方案 5、7 登记了，本条自己登记一份）
  const rooms = mountRooms(ctx, { modes: [M], count: () => LIB.qty?.rooms ?? 2 });
  const row = mountRow(ctx, { modes: [M] });
  const prow = mountPumpRow(ctx, { modes: [M], fq31: () => false, sysZ: 7.3, compact: true }); // compact：⑥ 泵、FQ24、水系统只出短牌，不叠成一团

  // ---------- 镜头 ----------
  const gBox = (up = 0) => { gcab.g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(gcab.g); b.max.y += up; return b; };
  VIEW.g5 = () => ({ box: union(gBox(0.4), ptBox([CAB_AT[0] + 0.85, CAB_AT[1] + 0.7, CAB_AT[2] + 0.2], 0.35)), dir: [0.18, 0.02, 1] }); // 平视：总管都在 2.9 m 高，镜头放在柜子高度从总管下面看过去，不被挡
  VIEW.g5spot = () => ({ box: new THREE.Box3(new V3(-6.6, 0.6, -3.0), new V3(-5.1, 2.4, -2.6)), dir: [0.18, 0.02, 1], pad: 1.3 });
  VIEW.a5pumps = () => ({ box: CHWP.map((P) => new THREE.Box3().setFromObject(P.g)).reduce((a, b) => a.union(b)).union(ptBox(hzAt, 0.3)).union(new THREE.Box3(new V3(-8.4, 2.6, 0.4), new V3(-4.2, 3.2, 2.2))), dir: [0.3, 0.42, 1], pad: 1.15 }); // 把泵上方的总管也框进来，管子不从标题区穿过 // 拉远一点、放低，总管不从标题区穿过
  VIEW.a5in1 = () => ({ box: cabBox(c1), dir: [1, 0.32, -0.28], pad: 1.35 }); // 主机控制柜：留出右侧面板的余量
  VIEW.a5rec1 = () => ({ box: cabBox(c1, 0.55).union(ptBox(V(c1, [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3]), 0.3)), dir: [1, 0.26, -0.34], pad: 1.3 });
  VIEW.a5pbox = () => ({ box: cabBox(pbox, 0.3), dir: [1, 0.22, -0.3], pad: 1.35 }); // 水泵控制箱：上方留出引导框的位置
  VIEW.a5hdr = () => ({ box: union(...['CS', 'EV'].filter((k) => HDR?.[k]).map((k) => ptBox(HDR[k].exit, 0.45))), dir: [0.35, 0.45, 1], pad: 1.2 }); // 供、回水总管上的两支温度传感器
  VIEW.a5all = () => ({ box: union(chlBox(0), chlBox(1), gBox(0.4), cabBox(c1, 0.35), new THREE.Box3(new V3(-8.4, 0, 2.2), new V3(-4.2, 1.6, 4.0))), dir: [0.55, 0.55, 1] });
  VIEW.a5net = () => ({ box: union(gBox(0.2), cabBox(pbox, 0.1), ptBox([PBX, 3.5, -2.75], 0.3)), dir: [0.12, 0.42, 1] }); // 从正南偏上看：后墙上那段网线横着一整条
  VIEW.a5vfd = () => ({ box: cabBox(DUTY4, 0.1), dir: [1, 0.2, -0.3] });
  VIEW.a5wire = () => ({ box: union(cabBox(DUTY4, 0.1), cabBox(pbox, 0.1)), dir: [1, 0.25, -0.3] });
  VIEW.a5sock = () => ({ box: new THREE.Box3(new V3(-9.0, FLOORS[2] + 0.8, -3.0), new V3(-6.6, FLOORS[3] + 2.0, -2.5)), dir: [0.12, 0.1, 1] });
  for (const [k, fi] of [['a5rm3', 2], ['a5rm4', 3]]) VIEW[k] = () => ({ box: new THREE.Box3(new V3(-8.7, FLOORS[fi] + 0.85, -3.0), new V3(-6.2, FLOORS[fi] + 2.3, -2.5)), dir: [0.12, 0.1, 1] });
  // ⑤ 第一段：云平台挪到机房上方（离得近，镜头只框机房和云，不用拉到整栋楼那么远），房间的蓝线从楼上连下来
  const FX_CLOUD = [-8.6, 5.6, 1.2];
  VIEW.a5up = () => ({ box: union(chlBox(0), chlBox(1), gBox(0.7), cabBox(c1, 0.3), ptBox(FX_CLOUD, 0.6), ptBox(kwAt, 0.3)), dir: [0.6, 0.42, 1] });
  VIEW.a5pump = () => ({ box: union(gBox(0.7), cabBox(pbox, 0.1), ptBox(hzAt, 0.6), ptBox(dtAt, 0.6), ptBox(kwAt, 0.4), ptBox([AX0 + 0.5, 3.3, -0.3], 0.5)), dir: [0.5, 0.5, 1] });
  VIEW.a5row6 = () => { const a = row.view(), b = prow.view(); return { box: a.box.clone().union(b.box).union(gBox(0.5)), dir: [0.25, 0.55, 1] }; };
  VIEW.a5pump6 = () => ({ ...prow.view(), dir: [0.2, 0.5, 1] });
  const ROOMS_CLOUD = [-13.5, FLOORS[3] + 3.5, -1.0];
  VIEW.a5rooms6 = () => ({ box: union(rooms.box(), ptBox(ROOMS_CLOUD, 0.7)), dir: [0.15, 0.2, 1] });

  const W01L_KEYS = ['rail1', 'w1', 'w1w', 'ant1', 'rail2', 'w2', 'w2w', 'ant2'];
  const ROOM_KEYS = ['r1', 'r1p', 'r2', 'r2p'];
  const PUMP_KEYS = ['pb', 'pbw', 'tCS', 'tEV', 'tCSw', 'tEVw'];
  const plan = {
    v2: true,
    mode: M,
    item: '整个机房',
    fxFlow: 0.8,
    roles: { FQ11: '群控主控器：汇总主机、水泵、房间的数据，统一算出水温度和水泵频率（组网方式待核）', W01L: '接主机控制板 485 口，读运行数据、改出水温度；自带 4G 上云', '4G温湿度': '装在典型房间，测实际温湿度，4G 直接上云（插 220V 插座，适配器转 24V）', FQ24: '装在水泵控制箱里，接冷冻泵 1#、2# 的变频器调水泵频率；网线接到 FQ11', '温度传感器': '冷冻水供水、回水总管各一支，测温差（进回水温度 + 变送器）' },
    gap: '原文这一条没有 FQ31。FQ11 和 W01L、FQ24 怎么组网，手册没写，待核；画面里 FQ24 经网线接 FQ11，W01L、4G 温湿度照旧 4G 上云。',
    stages: {
      1: { say: '主机出水常年 7 ℃、水泵一直 50 Hz 满转，客房够凉也没人知道：主机、水泵各管各的，整个机房没有统一调度。', keys: ['out7', 'a5rooms', 'a5alone'], doors: [], cam: 'a5all', quiet: true, tour: [{ label: '机房', cam: 'a5all', hold: 3.4 }, { label: '客房', cam: 'rooms', hold: 3.2 }, { label: '水泵', cam: 'a5pumps', hold: 3.2 }] },
      2: { say: '主机主控板有 485 口，4# 柜里冷冻泵已有变频器，客房有插座，后墙留着挂群控柜的位置。', keys: ['has485', 'rsock', 'g5spot'], doors: ['c1', 'duty4'], cam: 'a5in1', tour: [{ label: '主机 485 口', cam: 'a5in1', hold: 3.4 }, { label: '4# 柜 · 原有变频器', cam: 'a5vfd', hold: 3.2 }, { label: '客房 · 床头插座', cam: 'a5sock', hold: 3.2 }, { label: '后墙 · 群控柜位置', cam: 'g5spot' }] },
      3: { say: '第 4 条的四样（W01L、4G 温湿度、FQ24、温度传感器）都装上，再加一台 FQ11 群控主控器，把整个机房统一管起来。', keys: [...W01L_KEYS, 'rule', 'rec', ...ROOM_KEYS, 'rrule', 'rrec', ...PUMP_KEYS, 'g5cab', 'g5net', 'g5rule', 'g5rec', 'a5pbrule', 'a5pbrec'], doors: ['c1', 'c2', 'pbox', 'g5'], cam: 'g5', quiet: true,
        tour: [{ label: 'FQ11 · 群控柜', cam: 'g5', hold: 3.4 }, { label: 'W01L · 主机柜', cam: 'a5rec1', hold: 3 }, { label: '4G 温湿度 · 3F 客房', cam: 'a5rm3', hold: 3 }, { label: 'FQ24 · 水泵控制箱', cam: 'a5pbox', hold: 3 }, { label: '温度传感器 · 总管', cam: 'a5hdr', hold: 3 }] },
      4: { say: '跟着中上方「下一步」一步步装：先装第 4 条那几样，再挂群控柜、拉网线。' },
      5: { say: '数据汇到 FQ11 → 统一算 → 同时调高出水温度、降低水泵频率，整个机房一起省。', keys: ['cloud', 'g5up'], hide: ['g5rec', 'g5rule'], doors: [], cam: 'a5up', fx: true, cloudAt: FX_CLOUD, quiet: true, tour: [{ label: '数据汇总 → 调主机', cam: 'a5up', hold: 4.2 }, { label: 'FQ11 → FQ24 → 水泵', cam: 'a5pump', hold: 3.4 }] },
      6: { say: '点 − / + 改台数，机房里的主机、水泵、客房里的典型房间跟着加减；FQ11 按项目点位数配，每 800 个点一个。', keys: ['cloud', 'g5cab', 'g5rule'], hide: [...PUMP_KEYS, 'g5rec', 'g5net', 'a5pbrule', 'a5pbrec'], roomRow: true, doors: ['c1', 'c2'], cam: 'a5row6', row: true, quiet: true, hideUplink: true, cloudScale: 1.6 },
    },
    steps: [
      { text: '两台主机的控制柜里各装一套：导轨、W01L、开关电源（50W）、485 线接主控板（每台主机一个）', show: ['rail1', 'w1', 'w1w', 'rail2', 'w2', 'w2w'], cam: 'a5in1', doors: ['c1', 'c2'], hand: true },
      { text: '两台主机柜顶各装 4G 吸盘天线，接上电源，W01L 指示灯亮', show: ['ant1', 'ant2'], cam: 'top1', doors: ['c1'] },
      { text: '3F 客房后墙 1.5 m 装一台 4G 温湿度；下面 220V 插座插上电源适配器（转 24V），线顺墙接到温湿度出线口', show: ['r1', 'r1p'], cam: 'b2rm3', doors: [] },
      { text: '4F 客房同样装一台（每个典型房间一个）', show: ['r2', 'r2p'], cam: 'b2rm4', doors: [] },
      { text: '配电室 4# 柜旁边的西墙上挂水泵控制箱：里面 FQ24 × 1（冷冻泵 1#、2# 两台泵一个）和开关电源（50W）', show: ['pb'], cam: 'a5pbox', doors: ['pbox'] },
      { text: 'FQ24 的 485 线接到 4# 柜里冷冻泵的变频器', show: ['pbw'], cam: 'a5wire', doors: ['pbox', 'duty4'] },
      { text: '冷冻水供水、回水总管各装一支温度传感器（一套），线拉回水泵控制箱', show: ['tCS', 'tCSw', 'tEV', 'tEVw'], cam: 'a5hdr', doors: [] },
      { text: 'B1 后墙挂机房群控柜，FQ11 群控主控器和开关电源（120W）卡上导轨', show: ['g5cab', 'g5rec'], cam: 'g5', doors: ['g5'] },
      { text: '水泵控制箱拉网线到群控柜，FQ24 接 FQ11（组网方式待核）', show: ['g5net'], cam: 'a5net', doors: ['g5', 'pbox'] },
      { text: '通电上云：FQ11 经网络、W01L 和 4G 温湿度经 4G 连到飞奕云平台', show: ['cloud', 'g5up', 'g5rule'], cam: 'upAll', doors: [] },
    ],
    fx: { text: '主机、水泵、房间的数据汇到 FQ11 → 房间够凉、温差偏小 → 出水从 7 调到 9 ℃，冷冻泵从 50 降到 40 Hz → 机房总功率约降 20%', dur: 7.6, screen: { out: '9.0 ℃', load: '50 %', hi: true } },
    calc: [
      { key: 'points', label: '项目点位数（估）', def: 300, min: 100, max: 9900, step: 100, cam: 'g5' },
      { key: 'chillers', label: '主机台数', def: 2, min: 1, max: 8, cam: 'a5row6' },
      { key: 'rooms', label: '典型房间数', def: 2, min: 1, max: 8, cam: 'a5rooms6' },
      { key: 'pumps', label: '带变频器的水泵台数', def: 2, min: 1, max: 8, cam: 'a5pump6' },
      { key: 'systems', label: '水系统个数', def: 1, min: 1, max: 4, cam: 'a5pump6' },
    ],
    bom: (v) => [['FQ11', Math.ceil(v.points / 800), '每个项目每 800 个点一个'], ['W01L', v.chillers, '每台主机一个'], ['4G温湿度', v.rooms, '每个典型房间装一个'], ['FQ24', Math.ceil(v.pumps / 2), '每 2 台水泵一个'], ['温度传感器', v.systems * 2, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）'], ['开关电源 50W', v.chillers + rowBoxes(v.pumps, v.systems, false), '每台主机控制柜 1 个、每个 FQ24 箱 1 个（柜里 1～2 件产品用 50W，按实际供电核定）'], ['开关电源 120W', 1, '机房群控柜 1 个（柜里有 FQ11 用 120W）']],
  };

  // 镜头看群控柜时，挡在镜头和柜子之间的管子先收起（总管、主机接管都从柜子前面经过），离开这几个镜头就放回来
  const CAB_CAMS = new Set(['g5', 'g5spot', 'a5net']);
  const ray = new THREE.Raycaster(), hidOcc = new Set();
  let occT = 0;
  const restoreOcc = () => { for (const o of hidOcc) o.visible = true; hidOcc.clear(); };
  function hideOccluders() {
    restoreOcc();
    gcab.g.updateMatrixWorld(true);
    const cam = X.camera.position;
    const pts = [[0, 0.5, 0.14], [-0.34, 0.1, 0.14], [0.34, 0.1, 0.14], [-0.34, 0.95, 0.14], [0.34, 0.95, 0.14]].map((p) => gcab.g.localToWorld(new V3(...p)));
    for (const p of pts) {
      const d = p.clone().sub(cam), far = d.length() - 0.05;
      ray.set(cam, d.normalize());
      ray.far = far;
      ray.camera = X.camera; // 场景里有图标（Sprite），射线要知道镜头
      for (const h of ray.intersectObject(world, true)) {
        const o = h.object;
        if (!o.isMesh || !o.visible || !o.geometry?.attributes?.along) continue; // 只收管子
        let mine = false;
        for (let x = o; x; x = x.parent) if (x === gcab.g) mine = true;
        if (!mine) (o.visible = false), hidOcc.add(o);
      }
    }
  }

  // 巡看时每一站只出这一站的牌（不然镜头在总管那站，FQ11、W01L 的牌也挤进来、被面板切掉）
  const TOUR_TAGS = {
    1: { 0: ['out7', 'a5alone'], 1: ['a5rooms'], 2: [] },
    3: { 0: ['g5rule', 'g5rec'], 1: ['rule', 'rec'], 2: ['rrule', 'rrec'], 3: ['a5pbrule', 'a5pbrec'], 4: [] },
  };
  function tourTags() {
    const map = TOUR_TAGS[LIB.stage];
    if (!map) return;
    const all = new Set(Object.values(map).flat()), want = new Set(map[LIB.tourI ?? 0] ?? []);
    for (const k of all) want.has(k) ? LIB.installed.add(k) : LIB.installed.delete(k);
  }

  // ---------- 每帧 ----------
  let T = 0, shownN = -1;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, fx = on && LIB.fx, t = LIB.fxT;
    if (on) tourTags();
    for (const d of down) d(dt, fx && t > 1.8 && t < 3.0 ? 1 : 0, X.camera);
    const upOn = on && LIB.installed.has('g5up') && !LIB.plan?.stages?.[LIB.stage]?.hideUplink ? 1 : 0;
    upW(dt, upOn, X.camera);
    up(dt, upOn, X.camera);
    let u = null;
    if (on && LIB.handOn) {
      const k = (T % 1.6) / 0.8;
      u = k <= 1 ? k : 2 - k;
    }
    if (fx && t > 3.0 && t < 3.8) u = 1 - (t - 3.0) / 0.8;
    if (u !== null) W01[0].hand(u);
    if (fx && t > 3.0 && t < 3.8) W01[1].hand(1 - (t - 3.0) / 0.8);
    // 网线光点：⑤ 0.2～1.4 FQ24 → FQ11（数据上来），4.4～5.4 FQ11 → FQ24（指令下去）；④ 拉网线那一步来回跑
    let n = null;
    if (fx && t > 0.2 && t < 1.4) n = (t - 0.2) / 1.2;
    if (fx && t > 4.4 && t < 5.4) n = 1 - (t - 4.4);
    if (on && LIB.stage === 4 && LIB.installed.has('g5net') && !LIB.installed.has('g5up')) n = (T % 2.4) / 2.4;
    netDot(n);
    for (const w of sensorWires) w(fx && t > 0.1 && t < 1.1 ? t - 0.1 : null);
    toVfd(fx && t > 5.4 && t < 6.4 ? t - 5.4 : null);
    row.tick(dt, mode);
    rooms.tick(dt, mode);
    prow.tick(dt, mode);
    if (LIB.stage !== 6) LIB.qtyKey = null;
    plan.stages[6].cloudAt = LIB.qtyKey === 'rooms' ? ROOMS_CLOUD : row.cloud;
    // 群控柜头上的「FQ11 × n」跟着填的点位数变
    const nF = Math.ceil((on && LIB.qty?.points ? LIB.qty.points : 300) / 800);
    if (nF !== shownN) for (const el of g5n()) (el.textContent = nF), (shownN = nF);
    const atCab = on && CAB_CAMS.has(window.__lib?.S?.cam);
    if (atCab && (occT += dt) > 0.3) (occT = 0), hideOccluders();
    else if (!atCab && hidOcc.size) restoreOcc();
  }
  return { plan, tick, region: ['chillers', 'pumps', 'duty', 'headers', ...[2, 3].flatMap((fi) => [rbox(-12.6, FLOORS[fi], -3.0, -6.9, FLOORS[fi] + 3.0, 0.8), rbox(-6.9, FLOORS[fi] + 2.4, -3.0, -4.6, FLOORS[fi] + 3.0, 0.8)])] };
}
