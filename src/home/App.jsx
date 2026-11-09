// 首页：默认是方案库索引（左边目录，右边方案卡片 / 3D 场景），目录标题旁的「产品库」进产品列表。
// 网址：?tab=products 产品库；?node=<原文行号> 选中目录里的一项（可以直接发给别人）
import { useEffect, useMemo, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import logo from "./logo.svg"; // 飞奕方案库 logo（原件 ~/Fy/飞奕logo/飞奕方案库.svg）
import ProductLibrary from "./ProductLibrary.jsx";
import { SolutionGrid, SolutionView } from "./Solution.jsx";
import { NODE, PARENT, SCENE_OF, visibleTree, schemesUnder, allSchemes } from "./model.js";

const q = new URLSearchParams(location.search);
const initNode = NODE[Number(q.get("node"))] ? Number(q.get("node")) : null;

// 目录里显示出来的各项的上级（展开选中项的上级用）；被合并 / 筛掉的项找最近一个显示出来的上级
function shownIndex(list) {
  const up = {};
  (function walk(ns, p) {
    for (const n of ns) (up[n.l] = p), n.c && walk(n.c, n.l);
  })(list, null);
  return up;
}

export default function App() {
  const [tab, setTab] = useState(q.get("tab") === "products" ? "products" : "index");
  const [filter, setFilterRaw] = useState({ major: "", invest: "" });
  const [sel, setSel] = useState(initNode);
  const [openMap, setOpenMap] = useState({});
  const [fold, setFold] = useState(() => !!localStorage.sxFold);

  const shownUp = useMemo(() => shownIndex(visibleTree(filter)), [filter]);
  // 选中项在目录里对应哪一行：本身显示着就是它，不然往上找
  const selRow = useMemo(() => {
    for (let l = sel; l != null; l = PARENT[l]) if (l in shownUp) return l;
    return null;
  }, [sel, shownUp]);

  const setFilter = (f) => {
    setOpenMap({});
    if (f.major !== filter.major) setSel(null); // 换系统：右边回到这个系统的全部方案
    setFilterRaw(f);
  };
  const select = (l) => {
    // 选中的项被当前筛选藏掉了（从卡片、链接进来），先清掉筛选
    let up = shownUp, has = false;
    for (let x = l; x != null; x = PARENT[x]) if (x in up) has = true;
    if (!has && (filter.major || filter.invest)) (up = shownIndex(visibleTree({ major: "", invest: "" }))), setFilterRaw({ major: "", invest: "" });
    // 展开它在目录里的各级上级
    let row = l;
    while (row != null && !(row in up)) row = PARENT[row];
    const opens = {};
    for (let p = row != null ? up[row] : null; p != null; p = up[p]) opens[p] = true;
    setOpenMap((m) => ({ ...m, ...opens }));
    setSel(l);
  };

  // 从链接进来（?node=）：和点目录一样展开它的上级
  useEffect(() => void (initNode != null && select(initNode)), []);
  useEffect(() => {
    const p = new URLSearchParams();
    if (tab === "products") p.set("tab", "products");
    else if (sel != null) p.set("node", sel);
    history.replaceState(null, "", p.size ? "?" + p : location.pathname);
  }, [tab, sel]);
  useEffect(() => {
    document.body.classList.toggle("is-index", tab === "index");
    scrollTo(0, 0);
  }, [tab]);
  const setFolded = (on) => {
    setFold(on);
    try {
      localStorage.sxFold = on ? "1" : "";
    } catch {}
  };

  if (tab === "products")
    return (
      <main className="g-page">
        <ProductLibrary onBack={() => setTab("index")} />
      </main>
    );

  // 右边：没选 → 当前筛选下全部方案；选了条目 → 它下面的方案；选了方案（或下面没方案的项）→ 它的 3D 场景
  const n = sel != null ? NODE[sel] : null;
  const under = n ? schemesUnder(n, filter.invest) : allSchemes(filter);
  const right =
    n && (n.k === "scheme" || !under.length) ? (
      <SolutionView n={n} scene={SCENE_OF[n.l]} />
    ) : (
      <SolutionGrid title={n?.t} list={under} onSelect={select} />
    );

  return (
    <main className="g-page is-wide">
      {/* logo 单独占一行，在目录和右边内容上面 */}
      <header className="sx-brand">
        <img src={logo} alt="飞奕方案库" />
      </header>
      <div className={"sx" + (fold ? " is-fold" : "")}>
        {!fold && (
          <Sidebar
            filter={filter}
            setFilter={setFilter}
            sel={selRow}
            onSelect={select}
            openMap={openMap}
            setOpen={(l, v) => setOpenMap((m) => ({ ...m, [l]: v }))}
            onFold={() => setFolded(true)}
            onProducts={() => setTab("products")}
          />
        )}
        <div className="sx-main">
          {fold && (
            <button type="button" className="sx-unfold" onClick={() => setFolded(false)}>☰ 方案目录</button>
          )}
          {right}
        </div>
      </div>
    </main>
  );
}
