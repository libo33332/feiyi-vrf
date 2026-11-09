// 页面大标题（11-06 用户：不要逐字虚化入场的动画，直接显示）
import s from "./ui.module.css";

export default function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className={s.pageTitle}>
      <h1 className={s.pageTitleText}>{title}</h1>
      {sub && <p className={s.pageSub}>{sub}</p>}
    </div>
  );
}
