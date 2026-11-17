// 方案库第 3 条「单控水泵已有变频器」③ 节能效益的分步演示（2026-11-16 15:4x 用户：「你可以继续改造 单控水泵已有变频器场景了」，照第 1、2 条：
//   一进 ③ 全显示，点「▶ 演示原理」才放 5 步分步讲解；节奏照 fx-steps.js 的 PACE——每步先飞镜头（0.9 秒）、第 1 秒起才动作，动作放慢，做完停 3 秒，讲解按每秒 4.5 字读得完）。
// 通用部分（每步换讲解、飞镜头、开关柜门、左上角对比条、结果小牌亮一下、跳过 / 再放）在 plan-library.js + fx-steps.js。
// 第 3 条原来就有一整套 ③ 动画（巡看四站，三维件都在 a3.js 里），这里只管：步骤表、每一步的时间线 TL、现在镜头在哪一步（a3.js 的 camNow 用）。
//   a3.js 的 ③ 那几处（牌子什么时候出、光点 / 上云 / 下发什么时候跑、读数怎么滚）改成读这里的 TL 和 inCloud / inLink。
// 节能原理（表里原话）：「根据供回水温度，自动调节水泵频率，满足末端需求的同时，降低输配耗电」。
// 5 步：
//   1 先讲问题：镜头看两台冷冻泵和总管（p3pumps），左上角对比条「泵送的水量」比「末端要的水量」多一截红色（多送的水 = 白耗的电）
//   2 温度传感器量供回水：镜头到供、回水总管的两支温度传感器（p3hdr），温差牌放大；读数（绿点）沿 485 线跑回装 FQ31 的柜 / 箱
//   3 FQ31 → 4G → 云平台 → FQ24 → 变频器：先看装 FQ31 的柜 / 箱和云（方式一 p3oFx：4# 柜；方式二 p3fx：飞奕箱），蓝点上云、云旁出「温差偏小，水量过大 → 降到 40 Hz」、
//     橙点下发；再跟进 4# 柜里的变频器（p3oLink / p3link），485 光点 FQ24 → 1#、2# 变频器，变频器屏幕 50.00 一格（1 Hz）一格降到 40.00
//   4 水泵少出力：镜头回水泵（p3pumps），两台泵 50 → 40 Hz、合计 30 → 21 kW 滚动，温差 2.5 → 4.5 ℃，对比条红色那截缩掉
//   5 落到结果：回到全显示（stages[5].cam = p3pumps），「水泵节能 30%」小牌亮一下
// 数字全用 a3.js 原来的（50 → 40 Hz、温差 2.5 → 4.5 ℃、合计 30 → 21 kW、供水 7 ℃ 回水 9.5 ℃），都是教学示意，不是实测。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[3];
const FLY = PACE.fly;
const BARS = { supply: "泵送的水量", need: "末端要的水量", over: "多送的水 = 白耗的电", fit: "水量刚好够用", note: "示意" };
// 第 2 步：温差牌放大后读数（绿点）沿 485 线跑 3 秒
const DOTS = [FLY + 1.0, FLY + 4.0];
// 第 3 步（这一步里的秒）：蓝点上云 → 云旁出牌 → 橙点下发 → 镜头跟进 4# 柜 → 485 光点 → 变频器一格一格降
const UP = [FLY, FLY + 2.6], SAY_AT = FLY + 2.2, DN = [FLY + 3.2, FLY + 5.4], CAB = FLY + 6.0;
const V485 = [CAB + FLY, CAB + FLY + 2.6], HZ = [CAB + FLY + 1.6, CAB + FLY + 3.8];
// 第 4 步：泵转慢、功率滚动 2.6 秒，温差回升晚 0.6 秒起、2.6 秒（对比条和温差一起缩完）
const PUMP = [FLY, FLY + 2.6], DT = [FLY + 0.6, FLY + 3.2];
// 每步动作在这一步第几秒做完（之后停 PACE.hold 秒；讲解没读完停到读完）
const ACT = [FLY + 0.6, DOTS[1], HZ[1], DT[1], FLY + 2.2];
const SAY = {
  old: ["冷冻泵配了变频器，却一直 50 Hz 满转；供回水温差只有 2.5 ℃，水送多了",
    "温度传感器量供回水：供 7 ℃、回 9.5 ℃，温差只有 2.5 ℃，说明水送多了",
    "FQ31 经 4G 把温差送上云，云平台下发给 FQ24，经 485 把两台变频器从 50 Hz 调到 40 Hz",
    "变频器降到 40 Hz，水泵少出力：温差拉回 4.5 ℃，两台泵合计 30 → 21 kW",
    `${F.short}节能约 ${F.N}%：按供回水温差自动调频，不多送水`],
};
SAY.new = SAY.old.map((s, i) => (i === 2 ? "飞奕箱里的 FQ31 把温差送上云，云平台下发给 FQ24，经 485 把变频器从 50 Hz 调到 40 Hz" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a))); // 两种装法每步一样长
const steps = (way) => [
  { t: SEC[0], act: ACT[0], say: SAY[way][0], cam: "p3pumps", bars: "over" },
  { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: "p3hdr", bars: "over" },
  { t: SEC[2], act: ACT[2], say: SAY[way][2], cams: way === "new" ? [[0, "p3fx"], [CAB, "p3link"]] : [[0, "p3oFx"], [CAB, "p3oLink"]], bars: "over" },
  { t: SEC[3], act: ACT[3], say: SAY[way][3], cam: "p3pumps", bars: "shrink", barsAt: DT },
  { t: SEC[4], act: ACT[4], say: SAY[way][4], flash: true },
];
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
// 整段时间线（LIB.fxT 秒），a3.js 的 tick 和牌子读这里
export const TL = {
  hot: [AT(1) + FLY, AT(2)], // 第 2 步：温差牌放大
  dots: [AT(1) + DOTS[0], AT(1) + DOTS[1]], // 温度读数跑回 FQ31
  cloud: [AT(2), AT(2) + CAB], // 第 3 步前半：看柜 / 箱和云
  link: [AT(2) + CAB, AT(3)], // 第 3 步后半：看 4# 柜里的变频器
  up: [AT(2) + UP[0], AT(2) + UP[1]], say: AT(2) + SAY_AT, dn: [AT(2) + DN[0], AT(2) + DN[1]],
  vfd: [AT(2) + V485[0], AT(2) + V485[1]], hz: [AT(2) + HZ[0], AT(2) + HZ[1]],
  pump: [AT(3) + PUMP[0], AT(3) + PUMP[1]], dt: [AT(3) + DT[0], AT(3) + DT[1]],
  dur: BASE.dur,
};
export const FX3_STEPS = SEC; // 回报用：每步几秒

// plan.fx（方式一的步骤表 + 对比条）；两种装法的 ways[i].fx 只换步骤表和那段说明（plan-library.js 的 useWay 合并）
export const fx3 = (text) => ({ ...BASE, bars: BARS, text });
export const fx3Way = (way, text) => ({ steps: steps(way), text });

// 现在放到哪：没在放（全显示、不在 ③、不是本条）给 null
const playing = (LIB, M) => LIB.open && LIB.stage === 5 && LIB.fx && LIB.plan?.mode === M && LIB.fxT < TL.dur;
export const inSpan = (LIB, M, [a, b]) => playing(LIB, M) && LIB.fxT >= a && LIB.fxT < b;
// 这一刻镜头在哪个镜头名（a3.js 的 camNow：牌子按镜头收放）。没在放就是这一块的镜头
export function camAt(LIB, M) {
  if (!playing(LIB, M)) return null;
  const P = LIB.plan, s = stepAt(P.fx, LIB.fxT), st = s && P.fx.steps[s.i];
  if (!st) return null;
  if (st.cams) {
    let k = st.cams[0][1];
    for (const [at, c] of st.cams) if (s.t >= at) k = c;
    return k;
  }
  return st.cam ?? P.stages?.[5]?.cam ?? null;
}
