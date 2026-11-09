// 展馆首页 index.html 的生成脚本：两个 tab。「产品」是全部飞奕产品和第三方配套（3D 缩略图，点进产品展厅）；「场景」左边是方案库索引目录，
// 右边默认是矩阵里全部暖通场景的方案卡片，点目录里能对应到一个场景的项就在右边直接打开 3D 场景（iframe）。
// 生成出来的 index.html 不要手改，改这里再跑 npm run gen。
// 数据来自《飞奕产品解决方案矩阵（群控+氟机）》（data/scenarios.json、data/products.json）
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const ISO_CSS = `.iso{--anatomy-page:#f4f4f5;--anatomy-card:#fafafa;--anatomy-text:#52525b;--anatomy-strong:#18181b;--anatomy-muted:#71717a;--anatomy-faint:#e4e4e7;--anatomy-lo:#d4d4d8;--anatomy-mid:#a1a1aa;--anatomy-mono:ui-monospace,"SF Mono",Menlo,monospace}`;

const SCENARIOS = JSON.parse(readFileSync("data/scenarios.json", "utf8"));
const PRODUCTS = JSON.parse(readFileSync("data/products.json", "utf8"));
const usesOf = (id) => SCENARIOS.reduce((n, s) => n + s.solutions.filter((x) => x.products.includes(id)).length, 0);
// 已经做好的教具
import { SCENES } from "./src/scenes.js";
const EXHIBITS = Object.fromEntries(SCENES.map((s) => [s.name, { slug: s.slug, href: `exhibits/${s.slug}/`, thumb: `assets/scenes/${s.slug}.png` }]));
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const cards = SCENARIOS.map((scenario, index) => {
  const exhibit = EXHIBITS[scenario.name];
  const hasThumb = exhibit && existsSync(exhibit.thumb);
  const hasExhibit = exhibit && existsSync(`${exhibit.href.replace(/\/$/, "")}/index.html`);
  const ready = hasThumb;
  const media = hasThumb
    ? `<a class="g-media" href="${exhibit.href}"><img src="${exhibit.thumb}" alt="${esc(scenario.name)}教具缩略图" loading="lazy"></a>`
    : hasExhibit
    ? `<a class="g-media g-empty" href="${exhibit.href}"><span>预览 →</span></a>`
    : `<div class="g-media g-empty"><span>制作中</span></div>`;

  // 计算场景级别的买家集合和各买家方案数
  const buyerSet = [...new Set(scenario.solutions.flatMap((s) => s.targets || []))].sort();
  const counts = {};
  for (const sol of scenario.solutions) {
    for (const t of (sol.targets || [])) counts[t] = (counts[t] || 0) + 1;
  }

  const list = scenario.solutions
    .map((solution, si) => {
      const buyers = (solution.targets || []).join(" ");
      const chipImg = (p) => `<img src="assets/products/${p.replace(/\//g, "_")}.png" alt="" loading="lazy">`;
      const inner = `<span class="g-sol">${esc(solution.name)}</span><span class="g-chips">${solution.products.map((p) => `<span class="g-chip">${chipImg(p)}<span>${esc(p)}</span></span>`).join("")}</span>`;
      const solHref = (ready || hasExhibit) ? `${exhibit.href}?mode=${si + 1}` : null;
      return `<li${buyers ? ` data-buyers="${buyers}"` : ""}>${solHref ? `<a class="g-sol-link" href="${solHref}">${inner}</a>` : inner}</li>`;
    })
    .join("");

  const total = `${scenario.solutions.length} 种方案`;
  const linkedName = (ready || hasExhibit) ? `<a href="${exhibit.href}">${esc(scenario.name)}</a>` : esc(scenario.name);
  const head = `<div class="g-head"><h2>${linkedName}</h2><span class="g-count" data-total="${total}">${total}</span></div>`;

  const dataAttrs = buyerSet.length
    ? ` data-buyers="${buyerSet.join(" ")}" data-counts='${JSON.stringify(counts)}'`
    : "";

  return `<article class="g-card${ready ? " is-ready" : ""}"${exhibit ? ` data-slug="${exhibit.slug}"` : ""}${dataAttrs}>${media}${head}<ol class="g-list">${list}</ol></article>`;
}).join("");

