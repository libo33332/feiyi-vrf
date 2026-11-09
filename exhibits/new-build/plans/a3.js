// 方案库 · 水冷机组 · 小投资 · 序号 3「单控水泵已有变频器」（新版原文 10%*30%：FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套；FQ31（没写配套原则））。A 楼 B1，方案号 6。
// 现在还是第一版做法（右侧文字为主）。要改成画面为主，照 plans/a1.js 的写法：加 v2: true、stages、本条自己的三维和 tick。
// 可直接用的共用件（lib-a.js）：配电室 6# 柜上方的水泵控制箱 pb（FQ24 × 2 + FQ31）、控制箱 → 4# 柜变频器的线 pbw、
//   冷冻水供 / 回水总管温度传感器 tCS / tEV 和它们的线 tCSw / tEVw、控制箱天线 pant、云平台 cloud；效果牌 fx（变频器频率、供回水温差）。
// 并行开发：一个窗口只改自己那条的 plans/aN.js；lib-a.js、plan-library.js、main.js 是共用的，要改先说。
export const META = { mode: 6, name: "水冷机组 · 单控水泵已有变频器", products: ["FQ24", "温度传感器", "FQ31"] };

export default function planA3(ctx) {
  const plan = {
    mode: META.mode,
    item: "水泵",
    fxFlow: 0.8, // 看效果时水流慢一点（泵降频）
    before: "冷冻泵配了变频器（配电室 4# 柜），但一直 50 Hz 满转，变频器没用起来；供回水温差只有 2.5 ℃ 左右，水量明显过大。",
    beforeCam: "b1",
    preset: ["冷冻泵 3 台（2 用 1 备），已有变频器（配电室 4# 柜）", "变频器支持 485 通讯或端子控制", "冷冻水供水、回水总管上有位置装温度传感器", "1 个冷冻水系统"],
    presetCam: "duty",
    roles: { FQ24: "接变频器，按供回水温差调水泵频率，带本地 / 远程切换", "温度传感器": "装在冷冻水供水、回水总管上，测温差判断负荷（进回水温度 + 变送器）", FQ31: "把温度传感器的 485 信号接进来，经 4G 上云（新版索引加的，配套原则原文没写）" },
    steps: [
      { text: "配电室 6# 柜上方挂一台水泵控制箱：FQ24 × 2（每 2 台泵一个）+ FQ31", show: ["pb"], cam: "pbox" },
      { text: "FQ24 接 4# 柜里冷冻泵变频器的 485 / 控制端子（每 2 台泵一个 FQ24）", show: ["pbw"], cam: "duty" },
      { text: "冷冻水供水总管装一支温度传感器（进回水温度 + 变送器）", show: ["tCS"], cam: "hdr" },
      { text: "冷冻水回水总管装一支温度传感器（同一套的另一支）", show: ["tEV"], cam: "hdr" },
      { text: "两支温度传感器的线沿顶板拉回控制箱，接 FQ31", show: ["tCSw", "tEVw"], cam: "b1" },
      { text: "装 4G 天线，通电上云：FQ31 经 4G 连到飞奕云平台", show: ["pant", "cloud"], cam: "up" },
    ],
    fx: { text: "供回水温差只有 2.5 ℃，说明水量过大 → FQ24 把冷冻泵从 50 Hz 降到 40 Hz，温差回到 4.5 ℃ 左右。水泵转慢一点，电费省下来。", cam: "b1", hz: "50 Hz → 40 Hz", dt: "2.5 ℃ → 4.5 ℃" },
    calc: [{ key: "pumps", label: "带变频器的水泵台数", def: 3 }, { key: "systems", label: "水系统个数", def: 1 }],
    bom: (v) => [["FQ24", Math.ceil(v.pumps / 2), "每 2 台水泵一个"], ["温度传感器", v.systems * 2, "进回水温度 + 变送器：每个水系统一套（进、回各 1 支）"], ["FQ31", v.systems, "原文没写配套原则，先按每个水系统 1 个（待核）"]],
  };
  return { plan, region: ["pumps", "duty", "headers"] };
}
