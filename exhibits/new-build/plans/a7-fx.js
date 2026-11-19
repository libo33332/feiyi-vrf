// 方案库第 7 条「定频增加变频器」③ 节能效益的分步演示（2026-11-18 晚：用户「参考着这里的标准进行优化其他的小场景」——照小投资第 3 条 a3-fx.js 改；
//   原来是 10 秒自己走完的巡看三站，改成进 ③ 全显示、点「▶ 演示原理」一步一步点着翻）。
// 通用部分（每步换讲解、飞镜头、开关柜门、跳过 / 再放）在 plan-library.js + fx-steps.js；演示时左上角对比条、下面的节能横条都不出。
// 这个文件只放纯数据（只 import fx-steps.js / plan-fx-table.js，Node 里能直接 import 核对）：步骤表、时间线 TL（按步名取）、步名表 S7、这一刻镜头在哪（a7.js 的 camNow 用）、开发自查。
// 节能原理（plan-fx-table.js 第 7 条，11-13 新表第 16 行原话）：「根据供回水温度，自动调节水泵频率，满足末端需求的同时，降低输配耗电」。
// 数据走向（a7.js 原来的画法）：温度传感器（机房冷冻水总管）→ 485 线 → FQ24（方式一 5# 柜、方式二新变频柜）→ 485 → 两台新加的变频器 → 冷冻泵。
//   原文这一条没有 FQ31，上云怎么走没写（待核）：不画 4G、不画云平台，FQ24 在本地按温差调频（照 a7.js 原来的口径）。
// 6 步，点着翻（照第 3 条：一步只讲一跳，变频器调整单独一步；FLY = 0.7 秒：镜头飞 0.6 秒、第 0.7 秒起动作；G = FLY + 2.0 = 2.7 秒：全局停 2 秒后飞到局部）：
//   1 机房的问题  全局 → 局部 p7pumps   ACT = G + FLY + 0.6 = 4.0 秒：全局两头位置牌（冷冻泵 50 Hz 定频、总管温差 2.5 ℃），供水色光点 泵 → 总管；局部泵牌气泡顶在两台泵上
//   2 温度传感器量供回水  局部 p7hdr   ACT = FLY + 1.1 = 1.8 秒：温差牌放大，气泡顶在两支传感器上，传感器发浅蓝光
//   3 温差 → FQ24  全局 → 局部 p7fxq（方式一 5# 柜下排导轨）/ p7fxqn（方式二新变频柜）   ACT = G + FLY + 0.9 = 4.3 秒
//     全局：绿点沿温度传感器的 485 线跑到装 FQ24 的柜子（FLY ～ G − 0.7，接线，不画弧线）；局部：FQ24 发浅蓝光，「FQ24：温差偏小 → 降到 40 Hz」气泡顶在 FQ24 上
//   4 变频器调整  局部 p7vfdFx / p7vfdFxn（两台新变频器正面）   ACT = FLY + 2.3 = 3.0 秒
//     FLY ～ FLY + 0.6：485 光点 FQ24 → 两台变频器；+ 0.6 ～ + 1.0：屏幕闪两下「40.00」（收到新设定）；+ 1.0 ～ + 2.3：输出 50.00 连续降到 40.00；牌子「设定 40 Hz · 输出 xx Hz ↓」
//   5 冷冻泵转慢  全局 → 局部 p7pumps   ACT = G + FLY + 1.5 = 4.9 秒：全局两头位置牌（配电室 → 机房，走的是电，不画光点）；局部泵 50 → 40 Hz、合计 30 → 27 kW、温差 2.5 → 4.5 ℃
//   6 结果  回全显示   ACT = FLY = 0.7 秒
// 数字全用 a7.js 原来的（50 → 40 Hz、温差 2.5 → 4.5 ℃、合计 30 → 27 kW），都是教学示意，不是实测。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[7];
const FLY = PACE.fly;
const WIDE = "@wide"; // 全局镜头（plan-library.js 的 fxCam 换成 P.wide = p7wide）
const G = FLY + 2.0;
const DOT_SPEED = 1.15;
const ACT = [G + FLY + 0.6, FLY + 1.1, G + FLY + 0.9, FLY + 2.3, G + FLY + 1.5, FLY];
const SAY = {
  old: ["冷冻泵原来是定频的，工频 50 Hz 一直满转；供回水温差只有 2.5 ℃，水送多了",
    "温度传感器量供回水：供 7 ℃、回 9.5 ℃，温差只有 2.5 ℃，说明水送多了",
    "温差读数沿 485 线送到 5# 柜里的 FQ24：FQ24 算出来水送多了，可以降到 40 Hz",
    "FQ24 经 485 把两台新变频器的设定改成 40 Hz，变频器按减速时间把输出慢慢降下来",
    "变频器降到 40 Hz，冷冻泵跟着转慢：温差回到 4.5 ℃，两台泵合计 30 → 27 kW",
    `${F.short}节能约 ${F.N}%：定频泵加了变频器，按供回水温差自动调频，不多送水`],
};
SAY.new = SAY.old.map((s, i) => (i === 2 ? "温差读数沿 485 线送到新变频柜里的 FQ24：FQ24 算出来水送多了，可以降到 40 Hz" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a))); // 两种装法每步一样长
const steps = (way) => {
  const n = way === "new";
  return [
    { t: SEC[0], act: ACT[0], say: SAY[way][0], cams: [[0, WIDE], [G, "p7pumps"]] },
    { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: "p7hdr" },
    { t: SEC[2], act: ACT[2], say: SAY[way][2], cams: [[0, WIDE], [G, n ? "p7fxqn" : "p7fxq"]], doors: n ? ["vfdc"] : ["cab5"] }, // 机房总管 → 配电室：换地方，先全局
    { t: SEC[3], act: ACT[3], say: SAY[way][3], cam: n ? "p7vfdFxn" : "p7vfdFx", doors: n ? ["vfdc"] : ["cab5"] }, // 同一个柜子：拉近到两台变频器正面
    { t: SEC[4], act: ACT[4], say: SAY[way][4], cams: [[0, WIDE], [G, "p7pumps"]] }, // 配电室 → 机房：换地方，先全局
    { t: SEC[5], act: ACT[5], say: SAY[way][5] },
  ];
};
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
// 步名（a7.js 按名字取，不按步号）
export const S7 = { pump: 0, hdr: 1, sen: 2, vfd: 3, slow: 4, end: 5 };
export const TL = {
  dotSpeed: DOT_SPEED, g: G, fly: FLY,
  flow: [AT(S7.pump) + FLY, AT(S7.pump) + G - 0.7], // 第 1 步全局：冷冻泵 → 总管（供水色）
  hot: [AT(S7.hdr) + FLY, AT(S7.sen)], // 第 2 步：温差牌放大
  sen: [AT(S7.sen) + FLY, AT(S7.sen) + G - 0.7], // 第 3 步全局：总管传感器 → FQ24（绿，485 线）
  say: AT(S7.sen) + G + FLY, // 第 3 步局部：FQ24 判断牌出来
  vstep: [AT(S7.vfd), AT(S7.slow)], // 第 4 步整步：看两台变频器
  vfd: [AT(S7.vfd) + FLY, AT(S7.vfd) + FLY + 0.6], set: [AT(S7.vfd) + FLY + 0.6, AT(S7.vfd) + FLY + 1.0], hz: [AT(S7.vfd) + FLY + 1.0, AT(S7.vfd) + FLY + 2.3], // 485 光点 → 屏幕闪新设定 → 输出连续降
  pump: [AT(S7.slow) + G + FLY, AT(S7.slow) + G + FLY + 1.5], dt: [AT(S7.slow) + G + FLY + 0.3, AT(S7.slow) + G + FLY + 1.5], // 泵转慢、温差回升
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)),
  dur: BASE.dur,
};
const WIN = { flow: S7.pump, hot: S7.hdr, sen: S7.sen, vstep: S7.vfd, vfd: S7.vfd, set: S7.vfd, hz: S7.vfd, pump: S7.slow, dt: S7.slow };
export const FX7_CHECK = { steps, ACT, SAY, win: Object.fromEntries(Object.entries(WIN).map(([k, i]) => [k, [i, TL[k]]])), chain: [["vfd", "set"], ["set", "hz"]] };
export const FX7_STEPS = SEC;

