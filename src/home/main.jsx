// 首页入口（index.html 只放一个 #root）
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./home.css";

// 深色 / 浅色：先按上次的选择，没选过就跟系统
try {
  const t = localStorage.theme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  document.documentElement.classList.toggle("dark", t === "dark");
} catch {}

createRoot(document.getElementById("root")).render(<App />);
