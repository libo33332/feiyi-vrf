// 场景 09：直膨机控制 —— 医药阴凉库恒温恒湿（工程师建议的场景）。一间平面药品仓库（三排横梁式货架 + 收货暂存区），一拖一：吊顶里一台风管送风式
//   恒温恒湿直膨机（冷媒在内机盘管里直接蒸发，GB/T 18836），屋面一台外机；冷凝水管、加湿进水管就近穿后墙，不从货架上方过。
// 恒温恒湿靠四个动作（照吊顶式恒温恒湿机组的结构：表冷段、电加热段、加湿段、风机段）：
//   降温 = 压缩机开、蒸发器盘管制冷；加温 = 电加热管通电；加湿 = 电极加湿器烧水出蒸汽，喷管喷进送风；除湿 = 压缩机开、风机低速，盘管冷到露点以下析出冷凝水。
//   除湿时温度往下掉，就同时开电加热补回来（再热除湿）。机身前面板拆开，四段都看得见，哪段在工作就亮哪段。
// W01P（2026-11-16 用户：用到 W03G 的地方都换成 W01P，每个 W01P 配一个产品库的 30W开关电源；之前 11-05 把 B25LG 换成 W03G，其余照第五版）：
//   沿用 11-05 用户定的装法「装在墙上的电箱里，接一根通讯线到电控盒即可」。W01P 是 4G 版水机控制器（产品库：RTU / RS485 接主机、4G 上云、DC12～24V），
//   细长导轨件，模型借 W01G（实测 27 宽 × 135 高 × 86 深 mm）：顶上电源插头，底下 485 端子和 4G 天线座。所以后墙上挂一个电箱，箱里一根导轨，
//   卡 W01P 和 30W开关电源（220V 从电源底下进，24V 从电源顶上出，红黑两根接 W01P 顶上），电箱就近取 220V。
//   和内机之间只有一根 2 芯屏蔽双绞线：一头接内机主板的 485 通讯口（RS485），从电控盒前侧板出来，在吊顶里走到后墙、顺墙下到电箱，
//   芯线插进 W01P 底下的 485 端子。方案 1 接 4G 天线：天线线从 W01P 底下的天线座出来，穿出电箱顶，吸盘天线吸在电箱顶上，经 4G 上云。
//   F1 F2 内外机线照旧接外机。线是黑色圆护套线，两头剥开、芯线插端子。平时外壳装着、检修口盖着，点电控盒才开盖；「看 W01P 怎么装」放一遍安装步骤。
// 4G 温湿度：贴后墙，挨着原线控器、和它一样高（用户 2026-11-04 定），给空调做控制用；内置 4G，读数走 4G 上云平台（和 10 一样画电波 + 弧线）。
//   客户原有的 GSP 温湿度监测测点另画两个（灰），独立运行、不接空调——附录 3 第十一条：监测系统不得与温湿度调控设施设备联动。
// 方案 1「主机搭配末端 4G 温度」（W01P + 4G 温湿度）：4G 温湿度每 5 分钟把读数报上云；云平台判断要降温 / 加温 / 加湿 / 除湿，经 4G 下发给 W01P，
//   W01P 改内机；设定温度按「回风比货架区高多少」修正。断网后策略停在最后一次指令。
// 方案 2「本地闭环控制策略」（再加 FQ12）：FQ12 装在库房后墙的本地控制箱里，485 接 W01P 底下 485 端子的另一组，在现场每分钟读一次温湿度、跑同样的策略；
//   断网照常闭环，记录先存本地，联网后补传。方案 2 的 W01P 不接天线（上云走 FQ12 的 4G）。
// 依据：GSP（2016）第八十三条储存药品相对湿度 35%–75%，温度按包装标示、没标的按药典；《中国药典》凡例「阴凉处」不超过 20 ℃。
// 待核：W01P 还没有手册（产品库卡片的接口暂沿用 W01L 手册），产品库写的是接冷水（热泵）主机——W01P 接直膨机接哪个口、哪些品牌能接、能不能和原线控器共存，要问工程师；
//   W01P 能不能下发电加热 / 加湿 / 除湿；485 端子哪两位接内机、哪两位接 FQ12（2026 产品列表写 W01P 有 RS-485×4，这里画成同一排端子的两组）；
//   4G 温湿度的读数在本地怎么交给 FQ12（画成本地虚线）；控制用 4G 温湿度的上报间隔。
// 教学示意参数：目标 16 ℃ / 55%，企业内控 14–18 ℃、45–65%（GSP 附录 3 第六条的「临界值」由企业自定）；温度偏离 0.6 ℃ 开降温 / 加温，湿度 ≥ 60% 开除湿、≤ 50% 开加湿；
//   吊顶回风比 1.6 m 处高约 1 ℃；四种天气：梅雨季 28 ℃ / 90%、夏季干热 34 ℃ / 15%、冬季 2 ℃ / 45%、回南天 18 ℃ / 95%（墙面地面返潮）；
//   09:10、15:10 工作人员进库拣货，开门 8 分钟；场景时钟每秒走 4 分钟。房间模型：渗风 0.15 次/h（开门时 +1.4 次/h），货物、包装吸放潮把变化放慢。
// 方案 1 演示（2026-11-06 用户要求照 10 风管机控制：先原来的场景 → 需要 → 产品的作用 → 安装 → 效果，轻量化；用户定「直膨机用哪种不重要，重要的是产品的作用表达出来」，当时是 W03，11-16 换成 W01P）：
//   点底部「▶ 演示：W01P 解决什么问题」才开始；页面中上方毛玻璃引导框带「上一步 / 下一步」，也能自动播放；右侧卡片顶上点章节跳着看、随时结束。
//   ① 原来：只有墙上的原线控器，白天设成制冷 17 ℃；回南天夜里潮气重，没人改成除湿，湿度 21:00 左右超过 75%（GSP 上限），GSP 测点报警也不能联动空调。
//   ② 需要 ③ W01P（浮在墙上电箱前面亮相，再配 4G 温湿度）④ 安装 6 步 ⑤ 效果：同样的回南天夜里，云平台按货架区读数经 W01P 自动除湿（湿度稳在约 54–61%）；
//   换到冬季自动加温 + 加湿。数字都按本文件的房间模型算，是教学示意。原来的「▶ 看 W01P 怎么装」并进第 ④ 章；左上角特写框默认关掉（顶栏「特写」能打开）。
import { createExhibit, modesOf, ease, clamp, THREE } from "./kit/exhibit-kit.js";
import { waves } from "./signals.js";
import { M as MAT, REFRIG, CABLE, DRAIN, outdoorUnit, duct, pipe, block, box, cyl, ball, mat, label } from "./kit/equipment.js";
import w01pThumb from "../../assets/products/W01P.png"; // 演示卡片上的产品图（产品库首页用的那张）
import { weatherFx, mistFx } from "./weather.js";
// 方案库（网址带 lib=N）：底部讲解条照 11 号多联机复制（plan-library.js），每条方案写在 plans/dN.js；不带 lib 就是原来的场景
import { mountLibrary, LIB } from "./plan-library.js";
import plan1 from "./plans/d1.js";
import plan2 from "./plans/d2.js";

// 方案名、卖给谁读 data/scenarios.json（矩阵）；产品在本场景把矩阵里的 B25LG 换成 W01P + 30W开关电源（11-05 用户要求换成 W03G，11-16 改成 W01P；矩阵本身没改，要改矩阵找主理人）：
//   方案 1 W01P + 30W开关电源 + 4G温湿度；方案 2 W01P + 30W开关电源 + FQ12 + 4G温湿度
const MODES = modesOf("直膨机控制").map((m) => ({ ...m, products: m.products.flatMap((p) => (p === "B25LG" ? ["W01P", "30W开关电源"] : [p])) }));
const fmt = (v, d = 1) => v.toFixed(d);
const day = (m) => ((m % 1440) + 1440) % 1440;
const hhmm = (m) => {
  const t = Math.floor(day(m));
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

// ---------- 温湿度和机组（教学示意） ----------
const TGT_T = 16, TGT_RH = 55, BAND_T = 2, BAND_RH = 10; // 目标和企业内控（临界值）
const LAW = { T: 20, RH: [35, 75] }; //                      GSP / 药典：阴凉库不超过 20 ℃，相对湿度 35%–75%
const T_ON = 0.6, T_OFF = 0.1, RH_DRY = 60, RH_DRY_OFF = 56, RH_HUM = 50, RH_HUM_OFF = 54;
const STRAT = 1.0; //              吊顶回风比离地 1.6 m 处高约 1 ℃
const SPEED = 4; //                场景分钟 / 秒
const PERIOD = { 1: 5, 2: 1 }; //  方案 1 云端每 5 分钟收一次读数；方案 2 FQ12 每分钟读一次
const DOOR_AT = [9 * 60 + 10, 15 * 60 + 10], DOOR_MIN = 8;
// 四种天气：start 是进场时库房的温湿度（偏离目标，机组要先把它拉回来）；want 是这种天气下主要会看到的动作
// moist：这种天气下库房里额外的散湿（g/kg·分钟）——梅雨季货物包装返潮，回南天墙面地面返潮
const SEASONS = [
  { name: "梅雨季", out: [28, 90], start: [18.4, 68], moist: 0.004, want: "降温 + 除湿" },
  { name: "夏季干热", out: [34, 15], start: [18.6, 42], moist: 0, want: "降温 + 加湿" },
  { name: "冬季", out: [2, 45], start: [13.4, 42], moist: 0, want: "加温 + 加湿" },
  { name: "回南天", out: [18, 95], start: [16.6, 70], moist: 0.016, want: "除湿 + 加温（再热）" },
];
const ACTS = [["cool", "降温"], ["heat", "加温"], ["hum", "加湿"], ["dry", "除湿"]];
const ATM = 101.325;
const pws = (T) => 0.61094 * Math.exp((17.625 * T) / (T + 243.04)); // 饱和水汽压 kPa
const wOf = (T, rh) => { const pw = (pws(T) * rh) / 100; return (622 * pw) / (ATM - pw); }; // 含湿量 g/kg
const rhOf = (T, w) => { const pw = (w * ATM) / (622 + w); return (100 * pw) / pws(T); };
const rng = (seed) => { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const isDoor = (t) => DOOR_AT.some((d) => day(t) >= d && day(t) < d + DOOR_MIN);
// 指令：tm 温度动作（cool 降温 / heat 加温 / idle 不动），hm 湿度动作（dry 除湿 / hum 加湿 / none 不动），Ts 设定温度（回风口）
const cmdText = (c) => [c.tm === "cool" ? "降温" : c.tm === "heat" ? "加温" : "", c.hm === "dry" ? "除湿" : c.hm === "hum" ? "加湿" : ""].filter(Boolean).join(" + ") || `保持 ${c.Ts} ℃`;

// R：有末端温湿度的这间库房；B：对照——不加末端温湿度，机组只按吊顶回风的温湿度控制（回风比货架区高约 1 ℃、湿度偏低）
const newRoom = (S) => ({ T: S.start[0], w: wOf(S.start[0], S.start[1]), cmd: { tm: "idle", hm: "none", Ts: TGT_T + STRAT }, cool: false, heat: false, dry: false, hum: false });
function plantStep(R, h, m, door, S) {
  const Tout = S.out[0] + 2 * Math.sin(((m - 600) / 1440) * Math.PI * 2), Wout = wOf(S.out[0], S.out[1]);
  const Tret = R.T + STRAT, c = R.cmd;
  // 机组自己的温控只看回风：降温 / 加温时回风到设定 ±0.4 ℃ 启停；除湿时压缩机一直开（回风低于 16.5 ℃ 保护停机）；加湿器按指令开
  if (c.tm === "cool") { if (Tret > c.Ts + 0.4) R.cool = true; else if (Tret < c.Ts - 0.4) R.cool = false; } else R.cool = false;
  if (c.tm === "heat") { if (Tret < c.Ts - 0.4) R.heat = true; else if (Tret > c.Ts + 0.4) R.heat = false; } else R.heat = false;
  R.dry = c.hm === "dry" && Tret > 12.5;
  R.hum = c.hm === "hum";
  const inf = (0.15 + (door ? 1.4 : 0)) / 60;
  let dT = (Tout - R.T) / 160 + inf * (Tout - R.T) * 0.6 + 0.008; // 围护结构 + 渗风 + 照明设备散热
  let dw = inf * (Wout - R.w) + 0.002 + S.moist; //                 渗风 + 少量散湿 + 返潮
  // 除湿：低风、盘管更冷，去湿多降温少；降温（高风）：几乎不去湿；电加热只加温；电极加湿只加湿（蒸汽带一点热）
  if (R.dry) (dT -= R.cool ? 0.16 : 0.06), (dw -= 0.06 * Math.max(0, R.w - 4.6));
  else if (R.cool) (dT -= 0.2), (dw -= 0.07 * Math.max(0, R.w - 7.0));
  if (R.heat) dT += 0.16;
  if (R.hum) (dw += 0.05), (dT += 0.004);
  R.T += (dT * h) / 2;
  R.w += (dw * h) / 2.5;
}
// 策略（方案 1 在云端跑，方案 2 在 FQ12 跑，规则一样）：按末端温湿度决定四个动作；除湿把温度拉低了，就开电加热补回来（再热）
function decide(cmd, rd) {
  let tm = cmd.tm, hm = cmd.hm;
  if (rd.T >= TGT_T + T_ON) tm = "cool";
  else if (rd.T <= TGT_T - T_ON) tm = "heat";
  else if (tm === "cool" && rd.T <= TGT_T - T_OFF) tm = "idle";
  else if (tm === "heat" && rd.T >= TGT_T + T_OFF) tm = "idle";
  if (rd.rh >= RH_DRY) hm = "dry";
  else if (rd.rh <= RH_HUM) hm = "hum";
  else if (hm === "dry" && rd.rh <= RH_DRY_OFF) hm = "none";
  else if (hm === "hum" && rd.rh >= RH_HUM_OFF) hm = "none";
  if (hm === "dry" && rd.T <= TGT_T - 0.4) tm = "heat";
  return { tm, hm, Ts: Math.round((TGT_T + (rd.Tret - rd.T)) * 2) / 2 };
}
function why(prev, next, rd, who) {
  const to = `${who}下发「${cmdText(next)}」`;
  const parts = [];
  if (next.hm !== prev.hm) parts.push(next.hm === "dry" ? `湿度 ${fmt(rd.rh)}% 偏高` : next.hm === "hum" ? `湿度 ${fmt(rd.rh)}% 偏低` : `湿度回到 ${fmt(rd.rh)}%`);
  if (next.tm !== prev.tm) parts.push(next.tm === "cool" ? `温度 ${fmt(rd.T)} ℃ 偏高` : next.tm === "heat" ? (next.hm === "dry" && rd.T > TGT_T - T_ON ? `除湿把温度拉到 ${fmt(rd.T)} ℃，要再热` : `温度 ${fmt(rd.T)} ℃ 偏低`) : `温度回到 ${fmt(rd.T)} ℃`);
  return `${parts.join("，") || `温度 ${fmt(rd.T)} ℃`} → ${to}`;
}
const sample = (t, R, B) => ({ t, T: R.T, rh: rhOf(R.T, R.w), bT: B.T, brh: rhOf(B.T, B.w) });

const SIM = {
  t: 8 * 60 + 30, mode: 0, season: -1, R: null, B: null, cmd: null,
  cloud: true, door: false, doorUntil: 0,
  next: { rep: 0, hist: 0, sync: 0 }, lastSeen: 0, pending: 0,
  hist: [], log: [], outSince: null, alarmed: false, fc: null, rnd: rng(5),
  // 方案 1 演示里用：cut 内机断电（安装时）；powered W01P 上电（电源灯常亮、运行灯闪；标签先「等待配置」）；online W01P 上线、云平台开始按读数管；
  //   fast 演示时钟在快进（指令立刻生效，光点照走、时钟不停）；quick 一下子算到某个时刻（点「下一步」跳过动画时），不放光点；overAt 湿度从什么时候起超过 75%
  cut: false, powered: true, powerT: 9, online: true, fast: false, quick: false, overAt: null,
};
window.__dx = SIM;
// 事件：页面中上方弹一行字幕（演示进行时不弹，让给引导框）
const note = (text, bad = false) => {
  SIM.log.unshift({ at: hhmm(SIM.t), text, bad });
  SIM.log.length = Math.min(SIM.log.length, 4);
  cap(text, { bad });
};
const S_ = () => SEASONS[SIM.season];
// 进方案 / 换天气时：库房从这种天气下的偏离状态开始，机组当场把它拉回来（曲线从这一刻开始画）
function reset(mode, season) {
  const S = SEASONS[season];
  SIM.R = newRoom(S);
  SIM.B = newRoom(S);
  SIM.cmd = { ...SIM.R.cmd };
  SIM.hist = [sample(SIM.t, SIM.R, SIM.B)];
  SIM.log = [];
  SIM.lastSeen = SIM.t;
  SIM.next = { rep: SIM.t + 0.5, hist: SIM.t + 5, sync: SIM.t + 5 };
  Object.assign(SIM, { pending: 0, outSince: null, alarmed: false, fc: null });
}
reset(1, 0); // 第一帧 solve() 就要用到 SIM.R；真正进场在 step() 里（SIM.season 还是 -1）

function actText(R) {
  const on = ACTS.filter(([k]) => R[k]).map(([, n]) => n);
  return on.length ? on.join(" + ") : "只送风";
}
function solve(st) {
  const R = SIM.R, rh = rhOf(R.T, R.w);
  const lost = st.mode === 1 && !SIM.cloud;
  return {
    flowSpeed: 1,
    screens: {
      sens: `${fmt(R.T)} ℃ · ${Math.round(rh)}%${lost ? " · 传不上去" : ""}`,
      w01p: !SIM.online ? (SIM.powered ? "等待配置" : "未上电") : lost ? `断网 · 停在「${cmdText(SIM.cmd)}」` : `${cmdText(SIM.cmd)} · ${st.mode === 2 ? "485 ← FQ12" : "4G"}`,
      wc: `设定 ${R.cmd.Ts} ℃`,
      ret: `${fmt(R.T + STRAT)} ℃`,
      odu: `压缩机${R.cool || R.dry ? "开" : "停"}`,
      door: SIM.door ? "开着 · 拣货" : "关",
      corr: `${S_()?.name ?? ""} ${S_()?.out[0] ?? ""} ℃ / ${S_()?.out[1] ?? ""}%`,
      cloud: SIM.cloud ? "" : "· 断网",
      fq: SIM.cloud ? "" : "· 断网照常",
      coil: R.dry ? "除湿 · 冷到露点以下" : R.cool ? "降温 · 制冷" : "停",
      heat: R.heat ? "加温 · 通电" : "停",
      hum: R.hum ? "加湿 · 出蒸汽" : "停",
      fan: R.dry ? "低速（除湿）" : "高速",
    },
  };
}

const VIEW0 = { pos: [8.4, 7.4, 19.4], target: [0.1, 1.85, -1.0] };
const X = createExhibit({
  modes: MODES,
  state: { season: 0, play: true, door: false, cloud: true, pip: false, ids: true }, // 特写框默认不显示（用户 2026-11-06：没啥用）
  view: VIEW0,
  // 讲师演示用：底部只留三样——换天气、模拟断网、方案 1 的「▶ 演示」（时间一直走，库门按时间表自动开；「特写」「编号」在顶栏）
  inputs: [
    { type: "choice", key: "season", label: "天气", options: SEASONS.map((s) => s.name) },
    { type: "button", key: "cloud", label: "", on: "模拟断网", off: "恢复联网" },
    { type: "action", key: "story", text: "▶ 演示：W01P 解决什么问题", only: [1], run: () => story.start() },
  ],
  legend: [["降温", "#2f7fe0"], ["加温", "#e8622c"], ["加湿", "#13a3b8"], ["除湿", "#8e6bd8"], "冷媒管", "冷凝水", ["加湿进水", "#6fb6e8"], ["电线（黑护套）", "#1e2124"], ["4G 上云", "#3fb6ff"], ["本地数据", "#2fbf71"]],
  solve,
  // 点 W01P 卡片的说明：产品库里写的是接冷水（热泵）主机（通用说法），这里讲它在直膨机上干什么（11-09 用户要卡片换成直膨机的说法，11-16 产品换成 W01P）
  roles: {
    W01P: "一根 485 通讯线接直膨机内机主板的 485 口，远程开关机、改模式和目标温度，读回运行状态和报警；自带 4G 上云，30W开关电源给它供 24V（W01P 暂无手册，接直膨机待核）",
    "30W开关电源": "220V 转 24V 导轨电源：220V 从底下进，24V 从顶上出，红黑两根线给 W01P 供电",
  },
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame, camera } = X;
const THUMB = document.body.classList.contains("is-thumb");
// 顶栏加「特写」「编号」两个小开关（和「标注」并排）：编号是给工程师对图用的，演示时可以关掉
{
  const tools = document.querySelector(".fs-tools");
  for (const [key, name] of [["pip", "特写"], ["ids", "编号"]]) {
    const btn = document.createElement("button");
    btn.type = "button";
    const sync = () => ((btn.textContent = `${name}：${X.state[key] ? "开" : "关"}`), btn.setAttribute("aria-pressed", String(X.state[key])));
    btn.addEventListener("click", () => ((X.state[key] = !X.state[key]), sync()));
    sync();
    tools?.insertBefore(btn, tools.querySelector("[data-reset]"));
  }
}

// ---------- 楼体：一层医药阴凉库的剖面（前墙、东墙剖开，屋面只画后半跨），西墙开库门通走廊 ----------
const X0 = -5.5, X1 = 3.5, Z0 = -3, Z1 = 3;
const H = 3.6, SLAB = 0.25, CEIL = 2.8, ZS = -1.3;
const DZ0 = 1.6, DZ1 = 2.6, DH = 2.1; // 库门（西墙，开向库内）
block(world, [X0 - 3.6, -0.55, Z0 - 2.8], [X1 + 1.6, -0.1, Z1 + 1.2], MAT.base);
block(world, [X0 - 3.6, -0.1, Z0 - 2.8], [X1 + 1.6, 0, Z1 + 1.2], MAT.grass);
block(world, [X0 - 2.4, 0, Z0], [X0 - 0.2, 0.03, Z1], mat("#e9e7e1", { rough: 0.85 })); // 走廊地面
block(world, [X0 - 2.4, 0, Z0 - 0.2], [X0 - 0.2, 0.9, Z0], MAT.wall); //                走廊后墙（矮，只示意）
block(world, [X0 - 0.2, 0, Z0 - 0.2], [X1, H + 0.5, Z0], mat("#d9dfe5", { rough: 0.95 })); // 后墙（外墙），出屋面 0.5 m
block(world, [X0 - 0.2, 0, Z0], [X0, H, DZ0], MAT.wall); //  西墙（库门以北）
block(world, [X0 - 0.2, 0, DZ1], [X0, H, Z1], MAT.wall); //  西墙（库门以南）
block(world, [X0 - 0.2, DH, DZ0], [X0, H, DZ1], MAT.wall); // 门头
block(world, [X0, H - SLAB, Z0], [X1, H, ZS], MAT.slab); //   屋面（后半跨）
const FLOOR_M = new THREE.MeshStandardMaterial({ color: "#e3e1da", roughness: 0.8 }); // 单独一份：回南天返潮时变湿、反光（weather.js）
block(world, [X0, 0, Z0], [X1, 0.03, Z1], FLOOR_M); // 库房地面
label(world, "医药阴凉库 · 恒温恒湿", [-3.9, 0.12, 2.6], "tag tag-floor");
tag(world, `走廊 <b data-screen="corr"></b>`, [X0 - 1.3, 0.12, 2.1], "tag tag-dim");

// 吊顶（半透明，只在后半跨）：内机电控盒正下方开一个检修口（接通讯线时打开）；平时盖着，开电控盒盖板时一起打开（东边铰接，往下翻）
const HX0 = 1.64, HX1 = 2.105, HZ0 = -2.71, HZ1 = -2.03;
{
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.35, depthWrite: false });
  for (const [a, b, c, d] of [[X0, HX0, Z0, ZS], [HX1, X1, Z0, ZS], [HX0, HX1, Z0, HZ0], [HX0, HX1, HZ1, ZS]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.02, d - c), m);
    p.position.set((a + b) / 2, CEIL - 0.01, (c + d) / 2);
    world.add(p);
  }
  const trim = mat("#8d969c", { rough: 0.4, metal: 0.4 });
  // 边框嵌在吊顶里：顶面高出吊顶 2 mm、内侧往洞口里多伸 2 mm，不和吊顶板同一个面（原来同面，会忽闪）
  const T = 0.002;
  block(world, [HX0 - 0.02, CEIL - 0.025, HZ0 - 0.02], [HX1 + 0.02, CEIL + T, HZ0 + T], trim);
  block(world, [HX0 - 0.02, CEIL - 0.025, HZ1 - T], [HX1 + 0.02, CEIL + T, HZ1 + 0.02], trim);
  block(world, [HX0 - 0.02, CEIL - 0.025, HZ0 + T], [HX0 + T, CEIL + T, HZ1 - T], trim);
  block(world, [HX1 - T, CEIL - 0.025, HZ0 + T], [HX1 + 0.02, CEIL + T, HZ1 - T], trim);
}
const hatch = new THREE.Group();
hatch.position.set(HX1, CEIL - 0.02, (HZ0 + HZ1) / 2);
world.add(hatch);
box(hatch, [HX1 - HX0, 0.012, HZ1 - HZ0 - 0.008], [-(HX1 - HX0) / 2, 0, 0], mat("#f2f3f1", { rough: 0.85 }));
const hatchTag = tag(world, "检修口", [HX0 + 0.05, CEIL - 0.32, HZ1], "tag tag-dim");

