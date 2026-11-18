// 方案库第 3 条「单控水泵已有变频器」③ 节能效益的分步演示（2026-11-16 15:4x 用户：「你可以继续改造 单控水泵已有变频器场景了」；
//   2026-11-17 晚用户：「参考第二个小场景的流程和要求，去完善修改 1，3，4」「一定按照小方案的 2 场景来」，照第 2 条 a2-fx.js 改：全局 + 局部、一步只走一跳、指引、牌子先写位置）。
// 通用部分（每步换讲解、飞镜头、开关柜门、跳过 / 再放）在 plan-library.js + fx-steps.js；演示时左上角对比条、下面的节能横条都不出。
// 这个文件只放纯数据（只 import fx-steps.js / plan-fx-table.js，Node 里能直接 import 核对）：步骤表、时间线 TL（按步名取）、步名表 S3、这一刻镜头在哪（a3.js 的 camNow 用）、开发自查。
//   指引、光点、镜头、牌子都在 a3.js。
// 节能原理（表里原话）：「根据供回水温度，自动调节水泵频率，满足末端需求的同时，降低输配耗电」。
// 数据走向（a3.js 开头）：温度传感器（机房冷冻水总管）→ 485 → FQ31（方式一 4# 柜、方式二飞奕箱）→ 4G → 云；云 → FQ31 → FQ24 → 485 → 两台变频器（配电室 4# 柜）→ 冷冻泵（机房）。
// 7 步，点着翻（11-18 下午加第 5 步「变频器调整」：用户看第 4 步截图「增加变频器调整的动画，把我这些流程细节」，原来 485 下发、降频挤在第 4 步局部末尾 1.6 秒里，镜头还远）。时长（以代码里的 ACT 为准；FLY = 0.7 秒：镜头飞 0.6 秒、第 0.7 秒起动作；G = FLY + 2.0 = 2.7 秒：全局停 2 秒后飞到局部，局部从 G + FLY = 3.4 秒起变）：
//   1 机房的问题  全局 → 局部 p3pumps   ACT = G + FLY + 0.6 = 4.0 秒（≤ 5）
//     全局：冷冻泵牌 →（供水色光点，FLY ～ G − 0.7）→ 冷冻水总管牌；局部：泵、温差两块读数牌，泵牌箭头指到泵
//   2 温度传感器量供回水  局部 p3hdr   ACT = FLY + 1.1 = 1.8 秒（≤ 3）：温差牌放大，箭头指到两支传感器，传感器描边发亮
//   3 温差上云  整步全局   ACT = FLY + 1.8 = 2.5 秒（≤ 3）
//     绿点 总管传感器 → FQ31（485，FLY ～ FLY + 0.9）→ 蓝点 FQ31 天线 → 云（FLY + 0.9 ～ FLY + 1.8，首尾相接）；云旁牌 FLY + 1.5 起
//   4 云下发  全局 → 局部 p3oLink / p3link（开门）   ACT = G + FLY + 0.9 = 4.3 秒（≤ 5）
//     全局：橙点 云 → FQ31 天线（FLY ～ G − 0.7）；局部：FQ31、FQ24 一起发亮，指令牌气泡顶在 FQ24 上（「FQ31 → FQ24 → 变频器 降到 40 Hz」）
//   5 变频器调整  局部 p3vfdFx（两台变频器正面，开门）   ACT = FLY + 2.3 = 3.0 秒（≤ 3）
//     FLY ～ FLY + 0.6：485 光点 FQ24 → 两台变频器；FLY + 0.6 ～ + 1.0：变频器屏幕闪「40.00 SET」（收到新的设定）；
//     FLY + 1.0 ～ + 2.3：屏幕上输出频率按减速时间从 50.00 连续降到 40.00；牌子气泡顶在两台变频器上「设定 40 Hz · 输出 46 Hz ↓」
//   6 水泵少出力  全局 → 局部 p3pumps   ACT = G + FLY + 1.5 = 4.9 秒（≤ 5）
//     全局：两头位置牌「B1 配电室｜FQ24 让变频器降到 40 Hz」→（箭头）→「B1 机房 · 冷冻泵｜跟着转慢」，不画光点（走的是电）；
//     局部：泵转慢、合计 30 → 21 kW 滚 1.5 秒，温差 2.5 → 4.5 ℃ 晚 0.3 秒起；泵旁效果牌箭头指到泵
//   7 结果  回全显示   ACT = FLY = 0.7 秒
// 全显示：云和云旁牌收起（stages[5] hide cloud）；留 FQ24 指令牌、泵旁效果牌（pumpTag）、总管供回水读数（dtTag）；全局位置牌收起。
// 数字全用 a3.js 原来的（50 → 40 Hz、温差 2.5 → 4.5 ℃、合计 30 → 21 kW、供水 7 ℃ 回水 9.5 ℃），都是教学示意，不是实测。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[3];
const FLY = PACE.fly;
const WIDE = "@wide"; // 全局镜头（plan-library.js 的 fxCam 换成 P.wide = p3wide）
const G = FLY + 2.0; // 全局段停 2 秒（照 a2-fx.js）
const DOT_SPEED = 1.15; // 全局里的光点一趟 1 / 1.15 ≈ 0.87 秒
const ACT = [G + FLY + 0.6, FLY + 1.1, FLY + 1.8, G + FLY + 0.9, FLY + 2.3, G + FLY + 1.5, FLY];
const SAY = {
  old: ["冷冻泵配了变频器，却一直 50 Hz 满转；供回水温差只有 2.5 ℃，水送多了",
    "温度传感器量供回水：供 7 ℃、回 9.5 ℃，温差只有 2.5 ℃，说明水送多了",
    "4# 柜里的 FQ31 经 4G 把温差送上云：云平台算出来水送多了，可以降频",
    "云平台把「降到 40 Hz」发回 FQ31，FQ31 交给旁边的 FQ24",
    "FQ24 经 485 把两台变频器的设定改成 40 Hz，变频器按减速时间把输出慢慢降下来",
    "变频器降到 40 Hz，冷冻泵跟着转慢：温差回到 4.5 ℃，两台泵合计 30 → 21 kW",
    `${F.short}节能约 ${F.N}%：按供回水温差自动调频，不多送水`],
};
SAY.new = SAY.old.map((s, i) => (i === 2 ? "飞奕箱里的 FQ31 经 4G 把温差送上云：云平台算出来水送多了，可以降频" : i === 3 ? "云平台把「降到 40 Hz」发回飞奕箱里的 FQ31，FQ31 交给 FQ24" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a))); // 两种装法每步一样长
const steps = (way) => [
  { t: SEC[0], act: ACT[0], say: SAY[way][0], cams: [[0, WIDE], [G, "p3pumps"]] },
  { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: "p3hdr" },
  { t: SEC[2], act: ACT[2], say: SAY[way][2], cam: WIDE }, // 机房总管 → 配电室 FQ31 → 楼外的云：跨地方，整步全局
  { t: SEC[3], act: ACT[3], say: SAY[way][3], cams: [[0, WIDE], [G, way === "new" ? "p3link" : "p3oLink"]], doors: way === "new" ? ["pbox", "duty4"] : ["duty4"] },
  { t: SEC[4], act: ACT[4], say: SAY[way][4], cam: "p3vfdFx", doors: ["duty4"] }, // 同在 4# 柜：拉近到两台变频器正面，不先看全局
  { t: SEC[5], act: ACT[5], say: SAY[way][5], cams: [[0, WIDE], [G, "p3pumps"]] }, // 配电室 → 机房：换地方，先全局
  { t: SEC[6], act: ACT[6], say: SAY[way][6] },
];
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
// 步名（a3.js 按名字取，不按步号）
export const S3 = { pump: 0, hdr: 1, up: 2, down: 3, vfd: 4, slow: 5, end: 6 };
// 整段时间线（LIB.fxT 秒），a3.js 的 tick 和牌子读这里
export const TL = {
  dotSpeed: DOT_SPEED, g: G, fly: FLY,
  flow: [AT(S3.pump) + FLY, AT(S3.pump) + G - 0.7], // 第 1 步全局：冷冻泵 → 总管（供水色）
  hot: [AT(S3.hdr) + FLY, AT(S3.up)], // 第 2 步：温差牌放大
  sen: [AT(S3.up) + FLY, AT(S3.up) + FLY + 0.9], // 第 3 步：总管传感器 → FQ31（绿，485）
  up: [AT(S3.up) + FLY + 0.9, AT(S3.up) + FLY + 1.8], say: AT(S3.up) + FLY + 1.5, // FQ31 天线 → 云（蓝）、云旁牌
  cloud: [AT(S3.up), AT(S3.down) + G], // 云图标、云旁牌出现：第 3 步整步 + 第 4 步全局段
  dn: [AT(S3.down) + FLY, AT(S3.down) + G - 0.7], // 第 4 步全局：云 → FQ31 天线（橙）
  link: [AT(S3.down) + G, AT(S3.vfd)], // 第 4 步局部：看 FQ31、FQ24
  vstep: [AT(S3.vfd), AT(S3.slow)], // 第 5 步整步：看两台变频器
  vfd: [AT(S3.vfd) + FLY, AT(S3.vfd) + FLY + 0.6], set: [AT(S3.vfd) + FLY + 0.6, AT(S3.vfd) + FLY + 1.0], hz: [AT(S3.vfd) + FLY + 1.0, AT(S3.vfd) + FLY + 2.3], // 485 光点 → 屏幕闪新设定 → 输出连续降
  pump: [AT(S3.slow) + G + FLY, AT(S3.slow) + G + FLY + 1.5], dt: [AT(S3.slow) + G + FLY + 0.3, AT(S3.slow) + G + FLY + 1.5], // 泵转慢、温差回升
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)), // 每步从第几秒开始
  dur: BASE.dur,
};
// 自查 / Node 核对用：每段时间窗在第几步、首尾相接的两段
const WIN = { flow: S3.pump, hot: S3.hdr, sen: S3.up, up: S3.up, dn: S3.down, link: S3.down, vstep: S3.vfd, vfd: S3.vfd, set: S3.vfd, hz: S3.vfd, pump: S3.slow, dt: S3.slow };
export const FX3_CHECK = { steps, ACT, SAY, win: Object.fromEntries(Object.entries(WIN).map(([k, i]) => [k, [i, TL[k]]])), chain: [["sen", "up"], ["vfd", "set"], ["set", "hz"]] };
export const FX3_STEPS = SEC; // 回报用：每步几秒

