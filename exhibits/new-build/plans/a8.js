// 方案库 · 水冷机组 · 中投资 · 序号 8「集水器分区增加电动阀控制」（原文 5%*50%：电动阀 每个分区支管一套；FQ71 每个阀门一个；温度+变送器 每个分区支管一套）。A 楼，方案号 12。原文第 60-67 行。
// 2026-11-09 01-1 窗口照 plans/a1.js、a2.js 写成「画面为主」（v2）。只装原文这三样：电动阀、FQ71A（= FQ71）、温度传感器（= 温度 + 变送器）。
// A 楼原来没有集水器 / 分水器：本条在 B1 机房东头（1# 主机东边、后墙前）画一对（分水器在后、集水器在前），只在本条出现，算客户原有设备。
//   分水器接冷冻水供水立管、集水器接回水立管；分 3 个分区支管：1～2F 组空、3F 客房、4F 客房（支管往上穿过 B1 顶板）。
// 每个分区的回水支管上：电动阀（用 A 楼原有阀门同款 eValve 模型，能演示开 / 关）、阀上方一支插入式温度传感器（测这一路的回水温度）、阀旁边铁箍固定一台 FQ71A。
//   FQ71A 按产品库是「开关型阀门用」，所以电动阀只演示开 / 关两档（调节型配 FQ71B，原文没写）。
// 待核（画出来了，但原文和产品库都没写，标在画面里）：温度传感器的信号线画成接 FQ71A；FQ71A 经 4G 上云（产品知识库 15 里 FQ71-GB 需求书写内置 4G，FQ71A 没写）。
//   FQ71A 的电源：产品库写「兼容各种电源形式」，画成从机房原有配电箱沿墙线槽拉过来。
// 故事：① 3 个分区一直全开，1～2F 宴会厅今天没活动也照样走水 → ② 已有集分水器、配电箱 → ③ 每个分区一套 → ④ 照施工顺序装一路、再装另两路、上云 →
//   ⑤ 各分区回水温度上云 → 1～2F 回水只有 9 ℃（几乎没用冷）→ 下发 FQ71A 关阀 → 这一路停水 → 冷量只送给要用的分区，主机少出力 → ⑥ 填分区支管数，支管跟着加减。
// 「这一项占空调用电 50%」原文没说是哪一项，按主机写（和第 1、2 条一样），待核。数字（回水 9.0 / 11.5 / 12.0 ℃、供水 7 ℃）都是教学示意。
import { pipe, block, cyl, mat, tee, SUP, RET } from "../kit/equipment.js";
import { eValve } from "../valve-glb.js";

export const META = { mode: 12, name: "水冷机组 · 集水器分区增加电动阀控制", products: ["电动阀", "FQ71A", "温度传感器"] };

