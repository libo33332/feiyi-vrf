// 场景卡片：缩略图用 React Bits 的 TiltedCard（鼠标跟随倾斜 + 高光 + 编号浮起），下面是名称和方案。
// 为了一排卡片对齐：每行方案固定一行高（产品最多显示 4 个，多的显示 +n），方案最多显示 4 条，多的进场景看。
import { Link, useNavigate } from "react-router";
import { productById, productThumb, sceneLink, type SceneEntry } from "../data/catalog";
import TiltedCard from "./reactbits/TiltedCard/TiltedCard";
import s from "./ui.module.css";

const MAX_SOLUTIONS = 4;
const MAX_CHIPS = 4;

export default function SceneCard({ scene, buyer }: { scene: SceneEntry; buyer: string }) {
  const navigate = useNavigate();
  const list = scene.solutions.map((sol, i) => ({ sol, mode: i + 1 })).filter(({ sol }) => !buyer || sol.targets.includes(buyer));
  const shown = list.slice(0, MAX_SOLUTIONS);
  const more = list.length - shown.length;

  return (
    <article className={s.sceneCard} data-dim={buyer && !list.length ? "" : undefined}>
      <TiltedCard
        className={s.sceneTilt}
        imageSrc={scene.thumb}
        altText={`${scene.name}缩略图`}
        captionText="进入场景 →"
        containerHeight="auto"
        imageWidth="100%"
        imageHeight="100%"
        radius={12}
        perspective={900}
        rotateAmplitude={9}
        scaleOnHover={1.035}
        smoothness={0.55}
        glare={0.35}
        shadow={0.3}
        parallax={0.6}
        overlayDepth={36}
        intro={false}
        gyroscope={false}
        flipOnClick={false}
        displayOverlayContent
        overlayContent={
          <>
            <span className={s.tiltNo}>{scene.seq}</span>
            <span className={s.tiltCount}>{scene.solutions.length} 种方案</span>
          </>
        }
        onClick={() => navigate(sceneLink(scene.slug))}
      >
        {!scene.thumb && <span className={s.tiltEmpty}>缩略图待补</span>}
      </TiltedCard>

      <Link to={sceneLink(scene.slug)} className={s.sceneTitle}>
        <h2>{scene.name}</h2>
        {buyer && <span>{list.length} / {scene.solutions.length}</span>}
      </Link>

      <ul className={s.solutions}>
        {shown.map(({ sol, mode }) => (
          <li key={sol.name}>
            <Link to={sceneLink(scene.slug, mode)} title={sol.name}>
              <span className={s.solName}>{sol.name}</span>
              <span className={s.chips}>
                {sol.products.slice(0, MAX_CHIPS).map((id) => (
                  <span key={id} className={s.chip} title={productById(id)?.name ?? id}>
                    {productThumb(id) && <img src={productThumb(id)} alt="" loading="lazy" />}
                    {id}
                  </span>
                ))}
                {sol.products.length > MAX_CHIPS && (
                  <span className={s.chipMore} title={sol.products.slice(MAX_CHIPS).join("、")}>
                    +{sol.products.length - MAX_CHIPS}
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
        {!shown.length && <li className={s.solNone}>没有适合这类客户的方案</li>}
      </ul>
      {/* 没有更多时也占住这一行，卡片底边对齐 */}
      <Link to={sceneLink(scene.slug)} className={s.moreLink} data-empty={more > 0 ? undefined : ""} tabIndex={more > 0 ? undefined : -1} aria-hidden={more > 0 ? undefined : true}>
        还有 {more} 种方案，进场景看 →
      </Link>
    </article>
  );
}
