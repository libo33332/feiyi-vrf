// 「场景库」tab：全部 3D 场景（src/scenes.js，02 首页不显示，所以是 16 个），卡片照原来首页的「场景」tab：缩略图、编号、名称、方案和产品。
// 编号用 seq：按显示顺序 01～16 连着排（scenes.js 里的 no 是分支编号，02 空着，不拿来显示）。
// 按客户类型筛选（网址 ?tab=scenes&buyer=B，和原来的链接一样）：选了以后只留有这类客户方案的场景、方案。点缩略图 / 名称进场景，点某个方案直接开那个方案（?mode=N）。
import { useEffect, useState } from "react";
import { shownScenes, productById, productThumb, buyers, BUYER_SHORT } from "../../app/data/catalog.ts";
import { sceneHref } from "./model.js";
import ScenePic from "./ScenePic.jsx";

const MAX_SOLUTIONS = 4; // 每张卡片最多列 4 个方案、每个方案最多 4 个产品，多的进场景看，一排卡片底边对齐
const MAX_CHIPS = 4;

export default function SceneLibrary() {
  const [buyer, setBuyer] = useState(() => new URLSearchParams(location.search).get("buyer") || "");
  useEffect(() => {
    const p = new URLSearchParams({ tab: "scenes" });
    if (buyer) p.set("buyer", buyer);
    history.replaceState(null, "", "?" + p);
  }, [buyer]);
  const scenes = shownScenes.filter((s) => !buyer || s.solutions.some((x) => x.targets.includes(buyer)));
  return (
    <>
      <div className="mb-5 mt-2 flex flex-wrap items-center gap-3">
        <h2 className="flex items-baseline gap-2.5 text-base font-bold text-zinc-900">
          场景库
          <span className="text-xs font-normal text-zinc-500">{buyer ? `${scenes.length} / ${shownScenes.length}` : shownScenes.length} 个 3D 场景</span>
        </h2>
        <div className="ml-auto flex flex-wrap rounded-lg bg-zinc-200/60 p-1" role="radiogroup" aria-label="按客户类型筛选">
          {[["", "全部"], ...Object.entries(BUYER_SHORT)].map(([k, label]) => (
            <button key={k} type="button" role="radio" aria-checked={buyer === k} title={k ? buyers[k] : "全部客户类型"} onClick={() => setBuyer(k)}
              className={"cursor-pointer rounded-md px-3 py-1 text-[13px] " + (buyer === k ? "bg-white font-semibold text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900")}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-4">
        {scenes.map((scene) => {
          const list = scene.solutions.map((sol, i) => ({ sol, mode: i + 1 })).filter(({ sol }) => !buyer || sol.targets.includes(buyer));
          const shown = list.slice(0, MAX_SOLUTIONS);
          const href = sceneHref({ slug: scene.slug });
          return (
            <article key={scene.slug} className="flex min-w-0 flex-col gap-3 rounded-xl bg-white p-3 shadow-sm transition-shadow hover:shadow-lg dark:bg-[#232328]">
              <ScenePic slug={scene.slug} no={scene.seq} name={scene.name} href={href} note={`${scene.solutions.length} 种方案`} caption="进入场景 →" />
              <a href={href} className="flex items-baseline justify-between gap-2 px-1 text-inherit no-underline">
                <h3 className="text-lg font-semibold leading-snug text-zinc-900 hover:text-brand">{scene.name}</h3>
                {buyer && <span className="shrink-0 text-xs text-zinc-500">{list.length} / {scene.solutions.length}</span>}
              </a>
              <p className="-mt-2 line-clamp-2 min-h-[2lh] px-1 text-[13px] leading-snug text-zinc-500">{scene.hint}</p>
              <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
                {shown.map(({ sol, mode }) => (
                  <li key={sol.name} className="min-w-0">
                    <a href={sceneHref({ slug: scene.slug, mode })} title={sol.name} className="flex h-9 items-center gap-2 rounded-md px-1 text-inherit no-underline hover:bg-zinc-100">
                      <span className="min-w-0 flex-1 truncate text-[13px] text-zinc-700">{sol.name}</span>
                      <span className="flex shrink-0 gap-1">
                        {sol.products.slice(0, MAX_CHIPS).map((id) => (
                          <span key={id} title={productById(id)?.name ?? id} className="block size-7 overflow-hidden rounded bg-zinc-100">
                            {productThumb(id) ? <img src={productThumb(id)} alt={id} loading="lazy" className="block size-full object-cover" /> : <span className="grid size-full place-items-center text-[9px] text-zinc-500">{id}</span>}
                          </span>
                        ))}
                        {sol.products.length > MAX_CHIPS && <span className="grid h-7 place-items-center rounded bg-zinc-100 px-1.5 text-[11px] text-zinc-500" title={sol.products.slice(MAX_CHIPS).join("、")}>+{sol.products.length - MAX_CHIPS}</span>}
                      </span>
                    </a>
                  </li>
                ))}
                {!shown.length && <li className="px-1 text-[13px] text-zinc-500">{scene.solutions.length ? "没有适合这类客户的方案" : "矩阵里还没有方案，进场景看"}</li>}
              </ul>
              {list.length > shown.length && (
                <a href={href} className="mt-auto px-1 text-[13px] text-brand no-underline hover:underline">还有 {list.length - shown.length} 种方案，进场景看 →</a>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
