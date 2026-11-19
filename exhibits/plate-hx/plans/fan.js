// 方案库 · 供暖 › 锅炉 · 非节能需求「送排风联动」（原文 371 行；原文只列了 FQ23S 每 1 台风机一个，没写怎么联动）。
//   2026-11-13 用户：分工表原来放在 13 号风机控制，跟主理人说好换到我们 15 号（B1 本来就是燃气锅炉房）；逻辑先按常规写，技术看了不对再改。
// 这一条不讲省多少，讲客户要的东西（照 01 第 13 条「本地系统」的写法）：
//   ① 锅炉房的送风机、排风机靠人在配电箱上手动开：锅炉开了常忘开风机（燃烧缺风、机房闷），夜里漏气没人发现
//   → ② 已有：两台风机（客户原有，配电箱里各一套启动回路）、锅炉电控箱的运行信号（干接点）、顶上的可燃气体探测器（报警干接点）
//   → ③ FQ23S × 2（每 1 台风机一个）+ 75W开关电源装进箱子
//   → ④ 一步步装：装 FQ23S、拉锅炉运行信号线、拉燃气报警线、FQ23S 输出接风机启动回路、接电、调试
//   → ⑤ 锅炉一开，送风机、排风机跟着开；漏气报警时排风机强制全开往外排 → ⑥ 填风机台数，FQ23S 跟着变。
// 按常规写的联动（待技术确认，见 WORKLOG）：FQ23S 读锅炉运行干接点 → 开对应风机；排风机那台另读可燃气体探测器的报警干接点 → 报警时强制全开（事故排风）；
//   锅炉停了风机延时关；本地联动，不画云平台。送风机在后墙低处（补燃烧用的空气），排风机、探测器在后墙高处（天然气比空气轻，往上聚）。
// 两种装法（同其他几条）：方式一 old「原有配电箱里加装」：后墙上客户原有的风机配电箱（OB，不贴飞奕标，中排两套风机启动器，下排导轨空着）；
//   方式二 new「新加飞奕箱」：OB 东边挂一个飞奕风机联动箱（NB），FQ23S 输出拉到 OB 里的启动回路。
// FQ23S 还不在产品库里：件名用 FQ23S（底部卡片、清单照用），造型借同系列的 FQ23（同场景库）。
import { pipe, block, cyl, mat, M as MAT } from "../kit/equipment.js";
import { INSTALL_EASE } from "../lib-f.js";

export const FAN_META = (seq, mode) => ({ seq, mode, heat: "boiler", name: "锅炉 · 送排风联动", products: ["FQ23S"] });