// plan.fx（方式一的步骤表）；两种装法的 ways[i].fx 只换步骤表和那段说明（plan-library.js 的 useWay 合并）
export const fx3 = (text) => ({ ...BASE, text });
export const fx3Way = (way, text) => ({ steps: steps(way), text });

// 现在放到哪：没在放（全显示、不在 ③、不是本条）给 false
const playing = (LIB, M) => LIB.open && LIB.stage === 5 && LIB.fx && LIB.plan?.mode === M && LIB.fxT < TL.dur;
export const inSpan = (LIB, M, [a, b]) => playing(LIB, M) && LIB.fxT >= a && LIB.fxT < b;
// 这一刻镜头在哪个镜头名（a3.js 的 camNow：牌子按镜头收放）。没在放就是 null（a3.js 用这一块的镜头）
//   演示中读 plan-library.js 的 fxAim 算好的 LIB.fxCam（全局那段是全局镜头名 p3wide，不是 "@wide"，照 a4-fx.js）；最后一步没写镜头就是这一块的镜头
export function camAt(LIB, M) {
  if (!playing(LIB, M)) return null;
  if (LIB.fxCam) return LIB.fxCam;
  const P = LIB.plan, s = stepAt(P.fx, LIB.fxT), st = s && P.fx.steps[s.i];
  if (!st) return null;
  const c = st.cam ?? st.cams?.findLast?.(([at]) => s.t >= at)?.[1];
  return c && c !== WIDE ? c : P.stages?.[5]?.cam ?? null;
}

