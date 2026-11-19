// 方案库 · 供暖 ·「集水器分区增加电动阀控制」三条（原文 355 锅炉 / 409 市政 / 448 水地源热泵，原文一字不差：5%*50%，电动阀 每个分区支管一套；FQ71 每个阀门一个；温度+变送器 每个分区支管一套）。
// 2026-11-12 照 01 的 plans/a8.js（同一条方案，01 做在水冷机组下面）改写成地暖住宅：用户「各方面都跟 01 看齐，只有内容换成我们自己的」。
// 三条共用这一个文件、三维只建一份（用户定「A」：只换热源那一小块）：HEATS 里写每种热源的文字，B1 的热源三维在 main.js 的 HEATSRC（lib-f.js 按当前方案的 heat 显示哪一种）。
// 只装原文这三样：电动阀、FQ71A（原文写 FQ71，产品库只有 FQ71A，同 01）、温度传感器（= 温度 + 变送器）。场景库里的 FQ23S、4G 温湿度、人在传感器方案库里都不出现。
// 房子：两层住宅，每层设备间一组分集水器，一共 4 路（1F 客厅、餐厅，2F 主卧、次卧），每路一个房间。
//   每一路的回水立管（盘管回来、上到集水器那一段）上：下面电动阀（产品库「电动阀」，开 / 关两档：FQ71A 是开关型阀门用），上面一支插入式温度传感器（测这一路的回水温度）。
// 两种装法（照 01 第 8 条，plan.ways）：
//   方式一 old「原有配电箱里加装」：1F 设备间后墙上客户原有的配电箱（PBX，不贴飞奕标），4 台 FQ71A + 75W开关电源 装进去，220V 取箱里原有断路器下口。步骤键 ofq / opw；② 箱里空位 oSpot。
//   方式二 new「新加飞奕阀门箱」：原有配电箱西边先画预留位（nSpot）→ 挂空的飞奕阀门控制箱（FBX，贴飞奕标，fbox）→ 卡 FQ71A 和开关电源（ffq）→ 从原有配电箱引 220V（fpw）。
//   两种都有：每路电动阀 v1～v4、温度传感器 t1～t4；后墙线槽 trunk：每层后墙底下一段、西头一段竖的（2F 的线从这里下到 1F）、1F 箱顶上一段；控制线 cw（深色）、信号线 sw（绿）。
// 一栋房子一个箱子（照 01 一个箱子），一个箱子配一个 75W开关电源（2026-11-13 主理人：只用产品库的模型）。
// 待核（画出来了，标在画面里，同 01）：温度信号线画成接 FQ71A；FQ71A 经 4G 上云。「这一项占供暖用能 50%」原文没说是哪一项，按热源写（锅炉 / 市政供热 / 热泵主机；01 按主机写），待核。
// 故事：① 4 路一直全开，2F 次卧用不上热也照样走热水 → ② 已有分集水器、配电箱 → ③ 每路一套 + 箱里 FQ71A → ④ 一步步装 →
//   ⑤ 各路回水温度 → FQ71A → 上云 → 次卧回水几乎不降温（这一路没在用热；2026-11-13 用户：不说「没人」——方案里没有测人的东西，只看回水温度）→ 云平台下发 → FQ71A 关次卧这一路 → 停水，热源少出力（锅炉少烧 / 少用市政热量 / 热泵少出力）→ ⑥ 填分区支管数。
// 数字（供水 45 ℃、回水 38.0 / 38.5 / 39.0 / 43.5 ℃）都是教学示意。
import { pipe, block, mat } from "../kit/equipment.js";
import { INSTALL_EASE } from "../lib-f.js";

// 三种热源各自的文字（B1 的三维见 main.js 的 HEATSRC）。item：节能卡片里「X 自己省 5% × 占供暖用能 50%」的 X
export const HEATS = {
  boiler: { item: "锅炉", waste: "锅炉照样烧", less: "锅炉少烧", src: "燃气锅炉 · 给 4 个房间供热" },
  city: { item: "市政供热", waste: "照样用着市政的热", less: "少用市政热量（按流量计费的少交热费）", src: "市政热力进户 → 板式换热器 · 给 4 个房间供热" },
  ground: { item: "热泵主机", waste: "热泵照样一直出力", less: "热泵少出力、少耗电", src: "水地源热泵机组 · 给 4 个房间供热" },
};
// seq：方案库序号（网址 lib=N），mode：方案号（接在场景原来 3 个方案后面），heat：热源（HEATS / main.js 的 HEATSRC）
const PRODUCTS = ["电动阀", "FQ71A", "温度传感器"];
export const ZONE_METAS = [
  { seq: 1, mode: 4, heat: "boiler", name: "锅炉 · 集水器分区增加电动阀控制", products: PRODUCTS },
  { seq: 2, mode: 5, heat: "city", name: "市政 · 集水器分区增加电动阀控制", products: PRODUCTS },
  { seq: 3, mode: 6, heat: "ground", name: "水地源热泵 · 集水器分区增加电动阀控制", products: PRODUCTS },
];

