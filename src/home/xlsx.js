// 读写 .xlsx 的最小实现（2026-11-18，后台「内部资料」导出 / 导入覆盖、tools/notes-import.mjs 共用）。不加依赖：
//   xlsx 就是一个 zip，里面是几份 xml。这里只做用得到的：读——每个工作表每一格的文字（共享字符串、行内字符串、数字原样当文字；
//   设了百分比格式的数字按百分数写成文字，0.075 →「7.5%」，和 Excel 里看到的一样）、列宽、冻结了几列；
//   写——几个工作表、全部写成文字格（行内字符串），表头加粗浅蓝底、自动换行、冻结表头和左边几列、列宽。不管公式、日期、合并单元格、图片、批注。
// 解压缩由调用的地方给（浏览器用 DecompressionStream，Node 用 zlib），所以这个文件在两边都能用。写出来的 zip 不压缩（xlsx 允许），几十 KB。

const dec = new TextDecoder();
const enc = new TextEncoder();

// ---------- zip ----------
const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(u8) {
  let c = 0xffffffff;
  for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
// 读 zip 目录：[{ name, method（0 不压缩 / 8 deflate）, data（还没解压的字节） }]
export function unzip(u8) {
  const v = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let e = u8.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error("不是 Excel（.xlsx）文件");
  const n = v.getUint16(e + 10, true);
  let p = v.getUint32(e + 16, true);
  const out = [];
  for (let i = 0; i < n; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error("Excel 文件坏了（zip 目录读不出来）");
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl));
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
    out.push({ name, method, data: u8.subarray(start, start + size) });
    p += 46 + nl + xl + cl;
  }
  return out;
}
// 打包（不压缩）：files = [[文件名, 文字]]
function zip(files) {
  const parts = [], dir = [];
  let off = 0;
  for (const [name, text] of files) {
    const nb = enc.encode(name), data = enc.encode(text), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x0800, true); // 文件名是 UTF-8
    h.setUint32(14, crc, true);
    h.setUint32(18, data.length, true);
    h.setUint32(22, data.length, true);
    h.setUint16(26, nb.length, true);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, 0x0800, true);
    c.setUint32(16, crc, true);
    c.setUint32(20, data.length, true);
    c.setUint32(24, data.length, true);
    c.setUint16(28, nb.length, true);
    c.setUint32(42, off, true);
    parts.push(new Uint8Array(h.buffer), nb, data);
    dir.push(new Uint8Array(c.buffer), nb);
    off += 30 + nb.length + data.length;
  }
  const size = dir.reduce((a, x) => a + x.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, off, true);
  const all = [...parts, ...dir, new Uint8Array(end.buffer)];
  const u8 = new Uint8Array(all.reduce((a, x) => a + x.length, 0));
  let p = 0;
  for (const x of all) (u8.set(x, p), (p += x.length));
  return u8;
}

