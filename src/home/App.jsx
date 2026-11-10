// 首页：顶栏四个 tab（React Bits 的 RubberSegment）——
//   方案库：左边纯筛选（系统、投资档、分类），中间符合筛选的方案卡片列表（可搜索）；点方案进方案详情页：中间是方案原文（位置、投资档、节能怎么算、用什么产品和配套原则、备注）
//     和「相关 3D 场景」，右边配置清单（计算器）。方案和场景分开：详情页里点「看 3D」才整页跳进场景页，场景页不认方案、不放配置清单（2026-11-10 用户选的）；
//   AI 找方案：整页和 AI 对话找方案，没有左边目录；
//   产品库：产品列表；
//   场景库：全部 3D 场景（src/scenes.js），按客户类型筛选。
// 网址（都可以直接发给别人、刷新、前进后退）：
//   方案库列表：?sys=空调&invest=小投资&cat=<分类的原文行号>&kw=<搜索词>，筛选都记在网址里；
//   方案详情：?node=<原文行号>（是条目就打开它下面第一个方案），列表的筛选也留在网址里；从场景页按「← 返回」或浏览器后退，回到原来那一页；
//   ?tab=ai AI 找方案（?q= 带第一句话）；?tab=products 产品库；?tab=scenes 场景库（&buyer=B）。
import { useEffect, useState } from "react";
import Sidebar from "./Sidebar.jsx";
import logo from "./logo.svg"; // 飞奕方案库 logo（原件 ~/Fy/飞奕logo/飞奕方案库.svg）
import ProductLibrary from "./ProductLibrary.jsx";
import { SolutionView } from "./Solution.jsx";
import Cart from "./Cart.jsx";
import Finder from "./Finder.jsx";
import SchemeList from "./SchemeList.jsx";
import SceneLibrary from "./SceneLibrary.jsx";
import RubberSegment from "./RubberSegment.jsx";
import { ThemeToggle, useDark } from "./ui.jsx";
import { ALL, NODE, MAJORS, INVESTS, schemesUnder, investHas, categoryTree } from "./model.js";

// ?node= 是条目就取它下面第一个方案
const pick = (l) => (NODE[l] && (NODE[l].k === "scheme" || !NODE[l].c) ? l : NODE[l] && schemesUnder(NODE[l])[0]?.l);
const TABS = [
  { value: "index", label: "方案库" },
  { value: "ai", label: "AI 找方案" },
  { value: "products", label: "产品库" },
  { value: "scenes", label: "场景库" },
];
// 按网址恢复页面（打开、刷新、后退 / 前进都走这里）
function readUrl() {
  const u = new URLSearchParams(location.search);
  const cat = Number(u.get("cat"));
  return {
    tab: TABS.some((t) => t.value === u.get("tab")) ? u.get("tab") : u.get("q") ? "ai" : "index",
    sel: pick(Number(u.get("node"))) ?? null,
    filter: { major: MAJORS.includes(u.get("sys")) ? u.get("sys") : ALL, invest: INVESTS.includes(u.get("invest")) ? u.get("invest") : ALL },
    cat: NODE[cat] ? cat : null,
    kw: u.get("kw") || "",
    query: u.get("q") || "",
  };
}
const START = readUrl();

