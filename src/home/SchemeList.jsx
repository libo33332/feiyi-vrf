// 「方案库」tab 没选方案时的中间区域：符合左边筛选（系统、投资档、分类）的方案卡片列表，顶上一个搜索框（按方案名、配套产品、说明搜，也搜左边还没筛到的目录层和投资档；空格分开的几个词都要对上）。
// 点卡片选中方案（中间换成它的 3D 场景）；卡片右上角原来的「3D」角标 2026-11-11 用户说不用显示，去掉了。搜索词由 App 记在网址里（?kw=），从 3D 回来还在
import { useMemo } from "react";
import { ALL, INVESTS, TREE, NODE, PARENT, SCHEMES, schemesUnder, schemesIn, selfRateOf, installationEquipmentOf } from "./model.js";
import { SCHEME_PRODUCT_ADDITIONS } from "../../data/installation-equipment.js";

const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, "");
// 所属目录（去掉「产品方案 › 系统级」两层）
const crumbsOf = (l) => {
  const out = [];
  for (let p = PARENT[l]; p != null; p = PARENT[p]) out.unshift(NODE[p].t);
  return out.slice(2);
};
const ITEM = Object.fromEntries(schemesUnder(TREE[0]).map((n) => {
  const original = SCHEMES[n.l] || { devices: [] };
  const additions = installationEquipmentOf(n.l).filter(equipment => SCHEME_PRODUCT_ADDITIONS[n.l]?.includes(equipment.name));
  const devices = [...original.devices, ...additions].filter((device, index, all) => all.findIndex(other => other.name === device.name) === index);
  const s = { ...original, devices };
  const crumbs = crumbsOf(n.l);
  return [n.l, { l: n.l, t: n.t, crumbs, s, own: norm([n.t, ...s.devices.map((d) => `${d.raw || ""} ${d.name}`), ...(s.notes || [])].join(" ")) }];
}));

// 按投资档分组：小 → 中 → 大 → 非节能需求，没标投资档的放最后「其他」（分组标题就是投资档，卡片上不再单标）
const groups = (list, split) =>
  split
    ? [...INVESTS, "其他"].map((t) => ({ title: t, list: list.filter((it) => (INVESTS.includes(it.s.invest) ? it.s.invest : "其他") === t) })).filter((g) => g.list.length)
    : [{ title: "", list }];

