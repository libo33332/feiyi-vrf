// 方案库 · 风冷热泵 · 小投资 · 第 2 条「主机 + 室内温度计」（原文第 92 行，10%*50%：W01P 每台主机一个；4G温湿度 每个典型房间装一个）。网址 ?lib=2，方案号 8。
// 照 01 的 plans/a2.js 写（画面为主 v2）。只装原文这两样：W01P（主控模块电控箱里，和第 1 条一样）+ 4G 温湿度（1F、2F 两间典型客房，lib-ac.js 的 ROOMS）。
// 故事：① 客房其实已经够凉，机组出水还是常年 7 ℃（屋面机房看不到房间温度）→ ④ 预设：主控板有 485 口、客房床头有 220V 插座；再一步步装：先装 W01P、再装客房、最后上云 →
//   ② 两样产品各就各位 → ③ 客房实测 → 蓝线上云 → 橙线下发 W01P → 485 进主控板 → 出水 7 → 9 ℃、机组功率约降 10% →
//   ⑤ 主机台数、典型房间数都能改：屋面东边加减模块组（lib-rows.js），三层客房里亮几间（多于 3 间写「另有」）。
// 镜头：主机在屋面、客房在 1F～3F，一屏装不下又看得清，所以 ①②③ 用巡看（stages[n].tour）。镜头名都带 c2 前缀（VIEW 各条共用，重名会改掉别的条的镜头）。
// 数字（客房 24.5 ℃ · 58%、出水 7 → 9 ℃、功率 120 → 108 kW）都是教学示意，不是实测。
import { mountGroups } from "../lib-rows.js";

export const META = { mode: 8, name: "风冷热泵 · 主机 + 室内温度计", products: ["W01P", "30W开关电源", "4G温湿度"] };

