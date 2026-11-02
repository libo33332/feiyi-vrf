# 飞奕百宝箱

给客户演示飞奕暖通控制方案的网页三维展厅：

- **产品**：飞奕自研控制器和第三方配套，每款能 360° 看模型、看矩阵说明，以及它出现在哪些方案里。
- **场景**：按机电场景（新建项目群控、能效检测、直膨机控制……）看每个解决方案用到哪些产品、卖给哪类客户、设备怎么联动。

线上地址：https://3d.feiyikj.cn/baibaoxiang/
内容依据：《解决方案矩阵（群控）》（17 个场景 × 解决方案 × 卖给谁 × 产品）。画面里的设备参数都是**教学示意值**。

## 本机运行

需要 Node 20.19 以上（`.nvmrc`）。

```bash
npm ci          # 第一次装依赖
npm run dev     # 打开 http://127.0.0.1:5188/
npm run check   # 一键检查（提交前必跑）
npm run gen     # 改了场景清单 / 首页数据 / 缩略图后，重新生成首页和场景页
npm run build   # 打包到 dist/（npm run verify = check + build）
```

## 目录：哪些是公共的，哪些是自己的

| 路径 | 是什么 | 谁改 |
| --- | --- | --- |
| `exhibits/<slug>/main.js`（+ `model.mjs`） | 一个场景：楼体、设备、产品摆放、控制逻辑 | **场景负责人** |
| `assets/scenes/<slug>.png` | 该场景的首页缩略图 | **场景负责人** |
| `src/exhibit-kit.js` | 场景页框架：方案面板、产品装卸、控制柜、点击聚焦、图例、`modesOf()` | 公共 |
| `src/equipment.js` | 设备零件库：楼体、主机、水泵、冷却塔、风盘、风管机、外机、阀门、传感器…… | 公共 |
| `src/scene-kit.js` | Three.js 基础：舞台、材质、几何件、水管、标签、GLB 加载 | 公共 |
| `src/product-models.js` | 每个型号的 3D 造型（`BUILDERS`） | 公共 |
| `src/scenes.js` | 场景清单：顺序、目录名、负责人 | 公共 |
| `data/scenarios.json` | 矩阵：场景 × 方案 × 卖给谁 × 产品（**唯一来源**） | 公共 |
| `data/products.json` | 产品资料：名称、作用说明、矩阵说明、接口、照片（**唯一来源**） | 公共 |
| `data/buyers.json` | A–F 六类客户说明 | 公共 |
| `data/verticals.json` | 15 个行业场景（价值、渠道），页面暂未使用 | 公共 |
| `products/` | 产品展厅页 | 公共 |
| `src/*.css` | 场景页、产品页样式 | 公共 |
| `public/models/`、`public/thumbs/`、`public/photos/` | GLB 模型、产品缩略图、参考照片 | 公共 |
| `index.html`、`exhibits/*/index.html` | 由 `build-index.mjs`、`build-scenes.mjs` 生成 | **不手改**，改脚本后 `npm run gen` |
| `tools/check.mjs` | 一键检查 | 公共 |
| `tools/recon.py` | 按产品渲染图重建 GLB。原图在 Javen 本机 `~/Downloads/产品渲染图`，不在仓库 | Javen |

各场景页共用 `src/` 和 `data/`；场景之间互不引用。做场景的细则见 [docs/场景开发规范.md](docs/场景开发规范.md)。

## 分工

主理人（规范、公共文件、合并 PR）：carey314。框架和现有草稿：Javen（lvjiawei369）。
场景负责人按分工表（矩阵表 C 列），登记在 `src/scenes.js` 的 `owner`：

| 序号 | 场景 | 目录 | 负责人 |
| --- | --- | --- | --- |
| 01 | 新建项目群控 | `new-build` | 房 |
| 02 | 高效机房改造/搭建 | `efficiency-room` | 房 |
| 03 | 风冷模块类小机房 | `air-cooled` | 房 |
| 04 | 水泵控制 | `pumps` | 房 |
| 05 | 冷却塔控制 | `tower` | 王海洋 |
| 06 | 末端控制 | `terminal` | 王海洋 |
| 07 | 阀门控制 | `valves` | 王海洋 |
| 08 | 能效检测 | `efficiency` | 刘成宇 |
| 09 | 直膨机控制 | `dx` | 刘成宇 |
| 10 | 风管机控制 | `fan-coil` | 刘成宇 |
| 11 | 多联机控制 | `vrf` | 王海洋 |
| 12 | 分体机控制 | `split-ac` | 王海洋 |
| 13 | 风机控制 | `fans` | 王海洋 |
| 14 | 生活热水系统 | `hot-water` | 黄大为 |
| 15 | 板式换热器 | `plate-hx` | 黄大为 |
| 16 | 地暖系统 | `floor-heat` | 黄大为 |
| 17 | 集水坑 | `sump-pit` | 黄大为 |

