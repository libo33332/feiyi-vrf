// 方案库第 1 条「单控主机 + 天气预报」③ 节能效益的分步演示（2026-11-16 用户看了旧演示——3.4 秒、镜头不动、最后两块牌子变一下——问
//   「所谓演示 只有加了两个描述的标签吗？」，同意分步讲解；2026-11-17 晚用户：「参考第二个小场景的流程和要求，去完善修改 1，3，4」「一定按照小方案的 2 场景来」；
//   11-18 上午用户看 5202：「演示原理 整体流程你都没有改，参考main分支的第二个方案小场景进行改造」——照第 2 条 a2-fx.js 的 6 步一步一步对上）。
// 通用部分（每步换讲解、飞镜头、开关柜门、跳过 / 再放）在 plan-library.js + fx-steps.js；这里是第 1 条自己的：步骤表、每步的镜头、三维里的飞线 / 光点 / 牌子 / 读数滚动。
//   a1.js 只调 mountFx1 和 tick。演示时左上角对比条、下面的节能横条都不出（plan-library.js）。
// 6 步，和第 2 条一一对上（第 2 条：机房的问题 → 客房温度计看到数 → 温度上云 → 云下发 W01P → 主机少出力 → 结果）；第 1 条的数据来源是天气预报，换成云平台拿到的预报：
// 时长（以代码里的 ACT 为准；FLY = PACE.fly = 0.7 秒：镜头飞 0.6 秒、第 0.7 秒起动作；G = FLY + 2.0 = 2.7 秒：全局停 2 秒后第 G 秒起飞到局部，局部从 G + FLY = 3.4 秒起变）：
//   1 机房的问题  全局 → 局部 fx1p   ACT = G + FLY + 0.6 = 4.0 秒（≤ 5）
//     全局（照第 2 条从南边看剖面，前墙落下；只框这一条涉及的 B1 机房和楼外的云，左边挂「B1 · 制冷机房」位置牌）：两块位置牌「B1 机房 · 1# 主机｜照样按最热天出 7 ℃」
//     「楼外 · 明天｜最高只有 26 ℃，不热」，不画光点（主机和天气本来没连上，这正是问题）；局部：柜顶现状牌（箭头指到门上屏幕）
//   2 云平台拿到天气预报  局部 a1fxwx（楼外的云）   ACT = FLY + 1.1 = 1.8 秒（≤ 3）：大牌「明天 26 ℃ · 多云」弹 1.1 秒，云平台图标高亮（照第 2 条第 2 步的温湿度大牌；11-18 用户：不用箭头，高亮就行）
//   3 主机数据上云  整步全局   ACT = FLY + 1.6 = 2.3 秒（≤ 3）：蓝点 W01P 天线 → 云（FLY ～ FLY + 0.9）；云旁牌「明天不热 → 出水可以调到 8 ℃」FLY + 0.6 起
//   4 云下发给 W01P  全局 → 局部 fx1ci / fx1cbi（开门）   ACT = G + FLY + 1.6 = 5.0 秒（≤ 5）
//     全局：橙点 云 → 柜顶天线（方式二落到飞奕箱顶，a1-box.js）FLY ～ G − 0.7；两头牌：云旁牌 + 柜子那头「W01P 收到云平台的指令」
//     局部：485 大绿点 W01P → 主控板 G + FLY ～ G + FLY + 0.6；到了出水设定 7 → 8 ℃ 一格（0.2 ℃）一格变 G + FLY + 0.6 ～ G + FLY + 1.6；指令牌箭头指到 W01P，W01P 发亮
//   5 主机少出力  局部 a1fxeff / a1fxeffb（柜门开着）   ACT = FLY + 1.5 = 2.2 秒（≤ 3）
//     W01P → 柜旁效果牌，负荷 60 → 54 %、功率 168 → 151 kW 滚动 1.5 秒；画面另一头那块「1# 主机功率」收起
//   6 结果  回全显示（stages[5].cam）   ACT = FLY = 0.7 秒
// 全显示（LIB.fxT ≥ dur：进 ③、放完、跳过、切装法、离开再回来）：天气卡片、柜顶指令牌「7 → 8 ℃」、功率牌 151 kW ↓ 约 10%（挪到 KW_FULL）、
//   屏幕 8.0 ℃ / 54 %（lib-a.js 按 fx.screen 画）、云旁牌（云在楼外，全显示镜头不框它，转过去看得到）；全局位置牌、第 1 步现状牌、第 2 步大牌收起。
//   演示中（第 1～5 步）柜旁那张天气卡片收起：天气这一步在楼外的云旁边讲（大牌），柜旁再出一张就重复了。
// 数字照旧（7 → 8 ℃、168 → 151 kW、负荷 60 % → 54 %；60 % 是 chiller-cabs.js SCREEN 的默认负荷，① 时屏幕上就是它），都是教学示意，不是实测。
import { fxSteps, stepStart, stepAt, span, live, stepLen, PACE } from "../fx-steps.js";
import { redrawScreen } from "../chiller-panels.js";
import { SCREEN } from "../chiller-cabs.js";
import { FX_TABLE } from "../plan-fx-table.js";
import { createGuide } from "../fx-guide.js";