export default function buildFan(ctx, meta) {
  const { X, THREE, LIB, world, item, anim, door, psu, wireTo, SIG, VIEW, box, ptBox, union, pulse, GREEN, ORANGE, SITE, LIBFLOW, WIRE_R } = ctx;
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const M = meta.mode, MS = [M];
  const has = (k) => LIB.installed.has(k);
  const onPlan = () => LIB.open && LIB.plan?.mode === M;
  const stage6 = () => LIB.stage === 6;
  const isOld = () => LIB.way !== "new", isNew = () => LIB.way === "new";
  const tourI = () => LIB.tourI ?? 0;
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const hide = (t, off) => t && t.userData.hidden !== off && (t.userData.hidden = off);
  const setH = (t, h) => t && t.element.innerHTML !== h && (t.element.innerHTML = h);
  const dedupe = (pts) => pts.filter((p, i) => !i || p.some((v, k) => Math.abs(v - pts[i - 1][k]) > 1e-4));
  const path = (pts) => { const c = new THREE.CurvePath(), q = dedupe(pts); for (let i = 1; i < q.length; i++) c.add(new THREE.LineCurve3(new V3(...q[i - 1]), new V3(...q[i]))); return c; };
  const TG = "tag tag-main tag-lib", CORD = "#2b2f33", RED = "#d8322b", BLK = "#1d1f22";
  const WR = WIRE_R ?? 0.007, WZ = SITE.wallZ, TRY = SITE.trayY, TRZ = SITE.trayZ;
  const tray = (lane) => TRY - 0.005 + lane * 0.012;
  const F = SITE.fan; // 场景里的位置（main.js 的 SITE.fan）：锅炉电控箱、两台风机、探测器、两个箱子

  // ---------- 客户原有：两台墙上的轴流风机（送风低处、排风高处） ----------
  const CASE = new THREE.MeshStandardMaterial({ color: "#9aa3a8", roughness: 0.45, metalness: 0.5, side: THREE.DoubleSide });
  const FRAME = mat("#c3c8cc", { rough: 0.5, metal: 0.3 }), BLADE = mat("#5d6a74", { rough: 0.5, metal: 0.3 }), HUB = mat("#2f353a", { rough: 0.5 });
  const wallFan = ([x, y], name) => {
    const g = new THREE.Group();
    g.position.set(x, y, WZ);
    g.userData.lib = MS;
    world.add(g);
    block(g, [-0.36, -0.36, 0], [0.36, 0.36, 0.04], FRAME); // 墙上的安装板
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.34, 36, 1, true), CASE); // 风筒（两头敞开，看得见叶片）
    tube.rotation.x = Math.PI / 2;
    tube.position.z = 0.21;
    g.add(tube);
    const rotor = new THREE.Group();
    rotor.position.z = 0.24;
    g.add(rotor);
    cyl(rotor, 0.06, 0.12, [0, 0, 0], HUB, { axis: "z", segments: 20 });
    for (let i = 0; i < 5; i++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.012), BLADE);
      const a = (i / 5) * Math.PI * 2;
      b.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0);
      b.rotation.set(0.35, 0, a - Math.PI / 2);
      rotor.add(b);
    }
    for (const r of [0.27, 0.17]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 6, 40), HUB); t.position.z = 0.385; g.add(t); } // 前面的防护网
    for (const a of [0, Math.PI / 2]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.01, 0.01), HUB); bar.rotation.z = a; bar.position.z = 0.385; g.add(bar); }
    item(() => true, MS, g);
    const tag = X.tag(world, "", [x, y + 0.5, WZ + 0.3], TG);
    return { g, rotor, tag, name, x, y, spin: 0 };
  };
  const SF = wallFan(F.sf, "送风机"), PF = wallFan(F.pf, "排风机");
  const FANS = [SF, PF];

  // ---------- 客户原有：可燃气体探测器（后墙高处）、锅炉电控箱的运行信号 ----------
  const DET = new THREE.Group();
  DET.position.set(F.det[0], F.det[1], WZ);
  DET.userData.lib = MS;
  world.add(DET);
  block(DET, [-0.07, -0.09, 0], [0.07, 0.09, 0.06], mat("#f1f2ef", { rough: 0.4 }));
  const DLED = new THREE.MeshBasicMaterial({ color: "#39d98a", toneMapped: false });
  const dled = new THREE.Mesh(new THREE.CircleGeometry(0.014, 16), DLED);
  dled.position.set(0, 0.045, 0.061);
  DET.add(dled);
  cyl(DET, 0.035, 0.03, [0, -0.04, 0.075], mat("#cfd3d6", { rough: 0.5 }), { axis: "z", segments: 16 }); // 进气口
  item(() => true, MS, DET);
  const tDet = X.tag(world, "", [F.det[0] - 0.15, F.det[1] - 0.32, WZ + 0.2], TG); // 放探测器下面：上面是排风机的牌子
  const tBoilSig = X.tag(world, `锅炉电控箱 · <b>运行信号</b>（干接点）`, [F.boilSig[0] + 0.1, F.boilSig[1] + 0.35, F.boilSig[2] + 0.1], `${TG} tag-note`);

  // 泄漏的燃气（⑤ 第二站）：探测器附近一团半透明黄雾，排风机强排后散掉
  const GAS = new THREE.MeshBasicMaterial({ color: "#f5c542", transparent: true, opacity: 0, depthWrite: false });
  const gasCloud = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), GAS);
  gasCloud.scale.set(0.6, 0.25, 0.4);
  gasCloud.position.set((F.det[0] + F.pf[0]) / 2, F.pf[1] - 0.15, WZ + 0.7);
  gasCloud.userData.lib = MS;
  world.add(gasCloud);

  // ---------- 两个箱子：OB 客户原有的风机配电箱（一直在），NB 新加的飞奕风机联动箱（方式二挂上才出现） ----------
  const OBD = { w: 0.6, h: 0.8, d: 0.22 }, NBD = { w: 0.5, h: 0.64, d: 0.2 };
  const OB = X.cabinet({ at: [F.ob[0], F.ob[1], WZ + OBD.d / 2], ...OBD, plate: ["风机", "配电箱"], logo: false, name: "风机配电箱（客户原有）", near: true, fly: true, rails: [0.14, 0.42, 0.68] });
  const NB = X.cabinet({ at: [F.nb[0], F.nb[1], WZ + NBD.d / 2], ...NBD, plate: ["飞奕", "风机联动箱"], name: "飞奕风机联动箱（新加）", near: true, fly: true, rails: [0.16, 0.44] });
  OB.g.userData.lib = NB.g.userData.lib = MS;
  door("fob", OB);
  door("fnb", NB);
  item(() => true, MS, OB.g, OB.tag);
  item(() => isNew() && (stage6() || has("box")), MS, NB.g, NB.tag);
  anim("box", MS, (u) => (NB.g.position.y = F.nb[1] + (1 - ease(u)) * 0.45), 1.6);
  const obTop = (dx = 0) => [F.ob[0] + dx, F.ob[1] + OBD.h + 0.02, WZ + OBD.d / 2];
  const nbTop = (dx = 0) => [F.nb[0] + dx, F.nb[1] + NBD.h + 0.02, WZ + NBD.d / 2];
  // OB 里客户原有的：上排总开关 + 两个分路，中排两套风机启动器（接触器 + 热继电器），下排导轨空着
  const I = OB.inside;
  {
    const BODY = mat("#eceeef", { rough: 0.5 }), HANDLE = mat("#2b2f33", { rough: 0.5 });
    const brk = (x, w, color) => (block(I, [x - w / 2, 0.64, 0.012], [x + w / 2, 0.73, 0.07], BODY), block(I, [x - w / 2 + 0.004, 0.675, 0.07], [x + w / 2 - 0.004, 0.695, 0.08], color));
    brk(-0.2, 0.05, mat("#c8302b", { rough: 0.5 }));
    for (let i = 0; i < 3; i++) brk(-0.13 + i * 0.026, 0.022, HANDLE);
    pipe(I, [[-0.2, OBD.h - 0.02, 0.04], [-0.2, 0.73, 0.04]], 0.006, "#2b2f33");
  }
  const STARTER_X = [-0.1, 0.12], STARTER_Y = 0.32;
  const W = mat("#e9ebec", { rough: 0.5 }), D = mat("#3a3f44", { rough: 0.5 });
  for (const x of STARTER_X) {
    block(I, [x - 0.045, STARTER_Y + 0.08, 0.012], [x + 0.045, STARTER_Y + 0.18, 0.097], W);
    block(I, [x - 0.03, STARTER_Y + 0.165, 0.097], [x + 0.03, STARTER_Y + 0.175, 0.102], D);
    block(I, [x - 0.045, STARTER_Y, 0.012], [x + 0.045, STARTER_Y + 0.075, 0.082], W);
    block(I, [x - 0.015, STARTER_Y + 0.03, 0.082], [x + 0.015, STARTER_Y + 0.05, 0.09], mat("#d8322b", { rough: 0.5 }));
  }
  const tStarter = X.tag(I, `<b>已有：</b>送风机、排风机启动回路 · 下排导轨空着`, [0.01, STARTER_Y + 0.27, 0.14], `${TG} tag-note`);
  // 风机电源线（客户原有，深色）：OB 里两个启动回路 → 送风机（墙上往下、往西）、排风机（上桥架往西、落到风机顶上）
  const sfCable = pipe(world, [[F.ob[0] - 0.12, F.ob[1], WZ + 0.06], [F.ob[0] - 0.12, F.sf[1], WZ + 0.06], [SF.x + 0.38, F.sf[1], WZ + 0.06]], 0.012, CORD);
  const pfCable = pipe(world, [obTop(0.1), [F.ob[0] + 0.1, tray(4), WZ + OBD.d / 2], [F.ob[0] + 0.1, tray(4), TRZ], [PF.x, tray(4), TRZ], [PF.x, tray(4), WZ + 0.1], [PF.x, PF.y + 0.36, WZ + 0.1]], 0.012, CORD);
  sfCable.userData.lib = pfCable.userData.lib = MS;
  item(() => true, MS, sfCable, pfCable);

  // ---------- 我们的产品：FQ23S × 2（每 1 台风机一个）+ 75W开关电源；方式一在 OB 下排，方式二在 NB 里 ----------
  const FQ_S = 1.0;
  const mkFit = (way) => {
    const cab = way === "old" ? OB : NB, P = cab.inside, mine = way === "old" ? isOld : isNew;
    const slots = way === "old" ? [-0.06, 0.13] : [-0.04, 0.13], ry = way === "old" ? 0.07 : 0.09, px = way === "old" ? -0.21 : -0.18;
    const out = { items: [], tags: [], cab };
    ["送风机", "排风机"].forEach((who, j) => {
      const g = X.piece("FQ23S", P);
      g.position.set(slots[j], ry, 0.012);
      g.add(X.product("FQ23", FQ_S));
      Object.assign(g.userData, { lib: MS, libOnly: true, cabinet: cab, lift: 0.22, ease: INSTALL_EASE("fq"), when: () => onPlan() && mine() && (stage6() || has("fq")) });
      out.items.push(g);
      out.tags.push((g.userData.label = X.tag(g, `FQ23S · ${who}`, [0, j ? 0.24 : 0.15, 0.08]))); // 两块一高一低，并排会叠
    });
    const u = psu(P, [px, ry + 0.07, 0], { schemes: MS, label: false });
    const pw = new THREE.Group();
    P.add(pw);
    slots.forEach((sx) => {
      pipe(pw, [[px - 0.008, ry + 0.006, 0.03], [px - 0.008, ry - 0.03, 0.03], [sx - 0.03, ry - 0.03, 0.03], [sx - 0.03, ry + 0.01, 0.03]], 0.0018, RED);
      pipe(pw, [[px + 0.008, ry + 0.006, 0.034], [px + 0.008, ry - 0.04, 0.034], [sx - 0.02, ry - 0.04, 0.034], [sx - 0.02, ry + 0.01, 0.034]], 0.0018, BLK);
    });
    out.psu = { g: u.g, pw };
    out.psuTag = X.tag(P, "75W开关电源 · 220V 转 24V", [px + 0.02, ry - 0.07, 0.12], "tag tag-dim tag-lib"); // 电源下面（左边是柜门）
    out.mine = mine;
    return out;
  };
  const FITS = { old: mkFit("old"), new: mkFit("new") };

  // ---------- 线 ----------
  const wire = (pts, key, cond, color = GREEN, parent = world) => { const m = pipe(parent, dedupe(pts), WR, color); m.userData.lib = MS; item(() => (stage6() || has(key)) && cond(), MS, m); return dedupe(pts); };
  const toBox = (from, lane, top, { up = null } = {}) => { const y = tray(lane); return [from, ...(up ? [up] : []), [(up ?? from)[0], y, (up ?? from)[2]], [(up ?? from)[0], y, TRZ], [top[0], y, TRZ], [top[0], y, top[2]], top]; };
  // 锅炉运行信号（绿）：锅炉电控箱 → 往上 → 桥架 → 箱顶；燃气报警（绿）：探测器 → 桥架 → 箱顶
  const sigPts = {}, gasPts = {};
  for (const [way, top, cond] of [["old", obTop, isOld], ["new", nbTop, isNew]]) {
    sigPts[way] = wire(toBox(F.boilSig, 0, top(-0.08)), "sig", cond);
    gasPts[way] = wire(toBox([F.det[0], F.det[1] + 0.09, WZ + 0.03], 1, top(0.0)), "gas", cond);
  }
  // FQ23S 输出 → 风机启动回路。方式一：OB 里两段短线（绿）；方式二：NB 顶 → 桥架 → OB 顶（绿）
  const outOld = [0, 1].map((j) => wire([[FITS.old.items[j].position.x, 0.17, 0.05], [FITS.old.items[j].position.x, 0.26, 0.05], [STARTER_X[j], 0.26, 0.05], [STARTER_X[j], STARTER_Y, 0.05]], "out", isOld, GREEN, I));
  const outNewPts = wire(toBox(nbTop(0.12), 2, obTop(0.2)), "out", isNew);
  // 220V：方式一 OB 里断路器下口 → 开关电源；方式二 OB → NB 一小段套管
  // 220V（方式一）：断路器下口 → 开关电源顶上的进线端子（按电源落位后的外框接，11-16 用户：原来手写的位置差一截没接上）
  const pwOld = wireTo(I, [FITS.old.psu.g], ([b]) => { const cx = (b.min.x + b.max.x) / 2; return [[-0.1, 0.64, 0.04], [-0.1, 0.6, 0.04], [cx, 0.6, 0.04], [cx, b.max.y - 0.004, 0.04]]; }, 0.004, "#2b2f33");
  pwOld.userData.lib = MS;
  item(() => (stage6() || has("pw")) && isOld(), MS, pwOld);
  const pwNew = pipe(world, [[F.ob[0] + OBD.w / 2 - 0.02, F.ob[1] + 0.55, WZ + 0.08], [F.nb[0] - NBD.w / 2 + 0.02, F.ob[1] + 0.55, WZ + 0.08]], 0.012, "#4a4f55");
  pwNew.userData.lib = MS;
  item(() => (stage6() || has("pw")) && isNew(), MS, pwNew);

  // 光点 + 长线发光（同 plans/pumps.js 的 vfx / glow）
  const DOT = "#16a34a", CMD = "#f97316", ALM = "#e0372b";
  const dots = (pts, color, r = 0.06, n = 4, parent = SIG) => Array.from({ length: n }, () => pulse(parent, path(pts), { color, r }));
  const D_SIG = { old: dots(sigPts.old, DOT), new: dots(sigPts.new, DOT) };
  const D_GAS = { old: dots(gasPts.old, ALM), new: dots(gasPts.new, ALM) };
  const D_OUT = { new: dots(outNewPts, CMD, 0.05) };
  const GLOWM = { sig: new THREE.MeshBasicMaterial({ color: "#19c95b", transparent: true, opacity: 0.9, toneMapped: false }), cmd: new THREE.MeshBasicMaterial({ color: "#ff7a00", transparent: true, opacity: 0.9, toneMapped: false }), alm: new THREE.MeshBasicMaterial({ color: "#ff3b30", transparent: true, opacity: 0.9, toneMapped: false }) };
  const glowLine = (pts, parent = world, r = 0.016) => { const m = pipe(parent, pts, r, GREEN); m.material = GLOWM.sig; m.userData.lib = MS; m.visible = false; return m; };
  const G_SIG = { old: glowLine(sigPts.old), new: glowLine(sigPts.new) }, G_GAS = { old: glowLine(gasPts.old), new: glowLine(gasPts.new) };
  const G_OUT = { old: outOld.map((p) => glowLine(p, I, 0.006)), new: [glowLine(outNewPts)] };
  // 风：送风机往屋里吹（从风机口往前），排风机往外抽（从屋里往风机口）；小蓝点一串串流动
  const AIR = "#62b4f0";
  const airLines = (fan, inward) => [-0.12, 0, 0.12].map((dx) => {
    const a = [fan.x + dx, fan.y + (inward ? 0.1 : -0.05) - Math.abs(dx) * 0.3, WZ + 1.9], b = [fan.x + dx * 0.6, fan.y, WZ + 0.42];
    return Array.from({ length: 5 }, () => pulse(SIG, path(inward ? [a, b] : [b, a]), { color: AIR, r: 0.025 }));
  });
  const AIR_SF = airLines(SF, false), AIR_PF = airLines(PF, true);

  // ---------- 牌子 ----------
  const T = (html, at, cls = TG) => X.tag(world, html, at, cls);
  const tBefore = T(`风机靠人在配电箱上<b>手动开</b><br>锅炉开了常忘开 · 夜里漏气没人知道`, [F.ob[0], F.ob[1] + OBD.h + 0.4, WZ + 0.3], `${TG} tag-warn`);
  const tBoil = T("", SITE.heatTagAt, TG);
  const say = { old: X.tag(I, "", [0.36, 0.12, 0.16], `${TG} tag-cmd`), new: X.tag(NB.inside, "", [0.34, 0.12, 0.14], `${TG} tag-cmd`) };
  const tRule = T(`<b>FQ23S × 2</b> · 每 1 台风机一个　<b>75W开关电源 × 1</b> · 一个箱子一个`, [F.ob[0] + 0.4, F.ob[1] + OBD.h + 0.3, WZ + 0.2], `${TG} tag-rule`);
  const tSix = T("", [F.ob[0] + 0.4, F.ob[1] + OBD.h + 0.55, WZ + 0.2], `${TG} tag-rule`);
  const tSpotN = T(`<b>预留</b> · 新加的飞奕箱挂这里<br>旁边原有配电箱有 220V`, [F.nb[0], F.nb[1] + NBD.h + 0.3, WZ + 0.15], `${TG} tag-note`);
  const tNote = T("", [F.ob[0] - 1.6, 2.6, WZ + 1.2], `${TG} tag-note`);
  // ② 方式二预留位（绿色虚线框）
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.85, depthWrite: false });
  const spotG = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const u = (i + 0.5) / 10, [nx, ny] = F.nb;
    for (const [x, y, w, h] of [[nx - NBD.w / 2 + u * NBD.w, ny + NBD.h, 0.03, 0.014], [nx - NBD.w / 2 + u * NBD.w, ny, 0.03, 0.014], [nx - NBD.w / 2, ny + u * NBD.h, 0.014, 0.05], [nx + NBD.w / 2, ny + u * NBD.h, 0.014, 0.05]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), SPOT);
      m.position.set(x, y, WZ + 0.015);
      spotG.add(m);
    }
  }
  spotG.userData.lib = MS;
  world.add(spotG);
  item(() => has("nSpot") && !has("box"), MS, spotG);

  // ---------- 镜头 ----------
  const bxOB = (up = 0) => box3([F.ob[0] - OBD.w / 2 - 0.05, F.ob[1] - 0.05, WZ], [F.ob[0] + OBD.w / 2 + 0.05, F.ob[1] + OBD.h + up, WZ + OBD.d + 0.05]);
  const bxNB = (up = 0) => box3([F.nb[0] - NBD.w / 2 - 0.05, F.nb[1] - 0.05, WZ], [F.nb[0] + NBD.w / 2 + 0.05, F.nb[1] + NBD.h + up, WZ + NBD.d + 0.05]);
  const fansBox = () => box3([PF.x - 0.6, SF.y - 0.5, WZ], [SF.x + 0.5, PF.y + 0.5, WZ + 0.6]);
  // 全景（2026-11-17 用户：镜头少动、别来回跑——平时停在一个固定的全景，管路、走线、阀门、传感器都在全景里看；只有箱子 / 柜子里面才聚焦，看完拉回全景）：锅炉、送排风机、探测器、原有配电箱和新箱子位置都框进来，各块各步用同一个
  VIEW.fRoom = () => ({ box: union(box3(...SITE.heatBox.boiler), fansBox(), bxOB(0.2), bxNB(0.2), ptBox([F.det[0], F.det[1], WZ + 0.1], 0.3)), dir: [0.2, 0.28, 1] });
  VIEW.fFans = () => ({ box: union(fansBox(), ptBox([F.det[0], F.det[1], WZ + 0.1], 0.3)), dir: [0.12, 0.12, 1] });
  VIEW.fPF = () => ({ box: union(box3([PF.x - 0.5, PF.y - 0.9, WZ], [PF.x + 0.5, PF.y + 0.5, WZ + 1.4]), ptBox([F.det[0], F.det[1], WZ + 0.1], 0.25)), dir: [0.25, -0.05, 1] });
  VIEW.fSig = () => ({ box: box3([F.boilSig[0] - 0.8, F.boilSig[1] - 0.6, F.boilSig[2] - 0.6], [F.boilSig[0] + 0.8, F.boilSig[1] + 0.7, F.boilSig[2] + 0.5]), dir: [0.35, 0.2, 1] });
  VIEW.fOB = () => ({ box: bxOB(0.1), dir: [0.1, 0.08, 1] });
  VIEW.fNB = () => ({ box: bxNB(0.1), dir: [0.08, 0.08, 1] });
  VIEW.fBoth = () => ({ box: union(bxOB(0.3), bxNB(0.3)), dir: [0.1, 0.1, 1] });
  VIEW.fWire = () => ({ box: union(box3([F.det[0] - 0.3, F.boilSig[1] - 0.3, WZ], [F.nb[0] + 0.4, TRY + 0.15, F.boilSig[2] + 0.2]), bxOB(0.1)), dir: [0.15, 0.25, 1] });

  // ---------- 文字、步骤 ----------
  // 安装步骤（2026-11-17）：箱子里的几步排在一起（装 FQ23S、接输出，聚焦箱子），然后全景里拉信号线，接完线再接电（2026-11-19 技术：先接线再上电）、调试
  const steps = (way) => {
    const old = way === "old", d = old ? ["fob"] : ["fnb"], dd = old ? ["fob"] : ["fnb", "fob"];
    return [
      ...(old ? [] : [{ text: "原有风机配电箱旁边的预留位挂一个新的飞奕风机联动箱（门上贴飞奕标），先挂空箱子", show: ["box"], cam: "fRoom", doors: [] }]),
      { text: old ? "打开客户原有的风机配电箱，下排空着的导轨上卡 2 台 FQ23S（每 1 台风机一个）和一个 75W开关电源，不另加箱子" : "打开新箱子，往里装 2 台 FQ23S（每 1 台风机一个）和一个 75W开关电源", show: ["fq"], cam: old ? "fOB" : "fNB", doors: d },
      { text: old ? "接线：两台 FQ23S 的输出各接一路风机启动回路（柜里短线），原来的手动按钮照样能用" : "接线：新箱子里两台 FQ23S 的输出沿桥架拉到原有配电箱，各接一路风机启动回路，原来的手动按钮照样能用", show: ["out"], cam: old ? "fOB" : "fRoom", doors: dd },
      { text: `锅炉电控箱的运行信号（干接点）拉一根线，沿桥架接到${old ? "配电箱" : "新箱子"}里两台 FQ23S：锅炉一开，两台都知道`, show: ["sig"], cam: "fRoom", doors: d },
      { text: `顶上可燃气体探测器的报警干接点拉一根线，接到管排风机的那台 FQ23S`, show: ["gas"], cam: "fRoom", doors: d },
      { text: old ? "接电：开关电源接配电箱里原有的 220V（断路器下口），转 24V 给 FQ23S" : "接电：从旁边原有配电箱引一路 220V 到新箱子，接开关电源、转 24V", show: ["pw"], cam: old ? "fOB" : "fRoom", doors: d },
      { text: "通电调试：开锅炉，送风机、排风机跟着开；按探测器的测试键模拟漏气，排风机强制全开", show: ["go"], cam: "fRoom", doors: [] },
    ];
  };
  const FXT = (w) => `锅炉一开 → ${w}里的 FQ23S 收到运行信号 → 送风机、排风机跟着开；漏气时探测器报警 → 排风机强制全开往外排；锅炉停了风机延时关。`;
  // ⑤ 时间线（秒，每行字从镜头到位起至少停 2 秒）：
  //   ① 锅炉一开 → 风机跟着开 0～7.4：1.0 锅炉启动；1.4～3.2 运行信号光点进箱子；3.2 FQ23S 说话；4.0 两台风机转起来、出风；7.4 换站
  //   ② 漏气 → 排风机强排 7.4 起（镜头 8.5 到位）：8.8 黄雾冒出来、9.4 探测器报警；9.8～11.4 报警光点进箱子；11.6 FQ23S 说话，排风机加速；12.2～14.6 黄雾散掉；14.8 出结论
  const TL = { s: [7.4], boil: 1.0, sig: [1.4, 3.2], say: 3.2, out: [3.2, 4.0], run: 4.0, gas: 8.8, alarm: 9.4, gsig: [9.8, 11.4], gsay: 11.6, boost: 11.6, clear: [12.2, 14.6], note: 14.8, dur: 16.2 };
  const way = (key, name, o) => ({
    key, name,
    stages: {
      2: { say: o ? "锅炉房后墙上有客户原有的风机配电箱：送风机、排风机各一套启动回路，下排导轨空着、有 220V；锅炉电控箱有运行信号（干接点），顶上的可燃气体探测器有报警干接点。" : "客户原有的风机配电箱旁边，后墙上有位置挂一个新箱子，220V 从原有配电箱引；锅炉电控箱有运行信号（干接点），可燃气体探测器有报警干接点。",
        keys: ["pre", o ? "oSpot" : "nSpot"], tour: [{ label: "锅炉电控箱 · 运行信号", cam: "fSig", hold: 3.2 }, { label: "送排风机 · 可燃气体探测器", cam: "fFans", hold: 3.2 }, { label: o ? "原有配电箱 · 空位" : "后墙 · 预留位", cam: o ? "fOB" : "fBoth" }], doors: [] },
      3: { say: `FQ23S × 2（每 1 台风机一个）+ 75W开关电源${o ? "直接装进客户原有的风机配电箱，不另加箱子" : "装进新加的飞奕风机联动箱"}；线接锅炉运行信号、燃气报警和两路风机启动回路。`,
        keys: ["fq", "box", "sig", "gas", "out", "pw", "rule"], doors: [o ? "fob" : "fnb"], tour: [{ label: o ? "原有配电箱里" : "新加的飞奕箱", cam: o ? "fOB" : "fNB", hold: 3.2 }, { label: "信号线 · 风机", cam: "fWire" }] },
      4: { say: `跟着「下一步」一步步装：${o ? "先在原有配电箱里装" : "先挂新箱子、往箱里装"}，再接风机回路、拉信号线；线都接完了再接电，最后通电调试。` },
      5: { say: FXT(o ? "原有配电箱" : "新箱子"), doors: [o ? "fob" : "fnb"], tour: [{ label: "锅炉一开 → 风机跟着开", say: "锅炉一开，运行信号进 FQ23S → 送风机、排风机跟着开；锅炉停了延时再关", cam: "fRoom", hold: TL.s[0] }, { label: "漏气 → 排风机强排", say: "可燃气体探测器一报警，FQ23S 让排风机强制全开往外排", cam: "fPF" }] },
      6: { say: "点 − / + 改风机台数：FQ23S（每 1 台风机一个）跟着变，清单跟着变；画面里画送、排风各 1 台。", doors: [o ? "fob" : "fnb"] },
    },
    steps: steps(key),
    fx: { text: FXT(o ? "原有配电箱" : "新箱子"), dur: TL.dur },
  });
  const plan = {
    v2: true, mode: M, heat: "boiler", item: "风机",
    home: "fRoom", pano: ["fRoom"], // 镜头规则见 plan-library.js 的 fly
    cloudAt: SITE.cloudAt,
    roles: { FQ23S: "读锅炉运行信号、燃气报警，输出风机启停；每 1 台风机一个（造型借同系列 FQ23）" },
    stages: {
      1: { say: "锅炉房的送风机、排风机靠人在配电箱上手动开：锅炉开了常忘开风机，燃烧缺风、机房闷；夜里漏气没人发现，排风机也没开。", keys: ["before"], doors: [], cam: "fRoom", quiet: true, tour: [{ label: "锅炉房", cam: "fRoom", hold: 3.4 }, { label: "送排风机 · 都停着", cam: "fFans" }] },
      2: { keys: ["pre"], doors: [], cam: "fFans", quiet: true },
      3: { keys: [], doors: [], cam: "fOB", quiet: true },
      4: { say: "跟着「下一步」一步步装。", quiet: true },
      5: { keys: [], doors: [], cam: "fRoom", fx: true, quiet: true },
      6: { keys: [], doors: [], cam: "fBoth", quiet: true },
    },
    ways: [way("old", "原有配电箱里加装", true), way("new", "新加飞奕箱", false)],
    fx: { text: "", dur: TL.dur },
    calc: [{ key: "fans", label: "风机台数（送风 + 排风）", def: 2, min: 1, max: 20, cam: "fFans" }],
    bom: (v, w) => [["FQ23S", v.fans, `每 1 台风机一个（${w === "new" ? "装进新加的飞奕风机联动箱" : "装进客户原有的风机配电箱"}）`], ["75W开关电源", 1, "装我们产品的箱子一个箱子配一个（220V 转 24V）"]],
  };

  // ---------- 每帧 ----------
  let TT = 0, lastT = 0;
  function tick(dt, mode) {
    const on = onPlan() && mode === M, st = LIB.stage, fx = on && LIB.fx, t = fx ? LIB.fxT : 0, s4 = st === 4, iS = tourI();
    TT += dt;
    // 时间倒回（再放一遍 / 往回翻一站）由播放条自己切站，这里不用管（2026-11-17 起节能效益一站一站点着看）
    lastT = t;
    const span = (a) => (fx && t > a[0] && t < a[1] ? (t - a[0]) / (a[1] - a[0]) : null);
    const ramp = (a) => (fx ? ease((t - a[0]) / (a[1] - a[0])) : 0);
    // 锅炉：⑤ 一开始关着，1 秒后启动；别的块照常烧着
    if (on) LIBFLOW.boilerOff = fx && t < TL.boil;
    // 风机：① ② ③ 停着（靠手动、这时没开）；④ 调试那一步、⑤ 锅炉开了以后、⑥ 转
    const running = on && (stage6() || (s4 && has("go")) || (fx && t > TL.run));
    const boost = on && fx && t > TL.boost;
    for (const f of FANS) {
      const want = running ? (f === PF && boost ? 22 : 10) : 0;
      f.spin += (want - f.spin) * (1 - Math.exp(-dt / 0.6));
      f.rotor.rotation.z += f.spin * dt * (f === SF ? 1 : -1);
      hide(f.tag, !on || st === 3);
      if (on) setH(f.tag, `${f.name}（客户原有） · ${f.spin > 1 ? (f === PF && boost ? `<b style="color:#c0261b">强制全开</b> · 事故排风` : "<b>运行</b>") : st === 1 ? "停 · 靠人手动开" : "停"}`);
      if (on) f.tag.element.classList.toggle("tag-alarm", !!(f === PF && boost));
    }
    // 风：转起来才有
    const flowU = (k, n) => ((TT * (0.55 + 0.25 * (n ?? 0)) + k) % 1);
    for (const [fan, lines] of [[SF, AIR_SF], [PF, AIR_PF]]) lines.forEach((ds, li) => ds.forEach((f, i) => f(fan.spin > 2 ? flowU(i / ds.length + li * 0.13, fan === PF && boost ? 1 : 0) : null)));
    // 燃气、探测器
    const gasK = fx ? (t > TL.gas ? Math.min(1, (t - TL.gas) / 0.8) : 0) * (1 - ramp(TL.clear)) : 0;
    GAS.opacity = 0.32 * gasK;
    gasCloud.visible = on && gasK > 0.01;
    gasCloud.scale.set(0.45 + 0.3 * gasK, 0.2 + 0.1 * gasK, 0.35 + 0.2 * gasK);
    const alarm = on && fx && t > TL.alarm && t < TL.clear[1];
    DLED.color.set(alarm ? (Math.sin(TT * 12) > 0 ? "#ff3b30" : "#5a1410") : "#39d98a");
    hide(tDet, !(on && (st === 1 || st === 2 || fx || (s4 && LIB.anim.has("gas")))));
    if (on) setH(tDet, alarm ? `可燃气体探测器 · <b style="color:#c0261b">超限报警</b>` : fx && t > TL.clear[1] ? `可燃气体探测器 · 浓度回落 · 正常` : `可燃气体探测器（客户原有） · 正常`);
    if (on) tDet.element.classList.toggle("tag-alarm", alarm);
    hide(tBoilSig, !(on && ((st === 2 && iS === 0) || (s4 && LIB.anim.has("sig")))));
    hide(tBoil, !(on && (st === 1 || (fx && iS === 0))));
    if (on) setH(tBoil, fx && t < TL.boil ? `燃气锅炉 · 停` : `燃气锅炉 · <b>运行</b>`);
    hide(tBefore, !(on && st === 1));
    hide(tStarter, !(on && st === 2 && isOld() && iS === 2 && OB.t > 0.85));
    hide(tSpotN, !(on && st === 2 && isNew() && iS === 2));
    hide(tRule, !(on && st === 3 && iS === 0));
    hide(tSix, !(on && stage6()));
    if (on && stage6()) setH(tSix, (plan.bom(LIB.qty ?? { fans: 2 }, LIB.way) || []).map(([n, q]) => `<b>${n}</b> × ${q}`).join(" · ") + "　（画面里画送、排风各 1 台）");
    hide(tNote, !(on && fx && t > TL.note));
    if (on && fx) setH(tNote, `锅炉开风机就开、漏气自动强排 → <b>不用人盯</b>`);
    // 箱子里的电源、牌子
    for (const [wk, f] of Object.entries(FITS)) {
      const inst = on && f.mine() && (stage6() || has("fq"));
      f.psu.g.visible = inst;
      f.psu.pw.visible = inst && (stage6() || has("pw"));
      const opened = (wk === "old" ? OB : NB).t > 0.85;
      for (const tg of f.tags) hide(tg, !(inst && opened));
      hide(f.psuTag, !(inst && opened && st !== 3));
    }
    // FQ23S 说的话（⑤）
    const sayNow = !fx ? null : iS === 0 && t > TL.say ? `FQ23S 收到：锅炉<b>运行</b><br>→ 开送风机、排风机` : iS === 1 && t > TL.gsay ? `FQ23S 收到：<b>燃气报警</b><br>→ 排风机强制全开` : null;
    for (const [wk, tg] of Object.entries(say)) {
      const mine = on && sayNow && (wk === "new" ? isNew() : isOld()) && (wk === "new" ? NB : OB).t > 0.85;
      hide(tg, !mine);
      if (mine) setH(tg, sayNow);
    }
    // 光点、发光线
    const wk = isNew() ? "new" : "old", loop = (TT % 2.6) / 2.0;
    const lp = (key) => (on && !fx && s4 && LIB.anim.has(key) && loop <= 1 ? loop : null);
    const uSig = on && fx ? span(TL.sig) : lp("sig"), uGas = on && fx ? span(TL.gsig) : lp("gas"), uOut = on && fx ? span(TL.out) ?? span([TL.gsay, TL.gsay + 0.8]) : lp("out");
    for (const k of ["old", "new"]) {
      D_SIG[k].forEach((f, i) => f(uSig !== null && k === wk ? uSig - i * 0.035 : null));
      D_GAS[k].forEach((f, i) => f(uGas !== null && k === wk ? uGas - i * 0.035 : null));
    }
    D_OUT.new.forEach((f, i) => f(uOut !== null && wk === "new" ? uOut - i * 0.05 : null));
    const lit = (m, c) => { m.visible = !!c; if (c) m.material = GLOWM[c]; };
    for (const k of ["old", "new"]) {
      const me = on && k === wk;
      lit(G_SIG[k], me && ((fx && iS === 0 && t > TL.sig[0]) || (s4 && LIB.anim.has("sig"))) ? "sig" : null);
      lit(G_GAS[k], me && ((fx && iS === 1 && t > TL.gsig[0]) || (s4 && LIB.anim.has("gas"))) ? (fx ? "alm" : "sig") : null);
      G_OUT[k].forEach((m) => lit(m, me && ((fx && ((iS === 0 && t > TL.out[0]) || (iS === 1 && t > TL.gsay))) || (s4 && LIB.anim.has("out"))) ? (fx ? "cmd" : "sig") : null));
    }
    for (const m of Object.values(GLOWM)) m.opacity = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(TT * 6));
    OB.tag.userData.pieceVis = !(on && st >= 2);
    NB.tag.userData.pieceVis = !on;
  }
  const region = [box(-8, 0, -3.05, F.nb[0] + 0.8, 3.95, 0.6)];
  return { plans: { [meta.seq]: plan }, regions: { [meta.seq]: region }, tick };
}
