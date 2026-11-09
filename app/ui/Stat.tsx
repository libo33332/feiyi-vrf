// 读数：React Bits 的 CountUp，数值变化时滚动到新值。
import CountUp from "./reactbits/CountUp/CountUp";
import s from "./ui.module.css";

export default function Stat({ label, value, decimals = 0, suffix = "" }: { label: string; value: number; decimals?: number; suffix?: string }) {
  return (
    <div className={s.stat}>
      <span className={s.statLabel}>{label}</span>
      <span className={s.statValue}>
        <CountUp to={Number(value.toFixed(decimals))} decimals={decimals} duration={0.6} trigger="load" separator="," />
        {suffix && <small>{suffix}</small>}
      </span>
    </div>
  );
}
