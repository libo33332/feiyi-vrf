// 方案库第 5 条「机房群控系统」③ 节能效益的分步演示（2026-11-18 晚：用户「参考着这里的标准进行优化其他的小场景」——照小投资第 3、4 条 a3-fx.js / a4-fx.js 改；
//   原来是 9 秒自己走完的巡看三站，改成进 ③ 全显示、点「▶ 演示原理」一步一步点着翻）。
// 通用部分（每步换讲解、飞镜头、开关柜门、跳过 / 再放）在 plan-library.js + fx-steps.js；演示时左上角对比条、下面的节能横条都不出。
// 这个文件只放纯数据（只 import fx-steps.js / plan-fx-table.js，Node 里能直接 import 核对）：步骤表、时间线 TL（按步名取）、步名表 S5、这一刻镜头在哪（a5.js 的 camNow 用）、开发自查。
//   指引、光点、镜头、牌子都在 a5.js。
// 节能原理（plan-fx-table.js 第 5 条，按 a5.js 原来的讲解 + 《方案库整理-20261113》第 26 行原理第 1、2 句缩写）：FQ11 汇总主机、水泵、房间的数据统一算，按房间调主机、按温差调水泵。
// 数据走向（照 a5.js 原来的画法，组网方式原文没写、待核）：客房 4G 温湿度 → 4G → 云；总管温度传感器 → 485 → FQ24 → 网线 → FQ11；FQ11 经网络和云平台互通；
//   FQ11 算好 → 云 → 4G → W01P → 485 → 主机主控板（出水 7 → 9 ℃）；FQ11 → 网线 → FQ24 → 485 → 两台变频器（配电室 4# 柜）→ 冷冻泵（50 → 40 Hz）。
// 9 步，点着翻（照第 4 条：一步只讲一跳，变频器调整单独一步；FLY = 0.7 秒：镜头飞 0.6 秒、第 0.7 秒起动作；G = FLY + 2.0 = 2.7 秒：全局停 2 秒后飞到局部）：
//   1 各管各的  全局 → 局部 a5fx1   ACT = G + FLY + 0.6 = 4.0 秒：全局挂 1# 主机、冷冻泵、客房三块位置牌（不画光点：没连上，这正是问题）；局部出水 7 ℃、50 Hz、温差 2.5 ℃ 三块牌
//   2 客房温度上云  整步全局   ACT = FLY + 1.6 = 2.3 秒：两间客房实测牌 → 蓝点 → 云（FLY ～ FLY + 0.9），云旁牌 FLY + 0.6 起
//   3 温差 → FQ24 → FQ11  全局 → 局部 a5fxq（方式一 4# 柜下排导轨）/ a5fxqn（方式二群控柜下排导轨）   ACT = G + FLY + 0.9 = 4.3 秒
//     全局：绿点沿温度传感器的 485 线跑到装 FQ24 的柜子（FLY ～ G − 0.7）；局部：网线光点 FQ24 → FQ11（G + FLY ～ + 0.6），FQ24、FQ11 发亮，牌子气泡顶在 FQ11 上
//   4 FQ11 统一算  全局 → 局部（同上）   ACT = G + FLY + 0.8 = 4.2 秒：全局橙点 云 → 装 FQ11 的柜子（经网络，FLY ～ G − 0.7）；局部 FQ11 发亮、算好的牌子弹出
//   5 下发给 W01P  全局 → 局部 a5fxchl（方式一 1# 主机控制柜开门）/ a5fxgw（方式二群控柜 + 1# 主机控制柜）   ACT = G + FLY + 1.6 = 5.0 秒
//     全局：橙点 云 → W01P 的天线（FLY ～ G − 0.7）；局部：485 光点 W01P → 主控板 0.6 秒，到了出水设定 7 → 9 ℃ 一格（0.5 ℃）一格变 1.0 秒
//   6 主机少出力  局部 a5fxeff / a5fxgw   ACT = FLY + 1.5 = 2.2 秒：主机屏幕负荷 60 → 50 %（chiller-cabs.js 的默认负荷 → 原来 fx.screen 的 50 %）
//   7 变频器调整  全局 → 局部 a5vfdFx（4# 柜两台变频器正面，开门）   ACT = G + FLY + 1.6 = 5.0 秒
//     全局：方式一两头位置牌（机房 1# 主机 → 配电室 4# 柜），方式二绿点沿 FQ24 的 485 线从群控柜跑到 4# 柜（FLY ～ G − 0.7）；
//     局部：485 光点到变频器（G + FLY ～ + 0.4）→ 屏幕闪两下「40.00」（+ 0.4 ～ + 0.7）→ 输出 50.00 连续降到 40.00（+ 0.7 ～ + 1.6）
//   8 冷冻泵转慢  全局 → 局部 a5fxpump   ACT = G + FLY + 1.5 = 4.9 秒：全局两头位置牌（配电室 4# 柜 → 机房冷冻泵，箭头，不画光点）；局部泵转慢、温差 2.5 → 4.5 ℃
//   9 结果  回全显示（stages[5].cam = a5fxhome）   ACT = FLY = 0.7 秒：机房总功率 210 → 168 kW ↓ 约 20%
// 数字全用 a5.js 原来的（出水 7 → 9 ℃、负荷 60 → 50 %、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、机房总功率 210 → 168 kW），都是教学示意，不是实测。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[5];
const FLY = PACE.fly;
const WIDE = "@wide"; // 全局镜头（plan-library.js 的 fxCam 换成 P.wide = a5wide）
const G = FLY + 2.0; // 全局段停 2 秒（照 a3-fx.js / a4-fx.js）
const DOT_SPEED = 1.15; // 全局里的光点一趟 1 / 1.15 ≈ 0.87 秒
const ACT = [G + FLY + 0.6, FLY + 1.6, G + FLY + 0.9, G + FLY + 0.8, G + FLY + 1.6, FLY + 1.5, G + FLY + 1.6, G + FLY + 1.5, FLY];
const SAY = {
  old: ["主机常年出 7 ℃ 水，冷冻泵一直 50 Hz：主机、水泵各管各的，客房够凉了也没人知道",
    "两间客房的 4G 温湿度经 4G 把实测温度送上云：都 24.5 ℃，已经够凉",
    "总管温度传感器经 485 线把温差送到 4# 柜里的 FQ24，FQ24 经网线交给 FQ11",
    "FQ11 经网络拿到客房温度，和温差一起算：出水可以调到 9 ℃，水泵可以降到 40 Hz",
    "FQ11 算好的出水设定经云平台发给 W01P，W01P 经 485 告诉主控板：7 → 9 ℃",
    "主机出水调到 9 ℃，少出力：负荷 60 % → 50 %",
    "FQ11 把「降到 40 Hz」交给旁边的 FQ24，FQ24 经 485 改两台变频器的设定，输出慢慢降",
    "冷冻泵跟着转慢：供回水温差回到 4.5 ℃，水不再多送",
    `${F.short}节能约 ${F.N}%：FQ11 把主机、水泵、房间的数据放在一起统一调`],
};
SAY.new = SAY.old.map((s, i) => (i === 2 ? "总管温度传感器经 485 线把温差送到群控柜里的 FQ24，FQ24 经网线交给 FQ11"
  : i === 4 ? "FQ11 算好的出水设定经云平台发给群控柜里的 W01P，W01P 经 485 线告诉主控板：7 → 9 ℃"
  : i === 6 ? "FQ11 把「降到 40 Hz」交给 FQ24，FQ24 经 485 线改 4# 柜两台变频器的设定，输出慢慢降" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a))); // 两种装法每步一样长
