// 方案用到的产品：缩略图卡片，点一下让场景镜头飞过去；右上角小箭头进产品详情。
import { Link } from "react-router";
import { productById, productLink, productThumb } from "../data/catalog";
import s from "./ui.module.css";

export default function ProductStrip({ ids, onPick }: { ids: string[]; onPick?: (id: string) => void }) {
  return (
    <div className={s.strip}>
      {ids.map((id) => {
        const p = productById(id);
        return (
          <div key={id} className={s.stripItem}>
            <button type="button" onClick={() => onPick?.(id)} title={p?.role ?? id}>
              {productThumb(id) ? <img src={productThumb(id)} alt="" /> : <i />}
              <span>{p?.third ? p.name : id}</span>
            </button>
            <Link to={productLink(id)} aria-label={`${id} 产品详情`}>
              ↗
            </Link>
          </div>
        );
      })}
    </div>
  );
}
