// 百宝箱的登录、价格、分享、后台接口（2026-11-11）。只用 Node 自带的模块，不用 npm install，Node 18 以上都能跑。
// 设计和为什么这样做：公司知识库 03-项目/飞奕百宝箱/15；服务器上怎么部署：同目录 16（给服务器管理员）。
//
// 管什么：
//   - 账号 → 角色 → 能看哪些页、看不看价格、打几折、能不能发分享链接（都在后台 admin 账号里改，不用改代码）；
//   - 价格只在这里算：网页里不放任何单价，登录后按这个账号的折扣算好再给（GET /api/prices）；
//   - 分享给客户：生成随机链接，客户不用登录，只能看这一条方案和它的 3D，一个价格都拿不到；
//   - 方案的内部资料（2026-11-16 用户：如何准确评估节能空间、理想客户、不适合安装的情况、节能不及预期时的保底节能措施、保底需要追加的投资；
//     11-18 用户「源文件里还有个 原文备注/限制条件 字段，也加上」，
//     「不是展示给客户的」「分享给客户的链接里不显示」「内部的账号自己看允许看到」）：和价格一个做法，只在这里的库里，网页文件里没有；
//     角色开了「能看内部资料」才给（GET /api/notes），没登录、没开的角色、客户分享链接一个字都拿不到。不受「显示价格」总开关管；
//     对外的（单项节能率、能耗基准、占系统能耗、系统整体节能率、节能原理）在 3D「节能效益」里给客户看，不归这里；
//     存法（2026-11-18 用户：「给每条记录赋一个 id……给确定的方案绑定上唯一的 id，这样后面随便怎么更新文档，都能对应上」）：
//     《方案库整理》表的每一行是一条记录，首页方案绑定到编号上；编号 = N + 表里的序号（序号 48 = N048，11-20 用户定和序号统一，见 renameNotes），已有行的序号不再重排、新方案往后加号；拿不准的不绑，管理员在后台「内部资料」里绑；
//   - /gate：给 nginx 的 auth_request 用（每个页面先问这里能不能看），只听本机，外面访问不到。
//
// 地址规范（2026-11-12）：网站根目录 <根> 线上是 https://3d.feiyikj.cn/baibaoxiang/（BBX_BASE=/baibaoxiang），本机是 http://127.0.0.1:5188/。
//   对外的接口一律在 <根>/api/ 下面，nginx 只按 /baibaoxiang/api/ 这一个前缀转过来（原样带着前缀，这里去掉 BBX_BASE 再认；不带前缀的本机开发也认）：
//     GET  api/auth/me                     我是谁、能看什么（没登录 401）
//     POST api/auth/login | logout | password
//     GET  api/auth/dingtalk               钉钉扫码登录：跳到钉钉；GET api/auth/dingtalk/callback 钉钉跳回来（11-19，见「钉钉扫码登录」一段）
//     GET  api/prices                      这个账号看到的单价
//     GET  api/notes                       方案的内部资料（角色开了「能看内部资料」才有；没登录 401、没开 403）
//     POST api/share                       发分享链接；GET api/share/<码>  客户打开分享链接
//     GET  api/admin/state | audit         后台（只有管理员）
//     POST api/admin/user | role | prices | settings | share | notes | note-bind
//     api/parse                            AI 找方案，是另一个程序（server/parse.mjs，8787），不在这里
//   只给本机 nginx 用、外面访问不到：GET /gate（auth_request）、GET /health。
//   页面：<根>/、<根>/login/、<根>/products/…、<根>/exhibits/<文件夹>/…；后台 <根>/?tab=admin；客户分享链接 <根>/?s=<码>。
//   网页里算这些地址统一用 app/base.ts 的 apiUrl()、siteUrl()，不手写相对地址。
//   登录 cookie 是唯一不跟 /baibaoxiang 走的：线上用 __Host- 前缀（防同域名其他子域塞 cookie），浏览器规定这种 cookie 的 Path 必须是 /。
//
// 数据放在 BBX_DATA 目录（db.json、audit.log、backup/），不能放在网站目录里（放进去谁都能下载）。
// 内部资料的初始内容在同目录 notes-seed.json（tools/notes-import.mjs 从用户给的方案库整理表导出），上线时和这个文件一起传，见下面 seedNotes。
// 本机运行：npm run auth（数据在 server/.data/，不进 git）。库里还没有账号时，启动会自动建管理员 admin，初始密码 1（2026-11-12 用户定，先这样用），登录后在右上角「修改密码」改掉。
// 服务器：systemd 带 /etc/bbx-api/env 启动（PORT、HOST、BBX_DATA、BBX_ORIGIN、BBX_BASE），见 16。
//
// 安全做法（2026-11-11 对照 OWASP Password Storage / CSRF Prevention Cheat Sheet、nginx auth_request 官方说明）：
//   - 密码：scrypt 加盐，N=2^15 r=8 p=3（OWASP 列的和 N=2^17 r=8 p=1 等效的一档，占 32 MiB）；库里只存散列和参数，参数以后能升级；
//   - 登录状态：32 字节随机令牌放在 HttpOnly + SameSite=Lax（线上再加 Secure、__Host- 前缀）的 cookie 里，库里只存令牌的 sha256；
//   - 防跨站提交：所有改东西的请求只收 POST + application/json，必须带 X-BBX: 1，Origin 必须是自己的网址（没有 Origin 一律拒），
//     Sec-Fetch-Site 有的话必须是 same-origin；不发任何 CORS 头；GET 请求不改任何数据（分享链接的打开次数除外）；
//   - 防猜密码：同一账号连错 5 次锁 15 分钟，同一 IP 15 分钟里错 20 次也锁；账号不存在时照样算一遍散列，看不出账号在不在；
//     密码散列同时最多算 2 个，排队超过 20 个直接拒（免得有人狂刷把内存吃光）；nginx 另外按 IP 限速；
//   - 不能把最后一个管理员停掉、删掉、改成别的角色；停用、重置密码、删账号都会让这个人已经登录的地方马上失效；
//   - 谁什么时候登录、建账号、改折扣、改价格、发分享链接，都记在 audit.log（不记密码、不记价格数字）；db.json 每天自动备份一份，留 30 天。
import { createServer } from "node:http";
import { randomBytes, scrypt, createHash, timingSafeEqual } from "node:crypto";
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync, appendFileSync, readdirSync, unlinkSync, openSync, fsyncSync, closeSync, copyFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { NOTE_FIELDS, NOTE_MAX } from "./note-fields.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ENV = process.env;
const PORT = +ENV.PORT || 8788;
const HOST = ENV.HOST || "127.0.0.1"; // 只听本机：外面只能经 nginx 进来
const DATA = ENV.BBX_DATA || join(HERE, ".data");
// 自己的网址（Origin 检查用；第一个是 https 的就按线上处理：cookie 加 Secure 和 __Host- 前缀）
const ORIGINS = (ENV.BBX_ORIGIN || "http://127.0.0.1:5188,http://localhost:5188").split(",").map((s) => s.trim()).filter(Boolean);
const BASE = (ENV.BBX_BASE ?? "/baibaoxiang").replace(/\/$/, ""); // 网站在哪个子目录（本机 vite 是根目录，网址里没有这一段，也照样认）
const SECURE = ORIGINS[0].startsWith("https://");
const COOKIE = SECURE ? "__Host-bbx" : "bbx";
export const PAGES = ["schemes", "ai", "products", "scenes"]; // 方案库 / AI 找方案 / 产品库 / 场景库
const DAY = 864e5;

