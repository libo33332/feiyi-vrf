// 方案库 · 水冷机组 · 中投资 · 序号 7「定频增加变频器」（原文 10%*30%：FQ24 每2台水泵一个；变频器 常用水泵对应一个；进回水温度+变送器 每个水系统一套）。A 楼，方案号 11。原文第 52-59 行。
// 画面为主（v2，照 plans/a1.js、a3.js 写；2026-11-09，01-2 号窗口）。故事：
//   ① 冷冻泵原来是定频，工频 50 Hz 直接启动，改造前没有变频器；温差只有 2.5 ℃ → ② 配电室原有冷冻泵启动柜；机房西头靠配电室隔墙有地方放新变频柜；总管上有位置装温度传感器 →
//   ③ 新变频柜（变频器 × 2：常用泵 1#、2# 每台一个；FQ24 × 2：每 2 台泵一个）+ 两支温度传感器 → ④ 照施工顺序 7 步 →
//   ⑤ 温度传感器测到温差偏小 → FQ24 → 变频器 50 → 40 Hz → 冷冻泵转慢、温差回升 → ⑥ 水泵、变频器、FQ24、水系统按填的数加减（a3-pumps.js 的 vfd 开关）。
// 原文这一条没有 FQ31，上云怎么走没写（待核）：画面里不画 4G、不画云平台，⑤ 画成 FQ24 在本地按温差调频；温度传感器怎么接进 FQ24 也没写（待核），画面里线拉到 FQ24。
// 场景里配电室 4# 柜画的是「已经有变频器」的柜子（第 3、4 条用），和这一条「原来定频」对不上：这一条不打开、不保留 4# 柜（虚化），原有启动回路标在 3# 柜上（示意）。
// 本条三维件只给方案 11；温度传感器自己新建一套（位置和总管上第 3、4 条那两支一样），不动共用件。
// 数字（50 → 40 Hz、2.5 → 4.5 ℃、30 → 27 kW）都是教学示意，不是实测；27 kW 按原文「水泵自己省 10%」算。
import { pipe, block, mat, SUP, RET } from '../kit/equipment.js';
import { sensorModel } from '../waitanyuan-parts.js';
import { mountPumpRow, PUMP_MAX, SYS_MAX } from './a3-pumps.js';

export const META = { mode: 11, name: '水冷机组 · 定频增加变频器', products: ['FQ24', '变频器', '温度传感器'] };

