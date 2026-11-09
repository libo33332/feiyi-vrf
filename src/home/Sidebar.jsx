// 左侧方案库索引：标题栏（产品库入口、收起）、系统 / 投资两排筛选、目录树（方案后面跟节能率）
import { useMemo } from "react";
import { MAJORS, INVESTS, majorHas, investHas, visibleTree, rateOf } from "./model.js";

function Chips({ items, value, onPick, has }) {
  return (
    <div className="sx-chips">
      {items.map((v) => (
        <button key={v} type="button" aria-pressed={v === value} disabled={v !== value && !has(v)} onClick={() => onPick(v)}>
          {v}
        </button>
      ))}
    </div>
  );
}

function Row({ n, depth, open, toggle, sel, onSelect, head }) {
  const kids = n.c || [];
  const isOpen = kids.length > 0 && open(n.l, depth);
  const rate = n.k === "scheme" && rateOf(n.l);
  return (
    <li>
      <div
        className={"sx-row" + (sel === n.l ? " on" : "")}
        data-k={n.k === "scheme" || !kids.length ? "leaf" : depth === 0 ? "top" : "group"}
        onClick={(e) => {
          if (kids.length) return toggle(n.l, !isOpen); // 条目：只展开 / 收起
          onSelect(n.l); // 方案（和「同冷」这类没有下级的引用）：右边打开它
        }}
      >
        <span className="sx-tog">{kids.length ? (isOpen ? "▾" : "▸") : ""}</span>
        <span className="sx-t">{n.t}</span>
        {rate && <span className="sx-rate" title="系统整体节能率（换算值）">-{rate}</span>}
        {head === n.l && <span className="sx-colhead">节能率</span>}
      </div>
      {isOpen && (
        <ul>
          {kids.map((c) => (
            <Row key={c.l} n={c} depth={depth + 1} {...{ open, toggle, sel, onSelect }} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function Sidebar({ filter, setFilter, sel, onSelect, openMap, setOpen, onFold, onProducts }) {
  const list = useMemo(() => visibleTree(filter), [filter]);
  // 筛选后结果不多，默认全部展开；点过的项按点的为准
  const open = (l) => openMap[l] ?? true;
  // 「节能率」列名只标在第一个展开着的顶层条目后面，说明右边那一列数字是什么；全部收起时不显示
  const head = list.find((n) => n.c?.length && open(n.l))?.l;
  return (
    <aside className="sx-side">
      <div className="sx-side-head">
        <div className="sx-side-top">
          <b>方案目录</b>
          <span>
            <button type="button" className="sx-fold" onClick={onProducts}>产品库</button>{" "}
            <button type="button" className="sx-fold" title="收起目录" onClick={onFold}>‹ 收起</button>
          </span>
        </div>
        <div className="sx-filter">
          <span>系统</span>
          <Chips items={MAJORS} value={filter.major} has={majorHas} onPick={(major) => setFilter({ ...filter, major })} />
        </div>
        <div className="sx-filter">
          <span>投资</span>
          <Chips items={INVESTS} value={filter.invest} has={(v) => investHas(filter.major, v)} onPick={(invest) => setFilter({ ...filter, invest })} />
        </div>
      </div>
      <div className="sx-tree">
        {list.length ? (
          <ul>
            {list.map((n) => (
              <Row key={n.l} n={n} depth={0} open={open} toggle={setOpen} sel={sel} onSelect={onSelect} head={head} />
            ))}
          </ul>
        ) : (
          <div className="sx-empty">这个系统下没有该投资档的方案</div>
        )}
      </div>
    </aside>
  );
}
