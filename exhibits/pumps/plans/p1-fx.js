// 04 方案库第 1 条「定频冷却泵加变频器」③ 节能效益的分步演示（2026-11-18 晚 bbx-04：照 01 第 3 条 plans/a3-fx.js 的做法写，04 自己的一份）。
// 通用部分（每步换讲解、飞镜头、开关柜门、点着翻、跳过 / 再放）在 plan-library.js + fx-steps.js；演示时下面的节能横条不出。
// 这个文件只放纯数据（只 import fx-steps.js / plan-fx-table.js，Node 里能直接 import 核对）：步骤表、时间线 TL（按步名取）、步名表 S1、这一刻镜头在哪（p1.js 的 camNow 用）、开发自查。
//   指引、光点、镜头、牌子都在 p1.js。
// 节能原理（表里原话，plan-fx-table.js）：「根据供回水温度，自动调节水泵频率，满足末端需求的同时，降低输配耗电」。
// 数据走向（p1.js 开头）：温度传感器（机房冷却供水、回水总管，冷却泵正上方）→ 485 信号线（接线）→ FQ24（方式一 配电室 5# 柜、方式二 5# 柜北边的新变频柜）
//   → FQ24 在现场自己按温差算（这一条没有 4G 产品：FQ24 没有 4G 口，产品清单里也没有 FQ31，所以不上云，不画云）→ 485 → 两台新加的变频器 → 冷却泵 1#、2#。
// 6 步，点着翻（照 01 第 3 条：问题 → 传感器量到什么 → 读数沿线到 FQ24 → 变频器调整单独一步 → 泵少出力 → 结果；01 第 3 条的「上云」「云下发」两步这里没有）。
//   时长（以 ACT 为准；FLY = 0.7 秒：镜头飞 0.6 秒、第 0.7 秒起动作；G = FLY + 2.0 = 2.7 秒：全局停 2 秒后飞到局部，局部从 G + FLY = 3.4 秒起变）：
//   1 机房的问题  全局 → 局部 p1pumps   ACT = G + FLY + 0.6 = 4.0 秒（≤ 5）：全局两块位置牌（冷却泵 50 Hz 满转、总管温差 2.5 ℃）；局部泵牌做气泡顶在两台泵上
//   2 温度传感器量供回水  局部 p1hdr   ACT = FLY + 1.1 = 1.8 秒（≤ 3）：温差牌放大，气泡指着两支传感器、传感器发浅蓝光，传感器名字牌换成读数
//   3 读数沿 485 线到 FQ24  全局 → 局部 p1oFq / p1vFq（开门）   ACT = G + FLY + 0.9 = 4.3 秒（≤ 5）
//     全局：传感器那两根 485 线亮起来、绿光点贴着线从总管跑到配电室（FLY ～ G − 0.4），两头位置牌；局部：FQ24 发浅蓝光，判断牌气泡顶在 FQ24 上（「温差小 → 降到 40 Hz」）
//   4 变频器调整  局部 p1oVfd / p1vVfd（两台变频器正面，开门）   ACT = FLY + 2.3 = 3.0 秒（≤ 3）
//     FLY ～ FLY + 0.6：485 光点 FQ24 → 两台变频器；FLY + 0.6 ～ + 1.0：变频器屏幕闪两下「40.00」（收到新的设定）；
//     FLY + 1.0 ～ + 2.3：屏幕上输出频率按减速时间从 50.00 连续降到 40.00；牌子气泡顶在两台变频器上「设定 40 Hz · 输出 xx Hz ↓」
//   5 水泵少出力  全局 → 局部 p1pumps   ACT = G + FLY + 1.5 = 4.9 秒（≤ 5）
//     全局：两头位置牌「B1 配电室｜变频器降到 40 Hz」「B1 机房 · 冷却泵｜跟着转慢」，不画光点（走的是电）；局部：泵转慢、合计 11 → 9.9 kW 滚 1.5 秒，温差 2.5 → 4.5 ℃ 晚 0.3 秒起
//   6 结果  回全显示   ACT = FLY = 0.7 秒
// 数字全用 p1.js 原来的（50 → 40 Hz、温差 2.5 → 4.5 ℃、供水 32 ℃、合计 11 → 9.9 kW），都是教学示意，不是实测。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[1];
const FLY = PACE.fly;
const WIDE = "@wide"; // 全局镜头（plan-library.js 的 fxCam 换成 P.wide = p1wide）
const G = FLY + 2.0; // 全局段停 2 秒（照 01）
const ACT = [G + FLY + 0.6, FLY + 1.1, G + FLY + 0.9, FLY + 2.3, G + FLY + 1.5, FLY];
const SAY = {
  old: ["冷却泵 1#、2# 定频，一直 50 Hz 满转；冷却水供回水温差只有 2.5 ℃，水送多了",
    "两支温度传感器量供回水：供 32 ℃、回 34.5 ℃，温差只有 2.5 ℃",
    "读数沿 485 信号线（接线）送到 5# 柜里的 FQ24：温差小，该降频了",
    "FQ24 经 485 把两台变频器的设定改成 40 Hz，变频器按减速时间把输出慢慢降下来",
    "变频器降到 40 Hz，冷却泵跟着转慢：温差回到 4.5 ℃，两台泵合计 11 → 9.9 kW",
    `${F.short}节能约 ${F.N}%：按供回水温差自动调频，不多送水`],
};
SAY.new = SAY.old.map((s, i) => (i === 2 ? "读数沿 485 信号线（接线）送到新变频柜里的 FQ24：温差小，该降频了" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a))); // 两种装法每步一样长
const CAB = { old: { fq: "p1oFq", vfd: "p1oVfd", doors: ["cab5"] }, new: { fq: "p1vFq", vfd: "p1vVfd", doors: ["vfdc"] } };
const steps = (way) => [
  { t: SEC[0], act: ACT[0], say: SAY[way][0], cams: [[0, WIDE], [G, "p1pumps"]], doors: [] },
  { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: "p1hdr", doors: [] },
  { t: SEC[2], act: ACT[2], say: SAY[way][2], cams: [[0, WIDE], [G, CAB[way].fq]], doors: CAB[way].doors }, // 机房总管 → 配电室：跨地方，先全局看线
  { t: SEC[3], act: ACT[3], say: SAY[way][3], cam: CAB[way].vfd, doors: CAB[way].doors }, // 同一个柜子里：直接拉近到两台变频器正面，不先看全局
  { t: SEC[4], act: ACT[4], say: SAY[way][4], cams: [[0, WIDE], [G, "p1pumps"]], doors: [] }, // 配电室 → 机房：换地方，先全局
  { t: SEC[5], act: ACT[5], say: SAY[way][5] },
];
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
// 步名（p1.js 按名字取，不按步号）
export const S1 = { pump: 0, hdr: 1, wire: 2, vfd: 3, slow: 4, end: 5 };
// 整段时间线（LIB.fxT 秒），p1.js 的 tick 和牌子读这里
export const TL = {
  g: G, fly: FLY,
  hot: [AT(S1.hdr) + FLY, AT(S1.wire)], // 第 2 步：温差牌放大、传感器发光
  sen: [AT(S1.wire) + FLY, AT(S1.wire) + G - 0.4], // 第 3 步全局：总管传感器 → FQ24（绿，485，贴着线跑）
  judge: [AT(S1.wire) + G, AT(S1.vfd)], // 第 3 步局部：FQ24 判断牌
  vstep: [AT(S1.vfd), AT(S1.slow)], // 第 4 步整步：看两台变频器
  vfd: [AT(S1.vfd) + FLY, AT(S1.vfd) + FLY + 0.6], set: [AT(S1.vfd) + FLY + 0.6, AT(S1.vfd) + FLY + 1.0], hz: [AT(S1.vfd) + FLY + 1.0, AT(S1.vfd) + FLY + 2.3], // 485 光点 → 屏幕闪新设定 → 输出连续降
  pump: [AT(S1.slow) + G + FLY, AT(S1.slow) + G + FLY + 1.5], dt: [AT(S1.slow) + G + FLY + 0.3, AT(S1.slow) + G + FLY + 1.5], // 泵转慢、温差回升
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)), // 每步从第几秒开始
  dur: BASE.dur,
};
// 自查 / Node 核对用：每段时间窗在第几步、首尾相接的两段
const WIN = { hot: S1.hdr, sen: S1.wire, judge: S1.wire, vstep: S1.vfd, vfd: S1.vfd, set: S1.vfd, hz: S1.vfd, pump: S1.slow, dt: S1.slow };
export const FX1_CHECK = { steps, ACT, SAY, win: Object.fromEntries(Object.entries(WIN).map(([k, i]) => [k, [i, TL[k]]])), chain: [["vfd", "set"], ["set", "hz"]] };
export const FX1_STEPS = SEC; // 回报用：每步几秒