// ---------- 药品货架：三排横梁式货架（蓝立柱、橙横梁），三层托盘放药品纸箱；排与排之间是拣货通道 ----------
// GSP 第八十五条：药品与地面间距不小于 10 cm，与墙、顶、温度调控设备及管道间距不小于 30 cm——货架离后墙 0.5 m，顶层离吊顶 0.5 m
const RZ0 = -2.5, RZ1 = 1.0, RACK_H = 2.25, BAY = (RZ1 - RZ0) / 3;
const ROWS = [[-5.15, -4.15], [-3.35, -2.35], [-1.55, -0.55]];
const LEVELS = [0.0, 0.85, 1.6]; // 托盘面（地面那层放在托盘上，离地 0.15 m）
const M_UP = mat("#2f5fa8", { rough: 0.45, metal: 0.35 }), M_BEAM = mat("#e8792b", { rough: 0.45, metal: 0.3 }), M_PAL = mat("#c8a979", { rough: 0.85 });
const CARTONS = [];
ROWS.forEach(([x0, x1]) => {
  for (let k = 0; k <= 3; k++) {
    const z = RZ0 + k * BAY;
    for (const x of [x0, x1 - 0.07]) block(world, [x, 0.03, z - 0.035], [x + 0.07, RACK_H, z + 0.035], M_UP); // 立柱
    for (let y = 0.3; y < RACK_H; y += 0.45) block(world, [x0 + 0.07, y, z - 0.012], [x1 - 0.07, y + 0.02, z + 0.012], M_UP); // 横撑
  }
  // 横梁往里缩 2 mm：外侧面不和立柱外侧面同一个面（原来同面，会忽闪）
  for (const y of LEVELS.slice(1).concat([RACK_H - 0.02])) for (const x of [x0 + 0.002, x1 - 0.062]) block(world, [x, y - 0.1, RZ0], [x + 0.06, y, RZ1], M_BEAM); // 横梁
  for (let k = 0; k < 3; k++) {
    const z0 = RZ0 + k * BAY + 0.06, z1 = z0 + BAY - 0.12;
    LEVELS.forEach((y, li) => {
      const py = y + (li ? 0 : 0.03);
      block(world, [x0 + 0.05, py, z0], [x1 - 0.05, py + 0.12, z1], M_PAL); // 托盘
      const layers = li === 2 ? 1 : 2;
      for (let ly = 0; ly < layers; ly++) for (let ix = 0; ix < 2; ix++) for (let iz = 0; iz < 3; iz++) CARTONS.push([x0 + 0.08 + ix * 0.43, py + 0.12 + ly * 0.31, z0 + 0.02 + iz * ((z1 - z0 - 0.04) / 3)]);
    });
  }
});
// 收货暂存区（东边地面两托）
for (const [x, z] of [[0.35, 0.7], [1.45, 0.7]]) {
  block(world, [x, 0.03, z], [x + 0.95, 0.15, z + 1.1], M_PAL);
  for (let ly = 0; ly < 3; ly++) for (let ix = 0; ix < 2; ix++) for (let iz = 0; iz < 3; iz++) CARTONS.push([x + 0.03 + ix * 0.45, 0.15 + ly * 0.31, z + 0.03 + iz * 0.35]);
}
{
  // 药品纸箱：牛皮纸箱为主，少量白箱（实例化网格，一次画几百个）
  const geo = new THREE.BoxGeometry(0.42, 0.3, 0.33);
  geo.translate(0.21, 0.15, 0.165);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.85 }), CARTONS.length);
  const r = rng(3), m4 = new THREE.Matrix4(), c = new THREE.Color();
  CARTONS.forEach(([x, y, z], n) => {
    m4.makeTranslation(x, y, z);
    mesh.setMatrixAt(n, m4);
    mesh.setColorAt(n, c.set(r() < 0.72 ? (r() < 0.5 ? "#c9a46a" : "#bf975c") : "#e9e7e0"));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  world.add(mesh);
}
const shelfTag = tag(world, "药品货架 · 阴凉储存", [-2.85, RACK_H + 0.3, 0.6], "tag tag-dim");
label(world, "收货暂存", [1.4, 1.25, 1.25], "tag tag-dim");

// ---------- 库门：钢质门，开向库内；开门时走廊的潮湿空气流进来 ----------
const doorPivot = new THREE.Group();
doorPivot.position.set(X0, 0, DZ0);
world.add(doorPivot);
block(doorPivot, [0.005, 0.01, 0.01], [0.05, DH - 0.01, DZ1 - DZ0 - 0.01], mat("#8fa3b3", { rough: 0.45, metal: 0.25 }));
block(doorPivot, [0.05, 1.0, DZ1 - DZ0 - 0.2], [0.075, 1.04, DZ1 - DZ0 - 0.08], MAT.steel);
const doorTag = tag(world, `库门 <b data-screen="door"></b>`, [X0 + 0.12, DH + 0.25, (DZ0 + DZ1) / 2], "tag tag-product");
const doorAir = airFlow([X0 + 0.2, 1.45, (DZ0 + DZ1) / 2], { width: 0.8, dir: [1, 0, 0], drop: 0.55, count: 8, color: [0.25, 0.68, 0.62] });

// ---------- 恒温恒湿内机（风管送风式，一拖一）：吊顶里，前面板剖开，四段都看得见 ----------
// 空气从东往西走：下回风 → 过滤 → 蒸发器（降温 / 除湿）→ 电加热（加温）→ 电极加湿（加湿）→ 风机 → 西端接送风管。哪段在工作，哪段亮。
const UX = 1.2, UY = 2.98, UZ = -2.35; // 机身底面中心：长 1.25 m（x）、深 0.72 m（z）、高 0.3 m
const U = (x, y, z) => [UX + x, UY + y, UZ + z];
const unit = new THREE.Group();
unit.position.set(UX, UY, UZ);
world.add(unit);
const M_UNIT = mat("#e7e9e8", { rough: 0.5 }), M_IN = mat("#c3c9cd", { rough: 0.65 }), M_FRAME = mat("#9aa3a9", { rough: 0.4, metal: 0.4 });
// 各块板只贴边、不互相重叠（2026-11-05 修忽闪：原来外框和顶板、底板、端板在 z 0.345～0.36 重叠，后板和顶、底、端板在后边重叠，
//   两种颜色的面贴在同一平面上抢着显示）。顶、底、端板都只做到 z = 0.345，前面 0.345～0.36 归外框；后板缩进顶、底、端板里面
const ZF = 0.345; // 外框后面（板子做到这里为止）
block(unit, [-0.625, 0.285, -0.36], [0.625, 0.3, ZF], M_UNIT); //    顶板
block(unit, [-0.625, 0, -0.36], [0.15, 0.015, ZF], M_UNIT); //       底板（0.15～0.40 是下回风口）
block(unit, [0.4, 0, -0.36], [0.625, 0.015, ZF], M_UNIT);
block(unit, [-0.61, 0.015, -0.36], [0.61, 0.285, -0.345], M_IN); //  后板（里面那面看得见），夹在顶、底、端板中间
block(unit, [0.15, 0, -0.36], [0.4, 0.015, -0.345], M_IN); //        后板在下回风口那段补到底
block(unit, [0.61, 0, -0.36], [0.625, 0.3, ZF], M_UNIT); //          东端板（电控盒装在外面）
for (const [a, b] of [[[-0.625, 0, -0.36], [-0.61, 0.055, ZF]], [[-0.625, 0.255, -0.36], [-0.61, 0.3, ZF]], [[-0.625, 0.055, -0.36], [-0.61, 0.255, -0.18]], [[-0.625, 0.055, 0.18], [-0.61, 0.255, ZF]]]) block(unit, a, b, M_UNIT); // 西端板，中间开送风口
block(unit, [-0.61, 0.27, ZF], [0.61, 0.3, 0.36], M_FRAME); //       前面板拆了，只留框：上、下两根夹在左右两根中间，四根也不重叠
block(unit, [-0.61, 0, ZF], [0.61, 0.025, 0.36], M_FRAME);
for (const x of [-0.625, 0.61]) block(unit, [x, 0, ZF], [x + 0.015, 0.3, 0.36], M_FRAME);
{
  // 玻璃只盖框里的开口，往里退 2 mm，不和外框正面同一个平面
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.245), new THREE.MeshStandardMaterial({ color: "#dfe9ef", transparent: true, opacity: 0.08, depthWrite: false, roughness: 0.1 }));
  glass.position.set(0, 0.1475, 0.358);
  unit.add(glass);
}
for (const dx of [-0.58, 0.58]) for (const dz of [-0.32, 0.32]) cyl(unit, 0.008, 0.1, [dx, 0.33, dz], MAT.steel, { segments: 6 }); // 吊杆
const unitLed = ball(unit, 0.01, [0.52, 0.285, 0.362], mat("#2fbf71", { emissive: "#2fbf71", emissiveIntensity: 2 }).clone());
const texOf = (w, h, draw) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
// 过滤网（初效，褶皱）
block(unit, [0.1, 0.02, -0.34], [0.12, 0.28, 0.34], new THREE.MeshStandardMaterial({ roughness: 0.9, map: texOf(64, 128, (g, w, h) => { g.fillStyle = "#e3dcc6"; g.fillRect(0, 0, w, h); g.fillStyle = "#cfc6ab"; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 3, h); }) }));
// 蒸发器（铜管铝翅片）+ 接水盘：降温时盘管变冷（蓝）；除湿时风机降速、盘管更冷（紫），空气里的水分在翅片上凝结滴进接水盘
const FIN_TEX = texOf(128, 128, (g, w, h) => { g.fillStyle = "#b5bec4"; g.fillRect(0, 0, w, h); g.fillStyle = "#98a3aa"; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1.5); });
const FIN_M = new THREE.MeshStandardMaterial({ map: FIN_TEX, roughness: 0.45, metalness: 0.5, emissive: "#2f7fe0", emissiveIntensity: 0 });
block(unit, [-0.08, 0.04, -0.33], [0.04, 0.27, 0.318], FIN_M);
for (const x of [-0.085, 0.04]) block(unit, [x, 0.035, -0.33], [x + 0.005, 0.275, 0.324], mat("#c9ced1", { rough: 0.4, metal: 0.5 })); // 两侧边板
for (let k = 0; k < 5; k++) for (const x of [-0.05, 0.01]) cyl(unit, 0.0075, 0.014, [x, 0.065 + k * 0.045, 0.331], mat(REFRIG, { rough: 0.35, metal: 0.6 }), { axis: "z", segments: 10 }); // 铜管弯头
block(unit, [-0.11, 0.015, -0.34], [0.07, 0.035, 0.34], mat("#b9c0c4", { rough: 0.3, metal: 0.7 })); // 接水盘
// 电加热（翅片电热管）：通电发红
const HEAT_M = new THREE.MeshStandardMaterial({ color: "#5b6064", roughness: 0.4, metalness: 0.6, emissive: "#ff4d12", emissiveIntensity: 0 });
for (const y of [0.07, 0.12, 0.17, 0.22]) cyl(unit, 0.009, 0.62, [-0.175, y, 0], HEAT_M, { axis: "z", segments: 12 });
for (const z of [-0.325, 0.325]) block(unit, [-0.19, 0.05, z - 0.012], [-0.16, 0.24, z + 0.012], mat("#7d858b", { rough: 0.5 }));
// 电极加湿器：加湿罐（电极把水烧开出蒸汽）+ 蒸汽软管 + 横穿风道的蒸汽喷管
const WATER_M = new THREE.MeshStandardMaterial({ color: "#9fd3e8", roughness: 0.2, emissive: "#13a3b8", emissiveIntensity: 0 });
{
  const cx = -0.33, cz = 0.24;
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.19, 24), new THREE.MeshStandardMaterial({ color: "#f4f6f7", transparent: true, opacity: 0.5, roughness: 0.3, depthWrite: false }));
  can.position.set(cx, 0.13, cz);
  unit.add(can);
  cyl(unit, 0.04, 0.08, [cx, 0.075, cz], WATER_M, { segments: 20 });
  cyl(unit, 0.047, 0.02, [cx, 0.232, cz], mat("#d9dde0", { rough: 0.5 }), { segments: 20 });
  for (let k = 0; k < 3; k++) cyl(unit, 0.004, 0.14, [cx + 0.02 * Math.cos(k * 2.1), 0.16, cz + 0.02 * Math.sin(k * 2.1)], mat("#3b4046", { rough: 0.4, metal: 0.5 }), { segments: 6 });
}
cyl(unit, 0.011, 0.6, [-0.255, 0.1, -0.01], mat("#c8ced2", { rough: 0.3, metal: 0.7 }), { axis: "z", segments: 14 }); // 蒸汽喷管
// 风机（离心风机）：除湿时低速
const FAN = new THREE.Group();
FAN.position.set(-0.4, 0.15, 0);
unit.add(FAN);
{
  const hm = new THREE.MeshStandardMaterial({ color: "#7d878e", roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide });
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.3, 32, 1, true), hm);
  shell.rotation.x = Math.PI / 2;
  shell.position.set(-0.4, 0.15, 0);
  unit.add(shell);
  const back = new THREE.Mesh(new THREE.CircleGeometry(0.108, 32), hm);
  back.position.set(-0.4, 0.15, -0.15);
  unit.add(back);
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * Math.PI * 2;
    const bl = box(FAN, [0.01, 0.042, 0.27], [0.072 * Math.cos(a), 0.072 * Math.sin(a), 0], mat("#4c555c", { rough: 0.4, metal: 0.4 }));
    bl.rotation.z = a + 0.5;
  }
  cyl(FAN, 0.03, 0.28, [0, 0, 0], mat("#30363b", { rough: 0.4 }), { axis: "z", segments: 16 });
  for (const y of [0.055, 0.245]) block(unit, [-0.61, y, -0.15], [-0.46, y + 0.01, 0.15], hm); // 出风口过渡段
}
const fxTag = tag(unit, `恒温恒湿内机 <span class="fx" data-fx></span>`, [-0.55, -0.3, 0.55], "tag tag-main");
const fxEl = fxTag.element.querySelector("[data-fx]");
focusable(unit, { dir: [0.12, 0.03, 1], dist: 1.75, lift: 0.05, tag: fxTag });
// 四段的小标签（拉近才显示）
for (const [x, y, html] of [[0.11, 0.42, "过滤"], [-0.02, -0.1, `蒸发器 <b data-screen="coil"></b>`], [-0.175, 0.42, `电加热 <b data-screen="heat"></b>`], [-0.3, -0.1, `电极加湿 <b data-screen="hum"></b>`], [-0.43, 0.42, `风机 <b data-screen="fan"></b>`]]) tag(unit, html, [x, y, 0.4], "tag tag-dim tag-close");
// 机身里的空气：一串小点从回风口走到送风口，颜色跟着经过的段变（回风灰 → 过蒸发器变蓝 / 紫 → 过电加热变橙 → 过加湿变青）
const AIR_N = 54;
const ROUND_TEX = texOf(32, 32, (g) => (g.fillStyle = "#fff", g.beginPath(), g.arc(16, 16, 14, 0, 7), g.fill()));
const airPts = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 0.02, vertexColors: true, map: ROUND_TEX, alphaTest: 0.5, transparent: true, depthWrite: false }));
{
  const pos = new Float32Array(AIR_N * 3), col = new Float32Array(AIR_N * 3), r = rng(17);
  airPts.userData.seed = Array.from({ length: AIR_N }, () => [r(), 0.05 + r() * 0.2, -0.3 + r() * 0.62]);
  airPts.geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  airPts.geometry.setAttribute("color", new THREE.BufferAttribute(col, 3));
  unit.add(airPts);
}
// 蒸汽（加湿时从喷管冒出来，顺风往西飘）、冷凝水滴（除湿时从翅片滴进接水盘）
const SOFT_TEX = texOf(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const puff = (n, size, color, map) => {
  const p = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)), new THREE.PointsMaterial({ size, color, map, transparent: true, opacity: 0, depthWrite: false }));
  const r = rng(n * 7);
  p.userData.seed = Array.from({ length: n }, () => [r(), r(), r()]);
  unit.add(p);
  return p;
};
const steam = puff(36, 0.05, "#ffffff", SOFT_TEX), drops = puff(26, 0.014, "#3f8fe8", ROUND_TEX);
// 下回风：回风箱 + 吊顶回风口（回风温度就是机组自己测的温度）
block(world, [UX + 0.151, CEIL - 0.025, UZ - 0.329], [UX + 0.399, UY, UZ + 0.329], mat("#d6dadb", { rough: 0.6 })); // 比回风口面板四边各小 1 mm，插进面板里
block(world, [UX + 0.15, CEIL - 0.035, UZ - 0.33], [UX + 0.4, CEIL - 0.02, UZ + 0.33], MAT.dark, { cast: false }); // 回风口面板贴在吊顶下面（同散流器）
const retTag = tag(world, `回风口 · 机组自测 <b data-screen="ret"></b>`, [UX + 0.27, CEIL - 0.12, UZ + 0.1], "tag tag-dim");
// 送风管从机身西端接出 + 3 个散流器（货架上方）；送风颜色跟着机组在做什么变
// duct() 两头各多画 0.49 × 宽（给拐弯搭接）；起点往西挪这么多，管子正好从西端板里面那面开始，不伸进机身（原来伸进去和出风口过渡段两块板重合，会忽闪）
duct(world, [[UX - 0.61 - 0.36 * 0.49, UY + 0.155, UZ], [-4.9, UY + 0.155, UZ]], [0.36, 0.2], "#e3e7e8");
const AIRS = [-0.35, -2.3, -4.2].map((x) => {
  // 散流器面板贴在吊顶下面（吊顶板 CEIL - 0.02 ～ CEIL），不和半透明吊顶同一个面，免得忽闪；接管穿过吊顶接到面板
  block(world, [x - 0.14, CEIL - 0.025, UZ - 0.14], [x + 0.14, UY + 0.06, UZ + 0.14], mat("#e3e7e8", { rough: 0.4, metal: 0.4 }));
  block(world, [x - 0.26, CEIL - 0.035, UZ - 0.26], [x + 0.26, CEIL - 0.02, UZ + 0.26], MAT.dark, { cast: false });
  return airFlow([x, CEIL - 0.035, UZ], { width: 0.5, dir: [0, 0, 1], drop: 1.4, count: 7, r: 0.03 }); // 管子加粗到 3 cm：全景远看也看得见送风（原来 1.2 cm，远看不到 1 像素）
});
// 场景表现（2026-11-05 用户：「现在场景的表现感觉还是不够明显」）：换天气时场景本身要变——天色、雾、雨雪、地面（weather.js）；加湿时散流器下面飘水雾
const weather = weatherFx({
  scene: X.scene, sun: X.sun, world, grass: MAT.grass, floorMat: FLOOR_M, tag,
  area: [X0 - 3.5, X1 + 1.5, Z0 - 2.7, Z1 + 1.1],
  skip: (x, z) => (x > X0 - 2.5 && x < X1 + 0.1 && z > ZS - 0.05 && z < Z1 + 0.1) || (x > X0 - 2.5 && x < X0 + 0.05 && z > Z0 - 0.3 && z < Z1 + 0.1), // 剖开的前半跨、走廊不下
  floor: (x, z) => (x > X0 - 0.2 && x < X1 && z > Z0 - 0.2 && z < ZS ? H : 0), //                                                                屋面上落到屋面
  walls: [{ z: Z0 + 0.012, x0: X0 + 0.1, x1: X1 - 0.1, tagAt: [X0 + 1.4, 2.35, Z0 + 0.15] }, { x: X0 + 0.012, z0: Z0 + 0.1, z1: DZ0 - 0.1 }], // 返潮：后墙、西墙里面
  roofSnow: [X0, X1, H, Z0, ZS],
});
const mist = mistFx(world, [-0.35, -2.3, -4.2].map((x) => [x, CEIL - 0.05, UZ]), { drop: 1.3 });

// ---------- 电控盒 + 接线 + 墙上 W01P 电箱：电控盒和盒里接线照 10 风管机控制（飞奕《B25LG 安装调试》视频 E08、用户 2026-11-04 定）；2026-11-05 产品换成 W03G、挪到墙上电箱，11-16 换成 W01P ----------
// 电控盒在内机东端板外侧的后半边（BZ：整盒往里挪，前半边空着——第五版挂 B25LG 的地方；W01P 不装在这，装在墙上电箱里）。ER 是相对东端板外侧、机身底面高度的点；ERb 再往里挪 BZ（电控盒里的点）
const EX = UX + 0.625, BZ = -0.24;
const ER = (dx, dy, dz) => [EX + dx, UY + dy, UZ + dz];
const ERb = (dx, dy, dz) => ER(dx, dy, dz + BZ);
const canvasTex = (w, h, draw) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
// 内机主板（照用户给的电控盒照片：黑色主板，下排插座 WATER / PRG / WIRED / FRESH / DISP，右边 WIFI；11-16 换 W01P 后，FRESH 那个位置画成绿色 RS485 口，W01P 的 485 线插这里——直膨机主板 485 口的位置、名字待核）
const PCB_TEX = canvasTex(1024, 352, (g, w, h) => {
  g.fillStyle = "#15191c";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#232a30";
  g.lineWidth = 4;
  for (let i = 0; i < 22; i++) {
    const y = 24 + ((i * 47) % (h - 48));
    g.beginPath();
    g.moveTo(14 + ((i * 89) % 260), y);
    g.lineTo(w - 14 - ((i * 57) % 240), y);
    g.stroke();
  }
  g.strokeStyle = "#c9d1d6";
  g.lineWidth = 2;
  g.strokeRect(10, 10, w - 20, h - 20);
  const cap = (x, y, r, body) => {
    g.fillStyle = body;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    g.fillStyle = "#aeb7be";
    g.beginPath();
    g.arc(x, y, r * 0.6, 0, 7);
    g.fill();
    g.strokeStyle = "#69747d";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x - r * 0.4, y);
    g.lineTo(x + r * 0.4, y);
    g.stroke();
  };
  cap(912, 92, 66, "#1b1d20");
  cap(86, 84, 34, "#24345e");
  cap(474, 66, 24, "#24345e");
  cap(530, 66, 24, "#24345e");
  for (const y of [168, 208]) cap(430, y, 17, "#3a3f45");
  g.fillStyle = "#e6cf45";
  g.fillRect(252, 30, 120, 104);
  g.fillStyle = "#c4ad33";
  g.fillRect(264, 42, 96, 16);
  g.fillStyle = "#2c55ad";
  g.fillRect(640, 104, 72, 56);
  g.fillStyle = "#0b0d0e";
  g.fillRect(70, 150, 110, 110);
  g.fillStyle = "#9aa3aa";
  for (let i = 0; i < 11; i++) {
    g.fillRect(62, 156 + i * 9.4, 8, 4);
    g.fillRect(180, 156 + i * 9.4, 8, 4);
    g.fillRect(76 + i * 9.4, 142, 4, 8);
    g.fillRect(76 + i * 9.4, 260, 4, 8);
  }
  g.fillStyle = "#c7a678";
  for (let i = 0; i < 36; i++) g.fillRect(230 + ((i * 37) % 540), 150 + ((i * 29) % 100), 14, 7);
  const conn = (x, wpx, color, name, y = 262) => {
    g.fillStyle = color;
    g.fillRect(x, y, wpx, 36);
    g.fillStyle = "rgba(0,0,0,.35)";
    for (let k = 0; k < Math.floor((wpx - 8) / 22); k++) g.fillRect(x + 8 + k * 22, y + 10, 12, 16);
    g.fillStyle = "#e7edf1";
    g.font = "bold 24px ui-monospace,Menlo,monospace";
    g.textAlign = "center";
    g.fillText(name, x + wpx / 2, y + 66);
  };
  conn(28, 74, "#e8ebe8", "WATER");
  conn(136, 86, "#2a2e31", "PRG");
  conn(256, 104, "#e8ebe8", "WIRED");
  conn(394, 104, "#2fa14a", "RS485");
  conn(532, 170, "#e8ebe8", "DISP");
  conn(760, 96, "#e8ebe8", "WIFI", 180);
});
// 端子排：从左到右 F1 F2（内外机通讯）| ⏚ 接地 | L N（内机电源）；线控通讯（WIRED）、485 通讯（RS485）不在端子排上，在主板的插座上
const TERM_TEX = canvasTex(1024, 160, (g, w, h) => {
  g.fillStyle = "#d3d8dc";
  g.fillRect(0, 0, w, h);
  for (const [a, b, cx] of [["F1", "F2", 185], ["⏚", "⏚", 512], ["L", "N", 838]]) {
    g.fillStyle = "#bcc2c7";
    g.fillRect(cx - 152, 6, 304, h - 12);
    for (const [t, dx] of [[a, -70], [b, 70]]) {
      g.fillStyle = "#8b949b";
      g.beginPath();
      g.arc(cx + dx, 56, 30, 0, 7);
      g.fill();
      g.strokeStyle = "#384046";
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(cx + dx - 17, 56);
      g.lineTo(cx + dx + 17, 56);
      g.stroke();
      g.fillStyle = "#1c2125";
      g.font = "bold 46px ui-monospace,Menlo,monospace";
      g.textAlign = "center";
      g.fillText(t, cx + dx, 140);
    }
  }
});
const STICKER_TEX = canvasTex(256, 144, (g) => {
  g.fillStyle = "#f6f7f5";
  g.fillRect(0, 0, 256, 144);
  g.fillStyle = "#f2c230";
  g.strokeStyle = "#222";
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(52, 26);
  g.lineTo(90, 92);
  g.lineTo(14, 92);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = "#222";
  g.font = "bold 40px sans-serif";
  g.textAlign = "center";
  g.fillText("!", 52, 84);
  g.textAlign = "left";
  g.font = 'bold 34px "PingFang SC","Microsoft YaHei",sans-serif';
  g.fillText("电控盒", 106, 64);
  g.font = '22px "PingFang SC","Microsoft YaHei",sans-serif';
  g.fillStyle = "#555";
  g.fillText("检修前先断电", 106, 102);
});

