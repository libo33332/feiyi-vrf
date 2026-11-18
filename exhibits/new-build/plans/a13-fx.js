// 方案库第 13 条「本地系统」③ 的分步演示（2026-11-18 晚：用户「参考着这里的标准进行优化其他的小场景」——照小投资第 3 条 a3-fx.js 改；
//   原来是 12 秒自己走完的巡看三站，改成进 ③ 全显示、点「▶ 演示原理」一步一步点着翻）。
// 这一条是非节能需求，不算节能（plan-fx-table.js 第 13 条 N 不写，左上角照旧「不算节能」，③ 下面不出节能横条）；③ 讲本地部署带来的东西，讲解前面标「讲什么」。
// 这个文件只放纯数据（只 import fx-steps.js，Node 里能直接 import 核对）：步骤表、时间线 TL（按步名取）、步名表 S13、这一刻镜头在哪（a13.js 的 camNow 用）、开发自查。
// 数据走向（a13.js 原来的画法）：主机控制柜、4# 柜 → 网线（接线）→ 交换机 → 本地服务器（群控系统）；本地服务器 → 网线 → 4# 柜变频器（下发）；
//   运营商光纤 → 光猫（公网固定 IP）；楼外运维电脑 → 公网 → 光纤 → 本地服务器。所有接线走有线，不用 4G（原文备注），所以这一条没有一根弧线（楼外那一段是公网，画成弧线）。
// 6 步，点着翻（FLY = 0.7 秒：镜头飞 0.6 秒、第 0.7 秒起动作；G = FLY + 2.0 = 2.7 秒：全局停 2 秒后飞到局部）：
//   1 数据经网线进本地  全局 → 局部（机柜里）   ACT = G + FLY + 0.6 = 4.0 秒：全局两头位置牌（主机、4# 柜 → 机柜），绿点沿网线跑；局部交换机、服务器的牌做成气泡
//   2 本地服务器上的群控系统  局部（机架显示器）   ACT = FLY + 1.0 = 1.7 秒：屏幕亮出每台设备的读数，牌子气泡顶在显示器上
//   3 本地下发  整步全局   ACT = FLY + 1.6 = 2.3 秒：橙点沿网线从机柜跑到 4# 柜，屏幕上冷冻泵 50 → 45 Hz（示意）
//   4 外网断了照常控制  局部（光纤断开那一段）   ACT = FLY + 1.6 = 2.3 秒：光纤断开（红 ✕、光猫 LOS 红灯闪），屏幕「外网已断开」，绿点照样跑
//   5 楼外远程登录  局部（机柜 + 进线箱 + 楼外电脑）   ACT = FLY + 1.6 = 2.3 秒：光纤接回，蓝点从楼外电脑经公网进光纤，屏幕「运维人员已登录」
//   6 结果  回全显示   ACT = FLY = 0.7 秒
import { fxSteps, stepStart, stepAt, stepLen, PACE } from "../fx-steps.js";

