// 卡片：React Bits 的 SpotlightCard（鼠标经过有聚光、边缘发亮），按本站浅色风格调好参数。
import type { HTMLAttributes, ReactNode } from "react";
import SpotlightCard from "./reactbits/SpotlightCard/SpotlightCard";
import s from "./ui.module.css";

type Props = HTMLAttributes<HTMLDivElement> & { children: ReactNode; flat?: boolean };

export default function Card({ children, className = "", flat, ...rest }: Props) {
  return (
    <SpotlightCard theme="light" spotlightColor="rgba(31, 101, 255, 0.16)" intensity={0.9} spotlightSize={340} borderGlow={flat ? 0 : 0.5} className={`${s.card} ${className}`} {...rest}>
      {children}
    </SpotlightCard>
  );
}
