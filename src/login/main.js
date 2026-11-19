// 登录页（login/index.html，2026-11-11）：和首页一个样子（同一份 Tailwind 主题、飞奕方案库标识、深浅色跟着首页的选择）。
// 单独一个小入口，不带首页的方案、产品数据：线上整站要登录时，没登录的人只拿得到这一页。
//   - 登录：POST <根>/api/auth/login（接口 server/auth.mjs；地址都由 app/base.ts 的 apiUrl 算），成功回到原来那一页（#next=，nginx 跳过来时带的；只认本站的网址）；
//   - 第一个管理员不在这里建：接口第一次启动时自动建 admin（2026-11-12 起，见 server/auth.mjs 开头注释），别的账号在后台建；
//   - 从失效的分享链接跳过来（next 里带 s=）：先说一句「链接已失效」。
import "../home/home.css";
import logo from "../home/logo.svg";
import { ROOT, apiUrl } from "../../app/base.ts";
import { devHeader } from "../home/device.js";

try {
  document.documentElement.classList.toggle("dark", (localStorage.theme || "light") === "dark");
} catch {
  /* 隐私模式读不了本机设置：用浅色 */
}

const HOME = ROOT.pathname; // 网站根目录（线上 /baibaoxiang/）
function safeNext() {
  const raw = location.hash.startsWith("#next=") ? location.hash.slice(6) : "";
  try {
    const u = new URL(raw, location.origin);
    if (raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") && u.origin === location.origin && !u.pathname.includes("/login/")) return u.pathname + u.search;
  } catch {
    /* 不是网址：回首页 */
  }
  return HOME;
}
const NEXT = safeNext();
const DEAD_SHARE = /[?&]s=/.test(NEXT);
// 钉钉扫码登录没成功，接口跳回来带 #dt=原因（server/auth.mjs 的 toLoginPage，11-19）
const DT_WHY = {
  off: "钉钉登录还没开通，请用账号密码登录",
  busy: "失败次数太多，请 15 分钟后再试",
  expired: "这次扫码已经过期，请重新点「钉钉扫码登录」",
  cancel: "你在钉钉里取消了授权",
  fail: "钉钉那边没连上，请稍后再试，或用账号密码登录",
  corp: "这个钉钉不在本公司的组织里，不能登录",
  norole: "管理员还没设好钉钉登录用的角色，请联系管理员",
  disabled: "这个账号已经停用，请联系管理员",
  admin: "管理员账号请用账号密码登录",
};
const DT_MSG = DT_WHY[location.hash.match(/^#dt=(\w+)/)?.[1]] || "";
if (DT_MSG) history.replaceState(null, "", location.pathname + location.search); // 刷新不再提示

async function call(path, body) {
  try {
    const r = await fetch(apiUrl(path), body ? { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-BBX": "1", ...(await devHeader()) }, body: JSON.stringify(body) } : { credentials: "same-origin" });
    return { s: r.status, j: await r.json().catch(() => ({})) };
  } catch {
    return { s: 0, j: {} };
  }
}
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const field = (name, label, type = "text", auto = "") =>
  `<label class="block"><span class="mb-1.5 block text-[13px] text-zinc-600">${label}</span><input name="${name}" type="${type}" ${auto ? `autocomplete="${auto}"` : ""} required class="h-11 w-full rounded-lg bg-zinc-100 px-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-brand/40"></label>`;

function render(note = "", dingtalk = false) {
  // 钉钉扫码：整页跳到接口，接口再跳钉钉；回来时回到原来要打开的那一页
  const dtHref = `${apiUrl("auth/dingtalk")}?next=${encodeURIComponent(NEXT)}`;
  document.getElementById("root").innerHTML = `
  <main class="grid min-h-screen place-items-center px-4 py-10">
    <div class="w-full max-w-[380px]">
      <img src="${logo}" alt="飞奕方案库" class="mx-auto mb-7 block h-8 w-auto dark:invert">
      <form class="grid gap-3.5 rounded-2xl bg-white p-6 shadow-sm" novalidate>
        <div>
          <h1 class="m-0 text-lg font-semibold text-zinc-900">登录</h1>
          <p class="m-0 mt-1 text-[13px] text-zinc-500">${dingtalk ? "账号由管理员开通；公司同事也可以用钉钉扫码登录" : "账号由管理员开通"}</p>
        </div>
        ${DEAD_SHARE ? `<p class="m-0 rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-800">这个分享链接已失效或被作废，请联系发给你链接的人重新发一个。</p>` : ""}
        ${field("username", "账号", "text", "username") + field("password", "密码", "password", "current-password")}
        <p data-err class="m-0 min-h-5 text-[13px] text-red-600">${esc(note)}</p>
        <button class="h-11 cursor-pointer rounded-lg bg-zinc-900 text-sm font-semibold text-white hover:bg-black disabled:cursor-default disabled:opacity-50">登录</button>
        ${
          dingtalk
            ? `<div class="flex items-center gap-3 text-xs text-zinc-400"><span class="h-px flex-1 bg-zinc-200"></span>或<span class="h-px flex-1 bg-zinc-200"></span></div>
        <a data-dingtalk href="${esc(dtHref)}" class="flex h-11 items-center justify-center gap-2 rounded-lg bg-white text-sm font-semibold text-zinc-800 no-underline ring-1 ring-zinc-200 hover:bg-zinc-50">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3M21 14v.01M14 21h7v-4"/></svg>
          钉钉扫码登录
        </a>`
            : ""
        }
      </form>
      <p class="mt-4 text-center text-xs text-zinc-400">没有账号或忘了密码，请联系管理员</p>
    </div>
  </main>`;
  const form = document.querySelector("form");
  const err = form.querySelector("[data-err]");
  form.querySelector("input").focus();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(form));
    if (!v.username || !v.password) return void (err.textContent = "账号和密码都要填");
    const btn = form.querySelector("button");
    btn.disabled = true;
    err.textContent = "";
    const r = await call("auth/login", { username: v.username, password: v.password });
    if (r.s === 200) return location.replace(NEXT);
    btn.disabled = false;
    err.textContent = r.s === 0 || r.s >= 500 ? "登录服务没连上，请稍后再试" : r.j.error || `出错了（${r.s}）`;
    form.querySelector('[name="password"]').select();
  });
}

// 不用顶层 await：打包目标里有不支持它的浏览器版本
call("auth/me").then((me) => {
  if (me.s === 200) location.replace(NEXT); // 已经登录了
  else render(me.s === 401 ? DT_MSG : "登录服务没连上，请稍后再试", me.s === 401 && !!me.j.settings?.dingtalk);
});
