// 方案库 · 水冷机组 · 非节能需求 · 序号 13「本地系统」（原文没给指标：本地服务器；公网固定IP；本地部署机房群控系统；原文备注：所有接线均走有线，不能使用4G免接线）。A 楼 B1，方案号 15。原文第 81-85 行。
// 画面为主（v2，照 plans/a1.js、a3.js 写；2026-11-09，01-2 号窗口）。这一条不讲省电，讲客户要的东西：
//   ① 常规做法是设备 4G 上飞奕云平台；这个客户要求本地部署、公网固定 IP、全部有线 → ② 机房后墙有地方放服务器机柜，运营商光纤进楼，主机控制柜、4# 柜变频器有通讯口 →
//   ③ 服务器机柜（光猫 + 交换机 + 本地服务器 + 机架显示器），群控系统装在本地服务器上 → ④ 照施工顺序 7 步：放机柜、装设备、光纤开通公网固定 IP、主机和 4# 柜拉网线、部署系统、远程登录调试 →
//   ⑤ 数据经网线进本地服务器 → 外网断了现场照常调度 → 运维人员在楼外经公网固定 IP 登录 → ⑥ 填接入设备台数，交换机上的口跟着亮。
// 原文三样都不是飞奕产品（本地服务器、公网固定 IP 是第三方 / 运营商的；本地部署的群控系统按飞奕平台本地版画，待核），META.products 空着，底部没有产品卡片。
// 原文没写：要不要 FQ11、主机和变频器接哪个口（485 还是网口）、配套原则 —— 画面里都标「待核」；交换机、光猫、机架显示器是本地部署必要的配套，画成示意，不进清单。
// 数字（出水 7 ℃、冷冻泵 50 → 45 Hz）、界面内容都是示意。本条的件只登记方案号 15。
// 11-10 线变细（用户：太粗像水管）：柜外网线半径 0.009、光纤 0.007，柜内跳线 0.0035；光点也调小。
import { pipe, block, mat, SUP, RET } from '../kit/equipment.js';
import { tray, labelHider } from './a7-parts.js';
import { rackFrame, ont, switch16, server2u, kvm, drawReq, drawCut, drawLaptop, draw4G } from './a13-parts.js';

export const META = { mode: 15, name: '水冷机组 · 本地系统', products: [] };

