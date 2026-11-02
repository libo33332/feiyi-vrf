# 飞奕百宝箱 · Claude 开发规范

给客户演示飞奕暖通控制方案的网页三维展厅（Vite + Three.js，多页面）。几个人同时开发，每人负责若干编号的场景，各用自己的 Claude。
**目标：任何一个 PR 合进 main 后，项目照常能启动，别人的场景不受影响。** 下面的限制都为这一条服务，不要绕开。

## 开工先做

1. 确认这次改**几号场景**（编号见下表）。用户没说就问，不要猜。
2. `git status`：有没提交的改动就先问用户（提交到当前分支，还是先 `git stash`），不要丢掉。
3. 同步并开分支：`git switch main && git pull`，再 `git switch -c scene/<文件夹>-<简述>`（例：`scene/efficiency-heat-meter`）。已经在这件事的分支上就接着做。
4. 第一次在这台电脑上：`npm ci`（要求 Node 20.19+）。预览：`npm run dev`，打开 `http://127.0.0.1:5188/exhibits/<文件夹>/`。
5. 先读本场景现有的 `main.js`，在它基础上改；用户没要求就不要整个重写。

## 场景编号

编号 = 矩阵序号 = `src/scenes.js` 里的顺序。用户说「08 号」就是 `exhibits/efficiency/`。场景文件开头注释里的「场景 NN」有些是旧编号，以本表为准。

| 编号 | 场景 | 文件夹 | 编号 | 场景 | 文件夹 |
| --- | --- | --- | --- | --- | --- |
| 01 | 新建项目群控 | `new-build` | 10 | 风管机控制 | `fan-coil` |
| 02 | 高效机房改造/搭建 | `efficiency-room` | 11 | 多联机控制 | `vrf` |
| 03 | 风冷模块类小机房 | `air-cooled` | 12 | 分体机控制 | `split-ac` |
| 04 | 水泵控制 | `pumps` | 13 | 风机控制 | `fans` |
| 05 | 冷却塔控制 | `tower` | 14 | 生活热水系统 | `hot-water` |
| 06 | 末端控制 | `terminal` | 15 | 板式换热器 | `plate-hx` |
| 07 | 阀门控制 | `valves` | 16 | 地暖系统 | `floor-heat` |
| 08 | 能效检测 | `efficiency` | 17 | 集水坑 | `sump-pit` |
| 09 | 直膨机控制 | `dx` | | | |

## 硬性限制

**场景分支只能改这些：**

- `exhibits/<文件夹>/` 里的文件：`main.js`（入口，必须有）、`model.mjs`（可选，放计算）、`assets/`（本场景专用的模型、贴图，见「素材」）。
- `assets/scenes/<文件夹>.png`（首页缩略图），以及换缩略图后 `npm run gen` 重新生成的 `index.html`。

**不能做：**

- 改其他编号的文件夹，或者 import 别的场景的文件。
- 改公共文件（见下一节）、`package.json` 和依赖、`vite.config.js`、`build-*.mjs`、`tools/`、`CLAUDE.md`、`README.md`。为了清掉 `npm run check` 的提醒去改 `tools/` 也不行。
- 手改生成的页面：`index.html`、`exhibits/*/index.html`。
- 改场景文件夹名、改场景名（场景名必须和矩阵一字不差）。
- 改公共对象：往 `COLORS`、`M`、公共函数上赋值；修改 `mat()` 返回的材质（它是全场景共用的缓存，改一个会连带别的零件）。要特殊材质就 `new THREE.MeshStandardMaterial(...)` 自己建。
- 加全局样式、往 `window` 上挂变量。
- 推 `main`、`--force` 推送、合并 PR、部署或上传线上；用 `git reset --hard`、`git clean` 这类会丢改动的命令。

**需要改公共部分时**（面板样式、公共零件、产品资料、矩阵数据、生成脚本……）：不要改。写一段说明给用户：改哪个文件的什么、为什么、会影响哪些编号，由用户转给主理人决定。只有用户明确说主理人已同意、让你来做时，才另开 `common/<简述>` 分支单独提 PR，不和场景改动混在一个分支里。

## 公共部分在哪

要改哪块只读对应的文件。写场景时先看下面的「写场景速查」，不用通读 `src/exhibit-kit.js`（约 500 行）。

