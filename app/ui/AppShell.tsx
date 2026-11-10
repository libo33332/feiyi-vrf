// 产品页的骨架：顶部飞奕方案库 logo + 导航（React Bits 的 PillNav），下面是页面内容。场景页用场景自己的外壳，不套这里。
// 导航和首页顶栏的四个 tab 一样（方案库 / AI 找方案 / 产品库 / 场景库）。首页是另一个程序（src/home/），这里的链接都是整页跳转。
// .app 是新框架页面的根：全局的基础样式（字体、盒模型、链接颜色）只作用在它里面，不影响场景页。
import { Outlet } from "react-router";
import { homeLink } from "../data/catalog";
import PillNav from "./reactbits/PillNav/PillNav";
import logo from "../../src/home/logo.svg"; // 飞奕方案库 logo，和首页同一个
import s from "./AppShell.module.css";

const NAV = [
  { label: "方案库", href: homeLink() },
  { label: "AI 找方案", href: homeLink("ai") },
  { label: "产品库", href: homeLink("products") },
  { label: "场景库", href: homeLink("scenes") },
];

export default function AppShell() {
  return (
    <div className={`app ${s.shell}`}>
      <header className={s.header}>
        <a href={homeLink()} className={s.brand} title="回方案库">
          <img className={s.logo} src={logo} alt="飞奕方案库" />
        </a>
        {/* 选中态和首页顶栏一样：黑底白字 */}
        <PillNav items={NAV} activeHref={NAV[2].href} theme="light" layout="joined" size="sm" surface="glass" indicator="pill" highlightColor="#18181b" ariaLabel="主导航" />
      </header>
      <main className={s.main}>
        <Outlet />
      </main>
    </div>
  );
}