// ---------- 线（照安装视频）：黑色护套圆线，拐弯是圆的；两头剥开，两根芯线插进端子，线头露一点铜丝。冷媒管才是粗铜管，线不当管子画 ----------
const SHEATH = "#1e2124", G_PWR = "#ff8a4a", G_BUS = "#7cc6ff"; // 护套；线「长出来」时发的光
const SHEATH_M = new THREE.MeshStandardMaterial({ color: SHEATH, roughness: 0.42 });
// 芯线颜色照素材特写：电源线 火L 蓝、零N 黑；2 芯屏蔽双绞线 P1 黑、P2 蓝，护套切口露一圈银色屏蔽层。原线控器的线用红、白芯区分
const CORE_L = "#2f6fd6", CORE_N = "#2b2d30", CORE_A = "#2b2d30", CORE_B = "#2f6fd6", CORE_R = "#c8352b", CORE_W = "#eceeef";
const FOIL = new THREE.MeshStandardMaterial({ color: "#c9ced2", roughness: 0.3, metalness: 0.8 });
function foil(P, at, d) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0029, 0.0029, 0.005, 10), FOIL);
  const D = new THREE.Vector3(...d).normalize();
  m.position.set(...at).addScaledVector(D, 0.0025);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), D);
  P.add(m);
  return m;
}
const CORE_MATS = new Map();
const COPPER = new THREE.MeshStandardMaterial({ color: "#c98a4b", roughness: 0.35, metalness: 0.7 });
// 直段 + 圆角（bendR 是拐弯半径），按长度细分，拐弯处是顺滑的圆弧
function wireTube(P, pts, r, m, bendR) {
  const V = [];
  for (const p of pts) {
    const v = new THREE.Vector3(...p);
    if (!V.length || V[V.length - 1].distanceTo(v) > 1e-6) V.push(v);
  }
  const path = new THREE.CurvePath();
  let from = V[0].clone();
  for (let i = 1; i < V.length; i++) {
    const c = V[i];
    if (i === V.length - 1) {
      if (from.distanceTo(c) > 1e-6) path.add(new THREE.LineCurve3(from, c.clone()));
      break;
    }
    const a = c.clone().sub(V[i - 1]), b = V[i + 1].clone().sub(c);
    if (a.clone().normalize().dot(b.clone().normalize()) > 0.9999) continue;
    const cut = Math.min(bendR, a.length() * 0.5, b.length() * 0.5);
    const p0 = c.clone().addScaledVector(a.normalize(), -cut), p1 = c.clone().addScaledVector(b.normalize(), cut);
    if (from.distanceTo(p0) > 1e-6) path.add(new THREE.LineCurve3(from, p0));
    path.add(new THREE.QuadraticBezierCurve3(p0, c.clone(), p1));
    from = p1;
  }
  const len = path.getLength();
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, Math.min(1600, Math.max(12, Math.ceil(len / 0.004))), r, 10, false), m);
  mesh.castShadow = true;
  P.add(mesh);
  return mesh;
}
// 护套线。own：这根线单独一份材质（要发光、要「长出来」的线）
function cable(P, pts, { r = 0.003, own = false, bend = 0.016 } = {}) {
  return wireTube(P, pts, r, own ? new THREE.MeshStandardMaterial({ color: SHEATH, roughness: 0.42, emissive: "#000000", emissiveIntensity: 0 }) : SHEATH_M, bend);
}
// 一根芯线：最后一段顺着插进端子，线头 6 mm 铜丝一半露在外面。返回 [芯线, 铜丝]
function core(P, pts, color) {
  if (!CORE_MATS.has(color)) CORE_MATS.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.38 }));
  const a = new THREE.Vector3(...pts[pts.length - 2]), b = new THREE.Vector3(...pts[pts.length - 1]);
  const d = b.clone().sub(a).normalize(), end = b.clone().addScaledVector(d, -0.003);
  const m = wireTube(P, [...pts.slice(0, -1), end.toArray()], 0.0013, CORE_MATS.get(color), 0.004);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 0.006, 6), COPPER);
  tip.position.copy(end).addScaledVector(d, 0.003);
  tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  P.add(tip);
  return [m, tip];
}
// 会「长出来」、会发光的线：f 是画出来的比例（安装演示用），hot 是发光强度（指令走过时亮一下）
// starts：起点那头的芯线（线一开始长就显示）；ends：终点那头的芯线（长完、并且 endOn 才显示，比如 W01P 装上之后）
const CABLES = [];
function growable(mesh, color, { starts = [], ends = [] } = {}) {
  const p = mesh.geometry.parameters;
  const c = { mesh, segs: p.tubularSegments, idx: p.radialSegments * 6, f: 1, goal: 1, hot: 0, endOn: true, starts: starts.flat(), ends: ends.flat(), color: new THREE.Color(color), hotColor: new THREE.Color(color) };
  CABLES.push(c);
  return c;
}
function updateCables(dt) {
  for (const c of CABLES) {
    if (c.goal > c.f) (c.f = Math.min(c.goal, c.f + dt / (c.dur ?? 0.9))), (c.hot = 1), c.hotColor.copy(c.color); // dur：长完要几秒
    else if (c.goal < c.f) c.f = c.goal;
    c.mesh.geometry.setDrawRange(0, c.f >= 1 ? Infinity : Math.round(c.f * c.segs) * c.idx);
    c.mesh.visible = c.f > 0.001;
    for (const m of c.starts) m.visible = c.f > 0.001;
    for (const m of c.ends) m.visible = c.f > 0.999 && c.endOn;
    c.hot = Math.max(0, c.hot - dt / 0.7);
    c.mesh.material.emissive.copy(c.hotColor);
    c.mesh.material.emissiveIntensity = c.hot * 1.1;
  }
}

// ---------- 电控盒：外壳 + 安装板 + 主板 + 端子排 + 过线孔；盖板四颗螺丝固定，整块取下 ----------
// TERM：端子排螺丝那一排（相对电控盒，米）；主板上 WIRED 线控通讯端子插原线控器的线，RS485 口插接 W01P 的 2 芯屏蔽双绞线
const TERM = { x: 0.026, y: 0.071 };
// W01P 电箱（用户 2026-11-05 定：装在墙上的电箱里）：后墙上、内机下方偏西（西边是 FQ12 本地控制箱，东边是 4G 温湿度和原线控器），门一直开着。
//   箱里一根 35 mm 导轨，左边卡 W01P、右边卡 30W开关电源；两件都是产品库模型、放大 1.8 倍（原点在底边背面中心，正面朝库房 +z，不用转）。
//   W01P 实测 27 宽 × 135 高 × 86 深 mm，放大后深 155 mm：电箱深度从 0.18 加到 0.2 米（箱体往外挪 1 cm，背面照旧离墙 1 cm），门开着也不出箱。
const WBX = 1.45, WBY = 1.0, WBW = 0.42, WBH = 0.5, WBD = 0.2, WBZ = Z0 + 0.11; // 电箱底边中点 x、离地高度、宽、高、深、箱体中心 z
const IN0 = [WBX, WBY, WBZ - WBD / 2 + 0.03]; //                   箱里安装板正面（cabinet 的 inside 原点）
const IN = (x, y, z) => [IN0[0] + x, IN0[1] + y, IN0[2] + z]; //   箱里的点 → 世界坐标
const WS = 1.8, WK = 0.001 * WS;
// 导轨中线高度 RAIL_C：W01P 机身正中卡在导轨上，30W开关电源也按机身正中卡在同一根导轨上。W_AT、P_AT 是两件的底边背面中点（相对安装板，背面贴导轨 z = 0.012）
const RAIL_C = 0.15 + 67.5 * WK;
const W_AT = [-0.06, RAIL_C - 67.5 * WK, 0.012], P_AT = [0.07, RAIL_C - 45 * WK, 0.012];
const toIN = (at) => (lx, ly, lz) => IN(at[0] + lx * WK, at[1] + ly * WK, at[2] + lz * WK);
const wAt = toIN(W_AT), pAt = toIN(P_AT);
// 端子（世界坐标；位置是 11-16 在场景里对产品库模型打射线量的，毫米，同 14 / 15 / 16 的 w01p-power.js）：
//   W01P 顶上黑色电源插头两个进线孔前后排（x 3，z 18 / 23，孔底 y 133）：远的那根（红 +V）走高一层接后孔，近的那根（黑 −V）走低一层接前孔，两根不交叉——哪个孔是正极模型上看不出来，待核；
//   底下绿色端子（x −6.8～6.7、z 14～50.6，底面 y≈12），进线孔在 x 3、每 4 mm 一个：内机那组 z 22 / 26，FQ12 那组 z 38 / 42（哪几位接什么待核）；底下靠前的 4G 天线座 (1, 0, 73)。
//   30W开关电源正面是台阶，端子区正面只到 z≈32：顶上 24V 输出 −V (x −4.9)、+V (4.9)，压线片 y 81；底下 220V 输入 N (−4.9)、L (4.9)，压线片 y 3.5；进线孔都在 z 23.5
const W_P = wAt(3, 133, 18), W_N = wAt(3, 133, 23);
// 11-19 照参考 35（用户圈图）：内机通讯线接端子排右边那几个，靠左边留给 FQ12 的 485
const W_A1 = wAt(3, 12, 38), W_B1 = wAt(3, 12, 42), W_A2 = wAt(3, 12, 22), W_B2 = wAt(3, 12, 26);
const W_ANT = wAt(1, 0, 73);

const P_VP = pAt(4.9, 81, 23.5), P_VN = pAt(-4.9, 81, 23.5), P_L = pAt(4.9, 3.5, 23.5), P_N = pAt(-4.9, 3.5, 23.5);
const W_MID = [0, 67.5 * WK, 43 * WK]; // W01P 机身中心（相对它自己的原点）：第 ③ 章浮起来转的轴
const BOX_TOP = WBY + WBH + 0.06; // 电箱顶上：线从这里进墙
// 镜头：BOXV 正对墙上电箱；MIDV 电控盒和电箱同时入画（安装演示拉通讯线时用）
const BOXV = (() => { const t = new THREE.Vector3(...IN(0.0, 0.27, 0.08)); return { pos: t.clone().add(new THREE.Vector3(0.35, 0.12, 1).normalize().multiplyScalar(1.05)).toArray(), target: t.toArray() }; })();
const MIDV = (() => { const t = new THREE.Vector3(1.7, 1.6, -2.75); return { pos: t.clone().add(new THREE.Vector3(0.5, 0.25, 1).normalize().multiplyScalar(6.2)).toArray(), target: t.toArray() }; })(); // 目标压低：电箱在底部面板上方，电控盒在画面上部
// 电控盒里的走线深度照第五版不变：通讯线走在 WB（从前侧板下孔出盒）
const WB = 0.046;
const bg = new THREE.Group();
bg.position.set(...ERb(0, 0, 0));
world.add(bg);
{
  const shellM = mat("#e2e5e6", { rough: 0.5 });
  block(bg, [0, 0.232, -0.083], [0.12, 0.238, 0.303], shellM);
  block(bg, [0, 0.027, -0.083], [0.12, 0.033, 0.303], shellM);
  block(bg, [0, 0.033, -0.083], [0.12, 0.232, -0.077], shellM);
  block(bg, [0, 0.033, 0.297], [0.12, 0.232, 0.303], shellM);
  block(bg, [0, 0.033, -0.077], [0.004, 0.232, 0.297], mat("#cdd2d6"));
  const pcb = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.12), new THREE.MeshStandardMaterial({ map: PCB_TEX, roughness: 0.55 }));
  pcb.rotation.y = Math.PI / 2;
  pcb.position.set(0.0055, 0.166, 0.11);
  bg.add(pcb);
  block(bg, [0.004, 0.038, -0.06], [0.024, 0.09, 0.28], mat("#c3c8cc", { rough: 0.6 }));
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.052), new THREE.MeshStandardMaterial({ map: TERM_TEX, roughness: 0.6 }));
  strip.rotation.y = Math.PI / 2;
  strip.position.set(0.0245, 0.064, 0.11);
  bg.add(strip);
  // 过线孔上的黑色橡胶护线圈：前侧板一个走 W01P 的通讯线，顶板一个走内外机线，后侧板一个走原线控器的线
  const gm = mat("#2a2e31", { rough: 0.7 });
  cyl(bg, 0.0065, 0.01, [0.075, 0.235, -0.06], gm, { segments: 16 });
  cyl(bg, 0.0065, 0.01, [WB, 0.13, 0.3], gm, { axis: "z", segments: 16 });
  cyl(bg, 0.0065, 0.01, [0.045, 0.1235, -0.08], gm, { axis: "z", segments: 16 });
}
// 盖板（内机接线处外壳）：四颗螺丝固定，安装时拧下螺丝整块取下，接完线、上电试好再装回；材质单独一份，取下时淡出
const lidMats = [new THREE.MeshStandardMaterial({ color: "#e2e5e6", roughness: 0.5, transparent: true }), new THREE.MeshStandardMaterial({ map: STICKER_TEX, roughness: 0.6, transparent: true }), new THREE.MeshStandardMaterial({ color: "#8d959b", roughness: 0.4, metalness: 0.4, transparent: true })];
const ebLid = new THREE.Group();
ebLid.position.set(0.12, 0.03, 0.11);
bg.add(ebLid);
box(ebLid, [0.006, 0.205, 0.386], [0.003, 0.1025, 0], lidMats[0]);
{
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.085), lidMats[1]);
  sticker.rotation.y = Math.PI / 2;
  sticker.position.set(0.0065, 0.12, 0);
  ebLid.add(sticker);
}
const ebScrews = new THREE.Group(); // 四颗螺丝：开盖时先拧出来
ebLid.add(ebScrews);
for (const dy of [0.016, 0.189]) {
  for (const dz of [-0.175, 0.175]) {
    cyl(ebScrews, 0.007, 0.004, [0.008, dy, dz], lidMats[2], { axis: "x", segments: 12 });
    cyl(ebScrews, 0.0025, 0.012, [0, dy, dz], lidMats[2], { axis: "x", segments: 8 }); // 螺杆：拧出来时看得见
  }
}
// 盖板、检修口的开合：0 关 / 1 开。点电控盒（或它的标签）开盖，再点一下盖上；开盖时吊顶检修口一起打开
const COVER = { t: 0, goal: 0, hatchT: 0, hatchGoal: 0 };
const lidToggle = () => {
  const open = COVER.goal < 0.5;
  COVER.goal = COVER.hatchGoal = open ? 1 : 0;
};
const ebTag = tag(bg, `电控盒 <i class="hint">点击开盖</i>`, [0.14, -0.035, 0.05], "tag tag-dim");
const ebHint = ebTag.element.querySelector(".hint");
const ebFocus = focusable(bg, { dir: [0.85, 0.12, 0.5], dist: 0.85, tag: ebTag, action: lidToggle });
// 盒里的接点：盖板装回后藏起来（W01P 不从内机取电，只标 485 口）
const inTags = [tag(bg, "主板 485 通讯口", [0.03, 0.1, 0.134], "tag tag-dim")];

// 墙上 W01P 电箱：照本地控制箱（FQ12）的画法（cabinet），门一直开着；两个方案都有
const WBOX = cabinet({ at: [WBX, WBY, WBZ], w: WBW, h: WBH, d: WBD, plate: ["空调控制", "电箱"], name: "W01P 电箱", rails: [RAIL_C - 0.015] });
X.toggle(WBOX, true);
WBOX.tag.userData.hidden = WBOX.tag.userData.noId = true;
// W01P 造型：产品库模型 + 正面四个指示灯（从上到下：电源、运行、4G、故障；位置是 01 场景按模型量的，挂在造型上跟着浮起来转）
//   k：模型 1 毫米在场景里是几米（电箱里用 WK；方案库 ⑥ 飞入的那个用 1，外面再按 WK 缩放）
function w01pModel(k = WK) {
  const g = new THREE.Group();
  g.add(X.product("W01P", k * 1000));
  const leds = {};
  for (const [key, y] of [["pwr", 76.8], ["run", 70.4], ["net", 64.0], ["err", 57.7]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.2 * k, 1.4 * k, 0.6 * k), new THREE.MeshStandardMaterial({ color: "#4a5055", emissive: "#000000", emissiveIntensity: 0, roughness: 0.35 }));
    m.position.set(2.2 * k, y * k, 86.5 * k);
    g.add(m);
    leds[key] = m;
  }
  return { g, leds };
}
// W01P：装好之前不显示（安装演示）；点产品卡片飞到它、只让它闪
const w01p = piece("W01P", WBOX.inside);
w01p.position.set(...W_AT);
w01p.userData.lift = 0.12;
const W = w01pModel();
// 演示第 ③ 章：W01P 先浮在电箱前面慢慢转着亮相，第 ④ 章第 1 步才卡到导轨上（照 10 的 B25LG）。转轴放在机身中心
const wPivot = new THREE.Group();
wPivot.position.set(...W_MID);
w01p.add(wPivot);
W.g.position.set(-W_MID[0], -W_MID[1], -W_MID[2]);
wPivot.add(W.g);
const WF = { t: 1, goal: 1 }; // 0 浮在电箱前面，1 卡在导轨上
const w01pTag = tag(w01p, `W01P · 墙上电箱 <b data-screen="w01p"></b>`, [0.06, WBH - W_AT[1] + 0.1, 0.17], "tag tag-hl"); // 放在电箱上方：电箱下方的高度上是 4G 温湿度的标签
focusable(w01p, { dir: [0.35, 0.12, 1], dist: 0.9, tag: w01pTag });
w01pTag.userData.rank = 75; // 和 4G 温湿度的标签挤在一起时，留 W01P 的
// 30W开关电源（产品库模型，11-16 用户：每个 W01P 配一个）：和电箱一起出现，点产品卡片飞到它
const psu = piece("30W开关电源", WBOX.inside);
psu.position.set(...P_AT);
psu.userData.lift = 0.08;
psu.add(X.product("30W开关电源", WS));
const psuTag = tag(psu, "30W开关电源 · 220V 转 24V", [0.03, -0.045, 0.12], "tag tag-dim");
focusable(psu, { dir: [0.35, 0.12, 1], dist: 0.75, tag: psuTag });
// 30W开关电源顶上出 24V，接 W01P 顶上的电源插头：两根短线（红 +V、黑 −V），W01P 卡上导轨后才出现；红线走高一层接插头后孔、黑线走低一层接前孔，两根不交叉
const dcG = new THREE.Group();
world.add(dcG);
const acG = new THREE.Group(); // 电箱就近取电那根线：电箱没装之前（演示第 ① ② 章）一起藏起来
world.add(acG);
function dc24(P, sh = (p) => p) {
  const YR = W_P[1] + 0.028, YB = W_P[1] + 0.016;
  core(P, [[P_VP[0], P_VP[1] - 0.004, P_VP[2]], [P_VP[0], YR, P_VP[2]], [W_P[0], YR, P_VP[2]], [W_P[0], YR, W_P[2]], W_P].map(sh), CORE_R);
  core(P, [[P_VN[0], P_VN[1] - 0.004, P_VN[2]], [P_VN[0], YB, P_VN[2]], [W_N[0], YB, P_VN[2]], [W_N[0], YB, W_N[2]], W_N].map(sh), CORE_N);
}
dc24(dcG);
{
  // 电箱就近取 220V：护套线从墙里出来、穿进箱顶，沿箱里右边往下，到电源右下方剥开，芯线往左、从下往上插进 30W开关电源底下的 L N（墙里那段不画）
  const [xs, ys, zs] = IN(0.17, 0.12, 0.03), xe = IN(0.12, 0, 0)[0], sc2 = 0.0022;
  cable(acG, [[xs, BOX_TOP, Z0 - 0.05], [xs, BOX_TOP, zs], [xs, ys, zs], [xe, ys, zs]], { r: 0.0034, bend: 0.02 });
  core(acG, [[xe - 0.003, ys + sc2, zs], [P_L[0], ys + sc2, zs], [P_L[0], ys + sc2, P_L[2]], [P_L[0], P_L[1] - 0.01, P_L[2]], P_L], CORE_L);
  core(acG, [[xe - 0.003, ys - sc2, zs], [P_N[0], ys - sc2, zs], [P_N[0], ys - sc2, P_N[2]], [P_N[0], P_N[1] - 0.01, P_N[2]], P_N], CORE_N);
  tag(acG, "220V 就近取电", [xs + 0.1, BOX_TOP + 0.06, zs], "tag tag-dim tag-close");
}

