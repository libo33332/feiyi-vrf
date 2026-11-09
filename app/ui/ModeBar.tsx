// 方案按钮：编号 + 方案名 + 卖给谁。
import type { Solution } from "../data/catalog";
import { BUYER_SHORT, buyers } from "../data/catalog";
import s from "./ui.module.css";

export default function ModeBar({ solutions, mode, onChange }: { solutions: Solution[]; mode: number; onChange: (mode: number) => void }) {
  return (
    <div className={s.modeBar} role="tablist" aria-label="方案">
      {solutions.map((sol, i) => (
        <button key={sol.name} type="button" role="tab" aria-selected={mode === i + 1} className={s.mode} onClick={() => onChange(i + 1)}>
          <span className={s.modeNo}>{String(i + 1).padStart(2, "0")}</span>
          <span className={s.modeName}>{sol.name}</span>
          <span className={s.modeTargets}>
            {sol.targets.map((t) => (
              <span key={t} title={buyers[t]}>
                {BUYER_SHORT[t] ?? t}
              </span>
            ))}
          </span>
        </button>
      ))}
    </div>
  );
}
