// 方案库 · 水冷机组 · 中投资 · 序号 8「集水器分区增加电动阀控制」（原文 5%*50%：电动阀 每个分区支管一套；FQ71 每个阀门一个；温度+变送器 每个分区支管一套）。A 楼，方案号 12。原文第 60-67 行。
// 2026-11-09 01-1 窗口照 plans/a1.js、a2.js 写成「画面为主」（v2）。只装原文这三样：电动阀、FQ71A（= FQ71）、温度传感器（= 温度 + 变送器）。
// A 楼原来没有集水器 / 分水器：本条在 B1 机房东头（1# 主机东边、后墙前）画一对（分水器在后、集水器在前），只在本条出现，算客户原有设备。
//   分水器接冷冻水供水立管、集水器接回水立管；分 3 个分区支管：1～2F 组空、3F 客房、4F 客房（支管往上穿过 B1 顶板）。
// 每个分区的回水支管上：电动阀（用 A 楼原有阀门同款 eValve 模型，能演示开 / 关）、阀上方一支插入式温度传感器（测这一路的回水温度）。
//   FQ71A 按产品库是「开关型阀门用」，所以电动阀只演示开 / 关两档（调节型配 FQ71B，原文没写）。
// 2026-11-11 用户定：FQ71A 不再用铁箍固定在阀门旁边，改成两种装法（plan.ways，plan-library.js 切换，当前装法在 LIB.way；照第 3、4 条）：
//   方式一 old「原有配电箱里加装」：3 台 FQ71A + 开关电源（箱里 3 件，用 120W）装进集分水器西头后墙上客户原有的机房配电箱（PBX，能开门，不贴飞奕标），
//     开关电源接箱里原有的 220V（断路器下口）。步骤键 ofq（FQ71A + 开关电源）、opw（接电）；② 箱里导轨空位 oSpot。
//   方式二 new「新加飞奕阀门箱」：原有配电箱西边的后墙上先画预留位（nSpot）→ 挂空的飞奕阀门控制箱（FBX，门上贴飞奕标，fbox）→ 往箱里卡 3 台 FQ71A 和开关电源（ffq）→
//     接线 → 从旁边原有配电箱引 220V（fpw）→ 上云。
//   两种都有：每个分区回水支管上的电动阀（v1～v3）、温度传感器（t1～t3）；后墙一段线槽（trunk），电动阀的控制线（cw，深色）、温度传感器的信号线（sw，绿色）
//     都沿线槽拉回装 FQ71A 的那个箱子，从箱顶进、沿箱里右边下来接到各台 FQ71A；cloud 上云。
//   两个箱子一样大（0.5 × 0.8 × 0.2 m），箱里同一种排法：最上面一排是开关电源（原有配电箱里还有客户的断路器），下面三排导轨每排最多 2 台 FQ71A（左一列先排满）。
// 待核（画出来了，但原文和产品库都没写，标在画面里）：温度传感器的信号线画成接 FQ71A；FQ71A 经 4G 上云（产品知识库 15 里 FQ71-GB 需求书写内置 4G，FQ71A 没写；画面不画天线）。
// 故事：① 3 个分区一直全开，1～2F 宴会厅今天没活动也照样走水 → ② 已有集分水器、配电箱（方式一：箱里导轨有空位；方式二：墙上预留位）→ ③ 每个分区一套 + 箱里 FQ71A →
//   ④ 照施工顺序：装箱里的产品 → 装阀门、温度传感器 → 拉线 → 接电 → 上云 →
//   ⑤ 各分区回水温度 → 箱里的 FQ71A → 上云 → 1～2F 回水只有 9 ℃（几乎没用冷）→ 云平台下发 → 箱里的 FQ71A 关阀 → 这一路停水 → 冷量只送给要用的分区，主机少出力 →
//   ⑥ 填分区支管数，支管、箱里的 FQ71A、开关电源（1～2 件 50W、3 件以上 120W）跟着变。
// 「这一项占空调用电 50%」原文没说是哪一项，按主机写（和第 1、2 条一样），待核。数字（回水 9.0 / 11.5 / 12.0 ℃、供水 7 ℃）都是教学示意。
import { pipe, block, cyl, mat, tee, SUP, RET } from "../kit/equipment.js";
import { eValve } from "../valve-glb.js";

export const META = { mode: 12, name: "水冷机组 · 集水器分区增加电动阀控制", products: ["电动阀", "FQ71A", "温度传感器"] };

