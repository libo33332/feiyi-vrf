// 改动范围把关：npm run guard（本机推送前跑；GitHub 上每个 PR 也会自动跑）。
// 规则：
//   场景分支固定为 scene/<两位编号>（每个编号一个，长期使用）：只能改该编号的文件夹 exhibits/<文件夹>/、
//     该编号的首页缩略图 assets/scenes/<文件夹>.png；PR 标题要以「<编号> 」开头。
//     （根目录 index.html 现在是新框架的入口，换缩略图不用再生成它，场景分支不能改）
//   公共分支 common/<英文简述>：不限文件，由主理人审。
//   其他分支名、在 main 上直接改：不通过。
// 只读，不改任何文件。不通过时退出码 1。
import { execFileSync } from "node:child_process";
import { SCENES, RETIRED } from "../src/scenes.js";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const fail = (lines) => {
  console.log(["❌ 改动范围不符合规定：", ...lines.map((l) => `   ${l}`)].join("\n"));
  process.exit(1);
};

const base = process.env.GUARD_BASE || "origin/main";
const branch = process.env.GITHUB_HEAD_REF || git("rev-parse", "--abbrev-ref", "HEAD");
const title = process.env.PR_TITLE;

let from;
try {
  from = git("merge-base", base, "HEAD");
} catch {
  fail([`找不到 ${base}。先运行 git fetch origin 拉一下最新的 main，再检查。`]);
}
const changed = [
  ...git("diff", "--name-only", from).split("\n"),
  ...git("ls-files", "--others", "--exclude-standard").split("\n"),
].filter(Boolean);
const unique = [...new Set(changed)].sort();

if (branch === "main" || branch === "HEAD") fail([`现在在 ${branch} 上。不要直接在 main 上改，先切到自己编号的分支，例如 scene/08`]);

if (branch.startsWith("common/")) {
  if (!/^common\/[a-z0-9]+(-[a-z0-9]+)*$/.test(branch)) fail([`公共分支名只能用小写英文、数字和 -：${branch}`]);
  console.log(`✅ 公共分支 ${branch}，改了 ${unique.length} 个文件，需主理人审。`);
  process.exit(0);
}

const m = branch.match(/^scene\/(\d{2})$/);
if (!m) fail([`分支名「${branch}」不合规。场景分支要写成 scene/<两位编号>，例如 scene/08`]);

const no = m[1];
const scene = SCENES.find((s) => s.no === Number(no)); // 编号写在 scenes.js 的 no 里（撤掉的编号空着，不按排第几个算）
if (!scene) fail([RETIRED[Number(no)] ? `编号 ${no} 已经撤掉：${RETIRED[Number(no)]}` : `编号 ${no} 不存在，现有编号：${SCENES.map((s) => String(s.no).padStart(2, "0")).join(" ")}`]);

const allowed = (f) => f.startsWith(`exhibits/${scene.slug}/`) || f === `assets/scenes/${scene.slug}.png`;
const outside = unique.filter((f) => !allowed(f));
const problems = [];
if (outside.length) problems.push(`${no} 号（${scene.name}）的分支只能改 exhibits/${scene.slug}/ 和 assets/scenes/${scene.slug}.png，下面这些文件不该改：`, ...outside.map((f) => `  - ${f}`));
if (title !== undefined && !title.startsWith(`${no} `)) problems.push(`PR 标题要以「${no} ${scene.name}」开头，现在是「${title}」`);
if (problems.length) fail(problems);

console.log(`✅ ${no} 号（${scene.name}）分支 ${branch}：改动都在本编号范围内（${unique.length} 个文件）。`);
