// 中间：选中方案的 3D 场景（没做 3D 的是空状态），方案名和节能率压在左上角；配置清单在页面右栏（Cart.jsx）
import SceneFrame from "./SceneFrame.jsx";
import { rateOf } from "./model.js";
import { RateTag } from "./ui.jsx";

// 方案名上面一行「‹ 全部方案」回到方案库的卡片列表
const Title = ({ n, wide, onBack }) => {
  const rate = rateOf(n.l);
  return (
    <h2 data-ui="title" className={"pointer-events-none absolute left-6 top-[14px] z-[2] m-0 text-left text-[32px] font-bold leading-tight text-zinc-900 " + (wide ? "right-5.5" : "right-[340px]")}>
      <button type="button" onClick={onBack} className="pointer-events-auto mb-1 flex cursor-pointer items-center gap-1 rounded-md py-0.5 pe-2 text-sm font-medium text-zinc-500 hover:text-zinc-900">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
        全部方案
      </button>
      {n.t}
      {rate && <RateTag rate={rate} className="mt-2 table" />}
    </h2>
  );
};

export function SolutionView({ n, scene, onBack }) {
  if (!scene)
    return (
      <div className="relative flex min-h-[420px] flex-[1_0_360px] flex-col items-center justify-center gap-2 text-center">
        <Title n={n} wide onBack={onBack} />
        <svg viewBox="0 0 64 64" width="56" height="56" fill="none" stroke="#c3cad6" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M32 6 56 19v26L32 58 8 45V19z" />
          <path d="M8 19l24 13 24-13M32 32v26" strokeDasharray="4 4" />
        </svg>
        <b className="text-base font-semibold text-zinc-900">暂无 3D 场景</b>
      </div>
    );
  return (
    <div className="relative flex flex-[1_0_360px] overflow-hidden">
      <Title n={n} onBack={onBack} />
      <SceneFrame slug={scene.slug} mode={scene.mode} />
    </div>
  );
}
