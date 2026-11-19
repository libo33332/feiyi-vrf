// 方案库第 5 条「主机 + 已有变频器 + 室内温度计」（原文 108）③ 节能效益的分步演示（2026-11-18 晚照 01 第 4 条 plans/a4-fx.js 改，03 自己一份，不 import 01 的文件）。
// 这个文件只放纯数据：步骤表、时间线 TL（按步名 S5 取）、这一刻镜头在哪（c5.js 的 camAt 用）、开发自查；三维、牌子、指引、光点都在 c5.js。
// 节能原理（《方案库整理-20261113》第 24 行）两句：第 2～4 步讲第 1 句（管主机：按客房实测温度调出水），第 5～7 步讲第 2 句（管水泵：按温差调频）。
// 和 01 第 4 条不一样：03 没有原有集控箱、4# 柜门旋钮，01 的第 2 步「旋钮打到飞奕」不要；FQ24 在现场按温差调水泵（原文没有 FQ31，不上云，和第 4 条一样）。
// 8 步，点着翻（FLY = 0.7 秒：镜头飞 0.6 秒、第 0.7 秒起动作；G = FLY + 2.0 = 2.7 秒：全局停 2 秒后飞到局部）：
//   1 现状  全局 → 局部 c5p   ACT = G + FLY + 0.6 = 4.0：全局两头位置牌（屋面机组「照样出 7 ℃」、客房「其实已经 24.5 ℃」）；局部：机组现状牌、泵牌气泡（都不是我们的产品，不发光）
//   2 管主机：客房温度上云  整步全局   ACT = FLY + 1.6 = 2.3：蓝点两间客房的温度计 → 云（自带 4G），云旁牌
//   3 云下发给 W01P  全局 → 局部 c5ci / c5cbi（开门）   ACT = G + FLY + 1.6 = 5.0：橙点 云 → 天线；485 大绿点沿线 W01P → 主控板；出水设定 7 → 9 ℃ 一格一格变
//   4 机组少出力  局部 c5eff   ACT = FLY + 1.5 = 2.2：效果牌贴整组模块，120 → 108 kW
//   5 管水泵：温差送到 FQ24  局部 c5wireO / c5wireN   ACT = FLY + 1.6 = 2.3：两根信号线亮、光点贴线跑到 FQ24（接线，不画弧线），到了 FQ24 发光、指令牌「降到 40 Hz」
//   6 变频器调整  局部 c5vfdFx（正对两台变频器）   ACT = FLY + 2.3 = 3.0：485 光点 FQ24 → 变频器 → 屏幕闪两下 40.00 → 输出 50.00 连续降到 40.00
//   7 冷冻泵转慢  全局 → 局部 c5pumps   ACT = G + FLY + 1.5 = 4.9：全局两头位置牌（水泵柜「FQ24 让变频器降到 40 Hz」→ 水泵「跟着转慢」，不画光点）；局部 50 → 40 Hz、11 → 9.9 kW，温差 2.5 → 4.5 ℃
//   8 结果  回全显示
// 数字照 c5.js 原来的（客房 24.5 ℃、出水 7 → 9 ℃、机组 120 → 108 kW、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、1# 泵 11 → 9.9 kW），都是示意。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[5];
const FLY = PACE.fly;
const WIDE = "@wide";
const G = FLY + 2.0;
const DOT_SPEED = 1.15;
const ACT = [G + FLY + 0.6, FLY + 1.6, G + FLY + 1.6, FLY + 1.5, FLY + 1.6, FLY + 2.3, G + FLY + 1.5, FLY];
const SAY = {
  old: ["客房其实已经 24.5 ℃ 够凉，机组还按最热天出 7 ℃；冷冻泵一直 50 Hz，温差只有 2.5 ℃",
    "管主机：两间客房的温度计自带 4G，把实测温度送上云，都够凉，出水可以调到 9 ℃",
    "云平台把新设定发给 W01P，W01P 经 485 把主控板的出水设定从 7 ℃ 调到 9 ℃",
    "主控板把整组模块的出水调到 9 ℃，机组少出力：功率 120 → 108 kW",
    "管水泵：温度读数沿信号线送到水泵柜里的 FQ24，温差偏小，FQ24 决定降到 40 Hz",
    "FQ24 经 485 把两台变频器的设定改成 40 Hz，变频器按减速时间把输出慢慢降下来",
    "冷冻水泵跟着转慢：温差回到 4.5 ℃，1# 泵 11 → 9.9 kW",
    `${F.short}节能约 ${F.N}%：主机按客房实测温度调出水，水泵按温差调频`],
};
SAY.new = SAY.old.map((s, i) => (i === 2 ? "云平台发给电控箱下飞奕箱里的 W01P，W01P 经 485 把主控板的出水设定调到 9 ℃"
  : i === 4 ? "管水泵：温度读数沿信号线送到新加飞奕箱里的 FQ24，温差偏小，决定降到 40 Hz" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a)));
