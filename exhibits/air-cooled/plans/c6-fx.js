// 方案库第 6 条「主机 + 已有变频器 + 4G 风盘温控器」③ 节能效益的分步演示（2026-11-18 晚 bbx-03b：照 01 小投资第 4 条 a4-fx.js——两套原理、一步只讲一跳，
//   「变频器调整」单独一步，照第 3 条 a3-fx.js 的样子）。
// 通用部分在 plan-library.js + fx-steps.js；这个文件只放纯数据：步骤表、时间线 TL（按步名 S6 取）、这一刻镜头在哪（c6.js 的 camNow 用）、开发自查。
// 表里两句节能原理（plan-fx-table.js 第 6 条）：第 2～5 步讲第 1 句（客房 F18G 看到每间房、末端少开了主机就调出水），第 6～8 步讲第 2 句（水泵按温差调频）。
// 数据走向（照 c6.js 原来的接法，不改）：
//   F18G（1F、2F 客房）自带 4G ↔ 云；云 → 4G → W01P（方式一主控模块电控箱、方式二飞奕箱）→ 485 → 主控模块主控板 → 整组模块出水 7 → 9 ℃；
//   两支温度传感器（屋面供 / 回水总管）→ 485 线 → FQ24（方式一原有水泵柜、方式二飞奕箱）→ 485 → 两台变频器 → 冷冻泵。
//   FQ24 怎么上云原文没写（c6.js 的 gap），第 6～8 步是现场闭环，不画上云。
// 9 步，点着翻（FLY = 0.7 秒；G = FLY + 2.0：全局停 2 秒后飞局部）：
//   1 现状问题  整步全局   ACT = FLY + 0.6 = 1.3 秒：客房、屋面主机、冷冻泵三块位置牌（跨三处，只看全局）
//   2 客房上云  整步全局   ACT = FLY + 1.6 = 2.3 秒：蓝色弧线 两台 F18G → 楼外的云（FLY ～ FLY + 0.9），云旁牌 FLY + 1.0 起
//   3 云下发给 F18G  全局 → 局部 c6fxTh   ACT = G + FLY + 1.2 = 4.6 秒（≤ 5）：全局橙色弧线 云 → 两台 F18G（FLY ～ G − 0.7）；
//     局部 1F 那台 F18G 屏幕设定闪两下 26 → 风速 高 → 自动（G + FLY ～ + 1.2），2F 风盘停
//   4 云下发给 W01P  全局 → 局部 c6fxW / c6fxWN   ACT = G + FLY + 1.6 = 5.0 秒：全局橙色弧线 云 → W01P 的天线（FLY ～ G − 0.7）；
//     局部 485 光点 W01P → 主控板 0.6 秒，到了出水设定 7 → 9 ℃ 一格（0.5 ℃）一格变 1.0 秒
//   5 主机少出力  局部 c6fxMods   ACT = FLY + 1.5 = 2.2 秒：机组出水 7 → 9 ℃、功率 120 → 108 kW 滚 1.5 秒
//   6 管水泵：温差送到 FQ24  局部 c6fxSen / c6fxSenN   ACT = FLY + 1.2 = 1.9 秒：两根温度传感器线亮起来、光点贴着线跑到 FQ24（485 信号线，接线不是无线）
//   7 变频器调整  局部 c6fxVfd（原有水泵柜开门，两台变频器正面）   ACT = FLY + 2.3 = 3.0 秒：
//     FLY ～ + 0.6：485 光点 FQ24 → 两台变频器；+ 0.6 ～ + 1.0：变频器屏幕闪两下「40.00」；+ 1.0 ～ + 2.3：输出 50.00 连续降到 40.00
//   8 冷冻泵转慢  局部 c6pumps   ACT = FLY + 1.5 = 2.2 秒：泵 11 → 9.9 kW 滚 1.5 秒，温差 2.5 → 4.5 ℃ 晚 0.3 秒起
//   9 结果  回全显示   ACT = FLY
// 第 5 → 6 步、第 6 → 7 → 8 步都在屋面，不再先全局（18 号第 10 条：跨地方的一步才先全局）。
// 数字（16 → 26 ℃、出水 7 → 9 ℃、机组 120 → 108 kW、50 → 40 Hz、温差 2.5 → 4.5 ℃、水泵 11 → 9.9 kW）都用 c6.js 原来的，教学示意，不是实测。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[6];
const FLY = PACE.fly;
const WIDE = "@wide";
const G = FLY + 2.0;
const DOT_SPEED = 1.15;
const ACT = [FLY + 0.6, FLY + 1.6, G + FLY + 1.2, G + FLY + 1.6, FLY + 1.5, FLY + 1.2, FLY + 2.3, FLY + 1.5, FLY];
const SAY_OLD = [
  "客房普通温控器不联网：1F 16 ℃ 高速猛吹、2F 空房开着；屋面机组常年出 7 ℃，冷冻泵一直 50 Hz",
  "管主机：两台 F18G 经 4G 把每间房开没开、设了多少度送上云，平台看出末端开多了",
  "云平台经 4G 发回两台 F18G：1F 改 26 ℃、风速自动，2F 空房关风盘",
  "末端少开了，云平台让主控模块电控箱里的 W01P 经 485 告诉主控板：出水 7 → 9 ℃",
  "整组模块出水调到 9 ℃，主机少出力：功率 120 → 108 kW",
  "管水泵：两支温度传感器经 485 线把温差送到水泵柜里的 FQ24：只差 2.5 ℃，水送多了",
  "FQ24 经 485 把两台变频器的设定改成 40 Hz，变频器按减速时间把输出慢慢降下来",
  "冷冻泵跟着转慢：供回水温差回到 4.5 ℃，水泵 11 → 9.9 kW",
  `${F.short}节能约 ${F.N}%：末端少开了主机就少出力，水泵按温差调频`,
];
const SAY_NEW = SAY_OLD.map((s, i) => (i === 3 ? "末端少开了，云平台让飞奕箱里的 W01P 经 485 告诉主控板：出水 7 → 9 ℃"
  : i === 5 ? "管水泵：两支温度传感器经 485 线把温差送到飞奕箱里的 FQ24：只差 2.5 ℃，水送多了" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY_OLD[i], a), stepLen(SAY_NEW[i], a)));