| 页面上的这一块 | 文件 |
| --- | --- |
| 场景页顶栏、返回、左右箭头 | `build-scenes.mjs`（生成 17 个场景页） |
| 底部方案面板：方案按钮和卖给谁标签、产品卡片、开关按钮、图例、收起 | `src/exhibit-kit.js`「方案面板」段 + `src/fullscreen.css` |
| 控制柜、点击聚焦、产品闪烁和作用说明、送风流线、每帧刷新 | `src/exhibit-kit.js` 对应段 |
| 设备零件：楼体、主机、水泵、冷却塔、风盘、风管机、外机、阀门、传感器 | `src/equipment.js` |
| 三维基础：舞台、材质、盒子 / 圆柱、水管、标签、GLB 加载 | `src/scene-kit.js` |
| 产品 3D 造型 | `src/product-models.js` 的 `BUILDERS` |
| 产品资料：名称、作用说明、矩阵说明、接口、照片 | `data/products.json` |
| 方案：场景 × 方案 × 卖给谁 × 产品（矩阵） | `data/scenarios.json` |
| 首页（产品 / 场景两个 tab、客户类型筛选） | `build-index.mjs`（生成 `index.html`） |
| 产品展厅页 | `products/` |
| 产品模型、缩略图、照片 | `public/models/`、`public/thumbs/`、`public/photos/` |

## 写场景速查

骨架（`exhibits/dx/main.js` 是完整例子）：

```js
// 场景 09：直膨机控制。一句话说清楼里有什么、各方案怎么控制。
// 教学示意参数：写清每个数字的依据。
import { createExhibit, modesOf, ease, clamp, THREE } from "../../src/exhibit-kit.js";
import { REFRIG, CABLE, building, outdoorUnit, ductedUnit, pipe, label } from "../../src/equipment.js";

const MODES = modesOf("直膨机控制"); // 方案名、卖给谁、产品一律读矩阵，不手写
function solve(st) { /* st.mode 是当前方案号（从 1 开始） */ return { run: [true, false, true] }; }

const X = createExhibit({
  modes: MODES,
  state: { people: [true, false, true], cloud: true },
  view: { pos: [24, 15, 30], target: [-0.6, 6.2, 0] },
  inputs: [
    { type: "toggles", key: "people", labels: ["1F", "2F", "3F"], on: "有人", off: "人走了" },
    { type: "button", key: "cloud", label: "云端连接", on: "在线（点击断网）", off: "断网中（点击恢复）", only: [1] },
  ],
  legend: ["冷媒管", "送风", "通讯线"],
  solve: (st) => ({ ...solve(st), flowSpeed: 1, screens: { b0: "开 26 ℃" } }),
});
const { world, piece, tag, din, cabinet, focusable, airFlow, onFrame } = X;

building(world, { floors: [{ y: 0 }, { y: 3.3 }, { y: 6.6 }], roof: 9.9, b1: false });
label(world, "1F · 办公", [-6.2, 0.35, 3.1], "tag tag-floor"); // 楼层标签要自己加
const u = ductedUnit(world, [0.6, 0, -2.5]);                    // 零件返回对象，三维组在 u.g
const air = airFlow(u.outlet);                                  // 返回更新函数，要在 onFrame 里调
const b = piece("B25LG");                                       // 当前方案的产品里有 B25LG 才出现
b.position.set(2.4, 1.35, -2.99);
b.add(X.product("B25LG", 2.2));
tag(b, `B25LG <b data-screen="b0"></b>`, [0, 0.36, 0.05]);      // 带读数的标签用 tag()
onFrame((dt, r) => air(dt, r.run[0]));
X.start(); // 最后一行
```

- **`createExhibit` 参数**：
  - `modes`：用 `modesOf("场景名")`，不手写。
  - `state`：场景状态；`st.mode` 由框架管。
  - `solve(st)`：每帧调用。返回的 `screens: { key: 文字 }` 填进 `tag()` 标签里的 `<b data-screen="key">`；`flowSpeed` 控制水流，0 表示停。
  - `view`：默认镜头 `{ pos, target }`。
  - `inputs`：面板按钮。`toggles` 是一排开关，值是数组，要 `labels / on / off`；`button` 是单个开关，值是布尔，要 `label / on / off`。加 `only: [方案号]` 只在这些方案显示。`range` 滑块、`stats`、`baseline` 写了也不显示。
  - `legend`：图例。只能用这些名字：供水、回水、冷冻水供水、冷冻水回水、热水供水、热水回水、地暖供水、地暖回水、冷却水、冷却回水、冷媒管、送风、冷凝水、排水管、通讯线。别的写成 `["名称", "#颜色"]`，颜色和管子一致。
