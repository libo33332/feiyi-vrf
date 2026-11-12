// 方案库 · 风冷热泵 · 小投资 · 第 4 条「单控水泵已有变频器」（原文第 102 行，10%*30%：FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套）。网址 ?lib=4，方案号 10。
// 照 01 的 plans/a3.js 写（画面为主 v2，两种装法）。原文只列 FQ24 和进回水温度（没有 FQ31、没有 4G 产品）：画成 FQ24 在现场按供回水温差自己调变频器（本地闭环，不上云）。
// 现场：屋面两台冷冻水泵（1# 用、2# 备），都接客户原有水泵柜里的变频器；变频器一直 50 Hz 满转，温差只有约 2.5 ℃。
// 两种装法（lib-ac.js 的共用件）：
//   方式一 old「原有柜子里加装」：FQ24 + 开关电源卡在原有水泵柜下排导轨的空位上（柜门不贴飞奕标），485 短线在柜里手拉手接两台变频器，220V 取自柜里 X1；
//     两支温度传感器的线沿屋面拉到水泵柜，从柜底进线接 FQ24。步骤键 oSpot / o24 / o485 / opw / otw / oRule。
//   方式二 new「新加飞奕箱」：原有水泵柜东边挨着放一台飞奕水泵控制箱（支架立在屋面，门上贴飞奕标，和水泵柜排成一排），箱里 FQ24 + 开关电源；
//     FQ24 的 485 线拉到水泵柜接两台变频器，220V 从水泵柜引来，温度传感器的线拉到箱里。步骤键 nSpot / nBox / n24 / n485 / npw / ntw / nRule。
//   两种都有：tS / tR 两支温度传感器（供水、回水总管各 1 支 = 一套）、slots ② 安装位、tRule 配套牌、run 通电接管。
// 温度传感器怎么接进 FQ24（485 / 模拟量插板）、FQ24 接管变频器的做法照 FQ24 PRD（产品知识库 15，待核），画面只在说明里写一句。
// 数字（50 → 40 Hz、温差 2.5 → 4.5 ℃、水泵 11 → 9.9 kW）都是教学示意；9.9 kW 按原文「水泵自己省 10%」算，不是按相似定律算。
import { mountPumpRow } from "../lib-rows.js";

export const META = { mode: 10, name: "风冷热泵 · 单控水泵已有变频器", products: ["FQ24", "温度传感器"] };