const steps = (way) => {
  const say = way === "new" ? SAY_NEW : SAY_OLD, n = way === "new";
  return [
    { t: SEC[0], act: ACT[0], say: say[0], cam: WIDE },
    { t: SEC[1], act: ACT[1], say: say[1], cam: WIDE }, // 客房 → 楼外的云：整步全局
    { t: SEC[2], act: ACT[2], say: say[2], cams: [[0, WIDE], [G, n ? "c6fxThN" : "c6fxTh"]] },
    { t: SEC[3], act: ACT[3], say: say[3], cams: [[0, WIDE], [G, n ? "c6fxWN" : "c6fxW"]], doors: n ? ["nbox", "ebox"] : ["ebox"] },
    { t: SEC[4], act: ACT[4], say: say[4], cam: "c6fxMods", doors: [] },
    { t: SEC[5], act: ACT[5], say: say[5], cam: n ? "c6fxSenN" : "c6fxSen", doors: n ? ["nbox"] : ["pcab"] },
    { t: SEC[6], act: ACT[6], say: say[6], cam: "c6fxVfd", doors: ["pcab"] }, // 两台变频器在原有水泵柜里（两种装法一样）
    { t: SEC[7], act: ACT[7], say: say[7], cam: "c6pumps", doors: [] },
    { t: SEC[8], act: ACT[8], say: say[8] },
  ];
};
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
export const S6 = { prob: 0, up: 1, f18: 2, w01: 3, chl: 4, sen: 5, vfd: 6, slow: 7, end: 8 };
export const TL = {
  dotSpeed: DOT_SPEED, g: G, fly: FLY,
  up: [AT(S6.up) + FLY, AT(S6.up) + FLY + 0.9], say: AT(S6.up) + FLY + 1.0, // F18G → 云（蓝）、云旁牌
  cloud: [AT(S6.up), AT(S6.w01) + G], // 云图标：第 2、3 步 + 第 4 步全局段
  dnF: [AT(S6.f18) + FLY, AT(S6.f18) + G - 0.7], // 云 → 两台 F18G（橙）
  flash: [AT(S6.f18) + G + FLY, AT(S6.f18) + G + FLY + 0.4], fan: [AT(S6.f18) + G + FLY + 0.4, AT(S6.f18) + G + FLY + 1.2], // 1F 屏幕闪新设定 → 风速变
  off2: AT(S6.f18) + G + FLY, // 2F 风盘停
  dnW: [AT(S6.w01) + FLY, AT(S6.w01) + G - 0.7], // 云 → W01P 天线（橙）
  hand: [AT(S6.w01) + G + FLY, AT(S6.w01) + G + FLY + 0.6], set: [AT(S6.w01) + G + FLY + 0.6, AT(S6.w01) + G + FLY + 1.6], // 485 光点 W01P → 主控板、出水设定一格格变
  chl: [AT(S6.chl) + FLY, AT(S6.chl) + FLY + 1.5], // 机组出水、功率滚动
  sen: [AT(S6.sen) + FLY, AT(S6.sen) + FLY + 1.2], // 传感器 → FQ24（485 线亮 + 光点）
  vfd: [AT(S6.vfd) + FLY, AT(S6.vfd) + FLY + 0.6], vset: [AT(S6.vfd) + FLY + 0.6, AT(S6.vfd) + FLY + 1.0], hz: [AT(S6.vfd) + FLY + 1.0, AT(S6.vfd) + FLY + 2.3],
  pump: [AT(S6.slow) + FLY, AT(S6.slow) + FLY + 1.5], dt: [AT(S6.slow) + FLY + 0.3, AT(S6.slow) + FLY + 1.5],
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)),
  dur: BASE.dur,
};
const WIN = { up: S6.up, dnF: S6.f18, flash: S6.f18, fan: S6.f18, dnW: S6.w01, hand: S6.w01, set: S6.w01, chl: S6.chl, sen: S6.sen, vfd: S6.vfd, vset: S6.vfd, hz: S6.vfd, pump: S6.slow, dt: S6.slow };
export const FX6_CHECK = { steps, ACT, SAY: { old: SAY_OLD, new: SAY_NEW }, win: Object.fromEntries(Object.entries(WIN).map(([k, i]) => [k, [i, TL[k]]])), chain: [["flash", "fan"], ["hand", "set"], ["vfd", "vset"], ["vset", "hz"]] };
export const FX6_STEPS = SEC;

