# 新框架（app/）说明

新框架打开产品页、17 个场景页，场景自己不套 iframe（一张页面只运行一个场景）。2026-11-11 起首页方案库选中方案时，会把整张场景页嵌在中间的 iframe 里：场景页认出自己被嵌着（`pages/ScenePage.tsx` 的 `EMBED`），藏掉顶部 tab、换场景箭头和操作提示，「← 返回」交给首页。首页（飞奕方案库：方案库 / AI 找方案 / 产品库 / 场景库）是另一个 React 程序，在 `src/home/`（React + Tailwind，2026-11-10 从 suoyin 分支合进来）；除了方案库中间嵌的那一处，首页和这里之间都是整页跳转，Tailwind 的样式不会带进场景页。

## 技术选型

| 管什么 | 用什么 | 为什么 |
| --- | --- | --- |
| 界面框架 | React 19 | 组件化，页面、面板、卡片写一次到处用 |
| 路由 | React Router 7（普通网址） | 网址和原来的多页面一样，旧链接、书签、场景里写的相对网址全部照常能用 |
| 语言 | TypeScript（新代码），旧 JS 照常能 import | 接口有类型，改坏了打包前就报错；场景、三维零件、产品造型这些 JS 不用改写 |
| 打包 | Vite 7（沿用） | 开发热更新快；每个网址一个入口 html，共用同一套程序 |
| 样式 | CSS 变量（`styles/tokens.css`）+ CSS Modules（`*.module.css`） | 颜色、字号、间距只在一个文件里定；组件样式各管各的、不会互相串，也不会改到场景的外观 |
| 动效组件 | React Bits（`ui/reactbits/`，原样拷入） | 交互好看、轻；许可 MIT + Commons Clause |
| 三维 | three.js（沿用）。产品页用 `three/stage.ts`，场景用各自原来的代码 | |
| 代码检查 | `npm run typecheck`、`npm run lint`（ESLint + React Hooks 规则） | 只查 `app/` |

## 网址

| 网址 | 页面 |
| --- | --- |
| `index.html`（列表筛选 `?sys=&invest=&cat=&kw=`；`?node=<原文行号>` 方案详情页） | 首页 · 方案库（`src/home/`） |
| `index.html?tab=ai` / `?tab=products` / `?tab=scenes`（`&buyer=B` 按客户类型筛选） | 首页 · AI 找方案 / 产品库 / 场景库（`src/home/`） |
| `products/?id=W01G` | 产品页 |
| `exhibits/<文件夹>/`（`?mode=2` 开第 2 个方案，`?thumb` 截缩略图） | 场景页（从首页点进来的，「← 返回」直接后退回原来那一页） |

每个网址都有对应的入口 html（`build-scenes.mjs` 生成，内容一样，只是标题不同），直接打开、刷新、放在子目录里静态托管都行。网站根目录按网址推算（`base.ts`）。

## 进场景的流程（`pages/ScenePage.tsx`）

1. 加载本场景的 `exhibits/<文件夹>/kit/fullscreen.css`，挂到页面上。
2. 画出场景外壳（`src/scene-shell.js`：顶栏、返回、左右箭头、标注 / 视角按钮、面板骨架）——结构、类名、链接和原来的单独页面一模一样。
3. 运行场景自己的 `exhibits/<文件夹>/main.js`。场景代码一行不改。

一张页面最多运行一个场景：场景会往 body 上加元素、改 body 类名、开自己的每帧循环和键盘监听，原来离开页面时浏览器会全部清掉。所以：

- 从产品页点进场景：不重新载入，直接画；从首页进来本来就是整页打开。
- 离开场景（点链接、浏览器后退）、换场景：重新载入页面，每个场景都在干净的页面里跑，不会互相影响。

## 目录

```
app/
  main.tsx              入口
  router.tsx            路由表
  base.ts               网站根目录、public 文件地址、页面地址 siteUrl()、接口地址 apiUrl()（线上都在 /baibaoxiang/ 下）
  styles/tokens.css     设计变量（改整站风格只改这里）
  styles/base.css       基础样式（只作用在新框架页面的根 .app 里，不改场景外观）
  data/catalog.ts       产品、场景、方案矩阵（数据源仍是 data/*.json、src/scenes.js）
  ui/                   公共组件：AppShell 顶栏（产品页）、Card、PageTitle、Reveal、Stat、Slider、ModeBar、ProductStrip、Legend、BuyerFilter、ProductCard、SceneCard（后几个是原来首页用的，首页换成 src/home/ 以后暂时没用到）
  ui/reactbits/         React Bits 原样拷入的组件（不改，要改就在 ui/ 外面包一层）
  three/                产品页的三维查看（stage.ts 舞台、useStage.ts、ProductViewer）
  pages/                产品页、场景页、找不到页面
```

## 运行和检查

- 开发：`npm run dev`，打开 `http://127.0.0.1:5188/`
- 检查：`npm run verify`（改动范围、项目检查、类型检查、代码检查、打包一次跑完）

## 规矩

1. **颜色、字号、间距只用 `tokens.css` 里的变量**，新框架的组件里不写死颜色。选中、当前、强调一律用品牌蓝 `--c-brand`（`#0151A4`，取自飞奕 logo），黑色只用于文字。场景页左上角切换和方案按钮的选中样式由 `styles/scene-shell.css` 统一。
2. **新框架页面用 `app/ui/` 的公共组件**；缺什么组件，加进 `app/ui/`。
3. **React Bits 组件放 `app/ui/reactbits/<组件名>/`，原样不改**，新增时在那里的 README 登记。
4. **全局样式只写在 `.app` 里面**，别加 `body`、`a`、`button` 这类全局规则，否则会改到场景的外观。
5. **场景照旧各管各的**：场景的面板、按钮、样式还在各自的 `exhibits/<文件夹>/kit/` 里，规则见根目录 `CLAUDE.md`。

## 以后可以做（还没做）

- 场景面板统一换成 `app/ui/` 的公共组件（React Bits 的分段切换、开关、滑块、读数等，见知识库「React Bits 组件选用」）。17 个场景的面板各不相同，要一个一个改、一个一个和原来对比。