// ---------- 数据：一个 JSON 文件（账号几十个、记录很少，够用） ----------
// 持久化（2026-11-12 用户：「做好持久化存储」）：
//   - 数据只在 BBX_DATA（线上 /var/lib/bbx-api），和程序目录、网站目录分开：传新程序、传新网页、重启都不碰它；
//   - 每次改动整份写临时文件 → 落盘（fsync）→ 改名 → 目录也落盘：写一半断电，留下的要么是旧的一份、要么是新的一份，不会半截；
//   - 自动备份（backup/）：每天一份留 30 天；每次启动（= 每次传新程序）再留一份「启动前」，留最近 10 份，升级出问题能退回；
//   - db.json 坏了（读不出来）：原文件改名留着，自动拿最新一份能读的备份接着跑，日志里写清楚；备份也全坏了就不启动
//     （宁可网站打不开，也不能当成空库重来——那样会把账号、价格全清掉，还会重新建一个初始密码的 admin）；
//   - 以后程序加了新设置、新字段，老数据启动时自动补默认值（shape），不用手改数据文件；
//   - 后台「设置」里能看备份情况、下载一份完整备份存到自己电脑（服务器坏了也能恢复）。
mkdirSync(join(DATA, "backup"), { recursive: true, mode: 0o700 });
const DB = join(DATA, "db.json");
const AUDIT = join(DATA, "audit.log");
const BK = join(DATA, "backup");
const stamp = (d = new Date()) => d.toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15); // 20261112-014233（UTC）
function seedPrices() {
  // 第一次启动：单价先用仓库里的模拟价（data/prices.json，标 mock），管理员在后台改成真实价；BBX_SEED_PRICES= 留空就不导入
  const f = ENV.BBX_SEED_PRICES ?? join(HERE, "../data/prices.json");
  if (!f || !existsSync(f)) return {};
  const j = JSON.parse(readFileSync(f, "utf8"));
  return Object.fromEntries(Object.entries(j).filter(([k, v]) => !k.startsWith("_") && typeof v === "number").map(([k, v]) => [k, { price: v, mock: true }]));
}
// showPrices：价格总开关（2026-11-12 用户：后台加一个开关，控制所有账号显示不显示价格）。关着时谁都拿不到价格（管理员也是），
//   网页上配置清单、产品库、产品详情页都不显示价格，后台也不放「价格」页。默认关：模拟价不准，老数据没有这一项时也按关补上，升级不会突然冒出价格
// dtRole：钉钉扫码第一次登录自动建的账号用哪个角色。空着 = 自带的「公司同事（钉钉）」（staff）。
//   11-19 先按用户「默认客户角色权限」用「客户」，同一天用户用钉钉登进来只看得到方案库，说「按照最优方案来做一个默认的配置」，改成 staff
const DEFAULT_SETTINGS = { requireLogin: true, shareDays: 30, sessionDays: 7, showPrices: false, dtRole: null };
const BUILTIN_ROLES = [
  { id: "admin", name: "管理员", admin: true, builtin: true, pages: [...PAGES], showPrice: true, canShare: true, pct: 100 },
  { id: "default", name: "默认（原价）", builtin: true, pages: [...PAGES], showPrice: true, canShare: true, pct: 100, notes: true },
  // 钉钉扫码进来的人默认用这个（11-19）：钉钉只放公司钉钉组织里的人进来（官方：企业内部应用「仅限本组织内用户使用」，接口还核对组织编号），
  // 所以按内部账号给——四个页面都能看、能看内部资料（11-16 用户定内部资料「只给内部账号看」）、能发分享链接；
  // 价格最敏感，默认不看（要看就在后台给这个角色打开）；永远不是管理员。自带角色：后台能改权限，不能删
  { id: "staff", name: "公司同事（钉钉）", builtin: true, pages: [...PAGES], showPrice: false, canShare: true, pct: 100, notes: true },
];
let DT_MOVED = null; // 启动时从「客户」挪到 staff 的钉钉账号（shape 里记下，服务起来后再写操作记录）
// 内部资料的各项（键 → 表头原文）和每项字数上限：在 note-fields.mjs（tools/notes-import.mjs 也用）。网页上的字段名从接口拿，网页文件里不放
export { NOTE_FIELDS };
// 记录 = 《方案库整理》表的一行（2026-11-18 用户：导出要和他给的参考表「一模一样」，导入也按这个表）：
//   整行按列名存在 cols（内部资料那几列除外，那几列在 f）；后台列表、认编号常用的几项从 cols 里按列名取（和 src/home/notes-table.js 的 META 一致）
const NOTE_META = { seq: "序号", name: "方案名称", brief: "方案简述", invest: "投资档", sys: "系统类型", scene: "应用场景", line: "原文件行号" };
const noteMeta = (cols) => Object.fromEntries(Object.entries(NOTE_META).map(([k, h]) => [k, String(cols?.[h] ?? "")]));
const sameObj = (a = {}, b = {}) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => a[k] === b[k]);
// 整行：列名 → 文字（最多 80 列、列名 60 字、每格 NOTE_MAX 字），空格子不存
function cleanCols(x) {
  const out = {};
  if (!x || typeof x !== "object" || Array.isArray(x)) return out;
  for (const [h, v] of Object.entries(x).slice(0, 80)) {
    const k = String(h).trim().slice(0, 60), t = v == null ? "" : String(v).replace(/\r\n?/g, "\n").trim().slice(0, NOTE_MAX);
    if (k && t) out[k] = t;
  }
  return out;
}
// 表格的样子（导出照它写）：[{ name 工作表名, head [列名，照原表顺序，含内部资料那几列], widths [列宽], freezeX 冻结左边几列 }]
function cleanLayout(x) {
  if (!Array.isArray(x)) return [];
  return x
    .slice(0, 10)
    .map((t) => ({
      name: String(t?.name ?? "").trim().slice(0, 31),
      head: (Array.isArray(t?.head) ? t.head : []).slice(0, 80).map((h) => String(h ?? "").trim().slice(0, 60)).filter(Boolean),
      widths: (Array.isArray(t?.widths) ? t.widths : []).slice(0, 80).map((v) => (Number.isFinite(+v) && +v > 0 && +v < 200 ? Math.round(+v * 10) / 10 : null)),
      freezeX: Math.min(10, Math.max(0, Math.floor(+t?.freezeX || 0))),
    }))
    .filter((t) => t.name && t.head.length);
}
// 角色能不能看内部资料：老库的角色没有这一项（11-16 以前建的）——管理员一直能看，自带的「默认（原价）」当开，其余（例如用户自己建的「客户」）当关
const notesOk = (r) => !!(r.admin || (r.notes ?? r.id === "default"));
const fresh = () => ({
  v: 1,
  // requireLogin：整站要登录才能看。11-19 起一直是 true、后台关不了（gate 也不再看它），留着这个字段只为网页那边的老写法
  settings: { ...DEFAULT_SETTINGS },
  roles: BUILTIN_ROLES.map((r) => ({ ...r, pages: [...r.pages] })),
  users: [],
  prices: seedPrices(),
  shares: [],
  sessions: [],
  // 内部资料（2026-11-18 起）：
  //   noteRecs：编号 → { id, sheet（表里哪一页）, ord（页里第几行）, cols（整行，按列名；内部资料那几列除外）, seq, name, brief, invest, sys, scene, line（从 cols 取，后台列表用）,
  //             f: { 字段键: 内容 }, at, by（后台改内容的时间、谁；为空 = 内容还是表里的）, seed（最近从哪一版种子来）, gone（新表里没有了：哪一版） }
  //   noteLayout：表格的样子（工作表、列名、列序、列宽），导出照它写，见 cleanLayout
  //   noteBind：首页方案号（?node=，data/index-tree.json 的 schemes 键）→ { id（绑哪条记录；null = 管理员解绑了）, at, by（为空 = 表里带来的绑定） }
  noteRecs: {},
  noteBind: {},
  noteLayout: [],
  notesSeed: null, // 导入过哪一版 notes-seed.json（"版本#内容摘要"，同一版改了内容也会重新导入）
});
// 11-16～11-17 的老库按方案号存（notes: { 方案号: { f, at, by, seed } }）：后台改过的转成一条记录（编号 L + 方案号）并绑回原方案；
// 没改过的（都是 11-13 表导入的）丢掉，启动时由新表重新导入
function migrateNotes(d) {
  if (!d.notes || typeof d.notes !== "object" || Array.isArray(d.notes)) return void delete d.notes;
  for (const [k, x] of Object.entries(d.notes)) {
    if (!x?.at || !/^\d{1,6}$/.test(k)) continue;
    const id = "L" + k;
    const cols = { 方案名称: `方案 ${k} 原来的内部资料`, 方案简述: "11-18 改存法前在后台改过的" };
    d.noteRecs[id] = { id, sheet: null, ord: null, cols, ...noteMeta(cols), f: x.f || {}, at: x.at, by: x.by ?? null, seed: null };
    d.noteBind[k] ??= { id, at: x.at, by: x.by ?? null };
  }
  delete d.notes;
}
// 老数据补齐新字段（只补缺的，不改已有的）
function shape(d) {
  if (!d || typeof d !== "object" || !Array.isArray(d.users)) throw new Error("不是百宝箱的数据文件");
  d.v ??= 1;
  d.settings = { ...DEFAULT_SETTINGS, ...(d.settings || {}) };
  d.settings.requireLogin = true; // 11-19 起整站一律要登录：以前在后台关掉过的，启动时改回开
  d.roles = Array.isArray(d.roles) ? d.roles : [];
  for (const r of BUILTIN_ROLES) if (!d.roles.some((x) => x.id === r.id)) d.roles.push({ ...r, pages: [...r.pages] });
  // 11-19 钉钉默认角色从「客户」改成 staff：之前自动建、还在「客户」上、管理员也没在设置里指定过角色的钉钉账号挪过去（只做一次，dtStaffV 记着）
  if (!d.dtStaffV) {
    const kehu = d.roles.find((r) => r.name === "客户" && !r.admin);
    DT_MOVED = [];
    if (kehu && !d.settings.dtRole) for (const u of d.users) if (u.dt && u.roleId === kehu.id) ((u.roleId = "staff"), DT_MOVED.push(u.username));
    d.dtStaffV = 1;
  }
  d.prices = d.prices && typeof d.prices === "object" ? d.prices : {};
  d.shares = Array.isArray(d.shares) ? d.shares : [];
  d.sessions = Array.isArray(d.sessions) ? d.sessions : [];
  const obj = (x) => (x && typeof x === "object" && !Array.isArray(x) ? x : {});
  d.noteRecs = obj(d.noteRecs);
  d.noteBind = obj(d.noteBind);
  d.noteLayout = Array.isArray(d.noteLayout) ? d.noteLayout : [];
  if ("notes" in d) migrateNotes(d);
  d.notesSeed ??= null;
  delete d.notesImport; // 11-18 试过「后台导入 Excel」，当天用户说先去掉
  return d;
}
const backups = () => readdirSync(BK).filter((n) => /^db-.+\.json$/.test(n)).sort((a, b) => statSync(join(BK, a)).mtimeMs - statSync(join(BK, b)).mtimeMs);
function fromBackup(why) {
  for (const n of backups().reverse()) {
    try {
      const d = shape(JSON.parse(readFileSync(join(BK, n), "utf8")));
      console.error(`[bbx-api] ${why}：已改用最新一份能读的备份 backup/${n} 接着跑（这份之后的改动没了，看操作记录补）`);
      return d;
    } catch {
      /* 这份也坏了，试更早的 */
    }
  }
  throw new Error(`${why}，备份也都读不出来，不启动（数据目录 ${DATA}；坏文件改名成 db.json.corrupt-…）`);
}
function loadDb() {
  if (!existsSync(DB)) {
    // 真正的第一次：数据目录里什么都没有。有备份或坏文件说明以前有过数据，不能当空库重来（自动重启时也一样）
    const used = backups().length || readdirSync(DATA).some((n) => n.startsWith("db.json.corrupt-"));
    return used ? fromBackup("db.json 不见了") : fresh();
  }
  try {
    return shape(JSON.parse(readFileSync(DB, "utf8")));
  } catch (e) {
    const bad = `${DB}.corrupt-${stamp()}`;
    renameSync(DB, bad);
    console.error(`[bbx-api] db.json 读不出来（${e.message}），已改名留着：${bad}`);
    return fromBackup("db.json 读不出来");
  }
}
const HAD = existsSync(DB); // 这次启动前就有数据（不是第一次装）
let db = loadDb();
function syncDir() {
  try {
    const fd = openSync(DATA, "r");
    try {
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
  } catch {
    /* 有的系统不让对目录 fsync：文件本身已经落盘了 */
  }
}
function save() {
  const now = Date.now();
  db.sessions = db.sessions.filter((s) => s.exp > now);
  const tmp = DB + ".tmp";
  const fd = openSync(tmp, "w", 0o600);
  try {
    writeFileSync(fd, JSON.stringify(db, null, 1));
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  renameSync(tmp, DB);
  syncDir();
}
if (!existsSync(DB)) save();

function keep(prefix, n) {
  const all = readdirSync(BK).filter((x) => x.startsWith(prefix)).sort();
  for (const x of all.slice(0, Math.max(0, all.length - n))) unlinkSync(join(BK, x));
}
function backup() {
  if (!existsSync(DB)) return;
  const f = join(BK, `db-${new Date().toISOString().slice(0, 10)}.json`);
  if (!existsSync(f)) copyFileSync(DB, f);
  keep("db-20", 30); // 每天一份：db-2026-11-12.json
}
// 启动前留一份（每次传新程序都会重启）：db-start-20261112-014233.json，留最近 10 份；第一次装不用
if (HAD && existsSync(DB)) {
  copyFileSync(DB, join(BK, `db-start-${stamp()}.json`));
  keep("db-start-", 10);
}
backup();
setInterval(backup, 3600e3).unref();

// 内部资料导入（在「启动前」备份之后：升级出问题能退回导入前的那一份）。
//   notes-seed.json（tools/notes-import.mjs 导出：records 每条有固定编号，bind 是确定的首页方案 → 编号）内容变了就导入一次：
//   - 记录：库里没有的加上；有的，后台没改过内容就整条换成新表的，改过的只更新序号、名称这些表里的说法，内容不盖；
//   - 上一版有、新表里没有的记录：没改过、没绑定的删掉，其余留着标「新表里没有了」（gone），给管理员看；
//   - 绑定：表里带来的（by 为空）跟着新表走；管理员在后台绑过、解绑过的（by 有值）不动。
//   以后表格更新了（2026-11-18 用户：后台导入「现在还闭环不了，先去掉，先由我上传」）：用户把表给到主理人，
//   node tools/notes-import.mjs <新表.xlsx> --write 按原来的编号重新生成，传上去重启。
//   文件没找到、读不出来：只在日志里说一句，网站照常跑（内部资料是空的），补传到这个目录后重启就会导入
// 内部资料换编号：map 旧编号 → 新编号。库里有条不在 map 里的旧记录正好占着某个新编号（新表里删掉的那条），先挪到「X + 原编号」，
//   下面导入时按「新表里没有了」处理（没改过、没绑的删掉，改过的留着标出来）。先算好再一起换，算出来有两条撞到同一个号就整个不换
function renameNotes(map, v) {
  const ok = Object.fromEntries(Object.entries(map).filter(([a, b]) => /^N\d{3,6}$/.test(a) && /^N\d{3,6}$/.test(b)));
  const targets = new Set(Object.values(ok));
  const to = {};
  for (const id of Object.keys(db.noteRecs)) to[id] = ok[id] ?? (targets.has(id) ? "X" + id : id);
  const used = new Set();
  for (const nid of Object.values(to)) {
    if (used.has(nid)) return void console.error(`[bbx-api] 内部资料改编号（${v}）算出来有两条都要用 ${nid}，没改，照旧编号导入`);
    used.add(nid);
  }
  const recs = {};
  let n = 0;
  for (const [id, r] of Object.entries(db.noteRecs)) {
    if (to[id] !== id) n++;
    recs[to[id]] = { ...r, id: to[id] };
  }
  for (const b of Object.values(db.noteBind)) if (b?.id && to[b.id]) b.id = to[b.id];
  db.noteRecs = recs;
  audit({ headers: {}, socket: {} }, null, "内部资料改编号", { v, n });
  console.log(`[bbx-api] 内部资料改编号（${v}）：${n} 条换了编号，绑定、后台改过的内容跟着走`);
}
function seedNotes() {
  const f = ENV.BBX_SEED_NOTES ?? join(HERE, "notes-seed.json");
  if (!f) return;
  if (!existsSync(f)) return void (db.notesSeed || console.warn(`[bbx-api] 没找到 ${f}：内部资料还没导入（传到 auth.mjs 同一目录后重启）`));
  let j, raw;
  try {
    raw = readFileSync(f, "utf8");
    j = JSON.parse(raw);
    if (!/^\d{8}$/.test(String(j?.v)) || !Array.isArray(j.records)) throw new Error("不是 tools/notes-import.mjs 导出的内部资料文件（要有 v 和 records）");
  } catch (e) {
    return void console.error(`[bbx-api] ${f} 读不出来（${e.message}），内部资料没导入`);
  }
  const tag = `${j.v}#${createHash("sha256").update(raw).digest("hex").slice(0, 12)}`;
  if (db.notesSeed === tag) return;
  // 改编号（2026-11-20 用户：平台编号和表里的序号统一，序号 1 = N001、第二页序号 101 = N101）：种子带 rename { v, map: { 旧编号: 新编号 } }，
  //   导入前先把库里的记录、绑定、后台改过的内容一起换到新编号上；每个 v 只换一次（记在 db.noteRenames），以后的种子带着同一份也不会再换
  db.noteRenames = Array.isArray(db.noteRenames) ? db.noteRenames : [];
  if (j.rename?.v && j.rename.map && typeof j.rename.map === "object" && !db.noteRenames.includes(String(j.rename.v))) {
    renameNotes(j.rename.map, String(j.rename.v));
    db.noteRenames.push(String(j.rename.v));
  }
  const s = (x, n = 400) => (x == null ? "" : String(x).slice(0, n));
  const ids = new Set();
  const c = { add: 0, upd: 0, kept: 0, gone: 0, drop: 0, bind: 0 };
  for (const r of j.records) {
    const id = s(r?.id, 20);
    if (!/^N\d{3,6}$/.test(id) || ids.has(id)) continue;
    ids.add(id);
    const cols = cleanCols(r.cols);
    const meta = { sheet: s(r.sheet, 31) || null, ord: Number.isFinite(+r.ord) ? +r.ord : null, cols, ...noteMeta(cols) };
    const fields = Object.fromEntries(NOTE_FIELDS.map(([k]) => [k, s(r.f?.[k], NOTE_MAX).trim()]).filter(([, t]) => t));
    const cur = db.noteRecs[id];
    if (!cur) (db.noteRecs[id] = { id, ...meta, f: fields, at: null, by: null, seed: j.v }), c.add++;
    else if (!cur.at) (Object.assign(cur, meta, { f: fields, seed: j.v }), delete cur.gone, c.upd++);
    else (Object.assign(cur, meta, { seed: j.v }), delete cur.gone, c.kept++);
  }
  // 绑定：先撤掉上一版表带来的，再按新表绑；管理员动过的方案跳过
  for (const [n, b] of Object.entries(db.noteBind)) if (!b?.by) delete db.noteBind[n];
  for (const [n, id] of Object.entries(j.bind || {})) {
    if (!/^\d{1,6}$/.test(n) || !ids.has(id) || db.noteBind[n]?.by) continue;
    db.noteBind[n] = { id, at: null, by: null };
    c.bind++;
  }
  const bound = new Set(Object.values(db.noteBind).map((b) => b?.id).filter(Boolean));
  for (const r of Object.values(db.noteRecs)) {
    if (ids.has(r.id) || !r.seed) continue; // 不是表里来的（L 开头、改存法前后台改过的）不管
    if (!r.at && !bound.has(r.id)) (delete db.noteRecs[r.id], c.drop++);
    else if (r.gone !== j.v) ((r.gone = j.v), c.gone++);
  }
  db.noteLayout = cleanLayout(j.layout);
  db.notesSeed = tag;
  save();
  audit({ headers: {}, socket: {} }, null, "导入内部资料", { v: j.v, ...c });
  console.log(`[bbx-api] 内部资料：导入表 ${j.v}（${j.records.length} 条）：新增 ${c.add}、按新表更新 ${c.upd}、后台改过没盖 ${c.kept}；新表里没有了 ${c.gone}、删掉没用的 ${c.drop}；表里带来的绑定 ${c.bind} 个（管理员绑过的没动）`);
}

const ipOf = (req) => String(req.headers["x-real-ip"] || req.socket.remoteAddress || "").slice(0, 64); // 只听本机，X-Real-IP 只会是 nginx 设的
// 设备（11-19 用户「操作记录的 ip 不如直接检测设备的型号」）：网页认好放在 X-BBX-Dev 头里（src/home/device.js，中文编过码）；
// 没带这个头的（下载备份这类 GET）记 User-Agent 原文，后台显示时再认。只给管理员看个参考，浏览器能改，不当安全依据（IP 照旧记）
const devOf = (req) => {
  let d = "";
  try {
    d = decodeURIComponent(String(req.headers["x-bbx-dev"] || ""));
  } catch {
    /* 编码不对：当没带 */
  }
  return d.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80);
};
function audit(req, user, act, detail = {}) {
  try {
    if (existsSync(AUDIT) && statSync(AUDIT).size > 5 * 1024 * 1024) renameSync(AUDIT, AUDIT + ".1"); // 超过 5 MB 换一个新文件，旧的留一份 audit.log.1
    const dev = devOf(req), ua = dev ? "" : String(req.headers["user-agent"] || "").slice(0, 200);
    appendFileSync(AUDIT, JSON.stringify({ t: new Date().toISOString(), ip: ipOf(req), ...(dev && { dev }), ...(ua && { ua }), who: user?.username ?? null, act, ...detail }) + "\n", { mode: 0o600 });
  } catch (e) {
    console.error("写操作记录失败", e);
  }
}

// ---------- 密码 ----------
const KDF = { N: 2 ** 15, r: 8, p: 3 };
const MAXMEM = 128 * 1024 * 1024;
const kdf = (pw, salt, o) => new Promise((ok, no) => scrypt(pw, salt, 64, { N: o.N, r: o.r, p: o.p, maxmem: MAXMEM }, (e, k) => (e ? no(e) : ok(k))));
let busy = 0;
const queue = [];
async function slot(fn) {
  if (busy >= 2) {
    if (queue.length >= 20) throw err(503, "服务器忙，请稍后再试");
    await new Promise((r) => queue.push(r)); // 排到了直接接过前一个的名额
  } else busy++;
  try {
    return await fn();
  } finally {
    const next = queue.shift();
    if (next) next();
    else busy--;
  }
}
async function hashPw(pw) {
  const salt = randomBytes(16);
  const k = await slot(() => kdf(pw.normalize("NFKC"), salt, KDF));
  return { ...KDF, salt: salt.toString("base64"), hash: k.toString("base64") };
}
async function pwOk(pw, rec) {
  const k = await slot(() => kdf(String(pw).normalize("NFKC"), Buffer.from(rec.salt, "base64"), rec));
  const h = Buffer.from(rec.hash, "base64");
  return k.length === h.length && timingSafeEqual(k, h);
}
const DUMMY = hashPw(randomBytes(12).toString("hex")); // 账号不存在时拿它算一遍，耗时和真账号一样
// 新密码的长度（11-19 用户「修改密码至少 8 位就可以」，原来 10 位）：只在这里定，auth/me 把 pwMin 带给网页，改密码的框按它提示。
// 库里只存散列，不存长度规矩，已有的密码（不管几位）照旧能登录，不用迁移
const PW_MIN = 8, PW_MAX = 128;
function newPw(v) {
  const s = String(v ?? "");
  if (s.length < PW_MIN || s.length > PW_MAX) throw err(400, `密码要 ${PW_MIN}～${PW_MAX} 位`);
  return s;
}
// 后台给的初始密码 / 重置密码：14 位，去掉 0 O 1 l I 这些容易看错的
const ALPHA = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789"; // 54 个
function genPw(n = 14) {
  let s = "";
  while (s.length < n) for (const x of randomBytes(32)) if (x < 216 && s.length < n) s += ALPHA[x % 54]; // 216 = 54 × 4，丢掉多出来的免得偏向前几个字
  return s;
}

// ---------- 登录状态 ----------
const tok = () => randomBytes(32).toString("base64url");
const sha = (s) => createHash("sha256").update(String(s)).digest("hex");
function cookieOf(req) {
  for (const part of String(req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === COOKIE) return part.slice(i + 1).trim();
  }
  return "";
}
const setCookie = (res, v, maxAge) => res.setHeader("Set-Cookie", `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${SECURE ? "; Secure" : ""}`);
const roleOf = (u) => db.roles.find((r) => r.id === u.roleId) ?? db.roles.find((r) => r.id === "default");
function permOf(u) {
  const r = roleOf(u);
  return {
    role: r,
    admin: !!r.admin,
    pages: r.admin ? [...PAGES] : (r.pages || []).filter((p) => PAGES.includes(p)),
    showPrice: !!(r.admin || r.showPrice) && !!db.settings.showPrices, // 价格总开关关着时，哪个角色都看不到价
    canShare: !!(r.admin || r.canShare),
    notes: notesOk(r),
    pct: u.pct ?? r.pct ?? 100, // 账号单独设了折扣就用账号的，否则用角色的
  };
}
function who(req) {
  const t = cookieOf(req);
  if (!t || t.length > 100) return null;
  const h = sha(t), now = Date.now();
  const s = db.sessions.find((x) => x.h === h && x.exp > now);
  const u = s && db.users.find((x) => x.id === s.uid && !x.disabled);
  return u ? { user: u, perm: permOf(u), s } : null;
}
function startSession(res, req, u) {
  const t = tok(), now = Date.now(), days = db.settings.sessionDays;
  db.sessions.push({ h: sha(t), uid: u.id, at: now, exp: now + days * DAY, ip: ipOf(req) });
  const mine = db.sessions.filter((s) => s.uid === u.id).sort((a, b) => a.at - b.at);
  while (mine.length > 10) db.sessions.splice(db.sessions.indexOf(mine.shift()), 1); // 一个人最多 10 处同时登录，多了挤掉最早的
  u.lastLoginAt = now;
  save();
  setCookie(res, t, days * 86400);
}
const dropSessions = (uid, keep) => (db.sessions = db.sessions.filter((s) => s.uid !== uid || s === keep));

// ---------- 防猜密码 ----------
const LOCK = 15 * 60e3;
const FAIL_USER = new Map(), FAIL_IP = new Map();
function locked(name, ip) {
  const now = Date.now(), u = FAIL_USER.get(name), i = FAIL_IP.get(ip);
  return (u && u.until > now) || (i && i.n >= 20 && i.since + LOCK > now);
}
function failed(name, ip) {
  const now = Date.now();
  const u = FAIL_USER.get(name) ?? { n: 0, until: 0 };
  if (++u.n >= 5) (u.until = now + LOCK), (u.n = 0);
  FAIL_USER.set(name, u);
  let i = FAIL_IP.get(ip);
  if (!i || i.since + LOCK < now) i = { n: 0, since: now };
  i.n++;
  FAIL_IP.set(ip, i);
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of FAIL_USER) if (v.until < now && v.n === 0) FAIL_USER.delete(k);
  for (const [k, v] of FAIL_IP) if (v.since + LOCK < now) FAIL_IP.delete(k);
}, 60e3).unref();

