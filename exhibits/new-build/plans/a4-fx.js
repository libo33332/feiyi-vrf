// 方案库第 4 条「主机 + 已有变频器 + 室内温度计」③ 节能效益的分步演示（2026-11-16 16:0x 用户：「开始改造第四个小场景的节能效益」，照第 1～3 条：
//   一进 ③ 全显示，点「▶ 演示原理」才放分步讲解，点着翻：放到每步的 act 停住等点下一步）。
// 节奏（11-17 用户：有变化的步骤节奏加快，不然没等到变化就点了下一步；fx-steps.js 的 PACE）：镜头飞 0.6 秒、第 0.7 秒起就动作，单个变化 ≤ 1.5 秒，
//   只看局部的步 3 秒内做完。演示时左上角对比条、下面的节能横条都不出（plan-library.js）。
// 全局 / 局部（11-17 用户：「不能只局部的跳转，还得考虑到全局的视角，结合着」，统一标准见 plan-library.js 的 fxCam）：第 1 步、信号跨地方走的第 3 步
//   （客房 → 云 → 机房）、第 4 步（机房总管 → 配电室 FQ24）先全局（"@wide"）停 1.5 秒：只挂这一步起点、终点两头的位置牌，中间一根弧线的光点在这段里走完；
//   再 0.6 秒飞到局部，局部的变化马上开始，全局加局部 5 秒内做完。第 2 步（配电室旋钮）、第 5 步（机房水泵）、第 6 步（主机 + 水泵）只看局部。
//   全局镜头读方案顶层 P.wide（④ 安装同一个，bbx-bottom-2 补），没补以前用 a4.js 的 a4fxwide（fx.wide0）。a4.js 按 LIB.fxCam（camAt）收放牌子、开关柜门
// 通用部分在 plan-library.js + fx-steps.js；第 4 条原来就有一整套 ③ 动画（巡看六站，三维件、牌子都在 a4.js 里），这里只管：步骤表、时间线 TL、这一刻镜头在哪一步（a4.js 的 camNow 用）。
// 表里两句节能原理：第 3 步讲第 1 句（管主机），第 4 步讲第 2 句（管水泵），原话去掉开头的「1、」「2、」。
// 7 步（11-17 起原来第 4 步拆成 FQ24 → 变频器、冷冻泵转慢两步）：
//   1 先讲问题：全局里 B1 配电室原有集控箱 →（黄色光点）→ 1# 主机、冷冻泵，两头位置牌；再拉近 1# 主机和冷冻泵（a4fx5）：
//     主机出水 7 ℃ 常年不调，冷冻泵 50 Hz 满转、温差 2.5 ℃（第 3.5 秒做完）
//   2 飞奕接管：4# 柜门（a4knob）两个「本地 / 飞奕」旋钮亮圈脉动 0.6 秒、0.7 秒打到「飞奕」（第 2.0 秒做完）
//   3 第 1 句 · 管主机：全局里客房实测牌（起点）→ 蓝点上云、云旁出牌 → 橙点下发 → 主机柜那头的牌（终点）；再拉近主机柜门（方式一 a4fxchl / 方式二 a4fxchl2）：
//     485 光点 W01P → WTEE → 主控板（0.8 秒），出水设定 7 ℃ 一格（0.5 ℃）一格到 9 ℃（1 秒），门上屏幕跟着变（第 4.3 秒做完）
//   4 第 2 句 · 管水泵：全局里机房冷冻水总管的温度传感器（起点）→ 绿色光点 → 配电室 FQ24（终点）；再拉近 4# 柜里（方式一 a4q4w / 方式二 a4link5）：
//     读数进 FQ24、FQ24 → 变频器，变频器屏幕 50.00 一格（1 Hz）一格降到 40.00（1 秒，第 4.6 秒做完）
//   5 冷冻泵跟着转慢（a4pump5）：冷冻泵 50 → 40 Hz，温差 2.5 → 4.5 ℃（1.5 秒，第 2.2 秒做完）
//   6 冷站一起少出力：回到主机 + 水泵（a4fx5z），主机 168 → 147 kW、负荷 60 → 52 %、冷冻泵合计 30 → 21 kW 一起滚 1.5 秒，出「冷站合计 198 → 168 kW ↓ 约 15%」（第 2.6 秒）
//   7 落到结果：回到全显示（stages[5].cam = a4pump5：水泵、温差、冷站合计那块牌）；原来「冷站节能 15%」小牌亮一下，11-17 演示时横条收起，不亮
// 数字全用 a4.js 原来的（出水 7 → 9 ℃、负荷 → 52 %、冷冻泵 50 → 40 Hz、合计 30 → 21 kW、主机 168 → 147 kW、冷站合计 198 → 168 kW、客房 24.5 ℃、温差 2.5 → 4.5 ℃），都是示意。
//   这一条没有 FQ31：温度传感器的线接 FQ24（a4.js 原来的画法，接法待核），所以第 4 步是「传感器 → FQ24 → 变频器」，不上云。
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";
import { FX_TABLE } from "../plan-fx-table.js";

