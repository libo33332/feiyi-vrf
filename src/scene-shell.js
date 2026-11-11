// 场景页的外壳：顶栏（方案库 / AI 找方案 / 产品库 / 场景库切换、返回、标题、标注 / 视角按钮）、左右箭头、底部面板骨架、三维舞台。
// 新框架（app/pages/ScenePage.tsx）进场景时把这段画到页面上，再运行场景自己的 main.js；17 个场景共用这一份。
// 结构、类名、链接和原来 build-scenes.mjs 生成的页面一模一样：场景代码按这些类名找元素，链接按 exhibits/<文件夹>/ 的相对位置写。
import { SCENES } from "./scenes.js";

// 左右箭头只在首页显示的场景之间切（hidden 的场景跳过）；hidden 的场景自己照常能打开，箭头指向它前后的场景
export function neighbors(slug) {
  const shown = SCENES.filter((s) => !s.hidden);
  const at = SCENES.findIndex((s) => s.slug === slug);
  const prev = [...SCENES.slice(0, at)].reverse().find((s) => !s.hidden) ?? shown[shown.length - 1];
  const next = SCENES.slice(at + 1).find((s) => !s.hidden) ?? shown[0];
  return { prev, next };
}

// 顶栏四个 tab 和首页一样，场景页算「场景库」。「← 返回」默认回场景库；从首页（方案详情、场景库）点进来的，新框架让它直接后退回原来那一页（app/pages/ScenePage.tsx）
export function sceneShell(scene) {
  const { prev, next } = neighbors(scene.slug);
  const tabs = [
    ["方案库", "../../index.html"],
    ["AI 找方案", "../../index.html?tab=ai"],
    ["产品库", "../../index.html?tab=products"],
    ["场景库", "../../index.html?tab=scenes"],
  ];
  const current = 3;
  const back = `<a class="fs-back" href="../../index.html?tab=scenes">← 返回</a>`;
  return `<div class="stage"></div>
<header class="fs-top">
  <nav class="toptabs">${tabs.map(([t, href], i) => `<a href="${href}"${i === current ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
  <div class="fs-title">${back}<h1>${scene.name}</h1></div>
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
`;
}
