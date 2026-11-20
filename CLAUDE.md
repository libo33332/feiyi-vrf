# 飞奕百宝箱 · Claude 开发规范

给客户演示飞奕暖通控制方案的网页三维展厅（Vite + React + Three.js）。首页是「飞奕方案库」（`src/home/`：方案库 / AI 找方案 / 产品库 / 场景库），产品页、17 个场景页由新框架（`app/`）打开；网址和原来的多页面一样（`index.html?tab=scenes`、`products/?id=W01G`、`exhibits/<文件夹>/?mode=2`）。从场景库、产品页进场景是整页跳转；首页方案库里选中一个方案，中间直接用 iframe 嵌对应的场景页（2026-11-11 起，场景代码不用改，见「写场景速查」里「场景会嵌在首页方案库里」）。几个人同时开发，每人负责若干编号的场景，各用自己的 Claude。

- **各管各的**：每个场景文件夹里有自己的一整套场景组件（方案面板、控制柜、设备零件、页面样式），改了只影响这个场景，不影响别人。
- **内容不设限制**：方案、产品、布局、样式、文字，都按用户的要求改。
- **做完一个场景，提交一次 PR**，由主理人合并。
- 只有「规矩」一节必须遵守，目的是任何一个 PR 合进 main 后，项目照常能启动，别人的场景不受影响。

## 开工先做

下面都由你自动做，不用问用户、也不用让用户敲命令。

1. 确认这次改**几号场景**（编号见下表）。用户没说就问，不要猜。用户一次提了几个编号：一个一个做，按第 2 步切换。
2. 准备分支：
   - `git fetch origin`。
   - `git status`：
     - 有别的编号没提交的改动：先在那个编号的分支上本地保存一下（`git add exhibits/<那个文件夹>/ && git commit -m "<编号> <场景名>: 本地暂存"`，不推送），再切换。
     - 有不在任何场景文件夹里的改动：告诉用户，不要提交也不要丢掉。
   - 切到这个编号的分支 `scene/<两位编号>`：本地或 GitHub 上已有就 `git switch scene/<编号>`，GitHub 上也有就再 `git pull --no-rebase`；都没有就 `git switch -c scene/<编号> origin/main`。
   - 合入最新 main：`git merge origin/main`。冲突按「PR 和合并」处理。
3. 装依赖：第一次在这台电脑上，或者合入 main 后 `package-lock.json` 变了（例如 2026-11 换成 React 新框架那次），都要 `npm ci`（要求 Node 20.19+）。没在跑就 `npm run dev`，把 `http://127.0.0.1:5188/exhibits/<文件夹>/` 告诉用户。
   - `npm run dev` 报「端口被占用」：多半是旧的预览还开着，用 `lsof -nP -iTCP:5188 -sTCP:LISTEN` 看是哪个目录开的；是本项目的就关掉重开，是别的目录的就换个端口（`npx vite --host 127.0.0.1 --port 5190`），并告诉用户看哪个地址。
4. 先读本场景现有的 `main.js`，再按用户的要求改。`docs/` 里有大家共用的检查结果（例如 `docs/场景检查-20261109.md`），里面列了本编号要修的问题就先告诉用户。首页方案库里的 3D（索引）要按方案拆成 5 块的「方案库」（① 原本状态 ② 推荐产品 ③ 节能效益 ④ 预设与安装 ⑤ 配套数量，2026-11-11 用户定的顺序），做法、约定和每个编号分到的方案见 `docs/方案库拆解分工-20261111.md`，本编号有分到的也先告诉用户。
5. 用户说「接着做上次的事」：看 `git log -3 --oneline` 和 `git diff --stat`，先向用户复述做到哪了再继续。
6. 用户说「改乱了，恢复到上次提交」：先列出会丢掉哪些没提交的改动，用户确认后只还原本场景文件夹：`git restore --staged --worktree -- exhibits/<文件夹>/`。

