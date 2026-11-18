// 方案库第 8 条「实现单台机组启停控制，配合电动阀控制关闭多余水路」③ 节能效益的分步演示（2026-11-18 晚 bbx-03b：照 01 小投资第 3、4 条 11-18 定型的做法，
//   一步只讲一跳，「设备怎么调整」单独一步：WTEE 停机、电动阀关、变频器调整各一步）。
// 通用部分在 plan-library.js + fx-steps.js；这个文件只放纯数据：步骤表、时间线 TL（按步名 S8 取）、这一刻镜头在哪、开发自查。三维动作、牌子在 c8.js。
// 节能原理（plan-fx-table.js 第 8 条，表里原话）：「通过电动阀与主机联动，避免旁通混流，多机低负荷运行」。
// 数据走向（照 c8.js 开头的口径，不改）：W01P（方式一 8# 主控模块电控箱、方式二 8# 旁边的飞奕箱）自带 4G ↔ 云；
//   W01P → 485 总线（屋面走线槽）→ 每台模块的 WTEE → 单独启停这台模块；电动阀接这台模块电控箱的水阀输出（模块停了自己关阀，接法待核）；
//   W01P → 485（和 WTEE 同一路手拉手）→ 水泵变频器（怎么调待核）。只有 4G 画弧线，485 都是光点贴着线跑。
// 9 步，点着翻（FLY = 0.7 秒；G = FLY + 2.0）：
//   1 现状问题  全局 → 局部 c8mods   ACT = G + FLY + 0.6 = 4.0 秒：全局模块组、冷冻泵两块位置牌；局部「8 台全开」牌做气泡顶在模块组上
//   2 W01P 上云  整步全局   ACT = FLY + 1.6 = 2.3 秒：蓝色弧线 W01P 天线 → 楼外的云（FLY ～ FLY + 0.9），云旁牌 FLY + 1.0 起
//   3 云下发给 W01P  全局 → 局部 c8fxW / c8fxWN   ACT = G + FLY + 0.6 = 4.0 秒：全局橙色弧线 云 → 天线（FLY ～ G − 0.7）；局部 W01P 收到指令的气泡牌
//   4 485 总线 → WTEE  局部 c8tray   ACT = FLY + 1.2 = 1.9 秒：光点沿走线槽里的 485 总线跑到 3#、4#、7# 三台模块的电控箱
//   5 WTEE 停机（设备调整）  局部 c8mods   ACT = FLY + 1.2 = 1.9 秒：三台模块风扇慢下来、变灰；「3#、4#、7# 停机」牌做气泡顶在这三台上
//   6 电动阀关  局部 c8valves   ACT = FLY + 1.2 = 1.9 秒：这三台进水支管上的电动阀关、支管不走水；牌子气泡顶在三个阀上（阀是我们配的，发浅蓝光）
//   7 变频器调整  局部 c8oFx / c8vcFx   ACT = FLY + 2.3 = 3.0 秒：485 光点到 → 变频器屏幕闪两下「38.00」→ 输出 50.00 连续降到 38.00
//   8 少出力  局部 c8fxAll（模块组 + 冷冻泵）   ACT = FLY + 1.5 = 2.2 秒：泵转慢，机组功率 120 → 114 kW 滚 1.5 秒
//   9 结果  回全显示   ACT = FLY
// 第 4 ～ 8 步都在屋面，不再先全局。数字（120 → 114 kW、50 → 38 Hz、出水 7 ℃）都用 c8.js 原来的，教学示意，不是实测。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[8];
const FLY = PACE.fly;
const WIDE = "@wide";
const G = FLY + 2.0;
const DOT_SPEED = 1.15;
const ACT = [G + FLY + 0.6, FLY + 1.6, G + FLY + 0.6, FLY + 1.2, FLY + 1.2, FLY + 1.2, FLY + 2.3, FLY + 1.5, FLY];
const SAY_OLD = [
  "8 台模块并成一组整组开：负荷低时也 8 台全开、每台都在走水，冷冻泵 50 Hz 定频满转",
  "8# 电控箱里的 W01P 读到 8 台都开着、负荷低，经 4G 送上云：平台算出只要开 5 台",
  "云平台把「停 3#、4#、7#」经 4G 发回 W01P",
  "W01P 经 485 总线（屋面走线槽里，接线）告诉 3#、4#、7# 电控箱里的 WTEE：停机",
  "WTEE 让这三台模块停下：风扇停了，剩下 5 台多出力、不再 8 台都低负荷转",
  "停了的三台，进水支管上的电动阀跟着关：水不再从停着的模块里白走",
  "W01P 经 485 把变频器的设定改成 38 Hz，变频器按减速时间把输出慢慢降下来",
  "冷冻泵跟着转慢，机组功率 120 → 114 kW",
  `${F.short}节能约 ${F.N}%：停多余的模块、关它的水路，水泵跟着降频`,
];
const SAY_NEW = SAY_OLD.map((s, i) => (i === 1 ? "飞奕箱里的 W01P 读到 8 台都开着、负荷低，经 4G 送上云：平台算出只要开 5 台"
  : i === 3 ? "W01P 经 485 总线（屋面走线槽里，接线）告诉飞奕箱里 3#、4#、7# 的 WTEE：停机" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY_OLD[i], a), stepLen(SAY_NEW[i], a)));