export default function planA7(ctx) {
  const { X, THREE, LIB, item, world, door, libPiece, tagLib, HDR, AX0, Z, CHWP, PUMP_ON, VIEW, V, cabBox, ptBox, union, pulse, SIG, GREEN } = ctx;
  const M = META.mode, ME = [M];
  const V3 = THREE.Vector3, TG = 'tag tag-main tag-lib';
  const bx = (x0, y0, z0, x1, y1, z1) => new THREE.Box3(new V3(x0, y0, z0), new V3(x1, y1, z1));
  const PZ = CHWP[0].g.position.z; // 冷冻泵所在的 z
  const DARK = '#2b2f33'; // 动力电缆（电源进线、电机线）：深色，和 485 绿线分开
  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => x * x * (3 - 2 * x);
  const setTag = (t, h, warn) => {
    if (!t) return;
    if (t.element.dataset.h !== h) (t.element.innerHTML = h), (t.element.dataset.h = h);
    if (warn !== undefined) t.element.classList.toggle('tag-warn', !!warn);
  };
  const sp = (k) => (HDR[k] ? HDR[k].g.position.toArray() : [-5.05, 3.0, k === 'CS' ? Z.CS : Z.EV]);
  const mid = () => {
    const a = sp('CS'), b = sp('EV');
    return [(a[0] + b[0]) / 2, 3.55, (a[2] + b[2]) / 2];
  };

  // ---------- 现在在哪一块 / 哪一站 ----------
  const tourI = () => LIB.tourI ?? 0;
  const stepNow = () => (LIB.stage === 4 ? (window.__lib?.S?.step ?? -1) : -1);
  const fxNow = () => LIB.stage === 5 && LIB.fx;
  // ⑤ 时间线（秒）。巡看三站：总管 0～2.8 → 新变频柜 2.8～6.6 → 冷冻泵 6.6 起
  //   0.4～2.6 温度读数（485 绿光点）跑到新变频柜；3.3 起 FQ24 判断牌；3.6～4.6 FQ24 → 变频器（485）；4.6～5.6 两台变频器 50 → 40 Hz；
  //   7.0～8.0 冷冻泵 50 → 40 Hz、功率降、水流变慢；8.2～9.8 温差回升；10.6 放完（出节能横条）
  const TL = { s: [2.8, 6.6], dots: [0.4, 2.6], say: 3.3, cmd: [3.6, 4.6], vfd0: 4.6, pump0: 7.0, dt0: 8.2, dur: 10.6 };
  const onPumps = () => (LIB.stage === 1 && tourI() === 0) || (LIB.stage === 5 && tourI() !== 1);
  const atCab = () => (LIB.stage === 3 && tourI() === 0) || [0, 3, 6].includes(stepNow()) || (LIB.stage === 5 && tourI() === 1); // 镜头对着新变频柜
  const westView = () => atCab() || (LIB.stage === 1 && tourI() === 1) || (LIB.stage === 2 && tourI() === 0) || stepNow() === 1; // 镜头在机房西头（配电室、新变频柜）

  // ---------- 新变频柜：机房西头，靠配电室隔墙，门朝东。柜子局部坐标：x → 往北（-z）、y 往上、z → 往东（+x） ----------
  const VC = { x: -17.2, z: 2.6, w: 1.0, h: 2.0, d: 0.55 };
  const vc = X.cabinet({ at: [VC.x, 0, VC.z], rotY: Math.PI / 2, w: VC.w, h: VC.h, d: VC.d, plate: ['新增', '变频柜'], name: '新增变频柜', near: true, fly: true, rails: [0.39] });
  door('vfdc', vc);
  item('vc', ME, vc.g);
  const ZI = -VC.d / 2 + 0.03 + 0.03; // 柜内走线的 z（安装板前 3 cm）
  const IW = (pts, color = DARK, r = 0.008) => pipe(vc.inside, pts, r, color); // 柜内线（vc.inside 坐标）
  const at = (lx, y) => V(vc, [lx, y, ZI]); // 柜内某点 → 世界
  // 柜里出厂就装好的：进线断路器、两台变频器（常用泵每台一个）、端子排，和柜内动力线
  const BRK = mat('#e9ebec', { rough: 0.5 }), HDL = mat('#1f2326', { rough: 0.5 });
  block(vc.inside, [-0.09, 1.56, 0.0], [0.09, 1.78, 0.09], BRK); // 进线断路器（塑壳）
  block(vc.inside, [-0.02, 1.64, 0.09], [0.02, 1.7, 0.12], HDL);
  block(vc.inside, [-0.38, 0.12, 0.0], [0.38, 0.18, 0.04], mat('#c9ccce')); // 端子排
  const VFD_X = [-0.24, 0.24];
  // 柜里件的名字牌：din 自带的牌子镜头离柜子 4.5 m 以外就不显示（这个柜子大，镜头常在 6 m 外），藏掉，换成自己的牌子，只在看柜子的几站出现
  const hideDin = (g) => (g.userData.label && (g.userData.label.userData.hidden = true), g);
  const vfds = VFD_X.map((x, i) => {
    const g = hideDin(X.din(vc, '变频器', [x, 0.95], { scale: 2.4, text: ' ', labelAt: [0, 0.56, 0.16] }));
    tagLib(g, 'vc', ME);
    g.userData.libOnly = true;
    g.userData.label = X.tag(vc.inside, '', [x, 1.5 + i * 0.13, 0.16], TG); // 两块牌子上下错开，不叠在一起
    return g;
  });
  const vfdText = (i, hz, sub) => `${i + 1}# 泵变频器 <b>${hz} Hz</b>${sub ? ` · ${sub}` : ''}`;
  const vfdNew = (i) => `变频器 · ${i + 1}# 泵（新加）`;
  vfds.forEach((g, i) => setTag(g.userData.label, vfdNew(i)));
  item('vc', ME,
    IW([[0, 1.56, ZI], [0, 1.5, ZI], [-0.24, 1.5, ZI], [-0.24, 1.43, ZI]]), IW([[0, 1.5, ZI], [0.24, 1.5, ZI], [0.24, 1.43, ZI]]), // 断路器 → 两台变频器
  );
  // 电源进线（柜顶 → 断路器）、电机出线（变频器下口 → 柜顶）：和柜外那段电缆一起出现
  const PW_LX = -0.42, MO_LX = [0.42, 0.46];
  item('vpw', ME, IW([[PW_LX, VC.h, ZI], [PW_LX, 1.84, ZI], [0, 1.84, ZI], [0, 1.78, ZI]], DARK, 0.012));
  item('vmo', ME, ...VFD_X.map((x, i) => IW([[x, 0.95, ZI], [x, 0.86 + i * 0.03, ZI], [MO_LX[i], 0.86 + i * 0.03, ZI], [MO_LX[i], VC.h, ZI]], DARK, 0.011)));
  // FQ24 × 2（每 2 台泵一个）：第 1 个管 1#、2#（两台变频器），第 2 个管 3#（备用泵，没有变频器，只接启停，待核）
  const fqTags = [];
  [[-0.2, 'FQ24 · 泵 1#、2#'], [0.08, 'FQ24 · 泵 3#（备用）']].forEach(([x, text], i) => {
    const g = hideDin(X.din(vc, 'FQ24', [x, 0.4], { scale: 0.9, text: ' ', labelAt: [0, 0.14, 0.12] }));
    tagLib(g, 'vfq', ME);
    g.userData.libOnly = true;
    fqTags.push(X.tag(vc.inside, text, [x, i ? 0.62 : 0.3, 0.14], TG));
  });
  const PSU = block(vc.inside, [0.27, 0.4, 0.0], [0.37, 0.52, 0.06], mat('#3a3f45', { rough: 0.5 })); // 24V 电源
  const W485 = [
    IW([[-0.22, 0.52, ZI], [-0.22, 0.8, ZI], [-0.24, 0.8, ZI], [-0.24, 0.95, ZI]], GREEN, 0.006),
    IW([[-0.18, 0.52, ZI], [-0.18, 0.76, ZI], [0.24, 0.76, ZI], [0.24, 0.95, ZI]], GREEN, 0.006),
  ];
  item('vfq', ME, PSU, ...W485);
  item(() => LIB.installed.has('vfq') && atCab(), ME, ...fqTags);
  item(() => LIB.installed.has('vc') && atCab(), ME, ...vfds.map((g) => g.userData.label));

  // ---------- 柜外的线（世界坐标） ----------
  // 电源：配电室 3# 柜（原有冷冻泵启动回路，示意）柜顶 → 往上 3.6 m → 穿隔墙 → 新变频柜顶
  const C3 = [AX0 + 0.33, 2.2, 2.06];
  const top = (lx) => at(lx, VC.h);
  const pwTop = top(PW_LX);
  const feed = [C3, [C3[0], 3.6, C3[2]], [C3[0], 3.6, pwTop[2]], [pwTop[0], 3.6, pwTop[2]], pwTop];
  item('vpw', ME, pipe(world, feed, 0.03, DARK));
  item(() => LIB.installed.has('vpw') && stepNow() === 1, ME, X.tag(world, '电源：配电室原有冷冻泵回路 → 新变频柜', [(C3[0] + pwTop[0]) / 2, 3.85, pwTop[2]], `${TG} tag-note`));
  // 电机线：两台变频器 → 往上 3.4 m → 往南到 4.05 → 往东到 1#、2# 冷冻泵 → 下到电机接线盒（电机在泵的南头）
  const motorRuns = [0, 1].map((i) => {
    const s = top(MO_LX[i]), P = CHWP[i], zr = 4.05 + i * 0.07, y = 3.4 - i * 0.06;
    return [s, [s[0], y, s[2]], [s[0], y, zr], [P.gx + 0.1, y, zr], [P.gx + 0.1, 1.0, zr], [P.gx + 0.1, 1.0, PZ + 0.45], [P.gx + 0.1, 0.62, PZ + 0.45]];
  });
  item('vmo', ME, ...motorRuns.map((pts) => pipe(world, pts, 0.022, DARK)));
  item(() => LIB.installed.has('vmo') && stepNow() === 2, ME, X.tag(world, '电机线：变频器 → 1#、2# 冷冻泵（3# 备用泵仍走原工频回路）', [(VC.x + CHWP[1].gx) / 2, 3.65, 4.05], `${TG} tag-note`));
  // 温度传感器：自己新建一套（只给方案 11），位置和总管上第 3、4 条那两支一样
  const SENS = ['CS', 'EV'].filter((k) => HDR[k]).map((k) => {
    const g = libPiece('温度传感器', 'tS', ME);
    const { g: model } = sensorModel({ sensorKind: 'temperature' });
    g.position.copy(HDR[k].g.position);
    g.quaternion.copy(HDR[k].g.quaternion);
    g.add(model);
    g.userData.lift = 0.35;
    g.userData.tag = X.tag(g, k === 'CS' ? '温度传感器 · 冷冻供水' : '温度传感器 · 冷冻回水', [0, 0.5, 0]);
    return { k, g, exit: HDR[k].exit };
  });
  const senTop = top(0.0);
  const senPts = (s, i) => {
    const [ex, ey, ez] = s.exit, zz = senTop[2] + (i ? 0.04 : -0.04), xx = senTop[0] - 0.05 + i * 0.04;
    return [[ex, ey, ez], [ex, 3.55, ez], [ex, 3.55, zz], [xx, 3.55, zz], [xx, VC.h, zz], [xx, VC.h - 0.1, zz]];
  };
  item('tSw', ME, ...SENS.map((s, i) => pipe(world, senPts(s, i), 0.016, GREEN)), IW([[0.0, VC.h, ZI], [0.0, 1.9, ZI], [-0.12, 1.9, ZI], [-0.12, 0.52, ZI]], GREEN, 0.006));
  item(() => LIB.installed.has('tSw') && stepNow() === 5, ME, X.tag(world, '温度传感器的线 → 新变频柜 FQ24（怎么接原文没写，待核）', [(VC.x + sp('CS')[0]) / 2, 3.8, senTop[2]], TG));

  // ---------- 读数牌 / 说明牌 ----------
  const pumpTags = CHWP.map((P) => X.tag(world, '', [P.gx, 1.2, PZ + 0.3], TG));
  const pumpText = (i, hz, vfd) => (PUMP_ON(i) ? `冷冻泵 ${i + 1}# · <b>${hz} Hz</b> ${vfd ? '变频' : '定频（工频直接启动）'}` : `冷冻泵 ${i + 1}#（备用）· 定频 · 停`);
  pumpTags.forEach((t, i) => setTag(t, pumpText(i, 50, false), PUMP_ON(i)));
  item('p7Hz', ME, ...pumpTags);
  const powTag = X.tag(world, '冷冻泵合计 <b>30 kW</b>（示意）', [(CHWP[0].gx + CHWP[1].gx) / 2, 2.45, PZ + 0.3], TG);
  item('p7Pow', ME, powTag);
  const dtText = (dT) => `供水 7 ℃ → 回水 ${(7 + dT).toFixed(1)} ℃<br>供回水温差 <b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? '偏小，水量过大' : '合适，水量够用'}`;
  const dtTag = X.tag(world, '', mid(), TG);
  setTag(dtTag, dtText(2.5), true);
  item('p7Dt', ME, dtTag);
  item('p7Fix', ME, X.tag(world, '配电室原有冷冻泵启动回路<br><b>工频直接启动 · 改造前没有变频器</b>', [C3[0] + 0.3, 2.55, C3[2]], `${TG} tag-warn`));
  // ② 新变频柜放哪：地上一块绿色半透明的框 + 牌子；总管上要装传感器的位置：绿环
  const GLOW = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
  const site = new THREE.Mesh(new THREE.PlaneGeometry(VC.d + 0.2, VC.w + 0.2), GLOW);
  site.rotation.x = -Math.PI / 2;
  site.position.set(VC.x, 0.02, VC.z);
  world.add(site);
  item('p7Site', ME, site, X.tag(world, '<b>这里</b>放新变频柜（靠配电室，电源近）', [VC.x + 0.2, 1.2, VC.z], `${TG} tag-note`));
  const rings = ['CS', 'EV'].map((k) => {
    const p = sp(k);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 28, 1, true), GLOW);
    m.rotation.z = Math.PI / 2;
    m.position.set(p[0], p[1] - 0.11, p[2]);
    world.add(m);
    return m;
  });
  item('p7Slots', ME, ...rings, ...['CS', 'EV'].map((k) => X.tag(world, `<b>这里</b>装温度传感器（${k === 'CS' ? '供' : '回'}水）`, [sp(k)[0], 3.5, sp(k)[2]], `${TG} tag-note`)));
  // ③ 配套原则牌（原文照抄）
  item('p7Rule', ME, X.tag(vc.g, '<b>变频器 × 2</b> · 常用水泵对应一个<br><b>FQ24 × 2</b> · 每 2 台水泵一个', [0.85, 1.0, 0.2], `${TG} tag-rule`));
  const ruleAt = [sp('EV')[0] + 1.5, 3.4, sp('EV')[2]];
  item('p7RuleSen', ME, X.tag(world, '<b>温度传感器 × 2</b> · 每个水系统一套<br>供水、回水总管各一支', ruleAt, `${TG} tag-rule`));
  // ④ 第 7 步：调试
  item(() => LIB.installed.has('vgo') && LIB.stage === 4, ME, X.tag(vc.g, '<b>调试</b>：变频器设上下限 30～50 Hz<br>FQ24 切到远程控制 · 通电试运行<br><span style="color:#8a5a00">上云怎么走原文没写（待核）</span>', [-0.62, 1.45, 0.2], `${TG} tag-note`));
  // ⑤ FQ24 判断牌
  item(() => fxNow() && tourI() === 1 && LIB.fxT > TL.say, ME, X.tag(vc.g, '<b>FQ24</b>：温差 2.5 ℃ 偏小<br>→ 两台变频器降到 40 Hz', [0.8, 1.25, 0.2], `${TG} tag-cmd`));
  item(() => fxNow() && tourI() === 1, ME, X.tag(vc.g, '本地按温差调频（原文没写上云，待核）', [0, VC.h + 0.42, 0.1], `${TG} tag-note`));

  // ---------- 光点 ----------
  const path = (pts) => {
    const p = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) p.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return p;
  };
  const senDots = SENS.map((s, i) => [0, 1, 2].map(() => pulse(SIG, path(senPts(s, i)), { color: '#b8ffcf', r: 0.06 })));
  const cmdDots = [[[-0.22, 0.52, ZI + 0.01], [-0.22, 0.8, ZI + 0.01], [-0.24, 0.8, ZI + 0.01], [-0.24, 0.95, ZI + 0.01]], [[-0.18, 0.52, ZI + 0.01], [-0.18, 0.76, ZI + 0.01], [0.24, 0.76, ZI + 0.01], [0.24, 0.95, ZI + 0.01]]].map((pts) => pulse(vc.inside, path(pts), { color: '#b8ffcf', r: 0.014 }));
  const row = mountPumpRow(ctx, { modes: ME, fq31: () => false, vfd: () => true, sysZ: PZ - 2.5 });

  // ---------- 镜头（自动取景） ----------
  VIEW.p7pumps = () => ({ box: union(bx(-8.8, 0, PZ - 1.1, -3.9, 3.7, PZ + 1.0), ptBox(sp('CS'), 0.5)), dir: [0.45, 0.5, 1] });
  VIEW.p7fix = () => ({ box: union(bx(-20.1, 0, 1.5, -19.3, 2.9, 2.6), ptBox([C3[0] + 0.3, 2.55, C3[2]], 0.5)), dir: [1, 0.3, 0.35] });
  VIEW.p7site = () => ({ box: union(bx(VC.x - 0.4, 0, VC.z - 0.7, VC.x + 0.4, 1.6, VC.z + 0.7), ptBox([C3[0], 2.4, C3[2]], 0.4)), dir: [1, 0.55, 0.4] });
  VIEW.p7hdr = () => ({ box: union(ptBox(sp('CS'), 0.7), ptBox(sp('EV'), 0.7), ptBox(ruleAt, 0.35)), dir: [0.5, 0.5, 1] });
  VIEW.p7cab = () => ({ box: union(cabBox(vc, 0.2), ptBox(V(vc, [0.85, 1.0, 0.2]), 0.3)), dir: [1, 0.1, -0.3], pad: 1.02 });
  const cbox = (a, b) => new THREE.Box3().setFromPoints([new V3(...V(vc, a)), new V3(...V(vc, b))]);
  VIEW.p7cab5 = () => ({ box: union(cbox([-0.45, 0.25, -0.2], [0.45, 1.7, 0.25]), ptBox(V(vc, [0.8, 1.25, 0.2]), 0.25)), dir: [1, 0.15, -0.25], pad: 1.02 });
  VIEW.p7feed = () => ({ box: union(cabBox(vc, 0.3), bx(-20.1, 1.6, 1.5, -19.3, 3.9, 3.1)), dir: [0.75, 0.45, 0.9] });
  VIEW.p7motor = () => ({ box: union(cabBox(vc, 0.2), bx(-8.4, 0, PZ - 0.9, -4.0, 3.5, 4.2)), dir: [0.12, 0.7, 1] });
  VIEW.p7sCS = () => ({ box: ptBox(sp('CS'), 0.9), dir: [0.3, 0.45, 1] });
  VIEW.p7sEV = () => ({ box: ptBox(sp('EV'), 0.9), dir: [0.3, 0.45, 1] });
  VIEW.p7wires = () => ({ box: union(cabBox(vc, 0.2), ptBox(sp('CS'), 0.4), ptBox(sp('EV'), 0.4), bx(VC.x, 1.4, 0.3, -4.6, 4.0, 3.4)), dir: [0.12, 0.45, 1] });
  VIEW.p7row = row.view;

  const plan = {
    v2: true,
    mode: M,
    item: '水泵',
    fxFlow: 1, // 看效果时水流跟着变慢：tick 里按降频进度改
    roles: {
      FQ24: '装在新变频柜里，485 线接变频器，按温差调水泵频率；每 2 台水泵一个（自己没有 4G）',
      变频器: '新加的：常用水泵每台一个，让原来定频的泵能调速（第三方配套）',
      '温度传感器': '装在冷冻水供水、回水总管上，测温差判断水量够不够（进回水温度 + 变送器）；怎么接进 FQ24 原文没写，待核',
    },
    gap: '原文这一条没有 FQ31，上云怎么走没写（待核）：画面里只画本地 FQ24 按温差调频。温度传感器怎么接进 FQ24 也没写（待核）。',
    stages: {
      1: { say: '冷冻泵原来是定频的，工频 50 Hz 直接启动，一直满转；供回水温差只有约 2.5 ℃，水量过大。', keys: ['p7Hz', 'p7Dt', 'p7Fix'], doors: [], cam: 'p7pumps', quiet: true, tour: [{ label: '冷冻泵和总管', cam: 'p7pumps', hold: 3.6 }, { label: '配电室原有启动回路', cam: 'p7fix' }] },
      2: { say: '配电室有原来的冷冻泵电源；机房西头靠隔墙有地方放新变频柜；总管上有位置装温度传感器。', keys: ['p7Fix', 'p7Site', 'p7Slots'], doors: [], cam: 'p7site', quiet: true, tour: [{ label: '新变频柜放这里', cam: 'p7site', hold: 3.4 }, { label: '总管上的安装位', cam: 'p7hdr' }] },
      3: { say: '新加一台变频柜：常用泵每台一个变频器，每 2 台泵一个 FQ24；再加两支温度传感器。', keys: ['vc', 'vpw', 'vmo', 'vfq', 'tS', 'tSw', 'p7Rule', 'p7RuleSen'], doors: ['vfdc'], cam: 'p7cab', quiet: true, tour: [{ label: '新变频柜', cam: 'p7cab', hold: 3.6 }, { label: '总管上的温度传感器', cam: 'p7hdr' }] },
      4: { say: '跟着中上方「下一步」一步步装。', quiet: true },
      5: { say: '温度传感器测到温差偏小 → FQ24 让变频器降频 → 冷冻泵转慢。', keys: ['p7Hz', 'p7Dt', 'p7Pow'], doors: ['vfdc'], cam: 'p7pumps', fx: true, quiet: true, tour: [{ label: '总管测温差', cam: 'p7pumps', hold: TL.s[0] }, { label: 'FQ24 → 变频器', cam: 'p7cab5', hold: TL.s[1] - TL.s[0] }, { label: '水泵转慢', cam: 'p7pumps' }] },
      6: { say: '点 − / + 改水泵台数、常用台数、水系统个数，画面里的水泵、变频器、FQ24、温度传感器跟着加减，清单跟着变。', keys: [], hide: ['vc', 'vpw', 'vmo', 'vfq', 'tS', 'tSw', 'vgo'], doors: [], cam: 'p7row', row: true, quiet: true, hideUplink: true },
    },
    steps: [
      { text: '机房西头靠配电室隔墙放一台新变频柜，打开柜门：里面 2 台变频器（常用水泵每台一个）+ 进线开关', show: ['vc'], cam: 'p7cab', doors: ['vfdc'] },
      { text: '从配电室原有冷冻泵回路引电源到新变频柜的进线开关（深色动力电缆）', show: ['vpw'], cam: 'p7feed', doors: ['vfdc'] },
      { text: '两台变频器出线接 1#、2# 冷冻泵电机；3# 备用泵仍走原来的工频回路', show: ['vmo'], cam: 'p7motor', doors: ['vfdc'] },
      { text: '柜里导轨装 FQ24 × 2（每 2 台泵一个），485 线（绿）接到变频器', show: ['vfq'], cam: 'p7cab', doors: ['vfdc'] },
      { text: '冷冻水供、回水总管各装一支温度传感器（进回水温度 + 变送器，每个水系统一套）', show: ['tS'], cam: 'p7hdr', doors: [] },
      { text: '两支温度传感器的线沿顶板拉回新变频柜，接 FQ24（怎么接原文没写，待核）', show: ['tSw'], cam: 'p7wires', doors: ['vfdc'] },
      { text: '调试：变频器设上下限频率，FQ24 切到远程控制，通电试运行（上云怎么走原文没写，待核）', show: ['vgo'], cam: 'p7cab', doors: ['vfdc'] },
    ],
    fx: { text: '温差只有 2.5 ℃ → 温度传感器送到 FQ24 → FQ24 经 485 让两台变频器从 50 Hz 降到 40 Hz → 冷冻泵转慢，温差回到约 4.5 ℃（数字是示意；原文没写上云，这里画本地控制）', dur: TL.dur },
    calc: [
      { key: 'pumps', label: '水泵台数（含备用）', def: 3, min: 1, max: PUMP_MAX, cam: 'p7row' },
      { key: 'duty', label: '常用水泵台数', def: 2, min: 1, max: PUMP_MAX, cam: 'p7row' },
      { key: 'systems', label: '水系统个数', def: 1, min: 1, max: SYS_MAX, cam: 'p7row' },
    ],
    bom: (v) => [['FQ24', Math.ceil(v.pumps / 2), '每 2 台水泵一个'], ['变频器', Math.min(v.duty, v.pumps), '常用水泵对应一个'], ['温度传感器', v.systems * 2, '进回水温度 + 变送器：每个水系统一套（进、回各 1 支）']],
  };

  // 冷冻水供、回水总管（main.js 画的整根管子，一头在保留区里，所以整根都不虚化）：镜头在机房西头时它们正好横在镜头前面，这几站先收起，别处再放出来
  let mains = null, mainsHid = false;
  const findMains = () => (window.__scene?.PIPES ?? []).filter((e) => (e.color === SUP || e.color === RET) && e.r > 0.1 && e.points.some((p) => p.x < -15) && e.points.some((p) => p.x > -9)).map((e) => e.mesh);

  // ---------- 每帧 ----------
  let T = 0, lastT = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, fx = on && fxNow(), t = fx ? LIB.fxT : 0;
    if (fx && t < lastT - 0.3) { // 点了「再放一遍」：巡看也回到开头
      try {
        const L = window.__lib;
        if (L) (L.S.tour.auto = true), L.tourGo(0);
      } catch (err) {
        console.warn('方案库 7：重放时巡看没能回到开头', err);
      }
    }
    lastT = t;
    const kV = fx ? ease(clamp01((t - TL.vfd0) / 1.0)) : 0;
    const kP = fx ? ease(clamp01((t - TL.pump0) / 1.0)) : 0;
    const kD = fx ? ease(clamp01((t - TL.dt0) / 1.6)) : 0;
    const hzV = Math.round(50 - 10 * kV), hzP = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD;
    plan.fxFlow = 1 - 0.2 * kP;
    if (on) {
      const st = LIB.stage, done = st >= 5 || LIB.installed.has('vgo'); // 调试完、在看效果：泵已经是变频的
      pumpTags.forEach((tg, i) => setTag(tg, pumpText(i, fx ? hzP : 50, st === 5), PUMP_ON(i) && hzP >= 49));
      setTag(dtTag, dtText(dT), dT < 3);
      setTag(powTag, kP > 0.5 ? '冷冻泵合计 <b>27 kW</b> ↓ 约 10%（示意）' : '冷冻泵合计 <b>30 kW</b>（示意）', false);
      vfds.forEach((g, i) => setTag(g.userData.label, done ? vfdText(i, fx ? hzV : 50, hzV < 49 ? '降频' : st === 4 ? '调试完成' : '') : vfdNew(i)));
      // 柜子「点击开门」牌：镜头在冷冻泵、总管或 ⑥ 时收起
      vc.tag.userData.pieceVis = !(onPumps() || LIB.stage === 6 || stepNow() === 4 || (LIB.stage === 2 && tourI() === 1) || (LIB.stage === 3 && tourI() === 1));
    }
    const hideMains = on && westView();
    if (hideMains || mainsHid) {
      mains ??= findMains();
      for (const m of mains) m.visible = !hideMains;
      mainsHid = hideMains;
    }
    GLOW.opacity = 0.2 + 0.3 * (0.5 + 0.5 * Math.sin(T * 5));
    // 光点：⑤ 温度读数 → FQ24（0.4～3.0），FQ24 → 变频器（3.6～4.6）；④ 第 6 步线接好后温度读数一路跑回柜子
    const wired = on && stepNow() === 5, w = (T % 2.6) / 2.2;
    senDots.forEach((ds) => ds.forEach((f, i) => f(fx && t > TL.dots[0] && t < TL.dots[1] + 0.5 ? (t - TL.dots[0]) / 2.2 - i * 0.12 : wired && w <= 1 ? w - i * 0.12 : null)));
    const tune = on && stepNow() === 3, u = ((T % 1.6) / 0.8 <= 1 ? (T % 1.6) / 0.8 : 2 - (T % 1.6) / 0.8);
    cmdDots.forEach((f) => f(fx && t > TL.cmd[0] && t < TL.cmd[1] ? (t - TL.cmd[0]) / 1.0 : tune ? u : null));
    row.tick(dt, mode);
  }

  // region：冷冻泵、总管（只留水泵这一段，在原有电动阀那里断开）、配电室 3# 柜（原有启动回路）。4# 柜（画的是已有变频器的柜子）不留，虚化
  const HDRS = [];
  for (const [zc, xs] of [[Z.CS, [[-8.0, -4.8], [-4.0, -2]]], [Z.EV, [[-8.0, -2]]]]) for (const [x0, x1] of xs) HDRS.push([[x0, 2.7, zc - 0.15], [x1, 3.2, zc + 0.15], [SUP, RET]]);
  return { plan, tick, region: ['pumps', ...HDRS, [[-20.1, 0, 1.58], [-19.3, 2.7, 2.54]]] };
}
