// React Bits Pro「AI Chat 5」区块（Chat that asks approval before actions），源码是你 React Bits Pro 账号给的授权副本，
// 从 TSX 改成 JSX 接进首页的 AI 找方案对话：样式常量、平滑流式文字、贴底滚动、上下渐隐、「跳到最新」、输入框都照原样；
// 原来「需要批准」的面板改成「推荐方案」面板（主按钮进 3D 方案、次按钮换一个），工具行改成「理解为」的标签。
// 流式文字按中文改了一处：原版按空格断词，中文没有空格，改成没有空格时逐字显示。主题色 --rb-accent 用品牌蓝。
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowDown02Icon, ArrowRight01Icon, ArrowUp02Icon, Tick02Icon, Add01Icon } from "@hugeicons/core-free-icons";
import { NODE, SCHEMES, rateOf } from "./model.js";

const cx = (...c) => c.filter(Boolean).join(" ");

const canvas = "bg-white dark:bg-neutral-950";
const text1 = "text-neutral-900 dark:text-neutral-100";
const text2 = "text-neutral-900/80 dark:text-neutral-100/80";
const text3 = "text-neutral-900/66 dark:text-neutral-100/66";
const typeHeadingXs = "text-[16px]/[20px] font-[450] tracking-[-0.015em]";
const typeBody = "text-[14px]/[20px] font-normal";
const typeBodySm = "text-[13px]/[18px] font-normal";
const primaryButton =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap select-none transition-[color,background-color,border-color,box-shadow,outline-color,scale,filter] duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.98] active:duration-[60ms] motion-reduce:active:scale-100 disabled:cursor-not-allowed aria-busy:cursor-progress focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rb-accent,oklch(20.5%_0_0))] dark:focus-visible:outline-[var(--rb-accent,oklch(100%_0_0))] bg-[linear-gradient(180deg,color-mix(in_oklab,var(--rb-accent,oklch(20.5%_0_0))_84%,white),color-mix(in_oklab,var(--rb-accent,oklch(20.5%_0_0))_94%,black))] text-[var(--rb-accent-fg,oklch(100%_0_0))] shadow-[inset_0_2px_0_-1px_rgb(255_255_255/0.2),inset_0_-2px_0_-1px_rgb(0_0_0/0.3),inset_0_0_0_1px_color-mix(in_oklab,var(--rb-accent,oklch(20.5%_0_0))_88%,black),0_1px_1px_rgb(0_0_0/0.22),0_2px_5px_-2px_rgb(0_0_0/0.3)] hover:not-disabled:brightness-110 active:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--rb-accent,oklch(20.5%_0_0))_88%,black),inset_0_1px_2px_rgb(0_0_0/0.42)] disabled:opacity-40 disabled:shadow-none dark:bg-[linear-gradient(180deg,color-mix(in_oklab,var(--rb-accent,oklch(100%_0_0))_84%,white),color-mix(in_oklab,var(--rb-accent,oklch(100%_0_0))_94%,black))] dark:text-[var(--rb-accent-fg,oklch(20.5%_0_0))] dark:shadow-[inset_0_2px_0_-1px_rgb(255_255_255/0.2),inset_0_-2px_0_-1px_rgb(0_0_0/0.3),inset_0_0_0_1px_color-mix(in_oklab,var(--rb-accent,oklch(100%_0_0))_88%,black),0_1px_1px_rgb(0_0_0/0.66),0_2px_5px_-2px_rgb(0_0_0/0.9)] dark:active:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--rb-accent,oklch(100%_0_0))_88%,black),inset_0_1px_2px_rgb(0_0_0/0.42)] dark:disabled:shadow-none";
const secondaryButton =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap select-none transition-[color,background-color,border-color,box-shadow,outline-color,scale,filter] duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.98] active:duration-[60ms] motion-reduce:active:scale-100 disabled:cursor-not-allowed aria-busy:cursor-progress focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rb-accent,oklch(20.5%_0_0))] dark:focus-visible:outline-[var(--rb-accent,oklch(100%_0_0))] border border-neutral-900/12 bg-white text-neutral-900 shadow-[0_1px_2px_-1px_rgb(0_0_0/0.12)] hover:not-disabled:border-neutral-900/32 hover:not-disabled:bg-linear-to-b hover:not-disabled:from-neutral-900/3 hover:not-disabled:to-neutral-900/3 active:shadow-[inset_0_1px_2px_rgb(0_0_0/0.12)] disabled:border-neutral-900/8 disabled:text-neutral-900/40 disabled:shadow-none dark:border-neutral-100/14 dark:bg-neutral-900 dark:text-neutral-100 dark:shadow-[0_1px_2px_-1px_rgb(0_0_0/0.36)] dark:hover:not-disabled:border-neutral-100/32 dark:hover:not-disabled:from-neutral-100/3 dark:hover:not-disabled:to-neutral-100/3 dark:active:shadow-[inset_0_1px_2px_rgb(0_0_0/0.4)] dark:disabled:border-neutral-100/8 dark:disabled:text-neutral-100/40";
const ghostButton =
  "relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap select-none transition-[color,background-color,border-color,box-shadow,outline-color,scale,filter] duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.98] active:duration-[60ms] motion-reduce:active:scale-100 disabled:cursor-not-allowed aria-busy:cursor-progress focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rb-accent,oklch(20.5%_0_0))] dark:focus-visible:outline-[var(--rb-accent,oklch(100%_0_0))] bg-transparent text-neutral-900 hover:not-disabled:bg-neutral-900/5 active:bg-neutral-900/8 aria-pressed:bg-neutral-900/9 disabled:text-neutral-900/40 dark:text-neutral-100 dark:hover:not-disabled:bg-neutral-100/5 dark:active:bg-neutral-100/8 dark:aria-pressed:bg-neutral-100/9 dark:disabled:text-neutral-100/40";