// ---------- 方案库索引（场景 tab 左侧目录）：data/index-tree.json 是《方案库索引.md》的层级，data/index-map.json 是目录 → 3D 场景 ----------
const INDEX = JSON.parse(readFileSync("data/index-tree.json", "utf8"));
const MAP = JSON.parse(readFileSync("data/index-map.json", "utf8"));
const SLUG_NAME = Object.fromEntries(SCENES.map((s) => [s.slug, s.name]));
const SHOWN_SLUGS = new Set(SCENES.filter((s) => !s.hidden).map((s) => s.slug));
for (const [k, v] of Object.entries(MAP)) if (!k.startsWith("_") && !SLUG_NAME[v[0]]) throw new Error(`data/index-map.json 第 ${k} 行对应的场景文件夹 ${v[0]} 不在 src/scenes.js 里`);
const mapOf = (n) => MAP[n.l] && { slug: MAP[n.l][0], mode: MAP[n.l][1] || 1 };
// 下面各项（含自己）对应到的场景
const below = (n, set = new Set()) => (mapOf(n) && set.add(mapOf(n).slug), (n.c || []).forEach((c) => below(c, set)), set);
// 下面每个方案落到的场景（上级写了对应的方案算上级的场景，"" 表示没对应）
const schemeSlugs = (n, up = null, set = new Set()) => {
  const at = mapOf(n)?.slug ?? up;
  if (n.k === "scheme") set.add(at ?? "");
  (n.c || []).forEach((c) => schemeSlugs(c, at, set));
  return set;
};
// 每一项右边显示什么：3D 场景 { slug, mode } 或方案卡片 { cards: [slug…] }（cards 为空 = 全部）
const VIEW = {};
(function walk(nodes, up) {
  for (const n of nodes) {
    const sub = [...below(n)];
    const near = [...up].reverse();
    let v = mapOf(n);
    // ② 只有下面每个方案都对应到同一个场景时才直接打开（有一个没对应就列卡片，免得误导）
    const leaves = schemeSlugs(n);
    if (!v && leaves.size === 1 && !leaves.has("")) v = { slug: sub[0], mode: (n.c || []).map(mapOf).find((x) => x && x.slug === sub[0])?.mode || 1 };
    if (!v) v = near.map(mapOf).find(Boolean);
    // 方案卡片：自己下面没对应的，借最近一个有对应的上级（跳过投资档，最多借到「水系统」这一层；大类以上不借，直接列全部）
    const from = sub.length ? null : near.find((a) => a.k !== "invest" && up.indexOf(a) >= 3 && below(a).size);
    if (!v) v = from ? { cards: [...below(from)], from: from.t } : { cards: sub };
    if (v.cards) v.cards = v.cards.filter((x) => SHOWN_SLUGS.has(x));
    VIEW[n.l] = mapOf(n) ? { ...v, own: 1 } : v; // own：这一项在 index-map.json 里自己写了对应
    if (n.c) walk(n.c, [...up, n]);
  }
})(INDEX.tree, []);
// 设备名 → 首页产品缩略图（名字对得上的才配图；W03 / FD01 这类少了尾巴 G 的也认）
const THUMB = (name) => [name, `${name}G`].map((x) => x.replace(/\//g, "_")).find((x) => existsSync(`assets/products/${x}.png`));
const SCHEMES = Object.fromEntries(Object.entries(INDEX.schemes).map(([l, s]) => [l, { ...s, devices: s.devices.map(([n, sub]) => [n, sub, THUMB(n) || ""]) }]));
const INDEX_JSON = JSON.stringify({ tree: INDEX.tree, view: VIEW, schemes: SCHEMES, names: SLUG_NAME, metric: INDEX.metric }).replace(/</g, "\\u003c");
const indexPane = `<aside class="sx-side"><div class="sx-side-head"><b>方案库索引</b><div class="sx-filter"><span>系统</span><div class="sx-chips" data-sx-major></div></div><div class="sx-filter"><span>投资</span><div class="sx-chips" data-sx-invest></div></div></div><div class="sx-tree" data-sx-tree></div></aside>`;

const productCards = (list) => list.map((p) => {
  const href = `products/?id=${encodeURIComponent(p.id)}`;
  const n = usesOf(p.id);
  return `<a class="p-card" href="${href}"><span class="p-media"><img src="assets/products/${p.id.replace(/\//g, "_")}.png" alt="${esc(p.id)} 3D 模型" loading="lazy"></span><span class="p-id">${esc(p.third ? p.name : p.id)}</span><span class="p-name">${esc(p.third ? p.iface : p.cat === p.name ? p.cat : `${p.cat} · ${p.name}`)}</span><span class="p-uses">${n ? `用在 ${n} 个方案` : "矩阵暂未勾选"}</span></a>`;
}).join("");
const own = PRODUCTS.filter((p) => !p.third);
const third = PRODUCTS.filter((p) => p.third);
const productTab = `<h2 class="t-h">自研控制器<span>${own.length} 款 · 产品自带云端平台</span></h2><section class="p-grid">${productCards(own)}</section><h2 class="t-h">第三方配套<span>${third.length} 类</span></h2><section class="p-grid">${productCards(third)}</section>`;

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:var(--anatomy-page);color:var(--anatomy-text);font:14px/1.6 ui-sans-serif,system-ui,-apple-system,"PingFang SC","Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
.g-page{width:min(1180px,100% - 32px);margin:16px auto 96px}
.g-top{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;flex-wrap:wrap;border-bottom:1px solid var(--anatomy-faint);padding-bottom:20px;margin-bottom:28px}
.g-top h1{margin:0;font-size:28px;font-weight:600;color:var(--anatomy-strong);letter-spacing:.02em}
.g-top p{margin:6px 0 0;max-width:620px}
.g-meta{font-family:var(--anatomy-mono);font-size:11px;color:var(--anatomy-muted);letter-spacing:.06em;text-transform:uppercase}
.g-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:20px}
.g-card{background:#fff;box-shadow:0 1px 4px rgba(0,0,0,.05);padding:16px;display:flex;flex-direction:column;gap:12px}
.g-card.is-ready{box-shadow:0 2px 8px rgba(0,0,0,.09)}
.g-card[data-hidden]{display:none}
.g-media{display:block;aspect-ratio:10/7;background:var(--anatomy-page);overflow:hidden}
.g-media img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s}
.g-media:hover img{transform:scale(1.03)}
.g-empty{display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.03);text-decoration:none}
.g-empty span{font-family:var(--anatomy-mono);font-size:11px;letter-spacing:.1em;color:var(--anatomy-muted)}
a.g-empty:hover{background:rgba(0,0,0,.06)}
a.g-empty:hover span{color:var(--anatomy-text)}
.g-go-preview{color:var(--anatomy-muted);border-bottom-color:var(--anatomy-faint)}
.g-head{display:flex;align-items:baseline;gap:10px}
.g-head h2{margin:0;font-size:26px;font-weight:700;color:var(--anatomy-strong);letter-spacing:-.02em}
.g-head h2 a{color:inherit;text-decoration:none}
.g-num{font-family:var(--anatomy-mono);font-size:11px;color:var(--anatomy-muted)}
.g-count{margin-left:auto;font-size:12px;color:var(--anatomy-muted)}
.g-list{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.g-list li{background:#f4f4f5;border-radius:5px;padding:9px 11px;display:grid;gap:5px}
.g-list li:hover{background:#ebebec}
.g-list li[data-hidden]{display:none}
.g-sol{font-size:16px;font-weight:600;color:var(--anatomy-strong)}
.g-chips{display:flex;flex-wrap:wrap;gap:4px}
.g-chip{display:inline-flex;align-items:center;gap:4px;font-family:var(--anatomy-mono);font-size:11px;color:var(--anatomy-text);background:#ebebec;border-radius:4px;padding:2px 6px 2px 2px}
.g-chip img{width:22px;height:22px;object-fit:cover;border-radius:2px;display:block;flex-shrink:0}
.g-chip span{line-height:1}
.g-go{margin-top:auto;align-self:flex-start;font-size:13px;color:var(--anatomy-strong);text-decoration:none;border-bottom:1px solid var(--anatomy-mid)}
.g-sol-link{display:grid;gap:5px;color:inherit;text-decoration:none}
.g-sol-link:hover .g-sol{color:var(--anatomy-strong)}
.g-list li:has(.g-sol-link){cursor:pointer}
.g-list li:has(.g-sol-link):hover{background:#ebebec}
.g-foot{margin-top:40px;font-size:12px;color:var(--anatomy-muted)}
.tabs{display:inline-flex;gap:4px;padding:4px;margin:0 0 24px;background:#e4e4e7;border-radius:10px}
.tab{font:inherit;padding:7px 22px;border:0;border-radius:7px;background:transparent;font-size:15px;font-weight:600;letter-spacing:.1em;color:#6b6b70;cursor:pointer}
.tab:hover{background:rgba(255,255,255,.55)}
.tab[aria-selected="true"]{background:#fff;color:#1f1f23;box-shadow:0 1px 6px rgba(0,0,0,.08)}
.toptabs,.tabs{position:fixed!important;top:14px!important;left:16px!important;margin:0!important;z-index:50}
.g-page{padding-top:56px}
.toptabs a,.tabs .tab{line-height:1.6;font-size:15px}
[role="tabpanel"][hidden]{display:none}
.t-h{font-size:16px;color:var(--anatomy-strong);margin:8px 0 12px;display:flex;align-items:baseline;gap:10px}
.t-h span{font-size:12px;color:var(--anatomy-muted);font-weight:400}
.p-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:14px;margin-bottom:32px}
.p-card{display:grid;gap:2px;background:var(--anatomy-card);box-shadow:0 1px 4px rgba(0,0,0,.05);padding:10px;text-decoration:none;color:inherit;transition:box-shadow .2s}
.p-card:hover{box-shadow:0 3px 12px rgba(0,0,0,.13)}
.p-media{display:block;aspect-ratio:5/4;overflow:hidden;background:#f3f2ee;margin-bottom:6px}
.p-media img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .4s}
.p-card:hover img{transform:scale(1.05)}
.p-id{font-family:var(--anatomy-mono);font-weight:600;color:var(--anatomy-strong);font-size:14px}
.p-name{font-size:12px;color:var(--anatomy-text)}
.p-uses{font-size:11px;color:var(--anatomy-muted)}
.g-page.is-wide{width:min(1680px,100% - 32px)}
.sx{display:grid;grid-template-columns:380px minmax(0,1fr);gap:18px;align-items:start}
.sx-side{position:sticky;top:64px;max-height:calc(100vh - 80px);display:flex;flex-direction:column;background:#fff;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,.06);overflow:hidden}
.sx-side-head{padding:14px 14px 10px;border-bottom:1px solid var(--anatomy-faint);display:grid;gap:4px}
.sx-side-head b{font-size:16px;color:var(--anatomy-strong)}
.sx-filter{display:grid;grid-template-columns:38px 1fr;gap:8px;align-items:start;margin-top:8px}
.sx-filter>span{font-size:14px;color:var(--anatomy-muted);padding-top:6px}
.sx-chips{display:flex;flex-wrap:wrap;gap:6px}
.sx-chips button{font:inherit;font-size:14px;padding:5px 14px;border:1px solid #dfe3ea;border-radius:999px;background:#fff;color:#334155;cursor:pointer}
.sx-chips button:hover{background:#f1f4f9}
.sx-chips button[aria-pressed="true"]{background:#1F65FF;border-color:#1F65FF;color:#fff}
.sx-chips button:disabled{opacity:.35;cursor:default}
.sx-rate{flex-shrink:0;margin-left:auto;font-size:12px;font-weight:600;color:#1a7f4b;background:#e6f4ea;border-radius:4px;padding:0 6px;line-height:1.6}
.sx-empty{padding:14px 8px;font-size:12px;color:var(--anatomy-muted)}
.sx-tree{overflow:auto;padding:8px 6px 16px;font-size:13px}
.sx-tree ul{list-style:none;margin:0;padding:0 0 0 14px;border-left:1px dashed #dfe3ea;margin-left:7px}
.sx-tree>ul{border:0;margin:0;padding:0}
.sx-row{display:flex;align-items:center;gap:5px;padding:3px 6px;border-radius:6px;cursor:pointer;line-height:1.45}
.sx-row:hover{background:#f1f4f9}
.sx-row.on{background:#e6eefc;box-shadow:inset 0 0 0 1px #b9cdf3}
.sx-tog{width:16px;flex-shrink:0;color:#6b7686;font-size:12px;text-align:center}
.sx-t{color:var(--anatomy-strong)}

.sx-main{min-width:0;display:grid;gap:12px}
.sx-info{background:#fff;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,.06);padding:12px 16px;display:grid;gap:6px}
.sx-crumb{font-size:12px;color:var(--anatomy-muted)}
.sx-title{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.sx-title h2{margin:0;font-size:20px;color:var(--anatomy-strong)}
.sx-open{font:inherit;font-size:12px;padding:4px 10px;border:1px solid #c9d3e3;border-radius:6px;background:#fff;color:#2f5597;cursor:pointer}
.sx-open:hover{background:#eef3fb}
.sx-title .sx-open{margin-left:auto;text-decoration:none}
.sx-meta{display:flex;flex-wrap:wrap;gap:6px;font-size:12px}
.sx-meta span{background:#f4f4f5;border-radius:4px;padding:2px 8px}
.sx-meta .sx-go{background:#e8efff;color:#1F65FF}
.sx-devs{display:flex;flex-wrap:wrap;gap:6px}
.sx-dev{display:inline-flex;align-items:center;gap:6px;background:#f4f4f5;border-radius:6px;padding:3px 8px 3px 3px;font-size:12px}
.sx-dev img{width:26px;height:26px;object-fit:cover;border-radius:4px}
.sx-dev i{font-style:normal;color:var(--anatomy-muted)}
.sx-dev:not(:has(img)){padding-left:8px}
.sx-rows{display:grid;grid-template-columns:140px minmax(0,1fr);gap:10px 14px;align-items:start;border-top:1px dashed var(--anatomy-faint);padding-top:10px;margin-top:2px}
.sx-k{font-size:13px;color:#64748b;padding-top:8px}
.sx-box{border:1px solid #dfe6f2;border-radius:10px;padding:10px;display:grid;gap:8px;background:#fbfcfe}
.sx-eq{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;gap:8px;align-items:stretch}
.sx-cell{border:1px solid #e1e7f0;border-radius:8px;background:#fff;padding:7px 12px;display:grid;gap:2px;align-content:start}
.sx-cell span{font-size:12px;color:#64748b}
.sx-cell b{font-size:24px;line-height:1.15;color:#2f4f8f;font-weight:700}
.sx-cell.is-out{background:#e8f4ec;border-color:#bfdcc8}
.sx-cell.is-out b{color:#2f7a45}
.sx-bar{display:block;height:6px;border-radius:3px;background:#e7ebf2;overflow:hidden;margin-top:4px}
.sx-bar i{display:block;height:100%;background:#7f9fd6}
.sx-op{align-self:center;font-size:20px;font-weight:700;color:#4472c4}
.sx-foot{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;font-size:12px;color:#64748b}
.sx-foot code{font-family:var(--anatomy-mono);background:#eef1f5;border:1px solid #dfe3ea;border-radius:5px;padding:1px 7px;color:#334155}
.sx-foot em{font-style:normal;border-radius:5px;padding:1px 8px;cursor:help}
.sx-ok{background:#e6f4ea;color:#1a7f4b}
.sx-warn{background:#fff4d9;color:#8a5a00}
.sx-none{font-size:12px;color:var(--anatomy-muted);padding:6px 0}
.sx-rows .sx-dev{border:1px solid #dfe6f2;background:#fbfcfe;border-radius:8px;padding:5px 12px 5px 5px;font-size:13px}
.sx-rows .sx-dev b{color:#2f4f8f;font-size:15px}
.sx-tip{font-size:12px;background:#fff4d9;color:#8a5a00;border-radius:6px;padding:6px 10px;align-self:center}
@media (max-width:1100px){.sx-rows{grid-template-columns:1fr}.sx-eq{grid-template-columns:1fr}.sx-op{justify-self:center}}
.sx-3d{background:#fff;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,.06);overflow:hidden}
.sx-3d iframe{display:block;width:100%;height:calc(100vh - 120px);min-height:560px;border:0}
.sx-blank{background:#fff;border-radius:10px;box-shadow:0 1px 4px rgba(0,0,0,.06);min-height:420px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center}
.sx-blank[hidden]{display:none}
.sx-blank b{font-size:16px;color:var(--anatomy-strong);font-weight:600}
.sx-blank span{font-size:13px;color:var(--anatomy-muted)}
.sx-cards-note{font-size:13px;color:var(--anatomy-muted);margin:0 0 12px}
@media (max-width:900px){.sx{grid-template-columns:1fr}.sx-side{position:static;max-height:50vh}}
`;

const done = SCENARIOS.filter((s) => EXHIBITS[s.name]).length;
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>飞奕百宝箱</title><style>${ISO_CSS}${CSS}</style></head><body class="iso" data-theme="light"><main class="g-page"><nav class="tabs" role="tablist"><button class="tab" role="tab" data-tab="products" aria-selected="true">产品</button><button class="tab" role="tab" data-tab="scenes" aria-selected="false">场景</button></nav><div role="tabpanel" data-panel="products">${productTab}</div><div role="tabpanel" data-panel="scenes" hidden><div class="sx">${indexPane}<div class="sx-main"><div class="sx-info" data-sx-info hidden></div><div data-sx-cards><p class="sx-cards-note" data-sx-note hidden></p><section class="g-grid">${cards}</section></div><div class="sx-blank" data-sx-empty hidden><svg viewBox="0 0 64 64" width="56" height="56" fill="none" stroke="#c3cad6" stroke-width="2.5" stroke-linejoin="round"><path d="M32 6 56 19v26L32 58 8 45V19z"/><path d="M8 19l24 13 24-13M32 32v26" stroke-dasharray="4 4"/></svg><b>暂无 3D 场景</b><span>这一项还没有做 3D 演示，上面的方案信息照常可看</span></div><div class="sx-3d" data-sx-3d hidden><iframe title="3D 场景" data-sx-frame allow="fullscreen"></iframe></div></div></div></div><p class="g-foot">数据来源：飞奕产品解决方案矩阵（群控+氟机）。教具中的设备参数为教学示意值。</p></main><script type="application/json" id="sx-data">${INDEX_JSON}</script><script>
let activeBuyer = null;
let currentTab = "products";

function updateURL() {
  const p = new URLSearchParams();
  p.set("tab", currentTab);
  if (activeBuyer) p.set("buyer", activeBuyer);
  if (currentTab === "scenes" && SX.sel != null) p.set("node", SX.sel);
  history.replaceState(null, "", "?" + p.toString());
}

const show = (tab) => {
  currentTab = tab;
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
  document.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== tab));
  document.querySelector(".g-page").classList.toggle("is-wide", tab === "scenes");
  updateURL();
};

function applyBuyer(buyer) {
  activeBuyer = buyer;
  document.querySelectorAll(".g-card[data-buyers]").forEach((card) => {
    const buyers = card.dataset.buyers.split(" ");
    const match = (!buyer || buyers.includes(buyer)) && !card.hasAttribute("data-sx-off");
    if (match) card.removeAttribute("data-hidden"); else card.setAttribute("data-hidden", "");
    card.querySelectorAll(".g-list li[data-buyers]").forEach((li) => {
      const liBuyers = li.dataset.buyers.split(" ");
      const liMatch = !buyer || liBuyers.includes(buyer);
      if (liMatch) li.removeAttribute("data-hidden"); else li.setAttribute("data-hidden", "");
    });
    const countEl = card.querySelector(".g-count");
    if (!countEl) return;
    if (buyer && match) {
      const n = card.querySelectorAll(".g-list li:not([data-hidden])").length;
      countEl.textContent = n + " 个方案";
    } else {
      countEl.textContent = countEl.dataset.total;
    }
  });
  updateURL();
}

document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => show(b.dataset.tab)));


// ---------- 方案库索引：左边目录，右边 3D 场景或方案卡片 ----------
const SX = { data: JSON.parse(document.getElementById("sx-data").textContent), sel: null, slug: null, mode: null };
const sxEsc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const NODE = {}, PARENT = {};
(function index(nodes, up) { nodes.forEach((n) => { NODE[n.l] = n; PARENT[n.l] = up; if (n.c) index(n.c, n.l); }); })(SX.data.tree, null);
// 目录显示做了三处简化，原文条目一个不少：
// ① 「产品方案 › 系统级」每个方案都有，不占层级（信息条的路径里照常显示）；② 大类（空调、供暖……）和投资档改成上方两排筛选，
//    投资档不再单独占一层，方案直接挂在设备下面；③ 只有一个下级的条目和下级合成一行（「在机房 · 水冷机组」）。
const MAJORS = SX.data.tree[0].c[0].c; // 系统级下面的大类
const investOf = (n) => (SX.data.schemes[n.l] || {}).invest || "未标注";
function flat(n) {
  if (n.k === "invest") return (n.c || []).flatMap(flat);
  const c = (n.c || []).flatMap(flat);
  let o = { t: n.t, l: n.l, k: n.k, c };
  // 只有一个下级、下级也是条目：合成一行，点它等于点下级
  while (o.k !== "scheme" && o.c.length === 1 && !["scheme", "ref", "pending"].includes(o.c[0].k)) o = { t: o.t + " · " + o.c[0].t, l: o.c[0].l, k: o.c[0].k, c: o.c[0].c };
  return [o];
}
const FLAT = MAJORS.map((m) => ({ t: m.t, l: m.l, k: m.k, c: (m.c || []).flatMap(flat) })); // 大类本身不合并，筛选按钮按它的名字找
const F = { major: "", invest: "" };
const INVESTS = ["小投资", "中投资", "大投资", "非节能需求"];
// 按投资档筛：只留这一档的方案和通向它们的条目；不筛时全部显示（含「同冷」这类引用）
function keep(n) {
  if (n.k === "scheme") return !F.invest || investOf(n) === F.invest ? n : null;
  const c = n.c.map(keep).filter(Boolean);
  if (F.invest && !c.some((x) => x.k === "scheme" || x.c.length)) return null;
  return { ...n, c };
}
const countIn = (n, inv) => n.k === "scheme" ? (!inv || investOf(n) === inv ? 1 : 0) : n.c.reduce((a, c) => a + countIn(c, inv), 0);
// 方案后面的节能率：系统整体节能率换算值（原文写法拆不开的、没给指标的不显示）
const sxRate = (n) => { const m = n.k === "scheme" && (SX.data.schemes[n.l] || {}).metric; return m ? '<span class="sx-rate" title="系统整体节能率（换算值）">-' + sxEsc(m.c) + "</span>" : ""; };
function sxRow(n, depth, open) {
  const kids = n.c || [];
  const o = kids.length && depth < open;
  return '<li data-l="' + n.l + '"><div class="sx-row" data-k="' + n.k + '" data-l="' + n.l + '"><span class="sx-tog">' + (kids.length ? (o ? "▾" : "▸") : "") + '</span><span class="sx-t">' + sxEsc(n.t) + '</span>' + sxRate(n) + '</div>' + (kids.length ? "<ul" + (o ? "" : " hidden") + ">" + kids.map((c) => sxRow(c, depth + 1, open)).join("") + "</ul>" : "") + "</li>";
}
const treeEl = document.querySelector("[data-sx-tree]");
function sxTree() {
  const roots = F.major ? FLAT.find((m) => m.t === F.major).c : FLAT;
  const list = roots.map(keep).filter(Boolean);
  // 选了大类或投资档，结果少，全部展开；都没选只展开到大类下一层
  const open = F.major || F.invest ? 9 : 1;
  treeEl.innerHTML = list.length ? "<ul>" + list.map((n) => sxRow(n, 0, open)).join("") + "</ul>" : '<div class="sx-empty">这个系统下没有该投资档的方案</div>';
  const chips = (el, items, cur, key, count) => (el.innerHTML = [["", "全部"], ...items.map((x) => [x, x])].map(([v, t]) => '<button type="button" data-v="' + v + '" aria-pressed="' + (v === cur) + '"' + (v && !count(v) ? " disabled" : "") + ">" + t + "</button>").join(""));
  const base = F.major ? [FLAT.find((m) => m.t === F.major)] : FLAT;
  chips(document.querySelector("[data-sx-major]"), MAJORS.map((m) => m.t), F.major, "major", (v) => FLAT.find((m) => m.t === v).c.length);
  chips(document.querySelector("[data-sx-invest]"), INVESTS, F.invest, "invest", (v) => base.reduce((a, m) => a + countIn(m, v), 0));
  if (SX.sel != null) treeEl.querySelector('.sx-row[data-l="' + SX.sel + '"]')?.classList.add("on");
}
document.querySelector("[data-sx-major]").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !b.disabled) (F.major = b.dataset.v), sxTree(); });
document.querySelector("[data-sx-invest]").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b && !b.disabled) (F.invest = b.dataset.v), sxTree(); });
sxTree();
const fold = (li, open) => { const ul = li.querySelector(":scope > ul"); if (!ul) return; ul.hidden = !open; li.querySelector(":scope > .sx-row .sx-tog").textContent = open ? "▾" : "▸"; };
treeEl.addEventListener("click", (e) => {
  const row = e.target.closest(".sx-row"); if (!row) return;
  const li = row.parentElement, ul = li.querySelector(":scope > ul");
  if (e.target.closest(".sx-tog") && ul) return fold(li, ul.hidden);
  if (ul && ul.hidden) fold(li, true);
  sxSelect(Number(row.dataset.l));
});
const frame = document.querySelector("[data-sx-frame]");
const empty = document.querySelector("[data-sx-empty]");
const crumbsOf = (l) => { const out = []; for (let p = PARENT[l]; p != null; p = PARENT[p]) out.unshift(NODE[p].t); return out.slice(1); };
// 方案的效果指标拆解：单项节能比例 × 该单项占系统能耗 = 系统整体节能率（换算值），口径见 data/index-tree.json 的 metric
function sxMetric(s) {
  const m = s.metric, D = SX.data.metric;
  if (!m) return s.indicator ? '<div class="sx-foot"><span>原文写法</span><code>' + sxEsc(s.indicator) + '</code><em class="sx-warn">原文写法无法按口径拆解</em></div>' : '<div class="sx-none">原文未给效果指标</div>';
  const cell = (k, val, cls, bar) => '<div class="sx-cell' + cls + '"><span>' + k + "</span><b>" + sxEsc(val) + "</b>" + (bar != null ? '<i class="sx-bar"><i style="width:' + Math.min(100, bar) + '%"></i></i>' : "") + "</div>";
  return '<div class="sx-eq">' + cell("单项节能比例", m.a, "", null) + '<span class="sx-op">×</span>' + cell("该单项占系统能耗", m.b, "", m.share) + '<span class="sx-op">=</span>' + cell("系统整体节能率 · 换算值", m.c, " is-out", null) + "</div>" +
    '<div class="sx-foot"><span>原文写法</span><code>' + sxEsc(s.indicator) + "</code><span>指标所在行 L" + m.line + '</span><em class="sx-ok" title="' + sxEsc(D.source) + '">口径已确认</em><em class="sx-warn" title="' + sxEsc(D.caution) + '">' + sxEsc(m.c) + " 为按口径换算的推算值，非原文数值</em></div>";
}
function sxInfo(n, v) {
  const s = SX.data.schemes[n.l];
  const meta = [];
  if (s) { if (s.invest && s.invest !== "未标注") meta.push("<span>" + sxEsc(s.invest) + "</span>"); }
  else if (n.n) meta.push("<span>" + n.n + " 个方案</span>");
  if (v.slug) meta.push('<span class="sx-go" data-sx-mode>3D：' + sxEsc(SX.data.names[v.slug]) + " · 方案 " + String(v.mode).padStart(2, "0") + "</span>");
  let rows = "";
  if (s) {
    const devs = s.devices.map((d) => '<span class="sx-dev">' + (d[2] ? '<img src="assets/products/' + d[2] + '.png" alt="">' : "") + "<b>" + sxEsc(d[0]) + "</b>" + (d[1] ? "<i>" + sxEsc(d[1]) + "</i>" : "") + "</span>").join("");
    const notes = s.notes.map((t) => '<span class="sx-tip">' + sxEsc(t) + "</span>").join("");
    rows = '<div class="sx-rows"><div class="sx-k">效果指标（拆解）</div><div class="sx-box">' + sxMetric(s) + '</div>' +
      '<div class="sx-k">配套设备 / 实施要点</div><div class="sx-devs">' + (devs + notes || '<span class="sx-none">原文未列设备</span>') + "</div></div>";
  }
  const open = v.slug ? '<a class="sx-open" target="_blank" href="exhibits/' + v.slug + "/?mode=" + v.mode + '">新页面打开 ↗</a>' : "";
  const el = document.querySelector("[data-sx-info]");
  el.innerHTML = '<div class="sx-crumb">' + crumbsOf(n.l).map(sxEsc).join(" › ") + '</div><div class="sx-title"><h2>' + sxEsc(n.t) + "</h2>" + open + '</div><div class="sx-meta">' + meta.join("") + "</div>" + rows;
  el.hidden = false;
}
// 切到指定方案：标准框架用 window.__scene.setMode；自己写框架的场景（多联机、分体机……）不认 ?mode，就点它底部方案栏的第 N 个按钮
const sxButtons = (w) => w.document.querySelectorAll("[data-modes] .mode, [data-modes] button");
function sxApply(tries = 0) {
  let w; try { w = frame.contentWindow; w.document; } catch (e) { return; }
  const sc = w && w.__scene;
  if (sc && sc.setMode) { if (sc.state && sc.state.mode !== SX.mode) sc.setMode(SX.mode); }
  else {
    const b = sxButtons(w)[SX.mode - 1];
    if (!b) return tries < 20 && setTimeout(() => sxApply(tries + 1), 250);
    if (b.getAttribute("aria-selected") !== "true" && b.getAttribute("aria-pressed") !== "true") b.click();
  }
  setTimeout(sxModeName, 250);
}
// 读出当前方案名，补到信息条上
function sxModeName() {
  try {
    const w = frame.contentWindow, sc = w.__scene, el = document.querySelector("[data-sx-mode]");
    const b = sxButtons(w)[SX.mode - 1];
    const name = sc && sc.modes ? sc.modes.find((x) => x.id === SX.mode)?.name : b ? [...b.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join("").trim() : "";
    if (name && el) el.textContent = "3D：" + SX.data.names[SX.slug] + " · " + String(SX.mode).padStart(2, "0") + " " + name;
  } catch (e) {}
}
frame.addEventListener("load", () => setTimeout(sxApply, 400));
// 右边换成 3D 场景（同一个场景只切方案，不重新加载）
function sxShow3d(slug, mode) {
  empty.hidden = true;
  document.querySelector("[data-sx-cards]").hidden = true; document.querySelector("[data-sx-3d]").hidden = false;
  const same = SX.slug === slug;
  SX.slug = slug; SX.mode = mode;
  if (same) sxApply(); else frame.src = "exhibits/" + slug + "/?mode=" + mode;
}
// 点方案卡片（缩略图、场景名、某个方案）：不跳走，留着左边目录，在右边打开 3D。
// 目录里有对应到这个场景 / 方案的项就选中它；没有就只在信息条上写场景名和方案名
function sxCard(slug, mode, solName) {
  const hit = Object.keys(SX.data.view).map(Number).filter((l) => { const v = SX.data.view[l]; return v.slug === slug && v.mode === mode; });
  // 优先选自己写了对应的方案，其次自己写了对应的条目，再其次任意一项
  const pick = hit.find((l) => SX.data.view[l].own && NODE[l].k === "scheme") ?? hit.find((l) => SX.data.view[l].own) ?? hit[0];
  if (pick != null) return sxSelect(pick);
  SX.sel = null;
  treeEl.querySelectorAll(".sx-row.on").forEach((r) => r.classList.remove("on"));
  const el = document.querySelector("[data-sx-info]");
  el.innerHTML = '<div class="sx-crumb">方案卡片</div><div class="sx-title"><h2>' + sxEsc(SX.data.names[slug]) + (solName ? " · " + sxEsc(solName) : "") + '</h2><a class="sx-open" target="_blank" href="exhibits/' + slug + "/?mode=" + mode + '">新页面打开 ↗</a></div><div class="sx-meta"><span class="sx-go" data-sx-mode>3D：' + sxEsc(SX.data.names[slug]) + " · 方案 " + String(mode).padStart(2, "0") + '</span><span>索引目录里暂无对应项</span></div>';
  el.hidden = false;
  sxShow3d(slug, mode);
  updateURL();
}
document.querySelector("[data-sx-cards]").addEventListener("click", (e) => {
  const a = e.target.closest("a[href^='exhibits/']"); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const m = a.getAttribute("href").match(/^exhibits\\/([^/]+)\\/(?:\\?mode=(\\d+))?/); if (!m) return;
  e.preventDefault();
  const sol = a.closest("li")?.querySelector(".g-sol")?.textContent || "";
  sxCard(m[1], Number(m[2] || 1), sol);
});
function sxSelect(l) {
  SX.sel = l;
  const n = NODE[l], v = SX.data.view[l];
  treeEl.querySelectorAll(".sx-row.on").forEach((r) => r.classList.remove("on"));
  let row = treeEl.querySelector('.sx-row[data-l="' + l + '"]');
  if (!row && (F.major || F.invest)) { F.major = F.invest = ""; sxTree(); row = treeEl.querySelector('.sx-row[data-l="' + l + '"]'); }
  // 投资档、被合并掉的上级条目不在目录里：高亮最近一个显示出来的下级 / 上级
  if (!row) for (let p = PARENT[l]; p != null && !row; p = PARENT[p]) row = treeEl.querySelector('.sx-row[data-l="' + p + '"]');
  if (row) { row.classList.add("on"); for (let li = row.parentElement.parentElement.closest("li"); li; li = li.parentElement.closest("li")) fold(li, true); }
  sxInfo(n, v);
  const cards = document.querySelector("[data-sx-cards]"), box = document.querySelector("[data-sx-3d]");
  if (v.slug) {
    sxShow3d(v.slug, v.mode);
  } else {
    // 下面没有任何场景（原文还没做 3D 的方案）：空状态；下面有场景：只列这几个场景的卡片
    const none = v.from || !v.cards.length;
    cards.hidden = none; box.hidden = true; empty.hidden = !none;
    const only = none ? null : new Set(v.cards);
    document.querySelectorAll(".g-card").forEach((c) => (only && !only.has(c.dataset.slug) ? c.setAttribute("data-sx-off", "") : c.removeAttribute("data-sx-off")));
    const note = document.querySelector("[data-sx-note]");
    note.hidden = none;
    note.textContent = only ? "这一项包含 " + only.size + " 个场景，点卡片或方案进入：" : "";
    applyBuyer(activeBuyer);
  }
  updateURL();
}

const initParams = new URLSearchParams(location.search);
const initTab = initParams.get("tab") === "scenes" ? "scenes" : "products";
show(initTab);
const initNode = Number(initParams.get("node"));
if (initTab === "scenes" && NODE[initNode]) sxSelect(initNode);
</script></body></html>`;
// node build-index.mjs --check：只比较不写（npm run check 用）
if (process.argv.includes("--check")) {
  if (!existsSync("index.html") || readFileSync("index.html", "utf8") !== html) (console.log("index.html"), process.exit(1));
} else {
  writeFileSync("index.html", html);
  console.log("wrote index.html");
}
