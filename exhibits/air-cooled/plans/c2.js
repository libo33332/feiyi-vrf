// 方案库 · 风冷热泵 · 小投资 · 第 2 条「主机 + 室内温度计」（原文第 92 行，10%*50%：W01P 每台主机一个；30W开关电源 每台主机一个；4G温湿度 每个典型房间装一个）。网址 ?lib=2，方案号 8。
// 2026-11-18 晚照 01 第 2 条（plans/a2.js + a2-fx.js + a2-rooms.js，11-18 定型）改：两种装法（方式二是主控模块电控箱下的飞奕标准箱，plans/c12-box.js）、
//   室内温度计二选一 + 对比卡（plans/c2-rooms.js，默认插电款 = 原文的 4G温湿度）、② 推荐产品忽闪、③ 点着翻的 6 步（plans/c2-fx.js）、
//   ④ 总览「要装 3 处」+「第 N 处｜」+ 卡导轨 + 先选温度计 +「3 处都装好」上云、牌子先写在哪、云挪到楼外。
// 典型房间：1F、2F 两间客房（lib-ac.js 的 ROOMS，后墙离地 1.5 m 插电款、下面 220V 插座插适配器）。
// 数字（客房 24.5 ℃ · 58%、出水 7 → 9 ℃、功率 120 → 108 kW）都是教学示意，不是实测。
import { THREE } from "../kit/exhibit-kit.js";
import { mountGroups } from "../lib-rows.js";
import { FX_TABLE } from "../plan-fx-table.js";
import { createGuide } from "../fx-guide.js";
import { loc, RF, ROOM } from "./loc-tag.js";
import { mountBox, ebSpot } from "./c12-box.js";
import { mountSensors, sensorPick, useSensor, PICK_KEY } from "./c2-rooms.js";
import { mountFx2 } from "./c2-fx.js";

export const META = { mode: 8, name: "风冷热泵 · 主机 + 室内温度计", products: ["W01P", "30W开关电源", "4G温湿度"] };

