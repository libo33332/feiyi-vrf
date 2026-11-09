// 中间：选中方案的 3D 场景（没做 3D 的是空状态），方案名和节能率压在左上角；配置清单在页面右栏（Cart.jsx）
import SceneFrame from "./SceneFrame.jsx";
import { rateOf } from "./model.js";
import { RateTag } from "./ui.jsx";

const Title = ({ n, wide }) => {
  const rate = rateOf(n.l);
  return (
    <h2 data-ui="title" className={"pointer-events-none absolute left-6 top-[18px] z-[2] m-0 text-left text-[32px] font-bold leading-tight text-zinc-900 " + (wide ? "right-5.5" : "right-[340px]")}>
      {n.t}
      {rate && <RateTag rate={rate} className="mt-2 table" />}
    </h2>
  );
};

export function SolutionView({ n, scene }) {
  if (!scene)
    return (
      <div className="relative flex min-h-[420px] flex-[1_0_360px] flex-col items-center justify-center gap-2 text-center">
        <Title n={n} wide />
        <svg viewBox="0 0 64 64" width="56" height="56" fill="none" stroke="#c3cad6" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M32 6 56 19v26L32 58 8 45V19z" />
          <path d="M8 19l24 13 24-13M32 32v26" strokeDasharray="4 4" />
        </svg>
        <b className="text-base font-semibold text-zinc-900">暂无 3D 场景</b>
      </div>
    );
  return (
    <div className="relative flex flex-[1_0_360px] overflow-hidden">
      <Title n={n} />
      <SceneFrame slug={scene.slug} mode={scene.mode} />
    </div>
  );
}
