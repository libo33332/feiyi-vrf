// 方案库第 9 条「更换老旧的 YE3 以下能效水泵」③ 节能效益的分步演示（2026-11-18 晚：用户「参考着这里的标准进行优化其他的小场景」——照小投资第 3 条 a3-fx.js 改；
//   原来是 3.4 秒自己放完的一段柱状图，改成进 ③ 全显示、点「▶ 演示原理」一步一步点着翻）。
// 这一条不装飞奕产品（高效水泵是第三方的），没有数据、指令：一步讲一件事——问题 → 换一台看清楚 → 4 台一起 → 结果。
// 节能原理（plan-fx-table.js 第 9 条）：11-13 新表第 41 行没写原理，照 a9.js 原来 ③ 的讲解「电机效率高了，同样的水量，每台常用泵运行功率降约 20%」。
// 4 步（FLY = 0.7 秒：镜头飞 0.6 秒、第 0.7 秒起动作；G = FLY + 2.0 = 2.7 秒：全局停 2 秒后飞到局部）：
//   1 常用泵电机能效低  全局 → 局部 b9fx（4 台常用泵 + 柱子）   ACT = G + FLY + 0.8 = 4.2 秒：全局挂「B1 机房 · 4 台常用泵」位置牌；局部旧泵（原来的颜色）、YE3 以下铭牌、灰柱子 19 kW
//   2 换一台看清楚  局部 b9fxp0（冷冻泵 1#）   ACT = FLY + 1.5 = 2.2 秒：旧泵换成高效泵（浅色），铭牌 YE3 → YE4，柱子 4 → 3.2 kW
//   3 4 台一起少耗电  局部 b9fx   ACT = FLY + 1.5 = 2.2 秒：另外 3 台一起换，柱子一起降、转绿，合计 19 → 15.2 kW
//   4 结果  回全显示   ACT = FLY = 0.7 秒
// 数字全用 a9.js 原来的（冷冻泵 4 → 3.2 kW、冷却泵 5.5 → 4.4 kW、合计 19 → 15.2 kW，降约 20%），都是示意。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[9];
const FLY = PACE.fly;
const WIDE = "@wide";
const G = FLY + 2.0;
const ACT = [G + FLY + 0.8, FLY + 1.5, FLY + 1.5, FLY];
const SAY = {
  old: ["4 台常用泵电机能效在 YE3 以下，天天转：合计 19 kW（示意），电机自己的损耗大",
    "先看冷冻泵 1#：换成高效水泵（电机 YE4），同样的水量，功率 4 → 3.2 kW",
    "另外 3 台常用泵一起换：合计 19 → 15.2 kW，降约 20%（示意）",
    `${F.short}节能约 ${F.N}%：常用泵换成高效水泵，同样送水少耗电`],
};
SAY.new = SAY.old;
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a)));
const steps = (way) => [
  { t: SEC[0], act: ACT[0], say: SAY[way][0], cams: [[0, WIDE], [G, "b9fx"]] },
  { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: "b9fxp0" },
  { t: SEC[2], act: ACT[2], say: SAY[way][2], cam: "b9fx" },
  { t: SEC[3], act: ACT[3], say: SAY[way][3] },
];
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
export const S9 = { now: 0, one: 1, all: 2, end: 3 };
export const TL = {
  g: G, fly: FLY,
  one: [AT(S9.one) + FLY, AT(S9.one) + FLY + 1.5], // 第 2 步：冷冻泵 1# 换、柱子降
  all: [AT(S9.all) + FLY, AT(S9.all) + FLY + 1.5], // 第 3 步：另外 3 台换、柱子一起降
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)),
  dur: BASE.dur,
};
const WIN = { one: S9.one, all: S9.all };
export const FX9_CHECK = { steps, ACT, SAY, win: Object.fromEntries(Object.entries(WIN).map(([k, i]) => [k, [i, TL[k]]])) };
export const FX9_STEPS = SEC;
export const fx9 = (extra) => ({ ...BASE, ...extra });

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

const warn9 = (code, msg, fix) => console.warn(`第 9 条 ③［${code}］：${msg}。改 plans/a9-fx.js 的 ${fix}，刷新 5202 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try {
  const o = steps("old");
  if (ACT.length !== o.length || SAY.old.length !== o.length) warn9("FX9-STEPS", `步骤 ${o.length} 步 / ACT ${ACT.length} 项 / 讲解 ${SAY.old.length} 句，应该一样`, "steps() / ACT / SAY");
  o.forEach((s, i) => {
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn9("FX9-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    if (len(s.say) > 50) warn9("FX9-SAY", `第 ${i + 1} 步讲解 ${len(s.say)} 字，应该 ≤ 50 字`, "SAY");
  });
  if (Object.keys(S9).length !== o.length) warn9("FX9-STEPS", `步名表 ${Object.keys(S9).length} 个，步骤 ${o.length} 步`, "S9");
  for (const [k, [i, [a, b]]] of Object.entries(FX9_CHECK.win)) if (!(a < b && a >= TL.at[i] - 1e-9 && b <= TL.at[i + 1] + 1e-9)) warn9("FX9-TL", `时间窗 ${k} 不在第 ${i + 1} 步里`, "TL");
} catch (err) { console.warn("第 9 条 ③ 自查本身出错，跳过", err); }