// 接线：内机这头照安装视频（第五版的走法，11-16 起插主板 RS485 口）——主板 RS485 口 → 黑、蓝芯往前 → 护套线从电控盒前侧板下孔出盒；
//   出盒后：往外让开电控盒 → 往下到机身底下 → 在吊顶里往后走到后墙（避开原线控器的线）→ 沿后墙往西 → 顺墙往下到电箱顶 → 穿进电箱、沿左边往下 →
//   在 W01P 左下方剥开 → 芯线往右到 W01P 底下，从下往上插进 485 端子（内机那组）。这是 W01P 和内机之间唯一的一根线（用户 2026-11-05 定）
//   原线控器的线照旧插在线控通讯端子（WIRED）上，从后侧板出去，沿吊顶里走到后墙，在墙里暗敷到面板；F1 F2 内外机线从顶板出去 → 外机（见冷媒管那段）
const sc = 0.0022; // 一对芯线的间距（半个）
const zF1 = 0.2418, zF2 = 0.1953, zWa = 0.186, zWb = 0.178; // 端子排、主板插座上各个接点（对着贴图）
const zRa = 0.138, zRb = 0.1305, yR = 0.1345; // 主板 RS485 口两个插孔（贴图第 2、3 个）和芯线走的高度：比原线控器那对高 1 cm，两对线不碰
const busIn = [
  core(world, [ERb(WB, 0.13 + sc, 0.268), ERb(WB, 0.13 + sc, 0.25), ERb(WB, yR + sc, 0.25), ERb(WB, yR + sc, zRa), ERb(0.008, yR + sc, zRa)], CORE_A),
  core(world, [ERb(WB, 0.13 - sc, 0.268), ERb(WB, 0.13 - sc, 0.25), ERb(WB, yR - sc, 0.25), ERb(WB, yR - sc, zRb), ERb(0.008, yR - sc, zRb)], CORE_B),
  foil(world, ERb(WB, 0.13, 0.265), [0, 0, -1]),
];
const SE = IN(-0.13, 0.09, 0.01); // 通讯线在电箱里剥开的位置（W01P 左下方）
const busSheath = [ERb(WB, 0.13, 0.265), ER(WB, 0.13, 0.1), ER(0.076, 0.13, 0.1), ER(0.076, -0.035, 0.1), ER(0.076, -0.035, Z0 + 0.015 - UZ), [WBX - 0.175, UY - 0.035, Z0 + 0.015], [WBX - 0.175, BOX_TOP - 0.01, Z0 + 0.015], [WBX - 0.175, BOX_TOP - 0.01, SE[2]], IN(-0.175, 0.09, 0.01), SE];
// 两根芯线：剥开后往右走到 W01P 底下，往前到各自的端子位，再往上插进去（一根偏左、一根偏右 1.5 mm，不叠在一起）
const coreUp = (P, [x0, y0, z0], T, y, dx, color) => core(P, [[x0, y0, z0], [T[0] + dx, y, z0], [T[0] + dx, y, T[2]], [T[0] + dx, T[1] - 0.012, T[2]], [T[0] + dx, T[1], T[2]]], color);
const busOut = [
  coreUp(world, [SE[0] + 0.003, SE[1] + sc, SE[2]], W_A1, SE[1] + sc, -0.0015, CORE_A),
  coreUp(world, [SE[0] + 0.003, SE[1] - sc, SE[2]], W_B1, SE[1] - sc, 0.0015, CORE_B),
  foil(world, SE, [1, 0, 0]),
];
const bus = growable(cable(world, busSheath, { own: true, r: 0.003, bend: 0.03 }), G_BUS, { starts: busIn, ends: busOut });
const busRoute = [ERb(0.008, yR, zRa), ERb(WB, yR, zRa), ERb(WB, yR, 0.25), ...busSheath, [W_A1[0], SE[1], SE[2]], [W_A1[0], SE[1], W_A1[2]], W_A1]; // 指令光点走的路
const busTag = tag(world, "通讯线（2 芯屏蔽双绞线）→ 内机电控盒", [WBX - 0.175, 2.25, Z0 + 0.06], "tag tag-dim");
// 4G 天线（方案 1）：W01P 底下靠前的天线座 → 往下一点 → 往右到 W01P 和电源中间的空当 → 往上到箱顶下面 → 往右 → 穿出箱顶，吸盘天线吸在电箱顶上。
//   黑色天线线，安装演示时「长出来」；方案 2 不接（上云走 FQ12 的 4G）
const GX = IN((W_AT[0] + 13.5 * WK + P_AT[0] - 17.5 * WK) / 2, 0, 0)[0]; // W01P 和 30W开关电源中间空当的正中
const AX = IN(0.14, 0, 0)[0], AY = WBY + WBH + 0.02; // 吸盘天线在箱顶上的位置（箱顶上沿）
const ANT_PATH = [[W_ANT[0], W_ANT[1] + 0.004, W_ANT[2]], [W_ANT[0], W_ANT[1] - 0.02, W_ANT[2]], [GX, W_ANT[1] - 0.02, W_ANT[2]], [GX, WBY + WBH - 0.04, W_ANT[2]], [AX, WBY + WBH - 0.04, W_ANT[2]], [AX, AY + 0.004, W_ANT[2]]];
const ANTP = [AX, AY + 0.17, W_ANT[2]]; // 上云弧线的起点：天线顶上
const antG = new THREE.Group();
world.add(antG);
// 天线：天线座上拧的金色接头（天线线一开始长就有）+ 箱顶上的黑色吸盘底座和竖着的鞭状天线（线长到了才有）
function antenna(P, sh = (p) => p) {
  const M = mat("#1d1f22", { rough: 0.45 });
  const nut = cyl(P, 0.0045, 0.012, sh([W_ANT[0], W_ANT[1] - 0.005, W_ANT[2]]), mat("#c9a23a", { rough: 0.3, metal: 0.8 }), { segments: 12 });
  const top = [cyl(P, 0.022, 0.014, sh([AX, AY + 0.007, W_ANT[2]]), M, { segments: 24 }), cyl(P, 0.005, 0.15, sh([AX, AY + 0.089, W_ANT[2]]), M, { segments: 12 })];
  return { nut, top };
}
const ANT = antenna(antG);
const antC = growable(wireTube(antG, ANT_PATH, 0.0022, new THREE.MeshStandardMaterial({ color: "#1d1f22", roughness: 0.45, emissive: "#000000", emissiveIntensity: 0 }), 0.015), "#7cc6ff", { starts: [ANT.nut], ends: ANT.top });
tag(antG, "4G 天线 · 吸在电箱顶上", [AX + 0.06, AY + 0.2, W_ANT[2]], "tag tag-dim");
// F1 F2：芯线从端子往外、往上一点，沿端子排上方往里走，顺着盒子里头往上（护套线在冷媒管那段画）
core(world, [ERb(0.026, TERM.y, zF1), ERb(0.075, TERM.y, zF1), ERb(0.075, 0.089, zF1), ERb(0.075, 0.089, -0.058), ERb(0.075, 0.205, -0.058)], "#3b6fc9");
core(world, [ERb(0.026, TERM.y, zF2), ERb(0.075, TERM.y, zF2), ERb(0.075, 0.085, zF2), ERb(0.075, 0.085, -0.062), ERb(0.075, 0.205, -0.062)], "#e0b33a");
// 原线控器（原厂线，红、白芯）也并在线控通讯端子上，护套线从后侧板出去，在吊顶里往东绕开 485 线，走到后墙、钻进墙里（墙里暗敷到面板，那段画虚线）
const WCX = 2.75, WCY = 1.4;
core(world, [ERb(0.008, 0.1257, zWa), ERb(0.045, 0.1257, zWa), ERb(0.045, 0.1257, -0.05)], CORE_R);
core(world, [ERb(0.008, 0.1213, zWb), ERb(0.045, 0.1213, zWb), ERb(0.045, 0.1213, -0.05)], CORE_W);
cable(world, [ERb(0.045, 0.1235, -0.047), ERb(0.045, 0.1235, -0.11), ERb(0.045, -0.06, -0.11), ERb(0.2, -0.06, -0.11), [EX + 0.2, UY - 0.06, Z0 + 0.03], [WCX, UY - 0.06, Z0 + 0.03], [WCX, UY - 0.06, Z0 - 0.06]], { bend: 0.03 });

// 原线控器：空调原厂配的墙上面板（86 盒大小，方形白壳、蓝色背光液晶、下排触摸键），库管员在房间里手动开关、调温用；
//   线在墙里暗敷，接到内机主板的线控通讯端子（W01P 的通讯线接主板 RS485 口，两者能否同时用待核）。屏幕跟着内机：开机亮背光，显示设定温度和正在做的动作
const wc = new THREE.Group();
wc.position.set(WCX, WCY, Z0);
world.add(wc);
const WCW = 0.125; // 86 mm 面板放大约 1.45 倍，房间全景里也看得清
box(wc, [WCW, WCW, 0.013], [0, 0, 0.0065], mat("#f3f4f2", { rough: 0.35 }));
const WC_FACE = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#f6f7f5";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#e1e4e3";
  g.lineWidth = 6;
  g.strokeRect(3, 3, w - 6, h - 6);
  g.strokeStyle = "#3a3f45";
  g.lineWidth = 9;
  g.lineCap = "round";
  g.beginPath();
  g.arc(420, 62, 24, -Math.PI * 0.32, Math.PI * 1.32);
  g.stroke();
  g.beginPath();
  g.moveTo(420, 30);
  g.lineTo(420, 60);
  g.stroke();
  g.lineWidth = 7;
  const y = 440;
  for (const dy of [-16, 0, 16]) (g.beginPath(), g.moveTo(52, y + dy), g.lineTo(96, y + dy), g.stroke());
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    g.ellipse(150 + Math.cos((k * Math.PI) / 2) * 13, y + Math.sin((k * Math.PI) / 2) * 13, 12, 6, (k * Math.PI) / 2, 0, Math.PI * 2);
    g.stroke();
  }
  g.beginPath();
  g.moveTo(208, y + 12);
  g.lineTo(228, y - 12);
  g.lineTo(248, y + 12);
  g.moveTo(278, y - 12);
  g.lineTo(298, y + 12);
  g.lineTo(318, y - 12);
  g.stroke();
  g.beginPath();
  g.arc(372, y, 20, 0, Math.PI * 2);
  g.moveTo(372, y - 11);
  g.lineTo(372, y);
  g.lineTo(381, y + 6);
  g.stroke();
  g.beginPath();
  g.moveTo(426, y - 18);
  g.lineTo(426, y + 4);
  g.quadraticCurveTo(436, y + 22, 458, y + 14);
  g.moveTo(436, y + 2);
  g.lineTo(460, y - 20);
  g.stroke();
});
{
  const face = new THREE.Mesh(new THREE.PlaneGeometry(WCW, WCW), new THREE.MeshStandardMaterial({ map: WC_FACE, roughness: 0.35 }));
  face.position.z = 0.0131;
  wc.add(face);
}
const lcdCan = document.createElement("canvas");
lcdCan.width = 480;
lcdCan.height = 360;
const lcdTex = new THREE.CanvasTexture(lcdCan);
lcdTex.colorSpace = THREE.SRGBColorSpace;
const lcdM = new THREE.MeshStandardMaterial({ map: lcdTex, emissive: "#ffffff", emissiveMap: lcdTex, emissiveIntensity: 0, roughness: 0.3 });
{
  const lcd = new THREE.Mesh(new THREE.PlaneGeometry(WCW * 0.7, WCW * 0.525), lcdM);
  lcd.position.set(0, WCW * 0.06, 0.0133);
  wc.add(lcd);
}
let lcdKey = "";
// modes：屏幕左边一列显示正在做的动作（制冷 / 制热 / 除湿 / 加湿，都没有就是送风）
function drawLcd(on, set, modes) {
  const key = `${on}|${set}|${modes}`;
  if (key === lcdKey) return;
  lcdKey = key;
  const g = lcdCan.getContext("2d"), w = lcdCan.width, h = lcdCan.height;
  const bgr = g.createLinearGradient(0, 0, 0, h);
  bgr.addColorStop(0, on ? "#c9dcff" : "#3a4048");
  bgr.addColorStop(1, on ? "#a9c6ff" : "#30353c");
  g.fillStyle = bgr;
  g.fillRect(0, 0, w, h);
  g.fillStyle = g.strokeStyle = on ? "#141c3d" : "#454b53";
  g.textAlign = "center";
  if (on) {
    for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) (g.beginPath(), g.arc(w / 2 + sx * (40 + i * 22), 30, 6 + i * 0.6, 0, Math.PI * 2), g.fill());
    g.font = "bold 34px 'PingFang SC','Microsoft YaHei',sans-serif";
    g.fillText("设定温度", w / 2, 96);
    g.font = "bold 136px ui-monospace,Menlo,monospace";
    g.fillText(String(Math.round(set)), w / 2 - 12, 250);
    g.font = "bold 34px 'PingFang SC',sans-serif";
    g.fillText("℃", w / 2 + 104, 146);
    g.font = "bold 27px 'PingFang SC','Microsoft YaHei',sans-serif";
    g.textAlign = "left";
    (modes.length ? modes : ["送风"]).forEach((m, i) => g.fillText(m, 14, 170 + i * 40));
  }
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(104, 70);
  g.lineTo(104, 330);
  g.moveTo(w - 96, 70);
  g.lineTo(w - 96, 330);
  g.globalAlpha = on ? 0.9 : 0.5;
  g.stroke();
  g.globalAlpha = 1;
  lcdTex.needsUpdate = true;
}
drawLcd(true, TGT_T + STRAT, []);
const wcTag = tag(wc, "原线控器（空调原厂墙上面板）", [0, 0.11, 0.03], "tag tag-dim");
focusable(wc, { dir: [0.2, 0.1, 1], dist: 0.9, tag: wcTag });
{
  // 墙里暗敷的线：吊顶下面画一条淡淡的虚线，表示线控器的线从墙里接到吊顶里的内机
  const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(WCX, CEIL - 0.01, Z0 + 0.003), new THREE.Vector3(WCX, WCY + WCW / 2 + 0.005, Z0 + 0.003)]), new THREE.LineDashedMaterial({ color: "#8d969d", dashSize: 0.035, gapSize: 0.025, transparent: true, opacity: 0.75 }));
  ln.computeLineDistances();
  world.add(ln);
}

// ---------- 冷媒管（气管粗、液管细）：从蒸发器背面接出，穿屋面接屋面外机；F1 F2 通讯线跟着一起走 ----------
const OFF = [0.05, -0.06, 0.05];
const ODX = 1.25, ODZ = -2.28;
{
  const pts = [U(0.0, 0.2, -0.34), U(0.0, 0.2, -0.52), U(0.88, 0.2, -0.52), [UX + 0.88, H + 0.28, UZ - 0.52], [UX + 0.88, H + 0.28, ODZ - 0.05], [ODX + 0.5, H + 0.28, ODZ - 0.05]];
  pipe(world, pts, 0.022, REFRIG, { circuit: "dx" });
  pipe(world, pts.map(([x, y, z]) => [x + OFF[0], y + OFF[1], z + OFF[2]]), 0.013, REFRIG, { circuit: "dx" });
  block(world, [UX + 0.8, H - SLAB - 0.01, UZ - 0.6], [UX + 1.05, H + 0.04, UZ - 0.38], MAT.conc); // 穿屋面套管
  // F1 F2 内外机线：芯线从端子排往上，护套线从电控盒顶板出去，和冷媒管并排走、一起穿屋面，接外机
  cable(world, [ERb(0.075, 0.2, -0.06), ERb(0.075, 0.33, -0.06), ER(0.075, 0.33, -0.44), [UX + 0.98, UY + 0.33, UZ - 0.44], [UX + 0.98, H + 0.2, UZ - 0.44], [UX + 0.98, H + 0.2, ODZ + 0.06], [ODX + 0.475, H + 0.2, ODZ + 0.06]], { r: 0.0034, bend: 0.03 });
}
block(world, [ODX - 0.55, H, ODZ - 0.35], [ODX + 0.55, H + 0.099, ODZ + 0.35], MAT.conc); // 顶面比外机底低 1 mm：外机支脚比机身宽，原来支脚顶面和墩子同面会忽闪
const odu = outdoorUnit(world, [ODX, H + 0.1, ODZ], { w: 0.95, h: 0.78, d: 0.36, fans: 1 });
odu.v = 0;
const oduTag = tag(odu.g, `直膨机外机 <b data-screen="odu"></b>`, [0, 1.05, 0], "tag tag-dim");
focusable(odu.g, { dir: [0.2, 0.4, 1], dist: 2.6, tag: oduTag });
// 冷凝水：从接水盘接出，就近穿后墙排到室外；加湿进水：从后墙进来接加湿罐底部（都不从货架上方过）
pipe(world, [U(-0.06, 0.025, -0.34), U(-0.06, 0.025, -0.57), U(-0.06, -0.03, -0.57), U(-0.06, -0.03, -0.75)], 0.014, DRAIN, { circuit: "drain" });
const drainTag = tag(world, "冷凝水 → 穿后墙排室外", U(-0.06, -0.3, -0.5), "tag tag-dim tag-close");
pipe(world, [U(-0.33, 0.026, 0.24), U(-0.36, 0.026, 0.24), U(-0.36, 0.026, -0.75)], 0.008, "#6fb6e8", { circuit: "hum" });
const waterTag = tag(world, "加湿进水 ← 穿后墙", U(-0.36, -0.3, -0.62), "tag tag-dim tag-close");

// ---------- 墙上的温湿度：后墙，挨着原线控器（用户 2026-11-04 定），和线控器一样高 ----------
// 我们的 4G 温湿度（蓝标签）给空调用；客户原有的 GSP 监测测点（灰）独立运行、不接空调（附录 3 第十一条：监测系统不得与温湿度调控设备联动）
const SK = 1.5, SNX = WCX - 0.2, SNY = WCY - 0.0645 * SK, SNZ = Z0 + 0.003; // 机身 70×86 mm 放大 1.5 倍，中心和线控器对齐、隔 7 cm
const sens = piece("4G温湿度");
sens.position.set(SNX, SNY, SNZ);
sens.add(X.product("4G温湿度", SK));
sens.userData.lift = 0.12; // 演示第 ③ 章出现时从 12 cm 上面落到墙上
const GSP_TAGS = []; // 演示第 ① 章：湿度超限时这两个标签闪红
for (const [x, k] of [[-3.75, 1], [-1.95, 2]]) {
  const g = new THREE.Group();
  g.position.set(x, 1.55, Z0 + 0.003);
  world.add(g);
  box(g, [0.07, 0.1, 0.025], [0, 0.05, 0.0125], mat("#f2f2ef", { rough: 0.6 }));
  box(g, [0.05, 0.03, 0.002], [0, 0.065, 0.026], mat("#24302a", { rough: 0.3 }));
  ball(g, 0.004, [0.022, 0.02, 0.026], mat("#2fbf71", { emissive: "#2fbf71", emissiveIntensity: 1.5 }));
  const t = tag(g, `GSP 监测测点 ${k}（客户原有 · 不接空调）`, [0, 0.2, 0.03], "tag tag-dim");
  GSP_TAGS.push(t);
  focusable(g, { dir: [0.2, 0.1, 1], dist: 0.8, tag: t });
}
// 产品造型 11-05 换成 main 的新模型（整块贴图：左上天线管、正面液晶屏固定写着 26.8℃ / 47.5%RH、下面挂探头线）。读数贴片按新模型重新量（2026-11-06，正对着截图量）：
//   屏幕中心在机身中线右边 16.5 mm、离模型底边（探头线最低点）109 mm，屏幕约 56.5 × 48 mm（已含放大 1.5 倍）；机身正面在 z = 27.6 mm，贴片离开 0.6 mm
const LCD_AT = [0.0165, 0.1089, 0.0282], LCD_WH = [0.0565, 0.0482];
const LCD = (() => {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 132;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(...LCD_WH), new THREE.MeshBasicMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.position.set(...LCD_AT);
  sens.add(m);
  let last = "";
  return (T, rh, lost) => {
    const key = `${fmt(T)}|${Math.round(rh)}|${lost}`;
    if (key === last) return;
    last = key;
    const g = c.getContext("2d");
    g.fillStyle = "#d3d8d4"; // 和模型液晶屏一样的浅灰底、黑字
    g.fillRect(0, 0, 160, 132);
    g.fillStyle = "#16191d";
    g.textAlign = "right";
    g.font = "bold 46px ui-monospace,Menlo,monospace";
    g.fillText(fmt(T), 118, 62);
    g.font = "bold 38px ui-monospace,Menlo,monospace";
    g.fillText(String(Math.round(rh)), 102, 116);
    g.textAlign = "left";
    g.font = "bold 20px sans-serif";
    g.fillText("℃", 122, 60);
    g.font = "bold 17px sans-serif";
    g.fillText("%RH", 106, 114);
    g.font = "bold 13px sans-serif";
    g.fillStyle = lost ? "#c62f22" : "#16191d";
    g.fillText(lost ? "4G ×" : "4G ▮▮▮", 6, 15);
    t.needsUpdate = true;
  };
})();
const sensTag = tag(sens, `4G 温湿度 <b data-screen="sens"></b>`, [0.018, -0.03, 0.05], "tag tag-hl"); // 新模型底下挂探头线，标签放在探头下面
focusable(sens, { dir: [0.25, 0.15, 1], dist: 0.9, tag: sensTag });

// ---------- 方案 2：本地控制箱（FQ12），装在后墙，485 线沿墙接到 W01P 电箱 ----------
const FQX = 0.25; // 往西挪开一点：东边后墙上是 4G 温湿度和原线控器
const CAB = cabinet({ at: [FQX, 1.0, Z0 + 0.11], w: 0.5, h: 0.6, d: 0.2, plate: ["本地闭环", "控制箱"], name: "本地控制箱" });
const FQ = din(CAB, "FQ12", [0, 0.17], { scale: 2.4, text: "FQ12", labelAt: [0, 0.4, 0.2] });
FQ.userData.label.userData.hidden = FQ.userData.label.userData.noId = true; // 柜外有常显标签，柜里这个不重复
X.toggle(CAB, true); // 门一直开着，FQ12 露出来
CAB.tag.userData.hidden = CAB.tag.userData.noId = true;
const fqTag = tag(CAB.g, `FQ12 本地闭环 <b data-screen="fq"></b>`, [0, 0.75, 0.12], "tag tag-hl"); // 放在箱子上方：箱子下方的高度上是 4G 温湿度的标签
// FQ12 → W01P 底下 485 端子的另一组（接法待核；2026 产品列表写 W01P 有 RS-485×4）：护套线从 FQ12 箱底出来，沿后墙往东走到 W01P 电箱底下，从箱底穿进去，
//   剥开，芯线往上、往左到 W01P 底下，往前到端子位，再从下往上插进去（比内机那组靠前，两组线不碰）
const BUS = new THREE.Group();
world.add(BUS);
const A485 = IN(-0.03, 0.05, 0.089);
const FQ_PATH = [[FQX + 0.12, 1.0, Z0 + 0.06], [FQX + 0.12, 0.93, Z0 + 0.06], [FQX + 0.12, 0.93, Z0 + 0.015], [A485[0], 0.93, Z0 + 0.015], [A485[0], 0.93, A485[2]], A485];
const fqEnds = [[W_A2, -0.0015, 0.118], [W_B2, 0.0015, 0.122]].map(([T, dx, y], j) => {
  const x0 = A485[0] + dx, yy = IN(0, y, 0)[1];
  return core(BUS, [[x0, A485[1] - 0.003, A485[2]], [x0, yy, A485[2]], [T[0] + dx, yy, A485[2]], [T[0] + dx, yy, T[2]], [T[0] + dx, T[1] - 0.012, T[2]], [T[0] + dx, T[1], T[2]]], j ? CORE_B : CORE_A);
});
const fqC = growable(cable(BUS, FQ_PATH, { own: true, bend: 0.03 }), G_BUS, { ends: fqEnds });
const rsTag = tag(BUS, "485 通讯线 FQ12 → W01P", [(FQX + WBX) / 2, 0.85, Z0 + 0.06], "tag tag-dim");

