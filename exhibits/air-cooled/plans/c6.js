// 方案库 · 风冷热泵 · 小投资 · 第 6 条「主机 + 已有变频器 + 4G 风盘温控器」（原文第 118 行，15%*80%：W01P 每台主机一个；F18G 每个原温控器一个；
//   FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套）。网址 ?lib=6，方案号 12。
// 就是第 3 条（F18G 换温控器）+ 第 1 条（W01P）+ 第 4 条（FQ24 + 两支温度传感器）。两种装法（11-12 大脑定）：
//   方式一 old「全部装进原有的」：W01P + 30W开关电源进主控模块电控箱，F18G 换进原 86 盒，FQ24 + 75W开关电源进原有水泵柜。
//   方式二 new「全部新加」：W01P + 30W开关电源、FQ24 + 75W开关电源装进新加的飞奕箱（挨着原有水泵柜，同第 5 条方式二），F18G 用新装明装盒（同第 3 条方式二）；原有的柜子、86 盒只改线。
// 控制：F18G 把每间房开没开、设了多少度传上云 → 平台远程改设定、关空房风盘；末端少开了，云平台再让 W01P 调高出水温度；FQ24 按供回水温差在现场调水泵（原文没写 FQ24 怎么上云，不画）。
// 换温控器那一套在 plans/stat-kit.js（第 3 条也用）。
// 数字（16 → 26 ℃、出水 7 → 9 ℃、机组 120 → 108 kW、冷冻泵 50 → 40 Hz、温差 2.5 → 4.5 ℃、水泵 11 → 9.9 kW）都是教学示意，不是实测。
import { mountGroups, mountPumpRow } from "../lib-rows.js";
import { mountStats } from "./stat-kit.js";

export const META = { mode: 12, name: "风冷热泵 · 主机 + 已有变频器 + 4G 风盘温控器", products: ["W01P", "30W开关电源", "F18G", "FQ24", "温度传感器"] };

