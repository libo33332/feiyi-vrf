// 左侧方案库筛选：标题栏（收起）、系统筛选（有「全部」）、分类树（只到分类，不列具体方案）。投资档的筛选在中间卡片列表右上角（SchemeList.jsx）。
// 点分类：中间卡片列表只留这个分类下的方案；再点一次取消。点左边小三角只展开 / 收起。
// 最末一级分类下面和原目录一样列出投资档（小投资 / 中投资……），点了等于选中这个分类 + 右上角选这一档；默认收起，选中的分类自动展开
import { useMemo } from "react";
import { ALL, MAJORS, majorHas, categoryTree, investsOf } from "./model.js";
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
          className="cursor-pointer rounded-full border border-slate-200 bg-white px-3.5 py-1 text-sm text-slate-700 hover:bg-slate-100 disabled:cursor-default disabled:opacity-35 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-[#fff]"
        >
          {v}
        </button>
      ))}
    </div>
  );
}

// 层级区分：顶层分类（水系统、锅炉……）最粗最大；下面的分类半粗；最末一级常规
const TEXT = { top: "text-base font-bold text-zinc-900", group: "text-[15px] font-semibold text-zinc-900", leaf: "text-sm text-zinc-700" };

function Row({ n, depth, open, toggle, cat, onCat, invest, onInvest }) {
  const kids = n.c || [];
  const invs = kids.length ? [] : investsOf(n.l); // 最末一级才列投资档
  const isOpen = kids.length > 0 ? open(n.l) : invs.length > 0 && open("inv" + n.l, cat === n.l);
  const kind = !kids.length ? "leaf" : depth === 0 ? "top" : "group";
  const on = cat === n.l;
  const fold = kids.length || invs.length;
  return (
    <li>
      <div
        data-ui="row"
        data-on={on || undefined}
        className={"flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 leading-relaxed hover:bg-slate-100 " + (on && invest === ALL ? "bg-blue-50 ring-1 ring-inset ring-blue-200" : "")}
        // 选着它下面某一档时点它：回到这个分类的全部投资档；本来就选着整个分类再点：取消
        onClick={() => (on && invest !== ALL && invs.length ? onInvest(n.l, invest) : onCat(on ? null : n.l))}
      >
        <span className="w-4 shrink-0 text-center text-xs text-slate-500" onClick={(e) => fold && (e.stopPropagation(), toggle(kids.length ? n.l : "inv" + n.l, !isOpen))}>
          {fold ? (isOpen ? "▾" : "▸") : ""}
        </span>
        <span className={TEXT[kind] + (on && invest === ALL ? " !text-brand" : "")}>{n.t}</span>
      </div>
      {isOpen && invs.length > 0 && (
        <ul className="ml-[7px] border-l border-dashed border-slate-200 pl-3.5">
          {invs.map((v) => {
            const sel = on && invest === v;
            return (
              <li key={v}>
                <div onClick={() => onInvest(n.l, v)} className={"flex cursor-pointer items-center rounded-md py-1 pl-7 pr-2 text-[13px] leading-relaxed hover:bg-slate-100 " + (sel ? "bg-blue-50 text-brand ring-1 ring-inset ring-blue-200" : "text-zinc-600")}>
                  {v}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {isOpen && kids.length > 0 && (
        <ul className="ml-[7px] border-l border-dashed border-slate-200 pl-3.5">
          {kids.map((c) => (
            <Row key={c.l} n={c} depth={depth + 1} {...{ open, toggle, cat, onCat, invest, onInvest }} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function Sidebar({ filter, setFilter, cat, onCat, onInvest, openMap, setOpen, onFold }) {
  const list = useMemo(() => categoryTree(filter), [filter]);
  // 默认全部展开；点过的项按点的为准
  const open = (l, dflt = true) => openMap[l] ?? dflt;
  return (
    <aside className="relative z-10 my-4 ml-4 mr-2 flex min-h-0 flex-col overflow-hidden rounded-2xl border border-zinc-200/70 bg-white/70 shadow-lg backdrop-blur-xl max-[900px]:m-2 max-[900px]:max-h-[60vh]">
      <div className="grid gap-1 border-b border-zinc-200 px-4 pb-3 pt-3.5">
        {/* 顶部：标题 + 收起（logo 在页面顶栏左上角） */}
        <div className="flex h-8 items-center justify-between">
          <span className="text-[15px] font-semibold text-zinc-900">方案筛选</span>
          <Btn title="收起筛选" onClick={onFold}>‹</Btn>
        </div>
        <div className="mt-2">
          <Chips items={[ALL, ...MAJORS]} value={filter.major} has={majorHas} onPick={(major) => setFilter({ ...filter, major })} />
        </div>
      </div>
      <div className="overflow-auto px-2 pb-4.5 pt-2.5 text-[15px]">
        {list.length ? (
          <ul>
            {list.map((n) => (
              <Row key={n.l} n={n} depth={0} open={open} toggle={setOpen} cat={cat} onCat={onCat} invest={filter.invest} onInvest={onInvest} />
            ))}
          </ul>
        ) : (
          <div className="px-2 py-3.5 text-xs text-zinc-500">这个系统下没有方案</div>
        )}
      </div>
    </aside>
  );
}