// ---------- 数据流（和 10 一样）：4G 链路画成会流动的光带；电线上不另画线，指令光点沿真实电线走，走过的那根线亮一下。云端蓝、本地绿，断网变灰 ----------
// 方案 1：4G 温湿度 →（4G）→ 云平台；云平台 ⇄（4G）⇄ 电箱顶上的天线 ⇄（天线线）⇄ W01P →（485 通讯线）→ 内机
// 方案 2：4G 温湿度 → FQ12（本地，接法待核）；FQ12 →（485 线）→ W01P →（485 通讯线）→ 内机；FQ12 →（4G）→ 云平台（同步、补传）
// 云平台挪到画面右上（2026-11-06）：页面中上方是字幕和演示引导框，照 10 让开
const CLOUD = [3.3, 4.6, -2.4], CLOUD_AT = [CLOUD[0], CLOUD[1] - 0.1, CLOUD[2]];
// 云平台：几团白「云」+ 名字；断网时变灰
const cloudG = new THREE.Group();
cloudG.position.set(...CLOUD);
cloudG.scale.set(1, 0.85, 0.7);
world.add(cloudG);
const CLOUD_M = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#cfe5ff", emissiveIntensity: 0.45, roughness: 0.9 });
for (const [x, y, z, r] of [[0, 0.05, 0, 0.42], [0.46, -0.06, 0.02, 0.32], [-0.46, -0.08, 0.02, 0.3], [0.18, 0.28, -0.02, 0.28], [-0.2, 0.24, 0.02, 0.26], [0.78, -0.14, 0, 0.2], [-0.76, -0.15, 0, 0.19]]) ball(cloudG, r, [x, y, z], CLOUD_M).castShadow = false;
const cloudTag = tag(cloudG, `☁ 云平台 <b data-screen="cloud"></b>`, [0, 0.8, 0], "tag tag-main");
const C_CLOUD = new THREE.Color("#3fb6ff"), C_LOCAL = new THREE.Color("#2fbf71"), C_OFF = new THREE.Color("#9aa0a6");
const DOT_TEX = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(32, 32, 28, 0, Math.PI * 2);
  g.fill();
  return new THREE.CanvasTexture(c);
})();
const dot = (size) => {
  const p = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(3), 3)), new THREE.PointsMaterial({ size, sizeAttenuation: false, map: DOT_TEX, alphaTest: 0.05, transparent: true, depthTest: false, depthWrite: false }));
  p.renderOrder = 11;
  world.add(p);
  return p;
};
const beamTime = { value: 0 };
const LINKS = [];
// 4G 上云的画法和 10 风管机控制统一（10 又是照 08 能效检测）：发射点上方一组往上扩散的蓝色电波（signals.js 的 waves），一条往上拱的细弧线，
//   三颗小光点沿弧线一直往云上飞（数据在上报）；光点按镜头远近缩放，近看不挡东西、远看也找得到。
//   有事发生（上报读数、下发指令）时再走一颗带尾巴的光点，弧线同时变亮。断网时弧线变灰、光点和电波停掉。
// wireless：无线（弧线）；wave：发射点画电波（4G 发射才有）；cable：沿哪根真实的线走（不另画线，光点走过时那根线亮一下）；beat：电线上平时那颗慢点的方向
const FLY = new THREE.SphereGeometry(1, 12, 8);
function link(pts, { kind, wireless = false, wave = false, lift = 0.7, cable: cab = null, show, beat = 0, period = 3.2 }) {
  let P = pts.map((v) => new THREE.Vector3(...v));
  const Lk = { kind, show, beat, period, cable: cab, dot: dot(6), t: Math.random(), on: 0, boost: 0, live: 1 };
  if (wireless) {
    const [a, b] = P, mid = a.clone().lerp(b, 0.5);
    mid.y = Math.max(a.y, b.y) + lift;
    Lk.curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    P = Lk.curve.getPoints(48);
    Lk.base = new THREE.Color(kind === "local" ? C_LOCAL : C_CLOUD);
    Lk.color = Lk.base.clone();
    Lk.line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P), new THREE.LineBasicMaterial({ color: Lk.color, transparent: true, opacity: 0, depthTest: false, depthWrite: false }));
    Lk.line.renderOrder = 10;
    Lk.line.raycast = () => {};
    world.add(Lk.line);
    Lk.flies = [0, 1, 2].map(() => {
      const m = new THREE.Mesh(FLY, new THREE.MeshBasicMaterial({ color: Lk.color, transparent: true, depthTest: false, depthWrite: false }));
      m.renderOrder = 11;
      m.raycast = () => {};
      world.add(m);
      return m;
    });
    if (wave) Lk.wave = waves(world, pts[0], { color: kind === "local" ? "#2fbf71" : "#3fb6ff", size: 0.26 });
  }
  Lk.P = P;
  Lk.L = [0];
  for (let k = 1; k < P.length; k++) Lk.L.push(Lk.L[k - 1] + P[k].distanceTo(P[k - 1]));
  LINKS.push(Lk);
  return Lk;
}
function along(Lk, u) {
  const d = u * Lk.L[Lk.L.length - 1];
  let k = 1;
  while (k < Lk.L.length - 1 && Lk.L[k] < d) k++;
  const f = (d - Lk.L[k - 1]) / (Lk.L[k] - Lk.L[k - 1] || 1);
  return Lk.P[k - 1].clone().lerp(Lk.P[k], f);
}
// 发射点：4G 温湿度天线顶上、FQ12 控制箱顶上、W01P 电箱顶上的吸盘天线顶上（ANTP）
const SENP = [SNX - 0.051, SNY + 0.176, SNZ + 0.014], FQP = [FQX, 1.32, Z0 + 0.12];
const L_S2C = link([SENP, CLOUD_AT], { kind: "cloud", wireless: true, wave: true, show: (m) => m === 1 && SIM.online && !sens.userData.only }); // 演示里 W01P 上线（第 ⑤ 章）才有云平台
const L_W2C = link([ANTP, CLOUD_AT], { kind: "cloud", wireless: true, wave: true, lift: 0.5, show: (m) => m === 1 && SIM.online });
const L_ANT = link(ANT_PATH, { kind: "cloud", cable: antC, show: () => false }); // W01P 天线座 →（天线线）→ 箱顶天线，只跑光点
const L_S2F = link([SENP, FQP], { kind: "local", wireless: true, lift: 0.25, show: (m) => m === 2 });
const L_F2B = link([...FQ_PATH, A485], { kind: "local", cable: fqC, show: (m) => m === 2 && SIM.online, beat: -1, period: 2.4 });
const L_F2C = link([FQP, CLOUD_AT], { kind: "cloud", wireless: true, wave: true, show: (m) => m === 2 });
const L_BUS = link(busRoute.slice().reverse(), { kind: "local", cable: bus, show: () => false }); // W01P →（485 通讯线）→ 内机主板，只跑指令光点
// 弧线上的小标签（4G 无线）：链路亮着才显示
// 云平台挪到右上后两条弧线挨得近：W01P 那条标在弧线前段、4G 温湿度那条标在后段，免得叠在一起
const CHIPS = [[L_S2C, 0.72, "4G 无线"], [L_W2C, 0.32, "W01P · 4G"], [L_F2C, 0.3, "4G 无线"]].map(([Lk, u, text]) => {
  const t = tag(world, text, Lk.curve.getPoint(u).toArray(), "tag tag-4g");
  t.userData.noId = true; // 小标签不占编号
  return { Lk, t };
});
// 一次性的事件光点：头 + 三颗渐淡的尾巴，沿线跑一趟，到了执行 onArrive。hold：光点在路上时场景时钟停一下（现场是几秒钟的事），指令到了机器才动
const PULSES = [];
const TAIL = [[15, 1], [11, 0.55], [8, 0.32], [5, 0.18]];
function pulse(Lk, { reverse = false, color = C_CLOUD, dur = 0.9, hold = false, onArrive } = {}) {
  const parts = TAIL.map(([size, a], i) => {
    const p = dot(size);
    p.material.color.copy(color);
    p.material.opacity = a;
    p.renderOrder = 14 - i;
    return p;
  });
  PULSES.push({ Lk, reverse, t: 0, dur, parts, color, hold, onArrive });
}
const killPulse = (e) => e.parts.forEach((p) => (world.remove(p), p.geometry.dispose(), p.material.dispose()));
function updatePulses(dt) {
  for (let k = PULSES.length - 1; k >= 0; k--) {
    const e = PULSES[k], Lk = e.Lk, len = Lk.L[Lk.L.length - 1];
    e.t = Math.min(1, e.t + dt / e.dur);
    const gap = Math.min(0.14, len * 0.05) / len;
    e.parts.forEach((p, i) => {
      const u = e.reverse ? 1 - e.t + i * gap : e.t - i * gap;
      p.visible = u >= 0 && u <= 1;
      p.geometry.attributes.position.setXYZ(0, ...along(Lk, Math.min(1, Math.max(0, u))).toArray());
      p.geometry.attributes.position.needsUpdate = true;
    });
    if (Lk.cable) (Lk.cable.hot = Math.max(Lk.cable.hot, Math.sin(Math.PI * e.t))), Lk.cable.hotColor.copy(e.color);
    if (Lk.line) (Lk.boost = 1), Lk.color.copy(e.color);
    if (e.t >= 1) {
      PULSES.splice(k, 1);
      killPulse(e);
      e.onArrive?.();
    }
  }
}
function updateLinks(dt, st) {
  beamTime.value += dt;
  for (const Lk of LINKS) {
    const live = Lk.kind === "local" || SIM.cloud;
    Lk.on = ease(Lk.on, Lk.show(st.mode) ? 1 : 0, dt, 0.3);
    if (Lk.line) {
      Lk.boost = Math.max(0, Lk.boost - dt / 0.6);
      Lk.live = ease(Lk.live, live ? 1 : 0, dt, 0.3);
      if (Lk.boost === 0) Lk.color.copy(Lk.base);
      Lk.color.lerp(C_OFF, 1 - Lk.live);
      const show = Lk.on > 0.02;
      Lk.line.visible = show;
      Lk.line.material.opacity = (0.6 + 0.35 * Lk.boost) * Lk.on * (0.5 + 0.5 * Lk.live);
      Lk.line.material.color.copy(Lk.color);
      Lk.t = (Lk.t + dt * 0.3 * Lk.live) % 1;
      Lk.flies.forEach((m, i) => {
        m.visible = show && Lk.live > 0.1;
        if (!m.visible) return;
        m.position.copy(Lk.curve.getPoint((Lk.t + i / 3) % 1));
        m.scale.setScalar(THREE.MathUtils.clamp(camera.position.distanceTo(m.position) * 0.0042, 0.018, 0.2));
        m.material.opacity = Lk.on * Lk.live;
        m.material.color.copy(Lk.color);
      });
      Lk.wave?.(dt, Lk.on * Lk.live, camera);
      Lk.dot.visible = false;
      continue;
    }
    Lk.dot.visible = Lk.on > 0.9 && live && Lk.beat !== 0;
    if (!Lk.dot.visible) continue;
    Lk.t = (Lk.t + dt / Lk.period) % 1;
    Lk.dot.geometry.attributes.position.setXYZ(0, ...along(Lk, Lk.beat > 0 ? Lk.t : 1 - Lk.t).toArray());
    Lk.dot.geometry.attributes.position.needsUpdate = true;
    Lk.dot.material.color.copy(C_LOCAL);
  }
  for (const c of CHIPS) c.t.userData.hidden = c.Lk.on < 0.5;
}

// ---------- 状态推进：时钟、天气、开门、上报读数、策略、断网、超限（每帧一次） ----------
function reading() {
  const R = SIM.R, r = SIM.rnd;
  return { T: R.T + (r() - 0.5) * 0.08, rh: rhOf(R.T, R.w) + (r() - 0.5) * 0.3, Tret: R.T + STRAT + (r() - 0.5) * 0.1 };
}
function control(st, rd, who) {
  const next = decide(SIM.cmd, rd);
  const changed = next.tm !== SIM.cmd.tm || next.hm !== SIM.cmd.hm;
  if (!changed) {
    if (next.Ts !== SIM.cmd.Ts) (SIM.cmd.Ts = next.Ts), (SIM.R.cmd.Ts = next.Ts);
    return;
  }
  note(why(SIM.cmd, next, rd, who === "cloud" ? "云端" : "FQ12 "));
  SIM.cmd = next;
  const apply = () => (SIM.R.cmd = { ...next });
  if (SIM.quick) return apply();
  // 演示快进（每秒 100 分钟）：一夜要改十几次指令，每次都停下等光点会拖半分钟——指令立刻生效，光点照样从云平台经 W01P 走到内机（上一趟没走完就不再放）
  if (SIM.fast) {
    apply();
    if (who === "cloud" && !PULSES.length) pulse(L_W2C, { reverse: true, dur: 0.4, onArrive: () => pulse(L_ANT, { reverse: true, dur: 0.2, onArrive: () => pulse(L_BUS, { color: C_LOCAL, dur: 0.3 }) }) });
    return;
  }
  const bus = () => pulse(L_BUS, { color: C_LOCAL, dur: 0.45, hold: true, onArrive: apply });
  if (who === "cloud") pulse(L_W2C, { reverse: true, color: C_CLOUD, hold: true, onArrive: () => pulse(L_ANT, { reverse: true, color: C_CLOUD, dur: 0.5, hold: true, onArrive: bus }) });
  else pulse(L_F2B, { color: C_LOCAL, dur: 0.7, hold: true, onArrive: bus });
}
function report(st) {
  if (sens.userData.only) return; // 4G 温湿度还没装（演示前两章、方案库「传感器联动」原本状态）：没有读数可报
  if (!SIM.online) return; // 演示里 W01P 还没装好上线：没人按读数管，机组照墙上原线控器的设定跑
  const rd = reading();
  if (st.mode === 2) return control(st, rd, "fq");
  if (!SIM.cloud) return; // 断网：读数传不上去，云端策略停着
  if (SIM.fast || SIM.quick) return (SIM.lastSeen = SIM.t), control(st, rd, "cloud"); // 快进时读数每秒几十条，不一条条放光点（弧线上一直有光点在飞）
  pulse(L_S2C, { color: C_CLOUD, dur: 0.75, onArrive: () => SIM.mode === 1 && SIM.cloud && ((SIM.lastSeen = SIM.t), control(st, rd, "cloud")) });
}
// 方案 1 断网：照「机组停在最后一次指令」往后推算，多久会超出允许范围——看板先把后果说出来，曲线随后兑现
const outWhat = (T, rh) => (rh > TGT_RH + BAND_RH ? `湿度超过内控 ${TGT_RH + BAND_RH}%` : rh < TGT_RH - BAND_RH ? `湿度跌破内控 ${TGT_RH - BAND_RH}%` : T > TGT_T + BAND_T ? `温度超过内控 ${TGT_T + BAND_T} ℃` : T < TGT_T - BAND_T ? `温度跌破内控 ${TGT_T - BAND_T} ℃` : "");
const lawWhat = (T, rh) => (T > LAW.T ? `温度超过 ${LAW.T} ℃（阴凉库上限）` : rh > LAW.RH[1] ? `湿度超过 ${LAW.RH[1]}%（GSP 上限）` : rh < LAW.RH[0] ? `湿度跌破 ${LAW.RH[0]}%（GSP 下限）` : "");
// 现在已经在范围外（例如换天气后还没拉回来）：先等它回到范围里，再找下一次出界；一直回不来就直接说回不来
function forecast() {
  const R = { ...SIM.R, cmd: { ...SIM.R.cmd } };
  let wasIn = !outWhat(R.T, rhOf(R.T, R.w));
  for (let k = 1; k <= 1440; k++) {
    const t = SIM.t + k * 0.5;
    plantStep(R, 0.5, day(t), isDoor(t) || (SIM.door && t < SIM.doorUntil), S_());
    const what = outWhat(R.T, rhOf(R.T, R.w));
    if (!what) wasIn = true;
    else if (wasIn) return { at: SIM.t, h: k / 120, what };
  }
  if (!wasIn) return { at: SIM.t, h: 0, what: outWhat(SIM.R.T, rhOf(SIM.R.T, SIM.R.w)).replace("超过", "一直高于").replace("跌破", "一直低于") };
  return { at: SIM.t, h: null, what: "" };
}
window.__dxf = forecast; // 调试
const fcText = () => {
  const f = SIM.fc;
  if (!f || f.h == null) return "12 小时内还在范围里，但温湿度没人管";
  const left = f.h - (SIM.t - f.at) / 60;
  return left > 0.05 ? `照这样约 ${fmt(left)} 小时后${f.what}` : `${f.what}，没人管`;
};
function offlineNote(st) {
  if (st.mode === 1) {
    SIM.fc = forecast();
    note(`断网：读数传不上去，机组停在「${cmdText(SIM.cmd)}」；${fcText()}`, true);
  } else note("断网：FQ12 照常闭环，记录先存本地", true);
}
function openDoor(st, who) {
  st.door = SIM.door = true;
  SIM.doorUntil = SIM.t + DOOR_MIN;
  note(`${who}：库门开 ${DOOR_MIN} 分钟，走廊${S_().out[1] >= 70 ? "潮气" : S_().out[0] < 10 ? "冷空气" : S_().out[1] <= 30 ? "干热空气" : "空气"}进来`);
  if (st.mode === 1 && !SIM.cloud) SIM.fc = forecast();
  X.sync();
}
function closeDoor(st) {
  st.door = SIM.door = false;
  X.sync();
}
function alarmCheck(st) {
  const R = SIM.R, rh = rhOf(R.T, R.w);
  const out = Math.abs(R.T - TGT_T) > BAND_T || Math.abs(rh - TGT_RH) > BAND_RH;
  // 进场（换天气）后先把库房拉回允许范围，这段时间不算超限
  if (!SIM.settled) {
    if (!out) (SIM.settled = true), note(`${Math.round(SIM.t - SIM.t0)} 分钟拉回允许范围（${fmt(R.T)} ℃ / ${fmt(rh)}%）`);
    return;
  }
  if (!out) {
    if (SIM.alarmed) note("温湿度回到允许范围");
    SIM.outSince = null;
    SIM.alarmed = false;
    return;
  }
  SIM.outSince ??= SIM.t;
  if (SIM.alarmed || SIM.t - SIM.outSince < 10) return;
  SIM.alarmed = true;
  const what = (lawWhat(R.T, rh) || outWhat(R.T, rh)).replace(/（.*）/, "");
  if (st.mode === 1) note(SIM.cloud ? `${what} 已 10 分钟 → 云平台推告警到手机` : `${what}：断网，云端看不到、告警发不出去`, true);
  else note(SIM.cloud ? `${what} 已 10 分钟 → FQ12 推告警` : `${what}：FQ12 先记在本地，联网补推`, true);
  if (st.mode === 2 && !SIM.cloud) SIM.pending++;
}
function enterSeason(st, why) {
  PULSES.splice(0).forEach(killPulse);
  SIM.season = st.season;
  reset(st.mode, st.season);
  Object.assign(SIM, { settled: false, t0: SIM.t, cloud: st.cloud, door: st.door, nextBase: SIM.t });
  const S = S_(), R = SIM.R;
  note(`${why}${S.name}：室外 ${S.out[0]} ℃ / ${S.out[1]}%，库房 ${fmt(R.T)} ℃ / ${fmt(rhOf(R.T, R.w))}%，要${S.want}`);
  if (!st.cloud) offlineNote(st);
}
function advance(h, st) {
  const t0 = SIM.t;
  SIM.t += h;
  for (const d of DOOR_AT) if (Math.floor((SIM.t - d) / 1440) > Math.floor((t0 - d) / 1440)) openDoor(st, "工作人员进库拣货");
  if (SIM.door && SIM.t >= SIM.doorUntil) closeDoor(st);
  plantStep(SIM.R, h, day(SIM.t), SIM.door, S_());
  plantStep(SIM.B, h, day(SIM.t), SIM.door, S_());
  // 对照组：机组自己按吊顶回风的温湿度控制（每分钟）
  if (SIM.t >= SIM.nextBase) {
    SIM.nextBase += 1;
    const B = SIM.B, Tr = B.T + STRAT;
    B.cmd = decide(B.cmd, { T: Tr, rh: rhOf(Tr, B.w), Tret: Tr });
  }
  if (SIM.t >= SIM.next.rep) (SIM.next.rep += PERIOD[st.mode]), report(st);
  if (st.mode === 2 && SIM.t >= SIM.next.sync) (SIM.next.sync += 5), SIM.cloud || SIM.pending++;
  if (SIM.t >= SIM.next.hist) {
    SIM.next.hist += 2;
    SIM.hist.push(sample(SIM.t, SIM.R, SIM.B));
    while (SIM.hist.length && SIM.hist[0].t < SIM.t - 360) SIM.hist.shift();
  }
  if (st.mode === 1 && !SIM.cloud && SIM.fc && SIM.t - SIM.fc.at >= 30) SIM.fc = forecast();
  alarmCheck(st);
  SIM.overAt = rhOf(SIM.R.T, SIM.R.w) > LAW.RH[1] ? SIM.overAt ?? SIM.t : null; // 演示第 ① 章卡片上数「超过 75% 已 X 小时」
}
function step(dt, st) {
  if (st.mode !== SIM.mode) {
    story.stop();
    const first = SIM.season < 0;
    SIM.mode = st.mode;
    enterSeason(st, first ? "进场 · " : "换方案 · ");
    if (st.mode === 1 && !LIB.open && !new URLSearchParams(location.search).has("lib")) cap("W01P 已经装好在运行；想看它解决什么问题，点底部「▶ 演示」", { hold: 4.5 });
  }
  else if (st.season !== SIM.season) enterSeason(st, "天气换成");
  if (st.door !== SIM.door) st.door ? openDoor(st, "手动开门拣货") : closeDoor(st);
  if (st.cloud !== SIM.cloud) {
    SIM.cloud = st.cloud;
    if (!st.cloud) offlineNote(st);
    else {
      note(st.mode === 1 ? "联网：读数恢复上传，策略接着跑" : SIM.pending ? `联网：补传 ${SIM.pending} 条记录` : "联网：恢复同步");
      if (st.mode === 2 && SIM.pending) pulse(L_F2C, { color: C_CLOUD });
      SIM.pending = 0;
    }
  }
  // 演示时时钟由这一步定（停着、快进到某个时刻、或者快进到拉回范围）；平时每秒走 SPEED 分钟
  // 方案库里不播的时候时钟停着：画面就是这一块该有的样子，不自己往下演
  const ck = story.running ? story.clock() : LIB.open ? null : { rate: SPEED, until: Infinity };
  SIM.fast = !!ck && ck.rate > SPEED;
  if (!st.play || !ck || PULSES.some((e) => e.hold)) return;
  let dm = Math.min(ck.rate * Math.max(0, dt), ck.until - SIM.t);
  while (dm > 1e-6) {
    const h = Math.min(0.5, dm);
    advance(h, st);
    dm -= h;
  }
}

// ---------- 右上角看板（讲师演示用，只留一眼看得懂的：两个大数字、四个动作、两条曲线、一行状态；事件改成画面下方的字幕） ----------
const board = document.createElement("aside");
board.className = "dx-board";
document.body.appendChild(board);
// 看板只占底部面板以上的高度（小屏时在看板里滚动），不压住面板上的按钮
{
  const panel = document.querySelector("[data-panel]");
  const fit = () => (board.style.maxHeight = `${Math.max(180, panel.getBoundingClientRect().top - 60 - 10)}px`);
  new ResizeObserver(fit).observe(panel);
  addEventListener("resize", fit);
  fit();
}
let refs = {}, boardMode = 0, chartKey = "", actKey = "", netKey = "", boardSt = "";
function skeleton() {
  board.innerHTML = `
    <div class="ph-head"><span class="ph-who" data-b="who"></span><span class="ph-clock">场景时间 <b data-b="clock"></b></span></div>
    <div data-b="chips"></div>
    <div class="db-h"><span data-b="title"></span></div>
    <div class="db-sub" data-b="sub"></div>
    <div class="db-tiles">
      <div class="db-tile" data-b="tT"><span>温度</span><b data-b="T"></b><em>目标 ${TGT_T} ℃</em></div>
      <div class="db-tile" data-b="tH"><span>湿度</span><b data-b="H"></b><em>目标 ${TGT_RH}%</em></div>
    </div>
    <div class="db-acts" data-b="acts">${ACTS.map(([k, n]) => `<i data-a="${k}">${n}</i>`).join("")}</div>
    <div class="db-chart" data-b="cT"></div>
    <div class="db-chart" data-b="cH"></div>
    <div class="db-key"><span><i class="band"></i>允许范围</span><span><i class="law"></i>GSP / 药典限值</span></div>
    <div class="db-net" data-b="net"></div>
    <div data-b="end"></div>`;
  refs = Object.fromEntries([...board.querySelectorAll("[data-b]")].map((e) => [e.dataset.b, e]));
  chartKey = actKey = netKey = boardSt = "";
}
function chart(title, key, lo, hi, tgt, band, color, law = []) {
  const W = 244, Hh = 50, L = 20, Rr = 4, Tp = 11, Bt = 10;
  // 换天气后从左边开始画，画满 6 小时后往左滚
  const t1 = Math.max(SIM.t, (SIM.hist[0]?.t ?? SIM.t) + 360), t0 = t1 - 360;
  const px = (t) => L + ((t - t0) / 360) * (W - L - Rr);
  const py = (v) => Tp + (1 - (clamp(v, lo, hi) - lo) / (hi - lo)) * (Hh - Tp - Bt);
  const line = SIM.hist.map((p) => `${px(p.t).toFixed(1)},${py(p[key]).toFixed(1)}`).join(" ");
  const last = SIM.hist[SIM.hist.length - 1];
  const yTop = py(tgt + band), yBot = py(tgt - band);
  return `<svg viewBox="0 0 ${W} ${Hh}" width="100%" height="${Hh}">
    <text class="ttl" x="${L}" y="8">${title}</text>
    <rect x="${L}" y="${yTop.toFixed(1)}" width="${W - L - Rr}" height="${(yBot - yTop).toFixed(1)}" fill="#2fbf71" opacity=".14"/>
    ${law.map((v) => `<line x1="${L}" x2="${W - Rr}" y1="${py(v).toFixed(1)}" y2="${py(v).toFixed(1)}" stroke="#e0372b" stroke-width=".9" stroke-dasharray="5 3" opacity=".75"/>`).join("")}
    <polyline points="${line}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linejoin="round"/>
    ${last ? `<circle cx="${px(last.t).toFixed(1)}" cy="${py(last[key]).toFixed(1)}" r="2.8" fill="${color}"/>` : ""}
    <text x="${L - 3}" y="${(yTop + 3).toFixed(1)}" text-anchor="end">${tgt + band}</text>
    <text x="${L - 3}" y="${(yBot + 3).toFixed(1)}" text-anchor="end">${tgt - band}</text>
    <text x="${L}" y="${Hh - 1}">${hhmm(t0)}</text><text x="${W - Rr}" y="${Hh - 1}" text-anchor="end">${hhmm(t1)}</text>
  </svg>`;
}
function updateBoard(st) {
  if (boardMode !== st.mode) (boardMode = st.mode), skeleton();
  const R = SIM.R, rh = rhOf(R.T, R.w), S = S_();
  const badT = Math.abs(R.T - TGT_T) > BAND_T, badH = Math.abs(rh - TGT_RH) > BAND_RH;
  const set = (k, v) => refs[k].textContent !== v && (refs[k].textContent = v);
  set("who", story.running ? "W01P 演示" : st.mode === 2 ? "FQ12 · 现场控制" : "云平台 · 远程监控");
  set("title", `医药阴凉库 · ${S.name}`);
  set("clock", hhmm(SIM.t));
  set("sub", `室外 ${S.out[0]} ℃ / ${S.out[1]}%${SIM.door ? " · 库门开着（拣货）" : ""}`);
  set("T", `${fmt(R.T)} ℃`);
  set("H", `${Math.round(rh)}%`);
  refs.tT.classList.toggle("bad", badT);
  refs.tH.classList.toggle("bad", badH);
  const live = LIVE;
  const ak = ACTS.map(([k]) => +(live && R[k])).join("");
  if (ak !== actKey) (actKey = ak), refs.acts.querySelectorAll("i").forEach((e) => e.classList.toggle("on", live && !!R[e.dataset.a]));
  // 一行状态：在线时说策略在哪儿跑；断网时直接说后果
  const net = !SIM.online ? ["loc", "W01P 上线中…", ""] : st.mode === 1
    ? SIM.cloud ? ["ok", "云平台控制 · 在线", ""] : ["bad", `断网 · 机组停在「${cmdText(SIM.cmd)}」`, SIM.alarmed ? "已超出范围，告警发不出去" : fcText()]
    : SIM.cloud ? ["loc", "FQ12 现场控制 · 在线", ""] : ["loc", "断网 · FQ12 照常控制", `${SIM.pending} 条记录等联网补传`];
  const nk = net.join("|");
  if (nk !== netKey) (netKey = nk), (refs.net.className = `db-net ${net[0]}`), (refs.net.innerHTML = `<b>${net[1]}</b>${net[2] ? `<span>${net[2]}</span>` : ""}`);
  const sk = story.running && story.ch === 5 ? "5" : "";
  if (sk !== boardSt) (boardSt = sk), (refs.chips.innerHTML = sk ? chipsHtml() : ""), (refs.end.innerHTML = sk ? endBtn : "");
  const last = SIM.hist[SIM.hist.length - 1];
  const ck = `${SIM.hist.length}|${last?.t}`;
  if (ck !== chartKey) {
    chartKey = ck;
    refs.cT.innerHTML = chart("温度 ℃", "T", 11, 22.5, TGT_T, BAND_T, "#ef8a26", [LAW.T]);
    refs.cH.innerHTML = chart("湿度 %", "rh", 30, 82, TGT_RH, BAND_RH, "#1f65ff", LAW.RH);
  }
}