## 场景编号

编号写在 `src/scenes.js` 每一项的 `no` 里（分支名、改动检查都按它认）。删掉的场景编号空着，后面的不往前挪。02 高效机房改造/搭建 2026-11-06 起首页不显示（方案并入 01），文件夹和分支 scene/02 都保留，直接打开 `exhibits/efficiency-room/` 还能看。用户说「08 号」就是 `exhibits/efficiency/`。场景文件开头注释里的「场景 NN」有些是旧编号，以本表为准。首页「场景库」上显示的编号是另一套：首页显示的场景按顺序 01～16 连着排（2026-11-10 用户要求，02 不显示，后面的往前补），只用来展示；分支名、改动检查、用户说「几号场景」都按本表。

| 编号 | 场景 | 文件夹 | 编号 | 场景 | 文件夹 |
| --- | --- | --- | --- | --- | --- |
| 01 | 全品类空调群控 | `new-build` | 09 | 直膨机控制 | `dx` |
| 02 | 高效机房改造/搭建（首页不显示） | `efficiency-room` | 10 | 风管机控制 | `fan-coil` |
| 03 | 风冷模块类小机房 | `air-cooled` | 11 | 多联机控制 | `vrf` |
| 04 | 水泵控制 | `pumps` | 12 | 分体机控制 | `split-ac` |
| 05 | 冷却塔控制 | `tower` | 13 | 风机控制 | `fans` |
| 06 | 末端控制 | `terminal` | 14 | 生活热水系统 | `hot-water` |
| 07 | 阀门控制 | `valves` | 15 | 供暖场景 | `plate-hx` |
| 08 | 能效检测 | `efficiency` | 16 | 地暖系统 | `floor-heat` |
| | | | 17 | 蒸发冷系统 | `evaporative` |

## 规矩（只有这几条）

`npm run guard`（本机）和 GitHub 上每个 PR 的自动检查会按前三条拦截，不通过 PR 就是红叉 ✗，主理人不会合并。

1. **在自己编号的分支上改**：分支名固定为 `scene/<两位编号>`，例如 `scene/08`。一直用这一个，不另开、不删。一个分支只改它自己那个编号。
2. **只改自己编号的文件**：`exhibits/<文件夹>/` 里的所有文件（包括 `kit/` 里的组件）随便改、随便加；还有本编号的首页缩略图 `assets/scenes/<文件夹>.png`（首页直接读这张图，换了不用再生成页面）。根目录 `index.html` 是首页的入口，场景分支不能改。共用文件（见「共用的部分」）不改；想改就写一段说明给用户：改哪个文件的什么、为什么，由用户转给主理人。只有用户明确说主理人已同意、让你来做时，才另开 `common/<英文简述>` 分支单独提 PR。
3. **通过 PR 提交**：按「提交 PR」一节做，PR 标题固定为「`<两位编号> <场景名>`」，例如 `08 能效检测`。打包（`npm run build`）不通过不提交，否则整站都会坏。
4. **不做这些**：推 `main`（仓库管理员见下方例外）、`--force` 推送、合并或关闭 PR、删除分支、部署或上传线上；用 `git reset --hard`、`git clean` 这类会丢改动的命令；往仓库里放密钥、账号、客户名单、价格、合同。

**仓库管理员例外**：`gh api repos/Hvac-Digital-Twin/feiyi-baibaoxiang --jq .permissions.admin` 返回 `true` 的用户是仓库管理员（主理人和框架维护人）。管理员改共用文件、根目录文件、素材（模型、缩略图、照片）时，可以直接在 `main` 上改、直接推送，不开分支、不走 PR：

