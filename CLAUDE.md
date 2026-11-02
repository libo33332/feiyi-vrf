# 飞奕百宝箱 · Claude 开发规范

给客户演示飞奕暖通控制方案的网页三维展厅（Vite + Three.js，多页面）。几个人同时开发，每人负责若干编号的场景，各用自己的 Claude。
**目标：任何一个 PR 合进 main 后，项目照常能启动，别人的场景不受影响。** 下面的限制都为这一条服务，不要绕开。

## 开工先做

下面都由你自动做，不用问用户、也不用让用户敲命令。

1. 确认这次改**几号场景**（编号见下表）。用户没说就问，不要猜。用户一次提了几个编号：一个一个做，按第 2 步切换。
2. 准备分支：
   - `git fetch origin`。
   - `git status`：
     - 有别的编号没提交的改动：先在那个编号的分支上本地保存一下（`git add exhibits/<那个文件夹>/ && git commit -m "<编号> <场景名>: 本地暂存"`，不推送），再切换。
     - 有不在任何场景文件夹里的改动：告诉用户，不要提交也不要丢掉。
   - 当前编号上次的改动还没提交 PR（有没提交的改动，或者 `git status` 显示领先 `origin`）：提醒用户一句，可以说「提交PR」。
   - 切到这个编号的分支 `scene/<两位编号>`：本地或 GitHub 上已有就 `git switch scene/<编号>`，GitHub 上也有就再 `git pull --no-rebase`；都没有就 `git switch -c scene/<编号> origin/main`。
   - 合入最新 main：`git merge origin/main`。冲突按「PR 和合并」处理。
3. 第一次在这台电脑上：`npm ci`（要求 Node 20.19+）。没在跑就 `npm run dev`，把 `http://127.0.0.1:5188/exhibits/<文件夹>/` 告诉用户。
4. 先读本场景现有的 `main.js`，在它基础上改；用户没要求就不要整个重写。
5. 用户说「接着做上次的事」：看 `git log -3 --oneline` 和 `git diff --stat`，先向用户复述做到哪了再继续。
6. 用户说「改乱了，恢复到上次提交」：先列出会丢掉哪些没提交的改动，用户确认后只还原本场景文件夹：`git restore --staged --worktree -- exhibits/<文件夹>/`。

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

`npm run guard`（本机）和 GitHub 上每个 PR 的自动检查会按下面这些规定拦截，不通过 PR 就是红叉 ✗，主理人不会合并。

**分支和 PR：**

- 每个编号固定一个分支，名字就是 `scene/<两位编号>`，例：`scene/08`。一直用这一个，不另开分支，也不删。
- 一个分支只改它自己那个编号。
- 每个编号同时只开一个 PR，标题固定为「`<两位编号> <场景名>`」，例：`08 能效检测`。
- 公共分支是 `common/<英文简述>`，只在主理人同意后用。

**场景分支只能改这些：**

- `exhibits/<文件夹>/` 里的文件：`main.js`（入口，必须有）、`model.mjs`（可选，放计算）。
- `assets/scenes/<文件夹>.png`（首页缩略图），以及换缩略图后 `npm run gen` 重新生成的 `index.html`。

**不能做：**

- 改其他编号的文件夹，或者 import 别的场景的文件。
- 改公共文件（见下一节）、`package.json` 和依赖、`vite.config.js`、`build-*.mjs`、`tools/`、`.claude/`、`.github/`、`CLAUDE.md`、`README.md`。为了清掉 `npm run check` 的提醒去改 `tools/` 也不行。
- 手改生成的页面：`index.html`、`exhibits/*/index.html`。
- 改场景文件夹名、改场景名（场景名必须和矩阵一字不差）。
- 改公共对象：往 `COLORS`、`M`、公共函数上赋值；修改 `mat()` 返回的材质（它是全场景共用的缓存，改一个会连带别的零件）。要特殊材质就 `new THREE.MeshStandardMaterial(...)` 自己建。
- 加全局样式、往 `window` 上挂变量。
- 推 `main`（仓库管理员见下方例外）、`--force` 推送、合并或关闭 PR、删除分支、部署或上传线上；用 `git reset --hard`、`git clean` 这类会丢改动的命令。