// ---------- 一行字幕（和 10 一样）：换天气、下发指令、开门、断网、超限、安装步骤；出现几秒就收起，挤在一起的排队一条条出 ----------
const capEl = document.createElement("div");
capEl.className = "dx-cap";
document.body.appendChild(capEl);
const capQ = [];
let capT = 0, capAge = 9;
function showCap({ text, n, sw, hold, bad }) {
  capEl.innerHTML = `${n ? `<span class="cap-n">${n}</span>` : ""}${sw ? `<i class="cap-sw" style="background:${sw}"></i>` : ""}<span>${text}</span>`;
  capEl.classList.add("on");
  capEl.classList.toggle("bad", !!bad);
  capT = hold;
  capAge = 0;
}
// now：马上换上（安装步骤用），清掉排队的
function cap(text, opts = {}) {
  if (story.running) return; // 演示时由引导框说话（cap 只在运行时调用，story 早就定义好了）
  const c = { text, n: 0, sw: null, hold: 3.2, bad: false, ...opts };
  if (opts.now) return (capQ.length = 0), showCap(c);
  capQ.push(c);
  if (capQ.length > 3) capQ.shift();
}
function updateCap(dt) {
  capAge += dt;
  if (capQ.length && (capT <= 0 || capAge > 2.2)) showCap(capQ.shift());
  if (capT > 0 && (capT -= dt) <= 0) capEl.classList.remove("on");
  capEl.style.visibility = document.querySelector(".tag-callout") ? "hidden" : ""; // 点产品弹出说明时，字幕先不出来，免得压住说明
  // 页面中上方、右侧看板（演示时是演示卡片）左边那块空地的正中；演示时的引导框也放这里（和 10 一样）
  const br = (board.hidden ? stEl : board).getBoundingClientRect();
  const right = innerWidth > 760 && br.width ? br.left - 12 : innerWidth;
  capEl.style.left = guide.style.left = `${right / 2}px`;
  capEl.style.maxWidth = `${Math.max(240, right - 40)}px`;
}
// 事件发生时，对应的标签闪一下（flashBad 闪红：报警）
function flash(el, cls = "flash") {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}
const flashBad = (el) => flash(el, "flash-bad");

// ---------- 左侧画中画：两个页签——「机组怎么调」从正面看剖开的内机四段；「W01P 怎么装」正对墙上电箱，看 W01P、30W开关电源和进出电箱的几根线 ----------
// 主画布按框的位置再画一遍，框里的小标签跟着三维位置走
// CLOSE：电控盒（开盖后能看到盒里）近景，镜头在吊顶里、楼板下面（安装演示开盖、接线控端子时用）
const closeView = (dist) => {
  const tgt = new THREE.Vector3(EX + 0.03, UY + 0.12, UZ - 0.08);
  return { pos: tgt.clone().add(new THREE.Vector3(0.85, 0.12, 0.5).normalize().multiplyScalar(dist)).toArray(), target: tgt.toArray() };
};
const CLOSE = closeView(1.35);
const PIP_VIEWS = {
  unit: { pos: U(-0.1, 0.22, 1.55), target: U(-0.1, 0.13, 0.1), fov: 36, title: "剖开的内机 · 哪段在工作" },
  w01p: { ...BOXV, fov: 36, title: "W01P 在墙上电箱里 · 一根通讯线接电控盒" },
};
const pipCam = new THREE.PerspectiveCamera(36, 1.5, 0.02, 60);
let pipTab = "unit";
const aimPip = () => {
  const v = PIP_VIEWS[pipTab];
  pipCam.fov = v.fov;
  pipCam.position.set(...v.pos);
  pipCam.lookAt(new THREE.Vector3(...v.target));
};
aimPip();
window.__pip = { cam: pipCam, PIP_VIEWS }; // 调试：控制台里调画中画镜头
const pipEl = document.createElement("div");
pipEl.className = "dx-pip";
pipEl.innerHTML = `<header><span>${Object.entries({ unit: "机组怎么调", w01p: "W01P 怎么装" }).map(([k, t]) => `<button type="button" data-tab="${k}" class="${k === pipTab ? "on" : ""}">${t}</button>`).join("")}</span><span>点击放大</span></header>`;
document.body.appendChild(pipEl);
pipEl.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", (e) => {
  e.stopPropagation();
  pipTab = b.dataset.tab;
  pipEl.querySelectorAll("[data-tab]").forEach((x) => x.classList.toggle("on", x === b));
  aimPip();
}));
// 点框：镜头飞过去（「W01P 怎么装」这页飞到墙上电箱正面）
pipEl.addEventListener("click", () => {
  if (pipTab === "unit") return window.__scene?.focusOn(unit.userData.focus);
  X.flyTo(BOXV.pos, BOXV.target);
});
// act：这一段对应哪个动作（亮起来时标签换成那个动作的颜色）；text 可以是函数（随状态变）
const ACT_C = { cool: "#2f7fe0", heat: "#e8622c", hum: "#13a3b8", dry: "#8e6bd8" };
const PIPL = [
  { tab: "unit", at: U(0.3, -0.005, 0.36), text: "回风 ↑", cls: "lo" },
  { tab: "unit", at: U(0.11, 0.31, 0.36), text: "过滤" },
  { tab: "unit", at: U(-0.02, -0.005, 0.36), text: (R) => (R.dry ? "蒸发器 · 除湿" : R.cool ? "蒸发器 · 降温" : "蒸发器"), act: (R) => (R.dry ? "dry" : R.cool ? "cool" : null), cls: "lo" },
  { tab: "unit", at: U(-0.175, 0.31, 0.36), text: (R) => (R.heat ? "电加热 · 加温" : "电加热"), act: (R) => (R.heat ? "heat" : null), cls: "up" },
  { tab: "unit", at: U(-0.3, -0.005, 0.36), text: (R) => (R.hum ? "电极加湿 · 加湿" : "电极加湿"), act: (R) => (R.hum ? "hum" : null), cls: "lo2" },
  { tab: "unit", at: U(-0.43, 0.31, 0.36), text: (R) => `风机 · ${R.dry ? "低速" : "高速"}` },
  { tab: "unit", at: U(-0.62, 0.155, 0.36), text: "← 送风" },
  { tab: "w01p", at: IN(-0.175, 0.56, 0.0), text: "通讯线 → 内机电控盒", cls: "up" },
  { tab: "w01p", at: IN(0.14, 0.55, 0.14), text: "4G 天线", cls: "up", only: 1 },
  { tab: "w01p", at: IN(0.07, 0.37, 0.1), text: "30W开关电源 · 24V", cls: "up" },
  { tab: "w01p", at: IN(-0.06, 0.12, 0.13), text: "W01P · 485 端子接通讯线", cls: "hl lo", only: 1 },
  { tab: "w01p", at: IN(-0.06, 0.12, 0.13), text: "W01P · 485 端子 ← FQ12", cls: "hl lo", only: 2 },
].map((d) => {
  const el = document.createElement("i");
  el.className = `pl ${d.cls ?? ""}`;
  pipEl.appendChild(el);
  return { ...d, el, v: new THREE.Vector3(...d.at), shown: "" };
});
let pipOn = X.state.pip && !THUMB;
pipEl.hidden = !pipOn;
const tmpV = new THREE.Vector3();
X.onRender((renderer, scene) => {
  if (!pipOn) return;
  const r = pipEl.getBoundingClientRect();
  if (r.width < 10) return; // 窄屏时样式把框藏了
  const Hc = renderer.domElement.clientHeight;
  renderer.setScissorTest(true);
  renderer.setScissor(r.left, Hc - r.bottom, r.width, r.height);
  renderer.setViewport(r.left, Hc - r.bottom, r.width, r.height);
  pipCam.aspect = r.width / r.height;
  pipCam.updateProjectionMatrix();
  const auto = renderer.shadowMap.autoUpdate;
  renderer.shadowMap.autoUpdate = false;
  // 4G 弧线上的光点按主镜头远近放大，到了特写镜头里会变成大圆斑：画特写时先藏起来
  const flies = LINKS.flatMap((Lk) => Lk.flies ?? []).filter((m) => m.visible);
  flies.forEach((m) => (m.visible = false));
  renderer.render(scene, pipCam);
  flies.forEach((m) => (m.visible = true));
  renderer.shadowMap.autoUpdate = auto;
  renderer.setScissorTest(false);
  renderer.setViewport(0, 0, renderer.domElement.clientWidth, Hc);
  const labelsOn = document.querySelector("[data-labels]")?.getAttribute("aria-pressed") !== "false"; // 跟着「标注」开关
  const R = SIM.R;
  for (const p of PIPL) {
    const show = labelsOn && p.tab === pipTab && (!p.only || p.only === X.state.mode);
    p.el.style.display = show ? "" : "none";
    if (!show) continue;
    const text = typeof p.text === "function" ? p.text(R) : p.text;
    const act = p.act?.(R);
    const key = `${text}|${act}`;
    if (key !== p.shown) {
      p.shown = key;
      p.el.textContent = text;
      p.el.style.background = act ? ACT_C[act] : "";
      p.el.style.color = act ? "#fff" : "";
      p.el.classList.toggle("dim", !!p.act && !act);
    }
    tmpV.copy(p.v).project(pipCam);
    p.el.style.left = `${(((tmpV.x + 1) / 2) * r.width).toFixed(0)}px`;
    p.el.style.top = `${(((1 - tmpV.y) / 2) * r.height).toFixed(0)}px`;
  }
});
// ---------- 标签去重叠（2026-11-06 用户：标签重叠显示效果很糟糕）----------
// 每帧按重要程度排：点产品弹出的说明 > 云平台等主标签 > 报警 > 蓝色产品标签 > 4G 小标签 > 普通标签 > 淡色说明；被更重要的压住就先藏起来。
//   落在引导框、字幕、右侧卡片、特写框底下的也藏。藏起来的要离开 3 px 才重新出来，镜头转动时不会一闪一闪；userData.rank 可以单独抬高（W01P 的标签）
const RANK = [["tag-callout", 100], ["tag-main", 90], ["tag-floor", 85], ["tag-alarm", 80], ["tag-hl", 70], ["tag-4g", 65], ["tag-product", 60], ["tag-dim", 40], ["tag-close", 30]];
const rankOf = (cls) => RANK.find(([c]) => cls.contains(c))?.[1] ?? 50;
let frameNo = 0;
function declutter() {
  const refresh = frameNo++ % 10 === 0;
  const keep = [];
  const ui = (el, on) => {
    if (!on) return;
    const r = el.getBoundingClientRect();
    if (r.width > 1) keep.push(r);
  };
  ui(guide, guide.classList.contains("on"));
  ui(capEl, capEl.classList.contains("on"));
  ui(board, !board.hidden);
  ui(stEl, !stEl.hidden);
  ui(pipEl, pipOn && !pipEl.hidden);
  const list = [];
  X.scene.traverse((o) => {
    if (!o.isCSS2DObject || !o.visible) return;
    o.getWorldPosition(tmpV).project(camera);
    if (tmpV.z > 1) return;
    const x = ((tmpV.x + 1) / 2) * innerWidth, y = ((1 - tmpV.y) / 2) * innerHeight;
    const el = o.element;
    // 标签框相对投影点的位置：显示着的时候量（每 10 帧量一次），藏起来时用上次量的
    if ((refresh || !o.userData.bx) && el.style.display !== "none" && el.offsetWidth) {
      const r = el.getBoundingClientRect(), u = o.userData.at ?? [x, y];
      o.userData.bx = [r.left - u[0], r.top - u[1], r.width, r.height];
    }
    o.userData.at = [x, y];
    const [dx, dy, w, h] = o.userData.bx ?? [-60, -10, 120, 20];
    list.push({ o, l: x + dx, t: y + dy, r: x + dx + w, b: y + dy + h, rank: (o.userData.rank ?? rankOf(el.classList)) + (o.userData.cut ? 0 : 0.5), z: tmpV.z });
  });
  list.sort((p, q) => q.rank - p.rank || p.z - q.z);
  for (const e of list) {
    const pad = e.o.userData.cut ? 3 : 0;
    const hit = e.rank < 100 && keep.some((k) => e.l - pad < k.right && e.r + pad > k.left && e.t - pad < k.bottom && e.b + pad > k.top);
    e.o.userData.cut = hit;
    if (hit) {
      e.o.visible = false;
      e.o.element.style.opacity = 0;
    } else keep.push({ left: e.l, right: e.r, top: e.t, bottom: e.b });
  }
}

