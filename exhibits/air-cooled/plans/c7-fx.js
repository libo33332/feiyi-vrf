// 方案库第 7 条「定频泵增加变频器」③ 节能效益的分步演示（2026-11-18 晚 bbx-03b：照 01 小投资第 3 条 a3-fx.js——一步只讲一跳，
//   「变频器调整」单独一步（这一条的变频器是新加的），有线信号画成线亮 + 光点贴线跑）。
// 通用部分在 plan-library.js + fx-steps.js；这个文件只放纯数据：步骤表、时间线 TL（按步名 S7 取）、这一刻镜头在哪、开发自查。三维动作、牌子在 c7.js。
// 节能原理（plan-fx-table.js 第 7 条，表里原话）：「根据供回水温度，自动调节水泵频率，满足末端需求的同时，降低输配耗电」。
// 数据走向（照 c7.js 开头：原文没写上云，FQ24 在本地按温差调频，不画云）：
//   两支温度传感器（屋面供 / 回水总管）→ 485 线（沿屋面）→ FQ24（方式一原有水泵柜下排导轨、方式二新变频柜）→ 485 → 新加的变频器 → 1# 冷冻泵。
// 6 步，点着翻（FLY = 0.7 秒；G = FLY + 2.0）：
//   1 现状问题  全局 → 局部 c7pumps   ACT = G + FLY + 0.6 = 4.0 秒：全局冷冻泵、水泵柜两块位置牌；局部泵牌做气泡顶在 1# 泵上、温差牌
//   2 温度传感器量到  局部 c7hdr   ACT = FLY + 1.1 = 1.8 秒：温差牌放大（只差 2.5 ℃），两支传感器发浅蓝光
//   3 温差经 485 线到 FQ24  局部 c7oWires / c7wires   ACT = FLY + 1.4 = 2.1 秒：两根线亮起来、光点贴着线跑到柜子；FQ24 那块牌「温差偏小 → 降到 40 Hz」
//   4 变频器调整  局部 c7vfdO / c7vfdN（柜门开着，只框这台变频器、正对屏幕）   ACT = FLY + 2.3 = 3.0 秒：
//     FLY ～ + 0.6：485 光点 FQ24 → 变频器；+ 0.6 ～ + 1.0：屏幕闪两下「40.00」；+ 1.0 ～ + 2.3：输出 50.00 连续降到 40.00
//   5 冷冻泵少出力  局部 c7pumps   ACT = FLY + 1.5 = 2.2 秒：1# 泵 50 → 40 Hz、7.5 → 6.75 kW，温差 2.5 → 4.5 ℃ 晚 0.3 秒起
//   6 结果  回全显示   ACT = FLY
// 第 2 ～ 5 步都在屋面，不再先全局。数字（50 → 40 Hz、温差 2.5 → 4.5 ℃、7.5 → 6.75 kW）都用 c7.js 原来的，教学示意，不是实测。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[7];
const FLY = PACE.fly;
const WIDE = "@wide";
const G = FLY + 2.0;
const ACT = [G + FLY + 0.6, FLY + 1.1, FLY + 1.4, FLY + 2.3, FLY + 1.5, FLY];
const SAY_OLD = [
  "1# 冷冻泵原来是定频的：工频 50 Hz 直接启动、一直满转，供回水温差只有 2.5 ℃，水送多了",
  "两支温度传感器量供回水：供 7 ℃、回 9.5 ℃，只差 2.5 ℃，说明水量过大",
  "温差经 485 线（接线）送到水泵柜里的 FQ24：温差偏小，FQ24 决定降到 40 Hz",
  "FQ24 经 485 把新加的变频器设定改成 40 Hz，变频器按减速时间把输出慢慢降下来",
  "1# 冷冻泵跟着转慢：温差回到 4.5 ℃，功率 7.5 → 6.75 kW",
  `${F.short}节能约 ${F.N}%：定频泵加了变频器，按供回水温差自动调频`,
];
const SAY_NEW = SAY_OLD.map((s, i) => (i === 2 ? "温差经 485 线（接线）送到新变频柜里的 FQ24：温差偏小，FQ24 决定降到 40 Hz" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY_OLD[i], a), stepLen(SAY_NEW[i], a)));
const steps = (way) => {
  const say = way === "new" ? SAY_NEW : SAY_OLD, n = way === "new";
  return [
    { t: SEC[0], act: ACT[0], say: say[0], cams: [[0, WIDE], [G, "c7pumps"]], doors: [] },
    { t: SEC[1], act: ACT[1], say: say[1], cam: "c7hdr", doors: [] },
    { t: SEC[2], act: ACT[2], say: say[2], cam: n ? "c7wires" : "c7oWires", doors: n ? ["vfdc"] : ["scab"] },
    { t: SEC[3], act: ACT[3], say: say[3], cam: n ? "c7vfdN" : "c7vfdO", doors: n ? ["vfdc"] : ["scab"] }, // 只框这台变频器（11-18 复核：要讲的产品居中）
    { t: SEC[4], act: ACT[4], say: say[4], cam: "c7pumps", doors: [] },
    { t: SEC[5], act: ACT[5], say: say[5] },
  ];
};
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
export const S7 = { prob: 0, hdr: 1, sen: 2, vfd: 3, slow: 4, end: 5 };
export const TL = {
  g: G, fly: FLY,
  hot: [AT(S7.hdr) + FLY, AT(S7.sen)], // 第 2 步：温差牌放大
  sen: [AT(S7.sen) + FLY, AT(S7.sen) + FLY + 1.2], fq: AT(S7.sen) + FLY + 1.0, // 传感器 → FQ24（线亮 + 光点）、FQ24 牌
  vfd: [AT(S7.vfd) + FLY, AT(S7.vfd) + FLY + 0.6], vset: [AT(S7.vfd) + FLY + 0.6, AT(S7.vfd) + FLY + 1.0], hz: [AT(S7.vfd) + FLY + 1.0, AT(S7.vfd) + FLY + 2.3],
  pump: [AT(S7.slow) + FLY, AT(S7.slow) + FLY + 1.5], dt: [AT(S7.slow) + FLY + 0.3, AT(S7.slow) + FLY + 1.5],
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)),
  dur: BASE.dur,
};
const WIN = { hot: S7.hdr, sen: S7.sen, vfd: S7.vfd, vset: S7.vfd, hz: S7.vfd, pump: S7.slow, dt: S7.slow };
export const FX7_CHECK = { steps, ACT, SAY: { old: SAY_OLD, new: SAY_NEW }, win: Object.fromEntries(Object.entries(WIN).map(([k, i]) => [k, [i, TL[k]]])), chain: [["vfd", "vset"], ["vset", "hz"]] };
export const FX7_STEPS = SEC;

export const fx7 = (text) => ({ ...BASE, text });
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
const warn7 = (code, msg, fix) => console.warn(`第 7 条 ③［${code}］：${msg}。改 plans/c7-fx.js 的 ${fix}，刷新 5213 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try {
  const o = steps("old"), n = steps("new");
  if (o.length !== n.length || ACT.length !== o.length || SAY_OLD.length !== o.length || SAY_NEW.length !== o.length)
    warn7("FX7-STEPS", `方式一 ${o.length} 步 / 方式二 ${n.length} 步 / ACT ${ACT.length} 项 / 讲解 ${SAY_OLD.length}、${SAY_NEW.length} 句，应该一样`, "steps() / ACT / SAY");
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
