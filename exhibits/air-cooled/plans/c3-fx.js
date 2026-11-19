// 方案库第 3 条「本地风盘温控器更换4G」③ 节能效益的分步演示（2026-11-18 晚 bbx-03b：用户「读 18 号……这四个已经调整好了，参考着这里的标准进行优化其他的小场景」，
//   照 01 小投资第 3 条 a3-fx.js 的做法和第 2 条 a2-fx.js 的步骤：问题 → 量到什么 → 上云 → 云下发 → 设备怎么调（单独一步）→ 少出力 → 结果）。
// 通用部分（每步换讲解、飞镜头、跳过 / 再放、点着翻）在 plan-library.js + fx-steps.js；这个文件只放纯数据（只 import fx-steps.js / plan-fx-table.js）：
//   步骤表、时间线 TL（按步名 S3 取）、这一刻镜头在哪（c3.js 的 camNow 用）、开发自查。牌子、光点、屏幕、送风都在 c3.js。
// 节能原理（plan-fx-table.js 第 3 条，表里这一行没写原理，照 c3.js 原来 ③ 的讲解）：「平台看到每间房 → 远程改设定、关空房风盘 → 风盘少开、少开高速」。
// 数据走向：F18G（1F、2F 客房床头墙上）自带 4G → 云；云 → 4G → F18G → 自己控本房风盘的风速、水阀（F18G 没有 485 线要接，上云 / 下发都是 4G，画弧线）。
// 7 步，点着翻（FLY = 0.7 秒：镜头飞 0.6 秒、第 0.7 秒起动作；G = FLY + 2.0：全局停 2 秒后飞局部）：
//   1 现状问题  全局 → 局部 c3fxRm（两间客房）   ACT = G + FLY + 0.6 = 4.0 秒（≤ 5）
//     全局：两间客房各一块位置牌（1F 客人拧到 16 ℃ 高速、2F 没人住风盘开着）；局部：两块牌做成气泡顶在两台风盘上（风盘不是我们的产品，不发光）
//   2 F18G 量到  局部 c3fxTh（1F 那台 F18G；方式二 c3fxThN 对着明装盒上那台）   ACT = FLY + 1.1 = 1.8 秒（≤ 3）：读数牌放大（室温 22 ℃ · 设定 16 ℃ · 高速），气泡顶在 F18G 上、F18G 发浅蓝光
//   3 上云  整步全局   ACT = FLY + 1.8 = 2.5 秒（≤ 3）：蓝点 两台 F18G → 楼外的云（FLY ～ FLY + 0.9）；云旁牌 FLY + 1.2 起
//   4 云下发  整步全局   ACT = FLY + 1.4 = 2.1 秒（≤ 3）：橙点 云 → 两台 F18G（FLY ～ FLY + 0.9）；两台 F18G 旁「收到：…」FLY + 0.9 起
//   5 温控器调整  局部 c3fxTh / c3fxThN   ACT = FLY + 1.8 = 2.5 秒（≤ 3）：
//     FLY ～ FLY + 0.4：F18G 屏幕上设定闪两下 26（收到新设定，16 → 26 ℃）；FLY + 0.4 ～ + 1.6：风速 高 → 中 → 自动（房间已经够凉，自动档转低）；
//     牌子气泡顶在 F18G 上「设定 16 → 26 ℃ · 风速 高 → 自动」，正在变时外圈橙色一闪一闪
//   6 风盘少出力  局部 c3fxRm   ACT = FLY + 1.5 = 2.2 秒（≤ 3）：1F 风盘送风变弱（不再高速猛吹）、2F 风盘停（F18G 屏幕灭）；两块效果牌气泡顶在两台风盘上
//   7 结果  回全显示   ACT = FLY = 0.7 秒
// 全显示：云收起（stages[5] hide cloud）；留两块效果牌（1F 26 ℃ · 风速自动、2F 风盘已关）、F18G 屏幕是改过以后的样子、2F 风盘停着。
// 数字（室温 22 ℃、16 → 26 ℃、2F 24 ℃ 中速、风盘用电约省 10%）都是教学示意，不是实测。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[3];
const FLY = PACE.fly;
const WIDE = "@wide"; // 全局镜头（plan-library.js 的 fxCam 换成 P.wide = c3wide）
const G = FLY + 2.0; // 全局段停 2 秒（照 a3-fx.js）
const DOT_SPEED = 1.15; // 全局里的光点一趟约 0.87 秒
const ACT = [G + FLY + 0.6, FLY + 1.1, FLY + 1.8, FLY + 1.4, FLY + 1.8, FLY + 1.5, FLY];
// 讲解（≤ 50 字，一步只讲一跳）：两种装法讲的一样（F18G 装在原 86 盒里还是明装盒上，演示里不影响）
const SAY_ONE = ["客房用普通温控器，不联网：1F 客人拧到 16 ℃ 高速猛吹，2F 没人住风盘也开着，工程部看不到",
  "换上的 F18G 量得到室温：1F 房间才 22 ℃，客人却设了 16 ℃、高速吹",
  "两台 F18G 自带 4G，把室温、设定、开没开送上云：平台看出 1F 设得太低、2F 空房开着",
  "云平台把「1F 改 26 ℃、风速自动」「2F 关风盘」经 4G 发回两台 F18G",
  "1F 的 F18G 收到新设定 26 ℃：房间 22 ℃ 已经够凉，风速从高速自动降下来",
  "1F 风盘不再高速猛吹，2F 空房的 F18G 把风盘关了：风盘少开、少开高速",
  `${F.short}节能约 ${F.N}%：每间房看得到、改得了，空房不白开、有人不猛吹`];
