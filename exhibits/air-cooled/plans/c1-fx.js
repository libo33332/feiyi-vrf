// 方案库第 1 条「单控主机 + 天气预报」（原文 88）③ 节能效益的分步演示（2026-11-18 晚照 01 第 1 条 plans/a1-fx.js 改，03 自己一份，不 import 01 的文件）。
// 通用部分（每步换讲解、飞镜头、开关柜门、点着翻、结束演示）在 plan-library.js + fx-steps.js；这里是第 1 条自己的：步骤表、每步的镜头、飞线 / 光点 / 牌子 / 读数滚动。
//   c1.js 只调 mountFx1 和 tick。演示时下面的节能横条不出（plan-library.js）。
// 6 步，和 01 第 1 条一一对上（问题 → 云拿到天气预报 → W01P 报上云 → 下发 W01P → 机组少出力 → 结果）。03 的「主机」是屋面 8 台模块并成的一组，
//   W01P 接主控模块（8#）电控箱里主控板的 485 口；方式一 W01P 装在这个电控箱里，方式二装在电控箱正下方新挂的飞奕标准箱里（plans/c12-box.js）。
// 时长（以 ACT 为准；FLY = PACE.fly = 0.7 秒：镜头飞 0.6 秒、第 0.7 秒起动作；G = FLY + 2.0 = 2.7 秒：全局停 2 秒后第 G 秒起飞到局部）：
//   1 机组的问题  全局 → 局部 c1p   ACT = G + FLY + 0.6 = 4.0 秒（≤ 5）
//     全局：两块位置牌「屋面 · 风冷模块机组｜照样按最热天出 7 ℃」「楼外 · 明天｜最高只有 26 ℃」，不画光点（机组和天气本来没连上，这正是问题）；
//     局部：现状牌气泡指着整组模块（模块不是我们的产品，不发光）
//   2 云平台拿到天气预报  局部 c1fxwx（楼外的云）   ACT = FLY + 1.1 = 1.8 秒（≤ 3）：大牌「明天 26 ℃ · 多云」弹一下，气泡贴在云平台上、云平台染浅蓝
//   3 机组数据上云  整步全局   ACT = FLY + 1.6 = 2.3 秒（≤ 3）：蓝点 W01P 天线 → 云（4G，真是无线，画弧线）；云旁牌 FLY + 0.6 起
//   4 云下发给 W01P  全局 → 局部 c1ci / c1cbi（开门）   ACT = G + FLY + 1.6 = 5.0 秒（≤ 5）
//     全局：橙点 云 → 天线；局部：485 大绿点 W01P → 主控板（沿 485 线跑，接线不画弧线）；到了出水设定 7 → 8 ℃ 一格（0.2 ℃）一格变；指令牌气泡顶在 W01P 上、W01P 发浅蓝光
//   5 机组少出力  局部 c1eff   ACT = FLY + 1.5 = 2.2 秒（≤ 3）：效果牌气泡指着整组模块，功率 120 → 114 kW 滚动 1.5 秒
//   6 结果  回全显示（stages[5].cam）   ACT = FLY = 0.7 秒
// 全显示（LIB.fxT ≥ dur）：天气卡片、电控箱上方指令牌「7 → 8 ℃」、机组读数牌（出水 8 ℃ ↑、功率 114 kW ↓ 约 5%）、云旁牌（云在楼外，全显示镜头不框它）。
// 数字（7 → 8 ℃、120 → 114 kW）照 c1.js 原来的，都是教学示意；114 = 120 × (1 − 5%)，5% 是首页这条的单项节能率。
import { fxSteps, stepStart, span, live, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";
import { createGuide } from "../fx-guide.js";
import { loc, RF } from "./loc-tag.js";

const F = FX_TABLE[1];
const FLY = PACE.fly;
const WIDE = "@wide";
const G = FLY + 2.0;
const DOT_SPEED = 1.15;
const ROLL_LEN = 1.5;
const ACT = [G + FLY + 0.6, FLY + 1.1, FLY + 1.6, G + FLY + 1.6, FLY + ROLL_LEN, FLY];
const SAY = {
  old: ["明天最高只有 26 ℃，机组还按最热天出 7 ℃ 的水，冷量供多了",
    "飞奕云平台每天自动拿天气预报：明天最高 26 ℃，比最热天凉快",
    "W01P 经 4G 把机组现在出水 7 ℃ 报上云：对照天气，可以调到 8 ℃",
    "云平台把新设定发给 W01P，W01P 经 485 把主控板的出水设定从 7 ℃ 调到 8 ℃",
    "主控板把整组 8 台模块的出水调到 8 ℃，机组少出力：功率 120 → 114 kW",
    `${F.short}节能约 ${F.N}%：天气不热的日子自动少供冷，省下多余的电`],
};
SAY.new = SAY.old.map((s, i) => (i === 2 ? "飞奕箱里的 W01P 经 4G 把机组出水 7 ℃ 报上云：对照天气，可以调到 8 ℃"
  : i === 3 ? "云平台发给飞奕箱里的 W01P，W01P 经 485 把主控板的出水设定从 7 ℃ 调到 8 ℃" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a)));
