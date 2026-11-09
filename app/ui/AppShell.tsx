// 页面骨架：顶部品牌 + 导航（React Bits 的 PillNav），下面是各页面内容。首页、产品页共用这一个顶栏；场景页用场景自己的外壳，不套这里。
// .app 是新框架页面的根：全局的基础样式（字体、盒模型、链接颜色）只作用在它里面，不影响场景页。
import type { AnchorHTMLAttributes } from "react";
import { Link, Outlet, useLocation, useSearchParams } from "react-router";
import { listLink } from "../data/catalog";
import PillNav from "./reactbits/PillNav/PillNav";
import logo from "../../src/assets/feiyi-logo.svg";
import s from "./AppShell.module.css";

const NAV = [
  { label: "产品", href: listLink("products") },
  { label: "场景", href: listLink("scenes") },
];
// PillNav 默认用 <a href> 整页跳转，这里换成路由链接（不重新载入页面）
const NavLink = ({ href = "/", ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) => <Link to={href} {...rest} />;

export default function AppShell() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const onScenes = !pathname.startsWith("/products") && params.get("tab") === "scenes";
  return (
    <div className={`app ${s.shell}`}>
      <header className={s.header}>
        <Link to={listLink("products")} className={s.brand}>
          <img className={s.logo} src={logo} alt="飞奕" />
          <span className={s.divider} aria-hidden="true" />
          <span>
            百宝箱<small>暖通控制方案三维展厅</small>
          </span>
        </Link>
        <PillNav items={NAV} activeHref={onScenes ? NAV[1].href : NAV[0].href} linkComponent={NavLink} theme="light" layout="joined" size="sm" surface="glass" indicator="pill" highlightColor="#0151a4" ariaLabel="主导航" />
      </header>
      <main className={s.main}>
        <Outlet />
      </main>
    </div>
  );
}