// plan.fx（方式一的步骤表）；两种装法的 ways[i].fx 只换步骤表和那段说明（plan-library.js 的 useWay 合并）
export const fx1 = (text) => ({ ...BASE, text });
export const fx1Way = (way, text) => ({ steps: steps(way), text });

// 现在放到哪：没在放（全显示、不在 ③、不是本条）给 false
const playing = (LIB, M) => LIB.open && LIB.stage === 5 && LIB.fx && LIB.plan?.mode === M && LIB.fxT < TL.dur;
export const inSpan = (LIB, M, [a, b]) => playing(LIB, M) && LIB.fxT >= a && LIB.fxT < b;
// 这一刻镜头在哪个镜头名（p1.js 的 camNow：牌子按镜头收放）。没在放就是 null（p1.js 用这一块的镜头）
//   演示中读 plan-library.js 的 fxAim 算好的 LIB.fxCam（全局那段是全局镜头名 p1wide，不是 "@wide"）；最后一步没写镜头就是这一块的镜头
export function camAt(LIB, M) {
  if (!playing(LIB, M)) return null;
  if (LIB.fxCam) return LIB.fxCam;
  const P = LIB.plan, s = stepAt(P.fx, LIB.fxT), st = s && P.fx.steps[s.i];
  if (!st) return null;
  const c = st.cam ?? st.cams?.findLast?.(([at]) => s.t >= at)?.[1];
  return c && c !== WIDE ? c : P.stages?.[5]?.cam ?? null;
}

