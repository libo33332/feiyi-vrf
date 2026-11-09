// 路由表。网址和原来的多页面一样，旧链接全部照常能用：
//   index.html?tab=products / ?tab=scenes（首页两个 tab，&buyer=B 按客户类型筛选）
//   products/?id=W01G（产品页）
//   exhibits/<文件夹>/?mode=2（场景页，不套首页顶栏，用场景自己的外壳）
// 每个网址都有对应的入口 html（build-scenes.mjs 生成），直接打开、刷新、静态托管放子目录都行。
import { createBrowserRouter, useSearchParams } from "react-router";
import { BASENAME } from "./base";
import AppShell from "./ui/AppShell";
import ProductsPage from "./pages/ProductsPage";
import ScenesPage from "./pages/ScenesPage";
import NotFound from "./pages/NotFound";

function Home() {
  const [params] = useSearchParams();
  return (
    <>
      {params.get("tab") === "scenes" ? <ScenesPage /> : <ProductsPage />}
      <p className="app-foot">数据来源：飞奕产品解决方案矩阵（群控+氟机）。教具中的设备参数为教学示意值。</p>
    </>
  );
}

export const router = createBrowserRouter(
  [
    {
      path: "/",
      element: <AppShell />,
      children: [
        { index: true, element: <Home /> },
        { path: "index.html", element: <Home /> },
        { path: "products", lazy: async () => ({ Component: (await import("./pages/ProductPage")).default }) },
        { path: "*", element: <NotFound /> },
      ],
    },
    { path: "/exhibits/:slug", lazy: async () => ({ Component: (await import("./pages/ScenePage")).default }) },
  ],
  { basename: BASENAME },
);
