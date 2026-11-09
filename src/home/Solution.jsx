// 右边：选中方案的 3D 场景（没做 3D 的是空状态），方案名和节能率压在左上角、配置清单在页面右栏（Cart.jsx）
import SceneFrame from "./SceneFrame.jsx";
import { rateOf } from "./model.js";

const Title = ({ n }) => {
  const rate = rateOf(n.l);
  return (
    <h2 className="sx-over">
      {n.t}
      {rate && <span className="sx-rate">节能率 {rate}</span>}
    </h2>
  );
};

export function SolutionView({ n, scene }) {
  if (!scene)
    return (
      <div className="sx-blank">
        <Title n={n} />
        <svg viewBox="0 0 64 64" width="56" height="56" fill="none" stroke="#c3cad6" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M32 6 56 19v26L32 58 8 45V19z" />
          <path d="M8 19l24 13 24-13M32 32v26" strokeDasharray="4 4" />
        </svg>
        <b>暂无 3D 场景</b>
      </div>
    );
  return (
    <div className="sx-3d">
      <Title n={n} />
      <SceneFrame slug={scene.slug} mode={scene.mode} />
    </div>
  );
}
