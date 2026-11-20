// 从《方案库整理》表生成 server/notes-seed.json（新装的接口第一次启动时导入；已经在后台导入过表的库不再用它）。
//   node tools/notes-import.mjs <方案库整理.xlsx>            只对表、打印报告，不写文件
//   node tools/notes-import.mjs <方案库整理.xlsx> --write    写 server/notes-seed.json（版本号取文件名里的 8 位日期，或 --v 20261120）
// 读表、认编号的规矩和后台「内部资料」的导出 / 导入是同一套（src/home/notes-table.js、src/home/xlsx.js；2026-11-18 用户：「统一一下，包括导入时候的模板和要求」）：
//   - 表就是房工的《方案库整理》表：有「方案名称」「方案简述」两列的工作表都读，整行按列名存，内部资料那几列（server/note-fields.mjs）另存；
//   - 有「编号」列（后台导出的表）按编号；没有的按方案名称 / 简述 / 应用场景 / 原文件行号认回种子文件里原来的编号，认不出的给新编号；
//   - 有「对应首页方案号」列按表里的绑；没有的绑定跟着编号走（上一版种子文件里的）。
//   报告里「按相似度认的」要人看一眼：认错了就改用后台导出的表（带编号）来做。
// 只用 Node 自带模块。
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { unzip, readXlsx } from "../src/home/xlsx.js";
import { parseBook, planImport, META } from "../src/home/notes-table.js";
import { NOTE_FIELDS, NOTE_MAX } from "../server/note-fields.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SEED = process.env.NOTES_SEED || join(ROOT, "server/notes-seed.json"); // NOTES_SEED：试跑时写到别处，不碰仓库里的

