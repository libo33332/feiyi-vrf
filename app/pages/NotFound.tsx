import { Link } from "react-router";
import s from "./pages.module.css";

export default function NotFound() {
  return (
    <div className={s.page}>
      <h1>没有这个页面</h1>
      <Link to="/products">回到产品</Link>
    </div>
  );
}
