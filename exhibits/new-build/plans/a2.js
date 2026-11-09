// 方案库 · 水冷机组 · 小投资 · 序号 2「主机 + 室内温度计」（原文 10%*50%：W01L 每台主机一个；4G温湿度 每个典型房间装一个）。A 楼，方案号 5。
// 现在还是第一版做法（右侧文字为主）。要改成画面为主，照 plans/a1.js 的写法：加 v2: true、stages、本条自己的三维和 tick。
// 可直接用的共用件（lib-a.js）：W01L 装进主机控制柜（rail1 / w1 / w1w / ant1、rail2 / w2 / w2w / ant2）、3F / 4F 客房 4G 温湿度（r1 / r1p、r2 / r2p）、
//   云平台 cloud、主机功率牌 kw、出水牌 out7、485 口闪 has485、W01L 说明牌 rec、配套牌 rule；⑥ 主机一排 lib-row.js。
// 并行开发：一个窗口只改自己那条的 plans/aN.js；lib-a.js、plan-library.js、main.js 是共用的，要改先说。
export const META = { mode: 5, name: "水冷机组 · 主机 + 室内温度计", products: ["W01L", "4G温湿度"] };

export default function planA2(ctx) {
  const plan = {
    mode: META.mode,
    item: "主机",
    before: "出水温度常年 7 ℃，没人知道房间里实际多冷：客房已经够凉了，主机还在按满负荷供冷。",
    beforeCam: "upAll",
    preset: ["2 台水冷主机，主机有通讯口、允许远程改出水温度", "选 2 间典型房间（3F、4F 客房）代表整栋楼的冷热", "房间里有插座，给 4G 温湿度的 24V 电源用"],
    presetCam: "rooms",
    roles: { W01L: "接主机通讯口，按房间温度远程调出水温度；4G 上云", "4G温湿度": "装在典型房间，测实际温湿度，4G 直接上云（24V 供电）" },
    steps: [
      { text: "两台主机的控制柜里各装一台 W01L（导轨 + 485 线接主控板）", show: ["rail1", "w1", "w1w", "rail2", "w2", "w2w"], cam: "chlsE" },
      { text: "柜顶装 4G 天线、配好主机参数", show: ["ant1", "ant2"], cam: "top1" },
      { text: "3F 客房后墙 1.5 m 装 4G 温湿度，下面插座插 24V 电源", show: ["r1", "r1p"], cam: "room3" },
      { text: "4F 客房同样装一台（每个典型房间一个）", show: ["r2", "r2p"], cam: "room4" },
      { text: "通电上云：W01L、4G 温湿度都经 4G 连到飞奕云平台", show: ["cloud"], cam: "upAll" },
    ],
    fx: { text: "3F、4F 客房实测 24.5 ℃，已经够凉，云平台经 W01L 把出水温度从 7 ℃ 调到 9 ℃；房间热了再调回来。按房间实际冷热供冷，比只看天气更准。", cam: "upAll", out: "7 ℃ → 9 ℃", room: "24.5 ℃ · 58%", wx: "按房间温度调出水温度" },
    calc: [{ key: "chillers", label: "主机台数", def: 2 }, { key: "rooms", label: "典型房间数", def: 2 }],
    bom: (v) => [["W01L", v.chillers, "每台主机一个"], ["4G温湿度", v.rooms, "每个典型房间装一个"]],
  };
  return { plan, region: ["chillers", "rooms"] };
}