// ---------- 方案 1 演示：五章的小故事（照 10 风管机控制；点「▶ 演示」才开始，不自动播放；右侧卡片上可以点章节跳着看、随时结束） ----------
// ① 原来：只有墙上的原线控器，白天设成制冷 17 ℃；回南天夜里潮气重，没人改成除湿，湿度一路涨过 75%（GSP 上限）；GSP 测点报警也不能联动空调（附录 3 第十一条）
// ② 需要：按货架区实际温湿度自动调、人不在也能看能管、不换空调不重新布线
// ③ W01P：浮在墙上电箱前面转着亮相；再配 4G 温湿度测货架区
// ④ 安装（压成 6 步；11-06 照 W03 手册定的顺序，11-16 换成 W01P 后照它的接口改，W01P 暂无手册）：W01P 卡上导轨、30W开关电源接好 → 内机断电开壳 → 通讯线接主板 485 口 →
//   芯线插 W01P 485 端子、接 4G 天线 → 上电、蓝牙配置 → 没问题再装回外壳
// ⑤ 效果：上线 → 同样的回南天夜里，湿度一过 60% 云平台就经 W01P 开除湿（对比第 ① 章）→ 换到冬季自动加温 + 加湿 → 交给观众自己点
// 每一步：go 放这一步的动画；end 直接摆成这一步做完的样子（点「下一步」跳过动画、点「上一步」倒回去时用）；
//   clock 是这一步的场景时钟 [[每秒走几分钟, 走到哪（时刻，或者返回 true 就停的函数）]]；d 是这一步至少放几秒；wait：等光点走完
// 不自动往下走：这一步放完，「下一步」按钮亮起来，观众点了才往下（10 号用户 11-06 的要求，这里照做）；开了「自动播放」就停 1.6 秒自动下一步
const WALL = { tm: "cool", hm: "none", Ts: 17 }; // 原线控器上白天设的：制冷 17 ℃（机组按回风控），不除湿
const EVE = 17 * 60 + 40, NIGHT = 23 * 60, RAIN = 3, WINTER = 2; // 回南天、冬季在 SEASONS 里的序号
// 演示镜头（2026-11-06 用户：安装的运镜很糟糕）：页面上方是引导框、右边是卡片、下面是方案面板，算出中间那块空地，
//   要看的东西（at）落在空地正中、不被挡住；镜头只平移不歪头。都是打开时现算（窗口大小会变）
const UPV = new THREE.Vector3(0, 1, 0);
function frame(at, dir, dist) {
  const c = new THREE.Vector3(...at), d = new THREE.Vector3(...dir).normalize();
  const W = innerWidth, Hh = innerHeight, side = (board.hidden ? stEl : board).getBoundingClientRect();
  const pr = document.querySelector("[data-panel]")?.getBoundingClientRect();
  const top = W > 760 ? 160 : 0, bottom = pr && pr.top > Hh * 0.4 ? pr.top - 10 : Hh, left = W > 760 ? 70 : 0, right = W > 760 && side.width ? side.left - 12 : W;
  // 组件给镜头加了画面偏移（camera.view，整体往上挪、给底部面板让位）：镜头对准的点不在画面正中，而在正中往上挪 offsetY 的地方
  const vw = camera.view?.enabled ? camera.view : null, cx0 = W / 2 - (vw?.offsetX ?? 0), cy0 = Hh / 2 - (vw?.offsetY ?? 0);
  const ox = ((left + right) / 2 - cx0) / Hh, oy = ((top + bottom) / 2 - cy0) / Hh;
  const h = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const fwd = d.clone().negate(), rt = fwd.clone().cross(UPV).normalize(), up = rt.clone().cross(fwd);
  const tgt = c.addScaledVector(rt, -ox * h).addScaledVector(up, oy * h);
  return { pos: tgt.clone().addScaledVector(d, dist).toArray(), target: tgt.toArray() };
}
const V = {
  wc: () => frame([WCX - 0.1, WCY, Z0], [0.25, 0.1, 1], 1.5), //                原线控器
  room: () => frame([-1.0, 1.1, -0.9], [0.42, 0.45, 1], 15), //                 整间库房：货架、后墙上的两个 GSP 测点
  w01p: () => frame(IN(-0.03, 0.27, 0.18), [0.35, 0.12, 1], 1.7), //              第 ③ 章：W01P 浮在电箱前面亮相
  wall: () => frame([2.0, 1.3, Z0], [0.3, 0.12, 1], 3.0), //                   后墙：W01P 电箱、4G 温湿度、原线控器
  box: () => frame(IN(0, 0.29, 0.06), [0.35, 0.12, 1], 1.5), //                  墙上电箱里：W01P、30W开关电源、进箱的线、箱顶天线
  unit: () => frame(ERb(0.06, 0.13, 0.11), [0.85, 0.12, 0.5], 1.6), // 内机电控盒（开盖后看得到盒里）
  all: () => VIEW0, //                                                        全景
  wire: () => frame([1.62, 2.12, -2.62], [0.5, 0.14, 1], 8.5), //              通讯线全程：吊顶里的电控盒 → 后墙 → 墙上电箱；镜头在前方、略高于吊顶，垂下来的检修口盖板挡不住
};
window.__V = { frame, V }; // 调试：控制台里试镜头
const fly = (v, done) => {
  const f = v();
  X.flyTo(f.pos, f.target, done);
};
const overview = () => X.flyTo(VIEW0.pos, VIEW0.target);
// 通讯线从电控盒前侧板出来、下到机身底下那一段占全长多少（安装第 3 步先长到这里）
const polyLen = (pts, n = pts.length) => pts.slice(1, n).reduce((sum, q, i) => sum + new THREE.Vector3(...q).distanceTo(new THREE.Vector3(...pts[i])), 0);
const BUS_OUT = polyLen(busSheath, 4) / polyLen(busSheath);
bus.dur = 2.4; // 安装第 4 步：线沿吊顶、墙面慢慢长到电箱
// 第 ① ② 章还没装电箱；方案库停在「原本状态」（LIBV.pre）时也还没装
const LIBV = { pre: false };
const boxOn = () => (story.running ? story.ch >= 3 : !LIBV.pre);
const showW01p = (on) => {
  if (on) delete w01p.userData.only;
  else w01p.userData.only = [];
};
const showSens = (on) => {
  if (on) delete sens.userData.only;
  else sens.userData.only = [];
};
const wired = (on) => {
  bus.goal = bus.f = antC.goal = antC.f = on ? 1 : 0;
  bus.endOn = on;
};
// 库房摆成某种天气、某个时刻、某个温湿度，机组正在执行 cmd（跳章时用）
function setRoom(season, t, T, rh, cmd) {
  PULSES.splice(0).forEach(killPulse);
  X.state.season = SIM.season = season;
  SIM.t = t;
  reset(1, season);
  SIM.R.T = SIM.B.T = T;
  SIM.R.w = SIM.B.w = wOf(T, rh);
  SIM.R.cmd = { ...cmd };
  SIM.cmd = { ...cmd };
  SIM.hist = [sample(SIM.t, SIM.R, SIM.B)];
  Object.assign(SIM, { settled: true, t0: t, nextBase: t, overAt: null });
  X.sync();
}
// 一下子算到某个时刻 / 算到满足条件（不放光点、不弹字幕；最多算 max 分钟）
function runTo(until) {
  SIM.quick = true;
  for (let n = 0; SIM.t < until - 1e-6 && n < 4000; n++) advance(Math.min(0.5, until - SIM.t), X.state);
  SIM.quick = false;
}
function runUntil(ok, max = 240) {
  SIM.quick = true;
  const t1 = SIM.t + max;
  while (!ok() && SIM.t < t1) advance(0.5, X.state);
  SIM.quick = false;
}
function toWinter() {
  X.state.season = WINTER;
  X.sync();
  enterSeason(X.state, "天气换成");
}
// 上线：镜头拉回全景，W01P 的数据沿天线线到箱顶天线、经 4G 上云平台；4G 温湿度的读数也走 4G 上去
function goOnline() {
  X.flyTo(VIEW0.pos, VIEW0.target, () => {
    if (!story.running || story.ch !== 5) return; // 已经跳到别的章了
    SIM.online = true;
    SIM.lastSeen = SIM.t;
    pulse(L_ANT, { dur: 0.6, onArrive: () => pulse(L_W2C, { dur: 1.2, onArrive: () => flash(cloudTag.element) }) });
    pulse(L_S2C, { dur: 1.4 });
  });
}
// 摆成某一章开头的样子
function prep(ch) {
  PULSES.splice(0).forEach(killPulse);
  X.state.cloud = SIM.cloud = true;
  X.state.door = SIM.door = false;
  SIM.online = false;
  SIM.powered = ch >= 5;
  SIM.powerT = 2;
  SIM.cut = false;
  showW01p(ch >= 3);
  showSens(ch >= 3);
  WF.goal = WF.t = ch >= 5 ? 1 : 0;
  wired(ch >= 5);
  COVER.goal = COVER.hatchGoal = COVER.t = COVER.hatchT = 0;
  setRoom(RAIN, EVE, 16.0, 55, WALL);
  if (ch >= 2 && ch <= 4) runTo(NIGHT); // 第 ② ～ ④ 章接着第 ① 章的那一夜（湿度已经超了）
  if (ch === 5) overview(); // 其余各章的镜头由每一步的 view 定
  if (ch >= 6) {
    setRoom(0, EVE, 16.0, 55, { tm: "cool", hm: "none", Ts: 17 });
    SIM.online = true;
    SIM.lastSeen = SIM.t;
    showSens(false);
  }
}
// view：这一步镜头看哪里。播放、点「上一步」、点章节跳过来都一样：往前找这一章里最近一个写了 view 的步骤（第 ⑤ 章上线那步由 goOnline 自己拉回全景）
const CHAPTERS = [
  { name: "原来", steps: [
    { d: 1.8, view: V.all, text: "原来：医药阴凉库，吊顶里一台恒温恒湿直膨机", go: () => flash(fxTag.element) }, // 先全景展示原本的场景（照 10）
    { d: 1.6, view: V.wc, text: "只有墙上的原线控器，白天设成制冷 17 ℃", go: () => flash(wcTag.element) },
    { d: 3.0, view: V.room, text: "回南天夜里潮气重，空调还在只制冷，没人改成除湿", clock: [[100, NIGHT]], end: () => runTo(NIGHT) },
    { d: 1.8, text: "湿度超过 75%（GSP 上限）：测点报警也不能联动空调，只能等人赶回来", go: () => GSP_TAGS.forEach((t) => flashBad(t.element)) },
  ] },
  { name: "需要", steps: [
    { d: 2.2, view: V.all, text: "需要：按货架区温湿度自动调，人不在也能管，不换空调" },
  ] },
  { name: "W01P", steps: [
    // 第 ③ 章第 1 步自己把 W01P、4G 温湿度放出来：一路点「下一步」进来时不会经过 prep（10 号踩过同一个坑）
    { d: 1.6, view: V.w01p, text: "飞奕 W01P 水机控制器（4G 版），装在墙上电箱里", go: () => (showW01p(true), showSens(true), (WF.goal = WF.t = 0)), end: () => (showW01p(true), showSens(true)) },
    { d: 1.4, view: V.wall, text: "一根 485 通讯线接内机就能控制；再配 4G 温湿度测货架区", go: () => flash(sensTag.element) },
  ] },
  // 安装：电箱 → 内机 → 顺着线走回电箱 → 内机，镜头每次挪动都跟着要做的事走；线从内机这头一路长到电箱，那一步镜头拉远看全程
  { name: "安装", steps: [
    { d: 1.4, view: V.box, text: "W01P 卡到电箱导轨上，旁边的 30W开关电源就近取 220V、出 24V 给它供电", go: () => (WF.goal = 1), end: () => (WF.goal = WF.t = 1) },
    { d: 1.8, view: V.unit, text: "内机断电，打开检修口，取下电控盒外壳", go: () => ((SIM.cut = true), (COVER.goal = COVER.hatchGoal = 1)), end: () => ((SIM.cut = true), (COVER.goal = COVER.hatchGoal = COVER.t = COVER.hatchT = 1)) },
    { d: 1.6, text: "2 芯屏蔽线一头接主板 485 通讯口，从电控盒引出", go: () => (bus.goal = BUS_OUT), end: () => (bus.goal = bus.f = BUS_OUT) },
    { d: 1.2, view: V.wire, wait: () => (story.t > 1.1 && (bus.goal = 1), bus.f < 0.999), text: "沿吊顶、顺后墙走到墙上电箱", end: () => (bus.goal = bus.f = 1) }, // 镜头先拉远（1.1 秒），线再从电控盒一路长到电箱
    { d: 1.8, view: V.box, text: "芯线插进 W01P 底下的 485 端子，接上 4G 天线（吸在电箱顶上）", go: () => ((bus.endOn = true), (antC.goal = 1)), end: () => ((bus.endOn = true), (antC.goal = antC.f = 1)) },
    { d: 2.2, text: "上电（外壳先不装），小程序蓝牙配置 W01P，试开关机", go: () => ((SIM.cut = false), (SIM.powered = true), (SIM.powerT = 0)), end: () => ((SIM.cut = false), (SIM.powered = true), (SIM.powerT = 2)) },
    { d: 1.6, view: V.unit, text: "没问题了，装回外壳，盖上检修口", go: () => (COVER.goal = COVER.hatchGoal = 0), end: () => (COVER.goal = COVER.hatchGoal = COVER.t = COVER.hatchT = 0) },
  ] },
  { name: "效果", steps: [
    { d: 2.4, wait: () => !SIM.online || PULSES.length > 0, text: "W01P 经 4G 连上云平台，4G 温湿度开始上报", go: goOnline, end: () => ((SIM.online = true), (SIM.lastSeen = SIM.t)) },
    { d: 3.0, view: V.all, text: "同样的回南天夜里：湿度一过 60%，云平台就经 W01P 开除湿", clock: [[100, NIGHT]], end: () => runTo(NIGHT) },
    { d: 2.0, text: "换到冬季：云平台自动改成加温 + 加湿，不用人去墙上改", go: toWinter, clock: [[8, () => SIM.settled]], end: () => (SIM.season === WINTER || toWinter(), runUntil(() => SIM.settled)) },
    { d: 0.5, text: "演示完了：底部可以自己换天气、模拟断网" },
  ] },
  // ---- 下面两章只给方案库第 2 条「传感器联动」（?lib=2，原文 288）用：整段「▶ 演示」只放上面 5 章（DEMO_N） ----
  // 前提：集中控制已经做好（W01P 装好、上线，原文备注「正常集中控制」）；原本状态墙上没有温湿度传感器，推荐产品装上 4G 温湿度
  { name: "没有传感器", lib: true, steps: [
    { d: 1.8, view: V.all, text: "集中控制已经接上：W01P 在线，平台能远程开关机、改温度", go: () => flash(w01pTag.element) },
    { d: 1.8, view: V.wall, text: "但墙上没有温湿度传感器：平台不知道货架区实际多少度", go: () => flash(wcTag.element) },
    { d: 2.2, view: V.all, text: "机组只按吊顶里自己测的回风控：回风比货架区高约 1 ℃，货架区常被冷过头", go: () => flash(retTag.element), clock: [[30, EVE + 60]] },
    { d: 1.8, text: "没人值守时也照样按回风开着，开多开少全凭设定，浪费看不见" },
  ] },
  { name: "装 4G 温湿度", lib: true, steps: [
    { d: 1.8, view: V.wall, text: "后墙装上飞奕 4G 温湿度，挨着原线控器，测货架区实际温湿度", go: () => (showSens(true), flash(sensTag.element)), end: () => showSens(true) },
    { d: 2.0, text: "内置 4G，不用布线：读数每 5 分钟报上云平台", go: () => pulse(L_S2C, { dur: 1.4, onArrive: () => flash(cloudTag.element) }) },
    { d: 2.6, view: V.all, text: "云平台按货架区实际温湿度，经 W01P 联动空调：到了就停、偏了再开", go: () => pulse(L_W2C, { reverse: true, dur: 1.0, onArrive: () => pulse(L_BUS, { dur: 1.0 }) }), clock: [[30, EVE + 120]] },
    { d: 1.6, text: "节能在减少浪费：不再冷过头，没人时不白开" },
  ] },
];
const DEMO_N = CHAPTERS.filter((c) => !c.lib).reduce((n, c) => n + c.steps.length, 0); // 整段演示的步数（前 5 章）
const FLAT = CHAPTERS.flatMap((c, ci) => c.steps.map((x, si) => ({ ...x, ch: ci + 1, si })));
const firstOf = (ch) => FLAT.findIndex((x) => x.ch === ch);
const story = (window.__story = {
  running: false,
  ch: 0,
  k: -1,
  t: 0,
  ready: false,
  lib: null, // 方案库在放哪一段：{ from, to, title }（FLAT 里第几步到第几步）；null 是整段演示
  auto: false, // 自动播放：这一步放完停一会儿自动下一步；关着时等观众点「下一步」
  hold: 0,
  start() {
    this.jump(1);
  },
  jump(ch) {
    this.goto(firstOf(ch));
  },
  // 跳到第 k 步：先摆成这一章开头的样子，把这一章前面几步直接摆成做完的样子，再放第 k 步
  goto(k) {
    const ch = FLAT[k].ch;
    this.view = null; // 跳过来：一定按这一步的镜头飞一次
    this.running = true;
    this.ch = ch;
    prep(ch);
    for (let i = firstOf(ch); i < k; i++) FLAT[i].end?.();
    PULSES.splice(0).forEach(killPulse);
    this.play(k);
  },
  play(k) {
    this.k = k;
    this.t = 0;
    this.hold = 0;
    this.ready = false;
    const n = FLAT[k];
    this.ch = n.ch;
    const v = FLAT.slice(firstOf(n.ch), k + 1).reverse().find((x) => x.view)?.view;
    if (v && v !== this.view) fly(v); // 和上一步同一个镜头就不再飞（观众自己转过的视角不被打断）
    this.view = v ?? null;
    n.go?.();
    guideDraw();
  },
  // 下一步：这一步还没放完就直接摆成做完的样子
  next() {
    if (!this.running || (this.lib && this.k >= this.lib.to)) return; // 方案库只放这一块的那几步，到头就停在那里
    if (!this.ready) FLAT[this.k].end?.(), PULSES.splice(0).forEach(killPulse);
    if (!this.lib && this.k + 1 >= DEMO_N) return this.stop(); // 方案库的段落到 lib.to 就停（上面已经挡住），不走这里
    this.play(this.k + 1);
  },
  prev() {
    if (this.running && this.k > (this.lib ? this.lib.from : 0)) this.goto(this.k - 1);
  },
  // 演示结束（或点「结束演示」、切到方案 2）：回到装好、上线的状态，时钟照常走，天气停在当时那一种
  stop() {
    if (!this.running) return;
    this.running = false;
    this.ch = 0;
    PULSES.splice(0).forEach(killPulse);
    SIM.online = SIM.powered = true;
    SIM.cut = false;
    SIM.powerT = 2;
    SIM.lastSeen = SIM.t;
    showW01p(true);
    showSens(true);
    WF.goal = WF.t = 1;
    wired(true);
    COVER.goal = COVER.hatchGoal = 0;
    stHtml = "";
    guideDraw();
  },
  // 这一步的场景时钟：还没走到的第一段
  clock() {
    const c = this.running && FLAT[this.k];
    if (!c || !c.clock) return null;
    for (const [rate, until] of c.clock) {
      if (typeof until === "function") {
        if (!until()) return { rate, until: Infinity };
      } else if (SIM.t < until - 1e-6) return { rate, until };
    }
    return null;
  },
  tick(dt) {
    if (!this.running) return;
    if (this.ready) {
      if (this.auto && (this.hold += dt) > 1.6) this.next();
      return;
    }
    this.t += dt;
    const c = FLAT[this.k];
    const waiting = typeof c.wait === "function" ? c.wait() : false;
    if (this.t >= c.d && !this.clock() && !waiting) (this.ready = true), guideDraw();
  },
});
const I_PLAY = `<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M3 1.8v8.4L10 6z" fill="currentColor"/></svg>`;
const I_PAUSE = `<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><rect x="2.2" y="1.8" width="2.6" height="8.4" rx=".6" fill="currentColor"/><rect x="7.2" y="1.8" width="2.6" height="8.4" rx=".6" fill="currentColor"/></svg>`;
// 页面中上方的引导框（毛玻璃）：这一步说什么 + 自动播放 / 上一步 / 下一步（和 10 一样）
const guide = document.createElement("div");
guide.className = "dx-guide";
document.body.appendChild(guide);
let guideKey = "";
function guideDraw() {
  const n = story.running && FLAT[story.k];
  guide.classList.toggle("on", !!n);
  if (!n) return (guideKey = "");
  const key = `${story.k}|${story.ready}|${story.auto}|${story.lib?.from}`;
  if (key === guideKey) return;
  guideKey = key;
  const last = story.k === DEMO_N - 1;
  // 方案库：写「原本状态 · 第 i / n 步」，放到最后一步「下一步」变灰（不出「结束演示」）
  const L = story.lib;
  if (L) {
    const i = story.k - L.from, end = story.k >= L.to;
    guide.innerHTML = `<span class="cap-n">${i + 1}</span><div class="g-txt"><small>${L.title} · 第 ${i + 1} / ${L.to - L.from + 1} 步</small><span>${n.text}</span></div>
      <div class="g-btns"><button type="button" data-g="prev" ${i ? "" : "disabled"}>‹ 上一步</button><button type="button" data-g="next" ${end ? "disabled" : ""} class="${story.ready && !story.auto && !end ? "ready" : ""}">${end ? "放完了" : "下一步 ›"}</button></div>`;
    return;
  }
  guide.innerHTML = `<span class="cap-n">${n.ch}</span><div class="g-txt"><small>第 ${n.ch} 章 · ${CHAPTERS[n.ch - 1].name}<i>${story.k + 1} / ${DEMO_N}</i></small><span>${n.text}</span></div>
    <div class="g-btns"><button type="button" data-g="auto" class="g-auto ${story.auto ? "on" : ""}" title="${story.auto ? "暂停自动播放" : "自动播放"}">${story.auto ? `${I_PAUSE}暂停` : `${I_PLAY}自动播放`}</button><button type="button" data-g="prev" ${story.k ? "" : "disabled"}>‹ 上一步</button><button type="button" data-g="next" class="${story.ready && !story.auto ? "ready" : ""}">${last ? "结束演示" : "下一步 ›"}</button></div>`;
}
guide.addEventListener("click", (e) => {
  const b = e.target.closest("[data-g]");
  if (b?.dataset.g === "next") story.next();
  if (b?.dataset.g === "prev") story.prev();
  if (b?.dataset.g === "auto") (story.auto = !story.auto), (story.hold = 0), guideDraw();
});
// 右侧演示卡片（第 ① ～ ④ 章替换看板；第 ⑤ 章换回看板，上面加章节条、下面加「结束演示」）：顶上的章节条点哪章跳哪章
const chipsHtml = () => `<div class="st-chips">${CHAPTERS.filter((c) => !c.lib).map((c, i) => `<button type="button" data-st="${i + 1}" class="${i + 1 === story.ch ? "on" : i + 1 < story.ch ? "done" : ""}"><b>${i + 1}</b>${c.name}</button>`).join("")}</div>`;
const endBtn = `<button type="button" class="st-end" data-st="end">结束演示</button>`;
const stEl = document.createElement("aside");
stEl.className = "dx-board dx-story";
stEl.hidden = true;
document.body.appendChild(stEl);
let stHtml = "";
function storyCard() {
  const ch = story.ch, si = FLAT[story.k]?.si ?? 0;
  const head = `<div class="ph-head"><span class="ph-who">W01P 演示</span><span class="ph-clock">场景时间 <b data-st-clock></b></span></div>${chipsHtml()}`;
  if (ch === 1)
    return `${head}<div class="ph-title"><small>原来</small>只有墙上的原线控器</div>
      <div class="st-big" data-st-big><b data-st-now></b><span>货架区 · GSP 监测测点读数</span></div>
      <div class="st-waste" data-st-over hidden>超过 GSP 上限 75%，已经 <b data-st-h></b></div>
      <div class="st-note">空调只按墙上设的模式、温度跑；天气变了得有人去改，人不在库房看不到、管不着</div>${endBtn}`;
  if (ch === 2)
    return `${head}<div class="ph-title"><small>需要</small>想让这间库房做到</div>
      ${["按货架区实际温湿度，自动降温、加温、加湿、除湿", "天气变了、换季了，不用人去墙上改", "人不在库房，也能看到温湿度、远程调空调", "不换空调、不重新布线"].map((x, i) => `<div class="st-need" style="animation-delay:${i * 0.5}s">${x}</div>`).join("")}${endBtn}`;
  if (ch === 3)
    return `${head}<div class="st-prod"><img src="${w01pThumb}" alt=""><div><small>飞奕产品</small><b>W01P</b><span>水机控制器（4G 版）</span></div></div>
      <div class="st-fns">
        <div class="st-fn"><b>接线</b><span>一根 485 通讯线接内机主板 485 口</span></div>
        <div class="st-fn"><b>控制</b><span>开关机、模式、目标温度</span></div>
        <div class="st-fn"><b>读数</b><span>读回运行状态和报警</span></div>
        <div class="st-fn"><b>上云</b><span>自带 4G，接上天线连云平台</span></div>
        <div class="st-fn"><b>供电</b><span>30W开关电源出 24V</span></div>
        <div class="st-fn"><b>配套</b><span>4G 温湿度测货架区温湿度</span></div>
      </div>${endBtn}`;
  const steps = CHAPTERS[3].steps;
  return `${head}<div class="ph-title"><small>安装（W01P 暂无手册，接口照产品库）</small>装在墙上电箱里</div>
    ${steps.map((x, i) => `<div class="ph-step ${i < si ? "ok" : i === si ? "run" : ""}">${x.text.replace(/（.*?）/g, "")}</div>`).join("")}${endBtn}`;
}
// 卡片里会一直变的数字（时钟、温湿度、超了几小时）单独刷新，不重画整块：重画会让正在点的按钮失效
function renderStory() {
  const on = story.running && story.ch < 5;
  stEl.hidden = !on;
  board.hidden = on;
  if (!on) return void (stHtml = "");
  stEl.style.maxHeight = board.style.maxHeight;
  const html = storyCard();
  if (html !== stHtml) stEl.innerHTML = stHtml = html;
  const q = (sel) => stEl.querySelector(sel);
  q("[data-st-clock]").textContent = hhmm(SIM.t);
  const now = q("[data-st-now]");
  if (!now) return;
  const R = SIM.R, rh = rhOf(R.T, R.w), over = SIM.overAt != null;
  now.textContent = `${fmt(R.T)} ℃ · ${Math.round(rh)}%`;
  q("[data-st-big]").classList.toggle("bad", over);
  q("[data-st-over]").hidden = !over;
  if (over) q("[data-st-h]").textContent = `${fmt((SIM.t - SIM.overAt) / 60)} 小时`;
}
function onStClick(e) {
  const c = e.target.closest("[data-st]");
  if (!c) return;
  e.stopPropagation();
  if (c.dataset.st === "end") story.stop();
  else story.jump(+c.dataset.st);
}
stEl.addEventListener("click", onStClick);
board.addEventListener("click", onStClick);

// ---------- 编号：每个标签前加 #n；等模型加载完，按「从西到东 → 从后到前 → 从下到上」统一排号，每次打开都一样 ----------
const IDS = [];
window.__ids = IDS;
let numbered = false;
setTimeout(() => {
  const list = [];
  const p = new THREE.Vector3();
  world.traverse((o) => {
    if (!o.isCSS2DObject || o.element.classList.contains("tag-callout") || o.userData.noId) return;
    o.getWorldPosition(p);
    const name = [...o.element.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
    list.push({ o, name, key: [Math.round(p.x * 2), Math.round(p.z * 2), Math.round(p.y * 2)] });
  });
  list.sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.key[2] - b.key[2] || a.name.localeCompare(b.name));
  list.forEach(({ o, name }, i) => {
    const badge = document.createElement("span");
    badge.className = "id-badge";
    badge.textContent = `#${i + 1}`;
    o.element.prepend(badge);
    IDS.push({ n: i + 1, text: name, at: o.getWorldPosition(new THREE.Vector3()).toArray().map((v) => +v.toFixed(2)) });
  });
  numbered = true;
}, 1500);

