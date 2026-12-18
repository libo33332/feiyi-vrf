// 首页入口（index.html 只放一个 #root）
import "../../app/link-expiry.ts"; // 链接限时校验（过期直接盖住页面、中断初始化），必须在 React 渲染之前
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { guardLogin } from "../../app/login-guard.ts";
import "./home.css";

// 深色 / 浅色：先按上次的选择（右上角按钮切过就记在本机），没选过默认浅色
try {
  const t = localStorage.theme || "light";
  document.documentElement.classList.toggle("dark", t === "dark");
} catch {}

guardLogin(false); // 退出后「后退」、登录过期还开着页面：跳登录页（打开时那一次由 auth.js 的 loadMe 做）

createRoot(document.getElementById("root")).render(<App />);
