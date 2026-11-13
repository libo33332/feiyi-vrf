// 产品页 products/?id=型号：左边产品列表，中间三维，右边资料和用到它的方案。功能和原来的产品展厅页一样：
//   上一个 / 下一个、键盘方向键换产品（换产品不新增浏览记录），点三维画面停止自动旋转，?shot=1 打开时不自动旋转（截图用）
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { SOURCE_TEXT } from "../../src/product-models.js";
import { productById, productLink, products, productThumb, publicUrl, sceneLink, usesOf, BUYER_SHORT } from "../data/catalog";
import { usePrices } from "../../src/home/auth.js";
import ProductViewer, { type ViewName } from "../three/ProductViewer";
import Card from "../ui/Card";
import s from "./pages.module.css";

const SOURCE = SOURCE_TEXT as Record<string, string>;
const VIEWS: [ViewName, string][] = [["three", "三维"], ["front", "正面"], ["side", "侧面"], ["top", "俯视"]];

export default function ProductPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const id = params.get("id") ?? "";
  const shot = !!params.get("shot");
  const p = productById(id) ?? products[0];
  const index = products.indexOf(p);
  const hrefOf = (i: number) => productLink(products[(i + products.length) % products.length].id) + (shot ? "&shot=1" : "");
  const [view, setView] = useState<ViewName>("three");
  const [spin, setSpin] = useState(!shot);
  // 键盘：→ / ↓ 下一个，← / ↑ 上一个
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest?.("input, textarea, select")) return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") navigate(hrefOf(index + 1), { replace: true });
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") navigate(hrefOf(index - 1), { replace: true });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  const [loading, setLoading] = useState(false);
  const uses = usesOf(p.id);
  // 单价：和首页产品库卡片、方案库配置清单同一个价（服务器价格表，后台「价格」改的就是它，按账号折扣算好）；看不到价的账号不显示
  const prices = usePrices() as Record<string, number> | null | undefined;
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
                <Link key={x.id} to={productLink(x.id) + (shot ? "&shot=1" : "")} replace className={s.listItem} aria-current={x.id === p.id ? "page" : undefined}>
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
        <ProductViewer id={p.id} view={view} spin={spin} onLoading={setLoading} onGrab={() => setSpin(false)} />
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
        <div className={s.viewerNav}>
          <Link to={hrefOf(index - 1)} replace>
            ← 上一个
          </Link>
          <span>
            {index + 1} / {products.length}
          </span>
          <Link to={hrefOf(index + 1)} replace>
            下一个 →
          </Link>
        </div>
      </section>

      <aside className={s.info}>
        <p className={s.cat}>{p.third ? `第三方配套 · ${p.iface}` : `自研控制器 · ${p.cat}`}</p>
        <h1 className={s.pTitle}>{p.third ? p.name : p.id}</h1>
        {!p.third && <p className={s.pSub}>{p.name}</p>}
        {prices && (
          <p className={s.price} data-ui="product-price">
            {prices[p.id] ? (
              <>
                <i>¥</i>
                {prices[p.id]}
              </>
            ) : (
              <em>暂无报价</em>
            )}
          </p>
        )}
        <span className={s.badge}>{SOURCE[p.source ?? "placeholder"] ?? SOURCE.placeholder}</span>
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
        {p.third && p.iface && (
          <Card flat className={s.block}>
            <h3>对接方式</h3>
            <p>{p.iface}</p>
          </Card>
        )}
        {(
          [
            [p.photo ? "接口（读自产品照片）" : "接口", p.ports],
            ["指示灯 / 按键", p.leds],
          ] as [string, string[] | undefined][]
        ).map(([title, items]) =>
          items?.length ? (
            <Card key={title} flat className={s.block}>
              <h3>{title}</h3>
              <ul>
                {items.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </Card>
          ) : null,
        )}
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
                      {u.scene.seq} {u.scene.name}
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
