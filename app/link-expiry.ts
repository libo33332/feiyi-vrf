// 链接限时校验（纯前端，软防护）。
// 规则：分享链接必须带过期时间参数 exp=<Unix 毫秒时间戳>，例如
//   https://libo33332.github.io/feiyi-vrf/exhibits/vrf/?exp=1734746400000
// 打开时若 当前时间 >= exp（或 exp 缺失 / 非法），直接盖住页面并提示“链接已失效”，
// 不再加载 React / 3D。注意：静态站没有服务端，懂技术的人改本地代码即可绕过，
// 本校验只挡普通访客；真正的时效控制需要后端鉴权配合。
const EXPIRY_MS = 24 * 60 * 60 * 1000; // 有效期 24 小时（与下方“生成链接”一致）

function readExpiry() {
  try {
    const raw = new URLSearchParams(location.search).get("exp");
    const n = Number(raw);
    return raw && Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

function block() {
  // 先把可能已经在画的东西盖住，避免闪一下内容
  const cover = document.createElement("div");
  cover.setAttribute("data-expiry-cover", "");
  cover.style.cssText =
    "position:fixed;inset:0;z-index:999999;display:flex;align-items:center;justify-content:center;" +
    "background:#f4f6f8;color:#1f2329;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;";
  const box = document.createElement("div");
  box.style.cssText = "max-width:420px;padding:32px;text-align:center;line-height:1.7;";
  box.innerHTML =
    "<div style='font-size:20px;font-weight:600;margin-bottom:12px'>链接已失效</div>" +
    "<div style='font-size:14px;color:#646a73'>本次分享链接有效期为 24 小时，现已过期。<br>如需继续查看，请联系重新获取链接。</div>";
  cover.appendChild(box);
  const paint = () => {
    if (!document.body) return;
    if (!document.querySelector("[data-expiry-cover]")) document.body.appendChild(cover);
  };
  paint();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", paint);
}

const exp = readExpiry();
if (exp === null || Date.now() >= exp) {
  block();
  // 阻止后续模块继续初始化（页面已被覆盖）
  throw new Error("share link expired");
}

// 供“生成限时链接”复用：返回带 exp 参数的当前页完整地址
export function makeExpiringLink() {
  const url = new URL(location.href);
  url.searchParams.set("exp", String(Date.now() + EXPIRY_MS));
  return url.href;
}
