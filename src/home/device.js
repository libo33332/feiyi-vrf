// 认设备（2026-11-19 用户：「操作记录的 ip 不如直接检测设备的型号」）。后台「操作记录」的「设备」一列用。
//   - 网页发改东西的请求时带一个 X-BBX-Dev 头（auth.js 的 api、登录页的 call），接口记进操作记录；
//   - 没带的（老记录、直接下载备份）接口记下 User-Agent 原文，后台显示时再用 describe 认。
// 浏览器能给到哪一步就写到哪一步：
//   安卓：型号代码（例如 22081212C、SM-S9180；Chrome 从 UA-CH 拿，微信等从 User-Agent 里拿）；
//   iPhone / iPad / Mac：苹果不给具体型号，只写 iPhone · iOS 18.1 这样；电脑（Windows）也没有型号，只写系统和浏览器。
// 只是给管理员看的参考，浏览器可以改，不能当安全依据（安全照旧看 IP，IP 还在记录里，鼠标放到设备上能看到）。

const BROWSERS = [
  [/wxwork/i, "企业微信"],
  [/MicroMessenger/, "微信"],
  [/Lark|Feishu/i, "飞书"],
  [/DingTalk/i, "钉钉"],
  [/MQQBrowser|QQBrowser/, "QQ 浏览器"],
  [/UCBrowser/, "UC 浏览器"],
  [/Quark/, "夸克"],
  [/HuaweiBrowser/, "华为浏览器"],
  [/MiuiBrowser/, "小米浏览器"],
  [/SamsungBrowser/, "三星浏览器"],
  [/Edg(?:A|iOS)?\/(\d+)/, "Edge"],
  [/(?:OPR|Opera)\/(\d+)/, "Opera"],
  [/(?:Firefox|FxiOS)\/(\d+)/, "Firefox"],
  [/(?:Chrome|CriOS)\/(\d+)/, "Chrome"],
  [/Version\/(\d+)[\d.]* (?:Mobile\/\S+ )?Safari/, "Safari"],
  [/curl|python|node|bot|spider|crawl/i, "程序 / 机器人"],
];

// 安卓的型号：括号里带「Build/」的那一段，或者 Android 后面那段（Chrome 新版只写一个 K，不算）
function androidModel(ua) {
  const parts = (ua.match(/\(([^)]*Android[^)]*)\)/)?.[1] || "").split(";").map((s) => s.trim());
  const built = parts.find((p) => / Build\//.test(p));
  if (built) return built.replace(/\s*Build\/.*$/, "");
  const at = parts.findIndex((p) => /^Android\b/.test(p));
  return at < 0 ? "" : parts.slice(at + 1).find((p) => p && !/^(K|U|wv|Mobile)$/.test(p) && !/^[a-z]{2}[-_][a-z]{2}$/i.test(p)) || "";
}

// User-Agent（+ 浏览器另给的 model / platformVersion / touch）→「Android 14 · 22081212C · 微信」
export function describe(ua, x = {}) {
  ua = String(ua || "");
  if (!ua) return "";
  let os = "",
    model = x.model || "",
    r;
  if ((r = ua.match(/\b(iPhone|iPad|iPod)\b.*? OS (\d+)_(\d+)/))) os = `${r[1]} · iOS ${r[2]}.${r[3]}`;
  else if (/Macintosh/.test(ua) && x.touch) os = "iPad"; // iPadOS 13 起装成 Mac，只能看能不能多点触控
  else if ((r = ua.match(/Android (\d+(?:\.\d+)?)/))) {
    // Chrome 新版把 User-Agent 写死成「Android 10; K」：真版本只能从浏览器另给的 platformVersion 拿，拿不到就不写版本
    os = x.platformVersion ? `Android ${String(x.platformVersion).split(".")[0]}` : /Android 10; K\)/.test(ua) ? "Android" : `Android ${r[1]}`;
    model ||= androidModel(ua);
  } else if (/Windows NT 10/.test(ua)) os = x.platformVersion ? (parseInt(x.platformVersion) >= 13 ? "Windows 11" : "Windows 10") : "Windows";
  else if ((r = ua.match(/Windows NT (\d+\.\d+)/))) os = { "6.1": "Windows 7", "6.2": "Windows 8", "6.3": "Windows 8.1" }[r[1]] || "Windows";
  else if (/Mac OS X|Macintosh/.test(ua)) os = "Mac" + (x.platformVersion ? ` · macOS ${String(x.platformVersion).split(".")[0]}` : "");
  else if (/CrOS/.test(ua)) os = "ChromeOS";
  else if (/HarmonyOS|OpenHarmony/.test(ua)) os = "鸿蒙";
  else if (/Linux/.test(ua)) os = "Linux";
  let app = "";
  for (const [re, name] of BROWSERS) {
    const m = ua.match(re);
    if (m) {
      app = m[1] ? `${name} ${m[1]}` : name;
      break;
    }
  }
  return [os, model, app].filter(Boolean).join(" · ").slice(0, 80);
}

// 这台设备自己：多问一次浏览器要型号（只有 Chrome / Edge 给，最多等 0.3 秒），算一次就记住
let mine = null;
export function myDevice() {
  return (mine ??= (async () => {
    const x = { touch: navigator.maxTouchPoints > 1 };
    try {
      const h = await Promise.race([navigator.userAgentData?.getHighEntropyValues?.(["model", "platformVersion"]), new Promise((ok) => setTimeout(ok, 300))]);
      if (h) Object.assign(x, { model: h.model, platformVersion: h.platformVersion });
    } catch {
      /* 拿不到就只看 User-Agent */
    }
    return describe(navigator.userAgent, x);
  })());
}
// 请求头只能放英文字符：中文（微信、华为浏览器）编码一下，接口那边解开
export const devHeader = async () => ({ "X-BBX-Dev": encodeURIComponent(await myDevice()) });
