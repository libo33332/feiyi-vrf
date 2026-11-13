// 方案库索引 · 16 地暖系统分到的方案（2026-11-11《11.11 3D场景分工》表第 55、62、66 行，负责人白；docs/方案库拆解分工-20261111.md 第五节）。
// 原文数值照 data/index-tree.json 抄，不改：raw 原文指标「N%*M%」，a = N（这一项自己省 %），b = M（这一项占供暖用能 %），c = a × b（供暖整体约省 %，推算值，不是实测）。
// seq 是本场景方案库的序号（网址 lib=N），line 是原文行号（PR 说明里写「原文行号 → lib=N」）。
// 三条原文一字不差，只是挂在不同热源下面（锅炉 / 市政 / 水地源热泵）：2026-11-12 用户定「A」——三条共用一套，只换热源那一小块。
// 三条都做了（锅炉 / 市政 / 水地源热泵），都在 plans/zone.js 的 ZONE_METAS 里登记。
const DEVICES = [
  { name: "电动阀", rule: "每个分区支管一套" },
  { name: "FQ71A", rule: "每个阀门一个（原文写 FQ71，产品库只有 FQ71A，同 01）" },
  { name: "温度传感器", rule: "温度 + 变送器：每个分区支管一套" },
];
export const PLANS = [
  { seq: 1, line: 355, path: ["供暖", "锅炉"], name: "集水器分区增加电动阀控制", invest: "中投资", raw: "5%*50%", a: 5, b: 50, c: 2.5, devices: DEVICES, where: "住宅 1F、2F 分集水器（B1 燃气锅炉供热）", notes: [] },
  { seq: 2, line: 409, path: ["供暖", "市政"], name: "集水器分区增加电动阀控制", invest: "中投资", raw: "5%*50%", a: 5, b: 50, c: 2.5, devices: DEVICES, where: "住宅 1F、2F 分集水器（B1 市政热力进户 + 板式换热器供热）", notes: [] },
  { seq: 3, line: 448, path: ["供暖", "水地源热泵"], name: "集水器分区增加电动阀控制", invest: "中投资", raw: "5%*50%", a: 5, b: 50, c: 2.5, devices: DEVICES, where: "住宅 1F、2F 分集水器（B1 水地源热泵机组供热）", notes: [] },
];
