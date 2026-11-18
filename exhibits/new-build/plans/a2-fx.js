// 方案库第 2 条「主机 + 室内温度计」③ 节能效益的分步演示（2026-11-16 用户：「然后你可以分工开始第二个小场景的改造，改后我验收」；
//   做法、样子照第 1 条 a1-fx.js：用户看了第 1 条旧演示问「所谓演示 只有加了两个描述的标签吗？」，同意改成 5 步分步讲解）。
// 通用部分（每步换讲解、飞镜头、开关柜门、左上角的供需对比条、结果小牌亮一下、跳过 / 再放）在 plan-library.js + fx-steps.js（01-1 的 b4b2143）；
//   这里是第 2 条自己的：步骤表、每步的镜头、三维里的飞线 / 光点 / 牌子 / 读数滚动。a2.js 只调 mountFx2 和 tick。
// 节能原理（表里原话）：「在效果最差的房间安装温度计，保证效果。根据最不利房间的需求，直接调整主机出力，摆脱传统回水温度调节的滞后性」。
// 5 步，点着翻（放到每步的 act 停住，等点下一步）。节奏照 fx-steps.js 的 PACE（11-17 用户：有变化的步骤节奏加快，不然没等到变化就点了下一步）：
//   每步镜头飞 0.6 秒、第 0.7 秒起就动作，单个变化 ≤ 1.5 秒，只看局部的步 3 秒内做完。演示时左上角对比条、下面的节能横条都不出。
// 全局 / 局部（11-17 用户：「不能只局部的跳转，还得考虑到全局的视角，结合着」，统一标准见 plan-library.js 的 fxCam）：第 1 步、第 3 步（客房 → 云 → 机房，跨地方）
//   先全局（WIDE）停 1.5 秒：只挂这一步起点、终点两头的位置牌，中间一根弧线的光点在这 1.5 秒里走完；再 0.6 秒飞到局部，局部的变化马上开始，全局加局部 5 秒内做完。
//   第 2 步（4F 客房）、第 4 步（还在 B1 那个柜子）只看局部。全局镜头读方案顶层 P.wide（④ 安装同一个，bbx-bottom-2 补），没补以前用这里备的 b2fxwide（fx.wide0）
//   1 先讲问题：全局里 3F、4F 客房 →（回水色光点）→ B1 1# 主机，两头各一块位置牌；再拉近 1# 主机（连回水进水管、控制柜），
//     回水管上「回水温度 · 慢半拍」，柜顶「现在：出水 7 ℃ · 按最热天供冷」（第 3.5 秒做完）
//   2 最不利房间：镜头到 4F 客房，温湿度读数「24.5 ℃ · 58%」放大成一块大牌「效果最差的房间 · 这间够凉了，别的房间也够凉」，弹 1.1 秒（第 1.8 秒做完）
//   3 客房 → 云平台 → W01P：全局里两间客房实测牌（起点）、B1 柜子 W01P 的牌（终点），蓝点 客房 → 云、云旁出「两间客房都够凉 → 出水可以调高」、橙点 云 → 柜顶天线；
//     第 2.2 秒拉近 W01P 所在的柜子（方式一 1# 主机控制柜开门；方式二飞奕箱开门），485 线里一颗大绿点 W01P → 主控板（0.8 秒），
//     柜顶指令牌「出水设定 7 → 9 ℃」一格（0.5 ℃）一格变上去（1 秒），主机屏幕的冷冻出水跟着变（第 4.3 秒做完）
//   4 主机少出力：柜门开着看得见 W01P，柜旁效果牌负荷 60 % → 51 %、功率 168 → 143 kW 滚动 1.5 秒（第 2.2 秒做完）
//   5 落到结果：镜头回到全显示的位置（stages[5].cam：1# 主机 + 控制柜 + 功率牌）；放完就是进 ③ 时的样子（原来下面「主机节能 15%」亮一下，11-17 演示时横条收起，不亮）
// 全显示（LIB.fxT ≥ dur：进 ③、放完、跳过、切装法、离开再回来）：指令牌「7 → 9 ℃」、功率 143 kW ↓ 约 15%、屏幕 9.0 ℃ / 51 %（lib-a.js 按 fx.screen 画）；
//   客房实测牌、云旁的牌也摆着（镜头在机房，看不到；转过去看得到）。
//   全显示不用客房 + 机房 + 云一屏：③ 下面结果小牌和换算横条一直全显示，三维只剩约 200 px 高，整栋楼的剖面缩成一小块，牌子叠在一起（11-16 自测截图）。
// 数字全用 a2.js 原来的（客房 24.5 ℃ · 58%、出水 7 → 9 ℃、功率 168 → 143 kW、负荷 60 → 51 %；60 % 是 chiller-cabs.js SCREEN 的默认负荷，① 时屏幕上就是它），
//   都是教学示意，不是实测；功率、负荷按表里主机节能 15%（168 × 0.85、60 % × 0.85）。
// 「效果最差的房间」选 4F 那间（A 楼顶层，这里只是示意哪间最不利，画面上不写原因）。
// 「牌子 → 产品 → 效果」指引（2026-11-17 12:1x 用户：「原理展示的表现 不够明显，得引导到是什么产品达到的这样的效果」，fx-guide.js）：
//   讲产品动作的牌子拉一根橙色箭头落到那台产品上；讲到 W01P 的第 3 步后半、第 4 步柜门开着、W01P 描边发亮、别处淡一层；
//   第 4 步从 W01P 拉箭头到柜子旁边的效果牌（负荷、功率跟着滚），画面另一头那块「1# 主机功率」（a2.js 的 b2kw）第 1～4 步收起，第 5 步回全显示再出
// 牌子先写「在哪」再写「干嘛」（2026-11-17 用户：「演示过程中的标签描述 增加位置指引」「站在小白的角度」），例「B1 机房 · 1# 主机控制柜下部｜W01P → 主控板：出水设定 7 → 9 ℃」
import { fxSteps, stepStart, stepAt, span, live, stepLen, PACE } from "../fx-steps.js";
import { redrawScreen } from "../chiller-panels.js";
import { SCREEN } from "../chiller-cabs.js";
import { FX_TABLE } from "../plan-fx-table.js";
import { sensorSpot, sensorBox } from "./a2-rooms.js";
import { createGuide } from "../fx-guide.js";
import { RET } from "../kit/equipment.js";

