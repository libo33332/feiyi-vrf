// 每个方案的配置计算器（像购物车），页面右栏：上面填项目规模（主机几台、水泵几台……），中间是配套清单（图、名称、配套规则、数量），下面是合计。
// 计算（配套规则、数量、单价、合计）在 cart.js。
import { useEffect, useMemo, useRef, useState } from "react";
import { cartOf, selfRateOf, UNIT, yuan, scaleOf, autoQty, priceOf, totalOf, loadCart, saveCart } from "./cart.js";
import { Btn, Counter, RateTag } from "./ui.jsx";

// 中间的 3D 跟着这里的「项目规模」加减（2026-11-11 用户：01 第 ⑥ 块的台数、清单和这里重复，合成一张，只留这里）。
// 列在这里的方案（原文行号）才把数字发给中间的 3D（app/pages/ScenePage.tsx 收）；改了数字，3D 翻到第 ⑥ 块，按这里的数画；3D 自己第 ⑥ 块的台数、清单就藏掉。
// 先试第 2 条「主机+室内温度计」（12），同一天用户要求小投资 4 条都这样：8 单控主机+天气预报、12、18 单控水泵已有变频器、24 主机+已有变频器+室内温度计（01 方案库第 1～4 条）
const SYNC_3D = new Set([8, 12, 18, 24]);

export default function Cart({ l, onFold }) {
  const { scheme: s, items, bases } = useMemo(() => cartOf(l), [l]);
  // 换方案时 App 按方案重建这个组件（key），规模和手动数量从本次浏览记下的接着用（没有就是默认值）；改了就记下，看完 3D 回来还在
  const [scale, setScale] = useState(() => loadCart(l).scale);
  const [manual, setManual] = useState(() => loadCart(l).manual);
  useEffect(() => saveCart(l, { scale, manual }), [l, scale, manual]);
  // 发给中间 3D 的数字：刚打开这个方案、3D 搭好来要（want-scale）时只同步数字；之后在这里改了数字才让 3D 翻到第 ⑥ 块
  const sizes = JSON.stringify(SYNC_3D.has(l) ? Object.fromEntries(bases.map((b) => [b, scaleOf(scale, b)])) : null);
  const sent = useRef(sizes);
  useEffect(() => {
    if (sizes === "null") return;
    const frame = () => document.querySelector("main iframe")?.contentWindow;
    const send = (go) => frame()?.postMessage({ bbx: "scale", scale: JSON.parse(sizes), go }, location.origin);
    send(sent.current !== sizes);
    sent.current = sizes;
    const onMsg = (e) => e.origin === location.origin && e.source === frame() && e.data?.bbx === "want-scale" && send(false);
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
  }, [sizes]);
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
  // 改了项目规模的某一项：按这一项算数量的产品，手动改过的数作废、重新按配套规则算（2026-11-11 用户：主机改成 3 台，W01L 还是手动改过的 1，没联动）。
  // 清单里照样能手动改数，下次再改项目规模时又跟着规则走
  const setBase = (b, v) => {
    setScale({ ...scale, [b]: v });
    const drop = items.filter((x) => x.base === b && x.key in manual).map((x) => x.key);
    if (drop.length) setManual(Object.fromEntries(Object.entries(manual).filter(([k]) => !drop.includes(k))));
  };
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
              <Counter value={valOf(b)} min={1} inputClass="bg-white" onChange={(v) => setBase(b, v)} />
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
                {x.id ? (
                  <a href={`products/?id=${encodeURIComponent(x.id)}`} title={`查看 ${x.id} 详情`} className="text-base font-bold leading-snug text-zinc-900 no-underline hover:text-brand">{x.name}</a>
                ) : (
                  <b className="text-base leading-snug text-zinc-900">{x.name}</b>
                )}
                <span className="self-start rounded-[5px] bg-zinc-100 px-2 text-xs leading-relaxed text-zinc-600">{x.rule || "按项目配置"}{x.tip && `（${x.tip}）`}</span>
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
        {/* 节能率报这一项自己省多少（原文「5%*50%」的 5%），不是乘了占比以后的系统省（2026-11-11 用户） */}
        {selfRateOf(l) && <RateTag rate={selfRateOf(l)} />}
      </div>
    </div>
  );
}