// ---------- 读 ----------
const unxml = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, x) => (x[0] === "#" ? String.fromCodePoint(x[1] === "x" || x[1] === "X" ? parseInt(x.slice(2), 16) : +x.slice(1)) : { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[x.toLowerCase()]));
// 一段 <si> / <is> 里的文字：所有 <t> 拼起来，注音（<rPh>）不要
const textOf = (x) => [...x.replace(/<rPh\b[\s\S]*?<\/rPh>/g, "").matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((m) => unxml(m[1])).join("");
const attr = (s, k) => s?.match(new RegExp(`\\b${k}="([^"]*)"`))?.[1];
const colNo = (ref) => [...ref.match(/^[A-Z]+/)[0]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
// 百分比格式：内置 9（0%）、10（0.00%），或自定义格式里带 %（参考表用的是「0.#%」「0.##%」）
const pctText = (v) => `${+(Number(v) * 100).toPrecision(12)}%`;
// entries：unzip() 的结果；inflate(字节) → 解压后的字节（可以是 Promise）。
// 返回 { 工作表名: [{ r: 行号, cells: { 列号: 文字 } }] }，按工作表顺序；每个数组另带 widths（第 n 列宽 = widths[n-1]，没设的为空）和 freezeX（冻结了左边几列）
export async function readXlsx(entries, inflate) {
  const files = {};
  for (const x of entries) files[x.name] = x;
  const text = async (name) => {
    const x = files[name];
    if (!x) return null;
    if (x.method === 0) return dec.decode(x.data);
    if (x.method === 8) return dec.decode(await inflate(x.data));
    throw new Error(`Excel 里的 ${name} 用了不认识的压缩方式`);
  };
  const ss = [...((await text("xl/sharedStrings.xml")) || "").matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));
  const styles = (await text("xl/styles.xml")) || "";
  const codes = Object.fromEntries([...styles.matchAll(/<numFmt\b([^>]*)\/?>/g)].map((m) => [attr(m[1], "numFmtId"), unxml(attr(m[1], "formatCode") || "")]));
  const xfs = styles.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/)?.[1] || "";
  const pct = [...xfs.matchAll(/<xf\b([^>]*?)\/?>/g)].map((m) => {
    const id = attr(m[1], "numFmtId");
    return id === "9" || id === "10" || /%/.test((codes[id] || "").replace(/"[^"]*"/g, ""));
  });
  const wb = await text("xl/workbook.xml"), rels = await text("xl/_rels/workbook.xml.rels");
  if (!wb || !rels) throw new Error("不是 Excel（.xlsx）文件");
  const relOf = Object.fromEntries([...rels.matchAll(/<Relationship\b([^>]*)\/?>/g)].map((m) => [attr(m[1], "Id"), attr(m[1], "Target")]));
  const out = {};
  for (const m of wb.matchAll(/<sheet\b([^>]*)\/?>/g)) {
    let t = relOf[attr(m[1], "r:id")];
    if (!t) continue;
    t = t.replace(/^\//, "");
    if (!t.startsWith("xl/")) t = "xl/" + t;
    const xml = await text(t);
    if (!xml) continue;
    const rows = [];
    for (const r of xml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
      const cells = {};
      for (const c of r[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const a = c[1], body = c[2] || "", type = attr(a, "t");
        const v = body.match(/<v>([\s\S]*?)<\/v>/)?.[1];
        const num = !type || type === "n";
        const val = type === "s" ? ss[+v] : type === "inlineStr" ? textOf(body) : v != null ? (num && pct[+attr(a, "s")] && !isNaN(+v) ? pctText(v) : unxml(v)) : null;
        if (val != null && val !== "") cells[colNo(attr(a, "r"))] = val;
      }
      rows.push({ r: +attr(r[1], "r"), cells });
    }
    rows.widths = [];
    for (const c of xml.matchAll(/<col\b([^>]*?)\/?>/g)) {
      const lo = +attr(c[1], "min"), hi = Math.min(+attr(c[1], "max"), lo + 200), w = +attr(c[1], "width");
      if (attr(c[1], "customWidth") === "1" || attr(c[1], "customWidth") === "true") for (let i = lo; i <= hi; i++) rows.widths[i - 1] = Math.round(w * 10) / 10;
    }
    rows.freezeX = +(xml.match(/<pane\b[^>]*\bxSplit="(\d+)"[^>]*\bstate="frozen"/)?.[1] || 0);
    out[unxml(attr(m[1], "name") || "")] = rows;
  }
  return out;
}
// 浏览器：一个 File / Blob → readXlsx 的结果
export async function readXlsxFile(file) {
  const u8 = new Uint8Array(await file.arrayBuffer());
  const inflate = async (data) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
  return readXlsx(unzip(u8), inflate);
}

// ---------- 写 ----------
const esc = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const colName = (n) => {
  let s = "";
  for (; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="等线"/><family val="2"/></font><font><b/><sz val="11"/><name val="等线"/><family val="2"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE7EFF9"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="49" fontId="1" fillId="2" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="常规" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
// sheets：[{ name, widths: [列宽（字符数），空的用默认], freezeX: 冻结左边几列, rows: [[文字…]] }]，第一行是表头（冻结）。
//   所有格都是文字格式（「8」「51、129」「10%」不会被 Excel 改成数字）
export function writeXlsx(sheets) {
  const ws = sheets.map((s) => {
    const rows = s.rows
      .map((row, i) => `<row r="${i + 1}">${row.map((v, j) => (v == null || v === "" ? "" : `<c r="${colName(j + 1)}${i + 1}" t="inlineStr" s="${i ? 1 : 2}"><is><t xml:space="preserve">${esc(v)}</t></is></c>`)).join("")}</row>`)
      .join("");
    const n = Math.max(s.widths?.length || 0, ...s.rows.map((r) => r.length));
    const cols = n ? `<cols>${Array.from({ length: n }, (_, j) => `<col min="${j + 1}" max="${j + 1}" width="${s.widths?.[j] || 12}" customWidth="1" style="1"/>`).join("")}</cols>` : "";
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0">${s.freezeX ? `<pane xSplit="${s.freezeX}" ySplit="1" topLeftCell="${colName(s.freezeX + 1)}2" activePane="bottomRight" state="frozen"/>` : `<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>`}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>${cols}<sheetData>${rows}</sheetData></worksheet>`;
  });
  const files = [
    ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${ws.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${ws.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${ws.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", STYLES],
    ...ws.map((x, i) => [`xl/worksheets/sheet${i + 1}.xml`, x]),
  ];
  return zip(files);
}
