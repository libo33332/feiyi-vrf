// 方案库 · 水冷机组 · 小投资 · 序号 1「单控主机 + 天气预报」（原文 5%*50%：W01P 每台主机一个）。A 楼 B1，方案号 4。
// 这一条是「画面为主」的样板（v2，2026-11-09 用户认可的做法），做别的条照这里写：
//   - 严格照索引：只装原文写的产品；无关的东西虚化（region 列出这条要留的原有设备区域）。
//   - 右侧只留一句话（stages[n].say），过程都放在三维里：keys 是这一块出现的东西（共用的在 lib-a.js，本条自己的在下面用 item() 加），
//     doors 开着门的柜子（c1 / c2 = 1#、2# 主机控制柜），cam 镜头名（VIEW 里按要框的东西自动取景，CAM 里是写死的坐标）。
//   - ④ 安装：steps 每一步 show 的东西按时间长出来（anim 登记过的）或直接出现；前面几步的直接摆好。
//   - ⑤ 效果：fx: true 时 LIB.fxT 从 0 开始计时，dur 秒放完（LIB.fxDone），本条的 tick 按 fxT 安排动画；fx.screen 改主机门上屏幕，fx.kw 改功率牌。
//   - ⑥ 配套：calc 是填的数，bom 出清单；row: true 时机房里的主机按台数加减（lib-row.js）。
// 并行开发：一个窗口只改自己那条的 plans/aN.js；lib-a.js、plan-library.js、main.js 是共用的，要改先说。
// 数字（出水 7 → 8 ℃、功率 168 → 160 kW）都是教学示意，不是实测。
// 两种装法（2026-11-13 用户清单，照第 3、4 条的 ways，plan-library.js 切换，当前装法在 LIB.way）：
//   方式一 old「原有柜子里加装」：W01P + 30W开关电源装进每台主机自己的控制柜（原来做的那套，不改）。
//   方式二 new「新加飞奕箱」：每台主机控制柜旁边各挂一个飞奕标准箱（门上贴飞奕标），箱里 30W开关电源 × 1 + W01P × 1，
//     220V、485 各从自己那台主机控制柜引，箱顶一根 4G 天线；原有主机控制柜里不装我们的东西，只走线。三维件在 a1-box.js。
//     （11-13 下午用户返工：原来两台 W01P 挤在 1# 旁边一个箱子里——「上面都已经标注了一台主机对应一台……注意细节！」「而且没有体现连接线路」）
//   南向通讯 4G；用户交互：飞奕云平台 + 小程序（飞奕的管理平台和小程序，一起交付，⑤ 配套清单最后两行）。
import { mountRow } from "../lib-row.js";
import { mountBoxes } from "./a1-box.js";

export const META = { mode: 4, name: "水冷机组 · 单控主机 + 天气预报", products: ["W01P", "30W开关电源"] }; // 30W开关电源：每台主机一个，给 W01P 供电（方式一装在主机控制柜里，方式二装在这台主机的飞奕箱里；11-12、11-13 用户定）