const F = FX_TABLE[4];
const FLY = PACE.fly; // 每步（和一步里换镜头）第几秒起动作：镜头先飞到位
const WIDE = "@wide"; // 全局镜头（plan-library.js 的 fxCam 换成 P.wide / fx.wide0）
const G = FLY + 1.5; // 第 1、3、4 步：全局停 1.5 秒（镜头飞过去以后），第 G 秒起飞到局部；局部的变化从 G + FLY 起
const DOT_SPEED = 1.1; // 光点一趟 1 / 1.1 ≈ 0.9 秒（signals.js 的 link；11-16 放慢到 0.22～0.3 时一趟三四秒，11-17 用户嫌慢）
const why = (i) => F.why[i].replace(/^\d、/, "");
// 第 1 步全局：原有集控箱 → 1# 主机、冷冻泵（黄色，和主机屏幕「控制权 原有集控」同色）
const DDC = [FLY, G + 0.2];
// 第 2 步：两个「本地 / 飞奕」旋钮镜头一到就亮圈脉动（a4.js 的 knobHL3），第 FLY + 0.6 秒起 0.7 秒从「本地」转到「飞奕」，转完「飞奕」挡位字亮
//   （11-17 用户：「这按钮变化，最好加一个高亮，人眼能够抓到」）
const SW = [FLY + 0.6, FLY + 1.3];
// 第 3 步（这一步里的秒）：全局里客房实测牌 → 蓝点上云 → 云旁出牌 → 橙点下发（一直落到拉近主机柜门以后 0.3 秒）；局部 485 光点 → 出水一格一格
const ROOM = FLY + 0.1, UP = [FLY, FLY + 0.9], SAY_AT = FLY + 0.6, DN = [FLY + 0.6, G + FLY + 0.3];
const HAND = [G + FLY, G + FLY + 0.8], SET = [G + FLY + 0.4, G + FLY + 1.4];
// 第 4 步：全局里总管温度传感器 → FQ24（绿色，485）；局部 读数进 FQ24 → FQ24 → 变频器、变频器一格一格降到 40 Hz，停在这里（镜头在 FQ24 和变频器）
// 第 5 步：冷冻泵转慢、温差回升（11-17 大脑走查：原来第 4 步后半镜头转到水泵、停在水泵，讲解说的 FQ24 不在画面里，拆成两步）
const WIRE = [FLY, G + 0.2], SENS = [G + FLY, G + FLY + 0.5], VFD = [G + FLY + 0.5, G + FLY + 1.1], HZ = [G + FLY + 0.7, G + FLY + 1.7];
const PUMP = [FLY, FLY + 1.5], DT = [FLY + 0.3, FLY + 1.5];
// 第 6 步：主机、负荷、水泵功率一起滚，滚完出冷站合计
const ROLL = [FLY, FLY + 1.5];
// 每步动作在这一步第几秒做完（点着翻：放到这里停住，等点下一步）
const ACT = [G + FLY + 0.6, SW[1], SET[1], HZ[1], DT[1], ROLL[1] + 0.4, FLY];
// 第 3、4 步写清谁把什么传给谁（11-16 第二轮互查：原来照抄节能原理两句原话，没说数据怎么走，第 1～3 条对应那步都写了）；前面「管主机 / 管水泵」对上原理的两句
const SAY_OLD = [
  "原有集控箱按固定设定跑：主机常年出 7 ℃ 水，冷冻泵一直 50 Hz 满转，冷量多供、水也多送",
  "4# 柜门两个旋钮打到「飞奕」：飞奕接管，原有集控箱保留做备用，打回本地就回到原来的控制方式",
  "管主机：客房温度经 4G 上云，云平台发给 W01P，经 485 把出水 7 ℃ 调到 9 ℃",
  "管水泵：温度传感器 → FQ24，温差偏小，FQ24 经 485 让变频器降到 40 Hz",
  "冷冻泵跟着转慢：供回水温差回升到 4.5 ℃，两台泵 30 → 21 kW",
  "冷站一起少出力：主机 168 → 147 kW、冷冻泵 30 → 21 kW，合计 198 → 168 kW",
  `${F.short}节能约 ${F.N}%：主机按最不利房间供冷，水泵按温差调频`,
];
const SAY_NEW = SAY_OLD.map((s, i) => (i === 2 ? "管主机：客房温度上云，云平台发给飞奕箱里的 W01P，经 485 把出水调到 9 ℃"
  : i === 3 ? "管水泵：温度传感器 → 飞奕箱里的 FQ24，温差偏小，FQ24 经 485 让变频器降到 40 Hz" : s));
