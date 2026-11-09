// 首页入口（index.html 只放一个 #root）
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./home.css";

createRoot(document.getElementById("root")).render(<App />);
