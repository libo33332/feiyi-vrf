// 左侧方案库索引：标题栏（logo、产品库入口、收起）、系统 / 投资两排筛选、目录树（方案后面跟节能率）
import { useMemo } from "react";
import logo from "./logo.svg"; // 飞奕方案库 logo（原件 ~/Fy/飞奕logo/飞奕方案库.svg）
import { MAJORS, INVESTS, majorHas, investHas, visibleTree, rateOf } from "./model.js";

function Chips({ items, value, onPick, has }) {
  return (
    <div className="sx-chips">
      {[["", "全部"], ...items.map((x) => [x, x])].map(([v, t]) => (
        <button key={t} type="button" aria-pressed={v === value} disabled={!!v && !has(v)} onClick={() => onPick(v)}>
          {t}
        </button>
      ))}
    </div>
  );
}

function Row({ n, depth, open, toggle, sel, onSelect }) {
  const kids = n.c || [];
  const isOpen = kids.length > 0 && open(n.l, depth);
  const rate = n.k === "scheme" && rateOf(n.l);
  return (
    <li>
      <div
        className={"sx-row" + (sel === n.l ? " on" : "")}
        onClick={(e) => {
          if (kids.length && e.target.closest(".sx-tog")) return toggle(n.l, !isOpen);
          if (kids.length && !isOpen) toggle(n.l, true);
          onSelect(n.l);
        }}
      >
        <span className="sx-tog">{kids.length ? (isOpen ? "▾" : "▸") : ""}</span>
        <span className="sx-t">{n.t}</span>
        {rate && <span className="sx-rate" title="系统整体节能率（换算值）">-{rate}</span>}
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
  // 默认展开深度：选了筛选结果少，全部展开；都没选只展开到大类下一层。点过的项按点的为准
  const deep = filter.major || filter.invest ? 9 : 1;
  const open = (l, depth) => openMap[l] ?? depth < deep;
  return (
    <aside className="sx-side">
      <div className="sx-side-head">
        <div className="sx-side-top">
          <img className="sx-logo" src={logo} alt="飞奕方案库" />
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
              <Row key={n.l} n={n} depth={0} open={open} toggle={setOpen} sel={sel} onSelect={onSelect} />
            ))}
          </ul>
        ) : (
          <div className="sx-empty">这个系统下没有该投资档的方案</div>
        )}
      </div>
    </aside>
  );
}