export default function SchemeList({ filter, setFilter, cat, onCat, kw, setKw, onSelect, onAI }) {
  const list = useMemo(() => {
    const base = schemesIn(filter, cat).map((n) => ITEM[n.l]);
    const words = kw.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return base;
    // 左边已经筛掉的那几层（选中的分类和它的上级、系统、投资档）不参与搜索：选了水冷机组再搜「机房」，不能因为都在「在机房」下面就全对上
    const fixed = new Set([...(cat != null ? [...crumbsOf(cat), NODE[cat].t] : []), filter.major, filter.invest].filter((x) => x && x !== ALL));
    const textOf = (it) => it.own + norm([...it.crumbs.filter((c) => !fixed.has(c)), fixed.has(it.s.invest) ? "" : it.s.invest].join(" "));
    return base.filter((it) => words.every((w) => textOf(it).includes(w)));
  }, [kw, filter, cat]);
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto px-6 pb-8 pt-4">
      <div className="mb-4 flex items-center gap-3">
        <input
          type="search"
          value={kw}
          onChange={(e) => setKw(e.target.value)}
          placeholder="搜方案名、系统、产品型号，例如：冷却塔 变频"
          className="h-10 w-full max-w-[420px] rounded-lg border border-zinc-200 bg-white px-3.5 text-sm text-zinc-800 outline-none placeholder:text-zinc-400 focus:border-brand"
        />
        {/* 左边当前的筛选（系统、分类）都标在这里，点 × 取消那一项，左边跟着变 */}
        {[
          filter.major !== ALL && { key: "major", text: filter.major, off: () => setFilter({ ...filter, major: ALL }) },
          cat != null && { key: "cat", text: NODE[cat].t, off: () => onCat(null) },
        ]
          .filter(Boolean)
          .map((f) => (
            <button key={f.key} type="button" onClick={f.off} title={`取消「${f.text}」`} className="flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-[13px] text-brand ring-1 ring-blue-200 hover:bg-blue-100">
              {f.text} <span className="text-base leading-none">×</span>
            </button>
          ))}
        <span className="shrink-0 text-[13px] text-zinc-500">{kw.trim() ? `找到 ${list.length} 个方案` : `共 ${list.length} 个方案`}</span>
        {/* 右上角：投资档筛选；当前系统、分类下没有的档灰掉 */}
        <div className="ml-auto flex shrink-0 rounded-lg bg-zinc-200/60 p-1">
          {[ALL, ...INVESTS].map((v) => {
            const on = filter.invest === v;
            const has = v === ALL || on || schemesIn({ ...filter, invest: v }, cat).length > 0;
            return (
              <button key={v} type="button" disabled={!has} aria-pressed={on} onClick={() => setFilter({ ...filter, invest: v })}
                className={"cursor-pointer rounded-md px-3 py-1 text-[13px] disabled:cursor-default disabled:opacity-35 " + (on ? "bg-white font-semibold text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900")}>
                {v}
              </button>
            );
          })}
        </div>
      </div>
      {list.length ? (
        // 投资档选「全部」时按档分组，每组一个小标题；选了某一档就不分组
        groups(list, filter.invest === ALL).map((g) => (
        <section key={g.title || "all"} className="mb-6 last:mb-0">
        {g.title && (
          <h3 className="mb-2.5 flex items-baseline gap-2 text-[15px] font-semibold text-zinc-900">
            {g.title}
            <span className="text-xs font-normal text-zinc-500">{g.list.length} 个</span>
          </h3>
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
          {g.list.map((it) => {
            const rate = selfRateOf(it.l); // 节能率报自己省（原文「5%*50%」报 5%，2026-11-11 用户：方案库索引页全部这样，和右边配置清单一致）
            // 深色下卡片用 #232328，比页面底色 #0f0f12 亮一档，免得糊在一起；标题用浅灰，不用纯白
            return (
              <button key={it.l} type="button" data-scheme={it.l} onClick={() => onSelect(it.l)} className="flex cursor-pointer flex-col gap-2 rounded-xl bg-white p-4 text-left dark:bg-[#232328]">
                <span className="text-lg font-semibold leading-snug text-zinc-900 dark:text-[#e4e4e7]">{it.t}</span>
                <span className="flex flex-wrap items-center gap-1.5">
                  {rate && <span className="rounded bg-brand-soft px-1.5 text-xs font-semibold leading-relaxed text-brand">节能率 {rate}</span>}
                  {it.l === 155 && <span data-weather-source className="inline-flex items-center gap-1 rounded bg-sky-50 px-1.5 text-xs leading-relaxed text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"><svg viewBox="0 0 24 20" width="14" height="12" fill="none" aria-hidden="true"><path d="M6 16h12a4 4 0 0 0 .1-8 6.1 6.1 0 0 0-11.8-1A4.5 4.5 0 0 0 6 16Z" stroke="currentColor" strokeWidth="1.5"/></svg>天气预报 · 云端</span>}
                </span>
                {it.s.devices.length > 0 && (
                  <span className="mt-auto flex flex-wrap gap-1.5 pt-1">
                    {/* 配套产品：缩略图 + 产品名，最多 4 个，多的显示 +N */}
                    {it.s.devices.slice(0, 4).map((d, i) => (
                      <span key={i} className="flex items-center gap-1.5 rounded-md bg-zinc-100 py-0.5 pe-2 ps-0.5">
                        <span className="block size-8 shrink-0 overflow-hidden rounded bg-zinc-200/60">{d.img && <img src={d.img} alt="" loading="lazy" className="block size-full object-cover" />}</span>
                        <span className="text-xs text-zinc-700">{d.name}</span>
                      </span>
                    ))}
                    {it.s.devices.length > 4 && <span className="grid h-9 place-items-center rounded-md bg-zinc-100 px-2 text-xs text-zinc-500">+{it.s.devices.length - 4}</span>}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        </section>
        ))
      ) : (
        // 缺省：插图 + 说明 + 去 AI 找方案的按钮，在中间区域上下居中
        <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-16 text-center">
          <svg viewBox="0 0 120 96" width="120" height="96" fill="none" aria-hidden="true">
            <rect x="14" y="22" width="72" height="54" rx="8" className="fill-zinc-100 stroke-zinc-300" strokeWidth="2" />
            <path d="M14 36h72" className="stroke-zinc-300" strokeWidth="2" />
            <circle cx="24" cy="29" r="2.2" className="fill-zinc-300" />
            <circle cx="32" cy="29" r="2.2" className="fill-zinc-300" />
            <path d="M26 50h30M26 60h20" className="stroke-zinc-300" strokeWidth="3" strokeLinecap="round" />
            <circle cx="82" cy="62" r="15" className="fill-white stroke-zinc-400" strokeWidth="3" />
            <path d="M93 73l11 11" className="stroke-zinc-400" strokeWidth="4" strokeLinecap="round" />
            <path d="M77 57l10 10M87 57L77 67" className="stroke-zinc-400" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <div>
            <p className="text-[15px] font-semibold text-zinc-800">没有对得上的方案</p>
            <p className="mt-1 text-sm text-zinc-500">换个词试试，或者让 AI 帮你找</p>
          </div>
          <button type="button" onClick={() => onAI(kw.trim())} className="cursor-pointer rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-black">
            AI 找方案
          </button>
        </div>
      )}
    </div>
  );
}
