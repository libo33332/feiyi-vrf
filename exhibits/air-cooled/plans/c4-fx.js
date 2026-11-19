// 方案库第 4 条「单控水泵已有变频器」（原文 102）③ 节能效益的分步演示（2026-11-18 晚照 01 第 3 条 plans/a3-fx.js 改，03 自己一份，不 import 01 的文件）。
// 通用部分（每步换讲解、飞镜头、开关柜门、点着翻、结束演示）在 plan-library.js + fx-steps.js；这个文件只放纯数据：步骤表、时间线 TL（按步名 S4 取）、
//   这一刻镜头在哪（c4.js 的 camNow 用）、开发自查。指引、光点、镜头、牌子都在 c4.js。
// 节能原理（《方案库整理-20261113》第 14 行「单控风冷系统水泵已有变频器」原话）：「根据供回水温度，自动调节水泵频率，满足末端需求的同时，降低输配耗电」。
// 和 01 第 3 条不一样：原文这条只列 FQ24 和进回水温度（没有 FQ31、没有 4G 产品），FQ24 在现场按温差自己调变频器（本地闭环，不上云）——
//   01 的「上云 → 云下发」两步换成「读数沿 485 / 模拟量线接到 FQ24」「FQ24 算出要降频」，不画云、不画 4G 弧线。
// 数据走向：温度传感器（屋面供水、回水总管）→ 485 / 模拟量信号线（沿屋面拉到装 FQ24 的柜 / 箱，接线）→ FQ24 → 485 → 水泵柜里两台变频器 → 冷冻水泵（屋面）。
// 7 步，点着翻。时长（FLY = 0.7 秒：镜头飞 0.6 秒、第 0.7 秒起动作；G = FLY + 2.0 = 2.7 秒：全局停 2 秒后飞到局部，局部从 G + FLY = 3.4 秒起变）：
//   1 水泵的问题  全局 → 局部 c4pumps   ACT = G + FLY + 0.6 = 4.0 秒（≤ 5）
//     全局：屋面两块位置牌（冷冻水泵 50 Hz 满转、总管温差只有 2.5 ℃），回水色光点 水泵 → 供水总管；局部：泵牌气泡顶在 1#、2# 泵上（泵不发光：不是我们的产品）
//   2 温度传感器量供回水  局部 c4sens   ACT = FLY + 1.1 = 1.8 秒（≤ 3）：温差牌放大、温差条，气泡指两支温度传感器（发浅蓝光），传感器名字牌换成读数
//   3 读数沿信号线送到 FQ24  局部 c4wire（屋面：两支传感器 → 水泵柜 / 飞奕箱）   ACT = FLY + 1.6 = 2.3 秒（≤ 3）
//     两根信号线亮起来、光点贴着线跑到 FQ24（接线，不是无线；不画飞过去的弧线）；线旁牌「485 / 模拟量信号线 · 接线」
//   4 FQ24 算出要降频  局部 c4fq（方式一水泵柜下排导轨 / 方式二飞奕箱里，开门）   ACT = FLY + 1.0 = 1.7 秒（≤ 3）：FQ24 发浅蓝光，指令牌气泡顶在 FQ24 上
//   5 变频器调整  局部 c4vfdFx（两台变频器正面，开门）   ACT = FLY + 2.3 = 3.0 秒（≤ 3）
//     FLY ～ FLY + 0.6：485 光点 FQ24 → 两台变频器；FLY + 0.6 ～ + 1.0：变频器屏幕闪两下「40.00」（收到新的设定）；
//     FLY + 1.0 ～ + 2.3：屏幕上输出频率从 50.00 连续降到 40.00；牌子气泡顶在两台变频器上「设定 40 Hz · 输出 xx Hz ↓」（变频器是客户原有的，不发光）
//   6 水泵少出力  全局 → 局部 c4pumps   ACT = G + FLY + 1.5 = 4.9 秒（≤ 5）
//     全局：两头位置牌「屋面 · 水泵柜｜FQ24 让变频器降到 40 Hz」「屋面 · 冷冻水泵｜跟着转慢」，不画光点（走的是电）；
//     局部：泵 50 → 40 Hz、11 → 9.9 kW 滚 1.5 秒，温差 2.5 → 4.5 ℃ 晚 0.3 秒起；泵牌气泡顶在泵上
//   7 结果  回全显示   ACT = FLY = 0.7 秒
// 数字全用 c4.js 原来的（50 → 40 Hz、温差 2.5 → 4.5 ℃、1# 泵 11 → 9.9 kW、供水 7 ℃ 回水 9.5 ℃），都是教学示意，不是实测；9.9 kW 按首页这条的单项节能率 10% 算。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[4];
const FLY = PACE.fly;
const WIDE = "@wide"; // 全局镜头（plan-library.js 的 fxCam 换成 P.wide = c4wide）
const G = FLY + 2.0; // 全局段停 2 秒（照 01）
const DOT_SPEED = 1.15; // 全局里的光点一趟 1 / 1.15 ≈ 0.87 秒
const ACT = [G + FLY + 0.6, FLY + 1.1, FLY + 1.6, FLY + 1.0, FLY + 2.3, G + FLY + 1.5, FLY];
const SAY = {
  old: ["冷冻水泵配了变频器，却一直 50 Hz 满转；供回水温差只有 2.5 ℃，水送多了",
    "温度传感器量供回水：供 7 ℃、回 9.5 ℃，温差只有 2.5 ℃，说明水送多了",
    "读数沿 485 / 模拟量信号线送到水泵柜里的 FQ24（接线，不是无线）",
    "FQ24 在现场算：温差偏小、水量过大，可以降到 40 Hz（不上云，本地自己调）",
    "FQ24 经 485 把两台变频器的设定改成 40 Hz，变频器按减速时间把输出慢慢降下来",
    "变频器降到 40 Hz，冷冻水泵跟着转慢：温差回到 4.5 ℃，1# 泵 11 → 9.9 kW",
    `${F.short}节能约 ${F.N}%：按供回水温差自动调频，不多送水`],
};
SAY.new = SAY.old.map((s, i) => (i === 2 ? "读数沿 485 / 模拟量信号线送到新加飞奕箱里的 FQ24（接线，不是无线）" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a))); // 两种装法每步一样长
const steps = (way) => [
  { t: SEC[0], act: ACT[0], say: SAY[way][0], cams: [[0, WIDE], [G, "c4pumps"]] },
  { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: "c4sens" },
  { t: SEC[2], act: ACT[2], say: SAY[way][2], cam: way === "new" ? "c4wireN" : "c4wireO", doors: way === "new" ? ["nbox"] : ["pcab"] }, // 同在屋面：传感器到柜 / 箱一屏看完，不先看全局
  { t: SEC[3], act: ACT[3], say: SAY[way][3], cam: way === "new" ? "c4fqN" : "c4fqO", doors: way === "new" ? ["nbox"] : ["pcab"] },
  { t: SEC[4], act: ACT[4], say: SAY[way][4], cam: "c4vfdFx", doors: way === "new" ? ["nbox", "pcab"] : ["pcab"] }, // 同在水泵柜：拉近到两台变频器正面
  { t: SEC[5], act: ACT[5], say: SAY[way][5], cams: [[0, WIDE], [G, "c4pumps"]] }, // 水泵柜 → 水泵：换地方，先全局
  { t: SEC[6], act: ACT[6], say: SAY[way][6] },
];
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
// 步名（c4.js 按名字取，不按步号）
export const S4 = { pump: 0, sen: 1, wire: 2, calc: 3, vfd: 4, slow: 5, end: 6 };
// 整段时间线（LIB.fxT 秒），c4.js 的 tick 和牌子读这里
export const TL = {
  dotSpeed: DOT_SPEED, g: G, fly: FLY,
  flow: [AT(S4.pump) + FLY, AT(S4.pump) + G - 0.7], // 第 1 步全局：水泵 → 供水总管（光点）
  hot: [AT(S4.sen) + FLY, AT(S4.wire)], // 第 2 步：温差牌放大
  sig: [AT(S4.wire) + FLY, AT(S4.wire) + FLY + 1.6], // 第 3 步：读数沿信号线跑到 FQ24（单程）
  calc: [AT(S4.calc) + FLY, AT(S4.calc) + FLY + 1.0], // 第 4 步：FQ24 指令牌出来
  vstep: [AT(S4.vfd), AT(S4.slow)], // 第 5 步整步：看两台变频器
  vfd: [AT(S4.vfd) + FLY, AT(S4.vfd) + FLY + 0.6], set: [AT(S4.vfd) + FLY + 0.6, AT(S4.vfd) + FLY + 1.0], hz: [AT(S4.vfd) + FLY + 1.0, AT(S4.vfd) + FLY + 2.3], // 485 光点 → 屏幕闪新设定 → 输出连续降
  pump: [AT(S4.slow) + G + FLY, AT(S4.slow) + G + FLY + 1.5], dt: [AT(S4.slow) + G + FLY + 0.3, AT(S4.slow) + G + FLY + 1.5], // 泵转慢、温差回升
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)), // 每步从第几秒开始
  dur: BASE.dur,
};
// 自查 / Node 核对用：每段时间窗在第几步、首尾相接的两段
const WIN = { flow: S4.pump, hot: S4.sen, sig: S4.wire, calc: S4.calc, vstep: S4.vfd, vfd: S4.vfd, set: S4.vfd, hz: S4.vfd, pump: S4.slow, dt: S4.slow };
export const FX4_CHECK = { steps, ACT, SAY, win: Object.fromEntries(Object.entries(WIN).map(([k, i]) => [k, [i, TL[k]]])), chain: [["vfd", "set"], ["set", "hz"]] };
export const FX4_STEPS = SEC; // 回报用：每步几秒