// ---------- 开发自查（console.warn，绝不 throw：自查出错不能把整个场景弄空） ----------
const warn1 = (code, msg, fix) => console.warn(`第 1 条 ③［${code}］：${msg}。改 plans/p1-fx.js 的 ${fix}，刷新 5204 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try { // ① 原始表：条数、t / act、时长上限、讲解字数
  const o = steps("old"), n = steps("new");
  if (o.length !== n.length || ACT.length !== o.length || SAY.old.length !== o.length || SAY.new.length !== o.length)
    warn1("FX1-STEPS", `方式一 ${o.length} 步 / 方式二 ${n.length} 步 / ACT ${ACT.length} 项 / 讲解 ${SAY.old.length}、${SAY.new.length} 句，应该一样`, "steps() / ACT / SAY");
  o.forEach((s, i) => {
    if (![s.t, s.act].every(Number.isFinite) || s.t !== n[i]?.t || s.act !== n[i]?.act) warn1("FX1-STEPS", `第 ${i + 1} 步 t / act 不是数，或两种装法不一样`, "steps()");
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn1("FX1-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    for (const x of [s.say, n[i]?.say]) if (len(x) > 50) warn1("FX1-SAY", `第 ${i + 1} 步讲解 ${len(x)} 字，应该 ≤ 50 字`, "SAY");
  });
  if (Object.keys(S1).length !== o.length) warn1("FX1-STEPS", `步名表 ${Object.keys(S1).length} 个，步骤 ${o.length} 步，应该一样`, "S1");
} catch (err) { console.warn("第 1 条 ③ 自查本身出错，跳过", err); }
try { // ② 时间线：项数、每段落在本步里、首尾相接、485 光点窗口够长
  const { at } = TL, { win, chain } = FX1_CHECK;
  if (at.length !== BASE.steps.length + 1) warn1("FX1-TL", `TL.at ${at.length} 项，应该 ${BASE.steps.length + 1} 项`, "TL.at");
  for (const [k, [i, [a, b]]] of Object.entries(win)) if (!(a < b && a >= at[i] - 1e-9 && b <= at[i + 1] + 1e-9)) warn1("FX1-TL", `时间窗 ${k} [${a.toFixed(2)}, ${b.toFixed(2)}] 不在第 ${i + 1} 步 [${at[i].toFixed(2)}, ${at[i + 1].toFixed(2)}] 里`, "TL");
  for (const [p, q] of chain) if (Math.abs(TL[p][1] - TL[q][0]) > 1e-9) warn1("FX1-TL", `${p} 结束 ${TL[p][1].toFixed(2)} ≠ ${q} 开始 ${TL[q][0].toFixed(2)}，应该首尾相接`, "TL");
  if (!(TL.vfd[1] - TL.vfd[0] > 0.3)) warn1("FX1-TL", `485 光点窗口 ${(TL.vfd[1] - TL.vfd[0]).toFixed(2)} 秒，应该 > 0.3 秒`, "TL.vfd");
  if (!(TL.sen[1] - TL.sen[0] > 0.8)) warn1("FX1-TL", `传感器 → FQ24 光点窗口 ${(TL.sen[1] - TL.sen[0]).toFixed(2)} 秒，应该 > 0.8 秒（线长，跑太快看不清）`, "TL.sen");
} catch (err) { console.warn("第 1 条 ③ 自查本身出错，跳过", err); }
