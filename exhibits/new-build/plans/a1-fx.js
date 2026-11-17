// 方案库第 1 条「单控主机 + 天气预报」③ 节能效益的分步演示（2026-11-16 用户看了旧演示——3.4 秒、镜头不动、最后两块牌子变一下——问
//   「所谓演示 只有加了两个描述的标签吗？」，同意大脑提的 5 步，回复「按照这个改」）。
// 通用部分（每步换讲解、飞镜头、开关柜门、画面上方的供需对比条、结果小牌亮一下、跳过 / 再放）在 plan-library.js + fx-steps.js；
//   这里是第 1 条自己的：步骤表、每步的镜头、三维里的飞线 / 光点 / 牌子 / 读数滚动。a1.js 只调 mountFx1 和 tick。
// 5 步（秒数见 SEC，一共约 37 秒）。节奏（11-16 15:2x 用户嫌快「根本跟不上」）照 fx-steps.js 的 PACE：每步先飞镜头（0.9 秒）、第 1 秒起才动作，
//   动作比原来慢一倍左右，做完停 3 秒；讲解按每秒 4.5 个字也要读得完，两样取长的（ACT 是每步动作在第几秒做完，SEC 由 stepLen 算）：
//   1 先讲问题：镜头看 1# 主机和控制柜；柜顶「现在：出水 7 ℃ · 按最热天供冷」，左上角对比条「主机供的冷」比「房间要的冷」多一截红色（多供的冷 = 白耗的电）
//   2 天气预报 → 云平台：镜头到天气卡片和云，卡片放大，橙色数据点（比原来大、慢）从卡片飞到云，云下面出「明天 26 ℃ → 出水可调到 8 ℃」
//   3 云平台 → W01P → 主机：先看云和柜子（橙色点从云飞到天线），1.4 秒起镜头再拉近到 W01P 所在的柜子里（方式一 1# 主机控制柜开门；方式二飞奕箱开门），W01P 的 4G 灯快闪（方式一），
//     485 线里的光点从 W01P 走到主控板，柜顶指令牌「出水设定 7 → 8 ℃」一格（0.2 ℃）一格变上去，主机屏幕的冷冻出水跟着变
//   4 主机少出力：镜头回到主机（柜门关上，看得见屏幕），屏幕负荷 60 % → 54 %，功率牌 168 → 151 kW 滚动，对比条红色那截缩掉
//   5 落到结果：镜头回到全显示的位置（stages[5].cam），下面「主机节能 10%」亮一下；放完就是进 ③ 时的样子
// 全显示（LIB.fxT ≥ dur：进 ③、放完、跳过、切装法、离开再回来）：天气卡片原大、指令牌「7 → 8 ℃」、功率 151 kW ↓ 约 10%、屏幕 8.0 ℃ / 54 %（lib-a.js 按 fx.screen 画）。
// 数字照旧（7 → 8 ℃、168 → 151 kW、负荷 60 % → 54 %；60 % 是 chiller-cabs.js SCREEN 的默认负荷，① 时屏幕上就是它），都是教学示意，不是实测。
import { fxSteps, stepStart, span, live, stepLen, PACE } from "../fx-steps.js";
import { redrawScreen } from "../chiller-panels.js";
import { SCREEN } from "../chiller-cabs.js";
import { FX_TABLE } from "../plan-fx-table.js";

