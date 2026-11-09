// 产品库：全部飞奕产品和第三方配套，点进产品展厅 products/?id=型号
import { PRODUCT_GROUPS } from "./model.js";
import { Btn } from "./ui.jsx";

export default function ProductLibrary({ onBack }) {
  return (
    <>
      <Btn className="mb-4" onClick={onBack}>← 方案库</Btn>
      {PRODUCT_GROUPS.map((g) => (
        <section key={g.title}>
          <h2 className="mb-3 mt-2 flex items-baseline gap-2.5 text-base font-bold text-zinc-900">
            {g.title}
            <span className="text-xs font-normal text-zinc-500">{g.note(g.list.length)}</span>
          </h2>
          <div className="mb-8 grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3.5">
            {g.list.map((p) => (
              <a key={p.id} className="group grid gap-0.5 bg-zinc-50 p-2.5 text-inherit no-underline shadow-sm transition-shadow hover:shadow-lg" href={`products/?id=${encodeURIComponent(p.id)}`}>
                <span className="mb-1.5 block aspect-[5/4] overflow-hidden bg-[#f3f2ee]">
                  <img src={p.img} alt={`${p.id} 3D 模型`} loading="lazy" className="block size-full object-cover transition-transform duration-400 group-hover:scale-105" />
                </span>
                <span className="font-mono text-sm font-semibold text-zinc-900">{p.third ? p.name : p.id}</span>
                <span className="text-xs text-zinc-600">{p.third ? p.iface : p.cat === p.name ? p.cat : `${p.cat} · ${p.name}`}</span>
                <span className="text-[11px] text-zinc-500">{p.uses ? `用在 ${p.uses} 个方案` : "矩阵暂未勾选"}</span>
              </a>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