export default function planA1(ctx) {
  const { X, LIB, item, c1, CLOUDV, SIG, W01, V, cabBox, ptBox, union, chlBox, sprite, drawWeather, link, ORANGE, VIEW, KW_AT } = ctx;
  const M = META.mode;
  const isOld = () => LIB.way !== "new", isNew = () => LIB.way === "new"; // 方式一「原有柜子里加装」/ 方式二「新加飞奕箱」
  // ---------- 本条自己的三维 ----------
  // 天气卡片：① 今天（原本状态），⑤ 明天（云平台拿到的天气预报）
  const wxToday = sprite(drawWeather("今天 · 室外", "26 ℃", "多云 · 不算热"), 0.8, 0.28);
  SIG.add(wxToday);
  item("wxToday", [M], wxToday);
  const wxTmr = sprite(drawWeather("天气预报 · 明天", "26 ℃", "多云 · 比最热天凉快"), 0.8, 0.28);
  SIG.add(wxTmr);
  item(() => LIB.fx && LIB.fxT > 0.02, [M], wxTmr);
  // 柜子局部 [x, y, z] → 世界：x → 往北（-z）、z → 往东（+x）
  const CLOUD1 = V(c1, [-0.35, 1.25, 0.75]); // 本条的云：1# 主机控制柜东边上方（方式二正好在飞奕箱上方）
  wxTmr.position.set(...V(c1, [-1.15, 1.0, 1.15])); // 云的南边（画面左边）
  wxToday.position.set(...V(c1, [-1.3, 0.45, 1.0])); // 往南、往下挪，不和柜顶的「出水 7 ℃」牌叠（11-09 走查 p01-1）
  const WXV = wxTmr.position.clone();
  // ⑤ 时间线：0～0.4 秒天气卡片弹出 → 0.5～1.8 秒橙色飞线 天气 → 云平台 → 1.6～2.9 秒 云平台 → W01P（方式一 1# 主机柜顶天线，方式二飞奕箱顶天线）
  //   → 2.6 秒起指令牌、2.6～3.4 秒 485 光点 W01P → 主控板 → 3.4 秒放完（屏幕、功率变）
  const wxLink = link(SIG, WXV, CLOUDV, { color: ORANGE, lift: 0.35, dots: 3, speed: 0.7, opacity: 0.95, near: 0.035, far: 0.13 });
  const down = link(SIG, CLOUDV, W01[0].ctl.antennaTip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 });
  const CMD_AT = [0, c1.h + 1.0, c1.d / 2 + 0.05]; // 柜顶再往上，功率牌在它下面（11-09 走查 p01-5：原来在 h + 0.5，压住功率牌左半）
  item(() => LIB.fx && LIB.fxT > 2.6 && isOld(), [M], X.tag(c1.g, `W01P → 主控板：出水设定 <b>7 → 8 ℃</b>`, CMD_AT, "tag tag-main tag-lib tag-cmd"));
  item(() => LIB.fx && LIB.fxT > 2.6 && isNew(), [M], X.tag(c1.g, `飞奕箱 W01P → 485 → 主控板：出水设定 <b>7 → 8 ℃</b>`, CMD_AT, "tag tag-main tag-lib tag-cmd"));
  const row = mountRow(ctx, { modes: [M], inCab: isOld }); // 方式二：复制的主机柜里不放 W01P（W01P 在飞奕箱里）
  const box = mountBoxes(ctx, { M, isNew });
  const { FB1, FB2 } = box;

  // ---------- 镜头（自动取景：box 要框住的东西，dir 从哪个方向看） ----------
  VIEW.chl1 = () => ({ box: union(chlBox(0), cabBox(c1, 0.3), ptBox(wxToday.position.toArray(), 0.45)), dir: [1, 0.42, 0.62] });
  VIEW.fx1 = () => ({ box: union(cabBox(c1, 0.3), ptBox(CLOUD1, 0.4), ptBox(wxTmr.position.toArray(), 0.42), ptBox(KW_AT, 0.2), ptBox(V(c1, CMD_AT), 0.2)), dir: [1, 0.28, 0.42] });
  VIEW.fx1b = () => ({ box: union(cabBox(c1, 0.3), cabBox(FB1, 0.45), ptBox(CLOUD1, 0.4), ptBox(wxTmr.position.toArray(), 0.42), ptBox(KW_AT, 0.2), ptBox(V(c1, CMD_AT), 0.2)), dir: [1, 0.28, 0.42] });
  VIEW.up1 = () => ({ box: union(cabBox(c1, 0.3), cabBox(ctx.c2, 0.3), ptBox(CLOUD1, 0.55)), dir: [0.7, 0.6, 1] });
  VIEW.up1b = () => ({ box: union(cabBox(c1, 0.3), cabBox(ctx.c2, 0.3), cabBox(FB1, 0.55), cabBox(FB2, 0.55), ptBox(CLOUD1, 0.55)), dir: [0.7, 0.6, 1] }); // 方式二：两个飞奕箱顶的天线都连云
  VIEW.row = row.view;

  const plan = {
    v2: true,
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: "主机",
    cloudAt: CLOUD1,
    roles: {
      W01P: "接主机控制板 485 口，读运行数据、远程改出水温度；自带 4G 上云。每台主机一个：方式一装在主机自己的控制柜里，方式二装在这台主机旁边新加的飞奕箱里",
      "30W开关电源": "导轨电源，220V 转 24V，只给同一台主机的 W01P 供电。每台主机一个：方式一装在主机控制柜里 W01P 旁边的空位，方式二装在这台主机的飞奕箱里",
    },
    // stages 是方式一的（原来那套）；方式二在 ways[1].stages 里按块覆盖
    stages: {
      1: { say: "今天 26 ℃ 不热，出水温度还是常年 7 ℃，冷量供多了。", keys: ["wxToday", "out7", "kw"], doors: [], cam: "chl1", quiet: true },
      2: { say: "主机控制板自带 485 通讯口，W01P 直接接它，不用改主机。", keys: ["has485"], doors: ["c1"], cam: "in1" },
      3: { say: "每台主机一套 W01P + 30W开关电源，装在主机自己的控制柜里。", keys: ["rail1", "w1", "w1w", "ant1", "rail2", "w2", "w2w", "ant2", "rule", "rec"], doors: ["c1", "c2"], cam: "rec1", quiet: true }, // quiet：收起主机名、柜子「点击开门」牌（11-09 走查 p01-3）
      4: { say: "跟着中上方「下一步」一步步装。" },
      5: { say: "天气预报 → 云平台 → W01P 改出水温度 → 主机少出力。", keys: ["kw", "cloud"], doors: [], cam: "fx1", fx: true, quiet: true },
      6: { say: "点 − / + 改主机台数，机房里的主机跟着加减，清单跟着变。", keys: ["cloud"], doors: ["c1", "c2"], cam: "row", row: true, quiet: true, hideUplink: true, cloudAt: row.cloud, cloudScale: 1.6 },
    },
    ways: [
      { key: "old", name: "原有柜子里加装", steps: [
        { text: "打开 1# 主机控制柜，在主控板右边装一段导轨", show: ["rail1"], cam: "in1", doors: ["c1"] },
        { text: "W01P 卡上导轨，旁边的空位装一个 30W开关电源（每台主机一套）", show: ["w1"], cam: "in1", doors: ["c1"] },
        { text: "接 485 通讯线（绿）：W01P 底下的 RTU 口 → 沿右边往上、走顶上线槽 → 从左边竖线槽下来 → 主控板 485 口", show: ["w1w"], cam: "in1w", doors: ["c1"], hand: true },
        { text: "柜顶装 4G 吸盘天线，天线线接到 W01P；30W开关电源给 W01P 接上 24V，指示灯亮", show: ["ant1"], cam: "top1", doors: ["c1"] },
        { text: "2# 主机同样装一套：导轨、W01P + 30W开关电源、485 线、4G 天线", show: ["rail2", "w2", "w2w", "ant2"], cam: "in2", doors: ["c1", "c2"] },
        { text: "通电上云：两台 W01P 经 4G 把主机运行数据送到飞奕云平台", show: ["cloud"], cam: "up1", doors: ["c1", "c2"] },
      ] },
      { key: "new", name: "新加飞奕箱", steps: [
        { text: "1# 主机控制柜旁边挂一个飞奕标准箱（门上贴飞奕标），和原有柜子挨着、排成一排；一台主机一个箱子，原有主机控制柜里不装我们的东西", show: ["fyb1"], cam: "fybox", doors: [] },
        { text: "打开飞奕箱，导轨上卡 30W开关电源 × 1 + W01P × 1（这台主机专用）", show: ["fyi1"], cam: "fyin", doors: ["fy1"] },
        { text: "接电：220V 护套线从旁边 1# 主机控制柜引来，进箱底，分出棕（L）、蓝（N）接 30W开关电源进线；30W 出红（+）、黑（−）接 W01P 的 DC24V", show: ["fyp1"], cam: "fyin", doors: ["fy1"] },
        // 485 分两步看：主机控制柜的门合页在南边，开着正好挡在飞奕箱前面，柜里、箱里没法一个镜头看全
        { text: "拉 485 线：1# 主机控制柜主控板的 485 口出一根绿线，沿柜里中间的线槽走到南侧板，穿过侧板进旁边的飞奕箱", show: ["fyw1"], cam: "fy485a", doors: ["c1"], hand: true },
        { text: "箱里：绿线沿箱顶下面过来、贴着 W01P 南边下去，接 W01P 底下的 RTU 口（485）", show: ["fyv1"], cam: "fyin", doors: ["fy1"] },
        { text: "W01P 的天线口接一根细黑线，贴着安装板从箱顶穿出去，接 4G 吸盘天线；通电后指示灯亮", show: ["fya1"], cam: "fyant", doors: ["fy1"] },
        { text: "2# 主机同样一套：控制柜旁边挂飞奕箱，30W开关电源 + W01P、220V、485 线、4G 天线", show: ["fyb2", "fyi2", "fyp2", "fyw2", "fyv2", "fya2"], cam: "fy2", doors: ["fy2"] },
        { text: "通电上云：两个飞奕箱里的 W01P 经 4G 把主机运行数据送到飞奕云平台", show: ["cloud"], cam: "up1b", doors: [] },
      ], stages: {
        2: { say: "主机控制板自带 485 通讯口，W01P 接它就行，不用改主机；每台主机控制柜旁边都有位置挂一个飞奕箱，柜里有 220V 可以引。", keys: ["has485", "fyspot"], doors: ["c1"],
          tour: [{ label: "主机 485 口", cam: "in1", hold: 3.2 }, { label: "旁边 · 飞奕箱的位置", cam: "fyspot" }] },
        // 讲解词压成一行：首页嵌着框窄，两行时讲解条变高，三维剩下的地方太小
        3: { say: "每台主机一套：飞奕箱 × 1 + 30W开关电源 × 1 + W01P × 1，箱子挂在自己那台主机控制柜旁边。",
          keys: ["fyb1", "fyi1", "fyp1", "fyw1", "fyv1", "fya1", "fyb2", "fyi2", "fyp2", "fyw2", "fyv2", "fya2"], doors: ["fy1", "fy2"], cam: "fyall",
          tour: [{ label: "两台主机 · 各一个飞奕箱", cam: "fyall", hold: 3.6 }, { label: "1# 主机的飞奕箱", cam: "fyrec", hold: 3.6 }, { label: "原有主机控制柜 · 只走线", cam: "fyc1" }] }, // 1# 主机控制柜的门跟着站开关（a1-box.js 的 tick）
        5: { say: "天气预报 → 云平台 → 1# 飞奕箱里的 W01P → 485 → 主控板改出水温度 → 主机少出力。", cam: "fx1b" },
        6: { say: "点 − / + 改主机台数，机房里的主机跟着加减，每台主机旁边一个飞奕箱（30W开关电源 + W01P），清单跟着变。", doors: [] },
      }, fx: { text: "云平台拿到天气预报（明天 26 ℃ 多云）→ 下发给 1# 飞奕箱里的 W01P → W01P 经 485 把 1# 主机出水温度从 7 ℃ 调到 8 ℃" } },
    ],
    fx: { text: "云平台拿到天气预报（明天 26 ℃ 多云）→ 下发给 W01P → W01P 经 485 把 1# 主机出水温度从 7 ℃ 调到 8 ℃", wx: "", kw: ["168 kW", "160 kW ↓ 约 5%"], dur: 3.4, screen: { out: "8.0 ℃", load: "57 %", hi: true } },
    calc: [{ key: "chillers", label: "主机台数", def: 2, min: 1, max: 8 }],
    // 11-12：原来的「开关电源 50W」换成 30W开关电源；11-13：方式二每台主机一个飞奕箱（30W开关电源 + W01P）；两种装法最后都加飞奕云平台、小程序（一起交付，不是产品库型号）
    bom: (v, way) => [
      ...(way === "new"
        ? [["标准箱", v.chillers, "每台主机一个"], ["30W开关电源", v.chillers, "每台主机一个"], ["W01P", v.chillers, "每台主机一个"]]
        : [["W01P", v.chillers, "每台主机一个"], ["30W开关电源", v.chillers, "每台主机一个（给 W01P 供电）"]]),
      ["飞奕云平台", 1, "飞奕管理平台，一起交付"],
      ["小程序", 1, "飞奕小程序，一起交付"],
    ],
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  let T = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M;
    const fx = on && LIB.fx;
    wxLink(dt, fx && LIB.fxT > 0.5 && LIB.fxT < 1.8 ? 1 : 0, X.camera);
    down(dt, fx && isOld() && LIB.fxT > 1.6 && LIB.fxT < 2.9 ? 1 : 0, X.camera);
    { const k = Math.min(1, LIB.fxT / 0.4), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; wxTmr.scale.set(0.8 * e, 0.28 * e, 1); } // 天气卡片弹出
    // 485 通讯光点（方式一 1# 主机）：安装第 3 步线接好以后来回跑；⑤ 2.6～3.4 秒 W01P → 主控板
    let u = null;
    if (on && isOld() && LIB.handOn) {
      const k = (T % 1.6) / 0.8;
      u = k <= 1 ? k : 2 - k;
    }
    if (fx && isOld() && LIB.fxT > 2.6 && LIB.fxT < 3.4) u = 1 - (LIB.fxT - 2.6) / 0.8;
    if (u !== null) W01[0].hand(u);
    box.tick(dt, mode, { fx, fxT: LIB.fxT }); // 方式二：飞奕箱（不是方式二时它自己收掉）
    row.tick(dt, mode);
  }
  return { plan, tick, region: ["chillers"] };
}