export default function planA8(ctx) {
  const { X, THREE, LIB, world, item, SIG, CLOUDV, VIEW, box, ptBox, union, sprite, drawCloud, link, waves, BLUE, ORANGE, GREEN } = ctx;
  const M = META.mode;
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const has = (k) => LIB.installed.has(k);
  const onPlan = () => LIB.open && LIB.plan?.mode === M;
  const stage6 = () => LIB.stage === 6;

  // ---------- 尺寸（米）：分水器在后（z -2.45）、集水器在前（z -1.65），中心离地 0.9 m；支管往上到 B1 顶板 ----------
  const ZS = -2.45, ZR = -1.65, YM = 0.9, RM = 0.14, RC = 0.075, YTOP = 3.98, X0 = -7.05, X1 = -4.15;
  const YV = 1.75, YT = 2.4; // 回水支管上：电动阀、温度传感器的高度（回水从上往下流，温度传感器在阀上游）
  const CLOUD8 = [-2.55, 3.2, -1.0]; // 云平台：集分水器东边、立管再往东（放上方会把取景框拉高，⑤ 画面变小）
  const SLOT_MAX = 6;
  const NAMES = ["1～2F 组空", "3F 客房", "4F 客房"];
  const nOf = () => (stage6() ? Math.max(1, Math.min(SLOT_MAX, Math.round(LIB.qty?.zones ?? 3))) : 3);
  const xsOf = (n) => { const sp = Math.min(0.9, 2.5 / Math.max(1, n - 1)); return Array.from({ length: n }, (_, k) => -5.6 + (k - (n - 1) / 2) * sp); };
  const CORD = "#1e2124";

  // ---------- 客户原有：分水器、集水器、接立管的管子、机房配电箱（本条才出现） ----------
  const MG = new THREE.Group();
  MG.userData.lib = [M]; // 聚焦时不虚化
  world.add(MG);
  const STEEL = mat("#8f979c", { rough: 0.45, metal: 0.5 });
  pipe(MG, [[X0, YM, ZS], [X1, YM, ZS]], RM, SUP, { circuit: "a8m" });
  pipe(MG, [[X0, YM, ZR], [X1, YM, ZR]], RM, RET, { circuit: "a8m" });
  for (const z of [ZS, ZR]) {
    cyl(MG, RM * 1.15, 0.05, [X0 - 0.02, YM, z], STEEL, { axis: "x", segments: 24 }); // 西头封堵
    for (const x of [X0 + 0.35, X1 - 0.35]) block(MG, [x - 0.04, 0, z - 0.04], [x + 0.04, YM - RM, z + 0.04], STEEL); // 支架
  }
  block(MG, [X0 + 0.2, 0, ZS - 0.25], [X1 - 0.2, 0.03, ZR + 0.25], mat("#c9cdd0", { rough: 0.9 })); // 设备基础
  // 分水器 → 冷冻水供水立管（x -3.7 那段沿 z 走的供水管）；集水器 → 回水立管（y 3.55 沿 z 走的那段）
  pipe(MG, [[X1, YM, ZS], [-3.7, YM, ZS], [-3.7, 2.9, ZS]], 0.11, SUP, { circuit: "a8m" });
  tee(MG, [-3.7, 2.9, ZS], SUP, 0.11);
  pipe(MG, [[X1, YM, ZR], [-3.25, YM, ZR], [-3.25, 3.55, ZR], [-3.5, 3.55, ZR]], 0.11, RET, { circuit: "a8m" });
  tee(MG, [-3.5, 3.55, ZR], RET, 0.11);
  X.flowing("a8m", () => true);
  // 机房配电箱（后墙，集分水器西头）
  const PB = [-7.8, 1.8, -2.92]; // 在集分水器西头再往西，前面不被 1～2F 那一路的立管挡住（11-09 走查）
  block(MG, [PB[0] - 0.22, PB[1] - 0.3, -3.0], [PB[0] + 0.22, PB[1] + 0.3, -2.86], mat("#d9dcde", { rough: 0.5 }));
  block(MG, [PB[0] - 0.2, PB[1] - 0.28, -2.86], [PB[0] + 0.2, PB[1] + 0.28, -2.85], mat("#e6e8ea", { rough: 0.5 }));
  block(MG, [PB[0] - 0.06, PB[1] + 0.12, -2.85], [PB[0] + 0.06, PB[1] + 0.2, -2.845], mat("#f2c94c", { rough: 0.6 })); // 警示牌
  item(() => true, [M], MG);
  const T = (html, at, cls = "tag tag-main tag-lib") => X.tag(world, html, at, cls);
  item(() => true, [M], T("分水器", [X0 + 0.1, YM - 0.3, ZS], "tag tag-dim"), T("集水器", [X0 + 0.1, YM - 0.3, ZR], "tag tag-dim")); // 西头下方，不和支管上的产品叠在一起

  // ---------- 加装：沿后墙的电源线槽（配电箱 → 各台 FQ71A 的电源线往这里走），步骤键 pw ----------
  const TRUNK = new THREE.Group();
  TRUNK.userData.lib = [M];
  world.add(TRUNK);
  block(TRUNK, [PB[0] - 0.1, 3.66, -2.99], [X1 + 0.1, 3.74, -2.9], mat("#eef0f1", { rough: 0.6 }));
  pipe(TRUNK, [[PB[0], PB[1] + 0.3, -2.93], [PB[0], 3.7, -2.93]], 0.008, CORD);
  item("pw", [M], TRUNK);

  // ---------- 每个分区一路（槽位）：供、回水支管 + 电动阀 + 温度传感器 + FQ71A + 线；⑥ 按填的数加减（最多画 6 路），槽位横向滑到位 ----------
  const SLOTS = Array.from({ length: SLOT_MAX }, (_, k) => {
    const g = new THREE.Group();
    g.userData.lib = [M];
    g.userData.campusSkip = true; // 不归到哪栋楼里：刚建时在原点附近，园区会按坐标把它归进 B 楼、进 A 楼时跟着藏掉（11-09 自测查到）
    g.visible = false;
    g.position.x = xsOf(3)[k] ?? -5.6;
    world.add(g);
    const name = NAMES[k] ?? `分区 ${k + 1}`, circuit = `a8z${k}`;
    pipe(g, [[0, YM + RM - 0.02, ZS], [0, YTOP, ZS]], RC, SUP, { circuit });
    pipe(g, [[0, YTOP, ZR], [0, YM + RM - 0.02, ZR]], RC, RET, { circuit });
    tee(g, [0, YM + RM, ZS], SUP, 0.09);
    tee(g, [0, YM + RM, ZR], RET, 0.09);
    const sl = { k, g, x: xsOf(3)[k] ?? -5.6, name, circuit, open: 1 };
    X.flowing(circuit, () => sl.open > 0.5);
    // 产品件（X.piece：底部产品卡片能找到、按步骤落下来）
    const lift = 0.18;
    const vis = (p) => () => onPlan() && k < nOf() && (stage6() || (k < 3 && has(`${p}${k + 1}`)));
    const vp = X.piece("电动阀", g);
    vp.position.set(0, YV, ZR);
    sl.valve = eValve(vp, [0, 0, 0], "y", RC);
    Object.assign(vp.userData, { lib: [M], libOnly: true, when: vis("v"), lift });
    const tp = X.piece("温度传感器", g);
    tp.position.set(0, YT, ZR + 0.03);
    const tm = X.product("温度传感器", 0.75);
    tm.rotation.x = Math.PI / 2; // 竖管上横着插进去：探头朝后（-z）插进管子，接线盒朝前
    tp.add(tm);
    Object.assign(tp.userData, { lib: [M], libOnly: true, when: vis("t"), lift });
    const fp = X.piece("FQ71A", g);
    fp.position.set(0.19, YV - 0.1, ZR - 0.04);
    fp.add(X.product("FQ71A", 1.0));
    Object.assign(fp.userData, { lib: [M], libOnly: true, when: vis("f"), lift });
    // 铁箍：FQ71A 固定在回水支管上（跟 FQ71A 一起出现）
    const clamp = new THREE.Group();
    g.add(clamp);
    block(clamp, [0.07, YV - 0.02, ZR - 0.012], [0.14, YV + 0.0, ZR + 0.012], STEEL);
    cyl(clamp, RC + 0.008, 0.02, [0, YV - 0.01, ZR], STEEL, { segments: 20 });
    // 线：FQ71A → 电动阀执行器（控制）；温度传感器 → FQ71A（信号，待核）；FQ71A → 墙上线槽（电源）
    const cw = new THREE.Group(), sw = new THREE.Group(), pw = new THREE.Group();
    g.add(cw, sw, pw);
    pipe(cw, [[0.19, YV + 0.1, ZR + 0.02], [0.19, YV + 0.1, ZR + 0.15], [0.05, YV + 0.1, ZR + 0.15]], 0.006, CORD);
    pipe(sw, [[0.03, YT, ZR + 0.17], [0.19, YT, ZR + 0.17], [0.19, YV + 0.12, ZR + 0.17], [0.19, YV + 0.12, ZR + 0.05]], 0.006, GREEN);
    pipe(pw, [[0.24, YV + 0.08, ZR - 0.04], [0.24, 3.7, ZR - 0.04], [0.24, 3.7, -2.93]], 0.007, CORD);
    // 4G 上云起点：FQ71A 顶上
    const tip = new THREE.Object3D();
    tip.position.set(0.19, YV + 0.14, ZR);
    g.add(tip);
    sl.wv = waves(g, tip.position.toArray(), { size: 0.18 });
    sl.up = link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.8, dots: 3, speed: 0.45, opacity: 0.85, near: 0.012, far: 0.12 });
    if (k === 0) sl.dn = link(SIG, CLOUDV, tip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.012, far: 0.13 });
    // 牌子（在槽位里，跟着滑）
    const tg = (html, at, cls = "tag tag-main tag-lib") => X.tag(g, html, at, cls);
    sl.tags = {
      zone: tg(`<b>${name}</b>`, [0, YTOP + 0.2, (ZS + ZR) / 2]),
      temp: tg("", [0, YT + 0.28, ZR + 0.05]),
    };
    if (k === 0) {
      Object.assign(sl.tags, {
        feel: tg(`今天宴会厅没活动 · 这一路<b>照样走水</b>`, [0, YT + 0.62, ZR], "tag tag-main tag-lib tag-warn"),
        cmd: tg(`FQ71A → 电动阀：<b>关</b>`, [0.19, YV + 0.36, ZR], "tag tag-main tag-lib tag-cmd"),
        ruleV: tg(`<b>电动阀 × 1</b> · 每个分区支管一套`, [-0.5, YV, ZR + 0.05], "tag tag-main tag-lib tag-rule"),
        ruleT: tg(`<b>温度传感器 × 1</b> · 每个分区支管一套`, [-0.55, YT, ZR + 0.05], "tag tag-main tag-lib tag-rule"),
        ruleF: tg(`<b>FQ71A × 1</b> · 每个阀门一个`, [0.62, YV - 0.12, ZR], "tag tag-main tag-lib tag-rule"),
        rec: tg(`<b>FQ71A 阀门控制器</b><br>按指令开 / 关电动阀<br>检测阀门有没有动作到位`, [0.72, YV + 0.28, ZR], "tag tag-main tag-lib tag-note tag-rec"),
        tbd: tg(`温度信号线画成接 FQ71A · <b>接法待核</b>`, [0.55, YT + 0.12, ZR + 0.1], "tag tag-main tag-lib tag-warn"),
        cut: tg(`回水支管上留出装阀门的一段`, [-0.55, YV, ZR + 0.05], "tag tag-main tag-lib"),
      });
    }
    Object.assign(sl, { vp, tp, fp, clamp, cw, sw, pw, vis });
    return sl;
  });

  // ---------- 不在槽位里的牌子 ----------
  item("nosee", [M], T(`<b>？</b> 3 个分区一直全开：哪一路没人用，也照样送冷`, [X1 - 0.2, 1.75, ZR + 0.6], "tag tag-main tag-lib tag-warn"));
  item("pre", [M], T(`<b>已有：集水器、分水器</b><br>3 个分区支管：1～2F 组空 · 3F 客房 · 4F 客房`, [X1 - 0.2, 1.75, ZR + 0.6], "tag tag-main tag-lib tag-note"));
  item("pre", [M], T(`已有：机房配电箱 · 阀门可以就近取电`, [PB[0], PB[1] + 0.48, -2.85]));
  // 云平台（共用的云只在第 1～4 条出现，本条自己画一个；⑤ 巡看走到近景以后收起）
  const tour0 = () => !(LIB.fx && (LIB.tourI ?? 0) > 0);
  const cloud = sprite(drawCloud, 0.7, 0.42);
  SIG.add(cloud);
  item(() => has("cloud") && tour0(), [M], cloud);
  item(() => LIB.fx && LIB.fxT > 1.0 && tour0(), [M], X.tag(SIG, `1～2F 组空回水只有 <b>9 ℃</b>：今天没人用 → 关掉这一路`, [CLOUD8[0], CLOUD8[1] - 0.6, CLOUD8[2]], "tag tag-main tag-lib tag-cmd")); // 云的下方：上方是三块回水温度牌
  item(() => LIB.fx && LIB.fxT > 3.6, [M], T(`冷量只送给要用的分区 → 主机少出力`, [-5.6, YM + 0.5, ZR + 0.45], "tag tag-main tag-lib tag-note"));

  // ---------- 镜头 ----------
  const slotX = (k) => SLOTS[k].x;
  const allBox = () => box3([X0 - 0.35, 0.2, -3.0], [-3.15, YTOP + 0.35, ZR + 0.35]);
  VIEW.b8all = () => ({ box: union(allBox(), ptBox(CLOUD8, 0.6)), dir: [0.32, 0.3, 1] });
  VIEW.b8sec = () => ({ box: allBox(), dir: [0.32, 0.26, 1] });
  VIEW.b8z0 = () => ({ box: box3([slotX(0) - 0.25, YV - 0.25, ZR - 0.2], [slotX(0) + 0.38, YT + 0.35, ZR + 0.3]), dir: [0.42, 0.14, 1] });
  VIEW.b8rec = () => ({ box: box3([slotX(0) - 0.95, YV - 0.25, ZR - 0.2], [slotX(0) + 1.25, YT + 0.4, ZR + 0.3]), dir: [0.25, 0.12, 1] });
  VIEW.b8pw = () => ({ box: box3([PB[0] - 0.35, YV - 0.3, -3.0], [slotX(0) + 0.4, 3.85, ZR + 0.3]), dir: [0.3, 0.2, 1] });
  VIEW.b8z12 = () => ({ box: box3([slotX(1) - 0.3, YV - 0.3, ZR - 0.2], [slotX(2) + 0.4, YT + 0.4, ZR + 0.3]), dir: [0.35, 0.16, 1] });
  VIEW.b8row = () => ({ box: union(allBox(), ptBox(CLOUD8, 0.6)), dir: [0.32, 0.3, 1] });

  const ALL = SLOTS.slice(0, 3).flatMap((s, k) => [`v${k + 1}`, `t${k + 1}`, `f${k + 1}`, `f${k + 1}w`, `t${k + 1}w`, `p${k + 1}`]);
  const plan = {
    v2: true,
    mode: M,
    item: "主机",
    cloudAt: CLOUD8,
    roles: {
      "电动阀": "装在每个分区的回水支管上，开 / 关这一路水",
      FQ71A: "装在电动阀旁边，按指令开 / 关电动阀，检测阀门有没有动作到位（开关型阀门用）",
      "温度传感器": "测这一分区的回水温度，看这一路用了多少冷（温度 + 变送器）",
    },
    stages: {
      1: { say: "集水器 3 个分区一直全开：1～2F 宴会厅今天没活动，那一路照样走水送冷。", keys: ["feel", "nosee"], doors: [], cam: "b8sec", quiet: true },
      2: { say: "机房里已有集水器、分水器，分了 3 个分区支管；墙上有配电箱，阀门可以就近取电。", keys: ["pre", "cut"], doors: [], cam: "b8sec", quiet: true },
      3: { say: "每个分区的回水支管上装一套：电动阀 + 温度传感器，每个阀门配一台 FQ71A。", keys: [...ALL, "pw", "rule", "rec", "tbd"], doors: [], cam: "b8sec", quiet: true,
        tour: [{ label: "3 个分区", cam: "b8sec", hold: 3.4 }, { label: "1～2F 组空这一路", cam: "b8rec" }] },
      4: { say: "跟着中上方「下一步」一步步装：先装一路，再装另两路，最后上云。", cloudScale: 1.6, quiet: true }, // quiet：收起主机名、主机柜「点击开门」牌
      5: { say: "各分区回水温度上云 → 没人用的分区关阀 → 冷量只送给要用的地方。", keys: ["cloud"], doors: [], cam: "b8all", fx: true, quiet: true, cloudScale: 1.6,
        tour: [{ label: "各分区 → 云平台", cam: "b8all", hold: 2.7 }, { label: "1～2F 组空关阀", cam: "b8z0" }] },
      6: { say: "填分区支管数，集水器上的支管跟着加减，清单跟着变。", keys: ["cloud"], doors: [], cam: "b8row", row: true, quiet: true, cloudScale: 1.6 },
    },
    steps: [
      { text: "1～2F 组空回水支管：关水、泄水，断开一段管子，用法兰装上电动阀（每个分区支管一套）", show: ["v1"], cam: "b8z0", doors: [] },
      { text: "电动阀上方开孔，插入式装一支温度传感器，测这一路的回水温度", show: ["t1"], cam: "b8z0", doors: [] },
      { text: "电动阀旁边用铁箍固定 FQ71A（每个阀门一个），接到电动阀执行器", show: ["f1", "f1w"], cam: "b8z0", doors: [] },
      { text: "温度传感器的信号线接到 FQ71A（接法原文没写，待核）", show: ["t1w", "tbd"], cam: "b8z0", doors: [] },
      { text: "从机房配电箱沿墙走一段线槽，给 FQ71A 接上电源", show: ["pw", "p1"], cam: "b8pw", doors: [] },
      { text: "3F 客房、4F 客房两路同样各装一套：电动阀、温度传感器、FQ71A 和线", show: ["v2", "t2", "f2", "f2w", "t2w", "p2", "v3", "t3", "f3", "f3w", "t3w", "p3"], cam: "b8z12", doors: [] },
      { text: "通电上云：每台 FQ71A 经 4G 连到飞奕云平台（上云方式待核）", show: ["cloud"], cam: "b8all", doors: [] },
    ],
    fx: { text: "各分区回水温度上云：1～2F 组空回水只有 9 ℃（几乎没用冷）→ 云平台下发 → FQ71A 关掉这一路电动阀 → 冷量只送给要用的分区，主机少出力", dur: 4.4 },
    calc: [{ key: "zones", label: "分区支管数", def: 3, min: 1, max: 30, cam: "b8row" }],
    bom: (v) => [["电动阀", v.zones, "每个分区支管一套"], ["FQ71A", v.zones, "每个阀门一个"], ["温度传感器", v.zones, "温度 + 变送器：每个分区支管一套"]],
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的东西收掉） ----------
  const TEMPS = ["1～2F 组空 回水 <b>9.0 ℃</b> · 几乎没用冷", "3F 客房 回水 <b>11.5 ℃</b>", "4F 客房 回水 <b>12.0 ℃</b>"];
  function tick(dt, mode) {
    const on = onPlan() && mode === M;
    const fx = on && LIB.fx, t = LIB.fxT;
    const n = nOf(), xs = xsOf(n);
    const st = LIB.plan?.stages?.[LIB.stage];
    SLOTS.forEach((sl, k) => {
      const live = on && k < n;
      sl.g.visible = live;
      if (live) sl.x += ((xs[k] ?? sl.x) - sl.x) * (1 - Math.exp(-dt / 0.25));
      sl.g.position.x = sl.x;
      const v = (p) => live && (stage6() || (k < 3 && has(`${p}${k + 1}`)));
      sl.clamp.visible = v("f");
      sl.cw.visible = v("f") && (stage6() || has(`f${k + 1}w`));
      sl.sw.visible = v("t") && (stage6() || has(`t${k + 1}w`));
      sl.pw.visible = v("f") && (stage6() || has(`p${k + 1}`));
      // ⑤ 1～2F 组空：2.8～3.6 秒阀门从开转到关，3.3 秒起这一路停水（支管变灰）
      const shut = fx && k === 0 ? Math.min(1, Math.max(0, (t - 2.8) / 0.8)) : 0;
      sl.valve.set(1 - shut);
      sl.open = 1 - shut;
      // 上云：FQ71A 装好、通电上云以后；⑤ 1.4 秒以后收起（换橙色下发）
      const upOn = live && has("cloud") && v("f") && (!fx || t < 1.4) && tour0();
      sl.wv(dt, upOn ? 1 : 0, X.camera);
      sl.up(dt, upOn ? 1 : 0, X.camera);
      sl.dn?.(dt, fx && t > 1.4 && t < 2.8 ? 1 : 0, X.camera);
      // 牌子
      const show = (tg, ok) => tg && (tg.userData.hidden = !ok);
      show(sl.tags.zone, live && !fx); // ⑤ 里回水温度牌带分区名，分区名牌先收起
      sl.tags.zone.position.y = YTOP + 0.2 + (stage6() && n > 3 ? (k % 2) * 0.36 : 0); // ⑥ 支管多了，名牌一高一低错开
      show(sl.tags.temp, live && fx && t > 0.15 && k < 3);
      sl.tags.temp.position.y = YT + 0.28 + ((LIB.tourI ?? 0) > 0 ? 0 : k * 0.55); // ⑤ 总览：三块回水温度牌一级比一级高，不叠在一起
      if (fx && k < 3) {
        const html = k === 0 && t > 3.3 ? "1～2F 组空 · 电动阀<b>已关</b> · 停水" : TEMPS[k];
        if (sl.tags.temp.element.innerHTML !== html) sl.tags.temp.element.innerHTML = html;
        sl.tags.temp.element.classList.toggle("tag-cmd", k === 0 && t > 3.3);
      }
      if (k === 0) {
        const T0 = sl.tags;
        show(T0.feel, live && has("feel"));
        show(T0.cmd, live && fx && t > 2.8 && (LIB.tourI ?? 0) > 0);
        const near3 = LIB.stage === 3 && (LIB.tourI ?? 0) > 0; // ③ 总览只留分区名，牌子到近看那一段再出（11-09 走查：总览里牌子叠成一堆）
        show(T0.ruleV, live && has("rule") && near3);
        show(T0.ruleT, live && has("rule") && near3);
        show(T0.ruleF, live && has("rule") && near3);
        show(T0.rec, live && has("rec") && near3);
        show(T0.tbd, live && has("tbd") && (near3 || (LIB.stage === 4 && LIB.anim.has("tbd"))));
        show(T0.cut, live && has("cut"));
      }
    });
    cloud.position.copy(CLOUDV);
    const s = st?.cloudScale ?? 1;
    cloud.scale.set(0.7 * s, 0.42 * s, 1);
  }
  // 保留区域：集分水器这一块（立管那几根不算进来，免得整根总管都留着）
  return { plan, tick, region: [box(X0 - 0.5, 0, -3.0, -3.95, YTOP + 0.1, ZR + 0.4)] };
}