// plan.fx（方式一的步骤表）；两种装法的 ways[i].fx 只换步骤表和那段说明（plan-library.js 的 useWay 合并）
export const fx4 = (text) => ({ ...BASE, text });
export const fx4Way = (way, text) => ({ steps: steps(way), text });

// 现在放到哪：没在放（全显示、不在 ③、不是本条）给 false
const playing = (LIB, M) => LIB.open && LIB.stage === 5 && LIB.fx && LIB.plan?.mode === M && LIB.fxT < TL.dur;
export const inSpan = (LIB, M, [a, b]) => playing(LIB, M) && LIB.fxT >= a && LIB.fxT < b;
// 这一刻镜头在哪个镜头名（c4.js 的 camNow：牌子按镜头收放）。没在放就是 null（c4.js 用这一块的镜头）
//   演示中读 plan-library.js 的 fxAim 算好的 LIB.fxCam（全局那段是全局镜头名 c4wide，不是 "@wide"）；最后一步没写镜头就是这一块的镜头
export function camAt(LIB, M) {
  if (!playing(LIB, M)) return null;
  if (LIB.fxCam) return LIB.fxCam;
  const P = LIB.plan, s = stepAt(P.fx, LIB.fxT), st = s && P.fx.steps[s.i];
  if (!st) return null;
  const c = st.cam ?? st.cams?.findLast?.(([at]) => s.t >= at)?.[1];
  return c && c !== WIDE ? c : P.stages?.[5]?.cam ?? null;
}