export default function buildZone(ctx) {
  const { X, THREE, LIB, world, item, anim, door, psu, SIG, CLOUDV, VIEW, V, box, ptBox, union, sprite, drawCloud, link, waves, pulse, BLUE, ORANGE, GREEN } = ctx;
  const { FLOORS, ROUTES, valveBody, setValve, LIBFLOW, BOILER_AT, Z0 } = ctx;
  const MS = ZONE_METAS.map((m) => m.mode); // 三条共用一份三维：件都登记在这几个方案号下
  const heatOf = () => HEATS[ZONE_METAS.find((m) => m.mode === LIB.plan?.mode)?.heat ?? "boiler"];
  const WR = ctx.WIRE_R ?? 0.007; // 箱外的线
  const V3 = THREE.Vector3;
  const box3 = (a, b) => new THREE.Box3(new V3(...a), new V3(...b));
  const has = (k) => LIB.installed.has(k);
  const onPlan = () => LIB.open && MS.includes(LIB.plan?.mode);
  const stage6 = () => LIB.stage === 6;
  const isOld = () => LIB.way !== "new", isNew = () => LIB.way === "new"; // 方式一「原有配电箱里加装」/ 方式二「新加飞奕阀门箱」
  const tourI = () => LIB.tourI ?? 0;
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const hide = (t, off) => t && t.userData.hidden !== off && (t.userData.hidden = off);
  const setH = (t, h) => t && t.element.innerHTML !== h && (t.element.innerHTML = h);
  const dedupe = (pts) => pts.filter((p, i) => !i || p.some((v, k) => Math.abs(v - pts[i - 1][k]) > 1e-4));
  const path = (pts) => {
    const c = new THREE.CurvePath();
    const q = dedupe(pts);
    for (let i = 1; i < q.length; i++) c.add(new THREE.LineCurve3(new V3(...q[i - 1]), new V3(...q[i])));
    return c;
  };
  const TG = "tag tag-main tag-lib";
  const [F1, F2] = FLOORS;
  const N = ROUTES.length; // 4 路
  const NAMES = ROUTES.map((r) => r.name);
  const FLOOR_OF = ROUTES.map((r) => `${r.fi + 1}F`);
  const SHUT = 3; // ⑤ 关掉的那一路：2F 次卧

  // ---------- 尺寸（米） ----------
  const VY = 0.2, TY = 0.38; // 回水立管上：电动阀、温度传感器离本层地面的高度（回水从下往上流，温度传感器在阀下游、离集水器近；立管只有 0.47 m 高）
  const VSIZE = 0.6, TS = 0.6; // 电动阀、温度传感器的大小（地暖支管细，照场景里原来支路阀的大小）
  const BOX = { w: 0.5, h: 0.8, d: 0.2, y: F1 + 1.25, z: Z0 + 0.1 }, PX = 7.2, FX = 6.62; // 1F 设备间后墙：原有配电箱在东，新加的飞奕阀门控制箱在西（照 01）
  const RAILS = [0.16, 0.3, 0.44, 0.62]; // 导轨：下面三排装 FQ71A，最上面一排开关电源（原有配电箱里还有断路器），同 01
  const ROWS = [0.44, 0.3, 0.16], COLX = [-0.12, 0.1];
  const SLOT_MAX = 6; // 箱里最多画 6 台 FQ71A（同 01）
  const fqAt = (j) => ({ x: COLX[j < 3 ? 0 : 1], y: ROWS[j % 3] - 0.035 });
  const PSX = 0.08, PSY = 0.635;
  const XRC = 0.223, XRS = 0.205, ZW = 0.034; // 箱里右边两根竖线（控制线 / 信号线）
  const WZ = BOX.z - BOX.d / 2 + 0.03 + ZW; // 线在后墙线槽里的 z
  const TRY = F1 + 2.15; // 1F 箱顶上那段线槽的标高（箱顶 F1 + 2.05）
  const XC = (k) => 6.19 + 0.012 * k, XS = (k) => 6.255 + 0.012 * k; // 西头竖着那段线槽里：控制线、信号线
  const CLOUD8 = [10.2, F1 + 2.0, 0.6]; // 11-13 用户：云平台放到楼东边外面、半空，大小跟着镜头远近 // 云平台：房子东边外面、1F 设备间旁（上云的蓝线短）
  const CLOUD6 = [9.9, F1 + 3.2, -1.2];
  const CORD = "#1e2124", RED = "#d8322b", BLK = "#1d1f22", DOT = "#b8ffcf";
  const nAll = () => (stage6() ? Math.max(1, Math.round(LIB.qty?.zones ?? N)) : N); // ⑥ 填的分区数
  const nOf = () => Math.min(N, nAll()); // 房子里画出来的路数（这栋楼只有 4 路）
  const nBox = () => Math.min(SLOT_MAX, nAll()); // 箱里画出来的 FQ71A 台数

  // ---------- 两个箱子（X.cabinet，能开门）：PBX 客户原有的配电箱（不贴飞奕标，一直在）；FBX 新加的飞奕阀门控制箱（贴飞奕标，方式二挂上才出现） ----------
  const mkBox = (x, opts) => {
    const c = X.cabinet({ at: [x, BOX.y, BOX.z], w: BOX.w, h: BOX.h, d: BOX.d, near: true, fly: true, rails: RAILS, ...opts });
    c.g.userData.lib = MS;
    return c;
  };
  const PBX = mkBox(PX, { plate: ["住宅", "配电箱"], logo: false, name: "配电箱（客户原有）" });
  const FBX = mkBox(FX, { plate: ["飞奕", "阀门控制箱"], name: "飞奕阀门控制箱（新加）" });
  door("f1pb", PBX);
  door("f1fb", FBX);
  item(() => true, MS, PBX.g, PBX.tag);
  item("fbox", MS, FBX.g, FBX.tag);
  anim("fbox", MS, (u) => (FBX.g.position.y = BOX.y + (1 - ease(u)) * 0.45), 1.6); // 挂箱：箱子从上面落到预留位上
  // 原有配电箱里客户的东西：最上面一排左半边一只总开关 + 4 只小断路器，进线从箱顶下来（同 01）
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
  // 箱里装我们的东西（两个箱子同一种排法，同 01）：FQ71A × 最多 6、75W开关电源、24V 线、从箱顶下来的控制线 / 信号线
  function fitBox(cab, key, pwKey, mine, side, x0) {
    const I = cab.inside, B = { cab, key, pwKey, mine, fq: [], ctl: [], sig: [], pw: [], labels: [], P: {}, at: new V3(x0, BOX.y, BOX.z), x0 };
    for (let j = 0; j < SLOT_MAX; j++) {
      const { x, y } = fqAt(j);
      const g = X.piece("FQ71A", I);
      g.position.set(x, y, 0.012);
      g.add(X.product("FQ71A", 1.0));
      Object.assign(g.userData, { lib: MS, libOnly: true, cabinet: cab, lift: 0.22, ease: INSTALL_EASE(key), when: () => onPlan() && mine() && (stage6() ? j < nBox() : j < N && has(key)) });
      if (j < N) B.labels.push((g.userData.label = X.tag(g, `FQ71A · ${NAMES[j]}`, [0, 0.05, 0.07]))); // 名字牌贴在这台的正面（01 只有 3 台，牌子放在右一列空位；这里 4 台，右一列有东西）
      B.fq.push(g);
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
      const zz = d * 0.8;
      const pw = new THREE.Group();
      u.g.add(pw);
      pipe(pw, [[-w * 0.3, -h / 2, zz], [-w * 0.3, 0.548 - PSY, zz], [-0.014 - PSX, 0.548 - PSY, zz], [-0.014 - PSX, 0.548 - PSY, 0.02]], 0.0018, RED);
      pipe(pw, [[-w * 0.1, -h / 2, zz + 0.004], [-w * 0.1, 0.544 - PSY, zz + 0.004], [-0.006 - PSX, 0.544 - PSY, zz + 0.004], [-0.006 - PSX, 0.544 - PSY, 0.024]], 0.0018, BLK);
      B.P[watt] = { g: u.g, pw };
    }
    B.psuTag = X.tag(I, "", [side * 0.44, PSY + (side < 0 ? 0.1 : 0), 0.1], "tag tag-dim tag-lib");
    B.tag6 = X.tag(cab.g, "", [0, BOX.h + 0.3, 0.1], `${TG} tag-rule`);
    return B;
  }
  const OB = fitBox(PBX, "ofq", "opw", isOld, 1, PX), NB = fitBox(FBX, "ffq", "fpw", isNew, -1, FX);
  // 220V 进线。方式一：原有配电箱里最右边那只小断路器下口 → 开关电源上排
  item("opw", MS, pipe(PBX.inside, [[-0.065, PSY - 0.04, 0.04], [-0.065, 0.572, 0.04], [0.02, 0.572, 0.04], [0.02, 0.745, 0.04], [0.07, 0.745, 0.04], [0.07, 0.7, 0.04]], 0.004, "#2b2f33"));
  // 方式二：原有配电箱那只小断路器下口 → 两个箱子中间一小段套管 → 飞奕阀门控制箱 → 开关电源上排
  {
    const yw = BOX.y + 0.755, zw = BOX.z - BOX.d / 2 + 0.03 + 0.05, G = new THREE.Group();
    G.userData.lib = MS;
    world.add(G);
    pipe(G, [[PX - BOX.w / 2 + 0.01, yw, zw], [FX + BOX.w / 2 - 0.01, yw, zw]], 0.012, "#4a4f55");
    item("fpw", MS, G,
      pipe(PBX.inside, [[-0.065, PSY - 0.04, 0.04], [-0.065, 0.572, 0.04], [-0.215, 0.572, 0.04], [-0.215, 0.755, 0.04], [-0.25, 0.755, 0.04]], 0.004, "#2b2f33"),
      pipe(FBX.inside, [[0.25, 0.755, 0.05], [0.07, 0.755, 0.05], [0.07, 0.7, 0.05]], 0.004, "#2b2f33"));
  }

  // ---------- 后墙线槽（步骤键 trunk）：每层后墙底下一段 → 西头竖着一段（2F 的线从这里下到 1F）→ 1F 箱顶上一段 → 落进装 FQ71A 的那个箱子 ----------
  const TRUNK = new THREE.Group();
  TRUNK.userData.lib = MS;
  world.add(TRUNK);
  const DUCT = mat("#eef0f1", { rough: 0.6 });
  const XEND = Math.max(...ROUTES.map((r) => r.xr)) + 0.12;
  for (const F of FLOORS) item("trunk", MS, block(TRUNK, [6.17, F + 0.05, Z0 + 0.01], [XEND, F + 0.17, Z0 + 0.1], DUCT));
  item("trunk", MS, block(TRUNK, [6.17, F1 + 0.05, Z0 + 0.01], [6.33, F2 + 0.17, Z0 + 0.1], DUCT));
  item(() => has("trunk") && isOld(), MS, block(TRUNK, [6.17, TRY - 0.05, Z0 + 0.01], [PX + BOX.w / 2 + 0.03, TRY + 0.03, Z0 + 0.1], DUCT));
  item(() => has("trunk") && isNew(), MS, block(TRUNK, [6.17, TRY - 0.05, Z0 + 0.01], [FX + BOX.w / 2 + 0.03, TRY + 0.03, Z0 + 0.1], DUCT));

  // ---------- 每一路：电动阀 + 温度传感器 + 往后墙线槽去的两根线 ----------
  const VTOP = valveBody("电动阀", "y", 0.03, true, VSIZE).top; // 执行器朝前伸出多少
  const ctrlPts = (k, bx) => { // 电动阀执行器 → 后墙底下线槽 → 西头竖线槽 → 1F 箱顶线槽 → 落进箱顶
    const r = ROUTES[k], x = r.xr, zA = r.zR + VTOP * 0.7, yl = r.F + 0.13;
    return dedupe([[x + 0.03, r.F + VY, zA], [x + 0.06, r.F + VY, zA], [x + 0.06, yl, zA], [x + 0.06, yl, WZ], [XC(k), yl, WZ], [XC(k), TRY, WZ], [bx + XRC, TRY, WZ], [bx + XRC, BOX.y + BOX.h + 0.02, WZ]]);
  };
  const SX = -0.088 * TS - 0.013 * TS; // 温度传感器电缆头相对立管中心的 x（模型毫米 -88，探杆偏 13）
  const sigPts = (k, bx) => {
    const r = ROUTES[k], x = r.xr, zE = r.zR + 0.195 * TS, yl = r.F + 0.09;
    return dedupe([[x + SX, r.F + TY, zE], [x - 0.075, r.F + TY, zE], [x - 0.075, yl, zE], [x - 0.075, yl, WZ], [XS(k), yl, WZ], [XS(k), TRY - 0.02, WZ], [bx + XRS, TRY - 0.02, WZ], [bx + XRS, BOX.y + BOX.h + 0.02, WZ]]);
  };
  const SLOTS = ROUTES.map((r, k) => {
    const sl = { k, r, name: r.name };
    const vis = (p) => () => onPlan() && k < nOf() && (stage6() || has(`${p}${k + 1}`));
    // 电动阀（产品件：底部产品卡片能找到、按步骤落下来）
    const vp = X.piece("电动阀");
    vp.position.set(r.xr, r.F + VY, r.zR);
    const vb = valveBody("电动阀", "y", 0.03, true, VSIZE);
    vp.add(vb.g);
    sl.valveG = vb.g;
    Object.assign(vp.userData, { lib: MS, libOnly: true, when: vis("v"), lift: 0.3, ease: INSTALL_EASE(`v${k + 1}`) }); // 顺着立管从上面滑下来、装到位
    // 温度传感器：立管上横着插进去，探头朝后（-z）插进管子，接线盒朝前（同 01）
    const tp = X.piece("温度传感器");
    tp.position.set(r.xr, r.F + TY, r.zR);
    const tm = X.product("温度传感器", TS);
    tm.rotation.x = Math.PI / 2;
    tm.position.set(-0.013 * TS, 0, 0);
    tp.add(tm);
    Object.assign(tp.userData, { lib: MS, libOnly: true, when: vis("t"), lift: 0.35, liftAxis: "z", ease: INSTALL_EASE(`t${k + 1}`) }); // 从前面往后插进管子
    // 线（每层各一组；不跟着装法的部分一直在，进箱子那一截按装法分开）
    const cw = {}, sw = {};
    for (const [B, bx] of [["old", PX], ["new", FX]]) {
      cw[B] = pipe(world, ctrlPts(k, bx), WR, CORD);
      sw[B] = pipe(world, sigPts(k, bx), WR, GREEN);
      cw[B].userData.lib = sw[B].userData.lib = MS;
      cw[B].visible = sw[B].visible = false;
    }
    const tg = (html, at, cls = TG) => X.tag(world, html, at, cls);
    sl.tags = {
      zone: tg(`<b>${FLOOR_OF[k]} ${r.name}</b>`, [r.xr + (k % 2 ? 0.3 : -0.2), r.F + 0.62 + (k % 2) * 0.58, r.zR + 0.12]), // 同一层两路挨得近：一高一低、一左一右错开（远看也不叠）
      temp: tg("", [r.xr, r.F + TY + 0.2 + (k % 2) * 0.45, r.zR + 0.12]), // 同一层两路一高一低错开（嵌在首页的窄框里也不叠）
    };
    if (k === 0) {
      Object.assign(sl.tags, {
        ruleV: tg(`<b>电动阀 × 1</b> · 每个分区支管一套`, [r.xr - 0.55, r.F + VY, r.zR + 0.1], `${TG} tag-rule`),
        ruleT: tg(`<b>温度传感器 × 1</b> · 每个分区支管一套`, [r.xr - 0.55, r.F + TY + 0.12, r.zR + 0.1], `${TG} tag-rule`),
        tbd: tg(`温度信号线画成接 FQ71A · <b>接法待核</b>`, [r.xr - 0.75, r.F + 0.3, r.zR + 0.2], `${TG} tag-warn`), // 左下方：不压这一路的名字牌
        cut: tg(`回水立管上留出装阀门的一段`, [r.xr - 0.5, r.F + VY, r.zR + 0.1]),
      });
    }
    if (k === SHUT) sl.tags.cmd = tg("", [r.xr + 0.45, r.F + VY + 0.3, r.zR + 0.1], `${TG} tag-cmd`);
    Object.assign(sl, { vp, tp, cw, sw, vis });
    return sl;
  });

  // ---------- ② 预设场景：方式一 原有配电箱里导轨的空位（半透明绿框）；方式二 后墙上的预留位（绿色虚线框），同 01 ----------
  const SPOT = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false });
  const spot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.39, 0.05), SPOT);
  spot.position.set(-0.01, 0.315, 0.04);
  spot.add(new THREE.LineSegments(new THREE.EdgesGeometry(spot.geometry), new THREE.LineBasicMaterial({ color: "#1f9a50", toneMapped: false })));
  PBX.inside.add(spot);
  const tSpot = X.tag(PBX.inside, `<b>已有：</b>下面三排导轨空着 · 箱里有 220V`, [-0.01, 0.06, 0.1], `${TG} tag-note`);
  item(() => has("oSpot") && tourI() === 1, MS, spot, tSpot);
  {
    const g = new THREE.Group(), MF = new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.85, depthWrite: false });
    for (let i = 0; i < 10; i++) {
      const u = (i + 0.5) / 10;
      for (const [x, y, w, h] of [[FX - BOX.w / 2 + u * BOX.w, BOX.y + BOX.h, 0.03, 0.014], [FX - BOX.w / 2 + u * BOX.w, BOX.y, 0.03, 0.014], [FX - BOX.w / 2, BOX.y + u * BOX.h, 0.014, 0.05], [FX + BOX.w / 2, BOX.y + u * BOX.h, 0.014, 0.05]]) {
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MF);
        m.position.set(x, y, Z0 + 0.015);
        g.add(m);
      }
    }
    g.userData.lib = MS;
    world.add(g);
    item(() => has("nSpot") && !has("fbox"), MS, g);
    item(() => has("nSpot") && !has("fbox") && tourI() === 1, MS,
      X.tag(world, `<b>预留</b> · 新加的飞奕阀门控制箱挂这里<br>墙上有位置 · 旁边原有配电箱有 220V`, [FX, BOX.y + BOX.h + 0.32, Z0 + 0.15], `${TG} tag-note`),
      X.tag(PBX.g, `客户原有的配电箱`, [0, -0.12, 0.12], TG));
  }

  // ---------- 不在每一路上的牌子 ----------
  const T = (html, at, cls = TG) => X.tag(world, html, at, cls);
  const MF_AT = [6.9, F1 + 2.6, Z0 + 1.1]; // 1F 设备间、箱子上方（不压分集水器上每一路的名字）
  item("feel", MS, T(`2F 次卧用不上热 · 地暖<b>照样一直开</b>`, [2.6, F2 + 1.5, 0.4], `${TG} tag-warn`));
  item("nosee", MS, T(`<b>？</b> 4 路一直全开：哪间用不上热，也照样供热`, MF_AT, `${TG} tag-warn`));
  const tSrc = item("boil", MS, T("", [BOILER_AT[0] - 0.3, 2.7, BOILER_AT[2] + 0.75], TG)); // 文字按热源（tick 里 setH）
  item("pre", MS, T(`<b>已有：每层一组分集水器 · 一共 4 路</b><br>1F 客厅 · 餐厅　2F 主卧 · 次卧`, MF_AT, `${TG} tag-note`));
  item(() => has("pre") && tourI() === 0, MS, X.tag(PBX.g, `已有：配电箱 · 阀门可以就近取电`, [0, BOX.h + 0.2, 0.12], TG));
  // ③ 箱子那一站：配套原则牌（箱顶）、怎么装的说明牌 + FQ71A 产品说明牌（开着的门那一侧），同 01
  const REC = [-0.52, 0.62, 0.3], ROLE = [-0.52, 0.2, 0.3];
  const seg3 = (i) => LIB.stage === 3 && tourI() === i;
  for (const [B, how] of [[OB, `<b>装进客户原有的配电箱</b><br>FQ71A × 4 + 75W开关电源<br>不另加箱子 · 不贴飞奕标`], [NB, `<b>新加的飞奕阀门控制箱</b> · 门上贴飞奕标<br>FQ71A × 4 + 75W开关电源 单独装在里面<br>220V 从旁边原有配电箱引`]]) {
    item(() => has("rule") && seg3(2) && B.mine(), MS, X.tag(B.cab.g, `<b>FQ71A × 4</b> · 每个阀门一个　<b>75W开关电源 × 1</b> · 一个箱子一个`, [0, BOX.h + 0.13, 0.1], `${TG} tag-rule`));
    item(() => has("rec") && seg3(2) && B.mine(), MS,
      X.tag(B.cab.g, how, REC, `${TG} tag-note tag-rec`),
      X.tag(B.cab.g, `<b>FQ71A 阀门控制器</b><br>按指令开 / 关电动阀<br>检测阀门有没有动作到位`, ROLE, `${TG} tag-note tag-rec`));
  }
  // ④ 这一步的说明牌
  const stepIs = (k) => LIB.stage === 4 && LIB.anim.has(k);
  item(() => stepIs("fbox"), MS, X.tag(FBX.g, `<b>飞奕阀门控制箱</b>（新加）· 门上贴飞奕标 · 先挂空箱子`, [0, BOX.h + 0.3, 0.1], `${TG} tag-note`));
  item(() => stepIs("trunk"), MS, T(`沿后墙装<b>线槽</b> · 2F 的线从西头竖着下到 1F`, [6.6, F1 + 2.5, Z0 + 0.15], TG));
  const tPwO = X.tag(PBX.inside, `220V：取自箱里原有的断路器`, [-0.45, 0.66, 0.15], `${TG} tag-note`);
  item(() => stepIs("opw"), MS, tPwO);
  item(() => has("fpw") && (stepIs("fpw") || (seg3(2) && isNew())), MS, T(`220V · 从旁边原有配电箱引来`, [(PX + FX) / 2, BOX.y - 0.14, Z0 + 0.22], TG));
  // 云平台（同 01 第 8 条：本条自己画一个；⑤ 巡看走到近景以后收起）
  const tour0 = () => !(LIB.fx && tourI() > 0);
  const cloud = sprite(drawCloud, 0.7, 0.42);
  SIG.add(cloud);
  item(() => has("cloud") && tour0(), MS, cloud);
  // ⑤ 时间线（秒，同 01）：0.2～1.4 各路回水温度（绿光点）沿信号线跑回箱里的 FQ71A；一开始到 2.4 FQ71A 上云（蓝）；1.8 云平台判断；2.4～3.6 云平台 → 箱子（橙）；
  //   3.6～4.4 关阀指令从箱里的 FQ71A 沿控制线跑到 2F 次卧的电动阀；4.2～5.0 阀门从开转到关，4.7 起这一路停水（盘管变灰、地面暖光慢慢褪）；5.0 锅炉少烧；5.8 放完
  // ⑤ 节能效益时间线（秒；2026-11-13 用户嫌快，5.8 → 13.6 秒）：① 各路 → 云平台 0～6（光点 1.0～3.0，云平台说话 3.4，下发 4.4～5.8）
  //   ② 次卧关阀 6～11，镜头 7.1 到位后：FQ71A → 阀 7.3～8.9，阀 9.0～10.6 转到关，10.2 这一路停水 ③ 2F 次卧 11 起，镜头 12.1 到位，12.3 出结论
  const TL = { s: [6.0, 11.0], sig: [1.0, 3.0], say: 3.4, dn: [4.4, 5.8], cmd: [7.3, 8.9], shut: [9.0, 10.6], stop: 10.2, note: 12.3, dur: 13.6 };
  const cloudSay = item(() => LIB.fx && LIB.fxT > TL.say && tour0(), MS, X.tag(SIG, `2F 次卧回水 <b>43.5 ℃</b>：几乎不降温，没在用热 → 关掉这一路`, [CLOUD8[0], CLOUD8[1] + 0.6, CLOUD8[2]], `${TG} tag-cmd`));
  const tNote = item(() => LIB.fx && LIB.fxT > TL.note, MS, T("", [2.6, F2 + 1.5, 0.4], `${TG} tag-note`)); // 文字按热源（tick 里 setH）

  // ---------- 上云（蓝）、下发（橙）：从装 FQ71A 的那个箱子的箱顶出发；通讯光点：信号线（温度 → FQ71A）、控制线（FQ71A → 次卧电动阀） ----------
  const mkLink = (x) => {
    const tip = new V3(x, BOX.y + BOX.h + 0.06, BOX.z + 0.04);
    return {
      wv: waves(SIG, tip.toArray(), { size: 0.3 }),
      up: link(SIG, tip, CLOUDV, { color: BLUE, lift: 0.5, dots: 3, speed: 0.45, opacity: 0.85, near: 0.03, far: 0.12 }),
      dn: link(SIG, CLOUDV, tip, { color: ORANGE, lift: 0.4, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }),
    };
  };
  const inBox = (bx, j, xr, dy) => { const f = fqAt(j); return [[bx + f.x + 0.03 + (xr === XRC ? 0.03 : 0), BOX.y + f.y - dy, WZ], [bx + xr, BOX.y + f.y - dy, WZ]]; };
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
  const mkDots = (curve) => [0, 1, 2].map(() => pulse(SIG, curve, { color: DOT, r: 0.03 }));
  for (const [B, x] of [[OB, PX], [NB, FX]]) {
    B.link = mkLink(x);
    B.sigDots = ROUTES.map((_, k) => mkDots(path([...sigPts(k, x), ...inBox(x, k, XRS, 0.026).reverse()])));
    B.ctlDots = mkDots(path([...inBox(x, SHUT, XRC, 0.012), ...ctrlPts(SHUT, x).reverse()]));
    B.glowS = ROUTES.map((_, k) => glowLine([...sigPts(k, x), ...inBox(x, k, XRS, 0.026).reverse()]));
    B.glowC = ROUTES.map((_, k) => glowLine([...inBox(x, k, XRC, 0.012), ...ctrlPts(k, x).reverse()]));
  }

  // ---------- 镜头（自动取景） ----------
  const R = ROUTES;
  // 箱子近景从正面略偏东看（东边紧挨着管井里的地暖立管，偏东太多会挡住箱里）
  const bx = (x, up = 0) => box3([x - BOX.w / 2 - 0.03, BOX.y - 0.05, Z0], [x + BOX.w / 2 + 0.03, BOX.y + BOX.h + up, BOX.z + BOX.d / 2 + 0.03]);
  const mfBox = (F) => box3([6.15, F, Z0], [7.95, F + 1.15, -2.3]); // 一层的分集水器 + 4 根立管
  const allBox = () => box3([6.15, F1, Z0], [7.95, F2 + 1.15, -2.3]); // 两层设备间 + 1F 箱子
  const zoneBox = (k, pad = 0.25) => box3([R[k].xr - pad, R[k].F + 0.02, R[k].zR - 0.15], [R[k].xr + pad + 0.12, R[k].F + 0.82, R[k].zR + 0.25]);
  const recBox = (cab, x) => union(bx(x, 0.12), ptBox(V(cab, [REC[0], 0.4, REC[2]]), 0.15));
  const S_DIR = [0.3, 0.24, 1];
  VIEW.f1house = () => ({ box: LIB.plan?.heat === "ground" ? box3([-8, -1.8, -4.1], [8, F2 + 3.1, 3]) : box3([-8, 0, -3], [8, F2 + 3.1, 3]), dir: [0.22, 0.3, 1] }); // 整栋楼：B1 热源、两层房间（水地源热泵：连后墙外的地埋管一起框进来）
  VIEW.f1inlet = () => ({ box: box3([-5.3, 0.2, -3.2], [-3.4, 2.4, -1.4]), dir: [-0.8, 0.22, 0.55] }); // 市政：热力入口（关断阀、除污器、调节阀、热量表）和板换，从西南前方看（东边看会被板换挡住）
  VIEW.f1field = () => ({ box: box3([-6.0, -1.8, -4.2], [-2.6, 4.5, -1.6]), dir: [-0.55, 0.35, -0.75] }); // 水地源热泵：从东北后方往下看机组背面、穿墙的两根管和地埋管
  VIEW.f1mf = () => ({ box: allBox(), dir: S_DIR });
  VIEW.f1mf1 = () => ({ box: union(mfBox(F1), bx(PX)), dir: S_DIR });
  VIEW.f1z0 = () => ({ box: zoneBox(0), dir: [0.4, 0.2, 1] });
  VIEW.f1rec = () => ({ box: union(zoneBox(0, 0.95), zoneBox(1)), dir: [0.25, 0.14, 1] });
  VIEW.f1z123 = () => ({ box: union(zoneBox(1), box3([6.15, F2, Z0], [7.95, F2 + 0.85, -2.3])), dir: S_DIR });
  VIEW.f1all = () => ({ box: union(allBox(), ptBox(CLOUD8, 0.6)), dir: S_DIR });
  VIEW.f1fx = () => ({ box: union(allBox(), ptBox(CLOUD8, 0.45)), dir: S_DIR });
  VIEW.f1room = () => ({ box: box3([-0.9, F2, -3], [8.0, F2 + 3.0, 3]), dir: [0.2, 0.32, 1] }); // ⑤ 最后：2F 次卧 + 设备间
  VIEW.f1row = () => ({ box: union(allBox(), ptBox(CLOUD6, 0.6)), dir: S_DIR });
  VIEW.f1pIn = () => ({ box: bx(PX, 0.05), dir: [0.06, 0.1, 1] });
  VIEW.f1pRec = () => ({ box: recBox(PBX, PX), dir: [0.06, 0.12, 1] });
  VIEW.f1fSpot = () => ({ box: union(bx(FX, 0.5), bx(PX)), dir: [0.2, 0.15, 1] });
  VIEW.f1fBox = () => ({ box: union(bx(FX, 0.45), bx(PX)), dir: [0.2, 0.15, 1] });
  VIEW.f1fIn = () => ({ box: bx(FX, 0.05), dir: [0.06, 0.1, 1] });
  VIEW.f1fRec = () => ({ box: recBox(FBX, FX), dir: [0.06, 0.12, 1] });
  VIEW.f1fPw = () => ({ box: union(bx(FX, 0.05), bx(PX, 0.05)), dir: [0.12, 0.1, 1] });
  VIEW.f1cmd = (x) => ({ box: union(bx(x), zoneBox(SHUT), box3([6.15, F1 + 1.2, Z0], [6.4, F2 + 0.3, -2.8])), dir: S_DIR }); // 箱子 → 竖线槽 → 2F 次卧这一路
  VIEW.f1pCmd = () => VIEW.f1cmd(PX);
  VIEW.f1fCmd = () => VIEW.f1cmd(FX);

  const VT = ROUTES.flatMap((_, k) => [`v${k + 1}`, `t${k + 1}`]);
  const valveSteps = (doors) => [
    { text: "1F 客厅这一路：关水、泄水，回水立管上断开一段，装上电动阀（每个分区支管一套）", show: ["v1"], cam: "f1mf", doors },
    { text: "电动阀上方开孔，插入式装一支温度传感器，测这一路的回水温度", show: ["t1"], cam: "f1mf", doors },
    { text: "1F 餐厅、2F 主卧、2F 次卧三路同样各装一套：电动阀、温度传感器", show: ["v2", "t2", "v3", "t3", "v4", "t4"], cam: "f1mf", doors },
  ];
  const cloudStep = (doors) => ({ text: "通电上云：FQ71A 经 4G 连到飞奕云平台", show: ["cloud"], cam: "f1all", doors });
  const stage5 = (name, d, cam) => ({ say: `各房间回水温度送到${name}里的 FQ71A、上云 → 回水不降温（没在用热）的那一路关阀 → 热水只送给要用的房间。`, doors: [d], tour: [{ label: "各路 → 云平台", say: "各房间回水温度经 FQ71A 上云：2F 次卧回水 43.5 ℃，跟供水 45 ℃ 几乎一样，没在用热", cam: "f1fx", hold: TL.s[0] }, { label: "次卧关阀", say: `云平台下发，${name}里的 FQ71A 关掉 2F 次卧这一路电动阀`, cam: "f1mf", hold: TL.s[1] - TL.s[0] }, { label: "2F 次卧", say: "热水只送给要用的房间，次卧这一路不再白白走热水 → 热源少出力", cam: "f1room" }] });
  const fxText = (name, H) => `各房间回水温度送到${name}里的 FQ71A、上云：2F 次卧回水 43.5 ℃，跟供水 45 ℃ 几乎一样（没在用热）→ 云平台下发 → FQ71A 关掉这一路电动阀 → 热水只送给要用的房间，${H.less}`;
  // 每条方案一个方案对象（plan-library.js 切装法时会改它的 stages，所以每条各建一份）
  const makePlan = (meta) => { const H = HEATS[meta.heat]; return {
    v2: true,
    home: "f1mf", pano: ["f1mf", "f1all", "f1fx", "f1house", "f1row", "f1room"], // 镜头规则见 plan-library.js 的 fly（2026-11-17 用户：镜头少动、别来回跑——平时停在一个固定的全景，管路、走线、阀门、传感器都在全景里看；只有箱子 / 柜子里面才聚焦，看完拉回全景）
    mode: meta.mode,
    heat: meta.heat,
    item: H.item,
    cloudAt: CLOUD8,
    roles: {
      "电动阀": "装在每一路的回水立管上，开 / 关这一路地暖水",
      FQ71A: "按指令开 / 关电动阀，检测阀门有没有动作到位（开关型阀门用）；每个阀门一个。方式一装进客户原有的配电箱，方式二装进新加的飞奕阀门控制箱",
      "温度传感器": "测这一路的回水温度，看这间房用了多少热（温度 + 变送器）",
    },
    stages: {
      1: { say: `4 个房间的地暖一直全开：2F 次卧用不上热，那一路照样走热水，${H.waste}。`, keys: ["feel", "nosee", "boil"], doors: [], cam: "f1house", quiet: true,
        tour: [{ label: "整栋楼", cam: "f1house", hold: 3.4 }, ...(meta.heat === "ground" ? [{ label: "热泵机组 · 室外地埋管", cam: "f1field", hold: 3.6 }] : meta.heat === "city" ? [{ label: "热力入口 · 板式换热器", cam: "f1inlet", hold: 3.6 }] : []), { label: "两层的分集水器", cam: "f1mf" }] }, // 水地源热泵：加一站看地源（11-13 用户）
      2: { keys: ["pre", "cut"], doors: [], cam: "f1mf", quiet: true },
      3: { keys: [], doors: [], cam: "f1mf", quiet: true },
      4: { say: "跟着「下一步」一步步装。", cloudScale: 1.6, quiet: true },
      5: { keys: [], doors: [], cam: "f1fx", fx: true, quiet: true, cloudScale: 1.6 },
      6: { keys: ["cloud"], doors: [], cam: "f1row", quiet: true, cloudAt: CLOUD6, cloudScale: 1.6 },
    },
    // 两种装法（plan-library.js 的 ways）：②③⑤⑥ 按装法覆盖 stages 里的几项，④ 各有自己的步骤（同 01）
    ways: [
      {
        key: "old",
        name: "原有配电箱里加装",
        stages: {
          2: { say: "每层设备间都有分集水器，一共 4 路（1F 客厅、餐厅，2F 主卧、次卧）；1F 设备间后墙上客户原有的配电箱里，下面三排导轨空着，箱里有 220V。", keys: ["pre", "cut", "oSpot"],
            tour: [{ label: "分集水器", cam: "f1mf", hold: 3.2 }, { label: "原有配电箱 · 导轨空位", cam: "f1pIn" }] },
          3: { say: "每一路的回水立管上装一套电动阀 + 温度传感器；4 台 FQ71A（每个阀门一个）和开关电源直接装进客户原有的配电箱，不另加箱子。",
            keys: ["ofq", ...VT, "trunk", "cw", "sw", "opw", "rule", "rec", "tbd"], doors: ["f1pb"],
            tour: [{ label: "4 路", cam: "f1mf", hold: 3.2 }, { label: "1F 客厅这一路", cam: "f1rec", hold: 3.4 }, { label: "原有配电箱 · FQ71A", cam: "f1pRec" }] },
          4: { say: "跟着「下一步」一步步装：先往原有配电箱里装 FQ71A，再装阀门、温度传感器、拉线；线都接完了再接电，最后通电上云。" },
          5: stage5("原有配电箱", "f1pb", "f1pCmd"),
          6: { say: "填分区支管数：每一路的电动阀、温度传感器，原有配电箱里的 FQ71A跟着变（75W开关电源一个箱子一个，不变），清单跟着变。", doors: ["f1pb"] },
        },
        steps: [
          // 2026-11-17：先往箱里装 FQ71A（聚焦箱子）；2026-11-19 技术：先接线再上电，接电挪到拉完线之后，然后全景里装阀门、传感器、拉线
          { text: "打开 1F 设备间后墙上客户原有的配电箱（不贴飞奕标），在空着的导轨上卡 4 台 FQ71A（每个阀门一个）和一个 75W开关电源，不另加箱子", show: ["ofq"], cam: "f1pIn", doors: ["f1pb"] },
          ...valveSteps(["f1pb"]),
          { text: "沿后墙装线槽：4 个电动阀的控制线走线槽拉回配电箱（2F 的从西头竖着下到 1F），从箱顶进去，各接一台 FQ71A", show: ["trunk", "cw"], cam: "f1mf", doors: ["f1pb"] },
          { text: "4 支温度传感器的信号线同样沿线槽拉回配电箱，接到 FQ71A", show: ["sw", "tbd"], cam: "f1mf", doors: ["f1pb"] },
          { text: "接电：开关电源接配电箱里原有的 220V（断路器下口），转成 24V，红、黑线接 4 台 FQ71A", show: ["opw"], cam: "f1pIn", doors: ["f1pb"] },
          cloudStep(["f1pb"]),
        ],
        fx: { text: fxText("原有配电箱", H), dur: TL.dur },
      },
      {
        key: "new",
        name: "新加飞奕阀门箱",
        stages: {
          2: { say: "每层设备间都有分集水器，一共 4 路（1F 客厅、餐厅，2F 主卧、次卧）；1F 设备间客户原有的配电箱旁边，后墙上有位置挂一个新箱子，220V 从原有配电箱引。", keys: ["pre", "cut", "nSpot"],
            tour: [{ label: "分集水器", cam: "f1mf", hold: 3.2 }, { label: "后墙 · 新箱子的预留位", cam: "f1fSpot" }] },
          3: { say: "每一路的回水立管上装一套电动阀 + 温度传感器；4 台 FQ71A（每个阀门一个）和开关电源装进新加的飞奕阀门控制箱（门上贴飞奕标），客户原有的配电箱不装东西。",
            keys: ["fbox", "ffq", ...VT, "trunk", "cw", "sw", "fpw", "rule", "rec", "tbd"], doors: ["f1fb"],
            tour: [{ label: "4 路", cam: "f1mf", hold: 3.2 }, { label: "1F 客厅这一路", cam: "f1rec", hold: 3.4 }, { label: "飞奕阀门控制箱（新加）", cam: "f1fRec" }] },
          4: { say: "跟着「下一步」一步步装：先挂飞奕阀门控制箱、往箱里装 FQ71A，再装阀门、温度传感器、拉线；线都接完了再接电，最后通电上云。" },
          5: stage5("飞奕阀门控制箱", "f1fb", "f1fCmd"),
          6: { say: "填分区支管数：每一路的电动阀、温度传感器，飞奕阀门控制箱里的 FQ71A跟着变（75W开关电源一个箱子一个，不变），清单跟着变。", doors: ["f1fb"] },
        },
        steps: [
          // 2026-11-17：挂箱子在全景里看，往箱里装聚焦箱子，后面的阀门；2026-11-19 技术：先接线再上电，接电（从旁边原有配电箱引线）挪到拉完线之后、拉线都在全景里看
          { text: "1F 设备间后墙上（原有配电箱旁边的预留位）挂一个新的飞奕阀门控制箱（门上贴飞奕标），先挂空箱子", show: ["fbox"], cam: "f1mf", doors: [] },
          { text: "打开飞奕阀门控制箱，往导轨上卡 4 台 FQ71A（每个阀门一个）和一个 75W开关电源", show: ["ffq"], cam: "f1fIn", doors: ["f1fb"] },

          ...valveSteps(["f1fb"]),
          { text: "沿后墙装线槽：4 个电动阀的控制线走线槽拉到飞奕阀门控制箱（2F 的从西头竖着下到 1F），从箱顶进去，各接一台 FQ71A", show: ["trunk", "cw"], cam: "f1mf", doors: ["f1fb"] },
          { text: "4 支温度传感器的信号线同样沿线槽拉到飞奕阀门控制箱，接到 FQ71A", show: ["sw", "tbd"], cam: "f1mf", doors: ["f1fb"] },
          { text: "接电：从旁边客户原有的配电箱引一路 220V 到飞奕阀门控制箱，接开关电源，转成 24V，红、黑线接 4 台 FQ71A", show: ["fpw"], cam: "f1mf", doors: ["f1fb"] },
          cloudStep(["f1fb"]),
        ],
        fx: { text: fxText("飞奕阀门控制箱", H), dur: TL.dur },
      },
    ],
    fx: { text: "", dur: TL.dur },
    calc: [{ key: "zones", label: "分区支管数", def: 4, min: 1, max: 30, cam: "f1row" }],
    // 开关电源：装 FQ71A 的箱子一个箱子配一个 75W开关电源
    bom: (v, way) => {
      const name = way === "new" ? "新加的飞奕阀门控制箱" : "客户原有的配电箱";
      return [
        ["电动阀", v.zones, "每个分区支管一套"],
        ["FQ71A", v.zones, `每个阀门一个（装进${name}）`],
        ["温度传感器", v.zones, "温度 + 变送器：每个分区支管一套"],
        ["75W开关电源", 1, "装 FQ71A 的箱子一个箱子配一个（220V 转 24V）"],
      ];
    },
  }; };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的东西收掉） ----------
  const TEMPS = ["1F 客厅 回水 <b>38.0 ℃</b>", "1F 餐厅 回水 <b>38.5 ℃</b>", "2F 主卧 回水 <b>39.0 ℃</b>", "2F 次卧 回水 <b>43.5 ℃</b> · 几乎不降温"];
  let doorWant = null, lastT = 0, TT = 0;
  function tick(dt, mode) {
    const on = onPlan() && MS.includes(mode);
    const fx = on && LIB.fx, t = fx ? LIB.fxT : 0;
    const n = nOf(), st = LIB.plan?.stages?.[LIB.stage], s4 = LIB.stage === 4;
    TT += dt;
    // ② 方式一：第 1 站看分集水器（配电箱门关着），第 2 站开门看箱里的空位
    const want = on && LIB.stage === 2 && isOld() ? tourI() === 1 : null;
    if (want !== null && want !== doorWant) X.toggle(PBX, want);
    doorWant = want;
    // 时间倒回（再放一遍 / 往回翻一站）由播放条自己切站，这里不用管（2026-11-17 起节能效益一站一站点着看）
    lastT = t;
    SPOT.opacity = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(TT * 5));
    const shut = fx ? ease((t - TL.shut[0]) / (TL.shut[1] - TL.shut[0])) : 0; // ⑤ 2F 次卧：阀门从开转到关
    LIBFLOW.shut[SHUT] = on && fx && t > TL.stop; // 这一路停水（main.js 的 solve 读它：盘管变灰、房间暖光褪）
    SLOTS.forEach((sl, k) => {
      const live = on && k < n;
      const v = (p) => live && (stage6() || has(`${p}${k + 1}`));
      for (const w of ["old", "new"]) {
        const mineW = w === "new" ? isNew() : isOld();
        sl.cw[w].visible = v("v") && mineW && (stage6() || has("cw"));
        sl.sw[w].visible = v("t") && mineW && (stage6() || has("sw"));
      }
      setValve(sl.valveG, !(k === SHUT && shut > 0.5));
      // 牌子
      hide(sl.tags.zone, !(live && !fx));
      hide(sl.tags.temp, !(live && fx && t > 0.15 && (tourI() === 0 || k === SHUT)));
      if (fx) {
        const done = k === SHUT && t > TL.stop;
        setH(sl.tags.temp, done ? "2F 次卧 · 电动阀<b>已关</b> · 停水" : TEMPS[k]);
        sl.tags.temp.element.classList.toggle("tag-cmd", done);
      }
      if (k === 0) {
        const T0 = sl.tags, near3 = LIB.stage === 3 && tourI() === 1;
        hide(T0.ruleV, !(live && has("rule") && near3));
        hide(T0.ruleT, !(live && has("rule") && near3));
        hide(T0.tbd, true || !(live && has("tbd") && (near3 || (s4 && LIB.anim.has("tbd")))));
        hide(T0.cut, !(live && has("cut") && tourI() === 0));
      }
      if (k === SHUT) {
        hide(sl.tags.cmd, !(live && fx && t > TL.cmd[0] && tourI() > 0));
        if (fx) setH(sl.tags.cmd, `${isOld() ? "原有配电箱" : "飞奕阀门控制箱"}里的 FQ71A → 电动阀：<b>关</b>`);
      }
    });
    hide(tNote, !(on && fx && t > TL.note && tourI() === 2)); // 走到 2F 次卧那一站再出
    if (on) setH(tNote, `次卧这一路<b>已关</b> · 热水只送给要用的房间 → ${heatOf().less}`), setH(tSrc, heatOf().src);
    // 两个箱子里的东西：这种装法的那个箱子里才有。FQ71A 件由框架按 userData.when 开关，这里管开关电源、线、牌子（同 01）
    const nb = stage6() ? nBox() : N, watt = 75;
    for (const B of [OB, NB]) {
      const mine = on && B.mine(), inst = mine && (stage6() || has(B.key));
      const opened = B.cab.t > 0.85 && X.camera.position.distanceTo(B.at) < 4.5;
      for (const w of [75]) {
        B.P[w].g.visible = inst && w === watt;
        B.P[w].pw.visible = stage6() || has(B.pwKey);
      }
      for (let j = 0; j < SLOT_MAX; j++) {
        const f = inst && j < nb;
        B.ctl[j].visible = f && (stage6() || has("cw"));
        B.sig[j].visible = f && (stage6() || has("sw"));
        B.pw[j].visible = f && (stage6() || has(B.pwKey));
      }
      for (const l of B.labels) hide(l, !mine || (stage6() && nb > N));
      hide(B.psuTag, !(inst && opened && LIB.stage !== 3));
      if (inst) setH(B.psuTag, `75W开关电源 · 220V 转 24V`);
      hide(B.tag6, !(mine && stage6()));
      if (mine && stage6()) setH(B.tag6, `<b>${B === OB ? "配电箱（客户原有）" : "飞奕阀门控制箱"}</b> · FQ71A × ${nAll()} · 75W开关电源${nAll() > SLOT_MAX ? `（箱里画 ${SLOT_MAX} 台）` : ""}${nAll() > N ? ` · 这栋楼画了 ${N} 路` : ""}`);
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
    if (on && PBX.t < 0.85) hide(tSpot, true), hide(tPwO, true); // 箱里的牌子，门没开时收起
    cloud.position.copy(CLOUDV);
    const SCN = st?.cloudScale ?? 1;
    // 云平台大小跟着镜头远近（11-13 用户：大场景镜头下云太小、看不出在楼外面）：离得越远放得越大，屏幕上大致一样大；近景不小于这一块写的 cloudScale
    const csc = Math.max(SCN, 0.13 * X.camera.position.distanceTo(CLOUDV));
    cloud.scale.set(0.7 * csc, 0.42 * csc, 1);
    cloudSay.position.set(CLOUDV.x, CLOUDV.y + 0.21 * csc + 0.3, CLOUDV.z);
  }
  // 保留区域：B1 热源、水箱、泵，两层设备间（分集水器、立管、箱子）
  const region = [box(-6.7, 0, -3.05, 3.4, 3.7, 1.6), ...FLOORS.map((F) => box(6.12, F - 0.02, -3.05, 8.05, F + 3.0, -1.6))];
  return { plans: Object.fromEntries(ZONE_METAS.map((m) => [m.seq, makePlan(m)])), regions: Object.fromEntries(ZONE_METAS.map((m) => [m.seq, region])), tick };
}
