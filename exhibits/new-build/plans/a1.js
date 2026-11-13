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
import { mountRow } from "../lib-row.js";

export const META = { mode: 4, name: "水冷机组 · 单控主机 + 天气预报", products: ["W01P", "30W开关电源"] }; // 30W开关电源：每台主机一个，给 W01P 供电（11-12 用户定）

export default function planA1(ctx) {
  const { X, LIB, item, c1, CLOUDV, SIG, W01, V, cabBox, ptBox, union, chlBox, sprite, drawWeather, link, ORANGE, VIEW, KW_AT } = ctx;
  const M = META.mode;
  // ---------- 本条自己的三维 ----------
  // 天气卡片：① 今天（原本状态），⑤ 明天（云平台拿到的天气预报）
  const wxToday = sprite(drawWeather("今天 · 室外", "26 ℃", "多云 · 不算热"), 0.8, 0.28);
  SIG.add(wxToday);
  item("wxToday", [M], wxToday);
  const wxTmr = sprite(drawWeather("天气预报 · 明天", "26 ℃", "多云 · 比最热天凉快"), 0.8, 0.28);
  SIG.add(wxTmr);
  item(() => LIB.fx && LIB.fxT > 0.02, [M], wxTmr);
  // 柜子局部 [x, y, z] → 世界：x → 往北（-z）、z → 往东（+x）
  const CLOUD1 = V(c1, [-0.35, 1.25, 0.75]); // 本条的云：1# 主机控制柜东边上方
  wxTmr.position.set(...V(c1, [-1.15, 1.0, 1.15])); // 云的南边（画面左边）
  wxToday.position.set(...V(c1, [-1.3, 0.45, 1.0])); // 往南、往下挪，不和柜顶的「出水 7 ℃」牌叠（11-09 走查 p01-1）
  const WXV = wxTmr.position.clone();
  // ⑤ 时间线：0～0.4 秒天气卡片弹出 → 0.5～1.8 秒橙色飞线 天气 → 云平台 → 1.6～2.9 秒 云平台 → 1# 主机 W01P → 2.6 秒起指令牌、2.6～3.4 秒 485 光点 W01P → 主控板 → 3.4 秒放完（屏幕、功率变）
  const wxLink = link(SIG, WXV, CLOUDV, { color: ORANGE, lift: 0.35, dots: 3, speed: 0.7, opacity: 0.95, near: 0.035, far: 0.13 });
  const down = link(SIG, CLOUDV, W01[0].ctl.antennaTip, { color: ORANGE, lift: 0.6, dots: 3, speed: 0.6, opacity: 0.95, near: 0.035, far: 0.13 });
  const CMD_AT = [0, c1.h + 1.0, c1.d / 2 + 0.05]; // 柜顶再往上，功率牌在它下面（11-09 走查 p01-5：原来在 h + 0.5，压住功率牌左半）
  item(() => LIB.fx && LIB.fxT > 2.6, [M], X.tag(c1.g, `W01P → 主控板：出水设定 <b>7 → 8 ℃</b>`, CMD_AT, "tag tag-main tag-lib tag-cmd"));
  const row = mountRow(ctx, { modes: [M] });

  // ---------- 镜头（自动取景：box 要框住的东西，dir 从哪个方向看） ----------
  VIEW.chl1 = () => ({ box: union(chlBox(0), cabBox(c1, 0.3), ptBox(wxToday.position.toArray(), 0.45)), dir: [1, 0.42, 0.62] });
  VIEW.fx1 = () => ({ box: union(cabBox(c1, 0.3), ptBox(CLOUD1, 0.4), ptBox(wxTmr.position.toArray(), 0.42), ptBox(KW_AT, 0.2), ptBox(V(c1, CMD_AT), 0.2)), dir: [1, 0.28, 0.42] });
  VIEW.up1 = () => ({ box: union(cabBox(c1, 0.3), cabBox(ctx.c2, 0.3), ptBox(CLOUD1, 0.55)), dir: [0.7, 0.6, 1] });
  VIEW.row = row.view;

  const plan = {
    v2: true,
    tidy: true, // 首页嵌着框窄：次要牌子碰到框边、讲解条、按钮或压着主牌就收起（plan-library.js 的 tidy）
    mode: M,
    item: "主机",
    cloudAt: CLOUD1,
    roles: { W01P: "接主机控制板 485 口，读运行数据、远程改出水温度；自带 4G 上云", "30W开关电源": "导轨电源，220V 转 24V，给 W01P 供电；每台主机一个，装在主机控制柜里原来那个开关电源的位置" },
    stages: {
      1: { say: "今天 26 ℃ 不热，出水温度还是常年 7 ℃，冷量供多了。", keys: ["wxToday", "out7", "kw"], doors: [], cam: "chl1", quiet: true },
      2: { say: "主机控制板自带 485 通讯口，W01P 直接接它，不用改主机。", keys: ["has485"], doors: ["c1"], cam: "in1" },
      3: { say: "每台主机一套 W01P + 30W开关电源，装在主机自己的控制柜里。", keys: ["rail1", "w1", "w1w", "ant1", "rail2", "w2", "w2w", "ant2", "rule", "rec"], doors: ["c1", "c2"], cam: "rec1", quiet: true }, // quiet：收起主机名、柜子「点击开门」牌（11-09 走查 p01-3）
      4: { say: "跟着中上方「下一步」一步步装。" },
      5: { say: "天气预报 → 云平台 → W01P 改出水温度 → 主机少出力。", keys: ["kw", "cloud"], doors: [], cam: "fx1", fx: true, quiet: true },
      6: { say: "点 − / + 改主机台数，机房里的主机跟着加减，清单跟着变。", keys: ["cloud"], doors: ["c1", "c2"], cam: "row", row: true, quiet: true, hideUplink: true, cloudAt: row.cloud, cloudScale: 1.6 },
    },
    steps: [
      { text: "打开 1# 主机控制柜，在主控板右边装一段导轨", show: ["rail1"], cam: "in1", doors: ["c1"] },
      { text: "W01P 卡上导轨；柜里原来那个开关电源的位置换成 30W开关电源（每台主机一套）", show: ["w1"], cam: "in1", doors: ["c1"] },
      { text: "接 485 通讯线：W01P 的 RTU 口 → 主控板 485 口", show: ["w1w"], cam: "in1", doors: ["c1"], hand: true },
      { text: "柜顶装 4G 吸盘天线，天线线接到 W01P；30W开关电源给 W01P 接上 24V，指示灯亮", show: ["ant1"], cam: "top1", doors: ["c1"] },
      { text: "2# 主机同样装一套：导轨、W01P + 30W开关电源、485 线、4G 天线", show: ["rail2", "w2", "w2w", "ant2"], cam: "in2", doors: ["c1", "c2"] },
      { text: "通电上云：两台 W01P 经 4G 把主机运行数据送到飞奕云平台", show: ["cloud"], cam: "up1", doors: ["c1", "c2"] },
    ],
    fx: { text: "云平台拿到天气预报（明天 26 ℃ 多云）→ 下发给 W01P → W01P 经 485 把 1# 主机出水温度从 7 ℃ 调到 8 ℃", wx: "", kw: ["168 kW", "160 kW ↓ 约 5%"], dur: 3.4, screen: { out: "8.0 ℃", load: "57 %", hi: true } },
    calc: [{ key: "chillers", label: "主机台数", def: 2, min: 1, max: 8 }],
    bom: (v) => [["W01P", v.chillers, "每台主机一个"], ["30W开关电源", v.chillers, "每台主机一个（给 W01P 供电）"]], // 11-12：原来的「开关电源 50W」换成 30W开关电源
  };

  // ---------- 每帧（每帧都会调，不管现在是不是本条；不是本条时把自己的动画收掉） ----------
  let T = 0;
  function tick(dt, mode) {
    T += dt;
    const on = LIB.open && mode === M;
    const fx = on && LIB.fx;
    wxLink(dt, fx && LIB.fxT > 0.5 && LIB.fxT < 1.8 ? 1 : 0, X.camera);
    down(dt, fx && LIB.fxT > 1.6 && LIB.fxT < 2.9 ? 1 : 0, X.camera);
    { const k = Math.min(1, LIB.fxT / 0.4), e = 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; wxTmr.scale.set(0.8 * e, 0.28 * e, 1); } // 天气卡片弹出
    // 485 通讯光点（1# 主机）：安装第 3 步线接好以后来回跑；⑤ 2.6～3.4 秒 W01P → 主控板
    let u = null;
    if (on && LIB.handOn) {
      const k = (T % 1.6) / 0.8;
      u = k <= 1 ? k : 2 - k;
    }
    if (fx && LIB.fxT > 2.6 && LIB.fxT < 3.4) u = 1 - (LIB.fxT - 2.6) / 0.8;
    if (u !== null) W01[0].hand(u);
    row.tick(dt, mode);
  }
  return { plan, tick, region: ["chillers"] };
}