// ---------- 动画 ----------
// 空气颜色：回风灰 → 过蒸发器（降温蓝 / 除湿紫）→ 过电加热（橙）→ 过加湿（青）；出口那一段的颜色就是送风的颜色
const C_RET = new THREE.Color("#b8c0c7"), C_ACT = Object.fromEntries(Object.entries(ACT_C).map(([k, v]) => [k, new THREE.Color(v)]));
const airC = new THREE.Color(), outC = new THREE.Color();
function airAt(x, R, c) {
  c.copy(C_RET);
  if (x < -0.08 && (R.cool || R.dry)) c.lerp(R.dry ? C_ACT.dry : C_ACT.cool, 0.85);
  if (x < -0.19 && R.heat) c.lerp(C_ACT.heat, 0.8);
  if (x < -0.27 && R.hum) c.lerp(C_ACT.hum, 0.45);
  return c;
}
let doorOpen = 0, airPhase = 0, fanLevel = 1, fxKey = "", T_ = 0, LIVE = true, cloudS = 1;
const setLed = ({ material: m }, color, lit) => (m.color.set(lit ? color : "#4a5055"), m.emissive.set(color), (m.emissiveIntensity = lit ? 2.2 : 0)); // 灭的时候是暗灰色
const glowTo = { coil: 0, heat: 0, hum: 0, steam: 0, drops: 0 };
onFrame((dt, r, st) => {
  T_ += dt;
  step(dt, st);
  updatePulses(dt);
  updateLinks(dt, st);
  CAB.g.visible = BUS.visible = st.mode === 2;
  story.tick(dt);
  if (SIM.powered) SIM.powerT += dt;
  updateCables(dt);
  // 演示安装时内机断电（第 ④ 章第 2 步到第 5 步）：四段都不工作、风机停
  LIVE = !SIM.cut;
  const R = LIVE ? SIM.R : { ...SIM.R, cool: false, heat: false, dry: false, hum: false }, comp = R.cool || R.dry;
  // 四段：蒸发器发冷光（降温蓝、除湿紫）、电热管发红、加湿罐里的水发青、风机按档位转
  FIN_M.emissive.copy(R.dry ? C_ACT.dry : C_ACT.cool);
  glowTo.coil = ease(glowTo.coil, comp ? 0.75 : 0, dt, 0.3);
  FIN_M.emissiveIntensity = glowTo.coil;
  glowTo.heat = ease(glowTo.heat, R.heat ? 1.8 : 0, dt, 0.4);
  HEAT_M.emissiveIntensity = glowTo.heat;
  glowTo.hum = ease(glowTo.hum, R.hum ? 1 : 0, dt, 0.4);
  WATER_M.emissiveIntensity = glowTo.hum * 0.8;
  fanLevel = ease(fanLevel, !LIVE ? 0 : R.dry ? 0.45 : 1, dt, 0.6);
  FAN.rotation.z -= dt * 16 * fanLevel;
  // 机身里的空气小点
  airPhase += dt * 0.32 * fanLevel;
  {
    const pos = airPts.geometry.attributes.position, col = airPts.geometry.attributes.color;
    airPts.userData.seed.forEach(([u, y, z], k) => {
      const x = 0.42 - ((u + airPhase) % 1) * 1.04;
      pos.setXYZ(k, x, x > 0.15 ? 0.02 + (0.42 - x) * 0.4 + (y - 0.05) * 0.3 : y, z);
      airAt(x, R, airC);
      col.setXYZ(k, airC.r, airC.g, airC.b);
    });
    pos.needsUpdate = col.needsUpdate = true;
  }
  // 蒸汽：从喷管冒出来顺风往西飘；水滴：从蒸发器翅片滴进接水盘
  glowTo.steam = ease(glowTo.steam, R.hum ? 0.75 : 0, dt, 0.4);
  steam.material.opacity = glowTo.steam;
  steam.visible = glowTo.steam > 0.02;
  if (steam.visible) {
    const pos = steam.geometry.attributes.position;
    steam.userData.seed.forEach(([u, a, b], k) => {
      const f = (u + T_ * 0.55 * fanLevel) % 1;
      pos.setXYZ(k, -0.255 - f * 0.13, 0.11 + f * 0.09 + a * 0.02, -0.28 + b * 0.56);
    });
    pos.needsUpdate = true;
  }
  glowTo.drops = ease(glowTo.drops, R.dry ? 0.95 : 0, dt, 0.4);
  drops.material.opacity = glowTo.drops;
  drops.visible = glowTo.drops > 0.02;
  if (drops.visible) {
    const pos = drops.geometry.attributes.position;
    drops.userData.seed.forEach(([u, a, b], k) => {
      const f = (u + T_ * 0.7) % 1;
      pos.setXYZ(k, -0.085 + a * 0.13, 0.26 - f * f * 0.225, 0.33 + b * 0.006);
    });
    pos.needsUpdate = true;
  }
  // 送风：颜色按主要动作给（除湿紫 > 加温橙 > 降温蓝 > 只加湿青 > 只送风灰），不再按各段混色——混出来是灰的，远看分不出（2026-11-05）；
  //   加湿另外用散流器下面的水雾表示（mist）。除湿时风小
  outC.copy(R.dry ? C_ACT.dry : R.heat ? C_ACT.heat : R.cool ? C_ACT.cool : R.hum ? C_ACT.hum : C_RET);
  AIRS.forEach((air) => air(dt, !LIVE ? 0 : R.dry ? 0.6 : 1, [outC.r, outC.g, outC.b]));
  mist(dt, LIVE && R.hum);
  weather(dt, SIM.season);
  doorOpen = ease(doorOpen, SIM.door ? 1 : 0, dt, 0.35);
  doorPivot.rotation.y = doorOpen * 1.45;
  const S = S_();
  doorAir(dt, SIM.door ? 1 : 0, S.out[0] < 10 ? [0.55, 0.75, 0.95] : S.out[1] <= 30 ? [0.95, 0.72, 0.35] : [0.25, 0.68, 0.62]);
  odu.v = ease(odu.v, comp ? 12 : 0, dt, 1);
  odu.rotors.forEach((rt) => (rt.axis === "z" ? (rt.rotation.z += odu.v * dt) : (rt.rotation.y += odu.v * dt)));
  // 机组标签、画中画底部的四个动作小块
  const fk = ACTS.map(([k]) => +R[k]).join("");
  if (fk !== fxKey) {
    fxKey = fk;
    const fx = ACTS.map(([k, n]) => `<i data-a="${k}" class="${R[k] ? "on" : ""}">${n}</i>`).join("");
    fxEl.innerHTML = fx;
  }
  const lost = st.mode === 1 && !SIM.cloud;
  const rh = rhOf(R.T, R.w);
  const bad = Math.abs(R.T - TGT_T) > BAND_T || Math.abs(rh - TGT_RH) > BAND_RH;
  LCD(R.T, rh, lost);
  cloudTag.element.classList.toggle("tag-alarm", !SIM.cloud);
  w01pTag.element.classList.toggle("tag-alarm", lost);
  // W01P 指示灯（产品库模型正面从上到下：电源、运行、4G、故障；颜色照 01 场景）：电源绿常亮；运行绿闪；4G 蓝闪 = 经 4G 连上云平台（方案 2 不接天线，灭）；故障红，正常时灭。
  //   W01P 没有屏幕：状态写在它的标签上（screens.w01p）
  const up = SIM.powered, netOn = up && st.mode === 1 && SIM.online && SIM.cloud;
  setLed(W.leds.pwr, "#52f07a", up);
  setLed(W.leds.run, "#52f07a", up && T_ % 1 < 0.5);
  setLed(W.leds.net, "#3fb6ff", netOn && T_ % 0.6 < 0.3);
  setLed(W.leds.err, "#ff3b2f", false);
  // 演示第 ① ② 章还没装：电箱、W01P、电源、取电线、通讯线、天线都不显示；云平台第 ⑤ 章上线才出现
  const bx = boxOn();
  WBOX.g.visible = acG.visible = bx;
  busTag.userData.hidden = bus.f < 0.99;
  antG.visible = st.mode === 1 && bx && w01p.visible && antC.f > 0.001;
  dcG.visible = bx && w01p.visible && WF.t > 0.99; // 24V 短线：W01P 卡上导轨以后才接（第 ③ 章浮在电箱前面时不画）
  WF.t = WF.goal > WF.t ? Math.min(1, WF.t + dt / 1.1) : WF.goal;
  {
    const u = WF.t * WF.t * (3 - 2 * WF.t), spin = story.running && story.ch === 3 ? 0.35 * Math.sin(T_ * 1.4) : 0;
    wPivot.position.set(W_MID[0], W_MID[1] + 0.03 * (1 - u), W_MID[2] + 0.2 * (1 - u));
    wPivot.rotation.y = (0.35 + spin) * (1 - u); // 正面转向镜头（镜头在电箱东南方），左右慢慢摆
  }
  cloudS = ease(cloudS, SIM.online ? 1 : 0, dt, 0.35);
  cloudG.scale.set(cloudS, 0.85 * cloudS, 0.7 * cloudS);
  cloudG.visible = cloudS > 0.02;
  unitLed.material.emissiveIntensity = LIVE ? 2 : 0;
  // 盖板：先拧出四颗螺丝，再往外拔出 5 cm，再挪开、淡出（拿走了）；盖上时倒着来。检修口跟着开合
  COVER.hatchT = ease(COVER.hatchT, COVER.hatchGoal, dt, 0.25);
  hatch.rotation.z = 1.2 * COVER.hatchT;
  COVER.t = COVER.goal > COVER.t ? Math.min(COVER.goal, COVER.t + dt / 1.5) : Math.max(COVER.goal, COVER.t - dt / 1.0);
  const unscrew = Math.min(1, COVER.t / 0.25), pull = Math.min(1, Math.max(0, (COVER.t - 0.25) / 0.3)), away = Math.max(0, (COVER.t - 0.55) / 0.45);
  ebScrews.position.x = 0.012 * unscrew;
  ebLid.position.set(0.12 + 0.05 * (1 - (1 - pull) ** 2) + 0.16 * away, 0.03 - 0.08 * away, 0.11);
  lidMats.forEach((m) => (m.opacity = 1 - away));
  ebLid.visible = away < 0.99;
  ebHint.textContent = COVER.goal > 0.5 ? "点击盖上" : "点击开盖";
  for (const t of inTags) t.userData.hidden = COVER.t < 0.6;
  // 原线控器屏幕：内机通电就亮，显示设定温度和正在做的动作
  drawLcd(LIVE, SIM.R.cmd.Ts, LIVE ? [["cool", "制冷"], ["heat", "制热"], ["dry", "除湿"], ["hum", "加湿"]].filter(([k]) => R[k]).map(([, n]) => n) : []);
  lcdM.emissiveIntensity = LIVE ? 0.55 : 0.04;
  CLOUD_M.color.set(SIM.cloud ? "#ffffff" : "#c9cdd1");
  CLOUD_M.emissiveIntensity = SIM.cloud ? 0.45 : 0;
  sensTag.element.classList.toggle("tag-alarm", lost || (bad && SIM.settled));
  // 演示第 ① 章湿度超过 75%：两个 GSP 测点标签变红、多远都显示（平时是淡色小标签，9 米内才显示）
  const gspBad = story.running && story.ch === 1 && SIM.overAt != null;
  for (const t of GSP_TAGS) t.element.classList.toggle("tag-dim", !gspBad), t.element.classList.toggle("tag-alarm", gspBad);
  doorTag.element.className = SIM.door ? "tag tag-alarm" : "tag tag-product"; // 开着时远看也显示
  if (pipOn !== (st.pip && !THUMB)) (pipOn = st.pip && !THUMB), (pipEl.hidden = !pipOn);
  declutter();
  renderStory();
  updateBoard(st);
  updateCap(dt);
  document.body.classList.toggle("show-ids", st.ids && numbered);
});
// ---------- 方案库（网址带 lib=N，见 plan-library.js、plans/d1.js；不带 lib 就是原来的场景）----------
// 照 11 号多联机（vrf ?lib=2）：底部换成讲解条，进到一块先停在这块的画面，点进度条上这一块才播；
//   ① 原本状态播演示第 ① 章「原来」，③ 推荐产品播第 ③ 章「W01P」→ 第 ④ 章「安装」→ 第 ⑤ 章「效果」前 3 步（引导框讲每一步，放完停在最后一步）；
//   ⑥ 配套数量按主机台数加减机组（libRow）。场景自己的面板（右上看板、演示卡片、特写框）在方案库里藏掉（fullscreen.css 末尾）
const LIB_N = Number(new URLSearchParams(location.search).get("lib"));
const LIB_CAM = { all: () => fly(V.all), w01p: () => fly(V.w01p), box: () => fly(V.box), wall: () => fly(V.wall) };
// 每条方案点哪一块播哪几步（按方案名认）
const LIB_PLAY = {
  集中控制: { 1: { from: firstOf(1), to: firstOf(2) - 1, title: "原本状态" }, 3: { from: firstOf(3), to: firstOf(5) + 2, title: "推荐产品" } },
  传感器联动: { 1: { from: firstOf(6), to: firstOf(7) - 1, title: "原本状态" }, 3: { from: firstOf(7), to: FLAT.length - 1, title: "推荐产品" } },
};
// 装好、上线的样子（和演示结束时一样）
function libInstalled() {
  story.lib = null;
  story.running = true; // stop() 只在演示开着时才收，借它摆成装好的样子
  story.stop();
  X.state.cloud = SIM.cloud = true;
}
let libKey = "";
function libScene(L) {
  const on = L.open && !!L.plan;
  const key = on ? `${L.plan.name}|${L.stage}` : "";
  if (key !== libKey) {
    libKey = key;
    story.lib = null;
    story.auto = false;
    story.running = false;
    const sensor = on && L.plan.name === "传感器联动";
    LIBV.pre = on && !sensor && L.stage === 1;
    if (sensor) prep(6); //                     集中控制已经装好、上线，墙上还没有 4G 温湿度（原本状态、推荐产品点了再装）
    else if (on && L.stage === 1) prep(1); //  原来：还没装电箱、W01P，回南天傍晚
    else if (on && L.stage === 3) prep(3); //  W01P 浮在电箱前面，等点了再装
    else libInstalled();
    guideDraw();
  }
  libRow(on && L.stage === 6 ? L.qty.units : 0);
}
function libPlay(L) {
  const r = LIB_PLAY[L.plan?.name]?.[L.stage];
  if (!r) return;
  LIBV.pre = false;
  story.lib = r;
  story.auto = true; // 一步放完停 1.6 秒自动下一步；引导框上也能自己点上一步 / 下一步
  story.goto(r.from);
}

// ---------- 方案库 ⑥ 配套数量：每 1 个机组一个 W01P + 一个 30W开关电源（一拖一：一台内机 + 一台屋面外机算一个机组） ----------
// 填几台，库房里就画几台（最多 4 台：原来那台 + 3 台新的）。新机组的内机挂在原内机前面一排的吊顶里（原来那排有送风管），
//   外机在屋面它正上方，后墙上的 W01P 电箱正对货架之间的通道（从前面看得见）；内机 → 电箱一根通讯线（黑护套），电箱里 30W开关电源接 24V、箱顶 4G 天线和主电箱一样。
//   点 + 新机组的内机、外机、电箱落下来闪一下蓝光，然后 W01P 放大 3.5 倍在电箱前摆一摆亮相、边缩小边飞进电箱导轨（照 11 号 A02 / A03FG）；点 − 收掉的缩回去。镜头不跟着加减动。
//   超过 4 台的只在清单和标签上算，库房里不画。都是示意，不进场景原来的计算。
const SLOT_X = [-0.1, -1.95, -3.75], UZ2 = -1.72, DRAWN = 1 + SLOT_X.length;
const ROW = { shown: 0, slots: [], fx: [], fly: [], view: false };
window.__dxRow = ROW; // 调试用
const setVis = (o, v) => o && o.traverse((x) => (x.visible = v));
const showTag = (t, on) => t && ((t.userData.hidden = !on), (t.userData.noId = true)); // 标签显不显示归场景框架每帧管，只能用 userData.hidden
const stripTags = (g) => { const t = []; g.traverse((o) => o.isCSS2DObject && t.push(o)); t.forEach((o) => (o.element.remove(), o.removeFromParent())); g.traverse((o) => (o.userData.focus = null)); return g; };
// 复制造型：userData 里有点击聚焦的记录（互相引用），three 复制时会 JSON 化报错——先拿掉，复制完再放回去
function cloneBare(g) {
  const saved = [];
  g.traverse((o) => (saved.push([o, o.userData]), (o.userData = {})));
  const c = g.clone(true);
  for (const [o, u] of saved) o.userData = u;
  return c;
}
let UNIT_T = null;
function makeSlot(i) {
  const x = SLOT_X[i], s = { lines: new THREE.Group() };
  world.add(s.lines);
  s.unit = stripTags((UNIT_T ??= stripTags(cloneBare(unit))).clone(true));
  s.unit.position.set(x, UY, UZ2);
  world.add(s.unit);
  s.odu = new THREE.Group();
  s.odu.position.set(x, H, ODZ);
  world.add(s.odu);
  block(s.odu, [-0.55, 0, -0.35], [0.55, 0.099, 0.35], MAT.conc);
  s.rotors = outdoorUnit(s.odu, [0, 0.1, 0], { w: 0.95, h: 0.78, d: 0.36, fans: 1 }).rotors;
  // 冷媒管：从机身东头往上穿屋面，到外机东侧
  const px = x + 0.5, pz = UZ2 - 0.2;
  pipe(s.lines, [[px, UY + 0.29, pz], [px, H + 0.28, pz], [px, H + 0.28, ODZ], [x + 0.47, H + 0.28, ODZ]], 0.022, REFRIG);
  pipe(s.lines, [[px + 0.06, UY + 0.29, pz], [px + 0.06, H + 0.2, pz], [px + 0.06, H + 0.2, ODZ + 0.08], [x + 0.47, H + 0.2, ODZ + 0.08]], 0.013, REFRIG);
  block(s.lines, [px - 0.08, H - SLAB - 0.01, pz - 0.08], [px + 0.14, H + 0.04, pz + 0.08], MAT.conc); // 穿屋面套管
  // 后墙上的电箱（门开着）+ W01P + 30W开关电源 + 24V 短线 + 箱顶 4G 天线（和主电箱一样，整个往西挪到这个机组的位置）
  s.box = cabinet({ at: [x, WBY, WBZ], w: WBW, h: WBH, d: WBD, plate: ["空调控制", "电箱"], name: "W01P 电箱", rails: [RAIL_C - 0.015] });
  X.toggle(s.box, true);
  s.box.tag.userData.hidden = s.box.tag.userData.noId = true;
  s.box.tag.visible = false;
  const wm = w01pModel();
  s.w = new THREE.Group();
  s.w.position.set(...W_AT);
  s.w.add(wm.g);
  s.box.inside.add(s.w);
  try {
    setLed(wm.leds.pwr, "#52f07a", true);
    setLed(wm.leds.run, "#52f07a", true);
    setLed(wm.leds.net, "#3fb6ff", true);
  } catch (err) { console.warn("方案库 ⑥：W01P 指示灯没画上，已跳过：", err); }
  const ps = X.product("30W开关电源", WS);
  ps.position.set(...P_AT);
  s.box.inside.add(ps);
  const sh = (p) => [p[0] + x - WBX, p[1], p[2]]; // 主电箱的点 → 这个电箱的点
  try {
    dc24(s.lines, sh);
    antenna(s.lines, sh);
    wireTube(s.lines, ANT_PATH.map(sh), 0.0022, mat("#1d1f22", { rough: 0.45 }), 0.015);
  } catch (err) { console.warn("方案库 ⑥：24V 线 / 天线没画上，已跳过：", err); }
  // 通讯线：内机东头底下 → 吊顶里往后到后墙 → 沿墙到电箱左上角 → 顺墙下到箱顶
  cable(s.lines, [[x + 0.6, UY - 0.035, UZ2], [x + 0.6, UY - 0.035, Z0 + 0.015], [x - 0.175, UY - 0.035, Z0 + 0.015], [x - 0.175, WBY + WBH + 0.05, Z0 + 0.015], [x - 0.175, WBY + WBH + 0.05, Z0 + 0.06]], { r: 0.0045, bend: 0.03 });
  s.tag = tag(world, "", [x, CEIL - 0.28, UZ2 + 0.4], "tag tag-main");
  showTag(s.tag, false);
  for (const o of [s.unit, s.odu, s.box.g, s.lines]) setVis(o, false);
  return s;
}
const tag1 = tag(world, `<b>1</b> 机组 · W01P × 1`, [UX + 0.35, CEIL - 0.55, UZ + 0.45], "tag tag-main"); // 让开内机自己的「恒温恒湿内机」标签
const rowTag = tag(world, "", [-1.1, H + 0.15, ZS + 0.1], "tag tag-main"); // 屋面前沿（太高会顶到右上角的工具条）
const gwFlash = tag(world, "", [0, 0, 0], "tag tag-main tag-gwnew");
[tag1, rowTag, gwFlash].forEach((t) => showTag(t, false));
// 出现 / 收起：从上面 0.6 m 落下、放大到位，蓝光框闪一下；收起时缩回去（照 11 号 rowPop）
const POP_M = new THREE.MeshBasicMaterial({ color: "#2a9bff", transparent: true, opacity: 0, depthWrite: false });
function rowPop(g, inOut, { glow, drop = 0.6, dur = 0.55, pulses = 1, peak = 0.45 } = {}) {
  let f = ROW.fx.find((x) => x.g === g);
  if (!f) {
    f = { g, base: g.position.y, s0: g.scale.x };
    f.halo = new THREE.Mesh(new THREE.BoxGeometry(...glow.map((v) => v / f.s0)), POP_M.clone());
    f.halo.position.y = glow[1] / 2 / f.s0;
    g.add(f.halo);
    ROW.fx.push(f);
  }
  Object.assign(f, { t: 0, dir: inOut, drop, dur, pulses, peak });
  if (inOut) setVis(g, true);
}
function popTick(dt) {
  for (const f of ROW.fx) {
    if (f.t == null) continue;
    f.t = Math.min(1, f.t + dt / (f.dir ? f.dur : 0.3));
    const kt = f.dir ? Math.min(1, f.t * Math.max(1, f.dur / 0.55)) : f.t;
    const k = f.dir ? 1 - (1 - kt) ** 3 : 1 - kt;
    f.g.scale.setScalar(f.s0 * Math.max(0.01, k));
    f.g.position.y = f.base + (f.dir ? (1 - k) * f.drop : 0);
    f.halo.material.opacity = f.dir ? f.peak * Math.max(0, Math.sin(f.t * Math.PI * 2 * f.pulses)) : 0;
    if (f.t >= 1) {
      f.t = null;
      f.halo.material.opacity = 0;
      f.g.position.y = f.base;
      f.g.scale.setScalar(f.s0);
      if (!f.dir) setVis(f.g, false);
    }
  }
  // W01P 放大飞入：先在电箱前上方摆一摆亮相 0.9 秒，再 0.9 秒边缩小边飞进导轨；到了真的那个才出现、闪三下蓝光
  for (const f of [...ROW.fly]) {
    f.t += dt;
    const HOLD = 0.9, GO = 0.9;
    if (f.t < HOLD) {
      const k = Math.min(1, f.t / 0.25);
      f.m.scale.setScalar(WK * f.mag * (0.6 + 0.4 * (1 - (1 - k) ** 3)));
      f.m.rotation.y = 0.5 * Math.sin(f.t * 5) * (1 - f.t / HOLD); // 正面朝镜头左右摆一摆（转到背面是一块黑的）
      f.m.position.copy(f.from).add(new THREE.Vector3(0, 0.03 * Math.sin(f.t * 6), 0));
    } else {
      const k = Math.min(1, (f.t - HOLD) / GO), e = k * k * (3 - 2 * k);
      f.m.rotation.y = 0;
      f.m.position.lerpVectors(f.from, f.to, e);
      f.m.scale.setScalar(WK * (f.mag + (1 - f.mag) * e));
    }
    gwFlash.position.copy(f.m.position).add(new THREE.Vector3(0, 0.12 * (f.m.scale.x / WK) * 0.9 + 0.1, 0));
    if (f.t >= HOLD + GO) {
      f.m.removeFromParent();
      ROW.fly.splice(ROW.fly.indexOf(f), 1);
      setVis(f.real, true);
      rowPop(f.real, true, { glow: [0.09, 0.28, 0.34], drop: 0, dur: 1.2, pulses: 3, peak: 0.85 });
      showTag(gwFlash, false);
    }
  }
}
// 飞的那个 W01P：造型原点在底边背面，套一层让它绕机身中心转；落点是电箱里那个 W01P 的机身中心
//   造型按 1 毫米 = 1 个单位建（w01pModel(1)），飞的时候外面整组按 WK × 放大倍数缩放
function w01pFly(real, text) {
  w01pFlyStop();
  real.visible = false;
  real.parent.updateMatrixWorld(true);
  const to = real.parent.localToWorld(real.position.clone().add(new THREE.Vector3(...W_MID)));
  const toCam = camera.position.clone().sub(to).setY(0).normalize();
  const from = to.clone().addScaledVector(toCam, 0.9).add(new THREE.Vector3(0, 0.55, 0)); // 电箱前上方、朝镜头这边
  const m = new THREE.Group(), g = w01pModel(1).g;
  g.position.set(...W_MID.map((v) => -v / WK));
  m.add(g);
  world.add(m);
  m.position.copy(from);
  gwFlash.element.innerHTML = text;
  showTag(gwFlash, true);
  ROW.fly.push({ m, real, from, to, mag: 3.5, t: 0 }); // W01P 本身就放大了 1.8 倍，再大就成一大块了
}
function w01pFlyStop() {
  for (const f of ROW.fly) (f.m.removeFromParent(), setVis(f.real, true));
  ROW.fly.length = 0;
  showTag(gwFlash, false);
}
function libRow(n) {
  if (n === ROW.shown) return;
  const prev = ROW.shown;
  ROW.shown = n;
  try {
    const on = n > 0, anim = on && prev > 0; // 刚进 ⑥ 直接摆好，之后每次加减才有动画
    const drawn = Math.min(n, DRAWN), was = Math.min(prev, DRAWN);
    if (!on) w01pFlyStop();
    SLOT_X.forEach((x, i) => {
      const no = i + 2, want = no <= drawn, had = no <= was;
      if (!want && !ROW.slots[i]) return;
      const s = (ROW.slots[i] ??= makeSlot(i));
      if (want) {
        s.tag.element.innerHTML = `<b>${no}</b> 新增机组 · W01P × 1`;
        s.tag.element.style.background = "#0151A4";
        s.tag.element.style.color = "#fff";
        setVis(s.lines, true);
        showTag(s.tag, true);
        if (anim && !had) {
          rowPop(s.unit, true, { glow: [1.35, 0.4, 0.82] });
          rowPop(s.odu, true, { glow: [1.2, 1.0, 0.8] });
          rowPop(s.box.g, true, { glow: [0.5, 0.6, 0.26] });
          if (no === drawn) w01pFly(s.w, `+1 W01P · 第 ${n} 个`); // 新加的最后一台：W01P 放大飞进电箱
        } else for (const o of [s.unit, s.odu, s.box.g]) if (ROW.fx.find((f) => f.g === o)?.t == null) setVis(o, true);
      } else {
        setVis(s.lines, false);
        showTag(s.tag, false);
        for (const o of [s.unit, s.odu, s.box.g]) anim && had ? rowPop(o, false) : setVis(o, false);
      }
    });
    showTag(tag1, on);
    showTag(rowTag, on);
    if (!on) return void (ROW.view = false);
    const d = n - prev;
    rowTag.element.innerHTML = `主机 <b>${n} 台</b> · W01P <b>× ${n}</b> + 30W开关电源 <b>× ${n}</b>（每 1 个机组一套）${anim && d ? ` <span style="color:${d > 0 ? "#16a34a" : "#dc2626"}">${d > 0 ? "+" : "−"}${Math.abs(d)} 台</span>` : ""}${n > DRAWN ? `<br><small>库房里画了 ${DRAWN} 台，其余 ${n - DRAWN} 台一样每台一套 W01P + 30W开关电源</small>` : ""}`;
    // 镜头：刚进 ⑥ 时一次框住 4 个机组的位置（吊顶里的内机、屋面外机、后墙电箱），之后加减不动
    if (!ROW.view) {
      ROW.view = true;
      const v = frame([-1.1, 2.2, -2.3], [0.12, 0.62, 1], 13.5);
      X.flyTo(v.pos, v.target);
    }
  } catch (err) {
    console.warn("方案库 ⑥：加减机组、W01P 出错，已跳过：", err);
  }
}
// 底部产品小卡：点 W01P、30W开关电源镜头飞到墙上电箱（「原本状态」还没装，看全景）；右上角 ↗ 还是去产品页
document.querySelector("[data-kit]")?.addEventListener("click", (e) => {
  if (!LIB.open || e.target.closest("a")) return;
  const card = e.target.closest(".pcard[data-product]");
  if (!card) return;
  if (card.dataset.product === "4G温湿度") return fly(V.wall);
  fly(boxOn() && w01p.visible ? V.box : V.all);
});
var LIBUI = mountLibrary({ PLANS: { 1: plan1, 2: plan2 }, fly: (k) => LIB_CAM[k]?.(), onChange: libScene, onPlay: libPlay });
// 场景框架重画底部面板（换天气、跳章时 X.sync）会把产品小卡换回方案的卡片：方案库开着就再画回讲解条的小卡
{
  const sync = X.sync;
  X.sync = () => (sync(), LIB.open && LIBUI.renderKit());
}
// 等第一帧跑完（场景先按默认方案、天气摆好）再打开方案库第 N 条，免得进场的初始化把方案库摆的样子盖掉
let libBoot = LIB_N;
onFrame((dt) => {
  if (libBoot) (LIBUI.open(libBoot), (libBoot = 0));
  popTick(dt);
  for (const s of ROW.slots) if (s?.odu.visible) s.rotors.forEach((rt) => (rt.axis === "z" ? (rt.rotation.z += odu.v * dt) : (rt.rotation.y += odu.v * dt)));
});

X.flowing("dx", () => LIVE && (SIM.R.cool || SIM.R.dry));
X.flowing("drain", () => LIVE && (SIM.R.cool || SIM.R.dry));
X.flowing("hum", () => LIVE && SIM.R.hum);
X.running(odu.g, () => LIVE && (SIM.R.cool || SIM.R.dry));
X.start();
