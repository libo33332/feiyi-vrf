// 方案库 · 水冷机组 · 小投资 · 序号 4「主机 + 已有变频器 + 室内温度计」（原文 10%*80%：W01L、4G温湿度、FQ24、进回水温度 + 变送器；原文这一条没有 FQ31）。A 楼，方案号 7。
// 现在还是第一版做法（右侧文字为主）。要改成画面为主，照 plans/a1.js 的写法：加 v2: true、stages、本条自己的三维和 tick。
// 这一条 = 第 1～3 条合起来，共用件都能用（见 plans/a2.js、a3.js 开头）；但只装原文写的，FQ31 和水泵控制箱的 4G 不画（怎么上云原文没写，待核）。
// 并行开发：一个窗口只改自己那条的 plans/aN.js；lib-a.js、plan-library.js、main.js 是共用的，要改先说。
export const META = { mode: 7, name: "水冷机组 · 主机 + 已有变频器 + 室内温度计", products: ["W01L", "4G温湿度", "FQ24", "温度传感器"] };

export default function planA4(ctx) {
  const plan = {
    mode: META.mode,
    item: "主机 + 水泵",
    fxFlow: 0.8,
    before: "主机出水温度常年 7 ℃，冷冻泵有变频器却一直 50 Hz 满转，也没人看房间实际多冷。主机和水泵加起来约占空调用电的 80%。",
    beforeCam: "b1",
    preset: ["2 台水冷主机（有通讯口、允许远程改出水温度）", "冷冻泵 3 台（2 用 1 备），已有变频器", "2 间典型房间（3F、4F 客房），有插座", "1 个冷冻水系统"],
    presetCam: "b1",
    roles: { W01L: "接主机通讯口，按房间温度调出水温度；4G 上云", "4G温湿度": "典型房间测实际温湿度，4G 上云", FQ24: "接变频器，按供回水温差调水泵频率", "温度传感器": "冷冻水供、回水总管测温差（进回水温度 + 变送器）" },
    gap: "原文第 4 条没有 FQ31（第 3 条有）。水泵控制箱和温度传感器的数据怎么上云，原文没写，待核；画面里水泵控制箱不画 4G。",
    steps: [
      { text: "两台主机的控制柜里各装一台 W01L，485 线接主控板，柜顶装 4G 天线", show: ["rail1", "w1", "w1w", "rail2", "w2", "w2w", "ant1", "ant2"], cam: "chlsE" },
      { text: "3F、4F 客房各装一台 4G 温湿度（24V 电源）", show: ["r1", "r1p", "r2", "r2p"], cam: "rooms" },
      { text: "配电室挂水泵控制箱（FQ24 × 2，每 2 台泵一个），FQ24 接 4# 柜冷冻泵变频器", show: ["pb", "pbw"], cam: "duty" },
      { text: "冷冻水供、回水总管各装一支温度传感器（进回水温度 + 变送器），线拉回水泵控制箱", show: ["tCS", "tEV", "tCSw", "tEVw"], cam: "hdr" },
      { text: "通电上云：W01L、4G 温湿度经 4G 连到飞奕云平台（水泵控制箱怎么上云，原文没写，待核）", show: ["cloud"], cam: "upAll" },
    ],
    fx: { text: "云平台同时看房间温度和供回水温差：房间够凉就把出水温度调到 9 ℃，水量过大就把冷冻泵降到 40 Hz。主机和水泵一起省。", cam: "upAll", out: "7 ℃ → 9 ℃", hz: "50 Hz → 40 Hz", dt: "2.5 ℃ → 4.5 ℃", room: "24.5 ℃ · 58%", wx: "按房间温度、温差一起调" },
    calc: [{ key: "chillers", label: "主机台数", def: 2 }, { key: "rooms", label: "典型房间数", def: 2 }, { key: "pumps", label: "带变频器的水泵台数", def: 3 }, { key: "systems", label: "水系统个数", def: 1 }],
    bom: (v) => [["W01L", v.chillers, "每台主机一个"], ["4G温湿度", v.rooms, "每个典型房间装一个"], ["FQ24", Math.ceil(v.pumps / 2), "每 2 台水泵一个"], ["温度传感器", v.systems * 2, "进回水温度 + 变送器：每个水系统一套（进、回各 1 支）"]],
  };
  return { plan, region: ["chillers", "rooms", "pumps", "duty", "headers"] };
}
