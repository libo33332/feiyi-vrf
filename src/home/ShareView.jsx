// 客户打开分享链接（首页网址 ?s=<分享码>，2026-11-11 用户：把索引方案分享给客户，客户只能看这一页、没有价格）：
//   顶上只有飞奕标识和方案名，中间这一条方案的 3D，右边交付清单（发链接的人填好的数量和装法，只读，没有价格）；没有 tab、目录、登录、后台。
// 分享码向接口换方案（GET <根>/api/share/<码>，见 server/auth.mjs）；失效、作废、写错都显示一句「链接已失效」。
// 线上 nginx 每个页面先问接口：带着有效分享码的只放行首页和这一条的场景页，别的页面（产品页、别的场景）都要登录。
import { useEffect, useState } from "react";
import logo from "./logo.svg";
import { api } from "./auth.js";
import { NODE } from "./model.js";
import { SolutionView } from "./Solution.jsx";
import Cart from "./Cart.jsx";
import { ThemeToggle } from "./ui.jsx";

export default function ShareView({ code }) {
  const [sh, setSh] = useState(undefined);
  useEffect(() => {
    api(`share/${encodeURIComponent(code)}`).then(setSh, () => setSh(null));
  }, [code]);
  const n = sh && NODE[sh.node];
  useEffect(() => {
    if (n) document.title = `${n.t} · 飞奕方案库`;
  }, [n]);
  return (
    <div className="flex h-screen flex-col max-[900px]:h-auto">
      <ThemeToggle />
      <header className="relative z-20 flex h-14 shrink-0 items-center justify-center px-4">
        <img src={logo} alt="飞奕方案库" className="absolute left-5 top-1/2 block h-7 w-auto -translate-y-1/2 dark:invert" />
        {n && <b className="truncate px-40 text-[15px] text-zinc-900 max-[900px]:px-28">{n.t}</b>}
      </header>
      {sh === undefined ? (
        <p className="m-auto text-sm text-zinc-500">正在打开……</p>
      ) : !n ? (
        <div className="m-auto grid max-w-sm gap-2 rounded-2xl bg-white p-6 text-center shadow-sm">
          <b className="text-base text-zinc-900">这个分享链接已失效</b>
          <p className="m-0 text-[13px] text-zinc-500">可能已经过期或被作废了，请联系发给你链接的人重新发一个。</p>
        </div>
      ) : (
        <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_376px] max-[900px]:grid-cols-1">
          <div className="flex min-h-0 min-w-0 flex-col overflow-hidden max-[900px]:h-[70vh]">
            <SolutionView n={n} share={code} fold={{ l: false, r: false }} onBack={() => {}} onScenes={() => {}} />
          </div>
          <div className="flex min-h-0 flex-col py-4 pr-4 max-[900px]:px-4">
            <Cart key={n.l} l={n.l} share={sh.cart} />
          </div>
        </main>
      )}
    </div>
  );
}
