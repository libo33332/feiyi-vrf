// 客户类型筛选：全部 / 工程总包 / 节能分包 ……
import { BUYER_SHORT, buyers } from "../data/catalog";
import s from "./ui.module.css";

export default function BuyerFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const options = [["", "全部"], ...Object.entries(BUYER_SHORT)];
  return (
    <div className={s.filter} role="radiogroup" aria-label="按客户类型筛选">
      {options.map(([k, label]) => (
        <button key={k} type="button" role="radio" aria-checked={value === k} title={k ? buyers[k] : undefined} onClick={() => onChange(k)}>
          {label}
        </button>
      ))}
    </div>
  );
}
