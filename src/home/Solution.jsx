// 选中一个方案以后的中间一栏（方案库里点一个方案，网址 ?node=<原文行号>）：直接放这个方案对应的 3D 场景，右边是配置清单（Cart.jsx，在 App 里）。
// 2026-11-11 用户：中间原来的标题、投资档、节能怎么算、「相关 3D 场景」卡片都不要了，直接显示左边索引到的模型（11-10 定的是详情页里点「看 3D 演示」才整页跳进场景页）。
// 做法：iframe 嵌场景页 exhibits/<文件夹>/。场景页认出自己在 iframe 里（app/pages/ScenePage.tsx）：藏掉顶部 tab 和左右换场景的箭头，
//   「← 返回」改成告诉首页回方案列表（App.jsx 收消息），场景里的链接（产品详情）在整页打开。场景还是一张单独的页面，场景代码不用改。
// 方案 → 场景的对应在 data/index-map.json（model.js 的 SCENE_OF）；01 全品类空调群控 A 楼方案库的几条直接打开方案库第 N 条（lib=N）。
// 换方案就换一个新的 iframe（key）：新 iframe 第一次打开不记浏览器历史，按「后退」退的是首页，不会退到上一个场景。
import { SCENE_OF, sceneHref } from "./model.js";

// share：客户分享页的分享码（ShareView.jsx），带进场景页网址，没有 3D 时也不显示「全部方案」「去场景库」这些按钮
export function SolutionView({ n, onBack, onScenes, fold, share }) {
  const scene = SCENE_OF[n.l];
  // 左 / 右栏收起时，这一侧给网页边缘的小把手留出位置，不压在 3D 上
  const pad = share ? "px-4" : (fold.l ? "pl-9 " : "pl-2 ") + (fold.r ? "pr-9" : "pr-4");
  const wrap = "flex min-h-0 flex-1 flex-col py-4 max-[900px]:px-2 " + pad;
  if (!scene)
    return (
      <div className={wrap}>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 rounded-2xl bg-white px-6 text-center dark:bg-[#232328]">
          <b className="text-lg text-zinc-900">{n.t}</b>
          <p className="m-0 text-sm text-zinc-500">这个方案还没有对应的 3D 演示，配什么产品看右边的交付清单。</p>
          {!share && <div className="mt-1 flex gap-2">
            <button type="button" onClick={onBack} className="cursor-pointer rounded-lg bg-zinc-900 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-black">
              ‹ 全部方案
            </button>
            <button type="button" onClick={onScenes} className="cursor-pointer rounded-lg bg-white px-3.5 py-1.5 text-sm text-zinc-700 ring-1 ring-zinc-200 hover:text-zinc-900">
              去场景库看看
            </button>
          </div>}
        </div>
      </div>
    );
  const src = sceneHref(scene, share ? `s=${encodeURIComponent(share)}` : "");
  return (
    <div className={wrap}>
      <iframe key={src} src={src} title={`${n.t} · 3D 演示`} allow="fullscreen" className="block min-h-0 w-full flex-1 rounded-2xl border-0 bg-page shadow-sm ring-1 ring-zinc-200/70" />
    </div>
  );
}
