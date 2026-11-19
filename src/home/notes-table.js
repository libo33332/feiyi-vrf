// 内部资料的表格：导出、读表、和后台比对、认编号（2026-11-18）。后台「内部资料」导出 / 导入、tools/notes-import.mjs 生成种子文件共用这一份。
//   用户：「给每条记录赋一个 id……根据方案名称、方案简述、多个字段进行匹配……后面随便怎么更新文档，都能对应上」；
//   「让负责出这个表格的房工自己去对照」「加上导出，导入覆盖的功能」；
//   「导出这不是和我给你的参考表一模一样？名字都一样，我觉得你得统一一下，包括导入时候的模板和要求」。
// 所以表格只有一种：就是房工的《方案库整理》表（工作表、列名、列序、列宽照他最近一次给的表，存在后台 noteLayout 里）。
//   - 每条记录 = 表里一行，整行按列名存（cols），其中内部资料那几列（列名同接口的 fields）另存在 f、给首页「内部参考」用；
//   - 导出：照原表，每页最前面加「编号」「对应首页方案号」两列，后面加「首页方案清单」「说明」两页；
//   - 导入（11-18 后台导入先去掉，现在只有 tools/notes-import.mjs 用）：带「编号」列的（后台导出改过的）按编号对；不带的（房工自己的原表、新版表）按方案名称 / 简述 / 应用场景 / 原文件行号认回原编号，
//     认得不太有把握的在预览里列出来要人核对；带「对应首页方案号」列的按表里的绑，不带的绑定照旧跟着编号走。
//   工作表：有「方案名称」「方案简述」两列的才算（「首页方案清单」「说明」两页不读）。