- **返回的工具**：
  - `piece("型号")`：产品容器，当前方案的产品清单里有这个型号才出现。
  - `X.product("型号", 放大倍数)`：型号的造型，放进 `piece`。
  - `cabinet({ at, rotY, w, h, d, plate })`：控制柜，返回记录对象；三维组是 `.g`，柜内安装板是 `.inside`。
  - `din(柜, "型号", [x, y], { scale, text })`：往柜里装产品，自带 `piece` 和标签。
  - `tag(parent, html, at, cls)`：标签，默认 `tag tag-product`，会登记 `data-screen` 读数。
  - `focusable(物体, { dir, dist, tag })`：点击后镜头飞过去。
  - `airFlow(出风口坐标)`：送风流线，返回 `(dt, on) => {}`，必须在 `onFrame` 里每帧调用，否则看不见。
  - `onFrame((dt, r, st) => {})`：每帧回调，`r` 是 `solve` 的结果。
  - `X.running(组, (r, st) => 是否运行)`：运行彩色、停机灰。
  - `X.flowing("支路", (r, st) => 是否有水)`：配合 `pipe(..., { circuit: "支路" })`，停流变灰。
  - 同一型号放多处、分属不同方案：`g.userData.only = [2, 3]`。
- **标签**：`tag()` 默认 `tag tag-product`，镜头 12 米内才显示；`tag tag-dim` 次要说明，9 米内显示；`tag tag-floor` 楼层、`tag tag-main` 主设备，一直显示；叠加 `tag-alarm` 变红。`label()` 是纯文字标签：默认一直显示，不刷新读数，只用于楼层、区域名。远看只留楼层、主设备和控制柜。
- **现成零件**（`src/equipment.js`）：`building`、`chiller`、`pump`、`coolingTower`、`airCooledModule`、`ceilingFcu`、`ahu`、`ductedUnit`、`outdoorUnit`、`wallSplit`、`cassette`、`valveBody` + `actuator`、`pipeSensor`、`ductSensor`、`inlineHeatMeter`、`duct`、`officeDesk`、`guestRoom`、`drainRiser`。
  - 大多返回对象：`.g` 是三维组，另有 `outlet`、`led`、`rotors`、`inlet` 等。具体参数和返回值只读该函数本身。
  - `building()` 只画楼板和墙，不画楼层标签。
  - `fanStack` 只是冷却塔顶的风扇叶轮（返回转子），不是整台风机。
  - 缺零件就写在自己的 `main.js` 里，不改公共零件。
- **单位和管线**：单位是米，y 朝上；产品造型是毫米，`X.product()` 自动换算。`pipe(parent, 点列, 半径, 颜色, { circuit })` 只沿 x / z / y 走。颜色常量：`SUP` 供水、`RET` 回水、`COOL_S` 冷却水、`COOL_R` 冷却回水、`REFRIG` 冷媒管、`CABLE` 通讯线、`DRAIN` 冷凝水。
- **调试**：控制台里 `window.__scene`（`setMode(n)`、`pieces`、`camera`）；网址加 `?mode=2` 直接开第 2 个方案；数字键切方案。
- **首页缩略图**：打开 `exhibits/<文件夹>/?thumb`（藏掉界面），窗口 760×534 截图，存成 `assets/scenes/<文件夹>.png`，再 `npm run gen`。

## 素材

**飞奕产品（型号）一律走产品库**，场景里不直接加载产品的模型文件。这样模型师换了正式模型，所有场景自动更新。

- 放产品：`piece("型号")` + `X.product("型号", 倍数)`，或者 `din(柜, "型号", …)`。
- 用户说一个型号时，先查两件事：
  - 它在 `data/products.json` 里吗？不在就不能放（`X.product` / `din` 用了不存在的型号，整页会报错），告诉用户先走公共改动补资料。
  - 它在本场景某个方案的产品清单里吗（`data/scenarios.json`）？不在就永远不会出现，告诉用户要改矩阵。
