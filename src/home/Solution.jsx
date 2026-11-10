// 中间：选中的方案对应哪个 3D 场景（场景缩略图 + 「进入 3D 场景」），方案名和节能率在上面；配置清单在页面右栏（Cart.jsx）。
// 场景不嵌在首页里（不用 iframe）：点了整页跳进场景页，网址带上 plan=<原文行号>，场景页右边显示同一份配置清单，左上角「返回」回到这个方案。
// 对应关系在 data/index-map.json（model.js 的 SCENE_OF），01 全品类空调群控 A 楼方案库的几条直接打开方案库第 N 条（lib=N）。
import { rateOf, sceneHref, SCENE_INFO } from "./model.js";
import { RateTag } from "./ui.jsx";
import ScenePic from "./ScenePic.jsx";

const Title = ({ n, onBack }) => {
  const rate = rateOf(n.l);
  return (
    <div className="mb-5">
      <button type="button" onClick={onBack} className="mb-1 flex cursor-pointer items-center gap-1 rounded-md py-0.5 pe-2 text-sm font-medium text-zinc-500 hover:text-zinc-900">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
        全部方案
      </button>
      <h2 className="m-0 text-[32px] font-bold leading-tight text-zinc-900">{n.t}</h2>
      {rate && <RateTag rate={rate} className="mt-2 table" />}
    </div>
  );
};

// 打开以后先看到什么：01 方案库第 N 条 / 场景的第 N 个方案 / 场景默认
const whereText = (scene) => {
  const lib = scene.extra.match(/lib=(\d+)/)?.[1];
  if (lib) return `直接打开 A 楼「方案库 · 水系统」第 ${lib} 条，分步看原本状态、推荐产品、安装过程、节能效益`;
  return scene.mode ? `打开场景里的第 ${scene.mode} 个方案` : "打开场景";
};

export function SolutionView({ n, scene, onBack, onScenes }) {
  if (!scene)
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-auto px-6 pb-8 pt-4">
        <Title n={n} onBack={onBack} />
        <div className="flex flex-1 flex-col items-center justify-center gap-2 pb-16 text-center">
          <svg viewBox="0 0 64 64" width="56" height="56" fill="none" stroke="#c3cad6" strokeWidth="2.5" strokeLinejoin="round">
            <path d="M32 6 56 19v26L32 58 8 45V19z" />
            <path d="M8 19l24 13 24-13M32 32v26" strokeDasharray="4 4" />
          </svg>
          <b className="text-base font-semibold text-zinc-900">暂无 3D 场景</b>
          <p className="m-0 text-sm text-zinc-500">这个方案还没有对应的 3D 演示，配置清单照常可以算</p>
          <button type="button" onClick={onScenes} className="mt-2 cursor-pointer rounded-lg bg-white px-4 py-2 text-sm text-zinc-700 shadow-sm ring-1 ring-zinc-200 hover:text-zinc-900">
            去场景库看看
          </button>
        </div>
      </div>
    );
  const info = SCENE_INFO[scene.slug] || { name: scene.slug, no: "" };
  const href = sceneHref(scene, n.l);
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto px-6 pb-8 pt-4">
      <Title n={n} onBack={onBack} />
      <section className="grid max-w-[1100px] items-center gap-6 rounded-2xl bg-white p-5 shadow-sm dark:bg-[#232328] min-[1200px]:grid-cols-[minmax(0,1.5fr)_minmax(260px,1fr)]">
        <ScenePic slug={scene.slug} no={info.no} name={info.name} href={href} />
        <div className="flex flex-col gap-3">
          <span className="text-[13px] font-medium text-zinc-500">对应 3D 场景</span>
          <a href={href} className="text-2xl font-bold leading-snug text-zinc-900 no-underline hover:text-brand">
            {info.no} {info.name}
          </a>
          <p className="m-0 text-sm leading-relaxed text-zinc-600">{whereText(scene)}</p>
          <p className="m-0 text-[13px] leading-relaxed text-zinc-500">右边的配置清单会一起带进场景（场景页右边），算好的数量在场景里接着改。</p>
          <a href={href} className="mt-2 inline-flex items-center justify-center gap-1.5 self-start rounded-lg bg-zinc-900 px-5 py-2.5 text-[15px] font-semibold text-white no-underline hover:bg-black">
            进入 3D 场景
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </a>
        </div>
      </section>
    </div>
  );
}
