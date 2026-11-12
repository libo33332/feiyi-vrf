// 方案库 · 水冷机组 · 小投资 · 序号 4「主机 + 已有变频器 + 室内温度计」（原文 10%*80%：W01P 每台主机一个；4G温湿度 每个典型房间装一个；FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套）。A 楼 B1，方案号 7。原文第 25-34 行。
// 2026-11-10 用户：第 4 条按 04 号水泵控制方案 5「控制系统并存」重做（01-1 窗口）。
// 2026-11-10 下午用户：「小投资里的 3 和 4，你没有区分两个安装场景，一个是基于现有场地柜子直接加装，第二个是直接新加一个箱子增加飞奕的产品，这分两种安装方式要体现出来过程」，
//   用户选「每条都演示两种装法」（大脑窗口改本条）：plan.ways（plan-library.js），②～⑥ 右侧面板、④ 引导框里切换，当前装法 LIB.way。
//   方式一 old「原有柜子里加装」：产品装进客户现场原有的柜子——W01P 进主机控制柜，FQ24 + 开关电源进配电室 4# 柜（变频器柜）下排导轨。
//   方式二 new「新加飞奕箱」：配电室西墙、原有集控箱南边新挂一个飞奕集控箱（门上贴飞奕标），W01P × 2、WTEE × 2、FQ24、开关电源全装在里面；
//     客户原有的柜子一件不装，只改线：两台主机的 485 线改拉到飞奕集控箱接 WTEE，WTEE 再接回原有集控箱；FQ24 的 485 线拉到 4# 柜接两台变频器；
//     总管温度传感器的线拉到飞奕集控箱；220V 从旁边 4# 柜引来；箱顶两根 4G 天线。步骤键都以 f 开头（fspot fbox fw ff fpow f485 fvfd fcs fev fant）。
// 11-10 下午用户（截图圈了切换继电器）：「切换继电器删除，一种方案是飞奕的产品不要[装在]原有集控箱，装在配电室柜子中，另一种方案是全都放在单独的飞奕箱子里」：
//   两种装法都不要切换继电器 K；原有集控箱（DDC）照旧是客户原有的系统，挂在配电室西墙，我们不往里装东西，它去主机、去 4# 柜的线都不动。
// 方式一画面里装的：
//   主机控制柜（客户原有）：W01P + 30W开关电源（共用件 w1 / w2 自带，11-12 换掉原来的开关电源 50W）+ WTEE 三通转换器（主控板 485 经它同时接原有集控和 W01P；原文没写，待核，不进清单）。
//   配电室 4# 柜（客户原有，冷冻泵 1#、2# 两台变频器）：下排导轨（方案库里整条空着，见 kit/cabinet-interior.js DUTY-4-OLD）开关电源 x 0.06、FQ24 x 0.19，
//     和第 3 条方式一同一个位置（01-2 定的）；220V 取自柜里 X1 端子排，FQ24 的 485 线在柜里手拉手接两台变频器。
//   客房 4G 温湿度（插 220V 插座，适配器转 24V）；冷冻水供、回水总管各一支温度传感器，线拉到 4# 柜接 FQ24（接法待核）。
// 原有的线（深色）：原有集控箱 → 两台主机控制柜（485，接主控板），原有集控箱 → 4# 柜变频器（控制线），两种装法都不动。
// 控制权（照 04 方案 5，去掉切换继电器）：4# 柜门每台变频器一个转换开关，本地 = 现场按钮说了算（优先级最高）；远程 = 交给集控，飞奕接管、原有集控保留做备用。
//   共用部分每帧把转换开关摆回「本地」，本条 tick 里每帧自己摆：①～④ ⑥ 在「远程」，⑤ 开头先在本地、再打到远程。
//   主机控制柜门上的屏（a4-parts.js doorScreen，盖在原来那块上）显示现在听谁的。
// 11-10 14:48 用户：配电室 1#～3#、6#、7# 这些没用的柜子不要了（main.js 删了）；原有集控箱、飞奕集控箱挂到 4# 柜南边那段西墙上（原来 1#～3# 的位置）：
//   原有集控箱紧挨 4# 柜（z 2.0），飞奕集控箱在它南边（z 2.85），两个箱顶齐平（离地 2.0 m），门都朝东、往南开。
// 数字（出水 7 → 9 ℃、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、主机功率 168 → 151 kW）都是教学示意，不是实测。
// ⑥：主机台数 lib-row.js，典型房间数 a2-rooms.js，带变频器的水泵台数 a4-parts.js 的 pumpRow（不画水泵控制箱：FQ24 在 4# 柜 / 飞奕集控箱里，个数多了导轨上多画几个），水系统个数本条自己画。
import { mountRow } from '../lib-row.js';
import { mountRooms } from './a2-rooms.js';
import { wtee, doorScreen, pumpRow } from './a4-parts.js';
import { tempSensor } from './a7-parts.js';
import { pipe, block, cyl, M as MAT, SUP, RET } from '../kit/equipment.js';

export const META = { mode: 7, name: '水冷机组 · 主机 + 已有变频器 + 室内温度计', products: ['W01P', '30W开关电源', '4G温湿度', 'FQ24', '温度传感器'] }; // 30W开关电源：每台主机一个，给 W01P 供电（11-12 用户定）
const SYS_MAX = 4;

