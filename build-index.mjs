// 展馆首页 index.html 的生成脚本：两个 tab。「产品」是全部飞奕产品和第三方配套（3D 缩略图，点进产品展厅）；「场景」是矩阵里的全部暖通场景。
// 生成出来的 index.html 不要手改，改这里再跑 npm run gen。
// 数据来自《飞奕产品解决方案矩阵（群控+氟机）》（data/scenarios.json、data/products.json）
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const ISO_CSS = `.iso{--anatomy-page:#f4f4f5;--anatomy-card:#fafafa;--anatomy-text:#52525b;--anatomy-strong:#18181b;--anatomy-muted:#71717a;--anatomy-faint:#e4e4e7;--anatomy-lo:#d4d4d8;--anatomy-mid:#a1a1aa;--anatomy-mono:ui-monospace,"SF Mono",Menlo,monospace}`;

const SCENARIOS = JSON.parse(readFileSync("data/scenarios.json", "utf8"));
const PRODUCTS = JSON.parse(readFileSync("data/products.json", "utf8"));
const usesOf = (id) => SCENARIOS.reduce((n, s) => n + s.solutions.filter((x) => x.products.includes(id)).length, 0);
// 已经做好的教具
import { SCENES } from "./src/scenes.js";
const EXHIBITS = Object.fromEntries(SCENES.map((s) => [s.name, { href: `exhibits/${s.slug}/`, thumb: `assets/scenes/${s.slug}.png` }]));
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

  return `<article class="g-card${ready ? " is-ready" : ""}"${dataAttrs}>${media}${head}<ol class="g-list">${list}</ol></article>`;
}).join("");

const productCards = (list) => list.map((p) => {
  const href = `products/?id=${encodeURIComponent(p.id)}`;
  const n = usesOf(p.id);
  return `<a class="p-card" href="${href}"><span class="p-media"><img src="assets/products/${p.id.replace(/\//g, "_")}.png" alt="${esc(p.id)} 3D 模型" loading="lazy"></span><span class="p-id">${esc(p.third ? p.name : p.id)}</span><span class="p-name">${esc(p.third ? p.iface : p.cat === p.name ? p.cat : `${p.cat} · ${p.name}`)}</span><span class="p-uses">${n ? `用在 ${n} 个方案` : "矩阵暂未勾选"}</span></a>`;
}).join("");
const own = PRODUCTS.filter((p) => !p.third);
const third = PRODUCTS.filter((p) => p.third);
const productTab = `<h2 class="t-h">自研控制器<span>${own.length} 款 · 产品自带云端平台</span></h2><section class="p-grid">${productCards(own)}</section><h2 class="t-h">第三方配套<span>${third.length} 类</span></h2><section class="p-grid">${productCards(third)}</section>`;

