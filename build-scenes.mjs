// 生成网站的全部入口页：首页 index.html、产品页 products/index.html、每个场景 exhibits/<slug>/index.html。
// 首页是飞奕方案库（src/home/main.jsx：方案库 / AI 找方案 / 产品库 / 场景库）；产品页、场景页是新框架（app/main.tsx）的入口，按网址画页面。
// 首页和产品页、场景页之间都是整页跳转（场景不嵌 iframe）。
// 场景页的外壳（顶栏、箭头、面板骨架）在 src/scene-shell.js；场景样式 kit/fullscreen.css 由新框架在进场景时加载。
// 网址和原来一样：exhibits/<文件夹>/?mode=2、products/?id=W01G、index.html?tab=scenes。
// 场景清单在 src/scenes.js。生成出来的 html 不要手改，要改就改这里的模板，再跑 npm run gen。
// node build-scenes.mjs          写文件
// node build-scenes.mjs --check  只比较，不一致时退出码 1（npm run check 用）
import { writeFileSync, mkdirSync, readFileSync, existsSync } from "node:fs";
import { SCENES } from "./src/scenes.js";

const check = process.argv.includes("--check");
const stale = [];
const page = (title, entry) => `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
</head>
<body>
<div id="root"></div>
<script type="module" src="${entry}"></script>
</body>
</html>
`;
const files = [
  [".", page("飞奕方案库", "./src/home/main.jsx")],
  ...SCENES.map((scene) => [`exhibits/${scene.slug}`, page(`${scene.name} · 飞奕百宝箱`, "../../app/main.tsx")]),
  ["products", page("产品 · 飞奕百宝箱", "../app/main.tsx")],
];
for (const [dir, html] of files) {
  const path = `${dir}/index.html`;
  if (check) {
    if (!existsSync(path) || readFileSync(path, "utf8") !== html) stale.push(path);
    continue;
  }
  if (dir !== ".") mkdirSync(dir, { recursive: true });
  writeFileSync(path, html);
}
if (check) {
  if (stale.length) (console.log(stale.join("、")), process.exit(1));
} else console.log("wrote", files.length, "pages");
