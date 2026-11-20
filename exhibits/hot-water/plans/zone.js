// 方案库 · 卫生热水 › 热回收 · 中投资「集水器分区增加电动阀控制」（原文 488 行，5%*50%：电动阀 每个分区支管一套；FQ71 每个阀门一个；温度+变送器 每个分区支管一套）。
// 2026-11-12 照 01 的 plans/a8.js（同一条方案）和 16 号的 plans/zone.js 写：用户「各方面都跟 01 看齐，只有内容换成我们自己的」。
// 酒店原来没有分水器 / 集水器（客房热水是一根供水立管上去）：本条照 01 的做法，在 B1 后墙中段画一对（分水器在后、集水器在前），只在本条出现，算客户原有设备；
//   分 3 个分区支管：1F 大堂洗手间、2F 客房、3F 客房（支管往上穿过 B1 顶板）。分水器接客房供水、集水器接客房回水（东头两根短管往上接总管，示意）。
// 每个分区的回水支管上：电动阀（产品库「电动阀」，开 / 关两档：FQ71A 是开关型阀门用）、阀上方一支插入式温度传感器（测这一路的回水温度）。
//   B1 后墙中段下面有一根锅炉 → 容积式换热器的热水管（1.8 m），分集水器放在它上面（2.3 m），从前面看不挡。
// 两种装法（照 01 第 8 条）：方式一 FQ71A × 3 + 开关电源装进分集水器西边后墙上客户原有的配电箱（不贴飞奕标）；方式二 原有配电箱西边新挂一个飞奕阀门控制箱。
// 待核（同 01）：温度信号线画成接 FQ71A；FQ71A 经 4G 上云。「这一项占 50%」原文没说是哪一项，按锅炉写，待核。
// 数字（回水 53 / 47 / 46 ℃）都是教学示意。
import { pipe, block, cyl, ball, mat, tee } from "../kit/equipment.js";
import { INSTALL_EASE } from "../lib-f.js";

export const ZONE_META = (seq, mode) => ({ seq, mode, heat: "boiler", name: "热回收 · 集水器分区增加电动阀控制", products: ["电动阀", "FQ71A", "温度传感器"] });

