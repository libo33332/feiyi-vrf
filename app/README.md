# 新框架（app/）说明

飞奕百宝箱的新外壳：React + 路由 + 统一样式 + 公共组件。现在是 **demo 阶段**，在分支 `common/react-framework` 上，还没合进 main；等全部产品和场景定稿后统一迁移。

## 技术选型

| 管什么 | 用什么 | 为什么 |
| --- | --- | --- |
| 界面框架 | React 19 | 组件化，页面、面板、卡片写一次到处用 |
| 路由 | React Router 7（`#` 路由） | 网址形如 `index.html#/scenes/efficiency`；静态托管放子目录就能用，不用改服务器 |
| 语言 | TypeScript（新代码），旧 JS 照常能 import | 接口有类型，改坏了打包前就报错；三维零件、产品造型这些旧 JS 不用先改写 |
| 打包 | Vite 7（沿用） | 和现在一样，开发热更新快 |
| 样式 | CSS 变量（`styles/tokens.css`）+ CSS Modules（`*.module.css`） | 颜色、字号、间距只在一个文件里定；组件样式各管各的、不会互相串 |
| 动效组件 | React Bits（`ui/reactbits/`，原样拷入） | 用户指定；交互好看。许可 MIT + Commons Clause |
| 三维 | three.js（沿用），`three/stage.ts` 包一层 | 加了动画循环和「离开页面释放显卡资源」，单页切换不会把 WebGL 用光 |
| 代码检查 | `npm run typecheck`、`npm run lint`（ESLint + React Hooks 规则） | 只查 `app/`；旧场景迁过来以后再纳入 |

没选：
- **React Three Fiber**：现有三维代码量大，用它就得重写，收益小。
- **Tailwind**：要另学一套写法，和旧场景的 CSS 混在一起更乱。
- **Next.js 这类全栈框架**：百宝箱是纯静态展示，不需要服务器。

## 目录

```
app/
  main.tsx              入口
  router.tsx            路由表：/products、/products/:id、/scenes、/scenes/:slug
  styles/tokens.css     设计变量（改整站风格只改这里）
  styles/base.css       全局重置 + 三维标签样式（.tag 系列）
  data/catalog.ts       产品、场景、方案矩阵（数据源仍是 data/*.json、src/scenes.js）
  ui/                   公共组件：AppShell 顶栏、Card、PageTitle、Reveal、Stat、Slider、ModeBar、ProductStrip、Legend、BuyerFilter、ProductCard、SceneCard
  ui/reactbits/         React Bits 原样拷入的组件（不改，要改就在 ui/ 外面包一层）
  three/stage.ts        三维舞台（渲染器、灯光、相机、控制、标签、循环、释放）
  three/useStage.ts     React 里挂三维舞台的钩子
  three/ProductViewer   产品三维查看
  scenes/contract.ts    场景接口（外壳和场景之间只走这几个方法）
  scenes/registry.ts    哪些场景已迁到新写法
  scenes/LegacySceneFrame  没迁的场景：嵌入旧页面
  scenes/NativeSceneView   迁好的场景：三维 + 公共组件面板
  scenes/efficiency-room/  样板：02 高效机房（简化版）
  pages/                产品列表、产品详情、场景列表、场景页
```

## 运行和检查

- 开发：`npx vite --host 127.0.0.1 --port 5192`，打开 `http://127.0.0.1:5192/`
- 检查：`npm run typecheck`、`npm run lint`、`npm run check`、`npm run build`（`npm run verify` 一次跑完）

## 规矩（迁移时写进 CLAUDE.md）

1. **颜色、字号、间距只用 `tokens.css` 里的变量**，组件和场景里不写死颜色。
2. **界面一律用 `app/ui/` 的公共组件**；缺什么组件，加进 `app/ui/`，大家共用，不在场景里自己画按钮和面板。
3. **React Bits 组件放 `app/ui/reactbits/<组件名>/`，原样不改**，新增时在那里的 README 登记。
4. **三维只通过场景接口和外壳打交道**：场景导出一个 `NativeScene`（`inputs`、`legend`、`mount`），`mount` 返回 `setMode / setInputs / focus / setLabels / resetView / dispose`。
5. **离开页面必须释放**：用 `createStage` / `useStage`，别自己 `new WebGLRenderer`。
6. **一个文件不超过约 500 行**；楼、设备、演示、计算分开放。

## 迁移一个场景（定稿后做）

1. 在 `app/scenes/<文件夹>/` 新建 `scene.ts`，导出 `NativeScene`，三维部分从旧 `main.js` 搬过来，改用 `createStage`。
2. 旧场景里自己画的面板、按钮、卡片删掉，改成在 `NativeSceneView` 里用公共组件（需要新组件就加进 `app/ui/`）。
3. 在 `scenes/registry.ts` 登记，打开 `#/scenes/<文件夹>` 对比旧页面，每个方案切一遍。
4. 确认无误后删掉 `exhibits/<文件夹>/`，提 PR。

## 现在 demo 里有什么

- 产品列表、产品详情（三维 + 资料 + 用在哪些方案）、场景列表（按客户类型筛选）、场景页（编号、名称、前后切换）。
- 17 个场景：02 用新写法（简化版，演示接口和公共组件），其余 16 个嵌入旧页面，功能和原来一样。
- 旧页面里点产品的小箭头，会在新外壳里打开产品页；旧的 `index.html?tab=scenes` 链接会转到新路由。
