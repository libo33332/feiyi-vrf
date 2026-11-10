// 每个方案的配置计算器（像购物车），页面右栏：上面填项目规模（主机几台、水泵几台……），中间是配套清单（图、名称、配套规则、数量），下面是合计。
// 计算（配套规则、数量、单价、合计）在 cart.js，从方案库跳进场景后场景页右边的配置清单（app/ui/PlanCart.tsx）也用它。
import { useEffect, useMemo, useState } from "react";
import { cartOf, rateOf, UNIT, yuan, scaleOf, autoQty, priceOf, totalOf, loadCart, saveCart } from "./cart.js";
import { Btn, Counter, RateTag } from "./ui.jsx";

export default function Cart({ l, onFold }) {
  const { scheme: s, items, bases } = useMemo(() => cartOf(l), [l]);
  // 换方案时 App 按方案重建这个组件（key），规模和手动数量从本次浏览记下的接着用（没有就是默认值）；改了就记下，跳进场景后场景页的配置清单接着用
  const [scale, setScale] = useState(() => loadCart(l).scale);
  const [manual, setManual] = useState(() => loadCart(l).manual);
  useEffect(() => saveCart(l, { scale, manual }), [l, scale, manual]);
  const card = "flex min-h-0 flex-1 flex-col overflow-hidden rounded-[10px] bg-white shadow-sm max-[900px]:max-h-[60vh]";
  const head = (
    <div className="flex items-center justify-between px-3.5 pb-2.5 pt-3.5">{/* 深浅色按钮已经在顶栏那一行，不用再给它留位置，收起按钮贴右边 */}
      <b className="text-[15px] text-zinc-900">配置清单</b>
      <Btn onClick={onFold}>收起 ›</Btn>
    </div>
  );
  if (!items.length && !s?.notes.length)
    return (
      <div className={card}>
        {head}
        <p className="m-0 p-3.5 text-[13px] text-zinc-500">原文未列配套设备</p>
      </div>
    );

  const valOf = (b) => scaleOf(scale, b);
  const qty = (x) => manual[x.key] ?? autoQty(x, scale);
  const unit = priceOf;
  const total = totalOf(items, qty);

  return (
    <div className={card}>
      {head}
      {/* 项目规模速算：清单卡片里再套一张浅底卡片（无描边），一行一项，左边名称（单位）、右边计数器 */}
      {bases.length > 0 && (
        <div className="mx-3.5 mb-1.5 grid gap-1 rounded-[10px] bg-zinc-100 px-3 py-2.5">
          <b className="text-[13px] font-medium text-zinc-500">项目规模</b>
          {bases.map((b) => (
            <div key={b} data-ui="scale" className="flex items-center gap-1.5 text-sm text-zinc-700">
              <span className="flex-1">
                {b}（{UNIT(b)}）
              </span>
              <Counter value={valOf(b)} min={1} inputClass="bg-white" onChange={(v) => setScale({ ...scale, [b]: v })} />
            </div>
          ))}
        </div>
      )}
      {/* 清单一行照购物车：大图 | 名称、配套规则标签、价格 + 数量 */}
      <ul className="m-0 flex-1 list-none overflow-auto px-3.5 py-1">
        {items.map((x) => {
          const Img = x.id ? "a" : "span";
          return (
            <li key={x.key} data-ui="item" className="grid grid-cols-[96px_1fr] gap-3 py-3">
              <Img className="block size-24 overflow-hidden rounded-[10px] bg-zinc-100 [a&]:hover:ring-2 [a&]:hover:ring-zinc-400" {...(x.id && { href: `products/?id=${encodeURIComponent(x.id)}`, title: `查看 ${x.id} 详情` })}>
                {x.img && <img src={x.img} alt="" className="block size-full object-cover" />}
              </Img>
              <div className="flex min-w-0 flex-col gap-0.5">
                <b className="text-base leading-snug text-zinc-900">{x.name}</b>
                <span className="self-start rounded-[5px] bg-zinc-100 px-2 text-xs leading-relaxed text-zinc-600">{x.rule || "按项目配置"}</span>
                <div className="mt-auto flex items-center justify-between pt-1.5">
                  <span className="text-lg font-bold leading-none text-brand">
                    {unit(x) ? (
                      <>
                        <i className="mr-px text-xs not-italic">¥</i>
                        {unit(x)}
                      </>
                    ) : (
                      <em className="text-[13px] font-normal not-italic text-zinc-500">暂无报价</em>
                    )}
                  </span>
                  <Counter value={qty(x)} onChange={(v) => setManual({ ...manual, [x.key]: v })} />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {s.notes.map((t, i) => (
        <p key={i} className="mx-3.5 mt-1.5 rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">{t}</p>
      ))}
      <div data-ui="total" className="flex flex-col items-end gap-1.5 border-t border-zinc-100 px-3.5 pb-3.5 pt-3 text-[13px] text-zinc-500">
        <span>
          合计 <b className="text-2xl text-brand">{yuan(total)}</b>
        </span>
        {rateOf(l) && <RateTag rate={rateOf(l)} />}
      </div>
    </div>
  );
}