const SAY = { old: SAY_ONE, new: SAY_ONE };
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a))); // 两种装法每步一样长
const steps = (way) => [
  { t: SEC[0], act: ACT[0], say: SAY[way][0], cams: [[0, WIDE], [G, "c3fxRm"]] },
  { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: way === "new" ? "c3fxThN" : "c3fxTh" },
  { t: SEC[2], act: ACT[2], say: SAY[way][2], cam: WIDE }, // 客房 → 楼外的云：跨地方，整步全局
  { t: SEC[3], act: ACT[3], say: SAY[way][3], cam: WIDE }, // 云 → 两间客房：整步全局（收到的就是 F18G 本身，不用再拉近）
  { t: SEC[4], act: ACT[4], say: SAY[way][4], cam: way === "new" ? "c3fxThN" : "c3fxTh" }, // 回到 1F 那台 F18G：看屏幕上设定、风速变
  { t: SEC[5], act: ACT[5], say: SAY[way][5], cam: "c3fxRm" }, // 两间客房的风盘
  { t: SEC[6], act: ACT[6], say: SAY[way][6] },
];
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
// 步名（c3.js 按名字取，不按步号）
export const S3 = { prob: 0, read: 1, up: 2, down: 3, set: 4, less: 5, end: 6 };
// 整段时间线（LIB.fxT 秒），c3.js 的 tick 和牌子读这里
export const TL = {
  dotSpeed: DOT_SPEED, g: G, fly: FLY,
  hot: [AT(S3.read) + FLY, AT(S3.up)], // 第 2 步：读数牌放大
  up: [AT(S3.up) + FLY, AT(S3.up) + FLY + 0.9], say: AT(S3.up) + FLY + 1.2, // 两台 F18G → 云（蓝）、云旁牌
  cloud: [AT(S3.up), AT(S3.set)], // 云图标、云旁牌：第 3、4 步
  dn: [AT(S3.down) + FLY, AT(S3.down) + FLY + 0.9], got: AT(S3.down) + FLY + 0.9, // 云 → 两台 F18G（橙）、「收到」牌
  flash: [AT(S3.set) + FLY, AT(S3.set) + FLY + 0.4], fan: [AT(S3.set) + FLY + 0.4, AT(S3.set) + FLY + 1.6], // 屏幕闪两下新设定 → 风速 高 → 中 → 自动
  less: [AT(S3.less) + FLY, AT(S3.less) + FLY + 1.5], // 1F 送风变弱、2F 风盘停
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)), // 每步从第几秒开始
  dur: BASE.dur,
};
// 自查 / Node 核对用：每段时间窗在第几步、首尾相接的两段
const WIN = { hot: S3.read, up: S3.up, dn: S3.down, flash: S3.set, fan: S3.set, less: S3.less };
export const FX3_CHECK = { steps, ACT, SAY, win: Object.fromEntries(Object.entries(WIN).map(([k, i]) => [k, [i, TL[k]]])), chain: [["flash", "fan"]] };
export const FX3_STEPS = SEC; // 回报用：每步几秒

