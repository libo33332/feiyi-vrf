// 首页：顶栏四个 tab（React Bits 的 RubberSegment）——
//   方案库：左边纯筛选（系统、投资档、分类），中间符合筛选的方案卡片列表（可搜索）；点方案：中间直接放这个方案对应的 3D 场景（iframe 嵌场景页，Solution.jsx），
//     右边配置清单（计算器）。2026-11-11 用户：中间原来的标题、节能怎么算、「相关 3D 场景」卡片都不要了，直接显示模型（11-10 定的是详情页里点「看 3D」才整页跳进场景页）；
//   AI 找方案：整页和 AI 对话找方案，没有左边目录；
//   产品库：产品列表；
//   场景库：全部 3D 场景（src/scenes.js），按客户类型筛选。
// 网址（都可以直接发给别人、刷新、前进后退）：
//   方案库列表：?sys=空调&invest=小投资&cat=<分类的原文行号>&kw=<搜索词>，筛选都记在网址里；
//   选中方案（中间是 3D）：?node=<原文行号>（是条目就打开它下面第一个方案），列表的筛选也留在网址里；3D 里的「← 返回」或浏览器后退，回到方案列表；
//   ?tab=ai AI 找方案（?q= 带第一句话）；?tab=products 产品库；?tab=scenes 场景库（&buyer=B）；?tab=admin 后台管理（只有管理员，Admin.jsx）。
//   ?s=<分享码>：客户分享页（ShareView.jsx），只有这一条方案，没有 tab、价格。
// 登录（2026-11-11）：右上角账号（Account.jsx）；能看哪几个 tab 按账号的角色（接口 server/auth.mjs，后台里改）；价格在配置清单里向接口要。
//   登录服务没连上（本机没开 npm run auth）时和原来一样，四个 tab 都在，只是没有价格、没有登录按钮。
import { useEffect, useState } from "react";
import Account from "./Account.jsx";
import Admin from "./Admin.jsx";
import ShareView from "./ShareView.jsx";
import { useMe } from "./auth.js";
import Sidebar from "./Sidebar.jsx";
import logo from "./logo.svg"; // 飞奕方案库 logo（原件 ~/Fy/飞奕logo/飞奕方案库.svg）
import ProductLibrary from "./ProductLibrary.jsx";
import { SolutionView } from "./Solution.jsx";
import Cart from "./Cart.jsx";
import InternalNotes from "./InternalNotes.jsx";
import Finder from "./Finder.jsx";
import SchemeList from "./SchemeList.jsx";
import SceneLibrary from "./SceneLibrary.jsx";
import RubberSegment from "./RubberSegment.jsx";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { ThemeToggle, useDark } from "./ui.jsx";
import { ALL, NODE, MAJORS, INVESTS, schemesUnder, investHas, categoryTree } from "./model.js";
import { SCENE_SCALES } from '../../data/scene-scales.js';

// 栏收起后贴在网页左 / 右边缘的小把手：圆角小标签，和卡片同一套白底、细边、轻阴影；箭头朝展开的方向，鼠标移上去往外伸一点
function EdgeTab({ side, label, onClick }) {
  const l = side === "l";
  return (
    <button
      type="button"
      title={"展开" + label}
      onClick={onClick}
      className={
        "fixed top-1/2 z-20 flex -translate-y-1/2 cursor-pointer flex-col items-center gap-1 border border-zinc-200 bg-white py-3 text-xs text-zinc-600 shadow-[0_2px_10px_rgb(0_0_0/.08)] transition-[padding,color] duration-150 hover:text-brand " +
        (l ? "left-0 rounded-r-xl border-l-0 pl-1 pr-1.5 hover:pl-2" : "right-0 rounded-l-xl border-r-0 pl-1.5 pr-1 hover:pr-2")
      }
    >
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={l ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} />
      </svg>
      {/* 竖排字距会在最后一个字下面多出一截，用负边距抵掉，上下才对称 */}
      <span className="-mb-[.18em] tracking-[.18em] [writing-mode:vertical-rl]">{label}</span>
    </button>
  );
}

// ?node= 是条目就取它下面第一个方案
const pick = (l) => (NODE[l] && (NODE[l].k === "scheme" || !NODE[l].c) ? l : NODE[l] && schemesUnder(NODE[l])[0]?.l);
const TABS = [
  { value: "index", label: "方案库", page: "schemes" },
  { value: "ai", label: "AI 找方案", page: "ai" },
  { value: "products", label: "产品库", page: "products" },
  { value: "scenes", label: "场景库", page: "scenes" },
];
// 按网址恢复页面（打开、刷新、后退 / 前进都走这里）
function readUrl() {
  const u = new URLSearchParams(location.search);
  const cat = Number(u.get("cat"));
  return {
    tab: TABS.some((t) => t.value === u.get("tab")) || u.get("tab") === "admin" ? u.get("tab") : u.get("q") ? "ai" : "index",
    sel: pick(Number(u.get("node"))) ?? null,
    filter: { major: MAJORS.includes(u.get("sys")) ? u.get("sys") : ALL, invest: INVESTS.includes(u.get("invest")) ? u.get("invest") : ALL },
    cat: NODE[cat] ? cat : null,
    kw: u.get("kw") || "",
    query: u.get("q") || "",
  };
}
const START = readUrl();
const SHARE = new URLSearchParams(location.search).get("s");

