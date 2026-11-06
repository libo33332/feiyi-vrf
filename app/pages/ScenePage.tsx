// 场景页：上面一条场景栏（编号、名称、前后切换），下面是场景本身 —— 迁好的用新写法，没迁的嵌旧页面。
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { sceneBySlug, sceneLink, scenes } from "../data/catalog";
import type { NativeScene } from "../scenes/contract";
import LegacySceneFrame from "../scenes/LegacySceneFrame";
import NativeSceneView from "../scenes/NativeSceneView";
import { nativeScenes } from "../scenes/registry";
import NotFound from "./NotFound";
import s from "./pages.module.css";

export default function ScenePage() {
  const { slug = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const entry = sceneBySlug(slug);
  const mode = Number(params.get("mode")) || 1;
  const loader = nativeScenes[slug];
  const [native, setNative] = useState<{ slug: string; scene: NativeScene } | null>(null);

  useEffect(() => {
    let alive = true;
    loader?.().then((m) => alive && setNative({ slug, scene: m.default }));
    return () => {
      alive = false;
    };
  }, [loader, slug]);

  if (!entry) return <NotFound />;
  const i = scenes.indexOf(entry);
  const prev = scenes[(i + scenes.length - 1) % scenes.length];
  const next = scenes[(i + 1) % scenes.length];

  return (
    <div className={s.scenePage}>
      <div className={s.sceneBar}>
        <Link to="/scenes" className={s.back}>
          ← 全部场景
        </Link>
        <span className={s.sceneNo}>{entry.no}</span>
        <h1>{entry.name}</h1>
        <span className={s.sceneTag}>{loader ? "新框架" : "旧页面嵌入"}</span>
        <span className={s.spacer} />
        <Link to={sceneLink(prev.slug)} className={s.navBtn} title={prev.name}>
          ‹ {prev.no} {prev.name}
        </Link>
        <Link to={sceneLink(next.slug)} className={s.navBtn} title={next.name}>
          {next.no} {next.name} ›
        </Link>
      </div>
      <div className={s.sceneBody}>
        {loader ? (
          native?.slug === slug && <NativeSceneView entry={entry} scene={native.scene} mode={mode} onMode={(m) => setParams({ mode: String(m) }, { replace: true })} />
        ) : (
          <LegacySceneFrame key={`${slug}-${params.get("mode") ?? ""}`} slug={slug} mode={params.get("mode") ? mode : undefined} title={entry.name} />
        )}
      </div>
    </div>
  );
}