const F = FX_TABLE[1];
const FLY = PACE.fly; // 每步（和一步里换镜头）第几秒起动作：镜头先飞到位
const WIDE = "@wide"; // 全局镜头（plan-library.js 的 fxCam 换成 fx.wide = a1fxwide）
const G = FLY + 2.0; // 全局段：镜头飞过去以后停 2 秒，第 G 秒起飞到局部；局部的变化从 G + FLY 起（照 a2-fx.js）
const DOT_SPEED = 1.15; // 全局里的光点一趟 1 / 1.15 ≈ 0.87 秒
const ROLL_LEN = 1.5; // 第 5 步负荷、功率滚动
const ACT = [G + FLY + 0.6, FLY + 1.1, FLY + 1.6, G + FLY + 1.6, FLY + ROLL_LEN, FLY];
const SAY = {
  old: ["明天最高只有 26 ℃，主机还按最热天出 7 ℃ 的水，冷量供多了",
    "飞奕云平台每天自动拿天气预报：明天最高 26 ℃，比最热天凉快",
    "W01P 经 4G 把主机现在出水 7 ℃ 报上云：对照天气，可以调到 8 ℃",
    "云平台把新设定发给 W01P，W01P 经 485 把主机出水设定从 7 ℃ 调到 8 ℃", "W01P 把出水调到 8 ℃，主机少出力：负荷 60 % → 54 %，功率 168 → 151 kW",
    `${F.short}节能约 ${F.N}%：天气不热的日子自动少供冷，省下多余的电`],
};
SAY.new = SAY.old.map((s, i) => (i === 2 ? "飞奕箱里的 W01P 经 4G 把现在出水 7 ℃ 报上云：对照天气，可以调到 8 ℃"
  : i === 3 ? "云平台发给飞奕箱里的 W01P，W01P 经 485 把主机出水设定从 7 ℃ 调到 8 ℃" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a))); // 两种装法每步一样长（dur 用一个）
const steps = (way) => [
  { t: SEC[0], act: ACT[0], say: SAY[way][0], cams: [[0, WIDE], [G, "fx1p"]] },
  { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: "a1fxwx" }, // 楼外的云：大牌 + 云平台图标高亮（照第 2 条第 2 步只看局部）
  { t: SEC[2], act: ACT[2], say: SAY[way][2], cam: WIDE }, // B1 机房 → 楼外的云：跨地方，整步全局
  way === "new"
    ? { t: SEC[3], act: ACT[3], say: SAY.new[3], cams: [[0, WIDE], [G, "fx1cbi"]], doors: ["fy1"] }
    : { t: SEC[3], act: ACT[3], say: SAY.old[3], cams: [[0, WIDE], [G, "fx1ci"]], doors: ["c1"] },
  { t: SEC[4], act: ACT[4], say: SAY[way][4], cam: way === "new" ? "a1fxeffb" : "a1fxeff", doors: way === "new" ? ["fy1"] : ["c1"] }, // 柜门开着看得见 W01P
  { t: SEC[5], act: ACT[5], say: SAY[way][5] },
];
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
// 时间窗（LIB.fxT 秒）：第 3 步蓝点上云、云旁牌；第 4 步橙点下发（全局段，G − 0.7 关）、485 光点 → 一格格变（首尾相接）；第 5 步滚动
const UP = [AT(2) + FLY, AT(2) + FLY + 0.9], SAY_CLOUD = AT(2) + FLY + 0.6;
const DOWN = [AT(3) + FLY, AT(3) + G - 0.7], HAND = [AT(3) + G + FLY, AT(3) + G + FLY + 0.6], SET = [HAND[1], HAND[1] + 1.0];
const ROLL = [AT(4) + FLY, AT(4) + FLY + ROLL_LEN];
export const FX1_T = { down: DOWN, hand: HAND, downSpeed: DOT_SPEED }; // 方式二飞奕箱的下发飞线、485 光点（a1-box.js 的 fxDown、fxHand、fxDownSpeed）
// 自查和 Node 核对用（纯数据）：步骤表、每段时间窗（第几步、[起, 止]）、首尾相接的两段
export const FX1_CHECK = {
  steps, ACT, SAY, dur: BASE.dur,
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)),
  win: { up: [2, UP], down: [3, DOWN], hand: [3, HAND], set: [3, SET], roll: [4, ROLL] },
  chain: [["hand", "set"]],
};
const KW0 = 168, KW1 = 151, KW_DONE = `${KW1} kW ↓ 约 ${F.N}%`; // 151 = 168 × (1 − 10%)，取整
const LOAD0 = 60, LOAD1 = 54; // 负荷也按主机节能 10%（60 % × 0.9）

