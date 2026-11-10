// 方案详情页（方案库里点一个方案，网址 ?node=<原文行号>）：中间是方案原文——在哪、投资档、节能怎么算、用什么产品和配套原则、备注，最下面「相关 3D 场景」；
// 右边是配置清单（Cart.jsx，在 App 里）。方案和场景分开（2026-11-10 用户选的）：点「看 3D 演示」才整页跳进场景页，场景页照原样，不认方案、不放配置清单。
// 方案 → 场景的对应在 data/index-map.json（model.js 的 SCENE_OF）；01 全品类空调群控 A 楼方案库的几条直接打开方案库第 N 条（lib=N）。
import { PARENT, NODE, SCHEMES, SCENE_OF, rateOf, sceneHref, SCENE_INFO } from "./model.js";
import ScenePic from "./ScenePic.jsx";

// 所在目录（去掉「产品方案 › 系统级」两层和投资档那一层）
const crumbsOf = (l) => {
  const out = [];
  for (let p = PARENT[l]; p != null; p = PARENT[p]) if (NODE[p].k !== "invest") out.unshift(NODE[p].t);
  return out.slice(2);
};
const card = "rounded-xl bg-white p-4 dark:bg-[#232328]";
const secTitle = "mb-3 text-[15px] font-semibold text-zinc-900";

// 场景里先看到什么：01 方案库第 N 条 / 场景的第 N 个方案
const whereText = (scene) => {
  const lib = scene.extra.match(/lib=(\d+)/)?.[1];
  if (lib) return `打开 A 楼「方案库 · 水系统」第 ${lib} 条：原本状态、推荐产品、安装过程、节能效益一步步看`;
  return scene.mode ? `打开场景里的第 ${scene.mode} 个方案` : "打开场景";
};

// 节能怎么算：空调用电 100% → 这一项占 b% → 这一项自己省 a% → 系统约省 c%
function Saving({ s }) {
  const m = s?.metric;
  if (!m?.c)
    return <p className="m-0 text-sm text-zinc-500">原文没给节能指标{s?.invest === "非节能需求" ? "（非节能需求：客户就要这个功能，不算节能）" : ""}。</p>;
  const pct = (v) => Math.max(0, Math.min(100, parseFloat(v) || 0));
  return (
    <div className="grid gap-2.5">
      <div className="grid grid-cols-[120px_1fr] items-center gap-3 text-[13px] text-zinc-600">
        <span>空调用电</span>
        <span className="h-3 rounded-full bg-zinc-200" />
        <span>这一项占 {m.b}</span>
        <span className="h-3 rounded-full bg-zinc-100">
          <span className="block h-full rounded-full bg-zinc-300" style={{ width: `${pct(m.b)}%` }}>
            <span className="block h-full rounded-full bg-brand" style={{ width: `${pct(m.a)}%` }} />
          </span>
        </span>
      </div>
      <p className="m-0 text-base text-zinc-800">
        这一项自己省 <b>{m.a}</b> × 占空调用电 <b>{m.b}</b> ≈ 系统约省 <b className="text-xl text-brand">{m.c}</b>
      </p>
      <p className="m-0 text-xs text-zinc-500">占的是空调用电，不是客户总用电；系统那个数是推算值，不是实测；几条方案不能直接相加（原文「{s.indicator}」）。</p>
    </div>
  );
}

