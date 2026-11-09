// 首页：左中右三栏——左边方案目录，中间选中方案的 3D 场景（没选方案时是「一句话找方案」搜索页），右边它的配置清单（计算器），目录标题旁的「产品库」进产品列表。
// 网址：?tab=products 产品库；?node=<原文行号> 选中目录里的一项（可以直接发给别人）
import { useEffect, useMemo, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import logo from "./logo.svg"; // 飞奕方案库 logo（原件 ~/Fy/飞奕logo/飞奕方案库.svg）
import ProductLibrary from "./ProductLibrary.jsx";
import { SolutionView } from "./Solution.jsx";
import Cart from "./Cart.jsx";
import Finder from "./Finder.jsx";
import { ThemeToggle } from "./ui.jsx";
import { NODE, PARENT, SCENE_OF, visibleTree, schemesUnder, filterOf, DEFAULT_FILTER, investHas, INVESTS } from "./model.js";

const q = new URLSearchParams(location.search);
// 打开时：链接里带了方案（?node=，是条目就取它下面第一个方案）就打开它；没带就是「一句话找方案」搜索页（?q= 带上次的搜索）
const pick = (l) => (NODE[l] && (NODE[l].k === "scheme" || !NODE[l].c) ? l : NODE[l] && schemesUnder(NODE[l])[0]?.l);
const initNode = pick(Number(q.get("node"))) ?? null;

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
  const [filter, setFilterRaw] = useState(DEFAULT_FILTER);
  const [sel, setSel] = useState(initNode);
  const [openMap, setOpenMap] = useState({});
  const [query, setQuery] = useState(q.get("q") || "");
  // 左边目录、右边清单都能收起，收起后在网页边缘留一个小梯形把手，点它展开；状态记在本机
  const [fold, setFold] = useState(() => ({ l: !!localStorage.sxFold, r: !!localStorage.sxFoldR }));

  const shownUp = useMemo(() => shownIndex(visibleTree(filter)), [filter]);
  // 选中项在目录里对应哪一行：本身显示着就是它，不然往上找
  const selRow = useMemo(() => {
    for (let l = sel; l != null; l = PARENT[l]) if (l in shownUp) return l;
    return null;
  }, [sel, shownUp]);

  const setFilter = (f) => {
    // 换系统时这个系统没有当前投资档的方案：换成它有的第一档
    if (f.major !== filter.major && !investHas(f.major, f.invest)) f = { ...f, invest: INVESTS.find((v) => investHas(f.major, v)) || f.invest };
    setOpenMap({});
    setFilterRaw(f);
  };
  const select = (l) => {
    // 选中的项被当前筛选藏掉了（从卡片、链接进来），先清掉筛选
    let up = shownUp;
    if (!(l in up)) {
      // 链接进来的方案不在当前筛选里：换到它所在的系统和投资档
      const f = filterOf(l, filter.invest);
      up = shownIndex(visibleTree(f));
      setFilterRaw(f);
    }
    // 展开它在目录里的各级上级
    let row = l;
    while (row != null && !(row in up)) row = PARENT[row];
    const opens = {};
    for (let p = row != null ? up[row] : null; p != null; p = up[p]) opens[p] = true;
    setOpenMap((m) => ({ ...m, ...opens }));
    setSel(l);
  };

  // 打开时：和点目录一样展开选中方案的上级
  useEffect(() => {
    if (initNode != null) select(initNode);
  }, []);
  useEffect(() => {
    const p = new URLSearchParams();
    if (tab === "products") p.set("tab", "products");
    else if (sel != null) p.set("node", sel);
    else if (query) p.set("q", query);
    history.replaceState(null, "", p.size ? "?" + p : location.pathname);
  }, [tab, sel, query]);
  useEffect(() => {
    document.body.classList.toggle("overflow-hidden", tab === "index" && innerWidth > 900); // 方案库占满一屏，页面本身不滚：目录、清单各自在框里滚
    scrollTo(0, 0);
  }, [tab]);
  const setFolded = (side, on) => {
    setFold((f) => ({ ...f, [side]: on }));
    try {
      localStorage[side === "l" ? "sxFold" : "sxFoldR"] = on ? "1" : "";
    } catch {}
  };

  if (tab === "products")
    return (
      <main className="mx-auto mb-24 mt-4 w-[min(1180px,100%-32px)]">
        <ThemeToggle />
        <ProductLibrary onBack={() => setTab("index")} />
      </main>
    );

  // 右边只有选中方案的 3D 场景（没做 3D 的是空状态）；方案都在左边目录里切
  const n = sel != null ? NODE[sel] : null;

  // 照后台管理系统的结构：左边整条侧栏（logo + 目录）贴网页左边，中间 3D 占满整屏高度（方案名和 logo 在同一行），右边配置清单；右上角深浅色切换
  return (
    <>
    <ThemeToggle />
    <main
      className={
        "grid h-screen max-[900px]:h-auto max-[900px]:grid-cols-1 " +
        (fold.l ? (fold.r || !n ? "grid-cols-1" : "grid-cols-[minmax(0,1fr)_376px]") : fold.r || !n ? "grid-cols-[340px_minmax(0,1fr)]" : "grid-cols-[340px_minmax(0,1fr)_376px]") // 搜索页没有右栏
      }
    >
        {!fold.l && (
          <Sidebar
            filter={filter}
            setFilter={setFilter}
            sel={selRow}
            onSelect={select}
            openMap={openMap}
            setOpen={(l, v) => setOpenMap((m) => ({ ...m, [l]: v }))}
            onFold={() => setFolded("l", true)}
            onProducts={() => setTab("products")}
            logo={logo}
            onFind={() => setSel(null)}
            onHome={() => (setSel(null), setQuery(""))} // logo 回首页：清空搜索的「一句话找方案」页
            finding={sel == null}
          />
        )}
        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden max-[900px]:h-[70vh]">
          {n ? <SolutionView n={n} scene={SCENE_OF[n.l]} /> : <Finder onSelect={select} query={query} setQuery={setQuery} />}
        </div>
                {n && !fold.r && (
          <div className="flex min-h-0 flex-col py-4 pr-4">
            <Cart l={n.l} onFold={() => setFolded("r", true)} />
          </div>
        )}
        {fold.l && (
          <button type="button" className="fixed top-1/2 z-20 -translate-y-1/2 cursor-pointer border border-slate-200 bg-white px-[7px] py-4 text-[13px] tracking-[.2em] text-slate-700 shadow-md [writing-mode:vertical-rl] hover:bg-slate-100 hover:text-brand edge-l left-0 rounded-r-[10px] border-l-0" onClick={() => setFolded("l", false)} title="展开方案目录">方案目录</button>
        )}
        {fold.r && n && (
          <button type="button" className="fixed top-1/2 z-20 -translate-y-1/2 cursor-pointer border border-slate-200 bg-white px-[7px] py-4 text-[13px] tracking-[.2em] text-slate-700 shadow-md [writing-mode:vertical-rl] hover:bg-slate-100 hover:text-brand edge-r right-0 rounded-l-[10px] border-r-0" onClick={() => setFolded("r", false)} title="展开配置清单">配置清单</button>
        )}
    </main>
    </>
  );
}