1. `git switch main && git pull`。
2. 改完跑 `npm run check`（没有 ❌）和 `npm run build`（通过）。`npm run guard` 在 main 上会报错，管理员不用跑。
3. `git commit -m "公共: 做了什么"`，`git push origin main`。
4. 推送后 GitHub 会自动再跑一次检查和打包，`gh run list --branch main --limit 1` 看结果，红叉 ✗ 就马上修。
5. 改到了场景会用的东西（三维底层、产品造型、产品资料、矩阵数据、页面壳），告诉用户会影响哪些编号，让用户通知大家。场景组件每个场景各有一份，改共用文件不会改到它们；要让所有场景都换新面板、新零件，得分别改 17 份或通知各编号自己改。

管理员改某个编号的场景代码，仍然按场景流程走（`scene/<编号>` 分支 + PR），避免和负责这个编号的人冲突。不是管理员的用户，以上一律不适用。

## 你的场景文件夹里有什么（都归本场景，随便改）

| 文件 | 管什么 |
| --- | --- |
| `main.js` | 场景入口：楼体、设备布置、产品摆放、控制逻辑 |
| `model.mjs`、其他 `.js`（可选） | 自己拆出来的计算或零件，例如 01 的 `waitanyuan-parts.js`、`p1-cabinets.js` |
| `kit/exhibit-kit.js` | 场景框架：底部方案面板（方案按钮、卖给谁标签、产品卡片、开关按钮、图例、收起）、控制柜、点击聚焦、产品闪烁和作用说明、送风流线、每帧刷新、`modesOf()`、图例颜色表 `LEGEND` |
| `kit/equipment.js` | 设备零件：楼体、主机、水泵、冷却塔、风盘、风管机、外机、阀门、传感器，和管线颜色 `SUP` / `RET` 等 |
| `kit/cabinet-interior.js` | 控制柜柜内布置（安装板、导轨、线槽、器件、接线） |
| `kit/fullscreen.css` | 场景页样式：顶栏、左右箭头、底部面板、标签（进场景时由新框架加载） |
| `index.html` | 由 `build-scenes.mjs` 生成，只是新框架的入口，不手改（和别的场景一模一样，改场景不会动到它） |

- `kit/` 里的文件是从同一份模板复制来的，各场景之间已经互不相干。改的时候不要动它们引用共用文件的路径（`../../../src/...`、`../../../data/...`）。
- 不要 import 别的场景文件夹里的文件。

## 共用的部分（场景分支不改）