export const fx6 = (text) => ({ ...BASE, text });
export const fx6Way = (way, text) => ({ steps: steps(way), text });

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
const warn6 = (code, msg, fix) => console.warn(`第 6 条 ③［${code}］：${msg}。改 plans/c6-fx.js 的 ${fix}，刷新 5213 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try {
  const o = steps("old"), n = steps("new");
  if (o.length !== n.length || ACT.length !== o.length || SAY_OLD.length !== o.length || SAY_NEW.length !== o.length)
    warn6("FX6-STEPS", `方式一 ${o.length} 步 / 方式二 ${n.length} 步 / ACT ${ACT.length} 项 / 讲解 ${SAY_OLD.length}、${SAY_NEW.length} 句，应该一样`, "steps() / ACT / SAY");
  o.forEach((s, i) => {
    if (![s.t, s.act].every(Number.isFinite) || s.t !== n[i]?.t || s.act !== n[i]?.act) warn6("FX6-STEPS", `第 ${i + 1} 步 t / act 不是数，或两种装法不一样`, "steps()");
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn6("FX6-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    for (const x of [s.say, n[i]?.say]) if (len(x) > 50) warn6("FX6-SAY", `第 ${i + 1} 步讲解 ${len(x)} 字，应该 ≤ 50 字`, "SAY");
  });
  if (Object.keys(S6).length !== o.length) warn6("FX6-STEPS", `步名表 ${Object.keys(S6).length} 个，步骤 ${o.length} 步，应该一样`, "S6");
} catch (err) { console.warn("第 6 条 ③ 自查本身出错，跳过", err); }
try {
  const { at } = TL, { win, chain } = FX6_CHECK;
  if (at.length !== BASE.steps.length + 1) warn6("FX6-TL", `TL.at ${at.length} 项，应该 ${BASE.steps.length + 1} 项`, "TL.at");
  for (const [k, [i, [a, b]]] of Object.entries(win)) if (!(a < b && a >= at[i] - 1e-9 && b <= at[i + 1] + 1e-9)) warn6("FX6-TL", `时间窗 ${k} [${a.toFixed(2)}, ${b.toFixed(2)}] 不在第 ${i + 1} 步 [${at[i].toFixed(2)}, ${at[i + 1].toFixed(2)}] 里`, "TL");
  for (const [p, q] of chain) if (Math.abs(TL[p][1] - TL[q][0]) > 1e-9) warn6("FX6-TL", `${p} 结束 ${TL[p][1].toFixed(2)} ≠ ${q} 开始 ${TL[q][0].toFixed(2)}，应该首尾相接`, "TL");
} catch (err) { console.warn("第 6 条 ③ 自查本身出错，跳过", err); }
