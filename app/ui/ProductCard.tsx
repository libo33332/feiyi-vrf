import { Link } from "react-router";
import { productLink, productThumb, usesOf, type Product } from "../data/catalog";
import Card from "./Card";
import s from "./ui.module.css";

export default function ProductCard({ product: p }: { product: Product }) {
  const n = usesOf(p.id).length;
  return (
    <Link to={productLink(p.id)} className={s.cardLink}>
      <Card className={s.productCard}>
        <span className={s.media}>{productThumb(p.id) ? <img src={productThumb(p.id)} alt={`${p.id} 3D 模型`} loading="lazy" /> : null}</span>
        <b className={s.pid}>{p.third ? p.name : p.id}</b>
        <span className={s.pname}>{p.third ? p.iface : p.cat === p.name ? p.cat : `${p.cat} · ${p.name}`}</span>
        <span className={s.puses}>{n ? `用在 ${n} 个方案` : "矩阵暂未勾选"}</span>
      </Card>
    </Link>
  );
}
