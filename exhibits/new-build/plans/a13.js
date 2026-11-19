// 方案库 · 水冷机组 · 非节能需求 · 序号 13「本地系统」（原文没给指标：本地服务器；公网固定IP；本地部署机房群控系统；原文备注：所有接线均走有线，不能使用4G免接线）。A 楼 B1，方案号 15。原文第 81-85 行。
// 画面为主（v2，照 plans/a1.js、a3.js 写；2026-11-09，01-2 号窗口）。这一条不讲省电，讲客户要的东西：
//   ① 常规做法是设备 4G 上飞奕云平台；这个客户要求本地部署、公网固定 IP、全部有线 → ② 机房后墙有客户原有的弱电机柜 / 留着放新机柜的位置，运营商光纤进楼，主机控制柜、4# 柜变频器有通讯口 →
//   ③ 机柜里：光猫 + 交换机 + 本地服务器 + 机架显示器，群控系统装在本地服务器上 → ④ 照施工顺序：装设备、光纤开通公网固定 IP、主机和 4# 柜拉网线、部署系统、远程登录调试 →
//   ⑤ 数据经网线进本地服务器 → 外网断了现场照常调度 → 运维人员在楼外经公网固定 IP 登录 → ⑥ 填接入设备台数，交换机上的口跟着亮。
// 两种装法（11-11 用户定；plan.ways，plan-library.js 切换，当前装法在 LIB.way）：
//   方式一 old「原有柜子里加装」（11-19 用户改名，原「装进原有机柜」）：B1 后墙有一台客户原有的弱电机柜（只在这一条出现，不贴飞奕标；柜里已有配线架、交换机、录像机、UPS，中间留着空的 U 位），
//     本地服务器、交换机、机架显示器、光猫装进空着的 U 位，光纤、网线都拉进这台原有机柜。步骤键 oSpot / oSrv / oSw / oKvm / oOnt / oFib / oN1 / oN2 / p13ruleO。
//   方式二 new「新加服务器机柜」：后墙预留位先放一台空的服务器机柜，再装设备、拉线。步骤键 p13site / rk / srv / sw / kvm / ont / fib / n1 / n2 / p13rule。
//     这些都不是飞奕产品：新机柜不贴飞奕标、不配开关电源。
//   两种都有：p13wall 弱电进线箱、dep 部署系统、rmt 远程登录调试。两台机柜的设备、线、牌子、镜头是同一套写法（mkRack），各建一份。
// 原文三样都不是飞奕产品（本地服务器、公网固定 IP 是第三方 / 运营商的；本地部署的群控系统按飞奕平台本地版画，待核），META.products 空着，底部没有产品卡片。
// 原文没写：要不要 FQ11、主机和变频器接哪个口（485 还是网口）、配套原则 —— 画面里都标「待核」；交换机、光猫、机架显示器是本地部署必要的配套，画成示意，不进清单。
// 数字（出水 7 ℃、冷冻泵 50 → 45 Hz）、界面内容都是示意。本条的件只登记方案号 15。
// 11-10 线变细（用户：太粗像水管）：柜外网线半径 0.009、光纤 0.007，柜内跳线 0.0035；光点也调小。
// 哪一站 / 哪一步出什么牌子，按镜头名（camIn）和这一步装的键（stepIs）判断，不按序号：两种装法的步数不一样。
// 2026-11-18 晚照小投资第 1～4 条的标准改（用户：「参考着这里的标准进行优化其他的小场景」）：这一条 products 空着（不装飞奕产品），跟「我们的产品」有关的几样（② 忽闪、卡导轨）用不上不做；
//   牌子先写在哪（loc-tag.js）；① 的云挪到 A 楼东墙外、比室外地坪高；镜头不隔楼板（从南边看剖面）；
//   ③ 改成点着翻的 6 步（plans/a13-fx.js；非节能，不算节能、不出节能横条，讲解前面标「讲什么」）；所有接线走有线，光点贴着网线、光纤跑，只有楼外经公网那一段画弧线；
//   ④ 第 1 步总览「要装 4 处」（安装位浅蓝一亮一暗），之后「第 N 处｜」，新机柜落位闪两下，最后「4 处都装好」远程登录调试。
import { pipe, block, mat, SUP, RET } from '../kit/equipment.js';
import { TL, S13, fx13, fx13Way, inSpan, camAt } from './a13-fx.js';
import { loc, loc1, B1, PD } from './loc-tag.js';
import { createGuide } from '../fx-guide.js';
import { tray, labelHider, dashedBox } from './a7-parts.js';
import { rackFrame, ont, switch16, server2u, kvm, patchPanel, box2u, ups, drawReq, drawCut, drawLaptop, draw4G } from './a13-parts.js';

export const META = { mode: 15, name: '水冷机组 · 本地系统', products: [] };