export default function planA4(ctx) {
  const { X, THREE, LIB, world, item, c1, CLOUDV, SIG, W01, cabBox, ptBox, union, chlBox, link, pulse, waves, ORANGE, GREEN, BLUE, VIEW, KW_AT, ROOMS, HDR, AX0, CHWP, DUTY4, FLOORS, V, door, psu, psu30, P30, duty4Sw, WIRE_R, tagLib, box: rbox } = ctx;
  const M = META.mode;
  const TG = 'tag tag-main tag-lib';
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const has = (k) => LIB.installed.has(k);
  const isOld = () => LIB.way !== 'new', isNew = () => LIB.way === 'new'; // 方式一「原有柜子里加装」/ 方式二「新加飞奕箱」
  const tourI = () => LIB.tourI ?? 0;
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const path = (pts) => {
    const c = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return c;
  };
  const OLD = '#3a3f44'; // 原有的线：深色（我们新接的 485 线是绿色）
  const DOT = '#b8ffcf';
  const html = (t, h) => t.element.innerHTML !== h && (t.element.innerHTML = h);

  // ⑤ 时间线（秒）：0～2.6 镜头在 4# 柜门：0.9～1.7 转换开关 本地 → 远程（飞奕接管）；
  //   2.6～5.2 主机：2.6～3.5 云平台 → W01P（橙线），3.5 指令牌，4.0 门上屏出水 9 ℃，4.2 功率降；5.2～6.5 全景：5.3～5.9 温度 → FQ24，5.9～6.5 FQ24 → 变频器；
  //   6.5～8.4 水泵近景：7.0 冷冻泵降频，7.5 温差回升
  const T_SW0 = 0.9, T_SW1 = 1.7, T_DN = 2.6, T_CMD = 3.5, T_OUT = 4.0, T_KW = 4.2, T_SEG2 = 5.2, T_SENS = 5.3, T_VFD = 5.9, T_PUMP = 6.5, T_HZ = 7.0, T_DT = 7.5, DUR = 8.4;
  const TOUR5 = [0, T_DN, T_SEG2, T_PUMP]; // ⑤ 每一段从第几秒开始：镜头按效果时间走（巡看自己计时会和效果时间错开 1 秒左右，11-10 截图查到）
  const S5 = () => LIB.stage === 5 && LIB.fx;
  const ft = () => (S5() ? LIB.fxT : 0);

  // ---------- 原有集控箱 DDC（客户原有：门上只有「原有 集控箱」铭牌，不贴飞奕标），配电室西墙、紧挨 4# 柜南边，门朝东 ----------
  const DDC = X.cabinet({ at: [AX0 + 0.11, 1.2, 2.0], rotY: Math.PI / 2, w: 0.7, h: 0.8, d: 0.22, interior: 'DDC-OLD', plate: ['原有', '集控箱'], logo: false, name: '原有集控箱 · DDC', near: true, fly: true });
  DDC.g.userData.lib = [M]; // 聚焦时不虚化
  door('ddc', DDC);
  item(() => true, [M], DDC.g);
  const DI = DDC.inside; // 安装板坐标：x 左右（-0.35～0.35）、y 离柜底、z 离安装板
  const top = (lx) => new V3(...V(DDC, [lx, DDC.h + 0.02, -0.04])); // 柜顶出线口（世界坐标）
  // 柜里原有的线（深色）：主机来的 485 线进 DDC 主控器，继电器组出来的控制线出柜顶去 4# 柜（两种装法都不动）
  const R = 0.003;
  item(() => true, [M], pipe(DI, [[-0.2, 0.79, 0.07], [-0.2, 0.605, 0.07], [-0.16, 0.605, 0.07], [-0.16, 0.545, 0.07]], R, OLD),
    pipe(DI, [[0.084, 0.508, 0.05], [0.084, 0.6, 0.05], [0.084, 0.6, 0.07], [0.29, 0.6, 0.07], [0.29, 0.79, 0.07]], R, OLD));

  // ---------- 方式一：配电室 4# 柜（客户原有的变频器柜，冷冻泵 1#、2# 两台变频器）下排导轨空位装 FQ24 + 开关电源 ----------
  // DUTY4.inside 坐标：x 往北、y 离地；下排导轨 y 0.68（方案库里整条空着），上排 y 0.95 中间是 X1 端子排。位置照第 3 条方式一（01-2 定的）
  const Q = { psu: 0.06, fq: 0.19, rail: 0.68 }, ZD = -0.255, D4I = DUTY4.inside; // ZD：柜里走线离柜子中心的 z（DUTY4.g 坐标）
  const q4top = (lx) => new V3(...V(DUTY4, [lx, DUTY4.h + 0.02, -0.165])); // 4# 柜顶进线口（世界坐标）
  const q4 = X.din(DUTY4, 'FQ24', [Q.fq, Q.rail - 0.051], { scale: 1, text: 'FQ24 · 冷冻泵 1#、2#', labelAt: [0, 0.15, 0.1] });
  q4.position.z = 0;
  tagLib(q4, 'q4', [M]);
  q4.userData.libOnly = true;
  const Q_TO = [[Q.fq, Q.rail - 0.048, 0.03]];
  // 75W开关电源（11-12 只用产品库 30W / 75W 两款：给 FQ24 供电的柜子一个 75W，不再分 50W / 120W），和 FQ24 一样 1 倍
  const q75 = psu(D4I, [Q.psu, Q.rail, 0], { watt: 75, scale: 1, key: 'q4', schemes: [M], to: Q_TO });
  if (q75.tag) q75.tag.position.set(0, -q75.h / 2 - 0.055, 0.08); // 牌子放电源下面（上面是 FQ24 的牌）
  // ⑥ 水泵多了，FQ24 跟着多：下排导轨左段再画 3 个（每 2 台泵一个，最多 4 个 = 8 台泵）
  const q4More = [-0.08, -0.16, -0.24].map((x) => {
    const g = new THREE.Group();
    g.position.set(x, Q.rail - 0.051, 0);
    g.add(X.product('FQ24', 1));
    g.visible = false;
    D4I.add(g);
    return g;
  });
  // 220V 取自柜里原有的 X1 端子排；FQ24 的 485 线在柜里沿 X1 右边上去、手拉手接两台变频器的 485 口
  const O485 = [[0.2, Q.rail + 0.053, ZD], [0.2, 1.22, ZD], [0.2, 1.22, 0.124], [0.155, 1.22, 0.124], [0.155, 1.315, 0.124], [-0.155, 1.315, 0.124]];
  item('q4w', [M], pipe(D4I, [[Q.psu - 0.008, Q.rail + 0.08, 0.045], [Q.psu - 0.008, 0.905, 0.045]], 0.004, '#2b2f33'), pipe(DUTY4.g, O485, 0.004, GREEN));
  const q485 = pulse(DUTY4.g, path(O485), { color: DOT, r: 0.008 });
  // ② 下排导轨的空位：半透明绿框 + 牌子
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.07), new THREE.MeshBasicMaterial({ color: '#35c46a', transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false }));
  slot.position.set(0.19, Q.rail, 0.036);
  D4I.add(slot);
  const slotTag = X.tag(D4I, '已有：下排导轨有空位', [0.19, 0.53, 0.1], TG);
  item('q4spot', [M], slot, slotTag);

  // ---------- 主机控制柜（客户原有）：WTEE 三通转换器、原来接 DDC 的 485 线、门上的屏 ----------
  const CH = W01.map((w, i) => {
    const cc = w.cc, ctl = w.ctl, n = i + 1, zp = cc.inside.position.z, zb = ctl.labelAt.port[2] - 0.03, h = cc.h;
    const EX = -0.17, TOP = h + 0.02, zw = zp + 0.037; // 走在线槽盖外面（0.03 会埋进线槽里看不见）
    const p0 = ctl.rs485.getPoint(0); // W01P 的 485 端子
    // 原来：主控板 485 口 → 竖线槽 → 上线槽 → 柜顶出去（接原有集控箱）
    item(() => !has(`wt${n}`), [M], pipe(cc.g, [[-0.065, 0.333, zb + 0.006], [-0.05, 0.333, zb + 0.006], [-0.05, 0.333, zw], [-0.043, 0.333, zw], [-0.043, 0.41, zw], [EX, 0.41, zw], [EX, TOP, zw]], 0.0024, OLD));
    // 装 WTEE 以后：主控板 485 → WTEE（绿）；W01P → WTEE（绿）；WTEE → 原来那根去原有集控箱的线（深色）
    // WTEE 放在电流模块板（右边到 x 0.112）和 W01P（x 0.149～0.181）中间的空当里，0.6 倍（32 × 49 mm）；柜子只有 0.46 m 宽，别处放不下（11-10 量过）
    const WX = 0.13, WY = 0.345, T = wtee(cc.g, [WX, WY, zp], 0.6, `${n}#`), WB = WY - T.H / 2 - 0.006, WT = WY + T.H / 2;
    const A = [[-0.065, 0.338, zb + 0.006], [-0.036, 0.338, zb + 0.006], [-0.036, 0.338, zp + 0.036], [-0.036, 0.19, zp + 0.036], [WX - 0.007, 0.19, zp + 0.036], [WX - 0.007, WB, zp + 0.036], [WX - 0.007, WB, zp + 0.016]];
    const B = [[p0.x, p0.y, p0.z], [p0.x, 0.19, p0.z], [p0.x, 0.19, zp + 0.042], [WX + 0.007, 0.19, zp + 0.042], [WX + 0.007, WB, zp + 0.042], [WX + 0.007, WB, zp + 0.016]];
    item(`wt${n}`, [M], T.g, pipe(cc.g, A, 0.0022, GREEN), pipe(cc.g, B, 0.0022, GREEN),
      pipe(cc.g, [[WX, WT, zp + 0.01], [WX, 0.41, zp + 0.01], [WX, 0.41, zw], [EX, 0.41, zw], [EX, TOP, zw]], 0.0024, OLD));
    const hand = pulse(cc.g, path([...B, ...A.slice().reverse()]), { color: DOT, r: 0.005 }); // 485 光点：W01P → WTEE → 主控板
    const scr = doorScreen(cc.pivot, { w: cc.w, h: cc.h });
    item(() => true, [M], scr.mesh);
    return { cc, n, on: w.C.on, scr, hand, exit: new V3(...V(cc, [EX, TOP, zw])) };
  });
  item(() => (LIB.stage === 3 && isOld() && tourI() === 0) || (LIB.stage === 4 && LIB.anim.has('wt1')), [M], X.tag(c1.g, '<b>WTEE 三通转换器</b>（待核）<br>主控板 485 同时接原有集控和 W01P', [0.1, -0.1, c1.d / 2 + 0.06], `${TG} tag-note`)); // 柜子下方（放柜里右上角会被右侧面板切掉）
  // ③ W01P 配套牌、说明牌只在看主机柜那一段出（lib-a 的 rule / rec 整块都在，看别处时露在画面边上）
  for (const c of CH) item(() => LIB.stage === 3 && isOld() && tourI() === 0, [M], X.tag(c.cc.g, '<b>W01P × 1</b> + <b>30W开关电源 × 1</b> · 每台主机一套', [0, c.cc.h + 0.42, 0], `${TG} tag-rule`));
  item(() => LIB.stage === 3 && isOld() && tourI() === 0, [M], X.tag(c1.g, '<b>W01P 水机控制器</b><br>装进原有主机控制柜 · 读运行数据<br>远程改出水温度 · 自带 4G 上云<br>30W开关电源供 24V', [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3], `${TG} tag-note tag-rec`));

  // ---------- 柜外的线（不归楼的组；世界坐标） ----------
  const G = new THREE.Group();
  G.userData.campusSkip = true;
  G.userData.lib = [M];
  world.add(G);
  // 原有 485 总线：原有集控箱 → 2#、1# 主机控制柜（顶上 3.62 m 走，到柜子正上方往下）
  const YB = 3.62, ZB = CH[0].exit.z, b0 = top(-0.2);
  const busPts = [b0.toArray(), [b0.x, YB, b0.z], [b0.x, YB, ZB], [CH[0].exit.x, YB, ZB], CH[0].exit.toArray()];
  const bus = [pipe(G, busPts, WIRE_R, OLD), pipe(G, [[CH[1].exit.x, YB, ZB], CH[1].exit.toArray()], WIRE_R, OLD)];
  item(() => LIB.stage !== 6 && !has('f485'), [M], ...bus); // 方式二改线以后，这根换成 主机 → 飞奕集控箱 → 原有集控箱
  // 原有控制线：原有集控箱 → 4# 柜（两台变频器）
  const k0 = top(0.29), D4 = new V3(...V(DUTY4, [0, DUTY4.h + 0.02, 0])); // 4# 柜顶正中
  const ctlPts = [k0.toArray(), [k0.x, 2.5, k0.z], [k0.x, 2.5, D4.z], [D4.x, 2.5, D4.z], D4.toArray()];
  item(() => true, [M], pipe(G, ctlPts, WIRE_R, OLD));
  // 方式一：总管两支温度传感器 → 4# 柜（绿，总管 → 顶板 → 4# 柜顶北头 → 沿柜里右边下来 → FQ24 顶上；接法待核）
  const QIN = { CS: 0.4, EV: 0.412 };
  const sens = ['CS', 'EV'].filter((k) => HDR?.[k]).map((k) => {
    const e = HDR[k].exit, zw = 1.09 - QIN[k], dx = k === 'CS' ? 0.012 : 0.022; // 4# 柜局部 x → 世界 z = 1.09 - x
    const pts = [[e[0], e[1], e[2]], [e[0], 3.55, e[2]], [e[0], 3.55, zw], [AX0 + 0.16, 3.55, zw], [AX0 + 0.16, 2.22, zw]];
    item(k === 'CS' ? 'q4cs' : 'q4ev', [M], pipe(G, pts, WIRE_R, GREEN), pipe(DUTY4.g, [[QIN[k], 2.2, -0.165], [QIN[k], 0.8, -0.165], [QIN[k], 0.8, ZD], [Q.fq + dx, 0.8, ZD], [Q.fq + dx, Q.rail + 0.053, ZD]], 0.004, GREEN));
    return pulse(G, path(pts), { color: DOT, r: 0.035 });
  });

  // ---------- 方式二「新加飞奕箱」：配电室西墙、原有集控箱南边新挂飞奕集控箱（门朝东，门上贴飞奕标），产品全装在里面；客户原有的柜子只改线 ----------
  // 箱子坐标：局部 x → 往北（朝原有集控箱、4# 柜那边），z → 往东
  // 11-10 15:29 用户截图：「紧凑一些放置」——箱子从 0.7 × 0.9 缩到 0.5 × 0.64，产品挨着排：
  //   上排导轨南头（画面左边）开关电源（给 FQ24 供电），再往北一套套 30W开关电源 + W01P（每台主机一套，电源在 W01P 左边，1# 在左；11-12 用户定）；
  //   中排 WTEE 正对着各自的 W01P；下排 FQ24（每 2 台泵一个）在开关电源正下方，24V 线短；⑥ 多出来的往北（右）排。
  //   上排右头（x 0.215 起）是主机来的 485 线下来的地方，一套 30W + W01P 占 0.086，所以箱里最多画 4 套，主机再多只进清单（画面上出一块「另有 n 台」的牌子）。
  //   11-12 大脑走查：导轨上原来只隔 1.3 mm（不叠），但 W01P（深 95 mm）比 30W（深 64 mm）厚，斜着看 W01P 挡住 30W 右半截。
  //   改成 30W 和 W01P 之间空 10 mm、两套之间空 8 mm（箱子不加宽、产品不缩）；看箱子里面的镜头左右偏不超过约 12°，31 mm 的厚度差最多挡 7 mm，挡不到 30W
  //   箱子局部 x → 往北（+x 是挨着原有集控箱、4# 柜那一头，门铰链在南头）；产品（din）底边在导轨上、往上长：W01P 高约 0.15、宽 0.03，FQ24 高约 0.09、宽 0.064（11-10 量过）。
  //   箱顶出线口（南 → 北）：FQ24 去 4# 柜的 485、去原有集控箱的 485、220V、两支温度传感器、两根天线、两台主机来的 485。牌子都放在右边（北头）空着的地方。
  const FB_W = 0.5, FB_H = 0.64, R1 = 0.42, R2 = 0.245, R3 = 0.08;
  const FB = X.cabinet({ at: [AX0 + 0.11, 2.0 - FB_H, 2.75], rotY: Math.PI / 2, w: FB_W, h: FB_H, d: 0.22, plate: ['飞奕', '集控箱'], name: '飞奕集控箱（新加）', near: true, fly: true, rails: [R1, R2 - 0.015, R3] }); // 箱顶和原有集控箱齐平（2.0 m）
  FB.g.userData.lib = [M];
  door('fbox', FB);
  item('fbox', [M], FB.g);
  const FI = FB.inside; // 安装板坐标：x -0.25～0.25（+x 往北）、y 离箱底、z 离安装板
  const ftop = (lx) => new V3(...V(FB, [lx, FB.h + 0.02, -0.04])); // 箱顶出线口（世界坐标）
  const FB_MAX = 4, F30_DX = 0.0441; // 箱里最多画几套 W01P + 30W；30W开关电源中心在 W01P 中心左边多少（1.1 倍实测：W01P 宽 29.7 mm、30W 宽 38.5 mm，中间空 10 mm）
  // 第一套的 30W 左边在 x -0.13（离 75W 右边 4 cm，中间走温度传感器的两根线），一套 78 mm、两套之间空 8 mm：第 4 套 W01P 右边到 0.207，离 485 线 8 mm
  const FW_X = (k) => -0.0667 + k * 0.0862, FT_X = FW_X, F30_X = (k) => FW_X(k) - F30_DX, FQ_X = (j) => -0.17 + j * 0.072, PS_X = -0.19, PS_Y = R1 + 0.07;
  const WT_Y = R2 + 0.015, WT_S = 0.7, WT_H = 0.082 * WT_S; // WTEE 中心高、高度
  const fwPiece = (k) => {
    const g = k === 0 ? X.din(FB, 'W01P', [FW_X(0), R1], { scale: 1.1, text: 'W01P × 2 · 1#、2# 主机', labelAt: [0.18, 0.09, 0.1] }) : X.piece('W01P', FI);
    if (k > 0) g.position.set(FW_X(k), R1, 0.012), g.add(X.product('W01P', 1.1));
    tagLib(g, 'fw', [M]);
    Object.assign(g.userData, { libOnly: true, lift: 0.12 });
    return g;
  };
  [0, 1].forEach(fwPiece);
  // 30W开关电源：每台 W01P 左边一个（跟着 W01P 那一步出现），红黑 24V 线接 W01P 顶上
  const W_TOP = R1 + 0.135 * 1.1;
  [0, 1].forEach((k) => psu30(FB, [F30_X(k), R1], { scale: 1.1, key: 'fw', schemes: [M], to: [FW_X(k), W_TOP], label: k === 0 ? '30W开关电源 × 2 · 每台 W01P 一个' : false }));
  const fT = [0, 1].map((k) => wtee(FI, [FT_X(k), WT_Y, 0.012], WT_S, `${k + 1}#`));
  const fwTag = X.tag(FI, 'WTEE 三通转换器 × 2（待核）', [FT_X(1) + 0.15, WT_Y, 0.09], 'tag tag-dim tag-lib');
  item('fw', [M], ...fT.map((t) => t.g), fwTag);
  const ffq = X.din(FB, 'FQ24', [FQ_X(0), R3], { scale: 0.9, text: 'FQ24 · 冷冻泵 1#、2#', labelAt: [0.16, 0.045, 0.1] });
  tagLib(ffq, 'ff', [M]);
  Object.assign(ffq.userData, { libOnly: true, lift: 0.12 });
  const FPS_TO = [[FQ_X(0), R3 + 0.088, 0.03]]; // 24V 只接 FQ24（顶上端子）；W01P 各有自己的 30W开关电源（11-12）
  const f75 = psu(FI, [PS_X, PS_Y, 0], { watt: 75, scale: 1.1, key: 'ff', schemes: [M], to: FPS_TO }); // 75W开关电源：给 FQ24 供电（和 W01P 一样 1.1 倍）
  if (f75.tag) f75.tag.position.set(0.04, f75.h / 2 + 0.03, 0.12); // 牌子放在电源头顶、箱顶下沿
  // ⑥ 多出来的：W01P、WTEE 按主机台数（第 3～8 个，往北排），FQ24 按水泵台数（第 2～4 个）
  const extra = (model, x, y, sc) => { const g = new THREE.Group(); g.position.set(x, y, 0.012); g.add(X.product(model, sc)); g.visible = false; FI.add(g); return g; };
  const fWMore = Array.from({ length: FB_MAX - 2 }, (_, j) => extra('W01P', FW_X(j + 2), R1, 1.1));
  const fTMore = Array.from({ length: FB_MAX - 2 }, (_, j) => { const t = wtee(FI, [FT_X(j + 2), WT_Y, 0.012], WT_S, `${j + 3}#`); t.g.visible = false; return t.g; });
  const f30More = Array.from({ length: FB_MAX - 2 }, (_, j) => { // 多出来的 W01P 各配一个 30W开关电源 + 24V 线
    const k = j + 2, x = F30_X(k), top = R1 + P30.h * 1.1, up = W_TOP + 0.012, g = extra('30W开关电源', x, R1, 1.1);
    for (const [col, dx, dz] of [['#d8322b', -0.005, 0.04], ['#1d1f22', 0.005, 0.046]]) g.add(pipe(g, [[dx, top - R1, dz - 0.012], [dx, up - R1 + (dx > 0 ? 0.004 : 0), dz - 0.012], [FW_X(k) - x + dx * 0.8, up - R1 + (dx > 0 ? 0.004 : 0), dz - 0.012], [FW_X(k) - x + dx * 0.8, W_TOP - R1, dz - 0.012]], 0.0018, col));
    return g;
  });
  const fMore = X.tag(FI, '', [0.12, R2 - 0.075, 0.1], 'tag tag-dim tag-lib'); // 主机比箱里画得下的多：「另有 n 台」。次要牌（走近了才出）：⑤ 全景里箱子头上的牌已经写了台数
  const fFqMore = Array.from({ length: 3 }, (_, j) => extra('FQ24', FQ_X(j + 1), R3, 0.9));
  // 220V：从旁边 4# 柜（配电柜）柜顶引出，沿墙上方走到飞奕集控箱顶，正对开关电源进箱
  const p4 = new V3(...V(DUTY4, [-0.4, DUTY4.h + 0.02, -0.2])), fp = ftop(PS_X);
  item('fpow', [M], pipe(G, [p4.toArray(), [p4.x, 2.3, p4.z], [p4.x, 2.3, fp.z], [fp.x, 2.3, fp.z], fp.toArray()], WIRE_R, '#4a4f55'),
    pipe(FI, [[PS_X, FB_H, 0.06], [PS_X, PS_Y + 0.1, 0.06]], 0.003, '#4a4f55'),
    X.tag(world, '220V · 从旁边 4# 柜引来', [AX0 + 0.3, 2.45, (p4.z + fp.z) / 2], 'tag tag-dim tag-lib'));
  // 485 改线：两台主机控制柜顶 → 沿顶板 → 飞奕集控箱北上角进箱，沿北壁下来接 WTEE 顶上；W01P 底下 → 正下方 WTEE；
  //   WTEE 底下另一路 → 往南沿箱子南壁上去 → 出箱顶 → 原有集控箱（原来那根总线收起）
  const WT_TOP = WT_Y + WT_H / 2, WT_BOT = WT_Y - WT_H / 2;
  const f485 = CH.map((c, i) => {
    const lx = 0.215 + 0.012 * i, t = ftop(lx), Y = 3.46 + 0.04 * i, e = c.exit;
    const pts = [e.toArray(), [e.x, Y, e.z], [e.x, Y, t.z], [t.x, Y, t.z], t.toArray()];
    const wx = FT_X(i), zz = 0.07 + 0.006 * i, yy = R1 - 0.05 + 0.01 * i, ux = -0.232 - 0.006 * i, uy = WT_BOT - 0.022 - 0.007 * i;
    item(() => has('f485') && LIB.stage !== 6, [M], pipe(G, pts, WIRE_R, GREEN));
    item('f485', [M],
      pipe(FI, [[lx, FB_H, zz], [lx, yy, zz], [wx + 0.008, yy, zz], [wx + 0.008, WT_TOP, 0.03]], 0.0022, GREEN), // 主机来的 → WTEE
      pipe(FI, [[wx - 0.008, R1 - 0.004, 0.045], [wx - 0.008, WT_TOP, 0.03]], 0.0022, GREEN), // W01P → 正下方的 WTEE
      pipe(FI, [[wx, WT_BOT, 0.03], [wx, uy, 0.05], [ux, uy, 0.05], [ux, FB_H, 0.05]], 0.0022, GREEN)); // WTEE → 出箱顶去原有集控箱
    return { pts, dot: pulse(G, path([...pts].reverse()), { color: DOT, r: 0.035 }) }; // 光点：飞奕集控箱 → 主机
  });
  { const t = ftop(-0.235), b = top(-0.2);
    item('f485', [M], pipe(G, [t.toArray(), [t.x, 3.3, t.z], [b.x, 3.3, t.z], [b.x, 3.3, b.z], b.toArray()], WIRE_R, GREEN)); }
  // FQ24 的 485 线：FQ24 底下 → 往南贴着箱子南壁上去 → 出箱顶 → 墙上方 → 4# 柜顶 → 进柜手拉手接两台变频器的 485 口（原有集控箱去 4# 柜的控制线不动）
  const fv = ftop(-0.245), v4 = new V3(...V(DUTY4, [0.25, DUTY4.h + 0.02, 0.124]));
  const fVfdOut = [fv.toArray(), [fv.x, 2.55, fv.z], [v4.x, 2.55, fv.z], [v4.x, 2.55, v4.z], v4.toArray()];
  item('fvfd', [M], pipe(G, fVfdOut, WIRE_R, GREEN),
    pipe(FI, [[FQ_X(0), R3 + 0.004, 0.04], [FQ_X(0), R3 - 0.025, 0.04], [-0.245, R3 - 0.025, 0.06], [-0.245, FB_H, 0.06]], 0.0022, GREEN),
    pipe(DUTY4.g, [[0.25, DUTY4.h, 0.124], [0.25, 1.315, 0.124], [-0.155, 1.315, 0.124]], 0.004, GREEN));
  const fToVfd = pulse(G, path(fVfdOut), { color: DOT, r: 0.035 });
  // 总管两支温度传感器 → 飞奕集控箱：从 W01P 和开关电源中间的空当下来，接 FQ24 顶上的端子
  const fSens = [['CS', -0.148, 3.38, 'fcs'], ['EV', -0.16, 3.42, 'fev']].filter(([k]) => HDR?.[k]).map(([k, lx, y, key]) => {
    const [ex, ey, ez] = HDR[k].exit, t = ftop(lx), dx = k === 'EV' ? 0.014 : -0.014, yy = R3 + 0.115 + (k === 'EV' ? 0.008 : 0);
    const pts = [[ex, ey, ez], [ex, y, ez], [ex, y, t.z], [t.x, y, t.z], t.toArray()];
    item(key, [M], pipe(G, pts, WIRE_R, GREEN), pipe(FI, [[lx, FB_H, 0.085], [lx, yy, 0.085], [FQ_X(0) + dx, yy, 0.085], [FQ_X(0) + dx, R3 + 0.088, 0.04]], 0.0022, GREEN));
    return pulse(G, path(pts), { color: DOT, r: 0.035 });
  });
  // 箱顶两根 4G 吸盘天线（两台 W01P 各一根），天线线从 W01P 顶上直接往上出箱顶
  const fAnt = [0, 1].map((k) => {
    const lx = FW_X(k), b = new V3(...V(FB, [lx, FB.h, -0.02]));
    const tip = new THREE.Object3D();
    tip.position.set(b.x, b.y + 0.2, b.z);
    SIG.add(tip);
    item('fant', [M], cyl(world, 0.008, 0.2, [b.x, b.y + 0.1, b.z], MAT.dark, { segments: 8 }), pipe(FI, [[lx, R1 + 0.15, 0.03], [lx, FB_H, 0.03]], 0.0016, '#1d1f22'));
    return { tip, wv: waves(SIG, tip.position.toArray(), { size: 0.3 }), up: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.8, dots: 4, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 }), dn: link(SIG, CLOUDV, tip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }) };
  });
  // ② 西墙上预留新箱子的位置：绿色虚线框 + 牌子（箱子挂上以后就不画了）。框画在箱子背板的位置（和箱子同一个朝向）
  {
    const g = new THREE.Group(), MF = new THREE.MeshBasicMaterial({ color: '#35c46a', transparent: true, opacity: 0.85, depthWrite: false });
    FB.g.updateMatrixWorld(true);
    g.position.copy(FB.g.position);
    g.quaternion.copy(FB.g.quaternion);
    const zb = -FB.d / 2 + 0.006;
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) / 10;
      const hw = FB_W / 2;
      for (const [x, y, w, h] of [[-hw + u * FB_W, FB_H, 0.035, 0.012], [-hw + u * FB_W, 0, 0.035, 0.012], [-hw, u * FB_H, 0.012, 0.04], [hw, u * FB_H, 0.012, 0.04]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MF);
        m.position.set(x, y, zb);
        g.add(m);
      }
    }
    G.add(g);
    const c = FB.g.position;
    item(() => has('fspot') && !has('fbox'), [M], g, X.tag(world, '<b>预留</b> · 新加的飞奕集控箱挂这里<br>墙上有位置 · 旁边 4# 柜有 220V', [AX0 + 0.1, c.y + FB_H + 0.25, c.z], `${TG} tag-note`));
  }

  // ---------- 牌子 ----------
  const PZ = CHWP[0].g.position.z;
  const hzAt = [CHWP[0].gx - 0.8, 1.2, PZ + 0.35], dtAt = [-3.7, 3.45, HDR?.CS?.exit?.[2] ?? 0.55];
  // ①
  item(() => has('ddc1') && tourI() === 0, [M], X.tag(DDC.g, '<b>原有集控箱 · DDC</b><br>现在管着主机、水泵<br>只按固定设定跑', [0, DDC.h + 0.62, 0.12], `${TG} tag-note`));
  item('a4rooms', [M], ...ROOMS.map((r, i) => X.tag(world, `${i + 3}F 客房 <b>24.5 ℃</b> · 已经够凉，没人看得到`, r.at, `${TG} tag-warn`)));
  const pumpNow = (t) => () => (LIB.stage === 1 && tourI() === 3) || (S5() && LIB.fxT >= T_PUMP && LIB.fxT < t);
  const after = (t) => () => S5() && LIB.fxT >= t;
  item(pumpNow(T_HZ), [M], X.tag(world, '冷冻泵 1#、2# <b>50 Hz（满转）</b>', hzAt, TG));
  item(after(T_HZ), [M], X.tag(world, '冷冻泵 1#、2# <b>40 Hz ↓</b>', hzAt, `${TG} tag-cmd`));
  item(() => S5() && LIB.fxT >= T_PUMP && LIB.fxT < T_DT, [M], X.tag(world, '冷冻水供 / 回水温差 <b>2.5 ℃</b>', dtAt, TG));
  item(after(T_DT), [M], X.tag(world, '冷冻水供 / 回水温差 <b>4.5 ℃</b>', dtAt, `${TG} tag-cmd`));
  // ②
  item('pre485', [M], X.tag(c1.g, '这根 485 线原来就接到原有集控箱', [-0.17, c1.h + 0.12, c1.inside.position.z + 0.03], TG));
  const swAt = V(DUTY4, [0, 0.98, DUTY4.d / 2 + 0.12]);
  item(() => has('presw') && !(LIB.stage === 2 && tourI() !== 1), [M], X.tag(world, '<b>已有：每台变频器一个转换开关</b><br>手动 = 本地 · 自动 = 远程 · 本地优先级最高', swAt, `${TG} tag-note`));
  // ③
  const seg3 = (i) => () => LIB.stage === 3 && tourI() === i;
  const REC_Q4 = [0.62, 1.0, 0.3]; // 4# 柜北侧外面（柜子局部 x 往北）
  const seg3o = (i) => () => seg3(i)() && isOld(), seg3n = (i) => () => seg3(i)() && isNew();
  item(seg3o(1), [M], X.tag(DUTY4.g, '<b>FQ24 × 1</b> · 每 2 台水泵一个（冷冻泵 1#、2#）', [0.19, 0.42, 0.3], `${TG} tag-rule`));
  item(seg3o(1), [M], X.tag(DUTY4.g, '<b>装进配电室 4# 柜</b>（客户原有的变频器柜）<br>FQ24 + 开关电源 · 不另加箱子 · 不贴飞奕标<br>原有集控箱不动', REC_Q4, `${TG} tag-note tag-rec`));
  const csAt = () => (HDR?.CS?.g ? HDR.CS.g.getWorldPosition(new V3()) : new V3(-5.0, 3.0, 0.55));
  const evAt = () => (HDR?.EV?.g ? HDR.EV.g.getWorldPosition(new V3()) : new V3(-8.0, 3.0, 3.1));
  { const c = csAt();
    item(seg3(3), [M], X.tag(world, '<b>温度传感器 × 2</b> · 每个水系统一套（进、回各 1 支）', [c.x, c.y + 1.05, c.z], `${TG} tag-rule`)); // 11-12 从 0.85 抬高：窄框里贴着下面的说明牌
    item(seg3o(3), [M], X.tag(world, '<b>温度传感器</b>（进回水温度 + 变送器）<br>插在冷冻水供、回水总管上<br>线拉到配电室 4# 柜接 FQ24（接法待核）', [c.x + 1.3, c.y + 0.45, c.z], `${TG} tag-note tag-rec`));
    item(seg3n(3), [M], X.tag(world, '<b>温度传感器</b>（进回水温度 + 变送器）<br>插在冷冻水供、回水总管上<br>线拉到飞奕集控箱接 FQ24（接法待核）', [c.x + 1.3, c.y + 0.45, c.z], `${TG} tag-note tag-rec`)); }
  // 方式二 ③：第 1 站飞奕集控箱（配套牌 + 说明牌），第 2 站主机控制柜（不装东西，只改线）
  const REC_FB = [-0.8, 0.45, 0.35]; // 箱子南边（门往南开，牌子再往南让开门）
  item(seg3n(0), [M], X.tag(FB.g, '<b>W01P + 30W开关电源 × 2</b> · 每台主机一套　<b>FQ24 × 1</b> · 每 2 台水泵一个', [0, FB.h + 0.32, 0.1], `${TG} tag-rule`));
  item(seg3n(0), [M], X.tag(FB.g, '<b>新加的飞奕集控箱</b> · 门上贴飞奕标<br>W01P + 30W开关电源、FQ24、75W开关电源装在里面<br>客户原有的柜子不装东西，只改线', REC_FB, `${TG} tag-note tag-rec`));
  item(seg3n(1), [M], X.tag(c1.g, '<b>原有主机控制柜 · 不装东西</b><br>主控板 485 线改拉到飞奕集控箱', [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3], `${TG} tag-note tag-rec`));
  // ⑤
  const tSw = X.tag(world, '', swAt, TG);
  const CLOUD5 = [-7.3, 2.75, 0.3]; // ⑤ 云平台：B1 里 1# 主机东边、顶板下面（放楼外取景太远，主机柜门上的屏看不清）
  const CLOUD5B = [-12.2, 3.0, 0.9]; // 方式二 ⑤ 云平台：两台主机中间偏东，飞奕集控箱（配电室西墙）和 1# 主机都在画面里
  item(() => S5() && isOld() && LIB.fxT >= T_DN - 0.2 && LIB.fxT < T_SEG2, [M], X.tag(world, '3F、4F 客房实测 <b>24.5 ℃</b> · 已经够凉', [CLOUD5[0], CLOUD5[1] + 0.7, CLOUD5[2]], TG));
  item(() => S5() && isNew() && LIB.fxT >= T_DN - 0.2 && LIB.fxT < T_SEG2, [M], X.tag(world, '3F、4F 客房实测 <b>24.5 ℃</b> · 已经够凉', [CLOUD5B[0], CLOUD5B[1] + 0.7, CLOUD5B[2]], TG));
  item(() => S5() && isNew() && LIB.fxT >= T_DN + 0.4 && LIB.fxT < T_SEG2, [M], X.tag(FB.g, '云平台 → 飞奕集控箱 W01P → 485 → 主机主控板', [0, FB.h + 0.45, 0.1], `${TG} tag-cmd`));
  item(() => S5() && LIB.fxT >= T_CMD && LIB.fxT < T_SEG2, [M], X.tag(c1.g, 'W01P → 主控板：出水设定 <b>7 → 9 ℃</b>', [0, c1.h + 0.28, c1.d / 2 + 0.2], `${TG} tag-cmd`));
  item(() => LIB.stage === 1 && tourI() === 1, [M], X.tag(world, '1# 主机功率 <b>168 kW</b>', KW_AT, TG));
  const KW5 = [0, -0.1, c1.d / 2 + 0.18]; // ⑤ 功率牌：1# 主机控制柜下方（镜头对着柜门，KW_AT 在主机北头出画）
  item(() => S5() && tourI() === 1 && LIB.fxT < T_KW, [M], X.tag(c1.g, '1# 主机功率 <b>168 kW</b>', KW5, TG));
  item(() => S5() && tourI() === 1 && LIB.fxT >= T_KW, [M], X.tag(c1.g, '1# 主机功率 <b>151 kW ↓ 约 10%</b>', KW5, `${TG} tag-cmd`));
  item(() => S5() && isOld() && LIB.fxT >= T_VFD && tourI() === 2, [M], X.tag(world, '4# 柜里 FQ24 → 变频器：<b>50 → 40 Hz</b>', [AX0 + 1.3, 1.9, 1.09], `${TG} tag-cmd`));
  item(() => S5() && isNew() && LIB.fxT >= T_VFD && tourI() === 2, [M], X.tag(FB.g, 'FQ24 → 485 → 4# 柜变频器：<b>50 → 40 Hz</b>', [0, FB.h + 0.3, 0.1], `${TG} tag-cmd`));
  // ⑥
  // 11-12 首页嵌着框窄：两块牌子改成两行（原来一行太长，压着主机一排西头那台的牌子）、抬高到主机一排的牌子上面
  const t46 = X.tag(DUTY4.g, '', [0, DUTY4.h + 0.9, 0], `${TG} tag-rule`); // 方式一 ⑥：4# 柜头上
  const tFb6 = X.tag(FB.g, '', [0, FB.h + 0.9, 0.1], `${TG} tag-rule`);

  // ---------- 下发、通讯光点 ----------
  const down = W01.map((w) => link(SIG, CLOUDV, w.ctl.antennaTip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }));

  // ---------- ⑥：主机一排、典型房间一排、水泵一排、水系统 ----------
  const rooms = mountRooms(ctx, { modes: [M], count: () => LIB.qty?.rooms ?? 2 });
  // span：3、4 台时西头收到 -14.8（原来 -16.4，11-12 首页嵌着框窄：西头那台的牌子和配电室 4# 柜 / 飞奕集控箱的牌子挨在一起）；5 台以上照原来的范围（再收主机就挤在一起了）
  const row = mountRow(ctx, { modes: [M], inCab: isOld, span: () => ((LIB.qty?.chillers ?? 2) <= 4 ? [-5.2, -14.8] : [-5.2, -16.4]) }); // 方式二：复制的主机柜里不放 W01P（W01P 在飞奕集控箱里）
  const prow = pumpRow(ctx, { modes: [M] });
  const nSys = () => Math.max(1, Math.min(SYS_MAX, Math.round(Number(LIB.qty?.systems ?? 1))));
  const nFq = () => Math.ceil(prow.n() / 2);
  // 水系统 2～4：在水泵前面（z 6.4）各画一段供、回水管，各装一支温度传感器，线拉回原有集控箱。水系统 1 就是原来的冷冻水总管
  const SZ = 6.4, SX = (s) => CHWP[0].gx - 0.4 - 4.0 * (s - 1); // 间距 11-12 从 2.8 拉到 4.0 m（首页嵌着框窄，牌子叠）
  const SYS = Array.from({ length: SYS_MAX - 1 }, (_, j) => {
    const s = j + 2, x = SX(s - 1), g = new THREE.Group();
    g.userData.campusSkip = true;
    g.visible = false;
    world.add(g);
    for (const [dz, color] of [[-0.5, SUP], [0.5, RET]]) {
      pipe(g, [[x - 0.8, 0.95, SZ + dz], [x + 0.8, 0.95, SZ + dz]], 0.09, color);
      for (const xx of [x - 0.6, x + 0.6]) block(g, [xx - 0.025, 0, SZ + dz - 0.05], [xx + 0.025, 0.86, SZ + dz + 0.05], MAT.steel);
      const t = tempSensor(X, g, [x + 0.15, 1.04, SZ + dz]);
      const [ex, ey] = t.exit, tt = q4top(0.37 - 0.03 * j - (dz > 0 ? 0.012 : 0)), y = 3.4 - 0.04 * j + (dz > 0 ? 0.02 : 0);
      const wOld = pipe(g, [[ex, ey, SZ + dz], [ex, y, SZ + dz], [ex, y, tt.z], [tt.x, y, tt.z], tt.toArray()], WIRE_R, GREEN);
      const ft = ftop(0.03 + 0.012 * j + (dz > 0 ? 0.006 : 0)), y2 = 3.3 - 0.04 * j + (dz > 0 ? 0.02 : 0);
      const wNew = pipe(g, [[ex, ey, SZ + dz], [ex, y2, SZ + dz], [ex, y2, ft.z], [ft.x, y2, ft.z], ft.toArray()], WIRE_R, GREEN);
      (g.userData.wOld ??= []).push(wOld);
      (g.userData.wNew ??= []).push(wNew);
    }
    X.tag(g, `<b>水系统 ${s}</b><br>温度传感器 × 2`, [x, 1.4 + (j % 2) * 0.3, SZ], `${TG} tag-rule`); // 11-12 从 2.0 放低到管子上方（原来压着后面一排的「n# 变频」牌），改两行（窄一半）
    return g;
  });
  const tSys1 = X.tag(world, '<b>水系统 1</b> · 温度传感器 × 2', [csAt().x + 1.6, 4.5, csAt().z], `${TG} tag-rule`); // 11-12 往东、往上挪（原来在总管传感器正上方 3.9 m，主机多了正好落在主机一排东头的牌子中间）

  // ---------- 镜头 ----------
  VIEW.a4chl = () => ({ box: union(chlBox(0), chlBox(1), cabBox(CH[0].cc, 0.35), cabBox(CH[1].cc, 0.35)), dir: [1, 0.42, 0.62] });
  VIEW.a4ddc = () => ({ box: union(cabBox(DDC, 0.5), cabBox(DUTY4)), dir: [1, 0.36, 0.2] }); // ① 原有集控箱 + 北边的 4# 变频器柜（从东略偏南看：箱子在 4# 柜南边，偏北看会被 4# 柜挡住）
  VIEW.a4q4 = () => ({ box: union(ptBox(V(DUTY4, [0.19, 0.68, -0.22]), 0.2), ptBox(V(DUTY4, [0.17, 1.1, 0.2]), 0.08)), dir: [1, 0.2, 0.1], pad: 1.05 }); // 4# 柜下排导轨（从东略偏南看：在柜子北半边，偏北看会被北侧板挡住）
  VIEW.a4q4w = () => ({ box: union(ptBox(V(DUTY4, [0.12, 0.7, -0.22]), 0.2), ptBox(V(DUTY4, [0.0, 1.32, 0.12]), 0.2)), dir: [1, 0.18, 0.1] }); // 接线：下排导轨到上面两台变频器的 485 口
  VIEW.a4q4rec = () => ({ box: union(ptBox(V(DUTY4, [0.19, 0.6, -0.2]), 0.25), ptBox(V(DUTY4, REC_Q4), 0.28)), dir: [1, 0.2, 0.12] });
  VIEW.a4sw = () => { const a = V(DUTY4, [-0.32, 0.4, DUTY4.d / 2]), b = V(DUTY4, [0.32, 1.1, DUTY4.d / 2 + 0.05]); return { box: box3(a.map((v, i) => Math.min(v, b[i])), a.map((v, i) => Math.max(v, b[i]))), dir: [1, 0.18, 0.08] }; }; // 4# 柜门上两只转换开关
  VIEW.a4pumps = () => ({ box: union(box3([CHWP[2].gx - 0.9, 0, PZ - 0.9], [CHWP[0].gx + 0.9, 1.5, PZ + 0.9]), ptBox(hzAt, 0.25)), dir: [0.35, 0.45, 1] });
  VIEW.a4cs = () => { const c = csAt(); return { box: box3([c.x - 0.8, c.y - 0.5, c.z - 0.5], [c.x + 0.8, 3.75, c.z + 0.5]), dir: [0.3, 0.95, 1] }; };
  VIEW.a4ev = () => { const c = evAt(); return { box: box3([c.x - 0.8, c.y - 0.5, c.z - 0.5], [c.x + 0.8, 3.75, c.z + 0.5]), dir: [0.3, 0.45, 1] }; };
  VIEW.a4hdr3 = () => { const c = csAt(), e = evAt(); return { box: union(new THREE.Box3(c.clone().subScalar(0.5), c.clone().addScalar(0.5)), new THREE.Box3(e.clone().subScalar(0.5), e.clone().addScalar(0.5)), ptBox([c.x, c.y + 0.85, c.z], 0.2), ptBox([c.x + 1.3, c.y + 0.45, c.z], 0.4)), dir: [0.05, 0.6, 1] }; };
  for (const [k, fi] of [['a4rm3', 2], ['a4rm4', 3]]) VIEW[k] = () => ({ box: box3([-8.7, FLOORS[fi] + 0.85, -3.0], [-6.2, FLOORS[fi] + 2.3, -2.5]), dir: [0.12, 0.1, 1] });
  VIEW.a4sock = () => ({ box: box3([-9.0, FLOORS[2] + 0.8, -3.0], [-6.6, FLOORS[3] + 2.0, -2.5]), dir: [0.12, 0.1, 1] });
  VIEW.a4up4 = () => ({ box: union(cabBox(CH[0].cc, 0.3), cabBox(DDC, 0.3), ptBox(ROOMS[1].at, 0.5), ptBox(CLOUD5, 0.6)), dir: [0.3, 0.3, 1] }); // ④ 上云：主机、原有集控箱、客房、云
  VIEW.a4dn = () => ({ box: union(cabBox(CH[0].cc, 0.5), ptBox(V(c1, KW5), 0.12), ptBox(CLOUD5, 0.3)), dir: [1, 0.28, 0.3] }); // ⑤ 云平台 → 主机：柜门（门上的屏显示现在听谁的）、功率牌、云一起入画
  VIEW.a4wt = () => ({ box: union(ptBox(V(c1, [0.06, 0.3, c1.inside.position.z + 0.03]), 0.15), ptBox(V(c1, [0.1, -0.1, c1.d / 2 + 0.06]), 0.04)), dir: [1, 0.25, -0.3] }); // ④ WTEE 那一步：柜子右半边拉近
  VIEW.a4fx4 = () => ({ box: union(box3([CHWP[2].gx - 0.9, 0, PZ - 0.9], [CHWP[0].gx + 0.9, 1.5, PZ + 0.9]), cabBox(DUTY4, 0.4), ptBox(hzAt, 0.3), ptBox(dtAt, 0.3)), dir: [0.4, 0.62, 1] }); // ⑤ 温度 → 原有集控箱 → 变频器
  VIEW.a4pump5 = () => ({ box: union(box3([CHWP[2].gx - 0.9, 0, PZ - 0.9], [CHWP[0].gx + 0.9, 1.5, PZ + 0.9]), ptBox(hzAt, 0.3), ptBox(dtAt, 0.3)), dir: [0.35, 0.5, 1] }); // ⑤ 最后：水泵降频、温差回升
  const sysBox = () => { const n = nSys(); return n < 2 ? null : box3([SX(n - 1) - 1.0, 0, SZ - 0.7], [SX(1) + 1.0, 2.4, SZ + 0.7]); };
  const ctrlBox = (up) => (isOld() ? cabBox(DUTY4, up) : cabBox(FB, up)); // FQ24 在哪个柜子里
  VIEW.a4row6 = () => ({ box: union(row.view().box, prow.box(), ctrlBox(0.4)), dir: [0.2, 0.42, 1] });
  VIEW.a4pump6 = () => ({ box: union(prow.box(), ctrlBox(0.4), ...(sysBox() ? [sysBox()] : []), ptBox([csAt().x + 1.6, 4.5, csAt().z], 0.3)), dir: [0.2, 0.55, 1] }); // 最后一个框的是「水系统 1」牌（11-12 挪了位置，跟着改）
  // 方式二的镜头（飞奕集控箱在配电室西墙，门朝东、往南开：从东边、略偏北看）
  VIEW.a4fspot = () => ({ box: union(cabBox(FB, 0.3), cabBox(DDC, 0)), dir: [1, 0.22, -0.2] }); // ② 西墙预留位（箱子还没挂，按它的大小取景），北边是原有集控箱
  VIEW.a4fbox = () => ({ box: union(cabBox(FB, 0.25), cabBox(DDC, 0)), dir: [1, 0.22, -0.2] }); // ④ 挂箱：飞奕集控箱和旁边客户原有的集控箱一起入画
  VIEW.a4fboxIn = () => ({ box: cabBox(FB, 0.05), dir: [1, 0.08, -0.14], pad: 1.0 }); // 开着门往里看
  VIEW.a4fboxRec = () => ({ box: union(cabBox(FB, 0.4), ptBox(V(FB, REC_FB), 0.3)), dir: [1, 0.14, 0.05] });
  VIEW.a4f485 = () => ({ box: union(cabBox(FB, 0.3), cabBox(CH[1].cc, 0.3), box3([-19.9, 3.3, -1.0], [-14.0, 3.6, 2.9])), dir: [0.45, 0.75, 1] }); // ④ 主机 → 飞奕集控箱的 485 线（沿顶板）
  VIEW.a4fvfd = () => ({ box: union(cabBox(FB, 0.3), cabBox(DUTY4, 0.3)), dir: [1, 0.45, 0.25] }); // ④ FQ24 的 485：飞奕集控箱 → 4# 柜
  VIEW.a4fpow = () => ({ box: union(cabBox(FB, 0.1), box3(V(DUTY4, [-0.475, 1.7, -0.3]), V(DUTY4, [-0.2, 2.35, 0.1]))), dir: [1, 0.3, 0.1] }); // ④ 220V：4# 柜 → 飞奕集控箱
  VIEW.a4dn2 = () => ({ box: union(cabBox(FB, 0.4), cabBox(CH[0].cc, 0.5), cabBox(CH[1].cc, 0.2), ptBox(CLOUD5B, 0.5), ptBox(V(c1, KW5), 0.12)), dir: [0.2, 0.5, 1] }); // ⑤ 云 → 飞奕集控箱 → 两台主机
  VIEW.a4fx4b = () => ({ box: union(box3([CHWP[2].gx - 0.9, 0, PZ - 0.9], [CHWP[0].gx + 0.9, 1.5, PZ + 0.9]), cabBox(FB, 0.4), cabBox(DUTY4), ptBox(hzAt, 0.3), ptBox(dtAt, 0.3)), dir: [0.4, 0.62, 1] }); // ⑤ 温度 → 飞奕集控箱 → 变频器
  const ROOMS_CLOUD = [-13.5, FLOORS[3] + 3.5, -1.0];
  VIEW.rooms6 = () => ({ box: union(rooms.box(), ptBox(ROOMS_CLOUD, 0.7)), dir: [0.15, 0.2, 1] });

  const W01P_KEYS = ['rail1', 'w1', 'ant1', 'rail2', 'w2', 'ant2']; // 不用 w1w / w2w（那根是 W01P 直接接主控板，本条经 WTEE）
  const plan = {
    v2: true,
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: '主机 + 水泵',
    fxFlow: 0.8,
    roles: {
      W01P: '装进客户原有的主机控制柜，485 经 WTEE 三通和原有集控一起接主控板，按房间温度远程调出水温度；自带 4G 上云',
      '30W开关电源': '导轨电源，220V 转 24V，给 W01P 供电；每台主机一个：方式一装在主机控制柜里原来那个开关电源的位置，方式二在飞奕集控箱里每台 W01P 左边',
      '4G温湿度': '装在典型房间，测实际温湿度，4G 直接上云（插 220V 插座，适配器转 24V）',
      FQ24: '装进配电室 4# 柜（变频器柜）或新加的飞奕集控箱，经 485 接冷冻泵 1#、2# 的变频器，按供回水温差调水泵频率；每 2 台水泵一个',
      '温度传感器': '冷冻水供水、回水总管各一支，测温差（进回水温度 + 变送器），线拉回原有集控箱',
    },
    gap: 'WTEE 三通转换器原文没写（照 04 号「控制系统并存」画，待核，不进清单）；温度传感器怎么接进 FQ24、FQ24 怎么上云，原文没写，待核。',
    stages: {
      1: { say: '客户原有集控箱（DDC）管着主机和水泵：主机出水常年 7 ℃，冷冻泵一直 50 Hz 满转，客房其实已经够凉，没人知道。', keys: ['out7', 'a4rooms', 'ddc1'], doors: [], cam: 'a4ddc', quiet: true,
        tour: [{ label: '原有集控箱', cam: 'a4ddc', hold: 3.2 }, { label: '主机', cam: 'a4chl', hold: 3.0 }, { label: '客房', cam: 'rooms', hold: 3.0 }, { label: '水泵', cam: 'a4pumps' }] },
      2: { say: '这些能直接用：主机主控板 485 口（已经接到原有集控）、4# 柜门每台变频器一个转换开关、4# 柜里下排导轨有空位、客房有 220V 插座。', keys: ['has485', 'pre485', 'presw', 'q4spot', 'rsock'], doors: ['c1'],
        tour: [{ label: '主机 485 口', cam: 'in1', hold: 3.2 }, { label: '4# 柜门转换开关', cam: 'a4sw', hold: 3.2 }, { label: '4# 柜 · 下排导轨空位', cam: 'a4q4', hold: 3.2 }, { label: '客房插座', cam: 'a4sock' }] },
      3: { say: '我们的产品装进客户原有的柜子，不另加箱子、不贴飞奕标：主机控制柜里 W01P，配电室 4# 柜（变频器柜）里 FQ24，客房 4G 温湿度，总管温度传感器。原有集控箱不动。', keys: [...W01P_KEYS, 'wt1', 'wt2', 'q4', 'q4w', 'tCS', 'tEV', 'q4cs', 'q4ev', 'r1', 'r1p', 'r2', 'r2p', 'rrule', 'rrec'], doors: ['c1', 'c2', 'duty4'], cam: 'rec1', quiet: true,
        tour: [{ label: 'W01P · 主机控制柜', cam: 'rec1', hold: 3.4 }, { label: 'FQ24 · 配电室 4# 柜', cam: 'a4q4rec', hold: 3.4 }, { label: '4G 温湿度 · 客房', cam: 'a4rm3', hold: 3.0 }, { label: '温度传感器 · 总管', cam: 'a4hdr3' }] },
      4: { say: '跟着中上方「下一步」一步步装：先主机控制柜，再配电室 4# 柜、总管，最后客房、上云。', quiet: true, cloudScale: 2.0 },
      5: { say: '并存：转换开关打到远程 → 飞奕接管（原有集控保留做备用；打到本地，现场按钮优先）→ W01P 调高出水温度、FQ24 让水泵降频。', keys: ['cloud'], doors: [], cam: 'a4sw', fx: true, quiet: true, hideUplink: true, cloudAt: CLOUD5, cloudScale: 1.8,
        tour: [{ label: '4# 柜门 · 转换开关', cam: 'a4sw', hold: 99 }, { label: '主机 · 出水 7 → 9 ℃', cam: 'a4dn', hold: 99 }, { label: '温度 → 4# 柜 FQ24 → 变频器', cam: 'a4fx4', hold: 99 }, { label: '水泵 · 50 → 40 Hz', cam: 'a4pump5' }] },
      6: { say: '点 − / + 改台数：机房里的主机、水泵、水系统、客房跟着加减，配电室 4# 柜里的 FQ24 跟着变（75W开关电源一直 1 个），清单跟着变。', keys: ['cloud'], roomRow: true, doors: ['duty4'], cam: 'a4row6', row: true, quiet: true, hideUplink: true, cloudAt: row.cloud, cloudScale: 1.6 },
    },
    // 两种装法（plan-library.js 的 ways）：方式一的步骤就是原来 01-1 做的那 11 步；方式二另写，②③④⑤⑥ 按装法覆盖 stages 里的几项
    ways: [
      { key: 'old', name: '原有柜子里加装', steps: [
        { text: '打开 1# 主机控制柜（客户原有），主控板右边装一段导轨卡上 W01P；柜里原来那个开关电源的位置换成 30W开关电源（每台主机一套）', show: ['rail1', 'w1'], cam: 'in1', doors: ['c1'] },
        { text: '装 WTEE 三通转换器（待核）：主控板 485 口接 WTEE，原来去原有集控箱的 485 线改接到 WTEE，另一路接 W01P', show: ['wt1'], cam: 'a4wt', doors: ['c1'], hand: true },
        { text: '柜顶装 4G 吸盘天线，天线线接到 W01P；30W开关电源给 W01P 接上 24V，指示灯亮', show: ['ant1'], cam: 'top1', doors: ['c1'] },
        { text: '2# 主机同样装一套：导轨、W01P + 30W开关电源、WTEE、4G 天线', show: ['rail2', 'w2', 'wt2', 'ant2'], cam: 'in2', doors: ['c1', 'c2'] },
        { text: '打开配电室 4# 柜（客户原有，装着冷冻泵 1#、2# 的变频器），下排导轨空位卡上 FQ24 × 1（两台泵共用）和 75W开关电源；原有集控箱不动，不另加箱子', show: ['q4'], cam: 'a4q4', doors: ['duty4'] },
        { text: '接线：75W开关电源取柜里原有的 220V，出 24V 给 FQ24；FQ24 的 485 线在柜里手拉手接两台变频器的 485 口', show: ['q4w'], cam: 'a4q4w', doors: ['duty4'] },
        { text: '冷冻水供水总管装一支温度传感器，线拉到配电室 4# 柜，接 FQ24（接法待核）', show: ['tCS', 'q4cs'], cam: 'a4cs', doors: [] },
        { text: '冷冻水回水总管同样装一支（进、回各一支 = 一套）', show: ['tEV', 'q4ev'], cam: 'a4ev', doors: [] },
        { text: '3F 客房后墙 1.5 m 装一台 4G 温湿度，插 220V 插座（适配器转 24V），线顺墙接到温湿度出线口', show: ['r1', 'r1p'], cam: 'b2rm3', doors: [] },
        { text: '4F 客房同样装一台（每个典型房间一个）', show: ['r2', 'r2p'], cam: 'b2rm4', doors: [] },
        { text: '通电上云：W01P、4G 温湿度经 4G 连到飞奕云平台（FQ24 怎么上云，原文没写，待核）', show: ['cloud'], cam: 'upAll', doors: [] },
      ] },
      { key: 'new', name: '新加飞奕箱', steps: [
        { text: '配电室西墙、原有集控箱南边挂一个新的飞奕集控箱（门上贴飞奕标）。客户原有的主机控制柜、原有集控箱都不装东西，只改线', show: ['fbox'], cam: 'a4fbox', doors: [] },
        { text: '打开飞奕集控箱，上面导轨卡上 W01P + 30W开关电源 × 2 套（每台主机一套，电源在 W01P 左边），中间导轨卡上 WTEE 三通转换器 × 2（待核）', show: ['fw'], cam: 'a4fboxIn', doors: ['fbox'] },
        { text: '下面导轨卡上 FQ24 × 1（冷冻泵 1#、2# 共用），上面导轨最左边卡上 75W开关电源（给 FQ24 供电）', show: ['ff'], cam: 'a4fboxIn', doors: ['fbox'] },
        { text: '接电：220V 从旁边 4# 柜引过来，接 75W开关电源和两个 30W开关电源；75W 出 24V 接 FQ24，30W 各给一台 W01P', show: ['fpow'], cam: 'a4fpow', doors: ['fbox'] },
        { text: '改 485 线：两台主机控制柜里主控板的 485 线（原来接原有集控箱）改拉到飞奕集控箱，接 WTEE；WTEE 一路接 W01P，另一路接回原有集控箱', show: ['f485'], cam: 'a4f485', doors: ['fbox'], hand: true },
        { text: 'FQ24 的 485 线从飞奕集控箱拉到配电室 4# 柜，进柜手拉手接冷冻泵 1#、2# 两台变频器的 485 口（原有集控箱的线不动）', show: ['fvfd'], cam: 'a4fvfd', doors: ['fbox', 'duty4'] },
        { text: '冷冻水供水总管装一支温度传感器，线拉到飞奕集控箱，接 FQ24（接法待核）', show: ['tCS', 'fcs'], cam: 'a4cs', doors: [] },
        { text: '冷冻水回水总管同样装一支（进、回各一支 = 一套）', show: ['tEV', 'fev'], cam: 'a4ev', doors: [] },
        { text: '3F 客房后墙 1.5 m 装一台 4G 温湿度，插 220V 插座（适配器转 24V），线顺墙接到温湿度出线口', show: ['r1', 'r1p'], cam: 'b2rm3', doors: [] },
        { text: '4F 客房同样装一台（每个典型房间一个）', show: ['r2', 'r2p'], cam: 'b2rm4', doors: [] },
        { text: '飞奕集控箱顶装两根 4G 吸盘天线接 W01P，通电上云：W01P、4G 温湿度经 4G 连到飞奕云平台（FQ24 怎么上云，原文没写，待核）', show: ['fant', 'cloud'], cam: 'upAll', doors: [] },
      ], stages: {
        2: { say: '这些能直接用：主机主控板 485 口（已经接到原有集控）、4# 柜门每台变频器一个转换开关、客房 220V 插座；原有集控箱南边的墙上有位置挂一个新箱子，旁边 4# 柜有 220V。', keys: ['has485', 'pre485', 'presw', 'fspot', 'rsock'], doors: ['c1'],
          tour: [{ label: '主机 485 口', cam: 'in1', hold: 3.2 }, { label: '4# 柜门转换开关', cam: 'a4sw', hold: 3.2 }, { label: '原有集控箱旁边 · 新箱子的位置', cam: 'a4fspot', hold: 3.2 }, { label: '客房插座', cam: 'a4sock' }] },
        3: { say: '我们的产品全装进一个新加的飞奕集控箱（门上贴飞奕标）：W01P + 30W开关电源 × 2 套、FQ24、75W开关电源；客户原有的主机控制柜、原有集控箱不装东西，只改线。客房 4G 温湿度、总管温度传感器照装。',
          keys: ['fbox', 'fw', 'ff', 'fpow', 'f485', 'fvfd', 'tCS', 'tEV', 'fcs', 'fev', 'fant', 'r1', 'r1p', 'r2', 'r2p', 'rrule', 'rrec'], doors: ['fbox'], cam: 'a4fboxRec',
          tour: [{ label: '飞奕集控箱（新加）', cam: 'a4fboxRec', hold: 3.4 }, { label: '原有主机控制柜 · 只改线', cam: 'rec1', hold: 3.0 }, { label: '4G 温湿度 · 客房', cam: 'a4rm3', hold: 3.0 }, { label: '温度传感器 · 总管', cam: 'a4hdr3' }] },
        4: { say: '跟着中上方「下一步」一步步装：先挂飞奕集控箱、往箱里装产品、接电，再改 485 线和控制线，装总管温度传感器，最后客房、上云。' },
        5: { say: '并存：转换开关打到远程 → 飞奕接管（原有集控保留做备用）→ 飞奕集控箱里的 W01P 调高出水温度、FQ24 让水泵降频。', doors: ['fbox'], cloudAt: CLOUD5B,
          tour: [{ label: '4# 柜门 · 转换开关', cam: 'a4sw', hold: 99 }, { label: '主机 · 出水 7 → 9 ℃', cam: 'a4dn2', hold: 99 }, { label: '温度 → 飞奕集控箱 → 变频器', cam: 'a4fx4b', hold: 99 }, { label: '水泵 · 50 → 40 Hz', cam: 'a4pump5' }] },
        6: { say: '点 − / + 改台数：机房里的主机、水泵、水系统、客房跟着加减，飞奕集控箱里的 W01P + 30W开关电源、FQ24 跟着变（75W开关电源一直 1 个），清单跟着变。', doors: ['fbox'] },
      } },
    ],
    fx: { text: '并存：转换开关打到远程 → 飞奕接管（原有集控保留做备用；打到本地，现场按钮优先）→ W01P 把出水从 7 调到 9 ℃，FQ24 把冷冻泵从 50 降到 40 Hz', dur: DUR, screen: { out: '9.0 ℃', load: '52 %', hi: true } },
    calc: [
      { key: 'chillers', label: '主机台数', def: 2, min: 1, max: 8, cam: 'a4row6' },
      { key: 'rooms', label: '典型房间数', def: 2, min: 1, max: 8, cam: 'rooms6' },
      { key: 'pumps', label: '带变频器的水泵台数', def: 2, min: 1, max: 8, cam: 'a4pump6' },
      { key: 'systems', label: '水系统个数', def: 1, min: 1, max: 4, cam: 'a4pump6' },
    ],
    bom: (v, way) => {
      const f = Math.ceil(v.pumps / 2);
      if (way === 'new') { // 方式二：全装在一个飞奕集控箱里；W01P 各配一个 30W开关电源，箱子一个 75W开关电源给 FQ24 供电（11-12 只用这两款）
        return [
          ['W01P', v.chillers, '每台主机一个（装在新加的飞奕集控箱里）'],
          ['30W开关电源', v.chillers, '每台主机一个（给 W01P 供电）'],
          ['4G温湿度', v.rooms, '每个典型房间装一个'],
          ['FQ24', f, '每 2 台水泵一个（装在飞奕集控箱里）'],
          ['温度传感器', v.systems * 2, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）'],
          ['75W开关电源', 1, '每个装了 FQ24 的柜子一个（飞奕集控箱 1 个）'],
        ];
      }
      return [
        ['W01P', v.chillers, '每台主机一个（装进原有主机控制柜）'],
        ['30W开关电源', v.chillers, '每台主机一个（给 W01P 供电）'],
        ['4G温湿度', v.rooms, '每个典型房间装一个'],
        ['FQ24', f, '每 2 台水泵一个（装进配电室 4# 柜）'],
        ['温度传感器', v.systems * 2, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）'],
        ['75W开关电源', 1, '每个装了 FQ24 的柜子一个（配电室 4# 柜 1 个）'], // 主机控制柜里不配（W01P 用自己的 30W开关电源，11-12）
      ];
    },
  };

  // ---------- 每帧 ----------
  let T = 0, lastFx = 0, seg5 = -1, lastD4 = null;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, fx = on && S5(), t = ft(), st = LIB.stage, row6 = on && st === 6;
    // ⑤ 镜头跟着效果时间走：到了下一段的时间就切过去（只在跨段那一下切，中途点圆点看别处不会被拉回来）；「再放一遍」回到第一段
    const want = fx ? TOUR5.filter((x) => t >= x).length - 1 : -1;
    if (fx && (want !== seg5 || t < lastFx - 0.5)) window.__lib?.tourGo?.(want);
    seg5 = want;
    lastFx = fx ? t : 0;
    // 4# 柜门转换开关：①～④ ⑥ 在远程（原有集控在控）；⑤ 先在本地、0.9～1.7 秒打到远程
    const sw = !on ? null : fx ? ease((t - T_SW0) / (T_SW1 - T_SW0)) : 1;
    if (sw !== null) for (const s of duty4Sw) s.set(sw);
    // 主机柜门屏：现在听谁的（⑤ 转换开关打到远程以后、⑥ 飞奕在控）
    const fy = on && ((fx && t >= T_SW1) || row6);
    for (const c of CH) {
      const out = c.on ? ((fx && t >= T_OUT) || row6 ? ['9.0 ℃', '#7ff0b0'] : ['7.0 ℃']) : ['—'];
      const who = fy ? ['飞奕集控', '#9fe6ff'] : ['原有集控', '#ffc874'];
      c.scr.set([`冷机 ${c.n}# · ${c.on ? '运行' : '备用'} · 远程`, ['冷冻出水', out[0], out[1]], ['负荷', c.on ? ((fx && t >= T_OUT) || row6 ? '52 %' : '60 %') : '0 %'], ['控制权', who[0], who[1]]]);
    }
    // 4# 柜门：② 方式一第 3 站（柜里的空位）、⑤ 方式一「温度 → 4# 柜」那一段开着，别的时候按这一块的 doors
    if (on && (st === 2 || fx)) {
      const d4 = isOld() && tourI() === 2;
      if (d4 !== lastD4) X.toggle(DUTY4, d4), (lastD4 = d4);
    } else lastD4 = null;
    // ⑤ 牌子
    const s0 = fx && tourI() === 0;
    tSw.userData.hidden = !(s0 && t > 0.15);
    if (s0) {
      const local = t < T_SW1;
      html(tSw, local ? '转换开关在<b>本地</b>：现场按钮说了算<br>本地优先级最高 · 集控都控不了' : '转换开关打到<b>远程</b> → 交给集控');
      tSw.element.classList.toggle('tag-warn', local);
      tSw.element.classList.toggle('tag-cmd', !local);
    }
    // 下发、光点
    const dnOn = fx && t > T_DN && t < T_CMD ? 1 : 0;
    for (const d of down) d(dt, dnOn && isOld() ? 1 : 0, X.camera);
    // 方式二：云平台 ⇄ 飞奕集控箱顶的两根天线
    const upOn = on && has('fant') && has('cloud') && (row6 || !LIB.plan?.stages?.[LIB.stage]?.hideUplink) ? 1 : 0; // ⑥ 主机一排不连云（W01P 不在主机柜里），改由飞奕集控箱连
    for (const a of fAnt) a.wv(dt, upOn, X.camera), a.up(dt, upOn, X.camera), a.dn(dt, dnOn && isNew() ? 1 : 0, X.camera);
    let u = null;
    if (on && LIB.handOn && has('wt1')) { const k = (T % 1.6) / 0.8; u = k <= 1 ? k : 2 - k; }
    if (fx && t > T_CMD && t < T_OUT + 0.2) u = (t - T_CMD) / (T_OUT + 0.2 - T_CMD);
    CH[0].hand(isOld() ? u : null);
    CH[1].hand(isOld() ? (fx && t > T_CMD && t < T_OUT + 0.2 ? u : on && LIB.handOn && has('wt2') ? u : null) : null);
    // 方式二 485 光点：飞奕集控箱 → 两台主机（④ 改线那一步来回跑，⑤ 下发时跑一趟）
    let u2 = null;
    if (on && LIB.handOn && has('f485')) u2 = (T % 2.4) / 2.4;
    if (fx && isNew() && t > T_CMD && t < T_OUT + 0.2) u2 = (t - T_CMD) / (T_OUT + 0.2 - T_CMD);
    for (const f of f485) f.dot(u2);
    const k1 = fx && t > T_SENS && t < T_VFD ? (t - T_SENS) / (T_VFD - T_SENS) : null;
    for (const p of sens) p(isOld() ? k1 : null);
    for (const p of fSens) p(isNew() ? k1 : null);
    const kv = fx && t > T_VFD && t < T_PUMP ? (t - T_VFD) / (T_PUMP - T_VFD) : null;
    q485(isOld() ? kv : null);
    fToVfd(isNew() ? kv : null);
    // 4# 柜里的 FQ24：⑥ 按水泵台数（每 2 台一个）；75W开关电源一直是 1 个
    const f = row6 ? nFq() : 1;
    q4More.forEach((g, j) => (g.visible = on && has('q4') && j + 1 < f));
    t46.userData.hidden = !(row6 && isOld());
    if (row6 && isOld()) html(t46, `<b>配电室 4# 柜</b><br>FQ24 × ${f} · 75W开关电源 × 1`);
    // 方式二：飞奕集控箱里的 W01P、30W开关电源、WTEE 按主机台数（最多画 FB_MAX 套），FQ24 按水泵台数；箱子的 75W开关电源一直 1 个，给 FQ24 供电
    const nc = row6 ? Math.max(1, Math.min(8, LIB.qty?.chillers ?? 2)) : 2, nf = row6 ? nFq() : 1;
    fWMore.forEach((g, j) => (g.visible = on && has('fw') && j + 3 <= nc));
    fTMore.forEach((g, j) => (g.visible = on && has('fw') && j + 3 <= nc));
    f30More.forEach((g, j) => (g.visible = on && has('fw') && j + 3 <= nc));
    const moreN = row6 && isNew() && has('fw') && (FB.t ?? 1) > 0.85 ? nc - FB_MAX : 0;
    fMore.userData.hidden = moreN <= 0;
    if (moreN > 0) html(fMore, `另有 <b>${moreN}</b> 台主机的 W01P + 30W开关电源<br>（箱里只画 ${FB_MAX} 套，清单照填的数）`);
    fFqMore.forEach((g, j) => (g.visible = on && has('ff') && j + 2 <= nf));
    // 柜门关着时，柜里的次要牌（开关电源、WTEE、空位）别透过门显示出来（照 kit 产品名字牌的做法：门开到 0.85 以上才出）
    for (const tg of [q75.tag, slotTag]) if (tg && (DUTY4.t ?? 1) < 0.85) tg.userData.hidden = true;
    for (const tg of [f75.tag, fwTag]) if (tg && (FB.t ?? 1) < 0.85) tg.userData.hidden = true;
    tFb6.userData.hidden = !(row6 && isNew());
    if (row6 && isNew()) html(tFb6, `<b>飞奕集控箱</b><br>W01P + 30W开关电源 × ${nc}<br>FQ24 × ${nf} · 75W开关电源 × 1`); // 三行（一行太长，盖住主机一排西头那台的牌）
    // ⑥ 水系统
    const ns = nSys();
    SYS.forEach((g, j) => {
      g.visible = row6 && j + 2 <= ns;
      for (const w of g.userData.wOld ?? []) w.visible = isOld();
      for (const w of g.userData.wNew ?? []) w.visible = isNew();
    });
    tSys1.userData.hidden = !row6;
    // ⑥ 一排
    row.tick(dt, mode);
    rooms.tick(dt, LIB.stage === 6 && LIB.qtyKey !== 'rooms' ? -1 : mode); // 一排典型房间只在改房间数时出现
    prow.tick(dt, mode);
    if (LIB.stage !== 6) LIB.qtyKey = null;
    plan.stages[6].cloudAt = LIB.qtyKey === 'rooms' ? ROOMS_CLOUD : row.cloud;
  }
  return { plan, tick, region: ['chillers', 'pumps', 'duty', 'headers', ...[2, 3].flatMap((fi) => [rbox(-12.6, FLOORS[fi], -3.0, -6.9, FLOORS[fi] + 3.0, 0.8), rbox(-6.9, FLOORS[fi] + 2.4, -3.0, -4.6, FLOORS[fi] + 3.0, 0.8)])] };
}
