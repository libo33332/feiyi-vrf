// 04 水泵控制 · 方案库的目录（2026-11-12 01-2 号窗口：照 01 的 plan-index.js 的格式手写，数据照 data/index-tree.json 的 schemes 原文抄，数值未改）。
// 现在只有分到本场景、要做 3D 的条：176「定频冷却泵加变频器」→ lib=1。表里没分人的 506 / 513 / 540 先不列（等主理人定）。
// seq 是本场景方案库的序号（网址 lib=N 的 N），lines 是原文行号；raw 原文指标「N%*M%」：a = N（这一项自己省 %），b = M（这一项占空调用电 %），c = a × b（推算，不是实测）。
// where：这一条在本场景哪里演示。
export const PLAN_PATH = ["系统级", "空调", "水系统"];
export const PLANS = [
  {
    seq: 1,
    path: ["在每层", "水冷柜机"],
    invest: "中投资",
    name: "定频冷却泵加变频器",
    raw: "10%*30%",
    a: 10.0,
    b: 30.0,
    c: 3.0,
    devices: [
      { name: "FQ24", rule: "每2台水泵一个" },
      { name: "进回水温度+变送器", rule: "每个水系统一套" },
      { name: "变频柜", rule: "常用水泵对应一个" },
    ],
    notes: [],
    lines: "177-184",
    line: 176,
    empty: false,
    where: "A 楼 B1 机房 · 冷却泵 1#～3#（3# 备用）和配电室",
  },
];
