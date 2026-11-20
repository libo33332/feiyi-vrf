// 方案库 · 机房里加控制的几条（一份三维，好几条共用；14 号、15 号各一份，内容一样，场景位置从 ctx.SITE 拿；2026-11-12 照 01 的 plans/a3.js（单控水泵已有变频器）、a7.js（定频增加变频器）、a5.js（机房群控系统）、a8.js 的箱子写法改写）：
//   kind vfd   「单控水泵已有变频器」（小投资 10%*30%）：FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套
//   kind fixed 「定频增加变频器」（中投资 10%*30%）：FQ24 每 2 台水泵一个；变频器 常用水泵对应一个；进回水温度 + 变送器 每个水系统一套
//   kind plant 「机房群控系统」（中投资 20%*100%）：FQ11 每个项目每 800 个点一个；FQ31 每台锅炉一个；4G温湿度 每个典型房间一个；FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套
//   kind valve 「管控已有热量调节阀」（小投资 5%*100%，市政）：FQ71 每 1 台阀门一个；进回水温度 + 变送器 每个水系统一套
// 热源（heat）只换文字和 FQ31 / 调节阀接到哪（用户定「A」：只换热源那一小块）；B1 的热源三维是场景原来的（main.js 按 plan.heat 切换）。
// 场景里的东西从 ctx.SITE 拿（main.js 给）：两台循环泵（1# 常用、2# 备用）、供 / 回水总管上装温度传感器的位置、后墙、桥架、热源的控制面板、典型房间。
// 两种装法（plan.ways，照 01）：
//   方式一 old「原有柜子里加装」：后墙上客户原有的水泵配电柜（CC，不贴飞奕标；vfd / plant / valve 柜里是两台变频器，fixed 柜里是两套工频启动器）下排导轨的空位，装我们的产品 + 开关电源；
//     fixed 再把 1# 泵的工频启动器拆掉、原位装变频器。
//   方式二 new「新加飞奕箱」：CC 旁边后墙的预留位先挂一个新的飞奕箱（NB，贴飞奕标），产品装在里面，线拉到 CC / 泵 / 热源 / 阀门。
// 待核（画出来了，标在画面里，同 01）：温度传感器的线接 FQ24 / FQ71A；vfd、fixed 原文没有能上云的产品，画成 FQ24 在本地按温差调频（同 01 第 7 条），不画云平台；
//   plant 的 FQ11 经网络上云、FQ31 自带 4G；FQ31 原文写「每台锅炉一个」，市政 / 地源这里接热力入口 / 热泵主机的控制面板；valve 的 FQ71A 经 4G 上云（同 01 第 8 条）。
// 数字（50 → 40 Hz、温差 3 → 5 ℃、出水 50 → 45 ℃、开度 80 → 62 % 等）都是教学示意，不是实测。
import { pipe, block, cyl, mat, M as MAT } from "../kit/equipment.js";
import { INSTALL_EASE } from "../lib-f.js";

// 热源的文字：src ① 热源牌，fq31 机房群控里 FQ31 接哪，less 节能结尾，item 节能卡片「X 自己省」（valve 的 item 另写）
export const HEATS = {
  boiler: { name: "燃气锅炉", fq31: "锅炉控制面板", less: "锅炉少烧" },
  city: { name: "市政热力入口 · 板式换热器", fq31: "热力入口（热量表）", less: "少用市政热量" },
  ground: { name: "地源热泵主机", fq31: "热泵主机控制屏", less: "热泵主机少出力" },
};
// 每种方案用到的产品（底部产品卡片），和装在箱子里的（装我们产品的箱子一个箱子配一个 75W开关电源，2026-11-13 主理人）
const KINDS = {
  vfd: { products: ["FQ24", "温度传感器"], inBox: ["FQ24"] },
  fixed: { products: ["FQ24", "变频器", "温度传感器"], inBox: ["FQ24"] },
  plant: { products: ["FQ11", "FQ31", "4G温湿度", "FQ24", "温度传感器"], inBox: ["FQ11", "FQ24", "FQ31"] },
  valve: { products: ["FQ71A", "温度传感器"], inBox: ["FQ71A"] },
};
export const PUMP_METAS_OF = (list) => list.map(([seq, mode, kind, heat, name]) => ({ seq, mode, kind, heat, name, products: KINDS[kind].products }));