export default function planC2(ctx) {
  const { X, LIB, item, world, ROOF, FLOORS, SIG, CLOUDV, W01, EB, VIEW, ptBox, union, box3, ebBox, modsBox, roomBox, link, ORANGE, BLUE, TG, has, ROOMS, SX, WZ, MODS_C } = ctx;
  const M = META.mode;
  const CLOUD2 = [-0.6, 12.4, 3.4]; // 云平台：客房前面、3F 高度的半空（客房往前上云、再往上下发到屋面；④ 上云、③ 都在这，前后一致）
  const MC = [MODS_C[0] + 1.2, MODS_C[1], MODS_C[2] + 2.6]; // 机组读数牌那一列（lib-ac.js 的 out7 / kw）
  const ROOM2 = [0, 1]; // 选作典型房间的两间：1F、2F
  // ① 客房其实已经够凉；屋面机房看不到房间温度
  for (const i of ROOM2) item(() => LIB.installed.has("rfeel") && (LIB.tourI ?? 0) === 0, [M], X.tag(world, `${i + 1}F 客房其实已经 <b>24.5 ℃</b> · 够凉了`, [SX + 1.3, FLOORS[i] + 1.6, WZ + 0.3], `${TG} tag-warn`));
  item("nosee", [M], X.tag(world, "<b>？</b> 屋面机房看不到房间多冷，只能一直按最热天供冷", [MC[0], ROOF - 0.55, 5.1], `${TG} tag-warn`)); // 放在屋面楼板前沿下面（客房和屋面中间），不和机组读数牌挤在一起
  // ③ 时间线（LIB.fxT 秒）：0.15 两间客房实测读数弹出、蓝线上云 → 1.0 云平台判断 → 2.6 巡看把镜头从客房带到屋面 →
  //   3.2～4.5 橙色飞线 云平台 → W01P → 4.0 指令牌，4.0～4.8 485 光点 W01P → 主控板 → 4.8 放完（出水 9 ℃、功率牌变、节能横条）
  const fxAt = (t) => () => LIB.fx && LIB.fxT > t;
  for (const i of ROOM2) item(() => fxAt(0.15)() && (LIB.tourI ?? 0) === 0, [M], X.tag(world, `${i + 1}F 实测 <b data-screen="libRoom"></b>`, [SX + 0.9, FLOORS[i] + 1.2, WZ + 0.2], TG));
  item(() => fxAt(1.0)() && (LIB.tourI ?? 0) < 2, [M], X.tag(SIG, "两间客房都够凉 → 出水温度可以调高", [CLOUD2[0], CLOUD2[1] + 0.85, CLOUD2[2]], `${TG} tag-cmd`));
  item(fxAt(4.0), [M], X.tag(EB, "W01P → 主控板：出水设定 <b>7 → 9 ℃</b>", [0, 0.75, 0.2], `${TG} tag-cmd`));
  const down = link(SIG, CLOUDV, W01.antTip, { color: ORANGE, lift: 0.8, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 });
  // ③ 客房 → 云平台的蓝色上云线：这一块 hideUplink 把共用的上云线收了，这里只画两间客房这两路
  const roomUp = ROOM2.map((i) => link(SIG, ROOMS[i].tip, CLOUDV, { color: BLUE, lift: 1.0, dots: 4, speed: 0.45, opacity: 0.85, near: 0.04, far: 0.14 }));
  // ⑤ 配套数量：主机一排 + 客房（填几间亮几间；画面只有 3 层客房，多的写「另有」）
  const groups = mountGroups(ctx, { modes: [M], count: () => LIB.qty?.chillers ?? 1 });
  const moreRooms = X.tag(world, "", [SX + 1.6, FLOORS[0] - 0.55, WZ + 0.5], `${TG} tag-warn`);

  // ---------- 镜头 ----------
  const rooms2 = () => box3([SX - 0.8, FLOORS[0] + 0.8, WZ], [SX + 2.4, FLOORS[1] + 2.5, WZ + 0.6]);
  const rooms3 = () => box3([SX - 0.8, FLOORS[0] + 0.8, WZ], [SX + 2.4, FLOORS[2] + 2.5, WZ + 0.6]);
  VIEW.c2sec = () => ({ box: union(rooms2(), modsBox(), ptBox([MC[0], MC[1] + 0.55, MC[2]], 0.4)), dir: [0.45, 0.25, 1], pad: 1.05 }); // ① 客房和屋面一屏
  VIEW.c2mods = () => ({ box: union(modsBox(), ebBox(0.3), ptBox([MC[0], MC[1] + 0.55, MC[2]], 0.5)), dir: [0.55, 0.55, 1] }); // ① 屋面
  VIEW.c2rooms = () => ({ box: rooms2(), dir: [0.3, 0.15, 1] }); // ② 两间客房的插座
  VIEW.c2rec1 = () => ({ box: union(roomBox(0), ptBox([SX + 0.9, FLOORS[0] + 1.5, WZ + 0.15], 0.45)), dir: [0.15, 0.1, 1] }); // ② 1F 温湿度 + 说明牌
  VIEW.c2up = () => ({ box: union(ebBox(0.4), rooms2(), ptBox(CLOUD2, 0.9)), dir: [0.45, 0.2, 1] }); // ④ 上云：W01P、两间客房、云平台
  VIEW.c2fxup = () => ({ box: union(rooms2(), ptBox(CLOUD2, 1.0)), dir: [0.45, 0.15, 1] }); // ③ 前半：客房 → 云平台
  VIEW.c2fxdn = () => ({ box: union(ebBox(0.6), modsBox(), ptBox(CLOUD2, 1.0)), dir: [0.45, 0.35, 1] }); // ③ 中间：云平台 → W01P
  VIEW.c2fxout = () => ({ box: union(ebBox(0.9), ptBox(MC, 0.6)), dir: [0.7, 0.35, 1] }); // ③ 最后：出水 7 → 9 ℃、功率
  VIEW.c2row = () => ({ box: union(groups.box(), rooms3()), dir: [0.4, 0.35, 1] });

  const W_KEYS = ["rail", "w1", "w1w", "ant"];
  const plan = {
    v2: true,
    mode: M,
    item: "主机",
    cloudAt: CLOUD2,
    roles: { W01P: "接主控模块主控板的 485 口，读整组模块运行数据、按房间温度远程改出水温度；自带 4G 上云", "30W开关电源": "导轨电源，和 W01P 卡在同一根导轨上，把 220V 变成 24V 专给 W01P 供电（只供电、不通讯）；每台主机一个", "4G温湿度": "装在典型房间，测实际温湿度，4G 直接上云（插 220V 插座，适配器转 24V）" },
    stages: {
      1: { say: "客房其实已经够凉，机组出水还是常年 7 ℃：屋面机房看不到房间温度，只能按最热天供冷。", keys: ["out7", "kw", "rfeel", "nosee"], doors: [], cam: "c2sec", quiet: true,
        tour: [{ label: "客房和屋面", cam: "c2sec", hold: 3.4 }, { label: "屋面机组", cam: "c2mods" }] },
      2: { say: "8 台模块并成一组，主控模块电控箱里的主控板自带 485 口，W01P 直接接；客房床头有 220V 插座，4G 温湿度插上适配器（转 24V）就能用，不用布线。", keys: ["has485", "rsock1", "rsock2"], doors: ["ebox"], cam: "eb", quiet: true,
        tour: [{ label: "主控模块 · 485 口", cam: "eb", hold: 3.4 }, { label: "客房 · 床头插座", cam: "room1", hold: 3.2 }, { label: "两间客房", cam: "c2rooms" }] },
      3: { say: "一组模块算 1 台主机，主控模块电控箱里装 1 套 W01P + 30W开关电源；每个典型房间一个 4G 温湿度。", keys: [...W_KEYS, "wrule", "wrec", "r1", "r1p", "r2", "r2p", "rrule", "rrec"], doors: ["ebox"], cam: "ebRec", quiet: true,
        tour: [{ label: "主控模块电控箱 · W01P", cam: "ebRec", hold: 3.6 }, { label: "客房 · 4G 温湿度", cam: "c2rec1" }] },
      4: { say: "", quiet: true, cloudScale: 1.8 },
      5: { say: "客房实测温度 → 云平台 → W01P 调高出水温度 → 机组少出力。", keys: ["kw", "out7", "cloud", "r1", "r1p", "r2", "r2p"], doors: [], cam: "c2fxup", fx: true, quiet: true, hideUplink: true, cloudScale: 1.6,
        tour: [{ label: "客房 → 云平台", cam: "c2fxup", hold: 2.6 }, { label: "云平台 → W01P", cam: "c2fxdn", hold: 1.9 }, { label: "出水 7 → 9 ℃", cam: "c2fxout" }] },
      6: { say: "改主机台数、典型房间数：屋面上的模块组、楼里亮着温湿度的客房跟着加减，清单跟着变。", keys: ["cloud", "r3", "r3p"], doors: ["ebox"], cam: "c2row", row: true, roomRow: true, quiet: true, cloudAt: groups.cloud, cloudScale: 1.6 },
    },
    steps: [
      { text: "打开主控模块（8#）电控箱，主控板下面装一段导轨，卡上 W01P 和一个 30W开关电源（220V 转 24V），电源顶上出两根 24V 线（红黑）接到 W01P（每台主机一套，这一组模块算 1 台）", show: ["rail", "w1"], cam: "eb", doors: ["ebox"] },
      { text: "接 485 通讯线：W01P 的 RTU 口 → 主控板 485 口", show: ["w1w"], cam: "eb", doors: ["ebox"], hand: true },
      { text: "电控箱顶装 4G 吸盘天线接到 W01P；30W开关电源接箱里原有的 220V，给 W01P 供 24V，指示灯亮", show: ["ant"], cam: "ebTop", doors: ["ebox"] },
      { text: "1F 客房：床头后墙离地 1.5 m、插座正上方装一台 4G 温湿度（每个典型房间一个）", show: ["r1"], cam: "room1", doors: [] },
      { text: "插 220V 插座（适配器转 24V），线顺墙接到温湿度出线口，通电", show: ["r1p"], cam: "room1", doors: [] },
      { text: "2F 客房同样装一台，插 220V 插座（适配器转 24V）", show: ["r2", "r2p"], cam: "room2", doors: [] },
      { text: "通电上云：W01P、两台 4G 温湿度都经 4G 连到飞奕云平台", show: ["cloud"], cam: "c2up", doors: [] },
    ],
    fx: { text: "客房实测 24.5 ℃，已经够凉 → 云平台 → W01P 经 485 把机组出水温度从 7 ℃ 调到 9 ℃；房间热了再调回来", room: "24.5 ℃ · 58%", kw: ["120 kW", "108 kW ↓ 约 10%"], out: ["7 ℃ · 常年不调", "9 ℃ ↑ 按房间温度调高"], dur: 4.8 },
    calc: [
      { key: "chillers", label: "主机台数（一组模块算 1 台）", def: 1, min: 1, max: 20, cam: "c2row" },
      { key: "rooms", label: "典型房间数", def: 2, min: 1, max: 20, cam: "c2row" },
    ],
    bom: (v) => [["W01P", v.chillers, "每台主机一个（一组模块算 1 台）"], ["30W开关电源", v.chillers, "每台主机一个（给 W01P 供电）"], ["4G温湿度", v.rooms, "每个典型房间装一个"]],
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  let T = 0, lastFx = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M;
    const fx = on && LIB.fx;
    if (fx && LIB.fxT < lastFx - 0.5) window.__lib?.tourGo?.(0); // 点了「再放一遍」：镜头也回到客房
    lastFx = fx ? LIB.fxT : 0;
    down(dt, fx && LIB.fxT > 3.2 && LIB.fxT < 4.5 ? 1 : 0, X.camera);
    roomUp.forEach((l) => l(dt, fx && LIB.fxT > 0.15 && LIB.fxT < 3.4 ? 1 : 0, X.camera));
    let u = null;
    if (on && LIB.handOn && has("w1w")) { const k = (T % 1.6) / 0.8; u = k <= 1 ? k : 2 - k; }
    if (fx && LIB.fxT > 4.0 && LIB.fxT < 4.8) u = (LIB.fxT - 4.0) / 0.8;
    if (u !== null) W01.hand(u);
    groups.tick(dt, mode);
    const n = Math.round(LIB.qty?.rooms ?? 2), extra = on && LIB.stage === 6 && n > 3;
    moreRooms.userData.hidden = !extra;
    if (extra) {
      const h = `另有 <b>${n - 3}</b> 间典型房间（画面只有 3 层客房，清单照填的数）`;
      if (moreRooms.element.innerHTML !== h) moreRooms.element.innerHTML = h;
    }
  }
  return { plan, tick, region: ["mods", "rooms"] };
}
