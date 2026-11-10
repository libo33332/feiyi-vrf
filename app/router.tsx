// 路由表（新框架只管产品页和场景页）。网址和原来的多页面一样，旧链接全部照常能用：
//   products/?id=W01G（产品页）
//   exhibits/<文件夹>/?mode=2（场景页，不套顶栏，用场景自己的外壳；从方案库跳过来还带 plan=<方案的原文行号>，右边显示配置清单）
// 首页 index.html 是另一个程序（src/home/，飞奕方案库），入口 html 直接指向它，不经过这里。
// 每个网址都有对应的入口 html（build-scenes.mjs 生成），直接打开、刷新、静态托管放子目录都行。
import { useEffect } from "react";
import { createBrowserRouter } from "react-router";
import { BASENAME } from "./base";
import AppShell from "./ui/AppShell";
import NotFound from "./pages/NotFound";

// 万一在新框架里用路由跳到了首页网址（正常的链接都是整页跳转）：整页重新载入，交给首页程序
function ToHome() {
  useEffect(() => location.reload(), []);
  return null;
}

export const router = createBrowserRouter(
  [
    {
      path: "/",
      element: <AppShell />,
      children: [
        { index: true, element: <ToHome /> },
        { path: "index.html", element: <ToHome /> },
        { path: "products", lazy: async () => ({ Component: (await import("./pages/ProductPage")).default }) },
        { path: "*", element: <NotFound /> },
      ],
    },
    { path: "/exhibits/:slug", lazy: async () => ({ Component: (await import("./pages/ScenePage")).default }) },
  ],
  { basename: BASENAME },
);