const steps = (way) => {
  const say = way === "new" ? SAY_NEW : SAY_OLD, n = way === "new";
  return [
    { t: SEC[0], act: ACT[0], say: say[0], cams: [[0, WIDE], [G, "c8mods"]], doors: [] },
    { t: SEC[1], act: ACT[1], say: say[1], cam: WIDE, doors: [] }, // 屋面 → 楼外的云：整步全局
    { t: SEC[2], act: ACT[2], say: say[2], cams: [[0, WIDE], [G, n ? "c8fxWN" : "c8fxW"]], doors: n ? ["nb8"] : ["ebox"] },
    { t: SEC[3], act: ACT[3], say: say[3], cam: "c8tray", doors: [] },
    { t: SEC[4], act: ACT[4], say: say[4], cam: "c8mods", doors: [] },
    { t: SEC[5], act: ACT[5], say: say[5], cam: "c8valves", doors: [] },
    { t: SEC[6], act: ACT[6], say: say[6], cam: n ? "c8vcFx" : "c8oFx", doors: n ? ["vfdc8"] : ["scab8"] },
    { t: SEC[7], act: ACT[7], say: say[7], cam: "c8fxAll", doors: [] },
    { t: SEC[8], act: ACT[8], say: say[8] },
  ];
};
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
export const S8 = { prob: 0, up: 1, down: 2, bus: 3, stop: 4, valve: 5, vfd: 6, less: 7, end: 8 };
export const TL = {
  dotSpeed: DOT_SPEED, g: G, fly: FLY,
  up: [AT(S8.up) + FLY, AT(S8.up) + FLY + 0.9], say: AT(S8.up) + FLY + 1.0,
  cloud: [AT(S8.up), AT(S8.down) + G],
  dn: [AT(S8.down) + FLY, AT(S8.down) + G - 0.7],
  bus: [AT(S8.bus) + FLY, AT(S8.bus) + FLY + 1.2],
  stop: [AT(S8.stop) + FLY, AT(S8.stop) + FLY + 1.2],
  valve: [AT(S8.valve) + FLY, AT(S8.valve) + FLY + 1.2],
  vfd: [AT(S8.vfd) + FLY, AT(S8.vfd) + FLY + 0.6], vset: [AT(S8.vfd) + FLY + 0.6, AT(S8.vfd) + FLY + 1.0], hz: [AT(S8.vfd) + FLY + 1.0, AT(S8.vfd) + FLY + 2.3],
  kw: [AT(S8.less) + FLY, AT(S8.less) + FLY + 1.5],
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)),
  dur: BASE.dur,
};
const WIN = { up: S8.up, dn: S8.down, bus: S8.bus, stop: S8.stop, valve: S8.valve, vfd: S8.vfd, vset: S8.vfd, hz: S8.vfd, kw: S8.less };
export const FX8_CHECK = { steps, ACT, SAY: { old: SAY_OLD, new: SAY_NEW }, win: Object.fromEntries(Object.entries(WIN).map(([k, i]) => [k, [i, TL[k]]])), chain: [["vfd", "vset"], ["vset", "hz"]] };
export const FX8_STEPS = SEC;

export const fx8 = (text, extra = {}) => ({ ...BASE, ...extra, text });
export const fx8Way = (way, text, extra = {}) => ({ ...extra, steps: steps(way), text });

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
const warn8 = (code, msg, fix) => console.warn(`第 8 条 ③［${code}］：${msg}。改 plans/c8-fx.js 的 ${fix}，刷新 5213 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try {
  const o = steps("old"), n = steps("new");
  if (o.length !== n.length || ACT.length !== o.length || SAY_OLD.length !== o.length || SAY_NEW.length !== o.length)
    warn8("FX8-STEPS", `方式一 ${o.length} 步 / 方式二 ${n.length} 步 / ACT ${ACT.length} 项 / 讲解 ${SAY_OLD.length}、${SAY_NEW.length} 句，应该一样`, "steps() / ACT / SAY");
  o.forEach((s, i) => {
    if (![s.t, s.act].every(Number.isFinite) || s.t !== n[i]?.t || s.act !== n[i]?.act) warn8("FX8-STEPS", `第 ${i + 1} 步 t / act 不是数，或两种装法不一样`, "steps()");
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn8("FX8-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    for (const x of [s.say, n[i]?.say]) if (len(x) > 50) warn8("FX8-SAY", `第 ${i + 1} 步讲解 ${len(x)} 字，应该 ≤ 50 字`, "SAY");
  });
  if (Object.keys(S8).length !== o.length) warn8("FX8-STEPS", `步名表 ${Object.keys(S8).length} 个，步骤 ${o.length} 步，应该一样`, "S8");
} catch (err) { console.warn("第 8 条 ③ 自查本身出错，跳过", err); }
try {
  const { at } = TL, { win, chain } = FX8_CHECK;
  if (at.length !== BASE.steps.length + 1) warn8("FX8-TL", `TL.at ${at.length} 项，应该 ${BASE.steps.length + 1} 项`, "TL.at");
  for (const [k, [i, [a, b]]] of Object.entries(win)) if (!(a < b && a >= at[i] - 1e-9 && b <= at[i + 1] + 1e-9)) warn8("FX8-TL", `时间窗 ${k} [${a.toFixed(2)}, ${b.toFixed(2)}] 不在第 ${i + 1} 步 [${at[i].toFixed(2)}, ${at[i + 1].toFixed(2)}] 里`, "TL");
  for (const [p, q] of chain) if (Math.abs(TL[p][1] - TL[q][0]) > 1e-9) warn8("FX8-TL", `${p} 结束 ${TL[p][1].toFixed(2)} ≠ ${q} 开始 ${TL[q][0].toFixed(2)}，应该首尾相接`, "TL");
} catch (err) { console.warn("第 8 条 ③ 自查本身出错，跳过", err); }
