import { Link } from "react-router";
import { productThumb, sceneLink, type SceneEntry } from "../data/catalog";
import Card from "./Card";
import s from "./ui.module.css";

export default function SceneCard({ scene, buyer }: { scene: SceneEntry; buyer: string }) {
  const shown = scene.solutions.filter((sol) => !buyer || sol.targets.includes(buyer)).length;
  return (
    <Card className={s.sceneCard} data-dim={buyer && !shown ? "" : undefined}>
      <Link to={sceneLink(scene.slug)} className={s.sceneMedia}>
        {scene.thumb ? <img src={scene.thumb} alt={`${scene.name}缩略图`} loading="lazy" /> : <span>预览 →</span>}
      </Link>
      <div className={s.sceneHead}>
        <span className={s.sceneNo}>{scene.no}</span>
        <Link to={sceneLink(scene.slug)}>
          <h2>{scene.name}</h2>
        </Link>
        <span className={s.count}>{buyer ? `${shown} / ${scene.solutions.length}` : scene.solutions.length} 种方案</span>
      </div>
      <ul className={s.solutions}>
        {scene.solutions.map((sol, i) => (
          <li key={sol.name} data-off={buyer && !sol.targets.includes(buyer) ? "" : undefined}>
            <Link to={sceneLink(scene.slug, i + 1)}>
              <span className={s.solName}>{sol.name}</span>
              <span className={s.chips}>
                {sol.products.map((id) => (
                  <span key={id} className={s.chip}>
                    {productThumb(id) && <img src={productThumb(id)} alt="" loading="lazy" />}
                    {id}
                  </span>
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