const steps = (way) => {
  const n = way === "new";
  return [
    { t: SEC[0], act: ACT[0], say: SAY[way][0], cams: [[0, WIDE], [G, "a5fx1"]] },
    { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: WIDE }, // 客房 → 楼外的云：跨地方，整步全局
    { t: SEC[2], act: ACT[2], say: SAY[way][2], cams: [[0, WIDE], [G, n ? "a5fxqn" : "a5fxq"]], doors: n ? ["g5"] : ["duty4"] },
    { t: SEC[3], act: ACT[3], say: SAY[way][3], cams: [[0, WIDE], [G, n ? "a5fxqn" : "a5fxq"]], doors: n ? ["g5"] : ["duty4"] },
    { t: SEC[4], act: ACT[4], say: SAY[way][4], cams: [[0, WIDE], [G, n ? "a5fxgw" : "a5fxchl"]], doors: n ? ["g5", "c1"] : ["c1"] },
    { t: SEC[5], act: ACT[5], say: SAY[way][5], cam: n ? "a5fxgw" : "a5fxeff", doors: n ? ["g5", "c1"] : ["c1"] }, // 同一处：直接局部
    { t: SEC[6], act: ACT[6], say: SAY[way][6], cams: [[0, WIDE], [G, "a5vfdFx"]], doors: n ? ["g5", "duty4"] : ["duty4"] }, // 机房 → 配电室：换地方，先全局
    { t: SEC[7], act: ACT[7], say: SAY[way][7], cams: [[0, WIDE], [G, "a5fxpump"]] }, // 配电室 → 机房：换地方，先全局
    { t: SEC[8], act: ACT[8], say: SAY[way][8] },
  ];
};
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
// 步名（a5.js 按名字取，不按步号）
export const S5 = { now: 0, room: 1, sen: 2, calc: 3, down: 4, eff: 5, vfd: 6, slow: 7, end: 8 };
// 整段时间线（LIB.fxT 秒），a5.js 的 tick 和牌子读这里
export const TL = {
  dotSpeed: DOT_SPEED, g: G, fly: FLY,
  up: [AT(S5.room) + FLY, AT(S5.room) + FLY + 0.9], say: AT(S5.room) + FLY + 0.6, // 第 2 步：客房 → 云（蓝）、云旁牌
  sen: [AT(S5.sen) + FLY, AT(S5.sen) + G - 0.7], // 第 3 步全局：总管传感器 → FQ24（绿，485 线）
  net: [AT(S5.sen) + G + FLY, AT(S5.sen) + G + FLY + 0.6], // 第 3 步局部：FQ24 → FQ11（网线）
  cdn: [AT(S5.calc) + FLY, AT(S5.calc) + G - 0.7], // 第 4 步全局：云 → 装 FQ11 的柜子（经网络）
  calc: [AT(S5.calc) + G + FLY, AT(S5.calc) + G + FLY + 0.8], // 第 4 步局部：算好的牌子弹出
  cloud: [AT(S5.room), AT(S5.down) + G], // 云图标、云旁牌出现：第 2 步 ～ 第 5 步全局段
  dn: [AT(S5.down) + FLY, AT(S5.down) + G - 0.7], // 第 5 步全局：云 → W01P 天线（橙）
  hand: [AT(S5.down) + G + FLY, AT(S5.down) + G + FLY + 0.6], set: [AT(S5.down) + G + FLY + 0.6, AT(S5.down) + G + FLY + 1.6], // 485 光点 → 出水一格格变（首尾相接）
  roll: [AT(S5.eff) + FLY, AT(S5.eff) + FLY + 1.5], // 第 6 步：负荷滚动
  vwide: [AT(S5.vfd) + FLY, AT(S5.vfd) + G - 0.7], // 第 7 步全局：方式二 FQ24 → 4# 柜（绿，485 线）
  vfd: [AT(S5.vfd) + G + FLY, AT(S5.vfd) + G + FLY + 0.4], vset: [AT(S5.vfd) + G + FLY + 0.4, AT(S5.vfd) + G + FLY + 0.7], hz: [AT(S5.vfd) + G + FLY + 0.7, AT(S5.vfd) + G + FLY + 1.6], // 485 光点 → 屏幕闪新设定 → 输出连续降
  pump: [AT(S5.slow) + G + FLY, AT(S5.slow) + G + FLY + 1.5], dt: [AT(S5.slow) + G + FLY + 0.3, AT(S5.slow) + G + FLY + 1.5], // 泵转慢、温差回升
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)), // 每步从第几秒开始
  dur: BASE.dur,
};
// 自查 / Node 核对用：每段时间窗在第几步、首尾相接的两段
const WIN = { up: S5.room, sen: S5.sen, net: S5.sen, cdn: S5.calc, calc: S5.calc, dn: S5.down, hand: S5.down, set: S5.down, roll: S5.eff, vwide: S5.vfd, vfd: S5.vfd, vset: S5.vfd, hz: S5.vfd, pump: S5.slow, dt: S5.slow };
export const FX5_CHECK = { steps, ACT, SAY, win: Object.fromEntries(Object.entries(WIN).map(([k, i]) => [k, [i, TL[k]]])), chain: [["hand", "set"], ["vfd", "vset"], ["vset", "hz"]] };
export const FX5_STEPS = SEC; // 回报用：每步几秒

