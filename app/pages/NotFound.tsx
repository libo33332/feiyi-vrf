import { Link } from "react-router";
import { listLink } from "../data/catalog";
import s from "./pages.module.css";

export default function NotFound() {
  return (
    <div className={s.page}>
      <h1>没有这个页面</h1>
      <Link to={listLink("products")}>回到首页</Link>
    </div>
  );
}