// ---------- 钉钉扫码登录（2026-11-19 用户：「做钉钉扫码登陆」「默认客户角色权限，没有管理员权限」） ----------
// 流程（钉钉开放平台「网页方式登录第三方网站」，OAuth2 授权码）：
//   登录页「钉钉扫码登录」→ GET api/auth/dingtalk：发一个一次性随机码（state，10 分钟，同时写进一个短 cookie）→ 302 到钉钉授权页
//   → 用户手机钉钉扫码、点同意 → 钉钉带 authCode 和 state 跳回 GET api/auth/dingtalk/callback
//   → 核对 state 和 cookie 对得上（防别人把自己的钉钉登录塞给你）→ 拿 authCode + 应用密钥向钉钉换用户 token → 再拿「这个人是谁」（unionId、昵称）
//   → 库里找绑这个 unionId 的账号；没有就新建一个（账号名 dt-xxxxxxxxxx，没有密码，角色 = 设置里的 dtRole，默认自带的「公司同事（钉钉）」）→ 发登录 cookie，回到原来那页。
// 规矩：
//   - 钉钉登录永远不给管理员：建账号只用非管理员角色；账号的角色被改成管理员（后台不让改）也不放行，管理员只能用账号密码登录；
//   - 停用的账号进不来（和密码登录一样）；删掉的账号下次扫码会按默认角色重新建一个，要拦住某人请「停用」不要删；
//   - 只存 unionId 和昵称，不存手机号、不存钉钉 token；钉钉密码我们根本拿不到；
//   - 只给公司同事用（11-19 用户「现在就做只有公司同事扫码登陆就行」）：钉钉应用建成「企业内部应用」，官方原文「内部应用不支持跨组织授权登录，
//     仅限本组织内用户使用」，组织外的人钉钉那边就拦了。我们这边再加一层（官方常见问题：「检查返回的corpId字段是否与当前应用的所属企业一致」）：
//     scope 一律要「openid corpid」，换 token 时钉钉返回「所选企业corpId」，记在账号上；配了 DINGTALK_CORP_ID 就只认这一个，并在授权页预先选好这个组织。
//     没配时后台「设置」列出已登录的人来自哪些组织（应该只有公司一个），把那个编号填进服务器就开了这一层。
// 配置（都在 /etc/bbx-api/env，不进 git）：DINGTALK_CLIENT_ID、DINGTALK_CLIENT_SECRET（钉钉开放平台应用的 Client ID / Secret），可选 DINGTALK_CORP_ID；
//   回调地址 = 网址 + BBX_BASE + /api/auth/dingtalk/callback（线上 https://3d.feiyikj.cn/baibaoxiang/api/auth/dingtalk/callback），要填进钉钉应用的「重定向 URL」；
//   要换就设 DINGTALK_REDIRECT。没配 ID / 密钥时登录页不出按钮，这两个地址也不工作。测试时可用 BBX_DT_AUTH、BBX_DT_API 指到假的钉钉。
const DT = {
  id: ENV.DINGTALK_CLIENT_ID || "",
  secret: ENV.DINGTALK_CLIENT_SECRET || "",
  corp: ENV.DINGTALK_CORP_ID || "",
  auth: ENV.BBX_DT_AUTH || "https://login.dingtalk.com/oauth2/auth",
  api: (ENV.BBX_DT_API || "https://api.dingtalk.com").replace(/\/$/, ""),
  redirect: ENV.DINGTALK_REDIRECT || `${ORIGINS[0]}${(ENV.BBX_BASE ?? "").replace(/\/$/, "")}/api/auth/dingtalk/callback`,
};
DT.on = !!(DT.id && DT.secret);
const SITE_BASE = (ENV.BBX_BASE ?? "").replace(/\/$/, ""); // 网页里的网站根目录（线上 /baibaoxiang；本机 vite 是根目录）
const DT_COOKIE = COOKIE + "-dt";
const DT_STATES = new Map(); // sha(state) → { exp, next }
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of DT_STATES) if (v.exp < now) DT_STATES.delete(k);
}, 60e3).unref();
const redirect = (res, to, cookies = []) => (res.writeHead(302, { Location: to, "Cache-Control": "no-store", ...(cookies.length && { "Set-Cookie": cookies }) }), res.end());
const dtCookie = (v, maxAge) => `${DT_COOKIE}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${SECURE ? "; Secure" : ""}`;
const toLoginPage = (res, why) => redirect(res, `${SITE_BASE}/login/#dt=${why}`, [dtCookie("", 0)]);
// 回到哪一页：只认本站的路径（和登录页的 safeNext 一样），别的一律回首页
function safeNext(v) {
  const s = String(v || "");
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") && !s.includes("/login/") && s.length < 500 ? s : `${SITE_BASE}/`;
}
function cookieNamed(req, name) {
  for (const part of String(req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}
// 钉钉扫码建的账号用哪个角色：设置里定的；没定就用自带的「公司同事（钉钉）」；管理员角色一律不用
function dtRole() {
  const ok = (r) => r && !r.admin;
  const r = db.roles.find((x) => x.id === db.settings.dtRole);
  return ok(r) ? r : db.roles.find((x) => x.id === "staff" && !x.admin) || null;
}
async function dtCall(path, init) {
  const r = await fetch(DT.api + path, { ...init, signal: AbortSignal.timeout(8000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(`钉钉 ${path} ${r.status} ${j.code || ""}`), { dt: true });
  return j;
}
const DT_FAIL = new Map(); // IP → { n, since }：同一 IP 15 分钟里失败 20 次先停一停（每次失败都要去钉钉问一趟）
function dtFailed(ip) {
  const now = Date.now();
  let i = DT_FAIL.get(ip);
  if (!i || i.since + LOCK < now) i = { n: 0, since: now };
  i.n++;
  DT_FAIL.set(ip, i);
}
const dtLocked = (ip) => {
  const i = DT_FAIL.get(ip);
  return !!(i && i.n >= 20 && i.since + LOCK > Date.now());
};
function dtStart({ res, q }) {
  if (!DT.on) return toLoginPage(res, "off");
  const state = tok();
  DT_STATES.set(sha(state), { exp: Date.now() + 10 * 60e3, next: safeNext(q.get("next")) });
  if (DT_STATES.size > 5000) DT_STATES.delete(DT_STATES.keys().next().value); // 有人狂点也撑不爆内存
  const u = new URL(DT.auth);
  // 钉钉文档：scope「openid corpid」空格分隔、要 URL 编码；URLSearchParams 会把空格写成 +，换成 %20（其余值里的 + 已经编成 %2B，不受影响）
  const qs = { redirect_uri: DT.redirect, response_type: "code", client_id: DT.id, scope: "openid corpid", state, prompt: "consent", ...(DT.corp && { corpId: DT.corp }) };
  u.search = new URLSearchParams(qs).toString().replace(/\+/g, "%20");
  redirect(res, u.href, [dtCookie(state, 600)]);
}
async function dtCallback({ req, res, q }) {
  if (!DT.on) return toLoginPage(res, "off");
  const ip = ipOf(req);
  if (dtLocked(ip)) return toLoginPage(res, "busy");
  const state = String(q.get("state") || ""), mine = cookieNamed(req, DT_COOKIE);
  const st = state && DT_STATES.get(sha(state));
  if (st) DT_STATES.delete(sha(state)); // 一次性：用过就作废
  if (!st || st.exp < Date.now() || !mine || mine !== state) return (dtFailed(ip), toLoginPage(res, "expired"));
  const code = String(q.get("authCode") || q.get("code") || "");
  if (!code) return toLoginPage(res, "cancel"); // 用户在钉钉页面点了取消
  let me, corpId;
  try {
    const t = await dtCall("/v1.0/oauth2/userAccessToken", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientId: DT.id, clientSecret: DT.secret, code: code.slice(0, 200), grantType: "authorization_code" }) });
    corpId = t.corpId || "";
    if (!t.accessToken) throw Object.assign(new Error("钉钉没给 accessToken"), { dt: true });
    me = await dtCall("/v1.0/contact/users/me", { headers: { "x-acs-dingtalk-access-token": t.accessToken } });
  } catch (e) {
    dtFailed(ip);
    console.error("[bbx-api] 钉钉登录没成功：", e.dt ? e.message : e.name === "TimeoutError" ? "钉钉 8 秒没回" : e.message); // 不打 token、密钥
    audit(req, null, "钉钉登录失败", { why: "钉钉接口出错" });
    return toLoginPage(res, "fail");
  }
  if (DT.corp && corpId !== DT.corp) return (audit(req, null, "钉钉登录失败", { why: "不是本公司的钉钉" }), toLoginPage(res, "corp"));
  const unionId = str(me?.unionId, 100);
  if (!unionId) return (audit(req, null, "钉钉登录失败", { why: "钉钉没给身份编号" }), toLoginPage(res, "fail"));
  const nick = str(me.nick, 20);
  let u = db.users.find((x) => x.dt?.unionId === unionId);
  if (!u) {
    const role = dtRole();
    if (!role) return (audit(req, null, "钉钉登录失败", { why: "后台还没定钉钉账号用哪个角色", nick }), toLoginPage(res, "norole"));
    let un = "dt-" + sha(unionId).slice(0, 10);
    for (let k = 2; db.users.some((x) => x.username === un); k++) un = "dt-" + sha(unionId + k).slice(0, 10);
    u = { id: tok().slice(0, 12), username: un, name: nick || un, roleId: role.id, pct: null, disabled: false, createdAt: Date.now(), pw: null, dt: { unionId, nick, corpId: str(corpId, 100), at: Date.now() } };
    db.users.push(u);
    save();
    audit(req, null, "钉钉扫码建账号", { target: un, role: role.name, nick });
  }
  if (u.disabled) return (audit(req, u, "钉钉登录失败", { why: "账号已停用" }), toLoginPage(res, "disabled"));
  if (roleOf(u).admin) return (audit(req, u, "钉钉登录失败", { why: "管理员不能用钉钉登录" }), toLoginPage(res, "admin"));
  if (nick && u.dt.nick !== nick) u.dt.nick = nick;
  if (corpId && u.dt.corpId !== corpId) u.dt.corpId = str(corpId, 100);
  // startSession 自己写登录 cookie；这里再加一条清掉一次性 cookie，两条一起发
  startSession(res, req, u);
  const set = [].concat(res.getHeader("Set-Cookie") || [], dtCookie("", 0));
  audit(req, u, "钉钉扫码登录", { nick });
  redirect(res, st.next, set);
}

// ---------- 请求 ----------
const JSON_HEAD = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const send = (res, code, body) => (res.writeHead(code, JSON_HEAD), res.end(JSON.stringify(body)));
function err(status, msg) {
  const e = new Error(msg);
  e.status = status;
  return e;
}
function readBody(req) {
  return new Promise((ok, no) => {
    if (!/^application\/json\b/i.test(req.headers["content-type"] || "")) return no(err(415, "请求格式不对"));
    let n = 0;
    const parts = [];
    req.on("data", (c) => {
      n += c.length;
      if (n > 64 * 1024) return no(err(413, "内容太大")), req.destroy();
      parts.push(c);
    });
    req.on("end", () => {
      try {
        const j = JSON.parse(Buffer.concat(parts).toString("utf8") || "{}");
        if (!j || typeof j !== "object" || Array.isArray(j)) throw 0;
        ok(j);
      } catch {
        no(err(400, "请求格式不对"));
      }
    });
    req.on("error", no);
  });
}
function sameSite(req) {
  const bad = () => err(403, "请求来源不对，请刷新页面再试");
  if (req.headers["x-bbx"] !== "1") throw bad();
  if (!ORIGINS.includes(req.headers.origin)) throw bad(); // 没有 Origin、Origin: null 都算不对
  const sfs = req.headers["sec-fetch-site"];
  if (sfs && sfs !== "same-origin") throw bad();
}
const str = (v, max) => String(v ?? "").trim().slice(0, max);
function int(v, lo, hi, name = "数字") {
  const n = Number(v);
  if (!Number.isInteger(n) || n < lo || n > hi) throw err(400, `${name}要是 ${lo}～${hi} 的整数`);
  return n;
}
const pctOf = (v) => (v === null || v === undefined || v === "" ? null : int(v, 1, 100, "折扣"));
const need = (w, ok = true) => {
  if (!w) throw err(401, "请先登录");
  if (!ok) throw err(403, "这个账号没有这个权限");
  return w;
};
const adminOnly = (w) => need(w, w?.perm.admin);

// ---------- 账号、角色 ----------
const publicUser = (u) => ({ id: u.id, username: u.username, name: u.name, roleId: u.roleId, pct: u.pct ?? null, disabled: !!u.disabled, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt ?? null, hasPw: !!u.pw, dt: u.dt ? { nick: u.dt.nick || "" } : null });
async function newUser({ username, name, roleId, pct }, pw) {
  const un = str(username, 40).toLowerCase();
  if (!/^[a-z0-9][a-z0-9_.-]{1,31}$/.test(un)) throw err(400, "账号用 2～32 位小写字母、数字或 . _ -，开头是字母或数字");
  if (!db.roles.some((r) => r.id === roleId)) throw err(400, "没有这个角色");
  const p = pctOf(pct);
  const rec = await hashPw(pw);
  if (db.users.some((x) => x.username === un)) throw err(409, "这个账号已经有了"); // 算完散列再查一次，两个人同时建同名的也只成一个
  const u = { id: tok().slice(0, 12), username: un, name: str(name, 20) || un, roleId, pct: p, disabled: false, createdAt: Date.now(), pw: rec };
  db.users.push(u);
  save();
  return u;
}
const isAdminUser = (u, roleId = u.roleId) => !u.disabled && !!db.roles.find((r) => r.id === roleId)?.admin;
function keepOneAdmin(u, after) {
  // after：这个账号改完以后还算不算能用的管理员
  if (isAdminUser(u) && !after && db.users.filter((x) => isAdminUser(x)).length <= 1) throw err(400, "至少要留一个能用的管理员账号");
}
function cleanRole(b, old = {}) {
  const r = { ...old };
  if ("name" in b || !old.name) {
    r.name = str(b.name, 20);
    if (!r.name) throw err(400, "角色要有名字");
  }
  if (old.admin) return r; // 管理员角色只能改名字：页面、价格、分享都是全开
  if ("pages" in b) r.pages = Array.isArray(b.pages) ? PAGES.filter((p) => b.pages.includes(p)) : [];
  if ("showPrice" in b) r.showPrice = !!b.showPrice;
  if ("canShare" in b) r.canShare = !!b.canShare;
  if ("pct" in b) r.pct = int(b.pct, 1, 100, "折扣");
  if ("notes" in b) r.notes = !!b.notes;
  r.pages ??= [...PAGES];
  r.showPrice ??= false;
  r.canShare ??= false;
  r.pct ??= 100;
  r.notes ??= r.id === "default"; // 老库里的「默认（原价）」没有这一项，改别的时照旧当开；新建的角色当关
  return r;
}
function cleanCart(c) {
  // 分享时带上发的人填好的项目规模、手动改过的数量（客户看到的就是这一份）；way：有两种装法的方案（8、18）选的是第几种（0 起，2026-11-13）
  const part = (o) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).slice(0, 40).filter(([k, v]) => k.length <= 60 && Number.isFinite(v)).map(([k, v]) => [k, Math.max(0, Math.min(100000, Math.round(v)))]));
  // pick：选型（12、24 两条的室内温度计，2026-11-16）选的是第几种（0 起）
  return { scale: part(c?.scale), manual: part(c?.manual), ...(Number.isInteger(c?.way) && c.way >= 0 && c.way < 10 && { way: c.way }), ...(Number.isInteger(c?.pick) && c.pick >= 0 && c.pick < 10 && { pick: c.pick }) };
}
const liveShare = (code) => db.shares.find((s) => s.code === code && !s.revoked && (!s.exp || s.exp > Date.now()));

