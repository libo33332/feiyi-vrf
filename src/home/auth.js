// 登录状态、价格、后台接口的小工具。接口在 server/auth.mjs（本机 npm run auth；线上由 nginx 转过去，见公司知识库 飞奕百宝箱/16）。
// 地址规范（2026-11-12）：接口一律 <根>/api/…（线上 https://3d.feiyikj.cn/baibaoxiang/api/…），由 app/base.ts 的 apiUrl() 算；
// api("auth/me") 这样只写 api/ 后面那段。登录页、分享链接用 siteUrl()。
// me.status：user 已登录 / anon 没登录（登录服务在）/ none 登录服务没连上（本机没开 npm run auth：页面照常用，只是没有价格、没有登录按钮）。
// 价格不在网页文件里（2026-11-11 起），只能登录后向接口要：按这个账号的折扣算好的单价；没登录、角色不看价、客户分享页都拿不到。
import { useEffect, useState } from "react";
import { apiUrl, siteUrl } from "../../app/base.ts";
import { checkLogin, toLogin } from "../../app/login-guard.ts";
import { devHeader } from "./device.js";

const SHARE = new URLSearchParams(location.search).has("s"); // 客户分享页：本来就没登录，不跳登录页

// 改东西的请求一律 POST + JSON + X-BBX 头（接口按这个和 Origin 防跨站提交）；X-BBX-Dev 是这台设备（操作记录的「设备」一列，device.js）
export async function api(path, body) {
  const r = await fetch(apiUrl(path), body === undefined ? { credentials: "same-origin" } : { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json", "X-BBX": "1", ...(await devHeader()) }, body: JSON.stringify(body) });
  let j = {};
  try {
    j = await r.json();
  } catch {
    /* 不是 JSON（例如登录服务没开） */
  }
  if (r.status === 401 && !SHARE) void checkLogin(true); // 登录过期 / 被停用：整站要登录就跳登录页
  if (!r.ok) throw Object.assign(new Error(j.error || (r.status >= 500 ? "登录服务没连上，请稍后再试" : `出错了（${r.status}）`)), { status: r.status });
  return j;
}

let meP = null;
export function loadMe() {
  meP ??= fetch(apiUrl("auth/me"), { credentials: "same-origin" })
    .then(async (r) => {
      const j = await r.json().catch(() => null);
      if (r.status === 200 && j?.user) return { status: "user", ...j };
      if (r.status === 401 && j?.settings) {
        if (j.settings.requireLogin && !SHARE) toLogin(); // 页面从缓存打开、或登录已经过期：服务器没问到，这里补上
        return { status: "anon", ...j };
      }
      return { status: "none" };
    })
    .catch(() => ({ status: "none" }));
  return meP;
}
export function useMe() {
  const [me, setMe] = useState(null);
  useEffect(() => {
    let on = true;
    loadMe().then((m) => on && setMe(m));
    return () => void (on = false);
  }, []);
  return me;
}

// 价格只有一份：服务器价格表（后台「价格」改的就是它），键是产品库型号，产品库里没有的设备用方案原文设备名（cart.js 的 key）。
//   配置清单（方案库索引）、产品库卡片、产品详情页都从这里拿，同一个型号到处一个价（2026-11-12 用户：后台改了，产品库和索引里都要一致）。
// 价格总开关在后台「分享与设置 › 设置 › 显示价格」（服务器 settings.showPrices，2026-11-12 用户：控制所有账号的价格显示）。
//   关着时服务器给的 perms.showPrice 都是 false（管理员也是），网页不向接口要价格：配置清单的单价、合计、「登录后显示价格」，
//   产品库卡片、产品详情页的单价都不出现，后台也不放「价格」页。同一天线上为了拿管理员账号给客户演示，曾用写死的开关临时关过。
export const pricesOn = (me) => !!me?.settings?.showPrices;
let priceP = null;
const subs = new Set();
// 网页这边也看一眼开关（11-13）：服务器没说「显示价格」开着就不要价格。新接口里看价权限本来就带着开关，这一句只防一种情况——
//   只传了新网页、接口还是不认这个开关的旧版（11-12 线上就是），那时管理员的看价权限还是 true，不加这句管理员会重新看到价格
const loadPrices = () => (priceP ??= loadMe().then((me) => (me.status === "user" && pricesOn(me) && me.perms.showPrice ? api("prices").then((j) => j.prices) : null)).catch(() => null));
// undefined：还在要；null：这个人看不到价格；对象：型号 → 单价（已按折扣算好）
export function usePrices() {
  const [p, setP] = useState(undefined);
  useEffect(() => {
    let on = true;
    const get = () => loadPrices().then((x) => on && setP(x));
    get();
    subs.add(get);
    return () => void ((on = false), subs.delete(get));
  }, []);
  return p;
}
// 重新向接口要一遍价格，页面上正在显示价格的地方跟着换：后台保存价格后马上调（同一页面切回方案库、产品库就是新价）；
// 从别的标签页切回来时也调（另一个标签页里改了价格，或别的管理员改了）。只在已经要过价格的页面上要
// 账号信息（里面有价格开关和看价权限）也重新问一遍：后台刚开 / 关了「显示价格」，同一页面切回方案库、产品库就跟着变
//   （还没要过价格的页面也要清：后台页面本身不要价格，开了开关切到产品库时要按新的账号信息重新问）
export function refreshPrices() {
  priceP = null;
  meP = null;
  subs.forEach((get) => get());
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && subs.size && refreshPrices());

// 方案的内部资料（2026-11-16 用户：评估节能空间、理想客户、不适合安装、保底措施、保底追加投资只给内部账号看，分享给客户的链接里不显示）。
//   和价格一样不在网页文件里，连字段名都从接口拿（GET <根>/api/notes）；角色开了「能看内部资料」（perms.notes）才去要，
//   没登录、没权限、客户分享页（ShareView 不用这个）都不发请求。一次拿全部方案，按方案号取。
export const notesOn = (me) => me?.status === "user" && !!me.perms?.notes;
let notesP = null;
const noteSubs = new Set();
const loadNotes = () => (notesP ??= SHARE ? Promise.resolve(null) : loadMe().then((me) => (notesOn(me) ? api("notes") : null)).catch(() => null));
// undefined：还在要；null：这个人看不到；{ fields: [[键, 字段名]], notes: { 方案号: { 键: 内容 } } }
export function useNotes() {
  const [v, setV] = useState(undefined);
  useEffect(() => {
    let on = true;
    const get = () => loadNotes().then((x) => on && setV(x));
    get();
    noteSubs.add(get);
    return () => void ((on = false), noteSubs.delete(get));
  }, []);
  return v;
}
// 后台保存了内部资料、或从别的标签页切回来：重新要一遍（只在已经显示内部资料的页面上）
export function refreshNotes() {
  notesP = null;
  meP = null; // 账号信息也重新问：后台刚关了这个角色的「能看内部资料」，切回来这一块就没了
  noteSubs.forEach((get) => get());
}
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && noteSubs.size && refreshNotes());

// 登录页：登录完回到现在这一页（#next= 放在网址的 # 后面，免得网址里的 & 被当成登录页自己的参数；线上 nginx 跳登录页也是这样带的）
export const loginHref = () => siteUrl("login/") + "#next=" + location.pathname + location.search;
export async function logout() {
  try {
    await api("auth/logout", {});
  } finally {
    location.href = siteUrl("login/");
  }
}
