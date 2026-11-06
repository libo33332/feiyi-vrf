// 页面骨架：顶部品牌 + 导航（React Bits 的 PillNav），下面是各页面内容。所有页面共用这一个顶栏。
import { Link, Outlet, useLocation } from "react-router";
import PillNav from "./reactbits/PillNav/PillNav";
import s from "./AppShell.module.css";

const NAV = [
  { label: "产品", href: "#/products" },
  { label: "场景", href: "#/scenes" },
];

export default function AppShell() {
  const { pathname } = useLocation();
  const active = pathname.startsWith("/scenes") ? "#/scenes" : "#/products";
  return (
    <div className={s.shell}>
      <header className={s.header}>
        <Link to="/products" className={s.brand}>
          <span className={s.mark}>飞</span>
          <span>
            飞奕百宝箱<small>暖通控制方案三维展厅</small>
          </span>
        </Link>
        <PillNav items={NAV} activeHref={active} theme="light" layout="joined" size="sm" surface="glass" indicator="pill" highlightColor="#18181b" ariaLabel="主导航" />
      </header>
      <main className={s.main}>
        <Outlet />
      </main>
    </div>
  );
}