// plan.fx（方式一的步骤表）；两种装法的 ways[i].fx 只换步骤表和那段说明（plan-library.js 的 useWay 合并）
export const fx3 = (text) => ({ ...BASE, text });
export const fx3Way = (way, text) => ({ steps: steps(way), text });

// 现在放到哪：没在放（全显示、不在 ③、不是本条）给 false
const playing = (LIB, M) => LIB.open && LIB.stage === 5 && LIB.fx && LIB.plan?.mode === M && LIB.fxT < TL.dur;
export const inSpan = (LIB, M, [a, b]) => playing(LIB, M) && LIB.fxT >= a && LIB.fxT < b;
// 这一刻镜头在哪个镜头名（c3.js 的 camNow：牌子按镜头收放）。没在放就是 null（c3.js 用这一块的镜头）；演示中读 plan-library.js 的 fxAim 算好的 LIB.fxCam
export function camAt(LIB, M) {
  if (!playing(LIB, M)) return null;
  if (LIB.fxCam) return LIB.fxCam;
  const P = LIB.plan, s = stepAt(P.fx, LIB.fxT), st = s && P.fx.steps[s.i];
  if (!st) return null;
  const c = st.cam ?? st.cams?.findLast?.(([at]) => s.t >= at)?.[1];
  return c && c !== WIDE ? c : P.stages?.[5]?.cam ?? null;
}

// ---------- 开发自查（console.warn，绝不 throw：自查出错不能把 8 条一起弄空） ----------
const warn3 = (code, msg, fix) => console.warn(`第 3 条 ③［${code}］：${msg}。改 plans/c3-fx.js 的 ${fix}，刷新 5213 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try { // ① 原始表：条数、t / act、时长上限、讲解字数
  const o = steps("old"), n = steps("new");
  if (o.length !== n.length || ACT.length !== o.length || SAY.old.length !== o.length || SAY.new.length !== o.length)
    warn3("FX3-STEPS", `方式一 ${o.length} 步 / 方式二 ${n.length} 步 / ACT ${ACT.length} 项 / 讲解 ${SAY.old.length}、${SAY.new.length} 句，应该一样`, "steps() / ACT / SAY");
  o.forEach((s, i) => {
    if (![s.t, s.act].every(Number.isFinite) || s.t !== n[i]?.t || s.act !== n[i]?.act) warn3("FX3-STEPS", `第 ${i + 1} 步 t / act 不是数，或两种装法不一样`, "steps()");
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn3("FX3-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    for (const x of [s.say, n[i]?.say]) if (len(x) > 50) warn3("FX3-SAY", `第 ${i + 1} 步讲解 ${len(x)} 字，应该 ≤ 50 字`, "SAY");
  });
  if (Object.keys(S3).length !== o.length) warn3("FX3-STEPS", `步名表 ${Object.keys(S3).length} 个，步骤 ${o.length} 步，应该一样`, "S3");
} catch (err) { console.warn("第 3 条 ③ 自查本身出错，跳过", err); }
try { // ② 时间线：项数、每段落在本步里、首尾相接
  const { at } = TL, { win, chain } = FX3_CHECK;
  if (at.length !== BASE.steps.length + 1) warn3("FX3-TL", `TL.at ${at.length} 项，应该 ${BASE.steps.length + 1} 项`, "TL.at");
  for (const [k, [i, [a, b]]] of Object.entries(win)) if (!(a < b && a >= at[i] - 1e-9 && b <= at[i + 1] + 1e-9)) warn3("FX3-TL", `时间窗 ${k} [${a.toFixed(2)}, ${b.toFixed(2)}] 不在第 ${i + 1} 步 [${at[i].toFixed(2)}, ${at[i + 1].toFixed(2)}] 里`, "TL");
  for (const [p, q] of chain) if (Math.abs(TL[p][1] - TL[q][0]) > 1e-9) warn3("FX3-TL", `${p} 结束 ${TL[p][1].toFixed(2)} ≠ ${q} 开始 ${TL[q][0].toFixed(2)}，应该首尾相接`, "TL");
  if (!(TL.say < TL.at[S3.up + 1] && TL.got < TL.at[S3.down + 1])) warn3("FX3-TL", "云旁牌 / 「收到」牌出来的时刻不在本步里", "TL.say / TL.got");
} catch (err) { console.warn("第 3 条 ③ 自查本身出错，跳过", err); }