// ---------- 接口 ----------
const ROUTES = {
  "GET /api/auth/me": ({ w, res }) => {
    const settings = { requireLogin: !!db.settings.requireLogin, showPrices: !!db.settings.showPrices, dingtalk: DT.on };
    if (!w) return send(res, 401, { settings });
    const { role, pages, showPrice, canShare, admin, notes } = w.perm;
    return { user: { username: w.user.username, name: w.user.name, hasPw: !!w.user.pw, dt: !!w.user.dt }, role: { name: role.name }, perms: { pages, showPrice, canShare, admin, notes }, settings, pwMin: PW_MIN };
  },
  "POST /api/auth/login": async ({ req, res, b }) => {
    const name = str(b.username, 40).toLowerCase(), ip = ipOf(req);
    if (locked(name, ip)) throw err(429, "输错次数太多，请 15 分钟后再试");
    const u = db.users.find((x) => x.username === name);
    const ok = await pwOk(String(b.password ?? "").slice(0, 200), u?.pw ?? (await DUMMY));
    if (!u || !ok) {
      failed(name, ip);
      audit(req, null, "登录失败", { username: name });
      throw err(401, "账号或密码不对");
    }
    if (u.disabled) throw err(403, "这个账号已经停用，请联系管理员");
    FAIL_USER.delete(name);
    startSession(res, req, u);
    audit(req, u, "登录");
  },
  "GET /api/auth/dingtalk": dtStart,
  "GET /api/auth/dingtalk/callback": dtCallback,
  "POST /api/auth/logout": ({ w, req, res }) => {
    if (w) ((db.sessions = db.sessions.filter((s) => s !== w.s)), save(), audit(req, w.user, "退出"));
    setCookie(res, "", 0);
  },
  "POST /api/auth/password": async ({ w, req, b }) => {
    need(w);
    if (!w.user.pw) throw err(400, "这个账号用钉钉扫码登录，没有密码；要用密码登录请让管理员「重置密码」");
    const ip = ipOf(req);
    if (locked(w.user.username, ip)) throw err(429, "输错次数太多，请 15 分钟后再试");
    if (!(await pwOk(String(b.old ?? "").slice(0, 200), w.user.pw))) {
      failed(w.user.username, ip);
      throw err(400, "原密码不对");
    }
    w.user.pw = await hashPw(newPw(b.password));
    dropSessions(w.user.id, w.s); // 别处登录的都退出，只留现在这一处
    save();
    audit(req, w.user, "改了自己的密码");
  },

  // 这个账号看到的单价（按角色 / 账号的折扣算好）；没登录、角色不看价、客户分享链接都拿不到
  "GET /api/prices": ({ w }) => {
    need(w, w?.perm.showPrice);
    const k = w.perm.pct / 100;
    return { prices: Object.fromEntries(Object.entries(db.prices).map(([id, x]) => [id, Math.round(x.price * k * 100) / 100])) };
  },

  // 方案的内部资料：角色开了「能看内部资料」才给（管理员一直有）。一次给全部有内容的方案（几十条，几十 KB 以内），网页按方案号取
  "GET /api/notes": ({ w }) => {
    need(w, w?.perm.notes);
    // 按首页方案号给（网页 InternalNotes.jsx 按方案号取，和改存法前一样）：方案绑了哪条记录就给那条的内容，没绑、解绑了、内容空的不给
    const notes = {};
    for (const [n, b] of Object.entries(db.noteBind)) {
      const f = b?.id && db.noteRecs[b.id]?.f;
      if (f && Object.keys(f).length) notes[n] = f;
    }
    return { fields: NOTE_FIELDS, notes };
  },

  // 分享给客户：发的人要有分享权限；链接按后台设置的天数过期（0 = 不过期），后台能随时作废
  "POST /api/share": ({ w, req, b }) => {
    need(w, w?.perm.canShare);
    const slug = b.slug == null ? null : str(b.slug, 40);
    if (slug && !/^[a-z0-9-]+$/.test(slug)) throw err(400, "场景不对");
    const q = str(b.q, 80); // 场景页网址的参数（mode=2、lib=N），客户只能用这一组打开，换别的方案打不开
    if (q && !/^[\w=&-]+$/.test(q)) throw err(400, "场景不对");
    const days = db.settings.shareDays, now = Date.now();
    const sh = { code: randomBytes(16).toString("base64url"), node: int(b.node, 1, 1e6, "方案"), slug, q, title: str(b.title, 120), cart: cleanCart(b.cart), by: w.user.id, at: now, exp: days ? now + days * DAY : null, revoked: false, views: 0 };
    db.shares.push(sh);
    save();
    audit(req, w.user, "发出分享链接", { node: sh.node, title: sh.title });
    return { code: sh.code, exp: sh.exp };
  },

  // ---------- 后台（只有管理员） ----------
  "GET /api/admin/state": ({ w }) => {
    adminOnly(w);
    const nameOf = (id) => db.users.find((u) => u.id === id)?.name ?? "（已删除）";
    const list = backups();
    const last = list.at(-1);
    const backup = { count: list.length, latest: last ? statSync(join(BK, last)).mtimeMs : null, savedAt: existsSync(DB) ? statSync(DB).mtimeMs : null };
    // 价格总开关关着时连原价表也不给（后台也不放价格页），打开后再拿
    // roles 里补上每个角色实际能不能看内部资料（老库没有这一项的按 notesOk 算），后台开关显示的就是实际情况
    // 内部资料：全部记录（按编号排）+ 首页方案 → 绑哪条（null = 管理员解绑了）
    const noteRecs = Object.values(db.noteRecs)
      .map(({ by, ...r }) => ({ ...r, byName: by ? nameOf(by) : null }))
      .sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true }));
    const noteBind = Object.fromEntries(Object.entries(db.noteBind).map(([n, b]) => [n, { id: b?.id ?? null, at: b?.at ?? null, byName: b?.by ? nameOf(b.by) : null }]));
    return { me: w.user.id, users: db.users.map(publicUser), roles: db.roles.map((r) => ({ ...r, notes: notesOk(r) })), prices: db.settings.showPrices ? db.prices : {}, settings: db.settings, pages: PAGES, backup, shares: db.shares.map((s) => ({ ...s, byName: nameOf(s.by) })).reverse(), noteRecs, noteBind, noteLayout: db.noteLayout, notesSeed: String(db.notesSeed || "").split("#")[0] || null, noteFields: NOTE_FIELDS, noteMax: NOTE_MAX, dingtalk: { on: DT.on, corp: DT.corp || null, corps: [...new Set(db.users.map((u) => u.dt?.corpId).filter(Boolean))], redirect: DT.redirect, roleId: dtRole()?.id ?? null } };
  },
  // 下载一份完整备份（账号、角色、价格、分享链接、设置；登录状态不带）。里面有密码散列，只给管理员，自己保管好
  "GET /api/admin/backup": ({ w, req, res }) => {
    adminOnly(w);
    const { sessions, ...rest } = db; // eslint-disable-line no-unused-vars
    audit(req, w.user, "下载了数据备份");
    res.writeHead(200, { ...JSON_HEAD, "Content-Disposition": `attachment; filename="baibaoxiang-backup-${stamp()}.json"` });
    res.end(JSON.stringify({ ...rest, exportedAt: new Date().toISOString() }, null, 1));
  },
  "POST /api/admin/user": async ({ w, req, b }) => {
    adminOnly(w);
    if (b.op === "create") {
      const pw = genPw();
      const u = await newUser(b, pw);
      audit(req, w.user, "建账号", { target: u.username, role: roleOf(u).name });
      return { password: pw }; // 只在这里出现一次，管理员复制给本人
    }
    const u = db.users.find((x) => x.id === b.id);
    if (!u) throw err(404, "没有这个账号");
    const self = u.id === w.user.id;
    if (b.op === "update") {
      if ("roleId" in b && b.roleId !== u.roleId) {
        if (!db.roles.some((r) => r.id === b.roleId)) throw err(400, "没有这个角色");
        if (u.dt && db.roles.find((r) => r.id === b.roleId)?.admin) throw err(400, "钉钉扫码建的账号不能设成管理员");
        keepOneAdmin(u, isAdminUser(u, b.roleId));
        u.roleId = b.roleId;
      }
      if ("name" in b) u.name = str(b.name, 20) || u.username;
      if ("pct" in b) u.pct = pctOf(b.pct);
      save();
      audit(req, w.user, "改账号", { target: u.username, role: roleOf(u).name, pct: u.pct });
      return { ok: true };
    }
    if (b.op === "reset") {
      const pw = genPw();
      u.pw = await hashPw(pw);
      dropSessions(u.id, self ? w.s : null);
      save();
      audit(req, w.user, "重置密码", { target: u.username });
      return { password: pw };
    }
    if (b.op === "disable" || b.op === "delete") {
      if (self) throw err(400, "不能停用或删掉自己");
      keepOneAdmin(u, false);
      dropSessions(u.id);
      if (b.op === "disable") u.disabled = true;
      else db.users.splice(db.users.indexOf(u), 1);
      save();
      audit(req, w.user, b.op === "disable" ? "停用账号" : "删除账号", { target: u.username });
      return { ok: true };
    }
    if (b.op === "enable") {
      u.disabled = false;
      save();
      audit(req, w.user, "启用账号", { target: u.username });
      return { ok: true };
    }
    throw err(400, "不认识的操作");
  },
  "POST /api/admin/role": ({ w, req, b }) => {
    adminOnly(w);
    if (b.op === "create") {
      const r = { id: "r" + tok().slice(0, 8), ...cleanRole(b) };
      db.roles.push(r);
      save();
      audit(req, w.user, "建角色", { target: r.name, pct: r.pct, notes: notesOk(r) });
      return { id: r.id };
    }
    const i = db.roles.findIndex((r) => r.id === b.id);
    if (i < 0) throw err(404, "没有这个角色");
    if (b.op === "update") {
      db.roles[i] = cleanRole(b, db.roles[i]);
      save();
      audit(req, w.user, "改角色", { target: db.roles[i].name, pct: db.roles[i].pct, pages: db.roles[i].pages, showPrice: db.roles[i].showPrice, notes: notesOk(db.roles[i]) });
      return { ok: true };
    }
    if (b.op === "delete") {
      const r = db.roles[i];
      if (r.builtin) throw err(400, "自带的角色不能删");
      if (db.users.some((u) => u.roleId === r.id)) throw err(400, "还有账号用着这个角色，先把它们换到别的角色");
      if (dtRole()?.id === r.id && DT.on) throw err(400, "钉钉扫码登录在用这个角色，先在「设置」里换一个");
      db.roles.splice(i, 1);
      save();
      audit(req, w.user, "删角色", { target: r.name });
      return { ok: true };
    }
    throw err(400, "不认识的操作");
  },
  "POST /api/admin/prices": ({ w, req, b }) => {
    adminOnly(w);
    const set = b.set && typeof b.set === "object" ? b.set : {};
    const ids = [];
    for (const [id, v] of Object.entries(set).slice(0, 500)) {
      if (!id || id.length > 60 || id.startsWith("_")) continue;
      if (v === null || v === "") delete db.prices[id];
      else {
        const n = Number(v);
        if (!Number.isFinite(n) || n < 0 || n > 1e7) throw err(400, `${id} 的价格不对`);
        db.prices[id] = { price: Math.round(n * 100) / 100, mock: false };
      }
      ids.push(id);
    }
    save();
    audit(req, w.user, "改价格", { ids }); // 只记改了哪几个，不记数字
    return { ok: true };
  },
  // 改一条记录的内部资料：set 里写了的字段才改，空字符串 = 清掉这一项。改过的以后导入新表不盖。操作记录只记改了哪条的哪几项，不记内容
  "POST /api/admin/notes": ({ w, req, b }) => {
    adminOnly(w);
    const rec = db.noteRecs[str(b.id, 20)];
    if (!rec) throw err(404, "没有这条内部资料（可能刚导入了新表，刷新一下）");
    const set = b.set && typeof b.set === "object" && !Array.isArray(b.set) ? b.set : {};
    const cur = { ...(rec.f || {}) };
    const changed = [];
    for (const [x, label] of NOTE_FIELDS) {
      if (!(x in set)) continue;
      if (typeof set[x] !== "string") throw err(400, `「${label}」要是文字`);
      const t = set[x].replace(/\r\n?/g, "\n").replace(/[ \t]+$/gm, "").trim();
      if (t.length > NOTE_MAX) throw err(400, `「${label}」最多 ${NOTE_MAX} 字（现在 ${t.length} 字）`);
      if ((cur[x] ?? "") === t) continue;
      if (t) cur[x] = t;
      else delete cur[x];
      changed.push(label);
    }
    if (!changed.length) return { ok: true, changed: 0 };
    Object.assign(rec, { f: cur, at: Date.now(), by: w.user.id });
    save();
    audit(req, w.user, "改内部资料", { id: rec.id, title: (rec.name || rec.brief).slice(0, 120), fields: changed });
    return { ok: true, changed: changed.length };
  },
  // 首页方案绑哪条内部资料：id 为空 = 解绑（记下是管理员解的，以后导入新表也不再自动绑回去）。一个方案只绑一条，一条可以给好几个方案用
  "POST /api/admin/note-bind": ({ w, req, b }) => {
    adminOnly(w);
    const n = String(int(b.node, 1, 999999, "方案号"));
    const id = b.id ? str(b.id, 20) : null;
    if (id && !db.noteRecs[id]) throw err(404, "没有这条内部资料（可能刚导入了新表，刷新一下）");
    const was = db.noteBind[n]?.id ?? null;
    if (was === id && db.noteBind[n]?.by) return { ok: true };
    db.noteBind[n] = { id, at: Date.now(), by: w.user.id };
    save();
    audit(req, w.user, id ? "绑定内部资料" : "解绑内部资料", { node: +n, title: str(b.title, 120), id: id ?? was });
    return { ok: true };
  },
  "POST /api/admin/settings": ({ w, req, b }) => {
    adminOnly(w);
    const s = db.settings;
    if ("requireLogin" in b && !b.requireLogin) throw err(400, "整站必须登录，不能关（11-19 起）");
    if ("showPrices" in b) s.showPrices = !!b.showPrices;
    if ("shareDays" in b) s.shareDays = int(b.shareDays, 0, 365, "分享链接天数");
    if ("sessionDays" in b) s.sessionDays = int(b.sessionDays, 1, 90, "登录保持天数");
    if ("dtRole" in b) {
      const r = b.dtRole == null || b.dtRole === "" ? null : db.roles.find((x) => x.id === b.dtRole);
      if (b.dtRole && !r) throw err(400, "没有这个角色");
      if (r?.admin) throw err(400, "钉钉扫码登录不能用管理员角色");
      s.dtRole = r ? r.id : null;
    }
    save();
    audit(req, w.user, "改设置", { ...s });
    return { ok: true };
  },
  "POST /api/admin/share": ({ w, req, b }) => {
    adminOnly(w);
    const sh = db.shares.find((s) => s.code === b.code);
    if (!sh) throw err(404, "没有这个分享链接");
    if (b.op !== "revoke") throw err(400, "不认识的操作");
    sh.revoked = true;
    save();
    audit(req, w.user, "作废分享链接", { node: sh.node, title: sh.title });
    return { ok: true };
  },
  "GET /api/admin/audit": ({ w, q }) => {
    adminOnly(w);
    const n = Math.min(500, Math.max(1, Number(q.get("n")) || 200));
    const lines = existsSync(AUDIT) ? readFileSync(AUDIT, "utf8").trim().split("\n").filter(Boolean) : [];
    return { list: lines.slice(-n).reverse().map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean) };
  },
};
// 客户打开分享链接：这一条方案、场景、发的人填好的数量；没有任何价格。每打开一次记一次
function getShare({ p, res }) {
  const sh = liveShare(p.slice("/api/share/".length));
  if (!sh) return send(res, 404, { error: "这个分享链接已失效或被作废" });
  sh.views++;
  sh.lastView = Date.now();
  save();
  return { node: sh.node, slug: sh.slug, title: sh.title, cart: sh.cart, exp: sh.exp };
}