export default function planC2(ctx) {
  const { X, LIB, item, world, ROOF, FLOORS, SIG, W01, EB, V, VIEW, ptBox, union, box3, ebBox, modsBox, roomBox, TG, has, ROOMS, SX, WZ, MODS_C } = ctx;
  const M = META.mode, PRE = "c2b";
  const isOld = () => LIB.way !== "new", isNew = () => LIB.way === "new";
  const nm = (k) => `${PRE}${k}`;
  const X1 = ctx.X1 ?? 8.4;
  const CLOUD2 = [X1 + 1.6, ROOF - 0.8, 0.6]; // 楼东墙外、3F 和屋面之间的高度（客房 → 云、云 → 屋面都不太长；比室外地坪高得多）
  const S_DIR = [0.3, 0.32, 1]; // 全局从南边、略偏东看剖开的小楼：客房（后墙）和屋面一屏，镜头在楼外前面，不隔楼板
  const MC = [MODS_C[0] + 1.2, MODS_C[1], MODS_C[2] + 2.6]; // 机组读数牌（lib-ac.js 的 out7 / kw）
  const FIS = [0, 1]; // 选作典型房间的两间：1F、2F
  const pickStep = () => LIB.stage === 4 && !!LIB.anim?.has(PICK_KEY);
  const compare = () => LIB.open && LIB.plan?.mode === M && (LIB.stage === 2 || LIB.stage === 3 || pickStep());
  // ① 客房其实已经够凉；屋面机组看不到房间温度
  for (const i of FIS) item(() => LIB.installed.has("rfeel") && (LIB.tourI ?? 0) === 0, [M], X.tag(world, loc(ROOM(i + 1), "其实已经 <b>24.5 ℃</b> · 够凉了"), [SX + 1.3, FLOORS[i] + 1.6, WZ + 0.3], `${TG} tag-warn`));
  item("nosee", [M], X.tag(world, loc(RF, "<b>？</b> 屋面机组看不到房间多冷，只能一直按最热天供冷"), [MC[0], ROOF - 0.55, 5.1], `${TG} tag-warn`));
  const groups = mountGroups(ctx, { modes: [M], count: () => LIB.qty?.chillers ?? 1, inBox: isNew, cloudOut: true, fyBox: () => ({ g: box.FB.g, tip: box.tip }), tagAt: { roof: [-4.6, ROOF + 4.3, -1.6], more: [6.4, ROOF + 1.9, 1.4] } }); // cloudOut：⑤ 的云在楼外；fyBox：⑤ 复制的模块组方式二也各带一个飞奕箱；tagAt：⑤ 镜头要框三层客房、退得远，「主机 1」「另有」两块牌上下拉开（lib-rows.js）
  const moreRooms = X.tag(world, "", [SX + 1.6, FLOORS[0] - 0.55, WZ + 0.5], `${TG} tag-warn`);
  const box = mountBox(ctx, { M, isNew, pre: PRE });
  const spotO = ebSpot(ctx, { M, isOld });
  // 对比卡只在镜头对着客房那面墙时出：④ 安装「先选」那一步，②、④ 现场预设巡看停在客房那一站（每块巡看的最后一站）
  const nearWall = () => LIB.stage === 4 || (() => { const tour = LIB.plan?.stages?.[LIB.stage]?.tour; return !tour || (LIB.tourI ?? 0) === tour.length - 1; })();
  const sen = mountSensors(ctx, { M, fis: [0, 1, 2], cmp: FIS, compare, near: nearWall });
  const fx2 = mountFx2(ctx, { M, isOld, isNew, box, sen, CLOUD2, CLOUD1: CLOUD2, S_DIR, pre: PRE, fis: FIS });

  // ---------- 镜头 ----------
  const rooms2 = () => box3([SX - 0.9, FLOORS[0] + 0.8, WZ], [SX + 2.4, FLOORS[1] + 2.5, WZ + 0.6]);
  const rooms3 = () => box3([SX - 0.9, FLOORS[0] + 0.8, WZ], [SX + 2.4, FLOORS[2] + 2.5, WZ + 0.6]);
  const wall = (fi) => box3([SX - 0.75, FLOORS[fi] + 0.95, WZ], [SX + 0.35, FLOORS[fi] + 3.15, WZ + 0.3]); // 那面墙：两台温度计 + 插座 + 上方的对比卡（卡片往上长，框到 3.15 m 卡片顶才不顶到画面上面、不压左上角方案小卡）
  VIEW.c2sec = () => ({ box: union(rooms2(), modsBox(), ptBox([MC[0], MC[1] + 0.55, MC[2]], 0.4)), dir: [0.45, 0.25, 1], pad: 1.05 }); // ① 客房和屋面一屏
  VIEW.c2mods = () => ({ box: union(modsBox(), ebBox(0.3), ptBox([MC[0], MC[1] + 0.55, MC[2]], 0.5)), dir: [0.55, 0.55, 1] }); // ① 屋面
  VIEW.c2rooms = () => ({ box: rooms2(), dir: [0.3, 0.15, 1] });
  VIEW.c2cmp = () => ({ box: wall(0), dir: [0.12, 0.06, 1], pad: 1.1 }); // ②④ 1F 那面墙：两台温度计 + 对比卡
  VIEW.c2pick = () => ({ box: wall(0), dir: [0.1, 0.05, 1], pad: 1.05 }); // ④「先选温度计」
  // ④ 装温度计：看 1F 那面墙（2F 一起装上、不另讲，照 01「4F 客房的安装 重复了 不要了」）。只框温度计 + 插座 + 头顶那块读数名字牌（上沿 2.0 m）：
  //   讲解条和上方之间只剩二百多像素高，框大了温度计只有三十来像素；上沿原来 1.75 m，首页嵌着时名字牌压在安装进度卡下面
  VIEW.c2th = () => ({ box: box3([SX - 0.6, FLOORS[0] + 0.95, WZ], [SX + 0.25, FLOORS[0] + 2.0, WZ + 0.2]), dir: [0.15, 0.08, 1], pad: 1.05 });
  VIEW.c2up = () => ({ box: union(ebBox(0.4), rooms2(), modsBox(), ptBox(CLOUD2, 0.9)), dir: S_DIR });
  VIEW.c2upb = () => ({ box: union(box.ebAndBox(), rooms2(), modsBox(), ptBox(CLOUD2, 0.9)), dir: S_DIR });
  VIEW.c2row = () => ({ box: union(groups.box(), rooms3(), ptBox(groups.cloud, 0.6)), dir: [0.4, 0.35, 1] }); // 云在楼外（cloudOut），一起框进来
  VIEW.c2wide = () => ({ box: union(modsBox(), ebBox(0.3), rooms2(), ptBox(CLOUD2, 0.7)), dir: S_DIR });
  VIEW.c2ebIn = () => ({ box: ebBox(0.05), dir: [1, 0.2, 0.35], pad: 1.15 });
  const OV_EB = V(EB, [0.0, 1.05, 0.2]);
  VIEW.c2inst0 = () => ({ box: union(modsBox(), ebBox(0.3), box.ebAndBox(), rooms2(), ptBox(OV_EB, 0.3)), dir: S_DIR });

  // ---------- ④ 总览「要装 3 处」：① 主控模块电控箱（方式二电控箱下的预留位）② ③ 1F、2F 客房墙上；编号牌做成气泡指着安装位，安装位浅蓝一亮一暗 ----------
  const ovOn = () => LIB.stage === 4 && LIB.plan?.mode === M && LIB.anim?.has("ov") && !LIB.installWide;
  const roomSpot = FIS.map((fi) => {
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.45), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false }));
    m.userData.ovOnly = true;
    g.add(m);
    g.position.set(SX - 0.2, FLOORS[fi] + 1.5, WZ + 0.012);
    world.add(g);
    g.userData.lib = [M];
    item(() => ovOn(), [M], g);
    ctx.ovSpot?.(g);
    return g;
  });
  const ovEbOld = item(() => ovOn() && isOld(), [M], X.tag(SIG, loc(`${RF} · 主控模块（8#）电控箱里`, "<b>①</b> W01P + 30W开关电源"), OV_EB, `${TG} tag-note`));
  const ovEbNew = item(() => ovOn() && isNew(), [M], X.tag(SIG, loc(`${RF} · 主控模块电控箱下面（新加飞奕箱）`, "<b>①</b> 飞奕标准箱 + W01P + 30W开关电源"), OV_EB, `${TG} tag-note`));
  const ovRooms = FIS.map((fi, k) => item(() => ovOn(), [M], X.tag(world, loc(`${ROOM(fi + 1)} · 后墙`, `<b>${k ? "③" : "②"}</b> 室内温度计 × 1`), [SX + 1.4, FLOORS[fi] + 1.9, WZ + 0.3], `${TG} tag-note`)));
  const guide = createGuide(ctx)
    .arrow(() => ovOn() && isOld(), ovEbOld, () => spotO.g, { glow: false })
    .arrow(() => ovOn() && isNew(), ovEbNew, () => box.spot, { glow: false });
  ovRooms.forEach((t, k) => guide.arrow(() => ovOn(), t, () => roomSpot[k], { glow: false }));
  const OV_STEP = (way) => ({ text: way === "new" ? "这一条要装 3 处：屋面主控模块电控箱下挂一个飞奕箱装 W01P，1F、2F 客房各装一台室内温度计" : "这一条要装 3 处：屋面主控模块电控箱里加一套 W01P，1F、2F 客房各装一台室内温度计",
    show: ["ov"], cam: "c2inst0", at: RF, doors: [], phase: "先看全楼：要装 3 处" });
  const ROOM_STEPS = [
    { text: "第 2、3 处｜先选温度计：两种都能用，点卡片或墙上的温度计选一种，再点卡上「确认」继续", show: [PICK_KEY, "r1", "r2"], cam: "c2pick", at: ROOM(1), doors: [], phase: "选室内温度计", cut: true, noCard: true },
    { text: "第 2、3 处｜1F、2F 客房：后墙离地 1.5 m 各装一台 4G温湿度（选的插电款），插 220V 插座（适配器转 24V）就能用", show: ["r1", "r1p", "r2", "r2p"], cam: "c2th", at: ROOM(1), doors: [], phase: "装温度计（1F、2F 各一台）" },
  ];
  const BAT_STEP = "1F、2F 客房：后墙离地 1.5 m 各装一台 4G低功耗温湿度（选的电池款），装上电池就能用，不用布线";

  const W_KEYS = ["rail", "w1", "w1p", "w1w", "ant"];
  const B_KEYS = [nm("b"), nm("i"), nm("p"), nm("w"), nm("a")];
  const R_KEYS = ["r1", "r1p", "r2", "r2p"];
  const plan = {
    v2: true,
    std18: true,
    ovKey: "ov",
    wide: "c2wide",
    tidy: true,
    upQuiet: true,
    blinkMore: () => [...box.blink(), ...sen.blink()], // ② 跟着一起闪：方式二箱里的件、选了电池款时的那两台
    mode: M,
    item: "主机",
    cloudAt: CLOUD2,
    pick: sensorPick((P, key) => useSensor(P, key, { batStep: BAT_STEP })),
    roles: {
      W01P: "接主控模块主控板的 485 口，读整组模块运行数据、按房间温度远程改出水温度；自带 4G 上云。方式一装进主控模块电控箱，方式二装在电控箱下新加的飞奕箱里",
      "30W开关电源": "导轨电源，220V 转 24V，只给同一台主机的 W01P 供电；每台主机一个，和 W01P 装在一起",
      "4G温湿度": "装在典型房间墙上，测实际温湿度，4G 直接上云。插电款插 220V 插座（适配器转 24V）；电池款不用插座、约 2 年换一次电池",
    },
    stages: {
      1: { say: "客房其实已经够凉，机组出水还是常年 7 ℃：屋面机组看不到房间温度，只能按最热天供冷。", keys: ["out7", "kw", "rfeel", "nosee"], doors: [], cam: "c2sec", quiet: true,
        tour: [{ label: "客房和屋面", cam: "c2sec", hold: 3.4 }, { label: "屋面机组", cam: "c2mods" }] },
      2: { say: "主控模块电控箱里的主控板自带 485 口，W01P 直接接；客房床头有 220V 插座。室内温度计两种都能用，看墙上的对比卡选。", keys: ["has485", "ebspot", "rsock1", "rsock2", "r1", "r2"], doors: ["ebox"], cam: "c2ebIn", quiet: true,
        tour: [{ label: "主控模块 · 485 口", cam: "c2ebIn", hold: 3.4 }, { label: "客房 · 温度计两种比一比", cam: "c2cmp" }] },
      3: { say: "一组模块算 1 台主机，主控模块电控箱里装 1 套 W01P + 30W开关电源；每个典型房间一台室内温度计（两种选一种）。", keys: [...W_KEYS, "wrule", "wrec", ...R_KEYS, "rrule", "rrec"], doors: ["ebox"], cam: "ebRec", quiet: true,
        tour: [{ label: "主控模块电控箱 · W01P", cam: "ebRec", hold: 3.6 }, { label: "客房 · 室内温度计", cam: "c2cmp" }] },
      4: { say: "一步一步装。", quiet: true, cloudScale: 1.6 },
      5: { say: FX_TABLE[2].why[0], keys: ["kw", "out7", "cloud", ...R_KEYS], doors: [], cam: "c2fx", fx: true, quiet: true, hideUplink: true, cloudScale: 1.4 },
      6: { say: "改主机台数、典型房间数：屋面上的模块组、楼里亮着温度计的客房跟着加减，清单跟着变。", keys: ["cloud", "r3", "r3p"], doors: ["ebox"], cam: "c2row", row: true, roomRow: true, quiet: true, cloudAt: groups.cloud, cloudScale: 1.6 },
    },
    ways: [
      { key: "old", name: "原有柜子里加装", steps: [
        OV_STEP("old"),
        { text: "第 1 处｜打开主控模块（8#）电控箱，下部卡导轨、挂上 W01P 和 30W开关电源，再接线：箱里原有端子排 220V → 电源 → 24V → W01P", show: ["rail", "w1", "w1p"], cam: "c2ebIn", at: RF, doors: ["ebox"], phase: "卡装 W01P + 30W开关电源，接电" },
        { text: "第 1 处｜接 485 线（绿）：W01P 底下 485 端子 → 主控板 485 口，读整组模块运行数据、改出水温度", show: ["w1w"], cam: "c2ebIn", at: RF, doors: ["ebox"], hand: true, phase: "接 485 线" },
        { text: "第 1 处｜电控箱顶装 4G 吸盘天线，天线线接到 W01P；通电后 W01P 指示灯亮", show: ["ant"], cam: "ebTop", at: RF, doors: ["ebox"], phase: "装 4G 天线，通电" },
        ...ROOM_STEPS,
        { text: "3 处都装好：W01P、两台室内温度计都经 4G 连到飞奕云平台，房间里凉不凉机组看得到", show: ["cloud"], cam: "c2up", at: "楼外 · 飞奕云平台", pt: CLOUD2, doors: [], phase: "通电上云" },
      ] },
      { key: "new", name: "新加飞奕箱", steps: [
        OV_STEP("new"),
        { text: "第 1 处｜主控模块电控箱正下方挨着挂一个飞奕标准箱（门上贴飞奕标）；一台主机一个", show: [nm("b")], cam: nm("hang"), at: RF, doors: [], phase: "挂飞奕箱" },
        { text: "第 1 处｜箱里导轨卡上 30W开关电源 + W01P，再接电：220V 从旁边电控箱引过来 → 电源 → 24V → W01P", show: [nm("i"), nm("p")], cam: nm("in"), at: RF, doors: [PRE], phase: "卡装 30W开关电源 + W01P，接电" },
        { text: "第 1 处｜拉 485 线（绿）：从电控箱主控板的 485 口穿过箱壁，接到飞奕箱里 W01P 底下的 485 端子", show: [nm("w")], cam: nm("485"), at: RF, doors: ["ebox", PRE], hand: true, phase: "拉 485 线" },
        { text: "第 1 处｜W01P 的天线线从箱子北边穿出去，接吸在模块端面上的 4G 吸盘天线；通电后指示灯亮", show: [nm("a")], cam: nm("ant"), at: RF, doors: [PRE], phase: "装 4G 天线，通电" },
        ...ROOM_STEPS,
        { text: "3 处都装好：飞奕箱里的 W01P、两台室内温度计都经 4G 连到飞奕云平台，房间里凉不凉机组看得到", show: ["cloud"], cam: "c2upb", at: "楼外 · 飞奕云平台", pt: CLOUD2, doors: [], phase: "通电上云" },
      ], stages: {
        2: { say: "主控板自带 485 口，W01P 接它就行；电控箱下面的模块端面上有位置挂飞奕箱。室内温度计两种都能用，看墙上的对比卡选。", keys: ["has485", nm("spot"), "rsock1", "rsock2", "r1", "r2"], doors: ["ebox"],
          tour: [{ label: "主控板 485 口", cam: "c2ebIn", hold: 3.2 }, { label: "下面 · 飞奕箱的位置", cam: nm("spot"), hold: 3.2 }, { label: "客房 · 温度计两种比一比", cam: "c2cmp" }] },
        3: { say: "每台主机一套：飞奕标准箱 + 30W开关电源 + W01P，挂在主控模块电控箱正下方；每个典型房间一台室内温度计（两种选一种）。", keys: [...B_KEYS, nm("rule"), ...R_KEYS, "rrule", "rrec"], doors: [PRE], cam: nm("rec"),
          tour: [{ label: "电控箱下 · 新加的飞奕箱", cam: nm("rec"), hold: 3.6 }, { label: "客房 · 室内温度计", cam: "c2cmp" }] },
        6: { say: "改主机台数、典型房间数：屋面上的模块组、楼里亮着温度计的客房跟着加减，清单跟着变。", doors: [] },
      }, fx: fx2.fxNew },
    ],
    fx: fx2.fx,
    calc: [
      { key: "chillers", label: "主机台数（一组模块算 1 台）", def: 1, min: 1, max: 20, cam: "c2row" },
      { key: "rooms", label: "典型房间数", def: 2, min: 1, max: 20, cam: "c2row" },
    ],
    bom: (v, way, pick) => [
      ...(way === "new" ? [["飞奕标准箱（外箱）", v.chillers, "每台主机一个（箱里装 30W开关电源 + W01P）"]] : []),
      ["W01P", v.chillers, "每台主机一个（一组模块算 1 台）"],
      ["30W开关电源", v.chillers, "每台主机一个（给 W01P 供电）"],
      [pick === "battery" ? "4G低功耗温湿度" : "4G温湿度", v.rooms, "每个典型房间装一个"],
    ],
  };

  // ---------- 每帧 ----------
  let T = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M;
    fx2.tick(dt, mode);
    box.tick(dt, mode);
    spotO.tick(dt);
    sen.tick(dt, mode);
    guide.tick(dt);
    if (on && LIB.handOn && !LIB.fx) {
      const k = (T % 1.6) / 0.8, u = k <= 1 ? k : 2 - k;
      if (isOld() && has("w1w")) W01.hand(u);
      if (isNew() && has(nm("w"))) box.hand(u);
    }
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