export default function App() {
  const [tab, setTab] = useState(START.tab);
  const dark = useDark();
  const [filter, setFilterRaw] = useState(START.filter);
  const [sel, setSel] = useState(START.sel);
  const [cat, setCatRaw] = useState(START.cat); // 左边选中的分类（原文行号），中间列表只留它下面的方案
  const [kw, setKw] = useState(START.kw); // 方案列表的搜索词
  const [openMap, setOpenMap] = useState({});
  const [query, setQuery] = useState(START.query);
  const [aiStart, setAiStart] = useState(""); // 从方案库的空结果页点「AI 找方案」：把搜索框里的词带过去当第一句发出去
  // 左边目录、右边清单都能收起，收起后在网页边缘留一个小梯形把手，点它展开；状态记在本机
  const [fold, setFold] = useState(() => ({ l: !!localStorage.sxFold, r: !!localStorage.sxFoldR }));

  const setFilter = (f) => {
    // 换系统时这个系统没有当前投资档的方案：投资档换回「全部」
    if (f.major !== filter.major && !investHas(f.major, f.invest)) f = { ...f, invest: ALL };
    // 选中的分类在新筛选下还显示着就留着（选了水冷机组再点小投资，还是水冷机组）；不显示了才清掉
    const shown = (ns) => ns.some((n) => n.l === cat || shown(n.c || []));
    if (cat != null && !shown(categoryTree(f))) setCatRaw(null);
    if (f.major !== filter.major) setOpenMap({});
    setFilterRaw(f);
  };
  // 点分类：回到卡片列表，只留这个分类下的方案
  const setCat = (l) => (setCatRaw(l), setSel(null));
  // 点左边分类下面的投资档：选中这个分类 + 右上角投资档换成这一档（再点一次回到「全部」）
  const pickInvest = (l, invest) => (setCatRaw(l), setSel(null), setFilterRaw((f) => ({ ...f, invest: cat === l && f.invest === invest ? ALL : invest })));

  // 网址跟着页面走：切 tab、打开 / 关掉方案各记一条浏览器历史，按「后退」回到上一个 tab 或方案列表；
  // 列表的筛选（系统、投资档、分类、搜索词）只改当前这条，不多记。AI 对话的第一句话（?q=）不写进网址。后退 / 前进时按网址把页面恢复过来（popstate）
  useEffect(() => {
    const p = new URLSearchParams();
    if (tab !== "index") p.set("tab", tab);
    // AI 对话的第一句不写进网址：刷新、切回来都是新对话，不会把上一句再发一遍
    if (tab === "index" && sel != null) p.set("node", sel);
    // 筛选在详情页的网址里也留着：从场景页返回、刷新详情页以后，再点「全部方案」还是原来筛好的列表
    if (tab === "index") {
      if (filter.major !== ALL) p.set("sys", filter.major);
      if (filter.invest !== ALL) p.set("invest", filter.invest);
      if (cat != null) p.set("cat", cat);
      if (kw.trim()) p.set("kw", kw.trim());
    }
    if (tab === "scenes" && new URLSearchParams(location.search).get("buyer")) p.set("buyer", new URLSearchParams(location.search).get("buyer")); // 场景库的客户类型筛选由 SceneLibrary 自己记
    const url = p.size ? "?" + p : location.pathname;
    const now = new URLSearchParams(location.search);
    const moved = (now.get("tab") || "index") !== tab || (tab === "index" && now.get("node") !== (sel == null ? null : String(sel)));
    if (moved) history.pushState(null, "", url); // 后退 / 前进过来时网址已经是这一页，moved 为 false，不会多记
    else history.replaceState(null, "", url);
  }, [tab, sel, filter, cat, kw]);
  useEffect(() => {
    const onPop = () => {
      const u = readUrl();
      setTab(u.tab);
      setSel(u.sel);
      setFilterRaw(u.filter);
      setCatRaw(u.cat);
      setKw(u.kw);
      setQuery(u.query);
    };
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    document.body.classList.toggle("overflow-hidden", tab !== "products" && tab !== "scenes" && innerWidth > 900); // 方案库、AI 找方案占满一屏，页面本身不滚：目录、清单各自在框里滚；产品库、场景库整页滚
    scrollTo(0, 0);
  }, [tab]);
  const setFolded = (side, on) => {
    setFold((f) => ({ ...f, [side]: on }));
    try {
      localStorage[side === "l" ? "sxFold" : "sxFoldR"] = on ? "1" : "";
    } catch {}
  };

  // 顶栏：logo 一直在左上角（点了回方案库的全部方案列表），三个 tab 居中；右上角深浅色切换按钮是 fixed 的，压在顶栏右边
  const header = (
    <header className="relative z-20 flex h-14 shrink-0 items-center justify-center px-4">
      <button type="button" title="回方案库" onClick={() => (setTab("index"), setSel(null))} className="absolute left-5 top-1/2 -translate-y-1/2 cursor-pointer">
        <img src={logo} alt="飞奕方案库" className="block h-7 w-auto dark:invert" /* 深色模式下 logo 反白 */ />
      </button>
      <RubberSegment
        items={TABS}
        value={tab}
        onChange={(v) => setTab(v)}
        // 选中态黑底白字；深色模式下整页反过来，选中态是白底黑字
        trackColor={dark ? "#27272a" : "#e4e4e7"}
        thumbColor={dark ? "#fafafa" : "#18181b"}
        textColor={dark ? "#fafafa" : "#18181b"}
        activeTextColor={dark ? "#18181b" : "#fafafa"}
        size="lg" // 顶栏的 tab 用大号：高 44、字 14
        radius={12}
        inset={3}
        equalSlots
        stretch={100}
        squash={3}
        speed={1}
        glide={75}
        draggable={false} // 不让拖滑块：点当前 tab 时手一抖会被当成「甩」，强制跳到下一个 tab（AI 找方案 → 产品库）
        aria-label="首页分区"
      />
    </header>
  );

  if (tab === "scenes")
    return (
      <div className="flex flex-col">
        <ThemeToggle />
        {header}
        <main className="mx-auto mb-24 mt-2 w-[min(1280px,100%-32px)]">
          <SceneLibrary />
        </main>
      </div>
    );

  if (tab === "products")
    return (
      // 三个 tab 外层都用同一种 div、顶栏在同一个位置，切 tab 时 React 复用同一个 RubberSegment，滑块才有动画（外层换成别的元素会重建它，直接跳过去）
      <div className="flex flex-col">
        <ThemeToggle />
        {header}
        <main className="mx-auto mb-24 mt-2 w-[min(1180px,100%-32px)]">
          <ProductLibrary />
        </main>
      </div>
    );

  // AI 找方案：整页对话，没有左边目录；点推荐的方案卡片跳回方案库打开它
  if (tab === "ai")
    return (
      <div className="flex h-screen flex-col">
        <ThemeToggle />
        {header}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <Finder onSelect={(l) => (setTab("index"), setSel(l))} query={query} setQuery={setQuery} start={aiStart} onStarted={() => setAiStart("")} />
        </div>
      </div>
    );

  // 方案库：选中方案时中间是方案详情（原文 + 相关 3D 场景）、右边配置清单；没选时中间是方案列表
  const n = sel != null ? NODE[sel] : null;

  // 照后台管理系统的结构：左边整条侧栏（logo + 目录），中间 3D 或方案列表，右边配置清单
  return (
    <div className="flex h-screen flex-col max-[900px]:h-auto">
    <ThemeToggle />
    {header}
    <main
      className={
        "grid min-h-0 flex-1 max-[900px]:grid-cols-1 " +
        (fold.l ? (fold.r || !n ? "grid-cols-1" : "grid-cols-[minmax(0,1fr)_376px]") : fold.r || !n ? "grid-cols-[340px_minmax(0,1fr)]" : "grid-cols-[340px_minmax(0,1fr)_376px]") // 方案列表没有右栏
      }
    >
        {!fold.l && (
          <Sidebar
            filter={filter}
            setFilter={setFilter}
            cat={cat}
            onCat={setCat}
            onInvest={pickInvest}
            openMap={openMap}
            setOpen={(l, v) => setOpenMap((m) => ({ ...m, [l]: v }))}
            onFold={() => setFolded("l", true)}
          />
        )}
        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden max-[900px]:h-[70vh]">
          {n ? <SolutionView n={n} onBack={() => setSel(null)} onScenes={() => setTab("scenes")} /> : <SchemeList filter={filter} setFilter={setFilter} cat={cat} onCat={setCat} kw={kw} setKw={setKw} onSelect={setSel} onAI={(w) => (setAiStart(w), setTab("ai"))} />}
        </div>
                {n && !fold.r && (
          <div className="flex min-h-0 flex-col py-4 pr-4">
            <Cart key={n.l} l={n.l} onFold={() => setFolded("r", true)} />
          </div>
        )}
        {fold.l && (
          <button type="button" className="fixed top-1/2 z-20 -translate-y-1/2 cursor-pointer border border-slate-200 bg-white px-[7px] py-4 text-[13px] tracking-[.2em] text-slate-700 shadow-md [writing-mode:vertical-rl] hover:bg-slate-100 hover:text-brand edge-l left-0 rounded-r-[10px] border-l-0" onClick={() => setFolded("l", false)} title="展开方案目录">方案目录</button>
        )}
        {fold.r && n && (
          <button type="button" className="fixed top-1/2 z-20 -translate-y-1/2 cursor-pointer border border-slate-200 bg-white px-[7px] py-4 text-[13px] tracking-[.2em] text-slate-700 shadow-md [writing-mode:vertical-rl] hover:bg-slate-100 hover:text-brand edge-r right-0 rounded-l-[10px] border-r-0" onClick={() => setFolded("r", false)} title="展开配置清单">配置清单</button>
        )}
    </main>
    </div>
  );
}
