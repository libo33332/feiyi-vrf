// 方案库第 4 条「主机 + 已有变频器 + 室内温度计」③ 节能效益的分步演示（2026-11-16 16:0x 用户：「开始改造第四个小场景的节能效益」；
//   2026-11-17 晚用户：「参考第二个小场景的流程和要求，去完善修改 1，3，4」「一定按照小方案的 2 场景来」，照第 2 条 a2-fx.js 改：全局停 2 秒、一步只走一跳、牌子先写位置）。
// 通用部分在 plan-library.js + fx-steps.js；演示时左上角对比条、下面的节能横条都不出。
// 这个文件只放纯数据（只 import fx-steps.js / plan-fx-table.js，Node 里能直接 import 核对）：步骤表、时间线 TL（按步名取）、步名表 S4、这一刻镜头在哪（a4.js 的 camNow 用）、开发自查。
//   三维件、牌子、指引、光点都在 a4.js（巡看六站那套原来就在那里）。全局镜头读 fx.wide0 = a4.js 的 a4fxwide。
// 表里两句节能原理：第 3、4、5 步讲第 1 句（管主机），第 6、7 步讲第 2 句（管水泵）。
// 9 步，点着翻（11-18 下午照第 3 条在第 6、7 步之间加「变频器调整」，下面第 6 步以后的说明按旧的 8 步写，以代码为准）。时长（以代码里的 ACT 为准；FLY = 0.7 秒：镜头飞 0.6 秒、第 0.7 秒起动作；G = FLY + 2.0 = 2.7 秒：全局停 2 秒后飞到局部，局部从 G + FLY = 3.4 秒起变）：
//   1 原有集控按固定设定跑  全局 → 局部 a4fx5   ACT = G + FLY + 0.6 = 4.0 秒（≤ 5）
//     全局：配电室原有集控箱 →（黄点，FLY ～ G − 0.7）→ 1# 主机、冷冻泵，两头位置牌；局部：出水 7 ℃、50 Hz、温差 2.5 ℃ 三块牌，箭头指到屏幕、泵、总管
//   2 4# 柜门两个旋钮打到「飞奕」  全局 → 局部 a4knob   ACT = G + FLY + 1.3 = 4.7 秒（≤ 5）
//     全局：两头位置牌（机房主机、冷冻泵 / 配电室 4# 柜），不画光点（只是换地方）；局部：镜头到位（G + FLY）起旋钮亮圈脉动，G + FLY + 0.6 起 0.7 秒打到「飞奕」
//   3 客房温度上云  整步全局   ACT = FLY + 1.6 = 2.3 秒（≤ 3）：两间客房实测牌 → 蓝点 → 云（FLY ～ FLY + 0.9），云旁牌 FLY + 0.6 起
//   4 云下发给 W01P  全局 → 局部 a4fxchl / a4fxchl2（开门）   ACT = G + FLY + 1.6 = 5.0 秒（≤ 5）
//     全局：橙点 云 → 天线（FLY ～ G − 0.7）；局部：485 光点 W01P → WTEE → 主控板 0.6 秒，到了出水 7 → 9 ℃ 一格（0.5 ℃）一格变 1.0 秒；指令牌箭头指到 W01P
//   5 主机少出力  局部 a4fxeff / a4fxeffb   ACT = FLY + 1.5 = 2.2 秒（≤ 3）：W01P → 柜旁效果牌，负荷 60 → 52 %、功率 168 → 147 kW 一起滚 1.5 秒
//   6 管水泵  全局 → 局部 a4q4w5 / a4link5（11-18 方式一另起 a4q4w5：退远一点、框进变频器液晶屏；a4q4w 留给 ④ 接 485）   ACT = G + FLY + 1.6 = 5.0 秒（≤ 5）
//     全局：总管温度传感器 →（绿点，485，FLY ～ G − 0.7）→ 配电室 FQ24（这一路不上云，a4.js 开头）；局部：485 光点 FQ24 → 变频器 0.6 秒，到了 50 → 40 Hz 一格格降 1.0 秒
//   7 冷冻泵转慢  全局 → 局部 a4pump5   ACT = G + FLY + 1.5 = 4.9 秒（≤ 5）
//     全局：两头位置牌「B1 配电室｜FQ24 让变频器降到 40 Hz」→（箭头）→「B1 机房 · 冷冻泵｜跟着转慢」，不画光点（走的是电）；
//     局部：泵转慢、合计 30 → 21 kW 滚 1.5 秒，温差 2.5 → 4.5 ℃ 晚 0.3 秒起；泵旁效果牌箭头指到泵
//   8 结果  回全显示（stages[5].cam = a4pump5，框进冷站合计牌）   ACT = FLY = 0.7 秒；冷站合计 198 → 168 kW 只在这一步和全显示出
// 11-17 晚起原来的第 6 步「冷冻站一起少出力」取消：主机的滚动并进第 5 步，水泵的滚动并进第 7 步。
// 全显示：云收起（a4.js 按镜头开关）；留指令牌、主机效果牌（kw5）、泵旁效果牌（pumpTag）、冷站合计牌；全局位置牌收起。
// 数字全用 a4.js 原来的（出水 7 → 9 ℃、负荷 → 52 %、冷冻泵 50 → 40 Hz、合计 30 → 21 kW、主机 168 → 147 kW、冷站合计 198 → 168 kW、客房 24.5 ℃、温差 2.5 → 4.5 ℃），都是示意。
//   这一条没有 FQ31：温度传感器的 485 线接 FQ24「下行」口（a4.js 现在的接法，④ 讲解和 ② ③ 的牌子都这么写），所以第 6 步是「传感器 → FQ24 → 变频器」，不上云。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[4];
const FLY = PACE.fly; // 每步（和一步里换镜头）第几秒起动作：镜头先飞到位
const WIDE = "@wide"; // 全局镜头（plan-library.js 的 fxCam 换成 P.wide / fx.wide0）
const G = FLY + 2.0; // 全局停 2 秒（照 a2-fx.js），第 G 秒起飞到局部；只在这个文件里用，不导出（a4.js 已有一个 G 组）
const DOT_SPEED = 1.15; // 光点一趟 1 / 1.15 ≈ 0.87 秒（signals.js 的 link）
// 11-18 下午照第 3 条拆出「变频器调整」一步（原来第 6 步 485 下发、一格格降挤在局部末尾 1.6 秒）：第 6 步只讲「传感器经 485 线 → FQ24」，第 7 步看两台变频器
const ACT = [G + FLY + 0.6, G + FLY + 1.3, FLY + 1.6, G + FLY + 1.6, FLY + 1.5, G + FLY + 0.9, FLY + 2.3, G + FLY + 1.5, FLY];
// 讲解句（第 3～5 步对上原理第 1 句「管主机」，第 6、7 步对上第 2 句「管水泵」）
const SAY_OLD = [
  "原有集控箱按固定设定跑：主机常年出 7 ℃ 水，冷冻泵一直 50 Hz 满转，冷量多供、水也多送",
  "4# 柜门两个旋钮打到「飞奕」：飞奕接管，原有集控箱保留做备用，打回本地就回到原来的控制方式",
  "管主机：两间客房的温度经 4G 上云，都够凉了，云平台算出来「出水可以调高」",
  "云平台把指令发给 W01P：经 485 告诉主控板，出水设定从 7 ℃ 调到 9 ℃",
  "W01P 把出水调到 9 ℃，主机少出力：负荷 60 % → 52 %，功率 168 → 147 kW",
  "管水泵：温度传感器经 485 线把温差送到 FQ24，温差只有 2.5 ℃，FQ24 决定降到 40 Hz",
  "FQ24 经 485 把两台变频器的设定改成 40 Hz，变频器按减速时间把输出慢慢降下来",
  "冷冻泵跟着转慢：供回水温差回升到 4.5 ℃，两台泵 30 → 21 kW",
  `${F.short}节能约 ${F.N}%：主机按最难凉那间客房的温度调出水，水泵按温差调频`, // 11-17 晚：去掉「最不利房间」这类行话（C10）
];
const SAY_NEW = SAY_OLD.map((s, i) => (i === 3 ? "云平台把指令发给飞奕箱里的 W01P：经 485 告诉主控板，出水调到 9 ℃"
  : i === 5 ? "管水泵：温度传感器经 485 线把温差送到飞奕箱里的 FQ24，温差偏小，决定降到 40 Hz" : s));
