// 场景 09：直膨机控制 —— 医药阴凉库恒温恒湿（工程师建议的场景）。一间平面药品仓库（三排横梁式货架 + 收货暂存区），一拖一：吊顶里一台风管送风式
//   恒温恒湿直膨机（冷媒在内机盘管里直接蒸发，GB/T 18836），屋面一台外机；冷凝水管、加湿进水管就近穿后墙，不从货架上方过。
// 恒温恒湿靠四个动作（照吊顶式恒温恒湿机组的结构：表冷段、电加热段、加湿段、风机段）：
//   降温 = 压缩机开、蒸发器盘管制冷；加温 = 电加热管通电；加湿 = 电极加湿器烧水出蒸汽，喷管喷进送风；除湿 = 压缩机开、风机低速，盘管冷到露点以下析出冷凝水。
//   除湿时温度往下掉，就同时开电加热补回来（再热除湿）。机身前面板拆开，四段都看得见，哪段在工作就亮哪段。
// W03（2026-11-05 用户要求把 B25LG 换成 W03，其余照第五版）：用户定「W03 装在墙上的电箱里，接一根通讯线到电控盒即可」。照《产品手册-水机-W03-V1.4_20240902》：
//   导轨安装、装在配电箱内、DC12~24V 供电（推荐 12V）——所以后墙上挂一个电箱，箱里一根导轨，卡 W03 和导轨电源（220V → DC12V），电箱就近取 220V。
//   和内机之间只有一根 2 芯屏蔽双绞线（≥ 0.75 mm²）：一头并到内机主板线控通讯端子（WIRED，原线控器的线也在这），从电控盒前侧板出来，在吊顶里走到后墙、
//   顺墙下到电箱，接 W03 下排空调口 X1 Y1（无极性）。方案 1 网线插 WAN 口，从电箱进墙接库房网络上云（手册：WAN 口进以太网，远程服务器用 Modbus TCP / JSON 访问）。
//   F1 F2 内外机线照旧接外机。线是黑色圆护套线，两头剥开、芯线插端子。平时外壳装着、检修口盖着，点电控盒才开盖；「看 W03 怎么装」放一遍安装步骤。
// 4G 温湿度：贴后墙，挨着原线控器、和它一样高（用户 2026-11-04 定），给空调做控制用；内置 4G，读数走 4G 上云平台（和 10 一样画电波 + 弧线）。
//   客户原有的 GSP 温湿度监测测点另画两个（灰），独立运行、不接空调——附录 3 第十一条：监测系统不得与温湿度调控设施设备联动。
// 方案 1「主机搭配末端 4G 温度」（W03 + 4G 温湿度）：4G 温湿度每 5 分钟把读数报上云；云平台判断要降温 / 加温 / 加湿 / 除湿，经网线下发给 W03，
//   W03 改内机；设定温度按「回风比货架区高多少」修正。断网后策略停在最后一次指令。
// 方案 2「本地闭环控制策略」（再加 FQ12）：FQ12 装在库房后墙的本地控制箱里，485 接 W03 设备 2 口 A2 B2，在现场每分钟读一次温湿度、跑同样的策略；
//   断网照常闭环，记录先存本地，联网后补传。方案 2 的 W03 不接网线（上云走 FQ12 的 4G）。
// 依据：GSP（2016）第八十三条储存药品相对湿度 35%–75%，温度按包装标示、没标的按药典；《中国药典》凡例「阴凉处」不超过 20 ℃。
// 待核：W03 手册 V1.4 写的是控制风冷热泵机组（模块机），品牌接线表里没有直膨机——W03 接直膨机接哪个口、哪些品牌能接、能不能和原线控器共存，要问工程师；
//   W03 能不能下发电加热 / 加湿 / 除湿（手册只写开关、模式、制冷 / 制热目标温度）；上云走网线 WAN 还是 ANT 外接天线 4G（手册写 ANT 是「预留」）；
//   FQ12 接 W03 哪个 485 口（画到设备 2 A2 B2）；4G 温湿度的读数在本地怎么交给 FQ12（画成本地虚线）；控制用 4G 温湿度的上报间隔。
// 教学示意参数：目标 16 ℃ / 55%，企业内控 14–18 ℃、45–65%（GSP 附录 3 第六条的「临界值」由企业自定）；温度偏离 0.6 ℃ 开降温 / 加温，湿度 ≥ 60% 开除湿、≤ 50% 开加湿；
//   吊顶回风比 1.6 m 处高约 1 ℃；四种天气：梅雨季 28 ℃ / 90%、夏季干热 34 ℃ / 15%、冬季 2 ℃ / 45%、回南天 18 ℃ / 95%（墙面地面返潮）；
//   09:10、15:10 工作人员进库拣货，开门 8 分钟；场景时钟每秒走 4 分钟。房间模型：渗风 0.15 次/h（开门时 +1.4 次/h），货物、包装吸放潮把变化放慢。
import { createExhibit, modesOf, ease, clamp, THREE } from "./kit/exhibit-kit.js";
import { waves } from "./signals.js";
import { M as MAT, REFRIG, CABLE, DRAIN, outdoorUnit, duct, pipe, block, box, cyl, ball, mat, label } from "./kit/equipment.js";
import { w03Model, psuModel, W03_T, PSU_T } from "./w03.js";
import w03Thumb from "./w03.png";
import { weatherFx, mistFx } from "./weather.js";