// plan.fx（方式一的步骤表）；两种装法的 ways[i].fx 只换步骤表和那段说明（plan-library.js 的 useWay 合并）
export const fx5 = (extra) => ({ ...BASE, ...extra });
export const fx5Way = (way, text) => ({ steps: steps(way), text });

// 现在放到哪：没在放（全显示、不在 ③、不是本条）给 false
const playing = (LIB, M) => LIB.open && LIB.stage === 5 && LIB.fx && LIB.plan?.mode === M && LIB.fxT < TL.dur;
export const inSpan = (LIB, M, [a, b]) => playing(LIB, M) && LIB.fxT >= a && LIB.fxT < b;
// 这一刻镜头在哪个镜头名（a5.js 的 camNow：牌子按镜头收放）。没在放就是 null（a5.js 用这一块的镜头）
export function camAt(LIB, M) {
  if (!playing(LIB, M)) return null;
  if (LIB.fxCam) return LIB.fxCam;
  const P = LIB.plan, s = stepAt(P.fx, LIB.fxT), st = s && P.fx.steps[s.i];
  if (!st) return null;
  const c = st.cam ?? st.cams?.findLast?.(([at]) => s.t >= at)?.[1];
  return c && c !== WIDE ? c : P.stages?.[5]?.cam ?? null;
}

