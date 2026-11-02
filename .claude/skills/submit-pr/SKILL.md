---
name: submit-pr
description: 飞奕百宝箱提交 PR。用户说「提交PR」「提交」「交给主理人」「上传一下」或输入 /submit-pr 时使用：同步最新 main、检查改动范围、打包、逐个方案自测，然后提交、推送，开或更新本编号的 PR，并等 GitHub 检查出结果。
---

# 提交 PR

用户说「提交PR」时，下面整套一次做完，中途不用再问用户确认。任何一步卡住了修不好，就停下告诉用户卡在哪，别跳过。

## 1. 确认分支

- `git branch --show-current` 必须是 `scene/<两位编号>`。在 `main` 或别的分支上：先按 CLAUDE.md「开工先做」切到正确的分支，再继续。
- `git status --short`：有没有不在本场景文件夹里的改动？有的话，这些文件不提交，告诉用户是哪些。

## 2. 同步最新 main

`git fetch origin && git merge origin/main`。有冲突按 CLAUDE.md「PR 和合并」处理；冲突出在生成的 html 以外的文件上，就 `git merge --abort` 并告诉用户，到此为止。

## 3. 检查

`npm run verify`：依次跑 `guard`（分支名和改动范围）、`check`（有没有 ❌）、`build`（能不能打包），三项都要过。

- `guard` 报了不该改的文件：告诉用户是哪些；经用户同意后用 `git restore --source=$(git merge-base origin/main HEAD) -- <文件>` 还原，再跑一次。
- `check` 有 ❌ 或打包失败：在本场景文件夹里修好再跑。修不好就停下，不提交。
- `check` 的 ⚠️：本编号下能在本场景文件夹里清掉的就清掉，清不掉的记下来，写进第 8 步的汇报。

## 4. 页面自测

打开 `http://127.0.0.1:5188/exhibits/<文件夹>/`（没在跑就先 `npm run dev`），**每个方案切一遍**：该出现的产品出现、不该出现的不出现，控制台没有报错。

能用有界面的浏览器工具就截图给用户看（无头浏览器开不了 WebGL，三维会是空白，要把窗口切到前台）；用不了，就请用户自己打开页面逐个看，确认没问题再继续。

## 5. 提交

- 只加本场景的文件：`git add exhibits/<文件夹>/`；换了缩略图再加 `assets/scenes/<文件夹>.png index.html`。
- `git commit -m "<两位编号> <场景名>: <这次做了什么>"`，例如 `08 能效检测: 热量表改成外夹式，方案 2 才显示`。自上次提交 PR 以来做的事都概括进去。

## 6. 推送、开 PR

- `git push -u origin scene/<编号>`。
- `gh pr list --head scene/<编号> --state open` 是空的，就开一个：

  ```
  gh pr create --base main --head scene/<编号> --title "<编号> <场景名>" --body "<编号> <场景名> 的场景改动。每次做了什么见提交记录。"
  ```

  已经有开着的 PR 就不用再开，推送后它自动更新。

## 7. 等 GitHub 检查

`gh pr checks --watch`，一般一两分钟出结果。

- 绿勾 ✓：完成。
- 红叉 ✗：`gh run list --branch scene/<编号> --limit 1` 查到运行编号，`gh run view <运行编号> --log-failed` 看原因，在本场景文件夹里修好，从第 3 步重来。

## 8. 告诉用户

用几句白话说清楚：

- 已提交，PR 链接，GitHub 检查结果（✓ 或 ✗）。
- 这次改了什么。
- 实际测了什么、没测什么；还剩哪些 ⚠️ 提醒。没跑过的不说「已验证」。
- 合并由主理人来做，用户不用管。