// 方案名、卖给谁读 data/scenarios.json（矩阵）；产品在本场景把矩阵里的 B25LG 换成 W03（用户 2026-11-05 要求；矩阵本身没改，要改矩阵找主理人）：
//   方案 1 W03 + 4G温湿度；方案 2 W03 + FQ12 + 4G温湿度
const MODES = modesOf("直膨机控制").map((m) => ({ ...m, products: m.products.map((p) => (p === "B25LG" ? "W03" : p)) }));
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
  // 「看 W03 怎么装」：installing 演示中（时钟停、内机断电）；powered 内机上电后 W03 才亮（PWR 常亮、RUN 闪，屏幕先「启动中」再显示搜到的空调）；online W03 上线
  installing: false, powered: true, powerT: 9, online: true,
};
window.__dx = SIM;
// 事件：画面下方弹一行字幕（安装演示时不弹，字幕让给安装步骤）
const note = (text, bad = false) => {
  SIM.log.unshift({ at: hhmm(SIM.t), text, bad });
  SIM.log.length = Math.min(SIM.log.length, 4);
  if (!SIM.installing) cap(text, { bad });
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
      w03: lost ? `断网 · 停在「${cmdText(SIM.cmd)}」` : `${cmdText(SIM.cmd)} · ${st.mode === 2 ? "485 ← FQ12" : "网线"}`,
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
const NET_C = "#3d6fb0"; // 网线（蓝色）
const X = createExhibit({
  modes: MODES,
  state: { season: 0, play: true, door: false, cloud: true, pip: true, ids: true },
  view: VIEW0,
  // 讲师演示用：底部只留三样——换天气、模拟断网、看 W03 怎么装（时间一直走，库门按时间表自动开；「特写」「编号」在顶栏）
  inputs: [
    { type: "choice", key: "season", label: "天气", options: SEASONS.map((s) => s.name) },
    { type: "button", key: "cloud", label: "", on: "模拟断网", off: "恢复联网" },
    { type: "action", key: "install", text: "▶ 看 W03 怎么装", run: () => install.start() },
  ],
  legend: [["降温", "#2f7fe0"], ["加温", "#e8622c"], ["加湿", "#13a3b8"], ["除湿", "#8e6bd8"], "冷媒管", "冷凝水", ["加湿进水", "#6fb6e8"], ["电线（黑护套）", "#1e2124"], ["网线", "#3d6fb0"], ["4G 上云", "#3fb6ff"], ["本地数据", "#2fbf71"]],
  solve,
  // W03 还没进公共产品库：缩略图用用户给的产品图（exhibits/dx/w03.png），说明照手册 V1.4
  localProducts: { W03: { name: "中央空调智能控制器", role: "接空调通讯口（空调 X1 Y1），控制开关机、模式、制冷 / 制热目标温度，读回运行状态和报警；网线 WAN 上云，设备口可接 485 设备（手册 V1.4；接直膨机待核）", thumb: w03Thumb } },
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

// ---------- 电控盒 + 接线 + 墙上 W03 电箱：电控盒和盒里接线照 10 风管机控制（飞奕《B25LG 安装调试》视频 E08、用户 2026-11-04 定）；2026-11-05 产品换成 W03、W03 挪到墙上电箱 ----------
// 电控盒在内机东端板外侧的后半边（BZ：整盒往里挪，前半边空着——第五版挂 B25LG 的地方；W03 不装在这，装在墙上电箱里）。ER 是相对东端板外侧、机身底面高度的点；ERb 再往里挪 BZ（电控盒里的点）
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
// 内机主板（照用户给的电控盒照片：黑色主板，下排插座 WATER / PRG / WIRED / FRESH / DISP，右边 WIFI）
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
  conn(394, 104, "#e8892f", "FRESH");
  conn(532, 170, "#e8ebe8", "DISP");
  conn(760, 96, "#e8ebe8", "WIFI", 180);
});
// 端子排：从左到右 F1 F2（内外机通讯）| ⏚ 接地 | L N（内机电源）；线控通讯不在端子排上，在主板的线控通讯端子（WIRED）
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
// starts：起点那头的芯线（线一开始长就显示）；ends：终点那头的芯线（长完、并且 endOn 才显示，比如 W03 装上之后）
const CABLES = [];
function growable(mesh, color, { starts = [], ends = [] } = {}) {
  const p = mesh.geometry.parameters;
  const c = { mesh, segs: p.tubularSegments, idx: p.radialSegments * 6, f: 1, goal: 1, hot: 0, endOn: true, starts: starts.flat(), ends: ends.flat(), color: new THREE.Color(color), hotColor: new THREE.Color(color) };
  CABLES.push(c);
  return c;
}
function updateCables(dt) {
  for (const c of CABLES) {
    if (c.goal > c.f) (c.f = Math.min(c.goal, c.f + dt / 0.9)), (c.hot = 1), c.hotColor.copy(c.color);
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
// TERM：端子排螺丝那一排（相对电控盒，米）；WIRED：主板上的线控通讯端子（原线控器的线插在这里，接 W03 的 2 芯屏蔽双绞线也并到这里）
const TERM = { x: 0.026, y: 0.071 };
// W03 电箱（用户 2026-11-05 定：W03 装在墙上的电箱里）：后墙上、内机下方偏西（西边是 FQ12 本地控制箱，东边是 4G 温湿度和原线控器），门一直开着。
//   箱里一根 35 mm 导轨，左边卡 W03、右边卡导轨电源；W03、电源放大 1.8 倍（W03 实物 108 × 90 × 68 mm）。模型是毫米、背面贴导轨、正面朝库房（+z），不用转
const WBX = 1.45, WBY = 1.0, WBW = 0.42, WBH = 0.5, WBD = 0.18; // 电箱底边中点 x、离地高度、宽、高、深（背面贴后墙）
const IN0 = [WBX, WBY, Z0 + 0.1 - WBD / 2 + 0.03]; //              箱里安装板正面（cabinet 的 inside 原点）
const IN = (x, y, z) => [IN0[0] + x, IN0[1] + y, IN0[2] + z]; //   箱里的点 → 世界坐标
const WS = 1.8, WK = 0.001 * WS;
const W_AT = [-0.06, 0.17, 0.012], P_AT = [0.09, 0.17, 0.012]; //   W03、电源的底边背面中点（相对安装板）
const toIN = (at) => (lx, ly, lz) => IN(at[0] + lx * WK, at[1] + ly * WK, at[2] + lz * WK);
const wAt = toIN(W_AT), pAt = toIN(P_AT);
// 端子（世界坐标）：W03 上排电源 + −、WAN 网口在顶面，下排 X1 Y1、A2 B2 在底面（芯线从开孔插进去）；导轨电源 L N、V+ V− 都在顶面
const W_P = wAt(W03_T.top["+"], 90, W03_T.holeZ), W_N = wAt(W03_T.top["−"], 90, W03_T.holeZ);
const W_X1 = wAt(W03_T.bottom.X1, 0, W03_T.holeZ), W_Y1 = wAt(W03_T.bottom.Y1, 0, W03_T.holeZ);
const W_A2 = wAt(W03_T.bottom.A2, 0, W03_T.holeZ), W_B2 = wAt(W03_T.bottom.B2, 0, W03_T.holeZ);
const W_WAN = wAt(W03_T.rj45.WAN, 90, W03_T.rjZ);
const P_L = pAt(PSU_T.L, 90, PSU_T.holeZ), P_N = pAt(PSU_T.N, 90, PSU_T.holeZ), P_VP = pAt(PSU_T["V+"], 90, PSU_T.holeZ), P_VN = pAt(PSU_T["V−"], 90, PSU_T.holeZ);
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
  // 过线孔上的黑色橡胶护线圈：前侧板一个走 W03 的通讯线，顶板一个走内外机线，后侧板一个走原线控器的线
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
// 盒里的接点：盖板装回后藏起来（W03 不从内机取电，只标线控通讯端子）
const inTags = [tag(bg, "主板线控通讯端子", [0.03, 0.1, 0.2], "tag tag-dim")];

// 墙上 W03 电箱：照本地控制箱（FQ12）的画法（cabinet），门一直开着；两个方案都有
const WBOX = cabinet({ at: [WBX, WBY, Z0 + 0.1], w: WBW, h: WBH, d: WBD, plate: ["空调控制", "电箱"], name: "W03 电箱", rails: [W_AT[1] + 45 * WK - 0.015] });
X.toggle(WBOX, true);
WBOX.tag.userData.hidden = WBOX.tag.userData.noId = true;
// W03：装好之前不显示（安装演示）；点产品卡片飞到它、只让它闪
const w03 = piece("W03", WBOX.inside);
w03.position.set(...W_AT);
w03.userData.lift = 0.12;
const W = w03Model();
W.g.scale.setScalar(WK);
w03.add(W.g);
const w03Tag = tag(w03, `W03 · 墙上电箱 <b data-screen="w03"></b>`, [0.06, WBH - W_AT[1] + 0.1, 0.17], "tag tag-hl"); // 放在电箱上方：电箱下方的高度上是 4G 温湿度的标签
focusable(w03, { dir: [0.35, 0.12, 1], dist: 0.9, tag: w03Tag });
const PS = psuModel();
PS.g.position.set(...P_AT);
PS.g.scale.setScalar(WK);
WBOX.inside.add(PS.g);
// 电源出 DC12V 接 W03 电源 + −：两根短跳线（红 +、黑 −），跟着 W03 一起出现；V+ 走外圈、高一点，两根不交叉
const dcG = new THREE.Group();
world.add(dcG);
{
  const top = P_VP[1], VY = top + 0.045, VY2 = top + 0.03;
  core(dcG, [[P_VP[0], top - 0.004, P_VP[2]], [P_VP[0], VY, P_VP[2]], [W_P[0], VY, P_VP[2]], [W_P[0], VY, W_P[2]], W_P], CORE_R);
  core(dcG, [[P_VN[0], top - 0.004, P_VN[2]], [P_VN[0], VY2, P_VN[2]], [W_N[0], VY2, P_VN[2]], [W_N[0], VY2, W_N[2]], W_N], CORE_N);
  // 电箱就近取 220V：护套线从墙里出来、穿箱顶，芯线插导轨电源 L N（墙里那段不画）
  const xs = (P_L[0] + P_N[0]) / 2, zs = P_L[2], acy = top + 0.07, sc2 = 0.0022;
  cable(world, [[xs, acy, zs], [xs, BOX_TOP, zs], [xs, BOX_TOP, Z0 - 0.05]], { r: 0.0034, bend: 0.02 });
  core(world, [[xs + sc2, acy + 0.003, zs], [xs + sc2, acy - 0.012, zs], [P_L[0], acy - 0.012, zs], P_L], "#2f6fd6");
  core(world, [[xs - sc2, acy + 0.003, zs], [xs - sc2, acy - 0.012, zs], [P_N[0], acy - 0.012, zs], P_N], "#2b2d30");
  tag(world, "220V 就近取电", [xs + 0.05, BOX_TOP + 0.06, zs], "tag tag-dim tag-close");
}

// 接线：内机这头照安装视频（第五版不变）——主板线控通讯端子 → 黑、蓝芯往前 → 护套线从电控盒前侧板下孔出盒；
//   出盒后：往外让开电控盒 → 往下到机身底下 → 在吊顶里往后走到后墙（避开原线控器的线）→ 沿后墙往西 → 顺墙往下到电箱顶 → 穿进电箱、沿左边往下 →
//   在 W03 底下剥开 → 芯线插进空调口 X1 Y1。这是 W03 和内机之间唯一的一根线（用户 2026-11-05 定）
//   原线控器的线也插在线控通讯端子上，从后侧板出去，沿吊顶里走到后墙，在墙里暗敷到面板；F1 F2 内外机线从顶板出去 → 外机（见冷媒管那段）
const sc = 0.0022; // 一对芯线的间距（半个）
const zF1 = 0.2418, zF2 = 0.1953, zWa = 0.186, zWb = 0.178; // 端子排、主板插座上各个接点（对着贴图）
const busIn = [core(world, [ERb(WB, 0.13 + sc, 0.268), ERb(WB, 0.13 + sc, zWa), ERb(0.008, 0.13 + sc, zWa)], CORE_A), core(world, [ERb(WB, 0.13 - sc, 0.268), ERb(WB, 0.13 - sc, zWb), ERb(0.008, 0.13 - sc, zWb)], CORE_B), foil(world, ERb(WB, 0.13, 0.265), [0, 0, -1])];
const SE = IN(-0.15, 0.12, 0.01); // 通讯线在电箱里剥开的位置（W03 左下方）
const busSheath = [ERb(WB, 0.13, 0.265), ER(WB, 0.13, 0.1), ER(0.076, 0.13, 0.1), ER(0.076, -0.035, 0.1), ER(0.076, -0.035, Z0 + 0.015 - UZ), [WBX - 0.175, UY - 0.035, Z0 + 0.015], [WBX - 0.175, BOX_TOP - 0.01, Z0 + 0.015], [WBX - 0.175, BOX_TOP - 0.01, SE[2]], IN(-0.175, 0.12, 0.01), SE];
const busOut = [core(world, [[SE[0] - 0.003, SE[1] - sc, SE[2]], [W_X1[0], SE[1] - sc, SE[2]], [W_X1[0], SE[1] - sc, W_X1[2]], W_X1], CORE_A), core(world, [[SE[0] - 0.003, SE[1] + sc, SE[2]], [W_Y1[0], SE[1] + sc, SE[2]], [W_Y1[0], SE[1] + sc, W_Y1[2]], W_Y1], CORE_B), foil(world, SE, [1, 0, 0])];
const bus = growable(cable(world, busSheath, { own: true, r: 0.003, bend: 0.03 }), G_BUS, { starts: busIn, ends: busOut });
const XY = [(W_X1[0] + W_Y1[0]) / 2, SE[1], SE[2]];
const busRoute = [ERb(0.008, 0.13, zWa), ERb(WB, 0.13, zWa), ...busSheath, XY, [XY[0], XY[1], W_X1[2]], [XY[0], W_X1[1], W_X1[2]]]; // 指令光点走的路
tag(world, "通讯线（2 芯屏蔽双绞线）→ 内机电控盒", [WBX - 0.175, 2.25, Z0 + 0.06], "tag tag-dim");
// 网线（方案 1）：W03 WAN 口 → 穿电箱顶 → 进墙（库房网络，墙里那段不画）。蓝色网线，安装演示时「长出来」
const NET_PATH = [[W_WAN[0], W_WAN[1] + 0.02, W_WAN[2]], [W_WAN[0], BOX_TOP, W_WAN[2]], [W_WAN[0], BOX_TOP, Z0 + 0.02], [W_WAN[0], BOX_TOP, Z0 - 0.06]];
const NETP = [W_WAN[0], BOX_TOP, Z0 + 0.01]; // 上云弧线的起点：网线进墙的地方
const netG = new THREE.Group();
world.add(netG);
const plug = [
  block(netG, [W_WAN[0] - 0.011, W_WAN[1] - 0.002, W_WAN[2] - 0.009], [W_WAN[0] + 0.011, W_WAN[1] + 0.012, W_WAN[2] + 0.009], new THREE.MeshStandardMaterial({ color: "#dfe6ea", roughness: 0.2, transparent: true, opacity: 0.85 })), // 水晶头
  block(netG, [W_WAN[0] - 0.007, W_WAN[1] + 0.012, W_WAN[2] - 0.007], [W_WAN[0] + 0.007, W_WAN[1] + 0.024, W_WAN[2] + 0.007], mat(NET_C, { rough: 0.5 })), //                                                          护套
];
const netC = growable(wireTube(netG, NET_PATH, 0.0028, new THREE.MeshStandardMaterial({ color: NET_C, roughness: 0.45, emissive: "#000000", emissiveIntensity: 0 }), 0.02), "#7cc6ff", { starts: plug });
tag(netG, "网线 → 库房网络（WAN）", [W_WAN[0] - 0.16, BOX_TOP + 0.32, Z0 + 0.06], "tag tag-dim");
// F1 F2：芯线从端子往外、往上一点，沿端子排上方往里走，顺着盒子里头往上（护套线在冷媒管那段画）
core(world, [ERb(0.026, TERM.y, zF1), ERb(0.075, TERM.y, zF1), ERb(0.075, 0.089, zF1), ERb(0.075, 0.089, -0.058), ERb(0.075, 0.205, -0.058)], "#3b6fc9");
core(world, [ERb(0.026, TERM.y, zF2), ERb(0.075, TERM.y, zF2), ERb(0.075, 0.085, zF2), ERb(0.075, 0.085, -0.062), ERb(0.075, 0.205, -0.062)], "#e0b33a");
// 原线控器（原厂线，红、白芯）也并在线控通讯端子上，护套线从后侧板出去，在吊顶里往东绕开 485 线，走到后墙、钻进墙里（墙里暗敷到面板，那段画虚线）
const WCX = 2.75, WCY = 1.4;
core(world, [ERb(0.008, 0.1257, zWa), ERb(0.045, 0.1257, zWa), ERb(0.045, 0.1257, -0.05)], CORE_R);
core(world, [ERb(0.008, 0.1213, zWb), ERb(0.045, 0.1213, zWb), ERb(0.045, 0.1213, -0.05)], CORE_W);
cable(world, [ERb(0.045, 0.1235, -0.047), ERb(0.045, 0.1235, -0.11), ERb(0.045, -0.06, -0.11), ERb(0.2, -0.06, -0.11), [EX + 0.2, UY - 0.06, Z0 + 0.03], [WCX, UY - 0.06, Z0 + 0.03], [WCX, UY - 0.06, Z0 - 0.06]], { bend: 0.03 });

// 原线控器：空调原厂配的墙上面板（86 盒大小，方形白壳、蓝色背光液晶、下排触摸键），库管员在房间里手动开关、调温用；
//   线在墙里暗敷，接到内机主板的线控通讯端子，W03 的通讯线也并在这里（W03 和原线控器能否共存待核）。屏幕跟着内机：开机亮背光，显示设定温度和正在做的动作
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
for (const [x, k] of [[-3.75, 1], [-1.95, 2]]) {
  const g = new THREE.Group();
  g.position.set(x, 1.55, Z0 + 0.003);
  world.add(g);
  box(g, [0.07, 0.1, 0.025], [0, 0.05, 0.0125], mat("#f2f2ef", { rough: 0.6 }));
  box(g, [0.05, 0.03, 0.002], [0, 0.065, 0.026], mat("#24302a", { rough: 0.3 }));
  ball(g, 0.004, [0.022, 0.02, 0.026], mat("#2fbf71", { emissive: "#2fbf71", emissiveIntensity: 1.5 }));
  const t = tag(g, `GSP 监测测点 ${k}（客户原有 · 不接空调）`, [0, 0.2, 0.03], "tag tag-dim");
  focusable(g, { dir: [0.2, 0.1, 1], dist: 0.8, tag: t });
}
const LCD = (() => {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 104;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  // 盖在产品造型自带的示意屏（固定写着 26.3℃）上面，离开 1 mm，免得两层打架露出底下那张
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.052 * SK, 0.034 * SK), new THREE.MeshBasicMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  m.position.set(0, 0.056 * SK, 0.0271 * SK);
  sens.add(m);
  let last = "";
  return (T, rh, lost) => {
    const key = `${fmt(T)}|${Math.round(rh)}|${lost}`;
    if (key === last) return;
    last = key;
    const g = c.getContext("2d");
    g.fillStyle = "#cfe0d6";
    g.fillRect(0, 0, 160, 104);
    g.fillStyle = "#14201a";
    g.textAlign = "center";
    g.font = "bold 40px ui-monospace,Menlo,monospace";
    g.fillText(`${fmt(T)}℃`, 80, 50);
    g.font = "bold 30px ui-monospace,Menlo,monospace";
    g.fillText(`${Math.round(rh)}%RH`, 80, 90);
    g.font = "bold 14px sans-serif";
    g.textAlign = "right";
    g.fillStyle = lost ? "#c62f22" : "#14201a";
    g.fillText(lost ? "4G ×" : "4G ▮▮▮", 154, 16);
    t.needsUpdate = true;
  };
})();
const sensTag = tag(sens, `4G 温湿度 <b data-screen="sens"></b>`, [0, -0.32, 0.05], "tag tag-hl");
focusable(sens, { dir: [0.25, 0.15, 1], dist: 0.9, tag: sensTag });

// ---------- 方案 2：本地控制箱（FQ12），装在后墙，485 线沿墙接到 W03 电箱 ----------
const FQX = 0.25; // 往西挪开一点：东边后墙上是 4G 温湿度和原线控器
const CAB = cabinet({ at: [FQX, 1.0, Z0 + 0.11], w: 0.5, h: 0.6, d: 0.2, plate: ["本地闭环", "控制箱"], name: "本地控制箱" });
const FQ = din(CAB, "FQ12", [0, 0.17], { scale: 2.4, text: "FQ12", labelAt: [0, 0.4, 0.2] });
FQ.userData.label.userData.hidden = FQ.userData.label.userData.noId = true; // 柜外有常显标签，柜里这个不重复
X.toggle(CAB, true); // 门一直开着，FQ12 露出来
CAB.tag.userData.hidden = CAB.tag.userData.noId = true;
const fqTag = tag(CAB.g, `FQ12 本地闭环 <b data-screen="fq"></b>`, [0, 0.75, 0.12], "tag tag-hl"); // 放在箱子上方：箱子下方的高度上是 4G 温湿度的标签
// FQ12 → W03 设备 2 口 A2 B2（接法待核；手册：设备口是预留的 485 口）：护套线从 FQ12 箱底出来，沿后墙往东走到 W03 电箱底下，从箱底穿进去，剥开、芯线插进 A2 B2
const BUS = new THREE.Group();
world.add(BUS);
const A485 = [(W_A2[0] + W_B2[0]) / 2, WBY + 0.05, IN0[2] + 0.03];
const FQ_PATH = [[FQX + 0.12, 1.0, Z0 + 0.06], [FQX + 0.12, 0.93, Z0 + 0.06], [FQX + 0.12, 0.93, Z0 + 0.015], [A485[0], 0.93, Z0 + 0.015], [A485[0], 0.93, A485[2]], A485];
const fqEnds = [W_A2, W_B2].map((T, j) => core(BUS, [[A485[0] + (j ? 0.0015 : -0.0015), A485[1] - 0.003, A485[2]], [A485[0] + (j ? 0.0015 : -0.0015), A485[1] + 0.02, A485[2]], [T[0], A485[1] + 0.02, A485[2]], [T[0], A485[1] + 0.02, T[2]], T], j ? CORE_B : CORE_A));
const fqC = growable(cable(BUS, FQ_PATH, { own: true, bend: 0.03 }), G_BUS, { ends: fqEnds });
const rsTag = tag(BUS, "485 通讯线 FQ12 → W03", [(FQX + WBX) / 2, 0.85, Z0 + 0.06], "tag tag-dim");

// ---------- 数据流（和 10 一样）：4G 链路画成会流动的光带；电线上不另画线，指令光点沿真实电线走，走过的那根线亮一下。云端蓝、本地绿，断网变灰 ----------
// 方案 1：4G 温湿度 →（4G）→ 云平台；云平台 ⇄（库房网络 + 网线 WAN）⇄ W03 →（通讯线 X1 Y1）→ 内机
// 方案 2：4G 温湿度 → FQ12（本地，接法待核）；FQ12 →（485 线）→ W03 →（通讯线）→ 内机；FQ12 →（4G）→ 云平台（同步、补传）
const CLOUD = [0.9, 4.8, -2.4], CLOUD_AT = [CLOUD[0], CLOUD[1] - 0.1, CLOUD[2]];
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
// 发射点：4G 温湿度天线顶上、FQ12 控制箱顶上；W03 不发 4G：网线在电箱顶上进墙的地方（库房网络）当上云的起点（NETP），这条弧线不画电波
const SENP = [SNX + 0.04, SNY + 0.172, SNZ + 0.012], FQP = [FQX, 1.32, Z0 + 0.12];
const L_S2C = link([SENP, CLOUD_AT], { kind: "cloud", wireless: true, wave: true, show: (m) => m === 1 });
const L_W2C = link([NETP, CLOUD_AT], { kind: "cloud", wireless: true, lift: 0.5, show: (m) => m === 1 && SIM.online });
const L_NET = link(NET_PATH, { kind: "cloud", cable: netC, show: () => false }); // W03 WAN →（网线）→ 后墙网络口，只跑光点
const L_S2F = link([SENP, FQP], { kind: "local", wireless: true, lift: 0.25, show: (m) => m === 2 });
const L_F2B = link([...FQ_PATH, A485], { kind: "local", cable: fqC, show: (m) => m === 2 && SIM.online, beat: -1, period: 2.4 });
const L_F2C = link([FQP, CLOUD_AT], { kind: "cloud", wireless: true, wave: true, show: (m) => m === 2 });
const L_BUS = link(busRoute.slice().reverse(), { kind: "local", cable: bus, show: () => false }); // W03 →（通讯线）→ 内机主板，只跑指令光点
// 弧线上的小标签（4G 无线 / 有线网络）：链路亮着才显示
const CHIPS = [[L_S2C, 0.5, "4G 无线"], [L_W2C, 0.55, "网线 · 有线网络"], [L_F2C, 0.3, "4G 无线"]].map(([Lk, u, text]) => {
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
  const bus = () => pulse(L_BUS, { color: C_LOCAL, dur: 0.45, hold: true, onArrive: apply });
  if (who === "cloud") pulse(L_W2C, { reverse: true, color: C_CLOUD, hold: true, onArrive: () => pulse(L_NET, { reverse: true, color: C_CLOUD, dur: 0.5, hold: true, onArrive: bus }) });
  else pulse(L_F2B, { color: C_LOCAL, dur: 0.7, hold: true, onArrive: bus });
}
function report(st) {
  const rd = reading();
  if (st.mode === 2) return control(st, rd, "fq");
  if (!SIM.cloud) return; // 断网：读数传不上去，云端策略停着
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
}
function step(dt, st) {
  if (st.mode !== SIM.mode) install.skip(), (SIM.mode = st.mode), enterSeason(st, SIM.season < 0 ? "进场 · " : "换方案 · ");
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
  if (!st.play || SIM.installing || PULSES.some((e) => e.hold)) return;
  let dm = SPEED * Math.max(0, dt);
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
let refs = {}, boardMode = 0, chartKey = "", actKey = "", netKey = "";
function skeleton() {
  board.innerHTML = `
    <div class="db-h"><span data-b="title"></span><b class="db-clock" data-b="clock"></b></div>
    <div class="db-sub" data-b="sub"></div>
    <div class="db-tiles">
      <div class="db-tile" data-b="tT"><span>温度</span><b data-b="T"></b><em>目标 ${TGT_T} ℃</em></div>
      <div class="db-tile" data-b="tH"><span>湿度</span><b data-b="H"></b><em>目标 ${TGT_RH}%</em></div>
    </div>
    <div class="db-acts" data-b="acts">${ACTS.map(([k, n]) => `<i data-a="${k}">${n}</i>`).join("")}</div>
    <div class="db-chart" data-b="cT"></div>
    <div class="db-chart" data-b="cH"></div>
    <div class="db-key"><span><i class="band"></i>允许范围</span><span><i class="law"></i>GSP / 药典限值</span></div>
    <div class="db-net" data-b="net"></div>`;
  refs = Object.fromEntries([...board.querySelectorAll("[data-b]")].map((e) => [e.dataset.b, e]));
  chartKey = actKey = netKey = "";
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
  const net = st.mode === 1
    ? SIM.cloud ? ["ok", "云平台控制 · 在线", ""] : ["bad", `断网 · 机组停在「${cmdText(SIM.cmd)}」`, SIM.alarmed ? "已超出范围，告警发不出去" : fcText()]
    : SIM.cloud ? ["loc", "FQ12 现场控制 · 在线", ""] : ["loc", "断网 · FQ12 照常控制", `${SIM.pending} 条记录等联网补传`];
  const nk = net.join("|");
  if (nk !== netKey) (netKey = nk), (refs.net.className = `db-net ${net[0]}`), (refs.net.innerHTML = `<b>${net[1]}</b>${net[2] ? `<span>${net[2]}</span>` : ""}`);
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
  const c = { text, n: 0, sw: null, hold: 3.2, bad: false, ...opts };
  if (opts.now) return (capQ.length = 0), showCap(c);
  capQ.push(c);
  if (capQ.length > 3) capQ.shift();
}
function updateCap(dt) {
  capAge += dt;
  if (capQ.length && (capT <= 0 || capAge > 2.2)) showCap(capQ.shift());
  if (capT > 0 && (capT -= dt) <= 0) capEl.classList.remove("on");
  // 放在左边特写框和右边看板之间、底部面板上方
  const panel = document.querySelector("[data-panel]");
  const top = panel ? panel.getBoundingClientRect().top : innerHeight;
  const pr = pipEl.getBoundingClientRect(), br = board.getBoundingClientRect();
  const left = innerWidth > 760 && pr.width && !pipEl.hidden ? pr.right : 0, right = innerWidth > 760 && br.width ? br.left : innerWidth;
  capEl.style.left = `${(left + right) / 2}px`;
  capEl.style.maxWidth = `${Math.max(240, right - left - 32)}px`;
  capEl.style.top = `${top - 14}px`;
}
// 事件发生时，对应的标签闪一下
function flash(el) {
  el.classList.remove("flash");
  void el.offsetWidth;
  el.classList.add("flash");
}

// ---------- 左侧画中画：两个页签——「机组怎么调」从正面看剖开的内机四段；「W03 怎么装」正对墙上电箱，看 W03、电源和进出电箱的几根线 ----------
// 主画布按框的位置再画一遍，框里的小标签跟着三维位置走
// CLOSE：电控盒（开盖后能看到盒里）近景，镜头在吊顶里、楼板下面（安装演示开盖、接线控端子时用）
const closeView = (dist) => {
  const tgt = new THREE.Vector3(EX + 0.03, UY + 0.12, UZ - 0.08);
  return { pos: tgt.clone().add(new THREE.Vector3(0.85, 0.12, 0.5).normalize().multiplyScalar(dist)).toArray(), target: tgt.toArray() };
};
const CLOSE = closeView(1.35);
const PIP_VIEWS = {
  unit: { pos: U(-0.1, 0.22, 1.55), target: U(-0.1, 0.13, 0.1), fov: 36, title: "剖开的内机 · 哪段在工作" },
  w03: { ...BOXV, fov: 36, title: "W03 在墙上电箱里 · 一根通讯线接电控盒" },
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
pipEl.innerHTML = `<header><span>${Object.entries({ unit: "机组怎么调", w03: "W03 怎么装" }).map(([k, t]) => `<button type="button" data-tab="${k}" class="${k === pipTab ? "on" : ""}">${t}</button>`).join("")}</span><span>点击放大</span></header>`;
document.body.appendChild(pipEl);
pipEl.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", (e) => {
  e.stopPropagation();
  pipTab = b.dataset.tab;
  pipEl.querySelectorAll("[data-tab]").forEach((x) => x.classList.toggle("on", x === b));
  aimPip();
}));
// 点框：镜头飞过去（「W03 怎么装」这页飞到墙上电箱正面）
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
  { tab: "w03", at: IN(-0.175, 0.56, 0.0), text: "通讯线 → 内机电控盒", cls: "up" },
  { tab: "w03", at: IN(-0.073, 0.46, 0.05), text: "网线 → WAN", cls: "up", only: 1 },
  { tab: "w03", at: IN(0.09, 0.38, 0.1), text: "12V 电源", cls: "up" },
  { tab: "w03", at: IN(-0.06, 0.15, 0.13), text: "W03 · X1 Y1 接通讯线", cls: "hl lo", only: 1 },
  { tab: "w03", at: IN(-0.06, 0.15, 0.13), text: "W03 · A2 B2 ← FQ12", cls: "hl lo", only: 2 },
].map((d) => {
  const el = document.createElement("i");
  el.className = `pl ${d.cls ?? ""}`;
  pipEl.appendChild(el);
  return { ...d, el, v: new THREE.Vector3(...d.at), shown: "" };
});
let pipOn = !THUMB;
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
// 主画面的标签落在画中画框里就先藏起来，免得压在特写上
let frameNo = 0;
function hideUnderPip() {
  if (!pipOn) return;
  const r = pipEl.getBoundingClientRect();
  if (r.width < 10) return;
  const refresh = frameNo++ % 30 === 0;
  world.traverse((o) => {
    if (!o.isCSS2DObject || !o.visible) return;
    if (refresh || !o.userData.w) o.userData.w = o.element.offsetWidth || 120;
    o.getWorldPosition(tmpV).project(camera);
    const sx = ((tmpV.x + 1) / 2) * innerWidth, sy = ((1 - tmpV.y) / 2) * innerHeight;
    const half = o.userData.w / 2;
    if (tmpV.z < 1 && sx + half > r.left && sx - half < r.right && sy + 12 > r.top && sy - 12 < r.bottom) {
      o.visible = false;
      o.element.style.opacity = 0;
    }
  });
}

// ---------- 「看 W03 怎么装」：一步一句字幕，到时间自动走下一步（步骤照 W03 产品手册 V1.4 第三、四章，拆装电控盒照第五版）；拖动画面随时跳过 ----------
function seq(steps, finish) {
  return {
    running: false,
    k: -1,
    t: 0,
    start() {
      this.running = true;
      this.k = -1;
      this.t = 0;
    },
    stop(done = true) {
      if (!this.running) return;
      this.running = false;
      if (done) finish?.();
    },
    tick(dt) {
      if (!this.running) return;
      this.t += dt;
      if (this.k >= 0 && this.t < steps[this.k].d) return;
      this.k++;
      this.t = 0;
      if (this.k >= steps.length) return this.stop();
      const s = steps[this.k];
      s.go?.();
      const text = typeof s.text === "function" ? s.text() : s.text;
      if (text) cap(text, { n: s.n, sw: s.sw, hold: s.d + 0.4, now: true });
    },
  };
}
// W03 装上去之前不显示；装上了，通讯线（和方案 2 的 485 线）的芯线才插进端子
const showW03 = (on) => {
  on ? delete w03.userData.only : (w03.userData.only = []);
  bus.endOn = fqC.endOn = on;
};
const m1 = () => X.state.mode === 1;
// 上线：镜头拉回全景，方案 1 光点从 W03 沿网线进库房网络、再上云平台；方案 2 FQ12 经 485 线连上 W03
function goOnline() {
  X.flyTo(VIEW0.pos, VIEW0.target, () => {
    SIM.online = true;
    if (m1()) pulse(L_NET, { dur: 0.6, onArrive: () => pulse(L_W2C, { dur: 1.2, onArrive: () => flash(cloudTag.element) }) });
    else pulse(L_F2B, { color: C_LOCAL, dur: 1.1, onArrive: () => flash(w03Tag.element) });
  });
}
const STEPS = [
  { d: 1.6, text: "W03 怎么装（照飞奕 W03 产品手册 V1.4）", go: () => X.flyTo(BOXV.pos, BOXV.target) },
  { d: 2.6, n: 1, text: "装前确认机组已调试好、没有报警；记下两周开关机、运行参数和历史故障" },
  { d: 2.4, n: 2, text: "墙上电箱里导轨卡好 12V 电源和 W03（手册：W03 装在配电箱内），电源就近取 220V", go: () => showW03(true) },
  { d: 1.8, n: 3, text: "断开内机电源，电笔确认断电，打开检修口", go: () => (X.flyTo(CLOSE.pos, CLOSE.target), (COVER.hatchGoal = 1)) },
  { d: 2.0, n: 4, text: "拧下四颗螺丝，取下内机接线处外壳", go: () => (COVER.goal = 1) },
  { d: 3.0, n: 5, text: "2 芯屏蔽双绞线（≥ 0.75 mm²）一头并到主板线控通讯端子，沿吊顶、墙面走到电箱，接 W03 空调口 X1 Y1（无极性）", sw: SHEATH, go: () => (X.flyTo(MIDV.pos, MIDV.target), (bus.goal = 1)) },
  { d: 2.2, n: 6, text: () => (m1() ? "网线插 W03 的 WAN 口，接库房网络" : "方案 2 不接网线：W03 听 FQ12 的（485）"), sw: NET_C, go: () => (X.flyTo(BOXV.pos, BOXV.target), (netC.goal = 1)) },
  { d: 1.8, n: 7, text: "检查接线牢固、没有短接；通讯线不和电源线并排走" },
  { d: 2.2, n: 8, text: "内机、电箱上电：W03 的 PWR 常亮、RUN 闪，屏幕显示搜到 1 台空调", go: () => ((SIM.powered = true), (SIM.powerT = 0)) },
  { d: 2.6, n: 9, text: "微信小程序「网关蓝牙配置」蓝牙连 W03：设空调通道和服务器，试开关机、设温度" },
  { d: 2.0, n: 10, text: "都没问题了，装回内机外壳，盖上检修口", go: () => (X.flyTo(CLOSE.pos, CLOSE.target), (COVER.goal = COVER.hatchGoal = 0)) },
  { d: 3.2, n: 11, text: () => (m1() ? "W03 经网线（WAN）连上云平台，NET 灯闪：云端按 4G 温湿度下指令" : "FQ12 的 485 线接 W03 设备 2 口 A2 B2（接法待核）：在现场下指令"), sw: "#3fb6ff", go: goOnline },
  { d: 3.0, text: () => (m1() ? "装好了：云平台按 4G 温湿度，经 W03 自动调四个动作" : "装好了：FQ12 在现场按 4G 温湿度，经 W03 自动调，断网也照常") },
];
const installSeq = seq(STEPS, () => {
  SIM.installing = false;
  SIM.online = SIM.powered = true;
  COVER.goal = COVER.hatchGoal = 0;
  bus.goal = netC.goal = 1;
  showW03(true);
});
const install = {
  get running() {
    return installSeq.running;
  },
  start() {
    PULSES.splice(0).forEach(killPulse);
    SIM.installing = true;
    SIM.online = SIM.powered = false;
    COVER.goal = COVER.hatchGoal = COVER.t = COVER.hatchT = 0;
    bus.goal = bus.f = netC.goal = netC.f = 0;
    showW03(false);
    installSeq.start();
  },
  skip() {
    if (!installSeq.running) return;
    installSeq.stop();
    COVER.t = COVER.hatchT = 0;
    bus.f = netC.f = 1;
    SIM.powerT = 2;
    capQ.length = 0;
    capEl.classList.remove("on");
    capT = 0;
  },
  tick: (dt) => installSeq.tick(dt),
};
X.controls.addEventListener("start", () => install.skip()); // 一拖动画面就跳过安装演示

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
let doorOpen = 0, airPhase = 0, fanLevel = 1, fxKey = "", T_ = 0, LIVE = true;
const setLed = ({ material: m }, color, lit) => (m.color.set(lit ? color : "#4a5055"), m.emissive.set(color), (m.emissiveIntensity = lit ? 2.2 : 0)); // 灭的时候是暗灰色
const glowTo = { coil: 0, heat: 0, hum: 0, steam: 0, drops: 0 };
onFrame((dt, r, st) => {
  T_ += dt;
  step(dt, st);
  updatePulses(dt);
  updateLinks(dt, st);
  CAB.g.visible = BUS.visible = st.mode === 2;
  install.tick(dt);
  if (SIM.powered) SIM.powerT += dt;
  updateCables(dt);
  // 安装演示里内机断电（第 7 步上电之前）：四段都不工作、风机停
  LIVE = !SIM.installing || SIM.powered;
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
  w03Tag.element.classList.toggle("tag-alarm", lost);
  // W03 指示灯（手册 2.2）：PWR 绿常亮 = 供电正常；RUN 绿闪 = 系统正常；NET 绿闪 = 网络连接正常、灭 = 没连网（方案 2 不接网线，也灭）
  const up = SIM.powered, netOn = up && st.mode === 1 && SIM.online && SIM.cloud;
  setLed(W.leds.pwr, "#2fbf71", up);
  setLed(W.leds.run, "#2fbf71", up && T_ % 1 < 0.5);
  setLed(W.leds.net, "#2fbf71", netOn && T_ % 0.6 < 0.3);
  setLed(PS.led, "#2fbf71", up);
  // W03 屏幕（手册 2.3）：上电先显示本机，再显示通讯状态、搜到几台空调；方案 1 加一行网络状态
  W.lcd(SIM.powerT < 1.5 ? ["飞奕 W03", "启动中…"] : ["空调通道 · 1 台", "通讯正常", st.mode === 2 ? "485 ← FQ12" : netOn ? "网络 已连接" : "网络 未连接"], up);
  netG.visible = st.mode === 1 && w03.visible;
  dcG.visible = w03.visible;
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
  doorTag.element.className = SIM.door ? "tag tag-alarm" : "tag tag-product"; // 开着时远看也显示
  if (pipOn !== (st.pip && !THUMB)) (pipOn = st.pip && !THUMB), (pipEl.hidden = !pipOn);
  hideUnderPip();
  updateBoard(st);
  updateCap(dt);
  document.body.classList.toggle("show-ids", st.ids && numbered);
});
X.flowing("dx", () => LIVE && (SIM.R.cool || SIM.R.dry));
X.flowing("drain", () => LIVE && (SIM.R.cool || SIM.R.dry));
X.flowing("hum", () => LIVE && SIM.R.hum);
X.running(odu.g, () => LIVE && (SIM.R.cool || SIM.R.dry));
X.start();
