// 还没迁移的场景：把旧页面（exhibits/<文件夹>/）嵌进来。旧页面自带的顶栏标题和左右箭头藏掉，换成外壳的；
// 旧页面里点产品的小箭头，改成在外壳里打开产品页。离开时整个框销毁，三维资源跟着释放。
import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { publicUrl } from "../data/catalog";
import s from "../pages/pages.module.css";

const EMBED_CSS = ".toptabs,.fs-title,.fs-arrow{display:none!important}.fs-top{background:none!important}";

export default function LegacySceneFrame({ slug, mode, title }: { slug: string; mode?: number; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const navigate = useNavigate();
  const src = publicUrl(`exhibits/${slug}/${mode ? `?mode=${mode}` : ""}`);

  const onLoad = () => {
    const doc = frame.current?.contentDocument;
    if (!doc) return setReady(true);
    const style = doc.createElement("style");
    style.textContent = EMBED_CSS;
    doc.head.append(style);
    doc.addEventListener(
      "click",
      (e) => {
        const a = (e.target as Element | null)?.closest?.("a[href]");
        const m = a?.getAttribute("href")?.match(/products\/\?id=([^&#]+)/);
        if (!m) return;
        e.preventDefault();
        navigate(`/products/${m[1]}`);
      },
      true,
    );
    setReady(true);
  };

  return <iframe ref={frame} src={src} title={title} className={s.legacyFrame} data-ready={ready ? "" : undefined} onLoad={onLoad} />;
}
