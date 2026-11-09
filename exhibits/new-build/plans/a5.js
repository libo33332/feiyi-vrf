// 方案库 · 水冷机组 · 中投资 · 序号 5「机房群控系统」（原文 20%*100%：FQ11 每个项目每800个点一个；W01L 每台主机一个；4G温湿度 每个典型房间装一个；FQ24 每2台水泵一个；进回水温度+变送器 每个水系统一套）。A 楼，方案号 9。原文第 36-47 行。
// 还没做（目录里显示「文字」）。做的时候照 plans/a1.js（画面为主的样板）写：返回 { plan, tick, region }，plan 里写 v2: true、stages、steps、fx、calc、bom。
// plan 返回 null 时这一条照旧只有文字卡。
// META.products 是底部产品卡片（型号必须在 data/products.json 里；索引的 FQ71 = FQ71A，「进回水温度 + 变送器」「温度 + 变送器」用「温度传感器」；高效水泵、高效水机、本地服务器这类不是我们的产品，不放进来）。
// 并行开发：一个窗口只改自己那条的 plans/aN.js；lib-a.js、plan-library.js、main.js 是共用的，要改先说。
export const META = { mode: 9, name: "水冷机组 · 机房群控系统", products: ["FQ11", "W01L", "4G温湿度", "FQ24", "温度传感器"] };

export default function planA5(ctx) {
  return { plan: null, region: [] };
}
