// 方案库 · 水冷机组 · 小投资 · 序号 4「主机 + 已有变频器 + 室内温度计」（原文 10%*80%：W01L 每台主机一个；4G温湿度 每个典型房间装一个；FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套）。A 楼 B1，方案号 7。原文第 25-34 行。
// 2026-11-10 用户：第 4 条按 04 号水泵控制方案 5「控制系统并存」重做（01-1 窗口）。
// 2026-11-10 下午用户：「小投资里的 3 和 4，你没有区分两个安装场景，一个是基于现有场地柜子直接加装，第二个是直接新加一个箱子增加飞奕的产品，这分两种安装方式要体现出来过程」，
//   用户选「每条都演示两种装法」（大脑窗口改本条）：plan.ways（plan-library.js），②～⑥ 右侧面板、④ 引导框里切换，当前装法 LIB.way。
//   方式一 old「原有柜子里加装」：下面这一大段（01-1 做的）——产品分别装进客户原有的主机控制柜、原有集控箱。
//   方式二 new「新加飞奕箱」：配电室北墙（后墙）新挂一个飞奕集控箱（门上贴飞奕标），W01L × 2、WTEE × 2、FQ24、切换继电器 K、开关电源全装在里面；
//     客户原有的主机控制柜、原有集控箱一件不装，只改线：两台主机的 485 线改拉到飞奕集控箱接 WTEE，WTEE 再接回原有集控箱；原有集控箱去 4# 柜的控制线改从飞奕集控箱的 K 走；
//     总管温度传感器的线拉到飞奕集控箱；220V 从旁边 7# 箱引来；箱顶两根 4G 天线。步骤键都以 f 开头（fspot fbox fw ff fpow f485 fctl fcs fev fant）。
// 方式一画面里装的：
//   主机控制柜（客户原有）：W01L + 开关电源 50W（共用件 w1 / w2 自带）+ WTEE 三通转换器（主控板 485 经它同时接原有集控和 W01L；原文没写，待核，不进清单）。
//   原有集控箱 DDC（客户原有，本条画在配电室西墙 6# 柜上方、4# 变频器柜旁边，柜内布置 kit/cabinet-interior.js 的 DDC-OLD）：中间导轨右段空位装 FQ24 × 1（冷冻泵 1#、2# 共用）+ 切换继电器 K（待核）+ 开关电源 50W。
//     DDC 不挂后墙：⑥ 主机一排会排满整面后墙（lib-row.js，x -5.2～-16.4），挂后墙会和复制的主机叠在一起；配电室这处（第 3 条水泵控制箱的位置）第 4 条空着，挨着 4# 变频器柜，线也短。
//   客房 4G 温湿度（插 220V 插座，适配器转 24V）；冷冻水供、回水总管各一支温度传感器，线拉回原有集控箱接 FQ24（接法待核）。
// 原有的线（深色）：原有集控箱 → 两台主机控制柜（485，接主控板），原有集控箱 → 4# 柜变频器（控制线）。切换继电器接在这根控制线上：失电（常闭）原有集控在控，得电（常开）FQ24 接管。
// 控制权（照 04 方案 5）：4# 柜门每台变频器一个转换开关，本地 = 现场按钮说了算（优先级最高，集控都控不了）；远程 = 交给集控，再由切换继电器选原有集控 / 飞奕。
//   共用部分每帧把转换开关摆回「本地」，本条 tick 里每帧自己摆：①～④ ⑥ 在「远程」（原有集控在控），⑤ 开头先在本地、再打到远程。
//   主机控制柜门上的屏（a4-parts.js doorScreen，盖在原来那块上）显示现在听谁的。
// 数字（出水 7 → 9 ℃、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、主机功率 168 → 151 kW）都是教学示意，不是实测。
// ⑥：主机台数 lib-row.js，典型房间数 a2-rooms.js，带变频器的水泵台数 a4-parts.js 的 pumpRow（不画水泵控制箱：FQ24 在原有集控箱里，个数多了导轨上多画几个），水系统个数本条自己画。
import { mountRow } from '../lib-row.js';
import { mountRooms } from './a2-rooms.js';
import { wtee, relayK, doorScreen, pumpRow } from './a4-parts.js';
import { tempSensor } from './a7-parts.js';
import { pipe, block, cyl, M as MAT, SUP, RET } from '../kit/equipment.js';

export const META = { mode: 7, name: '水冷机组 · 主机 + 已有变频器 + 室内温度计', products: ['W01L', '4G温湿度', 'FQ24', '温度传感器'] };
const PSU_NOTE = '每个装飞奕产品的柜子 1 个：柜里 1～2 件用 50W，3 件以上或有 FQ11 用 120W（按柜内实际供电核定）';
const SYS_MAX = 4;

