// 展馆首页：两个 tab。「产品」是全部飞奕产品和第三方配套（3D 缩略图，点进产品展厅）；「场景」是 8 个暖通场景的教具。
// 数据来自《飞奕产品解决方案矩阵（群控+氟机）》（data/scenarios.json、data/products.json）
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const ISO_CSS = `.iso{--anatomy-page:#f3f2ee;--anatomy-card:#fbfaf7;--anatomy-text:#4a4a4f;--anatomy-strong:#1f1f23;--anatomy-muted:#8a8a8f;--anatomy-faint:#e2e1dc;--anatomy-lo:#c9c8c3;--anatomy-mid:#a9a9ad;--anatomy-mono:ui-monospace,"SF Mono",Menlo,monospace}`;

const SCENARIOS = JSON.parse(readFileSync("data/scenarios.json", "utf8"));
const PRODUCTS = JSON.parse(readFileSync("data/products.json", "utf8"));
const usesOf = (id) => SCENARIOS.reduce((n, s) => n + s.solutions.filter((x) => x.products.includes(id)).length, 0);
// 已经做好的教具
import { SCENES } from "./src/scenes.js";
const EXHIBITS = Object.fromEntries(SCENES.map((s) => [s.name, { href: `exhibits/${s.slug}/`, thumb: `assets/scenes/${s.slug}.png` }]));
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const cards = SCENARIOS.map((scenario, index) => {
  const exhibit = EXHIBITS[scenario.name];
  const ready = exhibit && existsSync(exhibit.thumb);
  const media = ready
    ? `<a class="g-media" href="${exhibit.href}"><img src="${exhibit.thumb}" alt="${esc(scenario.name)}教具缩略图" loading="lazy"></a>`
    : `<div class="g-media g-empty"><span>制作中</span></div>`;
  const list = scenario.solutions
    .map((solution) => `<li><span class="g-sol">${esc(solution.name)}</span><span class="g-chips">${solution.products.map((p) => `<span class="g-chip">${esc(p)}</span>`).join("")}</span></li>`)
    .join("");
  const head = `<div class="g-head"><span class="g-num">${String(index + 1).padStart(2, "0")}</span><h2>${ready ? `<a href="${exhibit.href}">${esc(scenario.name)}</a>` : esc(scenario.name)}</h2><span class="g-count">${scenario.solutions.length} 种方案</span></div>`;
  return `<article class="g-card${ready ? " is-ready" : ""}">${media}${head}<ol class="g-list">${list}</ol>${ready ? `<a class="g-go" href="${exhibit.href}">进入展品 →</a>` : ""}</article>`;
}).join("");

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
.g-page{width:min(1180px,100% - 32px);margin:56px auto 96px}
.g-top{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;flex-wrap:wrap;border-bottom:1px solid var(--anatomy-faint);padding-bottom:20px;margin-bottom:28px}
.g-top h1{margin:0;font-size:28px;font-weight:600;color:var(--anatomy-strong);letter-spacing:.02em}
.g-top p{margin:6px 0 0;max-width:620px}
.g-meta{font-family:var(--anatomy-mono);font-size:11px;color:var(--anatomy-muted);letter-spacing:.06em;text-transform:uppercase}
.g-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:20px}
.g-card{background:var(--anatomy-card);box-shadow:0 0 0 1px var(--anatomy-faint);padding:16px;display:flex;flex-direction:column;gap:12px}
.g-card.is-ready{box-shadow:0 0 0 1px var(--anatomy-mid)}
.g-media{display:block;aspect-ratio:10/7;background:var(--anatomy-page);overflow:hidden}
.g-media img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .5s}
.g-media:hover img{transform:scale(1.03)}
.g-empty{display:flex;align-items:center;justify-content:center;border:1px dashed var(--anatomy-lo);background:transparent}
.g-empty span{font-family:var(--anatomy-mono);font-size:11px;letter-spacing:.1em;color:var(--anatomy-muted)}
.g-head{display:flex;align-items:baseline;gap:10px}
.g-head h2{margin:0;font-size:17px;font-weight:600;color:var(--anatomy-strong)}
.g-head h2 a{color:inherit;text-decoration:none}
.g-num{font-family:var(--anatomy-mono);font-size:11px;color:var(--anatomy-muted)}
.g-count{margin-left:auto;font-size:12px;color:var(--anatomy-muted)}
.g-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.g-list li{border-top:1px solid var(--anatomy-faint);padding-top:7px;display:grid;gap:4px}
.g-sol{font-size:13px;color:var(--anatomy-text)}
.g-chips{display:flex;flex-wrap:wrap;gap:4px}
.g-chip{font-family:var(--anatomy-mono);font-size:11px;color:var(--anatomy-strong);border:1px solid var(--anatomy-lo);border-radius:3px;padding:0 5px}
.g-go{margin-top:auto;align-self:flex-start;font-size:13px;color:var(--anatomy-strong);text-decoration:none;border-bottom:1px solid var(--anatomy-mid)}
.g-foot{margin-top:40px;font-size:12px;color:var(--anatomy-muted)}
.tabs{display:flex;gap:4px;margin:0 0 24px;border-bottom:1px solid var(--anatomy-faint)}
.tab{font:inherit;font-size:15px;color:var(--anatomy-muted);background:none;border:0;border-bottom:2px solid transparent;padding:8px 14px;margin-bottom:-1px;cursor:pointer}
.tab[aria-selected="true"]{color:var(--anatomy-strong);border-bottom-color:#ef8a26;font-weight:600}
.tab small{font-family:var(--anatomy-mono);font-size:11px;margin-left:6px;color:var(--anatomy-muted);font-weight:400}
[role="tabpanel"][hidden]{display:none}
.t-h{font-size:16px;color:var(--anatomy-strong);margin:8px 0 12px;display:flex;align-items:baseline;gap:10px}
.t-h span{font-size:12px;color:var(--anatomy-muted);font-weight:400}
.p-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:14px;margin-bottom:32px}
.p-card{display:grid;gap:2px;background:var(--anatomy-card);box-shadow:0 0 0 1px var(--anatomy-faint);padding:10px;text-decoration:none;color:inherit;transition:box-shadow .2s}
.p-card:hover{box-shadow:0 0 0 1px #ef8a26}
.p-media{display:block;aspect-ratio:5/4;overflow:hidden;background:#f3f2ee;margin-bottom:6px}
.p-media img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .4s}
.p-card:hover img{transform:scale(1.05)}
.p-id{font-family:var(--anatomy-mono);font-weight:600;color:var(--anatomy-strong);font-size:14px}
.p-name{font-size:12px;color:var(--anatomy-text)}
.p-uses{font-size:11px;color:var(--anatomy-muted)}
`;

const done = SCENARIOS.filter((s) => EXHIBITS[s.name]).length;
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>飞奕群控 · 解决方案数字展馆</title><style>${ISO_CSS}${CSS}</style></head><body class="iso" data-theme="light"><main class="g-page"><header class="g-top"><div><div class="g-meta">Feiyi · HVAC group control</div><h1>群控解决方案数字展馆</h1><p>两种看法：按产品看，每款控制器都能单独拖拽旋转；按场景看，每个暖通场景做成一栋剖开的微缩楼，切换方案时对应的飞奕控制器装到各自位置，读数实时计算。</p></div><div class="g-meta">${own.length} 款自研 · ${third.length} 类配套 · ${SCENARIOS.length} 个场景 · ${SCENARIOS.reduce((n, s) => n + s.solutions.length, 0)} 种方案</div></header><nav class="tabs" role="tablist"><button class="tab" role="tab" data-tab="products" aria-selected="true">产品<small>${PRODUCTS.length}</small></button><button class="tab" role="tab" data-tab="scenes" aria-selected="false">场景<small>${SCENARIOS.length}</small></button></nav><div role="tabpanel" data-panel="products">${productTab}</div><div role="tabpanel" data-panel="scenes" hidden><section class="g-grid">${cards}</section></div><p class="g-foot">数据来源：飞奕产品解决方案矩阵（群控+氟机）。教具中的设备参数为教学示意值。</p></main><script>
const show = (tab) => {
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
  document.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== tab));
  history.replaceState(null, "", "?tab=" + tab);
};
document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => show(b.dataset.tab)));
show(new URLSearchParams(location.search).get("tab") === "scenes" ? "scenes" : "products");
</script></body></html>`;
writeFileSync("index.html", html);
console.log("wrote index.html");