| 管什么 | 文件 |
| --- | --- |
| 三维底层：舞台、灯光背景、镜头操作、材质、盒子 / 圆柱、水管、标签、GLB 加载、全站基础色 `COLORS` | `src/scene-kit.js` |
| 产品 3D 造型 | `src/product-models.js` 的 `BUILDERS` |
| 产品资料：名称、作用说明、矩阵说明、接口、照片 | `data/products.json` |
| 产品模型、照片、缩略图（场景面板用 `public/thumbs/`，首页用 `assets/products/`） | `public/models/`、`public/photos/`、`public/thumbs/`、`assets/products/` |
| 方案矩阵：场景 × 方案 × 卖给谁 × 产品 | `data/scenarios.json` |
| 客户类型（工程总包……工程人员） | `data/buyers.json` |
| 场景清单：编号、顺序、文件夹名 | `src/scenes.js` |
| 场景页的壳：顶栏（方案库 / 产品库 / 场景库）、返回、左右箭头、标注 / 视角按钮、面板骨架 | `src/scene-shell.js`（17 个场景共用；02 首页不显示，左右箭头跳过它） |
| 场景页统一样式：左上角顶栏切换、方案按钮选中，用飞奕品牌蓝 `#0151A4`（盖过各场景 `kit/fullscreen.css` 里的写法） | `app/styles/scene-shell.css` |
| 首页（飞奕方案库：方案库（列表 → 选中方案：中间 3D 场景 + 右边配置清单）/ AI 找方案 / 产品库 / 场景库，React + Tailwind CSS v4） | `src/home/`（组件，样式直接写 Tailwind 工具类；数据计算 `model.js`；主题色 `home.css`）；AI 找方案的接口 `server/parse.mjs` |
| 登录、账号权限、价格、分享给客户（2026-11-11 起）：账号 → 角色 → 能看哪几页、看不看价、打几折、能不能发分享链接，都在后台（管理员账号，首页 `?tab=admin`）改；价格只在服务器上，按账号折扣由接口给，网页文件里没有任何价格（`data/prices.json` 是模拟价，只在接口第一次启动时导入） | 接口 `server/auth.mjs`（只用 Node 自带模块；本机 `npm run auth`，数据在 `server/.data/` 不进 git）；登录页 `login/index.html` + `src/login/`；首页的 `src/home/` 里 `auth.js`、`Account.jsx`、`Admin.jsx`、`ShareView.jsx`；本机开发接登录服务 `tools/vite-auth-dev.mjs`。地址规范（2026-11-12）：网站根目录线上是 `https://3d.feiyikj.cn/baibaoxiang/`（主域名下还有别的项目，百宝箱只用这个子目录），接口一律 `<根>/api/…`（nginx 只按 `/baibaoxiang/api/` 转发），网页里算接口、登录页、分享链接地址统一用 `app/base.ts` 的 `apiUrl()`、`siteUrl()`，不手写 `api/…`、`../api/…`；接口清单写在 `server/auth.mjs` 开头。页面打开后再确认一次还登录着（退出后「后退」、登录过期、被停用时跳登录页）在 `app/login-guard.ts`，首页和新框架入口都调它。**整站一律必须登录**（2026-11-19 起，后台没有关掉的开关，不要再加；客户分享链接照常不用登录）：nginx 每个页面先问接口的 `/gate`，gate 先照 nginx 规整路径（合并 `//`、去 `.`，带 `..` 拒）再认是哪一页，不登录只放行脚本、样式、图片、3D 模型这几类扩展名；改了 gate 或上线后跑 `tools/bypass-live.sh`（没登录 58 种写法）。**钉钉扫码登录**（2026-11-19，只给公司钉钉组织的人）：在 `server/auth.mjs`「钉钉扫码登录」一段，应用编号和密钥只在服务器 `/etc/bbx-api/env`（`tools/dingtalk-env.sh`，用户自己 sudo 填），第一次扫码自动建账号、默认自带角色「公司同事（钉钉）」、永远不给管理员；本机调试 `bash tools/dev-dingtalk.sh`，用 `http://localhost:5188/login/` 打开。数据只在服务器的数据目录（线上 `/var/lib/bbx-api`），有自动备份、坏了自动用备份、后台「设置」能下载备份，做法写在 `server/auth.mjs` 的「数据」一段；接口第一次启动自动建管理员 `admin`（初始密码见那里的注释，上线后要改）。不开 `npm run auth` 时页面照常能用，只是配置清单没有价格、没有登录按钮。方案的内部资料（如何准确评估节能空间、理想客户、不适合安装的情况、原文备注/限制条件（11-18 加）、保底节能措施、保底追加投资，2026-11-16 用户定只给内部账号看）和价格同一做法：只在接口库里（初始导入 `server/notes-seed.json`，网页代码不引用），角色开了「能看内部资料」才给（`GET <根>/api/notes`），首页方案右栏的「内部参考」（`src/home/InternalNotes.jsx`）、后台「内部资料」分区；客户分享页、3D 场景里都没有。2026-11-18 起按记录存：《方案库整理》表一行一条、编号 = N + 表里的序号（序号 48 = N048，第二页序号 101 = N101；2026-11-20 用户定统一，已有行的序号别重排、新方案往后加号，重排了要做一次改编号：种子的 `rename`），首页方案绑到编号上（确定的随表带来，其余管理员在后台绑）。同日用户定内部资料由管理员在后台维护，表格只有一种：房工的《方案库整理》表（每条记录 = 表里一行，整行按列名存；工作表、列名、列序、列宽照最近一次导入的表）。后台「内部资料」右边抽屉改单条；「导出 Excel」照原表导出（每页前面多「编号」「对应首页方案号」两列，后面多「首页方案清单」「说明」两页）；后台导入同日用户说「先去掉，先由我上传」：新表交给主理人，跑 `node tools/notes-import.mjs <表.xlsx>`（带编号的按编号，不带编号的原表按方案名称 / 简述 / 应用场景 / 原文件行号认回原编号，先看报告）再加 `--write` 重写 `server/notes-seed.json`，接口重启时导入，后台改过的内容、绑过的不盖。读写 Excel `src/home/xlsx.js`，读表 / 认编号 / 比对 `src/home/notes-table.js`，内部资料各列 `server/note-fields.mjs`。线上部署要服务器管理员配一次（nginx + systemd），说明在公司知识库，不在仓库 |
| 方案库的目录：目录层级、目录 → 3D 场景的对应（跳到哪个场景、哪个方案） | `data/index-tree.json`、`data/index-map.json`（对应规则写在它的「_说明」里） |
| 新框架：产品页、进场景的流程、公共组件、设计变量 | `app/`（说明见 `app/README.md`） |
| 各页面入口 html | `build-scenes.mjs`（生成根目录 `index.html`、`products/index.html`、`exhibits/*/index.html`） |
| 控制柜门上的飞奕标识 | `src/assets/feiyi-logo.svg` |
| 行业资料（页面暂未使用） | `data/verticals.json` |
| 规则、检查、提交流程 | `CLAUDE.md`、`README.md`、`tools/`、`.github/`、`.claude/` |