**需要改公共部分时**（面板样式、公共零件、产品资料、矩阵数据、生成脚本……）：不要改。写一段说明给用户：改哪个文件的什么、为什么、会影响哪些编号，由用户转给主理人决定。只有用户明确说主理人已同意、让你来做时，才另开 `common/<简述>` 分支单独提 PR，不和场景改动混在一个分支里。

**仓库管理员例外**：`gh api repos/Hvac-Digital-Twin/feiyi-baibaoxiang --jq .permissions.admin` 返回 `true` 的用户是仓库管理员（主理人和框架维护人）。管理员改公共文件、根目录文件、素材（模型、缩略图、照片）时，可以直接在 `main` 上改、直接推送，不开分支、不走 PR：

1. `git switch main && git pull`。
2. 改完跑 `npm run check`（没有 ❌）和 `npm run build`（通过）。`npm run guard` 在 main 上会报错，管理员不用跑。
3. `git commit -m "公共: 做了什么"`，`git push origin main`。
4. 推送后 GitHub 会自动再跑一次检查和打包，`gh run list --branch main --limit 1` 看结果，红叉 ✗ 就马上修。
5. 改到了场景会用的东西（公共零件、产品资料、矩阵数据、面板），告诉用户会影响哪些编号，让用户通知大家。

管理员改某个编号的场景代码，仍然按场景流程走（`scene/<编号>` 分支 + PR），避免和负责这个编号的人冲突。不是管理员的用户，以上一律不适用。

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

**素材统一提供**：不要自己从网上找、下载模型或贴图加进仓库。需要的素材还没有，就告诉用户。

## 内容规矩

- **方案名、卖给谁、产品以矩阵为准**（`data/scenarios.json`），不在场景里增删产品。
- **产品能力只写有依据的**：`data/products.json` 的 `desc`（来自矩阵）、官网手册。不确定就问，不编功能、接口、参数。例：B25LG 要人走关机得外接人在传感器，不能画成它自带。
- **型号写法和矩阵一致**：`W01G`、`E90A`、`FQ71A`、`4G温湿度`。
- **数字是教学示意值**：在文件头注释里写依据；画面上的节能比例、COP 只能当示意，不写成承诺或实测。
- 界面文字、注释、提交信息用中文。不往仓库放密钥、账号、客户名单、价格、合同。

## 提交 PR

- **平时只改代码，不提交。** 用户说「提交PR」「提交」「交给主理人」时，按 `.claude/skills/submit-pr/SKILL.md` 一次做完：同步 main、检查、逐方案自测、提交、推送、开或更新 PR、等 GitHub 检查结果。
- 用户不太会记得提交，所以要提醒，但不要每次回复都提：
  - 用户说「今天先到这」「先这样」「下班了」，而且有没提交的改动：问一句「要提交PR吗？」。
  - 用户要的一个完整功能做完了：回复末尾提一句「这部分做完了，可以说『提交PR』」。
- 每次改完代码，用一两句话告诉用户改了什么、怎么在页面上看到；没跑过的不说「已验证」。

## PR 和合并

- 开工时，这个编号有开着的 PR，就用 `gh pr checks` 看一下上次 GitHub 检查的结果。红叉 ✗：`gh run list --branch scene/<编号> --limit 1` 查到运行编号，`gh run view <运行编号> --log-failed` 看原因，告诉用户，修好后再提交 PR。
- 主理人在 PR 里留了意见（`gh pr view --comments`）：照着改，改完提交 PR。
- PR 由主理人合并，场景没做完也可以合：每个场景互不影响，检查又保证了能打包。合并后分支保留，下次提交 PR 会自动开新的。
- 仓库只允许普通合并（Create a merge commit），Squash 和 Rebase 已在设置里关掉，否则同一个分支接着做时会和 main 冲突。不要去改这个设置。
- 合入最新 main（`git merge origin/main`）时遇到冲突：
  - 冲突只出在 `index.html` 或 `exhibits/*/index.html` 上：`git checkout --theirs -- <这些文件>`，`npm run gen`，`git add` 这些文件，`git commit` 完成合并，再推送。
  - 冲突出在别的文件上：`git merge --abort` 还原，告诉用户是哪些文件冲突，让用户转给主理人。不要自己改别人的代码来解决。
- `gh` 没登录或没有权限：让用户运行 `! gh auth login`；还不行就告诉用户找主理人开仓库权限。
