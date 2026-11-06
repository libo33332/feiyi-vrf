// 已迁到新写法的场景：三维挂在左边大画布，界面用公共组件（方案按钮、产品卡片、滑块、读数、图例）。
import { useEffect, useRef, useState } from "react";
import type { SceneEntry } from "../data/catalog";
import Card from "../ui/Card";
import Legend from "../ui/Legend";
import ModeBar from "../ui/ModeBar";
import ProductStrip from "../ui/ProductStrip";
import Slider from "../ui/Slider";
import Stat from "../ui/Stat";
import type { NativeScene, SceneApi, SceneReading } from "./contract";
import s from "../pages/pages.module.css";

export default function NativeSceneView({ entry, scene, mode, onMode }: { entry: SceneEntry; scene: NativeScene; mode: number; onMode: (m: number) => void }) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<SceneApi | null>(null);
  const [inputs, setInputs] = useState(() => Object.fromEntries(scene.inputs.map((i) => [i.key, i.value])));
  const [readings, setReadings] = useState<SceneReading[]>([]);
  const [labels, setLabels] = useState(true);
  const initial = useRef({ mode, inputs });

  // 只在场景换了的时候重新挂；方案、滑块的变化走 api，不重建三维
  useEffect(() => {
    if (!host.current) return;
    const handle = scene.mount(host.current, { ...initial.current, onReadings: setReadings });
    api.current = handle;
    return () => {
      handle.dispose();
      api.current = null;
    };
  }, [scene]);
  useEffect(() => api.current?.setMode(mode), [mode]);
  useEffect(() => api.current?.setInputs(inputs), [inputs]);
  useEffect(() => api.current?.setLabels(labels), [labels]);

  const sol = entry.solutions[mode - 1];
  return (
    <div className={s.native}>
      <div ref={host} className={s.nativeStage} />
      <div className={s.nativeTools}>
        <button type="button" aria-pressed={labels} onClick={() => setLabels(!labels)}>
          标注：{labels ? "开" : "关"}
        </button>
        <button type="button" onClick={() => api.current?.resetView()}>
          回到默认视角
        </button>
      </div>
      <Card className={s.nativePanel}>
        <ModeBar solutions={entry.solutions} mode={mode} onChange={onMode} />
        {sol && <ProductStrip ids={sol.products} onPick={(id) => api.current?.focus(id)} />}
        <div className={s.nativeRow}>
          {scene.inputs.map((i) => (
            <Slider key={i.key} label={i.label} min={i.min} max={i.max} step={i.step} unit={i.unit} value={inputs[i.key]} onChange={(v) => setInputs((x) => ({ ...x, [i.key]: v }))} />
          ))}
          <div className={s.stats}>
            {readings.map((r) => (
              <Stat key={r.key} label={r.label} value={r.value} decimals={r.decimals} suffix={r.suffix} />
            ))}
          </div>
        </div>
        <Legend items={scene.legend} />
      </Card>
    </div>
  );
}