## 写场景速查

骨架（`exhibits/dx/main.js` 是完整例子）：

```js
// 场景 09：直膨机控制。一句话说清楼里有什么、各方案怎么控制。
// 教学示意参数：写清每个数字的依据。
import { createExhibit, modesOf, ease, clamp, THREE } from "./kit/exhibit-kit.js";
import { REFRIG, CABLE, building, outdoorUnit, ductedUnit, pipe, label } from "./kit/equipment.js";

const MODES = modesOf("直膨机控制"); // 从矩阵读方案名、卖给谁、产品；也可以照 modesOf 的格式自己写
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
  - `modes`：方案列表，每项 `{ id, name, targets, products }`。`modesOf("场景名")` 直接从矩阵 `data/scenarios.json` 读出来；要和矩阵不一样，就照这个格式自己写。
  - `state`：场景状态；`st.mode` 由框架管。
  - `solve(st)`：每帧调用。返回的 `screens: { key: 文字 }` 填进 `tag()` 标签里的 `<b data-screen="key">`；`flowSpeed` 控制水流，0 表示停。
  - `view`：默认镜头 `{ pos, target }`。
  - `inputs`：面板按钮。`toggles` 是一排开关，值是数组，要 `labels / on / off`；`button` 是单个开关，值是布尔，要 `label / on / off`。加 `only: [方案号]` 只在这些方案显示。`range` 滑块、`stats`、`baseline` 在现在的框架里写了也不显示，要用就改自己的 `kit/exhibit-kit.js`。
  - `legend`：图例。本场景 `kit/exhibit-kit.js` 的 `LEGEND` 里有的名字自带颜色（供水、回水、冷冻水供水、冷冻水回水、热水供水、热水回水、地暖供水、地暖回水、冷却水、冷却回水、冷媒管、送风、冷凝水、排水管、通讯线）；别的写成 `["名称", "#颜色"]`，或加进自己的 `LEGEND`，否则色块是空的。
- **返回的工具**：
  - `piece("型号")`：产品容器，当前方案的 `products` 里有这个型号才出现。
  - `X.product("型号", 放大倍数)`：型号的造型，放进 `piece`。
  - `cabinet({ at, rotY, w, h, d, plate, interior })`：控制柜，返回记录对象；三维组是 `.g`，柜内安装板是 `.inside`；`interior` 用 `kit/cabinet-interior.js` 里的柜内布置。
  - `din(柜, "型号", [x, y], { scale, text })`：往柜里装产品，自带 `piece` 和标签。
  - `tag(parent, html, at, cls)`：标签，默认 `tag tag-product`，会登记 `data-screen` 读数。
  - `focusable(物体, { dir, dist, tag })`：点击后镜头飞过去。
  - `airFlow(出风口坐标)`：送风流线，返回 `(dt, on) => {}`，必须在 `onFrame` 里每帧调用，否则看不见。
  - `onFrame((dt, r, st) => {})`：每帧回调，`r` 是 `solve` 的结果。
  - `X.running(组, (r, st) => 是否运行)`：运行彩色、停机灰。
  - `X.flowing("支路", (r, st) => 是否有水)`：配合 `pipe(..., { circuit: "支路" })`，停流变灰。
  - 同一型号放多处、分属不同方案：`g.userData.only = [2, 3]`。
- **标签**：`tag()` 默认 `tag tag-product`，镜头 12 米内才显示；`tag tag-dim` 次要说明，9 米内显示；`tag tag-floor` 楼层、`tag tag-main` 主设备，一直显示；叠加 `tag-alarm` 变红。`label()` 是纯文字标签：默认一直显示，不刷新读数，只用于楼层、区域名。样式在自己的 `kit/fullscreen.css`。
- **设备零件**（本场景 `kit/equipment.js`）：`building`、`chiller`、`pump`、`coolingTower`、`airCooledModule`、`ceilingFcu`、`ahu`、`ductedUnit`、`outdoorUnit`、`wallSplit`、`cassette`、`valveBody` + `actuator`、`pipeSensor`、`ductSensor`、`inlineHeatMeter`、`duct`、`officeDesk`、`guestRoom`、`drainRiser`。
  - 大多返回对象：`.g` 是三维组，另有 `outlet`、`led`、`rotors`、`inlet` 等。具体参数和返回值只读该函数本身。
  - `building()` 只画楼板和墙，不画楼层标签。
  - `fanStack` 只是冷却塔顶的风扇叶轮（返回转子），不是整台风机。
  - 零件不够用：改自己的 `kit/equipment.js`，或者写在 `main.js` 里。
- **单位和管线**：单位是米，y 朝上；产品造型是毫米，`X.product()` 自动换算。`pipe(parent, 点列, 半径, 颜色, { circuit })` 只沿 x / z / y 走。颜色常量：`SUP` 供水、`RET` 回水、`COOL_S` 冷却水、`COOL_R` 冷却回水、`REFRIG` 冷媒管、`CABLE` 通讯线、`DRAIN` 冷凝水。
- **材质**：`mat()` 返回的是缓存材质，直接改它会连带本场景同色的零件一起变；要特殊材质就 `new THREE.MeshStandardMaterial(...)` 自己建。
- **不要按产品造型内部的零件找东西**：产品造型（`X.product()`、`src/product-models.js`）随时会换成模型师的正式模型，里面的网格、位置、尺寸、名字都会变。要在产品上显示读数、屏幕、指示灯，自己在产品外面贴一块（`label()`、`canvasTexture()` 做的小面板），别写 `children.find(位置 / 尺寸 === …)`。11-06「变频器」换了正式模型，17 蒸发冷就因为找不到变频器上的屏幕整个场景空白。
- **找不到东西时不要让整个场景停下**：可选的效果（读数屏、动画、标注）找不到就跳过并 `console.warn` 说明，别 `throw`；一处报错会让后面的楼体、设备全都画不出来。
- **样式统一**：左上角「方案库 / AI 找方案 / 产品库 / 场景库」切换（选中黑底白字，和首页顶栏一样）和方案按钮的选中样式（飞奕品牌蓝 `#0151A4`）由新框架统一（`app/styles/scene-shell.css`），场景里不用、也别再改它们。场景自己画的面板、按钮要表示「选中 / 当前」时也用品牌蓝 `#0151A4`（浅底 `#E7EFF9`），黑色只用于文字；管线、数据流的颜色照旧。
- **场景会嵌在首页方案库里**（2026-11-11 起，之前是方案详情页里点「看 3D 演示」整页跳转）：首页方案库选中一个方案，中间直接用 iframe 嵌对应的场景页（对应哪个场景、开第几个方案写在 `data/index-map.json`），右边是首页的配置清单。场景还是一张单独的页面、不认方案、不放配置清单，场景自己不用改。嵌着的时候新框架（`app/pages/ScenePage.tsx`、`app/styles/scene-shell.css` 里的 `.embedded`）会藏掉顶部 tab、左右换场景的箭头和右上角的操作提示，外壳原来的「← 返回」也藏掉，换成左上角统一的白色小按钮（`.embed-back`，所有场景一个样，点了回首页的方案列表；左上角 16～50 像素那一条场景别放自己的东西），场景里的链接在整页打开。**索引的 3D 和场景库分开**（2026-11-11 用户定）：每个编号在自己的场景文件夹里另做一套「方案库」，网址带 `lib=N` 打开第 N 条，照 01 的播放条复制一份（不 import 01 的文件）；不带 `lib` 的场景保持原样。做法、首页联动的约定、分工见 `docs/方案库拆解分工-20261111.md`。框里比整页窄（看 3D 时左边方案筛选默认收起，1540 宽的屏幕上框约 1100 宽；左栏展开约 800 宽），场景自己的面板别假设屏幕很宽。01 另认 `lib=N`（直接打开 A 楼方案库第 N 条）；嵌着时 01 方案库左上角的路径条和方案小卡（点名字换方案）也藏掉，只留一个「← 返回」（2026-11-11 用户要求；规则写在 `app/styles/scene-shell.css`，01 的文件没动，单独打开 01 不受影响）。首页右边配置清单的「项目规模」可以带着 01 方案库的「配套数量」块走（11-11 改顺序后显示为 ⑤，方案文件和 `setStage` 里还是 6）：改右边的台数，3D 翻到配套数量按右边的数画，这一块自己的台数、清单、产品小卡藏掉（2026-11-11 先试第 2 条，同一天推广到小投资 4 条，即 01 方案库第 1～4 条；哪几条要这样，列在 `src/home/` 配置清单组件的 `SYNC_3D` 里，接收在 `app/pages/ScenePage.tsx` 的 `syncScale`：右边改了哪一项，就填进 01 配套数量藏着的台数框，和在 3D 里点 − / + 一样；用的是 01 对外留的 `window.__lib` 和配套数量的 `data-lib-qty` 台数框，01 改这两处要先告诉主理人）。右边配置清单底部的「节能率」报这一条自己省的百分比（原文「5%*50%」报 5%，`src/home/model.js` 的 `selfRateOf`；2026-11-11 用户定，所有方案都这样）；方案列表卡片上的节能率也报自己省（同一天用户要求），AI 找方案结果卡片上的还是系统省（`rateOf`，AI 排序也用它）。
- **场景在新框架里怎么跑**：进场景时新框架先加载本场景的 `kit/fullscreen.css`，画出外壳（`src/scene-shell.js`），再运行 `main.js`。一张页面只运行一个场景，离开场景或换场景都会重新载入页面，所以场景照旧可以往 `body` 上加元素、改 `body` 的类名、读 `location.search`，不用自己清理。场景代码在页面载入完成之后才运行，不要等 `DOMContentLoaded` / `load` 事件（等不到）。
- **场景打开是空的 / 少东西**：先看浏览器控制台的红字。场景代码出错时外壳和方案按钮照常显示，三维和后面的东西就画不出来了。报错的文件和行号就在红字里，按它去修。
- **调试**：控制台里 `window.__scene`（`setMode(n)`、`pieces`、`camera`）；网址加 `?mode=2` 直接开第 2 个方案；数字键切方案。
- **首页缩略图**：打开 `exhibits/<文件夹>/?thumb`（藏掉界面），窗口 760×534 截图，存成 `assets/scenes/<文件夹>.png`（不用再跑 `npm run gen`）。截图前确认三维已经全部加载出来（模型、树都在）；用有界面的测试浏览器截图时，画面最上面可能多一条 2 像素的提示条，按 760×536 截再裁掉最上面 2 行。