const SAY = SAY_OLD;
// 两种装法各步秒数要一样（dur 用方式一的，fx-steps.js）：按两种讲解里长的那句算
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY_OLD[i], a), stepLen(SAY_NEW[i], a)));
// doors：这一步一开始开哪扇门（和 a4.js 的 DOORS_AT 一致；一步里换镜头时 a4.js 的 tick 按镜头再开关）
const steps = (way) => [
  { t: SEC[0], act: ACT[0], say: SAY[0], cams: [[0, WIDE], [G, "a4fx5"]] },
  { t: SEC[1], act: ACT[1], say: SAY[1], cam: "a4knob" }, // a4knob：比 a4door 再贴近两组旋钮（11-17 旋钮高亮看得清，a4.js）
  { t: SEC[2], act: ACT[2], say: (way === "new" ? SAY_NEW : SAY_OLD)[2], cams: [[0, WIDE], [G, way === "new" ? "a4fxchl2" : "a4fxchl"]] },
  { t: SEC[3], act: ACT[3], say: (way === "new" ? SAY_NEW : SAY_OLD)[3], cams: [[0, WIDE], [G, way === "new" ? "a4link5" : "a4q4w"]], doors: way === "new" ? ["pbox", "duty4"] : ["duty4"] },
  { t: SEC[4], act: ACT[4], say: SAY[4], cam: "a4pump5" },
  { t: SEC[5], act: ACT[5], say: SAY[5], cam: "a4fx5z" }, // a4fx5z：a4fx5 再框进「冷站合计」牌（a4.js）
  { t: SEC[6], act: ACT[6], say: SAY[6] },
];
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
// 整段时间线（LIB.fxT 秒），a4.js 的 tick 和牌子读这里
export const TL = {
  land: FLY, dotSpeed: DOT_SPEED, // 每步第几秒镜头到位（a4.js 的旋钮高亮从这里起）；光点快慢（a4.js、a1-box.js 的下发线）
  ddc: [AT(0) + DDC[0], AT(0) + DDC[1]],
  sw: [AT(1) + SW[0], AT(1) + SW[1]],
  room: AT(2) + ROOM, up: [AT(2) + UP[0], AT(2) + UP[1]], say: AT(2) + SAY_AT, dn: [AT(2) + DN[0], AT(2) + DN[1]],
  hand: [AT(2) + HAND[0], AT(2) + HAND[1]], set: [AT(2) + SET[0], AT(2) + SET[1]],
  wire: [AT(3) + WIRE[0], AT(3) + WIRE[1]], sens: [AT(3) + SENS[0], AT(3) + SENS[1]], vfd: [AT(3) + VFD[0], AT(3) + VFD[1]], hz: [AT(3) + HZ[0], AT(3) + HZ[1]],
  pump: [AT(4) + PUMP[0], AT(4) + PUMP[1]], dt: [AT(4) + DT[0], AT(4) + DT[1]],
  roll: [AT(5) + ROLL[0], AT(5) + ROLL[1]], s5: AT(5),
  at: [0, 1, 2, 3, 4, 5, 6, 7].map(AT), // 每步从第几秒开始（a4.js 的「牌子 → 产品 → 效果」指引用）
  dur: BASE.dur,
};
export const FX4_STEPS = SEC; // 回报用：每步几秒
export const FX4_SAY = SAY;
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