const buttonSm = "h-7 gap-1.5 rounded-[var(--rb-r-sm,6px)] px-3 text-[14px]/[16px] font-[450]";
const buttonMd = "h-8 gap-2 rounded-[var(--rb-r-sm,6px)] px-4 text-[14px]/[16px] font-[450]";
const iconButtonSm = "size-7 rounded-[var(--rb-r-sm,6px)]";
const panel =
  "relative flex min-w-0 flex-col overflow-hidden rounded-[var(--rb-r-lg,10px)] border border-neutral-900/10 dark:border-neutral-100/14 bg-neutral-50 text-neutral-900 dark:text-neutral-100 dark:bg-neutral-900";
const panelHead = "flex min-h-10 min-w-0 shrink-0 items-center gap-2 px-4 has-[button]:pe-2";
const panelBody =
  "mx-1 mb-1 flex min-w-0 flex-col overflow-hidden rounded-[var(--rb-r-sm,6px)] border border-neutral-900/8 bg-white [&:has(+*)]:mb-0 dark:border-neutral-100/8 dark:bg-neutral-950";
const panelFoot =
  "flex min-h-11 min-w-0 items-center gap-2 px-4 py-2 text-[13px]/[18px] text-neutral-900/66 dark:text-neutral-100/66 has-[button]:justify-end has-[button]:pe-2";
const disclosureCaret =
  "shrink-0 text-neutral-900/66 dark:text-neutral-100/66 transition-transform duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none group-aria-expanded:rotate-90";
const userBubble =
  "w-fit max-w-full rounded-[var(--rb-r-lg,10px)] border border-neutral-900/10 dark:border-neutral-100/14 bg-white dark:bg-neutral-900 px-3.5 py-2 text-[14px]/[20px] whitespace-pre-wrap text-neutral-900 dark:text-neutral-100 [overflow-wrap:anywhere]";
const prose = "flex min-w-0 flex-col gap-3 text-[14px]/[20px] text-neutral-900 dark:text-neutral-100 [overflow-wrap:anywhere]";
const toolRow =
  "group -mx-2 flex min-h-8 max-w-[calc(100%+16px)] min-w-0 cursor-pointer items-center gap-2 self-start rounded-[var(--rb-r-sm,6px)] px-2 text-left text-[13px]/[18px] text-neutral-900/80 dark:text-neutral-100/80 transition-[background-color] duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] hover:bg-neutral-900/5 active:bg-neutral-900/8 dark:hover:bg-neutral-100/5 dark:active:bg-neutral-100/8 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--rb-accent,oklch(20.5%_0_0))] dark:focus-visible:outline-[var(--rb-accent,oklch(100%_0_0))]";
