import { products } from "../data/catalog";
import PageTitle from "../ui/PageTitle";
import ProductCard from "../ui/ProductCard";
import Reveal from "../ui/Reveal";
import s from "./pages.module.css";

export default function ProductsPage() {
  const own = products.filter((p) => !p.third);
  const third = products.filter((p) => p.third);
  return (
    <div className={s.page}>
      <PageTitle title="产品" sub="飞奕自研控制器和第三方配套，点进去可以转动看三维模型" />
      <h2 className={s.section}>
        自研控制器<span>{own.length} 款 · 产品自带云端平台</span>
      </h2>
      <Reveal className={s.grid}>
        {own.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </Reveal>
      <h2 className={s.section}>
        第三方配套<span>{third.length} 类</span>
      </h2>
      <Reveal className={s.grid}>
        {third.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </Reveal>
    </div>
  );
}
