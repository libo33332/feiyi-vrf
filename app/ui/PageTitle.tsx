// 页面大标题：React Bits 的 BlurText，进入页面时逐字从模糊到清晰。
import BlurText from "./reactbits/BlurText/BlurText";
import s from "./ui.module.css";

export default function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className={s.pageTitle}>
      <BlurText key={title} text={title} animateBy="letters" delay={40} direction="top" trigger="load" className={s.pageTitleText} />
      {sub && <p className={s.pageSub}>{sub}</p>}
    </div>
  );
}
