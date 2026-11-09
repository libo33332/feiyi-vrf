// 产品库：全部飞奕产品和第三方配套，点进产品展厅 products/?id=型号
import { PRODUCT_GROUPS } from "./model.js";

export default function ProductLibrary({ onBack }) {
  return (
    <>
      <button type="button" className="sx-fold p-back" onClick={onBack}>← 方案库索引</button>
      {PRODUCT_GROUPS.map((g) => (
        <section key={g.title}>
          <h2 className="t-h">
            {g.title}
            <span>{g.note(g.list.length)}</span>
          </h2>
          <div className="p-grid">
            {g.list.map((p) => (
              <a key={p.id} className="p-card" href={`products/?id=${encodeURIComponent(p.id)}`}>
                <span className="p-media">
                  <img src={p.img} alt={`${p.id} 3D 模型`} loading="lazy" />
                </span>
                <span className="p-id">{p.third ? p.name : p.id}</span>
                <span className="p-name">{p.third ? p.iface : p.cat === p.name ? p.cat : `${p.cat} · ${p.name}`}</span>
                <span className="p-uses">{p.uses ? `用在 ${p.uses} 个方案` : "矩阵暂未勾选"}</span>
              </a>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
