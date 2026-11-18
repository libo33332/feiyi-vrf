// 方案库 · 风冷热泵 · 小投资 · 第 3 条「本地风盘温控器更换4G」（原文第 98 行，10%*20%：F18G 每个原温控器一个）。网址 ?lib=3，方案号 9。
// 照 01 的 plans/a6.js 写（画面为主 v2，两种装法：11-12 大脑定照 01 第 6 条做两种）。原文只有 F18G 一样，不加别的产品；F18G 接原来的 220V，不配开关电源。
// 作用的原有设备：1F、2F 客房的风机盘管和墙上原来的普通温控器（lib-ac.js 的 OLDT）。换温控器那一套（拆旧、接线、F18G、明装盒、线槽、盲板）在 plans/stat-kit.js，第 6 条也用。
// 故事：① 1F 客人拧到 16 ℃ 高速、2F 今天没人住风盘也一直开着，工程部看不到也管不了 →
//   ② 每个原温控器换一个 F18G → ③ 平台看到每间房 → 橙线下发：1F 设定 16 → 26 ℃、风速自动；2F 空房远程关风盘 → 风盘少开、少开高速 →
//   ④ 先看全局「要换 2 处」，再 1F、2F 各换一遍 → 上云 → ⑤ 填原温控器数，三层客房换好几间（多于 3 间写「另有」）。
// 2026-11-18 晚（bbx-03b，用户「读 18 号……参考着这里的标准进行优化其他的小场景」）照 01 小投资第 1～4 条 11-18 定型的做法改（plan.std18）：
//   ③ 改成点着翻的 7 步（步骤表、时间线在 plans/c3-fx.js）：问题 → F18G 量到 → 4G 上云 → 云下发 → F18G 调整 → 风盘少出力 → 结果；F18G 自带 4G，上云 / 下发都画弧线；
//     指引用 fx-guide 气泡（风盘不是我们的产品，不发光）；云挪到楼外（西墙外、2F 那么高，原来在 2F 客房前面的半空，像加装的设备）。
//   ④ 第 1 步总览「要换 2 处」（编号牌气泡指着两间客房床头墙上要换的位置，安装位浅蓝一亮一暗），之后每步「第 N 处｜」，最后「2 处都装好」上云；
//     方式二装空明装盒那一步盒子落位后浅蓝闪两下（ctx.newBox）；接线那一步 6 根线一根根长出来（stat-kit.js）。
// 数字（16 → 26 ℃、室温 22 ℃、风盘用电约省 10%）都是教学示意，不是实测。
import { mountStats } from "./stat-kit.js";
import { FX_TABLE } from "../plan-fx-table.js";
import { span } from "../fx-steps.js";
import { TL, S3, fx3, fx3Way, inSpan } from "./c3-fx.js";
import { createGuide } from "../fx-guide.js";
import { doorShim } from "./door-shim.js";

export const META = { mode: 9, name: "风冷热泵 · 本地风盘温控器更换4G", products: ["F18G"] };