const BARS = { supply: "主机供的冷", need: "房间要的冷", over: "多供的冷 = 白耗的电", fit: "供冷刚好够用", note: "示意" };
const F = FX_TABLE[1];
const FLY = PACE.fly; // 每步（和第 3 步中途换镜头）第几秒起动作：镜头先飞到位
const CAB = FLY + 2.2; // 第 3 步第几秒镜头从「云 + 柜子」拉近到柜里（橙色点先落 2.2 秒）
const ROLL_LEN = 2.4; // 第 4 步负荷、功率滚动、对比条缩掉（原来 1.2 秒）
// 每步动作在这一步第几秒做完：1 柜顶牌出来；2 卡片放大 1.2 秒、数据点飞 2 秒后云上出牌；3 拉近后 485 光点 1.4 秒、出水设定一格一格 1.6 秒；4 滚动；5 小牌亮一下 2.2 秒
const ACT = [FLY + 0.5, FLY + 3.0, CAB + FLY + 2.8, FLY + ROLL_LEN, FLY + 2.2];
const SAY = {
  old: ["明天只有 26 ℃，主机还按最热天出 7 ℃ 的水，冷量供多了", "云平台拿到天气预报：明天 26 ℃ 不热，出水可以调到 8 ℃",
    "云平台把新设定发给 W01P，W01P 经 485 把主机出水设定从 7 ℃ 调到 8 ℃", "出水温度高了，主机少出力：负荷 60 % → 54 %，功率 168 → 151 kW",
    `${F.short}节能约 ${F.N}%：天气不热的日子自动少供冷，省下多余的电`],
};
SAY.new = SAY.old.map((s, i) => (i === 2 ? "云平台发给飞奕箱里的 W01P，W01P 经 485 把主机出水设定从 7 ℃ 调到 8 ℃" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a))); // 两种装法每步一样长（dur 用一个）
const steps = (way) => [
  { t: SEC[0], act: ACT[0], say: SAY[way][0], cam: "fx1p", bars: "over" },
  { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: "fx1w", bars: "over" },
  way === "new"
    ? { t: SEC[2], act: ACT[2], say: SAY.new[2], cams: [[0, "fx1cb"], [CAB, "fx1cbi"]], doors: ["fy1"], bars: "over" }
    : { t: SEC[2], act: ACT[2], say: SAY.old[2], cams: [[0, "fx1c"], [CAB, "fx1ci"]], doors: ["c1"], bars: "over" },
  { t: SEC[3], act: ACT[3], say: SAY[way][3], cam: "fx1k", bars: "shrink", barsAt: [FLY, FLY + ROLL_LEN] },
  { t: SEC[4], act: ACT[4], say: SAY[way][4], flash: true },
];
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
// 第 2 步：卡片放大、数据点、云上的牌；第 3 步：橙色点 云平台 → 天线（拉近以后还落 1 秒）、485 光点 W01P → 主控板、出水设定一格一格变；第 4 步：负荷、功率滚动（和对比条缩掉同一段）
const WX_BIG = [AT(1) + FLY, AT(1) + FLY + 1.2], WX_DOTS = AT(1) + FLY + 0.8, WX_SAID = AT(1) + FLY + 3.0;
const DOWN = [AT(2) + FLY, AT(2) + CAB + 1.0], HAND = [AT(2) + CAB + FLY + 0.2, AT(2) + CAB + FLY + 1.6], SET = [AT(2) + CAB + FLY + 1.2, AT(2) + CAB + FLY + 2.8];
const ROLL = [AT(3) + FLY, AT(3) + FLY + ROLL_LEN];
export const FX1_T = { down: DOWN, hand: HAND, downSpeed: 0.3 }; // 方式二飞奕箱的下发飞线、485 光点（a1-box.js 的 fxDown、fxHand、fxDownSpeed）
const KW0 = 168, KW1 = 151, KW_DONE = `${KW1} kW ↓ 约 ${F.N}%`; // 151 = 168 × (1 − 10%)，取整
const LOAD0 = 60, LOAD1 = 54; // 负荷也按主机节能 10%（60 % × 0.9）

