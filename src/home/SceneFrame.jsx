// 右边的 3D 场景：iframe 嵌 exhibits/<场景>/，场景页认出自己在 iframe 里会藏掉顶栏、箭头和底部面板（见 build-scenes.mjs）。
// 同一个场景只切方案、不重新加载。切方案：标准框架用 window.__scene.setMode；自己写框架的场景（多联机、分体机……）不认 ?mode，
// 就点它底部方案栏（藏着的）第 N 个按钮。
// 换场景用 location.replace 而不是改 src：改 src 会给浏览器多记一条历史，按「后退」时退的是 iframe 里的场景，页面看起来乱跳。
import { useEffect, useRef } from "react";

function applyMode(frame, mode, tries = 0) {
  let w;
  try {
    w = frame.contentWindow;
    w.document;
  } catch {
    return;
  }
  const sc = w.__scene;
  if (sc?.setMode) return void (sc.state?.mode !== mode && sc.setMode(mode));
  const b = w.document.querySelectorAll("[data-modes] .mode, [data-modes] button")[mode - 1];
  if (!b) return void (tries < 20 && setTimeout(() => applyMode(frame, mode, tries + 1), 250));
  if (b.getAttribute("aria-selected") !== "true" && b.getAttribute("aria-pressed") !== "true") b.click();
}

export default function SceneFrame({ slug, mode }) {
  const ref = useRef(null);
  const at = useRef({ slug: null, mode });
  at.current.mode = mode;
  useEffect(() => {
    const f = ref.current;
    if (at.current.slug !== slug) (at.current.slug = slug), f.contentWindow.location.replace(new URL(`exhibits/${slug}/?mode=${mode}`, location.href).href);
    else applyMode(f, mode);
  }, [slug, mode]);
  return <iframe ref={ref} className="block w-full flex-1 border-0" title="3D 场景" allow="fullscreen" onLoad={() => setTimeout(() => applyMode(ref.current, at.current.mode), 400)} />;
}
