// 方案库 · 风冷热泵 · 小投资 · 第 1 条「单控主机 + 天气预报」（原文第 88 行，5%*50%：W01P 每台主机一个；30W开关电源 每台主机一个）。网址 ?lib=1，方案号 7。
// 2026-11-18 晚照 01 第 1 条（plans/a1.js + a1-fx.js + a1-box.js，11-18 定型）改：两种装法、② 推荐产品忽闪、③ 点着翻的 6 步（plans/c1-fx.js）、
//   ④ 总览「要装 1 处」+「第 1 处｜」+ 卡导轨 +「1 处装好」上云、牌子先写在哪（plans/loc-tag.js）、云挪到楼外。
// 屋面 8 台模块并成一组 = 1 台主机（11-12 大脑定：W01P 手册「1 组机组、最多 10 台同型号主机」），8# 是主控模块，东端电控箱里的主控板带 485 口：
//   方式一 old「原有柜子里加装」：W01P + 30W开关电源装进这个电控箱（lib-ac.js 的 W01，步骤键 rail / w1 / w1p / w1w / ant）；
//   方式二 new「新加飞奕箱」：电控箱正下方挨着挂一个飞奕标准箱，箱里 30W开关电源 + W01P，220V、485 从电控箱引过来（plans/c12-box.js，步骤键 c1b…）。
// 南向通讯 4G；用户交互：飞奕云平台 + 小程序（首页这条的交付清单没列，3D 清单也不列，见回报待定）。
// 云：楼东墙（x 8.4）外、比屋面高 2 m（11-18 标准：云放楼外、比室外地坪高，别让人以为是加装的设备；原来在屋面上方、楼的范围里）。
// 数字（26 ℃、出水 7 → 8 ℃、功率 120 → 114 kW）都是教学示意，不是实测。
import { THREE } from "../kit/exhibit-kit.js";
import { mountGroups } from "../lib-rows.js";
import { FX_TABLE } from "../plan-fx-table.js";
import { createGuide } from "../fx-guide.js";
import { loc, RF } from "./loc-tag.js";
import { mountBox, ebSpot } from "./c12-box.js";
import { mountFx1 } from "./c1-fx.js";

export const META = { mode: 7, name: "风冷热泵 · 单控主机 + 天气预报", products: ["W01P", "30W开关电源"] };

