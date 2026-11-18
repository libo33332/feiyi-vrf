import { useEffect, useMemo, useRef, useState } from "react";
import { cartOf, pickOf, selfRateOf, UNIT, scaleOf, autoQty, loadCart, saveCart } from "./cart.js";
import { Btn, Counter, RateTag } from "./ui.jsx";
import { api, useMe } from "./auth.js";
import { siteUrl } from "../../app/base.ts";
import { Modal } from "./Account.jsx";
import { NODE, SCENE_OF, sceneHref } from "./model.js";

// 中间的 3D 跟着这里的「项目规模」加减（2026-11-11 用户：01 第 ⑥ 块的台数、清单和这里重复，合成一张，只留这里）。
// 列在这里的方案（原文行号）才把数字发给中间的 3D（app/pages/ScenePage.tsx 收）；改了数字，3D 翻到第 ⑥ 块，按这里的数画；3D 自己第 ⑥ 块的台数、清单就藏掉。
// 先试第 2 条「主机+室内温度计」（12），同一天用户要求小投资 4 条都这样：8 单控主机+天气预报、12、18 单控水泵已有变频器、24 主机+已有变频器+室内温度计（01 方案库第 1～4 条）
const SYNC_3D = new Set([8, 12, 18, 24, 47, 59, 78, 143, 155, 161, 169, 185, 191, 195, 201, 206, 214, 221, 228, 237, 242, 263, 249, 273, 284, 295, 306, 309, 316, 321]);

// 有两种装法的方案（data/index-tree.json 里写了 ways，现在是 8、18）：清单上方「方式一 / 方式二」切换，和中间 3D 的装法按钮联动（2026-11-13 用户）。
//   这里 → 3D：调 01 对外留的 window.__lib.setWay(0 / 1)（exhibits/new-build/plan-library.js），3D 打开时（want-scale）也同步一次；
//   3D → 这里：01 的装法按钮被点时发 { type: "bbx-lib-way", seq, way, key }（seq 是 01 方案库第几条，key 是 old / new），按 key 对，对不上按 way。
const WAY_NO = ["方式一", "方式二", "方式三"];
// 选型（2026-11-16，12、24 两条的「室内温度计」：4G低功耗（电池）/ 4G温湿度（插电），默认电池款；data/index-tree.json 的 pick）：装法切换下面同样一条切换，
//   和 3D 联动照装法：这里 → 3D 调 __lib.setPick(i)；3D → 这里收 { type: "bbx-lib-pick", seq, pick, key }（key 是 battery / wired，对不上按 pick）。选了什么记在本次浏览里、分享链接也带上
const libSeqOf = (l) => (SCENE_OF[l]?.slug === "new-build" ? Number(SCENE_OF[l].extra?.match(/(?:^|&)lib=(\d+)/)?.[1]) || null : null);
// 2026-11-17 用户：清单顶上的装法 / 温度计切换和 3D 底部那组重复了，只留 3D 底部那组；这里换成一行灰字显示现在选的（不能点），3D 里切了跟着变（下面的联动照旧）。
//   清单收起时这个组件不在（App.jsx），3D 里切了收不到：重新展开时先看 3D 现在选的是哪个（3D 已经载好、是这一条时），没有再用本次浏览记下的
function libNow(l, k) {
  try {
    const seq = libSeqOf(l), S = document.querySelector("main iframe")?.contentWindow?.__lib?.S;
    if (seq && S?.seq === seq && Number.isInteger(S[k]?.[seq])) return S[k][seq];
  } catch {
    /* 3D 还没载好 */
  }
  return null;
}

