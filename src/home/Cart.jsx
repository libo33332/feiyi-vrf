// 每个方案的配置计算器（像购物车），页面右栏：上面填项目规模（主机几台、水泵几台……），中间是配套清单（图、名称、配套规则、数量），下面是合计。
// 数量按原文的配套规则算（「每2台水泵一个」= 水泵台数 ÷ 2 向上取整），也可以手动改；单价只读，来自 data/prices.json（现在是模拟价）。
import { useEffect, useMemo, useState } from "react";
import { SCHEMES, rateOf } from "./model.js";
import PRICES from "../../data/prices.json"; // 模拟单价，见文件里的说明
import { Btn, Counter, RateTag } from "./ui.jsx";

// 配套规则 → { base: 按什么算（"" 表示每个项目固定 1）, per: 每几个配一个 }
export function parseRule(text) {
  const t = (text || "").replace(/^.*[，,]/, "").replace(/（.*?）|\(.*?\)/g, "").trim(); // 「集中摆放使用，每4个外机系统一个」取逗号后面
  if (!t || /^每个项目一套$|计量总电量|单独计费版|项目一个$/.test(t)) return { base: "", per: 1 };
  if (/^每(个|台)一(个|套)$/.test(t)) return { base: "主机", per: 1 }; // 「WTEE（每台一个）」：原文指每台机组
  let m = t.match(/^每个项目每(\d+)个点/);
  if (m) return { base: "点位数", per: +m[1] };
  m = !/^常用/.test(t) && t.match(/^每(\d*)(?:个|台)?(.+?)(?:装)?(?:一个|一套|对应一个)/) || t.match(/^(?:接内机电脑板|内机插头套插|柜机内部)?每(\d*)(?:个|台)?(.+?)一个/);
  if (m) return { base: m[2].replace(/^典型/, "典型").replace(/^(冷机|机组)$/, "主机"), per: +(m[1] || 1) };
  m = t.match(/^(常用.+?)(?:对应)?一个|^(原.+?)对位替换/);
  if (m) return { base: m[1] || m[2], per: 1 };
  return { base: "", per: 1 };
}
const UNIT = (base) => (/点/.test(base) ? "个" : /系统|项目|分区|房间|区域|会议室|支管|组空|BA|温控器/.test(base) ? "个" : "台");
const yuan = (v) => "¥" + v.toLocaleString("zh-CN", { maximumFractionDigits: 2 });

export default function Cart({ l, onFold }) {
  const s = SCHEMES[l];
  // 清单：原文把用量写进设备名括号里的（「电动阀（每台一个）」），用括号里的当规则
  const items = useMemo(
    () => (s?.devices || []).map((d, i) => ({ ...d, key: d.id || d.name, rule: d.use || d.raw?.match(/[（(](.*?)[）)]/)?.[1] || "", ...parseRule(d.use || d.raw?.match(/[（(](.*?)[）)]/)?.[1]) })),
    [l],
  );
  const bases = [...new Set(items.map((x) => x.base).filter(Boolean))];
  const [scale, setScale] = useState({});
  const [manual, setManual] = useState({});
  useEffect(() => {
    setScale({});
    setManual({});
  }, [l]); // 换方案：规模和手动数量重来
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

  const valOf = (b) => scale[b] ?? (/点/.test(b) ? 800 : 1);
  const auto = (x) => (x.base ? Math.ceil(valOf(x.base) / x.per) : 1);
  const qty = (x) => manual[x.key] ?? auto(x);
  const unit = (x) => PRICES[x.key];
  const total = items.reduce((a, x) => a + qty(x) * (unit(x) || 0), 0);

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
