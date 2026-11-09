import { useSearchParams } from "react-router";
import { shownScenes as scenes } from "../data/catalog";
import BuyerFilter from "../ui/BuyerFilter";
import PageTitle from "../ui/PageTitle";
import Reveal from "../ui/Reveal";
import SceneCard from "../ui/SceneCard";
import s from "./pages.module.css";

export default function ScenesPage() {
  const [params, setParams] = useSearchParams();
  const buyer = params.get("buyer") ?? "";
  return (
    <div className={s.page}>
      <PageTitle title="场景" sub={`${scenes.length} 个暖通场景，按客户类型看对应的方案`} />
      <div className={s.toolbar}>
        <BuyerFilter value={buyer} onChange={(v) => setParams(v ? { tab: "scenes", buyer: v } : { tab: "scenes" }, { replace: true })} />
      </div>
      {/* 和原来的首页一样：选了客户类型，没有对应方案的场景整张不显示 */}
      <Reveal key={buyer} className={s.sceneGrid} stagger={0.05}>
        {scenes.filter((scene) => !buyer || scene.solutions.some((sol) => sol.targets.includes(buyer))).map((scene) => (
          <SceneCard key={scene.slug} scene={scene} buyer={buyer} />
        ))}
      </Reveal>
    </div>
  );
}