export default function planC1(ctx) {
  const { X, LIB, item, ROOF, SIG, W01, EB, V, VIEW, ptBox, union, ebBox, modsBox, sprite, drawWeather, TG, has } = ctx;
  const M = META.mode, PRE = "c1b";
  const isOld = () => LIB.way !== "new", isNew = () => LIB.way === "new";
  const nm = (k) => `${PRE}${k}`;
  const X1 = ctx.X1 ?? 8.4;
  const CLOUD1 = [X1 + 1.6, ROOF + 2.0, 0.6];
  const S_DIR = [0.28, 0.5, 1]; // 全局从南边、略偏东、高处看整片屋面（设备都在屋面上，镜头在屋面以上，不隔楼板）
  // 天气卡片：① 今天（原本状态），③ 明天（云平台拿到的天气预报；放完 / 全显示时在电控箱东南上方）
  const WX = [2.0, 0.7];
  const wxToday = sprite(drawWeather("今天 · 室外", "26 ℃", "多云 · 不算热"), ...WX);
  const wxTmr = sprite(drawWeather("天气预报 · 明天", "26 ℃", "多云 · 比最热天凉快"), ...WX);
  SIG.add(wxToday, wxTmr);
  wxToday.position.set(3.2, ROOF + 3.0, 1.8);
  wxTmr.position.set(3.2, ROOF + 3.0, 1.8);
  item("wxToday", [M], wxToday);
  item(() => LIB.fx && LIB.fxT > 0.02, [M], wxTmr);
  const groups = mountGroups(ctx, { modes: [M], count: () => LIB.qty?.chillers ?? 1, inBox: isNew, cloudOut: true, fyBox: () => ({ g: box.FB.g, tip: box.tip }) }); // cloudOut：⑤ 的云在楼外；fyBox：⑤ 复制的模块组方式二也各带一个飞奕箱（lib-rows.js）
  const box = mountBox(ctx, { M, isNew, pre: PRE });
  const spotO = ebSpot(ctx, { M, isOld });
  const fx1 = mountFx1(ctx, { M, isOld, isNew, box, CLOUD1, wxTmr, S_DIR, pre: PRE });

  // ---------- 镜头 ----------
  const wxBox = (s, r = 0.6) => ptBox(s.position.toArray(), r);
  VIEW.c1before = () => ({ box: union(modsBox(), ebBox(0.3), wxBox(wxToday)), dir: [0.45, 0.45, 1] });
  VIEW.c1up = () => ({ box: union(ebBox(0.4), modsBox(), ptBox(CLOUD1, 0.7)), dir: S_DIR }); // ④ 最后「1 处装好」上云：屋面这组 + 楼外的云
  VIEW.c1upb = () => ({ box: union(box.ebAndBox(), modsBox(), ptBox(CLOUD1, 0.7)), dir: S_DIR });
  VIEW.c1row = groups.view;
  VIEW.c1ebIn = () => ({ box: ebBox(0.05), dir: [1, 0.2, 0.35], pad: 1.15 }); // ④ 方式一卡装、接 485：拉近到电控箱里（共用的 eb 留着半台模块，产品太小）
  VIEW.c1wide = () => ({ box: union(modsBox(), ebBox(0.3), ptBox(CLOUD1, 0.7)), dir: S_DIR });
  // ④ 第 1 步总览：整组模块 + 电控箱（方式二连旁边的预留位）+ 编号牌
  const OV_AT = V(EB, [0.0, 1.05, 0.2]);
  VIEW.c1inst0 = () => ({ box: union(modsBox(), ebBox(0.3), box.ebAndBox(), ptBox(OV_AT, 0.3)), dir: [0.55, 0.55, 1] });

  // ---------- ④ 总览「要装 1 处」：编号牌做成气泡指着安装位（方式一电控箱里的导轨那截、方式二电控箱下面的预留位），安装位浅蓝一亮一暗，不闪原有电控箱 ----------
  const ovOn = () => LIB.stage === 4 && LIB.plan?.mode === M && LIB.anim?.has("ov") && !LIB.installWide;
  const ovOld = item(() => ovOn() && isOld(), [M], X.tag(SIG, loc(`${RF} · 主控模块（8#）电控箱里`, "<b>①</b> W01P + 30W开关电源"), OV_AT, `${TG} tag-note`));
  const ovNew = item(() => ovOn() && isNew(), [M], X.tag(SIG, loc(`${RF} · 主控模块电控箱下面（新加飞奕箱）`, "<b>①</b> 飞奕标准箱 + W01P + 30W开关电源"), OV_AT, `${TG} tag-note`));
  const guide = createGuide(ctx)
    .arrow(() => ovOn() && isOld(), ovOld, () => spotO.g, { glow: false })
    .arrow(() => ovOn() && isNew(), ovNew, () => box.spot, { glow: false });
  const OV_STEP = (way) => ({ text: way === "new" ? "这一条要装 1 处：屋面主控模块电控箱下面挂一个飞奕箱，里面装 W01P + 30W开关电源" : "这一条要装 1 处：屋面主控模块（8#）电控箱里加一套 W01P + 30W开关电源",
    show: ["ov"], cam: "c1inst0", at: RF, doors: [], phase: "先看全局：要装 1 处" });
  const siteStep = (st) => ({ ...st, text: `第 1 处｜${st.text}` }); // 全角竖线：plan-library.js 安装进度卡的正则只认全角

  const W_KEYS = ["rail", "w1", "w1p", "w1w", "ant"];
  const B_KEYS = [nm("b"), nm("i"), nm("p"), nm("w"), nm("a")];
  const plan = {
    v2: true,
    std18: true, // 照 01 小投资四条（11-18 定型）的通用件（lib-ac.js）
    ovKey: "ov",
    wide: "c1wide",
    tidy: true,
    upQuiet: true,
    blinkMore: () => box.blink(), // ② 跟着一起闪：方式二飞奕箱里的 30W开关电源、W01P（方式一的是产品件，roles 里就有）
    mode: M,
    item: "主机",
    cloudAt: CLOUD1,
    roles: {
      W01P: "接主控模块主控板的 485 口，读整组模块运行数据、远程改出水温度；自带 4G 上云。每台主机一个：方式一装进主控模块电控箱，方式二装在电控箱下面新加的飞奕箱里",
      "30W开关电源": "导轨电源，220V 转 24V，只给同一台主机的 W01P 供电（只供电、不通讯）；每台主机一个，和 W01P 装在一起",
    },
    stages: {
      1: { say: "今天室外 26 ℃，不热；风冷模块机组出水还是常年 7 ℃，冷量供多了。", keys: ["wxToday", "out7", "kw"], doors: [], cam: "c1before", quiet: true },
      2: { say: "8 台模块并成一组，主控模块（8#）电控箱里的主控板自带 485 通讯口：W01P 直接接它，不用改主机；箱子下部导轨还空着。", keys: ["has485", "ebspot"], doors: ["ebox"], cam: "eb", quiet: true },
      3: { say: "8 台模块一组算 1 台主机：主控模块电控箱里装 1 套 W01P + 30W开关电源，W01P 接主控板 485 口，自带 4G 上云。", keys: [...W_KEYS, "wrule", "wrec"], doors: ["ebox"], cam: "ebRec", quiet: true },
      4: { say: "一步一步装。", quiet: true },
      5: { say: FX_TABLE[1].why[0], keys: ["kw", "out7", "cloud"], doors: [], cam: "c1fx", fx: true, quiet: true, hideUplink: true },
      6: { say: "改主机台数（一组模块算 1 台），屋面上的模块组跟着加减，清单跟着变。", keys: ["cloud"], doors: ["ebox"], cam: "c1row", row: true, quiet: true, cloudAt: groups.cloud, cloudScale: 1.4 },
    },
    ways: [
      { key: "old", name: "原有柜子里加装", steps: [
        OV_STEP("old"),
        // 照 01 第 1 条：卡导轨、挂 W01P + 30W开关电源、接电并成一步（先卡好、再一根根接线，lib-ac.js 的 sharedTick）
        siteStep({ text: "打开主控模块（8#）电控箱，下部卡导轨、挂上 W01P 和 30W开关电源，再接线：箱里原有端子排 220V → 电源 → 24V → W01P", show: ["rail", "w1", "w1p"], cam: "c1ebIn", at: RF, doors: ["ebox"], phase: "卡装 W01P + 30W开关电源，接电" }),
        siteStep({ text: "接 485 线（绿）：W01P 底下 485 端子 → 主控板 485 口，读整组模块运行数据、改出水温度", show: ["w1w"], cam: "c1ebIn", at: RF, doors: ["ebox"], hand: true, phase: "接 485 线" }),
        siteStep({ text: "电控箱顶装 4G 吸盘天线，天线线接到 W01P；通电后 W01P 指示灯亮", show: ["ant"], cam: "ebTop", at: RF, doors: ["ebox"], phase: "装 4G 天线，通电" }),
        { text: "1 处装好：关上箱门，W01P 经 4G 连到飞奕云平台，机组出水跟着天气自动调", show: ["cloud"], cam: "c1up", at: "楼外 · 飞奕云平台", pt: CLOUD1, doors: [], phase: "通电上云" },
      ] },
      { key: "new", name: "新加飞奕箱", steps: [
        OV_STEP("new"),
        siteStep({ text: "主控模块电控箱正下方挨着挂一个飞奕标准箱（门上贴飞奕标）；一台主机一个", show: [nm("b")], cam: nm("hang"), at: RF, doors: [], phase: "挂飞奕箱" }),
        siteStep({ text: "箱里导轨卡上 30W开关电源 + W01P，再接电：220V 从旁边电控箱引过来 → 电源 → 24V → W01P", show: [nm("i"), nm("p")], cam: nm("in"), at: RF, doors: [PRE], phase: "卡装 30W开关电源 + W01P，接电" }),
        siteStep({ text: "拉 485 线（绿）：从电控箱主控板的 485 口穿过箱壁，接到飞奕箱里 W01P 底下的 485 端子", show: [nm("w")], cam: nm("485"), at: RF, doors: ["ebox", PRE], hand: true, phase: "拉 485 线" }),
        siteStep({ text: "W01P 的天线线从箱子北边穿出去，接吸在模块端面上的 4G 吸盘天线；通电后指示灯亮", show: [nm("a")], cam: nm("ant"), at: RF, doors: [PRE], phase: "装 4G 天线，通电" }),
        { text: "1 处装好：飞奕箱里的 W01P 经 4G 连到飞奕云平台，机组出水跟着天气自动调", show: ["cloud"], cam: "c1upb", at: "楼外 · 飞奕云平台", pt: CLOUD1, doors: [], phase: "通电上云" },
      ], stages: {
        2: { say: "主控板自带 485 口，W01P 接它就行，不用改主机；电控箱下面的模块端面上有位置挂飞奕箱，箱里有 220V 可引。", keys: ["has485", nm("spot")], doors: ["ebox"],
          tour: [{ label: "主控板 485 口", cam: "eb", hold: 3.2 }, { label: "下面 · 飞奕箱的位置", cam: nm("spot") }] },
        3: { say: "每台主机一套：飞奕标准箱 × 1 + 30W开关电源 × 1 + W01P × 1，箱子挂在主控模块电控箱正下方。", keys: [...B_KEYS, nm("rule")], doors: [PRE], cam: nm("rec"),
          tour: [{ label: "电控箱下 · 新加的飞奕箱", cam: nm("rec"), hold: 3.6 }, { label: "箱里 · 30W开关电源 + W01P", cam: nm("in") }] },
        6: { say: "改主机台数（一组模块算 1 台），屋面上的模块组跟着加减，清单跟着变。", doors: [] },
      }, fx: fx1.fxNew },
    ],
    fx: fx1.fx,
    calc: [{ key: "chillers", label: "主机台数（一组模块算 1 台）", def: 1, min: 1, max: 20, cam: "c1row" }],
    bom: (v, way) => way === "new"
      ? [["飞奕标准箱（外箱）", v.chillers, "每台主机一个（箱里装 30W开关电源 + W01P）"], ["W01P", v.chillers, "每台主机一个（一组模块算 1 台）"], ["30W开关电源", v.chillers, "每台主机一个（给 W01P 供电）"]]
      : [["W01P", v.chillers, "每台主机一个（一组模块算 1 台）"], ["30W开关电源", v.chillers, "每台主机一个（给 W01P 供电）"]],
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  let T = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M;
    fx1.tick(dt, mode);
    box.tick(dt, mode);
    spotO.tick(dt);
    guide.tick(dt);
    // 485 通讯光点：安装接 485 那一步线接好以后来回跑（③ 的光点在 c1-fx.js）
    if (on && LIB.handOn && !LIB.fx) {
      const k = (T % 1.6) / 0.8, u = k <= 1 ? k : 2 - k;
      if (isOld() && has("w1w")) W01.hand(u);
      if (isNew() && has(nm("w"))) box.hand(u);
    }
    groups.tick(dt, mode);
  }
  return { plan, tick, region: ["mods"] };
}