const FLY = PACE.fly;
const WIDE = "@wide";
const G = FLY + 2.0;
const ACT = [G + FLY + 0.6, FLY + 1.0, FLY + 1.6, FLY + 1.6, FLY + 1.6, FLY];
const SAY = {
  old: ["主机、4# 柜的数据经网线进原有弱电机柜里的交换机，送到本地服务器，不出楼",
    "群控系统装在本地服务器上：机架显示器上看得到每台设备的读数",
    "本地服务器经网线把指令发给 4# 柜的变频器：冷冻泵 50 → 45 Hz（示意）",
    "外网光纤断了：本地照常采数据、照常下发，设备不停",
    "运维人员在楼外，经公网固定 IP 从光纤登录本地系统",
    "不算节能：数据在本地、断外网照常控制、楼外经公网固定 IP 访问"],
};
SAY.new = SAY.old.map((s, i) => (i === 0 ? "主机、4# 柜的数据经网线进新服务器机柜里的交换机，送到本地服务器，不出楼" : s));
const SEC = ACT.map((a, i) => Math.max(stepLen(SAY.old[i], a), stepLen(SAY.new[i], a)));
const steps = (way) => {
  const n = way === "new", c = (a, b) => (n ? a : b);
  return [
    { t: SEC[0], act: ACT[0], say: SAY[way][0], cams: [[0, WIDE], [G, c("p13in", "p13oIn")]], doors: [c("rack", "rackO")] },
    { t: SEC[1], act: ACT[1], say: SAY[way][1], cam: c("p13screen", "p13oScreen"), doors: [c("rack", "rackO")] },
    { t: SEC[2], act: ACT[2], say: SAY[way][2], cam: WIDE, doors: [c("rack", "rackO")] }, // 机房后墙 → 配电室：跨地方，整步全局
    { t: SEC[3], act: ACT[3], say: SAY[way][3], cam: c("p13cut", "p13oCut"), doors: [c("rack", "rackO")] },
    { t: SEC[4], act: ACT[4], say: SAY[way][4], cam: c("p13remote", "p13oRemote"), doors: [c("rack", "rackO")] },
    { t: SEC[5], act: ACT[5], say: SAY[way][5] },
  ];
};
const BASE = fxSteps({ steps: steps("old") });
const AT = (i) => stepStart(BASE, i);
export const S13 = { data: 0, screen: 1, cmd: 2, cut: 3, rmt: 4, end: 5 };
export const TL = {
  g: G, fly: FLY,
  data: [AT(S13.data) + FLY, AT(S13.data) + G - 0.4], // 第 1 步全局：数据沿网线进机柜（绿）
  ui: AT(S13.screen) + FLY, // 第 2 步：屏幕亮
  cmd: [AT(S13.cmd) + FLY, AT(S13.cmd) + FLY + 1.4], hz: AT(S13.cmd) + FLY + 1.4, // 第 3 步：橙点 机柜 → 4# 柜，到了屏幕上变 45 Hz
  cut: [AT(S13.cut) + FLY, AT(S13.rmt)], // 第 4 步：光纤断开
  rmt: [AT(S13.rmt) + FLY, AT(S13.rmt) + FLY + 1.6], login: AT(S13.rmt) + FLY + 1.2, // 第 5 步：楼外 → 光纤 → 本地（蓝），登录
  at: Array.from({ length: BASE.steps.length + 1 }, (_, i) => AT(i)),
  dur: BASE.dur,
};
const WIN = { data: S13.data, cmd: S13.cmd, cut: S13.cut, rmt: S13.rmt };
export const FX13_CHECK = { steps, ACT, SAY, win: Object.fromEntries(Object.entries(WIN).map(([k, i]) => [k, [i, TL[k]]])) };
export const FX13_STEPS = SEC;
export const fx13 = (extra) => ({ ...BASE, ...extra });
export const fx13Way = (way, text) => ({ steps: steps(way), text });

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
const warn13 = (code, msg, fix) => console.warn(`第 13 条 ③［${code}］：${msg}。改 plans/a13-fx.js 的 ${fix}，刷新 5202 再看`);
const len = (s) => [...String(s).replace(/\s/g, "")].length;
try {
  const o = steps("old"), n = steps("new");
  if (o.length !== n.length || ACT.length !== o.length || SAY.old.length !== o.length || SAY.new.length !== o.length) warn13("FX13-STEPS", `方式一 ${o.length} 步 / 方式二 ${n.length} 步 / ACT ${ACT.length} 项，应该一样`, "steps() / ACT / SAY");
  o.forEach((s, i) => {
    if (![s.t, s.act].every(Number.isFinite) || s.t !== n[i]?.t || s.act !== n[i]?.act) warn13("FX13-STEPS", `第 ${i + 1} 步 t / act 不是数，或两种装法不一样`, "steps()");
    const lim = s.cams ? 5 : 3;
    if (s.act > lim + 1e-9) warn13("FX13-STEPS", `第 ${i + 1} 步动作 ${s.act.toFixed(2)} 秒，应该 ≤ ${lim} 秒`, "ACT");
    for (const x of [s.say, n[i]?.say]) if (len(x) > 50) warn13("FX13-SAY", `第 ${i + 1} 步讲解 ${len(x)} 字，应该 ≤ 50 字`, "SAY");
  });
  if (Object.keys(S13).length !== o.length) warn13("FX13-STEPS", `步名表 ${Object.keys(S13).length} 个，步骤 ${o.length} 步`, "S13");
  const { at } = TL;
  for (const [k, [i, [a, b]]] of Object.entries(FX13_CHECK.win)) if (!(a < b && a >= at[i] - 1e-9 && b <= at[i + 1] + 1e-9)) warn13("FX13-TL", `时间窗 ${k} 不在第 ${i + 1} 步里`, "TL");
} catch (err) { console.warn("第 13 条 ③ 自查本身出错，跳过", err); }