export default function buildPumps(ctx, METAS) {
  const { X, THREE, LIB, world, item, anim, door, psu, wireTo, SIG, CLOUDV, VIEW, V, box, ptBox, union, sprite, drawCloud, link, waves, pulse, BLUE, ORANGE, GREEN, SITE, LIBFLOW } = ctx;
  const WR = ctx.WIRE_R ?? 0.007;
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const MS = METAS.map((m) => m.mode);
  const metaOf = () => METAS.find((m) => m.mode === LIB.plan?.mode);
  const kindIs = (...ks) => ks.includes(metaOf()?.kind);
  const modesOfKind = (...ks) => METAS.filter((m) => ks.includes(m.kind)).map((m) => m.mode);
  const has = (k) => LIB.installed.has(k);
  const onPlan = () => LIB.open && MS.includes(LIB.plan?.mode);
  const stage6 = () => LIB.stage === 6;
  const isOld = () => LIB.way !== "new", isNew = () => LIB.way === "new";
  const tourI = () => LIB.tourI ?? 0;
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const hide = (t, off) => t && t.userData.hidden !== off && (t.userData.hidden = off);
  const setH = (t, h) => t && t.element.innerHTML !== h && (t.element.innerHTML = h);
  const dedupe = (pts) => pts.filter((p, i) => !i || p.some((v, k) => Math.abs(v - pts[i - 1][k]) > 1e-4));
  // 去掉一条直线中间的点：前后两段方向相同（只沿一根轴走）就不算拐点
  const straight = (pts) => pts.filter((q, i) => {
    if (i === 0 || i === pts.length - 1) return true;
    const ax = (a, b) => [0, 1, 2].findIndex((k) => Math.abs(a[k] - b[k]) > 1e-4);
    return ax(pts[i - 1], q) !== ax(q, pts[i + 1]);
  });
  const path = (pts) => {
    const c = new THREE.CurvePath();
    const q = dedupe(pts);
    for (let i = 1; i < q.length; i++) c.add(new THREE.LineCurve3(new V3(...q[i - 1]), new V3(...q[i])));
    return c;
  };
  const TG = "tag tag-main tag-lib";
  const CORD = "#1e2124", RED = "#d8322b", BLK = "#1d1f22", DOT = "#b8ffcf";
  const S = SITE, WZ = S.wallZ;
  const H = () => HEATS[metaOf()?.heat ?? "boiler"];

  // ---------- 两个箱子：CC 客户原有的水泵配电柜（一直在），NB 新加的飞奕箱（方式二挂上才出现；按方案换门牌，所以每种一个） ----------
  const CCD = { w: 0.78, h: 1.04, d: 0.26 }, NBD = { w: 0.6, h: 0.8, d: 0.22 };
  const CC = X.cabinet({ at: [S.cc.x, S.cc.y, WZ + CCD.d / 2], ...CCD, plate: ["水泵", "配电柜"], logo: false, name: "水泵配电柜（客户原有）", near: true, fly: true, rails: [0.12, 0.5, 0.86] });
  CC.g.userData.lib = MS;
  door("pcc", CC);
  item(() => true, MS, CC.g, CC.tag);
  const NB_PLATE = { vfd: ["飞奕", "水泵控制箱"], fixed: ["飞奕", "变频控制柜"], plant: ["飞奕", "机房群控箱"], valve: ["飞奕", "阀门控制箱"] };
  const NBS = {};
  for (const k of Object.keys(KINDS)) {
    const c = X.cabinet({ at: [S.nb.x, S.nb.y, WZ + NBD.d / 2], ...NBD, plate: NB_PLATE[k], name: `${NB_PLATE[k][1]}（新加）`, near: true, fly: true, rails: [0.14, 0.4, 0.62] });
    c.g.userData.lib = modesOfKind(k);
    NBS[k] = c;
    item(() => has("box") && isNew() && kindIs(k), modesOfKind(k), c.g, c.tag);
    anim("box", modesOfKind(k), (u) => (c.g.position.y = S.nb.y + (1 - ease(u)) * 0.45), 1.6); // 挂箱：从上面落到预留位
  }
  // NB 的门不登记进 DOORS（每种方案一个箱子）：stages / steps 的 doors 里写 "pnb"，由 tick 开当前方案那一个
  const NB = () => NBS[metaOf()?.kind ?? "vfd"];
  const ccTop = (dx = 0) => [S.cc.x + dx, S.cc.y + CCD.h + 0.02, WZ + CCD.d / 2];
  const nbTop = (dx = 0) => [S.nb.x + dx, S.nb.y + NBD.h + 0.02, WZ + NBD.d / 2];

  // CC 里客户原有的东西：上排总开关 + 分路断路器；中排两台变频器（vfd / plant / valve）或两套工频启动器（fixed：接触器 + 热继电器）；下排导轨空着
  const I = CC.inside;
  {
    const BODY = mat("#eceeef", { rough: 0.5 }), HANDLE = mat("#2b2f33", { rough: 0.5 });
    const brk = (x, w, color) => (block(I, [x - w / 2, 0.82, 0.012], [x + w / 2, 0.92, 0.07], BODY), block(I, [x - w / 2 + 0.004, 0.86, 0.07], [x + w / 2 - 0.004, 0.885, 0.08], color));
    brk(-0.28, 0.05, mat("#c8302b", { rough: 0.5 }));
    for (let i = 0; i < 5; i++) brk(-0.21 + i * 0.026, 0.022, HANDLE);
    pipe(I, [[-0.28, CCD.h - 0.02, 0.04], [-0.28, 0.92, 0.04]], 0.006, "#2b2f33");
  }
  const VFD_X = [-0.17, 0.07], VFD_Y = 0.42; // 中排两台（底边 y）
  const vfdG = new THREE.Group(); // 原有两台变频器
  I.add(vfdG);
  vfdG.userData.lib = modesOfKind("vfd", "plant", "valve");
  for (const x of VFD_X) {
    const m = X.product("变频器", 1.25);
    m.position.set(x, VFD_Y, 0.012);
    vfdG.add(m);
  }
  item(() => kindIs("vfd", "plant", "valve"), modesOfKind("vfd", "plant", "valve"), vfdG);
  const starters = VFD_X.map((x) => { // 原有两套工频启动器（fixed）：接触器 + 热继电器
    const g = new THREE.Group();
    I.add(g);
    g.position.set(x + 0.07, VFD_Y, 0.012);
    const W = mat("#e9ebec", { rough: 0.5 }), D = mat("#3a3f44", { rough: 0.5 });
    block(g, [-0.045, 0.1, 0], [0.045, 0.2, 0.085], W);
    block(g, [-0.03, 0.185, 0.085], [0.03, 0.195, 0.09], D);
    block(g, [-0.045, 0.02, 0], [0.045, 0.095, 0.07], W);
    block(g, [-0.015, 0.05, 0.07], [0.015, 0.07, 0.078], mat("#d8322b", { rough: 0.5 }));
    g.userData.lib = modesOfKind("fixed");
    return g;
  });
  const starterOn = (i) => () => kindIs("fixed") && !(i === 0 && isOld() && (has("rm") || stage6()));
  starters.forEach((g, i) => item(starterOn(i), modesOfKind("fixed"), g));
  anim("rm", modesOfKind("fixed"), (u) => starters[0].scale.setScalar(Math.max(0.001, 1 - ease(u))), 1.4); // 拆掉 1# 的工频启动器
  const vfdTags = [X.tag(I, "", [-0.05, VFD_Y + 0.33, 0.12], "tag tag-dim tag-lib")]; // 一块牌写两台（两块并排会叠在一起）
  const STOP = X.tag(I, `<b>停用</b> · 1# 原来的启动回路`, [VFD_X[0] + 0.07, VFD_Y + 0.12, 0.14], `${TG} tag-warn`);

  // ---------- 我们的产品：在 CC 下排导轨（方式一）或 NB 里（方式二）；每种方案一套。fixed 的变频器：方式一装在 1# 启动器的位置，方式二装进 NB ----------
  const SCALE = { FQ24: 0.95, FQ11: 1.0, FQ31: 1.0, FQ71A: 0.9, 变频器: 1.25 };
  const CC_SLOTS = [-0.13, 0.02, 0.17], NB_SLOTS = [-0.14, 0.02, 0.17]; // 下排导轨：从左往右；开关电源在最左
  const fits = {}; // kind → { old: { items, psu }, new: {...} }
  const mkFit = (k, way) => {
    const cab = way === "old" ? CC : NBS[k], P = cab.inside, slots = way === "old" ? CC_SLOTS : NB_SLOTS, ry = way === "old" ? 0.1 : 0.12;
    const key = way === "old" ? "fq" : "fq", mine = way === "old" ? isOld : isNew;
    const out = { items: [], tags: [] };
    KINDS[k].inBox.forEach((name, j) => {
      const g = X.piece(name, P);
      g.position.set(slots[j], ry, 0.012);
      g.add(X.product(name, SCALE[name]));
      Object.assign(g.userData, { lib: modesOfKind(k), libOnly: true, cabinet: cab, lift: 0.22, ease: INSTALL_EASE(key), when: () => onPlan() && kindIs(k) && mine() && (stage6() || has(key)) });
      out.items.push(g);
      out.tags.push((g.userData.label = X.tag(g, name, [0, 0.2, 0.08])));
    });
    // fixed：变频器（方式一 1# 启动器原位；方式二 NB 中排）
    if (k === "fixed") {
      const g = X.piece("变频器", P);
      if (way === "old") g.position.set(VFD_X[0], VFD_Y, 0.012);
      else g.position.set(-0.08, 0.36, 0.012);
      g.add(X.product("变频器", SCALE["变频器"]));
      const vk = way === "old" ? "vfd" : "fq";
      Object.assign(g.userData, { lib: modesOfKind(k), libOnly: true, cabinet: cab, lift: 0.25, ease: INSTALL_EASE(vk), when: () => onPlan() && kindIs(k) && mine() && (stage6() || has(vk)) });
      out.vfd = g;
      out.tags.push((g.userData.label = X.tag(g, "变频器 · 1# 泵", [0.06, 0.34, 0.1])));
    }
    // 开关电源：左边一个 75W开关电源（产品库模型，一个箱子一个），24V 红黑线接到各件
    const px = way === "old" ? -0.3 : -0.225;
    {
      const u = psu(P, [px, ry + 0.07, 0], { schemes: modesOfKind(k), label: false });
      const pw = new THREE.Group();
      P.add(pw);
      out.items.forEach((g, j) => {
        const tx = slots[j] - 0.03;
        pipe(pw, [[px - 0.008, ry + 0.006, 0.03], [px - 0.008, ry - 0.03, 0.03], [tx, ry - 0.03, 0.03], [tx, ry + 0.01, 0.03]], 0.0018, RED); // 从电源底下的 24V 端子出
        pipe(pw, [[px + 0.008, ry + 0.006, 0.034], [px + 0.008, ry - 0.04, 0.034], [tx + 0.01, ry - 0.04, 0.034], [tx + 0.01, ry + 0.01, 0.034]], 0.0018, BLK);
      });
      out.psu = { g: u.g, pw };
    }
    out.psuTag = X.tag(P, "", [way === "old" ? -0.5 : -0.42, ry + 0.2, 0.12], "tag tag-dim tag-lib");
    out.cab = cab;
    out.mine = mine;
    out.k = k;
    return out;
  };
  for (const k of Object.keys(KINDS)) fits[k] = { old: mkFit(k, "old"), new: mkFit(k, "new") };
  const fitNow = () => fits[metaOf()?.kind ?? "vfd"][isNew() ? "new" : "old"];

  // ---------- 进、回水温度传感器（每个水系统一套 = 2 支）：总管顶上开孔、从上往下插进去 ----------
  const TS = S.sensorScale ?? 1.3, DIP = S.sensorDip ?? 0.06;
  const SEN = [["t1", S.sup], ["t2", S.ret]].map(([key, p]) => {
    const g = X.piece("温度传感器");
    g.position.set(...p.at);
    const m = X.product("温度传感器", TS);
    m.position.set(-0.013 * TS, -DIP, 0);
    g.add(m);
    Object.assign(g.userData, { lib: MS, libOnly: true, lift: 0.4, ease: INSTALL_EASE(key), when: () => onPlan() && (stage6() || has(key)) });
    const exit = [p.at[0] - 0.088 * TS - 0.013 * TS, p.at[1] + 0.195 * TS - DIP, p.at[2]];
    const tag = X.tag(world, "", [p.at[0], p.at[1] + 0.48, p.at[2] + 0.1], TG);
    return { key, g, exit, tag, name: p.name };
  });

  // ---------- 线：都沿后墙顶上的桥架走（S.trayY / S.trayZ），再从箱顶进去。lane：在桥架里的第几根（错开高度） ----------
  const tray = (lane) => S.trayY - 0.005 + lane * 0.012;
  const viaTray = (from, to, lane, { downTo = null } = {}) => {
    const y = tray(lane), [tx, ty, tz] = to;
    return dedupe([from, [from[0], y, from[2]], [from[0], y, S.trayZ], [tx, y, S.trayZ], [tx, y, tz], [tx, downTo ?? ty, tz]]);
  };
  const wireItem = (pts, key, cond, color = GREEN) => {
    const m = pipe(world, pts, WR, color);
    m.userData.lib = MS;
    item(() => (stage6() || has(key)) && cond(), MS, m);
    return pts;
  };
  // 温度信号线（绿）：两支传感器 → 桥架 → 装 FQ24 / FQ71A 的箱子
  const tw = {};
  for (const [way, top, cond] of [["old", ccTop, isOld], ["new", nbTop, isNew]]) tw[way] = SEN.map((s, i) => wireItem(viaTray(s.exit, top(0.22 - i * 0.03), i), "tw", cond));
  // FQ24 → 变频器（485，绿）：方式一 在 CC 里一段短线手拉手；方式二 NB 顶 → 桥架 → CC 顶（fixed 方式二变频器在 NB 里，NB 里一段短线）
  // 方式一柜里那段 485 线（FQ24 → 变频器，手拉手）：按模型实际的外框画（11-13 用户：原来按写死的位置画，线歪了、没接到 FQ24 上）。
  //   模型是陆续加载的，等 FQ24、变频器的外框都有了再画（tick 里 build485）；每种方案一根（FQ24 在下排的位置不一样，fixed 只接新装的 1# 变频器）
  const IN485 = {}; // kind → { mesh, pts（inside 坐标）}
  const ZW485 = 0.075; // 线贴在产品正面前面一点
  const _b = new THREE.Box3(), _m = new THREE.Matrix4();
  const boxIn = (o) => { o.updateWorldMatrix(true, true); _b.setFromObject(o); return _b.isEmpty() ? null : _b.clone().applyMatrix4(_m.copy(I.matrixWorld).invert()); };
  // 产品件（piece）落到位以后的外框（inside 坐标）：装的时候件会缩放、上下滑，按它最后的位置算，不用等动画放完
  const finalBox = (g) => {
    const m = g.children.find((c) => !c.isCSS2DObject);
    if (!m) return null;
    m.updateWorldMatrix(true, true);
    _b.setFromObject(m);
    if (_b.isEmpty()) return null; // 模型还没加载完
    const loc = _b.clone().applyMatrix4(_m.copy(g.matrixWorld).invert()); // 件自己的坐标里
    return loc.translate(new V3(g.position.x, g.userData.home ?? g.position.y, g.position.z));
  };
  const build485 = () => {
    for (const k of ["vfd", "plant", "fixed"]) {
      if (IN485[k]) continue;
      const fq = fits[k].old.items[KINDS[k].inBox.indexOf("FQ24")];
      const vfds = k === "fixed" ? [fits.fixed.old.vfd] : vfdG.children;
      const fb = fq && finalBox(fq), vbs = vfds.map((v) => (v?.userData?.home != null || v?.userData?.lib ? finalBox(v) : boxIn(v)));
      if (!fb || vbs.some((b) => !b)) continue;
      const yb = (fb.max.y + Math.min(...vbs.map((b) => b.min.y))) / 2; // 两排中间横着走
      const fx = (fb.min.x + fb.max.x) / 2;
      const pts = [[fx, fb.max.y - 0.01, ZW485], [fx, yb, ZW485]];
      vbs.forEach((b, i) => {
        const vx = b.min.x + (b.max.x - b.min.x) * 0.3; // 变频器底部 485 端子（偏左）
        if (i) pts.push([pts[pts.length - 1][0], yb, ZW485]);
        pts.push([vx, yb, ZW485], [vx, b.min.y + 0.01, ZW485]);
      });
      const mesh = pipe(I, dedupe(pts), 0.004, GREEN);
      mesh.visible = false;
      IN485[k] = { mesh, pts: dedupe(pts) };
      cmdOldDots[k] = mkDots(pts.map((p) => I.localToWorld(new V3(...p)).toArray()), 0.012);
      vfx.cmdOld[k] = fxDots(pts.map((p) => I.localToWorld(new V3(...p)).toArray()), FXC.cmd, 0.016);
    }
  };
  const cmdOldDots = {};
  const n485Pts = wireItem(viaTray(nbTop(0.05), ccTop(0.0), 3), "w485", () => isNew() && kindIs("vfd", "plant"));
  const nb485 = {};
  const NB485F = [[NB_SLOTS[0], 0.24, 0.05], [NB_SLOTS[0], 0.33, 0.05], [-0.04, 0.33, 0.05], [-0.04, 0.38, 0.05]]; // fixed 方式二：NB 里 FQ24 → 变频器（NB 内坐标）
  { const P = NBS.fixed.inside; nb485.fixed = pipe(P, NB485F, 0.004, GREEN);
    item(() => (stage6() || has("w485")) && isNew() && kindIs("fixed"), modesOfKind("fixed"), nb485.fixed); }
  // fixed 方式二：电源从 CC 原来 1# 的回路引到新变频柜（深色），新柜出线接 1# 泵电机（深色）
  const feedPts = wireItem(viaTray(ccTop(-0.15), nbTop(-0.15), 4), "feed", () => isNew() && kindIs("fixed"), CORD);
  const motorPts = wireItem(viaTray(nbTop(-0.2), S.pumps[0].motor, 5, { downTo: S.pumps[0].motor[1] }).reverse(), "feed", () => isNew() && kindIs("fixed"), CORD);
  // 这根线落到 1# 泵电机顶上：线头在电机上方（SITE 给的 motor），模型加载完后往下测电机外壳顶面，补一段竖线（11-13 用户：泵上的线没连上）
  Promise.resolve(S.pumps[0].ready).then(() => {
    const [mx, my, mz] = S.pumps[0].motor, g = S.pumps[0].g;
    if (!g) return;
    g.updateMatrixWorld(true);
    const hit = new THREE.Raycaster(new V3(mx, my, mz), new V3(0, -1, 0)).intersectObject(g, true)[0];
    if (!hit || hit.point.y > my - 0.005) return void (hit || console.warn("方案库（机房）：1# 泵电机顶面没测到，电源线不往下接"));
    wireItem([[mx, my, mz], [mx, hit.point.y + 0.004, mz]], "feed", () => isNew() && kindIs("fixed"), CORD);
  }).catch((e) => console.warn("方案库（机房）：1# 泵电源线", e));
  // plant：FQ31 → 热源控制面板（绿）；valve：FQ71A → 调节阀执行器（深色）。按热源各一根
  const hsPts = {}, vcPts = {};
  for (const [hk, hp] of Object.entries(S.heat)) for (const [way, top, cond] of [["old", ccTop, isOld], ["new", nbTop, isNew]]) {
    hsPts[`${hk}${way}`] = wireItem(viaTray(top(0.17), hp.at, 2, { downTo: hp.at[1] }), "hs", () => cond() && kindIs("plant") && metaOf()?.heat === hk);
  }
  if (S.valve) for (const [way, top, cond] of [["old", ccTop, isOld], ["new", nbTop, isNew]]) vcPts[way] = wireItem(viaTray(top(0.02), S.valve.at, 3, { downTo: S.valve.at[1] }), "vc", () => cond() && kindIs("valve"), CORD);
  // 220V：方式一 CC 里原有断路器下口 → 开关电源；方式二 CC → NB 一小段套管（深色）
  // 220V（方式一）：断路器下口 → 开关电源顶上（按电源落位后的外框接；原来手写 x -0.33，电源在 -0.3，差一截没接上，11-16）
  const pwOld = wireTo(I, [fits.vfd.old.psu.g], ([b]) => { const cx = (b.min.x + b.max.x) / 2; return [[-0.13, 0.82, 0.04], [-0.13, 0.75, 0.04], [cx, 0.75, 0.04], [cx, b.max.y - 0.004, 0.04]]; }, 0.004, "#2b2f33");
  item(() => (stage6() || has("pw")) && isOld(), MS, pwOld);
  const SIDE = Math.sign(S.nb.x - S.cc.x) || 1; // 新箱子在原有柜子的哪一边（+1 东 / -1 西）
  const pwNew = pipe(world, [[S.cc.x + SIDE * (CCD.w / 2 - 0.02), S.cc.y + 0.75, WZ + 0.08], [S.nb.x - SIDE * (NBD.w / 2 - 0.02), S.cc.y + 0.75, WZ + 0.08]], 0.012, "#4a4f55");
  pwNew.userData.lib = MS;
  item(() => (stage6() || has("pw")) && isNew(), MS, pwNew);
  // plant / valve：箱顶 4G 天线（FQ31 / FQ71A 上云）
  const ants = {};
  for (const [way, top] of [["old", ccTop], ["new", nbTop]]) {
    const a = cyl(world, 0.008, 0.2, [top(-0.3 + (way === "new" ? 0.1 : 0))[0], top()[1] + 0.1, top()[2]], MAT.dark, { segments: 8 });
    a.userData.lib = MS;
    item(() => (stage6() || has("cloud")) && (way === "old" ? isOld() : isNew()) && kindIs("plant", "valve"), modesOfKind("plant", "valve"), a);
    ants[way] = new V3(a.position.x, a.position.y + 0.1, a.position.z);
  }

  // ---------- plant：典型房间各一台 4G 温湿度（插 220V 插座，适配器转 24V） ----------
  const ROOMS = (S.rooms ?? []).map((r, i) => {
    const key = `r${i + 1}`;
    const g = X.piece("4G温湿度");
    g.position.set(...r.at);
    g.add(X.product("4G温湿度", 2.2));
    Object.assign(g.userData, { lib: modesOfKind("plant"), libOnly: true, lift: 0.3, ease: INSTALL_EASE(key), when: () => onPlan() && kindIs("plant") && (stage6() || has(key)) });
    const kit = new THREE.Group();
    world.add(kit);
    kit.userData.lib = modesOfKind("plant");
    const [x, y, z] = r.at;
    block(kit, [x - 0.043, y - 0.5, z - 0.004], [x + 0.043, y - 0.414, z + 0.006], mat("#f4f4f1", { rough: 0.4 })); // 86 插座
    block(kit, [x - 0.025, y - 0.49, z + 0.006], [x + 0.025, y - 0.425, z + 0.04], mat("#2b2e31", { rough: 0.5 })); // 适配器
    item(() => kindIs("plant") && (stage6() || has(`${key}p`) || has(key)), modesOfKind("plant"), kit);
    const tag = X.tag(world, "", [x, y + 0.3, z + 0.1], TG);
    return { g, key, kit, tag, at: new V3(x, y + 0.15, z + 0.05), base: [x, y, z], name: r.name, cord: null };
  });

  // 适配器 → 4G温湿度 的线：按模型落位后的外框画，一直接到传感器底边（11-13 用户：原来只画到传感器下面 10 cm，没连上）。模型陆续加载，tick 里等外框有了再画
  const buildCords = () => {
    for (const r of ROOMS) {
      if (r.cord) continue;
      const b = finalBox(r.g);
      if (!b) continue;
      // 用原始位置（安装时传感器会先抬高 0.3 m 再落下，不能按当时的位置）；模型自带的电源线从左下角垂下来（外框最低点就是线头），接到那个线头上
      const [x, y, z] = r.base, sx = b.min.x + (b.max.x - b.min.x) * 0.12, cz = (b.min.z + b.max.z) / 2;
      const pts = dedupe([[x, y - 0.425, z + 0.02], [x, b.min.y - 0.03, z + 0.02], [sx, b.min.y - 0.03, z + 0.02], [sx, b.min.y - 0.03, cz], [sx, b.min.y + 0.004, cz]]);
      r.cord = pipe(r.kit, straight(pts), 0.005, "#1e2124"); // 同一方向上的中间点去掉（pipe 在一条直线上的三个点处拐弯会把线截短）
    }
  };

  // ---------- 牌子 ----------
  const T = (html, at, cls = TG) => X.tag(world, html, at, cls);
  const P0 = S.pumps[0];
  const pumpTag = T("", [P0.x, 1.55, P0.z + 0.2], TG); // 1# 循环泵：频率 / 功率
  const heatTag = T("", S.heatTagAt, TG); // ① ⑤ 热源
  const noteTag = T("", S.noteAt, `${TG} tag-note`); // ⑤ 结尾
  const presetTag = T("", [S.cc.x, S.cc.y + CCD.h + 0.45, WZ + 0.2], `${TG} tag-note`); // ② CC 的说明
  const spotTag = X.tag(I, `<b>已有：</b>下排导轨空着 · 柜里有 220V`, [0.02, 0.02, 0.14], `${TG} tag-note`);
  const ruleTag = T("", [S.cc.x + 0.5, S.cc.y + CCD.h + 0.25, WZ + 0.2], `${TG} tag-rule`); // ③ 配套原则
  const sixTag = T("", [S.cc.x + 0.5, S.cc.y + CCD.h + 0.55, WZ + 0.2], `${TG} tag-rule`); // ⑤ 配套数量
  const cloudTag = X.tag(SIG, "", [0, 0, 0], `${TG} tag-cmd`);
  const fqNetTag = T(`FQ11 经网络上云 · <b>组网待核</b>`, [S.cc.x, S.cc.y - 0.15, WZ + 0.3], `${TG} tag-warn`);
  const tbdTag = T(`温度信号线画成接 ${"FQ24"} · <b>接法待核</b>`, [S.sup.at[0] - 0.4, S.sup.at[1] + 0.85, S.sup.at[2] + 0.1], `${TG} tag-warn`);
  // ② 方式二：后墙预留位（绿色虚线框）
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.85, depthWrite: false });
  const spotG = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const u = (i + 0.5) / 10, { x: nx, y: ny } = S.nb;
    for (const [x, y, w, h] of [[nx - NBD.w / 2 + u * NBD.w, ny + NBD.h, 0.03, 0.014], [nx - NBD.w / 2 + u * NBD.w, ny, 0.03, 0.014], [nx - NBD.w / 2, ny + u * NBD.h, 0.014, 0.05], [nx + NBD.w / 2, ny + u * NBD.h, 0.014, 0.05]]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), SPOT);
      m.position.set(x, y, WZ + 0.015);
      spotG.add(m);
    }
  }
  spotG.userData.lib = MS;
  world.add(spotG);
  item(() => has("nSpot") && !has("box"), MS, spotG);
  const spotNTag = T(`<b>预留</b> · 新加的飞奕箱挂这里<br>旁边原有配电柜有 220V`, [S.nb.x, S.nb.y + NBD.h + 0.3, WZ + 0.15], `${TG} tag-note`);
  const CCSPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
  const ccSpot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.05), CCSPOT);
  ccSpot.position.set(0.0, 0.2, 0.04);
  I.add(ccSpot);
  item(() => has("oSpot") && tourI() >= 1, MS, ccSpot);
  // 云平台（plant / valve 才有）
  const CLOUD_AT = S.cloudAt;
  const cloud = sprite(drawCloud, 0.7, 0.42);
  SIG.add(cloud);
  item(() => has("cloud") && kindIs("plant", "valve") && !(LIB.fx && kindIs("plant") && tourI() === 2), modesOfKind("plant", "valve"), cloud); // plant ⑤ 看柜子那一站：云挡在箱子前面，先收起
  const links = {};
  for (const way of ["old", "new"]) links[way] = { wv: waves(SIG, ants[way].toArray(), { size: 0.3 }), up: link(SIG, ants[way], CLOUDV, { color: BLUE, lift: 0.6, dots: 3, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 }), dn: link(SIG, CLOUDV, ants[way], { color: ORANGE, lift: 0.5, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }) };
  const roomLinks = ROOMS.map((r) => ({ wv: waves(SIG, r.at.toArray(), { size: 0.3 }), up: link(SIG, r.at, CLOUDV, { color: BLUE, lift: 0.8, dots: 3, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 }) }));
  // 光点：温度 → 箱子；箱子 → 变频器（方式一柜里 / 方式二沿线）；FQ31 → 热源；FQ71A → 调节阀
  const mkDots = (pts, r = 0.028) => [0, 1, 2].map(() => pulse(SIG, path(pts), { color: DOT, r }));
  const dots = {
    sig: { old: tw.old.map((p) => mkDots(p)), new: tw.new.map((p) => mkDots(p)) },
    cmdNew: mkDots(n485Pts),
    hs: Object.fromEntries(Object.entries(hsPts).map(([k, p]) => [k, mkDots(p)])),
    vc: Object.fromEntries(Object.entries(vcPts).map(([k, p]) => [k, mkDots(p)])),
  };

  // ---------- ⑤ vfd 节能效益的特效（2026-11-13 用户：只是镜头放过去看不出发生了啥；照 01 a3）----------
  //   光点：原来的浅绿小点在白背景上看不见，⑤ 换成深绿（温度读数）/ 橙色（FQ24 下发）、大一号、4 个一串；变频器小屏：贴在变频器正面外面（按外框算，不找模型里的零件）
  const FXC = { sig: "#16a34a", cmd: "#f97316" };
  const fxDots = (pts, color, r = 0.045, n = 4) => Array.from({ length: n }, () => pulse(SIG, path(pts), { color, r }));
  const vfx = {
    sig: { old: tw.old.map((p) => fxDots(p, FXC.sig, 0.07)), new: tw.new.map((p) => fxDots(p, FXC.sig, 0.07)) }, // 第一站是远景，光点要大
    cmdNew: fxDots(n485Pts, FXC.cmd, 0.05), // vfd / plant 方式二：NB → 桥架 → CC
    cmdOld: {}, // kind → 柜里那段 485 线上的光点（线按模型外框画好以后再建，build485）
    cmdNbFixed: Array.from({ length: 4 }, () => pulse(NBS.fixed.inside, path(NB485F), { color: FXC.cmd, r: 0.016 })), // fixed 方式二：NB 里
    hs: Object.fromEntries(Object.entries(hsPts).map(([kk, p]) => [kk, fxDots(p, FXC.cmd, 0.05)])), // plant：FQ31 → 热源
    vc: Object.fromEntries(Object.entries(vcPts).map(([kk, p]) => [kk, fxDots(p, FXC.cmd, 0.05)])), // valve：FQ71A → 调节阀
    lcd: null, lcdTries: 0, lcdFixed: {}, // 原有两台变频器的小屏；fixed 新装变频器的小屏（old / new）
    fixTag: { old: X.tag(I, "", [VFD_X[0] + 0.06, VFD_Y + 0.33, 0.12], TG), new: X.tag(NBS.fixed.inside, "", [-0.02, 0.69, 0.12], TG) }, // fixed 新装变频器的读数牌（箱里产品的名字牌在 ⑤ 里不出）
    // FQ24 / FQ31 / FQ71A 旁的橙牌（每种方案、每种装法一块；方式一 vfd / fixed 放在 FQ24 右边空导轨上，plant / valve 放柜子下面）
    say: Object.fromEntries(Object.keys(KINDS).map((kk) => [kk, { old: X.tag(I, "", kk === "vfd" || kk === "fixed" ? [0.24, 0.2, 0.16] : [0.05, -0.12, 0.16], `${TG} tag-cmd`), new: X.tag(NBS[kk].inside, "", [0.05, -0.1, 0.14], `${TG} tag-cmd`) }])),
  };
  const LCD_FONT = '"PingFang SC", "Microsoft YaHei", sans-serif';
  const lcd = (parent, w, h, at) => {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = Math.round((256 * h) / w);
    const c = cv.getContext("2d");
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    mesh.position.set(...at);
    mesh.visible = false;
    parent.add(mesh);
    let last = null;
    const set = (big) => {
      if (big === last) return;
      last = big;
      c.fillStyle = "#0b2417";
      c.fillRect(0, 0, cv.width, cv.height);
      c.fillStyle = "#86ffa8";
      c.textBaseline = "middle";
      c.textAlign = "right";
      c.font = `bold ${cv.height * 0.62}px Menlo, Consolas, monospace`;
      c.fillText(big, cv.width * 0.78, cv.height * 0.54);
      c.textAlign = "left";
      c.font = `bold ${cv.height * 0.34}px ${LCD_FONT}`;
      c.fillText("Hz", cv.width * 0.8, cv.height * 0.62);
      map.needsUpdate = true;
    };
    set("50.00");
    return Object.assign(set, { mesh });
  };
  const ensureLcd = () => {
    if (vfx.lcd || vfx.lcdTries > 120) return;
    vfx.lcdTries++;
    const bs = vfdG.children.map(boxIn);
    if (bs.some((b) => !b)) return; // 模型还没加载完，下一帧再试
    vfx.lcd = bs.map((b) => lcdOn(I, b));
  };
  const lcdOn = (parent, b) => { const w = (b.max.x - b.min.x) * 0.62; return lcd(parent, w, w * 0.4, [(b.min.x + b.max.x) / 2, b.min.y + (b.max.y - b.min.y) * 0.74, b.max.z + 0.004]); }; // b：变频器在 parent 里的外框
  const ensureLcdFixed = () => { // fixed 新装的变频器（件落到位后的外框，模型没加载完就下一帧再试）
    for (const wk of ["old", "new"]) {
      if (vfx.lcdFixed[wk]) continue;
      const b = finalBox(fits.fixed[wk].vfd);
      if (b) vfx.lcdFixed[wk] = lcdOn(wk === "old" ? I : NBS.fixed.inside, b);
    }
  };

  // 长线发光（照 01 a3：又长又细的线，光点跑在上面拉远了看不出，叠一根一闪一闪的亮色线）：⑤ 信号走的那一段起亮到这一站结束；④ 拉这根线的那一步也亮（绿色）
  const GLOWM = { sig: new THREE.MeshBasicMaterial({ color: "#19c95b", transparent: true, opacity: 0.9, toneMapped: false }), cmd: new THREE.MeshBasicMaterial({ color: "#ff7a00", transparent: true, opacity: 0.9, toneMapped: false }) };
  const GLOW_ON = new Map(); // 发光线 → 这一帧亮不亮 / 用哪种颜色（tick 里填）
  const glowLine = (pts) => {
    const m = pipe(world, pts, 0.016, GREEN); // 比线（0.007）粗一倍多，白墙前也看得清
    m.material = GLOWM.sig;
    m.userData.lib = MS;
    item(() => !!GLOW_ON.get(m), MS, m);
    return m;
  };
  const glow = {
    tw: { old: tw.old.map(glowLine), new: tw.new.map(glowLine) },
    n485: glowLine(n485Pts),
    hs: Object.fromEntries(Object.entries(hsPts).map(([kk, p]) => [kk, glowLine(p)])),
    vc: Object.fromEntries(Object.entries(vcPts).map(([kk, p]) => [kk, glowLine(p)])),
  };

  // ---------- 镜头 ----------
  const bxCC = (up = 0) => union(box3([S.cc.x - CCD.w / 2 - 0.05, S.cc.y - 0.05, WZ], [S.cc.x + CCD.w / 2 + 0.05, S.cc.y + CCD.h + up, WZ + CCD.d + 0.05]));
  const bxNB = (up = 0) => box3([S.nb.x - NBD.w / 2 - 0.05, S.nb.y - 0.05, WZ], [S.nb.x + NBD.w / 2 + 0.05, S.nb.y + NBD.h + up, WZ + NBD.d + 0.05]);
  const senBox = () => union(...SEN.map((s) => ptBox(s.g.position.toArray(), 0.45)));
  const pumpBox = () => box3(...S.pumpsBox);
  VIEW.pb1 = () => ({ box: box3(...S.b1), dir: [0.22, 0.38, 1] });
  VIEW.ppump = () => ({ box: union(pumpBox(), senBox()), dir: [0.3, 0.3, 1] });
  VIEW.pcc = () => ({ box: bxCC(0.1), dir: [0.08, 0.1, 1] });
  VIEW.pccR = () => ({ box: union(bxCC(0.5), ptBox([S.cc.x - 0.9, S.cc.y + 0.6, WZ + 0.3], 0.2)), dir: [0.08, 0.1, 1] });
  VIEW.pnb = () => ({ box: bxNB(0.1), dir: [0.06, 0.1, 1] });
  VIEW.pboth = () => ({ box: union(bxCC(0.5), bxNB(0.5)), dir: [0.1, 0.12, 1] });
  VIEW.psen = () => ({ box: senBox(), dir: [0.3, 0.3, 1] });
  VIEW.pwire = () => ({ box: union(senBox(), bxCC(0.2), bxNB(0.2), box3([S.sup.at[0] - 0.3, S.trayY - 0.2, WZ], [S.nb.x + 0.5, S.trayY + 0.2, S.trayZ + 0.2])), dir: [0.2, 0.25, 1] });
  VIEW.pheat = () => ({ box: union(box3(...S.heatBox[metaOf()?.heat ?? "boiler"]), bxCC(0.2), bxNB(0.2)), dir: [0.2, 0.3, 1] });
  VIEW.prooms = () => ({ box: box3(...S.roomsBox), dir: [0.15, 0.2, 1] });
  VIEW.pvalve = () => ({ box: union(box3(...S.valveBox), bxCC(0.2), bxNB(0.2)), dir: [0.2, 0.3, 1] });
  // ⑤ vfd 第二站：方式一拉近到变频器 + FQ24（看得清小屏）；方式二框住两个箱子和上面的桥架（FQ24 → 变频器的线走桥架）
  VIEW.pccFx = () => ({ box: box3([S.cc.x - 0.3, S.cc.y + 0.02, WZ], [S.cc.x + 0.3, S.cc.y + 0.82, WZ + CCD.d + 0.05]), dir: S.fxDir ?? [0.06, 0.08, 1] }); // S.fxDir：柜子前面有管子挡着的场景（14）从上往下看
  VIEW.pbothFx = () => ({ box: union(bxCC(0.1), bxNB(0.1), box3([Math.min(S.cc.x, S.nb.x) - 0.3, S.trayY - 0.1, WZ], [Math.max(S.cc.x, S.nb.x) + 0.3, S.trayY + 0.1, S.trayZ + 0.1])), dir: S.fxDir ?? [0.08, 0.1, 1] });
  // 全景（2026-11-17 用户：镜头少动、别来回跑——平时停在全景，走线、管路、水流、光点都在全景里看；只有看箱子里面、管子上的小件才聚焦过去，看完拉回全景）：
  //   框住这条方案在机房里用到的东西：总管和温度传感器、水泵、原有配电柜和新箱子、桥架；plant 再带上热源，valve 再带上热力入口的调节阀
  VIEW.pall = () => {
    const k = metaOf()?.kind;
    const parts = [pumpBox(), senBox(), bxCC(0.5), bxNB(0.5), box3([Math.min(S.sup.at[0], S.cc.x, S.nb.x) - 0.3, S.trayY - 0.2, WZ], [Math.max(S.cc.x, S.nb.x) + 0.5, S.trayY + 0.2, S.trayZ + 0.2])];
    if (k === "plant") parts.push(box3(...S.heatBox[metaOf()?.heat ?? "boiler"]));
    if (k === "valve") parts.push(box3(...S.valveBox));
    return { box: union(...parts), dir: [0.2, 0.32, 1] };
  };
  VIEW.pfxP = () => ({ box: union(box3(...S.b1), ptBox(CLOUD_AT, 0.6)), dir: [0.22, 0.38, 1] });
  VIEW.pfxR = () => ({ box: S.fxRoomsOnly ? union(box3(...S.roomsBox), ptBox(CLOUD_AT, 0.6)) : union(box3(...S.roomsBox), box3(...S.b1), ptBox(CLOUD_AT, 0.6)), dir: [0.2, 0.3, 1] }); // fxRoomsOnly：楼高的场景（14 号 4 层）只框房间和云，连 B1 一起框镜头太远、牌子叠成一团（11-13 用户）

  // ---------- 每种方案的文字和步骤 ----------
  // 温度传感器在全景里装（2026-11-17 用户：全景就固定一个镜头，不用为了把传感器摆在画面中间再挪镜头）
  const sensorSteps = (doors) => [
    { text: `${S.sup.name}总管顶上开孔，插入式装一支温度传感器（进水）`, show: ["t1"], cam: "pall", doors },
    { text: `${S.ret.name}总管上同样装一支（回水）；一个水系统一套 = 进、回各 1 支`, show: ["t2"], cam: "pall", doors },
  ];
  // 安装步骤（2026-11-17 用户：镜头别来回跳——平时全景，到箱子 / 管子上的小件才聚焦，看完拉回全景）：
  //   同一个地方的几步排在一起、镜头不动：先在柜子 / 箱子里装好、接好（聚焦柜子），再到总管上装温度传感器（聚焦管子），
  //   拉信号线、接热源 / 调节阀、调试都在全景里看（cam: "pall"）；接电从旁边柜子引线、挂空箱子这种在墙上看得见的也放全景
  const stepsOf = (k, way) => {
    const old = way === "old", d = old ? ["pcc"] : ["pnb"], box = old ? "原有水泵配电柜" : NB_PLATE[k][1];
    const S1 = old
      ? [...(k === "fixed" ? [
          { text: "断电，打开客户原有的水泵配电柜，拆掉 1# 泵原来的工频启动器（接触器 + 热继电器）", show: ["rm"], cam: "pcc", doors: ["pcc"] },
          { text: "原位装一台变频器（常用水泵对应一个，2# 备用泵不换）：进线接原来的分路开关，出线接原来那根电机线", show: ["vfd"], cam: "pcc", doors: ["pcc"] },
        ] : []),
        { text: `下排空着的导轨上卡 ${KINDS[k].inBox.join("、")} 和一个 75W开关电源，不另加箱子、不贴飞奕标`, show: ["fq"], cam: "pcc", doors: ["pcc"] }]
      : [{ text: `原有配电柜旁边的预留位挂一个新的${NB_PLATE[k][1]}（门上贴飞奕标），先挂空箱子`, show: ["box"], cam: "pall", doors: [] },
        { text: `打开新箱子，往里装 ${[...(k === "fixed" ? ["变频器（1# 泵）"] : []), ...KINDS[k].inBox].join("、")} 和一个 75W开关电源`, show: ["fq"], cam: "pnb", doors: ["pnb"] }];
    const sig = { text: `两支温度传感器的信号线沿桥架拉到${box}，接到 ${k === "valve" ? "FQ71A" : "FQ24"}`, show: ["tw"], cam: "pall", doors: d };
    const w485 = k === "valve" ? null : old
      ? { text: k === "fixed" ? "接 485 线：FQ24 → 新装的变频器（柜里一段短线）" : "接 485 线：FQ24 在柜里手拉手接两台原有变频器的 485 口", show: ["w485"], cam: "pcc", doors: ["pcc"] }
      : k === "fixed"
        ? { text: "接线：FQ24 → 箱里的变频器（485）；原有配电柜里 1# 那一路电源引到新柜，新柜出线改接 1# 泵电机，原来的启动回路停用", show: ["w485", "feed"], cam: "pall", doors: ["pnb", "pcc"] }
        : { text: "接 485 线：新箱子里的 FQ24 → 沿桥架 → 原有配电柜里两台变频器的 485 口", show: ["w485"], cam: "pall", doors: ["pnb", "pcc"] };
    const extra = k === "plant"
      ? [{ text: `FQ31 的线沿桥架拉到${"热源"}控制面板，读运行 / 故障、给启停和出水设定（每台锅炉一个）`, show: ["hs"], cam: "pall", doors: d },
        ...ROOMS.map((r, i) => ({ text: `${r.name}：后墙离地 1.5 m 装一台 4G 温湿度，插 220V 插座（适配器转 24V）（每个典型房间一个）`, show: [r.key, `${r.key}p`], cam: "prooms", doors: d }))]
      : k === "valve" ? [{ text: "FQ71A 的控制线沿桥架拉到热力入口的调节阀执行器（客户原有的阀，不换）", show: ["vc"], cam: "pall", doors: d }] : [];
    const pw = { text: old ? "接电：开关电源接柜里原有的 220V（断路器下口），转 24V 给我们的产品" : "接电：从旁边原有配电柜引一路 220V 到新箱子，接开关电源、转 24V", show: ["pw"], cam: old ? "pcc" : "pall", doors: d };
    const last = k === "plant" || k === "valve"
      ? { text: k === "plant" ? "通电上云：FQ31、4G 温湿度经 4G，FQ11 经网络，都连到飞奕云平台；FQ11 统一调度热源和水泵" : "通电上云：FQ71A 经 4G 连到飞奕云平台", show: ["cloud"], cam: k === "plant" ? "pfxR" : "pfxP", doors: d }
      : { text: "通电调试：FQ24 读进、回水温差，在本地调变频器频率（单控，不用上云）", show: ["go"], cam: "pall", doors: d };
    // 柜子 / 箱子里的几步 → 总管上的温度传感器 → 全景里拉线、接热源 / 调节阀 → 接电 → 通电（2026-11-19 技术：永远先接线再上电，接电放在所有线接完之后）
    return [...S1, ...(w485 ? [w485] : []), ...sensorSteps(d), sig, ...extra, pw, last];
  };
  const PRESET = {
    vfd: { old: "客户原有的水泵配电柜里，两台变频器管着 1#、2# 循环泵，自带 485 口；下排导轨空着、柜里有 220V；供、回水总管上有位置装温度传感器。", new: "客户原有的水泵配电柜里两台变频器自带 485 口；柜子旁边的后墙上有位置挂一个新箱子，220V 从原有配电柜引；供、回水总管上有位置装温度传感器。" },
    fixed: { old: "客户原有的水泵配电柜里是两套工频启动器（接触器 + 热继电器），泵一开就是 50 Hz 满转；下排导轨空着、柜里有 220V；总管上有位置装温度传感器。", new: "客户原有的水泵配电柜里是两套工频启动器；柜子旁边的后墙上有位置挂一个新的变频控制柜，电源从原有配电柜引；总管上有位置装温度传感器。" },
    plant: { old: "已有：水泵配电柜里两台变频器（485 口）、下排导轨空着；热源控制面板有通讯 / 干接点；办公室有 220V 插座；总管上有位置装温度传感器。", new: "已有：水泵配电柜里两台变频器（485 口）；柜子旁边的后墙上有位置挂一个新的机房群控箱；热源控制面板有通讯 / 干接点；办公室有 220V 插座。" },
    valve: { old: "已有：热力入口的电动调节阀（客户原有，按流量计费才管得上）；后墙上的配电柜下排导轨空着、有 220V；总管上有位置装温度传感器。", new: "已有：热力入口的电动调节阀（客户原有）；配电柜旁边的后墙上有位置挂一个新的阀门控制箱，220V 从原有配电柜引。" },
  };
  const RECO = {
    vfd: (o) => `FQ24 × 1（每 2 台水泵一个）+ 温度传感器 × 2（进、回水，每个水系统一套）；FQ24 和 75W开关电源${o ? "直接装进客户原有的水泵配电柜，不另加箱子" : "装进新加的飞奕水泵控制箱"}。`,
    fixed: (o) => `变频器 × 1（常用水泵对应一个，2# 备用不换）+ FQ24 × 1（每 2 台水泵一个）+ 温度传感器 × 2；${o ? "变频器换掉 1# 泵原来的工频启动器，FQ24 装进原有配电柜下排" : "都装进新加的飞奕变频控制柜，原有配电柜里 1# 那一路停用"}。`,
    plant: (o) => `FQ11 × 1（每 800 个点一个）+ FQ31 × 1（每台锅炉一个）+ FQ24 × 1 + 温度传感器 × 2 + 典型房间 4G 温湿度 × ${ROOMS.length}；FQ11、FQ31、FQ24 和 75W开关电源${o ? "装进客户原有的水泵配电柜" : "装进新加的飞奕机房群控箱"}。`,
    valve: (o) => `FQ71A × 1（每 1 台阀门一个）+ 温度传感器 × 2（进、回水）；FQ71A 和 75W开关电源${o ? "装进客户原有的配电柜" : "装进新加的飞奕阀门控制箱"}，控制原有的热量调节阀。`,
  };
  const BEFORE = {
    vfd: (h) => `循环泵配了变频器，却一直 50 Hz 满转；供回水温差只有 3 ℃，水送多了。`,
    fixed: (h) => `循环泵是定频的，一开就 50 Hz 满转；供回水温差只有 3 ℃，水送多了。`,
    plant: (h) => `${h.name}、循环泵各管各的：出水常年 50 ℃、泵一直 50 Hz，办公室已经 22.5 ℃ 偏热，没人统一调。`,
    valve: (h) => `热力入口的调节阀常年开在 80 % 不动：天暖了楼里照样进那么多市政热水，按流量计费的白交热费。`,
  };
  const FX = {
    vfd: (w) => `温度传感器测到温差只有 3 ℃ → ${w}里的 FQ24 在本地把变频器 50 → 40 Hz → 循环泵转慢、温差回到 5 ℃，水泵少用电。`,
    fixed: (w) => `新装的变频器让 1# 泵不再满转：温差只有 3 ℃ → FQ24 把频率 50 → 40 Hz → 温差回到 5 ℃，水泵少用电。`,
    plant: (w) => `房间温度、供回水温度都上云 → FQ11 统一调度：FQ31 让热源出水 50 → 45 ℃，FQ24 让循环泵 50 → 42 Hz → 热源、水泵一起少出力。`,
    valve: (w) => `供回水温度上云 → 云平台下发 → FQ71A 把热量调节阀从 80 % 关到 62 % → 楼里不过热，少用市政热量。`,
  };
  const SIX = {
    vfd: (w) => `点 − / + 改水泵台数、水系统个数：FQ24（每 2 台水泵一个）、温度传感器（每个水系统进、回各 1 支）跟着变，清单跟着变。`,
    fixed: (w) => `点 − / + 改水泵台数、常用水泵台数、水系统个数：变频器（常用泵每台一个）、FQ24、温度传感器跟着变，清单跟着变。`,
    plant: (w) => `点 − / + 改项目点位数、锅炉台数、典型房间数、水泵台数、水系统个数：每样产品按原文的配套原则跟着变，清单跟着变。`,
    valve: (w) => `点 − / + 改阀门台数、水系统个数：FQ71A（每 1 台阀门一个）、温度传感器跟着变，清单跟着变。`,
  };
  const CALC = {
    vfd: [{ key: "pumps", label: "水泵台数（带变频器）", def: 2, min: 1, max: 20 }, { key: "systems", label: "水系统个数", def: 1, min: 1, max: 6 }],
    fixed: [{ key: "pumps", label: "水泵台数（含备用）", def: 2, min: 1, max: 20 }, { key: "duty", label: "常用水泵台数", def: 1, min: 1, max: 20 }, { key: "systems", label: "水系统个数", def: 1, min: 1, max: 6 }],
    plant: [{ key: "points", label: "点位数（项目估算）", def: 300, min: 100, max: 9900, step: 100 }, { key: "boilers", label: "锅炉台数", def: 1, min: 1, max: 10 }, { key: "rooms", label: "典型房间数", def: 2, min: 1, max: 20 }, { key: "pumps", label: "水泵台数（带变频器）", def: 2, min: 1, max: 20 }, { key: "systems", label: "水系统个数", def: 1, min: 1, max: 6 }],
    valve: [{ key: "valves", label: "阀门台数", def: 1, min: 1, max: 10 }, { key: "systems", label: "水系统个数", def: 1, min: 1, max: 6 }],
  };
  const PSU_NOTE = "装我们产品的箱子一个箱子配一个（220V 转 24V）";
  const PSU_ROW = ["75W开关电源", 1, PSU_NOTE];
  const BOM = {
    vfd: (v, way) => { const n = Math.ceil(v.pumps / 2); return [["FQ24", n, `每 2 台水泵一个（${way === "new" ? "装进新加的飞奕水泵控制箱" : "装进客户原有的水泵配电柜"}）`], ["温度传感器", v.systems * 2, "进回水温度 + 变送器：每个水系统一套（进、回各 1 支）"], PSU_ROW]; },
    fixed: (v, way) => { const duty = Math.min(v.duty, v.pumps), n = Math.ceil(duty / 2); return [["FQ24", n, "每 2 台水泵一个"], ["变频器", duty, way === "new" ? "常用水泵对应一个（装进新加的飞奕变频控制柜）" : "常用水泵对应一个（换掉原有配电柜里的工频启动器）"], ["温度传感器", v.systems * 2, "进回水温度 + 变送器：每个水系统一套（进、回各 1 支）"], PSU_ROW]; },
    plant: (v, way) => { const fq11 = Math.ceil(v.points / 800), fq24 = Math.ceil(v.pumps / 2); return [["FQ11", fq11, "每个项目每 800 个点一个"], ["FQ31", v.boilers, "每台锅炉一个"], ["4G温湿度", v.rooms, "每个典型房间装一个"], ["FQ24", fq24, "每 2 台水泵一个"], ["温度传感器", v.systems * 2, "进回水温度 + 变送器：每个水系统一套（进、回各 1 支）"], PSU_ROW]; },
    valve: (v, way) => [["FQ71A", v.valves, `每 1 台阀门一个（${way === "new" ? "装进新加的飞奕阀门控制箱" : "装进客户原有的配电柜"}）`], ["温度传感器", v.systems * 2, "进回水温度 + 变送器：每个水系统一套（进、回各 1 支）"], PSU_ROW],
  };
  const ROLES = {
    FQ24: "接变频器 485 口，按进、回水温差调水泵频率；每 2 台水泵一个",
    "温度传感器": "测进、回水温度（温度 + 变送器）；每个水系统一套",
    "变频器": "让定频水泵能调转速；常用水泵对应一个",
    FQ11: "群控主控器：把热源、水泵、房间的数据汇到一起，统一调度；每 800 个点一个",
    FQ31: "接热源控制面板，读运行 / 故障、给启停和出水设定，自带 4G；每台锅炉一个",
    "4G温湿度": "装在典型房间，测实际温湿度，4G 直接上云（插 220V 插座，适配器转 24V）",
    FQ71A: "驱动原有的热量调节阀开大 / 关小，检测阀门有没有动作到位；每 1 台阀门一个",
  };
  const ITEM = { vfd: "水泵", fixed: "水泵", plant: "机房", valve: "市政供热" };
  // 节能效益动画的时间线（秒）
  const TL = {
    // 2026-11-13 用户：原来太快、而且只是镜头挪过去看不出发生了啥 → 照 01 a3 加特效（开柜门、光点加大、橙色指令牌、变频器小屏、读数连续变）；
    //   出字的地方每行字从镜头到位起至少停 2 秒（镜头飞一次 1.1 秒），没读完不能消失 / 变掉。
    // vfd / fixed 三站：
    //   ① 温差 → FQ24 0～5.4：温差牌红色「偏小」，光点 0.9～3.0 从传感器跑进柜子，3.0 起 FQ24 旁出「收到：温差偏小」（停 2.4 秒）
    //   ② 变频器降频 5.4～12.2（镜头 6.5 到位）：柜门开着，FQ24 → 变频器橙色光点 6.8～8.2 + 指令牌（停 5.4 秒）；变频器小屏和牌子 8.2～10.2 从 50 降到 40 Hz（「降频中」2 秒），降完再停 2 秒
    //   ③ 循环泵转慢 12.2 起（镜头 13.3 到位，「满转」先停 1.3 秒）：14.6～16.6 泵的频率、功率连续降、水流变慢；15.0～17.0 温差 3 → 5 ℃（红牌退掉）；17.0 出「约省 10%」，之后一直留着
    vfd: { s: [5.4, 12.2], sig: [0.9, 3.0], say: 3.0, cmd: [6.8, 8.2], hzR: [8.2, 10.2], slow: [14.6, 16.6], dtR: [15.0, 17.0], kw: 17.0, dur: 18.2 },
    fixed: { s: [5.4, 12.2], sig: [0.9, 3.0], say: 3.0, cmd: [6.8, 8.2], hzR: [8.2, 10.2], slow: [14.6, 16.6], dtR: [15.0, 17.0], kw: 17.0, dur: 18.2 },
    // plant 四站：① 房间、温度 → 云平台 0～6.6（房间牌红色「偏热」；上云 1.0～3.4，云平台说话 3.4 起停 3.2 秒，下发 4.6～6.0）
    //   ② FQ31 调低热源出水 6.6～13.4（镜头 7.7 到位）：FQ31 → 热源橙色光点 8.0～9.4 + 指令牌；热源出水 9.4～11.4 从 50 降到 45 ℃（「调低中」2 秒），降完再停 2 秒
    //   ③ FQ24 让水泵降频 13.4～20.2（镜头 14.5 到位）：FQ24 → 变频器 14.8～16.2 + 指令牌；16.2～18.2 从 50 降到 42 Hz，降完再停 2 秒
    //   ④ 循环泵转慢 20.2 起（镜头 21.3 到位）：22.6～24.6 泵转慢；24.6 出「机房约省 20%」
    plant: { s: [6.6, 13.4, 20.2], room: 0.3, up: [1.0, 3.4], sig: [1.0, 3.0], say: 3.4, dn: [4.6, 6.0], hs: [8.0, 9.4], heatR: [9.4, 11.4], cmd: [14.8, 16.2], hzR: [16.2, 18.2], slow: [22.6, 24.6], kw: 24.6, dur: 25.8 },
    // valve 两站：① 温度 → 云平台 → FQ71A 0～6.6（光点、上云 1.0～3.4，云平台说话 3.4 起，下发 4.6～6.0）
    //   ② 调节阀关小 6.6 起（镜头 7.7 到位）：FQ71A → 阀 8.0～9.6 + 指令牌；开度 9.6～11.6 从 80 % 关到 62 %（「关小中」2 秒）；11.6 出结论
    valve: { s: [6.6], sig: [1.0, 3.0], up: [1.0, 3.4], say: 3.4, dn: [4.6, 6.0], vc: [8.0, 9.6], open: [9.6, 11.6], kw: 11.6, dur: 12.8 },
  };
  const TOURS = {
    // 2026-11-17：线上的光点、水泵转慢、热源出水在全景里看（pall），只有看柜里的变频器小屏才聚焦，看完拉回全景
    // say：③「▶ 演示原理」每一步讲解条上的一句话（2026-11-19 跟 01 第 2 条看齐，短句、说清从哪到哪；数字和画面牌子上的一致）
    vfd: (o, h) => [{ label: "温差 → FQ24", say: `温度传感器测到供、回水温差只有 3 ℃：水送多了，信号沿桥架送到${o ? "原有配电柜" : "新箱子"}里的 FQ24`, cam: "pall", hold: TL.vfd.s[0] },
      { label: "变频器降频", say: "FQ24 经 485 告诉变频器：1# 循环泵从 50 Hz 降到 40 Hz", cam: o ? "pccFx" : "pbothFx", hold: TL.vfd.s[1] - TL.vfd.s[0] },
      { label: "循环泵转慢", say: "循环泵转慢，温差回到 5 ℃，楼里照样够暖 → 水泵自己省约 10%", cam: "pall" }],
    fixed: (o, h) => [{ label: "温差 → FQ24", say: `温度传感器测到供、回水温差只有 3 ℃：水送多了，信号沿桥架送到${o ? "原有配电柜" : "新变频柜"}里的 FQ24`, cam: "pall", hold: TL.fixed.s[0] },
      { label: "新装的变频器降频", say: "FQ24 经 485 告诉新装的变频器：1# 循环泵从 50 Hz 降到 40 Hz", cam: o ? "pccFx" : "pnb", hold: TL.fixed.s[1] - TL.fixed.s[0] },
      { label: "循环泵转慢", say: "循环泵转慢，温差回到 5 ℃，楼里照样够暖 → 水泵自己省约 10%", cam: "pall" }],
    plant: (o, h) => [{ label: "房间、温度 → 云平台", say: "典型房间的 4G 温湿度把室温报上云：房间已经偏热，云平台算出热源、水泵都能少出力", cam: "pfxR", hold: TL.plant.s[0] },
      { label: "FQ31 调低热源出水", say: `云平台发指令给 FQ31：${h.name}出水从 50 ℃ 调低到 45 ℃`, cam: "pall", hold: TL.plant.s[1] - TL.plant.s[0] },
      { label: "FQ24 让水泵降频", say: "云平台发指令给 FQ24：经 485 让变频器把 1# 循环泵从 50 Hz 降到 42 Hz", cam: o ? "pccFx" : "pbothFx", hold: TL.plant.s[2] - TL.plant.s[1] },
      { label: "循环泵转慢", say: `热源、水泵一起少出力，房间照样够暖 → 机房约省 20%（${h.less}）`, cam: "pall" }],
    valve: (o, h) => [{ label: "温度 → 云平台 → FQ71A", say: "供、回水温度经 4G 上云：楼里不缺热，云平台把「关小调节阀」发给 FQ71A", cam: "pfxP", hold: TL.valve.s[0] },
      { label: "调节阀关小", say: "FQ71A 让热量调节阀从 80 % 关到 62 %：楼里不过热，按流量计费的少交热费", cam: "pall" }],
  };
  const makePlan = (meta) => {
    const k = meta.kind, h = HEATS[meta.heat];
    const way = (key, name, o) => ({
      key, name,
      stages: {
        2: { say: PRESET[k][key], keys: ["pre", o ? "oSpot" : "nSpot"], doors: o ? [] : [], tour: [{ label: "总管和水泵", cam: "pall", hold: 3.0 }, { label: o ? "原有配电柜 · 空位" : "后墙 · 预留位", cam: o ? "pcc" : "pall" }] },
        3: { say: RECO[k](o), keys: ["fq", "vfd", "rm", "box", "t1", "t2", "tw", "w485", "feed", "hs", "vc", "pw", "cloud", "go", ...ROOMS.flatMap((r) => [r.key, `${r.key}p`]), "rule", "tbd"], doors: [o ? "pcc" : "pnb"], tour: [{ label: "总管 · 温度传感器", cam: "pall", hold: 3.0 }, { label: o ? "原有配电柜里" : "新加的飞奕箱", cam: o ? "pccR" : "pnb" }, ...(k === "plant" ? [{ label: "典型房间", cam: "prooms" }] : [])] },
        4: { say: `跟着「下一步」一步步装：${o ? "先在原有配电柜里装好" : "先挂新箱子、往箱里装"}，再装温度传感器、拉线；线都接完了再接电，最后通电${k === "plant" || k === "valve" ? "上云" : "调试"}。` },
        5: { say: FX[k](o ? "原有配电柜" : "新箱子"), doors: o ? ["pcc"] : k === "valve" ? ["pnb"] : ["pnb", "pcc"], tour: TOURS[k](o, h) }, // 柜门开着看箱里的产品、变频器
        6: { say: SIX[k](), doors: [o ? "pcc" : "pnb"] },
      },
      steps: stepsOf(k, key),
      fx: { text: FX[k](o ? "原有配电柜" : "新箱子"), dur: TL[k].dur },
    });
    return {
      v2: true, mode: meta.mode, heat: meta.heat, kind: k,
      // 镜头规则（plan-library.js 的 fly）：home 是全景；pano 里的都算远景，其余是聚焦。安装、节能效益里从一处聚焦换到另一处聚焦，先拉回全景再过去
      home: "pall", pano: ["pall", "pfxP", "pfxR"],
      item: k === "plant" ? `${h.name.split(" ")[0]}和水泵` : ITEM[k],
      cloudAt: CLOUD_AT,
      roles: Object.fromEntries(meta.products.map((p) => [p, ROLES[p]])),
      stages: {
        1: { say: BEFORE[k](h), keys: ["before"], doors: [], cam: "pall", quiet: true, tour: [{ label: "机房", cam: "pall", hold: 3.2 }, { label: k === "valve" ? "热力入口 · 调节阀" : "循环泵", cam: "pall" }] },
        2: { keys: ["pre"], doors: [], cam: "pall", quiet: true },
        3: { keys: [], doors: [], cam: "pall", quiet: true },
        4: { say: "跟着「下一步」一步步装。", quiet: true, cloudScale: 1.6 },
        5: { keys: ["cloud"], doors: [], cam: "pfxP", fx: true, quiet: true, cloudScale: 1.6 },
        6: { keys: ["cloud"], doors: [], cam: "pboth", quiet: true, cloudScale: 1.6 },
      },
      ways: [way("old", "原有柜子里加装", true), way("new", k === "fixed" ? "新加变频柜" : "新加飞奕箱", false)],
      fx: { text: "", dur: TL[k].dur },
      calc: CALC[k].map((c) => ({ ...c, cam: "pboth" })),
      bom: BOM[k],
    };
  };

  // ---------- 每帧 ----------
  let lastT = 0, TT = 0, flow = 1;
  const wasOpen = { cc: null, nb: null };
  function tick(dt, mode) {
    const on = onPlan() && MS.includes(mode);
    const m = metaOf(), k = m?.kind, fx = on && LIB.fx, t = fx ? LIB.fxT : 0, tl = TL[k] ?? TL.vfd, s4 = LIB.stage === 4, st = LIB.stage;
    TT += dt;
    const h = H();
    // 时间倒回（再放一遍 / 往回翻一站）由播放条自己切站，这里不用管（2026-11-17 起节能效益一站一站点着看）
    lastT = t;
    // ② 方式一：第 2 站开 CC 的门看空位
    const wantCC = on && st === 2 && isOld() ? tourI() === 1 : null;
    if (wantCC !== null && wantCC !== wasOpen.cc) X.toggle(CC, wantCC);
    wasOpen.cc = wantCC;
    // NB 门：doors 里写的 pnb → 当前方案那一个
    if (on) { const d = LIB.plan?.stages?.[st]?.doors ?? [], sd = s4 ? LIB.plan.steps[window.__lib?.S?.step ?? 0]?.doors ?? [] : d; const want = sd.includes("pnb"); for (const [kk, c] of Object.entries(NBS)) if (c.open !== (want && kk === k)) X.toggle(c, want && kk === k); }
    // 箱里的开关电源、24V 线、名字牌
    for (const [kk, F] of Object.entries(fits)) for (const [wk, f] of Object.entries(F)) {
      const mine = on && kk === k && (wk === "new" ? isNew() : isOld()), inst = mine && (stage6() || has("fq"));
      f.psu.g.visible = inst; f.psu.pw.visible = inst && (stage6() || has("pw"));
      for (const tg of f.tags) hide(tg, !(inst && f.cab.t > 0.85));
      hide(f.psuTag, !(inst && f.cab.t > 0.85 && st !== 3));
      if (inst) setH(f.psuTag, `75W开关电源 · 220V 转 24V`);
    }
    // ---------- ⑤ 节能效益：读数连续变、指令牌（2026-11-13 四种都照单控水泵的做法，时间线见 TL） ----------
    const ramp = (a) => (fx && a ? ease((t - a[0]) / (a[1] - a[0])) : 0);
    const span = (a) => (fx && a && t > a[0] && t < a[1] ? (t - a[0]) / (a[1] - a[0]) : null);
    const hzTo = k === "plant" ? 42 : 40;
    const kV = k === "valve" ? 0 : ramp(tl.hzR), hzV = 50 + (hzTo - 50) * kV, hzNow = Math.round(hzV);
    const hzWord = fx ? (kV <= 0 ? " 满转" : kV < 1 ? " ↓ 降频中" : " ↓") : "";
    // 原有两台变频器的牌（vfd / plant / valve）：⑤ 换成主牌样式（不按距离收起、字看得清）
    vfdTags.forEach((tg) => {
      const cabStop = { vfd: 1, plant: 2 }[k]; // ⑤ 哪一站在看柜子（valve 不看变频器）
      const showIt = on && CC.t > 0.85 && kindIs("vfd", "plant", "valve") && (!fx || tourI() === cabStop);
      hide(tg, !showIt);
      tg.element.classList.toggle("tag-main", !!fx);
      tg.element.classList.toggle("tag-dim", !fx);
      if (showIt) setH(tg, `原有变频器 · 1# <b>${hzNow} Hz</b>${k === "valve" ? "" : hzWord} · 2# 备用`);
    });
    // fixed 新装变频器的读数牌（只在看柜子那一站出）
    for (const [wk, tg] of Object.entries(vfx.fixTag)) {
      const cab = wk === "new" ? NBS.fixed : CC, showIt = on && fx && k === "fixed" && (wk === "new" ? isNew() : isOld()) && tourI() === 1 && cab.t > 0.85;
      hide(tg, !showIt);
      if (showIt) setH(tg, `新装变频器 · 1# 泵 <b>${hzNow} Hz</b>${hzWord}`);
    }
    // 变频器小屏：原有两台（1# 跟着降，2# 备用 0.00）；fixed 新装那台
    if (on && kindIs("vfd", "plant", "valve")) ensureLcd();
    (vfx.lcd ?? []).forEach((l, i) => { l.mesh.visible = on && kindIs("vfd", "plant", "valve") && CC.t > 0.3; if (l.mesh.visible) l(i ? "0.00" : hzV.toFixed(2)); });
    if (on && k === "fixed") ensureLcdFixed();
    for (const [wk, l] of Object.entries(vfx.lcdFixed)) {
      const cab = wk === "new" ? NBS.fixed : CC;
      l.mesh.visible = on && k === "fixed" && (wk === "new" ? isNew() : isOld()) && (st === 3 || st >= 5) && cab.t > 0.3;
      if (l.mesh.visible) l(hzV.toFixed(2));
    }
    // FQ24 / FQ31 / FQ71A 旁的橙牌：每一站各说一句（镜头到位后出，到换站才收）
    const iS = tourI();
    const sayText = () => {
      if (k === "vfd" || k === "fixed") return iS === 0 && t > tl.say ? `FQ24 收到：温差只有 <b>3 ℃</b><br>水送多了 → 要降频` : iS === 1 && t > tl.cmd[0] ? `FQ24 → 485 → ${k === "fixed" ? "新装的变频器" : "变频器"}<br>1# 泵 <b>50 → 40 Hz</b>` : null;
      if (k === "plant") return iS === 1 && t > tl.hs[0] ? `FQ31 收到云平台指令<br>→ ${h.fq31}：出水 <b>50 → 45 ℃</b>` : iS === 2 && t > tl.cmd[0] ? `FQ24 收到云平台指令<br>→ 485 → 变频器：1# 泵 <b>50 → 42 Hz</b>` : null;
      if (k === "valve") return iS === 1 && t > tl.vc[0] ? `FQ71A 收到云平台指令<br>→ 调节阀执行器：开度 <b>80 → 62 %</b>` : null;
      return null;
    };
    const sayNow = on && fx ? sayText() : null;
    for (const [kk, pair] of Object.entries(vfx.say)) for (const [wk, tg] of Object.entries(pair)) {
      const cab = wk === "new" ? NBS[kk] : CC, mine = sayNow && kk === k && (wk === "new" ? isNew() : isOld()) && cab.t > 0.85;
      hide(tg, !mine);
      if (mine) setH(tg, sayNow);
    }
    hide(STOP, !(on && kindIs("fixed") && isNew() && (has("feed") || stage6()) && CC.t > 0.85));
    // 温度传感器读数牌：① ⑤ 显示温度（vfd / fixed：温差 3 → 5 ℃，偏小时回水牌标红；plant：热源出水 50 → 45 ℃）
    const pumpOnly = k === "vfd" || k === "fixed";
    const dT = pumpOnly ? 3 + 2 * ramp(tl.dtR) : 3, kH = k === "plant" ? ramp(tl.heatR) : 0, sup = 50 - 5 * kH;
    SEN.forEach((s, i) => {
      const showIt = on && (stage6() || has(s.key)) && (fx || st === 3 || (s4 && LIB.anim.has(s.key)));
      hide(s.tag, !showIt);
      const low = !!(showIt && fx && i && pumpOnly && dT < 4.5);
      s.tag.element.classList.toggle("tag-alarm", low);
      const B = (v) => (low ? `<b style="color:#c0261b">${v}</b>` : `<b>${v}</b>`); // 红牌上的数字用深红（默认的浅蓝在粉底上看不清）
      if (showIt && fx) setH(s.tag, `${s.name} ${B(`${(i ? sup - dT : sup).toFixed(1)} ℃`)}${i ? ` · 温差 ${B(`${dT.toFixed(1)} ℃`)}${pumpOnly ? ` · ${low ? "偏小，水送多了" : "合适"}` : ""}` : ""}`);
      else if (showIt) setH(s.tag, `温度传感器 · ${s.name}`);
    });
    // 1# 循环泵、热源 / 调节阀的牌
    const kP = ramp(tl.slow);
    flow += ((fx && tl.slow ? 1 - 0.3 * kP : 1) - flow) * (1 - Math.exp(-dt / 0.3));
    LIBFLOW.flow = on ? flow : 1;
    const pShow = on && (st === 1 || (fx && !(k === "plant" && tourI() < 2))) && k !== "valve"; // plant：前两站不出（远景 / 看热源）
    hide(pumpTag, !pShow);
    if (pShow && fx) setH(pumpTag, `1# 循环泵 <b>${Math.round(50 - (50 - hzTo) * kP)} Hz</b> · <b>${(7.5 - 0.7 * kP).toFixed(1)} kW</b>${t > tl.kw ? " ↓ 约 10%" : kP > 0 ? " ↓" : " 满转"}`);
    else if (pShow) setH(pumpTag, `1# 循环泵 <b>50 Hz</b>${st === 1 ? " · 一直满转" : ""}`);
    const hShow = on && (st === 1 || (fx && !(k === "plant" && tourI() === 0))) && (k === "plant" || k === "valve"); // plant 第一站是远景，热源牌和场景自己的锅炉牌叠在一起
    hide(heatTag, !hShow);
    const kO = k === "valve" ? ramp(tl.open) : 0;
    const word = (u, mid) => (fx ? (u <= 0 ? "" : u < 1 ? ` ↓ ${mid}` : " ↓") : "");
    if (hShow) setH(heatTag, k === "valve" ? `热量调节阀开度 <b>${Math.round(80 - 18 * kO)} %</b>${st === 1 ? " · 常年不动" : word(kO, "关小中")}` : `${h.name} · 出水 <b>${fx ? sup.toFixed(1) : 50} ℃</b>${st === 1 ? " · 常年不调" : word(kH, "调低中")}`);
    hide(noteTag, !(on && fx && t > (tl.kw ?? 99)));
    if (on && fx) setH(noteTag, k === "plant" ? `热源、水泵一起少出力 → 机房约省 <b>20%</b>（${h.less}）` : k === "valve" ? `楼里不过热 → <b>少用市政热量</b>（按流量计费的少交热费）` : `水泵自己省约 <b>10%</b>（水泵占供暖用电约 30%）`);
    // ② ③ 的牌
    hide(presetTag, !(on && st === 2 && tourI() === 0));
    if (on && st === 2) setH(presetTag, isOld() ? `<b>客户原有的水泵配电柜</b> · 不贴飞奕标` : `<b>客户原有的水泵配电柜</b> · 旁边有位置挂新箱子`);
    hide(spotTag, !(on && st === 2 && isOld() && tourI() === 1 && CC.t > 0.85));
    hide(spotNTag, !(on && st === 2 && isNew() && tourI() === 1));
    const rule = { vfd: "<b>FQ24 × 1</b> · 每 2 台水泵一个　<b>温度传感器 × 2</b> · 每个水系统一套", fixed: "<b>变频器 × 1</b> · 常用水泵对应一个　<b>FQ24 × 1</b> · 每 2 台水泵一个", plant: "<b>FQ11</b> 每 800 点一个 · <b>FQ31</b> 每台锅炉一个 · <b>FQ24</b> 每 2 台水泵一个", valve: "<b>FQ71A × 1</b> · 每 1 台阀门一个　<b>温度传感器 × 2</b> · 每个水系统一套" }[k];
    hide(ruleTag, !(on && st === 3 && tourI() === 1));
    if (on && st === 3) setH(ruleTag, rule);
    hide(sixTag, !(on && stage6()));
    if (on && stage6()) setH(sixTag, (LIB.plan.bom(LIB.qty, LIB.way) || []).map(([n, q]) => `<b>${n}</b> × ${q}`).join(" · ") + "　（画面里画 2 台泵、1 个箱子）");
    hide(fqNetTag, true || !(on && k === "plant" && (st === 3 ? tourI() === 1 : s4 && LIB.anim.has("cloud"))));
    hide(tbdTag, true || !(on && (st === 3 && tourI() === 0 || (s4 && LIB.anim.has("tw")))));
    if (on) setH(tbdTag, `温度信号线画成接 ${k === "valve" ? "FQ71A" : "FQ24"} · <b>接法待核</b>`);
    // 房间牌（plant）
    ROOMS.forEach((r) => {
      const showIt = on && k === "plant" && (st === 1 || (fx && t > tl.room) || (s4 && LIB.anim.has(r.key)) || (st === 3 && tourI() === 2));
      hide(r.tag, !showIt);
      r.tag.element.classList.toggle("tag-alarm", !!(showIt && fx)); // ⑤ 偏热标红
      if (showIt) setH(r.tag, fx || st === 1 ? `${r.name} ${fx ? `<b style="color:#c0261b">22.5 ℃</b>` : "<b>22.5 ℃</b>"} · 已经偏热` : `4G 温湿度 · ${r.name}`);
    });
    // 云平台说的话
    const sayOn = on && fx && t > tl.say && (k === "plant" || k === "valve");
    hide(cloudTag, !sayOn);
    if (sayOn) { setH(cloudTag, k === "plant" ? "房间已经偏热 → 热源出水调低、水泵降频" : "楼里供暖偏多 → 调节阀关小一点"); }
    // 上云 / 下发
    for (const wk of ["old", "new"]) {
      const mine = on && (wk === "new" ? isNew() : isOld()) && (k === "plant" || k === "valve");
      const upOn = mine && (has("cloud") || stage6()) && (!fx || t < (tl.dn?.[0] ?? 0)) ? 1 : 0;
      links[wk].wv(dt, upOn, X.camera);
      links[wk].up(dt, upOn, X.camera);
      links[wk].dn(dt, mine && fx && tl.dn && t > tl.dn[0] && t < tl.dn[1] ? 1 : 0, X.camera);
    }
    roomLinks.forEach((l) => { const u = on && k === "plant" && (has("cloud") || stage6()) && (!fx || (t > tl.up[0] && t < tl.up[1])) ? 1 : 0; l.wv(dt, u, X.camera); l.up(dt, u, X.camera); });
    // 长线发光：⑤ 这一段信号开始走起亮到换站；④ 拉这根线那一步亮
    buildCords();
    GLOW_ON.clear();
    const lit = (m, c) => m && GLOW_ON.set(m, c);
    const after = (a, stop) => fx && a && t > a[0] && tourI() === stop;
    const wayOf = (o) => (isNew() ? o.new : o.old);
    if (on) {
      if (after(tl.sig, 0)) wayOf(glow.tw).forEach((m) => lit(m, "sig"));
      else if (s4 && LIB.anim.has("tw")) wayOf(glow.tw).forEach((m) => lit(m, "sig"));
      const cmdStop = { vfd: 1, fixed: 1, plant: 2 }[k];
      if (isNew() && kindIs("vfd", "plant") && (after(tl.cmd, cmdStop) || (s4 && LIB.anim.has("w485")))) lit(glow.n485, after(tl.cmd, cmdStop) ? "cmd" : "sig");
      const hk = `${m?.heat}${isNew() ? "new" : "old"}`;
      if (k === "plant" && (after(tl.hs, 1) || (s4 && LIB.anim.has("hs")))) lit(glow.hs[hk], fx ? "cmd" : "sig");
      if (k === "valve" && (after(tl.vc, 1) || (s4 && LIB.anim.has("vc")))) lit(glow.vc[isNew() ? "new" : "old"], fx ? "cmd" : "sig");
    }
    for (const [mm, c] of GLOW_ON) mm.material = GLOWM[c];
    const blink = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(TT * 6)); // 一闪一闪，最暗也看得见
    GLOWM.sig.opacity = GLOWM.cmd.opacity = blink;
    // 光点：④ 安装时在线里来回跑（原来的浅绿小点）；⑤ 换成 vfx 的大光点，按时间线单程
    const loop = (TT % 2.6) / 2.0, lp = (key) => (on && !fx && s4 && LIB.anim.has(key) && loop <= 1 ? loop : null);
    const uS = lp("tw"), uC = k !== "valve" ? lp("w485") : null, uH = k === "plant" ? lp("hs") : null, uV = k === "valve" ? lp("vc") : null;
    for (const wk of ["old", "new"]) dots.sig[wk].forEach((ds) => ds.forEach((f, i) => f(uS !== null && (wk === "new" ? isNew() : isOld()) ? uS - i * 0.06 : null)));
    build485();
    for (const [kk, w] of Object.entries(IN485)) w.mesh.visible = on && kk === k && isOld() && (stage6() || has("w485"));
    for (const [kk, ds] of Object.entries(cmdOldDots)) ds.forEach((f, i) => f(uC !== null && isOld() && kk === k ? uC - i * 0.06 : null));
    dots.cmdNew.forEach((f, i) => f(uC !== null && isNew() && kindIs("vfd", "plant") ? uC - i * 0.06 : null));
    for (const [kk, ds] of Object.entries(dots.hs)) ds.forEach((f, i) => f(uH !== null && kk === `${m?.heat}${isNew() ? "new" : "old"}` ? uH - i * 0.06 : null));
    for (const [kk, ds] of Object.entries(dots.vc)) ds.forEach((f, i) => f(uV !== null && kk === (isNew() ? "new" : "old") ? uV - i * 0.06 : null));
    const fS = on && fx ? span(tl.sig) : null, fC = on && fx && k !== "valve" ? span(tl.cmd) : null, fH = on && fx && k === "plant" ? span(tl.hs) : null, fV = on && fx && k === "valve" ? span(tl.vc) : null;
    for (const wk of ["old", "new"]) vfx.sig[wk].forEach((ds) => ds.forEach((f, i) => f(fS !== null && (wk === "new" ? isNew() : isOld()) ? fS - i * 0.035 : null)));
    vfx.cmdNew.forEach((f, i) => f(fC !== null && isNew() && kindIs("vfd", "plant") ? fC - i * 0.035 : null));
    for (const [kk, ds] of Object.entries(vfx.cmdOld)) ds.forEach((f, i) => f(fC !== null && isOld() && kk === k ? fC - i * 0.05 : null));
    vfx.cmdNbFixed.forEach((f, i) => f(fC !== null && isNew() && k === "fixed" ? fC - i * 0.05 : null));
    for (const [kk, ds] of Object.entries(vfx.hs)) ds.forEach((f, i) => f(fH !== null && kk === `${m?.heat}${isNew() ? "new" : "old"}` ? fH - i * 0.035 : null));
    for (const [kk, ds] of Object.entries(vfx.vc)) ds.forEach((f, i) => f(fV !== null && kk === (isNew() ? "new" : "old") ? fV - i * 0.035 : null));
    // 箱子名字牌（「点击开门」）：① 留着认位置，② 起换成本条自己的牌子
    CC.tag.userData.pieceVis = !(on && st >= 2);
    for (const c of Object.values(NBS)) c.tag.userData.pieceVis = !on;
    CCSPOT.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(TT * 5));
    if (on && CC.t < 0.85) hide(spotTag, true);
    cloud.position.copy(CLOUDV);
    const SCN = LIB.plan?.stages?.[st]?.cloudScale ?? 1;
    // 云平台大小跟着镜头远近（11-13 用户：大场景镜头下云太小、看不出在楼外面）：离得越远放得越大，屏幕上大致一样大；近景不小于这一块写的 cloudScale
    const csc = Math.max(SCN, 0.13 * X.camera.position.distanceTo(CLOUDV));
    cloud.scale.set(0.7 * csc, 0.42 * csc, 1);
    cloudTag.position.set(CLOUDV.x, CLOUDV.y + (S.fxRoomsOnly ? -1 : 1) * (0.21 * csc + 0.3), CLOUDV.z); // 云说的话放云上面；14 号云旁边上方是楼层牌，放下面
  }
  const region = [box(...S.b1[0], ...S.b1[1])];
  const regionPlant = [...region, box(...S.roomsBox[0], ...S.roomsBox[1])];
  return {
    plans: Object.fromEntries(METAS.map((m) => [m.seq, makePlan(m)])),
    regions: Object.fromEntries(METAS.map((m) => [m.seq, m.kind === "plant" ? regionPlant : region])),
    tick,
  };
}