const steps = (way, pre) => [
  { t: SEC[0], act: ACT[0], say: SAY[way][0], cams: [[0, WIDE], [G, "c1p"]] },
  { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: "c1fxwx" },
  { t: SEC[2], act: ACT[2], say: SAY[way][2], cam: WIDE }, // 屋面 → 楼外的云：跨地方，整步全局
  way === "new"
    ? { t: SEC[3], act: ACT[3], say: SAY.new[3], cams: [[0, WIDE], [G, "c1cbi"]], doors: ["ebox", pre] }
    : { t: SEC[3], act: ACT[3], say: SAY.old[3], cams: [[0, WIDE], [G, "c1ci"]], doors: ["ebox"] },
  { t: SEC[4], act: ACT[4], say: SAY[way][4], cam: "c1eff", doors: [] },
  { t: SEC[5], act: ACT[5], say: SAY[way][5] },
];
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
const UP = [AT(2) + FLY, AT(2) + FLY + 0.9], SAY_CLOUD = AT(2) + FLY + 0.6;
const DOWN = [AT(3) + FLY, AT(3) + G - 0.7], HAND = [AT(3) + G + FLY, AT(3) + G + FLY + 0.6], SET = [HAND[1], HAND[1] + 1.0];
const ROLL = [AT(4) + FLY, AT(4) + FLY + ROLL_LEN];
export const FX1_CHECK = {
  steps, ACT, SAY, dur: BASE.dur,
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)),
  win: { up: [2, UP], down: [3, DOWN], hand: [3, HAND], set: [3, SET], roll: [4, ROLL] },
  chain: [["hand", "set"]],
};
const KW0 = 120, KW1 = 114, KW_DONE = `${KW1} kW ↓ 约 ${F.N}%`;
const OUT_DONE = "8 ℃ ↑ 按天气调高";