- 找某个型号的文件：
  - 造型：`src/product-models.js` 的 `BUILDERS["型号"]`。`recon("X")` 对应 `public/models/recon/X.glb`；`glb("x.glb", …)` 对应 `public/models/x.glb`；写的是函数名，就是代码画的示意。
  - 缩略图：`public/thumbs/<型号>.png`（型号里的 `/` 换成 `_`）。
  - 照片：`public/photos/`。
- 产品造型目前都是草图，模型师会统一提供正式模型。不要花时间精修产品外形。

**本场景专用的东西**（建筑构件、家具、非飞奕设备、贴图）放 `exhibits/<文件夹>/assets/`，必须用 `new URL(..., import.meta.url)` 写法引用，打包时才会带上：

```js
import { loadModel, fit } from "../../src/scene-kit.js";
const url = new URL("./assets/冷水机组.glb", import.meta.url).href;
loadModel(url).then((m) => {
  const h = fit(m, 3.2);   // 最长边缩到 3.2 米，底面中心对齐原点
  h.position.set(-2, 0, 1); // 再自己放到位置
  world.add(h);
});
const tex = new THREE.TextureLoader().load(new URL("./assets/格栅.png", import.meta.url).href);
tex.colorSpace = THREE.SRGBColorSpace;
```

优先用 GLB。单个文件超过 10 MB 先告诉用户，不要自己装压缩工具。

## 内容规矩

- **方案名、卖给谁、产品以矩阵为准**（`data/scenarios.json`），不在场景里增删产品。
- **产品能力只写有依据的**：`data/products.json` 的 `desc`（来自矩阵）、官网手册。不确定就问，不编功能、接口、参数。例：B25LG 要人走关机得外接人在传感器，不能画成它自带。
- **型号写法和矩阵一致**：`W01G`、`E90A`、`FQ71A`、`4G温湿度`。
- **数字是教学示意值**：在文件头注释里写依据；画面上的节能比例、COP 只能当示意，不写成承诺或实测。
- 界面文字、注释、提交信息用中文。不往仓库放密钥、账号、客户名单、价格、合同。

## 交付前必须做

用户说「提交」时，下面 1–5 和「提交和 PR」整套一次做完，最后给 PR 链接。

1. `npm run check`：没有 ❌。把本编号下的 ⚠️ 告诉用户，能在本场景文件夹里清掉的清掉。
2. `npm run build` 通过。场景里有语法错误会让整站打包失败，所以这一步不能跳。
3. 核对改动范围：`git status --short` 和 `git diff --name-only $(git merge-base origin/main HEAD)` 里只能出现本编号的文件夹、本编号的缩略图、`index.html`。出现别的文件，就告诉用户是哪些；经用户同意后用 `git restore --source=$(git merge-base origin/main HEAD) -- <文件>` 还原。
4. 打开本场景，**每个方案切一遍**：该出现的产品出现，不该出现的不出现，控制台没有报错。能用有界面的浏览器工具就截图给用户看（无头浏览器开不了 WebGL，三维会是空白，要把窗口切到前台）；用不了就让用户自己打开页面逐个看。
5. 告诉用户：改了哪些文件、检查结果、实际测了什么、没测什么。没跑过的不说「已验证」。

## 提交和 PR

1. 提交信息：`<编号> <场景名>: 做了什么`，例如 `08 能效检测: 热量表改成外夹式`。公共改动写 `公共: 做了什么`。
2. 推送：`git push -u origin <分支名>`。
3. 开 PR：`gh pr create --base main --title "<同提交信息>" --body "<正文>"`。正文格式：

   ```
   ## 编号
   08 能效检测
   ## 做了什么
   - ……
   ## 自测
   - npm run check：无 ❌（本编号还剩 N 条提醒：……）
   - npm run build：通过
   - 方案 1–N 逐个切换：正常
   ```

   把 PR 链接给用户，提醒用户把截图拖进 PR 页面。`gh` 没登录时，让用户运行 `! gh auth login`。
4. PR 由主理人合并。合并前 main 有更新：`git fetch origin && git merge origin/main`。
   - 冲突只出在 `index.html` 或 `exhibits/*/index.html` 上：`git checkout --theirs -- <这些文件>`，`npm run gen`，`git add` 这些文件，`git commit` 完成合并，再推送。
   - 冲突出在别的文件上：`git merge --abort` 还原，告诉用户哪些文件冲突，不要自己改别人的代码来解决。
