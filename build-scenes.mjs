// 生成 8 个场景的全屏页面（exhibits/<slug>/index.html），内容都一样，只差标题和序号
import { writeFileSync, mkdirSync } from "node:fs";
import { SCENES } from "./src/scenes.js";
SCENES.forEach((scene, i) => {
  const prev = SCENES[(i + SCENES.length - 1) % SCENES.length];
  const next = SCENES[(i + 1) % SCENES.length];
  mkdirSync(`exhibits/${scene.slug}`, { recursive: true });
  writeFileSync(`exhibits/${scene.slug}/index.html`, `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${scene.name} · 飞奕群控数字展馆</title>
<link rel="stylesheet" href="../../src/fullscreen.css">
</head>
<body>
<div class="stage"></div>
<header class="fs-top">
  <a class="fs-back" href="../../index.html?tab=scenes">← 展馆</a>
  <div class="fs-title"><span class="fs-num">${String(i + 1).padStart(2, "0")} / ${String(SCENES.length).padStart(2, "0")}</span><h1>${scene.name}</h1><p>${scene.hint}</p></div>
  <div class="fs-tools"><span>拖拽旋转 · 滚轮缩放 · 右键平移 · 点设备聚焦</span><button type="button" data-reset>回到默认视角</button></div>
</header>
<a class="fs-arrow fs-prev" href="../${prev.slug}/" aria-label="上一个场景：${prev.name}"><span>‹</span><small>${prev.name}</small></a>
<a class="fs-arrow fs-next" href="../${next.slug}/" aria-label="下一个场景：${next.name}"><span>›</span><small>${next.name}</small></a>
<section class="fs-panel" data-panel>
  <button type="button" class="fs-fold" data-fold aria-expanded="true">收起</button>
  <div class="modes" data-modes></div>
  <div class="rule" data-rule></div>
  <div class="kit"><span>本方案装上的产品</span><span data-kit></span></div>
  <div class="controls" data-inputs></div>
  <dl class="stats" data-stats></dl>
  <p class="legend" data-legend></p>
</section>
<script type="module" src="./main.js"></script>
</body>
</html>
`);
});
console.log("wrote", SCENES.length, "pages");