export function mountFx1(ctx, { M, isOld, isNew, wxTmr, CLOUD1, FB1, path485 }) {
  const { X, THREE, LIB, item, c1, CLOUDV, SIG, W01, V, cabBox, ptBox, union, link, ORANGE, VIEW, KW_AT } = ctx;
  const t = () => LIB.fxT;
  const dur = BASE.dur;
  const html = (tag, h) => { const b = tag.element.querySelector("b"); if (b && b.innerHTML !== h) b.innerHTML = h; };

  // ---------- 牌子 ----------
  const CMD_AT = [0, c1.h + 1.0, c1.d / 2 + 0.05]; // 全显示时：柜顶再往上，功率牌在它下面（11-09 走查 p01-5：原来在 h + 0.5，压住功率牌左半）
  const CMD_NEAR = [-0.2, c1.h + 0.28, c1.d / 2 + 0.05]; // 演示中（第 1～4 步）：贴着柜顶、往南（画面左边）挪 20 cm（第 3、4 步镜头拉近柜子，挂在 1 米高处会出框；正上方会压住北边的功率牌）
  // 第 1 步、第 3 步开头：柜顶说现在的问题（第 2 步镜头看天气和云，收起来免得压天气卡片）；第 3 步 485 光点出发时换成指令牌，同一个位置
  item(() => LIB.fx && ((t() >= FLY && t() < AT(1)) || (t() >= AT(2) && t() < HAND[0])), [M], X.tag(c1.g, `B1 机房 · 1# 主机控制柜｜现在出水 <b>7 ℃</b>，按最热天供冷`, CMD_NEAR, "tag tag-main tag-lib tag-warn"));
  // ③ 的牌子先写在哪、再写干嘛（2026-11-17 用户：「演示过程中的标签描述 增加位置指引」「站在小白的角度」）
  const cmdOld = X.tag(c1.g, `B1 机房 · 1# 主机控制柜下部｜W01P → 主控板：出水设定 <b>7 → 8 ℃</b>`, CMD_AT, "tag tag-main tag-lib tag-cmd");
  const cmdNew = X.tag(c1.g, `B1 机房 · 1# 主机旁的飞奕箱｜W01P 经 485 → 主控板：出水设定 <b>7 → 8 ℃</b>`, CMD_AT, "tag tag-main tag-lib tag-cmd");
  item(() => LIB.fx && t() >= HAND[0] && isOld(), [M], cmdOld);
  item(() => LIB.fx && t() >= HAND[0] && isNew(), [M], cmdNew);
  // 第 2 步：云上面「明天 26 ℃ → 出水可调到 8 ℃」（挂在云朵下面会压住放大的天气卡片）
  const WX_SAY = [CLOUD1[0], CLOUD1[1] + 0.42, CLOUD1[2]];
  item(() => LIB.fx && t() > WX_SAID && t() < AT(2) + 0.5, [M], X.tag(SIG, `楼外 · 飞奕云平台｜明天 26 ℃ → 出水可调到 <b>8 ℃</b>`, WX_SAY, "tag tag-main tag-lib tag-cmd"));

  // ---------- 飞线、光点 ----------
  const WXV = wxTmr.position.clone();
  const wxLink = link(SIG, WXV, CLOUDV, { color: ORANGE, lift: 0.3, dots: 3, speed: 0.22, opacity: 0.95, near: 0.06, far: 0.2 }); // 第 2 步：数据点比原来大、慢（11-16 再慢一倍）
  const down = link(SIG, CLOUDV, W01[0].ctl.antennaTip, { color: ORANGE, lift: 0.5, dots: 3, speed: 0.25, opacity: 0.95, near: 0.05, far: 0.16 }); // 第 3 步（方式一）：云平台 → 1# 主机柜顶天线
  // 第 3 步：485 线里的光点。安装时那颗（lib-a.js / a1-box.js 的 pulse，4.5～7 mm、浅绿、会被柜里器件挡住）近景也看不清，这里另画一颗：
  //   2 cm、亮绿、不被挡（depthTest 关）；方式一沿主机控制柜里的 485 线（W01P → 主控板），方式二沿飞奕箱 → 主机控制柜那根（a1-box.js 交出来的 path485）。方式一 485 线自己也加亮
  const bigDot = (parent, curve) => {
    if (!parent || !curve) return () => {};
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: "#16e06e", toneMapped: false, depthTest: false, transparent: true }));
    m.scale.setScalar(0.02);
    m.renderOrder = 13;
    m.visible = false;
    parent.add(m);
    return (u) => { m.visible = u !== null; if (m.visible) m.position.copy(curve.getPointAt(Math.min(1, Math.max(0, u)))); };
  };
  const hand = bigDot(W01[0].cc.g, W01[0].ctl.rs485); // 曲线 1 那头是 W01P，0 是主控板
  const handNew = bigDot(path485?.parent, path485?.curve); // 0 在 W01P、1 在主控板
  if (!path485) console.warn("第 1 条 ③：没拿到飞奕箱 485 线的路径，方式二不画大光点");
  const wires485 = (W01[0].ctl.kit?.items ?? []).filter((it) => it.phase === "w485").map((it) => it.mesh?.material).filter(Boolean);

  // ---------- 镜头（plan-library.js 的 fitView 按 box 取景，避开上方对比条、下面的结果横条和讲解条） ----------
  const wx = () => wxTmr.position.toArray();
  // 全显示时功率牌挂的地方：原位沿全显示镜头的画面右方向（dir [1, 0.28, 0.42] → 右 ≈ (0.39, 0, −0.92)）挪 0.6 m，让开云旁的手机（tick 里换位置）
  const KW_FULL = [KW_AT[0] + 0.23, KW_AT[1], KW_AT[2] - 0.55];
  VIEW.fx1 = () => ({ box: union(cabBox(c1, 0.3), ptBox(CLOUD1, 0.4), ptBox(wx(), 0.42), ptBox(KW_FULL, 0.2), ptBox(V(c1, CMD_AT), 0.2)), dir: [1, 0.28, 0.42] }); // 全显示（方式一）
  VIEW.fx1b = () => ({ box: union(cabBox(c1, 0.3), cabBox(FB1, 0.45), ptBox(CLOUD1, 0.4), ptBox(wx(), 0.42), ptBox(KW_FULL, 0.2), ptBox(V(c1, CMD_AT), 0.2)), dir: [1, 0.28, 0.42] }); // 全显示（方式二）
  // 每一步的镜头（plan-library.js 取景时让开左边方案小卡和对比条那一列）
  // 天气卡片在 1# 主机控制柜东南上方：镜头从东偏北看，卡片退到画面左边，不挡柜子和柜顶的牌子
  VIEW.fx1p = () => ({ box: union(cabBox(c1, 0.35), ptBox(V(c1, [0, -0.5, 0]), 0.25), ptBox(KW_AT, 0.15), ptBox(wx(), 0.3)), dir: [1, 0.36, -0.2] }); // 1 主机上半截 + 控制柜屏幕 + 柜顶「现在出水 7 ℃」+ 功率牌 + 天气卡片（不框进来的话首页嵌着时卡片落在左上角对比条底下）
  VIEW.fx1w = () => ({ box: union(ptBox(wx(), 0.62), ptBox(CLOUD1, 0.5), ptBox(WX_SAY, 0.2)), dir: [1, 0.22, 0.5] }); // 2 天气卡片 + 云
  VIEW.fx1c = () => ({ box: union(cabBox(c1, 0.35), ptBox(CLOUD1, 0.35)), dir: [1, 0.3, -0.26] }); // 3 前半（方式一）：云 + 柜子（柜门开着，合页在南，从东偏北看），橙色点从云落到柜顶天线
  VIEW.fx1ci = () => ({ box: cabBox(c1, 0.36), dir: [1, 0.2, -0.42], pad: 1.02 }); // 3 后半（方式一）：拉近柜里——W01P、485 线、主控板，柜顶指令牌
  VIEW.fx1cb = () => ({ box: union(cabBox(c1, 0.35), cabBox(FB1, 0.35), ptBox(CLOUD1, 0.35)), dir: [1, 0.3, -0.22] }); // 3 前半（方式二）：云 + 飞奕箱（开门）+ 旁边主机控制柜
  VIEW.fx1cbi = () => ({ box: union(cabBox(FB1, 0.05), cabBox(c1, 0.36)), dir: [1, 0.2, -0.32], pad: 1.02 }); // 3 后半（方式二）：拉近飞奕箱里的 W01P 和 485 线、旁边主机控制柜屏幕
  VIEW.fx1k = () => ({ box: union(cabBox(c1, 0.36), ptBox(KW_AT, 0.2), ptBox(CLOUD1, 0.3)), dir: [1, 0.24, -0.25] }); // 4 云 → 主机控制柜屏幕 + 功率牌 + 指令牌（云整个框进来，不在画面角上切半截）

  // ---------- 读数：功率牌（lib-a.js 读 fx.kw[fxDone ? 1 : 0]）、主机屏幕 ----------
  const kwNow = () => {
    if (!LIB.fx) return `${KW0} kW`; // 不在 ③（①②④⑤）：改造前的读数。演示时间离开 ③ 后停在原处，不挡掉的话回到 ① 会显示 157 / 151 kW
    const p = span(t(), ...ROLL);
    return p <= 0 ? `${KW0} kW` : p >= 1 ? KW_DONE : `${Math.round(KW0 - (KW0 - KW1) * p)} kW`;
  };
  const W = W01[0];
  let drawn = null;
  const fx = fxSteps({
    steps: steps("old"),
    bars: BARS,
    text: "云平台拿到天气预报（明天 26 ℃ 多云）→ 下发给 W01P → W01P 经 485 把 1# 主机出水温度从 7 ℃ 调到 8 ℃",
    wx: "",
    kw: live(kwNow, KW_DONE),
    screen: { out: "8.0 ℃", load: `${LOAD1} %`, hi: true }, // 放完的屏幕（lib-a.js 画）；演示中一格一格的在下面 tick 里画
  });
  // 方式二只换步骤表（第 3 步讲解、镜头、柜门不一样）；秒数一样，dur、bars、kw、screen 用上面的（plan-library.js 的 useWay 合并）
  const fxNew = { steps: steps("new"), text: "云平台拿到天气预报（明天 26 ℃ 多云）→ 下发给 1# 飞奕箱里的 W01P → W01P 经 485 把 1# 主机出水温度从 7 ℃ 调到 8 ℃" };

  // ---------- 每帧（a1.js 的 tick 调；不是本条 / 不在 ③ 时把自己的动画收掉） ----------
  let T = 0, hidFb = false, kwTag = null;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M && LIB.fx, now = t(), playing = on && now < dur;
    { const at = playing && now < AT(4) ? CMD_NEAR : CMD_AT; for (const tg of [cmdOld, cmdNew]) if (tg.position.y !== at[1]) tg.position.set(...at); } // 第 1～4 步贴着柜顶；第 5 步镜头飞回全显示时就回原位，放完那一下不跳
    // 天气卡片：一出来弹一下；第 2 步放大到 1.5 倍，第 3 步开头缩回原大
    { const k = Math.min(1, now / 0.4), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
      const big = playing ? 1 + 0.5 * span(now, ...WX_BIG) * (1 - span(now, AT(2), AT(2) + 0.8)) : 1;
      wxTmr.scale.set(0.8 * e * big, 0.28 * e * big, 1);
      if (playing && now > AT(2) + CAB && now < AT(4)) wxTmr.visible = false; }
    // 第 2 步：功率牌（lib-a.js 的 kw）收起——镜头看天气和云，功率牌正好压在云旁「飞奕小程序」几个字上（11-16 自查，方式二），这一步也不讲功率
    kwTag ??= window.__libA?.ITEMS?.find((it) => it.key === "kw")?.objs?.[0] ?? null;
    if (kwTag && playing && now >= AT(1) && now < AT(2)) kwTag.userData.hidden = true; // lib-a.js 每帧先按步骤键开好，这里同一帧再关
    // 全显示（和第 5 步，镜头飞回全显示那一下）功率牌往画面右边挪 0.6 m：原位正好压住云旁手机下面「飞奕小程序」几个字（11-16 第二轮互查，整页、首页都压）。
    //   第 1～4 步各有各的镜头，照旧挂原位；不在本条 ③ 时还原（lib-a.js 的这块牌子别的块、别的条也用）
    if (kwTag) { const at = on && (!playing || now >= AT(4)) ? KW_FULL : KW_AT; if (kwTag.position.x !== at[0] || kwTag.position.z !== at[2]) kwTag.position.set(...at); }
    // 第 2 步（方式二）：1# 飞奕箱的「点击开门」牌正好压在放大的天气卡片下沿，这一步先收起；过了这一步放回去（只放回自己收的）
    { const fbTag = FB1?.tag, hide = playing && isNew() && now >= AT(1) && now < AT(2) + 0.6;
      if (fbTag && hide) (fbTag.userData.hidden = true), (hidFb = true);
      else if (fbTag && hidFb) (fbTag.userData.hidden = false), (hidFb = false); } // 第 3 步拉近柜子、第 4 步看主机：天气卡片离镜头近，会切在画面角上，先收起（a1.js 登记的 item 每帧先打开，这里同一帧再关；第 5 步回全显示时又出来）
    wxLink(dt, playing && now > WX_DOTS && now < AT(2) ? 1 : 0, X.camera);
    down(dt, playing && isOld() && now > DOWN[0] && now < DOWN[1] ? 1 : 0, X.camera);
    const h = playing && now > HAND[0] && now < HAND[1] ? (now - HAND[0]) / (HAND[1] - HAND[0]) : null; // 0 → 1：W01P → 主控板
    hand(h !== null && isOld() ? 1 - h : null);
    handNew(h !== null && isNew() ? h : null);
    if (playing && isOld() && now > DOWN[1] - 0.2 && now < HAND[1]) W.leds[2](Math.sin(T * 22) > 0 ? 1 : 0.15); // W01P 收到下发：4G 灯快闪（lib-a.js 先按平常闪过，这里盖掉）
    if (playing && isOld() && now > HAND[0] - 0.1 && now < HAND[1] + 0.2) for (const m of wires485) m.emissiveIntensity = 1.2 + 0.6 * Math.sin(T * 14); // 485 线加亮（lib-a.js 每帧先设平常的亮度）
    // 出水设定一格一格（0.2 ℃）：7.0 → 8.0
    const step = Math.round(5 * span(now, ...SET)), out = (7 + step * 0.2).toFixed(1);
    if (playing && now >= HAND[0]) html(isOld() ? cmdOld : cmdNew, now < SET[0] ? "7 ℃" : step >= 5 ? "7 → 8 ℃" : `7 → ${out} ℃`);
    else if (on) html(isOld() ? cmdOld : cmdNew, "7 → 8 ℃");
    // 主机屏幕：第 3 步起冷冻出水跟着变、第 4 步负荷滚动（演示前、放完由 lib-a.js 画，这里不碰）
    const key = playing && now >= SET[0] ? `${out}|${Math.round(LOAD0 - (LOAD0 - LOAD1) * span(now, ...ROLL))}` : null;
    if (key && key !== drawn) {
      const [o, l] = key.split("|");
      try {
        if (redrawScreen(W.C.screen, SCREEN(W.n, W.C.on, { out: `${o} ℃`, load: `${l} %`, hi: step > 0 }))) drawn = key;
      } catch (err) { console.warn("第 1 条 ③：主机屏幕没画上，跳过", err); drawn = key; }
    }
    if (!key && drawn) W.screenState = null; // 刚停下（放完、跳过、放到一半离开 ③）：让 lib-a.js 下一帧按它自己的规则重画（不然它以为还是演示前的画面，屏幕停在中途读数；01-2 提醒）
    if (!key) drawn = null;
  }
  return { fx, fxNew, tick, CMD_AT };
}
