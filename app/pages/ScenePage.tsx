// 场景页（exhibits/<文件夹>/）：先加载场景自己的样式 kit/fullscreen.css，再画外壳（src/scene-shell.js），最后运行场景的 main.js。
// 场景代码不用改：外壳的结构、类名、网址和原来的单独页面一模一样，场景按原来的方式找元素、读 ?mode= / ?thumb、往 body 上加东西。
//
// 每个场景都在一个干净的页面里运行：
//   - 场景会往 body 上加元素、加类名，还有自己的每帧循环、键盘监听，原来是一个场景一张页面，离开页面浏览器全部清掉；
//   - 所以这里一张页面最多运行一个场景：离开场景（点链接、浏览器后退）、或者在已经运行过场景的页面里再进场景，都重新载入页面。
//   - 从产品页点进场景不重新载入（页面里还没运行过场景）；首页是另一个程序，从首页进来本来就是整页打开。
// 场景页不认方案：从首页方案详情点「看 3D 演示」进来和从场景库进来一样。只有「← 返回」：从首页点进来的，直接后退回原来那一页（方案详情、场景库），不另开一页。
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
    // 「← 返回」：从首页点进来的就后退（回到方案详情 / 场景库原来的位置和筛选），否则照链接回场景库
    const back = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.(".fs-back") || !cameFromHome()) return;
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