const F = FX_TABLE[2];
const FLY = PACE.fly; // 每步（和第 3 步中途换镜头）第几秒起动作：镜头先飞到位
const WIDE = "@wide"; // 全局镜头（plan-library.js 的 fxCam 换成 P.wide / fx.wide0）
// 11-17 下午用户：「原理演示和预设安装的流程还是不够好……在合理的设计一下」——
//   ③ 从 5 步改成 6 步，一步只走一跳，读者不用在一个镜头里同时消化两件事：
//   1 机房的问题（只看得到回水、一直 7 ℃）→ 2 客房装上温度计（看到 24.5 ℃，最难凉的那间够凉别的都够凉）→
//   3 温度上云（客房 → 云平台，全程全局，蓝点走过去、云旁出结论）→ 4 云下发回机房（全局看橙点落到天线，再拉近柜子：
//   W01P → 主控板 → 出水设定 7 → 9 ℃）→ 5 主机少出力（负荷、功率降）→ 6 结果（回全显示，节能约 15%）。
//   全局停 2 秒（原来是 1.5 秒，字多的那两步没读完就拉近了）
const G = FLY + 2.0; // 全局段：镜头飞过去 0.6 秒以后停 2 秒，第 G 秒起飞到局部；局部的变化从 G + FLY 起
const DOT_SPEED = 1.15; // 全局里的光点一趟 1 / 1.15 ≈ 0.87 秒
const ROLL_LEN = 1.5; // 第 5 步负荷、功率滚动
// 每步动作在这一步第几秒做完：1 局部两块牌；2 大牌弹出；3 蓝点走到云、云旁的牌；4 拉近后光点 0.8 秒、设定一格一格 1 秒；5 滚动；6 只是镜头回全显示
const ACT = [G + FLY + 0.6, FLY + 1.1, FLY + 1.6, G + FLY + 1.4, FLY + ROLL_LEN, FLY];
// 讲解句（2026-11-17 下午用户：「我理解不了你说的 温度计装在效果最差的房间、太局限了描述的」）：
//   不再说「效果最差的房间」（要客户先懂什么是「最不利房间」），改成因果链：每间客房都装温度计 → 哪间够凉机房看得到 →
//   最顶上那间最难凉，它够凉，别的房间都够凉 → 出水跟着调。第 2 步的两行都讲「现在能看到什么」，不绕。
const SAY = {
  old: ["机房只看得到回水：水在楼里转一圈才回来，慢半拍，所以主机一直按 7 ℃ 出水，房间到底凉不凉不知道",
    "每间客房都装温度计：房间里凉不凉，机房这边直接看到数；最顶上那间最难凉，它够凉了，别的房间也都够凉",
    "客房温度经 4G 上云：两间客房都够凉，云平台算出来「出水可以调高」", "云平台把指令发给 W01P：经 485 告诉主控板，出水设定从 7 ℃ 调到 9 ℃",
    "W01P 把出水调到 9 ℃，主机少出力：负荷 60 % → 51 %，功率 168 → 143 kW",
    `房间照样够凉，${F.short}节能约 ${F.N}%：房间凉了就把出水调高，不多供`],
};
SAY.new = SAY.old.map((s, i) => (i === 3 ? "云平台把指令发给飞奕箱里的 W01P：经 485 告诉主控板，出水调到 9 ℃" : s)); // 方式二短一截（不写「设定从 7 ℃」，第 1 步讲过）
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a))); // 两种装法每步一样长（dur 用一个）
const steps = (way) => [
  { t: SEC[0], act: ACT[0], say: SAY[way][0], cams: [[0, WIDE], [G, "b2fxret"]] },
  { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: "b2fxrm" },
  { t: SEC[2], act: ACT[2], say: SAY[way][2], cam: WIDE }, // 上云：整段停在全局（这一步本来就是楼外到楼里，拉近反而看不出从哪到哪）
  way === "new"
    ? { t: SEC[3], act: ACT[3], say: SAY.new[3], cams: [[0, WIDE], [G, "b2fxcabb"]], doors: ["b2fy1"] }
    : { t: SEC[3], act: ACT[3], say: SAY.old[3], cams: [[0, WIDE], [G, "b2fxcab"]], doors: ["c1"] },
  { t: SEC[4], act: ACT[4], say: SAY[way][4], cam: way === "new" ? "b2fxeffb" : "b2fxeff", doors: way === "new" ? ["b2fy1"] : ["c1"] }, // 柜门开着看得见 W01P
  { t: SEC[5], act: ACT[5], say: SAY[way][5] },
];
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
// 第 1 步全局：回水色光点 客房 → 1# 主机（RETURN）。第 3 步全局：蓝色点 客房 → 云平台、云旁的牌、橙色点 云平台 → 天线（一直落到拉近柜子以后 0.3 秒，近景里看得见点进了天线）；
//   镜头一到柜子 485 光点 W01P → 主控板、跟着出水设定一格一格变；第 4 步：负荷、功率滚动
const RETURN = [AT(0) + FLY, AT(0) + G + 0.2];
const UP = [AT(2) + FLY, AT(2) + FLY + 0.9], SAY_CLOUD = AT(2) + FLY + 0.6;
const DOWN = [AT(3) + FLY, AT(3) + G + FLY + 0.3], HAND = [AT(3) + G + FLY, AT(3) + G + FLY + 0.8], SET = [AT(3) + G + FLY + 0.4, AT(3) + G + FLY + 1.4];
const ROLL = [AT(4) + FLY, AT(4) + FLY + ROLL_LEN];
export const FX2_T = { down: DOWN, hand: HAND, downSpeed: DOT_SPEED }; // 方式二飞奕箱的下发飞线、485 光点（a1-box.js 的 fxDown、fxHand、fxDownSpeed）
const KW0 = 168, KW1 = 143, KW_DONE = `${KW1} kW ↓ 约 ${F.N}%`; // 143 = 168 × (1 − 15%)，取整
const LOAD0 = 60, LOAD1 = 51; // 负荷也按主机节能 15%（60 % × 0.85）
const OUT0 = 7, OUT1 = 9, OUT_STEP = 0.5; // 出水设定 7 → 9 ℃，一格 0.5 ℃