各人的 GitHub 账号待补；还没加进仓库的，请主理人在 Settings → Collaborators 里邀请。

## 协作流程

1. **从最新 main 开分支**，一件事一个分支：
   ```bash
   git switch main && git pull
   git switch -c scene/efficiency-heat-meter   # 改自己的场景：scene/<目录名>-<内容>
   git switch -c common/legend-colors          # 改公共文件：common/<内容>
   ```
2. **只改自己负责的场景**：`exhibits/<slug>/` 和 `assets/scenes/<slug>.png`。
3. **要动公共文件**（`src/`、`data/`、`products/`、`public/`、生成脚本）：单独开 `common/` 分支、单独提 PR，在 PR 里写清楚会影响哪些场景。不要夹在场景 PR 里。
4. **提交前**：`npm run check` 没有 ❌，`npm run build` 通过，浏览器里把自己场景的每个方案点一遍、控制台没报错。
5. **提交信息**：`场景名: 做了什么`，例如 `能效检测: 热量表改成外夹式并加安装动画`；公共改动写 `公共: ……`。
6. **推分支、开 PR 到 main**，附一张截图，主理人看过再合并。不要直接推 main，不要 force push 别人的分支。
7. 合并前如果 main 有更新：`git pull --rebase origin main`，冲突在生成的 html 上时别手改，直接 `npm run gen`。

谁来部署线上（`dist/` 上传到 3d.feiyikj.cn）：待定。

## 改矩阵数据

`data/scenarios.json` 和矩阵表一一对应。矩阵表改了，由一个人在 `common/` 分支里同步改 JSON，跑 `npm run check` 看哪些场景受影响，在 PR 里通知负责人。

- 场景页的方案清单用 `modesOf("场景名")` 从这里读，场景里不再手写。
- 矩阵里没勾产品的 8 条方案（高效机房、风管机 × 2、多联机 × 3、分体机 × 2），JSON 里的产品是 Javen 先填的，等矩阵负责人确认。
- 新型号先在 `data/products.json` 加资料，再在 `src/product-models.js` 的 `BUILDERS` 里加造型；没有造型时显示灰色占位块。

## 已知问题（2026-11-02）

| 问题 | 影响 | 谁处理 |
| --- | --- | --- |
| `fans/main.js` 第 53–54 行把 `fanStack`（冷却塔风扇叶轮，只返回转子）当整台风机用，取 `.g` 报错 | 风机控制场景三维画面空白 | 王海洋 |
| 产品 3D 造型都是草图：9 款按渲染图自动重建（`tools/recon.py`，含 W01G）、6 款借用外部模型、14 款代码示意，格式和单位不统一 | 外形不准；自动重建的每个约 4.8 MB，场景页加载慢 | 模型师统一提供，交付规范待定 |
| W03G、FQ51、FQ23S 没有产品资料和造型 | 热水、板换、地暖的方案面板有裂图 | 需要产品资料（照片、尺寸、说明） |
| 15 个场景还在手写方案清单，大多和矩阵的方案名 / 产品不一致 | 首页和场景页说法不同 | 各负责人重做场景时改用 `modesOf()` |
| 9 个场景缺首页缩略图 | 首页显示「预览 →」 | 各负责人 |
| 线上版本落后 main | 线上只有 8 个场景 | 部署负责人 |
| `public/models/` 有 6 个没被引用的模型（`cabinet`、`FQ2301`、`pressure`、`tower`、`W01P`、`W01p01`）和 `feiyi-logo.svg`，`SOURCES.txt` 是外滩源项目留下的说明 | 仓库多约 3.6 MB | Javen 确认后清理 |

`npm run check` 会按负责人列出各自的提醒，以它的输出为准。

## 用 Claude 开发

仓库根目录的 [CLAUDE.md](CLAUDE.md) 是大家共用的规则，Claude 打开这个仓库会自动读取。个人习惯放 `~/.claude/CLAUDE.md` 或 `.claude/settings.local.json`（已忽略，不进仓库），不要改共用的 `CLAUDE.md`；要改就提 `common/` PR。