export default function planA13(ctx) {
  const { X, THREE, LIB, item, world, door, DUTY4, duty4Sw = [], AX0, c1, c2, VIEW, V, cabBox, ptBox, union, chlBox, link, waves, pulse, sprite, drawCloud, SIG, BLUE, ORANGE, GREEN } = ctx;
  const M = META.mode, ME = [M];
  const V3 = THREE.Vector3, TG = 'tag tag-main tag-lib';
  const bx = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new V3(x0, y0, z0), new V3(x1, y1, z1));
  const NET = '#3c4b5e', FIBER = '#f2c230'; // 网线（和第 5 条一样的深灰蓝）、光纤（黄）
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const tourI = () => LIB.tourI ?? 0;
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1);
  const fxNow = () => LIB.stage === 5 && LIB.fx;

  // ---------- 服务器机柜：B1 后墙东段落地（外滩源原来 3 台智能模块控制柜的位置，方案库里那 3 台藏着），前门朝南（+z），玻璃门 ----------
  const RK = { x: -5.8, z: -2.62, w: 0.6, h: 1.9, d: 0.6 };
  const rk = X.cabinet({
    at: [RK.x, 0, RK.z], w: RK.w, h: RK.h, d: RK.d, plate: ['本地', '服务器机柜'], name: '服务器机柜', near: true, fly: true,
    shell: mat('#2a2f35', { rough: 0.45, metal: 0.4 }), doorMat: new THREE.MeshStandardMaterial({ color: '#2b3a46', transparent: true, opacity: 0.38, roughness: 0.15, metalness: 0.3, depthWrite: false }),
    interior: (g, o) => rackFrame(g, o), view: 2.3,
  });
  door('rack', rk);
  item('rk', ME, rk.g);
  const FR = RK.d / 2 - 0.1; // 设备面板的 z（柜子坐标，门里面 10 cm）
  const grp = (key) => {
    const g = new THREE.Group();
    rk.g.add(g);
    item(key, ME, g);
    return g;
  };
  const gOnt = grp('ont'), gSw = grp('sw'), gSrv = grp('srv'), gKvm = grp('kvm');
  const ontLeds = ont(gOnt, { y: 1.66, front: FR });
  const SW = switch16(gSw, { y: 1.46, front: FR });
  const SRV = server2u(gSrv, { y: 0.72, front: FR });
  const KVM = kvm(gKvm, { y: 0.98, front: FR });
  {
    const P = new THREE.Group(); // 盲板：没装设备的地方一条条灰色挡板（机柜看起来是满的）
    for (const [y0, y1] of [[0.1, 0.7], [0.84, 0.96], [1.52, 1.64]]) block(P, [-0.222, y0, FR - 0.01], [0.222, y1, FR], mat('#3a3f45', { rough: 0.5, metal: 0.3 }));
    rk.g.add(P);
    item('rk', ME, P);
  }
  // 柜内跳线：服务器 → 交换机第 1 口、光猫 → 交换机第 2 口（上联），沿右边理线
  const port = (k) => SW.ports[k];
  const jumper = (a, b, col, r = 0.0035) => pipe(rk.g, [a, [a[0], a[1], FR + 0.03], [0.205, a[1], FR + 0.03], [0.205, b[1] + 0.02, FR + 0.03], [b[0], b[1] + 0.02, FR + 0.03], [b[0], b[1], b[2] + 0.005]], r, col);
  item('srv', ME, jumper([0.12, 0.72 + 0.06, FR + 0.002], port(0), '#2f6fd8'));
  item('ont', ME, jumper([0.06, 1.66 + 0.02, FR - 0.04], port(1), '#e8c22a'));

  // ---------- 外面拉进来的线（世界坐标）：顶上走桥架，从机柜顶的走线口下来，接交换机 3 号口起 ----------
  const RT = (dx) => V(rk, [dx, RK.h, -RK.d / 2 + 0.14]); // 机柜顶走线口里的点
  const TZ = -2.75, TY = 3.42; // 桥架：沿后墙，离地 3.42 m
  const runs = []; // { key, pts, port, label }
  const topOf = (cab) => V(cab, [0, cab.h, 0]);
  [[c1, 'n1', 2, '1# 主机控制柜'], [c2, 'n1', 3, '2# 主机控制柜']].forEach(([cab, key, p, name], i) => {
    const t = topOf(cab), y = TY + 0.03 + i * 0.03, z = TZ + 0.02 + i * 0.03, e = RT(-0.12 + i * 0.03);
    runs.push({ key, port: p, name, pts: [t, [t[0], y, t[2]], [t[0], y, z], [e[0], y, z], [e[0], y, e[2]], e] });
  });
  if (DUTY4) {
    const t = topOf(DUTY4), y = TY + 0.09, z = TZ + 0.08, e = RT(-0.06);
    runs.push({ key: 'n2', port: 4, name: '4# 柜（冷冻泵变频器）', pts: [t, [t[0], y, t[2]], [t[0], y, z], [e[0], y, z], [e[0], y, e[2]], e] });
  }
  for (const r of runs) item(r.key, ME, pipe(world, r.pts, 0.009, NET));
  // 桥架：后墙一路（配电室西头 → 机柜上方），4# 柜那一段沿 z 过来
  item('n1', ME, tray(world, { axis: 'x', from: Math.min(...runs.map((r) => r.pts[0][0])) - 0.2, to: RK.x + 0.1, y: TY, at: TZ + 0.05, width: 0.16 }));
  if (DUTY4) item('n2', ME, tray(world, { axis: 'z', from: TZ - 0.03, to: topOf(DUTY4)[2] + 0.1, y: TY, at: topOf(DUTY4)[0], width: 0.14 }));
  // 柜内：线从走线口下来，沿左边理线接到交换机的口
  for (const r of runs) {
    const e = r.pts[r.pts.length - 1], loc = rk.g.worldToLocal(new V3(...e)), p = port(r.port);
    item(r.key, ME, pipe(rk.g, [[loc.x, RK.h, loc.z], [loc.x, 1.6, loc.z], [-0.215, 1.6, FR + 0.03], [-0.215, p[1] + 0.025, FR + 0.03], [p[0], p[1] + 0.025, FR + 0.03], [p[0], p[1], p[2] + 0.005]], 0.0035, NET));
  }
  // 主机控制柜、4# 柜那头：接口待核（485 还是网口，原文没写）
  // 两台主机挨得远，各一块牌时 2# 那块会被左边的面板切掉：合成一块，放在 1# 主机控制柜上
  item(() => LIB.installed.has('n1') && (stepNow() === 3 || (LIB.stage === 3 && tourI() === 1)), ME, X.tag(world, '1#、2# 主机控制柜 → 网线 → 交换机<br><span style="color:#8a5a00">接主控板哪个口（485 / 网口）待核</span>', [topOf(c1)[0], topOf(c1)[1] + 0.35, topOf(c1)[2]], `${TG} tag-note`));
  if (DUTY4) item(() => LIB.installed.has('n2') && (stepNow() === 4 || (LIB.stage === 3 && tourI() === 1)), ME, X.tag(world, '4# 柜冷冻泵变频器 → 网线 → 交换机<br><span style="color:#8a5a00">变频器 485 口要不要转换、要不要 FQ24，原文没写（待核）</span>', [topOf(DUTY4)[0] + 0.3, topOf(DUTY4)[1] + 0.8, topOf(DUTY4)[2]], `${TG} tag-note`)); // 抬高：别压在柜子自己的「点击开门」牌上

  // ---------- 运营商光纤：东墙上的弱电进线箱（预设：楼里有光纤进线）→ 顶上 → 机柜顶 → 光猫 ----------
  const EB = { x: -2.06, y: 2.75, z: -2.62 }; // 进线箱（挂东墙内侧，箱门朝西）
  const entry = new THREE.Group();
  world.add(entry);
  block(entry, [EB.x - 0.08, EB.y - 0.2, EB.z - 0.17], [EB.x + 0.04, EB.y + 0.2, EB.z + 0.17], mat('#c9cdd0', { rough: 0.5 }));
  block(entry, [EB.x - 0.085, EB.y - 0.18, EB.z - 0.15], [EB.x - 0.08, EB.y + 0.18, EB.z + 0.15], mat('#b9bec2', { rough: 0.5 }));
  pipe(entry, [[-1.6, EB.y + 0.12, EB.z], [EB.x + 0.04, EB.y + 0.12, EB.z]], 0.007, FIBER); // 光纤从墙外穿进来
  item('p13wall', ME, entry);
  const eTop = RT(0.1);
  const cutX = -3.4;
  const fA = [[EB.x - 0.02, EB.y + 0.2, EB.z], [EB.x - 0.02, 3.3, EB.z], [cutX, 3.3, EB.z]];
  const fC = [[cutX, 3.3, EB.z], [cutX - 0.3, 3.3, EB.z]];
  const fB = [[cutX - 0.3, 3.3, EB.z], [eTop[0], 3.3, EB.z], [eTop[0], 3.3, eTop[2]], eTop];
  const fiberA = pipe(world, fA, 0.007, FIBER), fiberB = pipe(world, fB, 0.007, FIBER), fiberC = pipe(world, fC, 0.007, FIBER);
  item('fib', ME, fiberA, fiberB);
  const cutNow = () => fxNow() && LIB.fxT >= TL.cut0 && LIB.fxT < TL.cut1;
  item(() => LIB.installed.has('fib') && !cutNow(), ME, fiberC);
  {
    const loc = rk.g.worldToLocal(new V3(...eTop));
    item('fib', ME, pipe(rk.g, [[loc.x, RK.h, loc.z], [loc.x, 1.7, loc.z], [0.04, 1.7, FR - 0.12], [0.04, 1.685, FR - 0.12]], 0.004, FIBER));
  }
  const cut = sprite(drawCut, 0.95, 0.95);
  cut.position.set(cutX - 0.15, 3.85, EB.z);
  SIG.add(cut);
  item(() => LIB.open && cutNow(), ME, cut);

  // ---------- 读数牌 / 说明牌 ----------
  // ① 常规做法：设备 4G 上飞奕云平台（蓝线） + 客户要求卡
  const CLOUD = [-10.5, 4.6, 1.8], CV = new V3(...CLOUD);
  const cloudIcon = sprite(drawCloud, 1.8, 1.08);
  cloudIcon.position.copy(CV);
  SIG.add(cloudIcon);
  const g4 = sprite(draw4G, 3.0, 0.4);
  g4.position.set(CLOUD[0], CLOUD[1] + 0.95, CLOUD[2]);
  SIG.add(g4);
  const req = sprite(drawReq, 2.6, 1.3);
  req.position.set(-5.6, 2.2, 0.2);
  SIG.add(req);
  item(() => LIB.stage === 1 && LIB.open && tourI() === 0, ME, cloudIcon, g4);
  item(() => LIB.stage === 1 && LIB.open && tourI() === 1, ME, req);
  const srcs = [topOf(c1), topOf(c2), DUTY4 ? topOf(DUTY4) : null].filter(Boolean).map((p) => new V3(p[0], p[1] + 0.25, p[2]));
  const ups = srcs.map((p) => [waves(SIG, p.toArray(), { size: 0.35 }), link(SIG, p, CV, { color: BLUE, lift: 0.8, dots: 4, speed: 0.45, opacity: 0.85, near: 0.04, far: 0.14 })]);
  // ② 预设：机柜放哪（地上一块绿框）、运营商光纤进线（进线箱）、设备有通讯口
  const GLOW = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const site = new THREE.Mesh(new THREE.PlaneGeometry(RK.w + 0.2, RK.d + 0.2), GLOW);
  site.rotation.x = -Math.PI / 2;
  site.position.set(RK.x, 0.02, RK.z);
  world.add(site);
  item('p13site', ME, site);
  item(() => LIB.installed.has('p13site') && tourI() === 0, ME, X.tag(world, '<b>这里</b>放服务器机柜（机房后墙，离设备近）', [RK.x, 1.3, RK.z + 0.3], `${TG} tag-note`));
  item(() => LIB.installed.has('p13wallTag') && tourI() === 1, ME, X.tag(world, '<b>运营商光纤进楼</b>（弱电进线箱）<br>申请开通公网固定 IP', [EB.x - 0.3, EB.y + 0.55, EB.z], `${TG} tag-note`));
  item(() => LIB.installed.has('p13ports') && tourI() === 2, ME, X.tag(world, '1#、2# 主机控制柜：有通讯口', [topOf(c1)[0], topOf(c1)[1] + 0.3, topOf(c1)[2]], `${TG} tag-note`), ...(DUTY4 ? [X.tag(world, '4# 柜：冷冻泵变频器有 485 口', [topOf(DUTY4)[0] + 0.3, topOf(DUTY4)[1] + 0.3, topOf(DUTY4)[2]], `${TG} tag-note`)] : []));
  // ③ 机柜里各件的名字牌、配套原则牌（原文三样都没写配套原则）
  const at = (x, y) => V(rk, [x, y, FR + 0.04]);
  const names = [
    ['ont', '光猫 · 运营商光纤 · 公网固定 IP', at(-0.45, 1.69)],
    ['sw', '交换机 · 设备网线都接这里', at(0.48, 1.5)],
    ['kvm', '机架显示器 · 群控系统界面', at(-0.48, 1.12)],
    ['srv', '本地服务器 · 群控系统装在这里', at(0.48, 0.78)],
  ];
  const nameTags = names.map(([key, t, p]) => [key, X.tag(world, t, p, TG)]);
  const atRack = () => (LIB.stage === 3 && tourI() === 0) || [1, 5].includes(stepNow()) || LIB.stage === 6;
  for (const [key, t] of nameTags) item(() => LIB.installed.has(key) && atRack() && !(key === 'sw' && LIB.stage === 6), ME, t);
  item('p13rule', ME, X.tag(world, '<b>本地服务器 · 公网固定 IP · 本地部署群控系统</b><br>原文没写配套原则，先按每个项目 1 套（待核）<br><span style="color:#8a5a00">要不要放 FQ11，原文没写（待核）</span>', [RK.x + 1.05, 1.15, RK.z + 0.25], `${TG} tag-rule`));
  // ④ 第 6 步：部署系统；全部有线、不装 4G
  item(() => LIB.installed.has('dep') && stepNow() === 5, ME, X.tag(world, '<b>群控系统装在本地服务器上</b><br>所有接线走有线，不装 4G 天线（原文备注）', [RK.x - 0.95, 2.1, RK.z + 0.25], `${TG} tag-note`));
  // ⑤ 说明牌（按时间换）
  const S5 = () => fxNow();
  item(() => S5() && tourI() === 0, ME, X.tag(world, '<b>数据经网线进本地服务器</b> · 不出楼', [RK.x - 1.1, 2.3, RK.z + 0.3], `${TG} tag-cmd`));
  item(() => S5() && tourI() === 1 && LIB.fxT >= TL.cut0 + 0.5, ME, X.tag(world, '<b>外网断了</b>：本地照常采数据、照常下发指令', [RK.x - 1.1, 2.3, RK.z + 0.3], `${TG} tag-cmd`));
  item(() => S5() && tourI() === 2, ME, X.tag(world, '<b>运维人员在楼外</b>：经公网固定 IP 登录本地系统<br><span style="color:#8a5a00">账号权限、安全做法原文没写（待核）</span>', [-2.9, 4.2, EB.z], `${TG} tag-cmd`));
  // 楼外的运维电脑（④ 第 7 步、⑤ 第 3 站）
  const REMOTE = [0.6, 3.4, EB.z];
  const laptop = sprite(drawLaptop, 1.7, 1.4);
  laptop.position.set(...REMOTE);
  SIG.add(laptop);
  const showRemote = () => (LIB.installed.has('rmt') && stepNow() === 6) || (S5() && tourI() === 2);
  item(() => LIB.open && showRemote(), ME, laptop);
  const remoteLink = link(SIG, new V3(REMOTE[0] - 0.3, REMOTE[1] - 0.1, REMOTE[2]), new V3(-1.6, EB.y + 0.12, EB.z), { color: BLUE, lift: 0.4, dots: 4, speed: 0.5, opacity: 1, near: 0.05, far: 0.2 });

  // ---------- 光点：设备 → 机柜（数据，绿）、机柜 → 4# 柜（指令，橙）、光纤里（远程登录，蓝） ----------
  const path = (pts) => {
    const p = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) p.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return p;
  };
  const dataDots = runs.map((r) => [0, 1, 2].map(() => pulse(SIG, path(r.pts), { color: '#b8ffcf', r: 0.04 })));
  const cmdRun = runs.find((r) => r.key === 'n2');
  const cmdDots = cmdRun ? [0, 1, 2].map(() => pulse(SIG, path(cmdRun.pts), { color: '#ffb86b', r: 0.045 })) : [];
  const fibDots = [0, 1].map(() => pulse(SIG, path([...fA, ...fC.slice(1), ...fB.slice(1)]), { color: '#9ad8ff', r: 0.04 }));
  const portPatch = SW.ports.map((p, k) => (k < 5 ? null : pipe(rk.g, [[p[0], p[1], p[2] + 0.005], [p[0], p[1] - 0.03, FR + 0.03], [-0.215, p[1] - 0.03, FR + 0.03], [-0.215, 1.58, FR + 0.03]], 0.0035, NET))); // ⑥ 多接的设备：示意跳线
  portPatch.forEach((m) => m && (m.visible = false));
  const portTag = X.tag(world, '', at(0.5, 1.5), `${TG} tag-rule`);
  item(() => LIB.stage === 6 && LIB.open, ME, portTag);

  // ---------- 镜头（自动取景） ----------
  const rkBox = (up = 0) => cabBox(rk, up);
  const ebBox = (r = 0.5) => ptBox([EB.x, EB.y, EB.z], r);
  VIEW.p13all = () => ({ box: union(chlBox(0), chlBox(1), ptBox(CLOUD, 0.9), ptBox(g4.position.toArray(), 0.5)), dir: [0.25, 0.4, 1] });
  VIEW.p13req = () => ({ box: union(ptBox(req.position.toArray(), 1.3), bx(RK.x - 0.5, 0, RK.z - 0.3, RK.x + 0.5, 1.0, RK.z + 0.3)), dir: [0.2, 0.2, 1] });
  VIEW.p13site = () => ({ box: union(bx(RK.x - 0.6, 0, RK.z - 0.4, RK.x + 0.6, 1.4, RK.z + 0.6), ptBox(req.position.toArray(), 0.6)), dir: [0.3, 0.45, 1] });
  VIEW.p13wall = () => ({ box: union(ebBox(0.6), ptBox([EB.x - 0.3, EB.y + 0.55, EB.z], 0.3)), dir: [-1, 0.3, 0.45] });
  VIEW.p13dev = () => ({ box: union(cabBox(c1, 0.4), cabBox(c2, 0.4), DUTY4 ? cabBox(DUTY4, 0.4) : rkBox()), dir: [0.35, 0.6, 1] });
  VIEW.p13rack = () => ({ box: union(rkBox(0.15), ptBox([RK.x + 1.05, 1.15, RK.z + 0.25], 0.35)), dir: [0.3, 0.15, 1] });
  VIEW.p13in = () => ({ box: union(bx(RK.x - 0.3, 0.65, RK.z + 0.1, RK.x + 0.3, 1.78, RK.z + 0.5), ptBox(at(-0.48, 1.12), 0.12), ptBox(at(0.48, 0.78), 0.12)), dir: [0.18, 0.12, 1], pad: 1.05 });
  VIEW.p13fiber = () => ({ box: union(rkBox(0.2), ebBox(0.4), ptBox([cutX, 3.3, EB.z], 0.2)), dir: [0.15, 0.35, 1] });
  VIEW.p13chl = () => ({ box: union(cabBox(c1, 0.6), cabBox(c2, 0.6), rkBox(0.2), ptBox([RK.x, TY, TZ], 0.2)), dir: [0.25, 0.6, 1] });
  VIEW.p13duty = () => ({ box: DUTY4 ? union(cabBox(DUTY4, 0.8), ptBox([topOf(DUTY4)[0] + 0.3, topOf(DUTY4)[1] + 0.8, topOf(DUTY4)[2]], 0.3)) : rkBox(), dir: [1, 0.4, 0.55] });
  VIEW.p13screen = () => ({ box: union(ptBox(V(rk, [0, KVM.center[1], FR + 0.1]), 0.32), ptBox([RK.x - 0.95, 2.1, RK.z + 0.25], 0.2)), dir: [0.12, 0.1, 1], pad: 1.04 });
  VIEW.p13remote = () => ({ box: union(rkBox(0.2), ebBox(0.3), ptBox(REMOTE, 0.6), ptBox([-2.9, 4.2, EB.z], 0.3)), dir: [0.12, 0.3, 1] });
  VIEW.p13data = () => ({ box: union(cabBox(c1, 0.3), cabBox(c2, 0.3), rkBox(0.2), DUTY4 ? cabBox(DUTY4, 0.3) : rkBox(), ptBox([RK.x - 1.1, 2.3, RK.z + 0.3], 0.3)), dir: [0.3, 0.6, 1] });
  VIEW.p13cut = () => ({ box: union(rkBox(0.2), ebBox(0.3), ptBox([cutX, 3.85, EB.z], 0.5), ptBox([RK.x - 1.1, 2.3, RK.z + 0.3], 0.3)), dir: [0.15, 0.3, 1] });

  // ⑤ 时间线（秒）：巡看三站 数据进本地 0～4.2 → 外网断开 4.2～8.4 → 楼外远程登录 8.4 起
  //   0.3～3.8 设备数据（绿光点）经网线进机柜；4.6 光纤断开（红 ✕，界面「外网已断开」），5.2～7.6 数据照跑、本地下发指令（橙光点 → 4# 柜，冷冻泵 50 → 45 Hz）；
  //   8.2 光纤接回；8.8～11.6 楼外运维电脑经公网固定 IP 登录（蓝光点进光纤，界面「运维人员已登录」）；12.2 放完
  const TL = { s: [4.2, 8.4], data: [0.3, 3.8], cut0: 4.6, cut1: 8.2, cmd: [5.6, 7.2], hz: 6.6, rmt: [8.8, 11.6], dur: 12.2 };

  const plan = {
    v2: true,
    mode: M,
    item: '本地系统',
    cloudAt: CLOUD,
    roles: {},
    gap: '原文三样都不是飞奕产品，也没写配套原则；要不要 FQ11、主机和变频器接哪个口，原文没写（待核）。',
    stages: {
      1: { say: '常规做法是设备 4G 上飞奕云平台；这个客户要求：系统装在本地服务器上、公网固定 IP、所有接线走有线，不能用 4G。', keys: [], hide: ['cloud'], doors: [], cam: 'p13all', quiet: true, tour: [{ label: '常规做法：4G 上云', cam: 'p13all', hold: 3.6 }, { label: '这个客户的要求', cam: 'p13req' }] },
      2: { say: '机房后墙有地方放服务器机柜；运营商光纤已经进楼，能开通公网固定 IP；主机控制柜、4# 柜变频器都有通讯口。', keys: ['p13site', 'p13wall', 'p13wallTag', 'p13ports'], hide: ['cloud'], doors: [], cam: 'p13site', quiet: true, tour: [{ label: '服务器机柜放这里', cam: 'p13site', hold: 3.2 }, { label: '运营商光纤进楼', cam: 'p13wall', hold: 3.2 }, { label: '设备有通讯口', cam: 'p13dev' }] },
      3: { say: '一台服务器机柜：光猫（公网固定 IP）、交换机、本地服务器（装群控系统）、机架显示器；主机和 4# 柜都用网线接进来。', keys: ['rk', 'ont', 'sw', 'srv', 'kvm', 'p13wall', 'fib', 'n1', 'n2', 'dep', 'p13rule'], hide: ['cloud'], doors: ['rack'], cam: 'p13rack', quiet: true, tour: [{ label: '服务器机柜', cam: 'p13rack', hold: 3.6 }, { label: '主机、变频柜走网线', cam: 'p13chl' }] },
      4: { say: '跟着中上方「下一步」一步步装。', quiet: true },
      5: { say: '这一条不省电，讲本地部署带来的东西：数据在本地、断外网照常控制、楼外经公网固定 IP 访问。', keys: ['p13wall'], hide: ['cloud', 'p13rule'], doors: ['rack'], cam: 'p13data', fx: true, quiet: true, tour: [{ label: '数据进本地服务器', cam: 'p13data', hold: TL.s[0] }, { label: '外网断了照常控制', cam: 'p13cut', hold: TL.s[1] - TL.s[0] }, { label: '楼外远程登录', cam: 'p13remote' }] },
      6: { say: '点 − / + 改要接进本地系统的设备台数，交换机上的口跟着亮；原文三样都没写配套原则，清单先按每个项目 1 套（待核）。', keys: ['p13wall'], hide: ['cloud', 'p13rule'], doors: ['rack'], cam: 'p13in', quiet: true },
    },
    steps: [
      { text: '机房后墙放一台服务器机柜，打开前门', show: ['rk'], cam: 'p13rack', doors: ['rack'] },
      { text: '机柜里装本地服务器、交换机、机架显示器，跳线接好', show: ['srv', 'sw', 'kvm'], cam: 'p13in', doors: ['rack'] },
      { text: '运营商光纤从弱电进线箱拉进机柜，接光猫，开通公网固定 IP', show: ['p13wall', 'fib', 'ont'], cam: 'p13fiber', doors: ['rack'] },
      { text: '1#、2# 主机控制柜拉网线，沿桥架进机柜接交换机（接主控板哪个口待核）', show: ['n1'], cam: 'p13chl', doors: [] },
      { text: '配电室 4# 柜（冷冻泵变频器）拉网线进机柜接交换机（变频器的 485 口怎么接进来，原文没写，待核）', show: ['n2'], cam: 'p13duty', doors: ['duty4'] },
      { text: '本地服务器上部署机房群控系统；所有接线走有线，不装 4G 天线（原文备注）', show: ['dep'], cam: 'p13screen', doors: ['rack'] },
      { text: '调试：运维人员在楼外用电脑，经公网固定 IP 登录本地系统', show: ['rmt'], cam: 'p13remote', doors: ['rack'] },
    ],
    fx: { text: '主机、水泵的数据经网线进本地服务器 → 外网断了，本地照常采数据、照常下发 → 运维人员在楼外经公网固定 IP 登录（不讲省电；界面和读数是示意）', dur: TL.dur },
    calc: [{ key: 'devs', label: '要接进本地系统的设备（台）', def: 3, min: 1, max: 14, cam: 'p13in' }],
    bom: () => [
      ['本地服务器', 1, '原文没写配套原则，先按每个项目 1 台（待核）'],
      ['公网固定IP', 1, '运营商开通，每个项目 1 个（待核）'],
      ['本地部署机房群控系统', 1, '装在本地服务器上，每个项目 1 套（待核）'],
    ],
  };

  // ---------- 每帧 ----------
  const pumpNames = labelHider(world, (t) => /^冷冻水泵|^冷却水泵|^冷冻泵进水管|^冷却泵出水管/.test(t));
  let mains = null, mainsHid = false;
  const findMains = () => (window.__scene?.PIPES ?? []).filter((e) => (e.color === SUP || e.color === RET) && e.r > 0.1 && e.points.some((p) => p.x < -15) && e.points.some((p) => p.x > -9)).map((e) => e.mesh);
  let T = 0, lastT = 0, sec = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, fx = on && fxNow(), t = fx ? LIB.fxT : 0;
    if (fx && t < lastT - 0.3) { // 点了「再放一遍」：巡看也回到开头
      try {
        const L = window.__lib;
        if (L) (L.S.tour.auto = true), L.tourGo(0);
      } catch (err) {
        console.warn('方案库 13：重放时巡看没能回到开头', err);
      }
    }
    lastT = t;
    pumpNames(on);
    // 4# 柜门上两台冷冻泵变频器的转换开关（共用部分每帧先摆回「手动」）：系统部署好、本地系统接管调频以后在「自动」（⑤ 里本地下发 50 → 45 Hz）
    if (on && (LIB.stage >= 5 || LIB.installed.has('dep'))) for (const sw of duty4Sw) sw.set?.(1);
    // 冷冻水总管（整根粗管，一头在保留区里不虚化）：镜头在后墙、配电室这边时横在镜头前，本条一直收起（本条不讲水）
    if (on || mainsHid) {
      mains ??= findMains();
      for (const m of mains) m.visible = !on;
      mainsHid = on;
    }
    // ① 常规做法：4G 上云的蓝线
    const up1 = on && LIB.stage === 1 && tourI() === 0 ? 1 : 0;
    for (const [w, l] of ups) w(dt, up1, X.camera), l(dt, up1, X.camera);
    GLOW.opacity = 0.2 + 0.3 * (0.5 + 0.5 * Math.sin(T * 5));
    // 机柜里的灯、界面
    const powered = on && LIB.installed.has('srv');
    const netOk = on && LIB.installed.has('fib') && !cutNow();
    SRV.power(powered ? 1 : 0);
    SRV.disk.forEach((f, k) => f(powered ? (Math.sin(T * (7 + k * 3) + k) > 0.3 ? 1 : 0.15) : 0));
    ontLeds[0](netOk ? 1 : 0); // PON
    ontLeds[1](netOk ? (Math.sin(T * 9) > 0 ? 1 : 0.2) : 0); // LAN
    ontLeds[2](on && LIB.installed.has('fib') && !netOk ? (Math.sin(T * 6) > 0 ? 1 : 0.1) : 0); // LOS（光纤断了红灯闪）
    ontLeds[3](on && LIB.installed.has('ont') ? 1 : 0); // 电源
    const nDev = LIB.stage === 6 ? Math.max(1, Math.min(14, Math.round(Number(LIB.qty?.devs ?? 3)))) : (LIB.installed.has('n1') ? 2 : 0) + (LIB.installed.has('n2') ? 1 : 0);
    SW.leds.forEach((f, k) => {
      const used = (k === 0 && LIB.installed.has('srv')) || (k === 1 && LIB.installed.has('ont')) || (k >= 2 && k < 2 + nDev);
      const blink = k === 1 ? netOk : true;
      f(on && LIB.installed.has('sw') && used && blink ? (Math.sin(T * (8 + k)) > -0.2 ? 1 : 0.25) : 0);
    });
    portPatch.forEach((m, k) => m && (m.visible = on && LIB.stage === 6 && k < 2 + nDev && k >= 5));
    if (on && LIB.stage === 6) {
      const h = `<b>交换机 ${2 + nDev} / 16 口</b> · 服务器、光猫 + 接入设备 ${nDev} 台（示意）`;
      if (portTag.element.dataset.h !== h) (portTag.element.innerHTML = h), (portTag.element.dataset.h = h);
    }
    sec = (sec + dt) % 1;
    const hz = fx && t >= TL.hz ? 45 : 50;
    KVM.draw({ on: on && (LIB.installed.has('dep') || LIB.stage >= 5 || LIB.stage === 3), net: on && LIB.installed.has('fib') ? netOk : false, remote: fx ? t >= TL.rmt[0] + 0.8 && t < TL.dur : on && stepNow() === 6, hz, cmd: fx && t >= TL.cmd[0] && t < TL.cut1, sec: Math.floor(T) % 5 });
    // 光点
    const live = on && (LIB.stage === 3 || LIB.stage === 6 || (LIB.stage === 4 && stepNow() >= 5));
    dataDots.forEach((ds, r) => ds.forEach((f, i) => {
      let u = null;
      if (fx && ((t > TL.data[0] && t < TL.data[1]) || (t > TL.cut0 + 0.6 && t < TL.cut1))) u = (((t * 0.45 + r * 0.17 + i / 3) % 1) + 1) % 1;
      else if (live || (on && LIB.stage === 4 && [3, 4].includes(stepNow()) && LIB.installed.has(runs[r].key))) u = (((T * 0.35 + r * 0.17 + i / 3) % 1) + 1) % 1;
      f(u === null ? null : u);
    }));
    cmdDots.forEach((f, i) => f(fx && t > TL.cmd[0] && t < TL.cmd[1] ? 1 - clamp01((t - TL.cmd[0]) / 1.4 - i * 0.12) : null));
    fibDots.forEach((f, i) => f(fx && t > TL.rmt[0] + 0.4 && t < TL.rmt[1] ? (((t - TL.rmt[0]) * 0.45 + i * 0.5) % 1) : on && stepNow() === 6 ? ((T * 0.4 + i * 0.5) % 1) : null));
    remoteLink(dt, on && showRemote() ? 1 : 0, X.camera);
  }

  // region：两台主机（含控制柜）、配电室 4#～6# 柜、服务器机柜那块后墙、东墙进线箱
  return { plan, tick, region: ['chillers', 'duty', [[RK.x - 0.7, 0, -3.1], [RK.x + 0.7, 2.4, -1.9]], [[-2.4, 2.3, -3.0], [-1.7, 3.5, -2.2]]] };
}