const steps = (way, pre = "c5b") => [
  { t: SEC[0], act: ACT[0], say: SAY[way][0], cams: [[0, WIDE], [G, "c5p"]] },
  { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: WIDE }, // 客房 → 楼外的云：跨地方，整步全局
  way === "new"
    ? { t: SEC[2], act: ACT[2], say: SAY.new[2], cams: [[0, WIDE], [G, "c5cbi"]], doors: ["ebox", pre] }
    : { t: SEC[2], act: ACT[2], say: SAY.old[2], cams: [[0, WIDE], [G, "c5ci"]], doors: ["ebox"] },
  { t: SEC[3], act: ACT[3], say: SAY[way][3], cam: "c5eff", doors: [] },
  { t: SEC[4], act: ACT[4], say: SAY[way][4], cam: way === "new" ? "c5wireN" : "c5wireO", doors: way === "new" ? ["nbox"] : ["pcab"] }, // 同在屋面：传感器到柜 / 箱一屏
  { t: SEC[5], act: ACT[5], say: SAY[way][5], cam: "c5vfdFx", doors: way === "new" ? ["nbox", "pcab"] : ["pcab"] },
  { t: SEC[6], act: ACT[6], say: SAY[way][6], cams: [[0, WIDE], [G, "c5pumps"]] },
  { t: SEC[7], act: ACT[7], say: SAY[way][7] },
];
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
export const S5 = { now: 0, up: 1, down: 2, eff: 3, sig: 4, vfd: 5, slow: 6, end: 7 };
export const TL = {
  dotSpeed: DOT_SPEED, g: G, fly: FLY,
  up: [AT(S5.up) + FLY, AT(S5.up) + FLY + 0.9], say: AT(S5.up) + FLY + 0.6, // 客房 → 云（蓝）、云旁牌
  dn: [AT(S5.down) + FLY, AT(S5.down) + G - 0.7], // 云 → 天线（橙，全局段）
  hand: [AT(S5.down) + G + FLY, AT(S5.down) + G + FLY + 0.6], set: [AT(S5.down) + G + FLY + 0.6, AT(S5.down) + G + FLY + 1.6], // 485 光点 W01P → 主控板 → 出水一格一格变
  roll: [AT(S5.eff) + FLY, AT(S5.eff) + FLY + 1.5], // 机组功率滚动
  sig: [AT(S5.sig) + FLY, AT(S5.sig) + FLY + 1.2], calc: AT(S5.sig) + FLY + 1.2, // 读数沿信号线 → FQ24、FQ24 指令牌
  vstep: [AT(S5.vfd), AT(S5.slow)],
  vfd: [AT(S5.vfd) + FLY, AT(S5.vfd) + FLY + 0.6], vset: [AT(S5.vfd) + FLY + 0.6, AT(S5.vfd) + FLY + 1.0], hz: [AT(S5.vfd) + FLY + 1.0, AT(S5.vfd) + FLY + 2.3],
  pump: [AT(S5.slow) + G + FLY, AT(S5.slow) + G + FLY + 1.5], dt: [AT(S5.slow) + G + FLY + 0.3, AT(S5.slow) + G + FLY + 1.5],
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)),
  dur: BASE.dur,
};
const WIN = { up: S5.up, dn: S5.down, hand: S5.down, set: S5.down, roll: S5.eff, sig: S5.sig, vstep: S5.vfd, vfd: S5.vfd, vset: S5.vfd, hz: S5.vfd, pump: S5.slow, dt: S5.slow };
export const FX5_CHECK = { steps, ACT, SAY, win: Object.fromEntries(Object.entries(WIN).map(([k, i]) => [k, [i, TL[k]]])), chain: [["hand", "set"], ["vfd", "vset"], ["vset", "hz"]] };
export const fx5 = (extra) => ({ ...BASE, ...extra });
export const fx5Way = (way, text, pre) => ({ steps: steps(way, pre), text });

