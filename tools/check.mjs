// 一键检查：npm run check
// 查的是「多人各改各的以后最容易对不上」的地方。❌ 必须修（退出码 1）；⚠️ 提醒，按场景编号分组，各自认领。
// 只读，不改任何文件。
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { SCENES } from "../src/scenes.js";

const root = new URL("..", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const has = (p) => existsSync(new URL(p, root));
const json = (p) => JSON.parse(read(p));
const file = (id) => id.replace(/\//g, "_");

const errors = [];
const warns = new Map(); // 场景名 / "公共" → [提醒]
const warn = (who, text) => (warns.get(who) ?? warns.set(who, []).get(who)).push(text);
const fail = (text) => errors.push(text);

const SCENARIOS = json("data/scenarios.json");
const PRODUCTS = json("data/products.json");
const BUYERS = json("data/buyers.json");
const ids = new Set(PRODUCTS.map((p) => p.id));

// ---------- 1. 生成的页面和生成脚本是否同步 ----------
// 首页、产品页、场景页的入口 html 都由 build-scenes.mjs 生成（首页是 src/home/ 的入口，其余是新框架 app/ 的入口），不能手改、不能被旧分支盖掉
for (const script of ["build-scenes.mjs"]) {
  try {
    execFileSync(process.execPath, [script, "--check"], { cwd: root, stdio: "pipe" });
  } catch (e) {
    fail(`${script} 生成的页面和仓库里的不一致：${String(e.stdout || e.stderr).trim()}。跑 npm run gen 后一起提交；别手改生成出来的 html。`);
  }
}

// ---------- 2. 场景清单 ↔ 矩阵数据 ↔ 场景目录 ----------
const byName = new Map(SCENARIOS.map((s) => [s.name, s]));
const slugs = new Set();
const nos = new Set();
for (const s of SCENES) {
  if (!Number.isInteger(s.no)) fail(`src/scenes.js 的「${s.name}」没写编号 no`);
  else if (nos.has(s.no)) fail(`src/scenes.js 里编号 no 重复：${s.no}`);
  nos.add(s.no);
  if (slugs.has(s.slug)) fail(`src/scenes.js 里 slug 重复：${s.slug}`);
  slugs.add(s.slug);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.slug)) fail(`场景目录名要用小写英文和 -：${s.slug}`);
  if (!s.hidden && !byName.has(s.name)) fail(`src/scenes.js 的「${s.name}」在 data/scenarios.json 里找不到同名场景`); // hidden 的场景（首页不显示）可以不在矩阵里
  if (!has(`exhibits/${s.slug}/main.js`)) fail(`缺 exhibits/${s.slug}/main.js`);
}
for (const s of SCENARIOS) if (!SCENES.some((x) => x.name === s.name)) warn("公共", `矩阵里的「${s.name}」还没有场景（src/scenes.js 没登记）`);
const order = SCENARIOS.map((s) => s.name).filter((n) => SCENES.some((x) => x.name === n));
if (order.join() !== SCENES.map((s) => s.name).filter((n) => byName.has(n)).join()) warn("公共", "src/scenes.js 的顺序和矩阵（data/scenarios.json）不一致，左右箭头会按 scenes.js 的顺序走");
for (const dir of readdirSync(new URL("exhibits/", root))) if (!slugs.has(dir) && !dir.startsWith(".")) warn("公共", `exhibits/${dir}/ 不在 src/scenes.js 里，首页和箭头都进不去`);

// ---------- 3. 矩阵数据本身 ----------
for (const s of SCENARIOS)
  s.solutions.forEach((sol, i) => {
    const where = `${s.name} 方案 ${i + 1}「${sol.name}」`;
    for (const t of sol.targets ?? []) if (!BUYERS[t]) fail(`${where} 的卖给谁写了 ${t}，data/buyers.json 里没有`);
    if (!sol.products.length) warn(s.name, `方案 ${i + 1}「${sol.name}」没有产品`);
    for (const p of sol.products) {
      if (!ids.has(p)) warn(s.name, `方案 ${i + 1} 用到 ${p}，产品库 data/products.json 里没有（产品页和 3D 模型都缺）`);
      else if (!has(`public/thumbs/${file(p)}.png`)) warn(s.name, `${p} 缺缩略图 public/thumbs/${file(p)}.png（方案面板里显示裂图）`);
    }
  });