export default function planA4(ctx) {
  const { X, THREE, LIB, world, item, c1, CLOUDV, SIG, W01, cabBox, ptBox, union, chlBox, link, pulse, waves, ORANGE, GREEN, BLUE, VIEW, KW_AT, ROOMS, HDR, AX0, CHWP, DUTY4, FLOORS, V, door, psu, duty4Sw, WIRE_R, tagLib, box: rbox } = ctx;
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

  // ⑤ 时间线（秒）：0～2.6 镜头在 4# 柜门：0.9～1.7 转换开关 本地 → 远程；2.6～5.0 原有集控箱：3.2 切换继电器得电，FQ24 接管；
  //   5.0～7.6 主机：5.0～5.9 云平台 → 两台 W01L（橙线），5.9 指令牌，6.4 门上屏出水 9 ℃，6.6 功率降；7.6～8.9 全景：7.7～8.3 温度 → 原有集控箱（FQ24），8.3～8.9 FQ24 → 切换继电器 → 4# 柜变频器；
  //   8.9～10.8 水泵近景：9.4 冷冻泵降频，9.9 温差回升
  const T_SW0 = 0.9, T_SW1 = 1.7, T_K = 3.2, T_DN = 5.0, T_CMD = 5.9, T_OUT = 6.4, T_KW = 6.6, T_SENS = 7.7, T_VFD = 8.3, T_PUMP = 8.9, T_HZ = 9.4, T_DT = 9.9, DUR = 10.8;
  const TOUR5 = [0, 2.6, T_DN, 7.6, T_PUMP]; // ⑤ 每一段从第几秒开始：镜头按效果时间走（巡看自己计时会和效果时间错开 1 秒左右，11-10 截图查到）
  const S5 = () => LIB.stage === 5 && LIB.fx;
  const ft = () => (S5() ? LIB.fxT : 0);

  // ---------- 原有集控箱 DDC（客户原有：门上只有「原有 集控箱」铭牌，不贴飞奕标），配电室西墙 6# 柜上方、门朝东 ----------
  const DDC = X.cabinet({ at: [AX0 + 0.11, 1.25, -0.85], rotY: Math.PI / 2, w: 0.7, h: 0.8, d: 0.22, interior: 'DDC-OLD', plate: ['原有', '集控箱'], logo: false, name: '原有集控箱 · DDC', near: true, fly: true });
  DDC.g.userData.lib = [M]; // 聚焦时不虚化
  door('ddc', DDC);
  item(() => true, [M], DDC.g);
  const DI = DDC.inside; // 安装板坐标：x 左右（-0.35～0.35）、y 离柜底、z 离安装板
  const top = (lx) => new V3(...V(DDC, [lx, DDC.h + 0.02, -0.04])); // 柜顶出线口（世界坐标）
  // 柜里：中间导轨（y 0.48）右段空位 x 0.10～0.275：FQ24、切换继电器 K、开关电源
  const fq = X.din(DDC, 'FQ24', [0.135, 0.48], { scale: 0.9, text: 'FQ24 · 冷冻泵 1#、2#', labelAt: [0, 0.12, 0.1] });
  tagLib(fq, 'fq', [M]);
  Object.assign(fq.userData, { libOnly: true, lift: 0.12 });
  const K = relayK(DI, [0.192, 0.48, 0.012]);
  item('k', [M], K.g, X.tag(DI, '切换继电器 K（待核）', [0.215, 0.4, 0.09], 'tag tag-dim tag-lib'));
  const PSU_TO = [[0.135, 0.416, 0.03], [0.192, 0.444, 0.03]]; // 24V 接 FQ24、切换继电器线圈
  const p50 = psu(DI, [0.245, 0.48, 0], { watt: 50, key: 'fq', schemes: [M], to: PSU_TO });
  const p120 = psu(DI, [0.24, 0.48, 0], { watt: 120, key: 'fq', schemes: [M], to: PSU_TO });
  // 开关电源的次要牌挪到电源下面、继电器牌再往下（共用部分默认放在电源头顶，在这里会压住 FQ24 和继电器，11-10 大脑查到）
  if (p50.tag) p50.tag.position.set(0.215 - 0.245, 0.335 - 0.48, 0.076);
  if (p120.tag) p120.tag.position.set(0.215 - 0.24, 0.335 - 0.48, 0.12);
  // ⑥ 水泵多了，FQ24 跟着多：上面那根导轨（y 0.70）中间空位再画 3 个（每 2 台泵一个，最多画 4 个 = 8 台泵）
  const FQX = [-0.02, 0.045, 0.11];
  const fqMore = FQX.map((x, j) => {
    const g = new THREE.Group();
    g.position.set(x, 0.7, 0.012);
    g.add(X.product('FQ24', 0.9));
    DI.add(g);
    return g;
  });
  // 柜里的线：原有的（深色）—— 主机来的 485 线进 DDC 主控器，继电器组出来的控制线出柜顶去 4# 柜；装切换继电器以后改从 K 走，FQ24 接 K 的常开（绿）
  const R = 0.003;
  item(() => true, [M], pipe(DI, [[-0.2, 0.79, 0.07], [-0.2, 0.605, 0.07], [-0.16, 0.605, 0.07], [-0.16, 0.545, 0.07]], R, OLD));
  item(() => !has('krw'), [M], pipe(DI, [[0.084, 0.508, 0.05], [0.084, 0.6, 0.05], [0.084, 0.6, 0.07], [0.29, 0.6, 0.07], [0.29, 0.79, 0.07]], R, OLD));
  item('krw', [M],
    pipe(DI, [[0.084, 0.508, 0.05], [0.084, 0.53, 0.05], [0.185, 0.53, 0.05], [0.185, 0.512, 0.05]], R, OLD), // 原有集控 → K 常闭
    pipe(DI, [[0.199, 0.512, 0.05], [0.199, 0.6, 0.05], [0.199, 0.6, 0.07], [0.29, 0.6, 0.07], [0.29, 0.79, 0.07]], R, OLD), // K 公共端 → 原来那根控制线
    pipe(DI, [[0.15, 0.415, 0.04], [0.15, 0.405, 0.04], [0.2, 0.405, 0.04], [0.2, 0.445, 0.04]], R, GREEN)); // FQ24 → K 常开
  // ② 「导轨右段有空位」：一块半透明绿框
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.15, 0.006), new THREE.MeshBasicMaterial({ color: '#35c46a', transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false }));
  slot.position.set(0.1875, 0.48, 0.02);
  DI.add(slot);
  item('preddc', [M], slot, X.tag(DI, '已有：导轨右段空位', [0.19, 0.6, 0.1], TG));

  // ---------- 主机控制柜（客户原有）：WTEE 三通转换器、原来接 DDC 的 485 线、门上的屏 ----------
  const CH = W01.map((w, i) => {
    const cc = w.cc, ctl = w.ctl, n = i + 1, zp = cc.inside.position.z, zb = ctl.labelAt.port[2] - 0.03, h = cc.h;
    const EX = -0.17, TOP = h + 0.02, zw = zp + 0.037; // 走在线槽盖外面（0.03 会埋进线槽里看不见）
    const p0 = ctl.rs485.getPoint(0); // W01L 的 485 端子
    // 原来：主控板 485 口 → 竖线槽 → 上线槽 → 柜顶出去（接原有集控箱）
    item(() => !has(`wt${n}`), [M], pipe(cc.g, [[-0.065, 0.333, zb + 0.006], [-0.05, 0.333, zb + 0.006], [-0.05, 0.333, zw], [-0.043, 0.333, zw], [-0.043, 0.41, zw], [EX, 0.41, zw], [EX, TOP, zw]], 0.0024, OLD));
    // 装 WTEE 以后：主控板 485 → WTEE（绿）；W01L → WTEE（绿）；WTEE → 原来那根去原有集控箱的线（深色）
    // WTEE 放在电流模块板（右边到 x 0.112）和 W01L（x 0.149～0.181）中间的空当里，0.6 倍（32 × 49 mm）；柜子只有 0.46 m 宽，别处放不下（11-10 量过）
    const WX = 0.13, WY = 0.345, T = wtee(cc.g, [WX, WY, zp], 0.6, `${n}#`), WB = WY - T.H / 2 - 0.006, WT = WY + T.H / 2;
    const A = [[-0.065, 0.338, zb + 0.006], [-0.036, 0.338, zb + 0.006], [-0.036, 0.338, zp + 0.036], [-0.036, 0.19, zp + 0.036], [WX - 0.007, 0.19, zp + 0.036], [WX - 0.007, WB, zp + 0.036], [WX - 0.007, WB, zp + 0.016]];
    const B = [[p0.x, p0.y, p0.z], [p0.x, 0.19, p0.z], [p0.x, 0.19, zp + 0.042], [WX + 0.007, 0.19, zp + 0.042], [WX + 0.007, WB, zp + 0.042], [WX + 0.007, WB, zp + 0.016]];
    item(`wt${n}`, [M], T.g, pipe(cc.g, A, 0.0022, GREEN), pipe(cc.g, B, 0.0022, GREEN),
      pipe(cc.g, [[WX, WT, zp + 0.01], [WX, 0.41, zp + 0.01], [WX, 0.41, zw], [EX, 0.41, zw], [EX, TOP, zw]], 0.0024, OLD));
    const hand = pulse(cc.g, path([...B, ...A.slice().reverse()]), { color: DOT, r: 0.005 }); // 485 光点：W01L → WTEE → 主控板
    const scr = doorScreen(cc.pivot, { w: cc.w, h: cc.h });
    item(() => true, [M], scr.mesh);
    return { cc, n, on: w.C.on, scr, hand, exit: new V3(...V(cc, [EX, TOP, zw])) };
  });
  item(() => (LIB.stage === 3 && isOld() && tourI() === 0) || (LIB.stage === 4 && LIB.anim.has('wt1')), [M], X.tag(c1.g, '<b>WTEE 三通转换器</b>（待核）<br>主控板 485 同时接原有集控和 W01L', [0.1, -0.1, c1.d / 2 + 0.06], `${TG} tag-note`)); // 柜子下方（放柜里右上角会被右侧面板切掉）
  // ③ W01L 配套牌、说明牌只在看主机柜那一段出（lib-a 的 rule / rec 整块都在，看别处时露在画面边上）
  for (const c of CH) item(() => LIB.stage === 3 && isOld() && tourI() === 0, [M], X.tag(c.cc.g, '<b>W01L × 1</b> · 每台主机一个', [0, c.cc.h + 0.42, 0], `${TG} tag-rule`));
  item(() => LIB.stage === 3 && isOld() && tourI() === 0, [M], X.tag(c1.g, '<b>W01L 水机控制器</b><br>装进原有主机控制柜 · 读运行数据<br>远程改出水温度 · 自带 4G 上云', [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3], `${TG} tag-note tag-rec`));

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
  item(() => !has('fctl'), [M], pipe(G, ctlPts, WIRE_R, OLD)); // 方式二改线以后，这根换成 原有集控箱 → 飞奕集控箱（K）→ 4# 柜
  const toVfd = pulse(G, path(ctlPts), { color: DOT, r: 0.035 });
  // 总管两支温度传感器 → 原有集控箱（绿，进箱后接 FQ24）
  const sens = [['CS', -0.08, 3.5, 0.12], ['EV', -0.12, 3.54, 0.128]].filter(([k]) => HDR?.[k]).map(([k, lx, y, fx]) => {
    const [ex, ey, ez] = HDR[k].exit, t = top(lx);
    const pts = [[ex, ey, ez], [ex, y, ez], [ex, y, t.z], [t.x, y, t.z], t.toArray()];
    const inner = pipe(DI, [[lx, 0.79, 0.075], [lx, 0.605 + (k === 'EV' ? 0.008 : 0), 0.075], [fx, 0.605 + (k === 'EV' ? 0.008 : 0), 0.075], [fx, 0.555, 0.075]], R, GREEN);
    item(k === 'CS' ? 'csw' : 'evw', [M], pipe(G, pts, WIRE_R, GREEN), inner);
    return pulse(G, path(pts), { color: DOT, r: 0.035 });
  });

  // ---------- 方式二「新加飞奕箱」：配电室北墙新挂飞奕集控箱（门朝南 +z，门上贴飞奕标），产品全装在里面；客户原有的柜子只改线 ----------
  // 位置：配电室北墙，西边是 8# 箱、7# 箱，东边是隔墙门（开着的门扇在 x -18.56 以东），离原有集控箱、4# 柜都近
  const FB = X.cabinet({ at: [-19.21, 1.1, -3 + 0.12], w: 0.7, h: 0.9, d: 0.24, plate: ['飞奕', '集控箱'], name: '飞奕集控箱（新加）', near: true, fly: true, rails: [0.2, 0.45, 0.7] });
  FB.g.userData.lib = [M];
  door('fbox', FB);
  item('fbox', [M], FB.g);
  const FI = FB.inside; // 安装板坐标：x -0.35～0.35、y 离箱底、z 离安装板
  const ftop = (lx) => new V3(...V(FB, [lx, FB.h + 0.02, -0.04])); // 箱顶出线口（世界坐标）
  // 三根导轨：上 0.7 W01L（每台主机一个，⑥ 最多 8 个）+ 开关电源；中 0.45 WTEE（每台主机一个，待核）+ 切换继电器 K；下 0.2 FQ24（每 2 台泵一个，最多 4 个）
  // 箱顶出线口（从左到右）：两台主机来的 485、两根天线、去原有集控箱的 485、温度传感器、原有集控箱来的控制线、去 4# 柜的控制线
  const FW_X = (k) => -0.27 + k * 0.062, FT_X = (k) => -0.27 + k * 0.046, FQ_X = (j) => -0.06 + j * 0.07, K_X = 0.2, PS_X = 0.22;
  const fwPiece = (k) => {
    const g = k === 0 ? X.din(FB, 'W01L', [FW_X(0), 0.7], { scale: 1.1, text: 'W01L × 2 · 1#、2# 主机', labelAt: [0.03, 0.1, 0.1] }) : X.piece('W01L', FI);
    if (k > 0) g.position.set(FW_X(k), 0.7, 0.012), g.add(X.product('W01L', 1.1));
    tagLib(g, 'fw', [M]);
    Object.assign(g.userData, { libOnly: true, lift: 0.12 });
    return g;
  };
  [0, 1].forEach(fwPiece);
  const fT = [0, 1].map((k) => wtee(FI, [FT_X(k), 0.45, 0.012], 0.7, `${k + 1}#`));
  item('fw', [M], ...fT.map((t) => t.g), X.tag(FI, 'WTEE × 2（待核）', [FT_X(0) + 0.02, 0.37, 0.09], 'tag tag-dim tag-lib'));
  const ffq = X.din(FB, 'FQ24', [FQ_X(0), 0.2], { scale: 0.9, text: 'FQ24 · 冷冻泵 1#、2#', labelAt: [-0.1, 0.02, 0.1] });
  tagLib(ffq, 'ff', [M]);
  Object.assign(ffq.userData, { libOnly: true, lift: 0.12 });
  const K2 = relayK(FI, [K_X, 0.45, 0.012]);
  item('ff', [M], K2.g, X.tag(FI, '切换继电器 K（待核）', [K_X + 0.07, 0.39, 0.09], 'tag tag-dim tag-lib'));
  const FPS_TO = [[FW_X(0), 0.652, 0.03], [FW_X(1), 0.652, 0.03], [K_X, 0.486, 0.03], [FQ_X(0), 0.268, 0.03]]; // 24V 接两台 W01L、K 线圈、FQ24
  const f50 = psu(FI, [PS_X, 0.7, 0], { watt: 50, key: 'ff', schemes: [M], to: FPS_TO });
  const f120 = psu(FI, [PS_X, 0.7, 0], { watt: 120, key: 'ff', schemes: [M], to: FPS_TO });
  for (const p of [f50, f120]) if (p.tag) p.tag.position.set(0.02, 0.17, 0.12); // 牌子放到箱顶下沿，不压 W01L
  // ⑥ 多出来的：W01L、WTEE 按主机台数（第 3～8 个），FQ24 按水泵台数（第 2～4 个）
  const extra = (model, x, y, sc) => { const g = new THREE.Group(); g.position.set(x, y, 0.012); g.add(X.product(model, sc)); g.visible = false; FI.add(g); return g; };
  const fWMore = Array.from({ length: 6 }, (_, j) => extra('W01L', FW_X(j + 2), 0.7, 1.1));
  const fTMore = Array.from({ length: 6 }, (_, j) => { const t = wtee(FI, [FT_X(j + 2), 0.45, 0.012], 0.7, `${j + 3}#`); t.g.visible = false; return t.g; });
  const fFqMore = Array.from({ length: 3 }, (_, j) => extra('FQ24', FQ_X(j + 1), 0.2, 0.9));
  // 220V：从西边 7# 箱底下引过来，沿墙走到飞奕集控箱底右边进箱，沿右侧壁上去接开关电源上排
  const fb0 = new V3(...V(FB, [0.31, 0, -0.04]));
  item('fpow', [M], pipe(G, [[-19.88, 1.18, -1.75], [-19.88, 0.95, -1.75], [-19.88, 0.95, fb0.z], [fb0.x, 0.95, fb0.z], fb0.toArray()], WIRE_R, '#4a4f55'),
    pipe(FI, [[0.31, 0.0, 0.06], [0.31, 0.02, 0.06], [0.335, 0.02, 0.06], [0.335, 0.83, 0.06], [PS_X, 0.83, 0.06], [PS_X, 0.8, 0.06]], 0.003, '#4a4f55'),
    X.tag(world, '220V · 从 7# 箱引来', [-19.55, 0.85, -2.5], 'tag tag-dim tag-lib'));
  // 485 改线：两台主机控制柜顶 → 沿北墙 → 飞奕集控箱左上角进箱接 WTEE；W01L → WTEE；WTEE 另一路出箱顶 → 原有集控箱（原来那根总线收起）
  const f485 = CH.map((c, i) => {
    const lx = -0.315 - 0.014 * i, t = ftop(lx), Y = 3.46 + 0.04 * i, e = c.exit;
    const pts = [e.toArray(), [e.x, Y, e.z], [e.x, Y, t.z], [t.x, Y, t.z], t.toArray()];
    const wx = FT_X(i), zz = 0.07 + 0.006 * i, yy = 0.52 + 0.012 * i;
    item(() => has('f485') && LIB.stage !== 6, [M], pipe(G, pts, WIRE_R, GREEN));
    item('f485', [M],
      pipe(FI, [[lx, 0.9, zz], [lx, yy, zz], [wx - 0.008, yy, zz], [wx - 0.008, 0.479, 0.03]], 0.0022, GREEN), // 主机来的 → WTEE
      pipe(FI, [[FW_X(i), 0.652, 0.045], [FW_X(i), 0.585, 0.045], [wx + 0.008, 0.585, 0.045], [wx + 0.008, 0.479, 0.03]], 0.0022, GREEN), // W01L → WTEE
      pipe(FI, [[wx, 0.421, 0.03], [wx, 0.395 - 0.008 * i, 0.05], [-0.01 + 0.012 * i, 0.395 - 0.008 * i, 0.05], [-0.01 + 0.012 * i, 0.9, 0.05]], 0.0022, GREEN)); // WTEE → 出箱顶去原有集控箱
    return { pts, dot: pulse(G, path([...pts].reverse()), { color: DOT, r: 0.035 }) }; // 光点：飞奕集控箱 → 主机
  });
  { const t = ftop(-0.004), b = top(-0.2);
    item('f485', [M], pipe(G, [t.toArray(), [t.x, 3.3, t.z], [b.x, 3.3, t.z], [b.x, 3.3, b.z], b.toArray()], WIRE_R, GREEN)); }
  // 控制线改线：原有集控箱 → 飞奕集控箱 K 常闭（深色，原来那根改走这里）；K 公共端 → 4# 柜（深色）；FQ24 → K 常开（绿）
  const fk1 = ftop(0.16), fk2 = ftop(0.29), D4top = new V3(...V(DUTY4, [0, DUTY4.h + 0.02, 0]));
  const fCtlIn = [k0.toArray(), [k0.x, 2.45, k0.z], [k0.x, 2.45, fk1.z], [fk1.x, 2.45, fk1.z], fk1.toArray()];
  const fCtlOut = [fk2.toArray(), [fk2.x, 2.55, fk2.z], [D4top.x, 2.55, fk2.z], [D4top.x, 2.55, D4top.z], D4top.toArray()];
  item('fctl', [M], pipe(G, fCtlIn, WIRE_R, OLD), pipe(G, fCtlOut, WIRE_R, OLD),
    pipe(FI, [[0.16, 0.9, 0.075], [0.16, 0.53, 0.075], [K_X - 0.007, 0.53, 0.05], [K_X - 0.007, 0.486, 0.05]], 0.003, OLD), // 原有集控 → K 常闭
    pipe(FI, [[K_X + 0.007, 0.486, 0.05], [K_X + 0.007, 0.515, 0.075], [0.29, 0.515, 0.075], [0.29, 0.9, 0.075]], 0.003, OLD), // K 公共端 → 4# 柜
    pipe(FI, [[FQ_X(0), 0.133, 0.04], [FQ_X(0), 0.112, 0.04], [K_X, 0.112, 0.04], [K_X, 0.414, 0.04]], 0.003, GREEN)); // FQ24 → K 常开
  const fToVfd = pulse(G, path(fCtlOut), { color: DOT, r: 0.035 });
  // 总管两支温度传感器 → 飞奕集控箱（进箱接 FQ24 上面的端子）
  const fSens = [['CS', 0.055, 3.38, 'fcs'], ['EV', 0.07, 3.42, 'fev']].filter(([k]) => HDR?.[k]).map(([k, lx, y, key]) => {
    const [ex, ey, ez] = HDR[k].exit, t = ftop(lx), dx = k === 'EV' ? 0.012 : -0.012, yy = 0.3 + (k === 'EV' ? 0.01 : 0);
    const pts = [[ex, ey, ez], [ex, y, ez], [ex, y, t.z], [t.x, y, t.z], t.toArray()];
    item(key, [M], pipe(G, pts, WIRE_R, GREEN), pipe(FI, [[lx, 0.9, 0.08], [lx, yy, 0.08], [FQ_X(0) + dx, yy, 0.08], [FQ_X(0) + dx, 0.268, 0.04]], 0.0022, GREEN));
    return pulse(G, path(pts), { color: DOT, r: 0.035 });
  });
  // 箱顶两根 4G 吸盘天线（两台 W01L 各一根），箱里天线线接 W01L 顶上
  const fAnt = [0, 1].map((k) => {
    const lx = -0.2 + 0.05 * k, b = new V3(...V(FB, [lx, FB.h, -0.02]));
    const tip = new THREE.Object3D();
    tip.position.set(b.x, b.y + 0.2, b.z);
    SIG.add(tip);
    item('fant', [M], cyl(world, 0.008, 0.2, [b.x, b.y + 0.1, b.z], MAT.dark, { segments: 8 }), pipe(FI, [[FW_X(k), 0.75, 0.03], [FW_X(k), 0.8 - 0.012 * k, 0.03], [lx, 0.8 - 0.012 * k, 0.03], [lx, 0.9, 0.03]], 0.0016, '#1d1f22'));
    return { tip, wv: waves(SIG, tip.position.toArray(), { size: 0.3 }), up: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.8, dots: 4, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 }), dn: link(SIG, CLOUDV, tip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }) };
  });
  // ② 北墙上预留新箱子的位置：绿色虚线框 + 牌子（箱子挂上以后就不画了）
  {
    const g = new THREE.Group(), MF = new THREE.MeshBasicMaterial({ color: '#35c46a', transparent: true, opacity: 0.85, depthWrite: false });
    const c = new V3(...V(FB, [0, 0, 0])), cz = -2.985;
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) / 10;
      for (const [x, y, w, h] of [[c.x - 0.35 + u * 0.7, c.y + 0.9, 0.045, 0.014], [c.x - 0.35 + u * 0.7, c.y, 0.045, 0.014], [c.x - 0.35, c.y + u * 0.9, 0.014, 0.055], [c.x + 0.35, c.y + u * 0.9, 0.014, 0.055]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MF);
        m.position.set(x, y, cz);
        g.add(m);
      }
    }
    G.add(g);
    item(() => has('fspot') && !has('fbox'), [M], g, X.tag(world, '<b>预留</b> · 新加的飞奕集控箱挂这里<br>墙上有位置 · 旁边 7# 箱有 220V', [c.x, c.y + 1.15, -2.9], `${TG} tag-note`));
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
  item('presw', [M], X.tag(world, '<b>已有：每台变频器一个转换开关</b><br>手动 = 本地 · 自动 = 远程 · 本地优先级最高', swAt, `${TG} tag-note`));
  // ③
  const seg3 = (i) => () => LIB.stage === 3 && tourI() === i;
  const REC_DDC = [-0.62, 0.55, 0.25];
  const seg3o = (i) => () => seg3(i)() && isOld(), seg3n = (i) => () => seg3(i)() && isNew();
  item(seg3o(1), [M], X.tag(DDC.g, '<b>FQ24 × 1</b> · 每 2 台水泵一个（冷冻泵 1#、2#）', [0, DDC.h + 0.3, 0.12], `${TG} tag-rule`));
  item(seg3o(1), [M], X.tag(DDC.g, '<b>装进原有集控箱</b><br>FQ24 + 切换继电器（待核）+ 开关电源<br>不另加箱子 · 不贴飞奕标', REC_DDC, `${TG} tag-note tag-rec`));
  const csAt = () => (HDR?.CS?.g ? HDR.CS.g.getWorldPosition(new V3()) : new V3(-5.0, 3.0, 0.55));
  const evAt = () => (HDR?.EV?.g ? HDR.EV.g.getWorldPosition(new V3()) : new V3(-8.0, 3.0, 3.1));
  { const c = csAt();
    item(seg3(3), [M], X.tag(world, '<b>温度传感器 × 2</b> · 每个水系统一套（进、回各 1 支）', [c.x, c.y + 0.85, c.z], `${TG} tag-rule`));
    item(seg3o(3), [M], X.tag(world, '<b>温度传感器</b>（进回水温度 + 变送器）<br>插在冷冻水供、回水总管上<br>线拉回原有集控箱接 FQ24（接法待核）', [c.x + 1.3, c.y + 0.45, c.z], `${TG} tag-note tag-rec`));
    item(seg3n(3), [M], X.tag(world, '<b>温度传感器</b>（进回水温度 + 变送器）<br>插在冷冻水供、回水总管上<br>线拉到飞奕集控箱接 FQ24（接法待核）', [c.x + 1.3, c.y + 0.45, c.z], `${TG} tag-note tag-rec`)); }
  // 方式二 ③：第 1 站飞奕集控箱（配套牌 + 说明牌），第 2 站主机控制柜（不装东西，只改线）
  const REC_FB = [-0.7, 0.6, 0.3];
  item(seg3n(0), [M], X.tag(FB.g, '<b>W01L × 2</b> · 每台主机一个　<b>FQ24 × 1</b> · 每 2 台水泵一个', [0, FB.h + 0.32, 0.1], `${TG} tag-rule`));
  item(seg3n(0), [M], X.tag(FB.g, '<b>新加的飞奕集控箱</b> · 门上贴飞奕标<br>W01L、FQ24、开关电源单独装在里面<br>客户原有的柜子不装东西，只改线', REC_FB, `${TG} tag-note tag-rec`));
  item(seg3n(1), [M], X.tag(c1.g, '<b>原有主机控制柜 · 不装东西</b><br>主控板 485 线改拉到飞奕集控箱', [-c1.w / 2 - 0.45, c1.h * 0.6, c1.d / 2 + 0.3], `${TG} tag-note tag-rec`));
  // ⑤
  const tSw = X.tag(world, '', swAt, TG);
  const tK = X.tag(DI, '', [0.19, 0.64, 0.12], TG); // 切换继电器正上方（⑤ 这一段镜头拉得近，放柜顶上会出画）
  const tK2 = X.tag(FI, '', [K_X - 0.05, 0.6, 0.14], TG); // 方式二：飞奕集控箱里的切换继电器
  const CLOUD5 = [-7.3, 2.75, 0.3]; // ⑤ 云平台：B1 里 1# 主机东边、顶板下面（放楼外取景太远，主机柜门上的屏看不清）
  const CLOUD5B = [-12.2, 3.0, 0.9]; // 方式二 ⑤ 云平台：两台主机中间偏东，飞奕集控箱（配电室北墙）和 1# 主机都在画面里
  item(() => S5() && isOld() && LIB.fxT >= T_DN - 0.2 && LIB.fxT < 7.6, [M], X.tag(world, '3F、4F 客房实测 <b>24.5 ℃</b> · 已经够凉', [CLOUD5[0], CLOUD5[1] + 0.7, CLOUD5[2]], TG));
  item(() => S5() && isNew() && LIB.fxT >= T_DN - 0.2 && LIB.fxT < 7.6, [M], X.tag(world, '3F、4F 客房实测 <b>24.5 ℃</b> · 已经够凉', [CLOUD5B[0], CLOUD5B[1] + 0.7, CLOUD5B[2]], TG));
  item(() => S5() && isNew() && LIB.fxT >= T_DN + 0.4 && LIB.fxT < 7.6, [M], X.tag(FB.g, '云平台 → 飞奕集控箱 W01L → 485 → 主机主控板', [0, FB.h + 0.45, 0.1], `${TG} tag-cmd`));
  item(() => S5() && LIB.fxT >= T_CMD && LIB.fxT < 7.6, [M], X.tag(c1.g, 'W01L → 主控板：出水设定 <b>7 → 9 ℃</b>', [0, c1.h + 0.28, c1.d / 2 + 0.2], `${TG} tag-cmd`));
  item(() => LIB.stage === 1 && tourI() === 1, [M], X.tag(world, '1# 主机功率 <b>168 kW</b>', KW_AT, TG));
  const KW5 = [0, -0.1, c1.d / 2 + 0.18]; // ⑤ 功率牌：1# 主机控制柜下方（镜头对着柜门，KW_AT 在主机北头出画）
  item(() => S5() && tourI() === 2 && LIB.fxT < T_KW, [M], X.tag(c1.g, '1# 主机功率 <b>168 kW</b>', KW5, TG));
  item(() => S5() && tourI() === 2 && LIB.fxT >= T_KW, [M], X.tag(c1.g, '1# 主机功率 <b>151 kW ↓ 约 10%</b>', KW5, `${TG} tag-cmd`));
  item(() => S5() && isOld() && LIB.fxT >= T_VFD && tourI() === 3, [M], X.tag(DDC.g, 'FQ24 → 切换继电器 → 4# 柜变频器：<b>50 → 40 Hz</b>', [0, DDC.h + 0.3, 0.12], `${TG} tag-cmd`));
  item(() => S5() && isNew() && LIB.fxT >= T_VFD && tourI() === 3, [M], X.tag(FB.g, 'FQ24 → 切换继电器 → 4# 柜变频器：<b>50 → 40 Hz</b>', [0, FB.h + 0.3, 0.1], `${TG} tag-cmd`));
  // ⑥
  const tDdc6 = X.tag(DDC.g, '', [0, -0.22, 0.15], `${TG} tag-rule`); // 柜子下方（上方是 2# 主机的牌子）
  const tFb6 = X.tag(FB.g, '', [0, FB.h + 0.3, 0.1], `${TG} tag-rule`);

  // ---------- 下发、通讯光点 ----------
  const down = W01.map((w) => link(SIG, CLOUDV, w.ctl.antennaTip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }));

  // ---------- ⑥：主机一排、典型房间一排、水泵一排、水系统 ----------
  const rooms = mountRooms(ctx, { modes: [M], count: () => LIB.qty?.rooms ?? 2 });
  const row = mountRow(ctx, { modes: [M], inCab: isOld }); // 方式二：复制的主机柜里不放 W01L（W01L 在飞奕集控箱里）
  const prow = pumpRow(ctx, { modes: [M] });
  const nSys = () => Math.max(1, Math.min(SYS_MAX, Math.round(Number(LIB.qty?.systems ?? 1))));
  const nFq = () => Math.ceil(prow.n() / 2);
  // 水系统 2～4：在水泵前面（z 6.4）各画一段供、回水管，各装一支温度传感器，线拉回原有集控箱。水系统 1 就是原来的冷冻水总管
  const SZ = 6.4, SX = (s) => CHWP[0].gx - 0.4 - 2.8 * (s - 1);
  const SYS = Array.from({ length: SYS_MAX - 1 }, (_, j) => {
    const s = j + 2, x = SX(s - 1), g = new THREE.Group();
    g.userData.campusSkip = true;
    g.visible = false;
    world.add(g);
    for (const [dz, color] of [[-0.5, SUP], [0.5, RET]]) {
      pipe(g, [[x - 0.8, 0.95, SZ + dz], [x + 0.8, 0.95, SZ + dz]], 0.09, color);
      for (const xx of [x - 0.6, x + 0.6]) block(g, [xx - 0.025, 0, SZ + dz - 0.05], [xx + 0.025, 0.86, SZ + dz + 0.05], MAT.steel);
      const t = tempSensor(X, g, [x + 0.15, 1.04, SZ + dz]);
      const [ex, ey] = t.exit, tt = top(-0.16 - 0.03 * j), y = 3.4 - 0.04 * j + (dz > 0 ? 0.02 : 0);
      const wOld = pipe(g, [[ex, ey, SZ + dz], [ex, y, SZ + dz], [ex, y, tt.z], [tt.x, y, tt.z], tt.toArray()], WIRE_R, GREEN);
      const ft = ftop(0.03 + 0.012 * j + (dz > 0 ? 0.006 : 0)), y2 = 3.3 - 0.04 * j + (dz > 0 ? 0.02 : 0);
      const wNew = pipe(g, [[ex, ey, SZ + dz], [ex, y2, SZ + dz], [ex, y2, ft.z], [ft.x, y2, ft.z], ft.toArray()], WIRE_R, GREEN);
      (g.userData.wOld ??= []).push(wOld);
      (g.userData.wNew ??= []).push(wNew);
    }
    X.tag(g, `<b>水系统 ${s}</b> · 温度传感器 × 2`, [x, 2.0 + (j % 2) * 0.3, SZ], `${TG} tag-rule`);
    return g;
  });
  const tSys1 = X.tag(world, '<b>水系统 1</b> · 温度传感器 × 2', [csAt().x, 3.9, csAt().z], `${TG} tag-rule`);

  // ---------- 镜头 ----------
  VIEW.a4chl = () => ({ box: union(chlBox(0), chlBox(1), cabBox(CH[0].cc, 0.35), cabBox(CH[1].cc, 0.35)), dir: [1, 0.42, 0.62] });
  VIEW.a4ddc = () => ({ box: union(cabBox(DDC, 0.5), cabBox(DUTY4)), dir: [1, 0.36, -0.5] }); // 从东北看（从东南看会被冷冻水供水总管挡住） // ① 原有集控箱 + 旁边的 4# 变频器柜（从机房这边看，隔墙落下）
  VIEW.a4ddcIn = () => ({ box: union(cabBox(DDC, 0.08), ptBox(V(DDC, [0.19, 0.62, 0.15]), 0.08)), dir: [1, 0.26, -0.3] }); // 开着门往里看（门往南开，从东、略偏北看）
  VIEW.a4ddcK = () => ({ box: union(ptBox(V(DDC, [0.19, 0.5, 0.06]), 0.16), ptBox(V(DDC, [0.0, 0.82, 0.12]), 0.05)), dir: [1, 0.2, -0.22] }); // 导轨右段：FQ24、切换继电器、开关电源拉近
  VIEW.a4ddcRec = () => ({ box: union(cabBox(DDC, 0.42), ptBox(V(DDC, REC_DDC), 0.32)), dir: [1, 0.26, -0.3] });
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
  VIEW.a4fx4 = () => ({ box: union(box3([CHWP[2].gx - 0.9, 0, PZ - 0.9], [CHWP[0].gx + 0.9, 1.5, PZ + 0.9]), cabBox(DDC, 0.4), cabBox(DUTY4), ptBox(hzAt, 0.3), ptBox(dtAt, 0.3)), dir: [0.4, 0.62, 1] }); // ⑤ 温度 → 原有集控箱 → 变频器
  VIEW.a4pump5 = () => ({ box: union(box3([CHWP[2].gx - 0.9, 0, PZ - 0.9], [CHWP[0].gx + 0.9, 1.5, PZ + 0.9]), ptBox(hzAt, 0.3), ptBox(dtAt, 0.3)), dir: [0.35, 0.5, 1] }); // ⑤ 最后：水泵降频、温差回升
  const sysBox = () => { const n = nSys(); return n < 2 ? null : box3([SX(n - 1) - 1.0, 0, SZ - 0.7], [SX(1) + 1.0, 2.4, SZ + 0.7]); };
  const ctrlBox = (up) => (isOld() ? cabBox(DDC, up) : cabBox(FB, up)); // FQ24 在哪个柜子里
  VIEW.a4row6 = () => ({ box: union(row.view().box, prow.box(), ctrlBox(0.4)), dir: [0.2, 0.42, 1] });
  VIEW.a4pump6 = () => ({ box: union(prow.box(), ctrlBox(0.4), ...(sysBox() ? [sysBox()] : []), ptBox([csAt().x, 3.9, csAt().z], 0.3)), dir: [0.2, 0.55, 1] });
  // 方式二的镜头（飞奕集控箱在配电室北墙，门朝南：从南边、略偏东看）
  VIEW.a4fspot = () => ({ box: union(cabBox(FB, 0.3), cabBox(DDC, 0)), dir: [0.45, 0.22, 1] }); // ② 北墙预留位（箱子还没挂，按它的大小取景），旁边原有集控箱
  VIEW.a4fbox = () => ({ box: union(cabBox(FB, 0.25), cabBox(DDC, 0)), dir: [0.45, 0.22, 1] }); // ④ 挂箱：飞奕集控箱和旁边客户原有的集控箱一起入画
  VIEW.a4fboxIn = () => ({ box: cabBox(FB, 0.05), dir: [0.12, 0.08, 1], pad: 1.0 }); // 开着门往里看（门往左开，从正面略偏右看）
  VIEW.a4fboxRec = () => ({ box: union(cabBox(FB, 0.4), ptBox(V(FB, REC_FB), 0.3)), dir: [0.18, 0.12, 1] });
  VIEW.a4fboxK = () => ({ box: union(ptBox(V(FB, [0.08, 0.33, 0.06]), 0.17), ptBox(V(FB, [K_X - 0.05, 0.6, 0.14]), 0.05)), dir: [0.12, 0.1, 1] }); // ⑤ 箱子右下半：切换继电器 K、FQ24
  VIEW.a4f485 = () => ({ box: union(cabBox(FB, 0.3), cabBox(CH[1].cc, 0.3), box3([-19.6, 3.3, -3.0], [-14.0, 3.6, -2.8])), dir: [0.3, 0.75, 1] }); // ④ 主机 → 飞奕集控箱的 485 线（沿北墙；1# 主机在更东边，线从画面右边进来）
  VIEW.a4fctl = () => ({ box: union(cabBox(FB, 0.3), cabBox(DDC, 0.2), cabBox(DUTY4, 0.3)), dir: [0.5, 0.7, 1] }); // ④ 控制线：原有集控箱 → 飞奕集控箱 → 4# 柜
  VIEW.a4fpow = () => ({ box: union(cabBox(FB, 0.05), box3([-20.0, 0.85, -2.0], [-19.7, 1.3, -1.6])), dir: [0.45, 0.22, 1] }); // ④ 220V：7# 箱 → 飞奕集控箱
  VIEW.a4dn2 = () => ({ box: union(cabBox(FB, 0.4), cabBox(CH[0].cc, 0.5), cabBox(CH[1].cc, 0.2), ptBox(CLOUD5B, 0.5), ptBox(V(c1, KW5), 0.12)), dir: [0.2, 0.5, 1] }); // ⑤ 云 → 飞奕集控箱 → 两台主机
  VIEW.a4fx4b = () => ({ box: union(box3([CHWP[2].gx - 0.9, 0, PZ - 0.9], [CHWP[0].gx + 0.9, 1.5, PZ + 0.9]), cabBox(FB, 0.4), cabBox(DUTY4), ptBox(hzAt, 0.3), ptBox(dtAt, 0.3)), dir: [0.4, 0.62, 1] }); // ⑤ 温度 → 飞奕集控箱 → 变频器
  const ROOMS_CLOUD = [-13.5, FLOORS[3] + 3.5, -1.0];
  VIEW.rooms6 = () => ({ box: union(rooms.box(), ptBox(ROOMS_CLOUD, 0.7)), dir: [0.15, 0.2, 1] });

  const W01L_KEYS = ['rail1', 'w1', 'ant1', 'rail2', 'w2', 'ant2']; // 不用 w1w / w2w（那根是 W01L 直接接主控板，本条经 WTEE）
  const plan = {
    v2: true,
    mode: M,
    item: '主机 + 水泵',
    fxFlow: 0.8,
    roles: {
      W01L: '装进客户原有的主机控制柜，485 经 WTEE 三通和原有集控一起接主控板，按房间温度远程调出水温度；自带 4G 上云',
      '4G温湿度': '装在典型房间，测实际温湿度，4G 直接上云（插 220V 插座，适配器转 24V）',
      FQ24: '装进客户原有的集控箱，经切换继电器接 4# 柜变频器，按供回水温差调水泵频率；每 2 台水泵一个',
      '温度传感器': '冷冻水供水、回水总管各一支，测温差（进回水温度 + 变送器），线拉回原有集控箱',
    },
    gap: 'WTEE 三通转换器、切换继电器原文没写（照 04 号「控制系统并存」画，待核，不进清单）；温度传感器怎么接进 FQ24、FQ24 怎么上云，原文没写，待核。',
    stages: {
      1: { say: '客户原有集控箱（DDC）管着主机和水泵：主机出水常年 7 ℃，冷冻泵一直 50 Hz 满转，客房其实已经够凉，没人知道。', keys: ['out7', 'a4rooms', 'ddc1'], doors: [], cam: 'a4ddc', quiet: true,
        tour: [{ label: '原有集控箱', cam: 'a4ddc', hold: 3.2 }, { label: '主机', cam: 'a4chl', hold: 3.0 }, { label: '客房', cam: 'rooms', hold: 3.0 }, { label: '水泵', cam: 'a4pumps' }] },
      2: { say: '这些能直接用：主机主控板 485 口（已经接到原有集控）、4# 柜门每台变频器一个转换开关、原有集控箱导轨有空位、客房有 220V 插座。', keys: ['has485', 'pre485', 'presw', 'preddc', 'rsock'], doors: ['c1', 'ddc'], cam: 'in1', quiet: true,
        tour: [{ label: '主机 485 口', cam: 'in1', hold: 3.2 }, { label: '4# 柜门转换开关', cam: 'a4sw', hold: 3.2 }, { label: '原有集控箱空位', cam: 'a4ddcIn', hold: 3.2 }, { label: '客房插座', cam: 'a4sock' }] },
      3: { say: '我们的产品全装进客户原有的柜子，不另加箱子、不贴飞奕标：主机控制柜里 W01L，原有集控箱里 FQ24，客房 4G 温湿度，总管温度传感器。', keys: [...W01L_KEYS, 'wt1', 'wt2', 'fq', 'k', 'krw', 'tCS', 'tEV', 'csw', 'evw', 'r1', 'r1p', 'r2', 'r2p', 'rrule', 'rrec'], doors: ['c1', 'c2', 'ddc'], cam: 'rec1', quiet: true,
        tour: [{ label: 'W01L · 主机控制柜', cam: 'rec1', hold: 3.4 }, { label: 'FQ24 · 原有集控箱', cam: 'a4ddcRec', hold: 3.4 }, { label: '4G 温湿度 · 客房', cam: 'a4rm3', hold: 3.0 }, { label: '温度传感器 · 总管', cam: 'a4hdr3' }] },
      4: { say: '跟着中上方「下一步」一步步装：先主机控制柜，再原有集控箱、总管，最后客房、上云。', quiet: true, cloudScale: 2.0 },
      5: { say: '并存：转换开关打到远程 → 切换继电器得电 → 飞奕接管（原有集控保留做备用）→ W01L 调高出水温度、FQ24 让水泵降频。', keys: ['cloud'], doors: ['ddc'], cam: 'a4sw', fx: true, quiet: true, hideUplink: true, cloudAt: CLOUD5, cloudScale: 1.8,
        tour: [{ label: '4# 柜门 · 转换开关', cam: 'a4sw', hold: 99 }, { label: '原有集控箱 · 切换继电器', cam: 'a4ddcK', hold: 99 }, { label: '主机 · 出水 7 → 9 ℃', cam: 'a4dn', hold: 99 }, { label: '温度 → 原有集控箱', cam: 'a4fx4', hold: 99 }, { label: '水泵 · 50 → 40 Hz', cam: 'a4pump5' }] },
      6: { say: '点 − / + 改台数：机房里的主机、水泵、水系统、客房跟着加减，原有集控箱里的 FQ24、开关电源跟着变，清单跟着变。', keys: ['cloud'], roomRow: true, doors: ['ddc'], cam: 'a4row6', row: true, quiet: true, hideUplink: true, cloudAt: row.cloud, cloudScale: 1.6 },
    },
    // 两种装法（plan-library.js 的 ways）：方式一的步骤就是原来 01-1 做的那 11 步；方式二另写，②③④⑤⑥ 按装法覆盖 stages 里的几项
    ways: [
      { key: 'old', name: '原有柜子里加装', steps: [
        { text: '打开 1# 主机控制柜（客户原有），主控板右边装一段导轨，卡上 W01L（每台主机一个）和开关电源（220V 转 24V，50W）', show: ['rail1', 'w1'], cam: 'in1', doors: ['c1'] },
        { text: '装 WTEE 三通转换器（待核）：主控板 485 口接 WTEE，原来去原有集控箱的 485 线改接到 WTEE，另一路接 W01L', show: ['wt1'], cam: 'a4wt', doors: ['c1'], hand: true },
        { text: '柜顶装 4G 吸盘天线，天线线接到 W01L；开关电源给 W01L 接上 24V，指示灯亮', show: ['ant1'], cam: 'top1', doors: ['c1'] },
        { text: '2# 主机同样装一套：导轨、W01L、开关电源、WTEE、4G 天线', show: ['rail2', 'w2', 'wt2', 'ant2'], cam: 'in2', doors: ['c1', 'c2'] },
        { text: '打开原有集控箱（不另加箱子），中间导轨右段空位卡上 FQ24（每 2 台水泵一个）、切换继电器（待核）和开关电源 50W', show: ['fq', 'k'], cam: 'a4ddcK', doors: ['ddc'] },
        { text: '切换继电器接进原来去 4# 柜变频器的控制线：失电接原有集控（常闭），得电接 FQ24（常开）；开关电源给 FQ24 接上 24V', show: ['krw'], cam: 'a4ddcK', doors: ['ddc'] },
        { text: '冷冻水供水总管装一支温度传感器，线拉回原有集控箱，接 FQ24（接法待核）', show: ['tCS', 'csw'], cam: 'a4cs', doors: [] },
        { text: '冷冻水回水总管同样装一支（进、回各一支 = 一套）', show: ['tEV', 'evw'], cam: 'a4ev', doors: [] },
        { text: '3F 客房后墙 1.5 m 装一台 4G 温湿度，插 220V 插座（适配器转 24V），线顺墙接到温湿度出线口', show: ['r1', 'r1p'], cam: 'b2rm3', doors: [] },
        { text: '4F 客房同样装一台（每个典型房间一个）', show: ['r2', 'r2p'], cam: 'b2rm4', doors: [] },
        { text: '通电上云：W01L、4G 温湿度经 4G 连到飞奕云平台（FQ24 怎么上云，原文没写，待核）', show: ['cloud'], cam: 'upAll', doors: [] },
      ] },
      { key: 'new', name: '新加飞奕箱', steps: [
        { text: '配电室北墙挂一个新的飞奕集控箱（门上贴飞奕标）。客户原有的主机控制柜、原有集控箱都不装东西，只改线', show: ['fbox'], cam: 'a4fbox', doors: [] },
        { text: '打开飞奕集控箱，上面导轨卡上 W01L × 2（每台主机一个），中间导轨卡上 WTEE 三通转换器 × 2（待核）', show: ['fw'], cam: 'a4fboxIn', doors: ['fbox'] },
        { text: '下面导轨卡上 FQ24 × 1（冷冻泵 1#、2# 共用）、切换继电器 K（待核）和开关电源 120W（箱里 3 件产品以上用 120W）', show: ['ff'], cam: 'a4fboxIn', doors: ['fbox'] },
        { text: '接电：220V 从旁边 7# 箱引过来，接开关电源；开关电源出 24V，接 W01L、FQ24 和继电器', show: ['fpow'], cam: 'a4fpow', doors: ['fbox'] },
        { text: '改 485 线：两台主机控制柜里主控板的 485 线（原来接原有集控箱）改拉到飞奕集控箱，接 WTEE；WTEE 一路接 W01L，另一路接回原有集控箱', show: ['f485'], cam: 'a4f485', doors: ['fbox'], hand: true },
        { text: '改控制线：原有集控箱去 4# 柜变频器的控制线，改从飞奕集控箱的切换继电器走：失电接原有集控（常闭），得电接 FQ24（常开）', show: ['fctl'], cam: 'a4fctl', doors: ['fbox'] },
        { text: '冷冻水供水总管装一支温度传感器，线拉到飞奕集控箱，接 FQ24（接法待核）', show: ['tCS', 'fcs'], cam: 'a4cs', doors: [] },
        { text: '冷冻水回水总管同样装一支（进、回各一支 = 一套）', show: ['tEV', 'fev'], cam: 'a4ev', doors: [] },
        { text: '3F 客房后墙 1.5 m 装一台 4G 温湿度，插 220V 插座（适配器转 24V），线顺墙接到温湿度出线口', show: ['r1', 'r1p'], cam: 'b2rm3', doors: [] },
        { text: '4F 客房同样装一台（每个典型房间一个）', show: ['r2', 'r2p'], cam: 'b2rm4', doors: [] },
        { text: '飞奕集控箱顶装两根 4G 吸盘天线接 W01L，通电上云：W01L、4G 温湿度经 4G 连到飞奕云平台（FQ24 怎么上云，原文没写，待核）', show: ['fant', 'cloud'], cam: 'upAll', doors: [] },
      ], stages: {
        2: { say: '这些能直接用：主机主控板 485 口（已经接到原有集控）、4# 柜门每台变频器一个转换开关、客房 220V 插座；配电室北墙有位置挂一个新箱子，旁边 7# 箱有 220V。', keys: ['has485', 'pre485', 'presw', 'fspot', 'rsock'], doors: ['c1'],
          tour: [{ label: '主机 485 口', cam: 'in1', hold: 3.2 }, { label: '4# 柜门转换开关', cam: 'a4sw', hold: 3.2 }, { label: '配电室北墙 · 新箱子的位置', cam: 'a4fspot', hold: 3.2 }, { label: '客房插座', cam: 'a4sock' }] },
        3: { say: '我们的产品全装进一个新加的飞奕集控箱（门上贴飞奕标）：W01L × 2、FQ24、开关电源；客户原有的主机控制柜、原有集控箱不装东西，只改线。客房 4G 温湿度、总管温度传感器照装。',
          keys: ['fbox', 'fw', 'ff', 'fpow', 'f485', 'fctl', 'tCS', 'tEV', 'fcs', 'fev', 'fant', 'r1', 'r1p', 'r2', 'r2p', 'rrule', 'rrec'], doors: ['fbox'], cam: 'a4fboxRec',
          tour: [{ label: '飞奕集控箱（新加）', cam: 'a4fboxRec', hold: 3.4 }, { label: '原有主机控制柜 · 只改线', cam: 'rec1', hold: 3.0 }, { label: '4G 温湿度 · 客房', cam: 'a4rm3', hold: 3.0 }, { label: '温度传感器 · 总管', cam: 'a4hdr3' }] },
        4: { say: '跟着中上方「下一步」一步步装：先挂飞奕集控箱、往箱里装产品、接电，再改 485 线和控制线，装总管温度传感器，最后客房、上云。' },
        5: { say: '并存：转换开关打到远程 → 飞奕集控箱里的切换继电器得电 → 飞奕接管（原有集控保留做备用）→ W01L 调高出水温度、FQ24 让水泵降频。', doors: ['fbox'], cloudAt: CLOUD5B,
          tour: [{ label: '4# 柜门 · 转换开关', cam: 'a4sw', hold: 99 }, { label: '飞奕集控箱 · 切换继电器', cam: 'a4fboxK', hold: 99 }, { label: '主机 · 出水 7 → 9 ℃', cam: 'a4dn2', hold: 99 }, { label: '温度 → 飞奕集控箱', cam: 'a4fx4b', hold: 99 }, { label: '水泵 · 50 → 40 Hz', cam: 'a4pump5' }] },
        6: { say: '点 − / + 改台数：机房里的主机、水泵、水系统、客房跟着加减，飞奕集控箱里的 W01L、FQ24、开关电源跟着变，清单跟着变。', doors: ['fbox'] },
      } },
    ],
    fx: { text: '并存切换：转换开关在远程、切换继电器得电 → 飞奕接管（原有集控保留做备用；打到本地，现场按钮优先）→ W01L 把出水从 7 调到 9 ℃，FQ24 把冷冻泵从 50 降到 40 Hz', dur: DUR, screen: { out: '9.0 ℃', load: '52 %', hi: true } },
    calc: [
      { key: 'chillers', label: '主机台数', def: 2, min: 1, max: 8, cam: 'a4row6' },
      { key: 'rooms', label: '典型房间数', def: 2, min: 1, max: 8, cam: 'rooms6' },
      { key: 'pumps', label: '带变频器的水泵台数', def: 2, min: 1, max: 8, cam: 'a4pump6' },
      { key: 'systems', label: '水系统个数', def: 1, min: 1, max: 4, cam: 'a4pump6' },
    ],
    bom: (v, way) => {
      const f = Math.ceil(v.pumps / 2), big = f >= 3; // 原有集控箱里 FQ24 3 个以上用 120W
      if (way === 'new') { // 方式二：全装在一个飞奕集控箱里，箱里 W01L + FQ24 共 n 件，1～2 件 50W、3 件以上 120W
        const n = v.chillers + f, w = n >= 3 ? 120 : 50;
        return [
          ['W01L', v.chillers, '每台主机一个（装在新加的飞奕集控箱里）'],
          ['4G温湿度', v.rooms, '每个典型房间装一个'],
          ['FQ24', f, '每 2 台水泵一个（装在飞奕集控箱里）'],
          ['温度传感器', v.systems * 2, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）'],
          [`开关电源 ${w}W`, 1, `飞奕集控箱 1 个：箱里 W01L × ${v.chillers} + FQ24 × ${f} 共 ${n} 件（1～2 件用 50W，3 件以上用 120W，按柜内实际供电核定）`],
        ];
      }
      return [
        ['W01L', v.chillers, '每台主机一个（装进原有主机控制柜）'],
        ['4G温湿度', v.rooms, '每个典型房间装一个'],
        ['FQ24', f, '每 2 台水泵一个（装进原有集控箱）'],
        ['温度传感器', v.systems * 2, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）'],
        ['开关电源 50W', v.chillers + (big ? 0 : 1), `${PSU_NOTE}。主机控制柜每台 1 个${big ? '' : '，原有集控箱 1 个'}`],
        ...(big ? [['开关电源 120W', 1, `原有集控箱 1 个：柜里 FQ24 × ${f}（3 件以上用 120W，按柜内实际供电核定）`]] : []),
      ];
    },
  };

  // ---------- 每帧 ----------
  let T = 0, lastFx = 0, seg5 = -1;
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
    // 切换继电器：⑤ 3.2 秒起、⑥ 得电（飞奕接管）；方式一在原有集控箱里（K），方式二在飞奕集控箱里（K2）
    const kOn = on && (row6 || (fx && t >= T_K));
    K.set(kOn && isOld());
    K2.set(kOn && isNew());
    // 主机柜门屏：现在听谁的
    for (const c of CH) {
      const out = c.on ? ((fx && t >= T_OUT) || row6 ? ['9.0 ℃', '#7ff0b0'] : ['7.0 ℃']) : ['—'];
      const who = kOn ? ['飞奕集控', '#9fe6ff'] : ['原有集控', '#ffc874'];
      c.scr.set([`冷机 ${c.n}# · ${c.on ? '运行' : '备用'} · 远程`, ['冷冻出水', out[0], out[1]], ['负荷', c.on ? ((fx && t >= T_OUT) || row6 ? '52 %' : '60 %') : '0 %'], ['控制权', who[0], who[1]]]);
    }
    // ⑤ 牌子
    const s0 = fx && tourI() === 0;
    tSw.userData.hidden = !(s0 && t > 0.15);
    if (s0) {
      const local = t < T_SW1;
      html(tSw, local ? '转换开关在<b>本地</b>：现场按钮说了算<br>本地优先级最高 · 集控都控不了' : '转换开关打到<b>远程</b> → 交给集控');
      tSw.element.classList.toggle('tag-warn', local);
      tSw.element.classList.toggle('tag-cmd', !local);
    }
    const s1 = fx && tourI() === 1;
    for (const [tg, mine] of [[tK, isOld()], [tK2, isNew()]]) {
      tg.userData.hidden = !(s1 && mine);
      if (!(s1 && mine)) continue;
      html(tg, t < T_K ? '切换继电器 K <b>失电</b> → 常闭 · 原有集控在控' : '切换继电器 K <b>得电</b> → 常开 · <b>FQ24 接管</b><br>原有集控保留，做备用');
      tg.element.classList.toggle('tag-cmd', t >= T_K);
    }
    // 下发、光点
    const dnOn = fx && t > T_DN && t < T_CMD ? 1 : 0;
    for (const d of down) d(dt, dnOn && isOld() ? 1 : 0, X.camera);
    // 方式二：云平台 ⇄ 飞奕集控箱顶的两根天线
    const upOn = on && has('fant') && has('cloud') && (row6 || !LIB.plan?.stages?.[LIB.stage]?.hideUplink) ? 1 : 0; // ⑥ 主机一排不连云（W01L 不在主机柜里），改由飞奕集控箱连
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
    toVfd(isOld() ? kv : null);
    fToVfd(isNew() ? kv : null);
    // 原有集控箱里的 FQ24、开关电源：⑥ 按水泵台数（每 2 台一个；3 个以上用 120W）
    const f = row6 ? nFq() : 1, big = f >= 3;
    fqMore.forEach((g, j) => (g.visible = on && has('fq') && j + 1 < f));
    if (on && has('fq')) {
      p50.g.visible = !big;
      p120.g.visible = big;
      if (p50.tag) p50.tag.userData.hidden = big;
      if (p120.tag) p120.tag.userData.hidden = !big;
    }
    tDdc6.userData.hidden = !(row6 && isOld());
    if (row6 && isOld()) html(tDdc6, `<b>原有集控箱</b> · FQ24 × ${f} · 开关电源 ${big ? 120 : 50}W`);
    // 方式二：飞奕集控箱里的 W01L、WTEE 按主机台数，FQ24 按水泵台数；开关电源按箱里件数（W01L + FQ24，3 件以上 120W）
    const nc = row6 ? Math.max(1, Math.min(8, LIB.qty?.chillers ?? 2)) : 2, nf = row6 ? nFq() : 1, fbig = nc + nf >= 3;
    fWMore.forEach((g, j) => (g.visible = on && has('fw') && j + 3 <= nc));
    fTMore.forEach((g, j) => (g.visible = on && has('fw') && j + 3 <= nc));
    fFqMore.forEach((g, j) => (g.visible = on && has('ff') && j + 2 <= nf));
    if (on && has('ff')) {
      f50.g.visible = !fbig;
      f120.g.visible = fbig;
      if (f50.tag) f50.tag.userData.hidden = fbig;
      if (f120.tag) f120.tag.userData.hidden = !fbig;
    }
    tFb6.userData.hidden = !(row6 && isNew());
    if (row6 && isNew()) html(tFb6, `<b>飞奕集控箱</b> · W01L × ${nc} · FQ24 × ${nf} · 开关电源 ${fbig ? 120 : 50}W`);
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
  return { plan, tick, region: ['chillers', 'pumps', 'duty', 'headers', rbox(-20.1, 0, -3.05, -17.7, 3.8, -1.4), ...[2, 3].flatMap((fi) => [rbox(-12.6, FLOORS[fi], -3.0, -6.9, FLOORS[fi] + 3.0, 0.8), rbox(-6.9, FLOORS[fi] + 2.4, -3.0, -4.6, FLOORS[fi] + 3.0, 0.8)])] };
}
