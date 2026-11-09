// 生成每个场景的全屏页面 exhibits/<slug>/index.html：内容都一样，只差标题和左右箭头指向。
// 嵌在首页「方案库索引」右边的 iframe 里时（html 带 embedded），藏掉顶部 tab、标题（含返回）、左右箭头、整个底部面板、操作提示、「回到默认视角」和自建框架场景（多联机、分体机）的大标题 .hd：方案由首页左侧目录切换，产品在首页 3D 下面的配套设备里列。
// 场景清单在 src/scenes.js。生成出来的 html 不要手改，要改就改这里的模板，再跑 npm run gen。
// node build-scenes.mjs          写文件
// node build-scenes.mjs --check  只比较，不一致时退出码 1（npm run check 用）
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { SCENES } from "./src/scenes.js";

const check = process.argv.includes("--check");
const stale = [];
// 左右箭头只在首页显示的场景之间切（hidden 的场景跳过）；hidden 的场景自己的页面照常生成，箭头指向它前后的场景
const SHOWN = SCENES.filter((s) => !s.hidden);
SCENES.forEach((scene) => {
  const at = SCENES.indexOf(scene);
  const prev = [...SCENES.slice(0, at)].reverse().find((s) => !s.hidden) ?? SHOWN[SHOWN.length - 1];
  const next = SCENES.slice(at + 1).find((s) => !s.hidden) ?? SHOWN[0];
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${scene.name} · 飞奕百宝箱</title>
<link rel="stylesheet" href="./kit/fullscreen.css">
<script>if (window.top !== window) document.documentElement.classList.add("embedded");</script>
<style>.embedded .toptabs,.embedded .fs-title,.embedded .fs-arrow,.embedded .fs-panel,.embedded .fs-tools>span,.embedded [data-reset],.embedded .hd{display:none!important}</style>
</head>
<body>
<div class="stage"></div>
<header class="fs-top">
  <nav class="toptabs"><a href="../../index.html?tab=products">产品</a><a href="../../index.html?tab=scenes" aria-current="page">场景</a></nav>
  <div class="fs-title"><a class="fs-back" href="../../index.html?tab=scenes">← 返回</a><h1>${scene.name}</h1></div>
  <div class="fs-tools"><span>拖拽旋转 · 滚轮缩放 · 右键平移 · 点设备聚焦</span><button type="button" data-labels aria-pressed="true">标注：开</button><button type="button" data-reset>回到默认视角</button></div>
</header>
<a class="fs-arrow fs-prev" href="../${prev.slug}/" aria-label="上一个场景：${prev.name}"><span>‹</span><small>${prev.name}</small></a>
<a class="fs-arrow fs-next" href="../${next.slug}/" aria-label="下一个场景：${next.name}"><span>›</span><small>${next.name}</small></a>
<section class="fs-panel" data-panel>
  <button type="button" class="fs-fold" data-fold aria-expanded="true">收起</button>
  <div class="modes" data-modes></div>
  <div class="kit" data-kit></div>
  <div class="controls" data-inputs></div>
  <p class="legend" data-legend></p>
</section>
<script type="module" src="./main.js"></script>
</body>
</html>
`;
  const path = `exhibits/${scene.slug}/index.html`;
  if (check) {
    if (!existsSync(path) || readFileSync(path, "utf8") !== html) stale.push(path);
    return;
  }
  mkdirSync(`exhibits/${scene.slug}`, { recursive: true });
  writeFileSync(path, html);
});
if (check) {
  if (stale.length) (console.log(stale.join("、")), process.exit(1));
} else console.log("wrote", SCENES.length, "pages");