// ---------- 开发自查（console.warn，绝不 throw：自查出错不能把 13 条一起弄空） ----------
const warn1 = (code, msg, fix) => console.warn(`第 1 条 ③［${code}］：${msg}。改 plans/a1-fx.js 的 ${fix}，刷新 5202 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try { // ① 原始表：条数、t / act、时长上限、讲解字数
  const o = steps("old"), n = steps("new");
  if (o.length !== n.length || ACT.length !== o.length || SAY.old.length !== o.length || SAY.new.length !== o.length)
    warn1("FX1-STEPS", `方式一 ${o.length} 步 / 方式二 ${n.length} 步 / ACT ${ACT.length} 项 / 讲解 ${SAY.old.length}、${SAY.new.length} 句，应该一样`, "steps() / ACT / SAY");
  o.forEach((s, i) => {
    if (![s.t, s.act].every(Number.isFinite) || s.t !== n[i]?.t || s.act !== n[i]?.act) warn1("FX1-STEPS", `第 ${i + 1} 步 t / act 不是数，或两种装法不一样`, "steps()");
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn1("FX1-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    for (const x of [s.say, n[i]?.say]) if (len(x) > 50) warn1("FX1-SAY", `第 ${i + 1} 步讲解 ${len(x)} 字，应该 ≤ 50 字`, "SAY");
  });
} catch (err) { console.warn("第 1 条 ③ 自查本身出错，跳过", err); }
try { // ② 时间线：项数、每段落在本步里、首尾相接
  const { at, win, chain } = FX1_CHECK;
  if (at.length !== BASE.steps.length + 1) warn1("FX1-TL", `步起点 ${at.length} 项，应该 ${BASE.steps.length + 1} 项`, "FX1_CHECK.at");
  for (const [k, [i, [a, b]]] of Object.entries(win)) if (!(a < b && a >= at[i] - 1e-9 && b <= at[i + 1] + 1e-9)) warn1("FX1-TL", `时间窗 ${k} [${a.toFixed(2)}, ${b.toFixed(2)}] 不在第 ${i + 1} 步 [${at[i].toFixed(2)}, ${at[i + 1].toFixed(2)}] 里`, "时间窗");
  for (const [p, q] of chain) if (Math.abs(win[p][1][1] - win[q][1][0]) > 1e-9) warn1("FX1-TL", `${p} 结束 ${win[p][1][1].toFixed(2)} ≠ ${q} 开始 ${win[q][1][0].toFixed(2)}，应该首尾相接`, "时间窗");
} catch (err) { console.warn("第 1 条 ③ 自查本身出错，跳过", err); }

// ctx：lib-a.js 给的；wxTmr 天气卡片、CLOUD1 云的位置（楼外）、FB1 / FB2 方式二两个飞奕箱、path485 / tip1 1# 飞奕箱 485 线的路径和天线尖（a1-box.js 的 mountBoxes 返回的）、
//   S_DIR 全局从哪看（a1.js，和第 2 条一样从南边看剖面）、B1_TAG「B1 · 制冷机房」位置牌挂在哪（a1.js 建牌子，全局镜头框进来）
export function mountFx1(ctx, { M, isOld, isNew, wxTmr, CLOUD1, FB1, FB2, path485, tip1, S_DIR, B1_TAG }) {
  const { X, THREE, LIB, item, c1, c2, CLOUDV, SIG, W01, V, cabBox, ptBox, union, chlBox, link, ORANGE, BLUE, VIEW, CAM, KW_AT } = ctx;
  const V3 = THREE.Vector3;
  const t = () => LIB.fxT;
  const dur = BASE.dur;
  const TG = "tag tag-main tag-lib";
  const fxOn = () => LIB.fx && LIB.plan?.mode === M;
  const html = (tag, h) => { const b = tag.element.querySelector("b"); if (b && b.innerHTML !== h) b.innerHTML = h; };
  const wide = () => fxOn() && t() < dur && !!LIB.fxWide; // 现在是演示里的全局镜头（plan-library.js 的 fxAim 写 LIB.fxWide）
  const inStep = (i) => fxOn() && t() >= AT(i) && t() < AT(i + 1);

  // ---------- 牌子 ----------
  const CMD_AT = [0, c1.h + 1.0, c1.d / 2 + 0.05]; // 全显示时：柜顶再往上，功率牌在它下面（11-09 走查 p01-5：原来在 h + 0.5，压住功率牌左半）
  const CMD_NEAR = [-0.2, c1.h + 0.28, c1.d / 2 + 0.05]; // 演示中（第 1～5 步）：贴着柜顶、往南（画面左边）挪 20 cm（第 4、5 步镜头拉近柜子，挂在 1 米高处会出框）
  // 第 1 步局部：柜顶说现在的问题（箭头指到门上屏幕）
  const nowTag = item(() => fxOn() && !wide() && t() >= G + FLY && t() < AT(1), [M], X.tag(c1.g, "B1 机房 · 1# 主机控制柜｜现在出水 <b>7 ℃</b>，按最热天供冷", CMD_NEAR, `${TG} tag-warn`));
  // 第 4 步拉近柜子、485 光点出发时出指令牌（全显示一直在）
  const cmdOld = X.tag(c1.g, "B1 机房 · 1# 主机控制柜下部｜W01P → 主控板：出水设定 <b>7 → 8 ℃</b>", CMD_AT, `${TG} tag-cmd`);
  const cmdNew = X.tag(c1.g, "B1 机房 · 1# 主机旁的飞奕箱｜W01P 经 485 → 主控板：出水设定 <b>7 → 8 ℃</b>", CMD_AT, `${TG} tag-cmd`);
  item(() => fxOn() && t() >= HAND[0] && isOld(), [M], cmdOld);
  item(() => fxOn() && t() >= HAND[0] && isNew(), [M], cmdNew);
  // 第 2 步：楼外的云上方一块大牌（照第 2 条第 2 步 4F 客房温湿度那块：白底蓝边、弹一下），下面的云平台图标高亮
  const WX_HOT = [CLOUD1[0], CLOUD1[1] + 1.25, CLOUD1[2]];
  const hot = item(() => fxOn() && t() >= AT(1) + FLY && t() < AT(2), [M], X.tag(SIG, `<div class="a2hot-in"><small>楼外 · 飞奕云平台每天自动拿的天气预报</small><b>明天 26 ℃ · 多云</b><span>比最热天凉快，用不着 7 ℃ 的水</span></div>`, WX_HOT, `${TG} tag-a2hot`));
  // 第 3 步：云旁「明天不热 → 出水可以调到 8 ℃」（云在楼外；放完一直在，和云同进同出）。
  //   挂在云的左上（楼那一侧）：11-18 用户截图「原理演示第三步的时候，这里会忽显出来一个标签」——原来正挂在云上方，牌子比云宽，首页窄框里右半截出了画面，
  //   出来一帧就被 plan-library.js 的 tidy 收起，看着一闪。现在往楼那边挪 1.4 m，全局镜头（a1fxwide）再把牌子右头框进来
  const CLOUD_SAY = [CLOUD1[0] - 1.4, CLOUD1[1] + 0.6, CLOUD1[2]];
  item(() => fxOn() && t() >= SAY_CLOUD, [M], X.tag(SIG, "楼外 · 飞奕云平台｜明天不热 → 出水可以调到 <b>8 ℃</b>", CLOUD_SAY, `${TG} tag-cmd`));
  // 全局里两头的位置牌（只在全局镜头时出）：第 1 步 1# 主机（起点）+ 楼外明天的天气；第 3 步起点是柜子那头（W01P），终点是云旁那块；第 4 步终点是 W01P 所在的柜子
  const WTOP = [0, c1.h + 2.3, c1.d / 2];
  const WX_SKY = CLOUD_SAY; // 楼外：挂在云的左上（只在第 1 步全局出；云旁牌第 3 步才出，同一处不同时）
  item(() => wide() && inStep(0), [M], X.tag(c1.g, "B1 机房 · 1# 主机｜照样按最热天出 <b>7 ℃</b> 的水", WTOP, `${TG} tag-warn`));
  item(() => wide() && inStep(0), [M], X.tag(SIG, "楼外 · 明天｜最高只有 <b>26 ℃</b>，不热", WX_SKY, TG));
  item(() => wide() && inStep(2) && isOld(), [M], X.tag(c1.g, "B1 机房 · 1# 主机控制柜｜W01P 把现在出水 7 ℃ 报上云", WTOP, TG));
  item(() => wide() && inStep(2) && isNew(), [M], X.tag(c1.g, "B1 机房 · 1# 主机旁的飞奕箱｜W01P 把现在出水 7 ℃ 报上云", WTOP, TG));
  item(() => wide() && inStep(3) && isOld(), [M], X.tag(c1.g, "B1 机房 · 1# 主机控制柜｜W01P 收到云平台的指令", WTOP, `${TG} tag-cmd`));
  item(() => wide() && inStep(3) && isNew(), [M], X.tag(c1.g, "B1 机房 · 1# 主机旁的飞奕箱｜W01P 收到云平台的指令", WTOP, `${TG} tag-cmd`));
  // 效果牌：挂在 1# 主机控制柜右边（北边，压在旁边主机配电柜的门上，照 a2-fx.js），第 5 步负荷、功率跟着滚（tick 里改字）
  const EFF_AT = [c1.w / 2 + 0.44, c1.h * 0.36, c1.d / 2 + 0.05];
  const effTag = item(() => fxOn() && t() >= AT(4) && t() < AT(5), [M], X.tag(c1.g, "", EFF_AT, TG));
  // 1# 主机筒体上、控制柜后上方那一点（控制柜局部坐标，11-18 从第 5 步镜头打射线量的）：第 5 步效果牌做成气泡指着它——11-18 用户截图圈了挂在主机配电柜门上的效果牌：「容易看不出是指向哪里，怕人误会」
  const SHELL = [-0.31, 0.44, -0.64], SHELL_UP = [-0.31, 0.85, -0.64];

  // ---------- 飞线、光点 ----------
  // 第 3 步：W01P 天线 → 云（蓝，照第 2 条客房 → 云那根）。方式一 1# 主机柜顶天线；方式二 1# 飞奕箱顶天线（a1-box.js 交出来的 tip1）
  const upOld = link(SIG, W01[0].ctl.antennaTip, CLOUDV, { color: BLUE, lift: 0.8, dots: 3, speed: DOT_SPEED, opacity: 0.9, near: 0.07, far: 0.24 });
  const upNew = tip1 ? link(SIG, tip1, CLOUDV, { color: BLUE, lift: 0.8, dots: 3, speed: DOT_SPEED, opacity: 0.9, near: 0.07, far: 0.24 }) : () => {};
  if (!tip1) console.warn("第 1 条 ③：没拿到 1# 飞奕箱的天线尖，方式二第 3 步不画上云的蓝点");
  const down = link(SIG, CLOUDV, W01[0].ctl.antennaTip, { color: ORANGE, lift: 0.6, dots: 3, speed: DOT_SPEED, opacity: 0.95, near: 0.06, far: 0.22 }); // 第 4 步（方式一）：云 → 1# 主机柜顶天线（方式二那根在 a1-box.js）
  // 第 4 步：485 线里的光点。安装时那颗（4.5～7 mm、会被柜里器件挡住）近景也看不清，这里另画一颗：2 cm、亮绿、不被挡（depthTest 关）；
  //   方式一沿主机控制柜里的 485 线（曲线 1 那头是 W01P、0 是主控板），方式二沿飞奕箱 → 主机控制柜那根（a1-box.js 交出来的 path485，0 在 W01P、1 在主控板）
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
  if (!path485) console.warn("第 1 条 ③：没拿到飞奕箱 485 线的路径，方式二不画大光点");
  const wires485 = (W01[0].ctl.kit?.items ?? []).filter((it) => it.phase === "w485").map((it) => it.mesh?.material).filter(Boolean);

  // ---------- 镜头（plan-library.js 的 fitView 按 box 取景） ----------
  // 全显示时功率牌挂的地方：原位沿全显示镜头的画面右方向挪 0.6 m（11-16 第二轮互查：原位压住云旁手机下面的字；云挪到楼外以后照旧挪开，不压柜顶指令牌）
  const KW_FULL = [KW_AT[0] + 0.23, KW_AT[1], KW_AT[2] - 0.55];
  const wxAt = () => wxTmr.position.toArray();
  // 全显示：1# 主机控制柜 + 天气卡片 + 功率牌 + 柜顶指令牌（云在楼外，不框，转过去看得到）；方式二把飞奕箱框进来。
  //   11-18 用户：「默认的角度不行，前面有遮挡物（虽然做了透明处理）」——原来从东边高处往下看，隔着一层楼板（虚化成半透明）；镜头压低到 B1 层高以内（仰角 0.16）
  VIEW.fx1 = () => ({ box: union(cabBox(c1, 0.3), ptBox(wxAt(), 0.42), ptBox(KW_FULL, 0.2), ptBox(V(c1, CMD_AT), 0.2)), dir: [1, 0.16, 0.42] });
  VIEW.fx1b = () => ({ box: union(cabBox(c1, 0.3), cabBox(FB1, 0.45), ptBox(wxAt(), 0.42), ptBox(KW_FULL, 0.2), ptBox(V(c1, CMD_AT), 0.2)), dir: [1, 0.16, 0.42] });
  // 1 局部：主机上半截 + 控制柜屏幕 + 柜顶「现在出水 7 ℃」+ 功率牌（天气卡片演示中收起，不框）
  VIEW.fx1p = () => ({ box: union(cabBox(c1, 0.35), ptBox(V(c1, [0, -0.5, 0]), 0.25), ptBox(KW_AT, 0.15), ptBox(V(c1, CMD_NEAR), 0.2)), dir: [1, 0.16, -0.2] });
  // 2 局部：楼外的云 + 上方的大牌（照第 2 条 b2fxrm 只框这一处）
  VIEW.a1fxwx = () => ({ box: union(ptBox(CLOUD1, 0.7), ptBox(WX_HOT, 0.75)), dir: [0.3, 0.12, 1], pad: 1.25 });
  // 4 局部：拉近柜里（方式一 W01P、485 线、主控板，柜顶指令牌；方式二飞奕箱里的 W01P 和 485 线 + 旁边主机控制柜屏幕）
  VIEW.fx1ci = () => ({ box: cabBox(c1, 0.36), dir: [1, 0.2, -0.42], pad: 1.02 });
  VIEW.fx1cbi = () => ({ box: union(cabBox(FB1, 0.05), cabBox(c1, 0.36)), dir: [1, 0.2, -0.32], pad: 1.02 });
  // 5 局部：柜门开着，W01P、柜顶指令牌、柜子旁边的效果牌一屏（照 a2-fx.js 的 b2fxeff / b2fxeffb）
  VIEW.a1fxeff = () => ({ box: union(cabBox(c1, 0.3), ptBox(V(c1, SHELL_UP), 0.3), ptBox(V(c1, CMD_NEAR), 0.12)), dir: [1, 0.2, -0.42], pad: 1.04 }); // SHELL_UP：效果气泡在主机筒体上方，留出它的位置
  VIEW.a1fxeffb = () => ({ box: union(cabBox(FB1, 0.05), cabBox(c1, 0.3), ptBox(V(c1, SHELL_UP), 0.3), ptBox(V(c1, CMD_NEAR), 0.12)), dir: [1, 0.2, -0.32], pad: 1.04 });
  const SAY_RIGHT = [CLOUD1[0] + 1.1, CLOUD_SAY[1], CLOUD1[2]]; // 云旁牌、云旁小程序手机的右头（牌子约 4 m 宽，中心在 CLOUD_SAY）
  // 全局（fx.wide；第 1、3、4 步）：B1 机房（两台主机和控制柜，方式二连两个飞奕箱，左边「B1 · 制冷机房」牌）、楼外的云和云上方的牌，
  //   从南边看（S_DIR，前墙落下，照第 2 条 b2fxwide），不隔着楼板。第 1 条只涉及机房和云，楼上不框（框进来一大片空楼，主机缩成一小块）
  VIEW.a1fxwide = () => ({ box: union(chlBox(0), chlBox(1), cabBox(c1, 0.3), cabBox(c2, 0.3), ...(isNew() && FB1 && FB2 ? [cabBox(FB1, 0.4), cabBox(FB2, 0.4)] : []), ptBox(V(c1, WTOP), 0.2), ptBox(B1_TAG, 0.3), ptBox(CLOUD1, 0.6), ptBox(CLOUD_SAY, 0.3), ptBox(SAY_RIGHT, 0.2)), dir: S_DIR });

  // ---------- 读数：功率牌（lib-a.js 读 fx.kw[fxDone ? 1 : 0]）、主机屏幕 ----------
  const kwNow = () => {
    if (!LIB.fx) return `${KW0} kW`; // 不在 ③（①②④⑤）：改造前的读数。演示时间离开 ③ 后停在原处，不挡掉的话回到 ① 会显示中途的数
    const p = span(t(), ...ROLL);
    return p <= 0 ? `${KW0} kW` : p >= 1 ? KW_DONE : `${Math.round(KW0 - (KW0 - KW1) * p)} kW`;
  };
  const fx = fxSteps({
    steps: steps("old"),
    wide: "a1fxwide", // ③ 的全局镜头（plan-library.js 的 wideOf 先读 fx.wide；④ 总览另用 a1inst0）
    text: "云平台拿到天气预报（明天 26 ℃ 多云）→ 下发给 W01P → W01P 经 485 把 1# 主机出水温度从 7 ℃ 调到 8 ℃",
    wx: "",
    kw: live(kwNow, KW_DONE),
    screen: { out: "8.0 ℃", load: `${LOAD1} %`, hi: true }, // 放完的屏幕（lib-a.js 画）；演示中一格一格的在下面 tick 里画
  });
  // 方式二只换步骤表（第 3、4 步讲解，第 4、5 步镜头、柜门不一样）；秒数一样，dur、kw、screen、wide 用上面的（plan-library.js 的 useWay 合并）
  const fxNew = { steps: steps("new"), text: "云平台拿到天气预报（明天 26 ℃ 多云）→ 下发给 1# 飞奕箱里的 W01P → W01P 经 485 把 1# 主机出水温度从 7 ℃ 调到 8 ℃" };

  // ③ 自查：步骤表里的镜头名都在 VIEW 或 CAM 里（@wide 由 plan-library.js 换成全局镜头，跳过）
  try {
    for (const [way, list] of [["方式一", fx.steps], ["方式二", fxNew.steps]]) list.forEach((s, i) => {
      for (const c of [s.cam, ...(s.cams ?? []).map((x) => x[1])]) if (c && c !== WIDE && !VIEW[c] && !CAM?.[c]) warn1("FX1-CAM", `${way}第 ${i + 1} 步镜头 ${c} 在 VIEW / CAM 里没有`, "VIEW 定义或 steps() 的镜头名");
    });
    if (!VIEW[fx.wide]) warn1("FX1-CAM", `全局镜头 ${fx.wide} 在 VIEW 里没有`, "VIEW.a1fxwide");
  } catch (err) { console.warn("第 1 条 ③ 自查本身出错，跳过", err); }

  // ---------- 「牌子 → 产品 → 效果」指引（fx-guide.js，照 a2-fx.js） ----------
  const piece = (name, root) => (X.pieces?.[name] ?? []).find((g) => { for (let p = g; p; p = p.parent) if (p === root) return true; return false; }) ?? null;
  const W01P_OLD = piece("W01P", c1.g), W01P_NEW = FB1 ? piece("W01P", FB1.g) : null;
  if (!W01P_OLD || !W01P_NEW) console.warn("第 1 条 ③：没找到柜里 / 飞奕箱里的 W01P，指引线少画一段");
  const playingNow = () => fxOn() && t() < dur;
  // 楼外的云朵图标（lib-a.js 的 CLOUD_ICON，没放进 ctx）：SIG 里正好在云位置上的那个 sprite（旁边的小程序手机往右挪了半米，认不错）
  let cloudIco = null;
  const cloudIcon = () => (cloudIco ??= SIG.children.find((o) => o.isSprite && o.position.distanceToSquared(CLOUDV) < 1e-4) ?? null);
  const inCab = () => playingNow() && t() >= AT(3) + G && t() < AT(5); // 第 4 步后半（拉近柜子）、第 5 步
  const guide = createGuide(ctx)
    .arrow(() => playingNow() && !wide() && t() < AT(1), nowTag, () => W01[0].C?.screen) // 第 1 步局部：现状牌 → 主机控制柜门上的屏幕（冷冻出水 7.0 ℃）
    .arrow(() => playingNow() && t() >= AT(1) + FLY && t() < AT(2), hot, cloudIcon) // 第 2 步：大牌做成气泡贴在云平台上，云平台图标染浅蓝、别处淡一层（11-18 用户：「也不用要加箭头，你做个高亮效果也行」）
    .arrow(() => inCab() && isOld(), cmdOld, () => W01P_OLD) // 第 4 步后半起：指令牌 → 柜里的 W01P
    .arrow(() => inCab() && isNew(), cmdNew, () => W01P_NEW)
    .focus(() => inCab() && isOld(), [W01P_OLD].filter(Boolean))
    .focus(() => inCab() && isNew(), [W01P_NEW].filter(Boolean))
    .arrow(() => playingNow() && t() >= AT(4) && t() < AT(5), effTag, () => V(c1, SHELL), { glow: false, dim: false }); // 第 5 步：效果牌做成气泡贴在 1# 主机上（主机少出力，功率跟着降）；W01P 照旧发光（上面 inCab）；这一步画面不蒙白（11-18 用户：「为什么页面整体漂白？」）

  // ---------- 每帧（a1.js 的 tick 调；不是本条 / 不在 ③ 时把自己的动画收掉） ----------
  const W = W01[0];
  let T = 0, drawn = null, kwTag = null, hotShown = false;
  function tick(dt, mode) {
    T += dt;
    guide.tick(dt);
    const on = LIB.open && mode === M && LIB.fx, now = t(), playing = on && now < dur;
    { const at = playing && now < AT(5) ? CMD_NEAR : CMD_AT; for (const tg of [cmdOld, cmdNew]) if (tg.position.y !== at[1]) tg.position.set(...at); } // 第 1～5 步贴着柜顶；第 6 步镜头飞回全显示时就回原位，放完那一下不跳
    // 天气卡片（柜旁）：放完 / 跳过时一出来弹一下；演示中（第 1～5 步）收起——天气在第 2 步楼外的大牌里讲
    { const k = Math.min(1, now / 0.4), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
      wxTmr.scale.set(0.8 * e, 0.28 * e, 1);
      if (playing && now < AT(5)) wxTmr.visible = false; }
    // 第 2 步：大牌出来时弹一下（动画在里面那层 .a2hot-in，外层的 transform 是 CSS2D 定位用的；照 a2-fx.js）
    { const inHot = playing && now >= AT(1) + FLY && now < AT(2);
      if (inHot !== hotShown) {
        hotShown = inHot;
        const el = hot.element.querySelector(".a2hot-in");
        if (el) el.classList.remove("pop"), inHot && (void el.offsetWidth, el.classList.add("pop"));
      } }
    // 功率牌（lib-a.js 的 kw）：演示中只在第 1 步局部和第 6 步出（全局只挂两头位置牌；第 2～5 步看云、柜里、效果牌）；
    //   全显示（和第 6 步）挪到 KW_FULL。lib-a.js 每帧先按步骤键开好，这里同一帧再关；不在本条 ③ 时还原（这块牌子别的块、别的条也用）
    kwTag ??= window.__libA?.ITEMS?.find((it) => it.key === "kw")?.objs?.[0] ?? null;
    if (kwTag && playing && (LIB.fxWide || (now >= AT(1) && now < AT(5)))) kwTag.userData.hidden = true;
    if (kwTag) { const at = on && (!playing || now >= AT(5)) ? KW_FULL : KW_AT; if (kwTag.position.x !== at[0] || kwTag.position.z !== at[2]) kwTag.position.set(...at); }
    upOld(dt, playing && isOld() && now > UP[0] && now < UP[1] ? 1 : 0, X.camera);
    upNew(dt, playing && isNew() && now > UP[0] && now < UP[1] ? 1 : 0, X.camera);
    down(dt, playing && isOld() && now > DOWN[0] && now < DOWN[1] ? 1 : 0, X.camera);
    const h = playing && now > HAND[0] && now < HAND[1] ? span(now, ...HAND) : null; // 0 → 1：W01P → 主控板（单程）
    hand(h !== null && isOld() ? 1 - h : null);
    handNew(h !== null && isNew() ? h : null);
    if (playing && isOld() && ((now > UP[0] && now < UP[0] + 0.5) || (now > HAND[0] - 0.3 && now < HAND[1]))) W.leds[2](Math.sin(T * 22) > 0 ? 1 : 0.15); // W01P 上报 / 收到下发：4G 灯快闪（lib-a.js 先按平常闪过，这里盖掉）
    if (playing && isOld() && now > HAND[0] - 0.1 && now < HAND[1] + 0.2) for (const m of wires485) m.emissiveIntensity = 1.2 + 0.6 * Math.sin(T * 14); // 485 线加亮（lib-a.js 每帧先设平常的亮度）
    // 效果牌：第 5 步负荷、功率跟着滚
    if (on) {
      const p = span(now, ...ROLL), kw = p <= 0 ? `${KW0} kW` : p >= 1 ? KW_DONE : `${Math.round(KW0 - (KW0 - KW1) * p)} kW`, ld = Math.round(LOAD0 - (LOAD0 - LOAD1) * p);
      const eh = `B1 机房 · 1# 主机｜负荷 <b>${ld} %</b> · 功率 <b>${kw}</b>`;
      if (effTag.element.innerHTML !== eh) effTag.element.innerHTML = eh;
      effTag.element.classList.toggle("tag-cmd", p > 0);
    }
    // 出水设定一格一格（0.2 ℃）：7.0 → 8.0（485 光点到了主控板才开始）
    const n = Math.round(5 * span(now, ...SET)), out = (7 + n * 0.2).toFixed(1);
    if (playing && now >= HAND[0]) html(isOld() ? cmdOld : cmdNew, now < SET[0] ? "7 ℃" : n >= 5 ? "7 → 8 ℃" : `7 → ${out} ℃`);
    else if (on) html(isOld() ? cmdOld : cmdNew, "7 → 8 ℃");
    // 主机屏幕：第 4 步起冷冻出水跟着变、第 5 步负荷滚动（演示前、放完由 lib-a.js 画，这里不碰）
    const key = playing && now >= SET[0] ? `${out}|${Math.round(LOAD0 - (LOAD0 - LOAD1) * span(now, ...ROLL))}` : null;
    if (key && key !== drawn) {
      const [o, l] = key.split("|");
      try {
        if (redrawScreen(W.C.screen, SCREEN(W.n, W.C.on, { out: `${o} ℃`, load: `${l} %`, hi: n > 0 }))) drawn = key;
      } catch (err) { console.warn("第 1 条 ③：主机屏幕没画上，跳过", err); drawn = key; }
    }
    if (!key && drawn) W.screenState = null; // 刚停下（放完、跳过、放到一半离开 ③）：让 lib-a.js 下一帧按它自己的规则重画（不然屏幕停在中途读数；01-2 提醒）
    if (!key) drawn = null;
  }
  return { fx, fxNew, tick, CMD_AT };
}