// 分享给客户：先说清楚客户能看到什么，点「生成链接」才真的发出（发出的链接在后台「分享链接」里能看到、能作废）
function ShareDialog({ l, scale, manual, way, pick, onClose }) {
  const [res, setRes] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const make = async () => {
    setBusy(true);
    try {
      const sc = SCENE_OF[l];
      setRes(await api("share", { node: l, slug: sc?.slug ?? null, q: sc ? sceneHref(sc).split("?")[1] ?? "" : "", title: NODE[l]?.t ?? "", cart: { scale, manual, way, pick } }));
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };
  const link = res && siteUrl(`?s=${res.code}`);
  return (
    <Modal title="分享给客户" onClose={onClose}>
      <div className="grid gap-3 text-[13px] text-zinc-600">
        <p className="m-0 leading-relaxed">
          客户打开链接不用登录，只能看「<b className="text-zinc-900">{NODE[l]?.t}</b>」这一条方案的 3D 演示和交付清单（按你现在填的数量{way != null ? "和装法" : ""}），<b className="text-zinc-900">看不到任何价格</b>，也进不了别的页面。
        </p>
        {link ? (
          <>
            <div className="flex gap-2">
              <input readOnly value={link} onFocus={(e) => e.target.select()} className="h-10 min-w-0 flex-1 rounded-lg bg-zinc-100 px-3 font-mono text-xs text-zinc-900 outline-none" />
              <button type="button" onClick={() => navigator.clipboard?.writeText(link).catch(() => {})} className="h-10 cursor-pointer rounded-lg bg-zinc-900 px-4 text-sm font-semibold text-white hover:bg-black">
                复制
              </button>
            </div>
            <p className="m-0 text-xs text-zinc-500">{res.exp ? `${new Date(res.exp).toLocaleDateString("zh-CN")} 以后失效。` : "不会过期。"}管理员可以在后台「分享链接」里随时作废。</p>
          </>
        ) : (
          <>
            {msg && <p className="m-0 text-red-600">{msg}</p>}
            <button type="button" disabled={busy} onClick={make} className="h-10 cursor-pointer rounded-lg bg-zinc-900 text-sm font-semibold text-white hover:bg-black disabled:opacity-50">
              生成链接
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}

export default function Cart({ l, onFold, share }) {
  const [way, setWay] = useState(() => (share ? (Number.isInteger(share.way) ? share.way : 0) : libNow(l, "way") ?? loadCart(l).way));
  const [pick, setPick] = useState(() => (share ? (Number.isInteger(share.pick) ? share.pick : 0) : libNow(l, "pick") ?? loadCart(l).pick));
  const pk = pickOf(l);
  const { scheme: s, items, bases, ways } = useMemo(() => cartOf(l, way, pick), [l, way, pick]);
  const me = useMe();
  const [sharing, setSharing] = useState(false);
  // 换方案时 App 按方案重建这个组件（key），规模和手动数量从本次浏览记下的接着用（没有就是默认值）；改了就记下，看完 3D 回来还在
  //   客户分享页：用发链接的人当时填的数，不记、不能改
  const [scale, setScale] = useState(() => (share ? share.scale || {} : loadCart(l).scale));
  const [manual, setManual] = useState(() => (share ? share.manual || {} : loadCart(l).manual));
  useEffect(() => void (!share && saveCart(l, { scale, manual, way, pick })), [l, scale, manual, way, pick, share]);
  // 装法和中间 3D 联动（见上面 WAY_NO 那段）。fromFrame：这次是 3D 那边点的，不用再告诉 3D
  const fromFrame = useRef(false);
  const userWay = useRef(false); // 这次是在这里点的（不是刚打开同步）：3D 按「用户切换」的规则走——停在这一块这一步、镜头飞到有差别的地方（plan-library.js 的 setWay）
  const wayNow = useRef(way);
  wayNow.current = way;
  const seq = ways || pk ? libSeqOf(l) : null;
  useEffect(() => {
    if (!ways || !seq) return;
    const frame = () => document.querySelector("main iframe")?.contentWindow;
    const tell = (i) => {
      try {
        const lib = frame()?.__lib;
        if (lib?.S?.seq === seq) lib.setWay?.(i);
      } catch {
        /* 3D 还没载好：等它来要（want-scale）时再同步 */
      }
    };
    const onMsg = (e) => {
      if (e.origin !== location.origin || e.source !== frame()) return;
      if (e.data?.bbx === "want-scale") tell(wayNow.current);
      if (e.data?.type === "bbx-lib-way" && e.data.seq === seq) {
        const i = ways.findIndex((w) => w.key === e.data.key);
        const v = i >= 0 ? i : Number.isInteger(e.data.way) && ways[e.data.way] ? e.data.way : -1;
        if (v >= 0 && v !== wayNow.current) ((fromFrame.current = true), setWay(v));
      }
    };
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
  }, [ways, seq]);
  useEffect(() => {
    if (!ways || !seq) return;
    if (fromFrame.current) return void (fromFrame.current = false);
    try {
      const lib = document.querySelector("main iframe")?.contentWindow?.__lib;
      if (lib?.S?.seq === seq) lib.setWay?.(way, { user: userWay.current });
    } catch {
      /* 同上 */
    }
    userWay.current = false;
  }, [way, ways, seq]);
  // 选型和中间 3D 联动（同上面装法的做法）
  const fromFramePick = useRef(false);
  const userPick = useRef(false); // 这次是在这里点的：3D 镜头飞到客房后墙看换的是哪一款（plan-library.js 的 setPick fly）
  const pickNow = useRef(pick);
  pickNow.current = pick;
  useEffect(() => {
    if (!pk || !seq) return;
    const frame = () => document.querySelector("main iframe")?.contentWindow;
    const tell = (i) => {
      try {
        const lib = frame()?.__lib;
        if (lib?.S?.seq === seq) lib.setPick?.(i);
      } catch {
        /* 3D 还没载好：等它来要（want-scale）时再同步 */
      }
    };
    const onMsg = (e) => {
      if (e.origin !== location.origin || e.source !== frame()) return;
      if (e.data?.bbx === "want-scale") tell(pickNow.current);
      if (e.data?.type === "bbx-lib-pick" && e.data.seq === seq) {
        const i = pk.opts.findIndex((o) => o.key === e.data.key);
        const v = i >= 0 ? i : Number.isInteger(e.data.pick) && pk.opts[e.data.pick] ? e.data.pick : -1;
        if (v >= 0 && v !== pickNow.current) ((fromFramePick.current = true), setPick(v));
      }
    };
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
  }, [pk, seq]);
  useEffect(() => {
    if (!pk || !seq) return;
    if (fromFramePick.current) return void (fromFramePick.current = false);
    try {
      const lib = document.querySelector("main iframe")?.contentWindow?.__lib;
      if (lib?.S?.seq === seq) lib.setPick?.(pick, { fly: userPick.current });
    } catch {
      /* 同上 */
    }
    userPick.current = false;
  }, [pick, pk, seq]);
  // 发给中间 3D 的数字：刚打开这个方案、3D 搭好来要（want-scale）时只同步数字；之后在这里改了数字才让 3D 翻到第 ⑥ 块
  const sizes = JSON.stringify(SYNC_3D.has(l) ? Object.fromEntries(bases.map((b) => [b, scaleOf(scale, b)])) : null);
  const sent = useRef(sizes);
  useEffect(() => {
    if (sizes === "null") return;
    const frame = () => document.querySelector("main iframe")?.contentWindow;
    const send = (go) => frame()?.postMessage({ bbx: "scale", scale: JSON.parse(sizes), go }, location.origin);
    send(sent.current !== sizes);
    sent.current = sizes;
    const onMsg = (e) => e.origin === location.origin && e.source === frame() && e.data?.bbx === "want-scale" && send(false);
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
  }, [sizes]);
  const card = "flex min-h-[38%] flex-1 flex-col overflow-hidden rounded-[10px] bg-white shadow-sm max-[900px]:min-h-0 max-[900px]:max-h-[60vh]"; // min-h 38%：下面「内部参考」展开时清单至少留这么高（InternalNotes.jsx）
  const head = (
    <div className="flex items-center justify-between gap-2 px-3.5 pb-2.5 pt-3.5">{/* 深浅色按钮已经在顶栏那一行，不用再给它留位置，收起按钮贴右边 */}
      <b className="text-[15px] text-zinc-900">交付清单</b>
      <span className="flex gap-1.5">
        {!share && me?.status === "user" && me.perms.canShare && <Btn onClick={() => setSharing(true)}>分享给客户</Btn>}
        {onFold && <Btn onClick={onFold}>收起 ›</Btn>}
      </span>
      {sharing && <ShareDialog l={l} scale={scale} manual={manual} way={ways ? way : undefined} pick={pk ? pick : undefined} onClose={() => setSharing(false)} />}
    </div>
  );
  // 方案目录里的原文备注（data/index-tree.json 的 notes）不在交付清单里显示（2026-11-18 用户：「交付清单里去掉这些黄色提示，只在内部参考里显示，客户就看不到了」）：
  //   交付清单客户分享页也用；原文备注改由后台「内部资料」的「原文备注/限制条件」给，只有内部账号看得到（InternalNotes.jsx）
  if (!items.length)
    return (
      <div className={card}>
        {head}
        <p className="m-0 p-3.5 text-[13px] text-zinc-500">原文未列配套设备</p>
      </div>
    );

  const valOf = (b) => scaleOf(scale, b);
  // 改了项目规模的某一项：按这一项算数量的产品，手动改过的数作废、重新按配套规则算（2026-11-11 用户：主机改成 3 台，W01P 还是手动改过的 1，没联动）。
  // 清单里照样能手动改数，下次再改项目规模时又跟着规则走
  const setBase = (b, v) => {
    setScale({ ...scale, [b]: v });
    const drop = items.filter((x) => (x.base === b || x.max?.some(([m]) => m === b)) && x.mk in manual).map((x) => x.mk);
    if (drop.length) setManual(Object.fromEntries(Object.entries(manual).filter(([k]) => !drop.includes(k))));
  };
  const bundle = items.find(item => !item.origin && item.raw?.startsWith("蒸发冷配套设备"));
  const qty = (x) => x.bundle && bundle ? manual[bundle.mk] ?? autoQty(bundle, scale) : manual[x.mk] ?? autoQty(x, scale);
  const num = (value) => <span className="w-10 text-center text-[15px] font-semibold text-zinc-900">{value}</span>;

  return (
    <div className={card}>
      {head}
      {/* 两种装法、室内温度计：切换只在 3D 底部（11-17 用户），这里一行灰字显示现在选的，不能点 */}
      {(ways || pk) && (
        <p data-ui="choice" className="mx-3.5 mb-2 mt-0 truncate text-xs text-zinc-500" title="在中间 3D 底部切换">
          {[ways && `${WAY_NO[Math.min(way, ways.length - 1)]} ${ways[Math.min(way, ways.length - 1)].name}`, pk && pk.opts[Math.min(pick, pk.opts.length - 1)]?.name].filter(Boolean).join(" · ")}
        </p>
      )}
      {/* 项目规模速算：清单卡片里再套一张浅底卡片（无描边），一行一项，左边名称（单位）、右边计数器 */}
      {bases.length > 0 && (
        <div className="mx-3.5 mb-1.5 grid gap-1 rounded-[10px] bg-zinc-100 px-3 py-2.5">
          <b className="text-[13px] font-medium text-zinc-500">项目规模</b>
          {bases.map((b) => (
            <div key={b} data-ui="scale" className="flex items-center gap-1.5 text-sm text-zinc-700">
              <span className="flex-1">
                {b}（{UNIT(b)}）
              </span>
              {share ? num(valOf(b)) : <Counter value={valOf(b)} min={1} inputClass="bg-white" onChange={(v) => setBase(b, v)} />}
            </div>
          ))}
        </div>
      )}
      <ul className="m-0 flex-1 list-none overflow-auto px-3.5 py-1">
        {items.map((x) => {
          const link = x.id && !share; // 客户分享页进不了产品页，名字和图不能点
          const Img = link ? "a" : "span";
          const count = x.indicative ? <span className="text-xs text-zinc-500">{x.indicative}</span> : share || x.bundle ? <span className="text-sm font-semibold text-zinc-700">× {qty(x)}</span> : <Counter value={qty(x)} onChange={(value) => setManual({ ...manual, [x.mk]: value })} />;
          // 两种装法清单里产品库没有的（空气开关、标准箱 / 飞奕箱、飞奕云平台、小程序）：先做没有图的文字卡，要不要补图由用户 / 主理人定
          if (x.way && !x.img)
            return (
              <li key={x.mk} data-ui="item" data-equipment={x.name} className="flex items-center gap-3 py-3">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <b className="text-base leading-snug text-zinc-900">{x.name}</b>
                  <span className="self-start rounded-[5px] bg-zinc-100 px-2 text-xs leading-relaxed text-zinc-600">{x.rule || "按项目配置"}{x.tip && `（${x.tip}）`}</span>
                </div>
                {count}
              </li>
            );
          return (
            <li key={x.mk} data-ui="item" data-equipment={x.name} className="grid grid-cols-[96px_1fr] gap-3 py-3">
              <Img className="block size-24 overflow-hidden rounded-[10px] bg-zinc-100 [a&]:hover:ring-2 [a&]:hover:ring-zinc-400" {...(link && { href: `products/?id=${encodeURIComponent(x.id)}`, title: `查看 ${x.id} 详情` })}>
                {x.img ? <img src={x.img} alt="" className="block size-full object-cover" /> : <span className="grid size-full place-items-center px-2 text-center text-xs text-zinc-500">{x.name}</span>}
              </Img>
              <div className="flex min-w-0 flex-col gap-0.5">
                {link ? (
                  <a href={`products/?id=${encodeURIComponent(x.id)}`} title={`查看 ${x.id} 详情`} className="text-base font-bold leading-snug text-zinc-900 no-underline hover:text-brand">{x.name}</a>
                ) : (
                  <b className="text-base leading-snug text-zinc-900">{x.name}</b>
                )}
                {x.origin && <span className="text-xs font-medium text-brand">{x.origin}</span>}
                <span className="self-start rounded-[5px] bg-zinc-100 px-2 text-xs leading-relaxed text-zinc-600">{x.rule || "按项目配置"}{x.tip && `（${x.tip}）`}</span>
                <div className="mt-auto flex items-center justify-end pt-1.5">
                  {count}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {selfRateOf(l) && (
        <div data-ui="benefits" className="flex flex-col items-end gap-1.5 border-t border-zinc-100 px-3.5 pb-3.5 pt-3 text-[13px] text-zinc-500">
          {Number(l) === 185 ? <span className="text-xs">原方案估算 {selfRateOf(l)} · 更换后实测核定</span> : <RateTag rate={selfRateOf(l)} />}
        </div>
      )}
    </div>
  );
}