export default function planC6(ctx) {
  const { X, LIB, item, world, ROOF, FLOORS, PXS, PZ, SIG, CLOUDV, W01, EB, LPC, NB, VFD_Z, vfdTag, pumpTag, dtTag, S_AT, WZ, MODS_C, VIEW, ptBox, union, box3, cabBox, ebBox, modsBox, V, link, ORANGE, TG, has, o485Dot, n485Dot, otwDots, ntwDots, nWwDot, nAntTip } = ctx;
  const M = META.mode;
  const OLD = () => LIB.way !== "new";
  const ease = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
  const html = (t, h, cls) => {
    if (t.element.innerHTML !== h) t.element.innerHTML = h;
    if (cls) for (const [c, v] of Object.entries(cls)) t.element.classList.toggle(c, v);
  };
  // noseeAt：「普通温控器不联网」那块放到 1F 牌子下面（11-13 走查：放在 2F 顶上时，和「2F 今天没人住」上下贴住；再往上又会碰屋面的「机组出水常年 7 ℃」）
  const S = mountStats(ctx, { M, floors: [0, 1], way: () => LIB.way, rowKey: "stats", stTour: (ti) => ti === 0, feelTour: (ti) => ti <= 1, noseeAt: [ctx.TX + 0.4, FLOORS[0] + 0.55, WZ + 0.6] });
  S.views("s6");
  const MC = [MODS_C[0] + 1.2, MODS_C[1], MODS_C[2] + 2.6];
  const CLOUD6 = [0.8, 12.6, 3.2]; // 云平台：楼前、3F 高度的半空（客房、屋面、飞奕箱都在附近）
  // ③ 时间线（秒）：0～3.0 客房（F18G 上云 → 平台改设定、关空房风盘，stat-kit 里 1.3～2.8 秒下发）；3.0～5.4 云平台 → W01P → 出水 7 → 9 ℃；
  //   5.4～7.8 温差 → FQ24 → 变频器 50 → 40 Hz；7.8 起水泵转慢、温差回升；9.8 放完
  const SEG = [0, 3.0, 5.4, 7.8], T_DN = [3.2, 4.2], T_CMD = 4.0, T_OUT = 4.4, T_DOT = [5.5, 6.7], T_VFD = [6.6, 7.4], T_HZ = 7.0, T_P = 8.0, T_DT = 8.4, DUR = 9.8;
  const S5 = () => LIB.stage === 5 && LIB.fx;
  // 牌子
  item(() => has("nosee2") && (LIB.tourI ?? 0) === 0, [M], X.tag(world, "<b>？</b> 机组出水常年 7 ℃、水泵一直 50 Hz：不管房间开了几间", [MC[0], ROOF - 0.55, 5.1], `${TG} tag-warn`)); // 屋面楼板前沿下面
  // fxIn(起, 止, 站)：③ 放到这段时间才出；给了站就还要镜头在这一站（11-13 走查：演示放着时点了别的站，上一段的指令牌会跟到那一站、压读数牌）
  const fxIn = (a, b = 99, ti = null) => () => S5() && LIB.fxT > a && LIB.fxT < b && (ti == null || (LIB.tourI ?? 0) === ti);
  // 云平台牌：「平台上看到每间房」和「远程下发」合成一块，下发时再加两行（11-13 走查：分两块上下只差 0.4 m，拉远了压在一起；下发写成一行太宽，800 宽时压到「屋面 · 主机」）
  const PLAT = "平台上看到每间房：开没开、设了多少度";
  const platTag = X.tag(SIG, PLAT, [CLOUD6[0] + 0.6, CLOUD6[1] + 0.95, CLOUD6[2]], TG);
  item(fxIn(0.5, SEG[1], 0), [M], platTag);
  item(fxIn(SEG[1], SEG[2]), [M], X.tag(SIG, "末端少开了 → 出水温度可以调高", [CLOUD6[0], CLOUD6[1] + 0.85, CLOUD6[2]], `${TG} tag-cmd`));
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
  const groups = mountGroups(ctx, { modes: [M], count: () => LIB.qty?.chillers ?? 1, inBox: () => !OLD() });
  const pr = mountPumpRow(ctx, { modes: [M], pumps: () => LIB.qty?.pumps ?? 2, systems: () => LIB.qty?.systems ?? 1 });
  const moreStats = X.tag(world, "", [-0.6, FLOORS[0] - 0.5, -3.6], `${TG} tag-warn`);

  // ---------- 镜头（名字带 c6 / s6 前缀） ----------
  const roomsBox = (n = 2) => box3([-5.0, FLOORS[0] + 0.3, WZ], [-0.8, FLOORS[n - 1] + 2.95, -2.6]);
  VIEW.c6sec = () => ({ box: union(roomsBox(2), modsBox(), ptBox([MC[0], MC[1] + 0.55, MC[2]], 0.4)), dir: [0.45, 0.25, 1], pad: 1.05 });
  VIEW.c6pumps = () => ({ box: union(box3([PXS[0] - 0.6, ROOF, PZ - 1.0], [PXS[1] + 0.6, ROOF + 1.7, PZ + 1.2]), ptBox([S_AT[0] + 1.6, S_AT[1] + 0.75, S_AT[2]], 0.3)), dir: [0.35, 0.5, 1] });
  VIEW.c6vfdO = () => ({ box: union(VIEW.vfd485().box, ptBox(V(LPC.inside, [0.19, 0.53, 0.12]), 0.12)), dir: [0.12, 0.15, 1] });
  VIEW.c6recO = () => ({ box: union(VIEW.pcabIn().box, ptBox(V(LPC.g, [0, 0.32, 0.45]), 0.25)), dir: [0.12, 0.2, 1] });
  VIEW.c6recN = () => ({ box: union(cabBox(NB, 0.5), ptBox(V(NB.g, [0.55, 0.3, 0.12]), 0.3), ptBox(V(NB.g, [0.55, 0.52, 0.12]), 0.3)), dir: [0.12, 0.2, 1] }); // 接近正对飞奕箱（11-12 大脑：左右偏不超过 10～15°，箱里 75W、30W、W01P 都完整露出来）
  VIEW.c6ebN = () => ({ box: union(ebBox(0.2), ptBox(V(EB, [-0.04, -0.33, 0.04]), 0.15)), dir: [1, 0.3, 0.55], pad: 1.6 });
  VIEW.c6nww = () => ({ box: union(ebBox(0.1), cabBox(NB, 0.1), cabBox(LPC, 0)), dir: [0.45, 0.6, 1] });
  VIEW.c6link = () => ({ box: union(cabBox(NB, 0.1), ptBox(V(LPC.g, [-0.2, 1.33, VFD_Z]), 0.2), ptBox(V(LPC.g, [0.2, 1.33, VFD_Z]), 0.2), ptBox(V(LPC.g, [-0.42, 0.3, 0]), 0.2)), dir: [0.35, 0.2, 1] });
  VIEW.c6pow = () => ({ box: union(cabBox(NB, 0.35), cabBox(LPC, -1.2)), dir: [0.12, 0.22, 1] }); // 接近正对（同上）
  VIEW.c6up = () => ({ box: union(ebBox(0.4), roomsBox(2), cabBox(NB, 0.3), ptBox(CLOUD6, 0.9)), dir: [0.45, 0.2, 1] });
  VIEW.c6fxup = () => ({ box: union(roomsBox(2), ptBox(CLOUD6, 0.9)), dir: [0.3, 0.18, 1] });
  VIEW.c6fxdnO = () => ({ box: union(ebBox(0.9), modsBox(), ptBox(CLOUD6, 0.8), ptBox(MC, 0.5)), dir: [0.5, 0.35, 1] });
  VIEW.c6fxdnN = () => ({ box: union(ebBox(0.3), cabBox(NB, 0.6), ptBox(CLOUD6, 0.8), ptBox(MC, 0.5)), dir: [0.45, 0.45, 1] });
  VIEW.c6fxfO = () => ({ box: union(VIEW.vfd485().box, ptBox(V(LPC.g, [0, 2.75, 0.35]), 0.25), ptBox(S_AT, 0.3)), dir: [0.2, 0.35, 1] });
  VIEW.c6fxfN = () => ({ box: union(VIEW.c6link().box, ptBox(V(NB.g, [0, NB.h + 0.4, 0.1]), 0.3)), dir: [0.3, 0.2, 1] });
  VIEW.c6row = () => ({ box: union(groups.box(), pr.box()), dir: [0.35, 0.7, 1] });
  VIEW.c6stat6 = () => ({ box: union(roomsBox(3), ptBox(CLOUD6, 0.6)), dir: [0.3, 0.2, 1] });
  VIEW.c6pump6 = () => ({ box: pr.box(), dir: [0.3, 0.6, 1] });

  const W_KEYS = ["rail", "w1", "w1w", "ant"];
  const sensorSteps = [
    { text: "供水（出水）总管装一支温度传感器（进回水温度的「出」）", show: ["tS"], cam: "sensS", doors: [] },
    { text: "回水总管装一支温度传感器（同一套的另一支）", show: ["tR"], cam: "sensR", doors: [] },
  ];
  const cloudStep = { text: "通电上云：W01P、两台 F18G 经 4G 连到飞奕云平台；FQ24 先读出两台变频器原来的参数存好，再按温差接管调频（FQ24 怎么上云，原文没写）", show: ["cloud", "run", "f18rule"], cam: "c6up", doors: [] };
  const PSU_NOTE = "产品库的 75W开关电源，原文没列，按柜内实际供电核定";
  const plan = {
    v2: true,
    mode: M,
    item: "主机 + 水泵",
    fxFlow: 1,
    cloudAt: CLOUD6,
    cloudTours: [0, 1], // ③ 后两站（FQ24、水泵）是现场闭环，云平台收起
    roles: {
      W01P: "接主控模块主控板的 485 口，按末端开机情况远程调出水温度；自带 4G 上云。方式一装进主控模块电控箱，方式二装进新加的飞奕箱",
      "30W开关电源": "导轨电源，把 220V 变成 24V 专给 W01P 供电（只供电、不通讯）；每台主机一个，跟着 W01P 装：方式一在主控模块电控箱里替掉原来画的那个开关电源，方式二在飞奕箱里挨着 W01P",
      F18G: "换掉原来的普通温控器：控风盘高 / 中 / 低速和水阀，自带 4G 上云，平台远程看、远程改。方式一装回原 86 盒，方式二装在旁边新加的飞奕明装盒上",
      FQ24: "485 线手拉手接冷冻水泵变频器，按供回水温差调水泵频率；每 2 台水泵一个。方式一装进原有水泵柜，方式二装进新加的飞奕箱",
      "温度传感器": "供水（出水）、回水总管各一支，测温差（进回水温度 + 变送器），线接到 FQ24",
    },
    gap: "原文没写 FQ24 怎么上云：画面里 FQ24 按温差在现场调频，不画上云；温度传感器接进 FQ24 的插板照 PRD，待核。",
    stages: {
      1: { say: "客房用的是普通温控器，不联网：1F 客人拧到 16 ℃ 高速、2F 空房风盘也开着；机组出水常年 7 ℃，冷冻泵一直 50 Hz 满转。", keys: ["feel", "nosee", "nosee2", "out7", "kw", "pHz", "pDt"], doors: [], cam: "c6sec", quiet: true,
        tour: [{ label: "客房和屋面", cam: "c6sec", hold: 3.4 }, { label: "1F 普通温控器", cam: "s6th1", hold: 3.0 }, { label: "水泵和总管", cam: "c6pumps" }] },
      2: { keys: ["has485", "has86", "vfdHz", "vfd485", "slots"], doors: ["ebox"], quiet: true },
      3: { keys: [], quiet: true },
      4: { say: "", quiet: true, cloudScale: 1.6 },
      5: { say: "F18G 让平台看到每间房 → 远程改设定、关空房风盘；末端少开了 → W01P 调高出水温度；FQ24 按温差让水泵降频。", keys: ["kw", "out7", "cloud", "pHz", "pDt", "vfdHz", "pPow"], hide: ["f18rule"], fx: true, quiet: true, hideUplink: true, cloudScale: 1.6 },
      6: { keys: ["cloud"], hide: ["f18rule"], cam: "c6row", row: true, statRow: true, pumpRow: true, quiet: true, cloudAt: groups.cloud, cloudScale: 1.4 },
    },
    ways: [
      {
        key: "old",
        name: "全部装进原有的",
        stages: {
          2: { say: "这些能直接用：主控模块电控箱里的主控板自带 485 口（W01P 直接接），旧温控器后面的 86 盒里有原来的线（F18G 直接换上去），原有水泵柜里两台变频器自带 485 口、下排导轨有空位，总管上有位置装温度传感器。", keys: ["has485", "has86", "vfdHz", "vfd485", "slots", "oSpot"], cam: "eb",
            tour: [{ label: "主控模块 · 485 口", cam: "eb", hold: 3.2 }, { label: "客房 · 旧温控器的 86 盒", cam: "s6has", hold: 3.2 }, { label: "水泵柜 · 485 口和空位", cam: "c6vfdO", hold: 3.4 }, { label: "总管上的安装位", cam: "sens" }] },
          3: { say: "产品全装进原有的柜子、86 盒，不另加箱子、不贴飞奕标：主控模块电控箱里 W01P + 30W开关电源，客房原 86 盒里 F18G，原有水泵柜里 FQ24；总管两支温度传感器。", keys: [...W_KEYS, "wrule", "wrec", "sr1", "sw1", "sf1", "sr2", "sw2", "sf2", "f18rule", "f18rec", "o24", "o485", "opw", "otw", "tS", "tR", "oRule", "tRule"], doors: ["ebox", "pcab"], cam: "ebRec",
            tour: [{ label: "W01P · 主控模块电控箱", cam: "ebRec", hold: 3.4 }, { label: "F18G · 原 86 盒", cam: "s6rec", hold: 3.2 }, { label: "FQ24 · 原有水泵柜", cam: "c6recO", hold: 3.4 }, { label: "温度传感器 · 总管", cam: "sens" }] },
          5: { doors: ["pcab"], tour: [{ label: "平台 → 客房温控器", cam: "c6fxup", hold: 99 }, { label: "云平台 → W01P · 出水 7 → 9 ℃", cam: "c6fxdnO", hold: 99 }, { label: "温差 → FQ24 → 变频器", cam: "c6fxfO", hold: 99 }, { label: "水泵 · 50 → 40 Hz", cam: "c6pumps" }] },
          6: { say: "改主机台数、原温控器数、水泵台数、水系统数：屋面的模块组、换好的客房温控器、水泵、水泵柜里的 FQ24 跟着加减，清单跟着变。", doors: ["ebox", "pcab"] },
        },
        steps: [
          { text: "打开主控模块（8#）电控箱，主控板下面装一段导轨，卡上 W01P 和一个 30W开关电源（220V 转 24V），电源顶上出两根 24V 线（红黑）接到 W01P（每台主机一套，这一组模块算 1 台）", show: ["rail", "w1"], cam: "eb", doors: ["ebox"] },
          { text: "接 485 通讯线：W01P 的 RTU 口 → 主控板 485 口；电控箱顶装 4G 吸盘天线，30W开关电源接箱里原有的 220V", show: ["w1w", "ant"], cam: "ebTop", doors: ["ebox"], hand: true },
          { text: "1F 客房：关掉这一路电，拆下原来的普通温控器，墙上 86 盒里露出原来的线", show: ["sr1"], cam: "s6th1", doors: [] },
          { text: "原来的线接到 F18G（电源 L / N、风机高 / 中 / 低、水阀），F18G 推进原来的 86 盒、通电", show: ["sw1", "sf1"], cam: "s6th1", doors: [] },
          { text: "2F 客房同样换一个 F18G（每个原温控器一个）", show: ["sr2", "sw2", "sf2"], cam: "s6th2", doors: [] },
          { text: "打开客户原有的水泵柜（不贴飞奕标），下排导轨空位卡上 FQ24 × 1（每 2 台泵一个）和 75W开关电源，不另加箱子", show: ["o24"], cam: "pcabIn", doors: ["pcab"] },
          { text: "接线：75W开关电源取柜里 X1 端子排的 220V；FQ24 的 485 短线在柜里手拉手接两台变频器的 485 口", show: ["opw", "o485"], cam: "vfd485", doors: ["pcab"], hand: true },
          ...sensorSteps,
          { text: "两支温度传感器的线沿屋面拉到水泵柜，从柜底进线接 FQ24", show: ["otw"], cam: "wires", doors: ["pcab"] },
          cloudStep,
        ],
        fx: { text: "平台看到 1F 16 ℃ 高速、2F 空房开着 → 远程改 26 ℃ 自动、关掉 2F 风盘 → 末端少开了，W01P 把出水从 7 ℃ 调到 9 ℃；温差偏小 → 水泵柜里的 FQ24 把冷冻泵从 50 Hz 调到 40 Hz（数字是示意）", dur: DUR },
      },
      {
        key: "new",
        name: "全部新加",
        stages: {
          2: { say: "这些能直接用：主控板自带 485 口（线改拉到新箱子）、旧温控器后面的 86 盒里有原来的线（旁边墙面留着装明装盒的位置）、原有水泵柜里两台变频器自带 485 口、柜子东边留着放一台飞奕箱的位置、总管上有位置装温度传感器。", keys: ["has485", "has86", "nSpot86", "vfdHz", "vfd485", "slots", "nSpot"], cam: "eb",
            tour: [{ label: "主控模块 · 485 口", cam: "eb", hold: 3.2 }, { label: "客房 · 明装盒的位置", cam: "s6nSpot", hold: 3.2 }, { label: "水泵柜东边 · 飞奕箱的位置", cam: "nspot", hold: 3.2 }, { label: "总管上的安装位", cam: "sens" }] },
          3: { say: "全部新加：W01P + 30W开关电源、FQ24 + 75W开关电源装进一台新加的飞奕箱（挨着原有水泵柜），F18G 装在旁边新加的飞奕明装盒上（原 86 盒盖盲板）；原有的柜子、86 盒只改线。", keys: ["nBox", "nW", "nWw", "nAnt", "n24", "n485", "npw", "ntw", "sr1", "sb1", "st1", "sw1", "sf1", "sr2", "sb2", "st2", "sw2", "sf2", "f18rule", "f18rec", "tS", "tR", "nRule", "nWrule", "tRule"], doors: ["nbox", "ebox"], cam: "c6recN",
            tour: [{ label: "飞奕箱（新加）", cam: "c6recN", hold: 3.6 }, { label: "F18G · 新装明装盒", cam: "s6nRec", hold: 3.2 }, { label: "主控模块电控箱 · 只改线", cam: "c6ebN", hold: 3.0 }, { label: "温度传感器 · 总管", cam: "sens" }] },
          5: { doors: ["nbox", "pcab"], tour: [{ label: "平台 → 客房温控器", cam: "c6fxup", hold: 99 }, { label: "云平台 → 飞奕箱 W01P · 出水 7 → 9 ℃", cam: "c6fxdnN", hold: 99 }, { label: "温差 → FQ24 → 变频器", cam: "c6fxfN", hold: 99 }, { label: "水泵 · 50 → 40 Hz", cam: "c6pumps" }] },
          6: { say: "改主机台数、原温控器数、水泵台数、水系统数：屋面的模块组、换好的客房温控器、水泵、飞奕箱里的 W01P 和 FQ24 跟着加减，清单跟着变；每台 F18G 另配一个明装盒（辅材，不进清单）。", doors: ["nbox"] },
        },
        steps: [
          { text: "原有水泵柜东边挨着立一台新的飞奕箱（支架落在屋面，门上贴飞奕标），先放空箱子", show: ["nBox"], cam: "nbox", doors: [] },
          { text: "往箱里卡 W01P + 30W开关电源（每台主机一套，电源挨着 W01P、出 24V 给它）、FQ24 × 1（每 2 台泵一个）和给 FQ24 的 75W开关电源", show: ["nW", "n24"], cam: "nboxIn", doors: ["nbox"] },
          { text: "接电：220V 从旁边原有水泵柜引过来，接 30W开关电源（给 W01P）和 75W开关电源（给 FQ24）；箱顶装 W01P 的 4G 吸盘天线", show: ["npw", "nAnt"], cam: "c6pow", doors: ["nbox"] },
          { text: "改 485 线：主控模块电控箱里主控板的 485 口拉一根线出来，沿屋面拉到飞奕箱接 W01P（电控箱里不装东西）", show: ["nWw"], cam: "c6nww", doors: ["ebox", "nbox"], hand: true },
          { text: "FQ24 的 485 线从箱底出来，沿屋面进水泵柜，手拉手接两台变频器的 485 口", show: ["n485"], cam: "c6link", doors: ["nbox", "pcab"], hand: true },
          { text: "1F 客房：关电，拆下原来的温控器；旁边墙面装一个空的飞奕明装底盒（辅材，侧面贴飞奕标）", show: ["sr1", "sb1"], cam: "s6nBox1", doors: [] },
          { text: "明装线槽把原来的线从 86 盒引到明装盒，原 86 盒盖盲板；线接到 F18G，F18G 装到明装盒上、通电", show: ["st1", "sw1", "sf1"], cam: "s6nTh1", doors: [] },
          { text: "2F 客房同样：拆旧、装明装盒、走线槽、盖盲板、装 F18G（每个原温控器一个）", show: ["sr2", "sb2", "st2", "sw2", "sf2"], cam: "s6nTh2", doors: [] },
          ...sensorSteps,
          { text: "两支温度传感器的线沿屋面拉到飞奕箱，顺支架进箱接 FQ24", show: ["ntw"], cam: "wires", doors: ["nbox"] },
          cloudStep,
        ],
        fx: { text: "平台看到 1F 16 ℃ 高速、2F 空房开着 → 远程改 26 ℃ 自动、关掉 2F 风盘 → 末端少开了，飞奕箱里的 W01P 把出水从 7 ℃ 调到 9 ℃；温差偏小 → FQ24 把冷冻泵从 50 Hz 调到 40 Hz（数字是示意）", dur: DUR },
      },
    ],
    fx: { text: "", dur: DUR },
    calc: [
      { key: "chillers", label: "主机台数（一组模块算 1 台）", def: 1, min: 1, max: 20, cam: "c6row" },
      { key: "stats", label: "原温控器数", def: 2, min: 1, max: 40, cam: "c6stat6" },
      { key: "pumps", label: "水泵台数（带变频器）", def: 2, min: 1, max: 20, cam: "c6pump6" },
      { key: "systems", label: "水系统数", def: 1, min: 1, max: 10, cam: "c6pump6" },
    ],
    bom: (v, way) => {
      const f = Math.ceil(v.pumps / 2);
      const rows = [
        ["W01P", v.chillers, way === "new" ? "每台主机一个（装在新加的飞奕箱里）" : "每台主机一个（装进主控模块电控箱）"],
        ["30W开关电源", v.chillers, "每台主机一个（给 W01P 供电）"],
        ["F18G", v.stats, way === "new" ? "每个原温控器一个（装在新加的明装盒上）" : "每个原温控器一个（装回原来的 86 盒）"],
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
    S.tick(dt, mode, { after: fx && t > 2.8, upOn: !fx || t < 1.3 });
    down.forEach((l, i) => l(dt, fx && t > T_DN[0] && t < T_DN[1] && (i === 0) === old ? 1 : 0, X.camera));
    groups.tick(dt, mode);
    pr.tick(dt, mode);
    if (!on) return;
    LIB.nbW = old ? 0 : LIB.stage === 6 ? Math.max(1, Math.round(LIB.qty?.chillers ?? 1)) : 1;
    const kV = fx ? ease((t - T_HZ) / 0.8) : 0, kP = fx ? ease((t - T_P) / 1.0) : 0, kD = fx ? ease((t - T_DT) / 1.4) : 0;
    const hzV = Math.round(50 - 10 * kV), hzP = Math.round(50 - 10 * kP), dT = 2.5 + 2 * kD, sup = fx && t >= T_OUT ? 9 : 7;
    plan.fxFlow = 1 - 0.2 * kP;
    html(pumpTag, `冷冻水泵 1# · <b>${hzP} Hz</b>${hzP >= 50 ? " 满转" : " ↓"}${has("pPow") ? ` · <b>${kP > 0.5 ? "9.9 kW ↓ 约 10%" : "11 kW"}</b>（示意）` : ""}<br>2# 备用 · 停`, { "tag-warn": hzP >= 49, "tag-cmd": hzP < 49 });
    html(dtTag, `供水 ${sup} ℃ → 回水 ${(sup + dT).toFixed(1)} ℃<br>供回水温差 <b>${dT.toFixed(1)} ℃</b> · ${dT < 3 ? "偏小，水量过大" : "合适，水量够用"}`, { "tag-warn": dT < 3, "tag-cmd": dT >= 3 });
    html(vfdTag, `冷冻水泵变频器 × 2 <b>${hzV} Hz</b>${hzV >= 50 ? " 满转" : " ↓"}`, { "tag-warn": hzV >= 50, "tag-cmd": hzV < 50 });
    const ti = LIB.tourI ?? 0;
    if ((LIB.stage === 5 && ti !== 2) || LIB.stage === 1) vfdTag.userData.hidden = true;
    // 水泵读数、温差牌：①、③ 只在看水泵那一站出（11-13 走查：③ 第 2 站拉远了，这两块和机组读数牌、「屋面 · 主机」摞在一起）
    if ((LIB.stage === 5 && ti !== 3) || (LIB.stage === 1 && ti !== 2)) pumpTag.userData.hidden = dtTag.userData.hidden = true;
    // FQ24 指令牌和变频器读数牌挨着（方式一就在它正上方，方式二在旁边飞奕箱顶上），拉远了两块会叠：指令牌出来的时候读数并进指令牌，读数牌收起
    if (cmdFOn()) {
      html(cmdF, `${CMD_F}<br>冷冻水泵变频器 × 2 <b>${hzV} Hz</b>${hzV >= 50 ? " 满转" : " ↓"}`);
      vfdTag.userData.hidden = true;
    } else html(cmdF, CMD_F);
    // 云平台牌：1.3 秒起下发，加两行、变成指令色
    { const dn = fx && t > 1.3;
      html(platTag, dn ? `${PLAT}<br>远程下发：1F 设定改 <b>26 ℃ · 风速自动</b><br>2F 空房 <b>关风盘</b>` : PLAT, { "tag-cmd": dn }); }
    if ((LIB.stage === 5 && (ti === 0 || ti >= 2)) || (LIB.stage === 1 && ti >= 1)) ctx.out7Tag.userData.hidden = ctx.kwTag.userData.hidden = true; // ① 只在全景那站出（温控器、水泵那两站不出机组读数）
    LIB.screens.libOut = fx && t >= T_OUT ? "9 ℃ ↑ 末端少开了，调高" : "7 ℃ · 常年不调";
    LIB.screens.libKw = fx && t >= T_OUT + 0.2 ? "108 kW ↓ 约 10%" : "120 kW";
    cmdW.position.set(...(old ? V(EB, [0, 0.75, 0.2]) : V(NB.g, [0, NB.h + 0.55, 0.1])));
    // 方式一 W01P 就装在主控模块电控箱里，指令牌和机组读数牌在同一处，看主机那一站会叠（11-13 走查）：指令牌出来时，机组读数并进指令牌，读数牌收起
    if (old && LIB.stage === 5 && cmdWOn()) {
      html(cmdW, `${CMD_W}<br>机组出水 <b>${LIB.screens.libOut}</b> · 功率 <b>${LIB.screens.libKw}</b>`);
      ctx.out7Tag.userData.hidden = ctx.kwTag.userData.hidden = true;
    } else html(cmdW, CMD_W);
    cmdF.position.set(...(old ? V(LPC.g, [0, 2.75, 0.35]) : V(NB.g, [0, NB.h + 0.4, 0.1])));
    runTag.position.set(...(old ? V(LPC.g, [0, 2.5, 0.35]) : V(NB.g, [0, NB.h + 0.45, 0.1])));
    const kW = fx && t > T_CMD && t < T_OUT + 0.3 ? (t - T_CMD) / (T_OUT + 0.3 - T_CMD) : null;
    let hw = kW;
    if (!fx && LIB.handOn && has(old ? "w1w" : "nWw") && LIB.anim.has(old ? "w1w" : "nWw")) { const k = (T % 2.4) / 1.2; hw = k <= 1 ? k : 2 - k; }
    if (old) W01.hand(hw);
    else nWwDot(hw);
    const kS = fx && t > T_DOT[0] && t < T_DOT[1] ? (t - T_DOT[0]) / (T_DOT[1] - T_DOT[0]) : null;
    (old ? otwDots : ntwDots).forEach((d) => d(kS));
    let u = fx && t > T_VFD[0] && t < T_VFD[1] ? (t - T_VFD[0]) / (T_VFD[1] - T_VFD[0]) : null;
    if (!fx && LIB.handOn && has(old ? "o485" : "n485") && LIB.anim.has(old ? "o485" : "n485")) { const k = (T % 2.4) / 1.2; u = k <= 1 ? k : 2 - k; }
    (old ? o485Dot : n485Dot)(u);
    const n = Math.round(LIB.qty?.stats ?? 2), extra = LIB.stage === 6 && n > 3;
    moreStats.userData.hidden = !extra;
    if (extra) html(moreStats, `另有 <b>${n - 3}</b> 个原温控器（画面只有 3 层客房，清单照填的数）`);
  }
  return { plan, tick, region: ["mods", "rooms", "pumps", "pcab", "pipes"] };
}
