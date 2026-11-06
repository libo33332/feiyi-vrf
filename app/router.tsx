// 路由表。用 # 路由（网址形如 index.html#/scenes/efficiency），静态托管不用改服务器配置，直接放到子目录就能用。
import { createHashRouter, Navigate } from "react-router";
import AppShell from "./ui/AppShell";
import ProductsPage from "./pages/ProductsPage";
import ScenesPage from "./pages/ScenesPage";
import NotFound from "./pages/NotFound";

// 旧页面的「产品 / 场景」链接是 index.html?tab=scenes，进来时转成新路由
const legacyTab = new URLSearchParams(location.search).get("tab");

export const router = createHashRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to={legacyTab === "scenes" ? "/scenes" : "/products"} replace /> },
      { path: "products", element: <ProductsPage /> },
      { path: "products/:id", lazy: async () => ({ Component: (await import("./pages/ProductPage")).default }) },
      { path: "scenes", element: <ScenesPage /> },
      { path: "scenes/:slug", lazy: async () => ({ Component: (await import("./pages/ScenePage")).default }) },
      { path: "*", element: <NotFound /> },
    ],
  },
]);