export default function planC3(ctx) {
  const { X, THREE, LIB, item, world, FLOORS, SIG, VIEW, ptBox, union, box3, WZ, TG, TX, TY, X0 = -7.8, FCUS = [], link, sprite, drawCloud, BLUE, ORANGE } = ctx;
  const M = META.mode;
  doorShim(ctx); // ③ 分步演示开关柜门时 DOORS.ebox 会报错（plan-library.js 的 doorsTo），先垫上
  const V3 = THREE.Vector3;
  const L = ctx.loc ?? ((a, b) => `${a}<br>${b}`);
  let plan = null;
  const OLD = () => LIB.way !== "new";
  const S = mountStats(ctx, { M, floors: [0, 1], way: () => LIB.way, rowKey: "stats", stTour: () => false }); // stTour false：③ 的状态牌这里自己画（照 01 的气泡指引）
  // 楼外的云（11-18 标准第 5 条：放在楼外、比室外地坪 3.8 m 高，别让人以为是加装的设备）：客房在楼的西半边，云放西墙外 4 m、比 2F 顶板略高
  //   （西墙外 2.4 m 时从南边看正好落在楼前沿的「3F · 客房」楼层牌和供水立管旁边，像在楼里）
  const CLOUD3 = [X0 - 4.0, FLOORS[1] + 2.4, 0];
  const CLOUD6 = [X0 - 4.0, FLOORS[2] + 1.6, 0]; // ⑤：三层客房一屏，云放高一层
  const moreStats = X.tag(world, "", [-0.6, FLOORS[0] - 0.5, -3.6], `${TG} tag-warn`);
  const f18 = (j) => () => (OLD() ? S.R[j]?.g : S.R[j]?.gN); // 这种装法的 F18G（产品件）
  const f18At = (j, dy = 0.5) => () => { const r = S.R[j]; return [OLD() ? TX : S.XB, r.y + TY + dy, WZ + 0.25]; };

  // ---------- 现在在哪一块 / 哪一步 ----------
  const fxNow = () => LIB.open && LIB.plan?.mode === M && LIB.stage === 5 && LIB.fx;
  const playing3 = () => fxNow() && LIB.fxT < TL.dur;
  const fxFull = () => fxNow() && LIB.fxT >= TL.dur; // ③ 全显示（进 ③、放完、跳过、切装法）
  const wide3 = () => playing3() && !!LIB.fxWide; // ③ 演示里的全局镜头（plan-library.js 的 fxAim 写 LIB.fxWide）
  const inStep3 = (i) => inSpan(LIB, M, [TL.at[i], TL.at[i + 1]]);
  const local3 = (i) => playing3() && !wide3() && inStep3(i);
  const inCloud = () => inSpan(LIB, M, TL.cloud);

  // ---------- ③ 牌子（先写在哪，再写是什么；③ 里 lib-ac.js 的 locSwap 不换字，这几块自己写全） ----------
  const FCU_AT = (j) => [-1.5, FLOORS[j] + 2.05, -3.9]; // 风盘（main.js 的 ceilingFcu 在 x -1.5、贴后墙吊顶下）前下方
  // 第 1 步全局：两间客房两头的位置牌；局部：两块牌做成气泡顶在两台风盘上
  item(() => wide3() && inStep3(S3.prob), [M], X.tag(world, "1F 客房｜客人拧到 <b>16 ℃ · 高速</b>", [-3.2, FLOORS[0] + 2.7, -3.0], `${TG} tag-warn`));
  item(() => wide3() && inStep3(S3.prob), [M], X.tag(world, "2F 客房｜今天没人住，风盘还开着", [-3.2, FLOORS[1] + 2.7, -3.0], `${TG} tag-warn`));
  const probTag = [0, 1].map((j) => item(() => local3(S3.prob), [M], X.tag(world, j ? "2F 客房 · 风盘｜空房也 <b>24 ℃ · 中速</b> 开着" : "1F 客房 · 风盘｜客人设 16 ℃，<b>高速</b>猛吹", FCU_AT(j), `${TG} tag-warn`)));
  // 第 2 步：1F 那台 F18G 的读数牌放大（照 a3 的温差牌 tag-a3hot）
  const readTag = item(() => playing3() && inStep3(S3.read) && LIB.fxT >= TL.hot[0], [M], X.tag(world, "1F 客房 · F18G｜室温 <b>22 ℃</b> · 设定 <b>16 ℃</b> · 高速", [TX, FLOORS[0] + TY + 0.2, WZ + 0.12], `${TG} tag-warn tag-a3hot`));
  // 第 3、4 步全局：两台 F18G 旁的位置牌（起点 / 终点）和云旁牌
  const upTag = [0, 1].map((j) => item(() => wide3() && inStep3(S3.up), [M], X.tag(world, j ? "2F 客房 · F18G｜空房 · 风盘开着" : "1F 客房 · F18G｜22 ℃ · 设 16 ℃ 高速", [TX, FLOORS[j] + TY + 0.5, WZ + 0.25], TG)));
  const gotTag = [0, 1].map((j) => item(() => wide3() && inStep3(S3.down) && LIB.fxT >= TL.got, [M], X.tag(world, j ? "2F 客房 · F18G｜收到：<b>关风盘</b>" : "1F 客房 · F18G｜收到：设定 <b>26 ℃ · 风速自动</b>", [TX, FLOORS[j] + TY + 0.5, WZ + 0.25], `${TG} tag-cmd`)));
  const cloudIcon = sprite(drawCloud, 1.2, 0.72); // ③ 自己的云（这一块把 lib-ac 的云收起来，云只在上云 / 下发那两步出）
  cloudIcon.position.set(...CLOUD3);
  SIG.add(cloudIcon);
  item(() => inCloud(), [M], cloudIcon);
  item(() => inCloud() && LIB.fxT > TL.say, [M], X.tag(SIG, "楼外 · 飞奕云平台｜1F 设得太低、2F 空房开着 → 改", [CLOUD3[0], CLOUD3[1] + 0.7, CLOUD3[2]], `${TG} tag-cmd`));
  // 第 5 步：1F 那台 F18G 改设定（字跟着时间线变，正在变时外圈橙色一闪一闪）
  const old_ = (v) => `<s class="a3old">${v}</s> → `;
  const setTag = item(() => local3(S3.set), [M], X.tag(world, "", [TX, FLOORS[0] + TY + 0.2, WZ + 0.12], `${TG} tag-cmd`));
  // 第 6 步 / 全显示：两块效果牌（局部时做成气泡顶在两台风盘上）
  const effTag = [0, 1].map((j) => item(() => (playing3() && LIB.fxT >= TL.less[0]) || fxFull(), [M], X.tag(world, j ? "2F 客房 · 风盘｜空房 <b>已远程关掉</b>" : `1F 客房 · 风盘｜${old_("高速")}<b>自动</b>，不再猛吹（设定 26 ℃）`, FCU_AT(j), `${TG} tag-cmd`)));

  // ---------- ③ 上云 / 下发的弧线（F18G 自带 4G，真是无线，画弧线；全局里看得见的大点，一趟约 0.87 秒，照 a3 的 slowUp） ----------
  const CV3 = new V3(...CLOUD3);
  const ARC = { dots: 3, speed: TL.dotSpeed, opacity: 0.95, near: 0.07, far: 0.24 };
  const arcs = [0, 1].map((j) => [S.R[j].tip, S.R[j].tipN].map((tip) => ({ up: link(SIG, tip, CV3, { ...ARC, color: BLUE, lift: 1.0 }), dn: link(SIG, CV3, tip, { ...ARC, color: ORANGE, lift: 0.7 }) })));

  // ---------- ③ 指引（fx-guide.js：牌子挪到产品正上方做成气泡，我们的产品自己发浅蓝光；画面不蒙白） ----------
  const fxGuide = createGuide(ctx)
    .arrow(() => local3(S3.prob), probTag[0], () => FCUS[0]?.g, { glow: false }) // 第 1 步局部：风盘不是我们的产品，只气泡、不发光
    .arrow(() => local3(S3.prob), probTag[1], () => FCUS[1]?.g, { glow: false })
    .arrow(() => playing3() && inStep3(S3.read) && LIB.fxT >= TL.hot[0], readTag, f18(0)) // 第 2 步：读数牌 → 1F 的 F18G
    .arrow(() => local3(S3.set), setTag, f18(0)) // 第 5 步：设定牌 → 1F 的 F18G
    .arrow(() => local3(S3.less), effTag[0], () => FCUS[0]?.g, { glow: false })
    .arrow(() => local3(S3.less), effTag[1], () => FCUS[1]?.g, { glow: false });

  // ---------- ④ 总览「要换 2 处」：两间客房床头墙上要换温控器的位置，浅蓝一亮一暗（lib-ac.js 的 ovSpot）；编号牌做成气泡指着它 ----------
  const ovOn = () => LIB.open && LIB.stage === 4 && LIB.plan?.mode === M && LIB.anim?.has("ov");
  const ovLive = () => ovOn() && !LIB.installWide;
  const spot = (x, y) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), new THREE.MeshBasicMaterial({ color: "#8fd0ff", transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false }));
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.22, 0.22, 0.002)), new THREE.LineBasicMaterial({ color: "#3d8fe0", toneMapped: false })));
    m.position.set(x, y, WZ + 0.03);
    g.add(m);
    world.add(g);
    ctx.ovSpot?.(g, { xray: true }); // 总览时不被楼板、床头挡
    return g;
  };
  const SPOTS = { old: [0, 1].map((j) => spot(TX, FLOORS[j] + TY)), new: [0, 1].map((j) => spot(S.XB, FLOORS[j] + TY)) };
  item(() => ovOn() && OLD(), [M], ...SPOTS.old);
  item(() => ovOn() && !OLD(), [M], ...SPOTS.new);
  const ovTag = [0, 1].map((j) => item(() => ovOn(), [M], X.tag(world, "", [TX, FLOORS[j] + TY + 0.6, WZ + 0.3], `${TG} tag-note`)));
  const OV_HTML = (j) => L(`${ctx.ROOM?.(j + 1) ?? `${j + 1}F 客房`} · 床头墙上`, `<b>${j ? "②" : "①"}</b> 普通温控器换 <b>F18G</b>${OLD() ? "（装回原来的 86 盒）" : "（装在旁边新加的明装盒上）"}`);
  fxGuide
    .arrow(() => ovLive(), ovTag[0], () => (OLD() ? SPOTS.old : SPOTS.new)[0], { glow: false })
    .arrow(() => ovLive(), ovTag[1], () => (OLD() ? SPOTS.old : SPOTS.new)[1], { glow: false });
  // 方式二：空明装盒落位后浅蓝闪两下（照 01 挂新飞奕箱那一步，ctx.newBox；盒子是 stat-kit 画的，落位 = uNb 到 1）
  for (const j of [0, 1]) ctx.newBox?.(`sb${j + 1}`, S.R[j].kit.box, () => S.R[j].uNb >= 0.999);

  // ---------- 镜头 ----------
  // 全局、上云从南边、略偏东看剖面（照 01 第 3 条；这栋楼没有南墙）。比 01 的 S_DIR [0.22, 0.2, 1] 压低一半：客房一层一层叠着，
  //   高处往下看会隔着 2F、3F 楼板（量出来开场 12 / 77 条视线隔着半透明楼板），楼前沿的「1F · 客房」楼层牌也会错到下一层旁边
  const S_DIR = [0.22, 0.1, 1];
  const roomsBox = (n = 2) => box3([-5.0, FLOORS[0] + 0.3, WZ], [-0.8, FLOORS[n - 1] + 2.95, -2.6]); // 客房：床、温控器、风盘
  // 近景都从西边（画面左边）略斜着看：东边是风盘，送风流线正好横在温控器前面
  S.views("s3"); // 温控器近景：s3th1 / s3th2 / s3has / s3rec / s3wire1 / s3wire2 / s3fx2 / s3nSpot / s3nRec / s3nTh1 / s3nTh2 / s3nBox1 / s3nBox2 / s3nWire1 / s3nWire2 / s3nFx2（plans/stat-kit.js）
  VIEW.s3rooms = () => ({ box: roomsBox(2), dir: S_DIR });
  VIEW.c3wide = () => ({ box: union(roomsBox(2), ptBox(CLOUD3, 0.8)), dir: S_DIR }); // 全局：两间客房 + 楼外的云（③ 全局段、④ 上云都用它）
  VIEW.c3fxRm = () => ({ box: union(roomsBox(2), ptBox(FCU_AT(1), 0.3)), dir: S_DIR }); // ③ 两间客房（第 1、6 步局部、全显示）
  // ③ 1F 那台 F18G 近景（产品居中、看得清屏幕上的设定和风速）；读数牌在它上方
  const thBox = (x0, x1) => box3([x0 - 0.22, FLOORS[0] + TY - 0.14, WZ], [x1 + 0.22, FLOORS[0] + TY + 0.3, WZ + 0.12]);
  VIEW.c3fxTh = () => ({ box: thBox(TX, TX), dir: [-0.2, 0.08, 1] });
  VIEW.c3fxThN = () => ({ box: thBox(S.XB, S.XB), dir: [-0.2, 0.08, 1] }); // 方式二：F18G 在明装盒上（86 盒西边 0.3 m），以它为中心，右边露出半截盖了盲板的 86 盒
  VIEW.c3inst0 = () => ({ box: union(roomsBox(2), ptBox([TX, FLOORS[1] + TY + 0.7, WZ + 0.3], 0.3)), dir: S_DIR, pad: 1.05 }); // ④ 总览：两间客房 + 两块编号牌
  VIEW.s3up = VIEW.c3wide; // ④ 最后一步「2 处都装好」上云
  VIEW.s3row = () => ({ box: union(roomsBox(3), ptBox(CLOUD6, 0.7)), dir: [0.3, 0.12, 1] });

  const ALL = ["sr1", "sw1", "sf1", "sr2", "sw2", "sf2"];
  const ALLN = ["sr1", "sb1", "st1", "sw1", "sf1", "sr2", "sb2", "st2", "sw2", "sf2"];
  const RM1 = "1F 客房", RM2 = "2F 客房";
  const siteStep = (n, st) => ({ ...st, text: `第 ${n} 处｜${st.text}` }); // 全角竖线：plan-library.js 安装进度卡的正则只认全角
  const OV_STEP = (way) => ({ text: way === "new" ? "这一条要换 2 处：1F、2F 客房床头墙上的普通温控器，各换一台 F18G，装在旁边新加的明装盒上；一步步看" : "这一条要换 2 处：1F、2F 客房床头墙上的普通温控器，各换一台 F18G，装回原来的 86 盒；一步步看",
    show: ["ov"], cam: "c3inst0", doors: [], phase: "先看全局：要换 2 处" });
  const cloudStep = { text: "2 处都装好：两台 F18G 自带 4G 连到飞奕云平台，平台上看得到、改得了每间房", show: ["cloud", "f18rule"], cam: "s3up", at: "楼外 · 飞奕云平台", pt: CLOUD3, doors: [], phase: "通电上云" };
  plan = {
    v2: true,
    std18: true, // 照 01 小投资四条 11-18 定型的做法（lib-ac.js：牌子先写位置、② 忽闪、④ 线一根根长、总览浅蓝占位、新盒闪两下……）
    ovCabBlink: false, // ④ 总览不闪柜子（这一条没有柜子，看两处浅蓝占位）
    blinkMore: () => (OLD() ? [] : [0, 1].map((j) => S.R[j].kit.box)), // ② 跟着 F18G 一起闪：方式二新加的明装盒（辅材，跟着产品后装的）
    wide: "c3wide", // 全局镜头（③ 演示的全局段；plan-library.js 的 wideOf）
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起
    mode: M,
    item: "风盘",
    cloudAt: CLOUD3,
    roles: { F18G: "换掉原来的普通温控器：控风盘高 / 中 / 低速和水阀，自带 4G 上云，平台远程看、远程改。方式一装回原来的 86 盒，方式二装在旁边新加的飞奕明装盒上" },
    stages: {
      1: { say: "客房用的是普通温控器，不联网：1F 客人拧到 16 ℃ 高速、2F 空房风盘也开着，工程部看不到也管不了。", keys: ["feel", "nosee"], doors: [], cam: "s3rooms", quiet: true,
        tour: [{ label: "两间客房", cam: "s3rooms", hold: 3.4 }, { label: "1F 普通温控器", cam: "s3th1" }] },
      2: { keys: ["has86"], doors: [], cam: "s3has", quiet: true },
      3: { keys: [], doors: [], cam: "s3rec", quiet: true },
      4: { say: "", quiet: true, cloudScale: 1.4 },
      5: { say: FX_TABLE[3].why[0], keys: [], hide: ["cloud", "f18rule"], doors: [], cam: "c3fxRm", fx: true, quiet: true }, // ③ 分步演示的每一步镜头在 c3-fx.js（fx.steps）
      6: { keys: ["cloud"], hide: ["f18rule"], doors: [], cam: "s3row", statRow: true, quiet: true, cloudAt: CLOUD6, cloudScale: 1.4 },
    },
    ways: [
      {
        key: "old",
        name: "原有 86 盒里换装",
        stages: {
          2: { say: "旧温控器装在墙上的 86 盒里，盒里有原来的线（电源、风机高 / 中 / 低、水阀）：F18G 直接换上去、自带 4G，不用布线。" },
          3: { say: "每个原温控器换一个 F18G，装在原来的位置。", keys: [...ALL, "f18rule", "f18rec"], tour: [{ label: "1F · F18G", cam: "s3rec", hold: 3.6 }, { label: "两间客房", cam: "s3rooms" }] },
          6: { say: "填原温控器数，三层客房里换好的跟着加减，清单跟着变。" },
        },
        steps: [
          OV_STEP("old"),
          siteStep(1, { text: "1F 客房：先关掉这一路电，拆下原来的普通温控器，墙上 86 盒里露出原来的线", show: ["sr1"], cam: "s3th1", at: RM1, doors: [], phase: "拆下旧温控器" }),
          siteStep(1, { text: "原来的线一根根接到 F18G 对应的端子：电源 L / N、风机高 / 中 / 低、水阀（不用另外布线）", show: ["sw1"], cam: "s3wire1", at: RM1, doors: [], phase: "接原来的线" }),
          siteStep(1, { text: "F18G 推进原来的 86 盒、拧好螺丝，通电，屏幕亮（先沿用原来的设定）", show: ["sf1"], cam: "s3th1", at: RM1, doors: [], phase: "装上 F18G、通电" }),
          siteStep(2, { text: "2F 客房同样：关电，拆下原来的温控器", show: ["sr2"], cam: "s3th2", at: RM2, doors: [], phase: "拆下旧温控器" }),
          siteStep(2, { text: "原来的线一根根接到 F18G", show: ["sw2"], cam: "s3wire2", at: RM2, doors: [], phase: "接原来的线" }),
          siteStep(2, { text: "F18G 装进 86 盒、通电（每个原温控器换一个）", show: ["sf2"], cam: "s3th2", at: RM2, doors: [], phase: "装上 F18G、通电" }),
          cloudStep,
        ],
        fx: fx3Way("old", "平台看到 1F 设了 16 ℃ 高速、2F 空房风盘还开着 → 远程把 1F 改成 26 ℃ · 风速自动，2F 关掉风盘 → 风盘少开、少开高速（数字是示意）"),
      },
      {
        key: "new",
        name: "新装明装盒",
        stages: {
          2: { say: "旧温控器装在墙上的 86 盒里，盒里有原来的线（电源、风机高 / 中 / 低、水阀）；旁边墙面留着装飞奕明装盒的位置：原 86 盒不动，线引到明装盒。", keys: ["has86", "nSpot86"], cam: "s3nSpot" },
          3: { say: "每个原温控器换一个 F18G，装在旁边新加的飞奕明装盒上；原来的 86 盒盖盲板，线经一小段明装线槽引过去。明装盒是辅材，每台另配一个。", keys: [...ALLN, "f18rule", "f18rec"], cam: "s3nRec", tour: [{ label: "1F · F18G 装在明装盒上", cam: "s3nRec", hold: 3.8 }, { label: "两间客房", cam: "s3rooms" }] },
          6: { say: "填原温控器数，三层客房里换好的跟着加减，清单跟着变；方式二每台另配一个明装盒（辅材，不进清单）。" },
        },
        steps: [
          OV_STEP("new"),
          siteStep(1, { text: "1F 客房：先关掉这一路电，拆下原来的普通温控器，墙上 86 盒里露出原来的线", show: ["sr1"], cam: "s3nTh1", at: RM1, doors: [], phase: "拆下旧温控器" }),
          siteStep(1, { text: "旁边墙面的预留位装一个空的飞奕明装底盒（辅材，侧面贴飞奕标）", show: ["sb1"], cam: "s3nBox1", at: RM1, doors: [], phase: "装空明装盒" }),
          siteStep(1, { text: "装一小段明装线槽，把原来的线从 86 盒引到明装盒；原来的 86 盒盖上盲板", show: ["st1"], cam: "s3nBox1", at: RM1, doors: [], phase: "走线槽、盖盲板" }),
          siteStep(1, { text: "原来的线一根根接到 F18G 对应的端子：电源 L / N、风机高 / 中 / 低、水阀（接原来的 220V，不另配电源）", show: ["sw1"], cam: "s3nWire1", at: RM1, doors: [], phase: "接原来的线" }),
          siteStep(1, { text: "F18G 装到明装盒上、拧好螺丝，通电，屏幕亮（先沿用原来的设定）", show: ["sf1"], cam: "s3nTh1", at: RM1, doors: [], phase: "装上 F18G、通电" }),
          siteStep(2, { text: "2F 客房同样：关电，拆下原来的温控器", show: ["sr2"], cam: "s3nTh2", at: RM2, doors: [], phase: "拆下旧温控器" }),
          siteStep(2, { text: "旁边墙面装空的明装底盒，明装线槽把原来的线引过去，原 86 盒盖上盲板", show: ["sb2", "st2"], cam: "s3nBox2", at: RM2, doors: [], phase: "装明装盒、走线槽" }),
          siteStep(2, { text: "原来的线一根根接到 F18G", show: ["sw2"], cam: "s3nWire2", at: RM2, doors: [], phase: "接原来的线" }),
          siteStep(2, { text: "F18G 装到明装盒上、通电（每个原温控器换一个，每台另配一个明装盒）", show: ["sf2"], cam: "s3nTh2", at: RM2, doors: [], phase: "装上 F18G、通电" }),
          cloudStep,
        ],
        fx: fx3Way("new", "平台看到 1F 设了 16 ℃ 高速、2F 空房风盘还开着 → 远程把 1F 改成 26 ℃ · 风速自动，2F 关掉风盘 → 风盘少开、少开高速（数字是示意）"),
      },
    ],
    fx: fx3(""), // ③ 分步演示：步骤表在 c3-fx.js（两种装法的步骤表在 ways[i].fx）
    calc: [{ key: "stats", label: "原温控器数", def: 2, min: 1, max: 40, cam: "s3row" }],
    // 清单只有 F18G：明装盒（方式二每台另配一个）、盲板、线槽是辅材，不进清单；F18G 接原来的 220V，不配开关电源
    bom: (v, way) => [["F18G", v.stats, way === "new" ? "每个原温控器一个（装在新加的明装盒上）" : "每个原温控器一个（装回原来的 86 盒）"]],
  };

  // ---------- 每帧 ----------
  const setTag_ = (t, h) => { if (t && t.element.dataset.h !== h) (t.element.innerHTML = h), (t.element.dataset.h = h); };
  // ③ 第 5 步 1F 那台 F18G 屏幕上的字（stat-kit.js 的 face）：设定闪两下 26 → 风速 高 → 中 → 自动；之前是客人原来的 16 ℃ 高速
  const FAN = (u) => (u < 1 / 3 ? "高" : u < 2 / 3 ? "中" : "自动");
  const face1 = (t) => {
    if (t < TL.flash[0]) return { set: 16, fan: "高", room: 22 };
    if (t < TL.flash[1]) return { set: Math.floor((t - TL.flash[0]) / 0.1) % 2 ? "" : 26, fan: "高", room: 22 };
    if (t < TL.fan[1]) return { set: 26, fan: FAN((t - TL.fan[0]) / (TL.fan[1] - TL.fan[0])), room: 22 };
    return { set: 26, fan: "自动", room: 22 };
  };
  function tick(dt, mode) {
    const on = LIB.open && mode === M, fx = on && fxNow(), t = fx ? LIB.fxT : 0;
    const off2 = fx && t >= TL.less[0]; // 2F 风盘停（第 6 步起、全显示）
    S.tick(dt, mode, { after: off2, upOn: !fx, dnOn: false, face: fx ? (r, f) => (r.j === 0 && f ? face1(t) : f) : null });
    // 第 6 步起 1F 风盘不再高速：送风流线弱一截（main.js 每帧按开 / 关画送风，这里同一帧之后再按强弱盖一次；dt 给大数 = 直接到这个强弱）
    if (fx && FCUS[0]?.air) FCUS[0].air(10, 1 - 0.6 * span(t, ...TL.less));
    // 第 5 步设定牌的字
    if (on) {
      const fl = t >= TL.flash[0], u = fl ? (t - TL.fan[0]) / (TL.fan[1] - TL.fan[0]) : 0;
      setTag_(setTag, `1F 客房 · F18G｜设定 ${fl ? old_("16") : ""}<b>${fl ? 26 : 16} ℃</b> · 风速 ${u > 0 ? old_("高") : ""}<b>${u > 0 ? FAN(Math.min(1, u)) : "高"}</b>`);
      setTag.element.classList.toggle("tag-a3moving", fx && inSpan(LIB, M, [TL.flash[0], TL.fan[1]]));
      for (const [j, tg] of ovTag.entries()) setTag_(tg, OV_HTML(j));
      // 方式二：F18G 在明装盒上（86 盒西边 0.3 m），牌子跟着挪
      for (const [j, tg] of [...upTag, ...gotTag].entries()) { const p = f18At(j % 2)(); if (Math.abs(tg.position.x - p[0]) > 1e-4) tg.position.x = p[0]; }
      for (const tg of [readTag, setTag]) { const x = OLD() ? TX : S.XB; if (Math.abs(tg.position.x - x) > 1e-4) tg.position.x = x; }
    }
    // 弧线：第 3 步上云（蓝）、第 4 步下发（橙），从这种装法的那台 F18G 出发
    const up = inSpan(LIB, M, TL.up) ? 1 : 0, dn = inSpan(LIB, M, TL.dn) ? 1 : 0;
    for (const pair of arcs) pair.forEach((a, i) => { const mine = on && (i === 1) === !OLD(); a.up(dt, mine ? up : 0, X.camera); a.dn(dt, mine ? dn : 0, X.camera); });
    fxGuide.tick(dt);
    const n = Math.round(LIB.qty?.stats ?? 2), extra = on && LIB.stage === 6 && n > 3;
    moreStats.userData.hidden = !extra;
    if (extra) {
      const h = `另有 <b>${n - 3}</b> 个原温控器（画面只有 3 层客房，清单照填的数）`;
      if (moreStats.element.innerHTML !== h) moreStats.element.innerHTML = h;
    }
  }
  return { plan, tick, region: ["rooms"] };
}