// ---------- 打分（文字像不像） ----------
export const N = (s) => String(s ?? "").normalize("NFKC").replace(/\s+/g, "").replace(/[，,。.、；;：:（）()【】[\]“”"'‘’—–\-_/／+>›·]/g, "").toLowerCase();
export const first = (s) => String(s ?? "").split("\n")[0];
// 两段字的相似度 0～1（相邻两字一组，看重合多少）
export function dice(a, b) {
  a = N(a);
  b = N(b);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const grams = (s) => (s.length < 2 ? [s] : [...s].slice(1).map((ch, i) => s[i] + ch));
  const A = grams(a), B = grams(b);
  const pool = new Map();
  for (const g of B) pool.set(g, (pool.get(g) || 0) + 1);
  let hit = 0;
  for (const g of A) if (pool.get(g) > 0) (hit++, pool.set(g, pool.get(g) - 1));
  return (2 * hit) / (A.length + B.length);
}
// 简述：一边整个包含另一边（4 个字以上，例如「机房群控系统」和「机房群控系统，强大边缘网关……」）至少算 0.75 像
export function briefSim(a, b) {
  const [x, y] = [N(a), N(b)].sort((p, q) => p.length - q.length);
  return Math.max(dice(a, b), x.length >= 4 && y.includes(x) ? 0.75 : 0);
}
// 表里一行像不像后台一条记录：满分 11.5，6 分以上而且简述至少像一半或原文件行号一样才算
function score(o, x) {
  const s = {
    brief: 4 * briefSim(o.brief, x.brief),
    name: !N(o.name) || !N(x.name) ? 0.5 : 2 * dice(o.name, x.name), // 名称、应用场景有一边没写：给一半
    scene: !N(o.scene) || !N(x.scene) ? 1 : N(o.scene) === N(x.scene) ? 2 : 2 * dice(first(o.scene), first(x.scene)),
    line: o.line && o.line === x.line ? 2 : 0,
    seq: o.seq && o.seq === x.seq ? 1 : 0,
    invest: o.invest && o.invest === x.invest ? 0.5 : 0,
  };
  const total = Object.values(s).reduce((a, b) => a + b, 0);
  return total >= 6 && (s.brief >= 2 || s.line) ? total : 0;
}
export const rowKey = (x) => `${x.sheet}#${x.r}`; // 表里一行的标识（预览里「不是这条」用）
const same4 = (x) => [x.name, x.brief, first(x.scene), x.line].map(N).join("|");
// 没编号的行认后台记录（同一工作表里认）：四项一样的直接认，其余按分数从高到低一个配一个。返回 Map(行 → { id, how: same / like, s, was })
export function matchRows(recs, rows, sheetOf, reject = new Set()) {
  const left = new Map(recs.map((o) => [o.id, o]));
  const out = new Map();
  for (const x of rows) {
    const o = [...left.values()].find((y) => sheetOf(y) === x.sheet && same4(y) === same4(x.meta));
    if (o) (out.set(x, { id: o.id, how: "same" }), left.delete(o.id));
  }
  const pairs = [];
  for (const x of rows) if (!out.has(x) && !reject.has(rowKey(x))) for (const o of left.values()) if (sheetOf(o) === x.sheet) { const s = score(o, x.meta); if (s) pairs.push([s, o, x]); }
  pairs.sort((a, b) => b[0] - a[0]);
  for (const [s, o, x] of pairs) if (!out.has(x) && left.has(o.id)) (out.set(x, { id: o.id, how: "like", s, was: o }), left.delete(o.id));
  return out;
}

// 首页方案 ↔ 记录：给「没绑」的首页方案猜几条候选（只是提示，绑不绑人定）。
//   schemes：[{ l, t, crumbs, invest }]；recs：[{ id, name, brief, scene, line, invest }]；bind：{ 方案号: { id } }
//   返回 { byNode: { 方案号: [编号] }, byRec: { 编号: [方案号] } }
export function suggest(schemes, recs, bind) {
  const byNode = {}, byRec = {};
  const ids = new Set(recs.map((r) => r.id));
  for (const s of schemes) {
    if (ids.has(bind[s.l]?.id)) continue;
    const where = (s.crumbs || []).slice(-2).join(" ");
    const scored = recs
      .map((r) => {
        const sc = N(r.scene).startsWith(N("所有")) ? 0.5 : Math.max(dice(where, first(r.scene)), dice((s.crumbs || []).at(-1), first(r.scene)));
        const v = (String(r.line || "").match(/^\d+/)?.[0] === s.l ? 3 : 0) + 3 * Math.max(briefSim(s.t, r.brief), 0.6 * dice(s.t, r.name)) + 1.5 * sc + (r.invest && r.invest === s.invest ? 0.5 : 0);
        return [v, r.id];
      })
      .filter(([v]) => v >= 3)
      .sort((a, b) => b[0] - a[0]);
    const top = scored.filter(([v]) => v >= scored[0]?.[0] - 1).slice(0, 2).map(([, id]) => id);
    if (!top.length) continue;
    byNode[s.l] = top;
    for (const id of top) (byRec[id] ||= []).push(s.l);
  }
  return { byNode, byRec };
}

// ---------- 表格规矩 ----------
export const LIST_SHEET = "首页方案清单", HELP_SHEET = "说明";
export const ID_H = "编号", NODES_H = "对应首页方案号";
const AT_H = "导出时间";
const OLD_HINT_H = "建议补绑（待确认，导入时不读）"; // 11-18 上午那版导出多的一列，读到就跳过
// 记录上常用的几项（后台列表、认编号用）：从整行里按列名取
export const META = [
  ["seq", "序号"],
  ["name", "方案名称"],
  ["brief", "方案简述"],
  ["invest", "投资档"],
  ["sys", "系统类型"],
  ["scene", "应用场景"],
  ["line", "原文件行号"],
];
export const metaOf = (cols) => Object.fromEntries(META.map(([k, t]) => [k, String(cols?.[t] ?? "")]));
export const ID_OK = /^[A-Z]\d{1,6}$/; // N001（表里来的）、L47（11-18 改存法前在后台改过的）
export const splitNodes = (s) => String(s ?? "").split(/[、,，;；/\s]+/).map((x) => x.trim()).filter(Boolean);
const colName = (n) => {
  let s = "";
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};
const clean = (s) => String(s ?? "").replace(/\r\n?/g, "\n").replace(/[ \t]+$/gm, "").trim();
const H = (s) => String(s ?? "").replace(/\s+/g, ""); // 列名比对：去掉空格换行
const byOrd = (a, b) => (a.ord ?? 1e9) - (b.ord ?? 1e9) || a.id.localeCompare(b.id, "en", { numeric: true });
// 记录整行里某一列的值：内部资料那几列在 f 里，其余在 cols 里
const cellOf = (r, h, fieldKey) => (fieldKey[H(h)] ? (r.f?.[fieldKey[H(h)]] ?? "") : (r.cols?.[h] ?? ""));

// 导出：照后台存的表格样子（layout）一页一页写。recs 带 cols / f / sheet / ord；schemes：[{ l, t, path, crumbs, invest }]
export function exportSheets({ recs, bind, fields, layout, schemes, now = new Date() }) {
  const fieldKey = Object.fromEntries(fields.map(([k, t]) => [H(t), k]));
  const nodesOf = {};
  for (const [n, b] of Object.entries(bind)) if (b?.id) (nodesOf[b.id] ||= []).push(n);
  const sheets = layout?.length ? layout : [{ name: "节能方案明细", head: [...META.map(([, t]) => t), ...fields.map(([, t]) => t)], widths: [], freezeX: 0 }];
  const names = new Set(sheets.map((s) => s.name));
  const out = sheets.map((sh, i) => {
    const mine = recs.filter((r) => (names.has(r.sheet) ? r.sheet === sh.name : i === 0)).sort(byOrd); // 不知道是哪页的（老数据）放第一页
    return {
      name: sh.name,
      widths: [8, 14, ...(sh.widths || [])],
      freezeX: 2 + (sh.freezeX || 0),
      rows: [[ID_H, NODES_H, ...sh.head], ...mine.map((r) => [r.id, (nodesOf[r.id] || []).sort((a, b) => a - b).join("、"), ...sh.head.map((h) => cellOf(r, h, fieldKey))])],
    };
  });
  const hint = suggest(schemes, recs, bind);
  const list = [["方案号", "方案名称", "位置", "现在绑的编号", "建议编号（待确认，导入时不读）"], ...schemes.map((s) => [s.l, s.t, s.path, recs.some((r) => r.id === bind[s.l]?.id) ? bind[s.l].id : "", (hint.byNode[s.l] || []).join("、")])];
  const pad = (n) => String(n).padStart(2, "0");
  const local = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const help = [
    ["项目", "要求"],
    [AT_H, now.toISOString()],
    ["导出时间（本地）", local],
    ["表格", `就是《方案库整理》表，工作表、列名、列序照原表；只在每页最前面多了「${ID_H}」「${NODES_H}」两列，后面多了「${LIST_SHEET}」「${HELP_SHEET}」两页（这两页导入时不读）。`],
    [ID_H, "一行一个，后台给的，不要改、不要挪到别的行。新加一行时编号空着，导入时自动给；删掉一整行 = 后台删掉这一条。"],
    [NODES_H, `填首页方案号（首页网址 ?node= 后面的数，查「${LIST_SHEET}」）。一行给几个方案用，用顿号隔开，例如 51、129；一个方案只能写在一行里；不该显示的清空。「${LIST_SHEET}」的「建议编号」是按名称、位置猜的，确认了再填过来。`],
    ["内部资料", `${fields.map(([, t]) => t).join("、")}：首页方案「内部参考」里显示的就是这几列（只有内部账号能看），直接改，清空就是删掉。`],
    ["其余各列", "照原表维护，导入后原样保存、下次导出原样带出；网站上的节能率、配套设备另有来源，改这里不会变。"],
    ["改完", `把表交回给管理员统一更新。没有「${ID_H}」列的原始《方案库整理》表也行：会按方案名称、简述、应用场景、原文件行号认回原来的编号。`],
  ];
  return [...out, { name: LIST_SHEET, widths: [8, 34, 44, 12, 22], rows: list }, { name: HELP_SHEET, widths: [16, 110], rows: help }];
}

// 读表：book 是 readXlsx 的结果；fields 是接口给的内部资料各项。返回 { sheets: [{ name, head, widths, freezeX, hasId, hasNodes, keys }], rows, exportedAt }
//   rows：[{ sheet, r（表格行号）, ord, id, nodes（这页没有「对应首页方案号」列时为 null）, cols, f, meta }]
export function parseBook(book, fields) {
  const fieldKey = Object.fromEntries(fields.map(([k, t]) => [H(t), k]));
  const sheets = [], rows = [];
  for (const [name, data] of Object.entries(book)) {
    if (name === LIST_SHEET || name === HELP_SHEET) continue;
    const hc = Object.entries(data?.[0]?.cells || {}).map(([c, t]) => [+c, clean(t)]).filter(([, t]) => t).sort((a, b) => a[0] - b[0]);
    const at = Object.fromEntries(hc.map(([c, t]) => [H(t), c]));
    if (!at[H("方案名称")] || !at[H("方案简述")]) continue;
    const skip = new Set([H(ID_H), H(NODES_H), H(OLD_HINT_H)]);
    // 有内容、但表头那一格空着的列也留着（原表「其他非节能通用性需求方案」T 列就是这样），列名记成「T列（原表没写列名）」，导出时带出来
    const named = new Set(hc.map(([c]) => c));
    const extra = [...new Set(data.slice(1).flatMap((x) => Object.keys(x.cells).map(Number)))].filter((c) => !named.has(c)).map((c) => [c, `${colName(c)}列（原表没写列名）`]);
    const own = [...hc.filter(([, t]) => !skip.has(H(t))), ...extra].sort((a, b) => a[0] - b[0]);
    const sh = { name, head: own.map(([, t]) => t), widths: own.map(([c]) => data.widths?.[c - 1] || null), freezeX: Math.max(0, (data.freezeX || 0) - hc.filter(([c, t]) => c <= (data.freezeX || 0) && skip.has(H(t))).length), hasId: !!at[H(ID_H)], hasNodes: !!at[H(NODES_H)], keys: own.map(([, t]) => fieldKey[H(t)]).filter(Boolean) };
    sheets.push(sh);
    let ord = 0;
    for (const { r, cells } of data.slice(1)) {
      const cols = {}, f = {};
      for (const [c, t] of own) {
        const v = clean(cells[c]);
        if (fieldKey[H(t)]) v && (f[fieldKey[H(t)]] = v);
        else if (v) cols[t] = v;
      }
      const id = sh.hasId ? clean(cells[at[H(ID_H)]]).toUpperCase() : "";
      const nodes = sh.hasNodes ? splitNodes(cells[at[H(NODES_H)]]) : null;
      if (!id && !nodes?.length && !Object.keys(cols).length && !Object.keys(f).length) continue; // 整行空的
      rows.push({ sheet: name, r, ord: ord++, id, nodes, cols, f, meta: metaOf(cols) });
    }
  }
  if (!sheets.length) throw new Error("表里没找到方案表：要有「方案名称」「方案简述」两列（用后台导出的表，或者房工的《方案库整理》表）");
  const exported = (book[HELP_SHEET] || []).find((x) => H(x.cells[1]) === AT_H)?.cells[2];
  return { sheets, rows, exportedAt: exported && !isNaN(Date.parse(exported)) ? Date.parse(exported) : null };
}

// 和后台现在的比，出预览和要发给接口的内容。
//   cur：{ recs: [{ id, sheet, ord, cols, f, …常用几项 }], bind: { 方案号: { id, at } }, layout }；schemes：首页方案号的 Set；max：每项最多几个字
//   reject：预览里点了「不是这条」的行（rowKey 的 Set），这些行不按相似度认，当新的一条
//   返回 { errors, warns, add, upd: [{ id, labels }], del, like: [{ key, r, sheet, id, was, now }], binds: [{ n, from, to }], same, payload: { layout, records } }
export function planImport(parsed, { recs, bind, layout = [] }, fields, schemes, max, reject = new Set()) {
  const errors = [], warns = [];
  const fieldName = Object.fromEntries(fields);
  const first = layout[0]?.name ?? parsed.sheets[0].name;
  const sheetOf = (r) => r.sheet || first; // 老数据没记是哪页：算第一页
  const old = Object.fromEntries(recs.map((r) => [r.id, r]));
  const got = new Set(parsed.sheets.map((s) => s.name));
  const info = Object.fromEntries(parsed.sheets.map((s) => [s.name, s]));
  // 1. 定编号：有编号列的按编号；没有的认
  const idOf = new Map();
  const seen = {};
  for (const x of parsed.rows) {
    if (!info[x.sheet].hasId) continue;
    if (x.id && !ID_OK.test(x.id)) errors.push(`「${x.sheet}」第 ${x.r} 行：编号「${x.id}」不对（应该像 N001；新加的一行编号空着）`);
    if (x.id) ((seen[x.id] ||= []).push(`${x.sheet}第 ${x.r} 行`), idOf.set(x, { id: x.id, how: "id" }));
  }
  for (const [id, at] of Object.entries(seen)) if (at.length > 1) errors.push(`编号 ${id} 出现了 ${at.length} 次（${at.join("、")}）`);
  const claimed = new Set([...idOf.values()].map((m) => m.id));
  const toMatch = parsed.rows.filter((x) => !info[x.sheet].hasId);
  const like = [];
  if (toMatch.length) {
    const m = matchRows(recs.filter((r) => !claimed.has(r.id)), toMatch, sheetOf, reject);
    for (const [x, v] of m) {
      idOf.set(x, v);
      if (v.how === "like") like.push({ key: rowKey(x), r: x.r, sheet: x.sheet, id: v.id, was: `${v.was.name || "（没写名称）"} / ${v.was.brief}`, now: `${x.meta.name || "（没写名称）"} / ${x.meta.brief}`, s: v.s });
    }
    for (const x of toMatch) if (reject.has(rowKey(x))) like.push({ key: rowKey(x), r: x.r, sheet: x.sheet, id: null, now: `${x.meta.name || "（没写名称）"} / ${x.meta.brief}` });
  }
  // 2. 每一行 → 记录
  const nodeAt = {};
  const add = [], upd = [];
  let same = 0;
  const records = parsed.rows.map((x) => {
    const id = idOf.get(x)?.id || null;
    const o = id && old[id];
    if (id && !o) warns.push(`「${x.sheet}」第 ${x.r} 行：后台没有编号 ${id}，会按这个编号新加一条`);
    const keys = info[x.sheet].keys;
    // 这页没有的内部资料列：照后台原来的（不当成清空）
    const f = { ...Object.fromEntries(fields.filter(([k]) => !keys.includes(k) && o?.f?.[k]).map(([k]) => [k, o.f[k]])), ...x.f };
    for (const [k, v] of Object.entries(f)) if (v.length > max) errors.push(`「${x.sheet}」第 ${x.r} 行「${fieldName[k]}」${v.length} 字，最多 ${max} 字`);
    // 绑定：这页有「对应首页方案号」列按表里的；没有就照旧
    const nodes = x.nodes ?? (o ? Object.entries(bind).filter(([, b]) => b?.id === o.id).map(([n]) => n) : []);
    for (const n of x.nodes || []) {
      if (!/^\d{1,6}$/.test(n)) errors.push(`「${x.sheet}」第 ${x.r} 行：方案号「${n}」不是数字`);
      else if (!schemes.has(n)) errors.push(`「${x.sheet}」第 ${x.r} 行：首页没有方案 ${n}`);
    }
    for (const n of nodes) (nodeAt[n] ||= []).push(`${x.sheet}第 ${x.r} 行`);
    if (!o) add.push({ r: x.r, sheet: x.sheet, id, name: x.meta.name, brief: x.meta.brief });
    else {
      const changed = [...new Set([...Object.keys(x.cols), ...Object.keys(o.cols || {})])].filter((h) => (x.cols[h] ?? "") !== (o.cols?.[h] ?? ""));
      const fchanged = fields.filter(([k]) => (f[k] ?? "") !== (o.f?.[k] ?? "")).map(([, t]) => t);
      if (changed.length || fchanged.length || sheetOf(o) !== x.sheet) {
        upd.push({ id, labels: [...fchanged, ...changed] });
        if (parsed.exportedAt && o.at > parsed.exportedAt && fchanged.length) warns.push(`${id}「${o.name || o.brief}」在导出之后后台又改过，导入会盖掉后台的改动`);
      } else same++;
    }
    return { id, sheet: x.sheet, ord: x.ord, cols: x.cols, f, nodes };
  });
  for (const [n, at] of Object.entries(nodeAt)) if (at.length > 1) errors.push(`方案 ${n} 写在了 ${at.length} 行里（${at.join("、")}），一个方案只能绑一条`);
  // 3. 这次表里没有的工作表：那几页的记录、绑定照旧留着
  const keepSheets = [...new Set(recs.map(sheetOf))].filter((s) => !got.has(s));
  if (keepSheets.length) warns.push(`表里没有「${keepSheets.join("」「")}」这几页：这几页的记录照旧留着，不删`);
  const kept = recs.filter((r) => keepSheets.includes(sheetOf(r)));
  for (const r of kept) records.push({ id: r.id, sheet: sheetOf(r), ord: r.ord, cols: r.cols || {}, f: r.f || {}, nodes: Object.entries(bind).filter(([, b]) => b?.id === r.id).map(([n]) => n) });
  const stay = new Set(records.map((r) => r.id).filter(Boolean));
  const del = recs.filter((r) => !stay.has(r.id)).sort(byOrd);
  // 4. 绑定变化
  const want = {};
  records.forEach((r, i) => r.nodes.forEach((n) => (want[n] = r.id || `新（${parsed.rows[i]?.sheet}第 ${parsed.rows[i]?.r} 行）`)));
  const binds = [];
  for (const n of new Set([...Object.keys(want), ...Object.keys(bind).filter((n) => bind[n]?.id)])) {
    const from = bind[n]?.id || null, to = want[n] || null;
    if (from === to) continue;
    binds.push({ n, from, to });
    if (parsed.exportedAt && bind[n]?.at > parsed.exportedAt) warns.push(`方案 ${n} 的绑定在导出之后后台又改过，导入会改成表里的`);
  }
  binds.sort((a, b) => a.n - b.n);
  if (!parsed.exportedAt && parsed.sheets.some((s) => s.hasId)) warns.push("这张表不是后台导出的（「说明」页里没有导出时间）：导入后以表为准，导出之后后台的改动没法提醒");
  const lay = [...parsed.sheets.map(({ name, head, widths, freezeX }) => ({ name, head, widths, freezeX })), ...layout.filter((s) => keepSheets.includes(s.name))];
  return { errors, warns, add, upd, del, like, binds, same, payload: { layout: lay, records } };
}