const playing = (LIB, M) => LIB.open && LIB.stage === 5 && LIB.fx && LIB.plan?.mode === M && LIB.fxT < TL.dur;
export const inSpan = (LIB, M, [a, b]) => playing(LIB, M) && LIB.fxT >= a && LIB.fxT < b;
export function camAt(LIB, M) {
  if (!playing(LIB, M)) return null;
  if (LIB.fxCam) return LIB.fxCam;
  const P = LIB.plan, s = stepAt(P.fx, LIB.fxT), st = s && P.fx.steps[s.i];
  if (!st) return null;
  const c = st.cam ?? st.cams?.findLast?.(([at]) => s.t >= at)?.[1];
  return c && c !== WIDE ? c : P.stages?.[5]?.cam ?? null;
}

// ---------- 开发自查（console.warn，绝不 throw） ----------
const warn5 = (code, msg, fix) => console.warn(`第 5 条 ③［${code}］：${msg}。改 plans/c5-fx.js 的 ${fix}，刷新 5203 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try {
  const o = steps("old"), n = steps("new");
  if (o.length !== n.length || ACT.length !== o.length || SAY.old.length !== o.length || SAY.new.length !== o.length) warn5("FX5-STEPS", "两种装法 / ACT / 讲解条数不一样", "steps() / ACT / SAY");
  o.forEach((s, i) => {
    if (![s.t, s.act].every(Number.isFinite) || s.t !== n[i]?.t || s.act !== n[i]?.act) warn5("FX5-STEPS", `第 ${i + 1} 步 t / act 不是数，或两种装法不一样`, "steps()");
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn5("FX5-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    for (const x of [s.say, n[i]?.say]) if (len(x) > 50) warn5("FX5-SAY", `第 ${i + 1} 步讲解 ${len(x)} 字，应该 ≤ 50 字`, "SAY");
  });
  if (Object.keys(S5).length !== o.length) warn5("FX5-STEPS", "步名表和步数不一样", "S5");
} catch (err) { console.warn("第 5 条 ③ 自查本身出错，跳过", err); }
try {
  const { at } = TL, { win, chain } = FX5_CHECK;
  for (const [k, [i, [a, b]]] of Object.entries(win)) if (!(a < b && a >= at[i] - 1e-9 && b <= at[i + 1] + 1e-9)) warn5("FX5-TL", `时间窗 ${k} [${a.toFixed(2)}, ${b.toFixed(2)}] 不在第 ${i + 1} 步里`, "TL");
  for (const [p, q] of chain) if (Math.abs(TL[p][1] - TL[q][0]) > 1e-9) warn5("FX5-TL", `${p} 结束 ≠ ${q} 开始，应该首尾相接`, "TL");
} catch (err) { console.warn("第 5 条 ③ 自查本身出错，跳过", err); }