// 两种装法各步秒数要一样（dur 用方式一的，fx-steps.js）：按两种讲解里长的那句算
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY_OLD[i], a), stepLen(SAY_NEW[i], a)));
// doors：这一步一开始开哪扇门（和 a4.js 的 DOORS_AT 一致；一步里换镜头时 a4.js 的 tick 按镜头再开关）
const steps = (way) => {
  const say = way === "new" ? SAY_NEW : SAY_OLD;
  return [
    { t: SEC[0], act: ACT[0], say: say[0], cams: [[0, WIDE], [G, "a4fx5"]] },
    { t: SEC[1], act: ACT[1], say: say[1], cams: [[0, WIDE], [G, "a4knob"]] }, // 机房 → 配电室：换地方，先全局（11-17 晚）
    { t: SEC[2], act: ACT[2], say: say[2], cam: WIDE }, // 客房 → 楼外的云：跨地方，整步全局
    { t: SEC[3], act: ACT[3], say: say[3], cams: [[0, WIDE], [G, way === "new" ? "a4fxchl2" : "a4fxchl"]] },
    { t: SEC[4], act: ACT[4], say: say[4], cam: way === "new" ? "a4fxeffb" : "a4fxeff" }, // 柜门开着看得见 W01P，柜旁效果牌
    { t: SEC[5], act: ACT[5], say: say[5], cams: [[0, WIDE], [G, way === "new" ? "a4link5" : "a4q4w5"]], doors: way === "new" ? ["pbox", "duty4"] : ["duty4"] },
    { t: SEC[6], act: ACT[6], say: say[6], cam: "a4vfdFx", doors: ["duty4"] }, // 同在 4# 柜：拉近到两台变频器正面，不先看全局（照第 3 条 p3vfdFx）
    { t: SEC[7], act: ACT[7], say: say[7], cams: [[0, WIDE], [G, "a4pump5"]] }, // 配电室 → 机房：换地方，先全局
    { t: SEC[8], act: ACT[8], say: say[8] },
  ];
};
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
// 步名（a4.js 按名字取，不按步号）
export const S4 = { ddc: 0, knob: 1, up: 2, down: 3, eff: 4, pump: 5, vfd: 6, slow: 7, end: 8 };
// 整段时间线（LIB.fxT 秒），a4.js 的 tick 和牌子读这里
export const TL = {
  dotSpeed: DOT_SPEED, // 光点快慢（a4.js、a1-box.js 的下发线）
  ddc: [AT(S4.ddc) + FLY, AT(S4.ddc) + G - 0.7], // 第 1 步全局：原有集控箱 → 1# 主机、冷冻泵（黄）
  knobOn: AT(S4.knob) + G + FLY, // 第 2 步：镜头到位，旋钮亮圈开始脉动（原来的 TL.at[1] + TL.land）
  sw: [AT(S4.knob) + G + FLY + 0.6, AT(S4.knob) + G + FLY + 1.3], // 旋钮从「本地」转到「飞奕」
  room: AT(S4.up) + FLY + 0.1, up: [AT(S4.up) + FLY, AT(S4.up) + FLY + 0.9], say: AT(S4.up) + FLY + 0.6, // 第 3 步：客房实测牌、蓝点上云、云旁牌
  dn: [AT(S4.down) + FLY, AT(S4.down) + G - 0.7], // 第 4 步全局：云 → 天线（橙）
  hand: [AT(S4.down) + G + FLY, AT(S4.down) + G + FLY + 0.6], set: [AT(S4.down) + G + FLY + 0.6, AT(S4.down) + G + FLY + 1.6], // 485 光点 → 出水一格格变（首尾相接）
  roll: [AT(S4.eff) + FLY, AT(S4.eff) + FLY + 1.5], // 第 5 步：负荷、主机功率一起滚
  wire: [AT(S4.pump) + FLY, AT(S4.pump) + G - 0.7], // 第 6 步全局：温度读数沿两根 485 线从总管跑到配电室（线亮起来，不再画飞过去的弧线；11-18 照第 3 条）
  sen5: [AT(S4.pump) + G + FLY, AT(S4.pump) + G + FLY + 0.5], // 第 6 步局部：读数从柜顶 / 箱顶进来跑到 FQ24，到了牌子换成「FQ24 → 变频器 降到 40 Hz」
  vstep: [AT(S4.vfd), AT(S4.slow)], // 第 7 步整步：看两台变频器
  vfd: [AT(S4.vfd) + FLY, AT(S4.vfd) + FLY + 0.6], vset: [AT(S4.vfd) + FLY + 0.6, AT(S4.vfd) + FLY + 1.0], hz: [AT(S4.vfd) + FLY + 1.0, AT(S4.vfd) + FLY + 2.3], // 485 光点 → 屏幕闪新设定 → 输出连续降
  pump: [AT(S4.slow) + G + FLY, AT(S4.slow) + G + FLY + 1.5], dt: [AT(S4.slow) + G + FLY + 0.3, AT(S4.slow) + G + FLY + 1.5], // 第 7 步：泵转慢、温差回升
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)), // 每步从第几秒开始（a4.js 的指引、全局牌子用）
  dur: BASE.dur,
};
// 自查 / Node 核对用：每段时间窗在第几步、首尾相接的两段
const WIN = { ddc: S4.ddc, sw: S4.knob, up: S4.up, dn: S4.down, hand: S4.down, set: S4.down, roll: S4.eff, wire: S4.pump, sen5: S4.pump, vstep: S4.vfd, vfd: S4.vfd, vset: S4.vfd, hz: S4.vfd, pump: S4.slow, dt: S4.slow };
export const FX4_CHECK = { steps, ACT, SAY: { old: SAY_OLD, new: SAY_NEW }, win: Object.fromEntries(Object.entries(WIN).map(([k, i]) => [k, [i, TL[k]]])), chain: [["hand", "set"], ["vfd", "vset"], ["vset", "hz"]] };
export const FX4_STEPS = SEC; // 回报用：每步几秒
export const FX4_SAY = SAY_OLD;
// 全显示的讲解：表里两句节能原理（11-17 起按原话缩写）都放上，中间用分号隔开（原来用空格接，读成「…滞后性 2、根据…」连在一起）
export const FX4_HOME_SAY = F.why.join("；");