export default function planA8(ctx) {
  const { X, THREE, LIB, world, item, anim, door, psu, SIG, CLOUDV, VIEW, V, box, ptBox, union, sprite, drawCloud, link, waves, pulse, BLUE, ORANGE, GREEN } = ctx;
  const M = META.mode;
  const WR = ctx.WIRE_R ?? 0.007; // 箱外的线
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const has = (k) => LIB.installed.has(k);
  const onPlan = () => LIB.open && LIB.plan?.mode === M;
  const stage6 = () => LIB.stage === 6;
  const isOld = () => LIB.way !== "new", isNew = () => LIB.way === "new"; // 方式一「原有配电箱里加装」/ 方式二「新加飞奕阀门箱」
  const tourI = () => LIB.tourI ?? 0;
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const hide = (t, off) => t && t.userData.hidden !== off && (t.userData.hidden = off);
  const setH = (t, h) => t && t.element.innerHTML !== h && (t.element.innerHTML = h);
  const path = (pts) => {
    const c = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(new V3(...pts[i - 1]), new V3(...pts[i])));
    return c;
  };
  const TG = "tag tag-main tag-lib";

  // ---------- 尺寸（米）：分水器在后（z -2.45）、集水器在前（z -1.65），中心离地 0.9 m；支管往上到 B1 顶板 ----------
  const ZS = -2.45, ZR = -1.65, YM = 0.9, RM = 0.14, RC = 0.075, YTOP = 3.98, X0 = -7.05, X1 = -4.15;
  const YV = 1.5, YT = 2.1; // 回水支管上：电动阀、温度传感器的高度（回水从上往下流，温度传感器在阀上游）。11-11 照用户发的分集水器现场照片：电动阀靠近集水器，分区温度在阀上方
  const CLOUD8 = [-8.8, 3.1, -1.4]; // 云平台：两个箱子的西上方（1# 主机上空；从箱子上云的蓝线短，不横穿集分水器）
  const CLOUD6 = [-9.4, 3.6, -1.4]; // ⑥ 再往西、往上一点：箱顶要放「FQ71A × n · 开关电源」牌
  const SLOT_MAX = 6;
  const NAMES = ["1～2F 组空", "3F 客房", "4F 客房"];
  const nAll = () => (stage6() ? Math.max(1, Math.round(LIB.qty?.zones ?? 3)) : 3); // 填的分区数
  const nOf = () => Math.min(SLOT_MAX, nAll()); // 画出来的分区数（最多 6 路）
  const xsOf = (n) => { const sp = Math.min(0.9, 2.5 / Math.max(1, n - 1)); return Array.from({ length: n }, (_, k) => -5.6 + (k - (n - 1) / 2) * sp); };
  const XS3 = xsOf(3);
  const CORD = "#1e2124", RED = "#d8322b", BLK = "#1d1f22", DOT = "#b8ffcf";
  // 两个箱子：后墙（z -3）上，集分水器西头再往西。原有配电箱在东（挨着集分水器），新加的飞奕阀门控制箱在西（门往西开，从东南边看进去不挡）
  //   箱底 1.56 m：门往西打开时从 1# 主机顶板（1.55 m）上面过
  const BOX = { w: 0.5, h: 0.8, d: 0.2, y: 1.56, z: -2.9 }, PX = -7.3, FX = -7.88;
  const RAILS = [0.16, 0.3, 0.44, 0.62]; // 导轨（离箱底）：下面三排装 FQ71A，最上面一排装开关电源（原有配电箱里还有断路器）
  const ROWS = [0.44, 0.3, 0.16], COLX = [-0.12, 0.1]; // FQ71A（190 × 100 × 44 mm）：先排左一列的上、中、下，⑥ 第 4～6 台排右一列
  const fqAt = (j) => ({ x: COLX[j < 3 ? 0 : 1], y: ROWS[j % 3] - 0.035 }); // FQ71A 底边中点（中心对准导轨）
  const PSX = 0.08, PSY = 0.635; // 开关电源中心（最上面一排）
  const XRC = 0.223, XRS = 0.205, ZW = 0.034; // 箱里右边两根竖线的 x（控制线 / 信号线）、离安装板的距离
  const WZ = BOX.z - BOX.d / 2 + 0.03 + ZW; // 这两根线在后墙线槽里、进箱顶时的 z（世界坐标）
  const YTR = 2.6; // 后墙线槽的标高（箱顶 2.36 m 上面一点；放到顶板下面的话线太长，⑤ 近看时取景也拉得太远）

  // ---------- 客户原有：分水器、集水器、接立管的管子（本条才出现） ----------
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
  item(() => true, [M], MG);
  const T = (html, at, cls = TG) => X.tag(world, html, at, cls);
  item(() => true, [M], T("分水器", [X0 + 0.1, YM - 0.3, ZS], "tag tag-dim"), T("集水器", [X0 + 0.1, YM - 0.3, ZR], "tag tag-dim")); // 西头下方，不和支管上的产品叠在一起

  // ---------- 两个箱子（X.cabinet，能开门）：PBX 客户原有的机房配电箱（不贴飞奕标，一直在）；FBX 新加的飞奕阀门控制箱（贴飞奕标，方式二挂上才出现） ----------
  const mkBox = (x, opts) => {
    const c = X.cabinet({ at: [x, BOX.y, BOX.z], w: BOX.w, h: BOX.h, d: BOX.d, near: true, fly: true, rails: RAILS, ...opts });
    c.g.userData.lib = [M];
    return c;
  };
  const PBX = mkBox(PX, { plate: ["机房", "配电箱"], logo: false, name: "机房配电箱（客户原有）" });
  const FBX = mkBox(FX, { plate: ["飞奕", "阀门控制箱"], name: "飞奕阀门控制箱（新加）" });
  door("a8pb", PBX);
  door("a8fb", FBX);
  item(() => true, [M], PBX.g, PBX.tag);
  item("fbox", [M], FBX.g, FBX.tag);
  anim("fbox", [M], (u) => (FBX.g.position.y = BOX.y + (1 - ease(u)) * 0.45), 0.9); // 挂箱那一步：箱子从上面落到预留位上
  // 原有配电箱里客户的东西：最上面一排导轨左半边一只总开关 + 4 只小断路器，电源进线从箱顶下来接总开关
  {
    const I = PBX.inside, BODY = mat("#eceeef", { rough: 0.5 }), HANDLE = mat("#2b2f33", { rough: 0.5 });
    const brk = (x, w, color) => {
      block(I, [x - w / 2, PSY - 0.04, 0.012], [x + w / 2, PSY + 0.04, 0.066], BODY);
      block(I, [x - w / 2 + 0.003, PSY - 0.006, 0.066], [x + w / 2 - 0.003, PSY + 0.016, 0.076], color);
    };
    brk(-0.17, 0.036, mat("#c8302b", { rough: 0.5 }));
    for (let i = 0; i < 4; i++) brk(-0.125 + i * 0.02, 0.018, HANDLE);
    pipe(I, [[-0.17, BOX.h - 0.02, 0.04], [-0.17, PSY + 0.04, 0.04]], 0.005, "#2b2f33");
  }
  // 箱里装我们的东西（两个箱子同一种排法）：FQ71A × 最多 6、开关电源 50W / 120W、24V 线、从箱顶下来的控制线 / 信号线
  //   key：FQ71A + 开关电源的步骤键；pwKey：接电的步骤键；mine()：现在是不是这种装法
  function fitBox(cab, key, pwKey, mine, side) {
    const I = cab.inside, B = { cab, key, pwKey, mine, fq: [], ctl: [], sig: [], pw: [], labels: [], P: {}, at: new V3(cab === PBX ? PX : FX, BOX.y, BOX.z) };
    for (let j = 0; j < SLOT_MAX; j++) {
      const { x, y } = fqAt(j);
      const g = X.piece("FQ71A", I);
      g.position.set(x, y, 0.012);
      g.add(X.product("FQ71A", 1.0));
      Object.assign(g.userData, { lib: [M], libOnly: true, cabinet: cab, lift: 0.1, when: () => onPlan() && mine() && (stage6() ? j < nOf() : j < 3 && has(key)) });
      if (j < 3) B.labels.push((g.userData.label = X.tag(g, `FQ71A · ${NAMES[j]}`, [0.215, 0.05, 0.06]))); // 名字牌放在右一列的空位上（⑥ 右一列装了东西就收起）
      B.fq.push(g);
      const c = new THREE.Group(), s = new THREE.Group(), p = new THREE.Group();
      I.add(c, s, p);
      // 控制线（深色）、信号线（绿）：箱顶进来 → 沿右边下来 → 在这一排下面的空当里横过去 → 接到 FQ71A 底边
      pipe(c, [[XRC, BOX.h - 0.02, ZW], [XRC, y - 0.012, ZW], [x + 0.06, y - 0.012, ZW], [x + 0.06, y + 0.004, ZW]], 0.004, CORD);
      pipe(s, [[XRS, BOX.h - 0.02, ZW], [XRS, y - 0.026, ZW], [x + 0.03, y - 0.026, ZW], [x + 0.03, y + 0.004, ZW]], 0.004, GREEN);
      // 24V（红、黑）：从两列中间那根竖着的母线分出来，接到 FQ71A 靠中间的一头
      const ex = j < 3 ? -0.03 : 0.012;
      pipe(p, [[-0.014, 0.548, 0.02], [-0.014, y + 0.062, 0.02], [ex, y + 0.062, 0.02]], 0.0018, RED);
      pipe(p, [[-0.006, 0.544, 0.024], [-0.006, y + 0.048, 0.024], [ex, y + 0.048, 0.024]], 0.0018, BLK);
      B.ctl.push(c), B.sig.push(s), B.pw.push(p);
    }
    for (const [watt, w, h, d] of [[50, 0.055, 0.09, 0.056], [120, 0.065, 0.125, 0.1]]) {
      const u = psu(I, [PSX, PSY, 0], { watt, schemes: [M], label: false });
      const zz = d * 0.8; // 24V 出线：电源下排端子 → 往下 → 横到两列中间的母线顶上
      const pw = new THREE.Group();
      u.g.add(pw);
      pipe(pw, [[-w * 0.3, -h / 2, zz], [-w * 0.3, 0.548 - PSY, zz], [-0.014 - PSX, 0.548 - PSY, zz], [-0.014 - PSX, 0.548 - PSY, 0.02]], 0.0018, RED);
      pipe(pw, [[-w * 0.1, -h / 2, zz + 0.004], [-w * 0.1, 0.544 - PSY, zz + 0.004], [-0.006 - PSX, 0.544 - PSY, zz + 0.004], [-0.006 - PSX, 0.544 - PSY, 0.024]], 0.0018, BLK);
      B.P[watt] = { g: u.g, pw };
    }
    B.psuTag = X.tag(I, "", [side * 0.44, PSY + (side < 0 ? 0.1 : 0), 0.1], "tag tag-dim tag-lib"); // 箱子外面（放箱里会压住电源和进线）：原有配电箱放右边墙上，飞奕阀门控制箱放左边开着的门板上（右边是原有配电箱）
    B.tag6 = X.tag(cab.g, "", [0, BOX.h + 0.3, 0.1], `${TG} tag-rule`); // ⑥ 箱顶：箱里现在几台 FQ71A、多大的开关电源（⑥ 云平台挪到更西、更高，不压这块牌）
    return B;
  }
  const OB = fitBox(PBX, "ofq", "opw", isOld, 1), NB = fitBox(FBX, "ffq", "fpw", isNew, -1);
  // 220V 进线。方式一：原有配电箱里，最右边那只小断路器下口 → 开关电源上排
  item("opw", [M], pipe(PBX.inside, [[-0.065, PSY - 0.04, 0.04], [-0.065, 0.572, 0.04], [0.02, 0.572, 0.04], [0.02, 0.745, 0.04], [0.07, 0.745, 0.04], [0.07, 0.7, 0.04]], 0.004, "#2b2f33"));
  // 方式二：原有配电箱那只小断路器下口 → 沿箱里左边上去 → 穿过两个箱子中间的一小段套管 → 飞奕阀门控制箱右上角进来 → 开关电源上排
  {
    const yw = BOX.y + 0.755, zw = BOX.z - BOX.d / 2 + 0.03 + 0.05, G = new THREE.Group();
    G.userData.lib = [M];
    world.add(G);
    pipe(G, [[PX - BOX.w / 2 + 0.01, yw, zw], [FX + BOX.w / 2 - 0.01, yw, zw]], 0.012, "#4a4f55");
    for (const x of [PX - BOX.w / 2 - 0.008, FX + BOX.w / 2 + 0.008]) cyl(G, 0.018, 0.016, [x, yw, zw], mat("#2b2f33", { rough: 0.5 }), { axis: "x", segments: 14 }); // 两头的格兰头
    item("fpw", [M], G,
      pipe(PBX.inside, [[-0.065, PSY - 0.04, 0.04], [-0.065, 0.572, 0.04], [-0.215, 0.572, 0.04], [-0.215, 0.755, 0.04], [-0.25, 0.755, 0.04]], 0.004, "#2b2f33"),
      pipe(FBX.inside, [[0.25, 0.755, 0.05], [0.07, 0.755, 0.05], [0.07, 0.7, 0.05]], 0.004, "#2b2f33"));
  }

  // ---------- 加装：沿后墙的线槽（各分区的控制线、信号线都往这里走），再从线槽落进装 FQ71A 的那个箱子的箱顶。步骤键 trunk / cw / sw ----------
  const TRUNK = new THREE.Group();
  TRUNK.userData.lib = [M];
  world.add(TRUNK);
  const DUCT = mat("#eef0f1", { rough: 0.6 });
  item("trunk", [M], block(TRUNK, [PX + 0.12, YTR - 0.04, -2.99], [X1 + 0.1, YTR + 0.04, -2.9], DUCT)); // 原有配电箱上方 → 集分水器东头
  item(() => has("trunk") && isNew(), [M], block(TRUNK, [FX + 0.12, YTR - 0.04, -2.99], [PX + 0.12, YTR + 0.04, -2.9], DUCT)); // 方式二：再往西接到飞奕阀门控制箱上方
  for (const [x, mine] of [[PX, isOld], [FX, isNew]]) {
    item(() => has("cw") && mine(), [M], pipe(TRUNK, [[x + XRC, YTR - 0.04, WZ], [x + XRC, BOX.y + BOX.h + 0.02, WZ]], WR, CORD));
    item(() => has("sw") && mine(), [M], pipe(TRUNK, [[x + XRS, YTR - 0.04, WZ], [x + XRS, BOX.y + BOX.h + 0.02, WZ]], WR, GREEN));
  }

  // ---------- 每个分区一路（槽位）：供、回水支管 + 电动阀 + 温度传感器 + 往后墙线槽去的两根线；⑥ 按填的数加减（最多画 6 路），槽位横向滑到位 ----------
  const SLOTS = Array.from({ length: SLOT_MAX }, (_, k) => {
    const g = new THREE.Group();
    g.userData.lib = [M];
    g.userData.campusSkip = true; // 不归到哪栋楼里：刚建时在原点附近，园区会按坐标把它归进 B 楼、进 A 楼时跟着藏掉（11-09 自测查到）
    g.visible = false;
    g.position.x = XS3[k] ?? -5.6;
    world.add(g);
    const name = NAMES[k] ?? `分区 ${k + 1}`, circuit = `a8z${k}`;
    pipe(g, [[0, YM + RM - 0.02, ZS], [0, YTOP, ZS]], RC, SUP, { circuit });
    pipe(g, [[0, YTOP, ZR], [0, YM + RM - 0.02, ZR]], RC, RET, { circuit });
    tee(g, [0, YM + RM, ZS], SUP, 0.09);
    tee(g, [0, YM + RM, ZR], RET, 0.09);
    const sl = { k, g, x: XS3[k] ?? -5.6, name, circuit, open: 1 };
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
    // 线：电动阀执行器 → 沿回水支管往上 → 后墙线槽（控制线，深色）；温度传感器 → 往上 → 后墙线槽（信号线，绿色，接法待核）
    const cw = new THREE.Group(), sw = new THREE.Group();
    g.add(cw, sw);
    pipe(cw, [[0.05, YV + 0.1, ZR + 0.15], [0.13, YV + 0.1, ZR + 0.15], [0.13, YV + 0.27, ZR + 0.15], [0.13, YV + 0.27, ZR - 0.02], [0.13, YTR, ZR - 0.02], [0.13, YTR, WZ]], WR, CORD);
    pipe(sw, [[0.03, YT, ZR + 0.17], [0.1, YT, ZR + 0.17], [0.1, YT, ZR + 0.03], [0.1, YTR + 0.02, ZR + 0.03], [0.1, YTR + 0.02, WZ]], WR, GREEN);
    // 牌子（在槽位里，跟着滑）
    const tg = (html, at, cls = TG) => X.tag(g, html, at, cls);
    sl.tags = {
      zone: tg(`<b>${name}</b>`, [0, YTOP + 0.2, (ZS + ZR) / 2]),
      temp: tg("", [0, YT + 0.28, ZR + 0.05]),
    };
    if (k === 0) {
      Object.assign(sl.tags, {
        feel: tg(`今天宴会厅没活动 · 这一路<b>照样走水</b>`, [0, YT + 0.62, ZR], `${TG} tag-warn`),
        cmd: tg("", [0.42, YV + 0.36, ZR], `${TG} tag-cmd`),
        ruleV: tg(`<b>电动阀 × 1</b> · 每个分区支管一套`, [-0.5, YV, ZR + 0.05], `${TG} tag-rule`),
        ruleT: tg(`<b>温度传感器 × 1</b> · 每个分区支管一套`, [-0.5, YT + 0.32, ZR + 0.05], `${TG} tag-rule`), // 往上放一点：正左边是后墙上的箱子
        tbd: tg(`温度信号线画成接 FQ71A · <b>接法待核</b>`, [0.62, YT + 0.12, ZR + 0.1], `${TG} tag-warn`),
        cut: tg(`回水支管上留出装阀门的一段`, [-0.55, YV, ZR + 0.05]),
      });
    }
    Object.assign(sl, { vp, tp, cw, sw, vis });
    return sl;
  });

  // ---------- ② 预设场景：方式一 原有配电箱里导轨的空位（半透明绿框）；方式二 后墙上的预留位（绿色虚线框） ----------
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
  const spot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.39, 0.05), SPOT);
  spot.position.set(-0.01, 0.315, 0.04);
  spot.add(new THREE.LineSegments(new THREE.EdgesGeometry(spot.geometry), new THREE.LineBasicMaterial({ color: "#1f9a50", toneMapped: false })));
  PBX.inside.add(spot);
  const tSpot = X.tag(PBX.inside, `<b>已有：</b>下面三排导轨空着 · 箱里有 220V`, [-0.01, 0.06, 0.1], `${TG} tag-note`);
  item(() => has("oSpot") && tourI() === 1, [M], spot, tSpot);
  {
    const g = new THREE.Group(), MF = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.85, depthWrite: false });
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) / 10;
      for (const [x, y, w, h] of [[FX - BOX.w / 2 + u * BOX.w, BOX.y + BOX.h, 0.03, 0.014], [FX - BOX.w / 2 + u * BOX.w, BOX.y, 0.03, 0.014], [FX - BOX.w / 2, BOX.y + u * BOX.h, 0.014, 0.05], [FX + BOX.w / 2, BOX.y + u * BOX.h, 0.014, 0.05]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MF);
        m.position.set(x, y, -2.985);
        g.add(m);
      }
    }
    g.userData.lib = [M];
    world.add(g);
    item(() => has("nSpot") && !has("fbox"), [M], g);
    item(() => has("nSpot") && !has("fbox") && tourI() === 1, [M],
      T(`<b>预留</b> · 新加的飞奕阀门控制箱挂这里<br>墙上有位置 · 旁边原有配电箱有 220V`, [FX, BOX.y + BOX.h + 0.32, -2.85], `${TG} tag-note`),
      X.tag(PBX.g, `客户原有的机房配电箱`, [0, -0.12, 0.12], TG));
  }

  // ---------- 不在槽位里的牌子 ----------
  item("nosee", [M], T(`<b>？</b> 3 个分区一直全开：哪一路没人用，也照样送冷`, [X1 - 0.2, 1.75, ZR + 0.6], `${TG} tag-warn`));
  item("pre", [M], T(`<b>已有：集水器、分水器</b><br>3 个分区支管：1～2F 组空 · 3F 客房 · 4F 客房`, [X1 - 0.2, 1.75, ZR + 0.6], `${TG} tag-note`));
  item(() => has("pre") && tourI() === 0, [M], X.tag(PBX.g, `已有：机房配电箱 · 阀门可以就近取电`, [0, BOX.h + 0.2, 0.12], TG));
  // ③ 箱子那一站：配套原则牌（箱顶）、怎么装的说明牌 + FQ71A 产品说明牌（开着的门那一侧）
  const REC = [-0.52, 0.62, 0.3], ROLE = [-0.52, 0.2, 0.3]; // 压在开着的门板上：离箱子近，镜头才能拉到 4.5 m 以内（箱里产品的名字牌才显示）
  const seg3 = (i) => LIB.stage === 3 && tourI() === i;
  for (const [B, how] of [[OB, `<b>装进客户原有的机房配电箱</b><br>FQ71A × 3 + 开关电源 120W<br>不另加箱子 · 不贴飞奕标`], [NB, `<b>新加的飞奕阀门控制箱</b> · 门上贴飞奕标<br>FQ71A × 3 + 开关电源 120W 单独装在里面<br>220V 从旁边原有配电箱引`]]) {
    const at3 = () => has("rule") && seg3(2) && B.mine();
    item(at3, [M], X.tag(B.cab.g, `<b>FQ71A × 3</b> · 每个阀门一个　<b>开关电源 120W × 1</b> · 箱里 3 件`, [0, BOX.h + 0.13, 0.1], `${TG} tag-rule`));
    item(() => has("rec") && seg3(2) && B.mine(), [M],
      X.tag(B.cab.g, how, REC, `${TG} tag-note tag-rec`),
      X.tag(B.cab.g, `<b>FQ71A 阀门控制器</b><br>按指令开 / 关电动阀<br>检测阀门有没有动作到位`, ROLE, `${TG} tag-note tag-rec`));
  }
  // ④ 这一步的说明牌
  const stepIs = (k) => LIB.stage === 4 && LIB.anim.has(k);
  item(() => stepIs("fbox"), [M], X.tag(FBX.g, `<b>飞奕阀门控制箱</b>（新加）· 门上贴飞奕标 · 先挂空箱子`, [0, BOX.h + 0.3, 0.1], `${TG} tag-note`));
  item(() => stepIs("trunk"), [M], T(`沿后墙装一段<b>线槽</b> · 各分区的线都走槽里`, [-5.15, YTR + 0.32, -2.85], TG));
  const tPwO = X.tag(PBX.inside, `220V：取自箱里原有的断路器`, [-0.45, 0.66, 0.15], `${TG} tag-note`); // 压在开着的门板上，不挡箱里的线
  item(() => stepIs("opw"), [M], tPwO);
  item(() => has("fpw") && (stepIs("fpw") || (seg3(2) && isNew())), [M], T(`220V · 从旁边原有配电箱引来`, [(PX + FX) / 2, BOX.y - 0.14, -2.78], TG));
  // 云平台（共用的云只在第 1～4 条出现，本条自己画一个；⑤ 巡看走到近景以后收起）
  const tour0 = () => !(LIB.fx && tourI() > 0);
  const cloud = sprite(drawCloud, 0.7, 0.42);
  SIG.add(cloud);
  item(() => has("cloud") && tour0(), [M], cloud);
  // ⑤ 时间线（秒）：0.2～1.4 各分区回水温度（绿光点）沿信号线跑回箱里的 FQ71A；一开始到 2.4 FQ71A 上云（蓝）；1.8 云平台判断；2.4～3.6 云平台 → 箱子（橙，下发）；
  //   3.6～4.4 关阀指令（光点）从箱里的 FQ71A 沿控制线跑到 1～2F 组空的电动阀；4.2～5.0 阀门从开转到关，4.6 起这一路停水（支管变灰）；5.0 主机少出力；5.8 放完
  const TL = { sig: [0.2, 1.4], say: 1.8, dn: [2.4, 3.6], cmd: [3.6, 4.4], shut: [4.2, 5.0], stop: 4.7, note: 5.0, dur: 5.8 };
  item(() => LIB.fx && LIB.fxT > TL.say && tour0(), [M], X.tag(SIG, `1～2F 组空回水只有 <b>9 ℃</b>：今天没人用 → 关掉这一路`, [CLOUD8[0], CLOUD8[1] + 0.6, CLOUD8[2]], `${TG} tag-cmd`)); // 云的上方（下方、右边是箱子和回水温度牌）
  item(() => LIB.fx && LIB.fxT > TL.note, [M], T(`冷量只送给要用的分区 → 主机少出力`, [-5.6, YM + 0.5, ZR + 0.45], `${TG} tag-note`));

  // ---------- 上云（蓝）、下发（橙）：从装 FQ71A 的那个箱子的箱顶出发；通讯光点：信号线（温度 → FQ71A）、控制线（FQ71A → 1～2F 组空电动阀） ----------
  const mkLink = (x) => {
    const tip = new V3(x, BOX.y + BOX.h + 0.06, BOX.z + 0.04);
    return {
      wv: waves(SIG, tip.toArray(), { size: 0.3 }),
      up: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.5, dots: 3, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 }),
      dn: link(SIG, CLOUDV, tip, { color: ORANGE, lift: 0.4, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }),
    };
  };
  const sigPts = (k, bx) => {
    const x = XS3[k], f = fqAt(k);
    return [[x + 0.03, YT, ZR + 0.17], [x + 0.1, YT, ZR + 0.17], [x + 0.1, YT, ZR + 0.03], [x + 0.1, YTR + 0.02, ZR + 0.03], [x + 0.1, YTR + 0.02, WZ], [bx + XRS, YTR + 0.02, WZ], [bx + XRS, BOX.y + f.y - 0.026, WZ], [bx + f.x + 0.03, BOX.y + f.y - 0.026, WZ]];
  };
  const ctlPts = (bx) => {
    const x = XS3[0], f = fqAt(0);
    return [[bx + f.x + 0.06, BOX.y + f.y - 0.012, WZ], [bx + XRC, BOX.y + f.y - 0.012, WZ], [bx + XRC, YTR, WZ], [x + 0.13, YTR, WZ], [x + 0.13, YTR, ZR - 0.02], [x + 0.13, YV + 0.27, ZR - 0.02], [x + 0.13, YV + 0.27, ZR + 0.15], [x + 0.13, YV + 0.1, ZR + 0.15], [x + 0.05, YV + 0.1, ZR + 0.15]];
  };
  const mkDots = (curve) => [0, 1, 2].map(() => pulse(SIG, curve, { color: DOT, r: 0.03 }));
  for (const [B, x] of [[OB, PX], [NB, FX]]) {
    B.link = mkLink(x);
    B.sigDots = [0, 1, 2].map((k) => mkDots(path(sigPts(k, x))));
    B.ctlDots = mkDots(path(ctlPts(x)));
  }

  // ---------- 镜头 ----------
  const slotX = (k) => SLOTS[k].x;
  const bx = (x, up = 0) => box3([x - BOX.w / 2 - 0.03, BOX.y - 0.05, -3.0], [x + BOX.w / 2 + 0.03, BOX.y + BOX.h + up, BOX.z + BOX.d / 2 + 0.03]); // 一个箱子（up：上面再留多高）
  const allBox = () => box3([FX - 0.3, 0.2, -3.0], [-3.15, YTOP + 0.35, ZR + 0.35]); // 两个箱子 + 集分水器 + 支管
  const wires = (x) => box3([x - 0.35, YV - 0.3, -3.0], [-4.3, YTR + 0.2, ZR + 0.3]); // 箱子 + 后墙线槽 + 3 路的阀门、温度传感器
  const cmd = (x) => box3([x - 0.35, YV - 0.3, -3.0], [XS3[0] + 0.45, YTR + 0.15, ZR + 0.3]); // 箱子 → 线槽 → 1～2F 组空这一路
  const recBox = (cab, x) => union(bx(x, 0.12), ptBox(V(cab, [REC[0], 0.4, REC[2]]), 0.15));
  VIEW.b8all = () => ({ box: union(allBox(), ptBox(CLOUD8, 0.6)), dir: [0.32, 0.3, 1] });
  VIEW.b8sec = () => ({ box: allBox(), dir: [0.32, 0.26, 1] });
  VIEW.b8fx = () => ({ box: union(box3([FX - 0.3, 0.7, -3.0], [-3.15, 3.3, ZR + 0.35]), ptBox(CLOUD8, 0.45)), dir: [0.32, 0.2, 1] }); // ⑤ 总览：下面要让出节能横条，上下少框一点（支管顶、基础不框）
  VIEW.b8z0 = () => ({ box: box3([slotX(0) - 0.25, YV - 0.25, ZR - 0.2], [slotX(0) + 0.38, YT + 0.35, ZR + 0.3]), dir: [0.42, 0.14, 1] });
  VIEW.b8rec = () => ({ box: box3([slotX(0) - 0.95, YV - 0.25, ZR - 0.2], [slotX(0) + 1.05, YT + 0.4, ZR + 0.3]), dir: [0.25, 0.12, 1] });
  VIEW.b8z12 = () => ({ box: box3([slotX(1) - 0.3, YV - 0.3, ZR - 0.2], [slotX(2) + 0.4, YT + 0.4, ZR + 0.3]), dir: [0.35, 0.16, 1] });
  VIEW.b8row = () => ({ box: union(allBox(), ptBox(CLOUD6, 0.6)), dir: [0.32, 0.3, 1] });
  VIEW.b8pIn = () => ({ box: bx(PX, 0.05), dir: [0.2, 0.1, 1] }); // 原有配电箱：开着门往里看（门往西开，从正面略偏东看）
  VIEW.b8pRec = () => ({ box: recBox(PBX, PX), dir: [0.18, 0.12, 1] });
  VIEW.b8pW = () => ({ box: wires(PX), dir: [0.25, 0.3, 1] });
  VIEW.b8pCmd = () => ({ box: cmd(PX), dir: [0.3, 0.2, 1] });
  VIEW.b8fSpot = () => ({ box: union(bx(FX, 0.5), bx(PX)), dir: [0.2, 0.15, 1] }); // 方式二 ②：后墙预留位 + 旁边原有配电箱
  VIEW.b8fBox = () => ({ box: union(bx(FX, 0.45), bx(PX)), dir: [0.2, 0.15, 1] }); // 方式二 ④ 挂箱
  VIEW.b8fIn = () => ({ box: bx(FX, 0.05), dir: [0.2, 0.1, 1] });
  VIEW.b8fRec = () => ({ box: recBox(FBX, FX), dir: [0.18, 0.12, 1] });
  VIEW.b8fW = () => ({ box: wires(FX), dir: [0.25, 0.3, 1] });
  VIEW.b8fPw = () => ({ box: union(bx(FX, 0.05), bx(PX, 0.05)), dir: [0.12, 0.1, 1] }); // 方式二 接电：两个箱子一起
  VIEW.b8fCmd = () => ({ box: cmd(FX), dir: [0.3, 0.2, 1] });

  const VT = ["v1", "t1", "v2", "t2", "v3", "t3"];
  const valveSteps = (doors) => [
    { text: "1～2F 组空回水支管：关水、泄水，断开一段管子，用法兰装上电动阀（每个分区支管一套）", show: ["v1"], cam: "b8z0", doors },
    { text: "电动阀上方开孔，插入式装一支温度传感器，测这一路的回水温度", show: ["t1"], cam: "b8z0", doors },
    { text: "3F 客房、4F 客房两路同样各装一套：电动阀、温度传感器", show: ["v2", "t2", "v3", "t3"], cam: "b8z12", doors },
  ];
  const cloudStep = (doors) => ({ text: "通电上云：FQ71A 经 4G 连到飞奕云平台（上云方式待核）", show: ["cloud"], cam: "b8all", doors });
  const stage5 = (name, d, cam) => ({ say: `各分区回水温度送到${name}里的 FQ71A、上云 → 没人用的分区关阀 → 冷量只送给要用的地方。`, doors: [d], tour: [{ label: "各分区 → 云平台", cam: "b8fx", hold: 3.4 }, { label: "1～2F 组空关阀", cam }] });
  const fxText = (name) => `各分区回水温度送到${name}里的 FQ71A、上云：1～2F 组空回水只有 9 ℃（几乎没用冷）→ 云平台下发 → FQ71A 关掉这一路电动阀 → 冷量只送给要用的分区，主机少出力`;
  const plan = {
    v2: true,
    mode: M,
    item: "主机",
    cloudAt: CLOUD8,
    roles: {
      "电动阀": "装在每个分区的回水支管上，开 / 关这一路水",
      FQ71A: "按指令开 / 关电动阀，检测阀门有没有动作到位（开关型阀门用）；每个阀门一个。方式一装进客户原有的机房配电箱，方式二装进新加的飞奕阀门控制箱",
      "温度传感器": "测这一分区的回水温度，看这一路用了多少冷（温度 + 变送器）",
    },
    stages: {
      1: { say: "集水器 3 个分区一直全开：1～2F 宴会厅今天没活动，那一路照样走水送冷。", keys: ["feel", "nosee"], doors: [], cam: "b8sec", quiet: true },
      2: { keys: ["pre", "cut"], doors: [], cam: "b8sec", quiet: true },
      3: { keys: [], doors: [], cam: "b8sec", quiet: true },
      4: { say: "跟着「下一步」一步步装。", cloudScale: 1.6, quiet: true }, // quiet：收起主机名、主机柜「点击开门」牌
      5: { keys: ["cloud"], doors: [], cam: "b8fx", fx: true, quiet: true, cloudScale: 1.6 },
      6: { keys: ["cloud"], doors: [], cam: "b8row", row: true, quiet: true, cloudAt: CLOUD6, cloudScale: 1.6 },
    },
    // 两种装法（plan-library.js 的 ways）：②③⑤⑥ 按装法覆盖 stages 里的几项，④ 各有自己的步骤
    ways: [
      {
        key: "old",
        name: "原有配电箱里加装",
        stages: {
          2: { say: "机房里已有集水器、分水器，分了 3 个分区支管；后墙上客户原有的机房配电箱里，下面三排导轨空着，箱里有 220V。", keys: ["pre", "cut", "oSpot"],
            tour: [{ label: "集水器、分水器", cam: "b8sec", hold: 3.2 }, { label: "原有配电箱 · 导轨空位", cam: "b8pIn" }] },
          3: { say: "每个分区的回水支管上装一套电动阀 + 温度传感器；3 台 FQ71A（每个阀门一个）和开关电源直接装进客户原有的机房配电箱，不另加箱子。",
            keys: ["ofq", ...VT, "trunk", "cw", "sw", "opw", "rule", "rec", "tbd"], doors: ["a8pb"],
            tour: [{ label: "3 个分区", cam: "b8sec", hold: 3.2 }, { label: "1～2F 组空这一路", cam: "b8rec", hold: 3.4 }, { label: "原有配电箱 · FQ71A", cam: "b8pRec" }] },
          4: { say: "跟着「下一步」一步步装：先往原有配电箱里装 FQ71A，再装阀门、温度传感器，拉线、接电，最后上云。" },
          5: stage5("原有配电箱", "a8pb", "b8pCmd"),
          6: { say: "填分区支管数：集水器上的支管、原有配电箱里的 FQ71A、开关电源（1～2 件 50W，3 件以上 120W）跟着变，清单跟着变。", doors: ["a8pb"] },
        },
        steps: [
          { text: "打开后墙上客户原有的机房配电箱（不贴飞奕标），在空着的导轨上卡 3 台 FQ71A（每个阀门一个）和开关电源 120W（箱里 3 件用 120W），不另加箱子", show: ["ofq"], cam: "b8pIn", doors: ["a8pb"] },
          ...valveSteps(["a8pb"]),
          { text: "沿后墙装一段线槽：3 个电动阀的控制线走线槽拉回配电箱，从箱顶进去，各接一台 FQ71A", show: ["trunk", "cw"], cam: "b8pW", doors: ["a8pb"] },
          { text: "3 支温度传感器的信号线同样沿线槽拉回配电箱，接到 FQ71A（接法原文没写，待核）", show: ["sw", "tbd"], cam: "b8pW", doors: ["a8pb"] },
          { text: "接电：开关电源接配电箱里原有的 220V（断路器下口），转成 24V，红、黑线接 3 台 FQ71A", show: ["opw"], cam: "b8pIn", doors: ["a8pb"] },
          cloudStep(["a8pb"]),
        ],
        fx: { text: fxText("原有配电箱"), dur: TL.dur },
      },
      {
        key: "new",
        name: "新加飞奕阀门箱",
        stages: {
          2: { say: "机房里已有集水器、分水器，分了 3 个分区支管；客户原有的机房配电箱旁边，后墙上有位置挂一个新箱子，220V 从原有配电箱引。", keys: ["pre", "cut", "nSpot"],
            tour: [{ label: "集水器、分水器", cam: "b8sec", hold: 3.2 }, { label: "后墙 · 新箱子的预留位", cam: "b8fSpot" }] },
          3: { say: "每个分区的回水支管上装一套电动阀 + 温度传感器；3 台 FQ71A（每个阀门一个）和开关电源装进新加的飞奕阀门控制箱（门上贴飞奕标），客户原有的配电箱不装东西。",
            keys: ["fbox", "ffq", ...VT, "trunk", "cw", "sw", "fpw", "rule", "rec", "tbd"], doors: ["a8fb"],
            tour: [{ label: "3 个分区", cam: "b8sec", hold: 3.2 }, { label: "1～2F 组空这一路", cam: "b8rec", hold: 3.4 }, { label: "飞奕阀门控制箱（新加）", cam: "b8fRec" }] },
          4: { say: "跟着「下一步」一步步装：先挂飞奕阀门控制箱、往箱里装 FQ71A，再装阀门、温度传感器，拉线、接电，最后上云。" },
          5: stage5("飞奕阀门控制箱", "a8fb", "b8fCmd"),
          6: { say: "填分区支管数：集水器上的支管、飞奕阀门控制箱里的 FQ71A、开关电源（1～2 件 50W，3 件以上 120W）跟着变，清单跟着变。", doors: ["a8fb"] },
        },
        steps: [
          { text: "集分水器西头的后墙上（原有配电箱旁边的预留位）挂一个新的飞奕阀门控制箱（门上贴飞奕标），先挂空箱子", show: ["fbox"], cam: "b8fBox", doors: [] },
          { text: "打开飞奕阀门控制箱，往导轨上卡 3 台 FQ71A（每个阀门一个）和开关电源 120W（箱里 3 件用 120W）", show: ["ffq"], cam: "b8fIn", doors: ["a8fb"] },
          ...valveSteps(["a8fb"]),
          { text: "沿后墙装一段线槽：3 个电动阀的控制线走线槽拉到飞奕阀门控制箱，从箱顶进去，各接一台 FQ71A", show: ["trunk", "cw"], cam: "b8fW", doors: ["a8fb"] },
          { text: "3 支温度传感器的信号线同样沿线槽拉到飞奕阀门控制箱，接到 FQ71A（接法原文没写，待核）", show: ["sw", "tbd"], cam: "b8fW", doors: ["a8fb"] },
          { text: "接电：从旁边客户原有的配电箱引一路 220V 到飞奕阀门控制箱，接开关电源，转成 24V，红、黑线接 3 台 FQ71A", show: ["fpw"], cam: "b8fPw", doors: ["a8fb"] },
          cloudStep(["a8fb"]),
        ],
        fx: { text: fxText("飞奕阀门控制箱"), dur: TL.dur },
      },
    ],
    fx: { text: "", dur: TL.dur },
    calc: [{ key: "zones", label: "分区支管数", def: 3, min: 1, max: 30, cam: "b8row" }],
    // 开关电源：装 FQ71A 的箱子 1 个（方式一 原有配电箱 / 方式二 飞奕阀门控制箱），箱里 1～2 件用 50W、3 件以上用 120W
    bom: (v, way) => {
      const w = v.zones <= 2 ? 50 : 120, name = way === "new" ? "新加的飞奕阀门控制箱" : "客户原有的机房配电箱";
      return [
        ["电动阀", v.zones, "每个分区支管一套"],
        ["FQ71A", v.zones, `每个阀门一个（装进${name}）`],
        ["温度传感器", v.zones, "温度 + 变送器：每个分区支管一套"],
        [`开关电源 ${w}W`, 1, `装 FQ71A 的箱子 1 个：箱里 FQ71A × ${v.zones}（1～2 件用 50W，3 件以上用 120W，按柜内实际供电核定）`],
      ];
    },
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的东西收掉） ----------
  const TEMPS = ["1～2F 组空 回水 <b>9.0 ℃</b> · 几乎没用冷", "3F 客房 回水 <b>11.5 ℃</b>", "4F 客房 回水 <b>12.0 ℃</b>"];
  let doorWant = null, lastT = 0, TT = 0;
  function tick(dt, mode) {
    const on = onPlan() && mode === M;
    const fx = on && LIB.fx, t = fx ? LIB.fxT : 0;
    const n = nOf(), xs = xsOf(n), st = LIB.plan?.stages?.[LIB.stage], s4 = LIB.stage === 4;
    TT += dt;
    // ② 方式一：第 1 站看集分水器（配电箱门关着），第 2 站开门看箱里的空位（stages[2].doors 是空的，这里按站开关门）
    const want = on && LIB.stage === 2 && isOld() ? tourI() === 1 : null;
    if (want !== null && want !== doorWant) X.toggle(PBX, want);
    doorWant = want;
    if (fx && t < lastT - 0.3) { // 点了「再放一遍」：镜头巡看也回到开头
      try {
        const L = window.__lib;
        if (L) (L.S.tour.auto = true), L.tourGo(0);
      } catch (err) {
        console.warn("方案库 8：重放时巡看没能回到开头", err);
      }
    }
    lastT = t;
    SPOT.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(TT * 5));
    const shut = fx ? ease((t - TL.shut[0]) / (TL.shut[1] - TL.shut[0])) : 0; // ⑤ 1～2F 组空：阀门从开转到关
    SLOTS.forEach((sl, k) => {
      const live = on && k < n;
      sl.g.visible = live;
      if (live) sl.x += ((xs[k] ?? sl.x) - sl.x) * (1 - Math.exp(-dt / 0.25));
      sl.g.position.x = sl.x;
      const v = (p) => live && (stage6() || (k < 3 && has(`${p}${k + 1}`)));
      sl.cw.visible = v("v") && (stage6() || has("cw"));
      sl.sw.visible = v("t") && (stage6() || has("sw"));
      sl.valve.set(k === 0 ? 1 - shut : 1);
      sl.open = k === 0 ? 1 - shut : 1;
      // 牌子
      hide(sl.tags.zone, !(live && !fx)); // ⑤ 里回水温度牌带分区名，分区名牌先收起
      sl.tags.zone.position.y = YTOP + 0.2 + (stage6() && n > 3 ? (k % 2) * 0.36 : 0); // ⑥ 支管多了，名牌一高一低错开
      hide(sl.tags.temp, !(live && fx && t > 0.15 && k < 3 && (k === 0 || tourI() === 0))); // 第 2 站只看 1～2F 组空这一路，另两路的牌收起
      sl.tags.temp.position.y = YT + 0.28 + (tourI() > 0 ? 0 : k * 0.4); // ⑤ 总览：三块回水温度牌一级比一级高，不叠在一起
      if (fx && k < 3) {
        const done = k === 0 && t > TL.stop;
        setH(sl.tags.temp, done ? "1～2F 组空 · 电动阀<b>已关</b> · 停水" : TEMPS[k]);
        sl.tags.temp.element.classList.toggle("tag-cmd", done);
      }
      if (k === 0) {
        const T0 = sl.tags, near3 = LIB.stage === 3 && tourI() === 1; // ③ 总览只留分区名，牌子到近看这一路那一站再出（11-09 走查：总览里牌子叠成一堆）
        hide(T0.feel, !(live && has("feel")));
        hide(T0.cmd, !(live && fx && t > TL.cmd[0] && tourI() > 0));
        if (fx) setH(T0.cmd, `${isOld() ? "原有配电箱" : "飞奕阀门控制箱"}里的 FQ71A → 电动阀：<b>关</b>`);
        hide(T0.ruleV, !(live && has("rule") && near3));
        hide(T0.ruleT, !(live && has("rule") && near3));
        hide(T0.tbd, !(live && has("tbd") && (near3 || (s4 && LIB.anim.has("tbd")))));
        hide(T0.cut, !(live && has("cut") && tourI() === 0));
      }
    });
    // 两个箱子里的东西：这种装法的那个箱子里才有。FQ71A 件由框架按 userData.when 开关，这里管开关电源、线、牌子
    const nb = stage6() ? n : 3, watt = nb <= 2 ? 50 : 120;
    for (const B of [OB, NB]) {
      const mine = on && B.mine(), inst = mine && (stage6() || has(B.key));
      const opened = B.cab.t > 0.85 && X.camera.position.distanceTo(B.at) < 4.5; // 门开着、镜头在箱子跟前（和框架收箱里产品名字牌的条件一样）
      for (const w of [50, 120]) {
        B.P[w].g.visible = inst && w === watt;
        B.P[w].pw.visible = stage6() || has(B.pwKey); // 24V 出线：接电那一步才接上
      }
      for (let j = 0; j < SLOT_MAX; j++) {
        const f = inst && j < nb;
        B.ctl[j].visible = f && (stage6() || has("cw"));
        B.sig[j].visible = f && (stage6() || has("sw"));
        B.pw[j].visible = f && (stage6() || has(B.pwKey));
      }
      for (const l of B.labels) hide(l, !mine || (stage6() && nb > 3));
      hide(B.psuTag, !(inst && opened && LIB.stage !== 3)); // ③ 箱顶的配套原则牌已经写了开关电源
      if (inst) setH(B.psuTag, `开关电源 ${watt}W · 220V 转 24V`);
      hide(B.tag6, !(mine && stage6()));
      if (mine && stage6()) setH(B.tag6, `<b>${B === OB ? "机房配电箱（客户原有）" : "飞奕阀门控制箱"}</b> · FQ71A × ${nAll()} · 开关电源 ${watt}W${nAll() > SLOT_MAX ? `（画面画 ${SLOT_MAX} 台）` : ""}`);
      // 上云（蓝）：通电上云以后；⑤ 到云平台下发为止（换橙色）。下发（橙）：⑤ 2.4～3.6 秒
      const upOn = mine && has("cloud") && (!fx || t < TL.dn[0]) && tour0() ? 1 : 0;
      B.link.wv(dt, upOn, X.camera);
      B.link.up(dt, upOn, X.camera);
      B.link.dn(dt, mine && fx && t > TL.dn[0] && t < TL.dn[1] ? 1 : 0, X.camera);
      // 光点：⑤ 温度读数沿信号线跑回 FQ71A（三路一起），关阀指令沿控制线跑到 1～2F 组空的电动阀；④ 拉线那两步来回演示一遍
      const loop = (TT % 2.6) / 2.0;
      const uS = mine && fx && t > TL.sig[0] && t < TL.sig[1] ? (t - TL.sig[0]) / (TL.sig[1] - TL.sig[0]) : mine && s4 && LIB.anim.has("sw") && loop <= 1 ? loop : null;
      const uC = mine && fx && t > TL.cmd[0] && t < TL.cmd[1] ? (t - TL.cmd[0]) / (TL.cmd[1] - TL.cmd[0]) : mine && s4 && LIB.anim.has("cw") && loop <= 1 ? loop : null;
      B.sigDots.forEach((ds) => ds.forEach((f, i) => f(uS === null ? null : uS - i * 0.06)));
      B.ctlDots.forEach((f, i) => f(uC === null ? null : uC - i * 0.06));
    }
    // 箱子的名字牌（「点击开门」）：① 留着认位置，② 起换成本条自己的牌子（用 pieceVis，不动 hidden，免得和共用部分互相踩）
    PBX.tag.userData.pieceVis = !(on && LIB.stage >= 2);
    FBX.tag.userData.pieceVis = !on;
    // 箱里的牌子，门没开时收起（牌子总在最上层，会透过箱门露出来）
    if (on && PBX.t < 0.85) hide(tSpot, true), hide(tPwO, true);
    cloud.position.copy(CLOUDV);
    const s = st?.cloudScale ?? 1;
    cloud.scale.set(0.7 * s, 0.42 * s, 1);
  }
  // 保留区域：集分水器这一块（立管那几根不算进来，免得整根总管都留着）
  return { plan, tick, region: [box(X0 - 0.5, 0, -3.0, -3.95, YTOP + 0.1, ZR + 0.4)] };
}