export function SolutionView({ n, onBack, onScenes }) {
  const s = SCHEMES[n.l];
  const rate = rateOf(n.l);
  const scene = SCENE_OF[n.l];
  const info = scene && (SCENE_INFO[scene.slug] || { name: scene.slug, seq: "" });
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-auto px-6 pb-10 pt-4">
      <div className="mx-auto w-full max-w-[860px]">
        {/* 返回列表 + 所在目录 */}
        <div className="mb-1 flex flex-wrap items-center gap-x-2 text-sm">
          <button type="button" onClick={onBack} className="flex cursor-pointer items-center gap-1 rounded-md py-0.5 pe-2 font-medium text-zinc-500 hover:text-zinc-900">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
            全部方案
          </button>
          <span className="text-zinc-400">·</span>
          <span className="text-zinc-500">{crumbsOf(n.l).join(" › ")}</span>
        </div>
        <h2 className="m-0 text-[32px] font-bold leading-tight text-zinc-900">{n.t}</h2>
        <div className="mb-5 mt-2 flex flex-wrap gap-2">
          {s?.invest && <span className="rounded-md bg-zinc-200/70 px-2.5 py-0.5 text-sm text-zinc-700">{s.invest}</span>}
          {rate && <span className="rounded-md bg-brand px-2.5 py-0.5 text-sm font-semibold text-[#fff]">节能率 {rate}</span>}
          {scene && <span className="rounded-md bg-zinc-900 px-2.5 py-0.5 text-sm font-semibold text-white">有 3D 演示</span>}
        </div>

        <div className="grid gap-3">
          <section className={card}>
            <h3 className={secTitle}>节能怎么算</h3>
            <Saving s={s} />
          </section>

          <section className={card}>
            <h3 className={secTitle}>用什么 · 配套原则</h3>
            {s?.devices.length ? (
              <ul className="m-0 grid list-none gap-2 p-0">
                {s.devices.map((d, i) => {
                  const Tag = d.id ? "a" : "div";
                  return (
                    <li key={i}>
                      <Tag {...(d.id && { href: `products/?id=${encodeURIComponent(d.id)}`, title: `查看 ${d.id} 详情` })} className="flex items-center gap-3 rounded-lg p-1.5 text-inherit no-underline [a&]:hover:bg-zinc-100">
                        <span className="block size-14 shrink-0 overflow-hidden rounded-lg bg-zinc-100">{d.img && <img src={d.img} alt="" loading="lazy" className="block size-full object-cover" />}</span>
                        <span className="min-w-0 flex-1">
                          <b className="block text-[15px] text-zinc-900">{d.name}</b>
                          <span className="text-[13px] text-zinc-600">{d.use || d.raw?.match(/[（(](.*?)[）)]/)?.[1] || "原文没写配套原则"}</span>
                        </span>
                        {d.id && <span className="shrink-0 text-[13px] text-zinc-400">产品详情 ›</span>}
                      </Tag>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="m-0 text-sm text-zinc-500">原文没列设备。</p>
            )}
            {s?.notes.length > 0 && (
              <ul className="mb-0 mt-3 list-none space-y-1.5 p-0">
                {s.notes.map((t, i) => (
                  <li key={i} className="rounded-md bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">{t}</li>
                ))}
              </ul>
            )}
          </section>

          <section className={card}>
            <h3 className={secTitle}>相关 3D 场景</h3>
            {scene ? (
              <div className="grid items-center gap-4 sm:grid-cols-[260px_1fr]">
                <ScenePic slug={scene.slug} no={info.seq} name={info.name} href={sceneHref(scene)} caption="看 3D 演示 →" />
                <div className="flex flex-col gap-2">
                  <a href={sceneHref(scene)} className="text-lg font-semibold text-zinc-900 no-underline hover:text-brand">
                    {info.seq} {info.name}
                  </a>
                  <p className="m-0 text-sm leading-relaxed text-zinc-600">{whereText(scene)}</p>
                  <a href={sceneHref(scene)} className="mt-1 inline-flex items-center gap-1.5 self-start rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white no-underline hover:bg-black">
                    看 3D 演示
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </a>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <p className="m-0 text-sm text-zinc-500">这个方案还没有对应的 3D 演示。</p>
                <button type="button" onClick={onScenes} className="shrink-0 cursor-pointer rounded-lg bg-white px-3 py-1.5 text-sm text-zinc-700 ring-1 ring-zinc-200 hover:text-zinc-900">
                  去场景库看看
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