const stepGlyph = "flex size-4 shrink-0 items-center justify-center";
const toolLabel = "shrink-0 text-neutral-900/80 dark:text-neutral-100/80";
const toolEnd = "ms-auto flex shrink-0 items-center gap-2 whitespace-nowrap tabular-nums text-neutral-900/66 dark:text-neutral-100/66";
const toolWell = "flex min-w-0 flex-col gap-3 rounded-[var(--rb-r-sm,6px)] bg-neutral-900/5 px-3 py-2 dark:bg-neutral-100/5";
const approvalQuestion = "min-w-0 py-2 text-[14px]/[16px] font-[450] text-neutral-900 dark:text-neutral-100";
const composer =
  "relative flex w-full min-w-0 flex-col rounded-[var(--rb-r-lg,10px)] border border-neutral-900/12 bg-white text-neutral-900 dark:text-neutral-100 shadow-[0_1px_2px_-1px_rgb(0_0_0/0.12)] transition-[border-color,box-shadow] duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] hover:not-focus-within:border-neutral-900/32 focus-within:border-[var(--rb-accent,oklch(20.5%_0_0))] focus-within:ring-3 focus-within:ring-neutral-900/8 dark:border-neutral-100/14 dark:bg-neutral-900 dark:shadow-[0_1px_2px_-1px_rgb(0_0_0/0.36)] dark:hover:not-focus-within:border-neutral-100/32 dark:focus-within:border-[var(--rb-accent,oklch(100%_0_0))] dark:focus-within:ring-neutral-100/8";
const composerInput =
  "max-h-40 min-h-5 min-w-0 flex-auto resize-none bg-transparent px-1.5 py-1 field-sizing-content text-[14px]/[20px] text-neutral-900 dark:text-neutral-100 outline-none placeholder:text-neutral-900/66 dark:placeholder:text-neutral-100/66";
const fadeTop = "bg-linear-to-b from-white to-transparent transition-opacity duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] dark:from-neutral-950";
const fadeBottom = "bg-linear-to-t from-white to-transparent transition-opacity duration-[120ms] ease-[cubic-bezier(0.2,0,0,1)] dark:from-neutral-950";
const metaText = cx(typeBodySm, text3);

const CATCH_UP_MS = 180;
const FLOOR_CPS = 45;

// 原版按空格断词；中文没有空格时直接按字切
function lastWordBoundary(source, cut) {
  if (cut >= source.length) return source.length;
  const i = source.lastIndexOf(" ", cut);
  return i === -1 ? cut : i;
}

function useSmoothedText() {
  const [text, setText] = useState("");
  const [done, setDone] = useState(false);
  const targetRef = useRef("");
  const shownRef = useRef(0);
  const endedRef = useRef(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const target = targetRef.current;
      const behind = target.length - shownRef.current;
      if (behind > 0) {
        shownRef.current = reduceMotion
          ? target.length
          : Math.min(target.length, shownRef.current + behind * (1 - Math.exp(-dt / CATCH_UP_MS)) + (FLOOR_CPS * dt) / 1000);
        const cut = Math.floor(shownRef.current);
        const finished = endedRef.current && cut >= target.length;
        const safe = finished ? target.length : lastWordBoundary(target, cut);
        setText(target.slice(0, safe));
        if (finished) setDone(true);
      } else if (endedRef.current && behind === 0 && target.length) setDone(true);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduceMotion]);

  const push = useCallback((chunk) => {
    targetRef.current += chunk;
  }, []);
  const end = useCallback(() => {
    endedRef.current = true;
  }, []);
  const reset = useCallback(() => {
    targetRef.current = "";
    shownRef.current = 0;
    endedRef.current = false;
    setText("");
    setDone(false);
  }, []);
  return { text, done, push, end, reset };
}