// ---------- 开发自查（console.warn，绝不 throw：自查出错不能把 13 条一起弄空） ----------
const warn3 = (code, msg, fix) => console.warn(`第 3 条 ③［${code}］：${msg}。改 plans/a3-fx.js 的 ${fix}，刷新 5202 再看`);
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
try { // ② 时间线：项数、每段落在本步里、首尾相接、485 光点窗口够长
  const { at } = TL, { win, chain } = FX3_CHECK;
  if (at.length !== BASE.steps.length + 1) warn3("FX3-TL", `TL.at ${at.length} 项，应该 ${BASE.steps.length + 1} 项`, "TL.at");
  for (const [k, [i, [a, b]]] of Object.entries(win)) if (!(a < b && a >= at[i] - 1e-9 && b <= at[i + 1] + 1e-9)) warn3("FX3-TL", `时间窗 ${k} [${a.toFixed(2)}, ${b.toFixed(2)}] 不在第 ${i + 1} 步 [${at[i].toFixed(2)}, ${at[i + 1].toFixed(2)}] 里`, "TL");
  for (const [p, q] of chain) if (Math.abs(TL[p][1] - TL[q][0]) > 1e-9) warn3("FX3-TL", `${p} 结束 ${TL[p][1].toFixed(2)} ≠ ${q} 开始 ${TL[q][0].toFixed(2)}，应该首尾相接`, "TL");
  if (!(TL.vfd[1] - TL.vfd[0] > 0.3)) warn3("FX3-TL", `485 光点窗口 ${(TL.vfd[1] - TL.vfd[0]).toFixed(2)} 秒，应该 > 0.3 秒`, "TL.vfd");
} catch (err) { console.warn("第 3 条 ③ 自查本身出错，跳过", err); }
