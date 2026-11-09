// 入场动画：React Bits 的 AnimatedContent。包住一组卡片时，子元素依次浮现。
import type { ReactNode } from "react";
import AnimatedContent from "./reactbits/AnimatedContent/AnimatedContent";

export default function Reveal({ children, className, stagger = 0.04 }: { children: ReactNode; className?: string; stagger?: number }) {
  return (
    <AnimatedContent className={className} distance={24} duration={0.6} ease="power3.out" stagger={stagger} trigger="mount" once>
      {children}
    </AnimatedContent>
  );
}