function useScrollFade() {
  const ref = useRef(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const { scrollTop, scrollHeight, clientHeight } = el;
    setEdges({ start: scrollTop > 1, end: Math.ceil(scrollTop + clientHeight) < scrollHeight - 1 });
  }, []);
  useEffect(() => {
    update();
    const el = ref.current;
    const view = el?.ownerDocument.defaultView;
    if (!el || !view?.ResizeObserver) return;
    const observer = new view.ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [update]);
  return { ref, edges, onScroll: update };
}

function useStickToBottom(scrollRef) {
  const stickRef = useRef(true);
  const [showJump, setShowJump] = useState(false);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const sync = () => {
      const overflowing = el.scrollHeight - el.clientHeight > 1;
      const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
      const atBottom = !overflowing || distance < 24;
      stickRef.current = atBottom;
      setShowJump(overflowing && !atBottom);
    };
    const onIntent = (e) => {
      const up = "deltaY" in e ? e.deltaY < 0 : true;
      if (!up) return;
      if (el.scrollHeight - el.clientHeight > 1 && el.scrollTop > 0) stickRef.current = false;
    };
    const observer = new ResizeObserver(() => {
      if (stickRef.current) el.scrollTop = el.scrollHeight;
      sync();
    });
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    el.addEventListener("wheel", onIntent, { passive: true });
    el.addEventListener("touchmove", onIntent, { passive: true });
    el.addEventListener("scroll", sync, { passive: true });
    el.scrollTop = el.scrollHeight;
    sync();
    return () => {
      observer.disconnect();
      el.removeEventListener("wheel", onIntent);
      el.removeEventListener("touchmove", onIntent);
      el.removeEventListener("scroll", sync);
    };
  }, [scrollRef]);
  const jumpToLatest = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    stickRef.current = true;
    setShowJump(false);
    el.scrollTop = el.scrollHeight;
  }, [scrollRef]);
  return { showJump, jumpToLatest };
}

// 「理解为」：照原版的工具行，点开看 AI 把这句话读成了哪些标签
function UnderstoodRow({ std, byAI }) {
  const [open, setOpen] = useState(false);
  const tags = [...std.systems.filter((x) => !std.tags.includes("系统 · " + x)).map((x) => "类型 · " + x), ...std.tags, ...std.models.map((m) => "型号 · " + m.toUpperCase()), ...(std.saving ? ["目标 · 节能"] : [])];
  if (!tags.length) return null;
  return (
    <div>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className={cx(toolRow, "w-[calc(100%+16px)]")}>
        <span className={stepGlyph}>
          <HugeiconsIcon icon={ArrowRight01Icon} size={12} strokeWidth={1.8} aria-hidden="true" className={disclosureCaret} />
        </span>
        <span className={toolLabel}>{byAI ? "AI 理解了你的需求" : "按关键词理解了你的需求"}</span>
        <span className={cx(text3, "min-w-14")}>完成</span>
        <span className={toolEnd}>{tags.length} 个条件</span>
      </button>
      {open && (
        <div className={cx(toolWell, "mt-2 flex-row flex-wrap gap-1.5")}>
          {tags.map((t) => (
            <span key={t} className={cx(typeBodySm, text2, "rounded-full bg-white px-2 py-0.5 ring-1 ring-neutral-900/10 dark:bg-neutral-950 dark:ring-neutral-100/14")}>{t}</span>
          ))}
        </div>
      )}
    </div>
  );
}