## 素材

- 放飞奕产品：`piece("型号")` + `X.product("型号", 倍数)`，或者 `din(柜, "型号", …)`。型号必须在 `data/products.json` 里，不在的话整页会报错打不开；要新型号，告诉用户找主理人加资料。
- 找某个型号的文件：
  - 造型：`src/product-models.js` 的 `BUILDERS["型号"]`。`glb("cad/X.glb", …)` 是原厂 CAD 模型，在 `public/models/cad/`；`recon("X")` 是按渲染图重建的，在 `public/models/recon/X.glb`；其他 `glb("x.glb", …)` 在 `public/models/x.glb`；写的是函数名，就是代码画的示意。
  - 缩略图：`public/thumbs/<型号>.png`（型号里的 `/` 换成 `_`）。照片：`public/photos/`。
- 产品造型由模型师统一提供，不用花时间精修产品外形。
- 素材由主理人统一提供。需要的素材还没有，就告诉用户。

## 提交 PR

- **做完一个场景，提交一次 PR。** 平时只改代码；用户说「提交PR」「提交」「交给主理人」时，按 `.claude/skills/submit-pr/SKILL.md` 一次做完：同步 main、检查、自测、提交、推送、开或更新 PR、等 GitHub 检查结果。
- 提醒，但不要每次回复都提：用户要的这个场景看起来做完了，回复末尾提一句「这个场景做完了，可以说『提交PR』」。
- **收工备份**：用户说「今天先到这」「先这样」「下班了」，而且有没提交的改动：把本场景文件夹提交到本地分支（`git add exhibits/<文件夹>/ && git commit -m "<编号> <场景名>: 备份"`），再 `git push -u origin scene/<编号>` 推到 GitHub 备份。只推分支、不开 PR，告诉用户已备份。
- 每次改完代码，用一两句话告诉用户改了什么、怎么在页面上看到；没跑过的不说「已验证」。

