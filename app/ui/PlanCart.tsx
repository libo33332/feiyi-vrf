// 场景页右边的配置清单：从首页方案库点「进入 3D 场景」跳过来时（网址带 plan=<方案的原文行号>）才有。
// 和首页方案库右栏是同一份清单（计算在 src/home/cart.js），首页填过的项目规模、改过的数量带过来接着用（本次浏览里记着）。
// 默认收起成贴在右边缘的小把手（不挡场景自己的面板），点开再看；开 / 收记在本次浏览里。
import { useEffect, useMemo, useState } from "react";
import { cartOf, UNIT, yuan, scaleOf, autoQty, priceOf, totalOf, loadCart, saveCart, rateOf } from "../../src/home/cart.js";
import { NODE } from "../../src/home/model.js";
import { publicUrl } from "../base";
import s from "./PlanCart.module.css";

type Item = ReturnType<typeof cartOf>["items"][number];
const OPEN_KEY = "bbx-cart-open";

function Counter({ value, min = 0, onChange }: { value: number; min?: number; onChange: (v: number) => void }) {
  const set = (v: number | string) => onChange(Math.max(min, Math.round(Number(v)) || 0));
  return (
    <span className={s.counter}>
      <button type="button" onClick={() => set(value - 1)} aria-label="减一">−</button>
      <input type="number" min={min} value={value} onChange={(e) => set(e.target.value)} />
      <button type="button" onClick={() => set(value + 1)} aria-label="加一">+</button>
    </span>
  );
}

export default function PlanCart({ plan }: { plan: number }) {
  const { items, notes, bases } = useMemo(() => cartOf(plan), [plan]);
  const name: string = (NODE as Record<number, { t: string } | undefined>)[plan]?.t ?? "";
  const rate: string = rateOf(plan);
  const [scale, setScale] = useState<Record<string, number>>(() => loadCart(plan).scale);
  const [manual, setManual] = useState<Record<string, number>>(() => loadCart(plan).manual);
  const [open, setOpen] = useState(() => {
    try {
      return sessionStorage.getItem(OPEN_KEY) === "1";
    } catch {
      return false;
    }
  });
  useEffect(() => saveCart(plan, { scale, manual }), [plan, scale, manual]);
  useEffect(() => {
    try {
      sessionStorage.setItem(OPEN_KEY, open ? "1" : "");
    } catch {
      /* 存不了只是下次不记得开没开 */
    }
  }, [open]);

  const qty = (x: Item): number => manual[x.key] ?? autoQty(x, scale);
  const total: number = totalOf(items, qty);

  if (!open)
    return (
      <button type="button" className={s.handle} onClick={() => setOpen(true)} title={`展开「${name}」的配置清单`}>
        <b>配置清单</b>
        {total > 0 && <small>{yuan(total)}</small>}
      </button>
    );

  return (
    <aside className={s.cart} aria-label="配置清单">
      <header className={s.head}>
        <div>
          <b>配置清单</b>
          <small title={name}>{name}</small>
        </div>
        <button type="button" className={s.fold} onClick={() => setOpen(false)}>
          收起 ›
        </button>
      </header>
      {!items.length && !notes.length ? (
        <p className={s.empty}>原文未列配套设备</p>
      ) : (
        <>
          {bases.length > 0 && (
            <div className={s.scale}>
              <span className={s.scaleTitle}>项目规模</span>
              {bases.map((b: string) => (
                <div key={b} className={s.scaleRow}>
                  <span>
                    {b}（{UNIT(b)}）
                  </span>
                  <Counter value={scaleOf(scale, b)} min={1} onChange={(v) => setScale({ ...scale, [b]: v })} />
                </div>
              ))}
            </div>
          )}
          <ul className={s.list}>
            {items.map((x: Item) => (
              <li key={x.key}>
                {x.id ? (
                  <a className={s.pic} href={publicUrl(`products/?id=${encodeURIComponent(x.id)}`)} title={`查看 ${x.id} 详情`}>
                    {x.img && <img src={String(x.img)} alt="" />}
                  </a>
                ) : (
                  <span className={s.pic}>{x.img && <img src={String(x.img)} alt="" />}</span>
                )}
                <div className={s.info}>
                  <b>{x.name}</b>
                  <span className={s.rule}>{x.rule || "按项目配置"}</span>
                  <div className={s.row}>
                    <span className={s.price}>{priceOf(x) ? yuan(priceOf(x)) : <em>暂无报价</em>}</span>
                    <Counter value={qty(x)} onChange={(v) => setManual({ ...manual, [x.key]: v })} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {notes.map((t: string, i: number) => (
            <p key={i} className={s.note}>
              {t}
            </p>
          ))}
          <footer className={s.total}>
            <span>
              合计 <b>{yuan(total)}</b>
            </span>
            {rate && <span className={s.rate}>节能率 {rate}</span>}
          </footer>
        </>
      )}
    </aside>
  );
}
