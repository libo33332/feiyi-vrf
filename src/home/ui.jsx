import { useEffect, useState } from "react";
// 首页几处共用的小部件（Tailwind 写法）：描边小按钮、− 数字 + 计数器、蓝底节能率标签
export const Btn = ({ className = "", ...p }) => (
  <button type="button" className={"rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] text-slate-700 hover:bg-slate-100 cursor-pointer " + className} {...p} />
);

export function Counter({ value, min = 0, max, onChange, inputClass = "bg-slate-100" }) {
  const set = (v) => onChange(Math.max(min, Math.min(max ?? Infinity, Math.round(+v || 0))));
  const step = "h-7.5 w-6 text-lg text-slate-700 hover:text-black cursor-pointer";
  return (
    <div className="flex items-center gap-1">
      <button type="button" className={step + " disabled:opacity-30"} disabled={value <= min} onClick={() => set(value - 1)}>−</button>
      <input type="number" min={min} max={max} value={value} onChange={(e) => set(e.target.value)} className={"h-7.5 w-10 rounded-md text-center text-[15px] outline-none " + inputClass} />
      <button type="button" className={step + " disabled:opacity-30"} disabled={max != null && value >= max} onClick={() => set(value + 1)}>+</button>
    </div>
  );
}

export const RateTag = ({ rate, className = "" }) => (
  <span className={"rounded-md bg-brand px-2.5 py-0.5 text-sm font-semibold text-[#fff] " + className}>节能率 {rate}</span>
);

// 页面右上角的深色 / 浅色切换按钮
export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const flip = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.theme = next ? "dark" : "light";
    } catch {}
    setDark(next);
  };
  return (
    <button type="button" onClick={flip} title={dark ? "切换到浅色模式" : "切换到深色模式"} className="fixed right-4 top-4 z-30 grid size-9 cursor-pointer place-items-center rounded-full bg-white text-zinc-700 shadow-md ring-1 ring-zinc-200 hover:text-brand">
      {dark ? (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
      ) : (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
      )}
    </button>
  );
}

// 当前是不是深色模式（html 上的 dark 类变了就跟着变），给需要按主题换参数的组件用，比如对话页的波浪背景
export function useDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  useEffect(() => {
    const ob = new MutationObserver(() => setDark(document.documentElement.classList.contains("dark")));
    ob.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => ob.disconnect();
  }, []);
  return dark;
}
