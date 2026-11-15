// 方案库 · 风冷热泵 · 小投资 · 第 1 条「单控主机 + 天气预报」（原文第 88 行，5%*50%：W01P 每台主机一个）。网址 ?lib=1，方案号 7。
// 照 01 的 plans/a1.js 写（画面为主 v2）。只装原文这一样：W01P。屋面 8 台模块并成一组 = 1 台主机（11-12 大脑定），W01P × 1 装在主控模块（8#）的电控箱里，接主控板 485 口。
// 故事：① 今天 26 ℃ 不热，机组出水还是常年 7 ℃ → ④ 预设：主控板自带 485 口，不用改主机；再一步步装：导轨 → W01P + 30W开关电源 → 485 线 → 箱顶天线、接电 → 上云 →
//   ② 推荐产品：电控箱里装好的样子 → ③ 节能效益：云平台拿到明天的天气预报 → 下发给 W01P → 485 进主控板 → 出水 7 → 8 ℃、机组少出力（约省 5%）→
//   ⑤ 配套数量：主机台数，屋面东边加减模块组（lib-rows.js）。
// 数字（26 ℃、出水 7 → 8 ℃、功率 120 → 114 kW）都是教学示意，不是实测。
import { mountGroups } from "../lib-rows.js";

export const META = { mode: 7, name: "风冷热泵 · 单控主机 + 天气预报", products: ["W01P", "30W开关电源"] };