// ---------- 开发自查（console.warn，绝不 throw：自查出错不能把 13 条一起弄空） ----------
const warn5 = (code, msg, fix) => console.warn(`第 5 条 ③［${code}］：${msg}。改 plans/a5-fx.js 的 ${fix}，刷新 5202 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try { // ① 原始表：条数、t / act、时长上限、讲解字数
  const o = steps("old"), n = steps("new");
  if (o.length !== n.length || ACT.length !== o.length || SAY.old.length !== o.length || SAY.new.length !== o.length)
    warn5("FX5-STEPS", `方式一 ${o.length} 步 / 方式二 ${n.length} 步 / ACT ${ACT.length} 项 / 讲解 ${SAY.old.length}、${SAY.new.length} 句，应该一样`, "steps() / ACT / SAY");
  o.forEach((s, i) => {
    if (![s.t, s.act].every(Number.isFinite) || s.t !== n[i]?.t || s.act !== n[i]?.act) warn5("FX5-STEPS", `第 ${i + 1} 步 t / act 不是数，或两种装法不一样`, "steps()");
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn5("FX5-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    for (const x of [s.say, n[i]?.say]) if (len(x) > 50) warn5("FX5-SAY", `第 ${i + 1} 步讲解 ${len(x)} 字，应该 ≤ 50 字`, "SAY");
  });
  if (Object.keys(S5).length !== o.length) warn5("FX5-STEPS", `步名表 ${Object.keys(S5).length} 个，步骤 ${o.length} 步，应该一样`, "S5");
} catch (err) { console.warn("第 5 条 ③ 自查本身出错，跳过", err); }
try { // ② 时间线：项数、每段落在本步里、首尾相接
  const { at } = TL, { win, chain } = FX5_CHECK;
  if (at.length !== BASE.steps.length + 1) warn5("FX5-TL", `TL.at ${at.length} 项，应该 ${BASE.steps.length + 1} 项`, "TL.at");
  for (const [k, [i, [a, b]]] of Object.entries(win)) if (!(a < b && a >= at[i] - 1e-9 && b <= at[i + 1] + 1e-9)) warn5("FX5-TL", `时间窗 ${k} [${a.toFixed(2)}, ${b.toFixed(2)}] 不在第 ${i + 1} 步 [${at[i].toFixed(2)}, ${at[i + 1].toFixed(2)}] 里`, "TL");
  for (const [p, q] of chain) if (Math.abs(TL[p][1] - TL[q][0]) > 1e-9) warn5("FX5-TL", `${p} 结束 ${TL[p][1].toFixed(2)} ≠ ${q} 开始 ${TL[q][0].toFixed(2)}，应该首尾相接`, "TL");
} catch (err) { console.warn("第 5 条 ③ 自查本身出错，跳过", err); }