const IC = {
  "":  `<svg viewBox="0 0 16 16" fill="currentColor" width="22" height="22"><rect x="1" y="1" width="6" height="6" rx="1"/><rect x="9" y="1" width="6" height="6" rx="1"/><rect x="1" y="9" width="6" height="6" rx="1"/><rect x="9" y="9" width="6" height="6" rx="1"/></svg>`,
  "A": `<svg viewBox="0 0 16 16" fill="currentColor" width="22" height="22"><path d="M8 1L1 6v9h14V6L8 1zm0 2.4L13 8v5H3V8l5-4.6z"/><rect x="6" y="10" width="4" height="5"/></svg>`,
  "B": `<svg viewBox="0 0 16 16" fill="currentColor" width="22" height="22"><path d="M10.5 1.5L5 9h4l-1.5 5.5L14 7h-4.5z"/></svg>`,
  "C": `<svg viewBox="0 0 16 16" fill="currentColor" width="22" height="22"><path d="M1.5 5.5L3 3h10l1.5 2.5H1.5zM2 6v8h12V6M6 10h4v4H6z"/></svg>`,
  "D": `<svg viewBox="0 0 16 16" fill="currentColor" width="22" height="22"><path fill-rule="evenodd" d="M6.8 1.5h2.4l.4 1.7c.4.1.7.3 1 .5l1.6-.8 1.7 1.7-.8 1.6c.2.3.4.6.5 1l1.7.4v2.4l-1.7.4c-.1.4-.3.7-.5 1l.8 1.6-1.7 1.7-1.6-.8c-.3.2-.6.4-1 .5l-.4 1.7H6.8l-.4-1.7c-.4-.1-.7-.3-1-.5l-1.6.8-1.7-1.7.8-1.6c-.2-.3-.4-.6-.5-1L.7 10V7.6l1.7-.4c.1-.4.3-.7.5-1l-.8-1.6 1.7-1.7 1.6.8c.3-.2.6-.4 1-.5zM8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>`,
  "E": `<svg viewBox="0 0 16 16" fill="currentColor" width="22" height="22"><path d="M13 1.5a3.5 3.5 0 0 0-3.4 4.2L3.2 12l-.3.3A1.5 1.5 0 1 0 5 14.5l6.3-6.4A3.5 3.5 0 1 0 13 1.5zm0 1.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM3.8 14a.8.8 0 1 1 0-1.5.8.8 0 0 1 0 1.5z"/></svg>`,
  "F": `<svg viewBox="0 0 16 16" fill="currentColor" width="22" height="22"><path d="M8 9a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm-5.5 5.5a5.5 5.5 0 0 1 11 0H2.5z"/></svg>`,
};
const buyerBar = `<div class="buyer-bar"><div class="buyer-pills">${[
  ["","全部"],["A","工程总包"],["B","节能分包"],["C","渠道商"],["D","机电厂家"],["E","售后服务"],["F","终端客户"]
].map(([k,label],i)=>`<button class="buyer-pill" data-buyer="${k}" aria-pressed="${i===0}">${IC[k]}<span>${label}</span></button>`).join("")}</div></div>`;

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
.buyer-bar{margin-bottom:20px}
.buyer-pills{display:flex;flex-wrap:wrap;gap:8px}
.buyer-pill{font:inherit;font-size:12px;font-weight:500;padding:10px 14px;border:0;border-radius:10px;background:#fff;color:var(--anatomy-strong);cursor:pointer;transition:background .15s,color .15s,box-shadow .15s;display:flex;flex-direction:column;align-items:center;gap:5px;min-width:72px;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.buyer-pill:hover{background:#f4f4f5;box-shadow:0 2px 8px rgba(0,0,0,.09)}
.buyer-pill[aria-pressed="true"]{background:#1F65FF;color:#fff;box-shadow:0 2px 8px rgba(31,101,255,.25)}
`;

const done = SCENARIOS.filter((s) => EXHIBITS[s.name]).length;
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>飞奕百宝箱</title><style>${ISO_CSS}${CSS}</style></head><body class="iso" data-theme="light"><main class="g-page"><nav class="tabs" role="tablist"><button class="tab" role="tab" data-tab="products" aria-selected="true">产品</button><button class="tab" role="tab" data-tab="scenes" aria-selected="false">场景</button></nav><div role="tabpanel" data-panel="products">${productTab}</div><div role="tabpanel" data-panel="scenes" hidden>${buyerBar}<section class="g-grid">${cards}</section></div><p class="g-foot">数据来源：飞奕产品解决方案矩阵（群控+氟机）。教具中的设备参数为教学示意值。</p></main><script>
const BUYER_LABELS = {A:"工程总包",B:"节能分包",C:"渠道商",D:"机电厂家",E:"售后服务",F:"终端客户"};
let activeBuyer = null;
let currentTab = "products";

function updateURL() {
  const p = new URLSearchParams();
  p.set("tab", currentTab);
  if (activeBuyer) p.set("buyer", activeBuyer);
  history.replaceState(null, "", "?" + p.toString());
}

const show = (tab) => {
  currentTab = tab;
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
  document.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== tab));
  updateURL();
};

function applyBuyer(buyer) {
  activeBuyer = buyer;
  document.querySelectorAll(".buyer-pill").forEach((p) => p.setAttribute("aria-pressed", String((p.dataset.buyer || null) === buyer)));
  document.querySelectorAll(".g-card[data-buyers]").forEach((card) => {
    const buyers = card.dataset.buyers.split(" ");
    const match = !buyer || buyers.includes(buyer);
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
document.querySelectorAll(".buyer-pill").forEach((p) => p.addEventListener("click", () => {
  const b = p.dataset.buyer || null; applyBuyer(activeBuyer === b ? null : b);
}));

const initParams = new URLSearchParams(location.search);
const initTab = initParams.get("tab") === "scenes" ? "scenes" : "products";
show(initTab);
const initBuyer = initParams.get("buyer");
if (initBuyer && BUYER_LABELS[initBuyer]) applyBuyer(initBuyer);
</script></body></html>`;
// node build-index.mjs --check：只比较不写（npm run check 用）
if (process.argv.includes("--check")) {
  if (!existsSync("index.html") || readFileSync("index.html", "utf8") !== html) (console.log("index.html"), process.exit(1));
} else {
  writeFileSync("index.html", html);
  console.log("wrote index.html");
}
