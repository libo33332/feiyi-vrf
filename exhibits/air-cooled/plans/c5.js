// 方案库 · 风冷热泵 · 小投资 · 第 5 条「主机 + 已有变频器 + 室内温度计」（原文第 108 行，10%*80%：W01P 每台主机一个；4G温湿度 每个典型房间装一个；
//   FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套）。网址 ?lib=5，方案号 11。
// 就是第 2 条（W01P + 客房 4G 温湿度，调出水温度）加第 4 条（FQ24 + 两支温度传感器，按温差调水泵）。照 01 的 plans/a4.js 做两种装法，但 03 现场没有原有集控箱，所以不用 WTEE：
//   方式一 old「原有柜子里加装」：W01P + 30W开关电源进主控模块电控箱（和第 1、2 条一样），FQ24 + 75W开关电源进原有水泵柜下排导轨（和第 4 条方式一一样）。
//   方式二 new「新加飞奕箱」：原有水泵柜东边挨着立一台飞奕箱（和第 4 条方式二同一个），W01P + 30W开关电源、FQ24 + 75W开关电源全装在里面；客户原有的柜子一件不装，只改线：
//     主控板的 485 线改拉到飞奕箱接 W01P（nWw），FQ24 的 485 线拉到水泵柜接两台变频器，箱顶一根 4G 天线（W01P 的）。
// 控制：W01P 按客房实测温度（4G 温湿度上云）由云平台下发调出水温度；FQ24 按供回水温差在现场调水泵（原文没写 FQ24 怎么上云，不画）。
// 数字（客房 24.5 ℃、出水 7 → 9 ℃、机组 120 → 108 kW、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、水泵 11 → 9.9 kW）都是教学示意，不是实测。
import { mountGroups, mountPumpRow } from "../lib-rows.js";

export const META = { mode: 11, name: "风冷热泵 · 主机 + 已有变频器 + 室内温度计", products: ["W01P", "30W开关电源", "4G温湿度", "FQ24", "温度传感器"] };