// 推荐方案面板：照原版「需要批准」面板，主按钮进 3D 方案和配置清单，次按钮让 AI 换一个
function SchemePanel({ r, onOpen, onAnother }) {
  const rate = rateOf(r.l);
  return (
    <div className={panel} data-ui="hit-panel">
      <div className={panelHead}>
        <p className={approvalQuestion}>推荐方案</p>
        {rate && <span className="ms-auto rounded bg-[var(--rb-accent)] px-2 text-[12px]/[20px] font-semibold text-white">节能率 {rate}</span>}
      </div>
      <div className={cx(panelBody, "px-3 py-3")}>
        <p className={cx(typeHeadingXs, text1)}>{NODE[r.l].t}</p>
        {/* 配套产品：缩略图 + 型号，产品库里有的点进详情页 */}
        {(SCHEMES[r.l]?.devices || []).length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {SCHEMES[r.l].devices.map((d, i) => {
              const Tag = d.id ? "a" : "span";
              return (
                <Tag key={i} {...(d.id && { href: `products/?id=${encodeURIComponent(d.id)}`, title: `查看 ${d.id} 详情` })} className="flex items-center gap-2 rounded-[var(--rb-r-sm,6px)] bg-neutral-900/5 py-1 pe-2.5 ps-1 text-inherit no-underline dark:bg-neutral-100/5">
                  <span className="block size-8 shrink-0 overflow-hidden rounded-[4px] bg-neutral-900/5 dark:bg-neutral-100/10">{d.img && <img src={d.img} alt="" className="block size-full object-cover" />}</span>
                  <span className={cx(typeBodySm, text2)}>{d.name}</span>
                </Tag>
              );
            })}
          </div>
        )}
      </div>
      <div className={panelFoot}>
        <button type="button" onClick={onAnother} className={cx(secondaryButton, buttonSm)}>换一个</button>
        <button type="button" data-ui="hit" onClick={() => onOpen(r.l)} className={cx(primaryButton, buttonSm)}>查看 3D 方案</button>
      </div>
    </div>
  );
}
function OtherSchemes({ list, onOpen }) {
  return (
    <div className="flex flex-col">
      <p className={cx(metaText, "mb-1")}>其他相近的方案</p>
      {list.map((r) => (
        <button key={r.l} type="button" onClick={() => onOpen(r.l)} className={cx(toolRow, "w-[calc(100%+16px)]")}>
          <span className={stepGlyph}>
            <HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={1.8} aria-hidden="true" className={text3} />
          </span>
          <span className={cx(toolLabel, "truncate")}>{NODE[r.l].t}</span>
          {rateOf(r.l) && <span className={toolEnd}>节能率 {rateOf(r.l)}</span>}
        </button>
      ))}
    </div>
  );
}