const STATIC_EXT = /\.(js|mjs|css|png|jpe?g|webp|gif|svg|ico|glb|gltf|bin|hdr|ktx2|woff2?|ttf|mp4|webm|wasm)$/;
// ---------- 给 nginx 的 auth_request：每个页面先问这里（2xx 放行、401 去登录、403 拒绝，nginx 官方规则） ----------
// 静态文件（脚本、样式、3D 模型、图片）一律放行：价格已经不在里面，客户分享页也要用它们；页面（html）才按账号、分享链接判断
function gate(req, res) {
  const end = (code) => (res.writeHead(code, { "Cache-Control": "no-store" }), res.end());
  let u, p;
  try {
    u = new URL(String(req.headers["x-original-uri"] || "/"), "http://x");
    p = decodeURIComponent(u.pathname);
  } catch {
    return end(403);
  }
  // 照 nginx 找文件的规矩规整路径再判断（11-19）：nginx 会合并多个斜杠（merge_slashes 默认开）、去掉「.」段，
  // 这里要是按原始网址判断，/baibaoxiang//products/ 这种写法就和 nginx 认的不是同一页（权限按别的页算）
  if (/[\\\0]/.test(p)) return end(403);
  const segs = [];
  for (const x of p.split("/")) {
    if (x === "" || x === ".") continue;
    if (x === ".." || x.includes("..")) return end(403);
    segs.push(x);
  }
  p = "/" + segs.join("/") + (segs.length && /\/\.?$/.test(p) ? "/" : "");
  if (BASE && (p === BASE || p.startsWith(BASE + "/"))) p = p.slice(BASE.length) || "/";
  // 整站一律要登录（11-19 用户：「https://3d.feiyikj.cn/baibaoxiang这个地址竟然不需要登陆就能访问！」「不管是重定向还是其他手段，修复类似的bug」）：
  // 原来这里有一句「后台『必须登录』关着就全部放行」，被关掉后整站（连 AI 找方案）谁都能打开。开关已去掉，后台也关不了。
  if (p === "/login" || p.startsWith("/login/")) return end(200);
  const w = who(req);
  if (p === "/api/parse") return end(!w ? 401 : w.perm.pages.includes("ai") ? 200 : 403); // AI 找方案（nginx 给它也配了 auth_request 才会问到这里）
  // 不登录也放行的只有页面要用的这几类文件（脚本、样式、图片、3D 模型；客户分享页也要用），价格、内部资料都不在里面。
  // 原来是「名字带点、不是 .html 就放行」，网站里的说明文档（.md / .txt / .json）也能不登录直接下载
  const last = p.endsWith("/") ? "" : segs.at(-1)?.toLowerCase() || "";
  if (STATIC_EXT.test(last)) return end(200);
  const code = u.searchParams.get("s");
  if (code) {
    const sh = liveShare(code);
    // 首页只认带分享码的（网页自己只显示这一条）；场景页要文件夹和参数都对上，免得客户改网址看同一个场景里别的方案
    const rest = new URLSearchParams(u.searchParams);
    rest.delete("s");
    const norm = (x) => [...new URLSearchParams(x)].map(([k, v]) => `${k}=${v}`).sort().join("&");
    const home = p === "/" || p === "/index.html";
    const scene = sh?.slug && (p === `/exhibits/${sh.slug}/` || p === `/exhibits/${sh.slug}/index.html`) && norm(rest) === norm(sh.q ?? "");
    if (sh && (home || scene)) return end(200);
  }
  if (!w) return end(401);
  const has = (...k) => k.some((x) => w.perm.pages.includes(x));
  if (p === "/products" || p.startsWith("/products/")) return end(has("products") ? 200 : 403);
  if (p.startsWith("/exhibits/")) return end(has("scenes", "schemes") ? 200 : 403); // 方案库中间嵌的 3D 也是场景页
  return end(200);
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://x");
    let p = url.pathname;
    if (BASE && p.startsWith(BASE + "/")) p = p.slice(BASE.length);
    if (req.method === "GET" && p === "/health") return send(res, 200, { ok: true });
    if (req.method === "GET" && p === "/gate") return gate(req, res);
    const route = ROUTES[`${req.method} ${p}`] ?? (req.method === "GET" && /^\/api\/share\/[\w-]{10,40}$/.test(p) ? getShare : null);
    if (!route) return send(res, 404, { error: "没有这个地址" });
    if (req.method === "POST") sameSite(req);
    const b = req.method === "POST" ? await readBody(req) : null;
    const out = await route({ req, res, w: who(req), b, q: url.searchParams, p });
    if (!res.writableEnded) send(res, 200, out ?? { ok: true });
  } catch (e) {
    if (res.headersSent) return void res.destroy();
    const code = e.status || 500;
    if (code === 500) console.error(e);
    send(res, code, { error: code === 500 ? "服务器出错了，请稍后再试" : e.message });
  }
});
seedNotes(); // 放在这里：要等上面的操作记录（audit）那些都准备好
// 第一个管理员：库里还没有账号时自动建 admin，初始密码 1（2026-11-12 用户定「直接建一个 admin，密码是 1，先用着」）。
// 只在一个账号都没有时建一次；建好以后改密码、加别的账号都在网页里做（新密码照旧要 PW_MIN 位以上，11-19 起 8 位）。
if (!db.users.length) {
  await newUser({ username: "admin", name: "管理员", roleId: "admin" }, "1");
  audit({ headers: {}, socket: {} }, null, "自动建管理员", { target: "admin" });
  console.log("[bbx-api] 库里还没有账号，已自动建管理员 admin（初始密码见 server/auth.mjs 开头注释），登录后请在右上角「修改密码」改掉");
}
// 带账号上线（11-19 用户「把测试环境的 test1 也带上一块部署」）：线上数据目录上传账号写不进去、也不该整库覆盖，
// 所以要带账号时临时放一个 server/users-seed.json（不进 git），重启时导入一次，导完就从服务器上删掉。
//   格式 [{ username, name, role: 角色名, pw: { N, r, p, salt, hash } }]：只放散列、不放密码原文；
//   库里已有这个账号名的不动（不会改掉别人改过的密码）；角色按名字找，找不到、或是管理员角色的都不导（这个口子不能用来加管理员）。
function seedUsers() {
  const f = ENV.BBX_SEED_USERS ?? join(HERE, "users-seed.json");
  if (!existsSync(f)) return;
  let list;
  try {
    list = JSON.parse(readFileSync(f, "utf8"));
  } catch (e) {
    return console.error("[bbx-api] users-seed.json 读不了，没导入账号", e.message);
  }
  for (const x of Array.isArray(list) ? list : []) {
    const un = str(x?.username, 40).toLowerCase();
    const role = db.roles.find((r) => r.name === x?.role);
    const pw = x?.pw;
    if (!/^[a-z0-9][a-z0-9_.-]{1,31}$/.test(un) || !role || role.admin || !pw?.salt || !pw?.hash || !(pw.N >= 2 ** 14 && pw.r >= 8 && pw.p >= 1)) {
      console.warn(`[bbx-api] users-seed.json：${un || "（没写账号）"} 没导入（账号名不对、角色「${x?.role}」不存在或是管理员、或散列不全）`);
      continue;
    }
    if (db.users.some((u) => u.username === un)) {
      console.log(`[bbx-api] users-seed.json：${un} 库里已经有了，没动`);
      continue;
    }
    db.users.push({ id: tok().slice(0, 12), username: un, name: str(x.name, 20) || un, roleId: role.id, pct: null, disabled: false, createdAt: Date.now(), pw: { N: +pw.N, r: +pw.r, p: +pw.p, salt: String(pw.salt), hash: String(pw.hash) } });
    save();
    audit({ headers: {}, socket: {} }, null, "导入账号", { target: un, role: role.name });
    console.log(`[bbx-api] users-seed.json：已导入账号 ${un}（角色 ${role.name}）`);
  }
}
seedUsers(); // 放在自动建 admin 后面：空库照旧先有 admin
if (DT_MOVED) {
  save(); // 记下 dtStaffV，以后不再挪
  if (DT_MOVED.length) {
    audit({ headers: {}, socket: {} }, null, "改账号", { target: DT_MOVED.join("、"), role: "公司同事（钉钉）", why: "钉钉默认角色从「客户」改成「公司同事（钉钉）」，自动挪过去" });
    console.log(`[bbx-api] 钉钉账号 ${DT_MOVED.join("、")} 从「客户」挪到「公司同事（钉钉）」`);
  }
}
server.listen(PORT, HOST, () => {
  console.log(`[bbx-api] 在 http://${HOST}:${PORT} 运行（数据 ${DATA}，网址 ${ORIGINS[0]}，${SECURE ? "线上" : "本机"}模式）`);
  console.log(DT.on ? `[bbx-api] 钉钉扫码登录：开（回调 ${DT.redirect}；${DT.corp ? "只认配好的组织" : "没配 DINGTALK_CORP_ID，只靠钉钉按组织拦"}）` : "[bbx-api] 钉钉扫码登录：关（没配 DINGTALK_CLIENT_ID / DINGTALK_CLIENT_SECRET）");
});
