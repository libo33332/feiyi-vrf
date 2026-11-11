// 场景页（exhibits/<文件夹>/）：先加载场景自己的样式 kit/fullscreen.css，再画外壳（src/scene-shell.js），最后运行场景的 main.js。
// 场景代码不用改：外壳的结构、类名、网址和原来的单独页面一模一样，场景按原来的方式找元素、读 ?mode= / ?thumb、往 body 上加东西。
//
// 每个场景都在一个干净的页面里运行：
//   - 场景会往 body 上加元素、加类名，还有自己的每帧循环、键盘监听，原来是一个场景一张页面，离开页面浏览器全部清掉；
//   - 所以这里一张页面最多运行一个场景：离开场景（点链接、浏览器后退）、或者在已经运行过场景的页面里再进场景，都重新载入页面。
//   - 从产品页点进场景不重新载入（页面里还没运行过场景）；首页是另一个程序，从首页进来本来就是整页打开。
// 场景页不认方案：嵌在首页方案库中间（见下面 EMBED）和从场景库进来，场景本身一样。「← 返回」：从首页场景库点进来的，直接后退回原来那一页，不另开一页；嵌着的回首页的方案列表。
import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router";
import { sceneShell } from "../../src/scene-shell.js";
import SHELL_CSS from "../styles/scene-shell.css?inline";
import { sceneBySlug } from "../data/catalog";
import { ROOT } from "../base";
import NotFound from "./NotFound";

// 上一页是不是首页（同一个网站根目录下的 index.html），是就让「← 返回」直接后退
function cameFromHome() {
  try {
    const r = new URL(document.referrer);
    return r.origin === location.origin && (r.pathname === ROOT.pathname || r.pathname === ROOT.pathname + "index.html") && history.length > 1;
  } catch {
    return false;
  }
}

const CSS = import.meta.glob<string>("../../exhibits/*/kit/fullscreen.css", { query: "?inline", import: "default" });
const MAIN = import.meta.glob("../../exhibits/*/main.js");

// 嵌在首页方案库中间的 iframe 里（src/home/Solution.jsx，2026-11-11 用户：选中方案后中间直接显示模型）：场景照常是一张单独的页面、场景代码不用改，
// 只是外面有首页的顶栏、左边目录、右边配置清单，所以：
//   - html 加 embedded：藏掉顶部 tab 和左右换场景的箭头（scene-shell.css）；
//   - 「返回」交给首页（回方案列表）：外壳的「← 返回」和场景里的 history.back()（01 方案库的「‹」）都改成给首页发消息（src/home/App.jsx 收）；
//   - 场景里的链接（产品详情……）在整页打开，不在这个小框里打开。
const EMBED = window.self !== window.top;
const tellHome = (what: string) => window.parent.postMessage({ bbx: what }, location.origin);
if (EMBED) {
  document.documentElement.classList.add("embedded");
  const base = document.createElement("base");
  base.target = "_top";
  document.head.append(base);
  history.back = () => tellHome("back");
  syncScale();
}

