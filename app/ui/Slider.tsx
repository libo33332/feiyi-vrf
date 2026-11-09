// 调节滑块：React Bits 的 ElasticSlider（拖到头有弹性），左边标题、右边读数。
import ElasticSlider from "./reactbits/ElasticSlider/ElasticSlider";
import s from "./ui.module.css";

interface Props {
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  value: number;
  onChange: (value: number) => void;
}

export default function Slider({ label, min, max, step, unit, value, onChange }: Props) {
  return (
    <label className={s.slider}>
      <span className={s.sliderLabel}>
        {label}
        <b>
          {value}
          {unit}
        </b>
      </span>
      <ElasticSlider
        value={value}
        startingValue={min}
        maxValue={max}
        isStepped
        stepSize={step}
        onChange={(v) => onChange(Math.round(v / step) * step)}
        valuePosition="none"
        leftIcon={<span className={s.sliderEnd}>{min}</span>}
        rightIcon={<span className={s.sliderEnd}>{max}</span>}
        rangeColor="var(--c-accent)"
        trackColor="var(--c-line)"
        ariaLabel={label}
      />
    </label>
  );
}