// ---------- 开发自查（console.warn，绝不 throw） ----------
const warn1 = (code, msg, fix) => console.warn(`第 1 条 ③［${code}］：${msg}。改 plans/c1-fx.js 的 ${fix}，刷新 5203 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try {
  const o = steps("old"), n = steps("new", "x");
  if (o.length !== n.length || ACT.length !== o.length || SAY.old.length !== o.length || SAY.new.length !== o.length) warn1("FX1-STEPS", "两种装法 / ACT / 讲解条数不一样", "steps() / ACT / SAY");
  o.forEach((s, i) => {
    if (![s.t, s.act].every(Number.isFinite) || s.t !== n[i]?.t || s.act !== n[i]?.act) warn1("FX1-STEPS", `第 ${i + 1} 步 t / act 不是数，或两种装法不一样`, "steps()");
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn1("FX1-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    for (const x of [s.say, n[i]?.say]) if (len(x) > 50) warn1("FX1-SAY", `第 ${i + 1} 步讲解 ${len(x)} 字，应该 ≤ 50 字`, "SAY");
  });
} catch (err) { console.warn("第 1 条 ③ 自查本身出错，跳过", err); }
try {
  const { at, win, chain } = FX1_CHECK;
  for (const [k, [i, [a, b]]] of Object.entries(win)) if (!(a < b && a >= at[i] - 1e-9 && b <= at[i + 1] + 1e-9)) warn1("FX1-TL", `时间窗 ${k} 不在第 ${i + 1} 步里`, "时间窗");
  for (const [p, q] of chain) if (Math.abs(win[p][1][1] - win[q][1][0]) > 1e-9) warn1("FX1-TL", `${p} 结束 ≠ ${q} 开始，应该首尾相接`, "时间窗");
} catch (err) { console.warn("第 1 条 ③ 自查本身出错，跳过", err); }

// ctx：lib-ac.js 给的；box：c12-box.js 的 mountBox 返回的（方式二的箱子）；CLOUD1 云（楼外）；wxTmr 天气卡片；S_DIR 全局从哪看；pre 箱子的前缀（柜门名）
export function mountFx1(ctx, { M, isOld, isNew, box, CLOUD1, wxTmr, S_DIR, pre }) {
  const { X, THREE, LIB, item, SIG, CLOUDV, W01, EB, M8, V, ptBox, union, ebBox, modsBox, link, ORANGE, BLUE, VIEW, CAM, MODS_C, ROOF } = ctx;
  const t = () => LIB.fxT;
  const dur = BASE.dur;
  const TG = "tag tag-main tag-lib";
  const fxOn = () => LIB.fx && LIB.plan?.mode === M;
  const wide = () => fxOn() && t() < dur && !!LIB.fxWide;
  const inStep = (i) => fxOn() && t() >= AT(i) && t() < AT(i + 1);
  const playingNow = () => fxOn() && t() < dur;
  const html = (tag, h) => { if (tag && tag.element.dataset.h !== h) (tag.element.innerHTML = h), (tag.element.dataset.h = h); };

  // ---------- 牌子 ----------
  const MODS_TOP = [MODS_C[0], ROOF + 3.3, MODS_C[2]]; // 整组模块上方
  const nowTag = item(() => fxOn() && !wide() && t() >= G + FLY && t() < AT(1), [M], X.tag(SIG, loc(`${RF} · 风冷模块机组（8 台一组）`, "现在出水 <b>7 ℃</b>，按最热天供冷"), MODS_TOP, `${TG} tag-warn`));
  // 指令牌：方式一挂在电控箱上方，方式二挂在飞奕箱上方；第 4 步拉近时做成气泡顶在 W01P 上
  const CMD_EB = V(EB, [0.0, 0.75, 0.2]), CMD_BOX = box?.FB ? V(box.FB.g, [0, 0.2, 0.45]) : CMD_EB; // 方式二：飞奕箱就在电控箱正下方，牌子挂在箱子前面（东边）
  const cmdTag = X.tag(SIG, "", CMD_EB, `${TG} tag-cmd`);
  item(() => fxOn() && t() >= HAND[0], [M], cmdTag);
  // 第 2 步：楼外的云上方一块大牌（照 01 第 1 条）
  const WX_HOT = [CLOUD1[0], CLOUD1[1] + 1.35, CLOUD1[2]];
  const hot = item(() => fxOn() && t() >= AT(1) + FLY && t() < AT(2), [M], X.tag(SIG, `<div class="a2hot-in"><small>楼外 · 飞奕云平台每天自动拿的天气预报</small><b>明天 26 ℃ · 多云</b><span>比最热天凉快，用不着 7 ℃ 的水</span></div>`, WX_HOT, `${TG} tag-a2hot`));
  // 第 3 步起：云旁「明天不热 → 出水可以调到 8 ℃」（挂在云的西边，楼那一侧）
  const CLOUD_SAY = [CLOUD1[0] - 1.9, CLOUD1[1] + 0.75, CLOUD1[2]];
  item(() => fxOn() && t() >= SAY_CLOUD, [M], X.tag(SIG, "楼外 · 飞奕云平台｜明天不热 → 出水可以调到 <b>8 ℃</b>", CLOUD_SAY, `${TG} tag-cmd`));
  // 全局里两头的位置牌
  const EB_TOP = V(EB, [0.0, 1.05, 0.2]);
  const boxTop = () => EB_TOP; // 方式二的飞奕箱在电控箱正下方：全局里两头的牌都挂在电控箱上方
  item(() => wide() && inStep(0), [M], X.tag(SIG, `${RF} · 风冷模块机组｜照样按最热天出 <b>7 ℃</b> 的水`, MODS_TOP, `${TG} tag-warn`));
  item(() => wide() && inStep(0), [M], X.tag(SIG, "楼外 · 明天｜最高只有 <b>26 ℃</b>，不热", CLOUD_SAY, TG));
  const upTag = item(() => wide() && inStep(2), [M], X.tag(SIG, "", EB_TOP, TG));
  const dnTag = item(() => wide() && inStep(3), [M], X.tag(SIG, "", EB_TOP, `${TG} tag-cmd`));
  // 效果牌：第 5 步挂在整组模块上方，功率跟着滚
  const effTag = item(() => fxOn() && t() >= AT(4) && t() < AT(5), [M], X.tag(SIG, "", MODS_TOP, TG));

  // ---------- 飞线、光点 ----------
  const upOld = link(SIG, W01.antTip, CLOUDV, { color: BLUE, lift: 0.9, dots: 3, speed: DOT_SPEED, opacity: 0.9, near: 0.07, far: 0.24 });
  const upNew = box?.tip ? link(SIG, box.tip, CLOUDV, { color: BLUE, lift: 0.9, dots: 3, speed: DOT_SPEED, opacity: 0.9, near: 0.07, far: 0.24 }) : () => {};
  const downOld = link(SIG, CLOUDV, W01.antTip, { color: ORANGE, lift: 0.7, dots: 3, speed: DOT_SPEED, opacity: 0.95, near: 0.06, far: 0.22 });
  const downNew = box?.tip ? link(SIG, CLOUDV, box.tip, { color: ORANGE, lift: 0.7, dots: 3, speed: DOT_SPEED, opacity: 0.95, near: 0.06, far: 0.22 }) : () => {};
  if (!box?.tip) console.warn("第 1 条 ③：没拿到飞奕箱的天线尖，方式二第 3、4 步不画飞线");
  // 第 4 步：485 线里的大光点（2 cm、亮绿、不被挡），沿真实的 485 线跑（接线，不画飞过去的弧线）
  const bigDot = (parent, curve) => {
    if (!parent || !curve) return () => {};
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: "#16e06e", toneMapped: false, depthTest: false, transparent: true }));
    m.scale.setScalar(0.018);
    m.renderOrder = 13;
    m.visible = false;
    parent.add(m);
    return (u) => { m.visible = u !== null; if (m.visible) m.position.copy(curve.getPointAt(Math.min(1, Math.max(0, u)))); };
  };
  const handOld = bigDot(EB, W01.curve); // 0 在 W01P、1 在主控板
  const handNew = bigDot(M8.g, box?.c485);

  // ---------- 镜头 ----------
  const cloudBox = () => ptBox(CLOUD1, 0.7);
  const modsAll = () => union(modsBox(), ebBox(0.3));
  const wxAt = () => wxTmr.position.toArray();
  VIEW.c1fx = () => ({ box: union(modsAll(), ptBox(wxAt(), 0.5), ptBox(ctx.MODS_C.map((v, i) => v + [1.2, 0, 2.6][i]), 0.5), ptBox(isNew() ? CMD_BOX : CMD_EB, 0.3), ...(isNew() && box ? [box.fbBox(0.2)] : [])), dir: [0.45, 0.42, 1] });
  VIEW.c1p = () => ({ box: union(modsAll(), ptBox(MODS_TOP, 0.4)), dir: [0.35, 0.38, 1] });
  VIEW.c1fxwx = () => ({ box: union(cloudBox(), ptBox(WX_HOT, 0.8)), dir: [0.2, 0.12, 1], pad: 1.3 });
  VIEW.c1ci = () => ({ box: union(ebBox(0.1), ptBox(CMD_EB, 0.12)), dir: [1, 0.25, 0.5], pad: 1.1 });
  VIEW.c1cbi = () => ({ box: union(box ? box.ebAndBox() : ebBox(0.1), ptBox(CMD_BOX, 0.12)), dir: [1, 0.2, 0.55], pad: 1.06 });
  VIEW.c1eff = () => ({ box: union(modsAll(), ptBox(MODS_TOP, 0.4)), dir: [0.35, 0.38, 1] });
  VIEW.c1fxwide = () => ({ box: union(modsAll(), ptBox(MODS_TOP, 0.4), ptBox(EB_TOP, 0.2), ...(isNew() && box ? [box.fbBox(0.3)] : []), cloudBox(), ptBox(CLOUD_SAY, 0.4), ptBox([CLOUD1[0] + 0.8, CLOUD1[1], CLOUD1[2]], 0.2)), dir: S_DIR });

  // ---------- 读数：机组读数牌（lib-ac.js 读 fx.kw / fx.out 的第 0 项现算、放完读第 1 项） ----------
  const kwNow = () => {
    if (!LIB.fx) return `${KW0} kW`; // 不在 ③（①②④⑤）：改造前的读数
    const p = span(t(), ...ROLL);
    return p <= 0 ? `${KW0} kW` : p >= 1 ? KW_DONE : `${Math.round(KW0 - (KW0 - KW1) * p)} kW`;
  };
  const outNow = () => {
    if (!LIB.fx) return "7 ℃ · 常年不调";
    const n = Math.round(5 * span(t(), ...SET));
    return n <= 0 ? "7 ℃ · 常年不调" : n >= 5 ? OUT_DONE : `${(7 + n * 0.2).toFixed(1)} ℃ ↑`;
  };
  const fx = fxSteps({
    steps: steps("old"),
    wide: "c1fxwide",
    text: "云平台拿到天气预报（明天 26 ℃ 多云）→ 下发给 W01P → W01P 经 485 把机组出水温度从 7 ℃ 调到 8 ℃",
    kw: live(kwNow, KW_DONE),
    out: live(outNow, OUT_DONE),
  });
  const fxNew = { steps: steps("new", pre), text: "云平台拿到天气预报（明天 26 ℃ 多云）→ 下发给电控箱下飞奕箱里的 W01P → W01P 经 485 把机组出水温度从 7 ℃ 调到 8 ℃" };
  try {
    for (const [way, list] of [["方式一", fx.steps], ["方式二", fxNew.steps]]) list.forEach((s, i) => {
      for (const c of [s.cam, ...(s.cams ?? []).map((x) => x[1])]) if (c && c !== WIDE && !VIEW[c] && !CAM?.[c]) warn1("FX1-CAM", `${way}第 ${i + 1} 步镜头 ${c} 在 VIEW / CAM 里没有`, "VIEW 定义或 steps() 的镜头名");
    });
  } catch (err) { console.warn("第 1 条 ③ 自查本身出错，跳过", err); }

  // ---------- 「牌子 → 产品 → 效果」指引（fx-guide.js） ----------
  let cloudIco = null;
  const cloudIcon = () => (cloudIco ??= SIG.children.find((o) => o.isSprite && o.position.distanceToSquared(CLOUDV) < 1e-4) ?? null);
  const inCab = () => playingNow() && t() >= AT(3) + G && t() < AT(4);
  const wNew = () => box?.w ?? null;
  const guide = createGuide(ctx)
    .arrow(() => playingNow() && !wide() && inStep(0), nowTag, modsBox, { glow: false }) // 第 1 步局部：现状牌气泡指着整组模块
    .arrow(() => playingNow() && t() >= AT(1) + FLY && t() < AT(2), hot, cloudIcon) // 第 2 步：大牌贴在云平台上，云平台染浅蓝
    .arrow(() => inCab() && isOld(), cmdTag, () => W01.w01) // 第 4 步局部：指令牌 → W01P（W01P 发浅蓝光）
    .arrow(() => inCab() && isNew(), cmdTag, wNew)
    .arrow(() => playingNow() && inStep(4), effTag, modsBox, { glow: false, dim: false }); // 第 5 步：效果牌贴在整组模块上（模块不是我们的产品，不发光）

  // ---------- 每帧 ----------
  let T = 0, outTag = null;
  function tick(dt, mode) {
    T += dt;
    guide.tick(dt);
    const on = LIB.open && mode === M && LIB.fx, now = t(), playing = on && now < dur, old = isOld();
    // 指令牌：第 4 步局部贴着 W01P 那头；全显示挂在电控箱 / 飞奕箱上方
    { const at = old ? CMD_EB : CMD_BOX; if (cmdTag.position.distanceToSquared({ x: at[0], y: at[1], z: at[2] }) > 1e-6) cmdTag.position.set(...at); }
    const n = Math.round(5 * span(now, ...SET)), out = (7 + n * 0.2).toFixed(1);
    const setTxt = playing && now < SET[0] ? "7 ℃" : playing && n < 5 ? `7 → ${out} ℃` : "7 → 8 ℃";
    html(cmdTag, loc(`${RF} · ${old ? "主控模块（8#）电控箱" : "电控箱下的飞奕箱"}`, `<b>W01P</b> → 主控板：出水设定 <b>${setTxt}</b>`));
    // 全局位置牌换装法的字、挂的地方
    html(upTag, `${RF} · ${old ? "主控模块电控箱" : "电控箱下的飞奕箱"}｜W01P 把现在出水 7 ℃ 报上云`);
    html(dnTag, `${RF} · ${old ? "主控模块电控箱" : "电控箱下的飞奕箱"}｜W01P 收到云平台的指令`);
    for (const tg of [upTag, dnTag]) tg.position.set(...boxTop());
    // 天气卡片（数据来源）：放完 / 跳过时一出来弹一下；演示中（第 1～5 步）收起——天气在第 2 步楼外的大牌里讲
    { const k = Math.min(1, now / 0.4), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; wxTmr.scale.set(2.0 * e, 0.7 * e, 1); if (playing && now < AT(5)) wxTmr.visible = false; }
    // 第 2 步大牌出来时弹一下
    { const el = hot.element.querySelector(".a2hot-in"), inHot = playing && now >= AT(1) + FLY && now < AT(2);
      if (el && el.dataset.on !== String(inHot)) (el.dataset.on = String(inHot)), el.classList.remove("pop"), inHot && (void el.offsetWidth, el.classList.add("pop")); }
    // 第 4 步局部：指令牌气泡顶在 W01P 上，W01P 自己那块名字牌先收起（叠在一起；fx-guide 只收 din 的 label，电控箱里这台是 userData.tag）
    if (playing && inCab() && W01.w01?.userData?.tag) W01.w01.userData.tag.userData.hidden = true;
    // 机组读数牌（lib-ac.js 的 out7Tag）：演示中只在第 6 步出（第 1、5 步有自己的气泡牌）
    outTag ??= ctx.out7Tag ?? null;
    if (outTag && playing && now < AT(5)) outTag.userData.hidden = true;
    // 效果牌：第 5 步功率跟着滚
    if (on) {
      const p = span(now, ...ROLL), kw = p <= 0 ? `${KW0} kW` : p >= 1 ? KW_DONE : `${Math.round(KW0 - (KW0 - KW1) * p)} kW`;
      html(effTag, `${RF} · 风冷模块机组（8 台一组）｜出水 <b>8 ℃</b> · 功率 <b>${kw}</b>`);
      effTag.element.classList.toggle("tag-cmd", p > 0);
    }
    upOld(dt, playing && old && now > UP[0] && now < UP[1] ? 1 : 0, X.camera);
    upNew(dt, playing && !old && now > UP[0] && now < UP[1] ? 1 : 0, X.camera);
    downOld(dt, playing && old && now > DOWN[0] && now < DOWN[1] ? 1 : 0, X.camera);
    downNew(dt, playing && !old && now > DOWN[0] && now < DOWN[1] ? 1 : 0, X.camera);
    const h = playing && now > HAND[0] && now < HAND[1] ? span(now, ...HAND) : null; // 0 → 1：W01P → 主控板（单程）
    handOld(h !== null && old ? h : null);
    handNew(h !== null && !old ? h : null);
    // W01P 上报 / 收到下发：4G 灯快闪（lib-ac.js / c12-box.js 先按平常闪过，这里盖掉）
    const flash = playing && ((now > UP[0] && now < UP[0] + 0.5) || (now > HAND[0] - 0.3 && now < HAND[1]));
    if (flash) (old ? W01.leds : box?.leds ?? [])[2]?.(Math.sin(T * 22) > 0 ? 1 : 0.15);
    // 方式二飞奕箱里的 485 线：光点走的时候加亮（这根线的材质是 c12-box.js 自己的，不连带别的绿线）
    if (box?.W485) box.W485.emissiveIntensity = playing && !old && now > HAND[0] - 0.1 && now < HAND[1] + 0.2 ? 1.2 + 0.6 * Math.sin(T * 14) : 0.35;
  }
  return { fx, fxNew, tick };
}
