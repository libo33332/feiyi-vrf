// 首页几处共用的小部件（Tailwind 写法）：描边小按钮、− 数字 + 计数器、蓝底节能率标签
export const Btn = ({ className = "", ...p }) => (
  <button type="button" className={"rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[13px] text-slate-700 hover:bg-slate-100 cursor-pointer " + className} {...p} />
);

export function Counter({ value, min = 0, onChange, inputClass = "bg-slate-100" }) {
  const set = (v) => onChange(Math.max(min, Math.round(+v || 0)));
  const step = "h-7.5 w-6 text-lg text-slate-700 hover:text-black cursor-pointer";
  return (
    <div className="flex items-center gap-1">
      <button type="button" className={step} onClick={() => set(value - 1)}>−</button>
      <input type="number" min={min} value={value} onChange={(e) => set(e.target.value)} className={"h-7.5 w-10 rounded-md text-center text-[15px] outline-none " + inputClass} />
      <button type="button" className={step} onClick={() => set(value + 1)}>+</button>
    </div>
  );
}

export const RateTag = ({ rate, className = "" }) => (
  <span className={"rounded-md bg-brand px-2.5 py-0.5 text-sm font-semibold text-white " + className}>节能率 {rate}</span>
);