export default function planC5(ctx) {
  const { X, LIB, item, world, ROOF, FLOORS, PXS, PZ, SIG, CLOUDV, W01, EB, LPC, NB, VFD_Z, vfdTag, pumpTag, dtTag, S_AT, ROOMS, SX, WZ, MODS_C, VIEW, ptBox, union, box3, cabBox, ebBox, modsBox, V, link, ORANGE, BLUE, TG, has, o485Dot, n485Dot, otwDots, ntwDots, nWwDot, nAntTip } = ctx;
  const M = META.mode;
  const OLD = () => LIB.way !== "new";
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const html = (t, h, cls) => {
    if (t.element.innerHTML !== h) t.element.innerHTML = h;
    if (cls) for (const [c, v] of Object.entries(cls)) t.element.classList.toggle(c, v);
  };
  const MC = [MODS_C[0] + 1.2, MODS_C[1], MODS_C[2] + 2.6]; // 机组读数牌那一列（lib-ac.js 的 out7 / kw）
  const CLOUD5 = [0.6, 12.6, 3.2]; // 云平台：楼前、3F 高度的半空（客房、屋面、飞奕箱都在附近）
  const ROOM2 = [0, 1];
  // ③ 时间线（秒）：0～2.6 客房 → 云平台；2.6～5.0 云平台 → W01P → 主控板，出水 7 → 9 ℃；5.0～7.4 温差 → FQ24 → 变频器 50 → 40 Hz；7.4 起水泵转慢、温差回升；9.4 放完
  const SEG = [0, 2.6, 5.0, 7.4], T_UP = [0.2, 2.4], T_DN = [2.8, 3.8], T_CMD = 3.6, T_OUT = 4.0, T_DOT = [5.1, 6.3], T_VFD = [6.2, 7.0], T_HZ = 6.6, T_P = 7.6, T_DT = 8.0, DUR = 9.4;
  const S5 = () => LIB.stage === 5 && LIB.fx;
  // ① 牌子
  for (const i of ROOM2) item(() => has("rfeel") && (LIB.tourI ?? 0) === 0, [M], X.tag(world, `${i + 1}F 客房其实已经 <b>24.5 ℃</b> · 够凉了`, [SX + 1.3, FLOORS[i] + 1.6, WZ + 0.3], `${TG} tag-warn`));
  item(() => has("nosee") && (LIB.tourI ?? 0) === 0, [M], X.tag(world, "<b>？</b> 机组出水常年 7 ℃、水泵一直 50 Hz：没人知道房间已经够凉", [MC[0], ROOF - 0.55, 5.1], `${TG} tag-warn`)); // 屋面楼板前沿下面
  // ③ 牌子
  // fxIn(起, 止, 站)：③ 放到这段时间才出；给了站就还要镜头在这一站（11-13 走查：演示放着时点了别的站，上一段的指令牌会跟到那一站、压读数牌）
  const fxIn = (a, b = 99, ti = null) => () => S5() && LIB.fxT > a && LIB.fxT < b && (ti == null || (LIB.tourI ?? 0) === ti);
  for (const i of ROOM2) item(fxIn(0.15, SEG[1]), [M], X.tag(world, `${i + 1}F 实测 <b data-screen="libRoom"></b>`, [SX + 0.9, FLOORS[i] + 1.2, WZ + 0.2], TG));
  item(fxIn(1.0, SEG[2]), [M], X.tag(SIG, "两间客房都够凉 → 出水温度可以调高", [CLOUD5[0], CLOUD5[1] + 0.85, CLOUD5[2]], `${TG} tag-cmd`));
  const CMD_W = "W01P → 主控板：出水设定 <b>7 → 9 ℃</b>";
  const cmdW = X.tag(world, CMD_W, [0, 0, 0], `${TG} tag-cmd`);
  const cmdWOn = fxIn(T_CMD, SEG[2], 1);
  item(cmdWOn, [M], cmdW);
  const CMD_F = "<b>FQ24 按温差调频</b><br>温差偏小 → 两台变频器 50 → 40 Hz";
  const cmdF = X.tag(world, CMD_F, [0, 0, 0], `${TG} tag-cmd`);
  const cmdFOn = fxIn(T_VFD[0], SEG[3], 2);
  item(cmdFOn, [M], cmdF);
  const runTag = X.tag(world, "<b>通电：</b>FQ24 先读出两台变频器原来的参数存好，再按温差接管调频", [0, 0, 0], `${TG} tag-note`);
  item(() => has("run") && LIB.stage === 4, [M], runTag);
  const down = [link(SIG, CLOUDV, W01.antTip, { color: ORANGE, lift: 0.8, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 }), link(SIG, CLOUDV, nAntTip, { color: ORANGE, lift: 0.8, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 })];
  const roomUp = ROOM2.map((i) => link(SIG, ROOMS[i].tip, CLOUDV, { color: BLUE, lift: 1.0, dots: 4, speed: 0.45, opacity: 0.85, near: 0.04, far: 0.14 }));
  // ⑤ 配套数量：主机一排、客房（三层里亮几间）、水泵一排 + 水系统
  const groups = mountGroups(ctx, { modes: [M], count: () => LIB.qty?.chillers ?? 1, inBox: () => !OLD() });
  const pr = mountPumpRow(ctx, { modes: [M], pumps: () => LIB.qty?.pumps ?? 2, systems: () => LIB.qty?.systems ?? 1 });
  const moreRooms = X.tag(world, "", [SX + 1.6, FLOORS[0] - 0.55, WZ + 0.5], `${TG} tag-warn`);

  // ---------- 镜头（名字带 c5 前缀） ----------
  const rooms2 = () => box3([SX - 0.8, FLOORS[0] + 0.8, WZ], [SX + 2.4, FLOORS[1] + 2.5, WZ + 0.6]);
  const rooms3 = () => box3([SX - 0.8, FLOORS[0] + 0.8, WZ], [SX + 2.4, FLOORS[2] + 2.5, WZ + 0.6]);
  const pumpsBox = () => union(box3([PXS[0] - 0.6, ROOF, PZ - 1.0], [PXS[1] + 0.6, ROOF + 1.7, PZ + 1.2]), ptBox([S_AT[0] + 1.6, S_AT[1] + 0.75, S_AT[2]], 0.3));
  VIEW.c5sec = () => ({ box: union(rooms2(), modsBox(), ptBox([MC[0], MC[1] + 0.55, MC[2]], 0.4)), dir: [0.45, 0.25, 1], pad: 1.05 });
  VIEW.c5pumps = () => ({ box: pumpsBox(), dir: [0.35, 0.5, 1] });
  VIEW.c5rooms = () => ({ box: rooms2(), dir: [0.3, 0.15, 1] });
  VIEW.c5rec1 = () => ({ box: union(ctx.roomBox(0), ptBox([SX + 0.9, FLOORS[0] + 1.5, WZ + 0.15], 0.45)), dir: [0.15, 0.1, 1] });
  VIEW.c5vfdO = () => ({ box: union(VIEW.vfd485().box, ptBox(V(LPC.inside, [0.19, 0.53, 0.12]), 0.12)), dir: [0.12, 0.15, 1] });
  VIEW.c5recO = () => ({ box: union(VIEW.pcabIn().box, ptBox(V(LPC.g, [0, 0.32, 0.45]), 0.25)), dir: [0.12, 0.2, 1] });
  VIEW.c5recN = () => ({ box: union(cabBox(NB, 0.5), ptBox(V(NB.g, [0.55, 0.3, 0.12]), 0.3), ptBox(V(NB.g, [0.55, 0.52, 0.12]), 0.3)), dir: [0.12, 0.2, 1] }); // 接近正对飞奕箱（11-12 大脑：左右偏不超过 10～15°，箱里 75W、30W、W01P 都完整露出来）
  VIEW.c5ebN = () => ({ box: union(ebBox(0.2), ptBox(V(EB, [-0.04, -0.33, 0.04]), 0.15)), dir: [1, 0.3, 0.55], pad: 1.6 }); // ③ 方式二：电控箱里只改线
  VIEW.c5nww = () => ({ box: union(ebBox(0.1), cabBox(NB, 0.1), cabBox(LPC, 0)), dir: [0.45, 0.6, 1] }); // ④ 主控板 485 → 飞奕箱
  VIEW.c5link = () => ({ box: union(cabBox(NB, 0.1), ptBox(V(LPC.g, [-0.2, 1.33, VFD_Z]), 0.2), ptBox(V(LPC.g, [0.2, 1.33, VFD_Z]), 0.2), ptBox(V(LPC.g, [-0.42, 0.3, 0]), 0.2)), dir: [0.35, 0.2, 1] });
  VIEW.c5pow = () => ({ box: union(cabBox(NB, 0.35), cabBox(LPC, -1.2)), dir: [0.12, 0.22, 1] }); // 接近正对（同上）
  VIEW.c5up = () => ({ box: union(ebBox(0.4), rooms2(), cabBox(NB, 0.3), ptBox(CLOUD5, 0.9)), dir: [0.45, 0.2, 1] });
  VIEW.c5fxup = () => ({ box: union(rooms2(), ptBox(CLOUD5, 1.0)), dir: [0.45, 0.15, 1] });
  VIEW.c5fxdnO = () => ({ box: union(ebBox(0.9), modsBox(), ptBox(CLOUD5, 0.8), ptBox(MC, 0.5)), dir: [0.5, 0.35, 1] });
  VIEW.c5fxdnN = () => ({ box: union(ebBox(0.3), cabBox(NB, 0.6), ptBox(CLOUD5, 0.8), ptBox(MC, 0.5)), dir: [0.45, 0.45, 1] });
  VIEW.c5fxfO = () => ({ box: union(VIEW.vfd485().box, ptBox(V(LPC.g, [0, 2.45, 0.35]), 0.25), ptBox(S_AT, 0.3)), dir: [0.2, 0.35, 1] });
  VIEW.c5fxfN = () => ({ box: union(VIEW.c5link().box, ptBox(V(NB.g, [0, NB.h + 0.4, 0.1]), 0.3)), dir: [0.3, 0.2, 1] });
  VIEW.c5row = () => ({ box: union(groups.box(), pr.box()), dir: [0.35, 0.7, 1] });
  VIEW.c5rooms6 = () => ({ box: rooms3(), dir: [0.3, 0.2, 1] });
  VIEW.c5pump6 = () => ({ box: pr.box(), dir: [0.3, 0.6, 1] });

  const W_KEYS = ["rail", "w1", "w1w", "ant"];
  const ROOM_KEYS = ["r1", "r1p", "r2", "r2p", "rrule", "rrec"];
  const roomSteps = [
    { text: "1F 客房：床头后墙离地 1.5 m 装一台 4G 温湿度，插 220V 插座（适配器转 24V），线顺墙接到温湿度出线口", show: ["r1", "r1p"], cam: "room1", doors: [] },
    { text: "2F 客房同样装一台（每个典型房间一个）", show: ["r2", "r2p"], cam: "room2", doors: [] },
  ];
  const sensorSteps = [
    { text: "供水（出水）总管装一支温度传感器（进回水温度的「出」）", show: ["tS"], cam: "sensS", doors: [] },
    { text: "回水总管装一支温度传感器（同一套的另一支）", show: ["tR"], cam: "sensR", doors: [] },
  ];
  const cloudStep = () => ({ text: `通电上云：W01P、两台 4G 温湿度经 4G 连到飞奕云平台；FQ24 先读出两台变频器原来的参数存好，再按温差接管调频（FQ24 怎么上云，原文没写）`, show: ["cloud", "run"], cam: "c5up", doors: [] });
  const PSU_NOTE = "产品库的 75W开关电源，原文没列，按柜内实际供电核定";
  const plan = {
    v2: true,
    mode: M,
    item: "主机 + 水泵",
    fxFlow: 1,
    cloudAt: CLOUD5,
    cloudTours: [0, 1], // ③ 后两站（FQ24、水泵）是现场闭环，云平台收起
    roles: {
      W01P: "接主控模块主控板的 485 口，按客房实测温度远程调出水温度；自带 4G 上云。方式一装进主控模块电控箱，方式二装进新加的飞奕箱",
      "30W开关电源": "导轨电源，把 220V 变成 24V 专给 W01P 供电（只供电、不通讯）；每台主机一个，跟着 W01P 装：方式一在主控模块电控箱里替掉原来画的那个开关电源，方式二在飞奕箱里挨着 W01P",
      "4G温湿度": "装在典型房间，测实际温湿度，4G 直接上云（插 220V 插座，适配器转 24V）",
      FQ24: "485 线手拉手接冷冻水泵变频器，按供回水温差调水泵频率；每 2 台水泵一个。方式一装进原有水泵柜，方式二装进新加的飞奕箱",
      "温度传感器": "供水（出水）、回水总管各一支，测温差（进回水温度 + 变送器），线接到 FQ24",
    },
    gap: "原文没写 FQ24 怎么上云：画面里 FQ24 按温差在现场调频，不画上云；温度传感器接进 FQ24 的插板照 PRD，待核。",
    stages: {
      1: { say: "客房其实已经够凉，机组出水还是常年 7 ℃；冷冻泵配了变频器却一直 50 Hz 满转，温差只有约 2.5 ℃。", keys: ["out7", "kw", "rfeel", "nosee", "pHz", "pDt"], doors: [], cam: "c5sec", quiet: true,
        tour: [{ label: "客房和屋面", cam: "c5sec", hold: 3.4 }, { label: "水泵和总管", cam: "c5pumps" }] },
      2: { keys: ["has485", "rsock1", "rsock2", "vfdHz", "vfd485", "slots"], doors: ["ebox"], quiet: true },
      3: { keys: [], quiet: true },
      4: { say: "", quiet: true, cloudScale: 1.6 },
      5: { say: "客房实测温度 → 云平台 → W01P 调高出水温度；FQ24 按温差让水泵降频 → 机组、水泵都少出力。", keys: ["kw", "out7", "cloud", "pHz", "pDt", "vfdHz", "pPow"], fx: true, quiet: true, hideUplink: true, cloudScale: 1.6 },
      6: { keys: ["cloud", "r3", "r3p"], cam: "c5row", row: true, roomRow: true, pumpRow: true, quiet: true, cloudAt: groups.cloud, cloudScale: 1.4, region: ["mods", "rooms", "pumps", "pcab", "pipes"] },
    },
    ways: [
      {
        key: "old",
        name: "原有柜子里加装",
        stages: {
          2: { say: "这些能直接用：主控模块电控箱里的主控板自带 485 口（W01P 直接接），原有水泵柜里两台变频器自带 485 口、下排导轨有空位，客房床头有 220V 插座，总管上有位置装温度传感器。", keys: ["has485", "rsock1", "rsock2", "vfdHz", "vfd485", "slots", "oSpot"], doors: ["ebox"], cam: "eb",
            tour: [{ label: "主控模块 · 485 口", cam: "eb", hold: 3.2 }, { label: "水泵柜 · 485 口和空位", cam: "c5vfdO", hold: 3.4 }, { label: "客房插座", cam: "c5rooms", hold: 3.0 }, { label: "总管上的安装位", cam: "sens" }] },
          3: { say: "产品装进客户原有的柜子，不另加箱子、不贴飞奕标：主控模块电控箱里 W01P + 30W开关电源，原有水泵柜里 FQ24；客房 4G 温湿度，总管两支温度传感器。", keys: [...W_KEYS, "wrule", "wrec", ...ROOM_KEYS, "o24", "o485", "opw", "otw", "tS", "tR", "oRule", "tRule"], doors: ["ebox", "pcab"], cam: "ebRec",
            tour: [{ label: "W01P · 主控模块电控箱", cam: "ebRec", hold: 3.4 }, { label: "FQ24 · 原有水泵柜", cam: "c5recO", hold: 3.4 }, { label: "4G 温湿度 · 客房", cam: "c5rec1", hold: 3.0 }, { label: "温度传感器 · 总管", cam: "sens" }] },
          5: { doors: ["pcab"], tour: [{ label: "客房 → 云平台", cam: "c5fxup", hold: 99 }, { label: "云平台 → W01P · 出水 7 → 9 ℃", cam: "c5fxdnO", hold: 99 }, { label: "温差 → FQ24 → 变频器", cam: "c5fxfO", hold: 99 }, { label: "水泵 · 50 → 40 Hz", cam: "c5pumps" }] },
          6: { say: "改主机台数、典型房间数、水泵台数、水系统数：屋面的模块组、客房、水泵、水泵柜里的 FQ24 跟着加减，清单跟着变。", doors: ["ebox", "pcab"] },
        },
        steps: [
          { text: "打开主控模块（8#）电控箱，主控板下面装一段导轨，卡上 W01P 和一个 30W开关电源（220V 转 24V），电源顶上出两根 24V 线（红黑）接到 W01P（每台主机一套，这一组模块算 1 台）", show: ["rail", "w1"], cam: "eb", doors: ["ebox"] },
          { text: "接 485 通讯线：W01P 的 RTU 口 → 主控板 485 口", show: ["w1w"], cam: "eb", doors: ["ebox"], hand: true },
          { text: "电控箱顶装 4G 吸盘天线接到 W01P；30W开关电源接箱里原有的 220V，W01P 指示灯亮", show: ["ant"], cam: "ebTop", doors: ["ebox"] },
          { text: "打开客户原有的水泵柜（不贴飞奕标），下排导轨空位卡上 FQ24 × 1（每 2 台泵一个）和 75W开关电源，不另加箱子", show: ["o24"], cam: "pcabIn", doors: ["pcab"] },
          { text: "接线：75W开关电源取柜里 X1 端子排的 220V；FQ24 的 485 短线在柜里手拉手接两台变频器的 485 口", show: ["opw", "o485"], cam: "vfd485", doors: ["pcab"], hand: true },
          ...sensorSteps,
          { text: "两支温度传感器的线沿屋面拉到水泵柜，从柜底进线接 FQ24", show: ["otw"], cam: "wires", doors: ["pcab"] },
          ...roomSteps,
          cloudStep(),
        ],
        fx: { text: "客房实测 24.5 ℃ → 云平台 → 电控箱里的 W01P 把出水从 7 ℃ 调到 9 ℃；温差只有 2.5 ℃ → 水泵柜里的 FQ24 把冷冻泵从 50 Hz 调到 40 Hz（数字是示意）", room: "24.5 ℃ · 58%", kw: ["120 kW", "108 kW ↓ 约 10%"], out: ["7 ℃ · 常年不调", "9 ℃ ↑ 按房间温度调高"], dur: DUR },
      },
      {
        key: "new",
        name: "新加飞奕箱",
        stages: {
          2: { say: "这些能直接用：主控板自带 485 口（线改拉到新箱子）、原有水泵柜里两台变频器自带 485 口、柜子东边留着放一台飞奕箱的位置（柜里有 220V）、客房床头有 220V 插座、总管上有位置装温度传感器。", keys: ["has485", "rsock1", "rsock2", "vfdHz", "vfd485", "slots", "nSpot"], doors: ["ebox"], cam: "eb",
            tour: [{ label: "主控模块 · 485 口", cam: "eb", hold: 3.2 }, { label: "水泵柜东边 · 飞奕箱的位置", cam: "nspot", hold: 3.2 }, { label: "客房插座", cam: "c5rooms", hold: 3.0 }, { label: "总管上的安装位", cam: "sens" }] },
          3: { say: "W01P + 30W开关电源、FQ24 + 75W开关电源全装进一台新加的飞奕箱（门上贴飞奕标，挨着原有水泵柜）；主控模块电控箱、原有水泵柜不装东西，只改线。客房 4G 温湿度、总管温度传感器照装。", keys: ["nBox", "nW", "nWw", "nAnt", "n24", "n485", "npw", "ntw", ...ROOM_KEYS, "tS", "tR", "nRule", "nWrule", "tRule"], doors: ["nbox", "ebox"], cam: "c5recN",
            tour: [{ label: "飞奕箱（新加）", cam: "c5recN", hold: 3.6 }, { label: "主控模块电控箱 · 只改线", cam: "c5ebN", hold: 3.0 }, { label: "4G 温湿度 · 客房", cam: "c5rec1", hold: 3.0 }, { label: "温度传感器 · 总管", cam: "sens" }] },
          5: { doors: ["nbox", "pcab"], tour: [{ label: "客房 → 云平台", cam: "c5fxup", hold: 99 }, { label: "云平台 → 飞奕箱 W01P · 出水 7 → 9 ℃", cam: "c5fxdnN", hold: 99 }, { label: "温差 → FQ24 → 变频器", cam: "c5fxfN", hold: 99 }, { label: "水泵 · 50 → 40 Hz", cam: "c5pumps" }] },
          6: { say: "改主机台数、典型房间数、水泵台数、水系统数：屋面的模块组、客房、水泵、飞奕箱里的 W01P 和 FQ24 跟着加减，清单跟着变。", doors: ["nbox"] },
        },
        steps: [
          { text: "原有水泵柜东边挨着立一台新的飞奕箱（支架落在屋面，门上贴飞奕标，和水泵柜正面齐平），先放空箱子", show: ["nBox"], cam: "nbox", doors: [] },
          { text: "往箱里卡 W01P + 30W开关电源（每台主机一套，电源挨着 W01P、出 24V 给它）、FQ24 × 1（每 2 台泵一个）和给 FQ24 的 75W开关电源", show: ["nW", "n24"], cam: "nboxIn", doors: ["nbox"] },
          { text: "接电：220V 从旁边原有水泵柜引过来，接箱里的 30W开关电源（给 W01P）和 75W开关电源（给 FQ24），各出 24V；箱顶装 W01P 的 4G 吸盘天线", show: ["npw", "nAnt"], cam: "c5pow", doors: ["nbox"] },
          { text: "改 485 线：主控模块电控箱里主控板的 485 口拉一根线出来，沿屋面拉到飞奕箱接 W01P（电控箱里不装东西）", show: ["nWw"], cam: "c5nww", doors: ["ebox", "nbox"], hand: true },
          { text: "FQ24 的 485 线从箱底出来，沿屋面进水泵柜，手拉手接两台变频器的 485 口", show: ["n485"], cam: "c5link", doors: ["nbox", "pcab"], hand: true },
          ...sensorSteps,
          { text: "两支温度传感器的线沿屋面拉到飞奕箱，顺支架进箱接 FQ24", show: ["ntw"], cam: "wires", doors: ["nbox"] },
          ...roomSteps,
          cloudStep(),
        ],
        fx: { text: "客房实测 24.5 ℃ → 云平台 → 飞奕箱里的 W01P 经 485 把出水从 7 ℃ 调到 9 ℃；温差只有 2.5 ℃ → 飞奕箱里的 FQ24 把冷冻泵从 50 Hz 调到 40 Hz（数字是示意）", room: "24.5 ℃ · 58%", kw: ["120 kW", "108 kW ↓ 约 10%"], out: ["7 ℃ · 常年不调", "9 ℃ ↑ 按房间温度调高"], dur: DUR },
      },
    ],
    fx: { text: "", dur: DUR },
    calc: [
      { key: "chillers", label: "主机台数（一组模块算 1 台）", def: 1, min: 1, max: 20, cam: "c5row" },
      { key: "rooms", label: "典型房间数", def: 2, min: 1, max: 20, cam: "c5rooms6" },
      { key: "pumps", label: "水泵台数（带变频器）", def: 2, min: 1, max: 20, cam: "c5pump6" },
      { key: "systems", label: "水系统数", def: 1, min: 1, max: 10, cam: "c5pump6" },
    ],
    bom: (v, way) => {
      const f = Math.ceil(v.pumps / 2);
      const rows = [
        ["W01P", v.chillers, way === "new" ? "每台主机一个（装在新加的飞奕箱里）" : "每台主机一个（装进主控模块电控箱）"],
        ["30W开关电源", v.chillers, "每台主机一个（给 W01P 供电）"],
        ["4G温湿度", v.rooms, "每个典型房间装一个"],
        ["FQ24", f, way === "new" ? "每 2 台水泵一个（装在新加的飞奕箱里）" : "每 2 台水泵一个（装进原有水泵柜）"],
        ["温度传感器", v.systems * 2, "进回水温度 + 变送器：每个水系统一套（进、回各 1 支）"],
      ];
      // 75W开关电源只给 FQ24：W01P 各有自己的 30W开关电源（11-12 用户定），FQ24 在哪个柜 / 箱，那里一个
      return [...rows, ["75W开关电源", 1, `每个装了 FQ24 的柜子一个：${way === "new" ? "新加的飞奕箱" : "原有水泵柜"}里 FQ24 × ${f}（${PSU_NOTE}）`]];
    },
  };

  // ---------- 每帧 ----------
  let T = 0, seg5 = -1, lastFx = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M, fx = on && S5(), t = fx ? LIB.fxT : 0, old = OLD();
    const want = fx ? SEG.filter((x) => t >= x).length - 1 : -1;
    if (fx && (want !== seg5 || t < lastFx - 0.5)) window.__lib?.tourGo?.(want);
    seg5 = want;
    lastFx = t;
    // 上云、下发
    roomUp.forEach((l) => l(dt, fx && t > T_UP[0] && t < T_UP[1] + 0.6 ? 1 : 0, X.camera));
    down.forEach((l, i) => l(dt, fx && t > T_DN[0] && t < T_DN[1] && (i === 0) === old ? 1 : 0, X.camera));
    groups.tick(dt, mode);
    pr.tick(dt, mode);
    if (!on) return;
    LIB.nbW = old ? 0 : LIB.stage === 6 ? Math.max(1, Math.round(LIB.qty?.chillers ?? 1)) : 1;
    // 读数牌
    const kV = fx ? ease((t - T_HZ) / 0.8) : 0, kP = fx ? ease((t - T_P) / 1.0) : 0, kD = fx ? ease((t - T_DT) / 1.4) : 0;
    const hzV = Math.round(50 - 10 * kV), hzP = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD;
    plan.fxFlow = 1 - 0.2 * kP;
    html(pumpTag, `冷冻水泵 1# · <b>${hzP} Hz</b>${hzP >= 50 ? " 满转" : " ↓"}${has("pPow") ? ` · <b>${kP > 0.5 ? "9.9 kW ↓ 约 10%" : "11 kW"}</b>（示意）` : ""}<br>2# 备用 · 停`, { "tag-warn": hzP >= 49, "tag-cmd": hzP < 49 });
    html(dtTag, `供水 ${fx && t >= T_OUT ? 9 : 7} ℃ → 回水 ${((fx && t >= T_OUT ? 9 : 7) + dT).toFixed(1)} ℃<br>供回水温差 <b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? "偏小，水量过大" : "合适，水量够用"}`, { "tag-warn": dT < 3, "tag-cmd": dT >= 3 });
    html(vfdTag, `冷冻水泵变频器 × 2 <b>${hzV} Hz</b>${hzV >= 50 ? " 满转" : " ↓"}`, { "tag-warn": hzV >= 50, "tag-cmd": hzV < 50 });
    const ti = LIB.tourI ?? 0;
    if ((LIB.stage === 5 && ti !== 2) || LIB.stage === 1) vfdTag.userData.hidden = true;
    // 水泵读数、温差牌：①、③ 只在看水泵那一站出（11-13 走查：别的站拉远了，这两块和机组读数牌、「屋面 · 主机」摞在一起，或切在画面边上）
    if ((LIB.stage === 5 && ti !== 3) || (LIB.stage === 1 && ti !== 1)) pumpTag.userData.hidden = dtTag.userData.hidden = true;
    if (LIB.stage === 1 && ti === 1) ctx.out7Tag.userData.hidden = ctx.kwTag.userData.hidden = true; // ① 看水泵那一站不出机组读数（讲的是水泵）
    // FQ24 指令牌和变频器读数牌挨着（方式一就在它正上方，方式二在旁边飞奕箱顶上），拉远了两块会叠：指令牌出来的时候读数并进指令牌，读数牌收起
    if (cmdFOn()) {
      html(cmdF, `${CMD_F}<br>冷冻水泵变频器 × 2 <b>${hzV} Hz</b>${hzV >= 50 ? " 满转" : " ↓"}`);
      vfdTag.userData.hidden = true;
    } else html(cmdF, CMD_F);
    if (LIB.stage === 5 && ti >= 2) ctx.out7Tag.userData.hidden = ctx.kwTag.userData.hidden = true; // 机组读数只到「云平台 → W01P」那一站
    // 读数（出水、功率）：只在 W01P 改完以后变
    LIB.screens.libOut = fx && t >= T_OUT ? "9 ℃ ↑ 按房间温度调高" : "7 ℃ · 常年不调";
    LIB.screens.libKw = fx && t >= T_OUT + 0.2 ? "108 kW ↓ 约 10%" : "120 kW";
    cmdW.position.set(...(old ? V(EB, [0, 0.75, 0.2]) : V(NB.g, [0, NB.h + 0.55, 0.1])));
    // 方式一 W01P 就装在主控模块电控箱里，指令牌和机组读数牌在同一处，看主机那一站会叠（11-13 走查）：指令牌出来时，机组读数并进指令牌，读数牌收起
    if (old && LIB.stage === 5 && cmdWOn()) {
      html(cmdW, `${CMD_W}<br>机组出水 <b>${LIB.screens.libOut}</b> · 功率 <b>${LIB.screens.libKw}</b>`);
      ctx.out7Tag.userData.hidden = ctx.kwTag.userData.hidden = true;
    } else html(cmdW, CMD_W);
    cmdF.position.set(...(old ? V(LPC.g, [0, 2.75, 0.35]) : V(NB.g, [0, NB.h + 0.4, 0.1]))); // 方式一放在变频器读数牌上面
    runTag.position.set(...(old ? V(LPC.g, [0, 2.5, 0.35]) : V(NB.g, [0, NB.h + 0.45, 0.1])));
    // 光点：③ W01P → 主控板（方式一电控箱里那根 / 方式二屋面那根长线）、温度 → FQ24、FQ24 → 变频器；④ 接线那一步来回跑
    const kW = fx && t > T_CMD && t < T_OUT + 0.3 ? (t - T_CMD) / (T_OUT + 0.3 - T_CMD) : null;
    let hw = kW;
    if (!fx && LIB.handOn && has(old ? "w1w" : "nWw")) { const k = (T % 2.4) / 1.2; hw = k <= 1 ? k : 2 - k; }
    if (old) W01.hand(hw);
    else nWwDot(hw);
    const kS = fx && t > T_DOT[0] && t < T_DOT[1] ? (t - T_DOT[0]) / (T_DOT[1] - T_DOT[0]) : null;
    (old ? otwDots : ntwDots).forEach((d) => d(kS));
    let u = fx && t > T_VFD[0] && t < T_VFD[1] ? (t - T_VFD[0]) / (T_VFD[1] - T_VFD[0]) : null;
    if (!fx && LIB.handOn && has(old ? "o485" : "n485") && LIB.anim.has(old ? "o485" : "n485")) { const k = (T % 2.4) / 1.2; u = k <= 1 ? k : 2 - k; }
    (old ? o485Dot : n485Dot)(u);
    const n = Math.round(LIB.qty?.rooms ?? 2), extra = LIB.stage === 6 && n > 3;
    moreRooms.userData.hidden = !extra;
    if (extra) html(moreRooms, `另有 <b>${n - 3}</b> 间典型房间（画面只有 3 层客房，清单照填的数）`);
  }
  return { plan, tick, region: ["mods", "rooms", "pumps", "pcab", "pipes"] };
}