export async function readBook(path) {
  return readXlsx(unzip(new Uint8Array(readFileSync(path))), (u8) => inflateRawSync(u8));
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const args = process.argv.slice(2);
  const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : null);
  const file = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--v");
  if (!file || !existsSync(file)) {
    console.error("用法：node tools/notes-import.mjs <方案库整理.xlsx> [--write] [--v 20261120]");
    process.exit(1);
  }
  const v = opt("--v") || basename(file).match(/(20\d{6})/)?.[1];
  if (!/^\d{8}$/.test(v || "")) throw new Error("版本号要 8 位日期：文件名里没有，就加 --v 20261120");
  const prev = existsSync(SEED) ? JSON.parse(readFileSync(SEED, "utf8")) : null;
  // 上一版种子：11-18 上午那版没有 cols（序号、名称……直接放在记录上），也认
  const recs = (Array.isArray(prev?.records) ? prev.records : []).map((r) => ({ ...r, ...(r.cols ? Object.fromEntries(META.map(([k, t]) => [k, r.cols[t] ?? ""])) : {}), at: null }));
  const bind = Object.fromEntries(Object.entries(prev?.bind || {}).map(([n, id]) => [n, { id, at: null }]));
  const tree = JSON.parse(readFileSync(join(ROOT, "data/index-tree.json"), "utf8"));
  const plan = planImport(parseBook(await readBook(file), NOTE_FIELDS), { recs, bind, layout: prev?.layout || [] }, NOTE_FIELDS, new Set(Object.keys(tree.schemes)), NOTE_MAX);
  const { errors, warns, add, upd, del, like, binds, same, payload } = plan;
  console.log(`《${basename(file)}》${payload.layout.map((s) => `「${s.name}」${payload.records.filter((r) => r.sheet === s.name).length} 行`).join("、")}；上一版种子 ${prev?.v ?? "没有"}（${recs.length} 条）`);
  if (errors.length) (console.log("要先在表里改好：\n" + errors.map((e) => "  " + e).join("\n")), process.exit(1));
  if (warns.length) console.log("请留意：\n" + warns.map((e) => "  " + e).join("\n"));
  console.log(`  不变 ${same}、改了 ${upd.length}、新增 ${add.length}、删掉 ${del.length}；绑定变化 ${binds.length} 处`);
  if (like.length) console.log("  按相似度认的（要人看一眼）：\n" + like.map((x) => `    「${x.sheet}」第 ${x.r} 行 ${x.now} → ${x.id}（原来 ${x.was}）`.replace(/\n/g, " ")).join("\n"));
  if (add.length && recs.length) console.log("  新增：\n" + add.map((x) => `    「${x.sheet}」第 ${x.r} 行 ${x.name || "（没写名称）"} / ${x.brief}`.replace(/\n/g, " ")).join("\n"));
  if (del.length) console.log("  删掉：\n" + del.map((r) => `    ${r.id} ${r.name} / ${r.brief}`.replace(/\n/g, " ")).join("\n"));
  // 编号和表里的序号一致（2026-11-20 用户定）：新加的行用「N + 三位序号」（序号 72 → N072、序号 120 → N120）；那个号已经有人用了、或序号不是数字，才接着最大的号往后排。
  //   已有的行照旧按编号 / 名称认，不跟着序号改号——序号重排了会在下面列出来，要统一就再做一次改编号（种子的 rename）
  const seqId = (r) => (/^\d{1,6}$/.test(String(r.cols?.["序号"] ?? "").trim()) ? "N" + String(+r.cols["序号"]).padStart(3, "0") : null);
  const taken = new Set([...recs.map((r) => r.id), ...payload.records.map((r) => r.id).filter(Boolean)]);
  let next = Math.max(0, ...[...taken].map((id) => (/^N\d+$/.test(id) ? +id.slice(1) : 0)));
  const records = payload.records.map((r) => {
    let id = r.id;
    if (!id) {
      id = seqId(r) && !taken.has(seqId(r)) ? seqId(r) : "N" + String(++next).padStart(3, "0");
      taken.add(id);
    }
    return { id, sheet: r.sheet, ord: r.ord, cols: r.cols, f: r.f, nodes: r.nodes };
  });
  const off = records.filter((r) => seqId(r) && seqId(r) !== r.id);
  if (off.length) console.log(`  编号和序号对不上 ${off.length} 条（表里序号重排过）：${off.slice(0, 8).map((r) => `${r.id}≠序号${r.cols["序号"]}`).join("、")}${off.length > 8 ? "……" : ""}`);
  const seedBind = {};
  for (const r of records) for (const n of r.nodes) seedBind[n] = r.id;
  console.log(`  绑定：${Object.keys(seedBind).length} 个首页方案`);
  if (!args.includes("--write")) console.log("（没写文件：加 --write 才写 server/notes-seed.json）");
  else {
    const seed = {
      _说明:
        "方案的内部资料初始导入（只给接口 server/auth.mjs 用，网页代码不引用），由 tools/notes-import.mjs 从《方案库整理》表生成，不手改。只给新装的库用：后台「内部资料」导入过表以后，以后台为准。" +
        "layout：表格的样子（工作表、列名、列序、列宽），后台导出照它写。records：表里每一行一条，id 是固定编号（N001……）；sheet / ord 是哪一页第几行；cols 是整行（按列名，内部资料那几列除外），f 是内部资料各项（键见 server/note-fields.mjs）。" +
        "bind：首页方案号（data/index-tree.json 的 schemes 键）→ 编号，只放确定的；拿不准的、没有原文件行号的不绑，管理员在后台绑。",
      v,
      src: basename(file),
      layout: payload.layout,
      records: records.map(({ nodes, ...r }) => r), // eslint-disable-line no-unused-vars
      bind: Object.fromEntries(Object.entries(seedBind).sort((a, b) => a[0] - b[0])),
      // 改编号（接口导入时只做一次，见 server/auth.mjs 的 renameNotes）：上一版种子带的照旧带着，没导入过那一版的库也能换对
      ...(prev?.rename && { rename: prev.rename }),
    };
    writeFileSync(SEED, JSON.stringify(seed, null, 1) + "\n");
    console.log(`已写 ${SEED}`);
  }
}