// plan.fx（方式一的步骤表 + 放完的屏幕 + 全局镜头）；方式二的 ways[1].fx 只换步骤表（plan-library.js 的 useWay 合并）
export const fx4 = (text, screen) => ({ ...BASE, wide0: "a4fxwide", text, screen });
export const fx4Way = (way) => ({ steps: steps(way) });

const playing = (LIB, M) => LIB.open && LIB.stage === 5 && LIB.fx && LIB.plan?.mode === M && LIB.fxT < TL.dur;
export const inSpan = (LIB, M, [a, b]) => playing(LIB, M) && LIB.fxT >= a && LIB.fxT < b;
// 这一刻镜头在哪个镜头名（a4.js 的 camNow：牌子、柜门按镜头收放）。没在放就是 null（a4.js 用这一块的镜头）
//   演示中读 plan-library.js 的 fxAim 算好的 LIB.fxCam（全局那段是全局镜头名，不是 "@wide"）；最后一步没写镜头（LIB.fxCam 是 null）就是这一块的镜头
export function camAt(LIB, M) {
  if (!playing(LIB, M)) return null;
  if (LIB.fxCam) return LIB.fxCam;
  const P = LIB.plan, s = stepAt(P.fx, LIB.fxT), st = s && P.fx.steps[s.i];
  if (!st) return null;
  const c = st.cam ?? st.cams?.findLast?.(([at]) => s.t >= at)?.[1];
  return c && c !== WIDE ? c : P.stages?.[5]?.cam ?? null;
}

