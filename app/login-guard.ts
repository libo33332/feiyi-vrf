// 页面打开以后再确认一次「还登录着」（2026-11-12 用户：路由跳转不能绕过密码这一步）。
// 服务器（nginx 每个页面先问接口 /gate）已经拦住了直接打开的页面；这里管服务器问不到的几种情况：
//   - 浏览器从缓存里打开（退出以后按「后退」、往返缓存恢复整页）；
//   - 页面一直开着，这期间登录过期、在别处退出、被管理员停用或重置密码；
//   - 调接口时才发现没登录（401）。
// 整站要登录（后台「设置」的开关）而现在没登录：整页跳登录页，登录完回到这一页。
// 不管的：客户分享页（网址带 s=，服务器已按分享码放行这一页）；嵌在首页里的 3D（外面的首页管）；登录服务没开（本机开发）。
import { apiUrl, siteUrl } from "./base";

const SHARE = new URLSearchParams(location.search).has("s");
const EMBED = window.self !== window.top;

export const toLogin = () => location.replace(siteUrl("login/") + "#next=" + location.pathname + location.search);

let last = 0;
export async function checkLogin(force = false) {
  if (SHARE || EMBED) return;
  if (!force && Date.now() - last < 10e3) return; // 来回切窗口时 10 秒内只问一次
  last = Date.now();
  try {
    const r = await fetch(apiUrl("auth/me"), { credentials: "same-origin", cache: "no-store" });
    if (r.status !== 401) return; // 登录着，或者登录服务没开（本机开发）
    const j = await r.json().catch(() => null);
    if (j?.settings?.requireLogin) toLogin();
  } catch {
    /* 断网：不跳 */
  }
}

// initial：页面一打开就问一次（首页自己会问 auth/me，传 false 省一次）
export function guardLogin(initial = true) {
  if (SHARE || EMBED) return;
  if (initial) void checkLogin(true);
  addEventListener("pageshow", (e) => e.persisted && void checkLogin(true)); // 从往返缓存恢复
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && void checkLogin());
}
