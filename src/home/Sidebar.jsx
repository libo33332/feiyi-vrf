// 左侧方案库索引：标题栏（产品库入口、收起）、系统 / 投资两排筛选、目录树（方案后面跟节能率）
import { useMemo } from "react";
import { MAJORS, INVESTS, majorHas, investHas, visibleTree, rateOf } from "./model.js";
import { Btn } from "./ui.jsx";

function Chips({ items, value, onPick, has }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={v === value}
          disabled={v !== value && !has(v)}
          onClick={() => onPick(v)}
          className="cursor-pointer rounded-full border border-slate-200 bg-white px-3.5 py-1 text-sm text-slate-700 hover:bg-slate-100 disabled:cursor-default disabled:opacity-35 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white"
        >
          {v}
        </button>
      ))}
    </div>
  );
}

// 层级区分：顶层条目（水系统、锅炉……）最粗最大；中间条目半粗；方案常规、稍小、颜色浅一点
const TEXT = { top: "text-base font-bold text-zinc-900", group: "text-[15px] font-semibold text-zinc-900", leaf: "text-sm text-zinc-700" };

function Row({ n, depth, open, toggle, sel, onSelect, head }) {
  const kids = n.c || [];
  const isOpen = kids.length > 0 && open(n.l, depth);
  const rate = n.k === "scheme" && rateOf(n.l);
  const kind = n.k === "scheme" || !kids.length ? "leaf" : depth === 0 ? "top" : "group";
  const on = sel === n.l;
  return (
    <li>
      <div
        data-ui="row"
        data-on={on || undefined}
        className={"flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 leading-relaxed hover:bg-slate-100 " + (on ? "bg-blue-50 ring-1 ring-inset ring-blue-200" : "")}
        onClick={() => (kids.length ? toggle(n.l, !isOpen) : onSelect(n.l))} // 条目只展开 / 收起；方案（和「同冷」这类引用）右边打开它
      >
        <span className="w-4 shrink-0 text-center text-xs text-slate-500">{kids.length ? (isOpen ? "▾" : "▸") : ""}</span>
        <span className={TEXT[kind] + (on && kind === "leaf" ? " font-semibold text-zinc-900" : "")}>{n.t}</span>
        {rate && (
          <span className="ml-auto shrink-0 rounded bg-brand-soft px-1.5 text-[13px] font-semibold leading-relaxed text-brand" title="系统整体节能率（换算值）">
            -{rate}
          </span>
        )}
        {head === n.l && <span className="ml-auto shrink-0 pr-1.5 text-xs text-brand">节能率</span>}
      </div>
      {isOpen && (
        <ul className="ml-[7px] border-l border-dashed border-slate-200 pl-3.5">
          {kids.map((c) => (
            <Row key={c.l} n={c} depth={depth + 1} {...{ open, toggle, sel, onSelect }} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function Sidebar({ filter, setFilter, sel, onSelect, openMap, setOpen, onFold, onProducts, logo, onFind, finding, onHome }) {
  const list = useMemo(() => visibleTree(filter), [filter]);
  // 筛选后结果不多，默认全部展开；点过的项按点的为准
  const open = (l) => openMap[l] ?? true;
  // 「节能率」列名只标在第一个展开着的顶层条目后面，说明右边那一列数字是什么；全部收起时不显示
  const head = list.find((n) => n.c?.length && open(n.l))?.l;
  const filterRow = "mt-2 grid grid-cols-[38px_1fr] items-start gap-2";
  return (
    <aside className="relative z-10 my-4 ml-4 mr-2 flex min-h-0 flex-col overflow-hidden rounded-2xl border border-zinc-200/70 bg-white/70 shadow-lg backdrop-blur-xl max-[900px]:m-2 max-[900px]:max-h-[60vh]">
      <div className="grid gap-1 border-b border-zinc-200 px-4 pb-3 pt-3.5">
        {/* 顶部：logo + 产品库、收起（和中间 3D 上的方案名同一行） */}
        <div className="flex h-12 items-center justify-between">
          <button type="button" title="回首页" onClick={onHome} className="cursor-pointer">
            <img src={logo} alt="飞奕方案库" className="block h-7 w-auto dark:invert" /* 深色模式下 logo 反白 */ />
          </button>
          <span className="flex gap-1">
            <Btn onClick={onProducts}>产品库</Btn>
            <Btn title="收起目录" onClick={onFold}>‹</Btn>
          </span>
        </div>
        {/* 回到「AI 找方案」对话页：做成实心按钮，不像输入框 */}
        <button
          type="button"
          onClick={onFind}
          className={"mb-1 flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold text-white shadow-sm " + (finding ? "bg-brand" : "bg-zinc-900 hover:bg-brand")}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8zM19 14l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9z" /></svg>
          AI 帮我找方案
        </button>
        <div className={filterRow}>
          <span className="pt-1.5 text-sm text-zinc-500">系统</span>
          <Chips items={MAJORS} value={filter.major} has={majorHas} onPick={(major) => setFilter({ ...filter, major })} />
        </div>
        <div className={filterRow}>
          <span className="pt-1.5 text-sm text-zinc-500">投资</span>
          <Chips items={INVESTS} value={filter.invest} has={(v) => investHas(filter.major, v)} onPick={(invest) => setFilter({ ...filter, invest })} />
        </div>
      </div>
      <div className="overflow-auto px-2 pb-4.5 pt-2.5 text-[15px]">
        {list.length ? (
          <ul>
            {list.map((n) => (
              <Row key={n.l} n={n} depth={0} open={open} toggle={setOpen} sel={sel} onSelect={onSelect} head={head} />
            ))}
          </ul>
        ) : (
          <div className="px-2 py-3.5 text-xs text-zinc-500">这个系统下没有该投资档的方案</div>
        )}
      </div>
    </aside>
  );
}