// ---------- 开发自查（console.warn，绝不 throw：自查出错不能把 13 条一起弄空） ----------
const warn4 = (code, msg, fix) => console.warn(`第 4 条 ③［${code}］：${msg}。改 plans/a4-fx.js 的 ${fix}，刷新 5202 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try { // ① 原始表：条数、t / act、时长上限、讲解字数
  const o = steps("old"), n = steps("new");
  if (o.length !== n.length || ACT.length !== o.length || SAY_OLD.length !== o.length || SAY_NEW.length !== o.length)
    warn4("FX4-STEPS", `方式一 ${o.length} 步 / 方式二 ${n.length} 步 / ACT ${ACT.length} 项 / 讲解 ${SAY_OLD.length}、${SAY_NEW.length} 句，应该一样`, "steps() / ACT / SAY_OLD / SAY_NEW");
  o.forEach((s, i) => {
    if (![s.t, s.act].every(Number.isFinite) || s.t !== n[i]?.t || s.act !== n[i]?.act) warn4("FX4-STEPS", `第 ${i + 1} 步 t / act 不是数，或两种装法不一样`, "steps()");
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn4("FX4-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    for (const x of [s.say, n[i]?.say]) if (len(x) > 50) warn4("FX4-SAY", `第 ${i + 1} 步讲解 ${len(x)} 字，应该 ≤ 50 字`, "SAY_OLD / SAY_NEW");
  });
  if (Object.keys(S4).length !== o.length) warn4("FX4-STEPS", `步名表 ${Object.keys(S4).length} 个，步骤 ${o.length} 步，应该一样`, "S4");
} catch (err) { console.warn("第 4 条 ③ 自查本身出错，跳过", err); }
try { // ② 时间线：项数、每段落在本步里、首尾相接
  const { at } = TL, { win, chain } = FX4_CHECK;
  if (at.length !== BASE.steps.length + 1) warn4("FX4-TL", `TL.at ${at.length} 项，应该 ${BASE.steps.length + 1} 项`, "TL.at");
  for (const [k, [i, [a, b]]] of Object.entries(win)) if (!(a < b && a >= at[i] - 1e-9 && b <= at[i + 1] + 1e-9)) warn4("FX4-TL", `时间窗 ${k} [${a.toFixed(2)}, ${b.toFixed(2)}] 不在第 ${i + 1} 步 [${at[i].toFixed(2)}, ${at[i + 1].toFixed(2)}] 里`, "TL");
  for (const [p, q] of chain) if (Math.abs(TL[p][1] - TL[q][0]) > 1e-9) warn4("FX4-TL", `${p} 结束 ${TL[p][1].toFixed(2)} ≠ ${q} 开始 ${TL[q][0].toFixed(2)}，应该首尾相接`, "TL");
} catch (err) { console.warn("第 4 条 ③ 自查本身出错，跳过", err); }
