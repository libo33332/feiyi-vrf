// 展馆首页：8 个暖通场景各一个展位。数据来自《解决方案矩阵（群控）-1026.xlsx》的「产品」页（data/scenarios.json）
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const ISO_CSS = `.iso{--anatomy-page:#f3f2ee;--anatomy-card:#fbfaf7;--anatomy-text:#4a4a4f;--anatomy-strong:#1f1f23;--anatomy-muted:#8a8a8f;--anatomy-faint:#e2e1dc;--anatomy-lo:#c9c8c3;--anatomy-mid:#a9a9ad;--anatomy-mono:ui-monospace,"SF Mono",Menlo,monospace}`;

const SCENARIOS = JSON.parse(readFileSync("data/scenarios.json", "utf8"));
// 已经做好的教具
const EXHIBITS = { 风冷模块类小机房: { href: "exhibits/air-cooled/", thumb: "assets/air-cooled.png" } };
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const cards = SCENARIOS.map((scenario, index) => {
  const exhibit = EXHIBITS[scenario.name];
  const ready = exhibit && existsSync(exhibit.thumb);
  const media = ready
    ? `<a class="g-media" href="${exhibit.href}"><img src="${exhibit.thumb}" alt="${esc(scenario.name)}教具缩略图" loading="lazy"></a>`
    : `<div class="g-media g-empty"><span>教具制作中</span></div>`;
  const list = scenario.solutions
    .map((solution) => `<li><span class="g-sol">${esc(solution.name)}</span><span class="g-chips">${solution.products.map((p) => `<span class="g-chip">${esc(p)}</span>`).join("")}</span></li>`)
    .join("");
  const head = `<div class="g-head"><span class="g-num">${String(index + 1).padStart(2, "0")}</span><h2>${ready ? `<a href="${exhibit.href}">${esc(scenario.name)}</a>` : esc(scenario.name)}</h2><span class="g-count">${scenario.solutions.length} 种方案</span></div>`;
  return `<article class="g-card${ready ? " is-ready" : ""}">${media}${head}<ol class="g-list">${list}</ol>${ready ? `<a class="g-go" href="${exhibit.href}">进入展品 →</a>` : ""}</article>`;
}).join("");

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
`;

const done = SCENARIOS.filter((s) => EXHIBITS[s.name]).length;
const html = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>飞奕群控 · 解决方案数字展馆</title><style>${ISO_CSS}${CSS}</style></head><body class="iso" data-theme="light"><main class="g-page"><header class="g-top"><div><div class="g-meta">Feiyi · HVAC group control</div><h1>群控解决方案数字展馆</h1><p>每个暖通场景做成一栋剖开的微缩楼：可以拖拽旋转查看，切换方案时对应的飞奕控制器会装到各自的位置，读数按同一套模型实时计算。</p></div><div class="g-meta">${SCENARIOS.length} 个场景 · ${SCENARIOS.reduce((n, s) => n + s.solutions.length, 0)} 种方案 · 已完成 ${done} 件</div></header><section class="g-grid">${cards}</section><p class="g-foot">数据来源：飞奕产品解决方案矩阵（群控+氟机）。教具中的设备参数为教学示意值。</p></main></body></html>`;
writeFileSync("index.html", html);
console.log("wrote index.html");
