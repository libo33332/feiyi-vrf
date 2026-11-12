// 网站根目录的地址。本地是 http://127.0.0.1:5188/，线上放在子目录里（例如 https://3d.feiyikj.cn/baibaoxiang/）。
// 按当前网址推算：网站只有这几种网址 —— <根>/、<根>/index.html、<根>/products/…、<根>/exhibits/<文件夹>/…、<根>/login/
// （不按程序文件的位置推算：开发时文件路径可能经过快捷方式，和网址对不上）
function findRoot(pathname: string) {
  for (const mark of ["/exhibits/", "/products/", "/login/"]) {
    const at = pathname.lastIndexOf(mark);
    if (at >= 0) return pathname.slice(0, at + 1);
  }
  for (const page of ["products", "login"]) if (pathname.endsWith("/" + page)) return pathname.slice(0, -page.length);
  return pathname.slice(0, pathname.lastIndexOf("/") + 1); // <根>/ 或 <根>/index.html
}

export const ROOT = new URL(findRoot(location.pathname), location.origin);

// 路由的前缀：本地是空的，线上是 /baibaoxiang
export const BASENAME = ROOT.pathname.replace(/\/$/, "") || "/";

// public/ 下的文件（照片、模型、缩略图）在任何页面上的完整地址
export const publicUrl = (path: string) => new URL(path, ROOT).href;

// 本站页面的完整地址：siteUrl("login/")、siteUrl("?s=<分享码>")（线上 https://3d.feiyikj.cn/baibaoxiang/login/，本地 http://127.0.0.1:5188/login/）
export const siteUrl = (path = "") => new URL(path, ROOT).href;

// 接口地址一律是 <根>/api/…（线上 /baibaoxiang/api/…，nginx 按这个前缀转发；2026-11-12 定）。
// 写 apiUrl("auth/me")，不要手写 "api/…"、"../api/…"：相对地址跟着当前页面走，换个页面调用就错了。
export const apiUrl = (path: string) => new URL("api/" + path.replace(/^\/+/, ""), ROOT).href;
