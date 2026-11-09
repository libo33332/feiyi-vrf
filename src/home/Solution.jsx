// 右边：选中方案的 3D 场景（没做 3D 的是空状态），方案名和节能率压在左上角、配套设备压在底部
import SceneFrame from "./SceneFrame.jsx";
import { SCHEMES, rateOf } from "./model.js";

function DeviceBar({ l }) {
  const s = SCHEMES[l];
  if (!s || !(s.devices.length + s.notes.length)) return null;
  return (
    <div className="sx-devbar">
      {s.devices.map((d, i) => {
        // 产品库里有的型号点进产品详情页（products/?id=型号），没有的只展示
        const Tag = d.id ? "a" : "span";
        return (
          <Tag key={i} className="sx-dev" {...(d.id && { href: `products/?id=${encodeURIComponent(d.id)}`, title: `查看 ${d.id} 详情` })}>
            <span className="sx-dev-img">{d.img && <img src={d.img} alt="" />}</span>
            <b>{d.name}</b>
            {d.use && <i>{d.use}</i>}
          </Tag>
        );
      })}
      {s.notes.map((t, i) => (
        <span key={"n" + i} className="sx-tip">{t}</span>
      ))}
    </div>
  );
}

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
        <DeviceBar l={n.l} />
      </div>
    );
  return (
    <div className="sx-3d">
      <Title n={n} />
      <SceneFrame slug={scene.slug} mode={scene.mode} />
      <DeviceBar l={n.l} />
    </div>
  );
}