// ---------- 开发自查（console.warn，绝不 throw：自查出错不能把别的条一起弄空） ----------
const warn4 = (code, msg, fix) => console.warn(`第 4 条 ③［${code}］：${msg}。改 plans/c4-fx.js 的 ${fix}，刷新 5203 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try { // ① 原始表：条数、t / act、时长上限、讲解字数
  const o = steps("old"), n = steps("new");
  if (o.length !== n.length || ACT.length !== o.length || SAY.old.length !== o.length || SAY.new.length !== o.length)
    warn4("FX4-STEPS", `方式一 ${o.length} 步 / 方式二 ${n.length} 步 / ACT ${ACT.length} 项 / 讲解 ${SAY.old.length}、${SAY.new.length} 句，应该一样`, "steps() / ACT / SAY");
  o.forEach((s, i) => {
    if (![s.t, s.act].every(Number.isFinite) || s.t !== n[i]?.t || s.act !== n[i]?.act) warn4("FX4-STEPS", `第 ${i + 1} 步 t / act 不是数，或两种装法不一样`, "steps()");
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn4("FX4-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    for (const x of [s.say, n[i]?.say]) if (len(x) > 50) warn4("FX4-SAY", `第 ${i + 1} 步讲解 ${len(x)} 字，应该 ≤ 50 字`, "SAY");
  });
  if (Object.keys(S4).length !== o.length) warn4("FX4-STEPS", `步名表 ${Object.keys(S4).length} 个，步骤 ${o.length} 步，应该一样`, "S4");
} catch (err) { console.warn("第 4 条 ③ 自查本身出错，跳过", err); }
try { // ② 时间线：项数、每段落在本步里、首尾相接、485 光点窗口够长
  const { at } = TL, { win, chain } = FX4_CHECK;
  if (at.length !== BASE.steps.length + 1) warn4("FX4-TL", `TL.at ${at.length} 项，应该 ${BASE.steps.length + 1} 项`, "TL.at");
  for (const [k, [i, [a, b]]] of Object.entries(win)) if (!(a < b && a >= at[i] - 1e-9 && b <= at[i + 1] + 1e-9)) warn4("FX4-TL", `时间窗 ${k} [${a.toFixed(2)}, ${b.toFixed(2)}] 不在第 ${i + 1} 步 [${at[i].toFixed(2)}, ${at[i + 1].toFixed(2)}] 里`, "TL");
  for (const [p, q] of chain) if (Math.abs(TL[p][1] - TL[q][0]) > 1e-9) warn4("FX4-TL", `${p} 结束 ${TL[p][1].toFixed(2)} ≠ ${q} 开始 ${TL[q][0].toFixed(2)}，应该首尾相接`, "TL");
  if (!(TL.vfd[1] - TL.vfd[0] > 0.3)) warn4("FX4-TL", `485 光点窗口 ${(TL.vfd[1] - TL.vfd[0]).toFixed(2)} 秒，应该 > 0.3 秒`, "TL.vfd");
} catch (err) { console.warn("第 4 条 ③ 自查本身出错，跳过", err); }