export default function buildZone(ctx, meta) {
  const { X, THREE, LIB, world, item, anim, psu, SIG, CLOUDV, VIEW, box, ptBox, union, sprite, drawCloud, link, waves, pulse, BLUE, ORANGE, GREEN, SITE, LIBFLOW } = ctx;
  const M = meta.mode, MS = [M];
  const WR = ctx.WIRE_R ?? 0.007;
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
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
  const TG = "tag tag-main tag-lib", CORD = "#1e2124", RED = "#d8322b", BLK = "#1d1f22", DOT = "#b8ffcf";
  const S = SITE, WZ = S.wallZ, Z = S.zone;

  // ---------- 尺寸（米）：分水器在后（ZS）、集水器在前（ZR），中心标高 YM；支管往上到 B1 顶板 YTOP ----------
  const ZS = WZ + 0.45, ZR = WZ + 0.85, YM = Z.y, RM = 0.11, RC = 0.06, YTOP = Z.top, X0 = Z.x0, X1 = Z.x1;
  const YMS = YM + 0.32; // 分水器比集水器高一截（11-13 用户：两根一样高、前后挨着，从前面看只剩一根断头管子）
  const YV = YM + 0.5, YT = YM + 0.95; // 回水支管上：电动阀、温度传感器（回水从上往下流，温度传感器在阀上游）
  const NAMES = ["1F 大堂洗手间", "2F 客房", "3F 客房"], N = 3, SHUT = 0, SLOT_MAX = 6;
  const nAll = () => (stage6() ? Math.max(1, Math.round(LIB.qty?.zones ?? N)) : N);
  const nOf = () => Math.min(SLOT_MAX, nAll());
  const xsOf = (n) => { const sp = Math.min(0.55, (X1 - X0 - 0.5) / Math.max(1, n - 1)); return Array.from({ length: n }, (_, k) => (X0 + X1) / 2 + (k - (n - 1) / 2) * sp); };
  const XS3 = xsOf(N);
  const BOX = { w: 0.5, h: 0.8, d: 0.2, y: Z.boxY, z: WZ + 0.1 }, PX = Z.oldX, FX = Z.newX;
  const RAILS = [0.16, 0.3, 0.44, 0.62], ROWS = [0.44, 0.3, 0.16], COLX = [-0.12, 0.1];
  const fqAt = (j) => ({ x: COLX[j < 3 ? 0 : 1], y: ROWS[j % 3] - 0.035 });
  const PSX = 0.08, PSY = 0.635, XRC = 0.223, XRS = 0.205, ZW = 0.034;
  const WZW = BOX.z - BOX.d / 2 + 0.03 + ZW;

  // ---------- 客户原有：分水器、集水器、东头接总管的两根短管（本条才出现） ----------
  const MG = new THREE.Group();
  MG.userData.lib = MS;
  world.add(MG);
  const STEEL = mat("#8f979c", { rough: 0.45, metal: 0.5 });
  pipe(MG, [[X0, YMS, ZS], [X1, YMS, ZS]], RM, S.SUP, { circuit: "z14m" });
  pipe(MG, [[X0, YM, ZR], [X1, YM, ZR]], RM, S.RET, { circuit: "z14m" });
  const DARK = mat("#3a3f44", { rough: 0.5 }), FACE = mat("#f4f4f1", { rough: 0.4 });
  for (const [y, z] of [[YMS, ZS], [YM, ZR]]) {
    // 两头：法兰 + 封头；西头封头底下一个排污阀
    for (const x of [X0, X1]) cyl(MG, RM * 1.35, 0.035, [x, y, z], STEEL, { axis: "x", segments: 24 });
    ball(MG, RM * 1.02, [X0 - 0.02, y, z], STEEL);
    pipe(MG, [[X0 - 0.06, y - RM * 0.6, z], [X0 - 0.06, y - RM - 0.1, z]], 0.015, "#8f979c");
    block(MG, [X0 - 0.09, y - RM - 0.16, z - 0.03], [X0 - 0.03, y - RM - 0.1, z + 0.03], DARK);
    // 顶上：压力表 + 温度计（看得出是分 / 集水器，不是一根普通管子）
    for (const [dx, k] of [[0.22, "p"], [0.42, "t"]]) {
      const gx = X0 + dx;
      pipe(MG, [[gx, y + RM - 0.01, z], [gx, y + RM + 0.1, z]], 0.012, "#8f979c");
      cyl(MG, 0.055, 0.03, [gx, y + RM + 0.16, z + 0.015], k === "p" ? STEEL : DARK, { axis: "z", segments: 24 });
      cyl(MG, 0.045, 0.004, [gx, y + RM + 0.16, z + 0.032], FACE, { axis: "z", segments: 24 });
    }
    // 墙上的托架：从后墙伸出来托住（分水器高、集水器低，各自一对）
    for (const x of [X0 + 0.25, X1 - 0.25]) block(MG, [x - 0.03, y - RM - 0.02, WZ], [x + 0.03, y - RM, z + 0.05], STEEL);
  }
  pipe(MG, [[X1, YMS, ZS], [X1 + 0.3, YMS, ZS], [X1 + 0.3, YTOP, ZS]], 0.08, S.SUP, { circuit: "z14m" });
  pipe(MG, [[X1, YM, ZR], [X1 + 0.55, YM, ZR], [X1 + 0.55, YTOP, ZR]], 0.08, S.RET, { circuit: "z14m" });
  X.flowing("z14m", () => true);
  item(() => true, MS, MG);
  const T = (html, at, cls = TG) => X.tag(world, html, at, cls);
  item(() => true, MS, T("接客房供水 / 回水总管", [X1 + 0.45, YM + 0.6, ZR + 0.1], "tag tag-dim"));
  item(() => LIB.stage <= 2 || LIB.stage === 6, MS, T("<b>分水器</b> · 供水分到 3 个分区", [X0 - 0.35, YMS + 0.05, ZS], "tag tag-near tag-lib"), T("<b>集水器</b> · 各分区回水汇到这里", [X0 - 0.35, YM - 0.2, ZR], "tag tag-near tag-lib")); // 近景（推荐产品、安装）里会压住配套原则牌，只在 ①②⑤ 出

  // ---------- 两个箱子：PBX 客户原有的配电箱（一直在）；FBX 新加的飞奕阀门控制箱（方式二挂上才出现） ----------
  const mkBox = (x, opts) => { const c = X.cabinet({ at: [x, BOX.y, BOX.z], w: BOX.w, h: BOX.h, d: BOX.d, near: true, fly: true, rails: RAILS, ...opts }); c.g.userData.lib = MS; return c; };
  const PBX = mkBox(PX, { plate: ["锅炉房", "配电箱"], logo: false, name: "配电箱（客户原有）" });
  const FBX = mkBox(FX, { plate: ["飞奕", "阀门控制箱"], name: "飞奕阀门控制箱（新加）" });
  item(() => true, MS, PBX.g, PBX.tag);
  item("fbox", MS, FBX.g, FBX.tag);
  anim("fbox", MS, (u) => (FBX.g.position.y = BOX.y + (1 - ease(u)) * 0.45), 1.6);
  {
    const I = PBX.inside, BODY = mat("#eceeef", { rough: 0.5 }), HANDLE = mat("#2b2f33", { rough: 0.5 });
    const brk = (x, w, color) => (block(I, [x - w / 2, PSY - 0.04, 0.012], [x + w / 2, PSY + 0.04, 0.066], BODY), block(I, [x - w / 2 + 0.003, PSY - 0.006, 0.066], [x + w / 2 - 0.003, PSY + 0.016, 0.076], color));
    brk(-0.17, 0.036, mat("#c8302b", { rough: 0.5 }));
    for (let i = 0; i < 4; i++) brk(-0.125 + i * 0.02, 0.018, HANDLE);
    pipe(I, [[-0.17, BOX.h - 0.02, 0.04], [-0.17, PSY + 0.04, 0.04]], 0.005, "#2b2f33");
  }
  function fitBox(cab, key, pwKey, mine, side, x0) {
    const I = cab.inside, B = { cab, key, pwKey, mine, ctl: [], sig: [], pw: [], labels: [], P: {}, at: new V3(x0, BOX.y, BOX.z), x0 };
    for (let j = 0; j < SLOT_MAX; j++) {
      const { x, y } = fqAt(j);
      const g = X.piece("FQ71A", I);
      g.position.set(x, y, 0.012);
      g.add(X.product("FQ71A", 1.0));
      Object.assign(g.userData, { lib: MS, libOnly: true, cabinet: cab, lift: 0.22, ease: INSTALL_EASE(key), when: () => onPlan() && mine() && (stage6() ? j < nOf() : j < N && has(key)) });
      if (j < N) B.labels.push((g.userData.label = X.tag(g, `FQ71A · ${NAMES[j]}`, [0.215, 0.05, 0.06])));
      const c = new THREE.Group(), s = new THREE.Group(), p = new THREE.Group();
      I.add(c, s, p);
      pipe(c, [[XRC, BOX.h - 0.02, ZW], [XRC, y - 0.012, ZW], [x + 0.06, y - 0.012, ZW], [x + 0.06, y + 0.004, ZW]], 0.004, CORD);
      pipe(s, [[XRS, BOX.h - 0.02, ZW], [XRS, y - 0.026, ZW], [x + 0.03, y - 0.026, ZW], [x + 0.03, y + 0.004, ZW]], 0.004, GREEN);
      const ex = j < 3 ? -0.03 : 0.012;
      pipe(p, [[-0.014, 0.548, 0.02], [-0.014, y + 0.062, 0.02], [ex, y + 0.062, 0.02]], 0.0018, RED);
      pipe(p, [[-0.006, 0.544, 0.024], [-0.006, y + 0.048, 0.024], [ex, y + 0.048, 0.024]], 0.0018, BLK);
      B.ctl.push(c), B.sig.push(s), B.pw.push(p);
    }
    for (const [watt, w, h, d] of [[75, 0.032, 0.129, 0.1]]) { // 一个箱子一个 75W开关电源（产品库模型，2026-11-13 主理人）
      const u = psu(I, [PSX, PSY, 0], { schemes: MS, label: false });
      const zz = d * 0.8, pw = new THREE.Group();
      u.g.add(pw);
      pipe(pw, [[-w * 0.3, -h / 2, zz], [-w * 0.3, 0.548 - PSY, zz], [-0.014 - PSX, 0.548 - PSY, zz], [-0.014 - PSX, 0.548 - PSY, 0.02]], 0.0018, RED);
      pipe(pw, [[-w * 0.1, -h / 2, zz + 0.004], [-w * 0.1, 0.544 - PSY, zz + 0.004], [-0.006 - PSX, 0.544 - PSY, zz + 0.004], [-0.006 - PSX, 0.544 - PSY, 0.024]], 0.0018, BLK);
      B.P[watt] = { g: u.g, pw };
    }
    B.psuTag = X.tag(I, "", [side * 0.44, PSY + 0.1, 0.1], "tag tag-dim tag-lib");
    B.tag6 = X.tag(cab.g, "", [0, BOX.h + 0.3, 0.1], `${TG} tag-rule`);
    return B;
  }
  const OB = fitBox(PBX, "ofq", "opw", isOld, 1, PX), NB = fitBox(FBX, "ffq", "fpw", isNew, -1, FX);
  item("opw", MS, pipe(PBX.inside, [[-0.065, PSY - 0.04, 0.04], [-0.065, 0.572, 0.04], [0.02, 0.572, 0.04], [0.02, 0.745, 0.04], [0.07, 0.745, 0.04], [0.07, 0.7, 0.04]], 0.004, "#2b2f33"));
  {
    const side = Math.sign(FX - PX), yw = BOX.y + 0.755, zw = BOX.z - BOX.d / 2 + 0.03 + 0.05, G = new THREE.Group();
    G.userData.lib = MS;
    world.add(G);
    pipe(G, [[PX + side * (BOX.w / 2 - 0.01), yw, zw], [FX - side * (BOX.w / 2 - 0.01), yw, zw]], 0.012, "#4a4f55");
    item("fpw", MS, G);
  }

  // ---------- 每个分区一路：供、回水支管 + 电动阀 + 温度传感器 + 往桥架去的两根线（⑥ 最多 6 路） ----------
  const tray = (lane) => S.trayY - 0.005 + lane * 0.012;
  const VTOP = 0.12;
  const SLOTS = Array.from({ length: SLOT_MAX }, (_, k) => {
    const g = new THREE.Group();
    g.userData.lib = MS;
    g.visible = false;
    g.position.x = XS3[k] ?? XS3[0];
    world.add(g);
    const name = NAMES[k] ?? `分区 ${k + 1}`, circuit = `z14${k}`;
    pipe(g, [[0, YMS + RM - 0.02, ZS], [0, YTOP, ZS]], RC, S.SUP, { circuit });
    pipe(g, [[0, YTOP, ZR], [0, YM + RM - 0.02, ZR]], RC, S.RET, { circuit });
    tee(g, [0, YMS + RM, ZS], S.SUP, 0.08);
    tee(g, [0, YM + RM, ZR], S.RET, 0.08);
    const sl = { k, g, x: XS3[k] ?? XS3[0], name, circuit, open: 1 };
    X.flowing(circuit, () => sl.open > 0.5);
    const vis = (p) => () => onPlan() && k < nOf() && (stage6() || (k < N && has(`${p}${k + 1}`)));
    const vp = X.piece("电动阀", g);
    vp.position.set(0, YV, ZR);
    const vb = S.valveBody("电动阀", "y", RC, true, 1.0);
    vp.add(vb.g);
    sl.valveG = vb.g;
    Object.assign(vp.userData, { lib: MS, libOnly: true, when: vis("v"), lift: 0.3, ease: INSTALL_EASE(`v${k + 1}`) });
    const tp = X.piece("温度传感器", g);
    tp.position.set(0, YT, ZR + 0.03);
    const tm = X.product("温度传感器", 0.75);
    tm.rotation.x = Math.PI / 2;
    tp.add(tm);
    Object.assign(tp.userData, { lib: MS, libOnly: true, when: vis("t"), lift: 0.35, liftAxis: "z", ease: INSTALL_EASE(`t${k + 1}`) });
    // 线：执行器 / 温度传感器 → 往上到桥架（本地坐标，跟着槽位滑）；桥架里那段由下面每个箱子各画一根
    const cw = pipe(g, [[0.05, YV + 0.1, ZR + 0.15], [0.12, YV + 0.1, ZR + 0.15], [0.12, YV + 0.1, ZR - 0.02], [0.12, tray(0), ZR - 0.02], [0.12, tray(0), S.trayZ]], WR, CORD);
    const sw = pipe(g, [[0.03, YT, ZR + 0.17], [0.09, YT, ZR + 0.17], [0.09, YT, ZR + 0.03], [0.09, tray(1), ZR + 0.03], [0.09, tray(1), S.trayZ]], WR, GREEN);
    const tg = (html, at, cls = TG) => X.tag(g, html, at, cls);
    sl.tags = { zone: tg(`<b>${name}</b>`, [0, YTOP - 0.1 - (k % 2) * 0.3, (ZS + ZR) / 2]), temp: tg("", [0, YT + 0.3 + (k % 2) * 0.3, ZR + 0.05]) };
    if (k === 0) Object.assign(sl.tags, {
      feel: tg(`夜里大堂洗手间用不上热水 · 这一路<b>照样一直循环</b>`, [0, YT + 0.55, ZR], `${TG} tag-warn`),
      cmd: tg("", [0.42, YV + 0.36, ZR], `${TG} tag-cmd`),
      ruleV: tg(`<b>电动阀 × 1</b> · 每个分区支管一套`, [-0.55, YV, ZR + 0.05], `${TG} tag-rule`),
      ruleT: tg(`<b>温度传感器 × 1</b> · 每个分区支管一套`, [-0.55, YT + 0.2, ZR + 0.05], `${TG} tag-rule`),
      tbd: tg(`温度信号线画成接 FQ71A · <b>接法待核</b>`, [0.62, YT - 0.2, ZR + 0.1], `${TG} tag-warn`),
      cut: tg(`回水支管上留出装阀门的一段`, [-0.55, YV, ZR + 0.05]),
    });
    Object.assign(sl, { vp, tp, cw, sw });
    return sl;
  });
  // 桥架里：从分集水器这一段到箱子顶上，再落进箱子（每个箱子一组：控制线、信号线）
  const trunk = {};
  for (const [wk, x0, mine] of [["old", PX, isOld], ["new", FX, isNew]]) {
    const xa = Math.min(x0 + XRC, ...XS3) - 0.05, xb = Math.max(x0 + XRC, ...xsOf(SLOT_MAX)) + 0.2;
    const c = pipe(world, [[x0 + XRC, BOX.y + BOX.h + 0.02, WZW], [x0 + XRC, tray(0), WZW], [x0 + XRC, tray(0), S.trayZ], [xb, tray(0), S.trayZ]], WR, CORD);
    const s = pipe(world, [[x0 + XRS, BOX.y + BOX.h + 0.02, WZW], [x0 + XRS, tray(1), WZW], [x0 + XRS, tray(1), S.trayZ], [xb, tray(1), S.trayZ]], WR, GREEN);
    c.userData.lib = s.userData.lib = MS;
    item(() => (stage6() || has("cw")) && mine(), MS, c);
    item(() => (stage6() || has("sw")) && mine(), MS, s);
    trunk[wk] = { x0, xa };
  }
  // ② 预设：方式一 原有配电箱里导轨空位（绿框）；方式二 后墙预留位（绿色虚线框）
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
  const spot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.39, 0.05), SPOT);
  spot.position.set(-0.01, 0.315, 0.04);
  PBX.inside.add(spot);
  const tSpot = X.tag(PBX.inside, `<b>已有：</b>下面三排导轨空着 · 箱里有 220V`, [-0.01, 0.06, 0.1], `${TG} tag-note`);
  item(() => has("oSpot") && tourI() === 1, MS, spot, tSpot);
  {
    const g = new THREE.Group(), MF = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.85, depthWrite: false });
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) / 10;
      for (const [x, y, w, h] of [[FX - BOX.w / 2 + u * BOX.w, BOX.y + BOX.h, 0.03, 0.014], [FX - BOX.w / 2 + u * BOX.w, BOX.y, 0.03, 0.014], [FX - BOX.w / 2, BOX.y + u * BOX.h, 0.014, 0.05], [FX + BOX.w / 2, BOX.y + u * BOX.h, 0.014, 0.05]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MF);
        m.position.set(x, y, WZ + 0.015);
        g.add(m);
      }
    }
    g.userData.lib = MS;
    world.add(g);
    item(() => has("nSpot") && !has("fbox"), MS, g);
    item(() => has("nSpot") && !has("fbox") && tourI() === 1, MS, T(`<b>预留</b> · 新加的飞奕阀门控制箱挂这里<br>旁边原有配电箱有 220V`, [FX, BOX.y + BOX.h + 0.32, WZ + 0.15], `${TG} tag-note`));
  }
  item("nosee", MS, T(`<b>？</b> 3 个分区一直全开：哪一路用不上热水，也照样循环散热`, [(X0 + X1) / 2, YM - 0.45, ZR + 0.5], `${TG} tag-warn`));
  item("pre", MS, T(`<b>已有：分水器、集水器</b><br>3 个分区支管：1F 大堂洗手间 · 2F 客房 · 3F 客房`, [(X0 + X1) / 2, YM - 0.45, ZR + 0.5], `${TG} tag-note`));
  const REC = [-0.52, 0.62, 0.3], ROLE = [-0.52, 0.2, 0.3];
  const seg3 = (i) => LIB.stage === 3 && tourI() === i;
  for (const [B, how] of [[OB, `<b>装进客户原有的配电箱</b><br>FQ71A × 3 + 75W开关电源<br>不另加箱子 · 不贴飞奕标`], [NB, `<b>新加的飞奕阀门控制箱</b> · 门上贴飞奕标<br>FQ71A × 3 + 75W开关电源 单独装在里面<br>220V 从旁边原有配电箱引`]]) {
    item(() => has("rule") && seg3(2) && B.mine(), MS, X.tag(B.cab.g, `<b>FQ71A × 3</b> · 每个阀门一个　<b>75W开关电源 × 1</b> · 一个箱子一个`, [0, BOX.h + 0.13, 0.1], `${TG} tag-rule`));
    item(() => has("rec") && seg3(2) && B.mine(), MS, X.tag(B.cab.g, how, REC, `${TG} tag-note tag-rec`), X.tag(B.cab.g, `<b>FQ71A 阀门控制器</b><br>按指令开 / 关电动阀<br>检测阀门有没有动作到位`, ROLE, `${TG} tag-note tag-rec`));
  }
  const stepIs = (k) => LIB.stage === 4 && LIB.anim.has(k);
  item(() => stepIs("fbox"), MS, X.tag(FBX.g, `<b>飞奕阀门控制箱</b>（新加）· 门上贴飞奕标 · 先挂空箱子`, [0, BOX.h + 0.3, 0.1], `${TG} tag-note`));
  const tPwO = X.tag(PBX.inside, `220V：取自箱里原有的断路器`, [-0.45, 0.66, 0.15], `${TG} tag-note`);
  item(() => stepIs("opw"), MS, tPwO);
  item(() => has("fpw") && (stepIs("fpw") || (seg3(2) && isNew())), MS, T(`220V · 从旁边原有配电箱引来`, [(PX + FX) / 2, BOX.y - 0.14, WZ + 0.22], TG));
  const tour0 = () => !(LIB.fx && tourI() > 0);
  const cloud = sprite(drawCloud, 0.7, 0.42);
  SIG.add(cloud);
  item(() => has("cloud") && tour0(), MS, cloud);
  // ⑤ 节能效益时间线（秒；2026-11-13 用户嫌快，5.8 → 12.2 秒）：① 各分区 → 云平台 0～6（光点 1.0～3.0，云平台说话 3.4，下发 4.4～5.8）
  //   ② 1F 大堂关阀 6 起，镜头 7.1 到位后：FQ71A → 阀 7.3～8.9，阀 9.0～10.6 转到关，10.2 停循环，10.9 出结论
  const TL = { s: [6.0], sig: [1.0, 3.0], say: 3.4, dn: [4.4, 5.8], cmd: [7.3, 8.9], shut: [9.0, 10.6], stop: 10.2, note: 10.9, dur: 12.2 };
  const cloudSay = item(() => LIB.fx && LIB.fxT > TL.say && tour0(), MS, X.tag(SIG, `1F 大堂洗手间回水 <b>53 ℃</b>：几乎不降温，没在用热水 → 关掉这一路`, [S.zoneCloud[0], S.zoneCloud[1] + 0.6, S.zoneCloud[2]], `${TG} tag-cmd`));
  item(() => LIB.fx && LIB.fxT > TL.note, MS, T(`热水只在要用的分区循环 → 管路少散热、锅炉少烧`, [(X0 + X1) / 2, YM - 0.45, ZR + 0.5], `${TG} tag-note`));
  const mkLink = (x) => { const tip = new V3(x, BOX.y + BOX.h + 0.06, BOX.z + 0.04); return { wv: waves(SIG, tip.toArray(), { size: 0.3 }), up: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.5, dots: 3, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 }), dn: link(SIG, CLOUDV, tip, { color: ORANGE, lift: 0.4, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }) }; };
  const sigPts = (k, bx) => { const x = XS3[k], f = fqAt(k); return [[x + 0.03, YT, ZR + 0.17], [x + 0.09, YT, ZR + 0.17], [x + 0.09, YT, ZR + 0.03], [x + 0.09, tray(1), ZR + 0.03], [x + 0.09, tray(1), S.trayZ], [bx + XRS, tray(1), S.trayZ], [bx + XRS, tray(1), WZW], [bx + XRS, BOX.y + f.y - 0.026, WZW], [bx + f.x + 0.03, BOX.y + f.y - 0.026, WZW]]; };
  const ctlPts = (bx) => { const x = XS3[SHUT], f = fqAt(SHUT); return [[bx + f.x + 0.06, BOX.y + f.y - 0.012, WZW], [bx + XRC, BOX.y + f.y - 0.012, WZW], [bx + XRC, tray(0), WZW], [bx + XRC, tray(0), S.trayZ], [x + 0.12, tray(0), S.trayZ], [x + 0.12, tray(0), ZR - 0.02], [x + 0.12, YV + 0.1, ZR - 0.02], [x + 0.12, YV + 0.1, ZR + 0.15], [x + 0.05, YV + 0.1, ZR + 0.15]]; };
  // 长线发光（2026-11-13 用户：长线上只有小光点拉远了看不出 → 照 01 a3 的 glow：叠一根一闪一闪的亮色粗线）：⑤ 信号走起亮到这一站结束（读数绿、下发橙），④ 拉这根线那一步亮绿
  const GLOWM = { sig: new THREE.MeshBasicMaterial({ color: "#19c95b", transparent: true, opacity: 0.9, toneMapped: false }), cmd: new THREE.MeshBasicMaterial({ color: "#ff7a00", transparent: true, opacity: 0.9, toneMapped: false }) };
  const straight = (pts) => { // 去重、去掉一条直线中间的点（pipe 在一条直线上的三个点处拐弯会把线截短）
    const q = pts.filter((v, i) => !i || v.some((c, j) => Math.abs(c - pts[i - 1][j]) > 1e-4));
    const ax = (a, b) => [0, 1, 2].findIndex((j) => Math.abs(a[j] - b[j]) > 1e-4);
    return q.filter((v, i) => i === 0 || i === q.length - 1 || ax(q[i - 1], v) !== ax(v, q[i + 1]));
  };
  const glowLine = (pts) => {
    const m = pipe(world, straight(pts), 0.016, GREEN);
    m.material = GLOWM.sig;
    m.userData.lib = MS;
    m.visible = false;
    return m;
  };
  const lit = (m, c) => { m.visible = !!c; if (c) m.material = GLOWM[c]; };
  const ctlK = (k, bx) => { const x = XS3[k], f = fqAt(k); return [[bx + f.x + 0.06, BOX.y + f.y - 0.012, WZW], [bx + XRC, BOX.y + f.y - 0.012, WZW], [bx + XRC, tray(0), WZW], [bx + XRC, tray(0), S.trayZ], [x + 0.12, tray(0), S.trayZ], [x + 0.12, tray(0), ZR - 0.02], [x + 0.12, YV + 0.1, ZR - 0.02], [x + 0.12, YV + 0.1, ZR + 0.15], [x + 0.05, YV + 0.1, ZR + 0.15]]; }; // 同 ctlPts，每一路一根
  const mkDots = (curve) => [0, 1, 2].map(() => pulse(SIG, curve, { color: DOT, r: 0.03 }));
  for (const [B, x] of [[OB, PX], [NB, FX]]) {
    B.link = mkLink(x);
    B.sigDots = [0, 1, 2].map((k) => mkDots(path(sigPts(k, x))));
    B.ctlDots = mkDots(path(ctlPts(x)));
    B.glowS = [0, 1, 2].map((k) => glowLine(sigPts(k, x)));
    B.glowC = [0, 1, 2].map((k) => glowLine(ctlK(k, x)));
  }

  // ---------- 镜头 ----------
  const slotX = (k) => SLOTS[k].x;
  const bx = (x, up = 0) => box3([x - BOX.w / 2 - 0.03, BOX.y - 0.05, WZ], [x + BOX.w / 2 + 0.03, BOX.y + BOX.h + up, BOX.z + BOX.d / 2 + 0.03]);
  const allBox = () => box3([Math.min(PX, FX) - 0.3, YM - 0.5, WZ], [X1 + 0.7, YTOP, ZR + 0.3]);
  const D = [0.25, 0.25, 1]; // 我是奶龙
  const LOW = [0.12, -0.14, 1]; // 看箱子：箱子前面横着锅炉出水那根红管（离地 1.72～1.88 m，正好在箱顶高度），从上往下看会挡住箱子上半截；镜头放低一点平着往里看，红管落到画面里箱子上方（11-13 用户）
  VIEW.zAll = () => ({ box: union(allBox(), ptBox(S.zoneCloud, 0.6)), dir: D });
  VIEW.zSec = () => ({ box: allBox(), dir: D });
  VIEW.zB1 = () => ({ box: box3(...S.b1), dir: [0.22, 0.38, 1] });
  VIEW.zFx = () => ({ box: union(allBox(), ptBox(S.zoneCloud, 0.45)), dir: D });
  VIEW.zZ0 = () => ({ box: box3([slotX(0) - 0.25, YV - 0.25, ZR - 0.2], [slotX(0) + 0.38, YT + 0.35, ZR + 0.3]), dir: [0.42, 0.14, 1] });
  VIEW.zRec = () => ({ box: box3([slotX(0) - 0.9, YV - 0.25, ZR - 0.2], [slotX(0) + 1.0, YT + 0.4, ZR + 0.3]), dir: [0.25, 0.12, 1] });
  VIEW.zZ12 = () => ({ box: box3([slotX(1) - 0.3, YV - 0.3, ZR - 0.2], [slotX(2) + 0.4, YT + 0.4, ZR + 0.3]), dir: [0.35, 0.16, 1] });
  VIEW.zPIn = () => ({ box: bx(PX, 0.05), dir: LOW });
  VIEW.zPRec = () => ({ box: union(bx(PX, 0.12), ptBox([PX - 0.52, BOX.y + 0.4, BOX.z + 0.3], 0.15)), dir: LOW });
  VIEW.zW = (x) => ({ box: union(bx(x), box3([Math.min(...XS3) - 0.3, YV - 0.3, WZ], [Math.max(...XS3) + 0.3, S.trayY + 0.15, ZR + 0.3])), dir: [0.25, 0.3, 1] });
  VIEW.zPW = () => VIEW.zW(PX);
  VIEW.zFW = () => VIEW.zW(FX);
  VIEW.zFSpot = () => ({ box: union(bx(FX, 0.5), bx(PX)), dir: LOW });
  VIEW.zFIn = () => ({ box: bx(FX, 0.05), dir: LOW });
  VIEW.zFRec = () => ({ box: union(bx(FX, 0.12), ptBox([FX - 0.52, BOX.y + 0.4, BOX.z + 0.3], 0.15)), dir: LOW });
  VIEW.zFPw = () => ({ box: union(bx(FX, 0.05), bx(PX, 0.05)), dir: LOW });
  VIEW.zCmd = (x) => ({ box: union(bx(x), box3([XS3[SHUT] - 0.3, YV - 0.3, WZ], [XS3[SHUT] + 0.45, S.trayY + 0.15, ZR + 0.3])), dir: [0.3, 0.2, 1] });
  VIEW.zPCmd = () => VIEW.zCmd(PX);
  VIEW.zFCmd = () => VIEW.zCmd(FX);

  const VT = ["v1", "t1", "v2", "t2", "v3", "t3"];
  const valveSteps = (doors) => [
    { text: "1F 大堂洗手间这一路回水支管：关水、泄水，断开一段管子，装上电动阀（每个分区支管一套）", show: ["v1"], cam: "zSec", doors },
    { text: "电动阀上方开孔，插入式装一支温度传感器，测这一路的回水温度", show: ["t1"], cam: "zSec", doors },
    { text: "2F 客房、3F 客房两路同样各装一套：电动阀、温度传感器", show: ["v2", "t2", "v3", "t3"], cam: "zSec", doors },
  ];
  const cloudStep = (doors) => ({ text: "通电上云：FQ71A 经 4G 连到飞奕云平台", show: ["cloud"], cam: "zAll", doors });
  const stage5 = (name, d, cam) => ({ say: `各分区回水温度送到${name}里的 FQ71A、上云 → 回水不降温（没在用热水）的那一路关阀 → 热水只在要用的地方循环。`, doors: [d], tour: [{ label: "各分区 → 云平台", say: "各分区回水温度经 FQ71A 上云：1F 大堂洗手间这一路回水 53 ℃，几乎不降温，没在用热水", cam: "zFx", hold: TL.s[0] }, { label: "1F 大堂关阀", say: `云平台下发，${name}里的 FQ71A 关掉 1F 大堂这一路电动阀：热水只在要用的地方循环，锅炉少烧`, cam: "zSec" }] }); // 关阀在全景里看（FQ71A → 桥架 → 阀的光点一路看得见）
  const fxText = (name) => `各分区回水温度送到${name}里的 FQ71A、上云：1F 大堂洗手间回水 53 ℃，几乎不降温（没在用热水）→ 云平台下发 → FQ71A 关掉这一路电动阀 → 管路少散热，锅炉少烧`;
  const plan = {
    v2: true, mode: M, heat: "boiler", item: "锅炉",
    home: "zSec", pano: ["zSec", "zAll", "zFx", "zB1"], // 镜头规则见 plan-library.js 的 fly（2026-11-17 用户：镜头少动、别来回跑——平时停在一个固定的全景，管路、走线、阀门、传感器都在全景里看；只有箱子 / 柜子里面才聚焦，看完拉回全景）
    cloudAt: S.zoneCloud,
    roles: {
      "电动阀": "装在每个分区的回水支管上，开 / 关这一路热水循环",
      FQ71A: "按指令开 / 关电动阀，检测阀门有没有动作到位（开关型阀门用）；每个阀门一个。方式一装进客户原有的配电箱，方式二装进新加的飞奕阀门控制箱",
      "温度传感器": "测这一分区的回水温度，看这一路用了多少热水（温度 + 变送器）",
    },
    stages: {
      1: { say: "分水器 3 个分区一直全开：夜里 1F 大堂洗手间用不上热水，那一路照样一直循环，管路散热、锅炉白烧。", keys: ["feel", "nosee"], doors: [], cam: "zSec", quiet: true, tour: [{ label: "锅炉房", cam: "zB1", hold: 3.0 }, { label: "分水器、集水器", cam: "zSec" }] },
      2: { keys: ["pre", "cut"], doors: [], cam: "zSec", quiet: true },
      3: { keys: [], doors: [], cam: "zSec", quiet: true },
      4: { say: "跟着「下一步」一步步装。", cloudScale: 1.6, quiet: true },
      5: { keys: ["cloud"], doors: [], cam: "zFx", fx: true, quiet: true, cloudScale: 1.6 },
      6: { keys: ["cloud"], doors: [], cam: "zAll", quiet: true, cloudScale: 1.6 },
    },
    ways: [
      { key: "old", name: "原有配电箱里加装",
        stages: {
          2: { say: "锅炉房后墙上有分水器、集水器，分了 3 个分区支管；旁边客户原有的配电箱里，下面三排导轨空着，箱里有 220V。", keys: ["pre", "cut", "oSpot"], tour: [{ label: "分水器、集水器", cam: "zSec", hold: 3.2 }, { label: "原有配电箱 · 导轨空位", cam: "zPIn" }] },
          3: { say: "每个分区的回水支管上装一套电动阀 + 温度传感器；3 台 FQ71A（每个阀门一个）和开关电源直接装进客户原有的配电箱，不另加箱子。", keys: ["ofq", ...VT, "cw", "sw", "opw", "rule", "rec", "tbd"], doors: ["z14pb"], tour: [{ label: "3 个分区", cam: "zSec", hold: 3.2 }, { label: "1F 大堂这一路", cam: "zRec", hold: 3.4 }, { label: "原有配电箱 · FQ71A", cam: "zPRec" }] },
          4: { say: "跟着「下一步」一步步装：先往原有配电箱里装 FQ71A，再装阀门、温度传感器、拉线；线都接完了再接电，最后通电上云。" },
          5: stage5("原有配电箱", "z14pb", "zPCmd"),
          6: { say: "填分区支管数：分水器上的支管、原有配电箱里的 FQ71A跟着变（75W开关电源一个箱子一个，不变），清单跟着变。", doors: ["z14pb"] },
        },
        steps: [
          // 2026-11-17：先往箱里装 FQ71A（聚焦箱子）；2026-11-19 技术：先接线再上电，接电挪到拉完线之后，然后全景里装阀门、传感器、拉线
          { text: "打开锅炉房后墙上客户原有的配电箱（不贴飞奕标），在空着的导轨上卡 3 台 FQ71A（每个阀门一个）和一个 75W开关电源，不另加箱子", show: ["ofq"], cam: "zPIn", doors: ["z14pb"] },
          ...valveSteps(["z14pb"]),
          { text: "3 个电动阀的控制线沿桥架拉回配电箱，从箱顶进去，各接一台 FQ71A", show: ["cw"], cam: "zSec", doors: ["z14pb"] },
          { text: "3 支温度传感器的信号线同样沿桥架拉回配电箱，接到 FQ71A", show: ["sw", "tbd"], cam: "zSec", doors: ["z14pb"] },
          { text: "接电：开关电源接配电箱里原有的 220V（断路器下口），转成 24V，红、黑线接 3 台 FQ71A", show: ["opw"], cam: "zPIn", doors: ["z14pb"] },
          cloudStep(["z14pb"]),
        ],
        fx: { text: fxText("原有配电箱"), dur: TL.dur } },
      { key: "new", name: "新加飞奕阀门箱",
        stages: {
          2: { say: "锅炉房后墙上有分水器、集水器，分了 3 个分区支管；客户原有的配电箱旁边，后墙上有位置挂一个新箱子，220V 从原有配电箱引。", keys: ["pre", "cut", "nSpot"], tour: [{ label: "分水器、集水器", cam: "zSec", hold: 3.2 }, { label: "后墙 · 新箱子的预留位", cam: "zFSpot" }] },
          3: { say: "每个分区的回水支管上装一套电动阀 + 温度传感器；3 台 FQ71A 和开关电源装进新加的飞奕阀门控制箱（门上贴飞奕标），客户原有的配电箱不装东西。", keys: ["fbox", "ffq", ...VT, "cw", "sw", "fpw", "rule", "rec", "tbd"], doors: ["z14fb"], tour: [{ label: "3 个分区", cam: "zSec", hold: 3.2 }, { label: "1F 大堂这一路", cam: "zRec", hold: 3.4 }, { label: "飞奕阀门控制箱（新加）", cam: "zFRec" }] },
          4: { say: "跟着「下一步」一步步装：先挂飞奕阀门控制箱、往箱里装 FQ71A，再装阀门、温度传感器、拉线；线都接完了再接电，最后通电上云。" },
          5: stage5("飞奕阀门控制箱", "z14fb", "zFCmd"),
          6: { say: "填分区支管数：分水器上的支管、飞奕阀门控制箱里的 FQ71A跟着变（75W开关电源一个箱子一个，不变），清单跟着变。", doors: ["z14fb"] },
        },
        steps: [
          // 2026-11-17：挂箱子在全景里看，往箱里装聚焦箱子，后面的阀门；2026-11-19 技术：先接线再上电，接电（从旁边原有配电箱引线）挪到拉完线之后、拉线都在全景里看
          { text: "原有配电箱旁边的预留位挂一个新的飞奕阀门控制箱（门上贴飞奕标），先挂空箱子", show: ["fbox"], cam: "zSec", doors: [] },
          { text: "打开飞奕阀门控制箱，往导轨上卡 3 台 FQ71A（每个阀门一个）和一个 75W开关电源", show: ["ffq"], cam: "zFIn", doors: ["z14fb"] },
          ...valveSteps(["z14fb"]),
          { text: "3 个电动阀的控制线沿桥架拉到飞奕阀门控制箱，从箱顶进去，各接一台 FQ71A", show: ["cw"], cam: "zSec", doors: ["z14fb"] },
          { text: "3 支温度传感器的信号线同样沿桥架拉到飞奕阀门控制箱，接到 FQ71A", show: ["sw", "tbd"], cam: "zSec", doors: ["z14fb"] },
          { text: "接电：从旁边客户原有的配电箱引一路 220V 到飞奕阀门控制箱，接开关电源，转成 24V", show: ["fpw"], cam: "zSec", doors: ["z14fb"] },
          cloudStep(["z14fb"]),
        ],
        fx: { text: fxText("飞奕阀门控制箱"), dur: TL.dur } },
    ],
    fx: { text: "", dur: TL.dur },
    calc: [{ key: "zones", label: "分区支管数", def: 3, min: 1, max: 30, cam: "zAll" }],
    bom: (v, way) => {
      const name = way === "new" ? "新加的飞奕阀门控制箱" : "客户原有的配电箱";
      return [["电动阀", v.zones, "每个分区支管一套"], ["FQ71A", v.zones, `每个阀门一个（装进${name}）`], ["温度传感器", v.zones, "温度 + 变送器：每个分区支管一套"], ["75W开关电源", 1, "装 FQ71A 的箱子一个箱子配一个（220V 转 24V）"]];
    },
  };
  ctx.door("z14pb", PBX);
  ctx.door("z14fb", FBX);

  const TEMPS = ["1F 大堂洗手间 回水 <b>53 ℃</b> · 几乎不降温", "2F 客房 回水 <b>47 ℃</b>", "3F 客房 回水 <b>46 ℃</b>"];
  let doorWant = null, lastT = 0, TT = 0;
  function tick(dt, mode) {
    const on = onPlan() && mode === M, fx = on && LIB.fx, t = fx ? LIB.fxT : 0, n = nOf(), xs = xsOf(n), st = LIB.plan?.stages?.[LIB.stage], s4 = LIB.stage === 4;
    TT += dt;
    const want = on && LIB.stage === 2 && isOld() ? tourI() === 1 : null;
    if (want !== null && want !== doorWant) X.toggle(PBX, want);
    doorWant = want;
    // 时间倒回（再放一遍 / 往回翻一站）由播放条自己切站，这里不用管（2026-11-17 起节能效益一站一站点着看）
    lastT = t;
    SPOT.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(TT * 5));
    const shut = fx ? ease((t - TL.shut[0]) / (TL.shut[1] - TL.shut[0])) : 0;
    SLOTS.forEach((sl, k) => {
      const live = on && k < n;
      sl.g.visible = live;
      if (live) sl.x += ((xs[k] ?? sl.x) - sl.x) * (1 - Math.exp(-dt / 0.25));
      sl.g.position.x = sl.x;
      const v = (p) => live && (stage6() || (k < N && has(`${p}${k + 1}`)));
      sl.cw.visible = v("v") && (stage6() || has("cw"));
      sl.sw.visible = v("t") && (stage6() || has("sw"));
      S.setValve(sl.valveG, !(k === SHUT && shut > 0.5));
      sl.open = k === SHUT ? 1 - shut : 1;
      hide(sl.tags.zone, !(live && !fx));
      hide(sl.tags.temp, !(live && fx && t > 0.15 && k < N && (k === SHUT || tourI() === 0)));
      if (fx && k < N) { const done = k === SHUT && t > TL.stop; setH(sl.tags.temp, done ? "1F 大堂洗手间 · 电动阀<b>已关</b> · 停止循环" : TEMPS[k]); sl.tags.temp.element.classList.toggle("tag-cmd", done); }
      if (k === 0) {
        const T0 = sl.tags, near3 = LIB.stage === 3 && tourI() === 1;
        hide(T0.feel, !(live && has("feel")));
        hide(T0.cmd, !(live && fx && t > TL.cmd[0] && tourI() > 0));
        if (fx) setH(T0.cmd, `${isOld() ? "原有配电箱" : "飞奕阀门控制箱"}里的 FQ71A → 电动阀：<b>关</b>`);
        hide(T0.ruleV, !(live && has("rule") && near3));
        hide(T0.ruleT, !(live && has("rule") && near3));
        hide(T0.tbd, true || !(live && has("tbd") && (near3 || (s4 && LIB.anim.has("tbd")))));
        hide(T0.cut, !(live && has("cut") && tourI() === 0));
      }
    });
    const nb = stage6() ? n : N, watt = 75;
    for (const B of [OB, NB]) {
      const mine = on && B.mine(), inst = mine && (stage6() || has(B.key));
      const opened = B.cab.t > 0.85 && X.camera.position.distanceTo(B.at) < 4.5;
      for (const w of [75]) { B.P[w].g.visible = inst && w === watt; B.P[w].pw.visible = stage6() || has(B.pwKey); }
      for (let j = 0; j < SLOT_MAX; j++) { const f = inst && j < nb; B.ctl[j].visible = f && (stage6() || has("cw")); B.sig[j].visible = f && (stage6() || has("sw")); B.pw[j].visible = f && (stage6() || has(B.pwKey)); }
      for (const l of B.labels) hide(l, !mine || (stage6() && nb > 3));
      hide(B.psuTag, !(inst && opened && LIB.stage !== 3));
      if (inst) setH(B.psuTag, `75W开关电源 · 220V 转 24V`);
      hide(B.tag6, !(mine && stage6()));
      if (mine && stage6()) setH(B.tag6, `<b>${B === OB ? "配电箱（客户原有）" : "飞奕阀门控制箱"}</b> · FQ71A × ${nAll()} · 75W开关电源${nAll() > SLOT_MAX ? `（画面画 ${SLOT_MAX} 台）` : ""}`);
      const upOn = mine && has("cloud") && (!fx || t < TL.dn[0]) && tour0() ? 1 : 0;
      B.link.wv(dt, upOn, X.camera);
      B.link.up(dt, upOn, X.camera);
      B.link.dn(dt, mine && fx && t > TL.dn[0] && t < TL.dn[1] ? 1 : 0, X.camera);
      const loop = (TT % 2.6) / 2.0;
      const uS = mine && fx && t > TL.sig[0] && t < TL.sig[1] ? (t - TL.sig[0]) / (TL.sig[1] - TL.sig[0]) : mine && s4 && LIB.anim.has("sw") && loop <= 1 ? loop : null;
      const uC = mine && fx && t > TL.cmd[0] && t < TL.cmd[1] ? (t - TL.cmd[0]) / (TL.cmd[1] - TL.cmd[0]) : mine && s4 && LIB.anim.has("cw") && loop <= 1 ? loop : null;
      B.sigDots.forEach((ds) => ds.forEach((f, i) => f(uS === null ? null : uS - i * 0.06)));
      B.ctlDots.forEach((f, i) => f(uC === null ? null : uC - i * 0.06));
      B.glowS.forEach((m, k) => lit(m, mine && k < n && ((fx && tourI() === 0 && t > TL.sig[0]) || (s4 && LIB.anim.has("sw"))) ? "sig" : null));
      B.glowC.forEach((m, k) => lit(m, mine && k < n ? (fx && k === SHUT && tourI() === 1 && t > TL.cmd[0] ? "cmd" : s4 && LIB.anim.has("cw") ? "sig" : null) : null));
      GLOWM.sig.opacity = GLOWM.cmd.opacity = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(TT * 6));
    }
    PBX.tag.userData.pieceVis = !(on && LIB.stage >= 2);
    FBX.tag.userData.pieceVis = !on;
    if (on && PBX.t < 0.85) hide(tSpot, true), hide(tPwO, true);
    cloud.position.copy(CLOUDV);
    const SCN = st?.cloudScale ?? 1;
    // 云平台大小跟着镜头远近（11-13 用户：大场景镜头下云太小、看不出在楼外面）：离得越远放得越大，屏幕上大致一样大；近景不小于这一块写的 cloudScale
    const csc = Math.max(SCN, 0.13 * X.camera.position.distanceTo(CLOUDV));
    cloud.scale.set(0.7 * csc, 0.42 * csc, 1);
    cloudSay.position.set(CLOUDV.x, CLOUDV.y + 0.21 * csc + 0.3, CLOUDV.z);
  }
  return { plans: { [meta.seq]: plan }, regions: { [meta.seq]: [box(...S.b1[0], ...S.b1[1])] }, tick };
}