export default function planC1(ctx) {
  const { X, LIB, item, world, ROOF, SIG, CLOUDV, W01, EB, V, VIEW, ptBox, union, ebBox, modsBox, sprite, drawWeather, link, ORANGE, TG, has } = ctx;
  const M = META.mode;
  const CLOUD1 = [3.4, ROOF + 4.1, 1.9]; // 本条的云：主控模块电控箱东边上方（高出模块顶，不压模块）
  // 天气卡片：① 今天（原本状态），③ 明天（云平台拿到的天气预报）
  const WX = [2.0, 0.7]; // 天气卡片宽、高（米）
  const wxToday = sprite(drawWeather("今天 · 室外", "26 ℃", "多云 · 不算热"), ...WX);
  const wxTmr = sprite(drawWeather("天气预报 · 明天", "26 ℃", "多云 · 比最热天凉快"), ...WX);
  SIG.add(wxToday, wxTmr);
  wxToday.position.set(3.2, ROOF + 3.0, 1.8); // 主控模块东南边上方
  wxTmr.position.set(5.2, ROOF + 3.0, 2.2); // 云的东边（画面右边）
  item("wxToday", [M], wxToday);
  item(() => LIB.fx && LIB.fxT > 0.02, [M], wxTmr);
  // ③ 时间线：0～0.4 天气卡片弹出 → 0.5～1.8 橙色飞线 天气 → 云平台 → 1.6～2.9 云平台 → W01P（电控箱顶天线）→ 2.6 指令牌、2.6～3.4 485 光点 W01P → 主控板 → 3.4 放完
  const wxLink = link(SIG, wxTmr.position.clone(), CLOUDV, { color: ORANGE, lift: 0.35, dots: 3, speed: 0.7, opacity: 0.95, near: 0.035, far: 0.13 });
  const down = link(SIG, CLOUDV, W01.antTip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 });
  const CMD_AT = [0.0, 0.75, 0.2]; // 电控箱局部：箱顶天线上方
  item(() => LIB.fx && LIB.fxT > 2.6, [M], X.tag(EB, "W01P → 主控板：出水设定 <b>7 → 8 ℃</b>", CMD_AT, `${TG} tag-cmd`));
  item(() => LIB.fx && LIB.fxT > 0.4 && LIB.fxT < 2.9, [M], X.tag(SIG, "云平台：明天不热 → 出水温度可以调高", [CLOUD1[0], CLOUD1[1] + 0.7, CLOUD1[2]], `${TG} tag-cmd`));
  const groups = mountGroups(ctx, { modes: [M], count: () => LIB.qty?.chillers ?? 1 });

  // ---------- 镜头 ----------
  const wxBox = (s, r = 0.6) => ptBox(s.position.toArray(), r);
  VIEW.c1before = () => ({ box: union(modsBox(), ebBox(0.3), wxBox(wxToday)), dir: [0.55, 0.55, 1] });
  VIEW.c1fx = () => ({ box: union(ebBox(0.9), ptBox(CLOUD1, 0.6), wxBox(wxTmr), ptBox(ctx.MODS_C.map((v, i) => v + [1.2, -0.2, 2.6][i]), 0.5)), dir: [0.75, 0.35, 1] });
  VIEW.c1up = () => ({ box: union(ebBox(0.4), ptBox(CLOUD1, 0.7)), dir: [0.8, 0.35, 1] });
  VIEW.c1row = groups.view;

  const W_KEYS = ["rail", "w1", "w1w", "ant"];
  const plan = {
    v2: true,
    mode: M,
    item: "主机",
    cloudAt: CLOUD1,
    roles: { W01P: "接主控模块主控板的 485 口，读整组模块运行数据、远程改出水温度；自带 4G 上云", "30W开关电源": "导轨电源，和 W01P 卡在同一根导轨上，把 220V 变成 24V 专给 W01P 供电（只供电、不通讯）；每台主机一个" },
    stages: {
      1: { say: "今天室外 26 ℃，不热；风冷模块机组出水还是常年 7 ℃，冷量供多了。", keys: ["wxToday", "out7", "kw"], doors: [], cam: "c1before", quiet: true },
      2: { say: "8 台模块并成一组，主控模块（8#）电控箱里的主控板自带 485 通讯口：W01P 直接接它，不用改主机。", keys: ["has485"], doors: ["ebox"], cam: "eb", quiet: true },
      3: { say: "8 台模块并成一组算 1 台主机：主控模块电控箱里装 1 套 W01P + 30W开关电源，W01P 接主控板 485 口，自带 4G 上云。", keys: [...W_KEYS, "wrule", "wrec"], doors: ["ebox"], cam: "ebRec", quiet: true },
      4: { say: "", quiet: true },
      5: { say: "天气预报 → 云平台 → W01P 改出水温度 → 机组少出力。", keys: ["kw", "out7", "cloud"], doors: [], cam: "c1fx", fx: true, quiet: true },
      6: { say: "改主机台数（一组模块算 1 台），屋面上的模块组跟着加减，清单跟着变。", keys: ["cloud"], doors: ["ebox"], cam: "c1row", row: true, quiet: true, cloudAt: groups.cloud, cloudScale: 1.4 },
    },
    steps: [
      { text: "打开主控模块（8#）的电控箱，在主控板下面装一段导轨", show: ["rail"], cam: "eb", doors: ["ebox"] },
      { text: "W01P 和一个 30W开关电源（220V 转 24V）卡上导轨，电源顶上出两根 24V 线（红黑）接到 W01P（每台主机一套，这一组模块算 1 台）", show: ["w1"], cam: "eb", doors: ["ebox"] },
      { text: "接 485 通讯线：W01P 的 RTU 口 → 主控板 485 口", show: ["w1w"], cam: "eb", doors: ["ebox"], hand: true },
      { text: "电控箱顶装 4G 吸盘天线，天线线接到 W01P；30W开关电源接电控箱里原有的 220V，给 W01P 供 24V，指示灯亮", show: ["ant"], cam: "ebTop", doors: ["ebox"] },
      { text: "关上箱门，通电上云：W01P 经 4G 把整组模块的运行数据送到飞奕云平台", show: ["cloud"], cam: "c1up", doors: [] },
    ],
    fx: { text: "云平台拿到天气预报（明天 26 ℃ 多云）→ 下发给 W01P → W01P 经 485 把机组出水温度从 7 ℃ 调到 8 ℃", kw: ["120 kW", "114 kW ↓ 约 5%"], out: ["7 ℃ · 常年不调", "8 ℃ ↑ 按天气调高"], dur: 3.4 },
    calc: [{ key: "chillers", label: "主机台数（一组模块算 1 台）", def: 1, min: 1, max: 20, cam: "c1row" }],
    bom: (v) => [["W01P", v.chillers, "每台主机一个（一组模块算 1 台）"], ["30W开关电源", v.chillers, "每台主机一个（给 W01P 供电）"]],
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  let T = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M;
    const fx = on && LIB.fx;
    wxLink(dt, fx && LIB.fxT > 0.5 && LIB.fxT < 1.8 ? 1 : 0, X.camera);
    down(dt, fx && LIB.fxT > 1.6 && LIB.fxT < 2.9 ? 1 : 0, X.camera);
    { const k = Math.min(1, LIB.fxT / 0.4), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; wxTmr.scale.set(WX[0] * e, WX[1] * e, 1); }
    // 485 通讯光点：安装第 3 步线接好以后来回跑；③ 2.6～3.4 秒 W01P → 主控板
    let u = null;
    if (on && LIB.handOn && has("w1w")) { const k = (T % 1.6) / 0.8; u = k <= 1 ? k : 2 - k; }
    if (fx && LIB.fxT > 2.6 && LIB.fxT < 3.4) u = (LIB.fxT - 2.6) / 0.8;
    if (u !== null) W01.hand(u);
    groups.tick(dt, mode);
  }
  return { plan, tick, region: ["mods"] };
}
