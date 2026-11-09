// 首页默认的中间区域：用一句话描述需求找方案。先把话转成标准格式（有 AI 接口用 AI，没有用本地规则），显示「理解为」，再本地匹配（见 match.js）
import { useEffect, useMemo, useRef, useState } from "react";
import { match, parseLocal, parseAI, EXAMPLES } from "./match.js";
import { NODE, rateOf } from "./model.js";

export default function Finder({ onSelect, query, setQuery }) {
  const [text, setText] = useState(query);
  const box = useRef(null);
  // 先用本地规则理解，马上出结果；AI 接口回来了再换成 AI 的理解（同一句话只问一次）
  const [ai, setAi] = useState({ q: "", std: null, busy: false });
  useEffect(() => {
    if (!query) return;
    let live = true;
    setAi({ q: query, std: null, busy: true });
    parseAI(query).then((std) => live && setAi({ q: query, std, busy: false }));
    return () => void (live = false);
  }, [query]);
  const std = (ai.q === query && ai.std) || parseLocal(query);
  const byAI = ai.q === query && !!ai.std;
  const res = useMemo(() => match(std, query), [query, byAI]);
  const go = (t = text) => (setText(t), setQuery(t.trim()));
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center overflow-auto bg-gradient-to-b from-blue-50/70 via-page to-page px-6 pb-10">
      <div className={"w-full max-w-[760px] transition-all " + (query ? "pt-10" : "pt-[18vh]")}>
        <h1 className="mb-6 text-center text-[28px] font-semibold text-zinc-900">想解决什么问题？</h1>
        <div className="rounded-[28px] bg-white p-4 shadow-[0_8px_30px_rgba(31,101,255,.10)] ring-1 ring-zinc-200 focus-within:ring-brand/40">
          <textarea
            ref={box}
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && (e.preventDefault(), go())}
            placeholder="用一句话描述项目：例如 机房水冷机组预算少，先做点节能 / 冷却塔按天气启停 / 多联机分户计费"
            className="block w-full resize-none bg-transparent px-2 text-base leading-relaxed text-zinc-800 outline-none placeholder:text-zinc-400"
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="px-2 text-xs text-zinc-400">先理解成标准格式，再在方案库里匹配</span>
            <span className="flex items-center gap-2">
              {text && (
                <button type="button" className="cursor-pointer rounded-full px-3 py-1 text-[13px] text-zinc-500 hover:bg-zinc-100" onClick={() => (go(""), box.current?.focus())}>
                  清空
                </button>
              )}
              <button type="button" aria-label="匹配方案" disabled={!text.trim()} onClick={() => go()} className="grid size-10 cursor-pointer place-items-center rounded-full bg-zinc-900 text-white hover:bg-black disabled:cursor-default disabled:bg-zinc-300">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
              </button>
            </span>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {EXAMPLES.map((t) => (
            <button key={t} type="button" onClick={() => go(t)} className="cursor-pointer rounded-full border border-zinc-200 bg-white px-3 py-1 text-[13px] text-zinc-600 hover:border-brand/40 hover:text-brand">
              {t}
            </button>
          ))}
        </div>

        {query && (
          <div className="mt-8">
            {/* 理解为：标准格式的标签，可以看出这句话被读成了什么 */}
            <div className="mb-3 flex flex-wrap items-center gap-1.5 text-[13px]">
              <span className="text-zinc-500">{byAI ? "AI 理解为" : ai.busy ? "理解中…" : "理解为"}</span>
              {[...std.systems.filter((x) => !std.tags.includes("系统 · " + x)).map((x) => "类型 · " + x), ...std.tags, ...std.models.map((m) => "型号 · " + m.toUpperCase()), ...(std.saving ? ["目标 · 节能"] : [])].map((t) => (
                <span key={t} className="rounded-full bg-white px-2.5 py-0.5 text-zinc-700 ring-1 ring-zinc-200">{t}</span>
              ))}
              {!std.tags.length && !std.systems.length && !std.saving && <span className="text-zinc-400">没认出关键词，只按字面相似度找</span>}
            </div>
            <p className="mb-3 text-[13px] text-zinc-500">
              {res.list.length ? `找到 ${res.list.length} 个方案` : "没有匹配到方案，换个说法试试，或在左边目录里找"}
              {res.systems.length > 0 && <>，按空调类型「{res.systems.join(" / ")}」筛过</>}
            </p>
            <ul className="grid gap-2.5">
              {res.list.map((r, i) => {
                const rate = rateOf(r.l);
                return (
                  <li key={r.l}>
                    <button type="button" data-ui="hit" onClick={() => onSelect(r.l)} className={"block w-full cursor-pointer rounded-2xl bg-white p-4 text-left shadow-sm ring-1 hover:shadow-md " + (i ? "ring-zinc-100" : "ring-brand/40")}>
                      <div className="flex items-center gap-2">
                        {!i && <span className="rounded bg-brand px-1.5 text-xs font-semibold leading-5 text-white">最佳匹配</span>}
                        <span className="text-xs text-zinc-400">{r.crumbs.filter((c) => !/投资|非节能/.test(c)).join(" › ")}</span>
                      </div>
                      <div className="mt-1 flex items-start gap-3">
                        <b className="flex-1 text-[17px] leading-snug text-zinc-900">{NODE[r.l].t}</b>
                        {rate && <span className="shrink-0 rounded bg-brand-soft px-2 text-[13px] font-semibold leading-6 text-brand">节能率 {rate}</span>}
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <span className="h-1.5 w-28 shrink-0 overflow-hidden rounded-full bg-zinc-100">
                          <i className="block h-full rounded-full bg-brand" style={{ width: r.pct + "%" }} />
                        </span>
                        <span className="flex flex-wrap gap-1">
                          {r.why.slice(0, 4).map((w) => (
                            <span key={w} className="rounded bg-zinc-100 px-1.5 text-xs leading-5 text-zinc-500">{w}</span>
                          ))}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