// 首页右边配置清单改「项目规模」，01 方案库第 ⑥ 块跟着加减（2026-11-11 用户：第 ⑥ 块的台数、清单和右边重复，合成一张，只留右边）。
//   01 自己对外留了 window.__lib（exhibits/new-build/plan-library.js 末尾）：S.qty 是第 ⑥ 块的台数，setStage(6) 按新台数重画、重新取景，所以这里不用改 01 的文件。
//   首页 Cart.jsx 的 SYNC_3D 里列了的方案才发数字过来（先试第 2 条）；收到过数字的页面 html 加 lib-sync，第 ⑥ 块自己的台数、清单、产品小卡藏掉（scene-shell.css）。
//   名字对法：01 的台数名以右边的名字开头就算一项（「主机」→「主机台数」、「典型房间」→「典型房间数」）；超出 01 能画的范围按 01 的上下限画。
type LibCalc = { key: string; label: string; min?: number; max?: number };
type Lib = {
  S: { seq: number; stage: number; qty: Record<number, Record<string, number>> };
  LIB: { open?: boolean; plan?: { calc?: LibCalc[] } | null };
  setStage: (n: number) => void;
};
function syncScale() {
  const lib = () => (window as unknown as { __lib?: Lib }).__lib;
  const ready = () => {
    const l = lib();
    return !!(l?.LIB.open && l.S.seq && l.LIB.plan && !document.querySelector(".lib-veil"));
  };
  addEventListener("message", (e: MessageEvent) => {
    if (e.origin !== location.origin || e.source !== window.parent || e.data?.bbx !== "scale" || !ready()) return;
    const { S, LIB, setStage } = lib()!;
    let hit = false;
    for (const [name, v] of Object.entries((e.data.scale ?? {}) as Record<string, number>)) {
      const c = LIB.plan?.calc?.find((x) => x.label.startsWith(name));
      if (!c) continue;
      S.qty[S.seq][c.key] = Math.max(c.min ?? 0, Math.min(c.max ?? 999, Math.round(v)));
      hit = true;
    }
    if (!hit) return;
    document.documentElement.classList.add("lib-sync");
    if (e.data.go || S.stage === 6) setStage(6);
    else if (S.stage !== 4) setStage(S.stage); // 刷新产品小卡角上的数量；④ 正一步步装着就不打断
  });
  // 01 搭好、打开方案库以后，问首页要一次数字（首页换方案会换一个新的 iframe，所以每张页面只问一次；不是 01 的场景一分钟后不再等）
  const t0 = performance.now();
  const ask = () => {
    if (ready()) tellHome("want-scale");
    else if (performance.now() - t0 < 60000) setTimeout(ask, 300);
  };
  ask();
}

// 这张页面里已经运行的场景（只会有一个）
let running: string | null = null;

export default function ScenePage() {
  const { slug = "" } = useParams();
  const entry = sceneBySlug(slug);
  const [css, setCss] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const shell = useMemo(() => (entry ? sceneShell(entry) : ""), [entry]);

  // 1. 加载样式。页面里已经运行过别的场景：重新载入，换一张干净的页面
  useEffect(() => {
    if (!entry) return;
    if (running && running !== slug) return void location.reload();
    const load = CSS[`../../exhibits/${slug}/kit/fullscreen.css`];
    let alive = true;
    (load ? load() : Promise.resolve("")).then((text) => alive && setCss(text), (e) => alive && setError(String(e)));
    return () => {
      alive = false;
    };
  }, [entry, slug]);

  // 2. 样式到了、外壳画好了：挂上样式，运行场景
  useEffect(() => {
    if (!entry || css === null) return;
    const path = location.pathname;
    const style = document.createElement("style");
    style.dataset.scene = slug;
    style.textContent = css + "\n" + SHELL_CSS; // 统一样式放在场景样式后面，优先生效
    document.head.append(style);
    document.title = `${entry.name} · 飞奕百宝箱`;
    if (!running) {
      running = slug;
      // 场景代码自己出错时，和原来的单独页面一样：外壳照常显示，错误写进控制台（不换成报错页面）
      const run = MAIN[`../../exhibits/${slug}/main.js`];
      if (run) run().catch((e) => console.error(e));
      else console.error(new Error(`缺 exhibits/${slug}/main.js`));
    }
    // 离开场景：网址已经变了，重新载入新网址（先藏起页面，免得场景留下的东西闪一下）
    const leave = () => {
      if (location.pathname === path) return;
      document.documentElement.style.visibility = "hidden";
      location.reload();
    };
    window.addEventListener("popstate", leave);
    // 「← 返回」：嵌在首页里的告诉首页回方案列表；从首页场景库点进来的就后退（回到原来的位置和筛选），否则照链接回场景库
    const back = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.(".fs-back")) return;
      if (EMBED) {
        e.preventDefault();
        tellHome("back");
        return;
      }
      if (!cameFromHome()) return;
      e.preventDefault();
      history.back();
    };
    document.addEventListener("click", back);
    return () => {
      window.removeEventListener("popstate", leave);
      document.removeEventListener("click", back);
      // 开发时 React 会故意卸载再挂一次（网址没变）：只撤掉样式，马上会重新挂上；网址变了就是真离开
      if (location.pathname === path) style.remove();
      else leave();
    };
  }, [entry, slug, css]);

  if (!entry) return <NotFound />;
  if (error) return <p style={{ padding: 24, fontFamily: "monospace", whiteSpace: "pre-wrap" }}>场景加载失败：{error}</p>;
  if (css === null) return null;
  return <div className="scene-root" style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: shell }} />;
}