## PR 和合并

- 开工时，这个编号有开着的 PR，就用 `gh pr checks` 看一下上次 GitHub 检查的结果。红叉 ✗：`gh run list --branch scene/<编号> --limit 1` 查到运行编号，`gh run view <运行编号> --log-failed` 看原因，告诉用户，修好后再提交 PR。
- 主理人在 PR 里留了意见（`gh pr view --comments`）：照着改，改完提交 PR。
- PR 由主理人合并。合并后分支保留，以后再改这个场景，下次提交 PR 会自动开新的。
- 仓库只允许普通合并（Create a merge commit），Squash 和 Rebase 已在设置里关掉，否则同一个分支接着做时会和 main 冲突。不要去改这个设置。
- 合入最新 main（`git merge origin/main`）时遇到冲突：
  - 冲突只出在 `index.html`、`exhibits/*/index.html` 或 `products/index.html` 上（这些都是入口页，以 main 为准）：`git checkout --theirs -- <这些文件>`，`npm run gen`，`git add` 这些文件，`git commit` 完成合并，再推送。
  - 冲突出在别的文件上：`git merge --abort` 还原，告诉用户是哪些文件冲突，让用户转给主理人。不要自己改别人的代码来解决。
- `gh` 没登录或没有权限：让用户运行 `! gh auth login`；还不行就告诉用户找主理人开仓库权限。