export default function planC4(ctx) {
  const { X, LIB, item, world, ROOF, PXS, PZ, LPC, NB, VFD_Z, vfdTag, pumpTag, dtTag, S_AT, R_AT, VIEW, ptBox, union, box3, cabBox, V, TG, has, o485Dot, n485Dot, otwDots, ntwDots } = ctx;
  const M = META.mode;
  const OLD = () => LIB.way !== "new";
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const html = (t, h, cls) => {
    if (t.element.innerHTML !== h) t.element.innerHTML = h;
    if (cls) for (const [c, v] of Object.entries(cls)) t.element.classList.toggle(c, v);
  };
  // ③ 时间线（秒）：0～2.6 总管：0.3～2.3 温度读数（485 光点）沿线跑到 FQ24；2.6～4.6 FQ24 和变频器：2.8～4.0 FQ24 → 变频器，3.6～4.4 变频器 50 → 40 Hz；
  //   4.6 起水泵：4.8～5.8 水泵转慢、功率降，5.6～7.0 温差回升；7.6 放完
  const T_DOT = [0.3, 2.3], T_SEG = [0, 2.6, 4.6], T_VFD = [2.8, 4.0], T_HZ = 3.6, T_P = 4.8, T_DT = 5.6, DUR = 7.6;
  const S5 = () => LIB.stage === 5 && LIB.fx;
  const pr = mountPumpRow(ctx, { modes: [M], pumps: () => LIB.qty?.pumps ?? 2, systems: () => LIB.qty?.systems ?? 1 });
  // 牌子
  const cmdAt = () => (OLD() ? V(LPC.g, [0, 2.45, 0.35]) : V(NB.g, [0, NB.h + 0.4, 0.1]));
  const cmd = X.tag(world, "<b>FQ24 按温差调频</b><br>温差偏小 → 两台变频器 50 → 40 Hz", [0, 0, 0], `${TG} tag-cmd`);
  item(() => S5() && LIB.fxT > T_VFD[0] && (LIB.tourI ?? 0) === 1, [M], cmd);
  const runTag = X.tag(world, "<b>通电：</b>FQ24 先读出两台变频器原来的参数存好，再按温差接管调频<br>没有 4G：在现场自己调（本地闭环）", [0, 0, 0], `${TG} tag-note`);
  item(() => has("run") && LIB.stage === 4, [M], runTag);

  // ---------- 镜头 ----------
  VIEW.c4pumps = () => ({ box: union(box3([PXS[0] - 0.6, ROOF, PZ - 1.0], [PXS[1] + 0.6, ROOF + 1.7, PZ + 1.2]), ptBox(S_AT, 0.6), ptBox([S_AT[0] + 1.6, S_AT[1] + 0.75, S_AT[2]], 0.3)), dir: [0.35, 0.5, 1] }); // ① 水泵 + 供水总管上的温差牌
  VIEW.c4vfdO = () => ({ box: union(ctx.VIEW.vfd485().box, ptBox(V(LPC.inside, [0.19, 0.53, 0.12]), 0.12)), dir: [0.12, 0.15, 1] }); // ② 方式一：485 口 + 下排导轨空位
  VIEW.c4rec = () => ({ box: union(ctx.VIEW.pcabIn().box, ptBox(V(LPC.g, [0, 0.32, 0.45]), 0.25)), dir: [0.12, 0.2, 1] }); // ③ 方式一：柜里的 FQ24 + 配套牌
  VIEW.c4nrec = () => ({ box: union(cabBox(NB, 0.5), ptBox(V(NB.g, [0.55, 0.3, 0.12]), 0.3)), dir: [0.3, 0.2, 1] }); // ③ 方式二：飞奕箱 + 配套牌
  VIEW.c4link = () => ({ box: union(cabBox(NB, 0.1), ptBox(V(LPC.g, [-0.2, 1.33, VFD_Z]), 0.2), ptBox(V(LPC.g, [0.2, 1.33, VFD_Z]), 0.2), ptBox(V(LPC.g, [-0.42, 0.3, 0]), 0.2)), dir: [0.35, 0.2, 1] }); // 方式二：FQ24 → 水泵柜变频器
  VIEW.c4pow = () => ({ box: union(cabBox(NB, 0.1), ptBox([3.88, ROOF + 1.0, CZ_FRONT()], 0.3)), dir: [0.4, 0.2, 1] });
  VIEW.c4fxO = () => ({ box: union(ctx.VIEW.vfd485().box, ptBox(cmdAt(), 0.25)), dir: [0.12, 0.15, 1] });
  VIEW.c4fxN = () => ({ box: union(VIEW.c4link().box, ptBox(cmdAt(), 0.3)), dir: [0.3, 0.2, 1] });
  VIEW.c4row = () => ({ box: pr.box(), dir: [0.3, 0.6, 1] });
  const CZ_FRONT = () => LPC.g.position.z + LPC.inside.position.z + 0.045;

  const sensorSteps = () => [
    { text: "供水（出水）总管装一支温度传感器（进回水温度的「出」）", show: ["tS"], cam: "sensS", doors: [] },
    { text: "回水总管装一支温度传感器（同一套的另一支）", show: ["tR"], cam: "sensR", doors: [] },
  ];
  const PSU_NOTE = "1～2 件用 50W，3 件以上用 120W，按柜内实际供电核定";
  const plan = {
    v2: true,
    mode: M,
    item: "水泵",
    fxFlow: 1,
    roles: {
      FQ24: "485 线手拉手接冷冻水泵 1#、2# 两台变频器，按供回水温差调水泵频率；每 2 台水泵一个。方式一装进客户原有的水泵柜，方式二装进新加的飞奕水泵控制箱",
      "温度传感器": "装在供水（出水）、回水总管上，测温差判断水量够不够（进回水温度 + 变送器），线接到 FQ24",
    },
    gap: "原文这条没有 4G 产品（没有 FQ31），画成 FQ24 在现场按温差自己调频；温度传感器接进 FQ24 的插板、FQ24 接管变频器的做法照 PRD，待核。",
    stages: {
      1: { say: "冷冻水泵配了变频器，却一直 50 Hz 满转；供回水温差只有约 2.5 ℃，水量过大，水泵白白多耗电。", keys: ["pHz", "pDt", "vfdHz"], doors: ["pcab"], cam: "c4pumps", quiet: true,
        tour: [{ label: "水泵和总管", cam: "c4pumps", hold: 3.6 }, { label: "水泵柜里的变频器", cam: "vfd" }] },
      2: { keys: ["vfdHz", "vfd485", "slots"], doors: ["pcab"], quiet: true },
      3: { keys: [], quiet: true },
      4: { say: "", quiet: true },
      5: { say: "温度传感器测到温差偏小 → FQ24 在现场把变频器调慢 → 冷冻泵转慢、温差回升。", keys: ["pHz", "pDt", "vfdHz", "pPow"], fx: true, quiet: true },
      6: { keys: [], cam: "c4row", pumpRow: true, quiet: true, region: ["pumps", "pcab", "pipes"] },
    },
    ways: [
      {
        key: "old",
        name: "原有柜子里加装",
        stages: {
          2: { say: "水泵柜是客户原有的变频柜：两台变频器管冷冻水泵 1#、2#，自带 485 口，下排导轨还空着；供、回水总管上有位置装温度传感器。", keys: ["vfdHz", "vfd485", "slots", "oSpot"], cam: "c4vfdO",
            tour: [{ label: "水泵柜 · 485 口和空位", cam: "c4vfdO", hold: 3.6 }, { label: "总管上的安装位", cam: "sens" }] },
          3: { say: "FQ24 × 1 + 开关电源直接装进客户原有的水泵柜，不另加箱子；供、回水总管各一支温度传感器，线拉回柜里接 FQ24。原文没有 4G 产品：FQ24 在现场按温差自己调频。", keys: ["o24", "o485", "opw", "otw", "tS", "tR", "oRule", "tRule"], doors: ["pcab"], cam: "c4rec",
            tour: [{ label: "水泵柜 · 装在原有柜子里", cam: "c4rec", hold: 3.6 }, { label: "总管上的温度传感器", cam: "sens" }] },
          5: { doors: ["pcab"], cam: "sens", tour: [{ label: "总管测温差", cam: "sens", hold: 99 }, { label: "FQ24 → 变频器", cam: "c4fxO", hold: 99 }, { label: "水泵转慢", cam: "c4pumps" }] },
          6: { say: "改水泵台数、水系统数：屋面的水泵、水泵柜里的 FQ24（每 2 台泵一个）、温度传感器跟着加减，清单跟着变。", doors: ["pcab"] },
        },
        steps: [
          { text: "打开客户原有的水泵柜（变频柜，不贴飞奕标），在下排导轨的空位上卡上 FQ24 × 1（每 2 台泵一个，管冷冻水泵 1#、2#）和开关电源（50W），不另加箱子", show: ["o24"], cam: "pcabIn", doors: ["pcab"] },
          { text: "接线：开关电源取柜里原有 X1 端子排的 220V，出 24V 给 FQ24；FQ24 的 485 短线在柜里手拉手接两台变频器的 485 口", show: ["opw", "o485"], cam: "vfd485", doors: ["pcab"], hand: true },
          ...sensorSteps(),
          { text: "两支温度传感器的线沿屋面拉到水泵柜，从柜底进线，沿柜里右边上来接 FQ24", show: ["otw"], cam: "wires", doors: ["pcab"] },
          { text: "关上柜门、通电：FQ24 先读出两台变频器原来的参数存好，再按温差接管调频（原文没有 4G 产品，在现场自己调）", show: ["run"], cam: "pcab", doors: [] },
        ],
        fx: { text: "温差只有 2.5 ℃ → 水泵柜里的 FQ24 读到 → 经 485 把冷冻泵变频器从 50 Hz 调到 40 Hz → 水泵转慢，温差回到约 4.5 ℃（数字是示意）", dur: DUR },
      },
      {
        key: "new",
        name: "新加飞奕箱",
        stages: {
          2: { say: "水泵柜是客户原有的变频柜：两台变频器管冷冻水泵 1#、2#，自带 485 口；柜子东边留着放一台飞奕箱的位置（柜里有 220V），供、回水总管上有位置装温度传感器。", keys: ["vfdHz", "vfd485", "slots", "nSpot"], cam: "vfd",
            tour: [{ label: "水泵柜 · 变频器的 485 口", cam: "vfd", hold: 3.4 }, { label: "水泵柜东边 · 飞奕箱的位置", cam: "nspot", hold: 3.2 }, { label: "总管上的安装位", cam: "sens" }] },
          3: { say: "新加一台飞奕水泵控制箱（FQ24 × 1 + 开关电源），挨着原有水泵柜排成一排；再加两支温度传感器。原文没有 4G 产品：FQ24 在现场按温差自己调频。", keys: ["nBox", "n24", "n485", "npw", "ntw", "tS", "tR", "nRule", "tRule"], doors: ["nbox"], cam: "c4nrec",
            tour: [{ label: "新加的飞奕水泵控制箱", cam: "c4nrec", hold: 3.6 }, { label: "总管上的温度传感器", cam: "sens" }] },
          5: { doors: ["nbox", "pcab"], cam: "sens", tour: [{ label: "总管测温差", cam: "sens", hold: 99 }, { label: "FQ24 → 变频器", cam: "c4fxN", hold: 99 }, { label: "水泵转慢", cam: "c4pumps" }] },
          6: { say: "改水泵台数、水系统数：屋面的水泵、飞奕箱里的 FQ24（每 2 台泵一个）、温度传感器跟着加减，清单跟着变。", doors: ["nbox"] },
        },
        steps: [
          { text: "原有水泵柜东边挨着立一台新的飞奕水泵控制箱（支架落在屋面，门上贴飞奕标，和水泵柜正面齐平），先放空箱子", show: ["nBox"], cam: "nbox", doors: [] },
          { text: "往箱里卡 FQ24 × 1（每 2 台泵一个，管冷冻水泵 1#、2#）和开关电源（50W）", show: ["n24"], cam: "nboxIn", doors: ["nbox"] },
          { text: "接电：220V 从旁边原有水泵柜引过来（一小段穿线管），接箱里的开关电源，出 24V 给 FQ24", show: ["npw"], cam: "c4pow", doors: ["nbox"] },
          { text: "FQ24 的 485 线从箱底出来，沿屋面进水泵柜，手拉手接两台变频器的 485 口", show: ["n485"], cam: "c4link", doors: ["nbox", "pcab"], hand: true },
          ...sensorSteps(),
          { text: "两支温度传感器的线沿屋面拉到飞奕箱，顺支架进箱接 FQ24", show: ["ntw"], cam: "wires", doors: ["nbox"] },
          { text: "关上箱门、通电：FQ24 先读出两台变频器原来的参数存好，再按温差接管调频（原文没有 4G 产品，在现场自己调）", show: ["run"], cam: "nbox", doors: [] },
        ],
        fx: { text: "温差只有 2.5 ℃ → 飞奕箱里的 FQ24 读到 → 经 485 把水泵柜里冷冻泵的变频器从 50 Hz 调到 40 Hz → 水泵转慢，温差回到约 4.5 ℃（数字是示意）", dur: DUR },
      },
    ],
    fx: { text: "", dur: DUR },
    calc: [
      { key: "pumps", label: "水泵台数（带变频器）", def: 2, min: 1, max: 20, cam: "c4row" },
      { key: "systems", label: "水系统数", def: 1, min: 1, max: 10, cam: "c4row" },
    ],
    bom: (v, way) => {
      const f = Math.ceil(v.pumps / 2), w = f >= 3 ? 120 : 50;
      return [
        ["FQ24", f, way === "new" ? "每 2 台水泵一个（装在新加的飞奕箱里）" : "每 2 台水泵一个（装进原有水泵柜）"],
        ["温度传感器", v.systems * 2, "进回水温度 + 变送器：每个水系统一套（进、回各 1 支）"],
        [`开关电源 ${w}W`, 1, `${way === "new" ? "新加的飞奕箱" : "装 FQ24 的原有水泵柜"} 1 个：里面 FQ24 × ${f}（${PSU_NOTE}）`],
      ];
    },
  };

  // ---------- 每帧 ----------
  let T = 0, seg5 = -1, lastFx = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, fx = on && S5(), t = fx ? LIB.fxT : 0, old = OLD();
    // ③ 镜头跟着效果时间走（跨段那一下切）；「再放一遍」回到第一段
    const want = fx ? T_SEG.filter((x) => t >= x).length - 1 : -1;
    if (fx && (want !== seg5 || t < lastFx - 0.5)) window.__lib?.tourGo?.(want);
    seg5 = want;
    lastFx = t;
    if (!on) return void pr.tick(dt, mode);
    const kV = fx ? ease((t - T_HZ) / 0.8) : 0, kP = fx ? ease((t - T_P) / 1.0) : 0, kD = fx ? ease((t - T_DT) / 1.4) : 0;
    const hzV = Math.round(50 - 10 * kV), hzP = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD;
    plan.fxFlow = 1 - 0.2 * kP;
    html(pumpTag, `冷冻水泵 1# · <b>${hzP} Hz</b>${hzP >= 50 ? " 满转" : " ↓"}${LIB.installed.has("pPow") ? ` · <b>${kP > 0.5 ? "9.9 kW ↓ 约 10%" : "11 kW"}</b>（示意）` : ""}<br>2# 备用 · 停`, { "tag-warn": hzP >= 49, "tag-cmd": hzP < 49 });
    const ti = LIB.tourI ?? 0;
    // ③ 第 1 站：读数往 FQ24 送，写进温差牌（11-12 01-2 走查：单独一块牌压在温差牌上）
    const sending = fx && ti === 0 && t > 0.2 && t < T_SEG[1];
    html(dtTag, `供水 7 ℃ → 回水 ${(7 + dT).toFixed(1)} ℃<br>供回水温差 <b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? "偏小，水量过大" : "合适，水量够用"}${sending ? "<br>读数 → FQ24（485 / 模拟量）" : ""}`, { "tag-warn": dT < 3, "tag-cmd": dT >= 3 });
    html(vfdTag, `冷冻水泵变频器 × 2 <b>${hzV} Hz</b>${hzV >= 50 ? " 满转" : " ↓"}`, { "tag-warn": hzV >= 50, "tag-cmd": hzV < 50 });
    cmd.position.set(...cmdAt());
    // 变频器读数牌：① 只在看变频器那一站、③ 只在「FQ24 → 变频器」那一站出；水泵、温差牌：① 只在第 1 站、③ 不在「FQ24 → 变频器」那一站出（别的站会切在画面边上、被左上角小卡挡住）
    if ((LIB.stage === 1 && ti !== 1) || (LIB.stage === 5 && ti !== 1)) vfdTag.userData.hidden = true;
    if ((LIB.stage === 1 && ti !== 0) || (LIB.stage === 5 && ti === 1)) pumpTag.userData.hidden = dtTag.userData.hidden = true;
    if (LIB.stage === 5 && ti === 0) pumpTag.userData.hidden = true;
    runTag.position.set(...(old ? V(LPC.g, [0, 2.5, 0.35]) : V(NB.g, [0, NB.h + 0.45, 0.1])));
    // 光点：③ 温度读数 → FQ24、FQ24 → 变频器；④ 接 485 那一步 FQ24 → 变频器来回跑
    const kS = fx && t > T_DOT[0] && t < T_DOT[1] ? (t - T_DOT[0]) / (T_DOT[1] - T_DOT[0]) : null;
    (old ? otwDots : ntwDots).forEach((d) => d(kS));
    let u = fx && t > T_VFD[0] && t < T_VFD[1] ? (t - T_VFD[0]) / (T_VFD[1] - T_VFD[0]) : null;
    if (!fx && LIB.handOn && has(old ? "o485" : "n485")) { const k = (T % 2.4) / 1.2; u = k <= 1 ? k : 2 - k; }
    (old ? o485Dot : n485Dot)(u);
    // ⑤ 配套数量：水泵、水系统、FQ24 个数
    pr.tick(dt, mode);
  }
  return { plan, tick, region: ["pumps", "pcab", "pipes"] };
}