// ctx：lib-a.js 给的；FB1、path485 第 2 条方式二 1# 飞奕箱和它的 485 线（a1-box.js 的 mountBoxes 返回的）；roomsBox / plinth0 / S_DIR / CLOUD2 是 a2.js 里的（两间客房的框、1# 主机机座、剖面看的方向、云的位置）
export function mountFx2(ctx, { M, isOld, isNew, FB1, path485, roomsBox, plinth0, S_DIR, CLOUD2, batTags = [], kwTag = null }) {
  const { X, THREE, LIB, item, world, c1, CLOUDV, SIG, W01, ROOMS, CHLS, FLOORS, cabBox, ptBox, union, chlBox, link, ORANGE, BLUE, VIEW, V, KW_AT } = ctx;
  const V3 = THREE.Vector3;
  const t = () => LIB.fxT;
  const dur = BASE.dur;
  const TG = "tag tag-main tag-lib";
  const fxOn = () => LIB.fx && LIB.plan?.mode === M;
  const html = (tag, h) => { const b = tag.element.querySelector("b"); if (b && b.innerHTML !== h) b.innerHTML = h; };
  const wide = () => fxOn() && t() < dur && !!LIB.fxWide; // 现在是演示里的全局镜头（plan-library.js 的 fxAim 写 LIB.fxWide）
  const inStep = (i) => fxOn() && t() >= AT(i) && t() < AT(i + 1);

  // ---------- 牌子 ----------
  // 指令牌（照第 1 条 a1-fx.js）：全显示时在柜顶上 1 m（CMD_AT，功率牌在它下面；a2.js 原来方式一放 0.5 m，全显示看 1# 主机时和功率牌叠在一起，11-16 自测截图）；
  //   演示中（第 1～4 步）贴着柜顶、往南挪 20 cm（CMD_NEAR：第 3、4 步镜头拉近柜子，挂在 1 m 高处会出框）。第 1 步拉近后先在柜顶说现在的问题；第 3 步拉近柜子、485 光点出发时出指令牌
  const CMD_AT = [0, c1.h + 1.0, c1.d / 2 + 0.05], CMD_NEAR = [-0.2, c1.h + 0.28, c1.d / 2 + 0.05];
  const nowTag = item(() => fxOn() && !wide() && t() >= G + FLY && t() < AT(1), [M], X.tag(c1.g, "B1 机房 · 1# 主机控制柜｜现在出水 <b>7 ℃</b>，按最热天供冷", CMD_NEAR, `${TG} tag-warn`));
  const cmdOld = X.tag(c1.g, "B1 机房 · 1# 主机控制柜下部｜W01P → 主控板：出水设定 <b>7 → 9 ℃</b>", CMD_AT, `${TG} tag-cmd`);
  const cmdNew = X.tag(c1.g, "B1 机房 · 1# 主机旁的飞奕箱｜W01P 经 485 → 主控板：出水设定 <b>7 → 9 ℃</b>", CMD_AT, `${TG} tag-cmd`);
  item(() => fxOn() && t() >= HAND[0] && isOld(), [M], cmdOld);
  item(() => fxOn() && t() >= HAND[0] && isNew(), [M], cmdNew);
  // 第 1 步：1# 主机回水进水管上「慢半拍」（回水从楼里转一圈才回到这里）。挂在蒸发器进水口往南那段竖管上，离主机名、功率牌远一点
  const [ex, ey, ez] = CHLS[0].p.evapIn;
  const RET_AT = [ex, ey + 0.55, ez + 0.6];
  const retTag = item(() => fxOn() && !wide() && t() > G + FLY + 0.2 && t() < AT(1), [M], X.tag(world, "B1 机房 · 1# 主机回水管｜水在楼里转一圈才回来，<b>慢半拍</b>", RET_AT, `${TG} tag-warn`));
  // 客房实测牌（两间）：第 2 步起出（第 2 步 4F 那块换成下面的大牌）
  const SX = -7.8;
  const realTags = [2, 3].map((fi) => item(() => fxOn() && t() >= AT(1) && !(fi === 3 && t() < AT(2)) && t() < AT(4), [M], X.tag(world, `${fi + 1}F 客房 · 温度计｜实测 <b data-screen='libRoom'></b>`, [SX, FLOORS[fi] + 2.25, -2.9], TG)));
  // 第 2 步：4F 客房（效果最差那间）温湿度读数放大高亮（只是一块大牌，不加光圈）；温湿度自己的小读数牌这一步先收起（tick 里）
  const HOT_AT = [SX, FLOORS[3] + 2.4, -2.9]; // 11-17 抬高 0.25 m：底下留出一截，拉箭头指到温度计（fx-guide.js）
  const hot = item(() => fxOn() && t() >= AT(1) + FLY && t() < AT(2), [M], X.tag(world, `<div class="a2hot-in"><small>4F 客房（顶楼，最难凉的一间）· <i data-sensor-name>4G 低功耗温湿度</i></small><b>24.5 ℃ · 58%</b><span>这间够凉了，别的房间也都够凉</span></div>`, HOT_AT, `${TG} tag-a2hot`));
  // 第 3 步：云旁「两间客房都够凉 → 出水温度可以调高」（a2.js 原来那块，时间改到数据点到了云以后；放完一直在）
  item(() => fxOn() && t() >= SAY_CLOUD, [M], X.tag(world, "楼外 · 飞奕云平台｜两间客房都够凉 → 出水可以调高", [CLOUD2[0], CLOUD2[1] + 0.8, CLOUD2[2]], TG));
  // 全局里两头的位置牌（只在全局镜头时出）：第 1 步 客房（起点）→ 1# 主机（终点）；第 3 步起点是上面两间客房的实测牌，终点是 W01P 所在的柜子
  const WTOP = [0, c1.h + 2.3, c1.d / 2], ROOM_TOP = [SX - 1.4, FLOORS[3] + 3.05, -2.9];
  item(() => wide() && inStep(0), [M], X.tag(world, "3F、4F 客房｜冷水在房间里转一圈", ROOM_TOP, TG));
  item(() => wide() && inStep(0), [M], X.tag(c1.g, "B1 机房 · 1# 主机｜只看得到回水温度", WTOP, `${TG} tag-warn`));
  item(() => wide() && inStep(2), [M], X.tag(world, "两间客房都够凉 → 云平台：出水可以调高", [ROOM_TOP[0], ROOM_TOP[1] + 0.55, ROOM_TOP[2]], TG)); // 第 3 步全局：结论就在楼顶这块，不用拉近
  item(() => wide() && inStep(3) && isOld(), [M], X.tag(c1.g, "B1 机房 · 1# 主机控制柜｜W01P 收到云平台的指令", WTOP, `${TG} tag-cmd`));
  item(() => wide() && inStep(3) && isNew(), [M], X.tag(c1.g, "B1 机房 · 1# 主机旁的飞奕箱｜W01P 收到云平台的指令", WTOP, `${TG} tag-cmd`));

  // 效果牌：挂在 1# 主机控制柜右边（北边，压在旁边主机配电柜的门上，照第 4 条 a4.js 的 KW5），挨着被改的主机；第 4 步负荷、功率跟着滚（tick 里改字）
  const EFF_AT = [c1.w / 2 + 0.44, c1.h * 0.36, c1.d / 2 + 0.05];
  const effTag = item(() => fxOn() && t() >= AT(4) && t() < AT(5), [M], X.tag(c1.g, "", EFF_AT, TG)); // 第 5 步才出（第 1 步原来那块功率牌照旧，镜头里它不压柜子）
  // 1# 主机筒体上、控制柜后上方那一点（控制柜局部坐标，11-18 从第 5 步镜头打射线量的）：第 5 步效果牌做成气泡指着它——11-18 用户截图圈了挂在主机配电柜门上的效果牌：「容易看不出是指向哪里，怕人误会」（第 1 条同一台主机、同一点）
  const SHELL = [-0.31, 0.44, -0.64], SHELL_UP = [-0.31, 0.85, -0.64];
  // 485 线上的小标签（W01P → 主控板那根线的中间）：第 3 步光点出发起到第 4 步
  const T485 = "tag tag-main tag-lib tag-485";
  const on485 = () => fxOn() && t() >= HAND[0] && t() < AT(5);
  const c485 = W01[0].ctl.rs485, l485 = c485 && item(() => on485() && isOld(), [M], X.tag(W01[0].cc.g, "485", c485.getPointAt(0.15).toArray(), T485));
  const l485n = path485?.curve && item(() => on485() && isNew(), [M], X.tag(path485.parent, "485", path485.curve.getPointAt(0.45).toArray(), T485));

  // ---------- 飞线、光点（数据点比原来大：near / far 照第 1 条 a1-fx.js） ----------
  const roomUp = ROOMS.map((r) => link(SIG, r.upV ?? new V3(...r.at), CLOUDV, { color: BLUE, lift: 1.0, dots: 3, speed: DOT_SPEED, opacity: 0.9, near: 0.07, far: 0.24 })); // 两间客房 → 云平台
  const retFlow = ROOMS.map((r) => link(SIG, r.upV ?? new V3(...r.at), new V3(ex, ey, ez), { color: RET, lift: 0.4, dots: 3, speed: DOT_SPEED, opacity: 0.9, near: 0.07, far: 0.24 })); // 第 1 步全局：两间客房 → 1# 主机回水进水口（回水色）
  const down = link(SIG, CLOUDV, W01[0].ctl.antennaTip, { color: ORANGE, lift: 0.6, dots: 3, speed: DOT_SPEED, opacity: 0.95, near: 0.06, far: 0.22 }); // 方式一：云平台 → 1# 主机柜顶天线（方式二那根在 a1-box.js，落在 1# 飞奕箱顶天线）
  // 485 线里的光点（照第 1 条 a1-fx.js 的 bigDot）：安装时那颗 4.5～7 mm、会被柜里器件挡住，近景也看不清；另画一颗 2 cm、亮绿、不被挡（depthTest 关）。
  //   方式一沿主机控制柜里的 485 线（曲线 1 那头是 W01P、0 是主控板）；方式二沿飞奕箱 → 主机控制柜那根（a1-box.js 交出来的 path485，0 在 W01P、1 在主控板）。方式一 485 线自己也加亮
  const bigDot = (parent, curve) => {
    if (!parent || !curve) return () => {};
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: "#16e06e", toneMapped: false, depthTest: false, transparent: true }));
    m.scale.setScalar(0.02);
    m.renderOrder = 13;
    m.visible = false;
    parent.add(m);
    return (u) => { m.visible = u !== null; if (m.visible) m.position.copy(curve.getPointAt(Math.min(1, Math.max(0, u)))); };
  };
  const hand = bigDot(W01[0].cc.g, W01[0].ctl.rs485);
  const handNew = bigDot(path485?.parent, path485?.curve);
  if (!path485) console.warn("第 2 条 ③：没拿到飞奕箱 485 线的路径，方式二不画大光点");
  const wires485 = (W01[0].ctl.kit?.items ?? []).filter((it) => it.phase === "w485").map((it) => it.mesh?.material).filter(Boolean);

  // ---------- 镜头（plan-library.js 的 fitView 按 box 取景：全显示避开左上小卡、下面的结果横条和讲解条；演示每一步避开上方的演示条和小卡） ----------
  // 全显示 / 第 5 步：1# 主机 + 控制柜（屏幕 9.0 ℃ / 51 %）+ 柜顶指令牌 + 功率牌；方式二把飞奕箱框进来
  const CMD = () => ptBox(V(c1, CMD_AT), 0.2);
  VIEW.b2fxall = () => ({ box: union(chlBox(0), cabBox(c1, 0.3), ptBox(KW_AT, 0.25), CMD()), dir: [1, 0.32, 0.55] });
  VIEW.b2fxallb = () => ({ box: union(chlBox(0), cabBox(c1, 0.3), cabBox(FB1, 0.45), ptBox(KW_AT, 0.25), CMD()), dir: [1, 0.32, 0.55] });
  // 1：B1 的 1# 主机，连机座、回水进水管上的「慢半拍」牌、控制柜（柜顶「现在：出水 7 ℃」）、功率牌
  VIEW.b2fxret = () => ({ box: union(chlBox(0), plinth0(), cabBox(c1, 0.36), ptBox(KW_AT, 0.25), ptBox(RET_AT, 0.35)), dir: [1, 0.42, 0.62] });
  // 2：4F 客房，床、温湿度 + 头上的大牌（整间看得出是一间客房）
  // 温度计在床头右边墙上（a2-rooms.js 的 TH_B / TH_W，11-17 10:5x 起两种并排在这里）：床、床头柜和温度计都在画面里
  VIEW.b2fxrm = () => ({ box: new THREE.Box3(new V3(-10.6, FLOORS[3] + 0.4, -3.0), new V3(-6.6, FLOORS[3] + 2.7, -1.2)), dir: [0.12, 0.16, 1] });
  // 3 后半：拉近 W01P 所在的柜子（照第 1 条的 fx1ci / fx1cbi）。方式一柜门开着（合页在南），从东偏北看进柜里：W01P、485 线、主控板，柜顶指令牌；
  //   方式二飞奕箱开门（W01P 和 485 线）+ 旁边主机控制柜（关着，屏幕朝外）
  VIEW.b2fxcab = () => ({ box: cabBox(c1, 0.36), dir: [1, 0.2, -0.42], pad: 1.02 });
  VIEW.b2fxcabb = () => ({ box: union(cabBox(FB1, 0.05), cabBox(c1, 0.36)), dir: [1, 0.2, -0.32], pad: 1.02 });
  // 4：主机控制柜（门关着，屏幕的负荷、出水看得见）+ 功率牌 + 柜顶指令牌；方式二把飞奕箱也框进来
  VIEW.b2fxkw = () => ({ box: union(cabBox(c1, 0.36), ptBox(KW_AT, 0.25)), dir: [1, 0.28, 0.42] });
  VIEW.b2fxkwb = () => ({ box: union(cabBox(c1, 0.36), cabBox(FB1, 0.1), ptBox(KW_AT, 0.25)), dir: [1, 0.28, 0.42] });
  // 4（11-17 起）：柜门开着，W01P、柜顶的指令牌、柜子旁边的效果牌一屏（照第 3 步的 b2fxcab 那个方向看进柜里）
  VIEW.b2fxeff = () => ({ box: union(cabBox(c1, 0.3), ptBox(V(c1, SHELL_UP), 0.3), ptBox(V(c1, CMD_NEAR), 0.12)), dir: [1, 0.2, -0.42], pad: 1.04 }); // SHELL_UP：效果气泡在主机筒体上方
  VIEW.b2fxeffb = () => ({ box: union(cabBox(FB1, 0.05), cabBox(c1, 0.3), ptBox(V(c1, SHELL_UP), 0.3), ptBox(V(c1, CMD_NEAR), 0.12)), dir: [1, 0.2, -0.32], pad: 1.04 });
  // 全局（第 1、3 步开头；方案顶层 P.wide 补上以前用这个，fx.wide0）：两台主机、1# 主机控制柜、两间客房和温度计、云平台、全局的两块位置牌一屏，从南边看剖面（S_DIR）；方式二连 1# 飞奕箱
  VIEW.b2fxwide = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.3), ...(isNew() && FB1 ? [cabBox(FB1, 0.3)] : []), roomsBox(), sensorBox(THREE, LIB, FLOORS), ptBox(CLOUD2, 0.9), ptBox(V(c1, WTOP), 0.2), ptBox(ROOM_TOP, 0.2)), dir: S_DIR });

  // ---------- 读数：功率牌（lib-a.js 读 fx.kw[fxDone ? 1 : 0]）、主机屏幕 ----------
  const kwNow = () => {
    if (!LIB.fx) return `${KW0} kW`; // ①②④⑤ 也读这一项，那时 LIB.fxT 停在离开 ③ 时的值：回到 ① 要是改造前的 168 kW（fx-steps.js 的说明）
    const p = span(t(), ...ROLL);
    return p <= 0 ? `${KW0} kW` : p >= 1 ? KW_DONE : `${Math.round(KW0 - (KW0 - KW1) * p)} kW`;
  };
  const fx = fxSteps({
    steps: steps("old"),
    wide0: "b2fxwide", // 全局镜头：P.wide 没写时用（plan-library.js 的 wideOf）
    text: "客房实测 24.5 ℃，已经够凉 → 云平台 → W01P 经 485 把 1# 主机出水温度从 7 ℃ 调到 9 ℃；房间热了再调回来",
    room: "24.5 ℃ · 58%",
    kw: live(kwNow, KW_DONE),
    screen: { out: "9.0 ℃", load: `${LOAD1} %`, hi: true }, // 放完的屏幕（lib-a.js 画）；演示中一格一格的在下面 tick 里画
  });
  // 方式二只换步骤表（第 1、3、4 步镜头和第 3 步讲解、柜门不一样）；秒数一样，dur、kw、screen 用上面的（plan-library.js 的 useWay 合并）
  const fxNew = { steps: steps("new"), text: "客房实测 24.5 ℃，已经够凉 → 云平台 → 1# 飞奕箱里的 W01P 经 485 把 1# 主机出水温度从 7 ℃ 调到 9 ℃；房间热了再调回来" };

  // ---------- 「牌子 → 产品 → 效果」指引（fx-guide.js） ----------
  const piece = (name, root) => (X.pieces?.[name] ?? []).find((g) => { for (let p = g; p; p = p.parent) if (p === root) return true; return false; }) ?? null;
  const W01P_OLD = piece("W01P", c1.g), W01P_NEW = FB1 ? piece("W01P", FB1.g) : null;
  if (!W01P_OLD || !W01P_NEW) console.warn("第 2 条 ③：没找到柜里 / 飞奕箱里的 W01P，指引线少画一段");
  // 4F 那台温度计（两款挂同一处，01-2 的 a2-rooms.js；这里不认它的变量）：挂点附近 0.6 m 内看得见的那件产品
  const sp4 = new V3(), wp = new V3();
  const seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const sensor4F = () => {
    sp4.set(...sensorSpot(LIB, FLOORS, 3));
    let best = null, bd = 0.6;
    for (const list of Object.values(X.pieces ?? {})) for (const g of list) if (seen(g) && g.getWorldPosition(wp).distanceTo(sp4) < bd) (bd = wp.distanceTo(sp4)), (best = g);
    return best;
  };
  const playingNow = () => fxOn() && t() < dur;
  const inCab = () => playingNow() && t() >= AT(3) + G && t() < AT(5); // 第 4 步后半（拉近柜子）、第 5 步
  const guide = createGuide(ctx)
    .arrow(() => playingNow() && !wide() && t() < AT(1), retTag, () => new V3(ex, ey, ez)) // 第 1 步局部：回水管牌 → 回水进主机那一口
    .arrow(() => playingNow() && !wide() && t() < AT(1), nowTag, () => W01[0].C?.screen) // 第 1 步局部：现状牌 → 主机控制柜门上的屏幕（冷冻出水 7.0 ℃）
    .arrow(() => playingNow() && t() >= AT(1) + FLY && t() < AT(2), hot, sensor4F) // 第 2 步：大牌 → 4F 那台温度计
    .focus(() => playingNow() && t() >= AT(1) + FLY && t() < AT(2), sensor4F, { glow: false })
    .arrow(() => inCab() && isOld(), cmdOld, () => W01P_OLD) // 第 3 步后半起：指令牌 → 柜里的 W01P
    .arrow(() => inCab() && isNew(), cmdNew, () => W01P_NEW)
    .focus(() => inCab() && isOld(), [W01P_OLD].filter(Boolean))
    .focus(() => inCab() && isNew(), [W01P_NEW].filter(Boolean))
    .arrow(() => playingNow() && t() >= AT(4) && t() < AT(5), effTag, () => V(c1, SHELL), { glow: false, dim: false }); // 这一步画面不蒙白（照第 1 条，11-18）。第 5 步：效果牌做成气泡贴在 1# 主机上（主机少出力，功率跟着降；11-18 起，原来是 W01P → 效果牌的箭头）

  // ---------- 每帧（a2.js 的 tick 调；不是本条 / 不在 ③ 时把自己的动画收掉） ----------
  const W = W01[0];
  const roomSmall = [...ROOMS.map((r) => r?.g?.userData?.tag), ...batTags].filter(Boolean); // 3F、4F 温湿度自己的小读数牌（插电款在 lib-a.js、电池款在 a2-rooms.js）
  let T = 0, drawn = null, hotShown = false, mutedRoom = false;
  function tick(dt, mode) {
    T += dt;
    guide.tick(dt);
    const on = LIB.open && mode === M && LIB.fx, now = t(), playing = on && now < dur;
    retFlow.forEach((l) => l(dt, playing && now > RETURN[0] && now < RETURN[1] ? 1 : 0, X.camera));
    roomUp.forEach((l) => l(dt, playing && now > UP[0] && now < UP[1] ? 1 : 0, X.camera));
    down(dt, playing && isOld() && now > DOWN[0] && now < DOWN[1] ? 1 : 0, X.camera);
    { const at = playing && now < AT(5) ? CMD_NEAR : CMD_AT; for (const tg of [cmdOld, cmdNew]) if (tg.position.y !== at[1]) tg.position.set(...at); } // 第 1～5 步贴着柜顶；第 6 步镜头飞回全显示时就回原位，放完那一下不跳
    const h = playing && now > HAND[0] && now < HAND[1] ? (now - HAND[0]) / (HAND[1] - HAND[0]) : null; // 0 → 1：W01P → 主控板
    hand(h !== null && isOld() ? 1 - h : null);
    handNew(h !== null && isNew() ? h : null);
    if (playing && isOld() && now > DOWN[1] - 0.2 && now < HAND[1]) W.leds[2](Math.sin(T * 22) > 0 ? 1 : 0.15); // W01P 收到下发：4G 灯快闪（lib-a.js 先按平常闪过，这里盖掉）
    if (playing && isOld() && now > HAND[0] - 0.1 && now < HAND[1] + 0.2) for (const m of wires485) m.emissiveIntensity = 1.2 + 0.6 * Math.sin(T * 14); // 485 线加亮（lib-a.js 每帧先设平常的亮度）
    // 第 2 步：大牌出来时弹一下（动画放在里面那层 .a2hot-in：外层的 transform 是 CSS2D 定位用的）；两间温湿度自己的小读数牌收起（一个数不出两遍，3F 那块会在画面底边露半截），离开这一步放回原样
    const s = playing ? stepAt(fx, now) : null, inStep2 = !!(s && s.i === 1), inHot = inStep2 && now >= AT(1) + FLY; // 大牌在镜头到位后才出、才弹
    { const [x] = sensorSpot(LIB, FLOORS, 3); if (hot.position.x !== x) hot.position.x = x; } // 大牌在 4F 那台温度计正上方（电池款、插电款在床头右边墙上并排，a2-rooms.js）
    realTags.forEach((tg, j) => { const [x] = sensorSpot(LIB, FLOORS, j + 2); if (tg.position.x !== x) tg.position.x = x; }); // 两间实测牌同样
    if (inHot !== hotShown) {
      hotShown = inHot;
      const el = hot.element.querySelector(".a2hot-in");
      if (el) el.classList.remove("pop"), inHot && (void el.offsetWidth, el.classList.add("pop"));
    }
    const mute = inStep2 || (playing && !!LIB.fxWide && t() < AT(2)) || t() >= AT(4); // 全局里收：第 1、4 步的全局只挂两头位置牌；第 2 步大牌时 4F 那块收起；第 5 步起回到全显示那套
    if (mute !== mutedRoom) (mutedRoom = mute), roomSmall.forEach((tg) => (tg.userData.hidden = mute));
    // 效果牌：第 4 步负荷、功率跟着滚；画面另一头那块「1# 主机功率」第 1～4 步收起（a2.js 每帧先按步骤键开好，这里同一帧再关）
    if (on) {
      const p = span(now, ...ROLL), kw = p <= 0 ? `${KW0} kW` : p >= 1 ? KW_DONE : `${Math.round(KW0 - (KW0 - KW1) * p)} kW`, ld = Math.round(LOAD0 - (LOAD0 - LOAD1) * p);
      const h = `B1 机房 · 1# 主机｜负荷 <b>${ld} %</b> · 功率 <b>${kw}</b>`;
      if (effTag.element.innerHTML !== h) effTag.element.innerHTML = h;
      effTag.element.classList.toggle("tag-cmd", p > 0);
    }
    if (kwTag && playing && ((now >= AT(1) && now < AT(5)) || LIB.fxWide)) kwTag.userData.hidden = true; // 全局里也收：只挂两头的位置牌
    // 出水设定一格一格（0.5 ℃）：7.0 → 9.0
    const nStep = Math.round(((OUT1 - OUT0) / OUT_STEP) * span(now, ...SET)), out = (OUT0 + nStep * OUT_STEP).toFixed(1);
    if (playing && now >= HAND[0]) html(isOld() ? cmdOld : cmdNew, now < SET[0] ? `${OUT0} ℃` : nStep >= (OUT1 - OUT0) / OUT_STEP ? `${OUT0} → ${OUT1} ℃` : `${OUT0} → ${out} ℃`);
    else if (on) html(isOld() ? cmdOld : cmdNew, `${OUT0} → ${OUT1} ℃`);
    // 主机屏幕：第 3 步起冷冻出水跟着变、第 4 步负荷滚动（演示前、放完由 lib-a.js 画，这里不碰）
    const key = playing && now >= SET[0] ? `${out}|${Math.round(LOAD0 - (LOAD0 - LOAD1) * span(now, ...ROLL))}` : null;
    if (key && key !== drawn) {
      const [o, l] = key.split("|");
      try {
        if (redrawScreen(W.C.screen, SCREEN(W.n, W.C.on, { out: `${o} ℃`, load: `${l} %`, hi: nStep > 0 }))) drawn = key;
      } catch (err) { console.warn("第 2 条 ③：主机屏幕没画上，跳过", err); drawn = key; }
    }
    if (!key && drawn) W.screenState = null; // 刚停下（放完、跳过、放到一半离开 ③）：让 lib-a.js 下一帧按它自己的规则重画（不然屏幕停在中途读数）
    if (!key) drawn = null;
  }
  return { fx, fxNew, tick };
}
