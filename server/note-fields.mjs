// 方案内部资料的各项（键 → 《方案库整理》表里的列名），接口 server/auth.mjs 和 tools/notes-import.mjs 共用。
// 只在服务器、工具里用：网页上的列名从接口拿（GET api/notes、api/admin/state 的 fields / noteFields），网页文件里不放。
// 顺序 = 首页「内部参考」里的顺序，也和原表的列序一致。2026-11-16 定前五项（「原文备注」除外），11-18 用户加「原文备注/限制条件」。
export const NOTE_FIELDS = [
  ["assess", "如何准确评估节能空间"],
  ["ideal", "理想客户"],
  ["unfit", "不适合安装的情况"],
  ["remark", "原文备注/限制条件"],
  ["fallback", "节能不及预期时的保底节能措施"],
  ["fallbackCost", "保底需要追加的投资"],
];
export const NOTE_MAX = 2000; // 每项最多几个字
