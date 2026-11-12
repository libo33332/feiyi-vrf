// 04 水泵控制 · 方案库序号 1（原文 176 行）「定频冷却泵加变频器」· 中投资 · 空调 › 水系统 › 在每层 › 水冷柜机（框架骨架，内容下一步补）。
// 原文 10%*30%：FQ24 每 2 台水泵一个；进回水温度 + 变送器 每个水系统一套；变频柜 常用水泵对应一个。
export const META = { mode: 6, name: "定频冷却泵加变频器", products: ["FQ24", "变频器", "温度传感器"] };

// 台数算法只写在这里（2026-11-12 大脑：FQ24 口径还在等用户定，先照右边配置清单的算法；用户定了只改这一处）
export const COUNT = (v) => ({
  fq: Math.ceil(v.pumps / 2), // FQ24：每 2 台水泵一个（水泵台数含备用，⌈水泵 ÷ 2⌉）
  vfd: v.duty, // 变频器（变频柜）：常用水泵对应一个（照右边清单，不跟水泵台数比）
  sens: v.systems * 2, // 进回水温度 + 变送器：每个水系统一套 = 进、回水各 1 支
});

export default function planP1(ctx) {
  const { box } = ctx;
  const M = META.mode;
  const plan = {
    v2: true,
    mode: M,
    item: "冷却泵",
    stages: {
      1: { say: "冷却泵原来是定频的，工频 50 Hz 直接启动，一直满转。", keys: [], doors: [], cam: "b1" },
      2: { say: "预设场景（待补）。", keys: [], doors: [], cam: "b1" },
      3: { say: "推荐产品（待补）。", keys: [], doors: [], cam: "b1" },
      4: { say: "跟着「下一步」一步步装。" },
      5: { say: "节能效益（待补）。", keys: [], doors: [], cam: "b1", fx: true },
      6: { say: "点 − / + 改台数，清单跟着变。", keys: [], doors: [], cam: "b1", row: true },
    },
    steps: [{ text: "安装（待补）", show: [], cam: "b1", doors: [] }],
    fx: { text: "", dur: 3 },
    calc: [
      { key: "pumps", label: "水泵台数（含备用）", def: 3, min: 1, max: 8 },
      { key: "duty", label: "常用水泵台数", def: 2, min: 1, max: 8 },
      { key: "systems", label: "水系统个数", def: 1, min: 1, max: 4 },
    ],
    bom: (v) => {
      const n = COUNT(v);
      return [
        ["FQ24", n.fq, "每 2 台水泵一个"],
        ["变频器", n.vfd, "变频柜：常用水泵对应一个"],
        ["温度传感器", n.sens, "进回水温度 + 变送器：每个水系统一套（进、回各 1 支）"],
      ];
    },
  };
  return { plan, region: [box(-14.2, 0, 2.1, -9.4, 1.9, 4.1)] };
}
