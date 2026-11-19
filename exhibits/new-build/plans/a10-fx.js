// 方案库第 10 条「15 年以上机组更换新变频水机产品」③ 节能效益的分步演示（2026-11-18 晚：用户「参考着这里的标准进行优化其他的小场景」——照小投资第 3 条 a3-fx.js 改；
//   原来是 3.4 秒自己放完的一段柱状图，改成进 ③ 全显示、点「▶ 演示原理」一步一步点着翻）。
// 这一条不装飞奕产品（高效变频水机是第三方的），没有数据、指令：一步讲一件事——问题 → 换成小一号的变频机 → 主机少耗电 → 结果。
// 节能原理（plan-fx-table.js 第 10 条）：11-13 新表第 42 行没写原理，照 a10.js 原来 ③ 的讲解「变频机组部分负荷效率高，加上不再超配，同样的冷量，主机耗电降约 30%」。
// 4 步（FLY = 0.7 秒：镜头飞 0.6 秒、第 0.7 秒起动作；G = FLY + 2.0 = 2.7 秒：全局停 2 秒后飞到局部）：
//   1 老机组效率低  全局 → 局部 b10fx（1# 主机 + 功率柱）   ACT = G + FLY + 0.8 = 4.2 秒：全局挂「B1 机房 · 1# 主机」位置牌；局部旧机（原来的颜色）、铭牌「2009 年投用 · 定频」、灰柱子 168 kW
//   2 换成小一号的变频机  局部 b10new   ACT = FLY + 1.2 = 1.9 秒：旧机换成浅蓝的高效变频水机（小一号），铭牌「额定 600 kW · 变频」
//   3 主机少耗电  局部 b10fx   ACT = FLY + 1.5 = 2.2 秒：功率柱 168 → 118 kW，转绿
//   4 结果  回全显示   ACT = FLY = 0.7 秒
// 数字全用 a10.js 原来的（额定 700 → 600 kW、主机功率 168 → 118 kW，降约 30%），都是示意。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[10];
const FLY = PACE.fly;
const WIDE = "@wide";
const G = FLY + 2.0;
const ACT = [G + FLY + 0.8, FLY + 1.2, FLY + 1.5, FLY];
const SAY = {
  old: ["1# 主机用了 15 年以上，定频、常年在开，还超配了：功率 168 kW（示意）",
    "换成高效变频水机，按实际负荷选小一号：额定 700 → 600 kW（示意）",
    "变频机部分负荷效率高、又不超配：同样的冷量，主机功率 168 → 118 kW",
    `${F.short}节能约 ${F.N}%：老机组换成小一号的变频水机，部分负荷也高效`],
};
SAY.new = SAY.old;
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a)));
const steps = (way) => [
  { t: SEC[0], act: ACT[0], say: SAY[way][0], cams: [[0, WIDE], [G, "b10fx"]] },
  { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: "b10new" },
  { t: SEC[2], act: ACT[2], say: SAY[way][2], cam: "b10fx" },
  { t: SEC[3], act: ACT[3], say: SAY[way][3] },
];
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
export const S10 = { now: 0, swap: 1, kw: 2, end: 3 };
export const TL = {
  g: G, fly: FLY,
  swap: AT(S10.swap) + FLY + 0.4, // 第 2 步：旧机换成新机的那一刻
  kw: [AT(S10.kw) + FLY, AT(S10.kw) + FLY + 1.5], // 第 3 步：功率柱降
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)),
  dur: BASE.dur,
};
export const FX10_CHECK = { steps, ACT, SAY, win: { kw: [S10.kw, TL.kw] } };
export const FX10_STEPS = SEC;
export const fx10 = (extra) => ({ ...BASE, ...extra });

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

const warn10 = (code, msg, fix) => console.warn(`第 10 条 ③［${code}］：${msg}。改 plans/a10-fx.js 的 ${fix}，刷新 5202 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try {
  const o = steps("old");
  if (ACT.length !== o.length || SAY.old.length !== o.length) warn10("FX10-STEPS", `步骤 ${o.length} 步 / ACT ${ACT.length} 项 / 讲解 ${SAY.old.length} 句，应该一样`, "steps() / ACT / SAY");
  o.forEach((s, i) => {
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn10("FX10-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    if (len(s.say) > 50) warn10("FX10-SAY", `第 ${i + 1} 步讲解 ${len(s.say)} 字，应该 ≤ 50 字`, "SAY");
  });
  if (Object.keys(S10).length !== o.length) warn10("FX10-STEPS", `步名表 ${Object.keys(S10).length} 个，步骤 ${o.length} 步`, "S10");
  const [i, [a, b]] = FX10_CHECK.win.kw;
  if (!(a < b && a >= TL.at[i] - 1e-9 && b <= TL.at[i + 1] + 1e-9)) warn10("FX10-TL", "时间窗 kw 不在第 3 步里", "TL");
  if (!(TL.swap > TL.at[S10.swap] && TL.swap < TL.at[S10.swap + 1])) warn10("FX10-TL", "换机那一刻不在第 2 步里", "TL.swap");
} catch (err) { console.warn("第 10 条 ③ 自查本身出错，跳过", err); }