export default function planA13(ctx) {
  const { X, THREE, LIB, item, world, door, DUTY4, duty4Sw = [], c1, c2, VIEW, V, cabBox, ptBox, union, chlBox, link, waves, pulse, sprite, drawCloud, SIG, BLUE, GREEN } = ctx;
  const M = META.mode, ME = [M];
  const V3 = THREE.Vector3, TG = 'tag tag-main tag-lib';
  const bx = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new V3(x0, y0, z0), new V3(x1, y1, z1));
  const NET = '#3c4b5e', FIBER = '#f2c230'; // 网线（和第 5 条一样的深灰蓝）、光纤（黄）
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const has = (k) => LIB.installed.has(k);
  const OLD = () => LIB.way === 'old';
  let plan = null; // 下面定义；判断函数里每帧读（装法切换后 plan.steps 换成那种装法的）
  const tourI = () => LIB.tourI ?? 0;
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1);
  const stepIs = (k) => LIB.stage === 4 && !!plan?.steps?.[stepNow()]?.show?.includes(k); // 这一步装的是不是 k
  const camNow = () => {
    if (LIB.stage === 4) return plan?.steps?.[stepNow()]?.cam ?? null;
    if (LIB.stage === 5) { const c = camAt(LIB, M); if (c) return c; } // ③ 分步演示：这一步的镜头（a13-fx.js）
    const st = plan?.stages?.[LIB.stage];
    return st?.tour?.[tourI()]?.cam ?? st?.cam ?? null;
  };
  const camIn = (...k) => k.includes(camNow());
  const fxNow = () => LIB.stage === 5 && LIB.fx;
  const path = (pts) => {
    const p = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) p.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return p;
  };
  // ③ 时间线 TL 在 plans/a13-fx.js（11-18 改成 6 步点着翻；原来的巡看三站、12 秒那套去掉了）
  const playing13 = () => LIB.open && fxNow() && LIB.plan?.mode === M && LIB.fxT < TL.dur;
  const fxFull = () => LIB.open && fxNow() && LIB.plan?.mode === M && LIB.fxT >= TL.dur;
  const wide13 = () => playing13() && !!LIB.fxWide;
  const inStep13 = (i) => inSpan(LIB, M, [TL.at[i], TL.at[i + 1]]);
  const local13 = (i) => playing13() && !LIB.fxWide && inStep13(i);
  const cutNow = () => inSpan(LIB, M, TL.cut); // ③ 第 4 步：光纤断开
  const topOf = (cab) => V(cab, [0, cab.h, 0]);
  const TZ = -2.75, TY = 3.42; // 桥架：沿后墙，离地 3.42 m
  const EB = { x: -2.06, y: 2.75, z: -2.62 }; // 弱电进线箱（挂东墙内侧，箱门朝西）
  const ebBox = (r = 0.5) => ptBox([EB.x, EB.y, EB.z], r);
  const REMOTE = [0.6, 3.4, EB.z]; // 楼外的运维电脑
  const RMT_TAG = [-2.9, 4.2, EB.z];

  // =====================================================================================================
  // 一台机柜里装本条的四样（光猫、交换机、本地服务器、机架显示器）+ 外面拉进来的光纤、网线 + 牌子、光点、镜头。两种装法各建一份：
  //   cab 柜子（X.cabinet 的记录）；R 位置尺寸 { x, z, w, h, d }；lay 四样设备的底边高；turn 从柜顶下来的线在多高的地方绕到前面；cutX ⑤ 光纤在哪里断开；
  //   K 步骤键 { ont, sw, srv, kvm, fib, n1, n2, rule }；cam 镜头名 { rack, in, fiber, chl, screen, remote, data, cut }；mine() 现在是不是这种装法；blanks 装完设备后封盲板的 U 位；ruleAt 配套原则牌放哪
  // =====================================================================================================
  const S_DIR = [0.22, 0.2, 1]; // 全局、远景从南边看剖面（前墙落下，照第 3、4 条）
  const OLD_W = () => OLD(); // 方式一的 mine（mkRack 里按它写牌子上的位置）
  const guides = []; // 两台机柜各自的 ③ 指引，下面建好 createGuide 以后挂上
  function mkRack({ cab, R, lay, turn, cutX, K, cam, mine, blanks, ruleAt }) {
    const FR = R.d / 2 - 0.1; // 设备面板的 z（柜子坐标，门里面 10 cm）
    const grp = (key) => {
      const g = new THREE.Group();
      cab.g.add(g);
      item(key, ME, g);
      return g;
    };
    const ontLeds = ont(grp(K.ont), { y: lay.ont, front: FR });
    const SWG = grp(K.sw);
    const SW = switch16(SWG, { y: lay.sw, front: FR });
    const gSrv = grp(K.srv);
    const SRV = server2u(gSrv, { y: lay.srv, front: FR });
    const KVM = kvm(grp(K.kvm), { y: lay.kvm, front: FR });
    for (const [y0, y1] of blanks) block(gSrv, [-0.222, y0, FR - 0.01], [0.222, y1, FR], mat('#3a3f45', { rough: 0.5, metal: 0.3 })); // 盲板：装完设备以后没用到的 U 位封上（跟本地服务器一起装）
    // 柜内跳线：服务器 → 交换机第 1 口、光猫 → 交换机第 2 口（上联），沿右边理线
    const port = (k) => SW.ports[k];
    const jumper = (a, b, col, r = 0.0035) => pipe(cab.g, [a, [a[0], a[1], FR + 0.03], [0.205, a[1], FR + 0.03], [0.205, b[1] + 0.02, FR + 0.03], [b[0], b[1] + 0.02, FR + 0.03], [b[0], b[1], b[2] + 0.005]], r, col);
    item(() => has(K.srv) && has(K.sw), ME, jumper([0.12, lay.srv + 0.06, FR + 0.002], port(0), '#2f6fd8'));
    item(() => has(K.ont) && has(K.sw), ME, jumper([0.06, lay.ont + 0.02, FR - 0.04], port(1), '#e8c22a'));

    // ---------- 外面拉进来的网线（世界坐标）：顶上走桥架，从机柜顶的走线口下来，接交换机 3 号口起 ----------
    const RT = (dx) => V(cab, [dx, R.h, -R.d / 2 + 0.14]); // 机柜顶走线口里的点
    const runs = []; // { key, pts, port, name }
    [[c1, K.n1, 2, '1# 主机控制柜'], [c2, K.n1, 3, '2# 主机控制柜']].forEach(([host, key, p, name], i) => {
      const t = topOf(host), y = TY + 0.03 + i * 0.03, z = TZ + 0.02 + i * 0.03, e = RT(-0.12 + i * 0.03);
      runs.push({ key, port: p, name, pts: [t, [t[0], y, t[2]], [t[0], y, z], [e[0], y, z], [e[0], y, e[2]], e] });
    });
    if (DUTY4) {
      const t = topOf(DUTY4), y = TY + 0.09, z = TZ + 0.08, e = RT(-0.06);
      runs.push({ key: K.n2, port: 4, name: '4# 柜（冷冻泵变频器）', pts: [t, [t[0], y, t[2]], [t[0], y, z], [e[0], y, z], [e[0], y, e[2]], e] });
    }
    for (const r of runs) item(r.key, ME, pipe(world, r.pts, 0.009, NET));
    // 桥架：后墙一路（配电室西头 → 机柜上方），4# 柜那一段沿 z 过来
    item(K.n1, ME, tray(world, { axis: 'x', from: Math.min(...runs.map((r) => r.pts[0][0])) - 0.2, to: R.x + 0.1, y: TY, at: TZ + 0.05, width: 0.16 }));
    if (DUTY4) item(K.n2, ME, tray(world, { axis: 'z', from: TZ - 0.03, to: topOf(DUTY4)[2] + 0.1, y: TY, at: topOf(DUTY4)[0], width: 0.14 }));
    // 柜内：线从走线口下来（贴着柜子后面），到 turn 这个高度绕到前面左边，接到交换机的口
    for (const r of runs) {
      const e = r.pts[r.pts.length - 1], loc = cab.g.worldToLocal(new V3(...e)), p = port(r.port);
      item(r.key, ME, pipe(cab.g, [[loc.x, R.h, loc.z], [loc.x, turn, loc.z], [-0.215, turn, FR + 0.03], [-0.215, p[1] + 0.025, FR + 0.03], [p[0], p[1] + 0.025, FR + 0.03], [p[0], p[1], p[2] + 0.005]], 0.0035, NET));
    }
    // 主机控制柜、4# 柜那头：接口待核（485 还是网口，原文没写）。两台主机挨得远，各一块牌时 2# 那块会被面板切掉：合成一块，放在 1# 主机控制柜上
    item(() => has(K.n1) && (stepIs(K.n1) || (LIB.stage === 3 && mine() && camIn(cam.chl))), ME, X.tag(world, loc(`${B1} · 1#、2# 主机控制柜顶`, '网线 → 交换机 · <span style="color:#8a5a00">接主控板哪个口（485 / 网口）待核</span>'), [topOf(c1)[0], topOf(c1)[1] + 0.35, topOf(c1)[2]], `${TG} tag-note`));
    if (DUTY4) item(() => has(K.n2) && (stepIs(K.n2) || (LIB.stage === 3 && mine() && camIn(cam.chl))), ME, X.tag(world, loc(`${PD} · 4# 柜顶`, '冷冻泵变频器 → 网线 → 交换机<br><span style="color:#8a5a00">485 口要不要转换、要不要 FQ24，原文没写（待核）</span>'), [topOf(DUTY4)[0] + 0.3, topOf(DUTY4)[1] + 0.8, topOf(DUTY4)[2]], `${TG} tag-note`)); // 抬高：别压在柜子自己的「点击开门」牌上

    // ---------- 运营商光纤：东墙上的弱电进线箱 → 顶上 → 机柜顶 → 光猫 ----------
    const eTop = RT(0.1);
    const fA = [[EB.x - 0.02, EB.y + 0.2, EB.z], [EB.x - 0.02, 3.3, EB.z], [cutX, 3.3, EB.z]];
    const fC = [[cutX, 3.3, EB.z], [cutX - 0.3, 3.3, EB.z]];
    const fB = [[cutX - 0.3, 3.3, EB.z], [eTop[0], 3.3, EB.z], [eTop[0], 3.3, eTop[2]], eTop];
    item(K.fib, ME, pipe(world, fA, 0.007, FIBER), pipe(world, fB, 0.007, FIBER));
    item(() => has(K.fib) && !cutNow(), ME, pipe(world, fC, 0.007, FIBER));
    {
      const loc = cab.g.worldToLocal(new V3(...eTop));
      item(K.fib, ME, pipe(cab.g, [[loc.x, R.h, loc.z], [loc.x, lay.ont + 0.04, loc.z], [0.04, lay.ont + 0.04, FR - 0.12], [0.04, lay.ont + 0.025, FR - 0.12]], 0.004, FIBER));
    }
    const cut = sprite(drawCut, 0.95, 0.95);
    cut.position.set(cutX - 0.15, 3.85, EB.z);
    SIG.add(cut);
    item(() => LIB.open && mine() && cutNow(), ME, cut);

    // ---------- 牌子 ----------
    // 机柜里各件的名字牌、配套原则牌（原文三样都没写配套原则）
    const at = (x, y) => V(cab, [x, y, FR + 0.04]);
    const names = [
      [K.ont, '光猫 · 运营商光纤 · 公网固定 IP', at(-0.45, lay.ont + 0.03)],
      [K.sw, '交换机 · 设备网线都接这里', at(0.48, lay.sw + 0.04)],
      [K.kvm, '机架显示器 · 群控系统界面', at(-0.48, lay.kvm + 0.14)],
      [K.srv, '本地服务器 · 群控系统装在这里', at(0.48, lay.srv + 0.06)],
    ];
    const atRack = () => mine() && (camIn(cam.rack, cam.in, cam.screen) || LIB.stage === 6) && !playing13(); // ③ 演示里换成每一步自己的气泡牌
    for (const [key, t, p] of names) item(() => has(key) && atRack() && cab.t > 0.85 && !(key === K.sw && LIB.stage === 6), ME, X.tag(world, t, p, TG));
    item(() => has(K.rule) && mine() && camIn(cam.rack), ME, X.tag(world, `<b>本地服务器 · 公网固定 IP · 本地部署群控系统</b><br>原文没写配套原则，先按每个项目 1 套（待核）<br><span style="color:#8a5a00">要不要放 FQ11，原文没写（待核）</span>`, ruleAt, `${TG} tag-rule`));
    // ④ 部署系统；全部有线、不装 4G
    const depAt = [R.x - 0.95, 2.1, R.z + 0.25];
    const where = mine === OLD_W ? `${B1} · 后墙原有弱电机柜` : `${B1} · 后墙新服务器机柜`;
    item(() => has('dep') && mine() && stepIs('dep'), ME, X.tag(world, loc(where, '<b>群控系统装在本地服务器上</b> · 所有接线走有线，不装 4G 天线（原文备注）'), depAt, `${TG} tag-note`));
    // ③ 每一步的牌子（做成气泡顶在设备上；这几样都不是飞奕产品，不发光）
    const fxAt = [R.x - 1.1, 2.3, R.z + 0.3];
    const S5 = () => fxNow() && mine();
    const tData = item(() => S5() && local13(S13.data), ME, X.tag(world, `${where}｜<b>数据经网线进交换机 → 本地服务器</b> · 不出楼`, at(0.48, lay.sw + 0.04), `${TG} tag-cmd`));
    const tUi = item(() => S5() && local13(S13.screen) && LIB.fxT >= TL.ui, ME, X.tag(world, `${where}｜<b>机架显示器</b>：本地群控系统界面，每台设备的读数都在这里`, at(0, lay.kvm + 0.3), `${TG} tag-cmd`));
    const tCut = item(() => S5() && local13(S13.cut), ME, X.tag(world, `${B1} · 运营商光纤｜<b>外网断了</b>：本地照常采数据、照常下发指令`, [cutX - 0.15, 4.25, EB.z], `${TG} tag-cmd`));
    // 机柜在画面右边、4# 柜在左边：这几块牌右边对着锚点往左排 / 左边对着锚点往右排，不出画面（出画面会被 plan-library.js 的 tidy 收起，11-18 量过）
    const RIGHT = (t) => (t.center.set(1, 0.5), t);
    item(() => S5() && (fxFull() || inStep13(S13.end)), ME, RIGHT(X.tag(world, `${where}｜<b>本地系统</b>：数据在本地 · 断外网照常控制 · 楼外经公网固定 IP 访问`, V(cab, [-R.w / 2, R.h + 0.25, 0]), `${TG} tag-cmd`)));
    const rackTop = V(cab, [0, R.h + 0.45, 0]);
    item(() => S5() && wide13() && inStep13(S13.data), ME, RIGHT(X.tag(world, `${where}｜交换机 → 本地服务器`, rackTop, `${TG} tag-cmd`)));
    item(() => S5() && wide13() && inStep13(S13.cmd), ME, RIGHT(X.tag(world, `${where}｜本地服务器下发：冷冻泵降到 <b>45 Hz</b>（示意）`, rackTop, `${TG} tag-cmd`)));
    item(() => S5() && local13(S13.rmt), ME, RIGHT(X.tag(world, `${where}｜<b>运维人员已登录</b>（经公网固定 IP）`, rackTop, `${TG} tag-cmd`)));
    guides.push((g) => g
      .arrow(() => S5() && local13(S13.data), tData, () => SWG, { glow: false })
      .arrow(() => S5() && local13(S13.screen) && LIB.fxT >= TL.ui, tUi, () => KVM.mesh, { glow: false }));

    // ---------- 光点：设备 → 机柜（数据，绿）、机柜 → 4# 柜（指令，橙）、光纤里（远程登录，蓝）；⑥ 多接的设备：示意跳线 ----------
    const dataDots = runs.map((r) => [0, 1, 2].map(() => pulse(SIG, path(r.pts), { color: '#b8ffcf', r: 0.04 })));
    const cmdRun = runs.find((r) => r.key === K.n2);
    const cmdDots = cmdRun ? [0, 1, 2].map(() => pulse(SIG, path(cmdRun.pts), { color: '#ffb86b', r: 0.045 })) : [];
    const fibDots = [0, 1].map(() => pulse(SIG, path([...fA, ...fC.slice(1), ...fB.slice(1)]), { color: '#9ad8ff', r: 0.04 }));
    const portPatch = SW.ports.map((p, k) => (k < 5 ? null : pipe(cab.g, [[p[0], p[1], p[2] + 0.005], [p[0], p[1] - 0.03, FR + 0.03], [-0.215, p[1] - 0.03, FR + 0.03], [-0.215, turn - 0.02, FR + 0.03]], 0.0035, NET)));
    portPatch.forEach((m) => m && (m.visible = false));
    const portTag = X.tag(world, '', at(0.5, lay.sw + 0.04), `${TG} tag-rule`);
    item(() => LIB.stage === 6 && LIB.open && mine(), ME, portTag);

    // ---------- 镜头（自动取景） ----------
    const rkBox = (up = 0) => cabBox(cab, up);
    const ys = Object.values(lay);
    VIEW[cam.rack] = () => ({ box: union(rkBox(0.15), ptBox(ruleAt, 0.35)), dir: [0.3, 0.15, 1] });
    VIEW[cam.in] = () => ({ box: union(bx(R.x - 0.3, Math.min(...ys) - 0.07, R.z + 0.1, R.x + 0.3, Math.max(...ys) + 0.12, R.z + 0.5), ptBox(at(-0.48, lay.kvm + 0.14), 0.12), ptBox(at(0.48, lay.srv + 0.06), 0.12)), dir: [0.18, 0.12, 1], pad: 1.05 });
    VIEW[cam.fiber] = () => ({ box: union(rkBox(0.2), ebBox(0.4), ptBox([cutX, 3.3, EB.z], 0.2)), dir: [0.15, 0.35, 1] });
    VIEW[cam.chl] = () => ({ box: union(cabBox(c1, 0.6), cabBox(c2, 0.6), rkBox(0.2), ptBox([R.x, TY, TZ], 0.2)), dir: S_DIR }); // 11-18：原来 [0.25, 0.6, 1] 从高处隔着 1F 楼板看
    VIEW[cam.screen] = () => ({ box: union(ptBox(V(cab, [0, KVM.center[1], FR + 0.1]), 0.32), ptBox(depAt, 0.2)), dir: [0.12, 0.1, 1], pad: 1.04 });
    VIEW[cam.remote] = () => ({ box: union(rkBox(0.2), ebBox(0.3), ptBox(REMOTE, 0.6), ptBox(RMT_TAG, 0.3)), dir: [0.12, 0.3, 1] });
    VIEW[cam.data] = () => ({ box: union(cabBox(c1, 0.3), cabBox(c2, 0.3), rkBox(0.2), DUTY4 ? cabBox(DUTY4, 0.3) : rkBox(), ptBox(fxAt, 0.3)), dir: S_DIR }); // ③ 全显示；11-18：原来 [0.3, 0.6, 1]
    VIEW[cam.wide] = () => ({ box: union(cabBox(c1, 0.3), cabBox(c2, 0.3), rkBox(0.6), DUTY4 ? cabBox(DUTY4, 0.9) : rkBox()), dir: S_DIR }); // ③ 全局段：主机、4# 柜、机柜一屏
    VIEW[cam.cut] = () => ({ box: union(rkBox(0.2), ebBox(0.3), ptBox([cutX, 3.85, EB.z], 0.5), ptBox([cutX - 0.15, 4.25, EB.z], 0.3)), dir: [0.15, 0.3, 1] });

    // ---------- 每帧：机柜里的灯、界面、光点（act：现在是本条、而且是这种装法） ----------
    function tick(T, on, fx, t) {
      const act = on && mine();
      const powered = act && has(K.srv);
      const netOk = act && has(K.fib) && !cutNow();
      SRV.power(powered ? 1 : 0);
      SRV.disk.forEach((f, k) => f(powered ? (Math.sin(T * (7 + k * 3) + k) > 0.3 ? 1 : 0.15) : 0));
      ontLeds[0](netOk ? 1 : 0); // PON
      ontLeds[1](netOk ? (Math.sin(T * 9) > 0 ? 1 : 0.2) : 0); // LAN
      ontLeds[2](act && has(K.fib) && !netOk ? (Math.sin(T * 6) > 0 ? 1 : 0.1) : 0); // LOS（光纤断了红灯闪）
      ontLeds[3](act && has(K.ont) ? 1 : 0); // 电源
      const nDev = LIB.stage === 6 ? Math.max(1, Math.min(14, Math.round(Number(LIB.qty?.devs ?? 3)))) : (has(K.n1) ? 2 : 0) + (has(K.n2) ? 1 : 0);
      SW.leds.forEach((f, k) => {
        const used = (k === 0 && has(K.srv)) || (k === 1 && has(K.ont)) || (k >= 2 && k < 2 + nDev);
        f(act && has(K.sw) && used && (k === 1 ? netOk : true) ? (Math.sin(T * (8 + k)) > -0.2 ? 1 : 0.25) : 0);
      });
      portPatch.forEach((m, k) => m && (m.visible = act && LIB.stage === 6 && k < 2 + nDev && k >= 5));
      if (act && LIB.stage === 6) {
        const h = `<b>交换机 ${2 + nDev} / 16 口</b> · 服务器、光猫 + 接入设备 ${nDev} 台（示意）`;
        if (portTag.element.dataset.h !== h) (portTag.element.innerHTML = h), (portTag.element.dataset.h = h);
      }
      const hz = fx && act && t >= TL.hz ? 45 : 50;
      KVM.draw({ on: act && (has('dep') || LIB.stage >= 5 || LIB.stage === 3), net: act && has(K.fib) ? netOk : false, remote: fx && act ? t >= TL.login : act && stepIs('rmt'), hz, cmd: fx && act && t >= TL.cmd[0], sec: Math.floor(T) % 5 });
      // 光点
      const live = act && (LIB.stage === 3 || LIB.stage === 6 || (LIB.stage === 4 && (has('dep') || has('rmt'))));
      // ③：第 1 步全局单程（主机、4# 柜 → 机柜）；第 1 步局部、第 4 步（外网断了照跑）、全显示循环跑；④ 拉网线那两步、部署以后循环跑
      const play = fx && act && playing13();
      dataDots.forEach((ds, r) => ds.forEach((f, i) => {
        let u = null;
        if (play && inSpan(LIB, M, TL.data)) u = clamp01((t - TL.data[0]) / (TL.data[1] - TL.data[0])) * 1.3 - i * 0.15;
        else if (fx && act && (local13(S13.data) || inStep13(S13.cut) || !playing13())) u = (((T * 0.35 + r * 0.17 + i / 3) % 1) + 1) % 1;
        else if (live || (act && LIB.stage === 4 && (stepIs(K.n1) || stepIs(K.n2)) && has(runs[r].key))) u = (((T * 0.35 + r * 0.17 + i / 3) % 1) + 1) % 1;
        f(u > 1 ? null : u);
      }));
      cmdDots.forEach((f, i) => f(play && t > TL.cmd[0] && t < TL.cmd[1] + 0.2 ? 1 - clamp01((t - TL.cmd[0]) / (TL.cmd[1] - TL.cmd[0]) * 1.24 - i * 0.12) : null));
      fibDots.forEach((f, i) => f(play && t > TL.rmt[0] && t < TL.rmt[1] ? clamp01((t - TL.rmt[0]) / (TL.rmt[1] - TL.rmt[0]) * 1.5 - i * 0.5) : act && stepIs('rmt') ? ((T * 0.4 + i * 0.5) % 1) : null));
    }
    return { cab, R, FR, at, rkBox, tick, SWG, KVM, rackTop };
  }

  // ---------- 方式二：新加的服务器机柜。B1 后墙东段落地（外滩源原来 3 台智能模块控制柜的位置，方案库里那 3 台藏着），前门朝南（+z），玻璃门；不是飞奕产品，不贴飞奕标 ----------
  const RK = { x: -5.8, z: -2.62, w: 0.6, h: 1.9, d: 0.6 };
  const rk = X.cabinet({
    at: [RK.x, 0, RK.z], w: RK.w, h: RK.h, d: RK.d, plate: ['本地', '服务器机柜'], logo: false, name: '服务器机柜', near: true, fly: true,
    shell: mat('#2a2f35', { rough: 0.45, metal: 0.4 }), doorMat: new THREE.MeshStandardMaterial({ color: '#2b3a46', transparent: true, opacity: 0.38, roughness: 0.15, metalness: 0.3, depthWrite: false }),
    interior: (g, o) => rackFrame(g, o), view: 2.3,
  });
  door('rack', rk);
  item('rk', ME, rk.g); // 先放空机柜（rk），再装设备
  const N = mkRack({
    cab: rk, R: RK, lay: { ont: 1.66, sw: 1.46, kvm: 0.98, srv: 0.72 }, turn: 1.6, cutX: -3.4, mine: () => !OLD(),
    blanks: [[0.1, 0.7], [0.84, 0.96], [1.52, 1.64]], ruleAt: [RK.x - 1.0, 0.5, RK.z + 0.25], // 配套原则牌放在机柜西边靠下（东边是客户原有的弱电机柜，西边靠上是光猫、显示器的名字牌）
    K: { ont: 'ont', sw: 'sw', srv: 'srv', kvm: 'kvm', fib: 'fib', n1: 'n1', n2: 'n2', rule: 'p13rule' },
    cam: { rack: 'p13rack', in: 'p13in', fiber: 'p13fiber', chl: 'p13chl', screen: 'p13screen', remote: 'p13remote', data: 'p13data', cut: 'p13cut', wide: 'p13wideN' },
  });

  // ---------- 方式一：客户原有的弱电机柜。后墙上新机柜预留位的东边，浅灰色（和我们新加的深色机柜分得开），不贴飞奕标；两种装法里它都在场 ----------
  //   柜里原有的（不动）：上面两块配线架、一台客户自己的交换机、一台硬盘录像机，最底下 UPS；中间 0.36～1.24 m 空着的 U 位留给本条的设备
  //   位置：新机柜预留位（x -5.8）和管井（供水立管 x -3.7、回水立管 x -3.5）之间；再往东会和立管撞在一起
  const OK = { x: -4.6, z: -2.62, w: 0.6, h: 2.0, d: 0.6 };
  const ok = X.cabinet({
    at: [OK.x, 0, OK.z], w: OK.w, h: OK.h, d: OK.d, plate: ['原有', '弱电机柜'], logo: false, name: '原有弱电机柜', near: true, fly: true,
    shell: mat('#8f969c', { rough: 0.5, metal: 0.3 }), doorMat: new THREE.MeshStandardMaterial({ color: '#9fb0bd', transparent: true, opacity: 0.32, roughness: 0.15, metalness: 0.3, depthWrite: false }),
    interior: (g, o) => rackFrame(g, o), view: 2.3,
  });
  door('rackO', ok);
  item(() => true, ME, ok.g);
  const OFR = OK.d / 2 - 0.1;
  {
    const g = new THREE.Group();
    ok.g.add(g);
    patchPanel(g, { y: 1.72, front: OFR });
    patchPanel(g, { y: 1.66, front: OFR });
    const sw0 = switch16(g, { y: 1.56, front: OFR, label: '原有交换机' });
    sw0.leds.forEach((f, k) => f(k < 9 ? 1 : 0));
    box2u(g, { y: 1.3, front: OFR, label: '硬盘录像机' });
    ups(g, { y: 0.1, front: OFR });
    block(g, [-0.222, 1.42, OFR - 0.01], [0.222, 1.54, OFR], mat('#565c62', { rough: 0.5, metal: 0.3 })); // 原来就封着的盲板
  }
  const O = mkRack({
    cab: ok, R: OK, lay: { ont: 1.1, sw: 0.99, kvm: 0.62, srv: 0.44 }, turn: 1.19, cutX: -2.75, mine: OLD_W,
    blanks: [[0.3, 0.42]], ruleAt: [OK.x + 1.1, 1.62, OK.z + 0.25], // 配套原则牌放在机柜东边靠上（原有设备那一段旁边），不压交换机、服务器的名字牌
    K: { ont: 'oOnt', sw: 'oSw', srv: 'oSrv', kvm: 'oKvm', fib: 'oFib', n1: 'oN1', n2: 'oN2', rule: 'p13ruleO' },
    cam: { rack: 'p13oRack', in: 'p13oIn', fiber: 'p13oFiber', chl: 'p13oChl', screen: 'p13oScreen', remote: 'p13oRemote', data: 'p13oData', cut: 'p13oCut', wide: 'p13wideO' },
  });
  // 原有设备的说明牌：看这台机柜的几站出（门开着才出）
  item(() => OLD() && ok.t > 0.85 && (camIn('p13oSpot', 'p13oRack', 'p13oIn') && LIB.stage !== 6), ME, X.tag(world, loc(`${B1} · 后墙原有弱电机柜`, '<b>原有设备</b>（不动）：配线架、交换机、录像机、UPS'), O.at(-0.62, 1.62), `${TG} tag-note`));
  const OV13 = { o: null, n: null, eb: null, cabs: [] }; // ④ 总览要指的安装位
  // ② 空着的 U 位：半透明绿框一闪一闪 + 牌子
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
  {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.86, 0.06), SPOT);
    m.position.set(0, 0.8, OFR - 0.02);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: '#1f9a50', toneMapped: false })));
    ok.g.add(m);
    item(() => has('oSpot') && camIn('p13oSpot'), ME, m, X.tag(world, loc(`${B1} · 后墙原有弱电机柜`, '<b>已有空位</b>：中间空着一段 U 位，本地服务器、交换机、光猫装这里'), O.at(0.75, 0.85), `${TG} tag-note`));
    // ④ 总览（方式一）：同一块空 U 位换成浅蓝占位，透过玻璃门看得见（lib-a.js 的 ovSpot xray；另做一份，不动 ② 的绿框）
    const ov = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.86, 0.06), new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false }));
    ov.position.copy(m.position);
    ok.g.add(ov);
    item(() => OLD() && !!ctx.ovNow?.(), ME, ov);
    ctx.ovSpot?.(ov, { xray: true });
    OV13.o = ov;
  }
  // ③ 说明牌
  item(() => LIB.stage === 3 && OLD() && camIn('p13oRack'), ME, X.tag(world, loc(`${B1} · 后墙原有弱电机柜`, '本地服务器、交换机、光猫装进去 · 不另加机柜'), O.at(0.7, 1.95), `${TG} tag-note`));
  VIEW.p13oSpot = () => ({ box: union(O.rkBox(0.15), ptBox(O.at(0.75, 0.85), 0.4)), dir: [0.3, 0.15, 1] });

  // ---------- 弱电进线箱（预设：楼里有运营商光纤进线） ----------
  const entry = new THREE.Group();
  world.add(entry);
  block(entry, [EB.x - 0.08, EB.y - 0.2, EB.z - 0.17], [EB.x + 0.04, EB.y + 0.2, EB.z + 0.17], mat('#c9cdd0', { rough: 0.5 }));
  block(entry, [EB.x - 0.085, EB.y - 0.18, EB.z - 0.15], [EB.x - 0.08, EB.y + 0.18, EB.z + 0.15], mat('#b9bec2', { rough: 0.5 }));
  pipe(entry, [[-1.6, EB.y + 0.12, EB.z], [EB.x + 0.04, EB.y + 0.12, EB.z]], 0.007, FIBER); // 光纤从墙外穿进来
  item('p13wall', ME, entry);

  // ---------- 读数牌 / 说明牌（两种装法共用的） ----------
  // ① 常规做法：设备 4G 上飞奕云平台（蓝线） + 客户要求卡
  const CLOUD = [0.6, 6.4, 0.8], CV = new V3(...CLOUD); // A 楼东墙外、比室外地坪（3.8 m）高（11-18 照第 1～4 条：原来在 B1 机房里 [-10.5, 4.6, 1.8]，看着像装在楼里的设备）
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
  const ups1 = srcs.map((p) => [waves(SIG, p.toArray(), { size: 0.35 }), link(SIG, p, CV, { color: BLUE, lift: 0.8, dots: 4, speed: 0.45, opacity: 0.85, near: 0.04, far: 0.14 })]);
  // ② 方式二：新机柜的预留位（地上一块绿色的底 + 一圈和机柜一样大的绿色虚线框）；两种都有：运营商光纤进线、设备有通讯口
  const GLOW = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const site = new THREE.Mesh(new THREE.PlaneGeometry(RK.w + 0.2, RK.d + 0.2), GLOW);
  site.rotation.x = -Math.PI / 2;
  site.position.set(RK.x, 0.02, RK.z);
  world.add(site);
  item('p13site', ME, site, dashedBox(world, [RK.x - RK.w / 2, 0.02, RK.z - RK.d / 2], [RK.x + RK.w / 2, RK.h, RK.z + RK.d / 2]));
  item(() => has('p13site') && camIn('p13site'), ME, X.tag(world, loc(`${B1} · 后墙`, '<b>预留</b>：新服务器机柜放这里（离设备近）'), [RK.x, RK.h + 0.25, RK.z + 0.3], `${TG} tag-note`));
  item(() => has('p13wallTag') && camIn('p13wall'), ME, X.tag(world, loc(`${B1} · 东墙弱电进线箱`, '<b>运营商光纤进楼</b>：申请开通公网固定 IP'), [EB.x - 0.3, EB.y + 0.55, EB.z], `${TG} tag-note`));
  item(() => has('p13ports') && camIn('p13dev'), ME, X.tag(world, loc1(`${B1} · 1#、2# 主机控制柜`, '有通讯口'), [topOf(c1)[0], topOf(c1)[1] + 0.3, topOf(c1)[2]], `${TG} tag-note`), ...(DUTY4 ? [X.tag(world, loc1(`${PD} · 4# 柜`, '冷冻泵变频器有 485 口'), [topOf(DUTY4)[0] + 0.3, topOf(DUTY4)[1] + 0.3, topOf(DUTY4)[2]], `${TG} tag-note`)] : []));
  // ④ 方式二：先放空机柜（落位后浅蓝闪两下，表示是新加的：lib-a.js 的 newBox，照第 1、3 条）
  item(() => stepIs('rk'), ME, X.tag(world, loc(`${B1} · 后墙（新加）`, '先放<b>空机柜</b>（不是飞奕产品，不贴飞奕标）'), N.at(0.75, 1.3), `${TG} tag-note`));
  ctx.newBox?.('rk', rk.g, () => true, 700);
  // ③ 第 5 步、④ 最后一步：楼外运维（两种装法同一块牌）；楼外的运维电脑
  item(() => (fxNow() && local13(S13.rmt)) || (LIB.stage === 4 && stepIs('rmt')), ME, X.tag(world, '楼外 · 运维人员｜经公网固定 IP 登录本地系统<br><span style="color:#8a5a00">账号权限、安全做法原文没写（待核）</span>', RMT_TAG, `${TG} tag-cmd`));
  const laptop = sprite(drawLaptop, 1.7, 1.4);
  laptop.position.set(...REMOTE);
  SIG.add(laptop);
  const showRemote = () => (has('rmt') && stepIs('rmt')) || (fxNow() && inStep13(S13.rmt));
  // ③ 全局段两头的位置牌（主机、4# 柜那头；机柜那头在 mkRack 里）
  item(() => fxNow() && wide13() && inStep13(S13.data), ME, X.tag(world, `${B1} · 1#、2# 主机控制柜｜数据走<b>网线（接线）</b>`, [topOf(c1)[0], topOf(c1)[1] + 0.5, topOf(c1)[2]], TG));
  const LEFT = (t) => (t.center.set(0, 0.5), t);
  if (DUTY4) item(() => fxNow() && wide13() && inStep13(S13.data), ME, LEFT(X.tag(world, `${PD} · 4# 柜｜变频器数据走<b>网线</b>`, [topOf(DUTY4)[0] + 0.3, topOf(DUTY4)[1] + 0.5, topOf(DUTY4)[2]], TG)));
  if (DUTY4) item(() => fxNow() && wide13() && inStep13(S13.cmd), ME, LEFT(X.tag(world, `${PD} · 4# 柜｜变频器收到：冷冻泵 <b>45 Hz</b>（示意）`, [topOf(DUTY4)[0] + 0.3, topOf(DUTY4)[1] + 0.5, topOf(DUTY4)[2]], `${TG} tag-cmd`)));
  // ③ 指引（两台机柜各自那几块，mkRack 里登记）
  const fxGuide = createGuide(ctx);
  for (const f of guides) f(fxGuide);
  // ④ 总览：进线箱、两台主机控制柜顶、4# 柜顶（网线接进去的地方）一个浅蓝小块；方式二后墙预留位
  { const M_OV = new THREE.MeshBasicMaterial({ color: '#8fd0ff', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
    const cube = (p, sz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...sz), M_OV); m.position.set(...p); SIG.add(m); return m; }; // 挂在 SIG：放在 world 里会被虚化一起藏掉
    OV13.eb = cube([EB.x - 0.02, EB.y, EB.z], [0.16, 0.46, 0.4]);
    OV13.cabs = [topOf(c1), topOf(c2), ...(DUTY4 ? [topOf(DUTY4)] : [])].map((p) => cube([p[0], p[1] + 0.06, p[2]], [0.3, 0.12, 0.3]));
    OV13.n = cube([RK.x, RK.h / 2, RK.z], [RK.w, RK.h, RK.d]);
    item(() => !!ctx.ovNow?.() && LIB.plan?.mode === M, ME, OV13.eb, ...OV13.cabs);
    item(() => !OLD() && !!ctx.ovNow?.() && LIB.plan?.mode === M, ME, OV13.n);
    for (const m of [OV13.eb, ...OV13.cabs, OV13.n]) ctx.ovSpot?.(m, { xray: true }); }
  const ovOn = () => LIB.stage === 4 && LIB.plan?.mode === M && LIB.anim?.has('a13ov');
  const NOTE = `${TG} tag-note`;
  item(() => ovOn() && OLD(), ME, X.tag(world, loc(`${B1} · 后墙原有弱电机柜`, '<b>①</b> 本地服务器 + 交换机 + 光猫 + 显示器'), O.at(0.75, 2.2), NOTE));
  item(() => ovOn() && !OLD(), ME, ((t) => (t.center.set(0, 0.5), t))(X.tag(world, loc(`${B1} · 后墙（新加服务器机柜）`, '<b>①</b> 本地服务器 + 交换机 + 光猫 + 显示器'), [RK.x + 0.4, RK.h + 0.25, RK.z + 0.3], NOTE))); // 11-18 晚：原来压在「③ 主机控制柜」那块上，挪到机柜顶东边、左边对着锚点往右排（抬高了又压「② 进线箱」那块）
  item(() => ovOn(), ME, X.tag(world, loc(`${B1} · 东墙弱电进线箱`, '<b>②</b> 运营商光纤 · 开通公网固定 IP'), [EB.x - 0.3, EB.y + 0.6, EB.z], NOTE));
  item(() => ovOn(), ME, X.tag(world, loc(`${B1} · 1#、2# 主机控制柜`, '<b>③</b> 接网线'), [topOf(c1)[0], topOf(c1)[1] + 0.5, topOf(c1)[2]], NOTE));
  if (DUTY4) item(() => ovOn(), ME, LEFT(X.tag(world, loc(`${PD} · 4# 柜`, '<b>④</b> 接网线'), [topOf(DUTY4)[0] + 0.3, topOf(DUTY4)[1] + 0.5, topOf(DUTY4)[2]], NOTE)));
  item(() => LIB.open && showRemote(), ME, laptop);
  const remoteLink = link(SIG, new V3(REMOTE[0] - 0.3, REMOTE[1] - 0.1, REMOTE[2]), new V3(-1.6, EB.y + 0.12, EB.z), { color: BLUE, lift: 0.4, dots: 4, speed: 0.5, opacity: 1, near: 0.05, far: 0.2 });

  // ---------- 镜头（两种装法共用的） ----------
  VIEW.p13all = () => ({ box: union(chlBox(0), chlBox(1), ptBox(CLOUD, 0.9), ptBox(g4.position.toArray(), 0.5)), dir: S_DIR }); // 11-18：原来 [0.25, 0.4, 1] 隔着 1F 楼板
  VIEW.p13inst0 = () => ({ box: union(cabBox(c1, 0.6), cabBox(c2, 0.6), OLD() ? O.rkBox(0.5) : N.rkBox(0.5), DUTY4 ? cabBox(DUTY4, 0.7) : O.rkBox(), ebBox(0.7)), dir: S_DIR, pad: 1.06 });
  VIEW.p13req = () => ({ box: union(ptBox(req.position.toArray(), 1.3), bx(RK.x - 0.5, 0, RK.z - 0.3, RK.x + 0.5, 1.0, RK.z + 0.3)), dir: [0.2, 0.2, 1] });
  VIEW.p13site = () => ({ box: union(bx(RK.x - 0.6, 0, RK.z - 0.4, RK.x + 0.6, RK.h + 0.45, RK.z + 0.6), O.rkBox(0.1)), dir: [0.3, 0.3, 1] }); // 预留位 + 旁边客户原有的弱电机柜
  VIEW.p13wall = () => ({ box: union(ebBox(0.6), ptBox([EB.x - 0.3, EB.y + 0.55, EB.z], 0.3)), dir: [-1, 0.3, 0.45] });
  // 11-12：两块牌子挂在柜顶、左右居中，柜子在画面边上时牌子一半出框（首页嵌着框窄），所以牌子周围各留 1.2 m 一起框进来
  VIEW.p13dev = () => ({ box: union(cabBox(c1, 0.4), cabBox(c2, 0.4), DUTY4 ? cabBox(DUTY4, 0.4) : N.rkBox(), ptBox(topOf(c1), 1.2), ...(DUTY4 ? [ptBox(topOf(DUTY4), 1.2)] : [])), dir: S_DIR }); // 11-18：原来 [0.35, 0.6, 1]
  VIEW.p13qty = () => (OLD() ? VIEW.p13oIn() : VIEW.p13in()); // ⑥：看现在这种装法的那台机柜（改台数时重新取景也用它）
  VIEW.p13duty = () => ({ box: DUTY4 ? union(cabBox(DUTY4, 0.8), ptBox([topOf(DUTY4)[0] + 0.3, topOf(DUTY4)[1] + 0.8, topOf(DUTY4)[2]], 0.3)) : N.rkBox(), dir: [1, 0.4, 0.55] });

  const fiberStop = { label: '运营商光纤进楼', cam: 'p13wall', hold: 3.2 }, devStop = { label: '设备有通讯口', cam: 'p13dev' };
  const stage5 = (dr, c) => ({ doors: [dr], cam: c.data }); // ③ 分步演示的每一步镜头在 a13-fx.js（fx.steps）
  // ④（11-18 照第 3 条）：第 1 步总览「要装 4 处」，之后每步开头「第 N 处｜」，最后「4 处都装好」远程登录调试
  //   ① 后墙机柜（设备、部署系统）② 东墙弱电进线箱（光纤 → 光猫）③ 1#、2# 主机控制柜（接网线）④ 配电室 4# 柜（接网线）
  const siteStep = (n, st) => ({ ...st, text: `第 ${n} 处｜${st.text}` }); // 全角竖线：plan-library.js 安装进度卡的正则只认全角
  const OV_STEP = (name) => ({ text: `这一条要装 4 处：后墙${name}装本地服务器等设备，东墙进线箱拉光纤，两台主机控制柜和 4# 柜接网线；一步步看`, show: ['a13ov'], cam: 'p13inst0', doors: [], phase: '先看全局：要装 4 处' });
  // 两种装法后半段的步骤一样（光纤、主机网线、4# 柜网线、部署、调试），只是进哪台机柜、用哪套键和镜头不一样
  const tail = (dr, K, c, name) => [
    siteStep(2, { text: `运营商光纤从弱电进线箱拉进${name}，接光猫，开通公网固定 IP`, show: ['p13wall', K.fib, K.ont], cam: c.fiber, at: 'B1 机房', doors: [dr], phase: '光纤进机柜、接光猫' }),
    siteStep(3, { text: `1#、2# 主机控制柜拉网线，沿桥架进${name}接交换机（接主控板哪个口待核）`, show: [K.n1], cam: c.chl, at: 'B1 机房', doors: [], phase: '主机控制柜拉网线' }),
    siteStep(4, { text: `配电室 4# 柜（冷冻泵变频器）拉网线进${name}接交换机（变频器的 485 口怎么接进来，原文没写，待核）`, show: [K.n2], cam: 'p13duty', at: 'B1 配电室', doors: ['duty4'], phase: '4# 柜拉网线' }),
    siteStep(1, { text: '本地服务器上部署机房群控系统；所有接线走有线，不装 4G 天线（原文备注）', show: ['dep'], cam: c.screen, at: 'B1 机房', doors: [dr], phase: '部署群控系统' }),
    { text: '4 处都装好：调试——运维人员在楼外用电脑，经公网固定 IP 登录本地系统', show: ['rmt'], cam: c.remote, at: '楼外', doors: [dr], phase: '远程登录调试' },
  ];
  const NK = { fib: 'fib', ont: 'ont', n1: 'n1', n2: 'n2' }, OKY = { fib: 'oFib', ont: 'oOnt', n1: 'oN1', n2: 'oN2' };
  const NC = { rack: 'p13rack', in: 'p13in', fiber: 'p13fiber', chl: 'p13chl', screen: 'p13screen', remote: 'p13remote', data: 'p13data', cut: 'p13cut' };
  const OC = { rack: 'p13oRack', in: 'p13oIn', fiber: 'p13oFiber', chl: 'p13oChl', screen: 'p13oScreen', remote: 'p13oRemote', data: 'p13oData', cut: 'p13oCut' };
  const RULE = '原文没写配套原则，先按每个项目 1';
  plan = {
    v2: true,
    std: true, // 打开 lib-a.js 里照小投资第 1～4 条做的那几样（牌子写位置、④ 线一根根接、说明不被进度卡挡；这一条没有飞奕产品，② 不闪）
    ovKey: 'a13ov', // ④ 总览那一步的步骤键（lib-a.js 的 ovNow：安装位浅蓝一亮一暗）
    ovCabBlink: false,
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: '本地系统',
    cloudAt: CLOUD,
    roles: {},
    gap: '原文三样都不是飞奕产品，也没写配套原则；要不要 FQ11、主机和变频器接哪个口，原文没写（待核）。',
    stages: {
      1: { say: '常规做法是设备 4G 上飞奕云平台；这个客户要求：系统装在本地服务器上、公网固定 IP、所有接线走有线，不能用 4G。', keys: [], hide: ['cloud'], doors: [], cam: 'p13all', quiet: true, tour: [{ label: '常规做法：4G 上云', cam: 'p13all', hold: 3.6 }, { label: '这个客户的要求', cam: 'p13req' }] },
      2: { keys: ['p13wall', 'p13wallTag', 'p13ports'], hide: ['cloud'], doors: [], cam: 'p13site', quiet: true },
      3: { keys: [], hide: ['cloud'], cam: 'p13rack', quiet: true },
      4: { say: '跟着中上方「下一步」一步步装。', quiet: true },
      5: { say: '这一条不省电，讲本地部署带来的东西：数据在本地、断外网照常控制、楼外经公网固定 IP 访问。', keys: ['p13wall'], hide: ['cloud', 'p13rule', 'p13ruleO'], cam: 'p13data', fx: true, quiet: true },
      6: { say: '点 − / + 改要接进本地系统的设备台数，交换机上的口跟着亮；原文三样都没写配套原则，清单先按每个项目 1 套（待核）。', keys: ['p13wall'], hide: ['cloud', 'p13rule', 'p13ruleO'], cam: 'p13qty', quiet: true },
    },
    ways: [
      {
        key: 'old',
        name: '原有柜子里加装',
        stages: {
          2: { say: '机房后墙有一台客户原有的弱电机柜，中间还空着一段 U 位；运营商光纤已经进楼，能开通公网固定 IP；主机控制柜、4# 柜变频器都有通讯口。', keys: ['p13wall', 'p13wallTag', 'p13ports', 'oSpot'], doors: ['rackO'], cam: 'p13oSpot', tour: [{ label: '原有弱电机柜 · 空着的 U 位', cam: 'p13oSpot', hold: 3.6 }, fiberStop, devStop] },
          3: { say: '不另加机柜：光猫（公网固定 IP）、交换机、本地服务器（装群控系统）、机架显示器装进客户原有弱电机柜的空 U 位；主机和 4# 柜都用网线接进来。', keys: ['oOnt', 'oSw', 'oSrv', 'oKvm', 'p13wall', 'oFib', 'oN1', 'oN2', 'dep', 'p13ruleO'], doors: ['rackO'], cam: 'p13oRack', tour: [{ label: '原有弱电机柜 · 装在空 U 位', cam: 'p13oRack', hold: 3.6 }, { label: '主机、变频柜走网线', cam: 'p13oChl' }] },
          5: stage5('rackO', OC),
          6: { doors: ['rackO'] },
        },
        steps: [
          OV_STEP('原有弱电机柜'),
          siteStep(1, { text: '打开客户原有的弱电机柜（不贴飞奕标），在空着的 U 位装本地服务器、交换机、机架显示器，跳线接好；原有设备不动', show: ['oSrv', 'oSw', 'oKvm'], cam: 'p13oIn', at: 'B1 机房', doors: ['rackO'], phase: '机柜里装设备' }),
          ...tail('rackO', OKY, OC, '原有弱电机柜'),
        ],
        fx: fx13Way('old', '主机、水泵的数据经网线进原有弱电机柜里的本地服务器 → 外网断了，本地照常采数据、照常下发 → 运维人员在楼外经公网固定 IP 登录（不讲省电；界面和读数是示意）'),
      },
      {
        key: 'new',
        name: '新加服务器机柜',
        stages: {
          2: { say: '机房后墙、客户原有弱电机柜旁边留着放新机柜的位置；运营商光纤已经进楼，能开通公网固定 IP；主机控制柜、4# 柜变频器都有通讯口。', keys: ['p13wall', 'p13wallTag', 'p13ports', 'p13site'], cam: 'p13site', tour: [{ label: '新服务器机柜预留位', cam: 'p13site', hold: 3.2 }, fiberStop, devStop] },
          3: { say: '新加一台服务器机柜（不是飞奕产品，不贴飞奕标）：光猫（公网固定 IP）、交换机、本地服务器（装群控系统）、机架显示器；主机和 4# 柜都用网线接进来。', keys: ['rk', 'ont', 'sw', 'srv', 'kvm', 'p13wall', 'fib', 'n1', 'n2', 'dep', 'p13rule'], doors: ['rack'], cam: 'p13rack', tour: [{ label: '新加的服务器机柜', cam: 'p13rack', hold: 3.6 }, { label: '主机、变频柜走网线', cam: 'p13chl' }] },
          5: stage5('rack', NC),
          6: { doors: ['rack'] },
        },
        steps: [
          OV_STEP('新服务器机柜'),
          siteStep(1, { text: '机房后墙的预留位先放一台空的服务器机柜（不是飞奕产品，不贴飞奕标），打开前门', show: ['rk'], cam: 'p13rack', at: 'B1 机房', doors: ['rack'], phase: '放新服务器机柜' }),
          siteStep(1, { text: '机柜里装本地服务器、交换机、机架显示器，跳线接好', show: ['srv', 'sw', 'kvm'], cam: 'p13in', at: 'B1 机房', doors: ['rack'], phase: '机柜里装设备' }),
          ...tail('rack', NK, NC, '服务器机柜'),
        ],
        fx: fx13Way('new', '主机、水泵的数据经网线进新机柜里的本地服务器 → 外网断了，本地照常采数据、照常下发 → 运维人员在楼外经公网固定 IP 登录（不讲省电；界面和读数是示意）'),
      },
    ],
    fx: fx13({ text: '' }), // ③ 分步演示（a13-fx.js）
    calc: [{ key: 'devs', label: '要接进本地系统的设备（台）', def: 3, min: 1, max: 14, cam: 'p13qty' }],
    // 清单只有原文三样（都不是飞奕产品）；机柜、交换机、光猫、机架显示器是配套，不进清单；没有装飞奕产品的柜子，不配开关电源
    bom: (v, way) => [
      ['本地服务器', 1, `${way === 'old' ? '装进客户原有的弱电机柜' : '装进新加的服务器机柜'}；${RULE} 台（待核）`],
      ['公网固定IP', 1, '运营商开通，每个项目 1 个（待核）'],
      ['本地部署机房群控系统', 1, '装在本地服务器上，每个项目 1 套（待核）'],
    ],
  };

  // ---------- 每帧 ----------
  const pumpNames = labelHider(world, (t) => /^冷冻水泵|^冷却水泵|^冷冻泵进水管|^冷却泵出水管/.test(t));
  let mains = null, mainsHid = false;
  const findMains = () => (window.__scene?.PIPES ?? []).filter((e) => (e.color === SUP || e.color === RET) && e.r > 0.1 && e.points.some((p) => p.x < -15) && e.points.some((p) => p.x > -9)).map((e) => e.mesh);
  let T = 0, lastT = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, fx = on && fxNow(), t = fx ? LIB.fxT : 0;
    lastT = t;
    fxGuide.tick(dt);
    plan.fx.wide = OLD() ? 'p13wideO' : 'p13wideN'; // ③ 全局镜头按装法（plan-library.js 的 wideOf 先读 fx.wide）
    for (const w of plan.ways) if (w.fx) w.fx.wide = w.key === 'old' ? 'p13wideO' : 'p13wideN';
    pumpNames(on);
    // 两台机柜的「点击开门」牌：⑥ 和不看机柜的几站收起；方式一里新机柜不在场，它的牌跟着柜子自己收
    if (on) {
      const far = LIB.stage === 6 || camIn('p13all', 'p13req', 'p13wall', 'p13dev', 'p13duty');
      rk.tag.userData.pieceVis = !far;
      ok.tag.userData.pieceVis = !far && !(OLD() && camIn('p13oSpot', 'p13oRack', 'p13oIn', 'p13oScreen')); // 方式一近看这台机柜时，它的牌和说明牌挨着，收起
    }
    // 4# 柜门上两台冷冻泵变频器的转换开关（共用部分每帧先摆回「手动」）：系统部署好、本地系统接管调频以后在「自动」（⑤ 里本地下发 50 → 45 Hz）
    if (on && (LIB.stage >= 5 || has('dep'))) for (const sw of duty4Sw) sw.set?.(1);
    // 冷冻水总管（整根粗管，一头在保留区里不虚化）：镜头在后墙、配电室这边时横在镜头前，本条一直收起（本条不讲水）
    if (on || mainsHid) {
      mains ??= findMains();
      for (const m of mains) m.visible = !on;
      mainsHid = on;
    }
    // ① 常规做法：4G 上云的蓝线
    const up1 = on && LIB.stage === 1 && tourI() === 0 ? 1 : 0;
    for (const [w, l] of ups1) w(dt, up1, X.camera), l(dt, up1, X.camera);
    GLOW.opacity = 0.2 + 0.3 * (0.5 + 0.5 * Math.sin(T * 5));
    SPOT.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(T * 5));
    N.tick(T, on, fx, t);
    O.tick(T, on, fx, t);
    remoteLink(dt, on && showRemote() ? 1 : 0, X.camera);
  }

  // region：两台主机（含控制柜）、配电室 4#、5# 柜、后墙上两台机柜那一段、东墙进线箱
  return { plan, tick, region: ['chillers', 'duty', [[RK.x - 0.7, 0, -3.1], [OK.x + 0.4, 2.4, -1.9]], [[-2.4, 2.3, -3.0], [-1.7, 3.5, -2.2]]] }; // 后墙那一段只留到原有机柜东边（再往东是管井的立管，和本条无关，虚化）
}
