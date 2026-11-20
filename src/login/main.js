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
// 11-19 用户选的效果 A（知识库 95-附件/登录页三个效果-20261119）：布局照旧，修掉这些——
//   密码框和按钮之间的空白（报错有内容才占位）、输入框 16 号字（iPhone 遇到小于 16 的输入框一点就整页放大）、
//   自动填充后的浅蓝底（home.css 的 .bbx-login）、密码能点开看、大写锁定提示、「登录中…」、去掉说明文字。
const field = (name, label, type = "text", auto = "") =>
  `<label class="block"><span class="mb-1.5 block text-[13px] text-zinc-600">${label}</span><span class="relative block"><input name="${name}" type="${type}" ${auto ? `autocomplete="${auto}"` : ""} required spellcheck="false" autocapitalize="off" class="h-11 w-full rounded-lg bg-zinc-100 px-3 text-base text-zinc-900 outline-none hover:bg-zinc-200 focus:bg-white focus:ring-2 focus:ring-brand/40${type === "password" ? " pr-11" : ""}">${
    type === "password"
      ? `<button type="button" data-eye aria-label="显示密码" aria-pressed="false" title="显示密码" class="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center rounded-r-lg text-zinc-400 hover:text-zinc-700 focus-visible:outline-2 focus-visible:outline-brand"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path data-slash d="M4 4l16 16" hidden/></svg></button>`
      : ""
  }</span>${type === "password" ? `<span data-caps id="caps" class="mt-1.5 block text-xs text-amber-800" hidden>大写锁定已打开</span>` : ""}</label>`;
const QR = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3M21 14v.01M14 21h7v-4"/></svg>`;

function render(note = "", dingtalk = false) {
  // 钉钉扫码：整页跳到接口，接口再跳钉钉；回来时回到原来要打开的那一页
  const dtHref = `${apiUrl("auth/dingtalk")}?next=${encodeURIComponent(NEXT)}`;
  document.getElementById("root").innerHTML = `
  <main class="bbx-login grid min-h-dvh place-items-center px-4 py-10">
    <div class="w-full max-w-[400px]">
      <img src="${logo}" alt="飞奕方案库" class="mx-auto mb-8 block h-8 w-auto dark:invert">
      <form class="grid gap-4 rounded-2xl bg-white p-7 shadow-sm max-[480px]:p-5" novalidate>
        <h1 class="m-0 text-xl font-semibold text-zinc-900">登录</h1>
        ${DEAD_SHARE ? `<p class="m-0 rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-800">这个分享链接已失效或被作废，请联系发给你链接的人重新发一个。</p>` : ""}
        ${field("username", "账号", "text", "username") + field("password", "密码", "password", "current-password")}
        <p data-err role="alert" class="m-0 text-[13px] text-red-600 empty:hidden">${esc(note)}</p>
        <button data-submit class="h-11 cursor-pointer rounded-lg bg-zinc-900 text-[15px] font-semibold text-white hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-default disabled:opacity-60">登录</button>
        ${
          dingtalk
            ? `<div class="flex items-center gap-3 text-xs text-zinc-400"><span class="h-px flex-1 bg-zinc-200"></span>或<span class="h-px flex-1 bg-zinc-200"></span></div>
        <div>
          <a data-dingtalk href="${esc(dtHref)}" aria-describedby="dt-cap" class="flex h-11 items-center justify-center gap-2 rounded-lg bg-white text-[15px] font-semibold text-zinc-800 no-underline ring-1 ring-zinc-200 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">${QR}钉钉扫码登录</a>
          <p id="dt-cap" class="m-0 mt-2 text-center text-xs text-zinc-400">限公司钉钉组织成员</p>
        </div>`
            : ""
        }
      </form>
      <p class="mt-4 text-center text-xs text-zinc-400">没有账号或忘了密码，请联系管理员</p>
    </div>
  </main>`;
  const form = document.querySelector("form");
  const err = form.querySelector("[data-err]");
  const pw = form.querySelector('[name="password"]');
  const btn = form.querySelector("[data-submit]");
  const eye = form.querySelector("[data-eye]");
  const caps = form.querySelector("[data-caps]");
  form.querySelector("input").focus();
  // 密码能点开看（和右上角「修改密码」框一样）
  eye.addEventListener("click", () => {
    const show = pw.type === "password";
    pw.type = show ? "text" : "password";
    eye.setAttribute("aria-pressed", String(show));
    eye.setAttribute("aria-label", show ? "隐藏密码" : "显示密码");
    eye.title = show ? "隐藏密码" : "显示密码";
    eye.querySelector("[data-slash]").toggleAttribute("hidden", !show);
    pw.focus();
  });
  // 打开了大写锁定就提示一句（只在密码框里按键时看）
  const capsCheck = (e) => {
    const on = !!e.getModifierState?.("CapsLock");
    caps.hidden = !on;
    if (on) pw.setAttribute("aria-describedby", "caps");
    else pw.removeAttribute("aria-describedby");
  };
  pw.addEventListener("keydown", capsCheck);
  pw.addEventListener("keyup", capsCheck);
  pw.addEventListener("blur", () => (caps.hidden = true));
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    const v = Object.fromEntries(new FormData(form));
    if (!v.username || !v.password) return void (err.textContent = "账号和密码都要填");
    btn.disabled = true;
    btn.setAttribute("aria-busy", "true");
    btn.textContent = "登录中…";
    err.textContent = "";
    const r = await call("auth/login", { username: v.username, password: v.password });
    if (r.s === 200) return location.replace(NEXT);
    btn.disabled = false;
    btn.removeAttribute("aria-busy");
    btn.textContent = "登录";
    err.textContent = r.s === 0 || r.s >= 500 ? "登录服务没连上，请稍后再试" : r.j.error || `出错了（${r.s}）`;
    pw.select();
  });
}

// 不用顶层 await：打包目标里有不支持它的浏览器版本
call("auth/me").then((me) => {
  if (me.s === 200) location.replace(NEXT); // 已经登录了
  else render(me.s === 401 ? DT_MSG : "登录服务没连上，请稍后再试", me.s === 401 && !!me.j.settings?.dingtalk);
});