export default function App() {
  return SHARE ? <ShareView code={SHARE} /> : <Main />;
}

function Main() {
  const me = useMe();
  // 这个账号能看的 tab（角色在后台里设）；没登录、登录服务没开时四个都在（整站要不要登录由服务器拦，不在这里）
  const tabs = me?.status === "user" ? TABS.filter((t) => me.perms.pages.includes(t.page)) : TABS;
  const [tab, setTab] = useState(START.tab);
  const dark = useDark();
  const [filter, setFilterRaw] = useState(START.filter);
  const [sel, setSel] = useState(START.sel);
  const [cat, setCatRaw] = useState(START.cat); // 左边选中的分类（原文行号），中间列表只留它下面的方案
  const [kw, setKw] = useState(START.kw); // 方案列表的搜索词
  const [openMap, setOpenMap] = useState({});
  const [query, setQuery] = useState(START.query);
  const [aiStart, setAiStart] = useState(""); // 从方案库的空结果页点「AI 找方案」：把搜索框里的词带过去当第一句发出去
  // 左边目录、右边清单都能收起，收起后在网页边缘留一个小把手（EdgeTab），点它展开；状态记在本机
  const [fold, setFold] = useState(() => ({ l: !!localStorage.sxFold, r: !!localStorage.sxFoldR }));
  // 看 3D（选中方案）时左边方案筛选默认收起（2026-11-11 用户），中间宽一些；点边缘把手展开的只管这一个方案，下次打开方案又先收起。
  // 方案列表那边收不收照旧按 fold.l。记的是「给哪个方案展开了」，换方案自然就收起
  const [filterFor, setFilterFor] = useState(null);
  const [deliveryRequest, setDeliveryRequest] = useState(0);
  useEffect(() => {
    const show = (event) => {
      const scene = document.querySelector('main iframe');
      if (event.origin !== location.origin || event.source !== scene?.contentWindow || event.data?.line !== sel || !SCENE_SCALES[sel]) return;
      if (event.data.bbx === 'show-scene') {
        if (matchMedia('(max-width: 900px)').matches) scene.scrollIntoView({ block: 'start', behavior: 'instant' });
        return;
      }
      if (event.data.bbx !== 'show-delivery') return;
      setFold(value => ({ ...value, r: false }));
      try { localStorage.sxFoldR = ''; } catch { /* Browsing still works without storage. */ }
      setDeliveryRequest(value => value + 1);
    };
    addEventListener('message', show);
    return () => removeEventListener('message', show);
  }, [sel]);
  useEffect(() => {
    if (!deliveryRequest || fold.r) return;
    const frame = requestAnimationFrame(() => {
      const card = document.querySelector('[data-ui="delivery"]');
      card?.focus({ preventScroll: true });
      if (matchMedia('(max-width: 900px)').matches) card?.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [deliveryRequest, fold.r]);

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
  // 中间嵌着的 3D 场景（iframe）里点「← 返回」：场景页发消息过来（app/pages/ScenePage.tsx），回方案列表
  useEffect(() => {
    const onMsg = (e) => e.origin === location.origin && e.data?.bbx === "back" && setSel(null);
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
  }, []);
  useEffect(() => {
    document.body.classList.toggle("overflow-hidden", !["products", "scenes", "admin"].includes(tab) && innerWidth > 900); // 方案库、AI 找方案占满一屏，页面本身不滚：目录、清单各自在框里滚；产品库、场景库、后台整页滚（2026-11-12 后台价格表滚不动，补上 admin）
    scrollTo(0, 0);
  }, [tab]);
  // 网址里的 tab 这个账号看不了（或不是管理员却开了后台）：换到第一个能看的
  useEffect(() => {
    if (!me) return;
    const ok = tab === "admin" ? me.status === "user" && me.perms.admin : tabs.some((t) => t.value === tab);
    if (!ok && tabs.length) setTab(tabs[0].value);
  }, [me, tab]); // eslint-disable-line react-hooks/exhaustive-deps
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
        items={tabs}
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

  // 右上角：账号 + 深浅色
  const corner = (
    <>
      <ThemeToggle />
      <Account me={me} onAdmin={() => setTab("admin")} />
    </>
  );
  if (me?.status === "user" && !tabs.length && tab !== "admin")
    return (
      <div className="flex h-screen flex-col">
        {corner}
        <p className="m-auto rounded-2xl bg-white px-6 py-5 text-sm text-zinc-600 shadow-sm">这个账号还没有分配能看的页面，请联系管理员。</p>
      </div>
    );
  // 打开 ?tab=admin（刷新、直接输网址）时账号信息还在问接口：问到之前就画后台，不先画方案库再跳成后台
  //   （2026-11-12 用户：「回方案库」那里闪一下）。问到不是管理员，上面的 effect 换回第一个能看的 tab（接口那边后台本来就只给管理员）
  if (tab === "admin" && (!me || (me.status === "user" && me.perms.admin)))
    return (
      <div className="flex flex-col">
        {corner}
        <header className="relative z-20 flex h-14 shrink-0 items-center justify-center px-4">
          {/* 左上角：logo | 「回方案库」白色小按钮（和右上角账号按钮同一套：白底、细边、轻阴影；2026-11-12 用户要优化原来的灰字「‹ 回方案库」）。
              整组高 32，上下居中落在整像素上，字不发虚 */}
          <div className="absolute left-5 top-1/2 flex h-8 -translate-y-1/2 items-center gap-4">
            <button type="button" title="回方案库" onClick={() => (setTab(tabs[0]?.value ?? "index"), setSel(null))} className="cursor-pointer">
              <img src={logo} alt="飞奕方案库" className="block h-7 w-auto dark:invert" />
            </button>
            <span aria-hidden="true" className="h-5 w-px bg-zinc-300 max-[700px]:hidden" />
            <button type="button" onClick={() => (setTab(tabs[0]?.value ?? "index"), setSel(null))} className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-white pe-3 ps-2 text-[13px] font-medium text-zinc-600 shadow-sm ring-1 ring-zinc-200 transition-colors hover:text-zinc-900 hover:ring-zinc-300 max-[700px]:hidden">
              <HugeiconsIcon icon={ArrowLeft01Icon} size={15} strokeWidth={2} aria-hidden="true" />
              回方案库
            </button>
          </div>
          <b className="text-[15px] text-zinc-900">后台管理</b>
        </header>
        <main className="mx-auto mb-24 mt-2 w-[min(1180px,100%-32px)]">
          <Admin />
        </main>
      </div>
    );

  if (tab === "scenes")
    return (
      <div className="flex flex-col">
        {corner}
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
        {corner}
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
        {corner}
        {header}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <Finder onSelect={(l) => (setTab("index"), setSel(l))} query={query} setQuery={setQuery} start={aiStart} onStarted={() => setAiStart("")} />
        </div>
      </div>
    );

  // 方案库：选中方案时中间是这个方案对应的 3D 场景、右边配置清单；没选时中间是方案列表
  const n = sel != null ? NODE[sel] : null;
  const foldL = n ? filterFor !== sel : fold.l; // 看 3D 时默认收起，见上面 filterFor
  const setFoldL = (on) => (n ? setFilterFor(on ? null : sel) : setFolded("l", on));

  // 照后台管理系统的结构：左边整条侧栏（logo + 目录），中间 3D 或方案列表，右边配置清单
  return (
    <div className="flex h-screen flex-col max-[900px]:h-auto">
    {corner}
    {header}
    <main
      className={
        "grid min-h-0 flex-1 max-[900px]:grid-cols-1 " +
        (foldL ? (fold.r || !n ? "grid-cols-1" : "grid-cols-[minmax(0,1fr)_376px]") : fold.r || !n ? "grid-cols-[340px_minmax(0,1fr)]" : "grid-cols-[340px_minmax(0,1fr)_376px]") // 方案列表没有右栏
      }
    >
        {!foldL && (
          <Sidebar
            filter={filter}
            setFilter={setFilter}
            cat={cat}
            onCat={setCat}
            onInvest={pickInvest}
            openMap={openMap}
            setOpen={(l, v) => setOpenMap((m) => ({ ...m, [l]: v }))}
            onFold={() => setFoldL(true)}
          />
        )}
        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden max-[900px]:h-[70vh]">
          {n ? <SolutionView n={n} onBack={() => setSel(null)} onScenes={() => setTab("scenes")} fold={{ ...fold, l: foldL }} /> : <SchemeList filter={filter} setFilter={setFilter} cat={cat} onCat={setCat} kw={kw} setKw={setKw} onSelect={setSel} onAI={(w) => (setAiStart(w), setTab("ai"))} />}
        </div>
                {n && !fold.r && (
          <div className="flex min-h-0 flex-col gap-3 py-4 pr-4">
            <Cart key={n.l} l={n.l} onFold={() => setFolded("r", true)} />
            {/* 内部参考：只给能看内部资料的账号，客户分享页（ShareView）没有这一块，见 InternalNotes.jsx */}
            <InternalNotes l={n.l} />
          </div>
        )}
        {foldL && (
          <EdgeTab side="l" label="方案目录" onClick={() => setFoldL(false)} />
        )}
        {fold.r && n && (
          <EdgeTab side="r" label="交付清单" onClick={() => setFolded("r", false)} />
        )}
    </main>
    </div>
  );
}
