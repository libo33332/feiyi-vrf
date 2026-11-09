// 方案库 · 水冷机组 · 非节能需求 · 序号 13「本地系统」（原文没给指标：本地服务器；公网固定IP；本地部署机房群控系统；原文备注：所有接线均走有线，不能使用4G免接线）。A 楼，方案号 15。原文第 81-85 行。
// 还没做（目录里显示「文字」）。做的时候照 plans/a1.js（画面为主的样板）写：返回 { plan, tick, region }，plan 里写 v2: true、stages、steps、fx、calc、bom。
// plan 返回 null 时这一条照旧只有文字卡。
// META.products 是底部产品卡片（型号必须在 data/products.json 里；索引的 FQ71 = FQ71A，「进回水温度 + 变送器」「温度 + 变送器」用「温度传感器」；高效水泵、高效水机、本地服务器这类不是我们的产品，不放进来）。
// 并行开发：一个窗口只改自己那条的 plans/aN.js；lib-a.js、plan-library.js、main.js 是共用的，要改先说。
export const META = { mode: 15, name: "水冷机组 · 本地系统", products: [] };

export default function planA13(ctx) {
  return { plan: null, region: [] };
}