// ---------- 4. 产品库 ----------
const block = (text, head) => text.slice(text.indexOf(head) + head.length, text.indexOf("\n};", text.indexOf(head)));
const builders = new Set([...block(read("src/product-models.js"), "const BUILDERS = {").matchAll(/^\s+"([^"]+)":\s/gm)].map((m) => m[1]));
for (const p of PRODUCTS) {
  if (!builders.has(p.id)) warn("公共", `产品 ${p.id} 在 src/product-models.js 的 BUILDERS 里没有 3D 造型（会显示成灰色占位块）`);
  if (!p.role) warn("公共", `产品 ${p.id} 没写 role（点产品卡片时的作用说明）`);
  if (!has(`public/thumbs/${file(p.id)}.png`)) warn("公共", `产品 ${p.id} 缺缩略图 public/thumbs/${file(p.id)}.png`);
  if (p.photo && !has(`public/photos/${p.photo}.png`)) warn("公共", `产品 ${p.id} 的参考照片 public/photos/${p.photo}.png 不存在`);
}
for (const b of builders) if (!ids.has(b)) warn("公共", `src/product-models.js 的 BUILDERS 里有 ${b}，data/products.json 没有这个产品`);

// ---------- 5. 每个场景自己的文件 ----------
for (const s of SCENES) {
  const path = `exhibits/${s.slug}/main.js`;
  if (!has(path)) continue;
  const kit = `exhibits/${s.slug}/kit/exhibit-kit.js`;
  if (!has(kit)) { fail(`缺 ${kit}（每个场景自带一份框架）`); continue; }
  const LEGEND = new Set([...block(read(kit), "const LEGEND = {").matchAll(/^\s+"?([^\s:"]+)"?:\s*"#[0-9a-f]{6}"/gim)].map((m) => m[1]));
  const code = read(path) + (has(`exhibits/${s.slug}/model.mjs`) ? read(`exhibits/${s.slug}/model.mjs`) : "");
  if (!s.hidden && !has(`assets/scenes/${s.slug}.png`)) warn(s.name, `缺首页缩略图 assets/scenes/${s.slug}.png（首页显示「预览 →」占位），做法见 CLAUDE.md「写场景速查」`);
  // 图例：括号配平取出整个数组；["名称", "#颜色"] 是自带颜色的写法，只检查单独写的名字
  const at = code.search(/legend:\s*\[/);
  let legend = "";
  if (at >= 0) {
    let i = code.indexOf("[", at), depth = 0;
    for (const start = i; i < code.length; i++) {
      if (code[i] === "[") depth++;
      else if (code[i] === "]" && --depth === 0) { legend = code.slice(start + 1, i); break; }
    }
  }
  const named = legend.replace(/\[\s*"[^"]*"\s*,\s*"[^"]*"\s*\]/g, "");
  for (const m of named.matchAll(/"([^"]+)"/g)) if (!LEGEND.has(m[1])) warn(s.name, `图例「${m[1]}」在公共颜色表里没有，色块会是空的：改用本场景 kit/exhibit-kit.js 的 LEGEND 里的名字，或写成 ["${m[1]}", "#颜色"]`);
  for (const m of code.matchAll(/X\.product\(\s*"([^"]+)"|din\([^,]+,\s*"([^"]+)"/g)) {
    const id = m[1] ?? m[2];
    if (!ids.has(id)) fail(`${path}：X.product / din 用了型号 "${id}"，产品库 data/products.json 里没有，这个场景页会直接报错打不开`);
  }
  for (const m of code.matchAll(/piece\(\s*"([^"]+)"/g)) if (!ids.has(m[1])) warn(s.name, `piece("${m[1]}")：产品库没有这个型号，它永远不会出现`);
}

// ---------- 输出 ----------
const number = Object.fromEntries(SCENES.map((s) => [s.name, `${String(s.no).padStart(2, "0")} `]));
const rank = ["公共", ...SCENES.map((s) => s.name)];
for (const [who, list] of [...warns].sort((a, b) => rank.indexOf(a[0]) - rank.indexOf(b[0]))) {
  console.log(`\n⚠️  ${number[who] ?? ""}${who}`);
  for (const t of [...new Set(list)]) console.log(`   - ${t}`);
}
if (errors.length) {
  console.log("\n❌ 必须修：");
  for (const t of errors) console.log(`   - ${t}`);
  process.exit(1);
}
console.log(`\n✅ 没有必须修的问题（${[...warns.values()].flat().length} 条提醒）`);
