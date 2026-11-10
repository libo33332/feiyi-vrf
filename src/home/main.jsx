// 首页入口（index.html 只放一个 #root）
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./home.css";

// 深色 / 浅色：先按上次的选择（右上角按钮切过就记在本机），没选过默认浅色
try {
  const t = localStorage.theme || "light";
  document.documentElement.classList.toggle("dark", t === "dark");
} catch {}

createRoot(document.getElementById("root")).render(<App />);