export const fx7 = (extra) => ({ ...BASE, ...extra });
export const fx7Way = (way, text) => ({ steps: steps(way), text });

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
const warn7 = (code, msg, fix) => console.warn(`第 7 条 ③［${code}］：${msg}。改 plans/a7-fx.js 的 ${fix}，刷新 5202 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try {
  const o = steps("old"), n = steps("new");
  if (o.length !== n.length || ACT.length !== o.length || SAY.old.length !== o.length || SAY.new.length !== o.length)
    warn7("FX7-STEPS", `方式一 ${o.length} 步 / 方式二 ${n.length} 步 / ACT ${ACT.length} 项 / 讲解 ${SAY.old.length}、${SAY.new.length} 句，应该一样`, "steps() / ACT / SAY");
  o.forEach((s, i) => {
    if (![s.t, s.act].every(Number.isFinite) || s.t !== n[i]?.t || s.act !== n[i]?.act) warn7("FX7-STEPS", `第 ${i + 1} 步 t / act 不是数，或两种装法不一样`, "steps()");
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn7("FX7-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    for (const x of [s.say, n[i]?.say]) if (len(x) > 50) warn7("FX7-SAY", `第 ${i + 1} 步讲解 ${len(x)} 字，应该 ≤ 50 字`, "SAY");
  });
  if (Object.keys(S7).length !== o.length) warn7("FX7-STEPS", `步名表 ${Object.keys(S7).length} 个，步骤 ${o.length} 步，应该一样`, "S7");
} catch (err) { console.warn("第 7 条 ③ 自查本身出错，跳过", err); }
try {
  const { at } = TL, { win, chain } = FX7_CHECK;
  if (at.length !== BASE.steps.length + 1) warn7("FX7-TL", `TL.at ${at.length} 项，应该 ${BASE.steps.length + 1} 项`, "TL.at");
  for (const [k, [i, [a, b]]] of Object.entries(win)) if (!(a < b && a >= at[i] - 1e-9 && b <= at[i + 1] + 1e-9)) warn7("FX7-TL", `时间窗 ${k} [${a.toFixed(2)}, ${b.toFixed(2)}] 不在第 ${i + 1} 步 [${at[i].toFixed(2)}, ${at[i + 1].toFixed(2)}] 里`, "TL");
  for (const [p, q] of chain) if (Math.abs(TL[p][1] - TL[q][0]) > 1e-9) warn7("FX7-TL", `${p} 结束 ${TL[p][1].toFixed(2)} ≠ ${q} 开始 ${TL[q][0].toFixed(2)}，应该首尾相接`, "TL");
} catch (err) { console.warn("第 7 条 ③ 自查本身出错，跳过", err); }
