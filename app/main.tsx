// 新框架入口：React + 路由。页面在 app/pages，公共组件在 app/ui，三维舞台在 app/three，场景在 app/scenes。
import "./link-expiry"; // 链接限时校验（过期直接盖住页面、中断初始化），必须在 React 渲染之前
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { router } from "./router";
import { guardLogin } from "./login-guard";
import "./styles/tokens.css";
import "./styles/base.css";

guardLogin(); // 退出后「后退」、登录过期还开着页面：跳登录页（app/login-guard.ts）

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