// msgs：{ role: "user" | "assistant", text, options?, result?, std?, byAI? }；busy：AI 正在想
export default function AiChat5({ msgs, busy, onSend, onReset, onOpen }) {
  const reduced = useReducedMotion();
  const [value, setValue] = useState("");
  const { text: streamText, done, push, end, reset } = useSmoothedText();
  const { ref: transcriptRef, edges: transcriptEdges, onScroll: onTranscriptScroll } = useScrollFade();
  const { showJump, jumpToLatest } = useStickToBottom(transcriptRef);
  const textareaRef = useRef(null);
  const transportRef = useRef(null);

  // 最新一条 AI 回复按 1～3 个字一块推进平滑流式（同原版的 transport）
  const last = msgs.length - 1;
  const live = msgs[last]?.role === "assistant" ? msgs[last] : null;
  const liveKey = live ? last + live.text : "";
  useEffect(() => {
    if (!live) return;
    reset();
    if (reduced) {
      push(live.text);
      end();
      return;
    }
    const chunks = live.text.match(/[\s\S]{1,2}/g) ?? [];
    let i = 0;
    transportRef.current = window.setInterval(() => {
      const n = 1 + Math.floor(Math.random() * 3);
      push(chunks.slice(i, i + n).join(""));
      i += n;
      if (i >= chunks.length) {
        end();
        window.clearInterval(transportRef.current);
        transportRef.current = null;
      }
    }, 90);
    return () => transportRef.current && window.clearInterval(transportRef.current);
  }, [liveKey, reduced]);
  const streaming = !!live && !done;

  const autosize = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };
  const send = (t) => {
    if (!t.trim() || busy) return;
    onSend(t);
    setValue("");
    requestAnimationFrame(autosize);
  };
  const handleStop = () => {
    if (transportRef.current) window.clearInterval(transportRef.current), (transportRef.current = null);
    push(live.text.slice(streamText.length)); // 停止：把剩下的一次显示完
    end();
  };

  return (
    <div className={cx(canvas, text1, "relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden [--rb-accent:var(--color-brand)] [--rb-accent-fg:#fff] dark:[--rb-accent-fg:#fff]")}>
      <header className="shrink-0">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-3 px-4 pe-14 sm:px-6 sm:pe-14">
          <h1 className={typeHeadingXs}>AI 找方案</h1>
          <span className={cx(metaText, "flex items-center gap-3")}>
            <span>飞奕方案顾问</span>
            <button type="button" onClick={onReset} className={cx(ghostButton, buttonSm)}>
              <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={1.8} aria-hidden="true" />
              新对话
            </button>
          </span>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div ref={transcriptRef} onScroll={onTranscriptScroll} className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col overflow-y-auto overscroll-contain [overflow-anchor:none]">
          <div className="mt-auto flex w-full flex-col gap-6 px-4 py-6 sm:px-6">
            {msgs.map((m, i) => {
              if (m.role === "user")
                return (
                  <div key={i} className="flex">
                    <div className="ml-auto max-w-[85%]">
                      <div className={userBubble}>{m.text}</div>
                    </div>
                  </div>
                );
              const isLive = i === last;
              const shown = isLive && streaming ? streamText : m.text;
              const settled = !isLive || done;
              return (
                <div key={i} className="flex flex-col gap-3">
                  {m.std && settled && <UnderstoodRow std={m.std} byAI={m.byAI} />}
                  <p className={cx(prose, "max-w-prose")}>{shown}</p>
                  {settled && isLive && m.options?.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {m.options.map((o) => (
                        <button key={o} type="button" onClick={() => send(o)} className={cx(secondaryButton, buttonSm)}>{o}</button>
                      ))}
                    </div>
                  )}
                  {settled && m.result && (
                    <>
                      <SchemePanel r={m.result[0]} onOpen={onOpen} onAnother={() => send("换一个方案")} />
                      {m.result.length > 1 && <OtherSchemes list={m.result.slice(1)} onOpen={onOpen} />}
                    </>
                  )}
                </div>
              );
            })}
            {busy && <p className={cx(prose, text3, "animate-pulse")}>正在理解你的需求…</p>}
          </div>
        </div>

        <div aria-hidden="true" className={cx(fadeTop, "pointer-events-none absolute inset-x-0 top-0 h-8", transcriptEdges.start ? "opacity-100" : "opacity-0")} />
        <div aria-hidden="true" className={cx(fadeBottom, "pointer-events-none absolute inset-x-0 bottom-0 h-8", transcriptEdges.end ? "opacity-100" : "opacity-0")} />

        {showJump && (
          <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2">
            <motion.button type="button" onClick={jumpToLatest} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }} className={cx(secondaryButton, buttonMd)}>
              <HugeiconsIcon icon={ArrowDown02Icon} size={16} strokeWidth={1.8} aria-hidden="true" />
              回到最新
            </motion.button>
          </div>
        )}
      </div>

      <div className="shrink-0">
        <div className="mx-auto w-full max-w-3xl px-4 pb-4 sm:px-6">
          <div className={cx(composer, "p-2")}>
            <textarea
              ref={textareaRef}
              rows={1}
              value={value}
              onChange={(e) => (setValue(e.target.value), autosize())}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send(value);
                }
              }}
              placeholder="继续补充，或回答上面的问题"
              className={composerInput}
            />
            <div className="flex items-center gap-1 pt-1">
              <div className="ml-auto flex items-center gap-1">
                {streaming ? (
                  <button type="button" onClick={handleStop} key="stop" aria-label="停止" className={cx(primaryButton, iconButtonSm)}>
                    <span aria-hidden="true" className="size-2.5 rounded-[1px] bg-current" />
                  </button>
                ) : (
                  <button type="button" onClick={() => send(value)} key="send" aria-label="发送" disabled={value.trim().length === 0 || busy} className={cx(primaryButton, iconButtonSm)}>
                    <HugeiconsIcon icon={ArrowUp02Icon} size={16} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
