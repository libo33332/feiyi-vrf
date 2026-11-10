// 在 React 组件里挂一个三维舞台：组件出现时创建，组件消失时整套释放。
// 用法：const host = useStage((stage) => { ...搭场景...; return () => { ...额外清理... }; }, [依赖]);  <div ref={host} />
import { useEffect, useRef, type DependencyList } from "react";
import { createStage, type Stage, type StageOptions } from "./stage";

export function useStage(setup: (stage: Stage) => void | (() => void), deps: DependencyList, options?: StageOptions) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!host.current) return;
    const stage = createStage(host.current, options);
    const cleanup = setup(stage);
    return () => {
      cleanup?.();
      stage.dispose();
    };
    // setup / options 每次渲染都是新函数，只按调用方给的 deps 重建
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return host;
}
