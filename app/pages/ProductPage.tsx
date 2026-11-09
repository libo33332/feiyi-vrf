// 产品详情：左边产品列表，中间三维，右边资料和用到它的方案。
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { productById, productLink, products, productThumb, publicUrl, sceneLink, usesOf, BUYER_SHORT } from "../data/catalog";
import ProductViewer, { type ViewName } from "../three/ProductViewer";
import Card from "../ui/Card";
import s from "./pages.module.css";

const SOURCE: Record<string, string> = { model: "产品 3D 模型", render: "按产品渲染图重建", photo: "按产品照片重建", "model-related": "相近产品的模型", sketch: "示意造型" };
const VIEWS: [ViewName, string][] = [["three", "三维"], ["front", "正面"], ["side", "侧面"], ["top", "顶部"]];

export default function ProductPage() {
  const [params] = useSearchParams();
  const id = params.get("id") ?? "";
  const p = productById(id) ?? products[0];
  const [view, setView] = useState<ViewName>("three");
  const [spin, setSpin] = useState(true);
  const [loading, setLoading] = useState(false);
  const uses = usesOf(p.id);
  const groups = [...new Set(products.map((x) => (x.third ? "第三方配套" : x.cat)))];

  return (
    <div className={s.productLayout}>
      <nav className={s.productList} aria-label="产品列表">
        {groups.map((g) => (
          <div key={g}>
            <div className={s.listGroup}>{g}</div>
            {products
              .filter((x) => (x.third ? "第三方配套" : x.cat) === g)
              .map((x) => (
                <Link key={x.id} to={productLink(x.id)} className={s.listItem} aria-current={x.id === p.id ? "page" : undefined}>
                  {productThumb(x.id) && <img src={productThumb(x.id)} alt="" loading="lazy" />}
                  <span>
                    <b>{x.third ? x.name : x.id}</b>
                    <small>{x.third ? x.iface : x.name}</small>
                  </span>
                </Link>
              ))}
          </div>
        ))}
      </nav>

      <section className={s.viewer}>
        <ProductViewer id={p.id} view={view} spin={spin} onLoading={setLoading} />
        {loading && <div className={s.loading}>加载模型…</div>}
        <div className={s.viewerTools}>
          {VIEWS.map(([v, label]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => (setView(v), setSpin(false))}>
              {label}
            </button>
          ))}
          <button type="button" aria-pressed={spin} onClick={() => setSpin(!spin)}>
            自动旋转
          </button>
        </div>
      </section>

      <aside className={s.info}>
        <p className={s.cat}>{p.third ? `第三方配套 · ${p.iface}` : `自研控制器 · ${p.cat}`}</p>
        <h1 className={s.pTitle}>{p.third ? p.name : p.id}</h1>
        {!p.third && <p className={s.pSub}>{p.name}</p>}
        <span className={s.badge}>{SOURCE[p.source ?? ""] ?? "造型待做"}</span>
        {p.note && <p className={s.note}>{p.note}</p>}
        {p.role && <p>{p.role}</p>}
        {p.desc && (
          <Card flat className={s.block}>
            <h3>产品特点</h3>
            <ul>
              {p.desc
                .split("\n")
                .filter((l) => l.trim())
                .map((l) => (
                  <li key={l}>{l.replace(/^[1-9]、/, "")}</li>
                ))}
            </ul>
          </Card>
        )}
        {p.ports?.length ? (
          <Card flat className={s.block}>
            <h3>接口</h3>
            <ul>
              {p.ports.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </Card>
        ) : null}
        {p.photo && (
          <Card flat className={s.block}>
            <h3>参考照片</h3>
            <img className={s.photo} src={publicUrl(`photos/${p.photo}.png`)} alt={`${p.id} 产品照片`} />
          </Card>
        )}
        <Card flat className={s.block}>
          <h3>用在 {uses.length} 个方案里</h3>
          {uses.length ? (
            <ul className={s.uses}>
              {uses.map((u) => (
                <li key={`${u.scene.slug}-${u.mode}`}>
                  <Link to={sceneLink(u.scene.slug, u.mode)}>
                    <b>
                      {u.scene.no} {u.scene.name}
                    </b>
                    <span>{u.solution.name}</span>
                    <small>{u.solution.targets.map((t) => BUYER_SHORT[t]).join(" · ")}</small>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={s.muted}>矩阵里暂未勾选</p>
          )}
        </Card>
      </aside>
    </div>
  );
}
