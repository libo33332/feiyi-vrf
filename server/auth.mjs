// 百宝箱的登录、价格、分享、后台接口（2026-11-11）。只用 Node 自带的模块，不用 npm install，Node 18 以上都能跑。
// 设计和为什么这样做：公司知识库 03-项目/飞奕百宝箱/15；服务器上怎么部署：同目录 16（给服务器管理员）。
//
// 管什么：
//   - 账号 → 角色 → 能看哪些页、看不看价格、打几折、能不能发分享链接（都在后台 admin 账号里改，不用改代码）；
//   - 价格只在这里算：网页里不放任何单价，登录后按这个账号的折扣算好再给（GET /api/prices）；
//   - 分享给客户：生成随机链接，客户不用登录，只能看这一条方案和它的 3D，一个价格都拿不到；
//   - 方案的内部资料（2026-11-16 用户：如何准确评估节能空间、理想客户、不适合安装的情况、节能不及预期时的保底节能措施、保底需要追加的投资，
//     「不是展示给客户的」「分享给客户的链接里不显示」「内部的账号自己看允许看到」）：和价格一个做法，只在这里的库里，网页文件里没有；
//     角色开了「能看内部资料」才给（GET /api/notes），没登录、没开的角色、客户分享链接一个字都拿不到。不受「显示价格」总开关管；
//     对外的（单项节能率、能耗基准、占系统能耗、系统整体节能率、节能原理）在 3D「节能效益」里给客户看，不归这里；
//   - /gate：给 nginx 的 auth_request 用（每个页面先问这里能不能看），只听本机，外面访问不到。
//
// 地址规范（2026-11-12）：网站根目录 <根> 线上是 https://3d.feiyikj.cn/baibaoxiang/（BBX_BASE=/baibaoxiang），本机是 http://127.0.0.1:5188/。
//   对外的接口一律在 <根>/api/ 下面，nginx 只按 /baibaoxiang/api/ 这一个前缀转过来（原样带着前缀，这里去掉 BBX_BASE 再认；不带前缀的本机开发也认）：
//     GET  api/auth/me                     我是谁、能看什么（没登录 401）
//     POST api/auth/login | logout | password
//     GET  api/prices                      这个账号看到的单价
//     GET  api/notes                       方案的内部资料（角色开了「能看内部资料」才有；没登录 401、没开 403）
//     POST api/share                       发分享链接；GET api/share/<码>  客户打开分享链接
//     GET  api/admin/state | audit         后台（只有管理员）
//     POST api/admin/user | role | prices | settings | share | notes
//     api/parse                            AI 找方案，是另一个程序（server/parse.mjs，8787），不在这里
//   只给本机 nginx 用、外面访问不到：GET /gate（auth_request）、GET /health。
//   页面：<根>/、<根>/login/、<根>/products/…、<根>/exhibits/<文件夹>/…；后台 <根>/?tab=admin；客户分享链接 <根>/?s=<码>。
//   网页里算这些地址统一用 app/base.ts 的 apiUrl()、siteUrl()，不手写相对地址。
//   登录 cookie 是唯一不跟 /baibaoxiang 走的：线上用 __Host- 前缀（防同域名其他子域塞 cookie），浏览器规定这种 cookie 的 Path 必须是 /。
//
// 数据放在 BBX_DATA 目录（db.json、audit.log、backup/），不能放在网站目录里（放进去谁都能下载）。
// 内部资料的初始内容在同目录 notes-seed.json（从用户给的方案库整理表导出），上线时和这个文件一起传，见下面 seedNotes。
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
const DEFAULT_SETTINGS = { requireLogin: true, shareDays: 30, sessionDays: 7, showPrices: false };
const BUILTIN_ROLES = [
  { id: "admin", name: "管理员", admin: true, builtin: true, pages: [...PAGES], showPrice: true, canShare: true, pct: 100 },
  { id: "default", name: "默认（原价）", builtin: true, pages: [...PAGES], showPrice: true, canShare: true, pct: 100, notes: true },
];
// 内部资料的字段（键 → 表头原文）。网页上的字段名也从接口拿，网页文件里不放
export const NOTE_FIELDS = [
  ["assess", "如何准确评估节能空间"],
  ["ideal", "理想客户"],
  ["unfit", "不适合安装的情况"],
  ["fallback", "节能不及预期时的保底节能措施"],
  ["fallbackCost", "保底需要追加的投资"],
];
const NOTE_MAX = 2000; // 每个字段最多几个字
// 角色能不能看内部资料：老库的角色没有这一项（11-16 以前建的）——管理员一直能看，自带的「默认（原价）」当开，其余（例如用户自己建的「客户」）当关
const notesOk = (r) => !!(r.admin || (r.notes ?? r.id === "default"));
const fresh = () => ({
  v: 1,
  // requireLogin：整站要登录才能看（关着时谁都能看页面，但只有登录了、角色能看价的才有价格）
  settings: { ...DEFAULT_SETTINGS },
  roles: BUILTIN_ROLES.map((r) => ({ ...r, pages: [...r.pages] })),
  users: [],
  prices: seedPrices(),
  shares: [],
  sessions: [],
  // 内部资料：方案号（首页 ?node=，data/index-tree.json 的 schemes 键）→ { f: { 字段键: 内容 }, at, by（后台改的时间、谁）, seed（从哪一版导入表来的） }
  notes: {},
  notesSeed: null, // 导入过哪一版 notes-seed.json
});
// 老数据补齐新字段（只补缺的，不改已有的）
function shape(d) {
  if (!d || typeof d !== "object" || !Array.isArray(d.users)) throw new Error("不是百宝箱的数据文件");
  d.v ??= 1;
  d.settings = { ...DEFAULT_SETTINGS, ...(d.settings || {}) };
  d.roles = Array.isArray(d.roles) ? d.roles : [];
  for (const r of BUILTIN_ROLES) if (!d.roles.some((x) => x.id === r.id)) d.roles.push({ ...r, pages: [...r.pages] });
  d.prices = d.prices && typeof d.prices === "object" ? d.prices : {};
  d.shares = Array.isArray(d.shares) ? d.shares : [];
  d.sessions = Array.isArray(d.sessions) ? d.sessions : [];
  d.notes = d.notes && typeof d.notes === "object" && !Array.isArray(d.notes) ? d.notes : {};
  d.notesSeed ??= null;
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

// 内部资料初始导入（在「启动前」备份之后：升级出问题能退回导入前的那一份）。
//   notes-seed.json 的 v 和库里记的 notesSeed 不一样就导入一次：只补库里还没有的方案，已经有的（后台改过的、上一版导入的）都不动。
//   以后表格更新了：重新导出 notes-seed.json、v 改成新日期。要让新表盖掉「从来没在后台改过」的条（at 为空的），到时候在这里加上（现在没做）。
//   文件没找到、读不出来：只在日志里说一句，网站照常跑（内部资料是空的），补传到这个目录后重启就会导入
function seedNotes() {
  const f = ENV.BBX_SEED_NOTES ?? join(HERE, "notes-seed.json");
  if (!f) return;
  if (!existsSync(f)) return void (db.notesSeed || console.warn(`[bbx-api] 没找到 ${f}：内部资料还没导入（传到 auth.mjs 同一目录后重启）`));
  let j;
  try {
    j = JSON.parse(readFileSync(f, "utf8"));
    if (!j?.v || !j.notes || typeof j.notes !== "object") throw new Error("不是内部资料导入文件");
  } catch (e) {
    return void console.error(`[bbx-api] ${f} 读不出来（${e.message}），内部资料没导入`);
  }
  if (db.notesSeed === j.v) return;
  let n = 0;
  for (const [k, v] of Object.entries(j.notes)) {
    if (!/^\d{1,6}$/.test(k) || db.notes[k] || !v || typeof v !== "object") continue;
    const fields = Object.fromEntries(NOTE_FIELDS.map(([x]) => [x, typeof v[x] === "string" ? v[x].slice(0, NOTE_MAX) : ""]).filter(([, t]) => t.trim()));
    if (Object.keys(fields).length) (db.notes[k] = { f: fields, at: null, by: null, seed: j.v }), n++;
  }
  db.notesSeed = j.v;
  save();
  audit({ headers: {}, socket: {} }, null, "导入内部资料", { v: j.v, n });
  console.log(`[bbx-api] 内部资料：导入表 ${j.v}，新补 ${n} 条方案（库里已有的没动）`);
}

const ipOf = (req) => String(req.headers["x-real-ip"] || req.socket.remoteAddress || "").slice(0, 64); // 只听本机，X-Real-IP 只会是 nginx 设的
function audit(req, user, act, detail = {}) {
  try {
    if (existsSync(AUDIT) && statSync(AUDIT).size > 5 * 1024 * 1024) renameSync(AUDIT, AUDIT + ".1"); // 超过 5 MB 换一个新文件，旧的留一份 audit.log.1
    appendFileSync(AUDIT, JSON.stringify({ t: new Date().toISOString(), ip: ipOf(req), who: user?.username ?? null, act, ...detail }) + "\n", { mode: 0o600 });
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
function newPw(v) {
  const s = String(v ?? "");
  if (s.length < 10 || s.length > 128) throw err(400, "密码要 10～128 位");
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
const publicUser = (u) => ({ id: u.id, username: u.username, name: u.name, roleId: u.roleId, pct: u.pct ?? null, disabled: !!u.disabled, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt ?? null });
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
    const settings = { requireLogin: !!db.settings.requireLogin, showPrices: !!db.settings.showPrices };
    if (!w) return send(res, 401, { settings });
    const { role, pages, showPrice, canShare, admin, notes } = w.perm;
    return { user: { username: w.user.username, name: w.user.name }, role: { name: role.name }, perms: { pages, showPrice, canShare, admin, notes }, settings };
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
  "POST /api/auth/logout": ({ w, req, res }) => {
    if (w) ((db.sessions = db.sessions.filter((s) => s !== w.s)), save(), audit(req, w.user, "退出"));
    setCookie(res, "", 0);
  },
  "POST /api/auth/password": async ({ w, req, b }) => {
    need(w);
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
    return { fields: NOTE_FIELDS, notes: Object.fromEntries(Object.entries(db.notes).filter(([, x]) => Object.keys(x.f || {}).length).map(([k, x]) => [k, x.f])) };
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
    const notes = Object.fromEntries(Object.entries(db.notes).map(([k, x]) => [k, { f: x.f || {}, at: x.at ?? null, byName: x.by ? nameOf(x.by) : null, seed: x.seed ?? null }]));
    return { me: w.user.id, users: db.users.map(publicUser), roles: db.roles.map((r) => ({ ...r, notes: notesOk(r) })), prices: db.settings.showPrices ? db.prices : {}, settings: db.settings, pages: PAGES, backup, shares: db.shares.map((s) => ({ ...s, byName: nameOf(s.by) })).reverse(), notes, noteFields: NOTE_FIELDS, noteMax: NOTE_MAX };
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
  // 改一条方案的内部资料：set 里写了的字段才改，空字符串 = 清掉这一项。操作记录只记改了哪条的哪几项，不记内容
  "POST /api/admin/notes": ({ w, req, b }) => {
    adminOnly(w);
    const k = String(int(b.node, 1, 999999, "方案号"));
    const set = b.set && typeof b.set === "object" && !Array.isArray(b.set) ? b.set : {};
    const cur = { ...(db.notes[k]?.f || {}) };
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
    db.notes[k] = { ...(db.notes[k] || {}), f: cur, at: Date.now(), by: w.user.id };
    save();
    audit(req, w.user, "改内部资料", { node: +k, title: str(b.title, 120), fields: changed });
    return { ok: true, changed: changed.length };
  },
  "POST /api/admin/settings": ({ w, req, b }) => {
    adminOnly(w);
    const s = db.settings;
    if ("requireLogin" in b) s.requireLogin = !!b.requireLogin;
    if ("showPrices" in b) s.showPrices = !!b.showPrices;
    if ("shareDays" in b) s.shareDays = int(b.shareDays, 0, 365, "分享链接天数");
    if ("sessionDays" in b) s.sessionDays = int(b.sessionDays, 1, 90, "登录保持天数");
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
  if (BASE && (p === BASE || p.startsWith(BASE + "/"))) p = p.slice(BASE.length) || "/";
  if (p.includes("..")) return end(403);
  if (!db.settings.requireLogin) return end(200);
  if (p === "/login" || p.startsWith("/login/")) return end(200);
  const w = who(req);
  if (p === "/api/parse") return end(!w ? 401 : w.perm.pages.includes("ai") ? 200 : 403); // AI 找方案（nginx 给它也配了 auth_request 才会问到这里）
  const last = p.split("/").pop().toLowerCase();
  if (last && last.includes(".") && !last.endsWith(".html") && !last.endsWith(".htm")) return end(200);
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
// 只在一个账号都没有时建一次；建好以后改密码、加别的账号都在网页里做（新密码照旧要 10 位以上）。
if (!db.users.length) {
  await newUser({ username: "admin", name: "管理员", roleId: "admin" }, "1");
  audit({ headers: {}, socket: {} }, null, "自动建管理员", { target: "admin" });
  console.log("[bbx-api] 库里还没有账号，已自动建管理员 admin（初始密码见 server/auth.mjs 开头注释），登录后请在右上角「修改密码」改掉");
}
server.listen(PORT, HOST, () => {
  console.log(`[bbx-api] 在 http://${HOST}:${PORT} 运行（数据 ${DATA}，网址 ${ORIGINS[0]}，${SECURE ? "线上" : "本机"}模式）`);
});
