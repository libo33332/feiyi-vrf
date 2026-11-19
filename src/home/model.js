// 首页（方案库索引 + 产品库）用到的数据和计算，和界面无关。
// data/index-tree.json：《方案库索引.md》的层级（l 是原文行号，k：cat 分类 / node 条目 / invest 投资档 / scheme 方案 / ref 复用引用 / pending 未展开）；
// data/index-map.json：目录项 → [场景文件夹, 方案号]，规则见它的「_说明」。没有「场景」这一层：每个方案就是一个解决方案，几个方案可能共用同一个 3D 场景模型。
import INDEX from "../../data/index-tree.json";
import MAP from "../../data/index-map.json";
import PRODUCTS from "../../data/products.json";
import SCENARIOS from "../../data/scenarios.json";
import { SCENES } from "../scenes.js";
import { INSTALLATION_EQUIPMENT, SCHEME_DEVICE_REPLACEMENTS } from "../../data/installation-equipment.js";

const SLUGS = new Set(SCENES.map((s) => s.slug));
for (const [k, v] of Object.entries(MAP)) if (!k.startsWith("_") && !SLUGS.has(v[0])) console.error(`data/index-map.json 第 ${k} 行对应的场景文件夹 ${v[0]} 不在 src/scenes.js 里`);

// 首页产品缩略图：assets/products/<型号>.png（型号里的 / 换成 _）
const PNG = import.meta.glob(["../../assets/products/*.png", "../../assets/equipment/*.png"], { eager: true, query: "?url", import: "default" });
const THUMBS = Object.fromEntries(Object.entries(PNG).map(([p, url]) => [p.split("/").pop().replace(/\.png$/, ""), url]));
export const thumbOf = (id) => THUMBS[id.replace(/\//g, "_")] || "";
// ---------- 原文设备名 → 产品库（data/products.json）：模糊匹配，对上的用产品库的命名、图和详情页 ----------
// 型号类（W01P、FQ71、A13、FD01）：同前缀的型号（W01G、FQ71A、A13FG、FD01G）；
// 配套类（回水温度+变送器、4G室外温湿度计）：去掉「+变送器」等写法后和第三方配套按字比对；少数比对不准的写在 ALIAS 里。对不上的照原文显示、不能点
const ALIAS = { 回风温度变送器: "风道温度传感器", 公区4G温度传感器: "4G温湿度", 比例调节阀: "电动阀", 变频柜: "变频器" };
const IDS = PRODUCTS.map((p) => p.id);
const isCode = (s) => /^[A-Z0-9/]+$/i.test(s);
const stem = (s) => s.replace(/[A-Z/]+$/i, "");
const bigrams = (s) => new Set([...s].slice(0, -1).map((c, i) => c + s[i + 1]));
const similar = (a, b) => {
  const A = bigrams(a), B = bigrams(b);
  let n = 0;
  A.forEach((x) => B.has(x) && n++);
  return n / Math.max(1, Math.min(A.size, B.size));
};
function productOf(raw, line) {
  const name = raw.replace(/[（(].*$/, "").trim(); // 原文有的把用量写进了设备名括号里
  const key = name.replace(/\+/g, "");
  if (ALIAS[key] || ALIAS[name]) return ALIAS[key] || ALIAS[name];
  if (IDS.includes(name)) return name;
  if ((name === "FQ71" && line === 206) || name === "FQ23S") return "";
  if (isCode(name))
    return IDS.filter((id) => isCode(id) && (id.startsWith(name) || stem(id) === stem(name))).sort((a, b) => a.length - b.length)[0] || "";
  const n = key.replace(/变送器/g, "传感器").replace(/计$/, "传感器");
  let best = "", score = 0;
  for (const p of PRODUCTS.filter((p) => p.third)) {
    const s = Math.max(similar(n, p.id), similar(n, p.name));
    if (s > score) (score = s), (best = p.id);
  }
  return score >= 0.5 ? best : "";
}
const PRODUCT = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
export const productIdOf = productOf;
const RETROFIT_SCHEMES = new Set([47, 59, 78, 143, 155, 161, 169, 185, 191, 195, 201, 206, 214, 221, 228, 237, 242, 263]);
function deviceOf(raw, use, line) {
  if (RETROFIT_SCHEMES.has(line) && raw.includes('变送器')) {
    const reference = raw.includes('回风') ? '风道温度传感器' : '温度传感器';
    return { raw, name: raw, use, img: thumbOf(reference), id: '', tip: '探头与变送器成套；图为外形参考，信号制式、采集端及供电待核定' };
  }
  if (raw === 'FQ23S' || raw === 'FQ71' && [59, 206].includes(line)) {
    const reference = raw === 'FQ23S' ? 'FQ23' : 'FQ71A';
    return { raw, name: raw, use, img: thumbOf(reference), id: '', tip: raw === 'FQ23S' ? 'FQ23 系列外形参考，FQ23S 外观和接口待确认' : line === 206 ? '系列外壳参考；须确认调节型，不能用开关型替代' : '原文未定子型号；FQ71A 外形参考，测温接口和上云方式待核定' };
  }
  if (line === 161 && /室外.*温湿度/.test(raw)) return { raw, name: raw, use, img: thumbOf('室外温湿度传感器'), id: '', tip: '室外型外壳参考，4G 版本与平台数据接口待核定' };
  if (line === 206 && raw === '比例调节阀') return { raw, name: raw, use, img: thumbOf('电动阀'), id: '', tip: '比例执行器、控制信号与反馈须成套选型；图为阀体参考' };
  const id = productOf(raw, line), p = PRODUCT[id];
  if (!p) {
    const name = raw.replace(/[（(].*$/, "").trim();
    const imageName = name === '蒸发冷配套设备' && line === 143 ? '风冷热泵蒸发冷配套设备' : name;
    return { raw, name, use, img: thumbOf(imageName), id: "" };
  }
  return { raw, name: p.third ? p.name : p.id, use, img: thumbOf(id), id };
}

export const TREE = INDEX.tree;
// ways（2026-11-13，目前只有 8、18 两条）：按 3D 的两种装法各一套交付清单，第三项是算法（说明见 data/index-tree.json 的「_说明」），在 cart.js 里算
export const SCHEMES = Object.fromEntries(
  Object.entries(INDEX.schemes).map(([l, s]) => [
    l,
    {
      ...s,
      devices: (SCHEME_DEVICE_REPLACEMENTS[l] ?? s.devices).map(([name, use]) => deviceOf(name, use, Number(l))),
      // 第四项是显示名（2026-11-17：「标准箱」显示成「飞奕标准箱（外箱）」）：清单显示它，价格、手动数量照旧按第一项的名字（priceKey，cart.js 的 itemOf）
      ways: s.ways?.map((w) => ({ ...w, devices: w.devices.map(([name, use, calc, show]) => ({ ...deviceOf(name, use, Number(l)), calc, ...(show && { name: show, priceKey: name }) })) })) ?? null,
      // pick（2026-11-16，12、24 两条的室内温度计二选一）：of 那一行换成选中的产品，opts 第 0 个是默认（cart.js 的 cartOf 换）
      pick: s.pick ? { ...s.pick, opts: s.pick.opts.map((o) => ({ ...o, dev: deviceOf(o.id, "", Number(l)) })) } : null,
    },
  ]),
);
export const installationEquipmentOf = (line) => (INSTALLATION_EQUIPMENT[line] ?? []).map(equipment => ({
  ...equipment, raw: equipment.name, use: equipment.rule, id: equipment.id ?? "", img: thumbOf(equipment.id ?? equipment.referenceId ?? equipment.name),
}));
export const NODE = {}, PARENT = {};
(function index(nodes, up) {
  for (const n of nodes) (NODE[n.l] = n), (PARENT[n.l] = up), n.c && index(n.c, n.l);
})(TREE, null);

// ---------- 目录项 → 3D 场景 ----------
const mapOf = (n) => MAP[n.l] && { slug: MAP[n.l][0], mode: MAP[n.l][1] ?? 1, extra: MAP[n.l][2] || "" }; // mode 0：不指定方案；extra：额外网址参数（01 方案库 lib=N）
const below = (n, set = new Set()) => (mapOf(n) && set.add(mapOf(n).slug), (n.c || []).forEach((c) => below(c, set)), set);
// 下面每个方案落到的场景（上级写了对应的方案算上级的场景，"" 表示没对应）
const schemeSlugs = (n, up = null, set = new Set()) => {
  const at = mapOf(n)?.slug ?? up;
  if (n.k === "scheme") set.add(at ?? "");
  (n.c || []).forEach((c) => schemeSlugs(c, at, set));
  return set;
};
// 每一项能打开的 3D：自己写了对应 → 它；下面每个方案都落到同一个场景 → 它；否则用最近一个写了对应的上级；都没有 → null
export const SCENE_OF = {};
(function walk(nodes, up) {
  for (const n of nodes) {
    const sub = [...below(n)];
    const leaves = schemeSlugs(n);
    let v = mapOf(n);
    if (!v && leaves.size === 1 && !leaves.has("")) v = { slug: sub[0], mode: (n.c || []).map(mapOf).find((x) => x && x.slug === sub[0])?.mode || 1, extra: "" };
    if (!v) v = [...up].reverse().map(mapOf).find(Boolean);
    SCENE_OF[n.l] = v || null;
    if (n.c) walk(n.c, [...up, n]);
  }
})(TREE, []);

// 场景页网址（首页在网站根目录，用相对网址，部署在子目录也对）：exhibits/<文件夹>/?mode=N（再加 extra，例如 01 的 lib=N）。场景页不认方案，不带方案号
// more：再加的参数，例如客户分享页的 s=<分享码>（线上 nginx 凭它放行这一个场景页，见 server/auth.mjs 的 gate）
export function sceneHref({ slug, mode, extra } = {}, more = "") {
  const q = [mode ? `mode=${mode}` : "", extra || "", more].filter(Boolean).join("&");
  return `exhibits/${slug}/${q ? "?" + q : ""}`;
}
// 场景清单（src/scenes.js）里的名字、编号
// seq：场景库里显示的编号（首页显示的场景按顺序 01、02……连着排，和场景库一致）
export const SCENE_INFO = Object.fromEntries(SCENES.map((s) => [s.slug, { ...s, seq: s.hidden ? "" : String(SCENES.filter((x) => !x.hidden).indexOf(s) + 1).padStart(2, "0") }]));

// ---------- 目录显示：原文条目一个不少，做了三处简化 ----------
// ① 「产品方案 › 系统级」每个方案都有，不占层级；② 大类（空调、供暖……）和投资档改成上方两排筛选，投资档不占一层，方案直接挂在设备下面；
// ③ 只有一个下级的条目和下级合成一行（「在机房 · 水冷机组」），点它等于点下级（合成后的行号是最下面那一级的）
export const MAJORS = TREE[0].c[0].c.map((m) => m.t);
export const INVESTS = ["小投资", "中投资", "大投资", "非节能需求"];
export const investOf = (n) => SCHEMES[n.l]?.invest || "未标注";
// 某个分类下面实际有哪几档投资（按 INVESTS 的顺序），左边目录在最末一级分类下面列出来，和原目录一样
export const investsOf = (l) => {
  const have = new Set(schemesUnder(NODE[l]).map(investOf));
  return INVESTS.filter((v) => have.has(v));
};
function flat(n) {
  if (n.k === "invest") return (n.c || []).flatMap(flat);
  let o = { t: n.t, l: n.l, k: n.k, c: (n.c || []).flatMap(flat) };
  while (o.k !== "scheme" && o.c.length === 1 && !["scheme", "ref", "pending"].includes(o.c[0].k)) o = { ...o.c[0], t: o.t + " · " + o.c[0].t };
  return [o];
}
export const FLAT = TREE[0].c[0].c.map((m) => ({ t: m.t, l: m.l, k: m.k, c: (m.c || []).flatMap(flat) }));

// 筛选：系统、投资档各选一个，都可以选「全部」。原文没标投资档的方案（分体机集中控制、工艺降温的冷却塔几条）不属于任何一档，哪一档都算进去，免得筛掉看不到
export const ALL = "全部";
const investOk = (n, invest) => invest === ALL || investOf(n) === invest || investOf(n) === "未标注";
// 某一项（FLAT 里的）下面有没有符合投资档的方案
const hasScheme = (n, invest) => (n.k === "scheme" ? investOk(n, invest) : n.c.some((c) => hasScheme(c, invest)));
// 左边目录只显示分类（不显示具体方案，方案在中间卡片列表里）：去掉方案和「同冷」这类引用，只留下面有这一档方案的分类
function cats(n, invest) {
  if (n.k === "scheme" || !n.c.length || !hasScheme(n, invest)) return null;
  return { ...n, c: n.c.map((x) => cats(x, invest)).filter(Boolean) };
}
const majorsOf = (major) => (major === ALL ? FLAT : FLAT.filter((m) => m.t === major));
// 系统选「全部」时，各系统（空调、供暖……）自己作为顶层分类
export const categoryTree = ({ major, invest }) =>
  major === ALL ? FLAT.map((m) => cats(m, invest)).filter(Boolean) : majorsOf(major).flatMap((m) => m.c.map((n) => cats(n, invest)).filter(Boolean));
export const majorHas = (major) => majorsOf(major).some((m) => m.c.length > 0);
export const investHas = (major, invest) => majorsOf(major).some((m) => hasScheme(m, invest));
// 中间卡片列表要显示的方案：在选中的分类（cat，原文行号）下面、符合系统和投资档；没选分类就是这个系统下的全部
export const schemesIn = ({ major, invest }, cat) => {
  const roots = cat != null ? [NODE[cat]] : major === ALL ? [TREE[0]] : TREE[0].c[0].c.filter((m) => m.t === major);
  return roots.flatMap((r) => schemesUnder(r)).filter((n) => investOk(n, invest));
};

// 某一项（原文树里的）下面的方案，按投资档筛
export const schemesUnder = (n, invest, out = []) => (
  n.k === "scheme" ? (!invest || investOf(n) === invest) && out.push(n) : (n.c || []).forEach((c) => schemesUnder(c, invest, out)), out
);
export const DEFAULT_FILTER = { major: ALL, invest: ALL };
export const rateOf = (l) => SCHEMES[l]?.metric?.c || ""; // 系统省：单项节能 × 占空调用电（原文「5%*50%」的 2.5%）
// 自己省：单项节能（原文「5%*50%」的 5%）。方案列表卡片、右边配置清单底部的节能率都报这个（2026-11-11 用户：统一报自己省的百分比，所有方案都这样）
export const selfRateOf = (l) => SCHEMES[l]?.metric?.a || "";

// ---------- 产品库 ----------
const usesOf = (id) => SCENARIOS.reduce((n, s) => n + s.solutions.filter((x) => x.products.includes(id)).length, 0);
export const PRODUCT_GROUPS = [
  { title: "自研控制器", note: (n) => `${n} 款 · 产品自带云端平台`, list: PRODUCTS.filter((p) => !p.third) },
  { title: "第三方配套", note: (n) => `${n} 类`, list: PRODUCTS.filter((p) => p.third) },
].map((g) => ({ ...g, list: g.list.map((p) => ({ ...p, uses: usesOf(p.id), img: thumbOf(p.id) })) }));
