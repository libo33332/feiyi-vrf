// 方案详情右栏「交付清单」下面的「内部参考」（2026-11-16 用户：评估节能空间、理想客户、不适合安装、保底措施、保底追加投资
//   「不是展示给客户的」「内部的账号自己看允许看到」）。只给角色开了「能看内部资料」的账号（auth.js 的 useNotes）：
//   没登录、没权限时整块不出现，也不发请求；客户分享页（ShareView.jsx）不放这一块。3D 场景里也不放。
// 单独一张卡、不放进交付清单（Cart.jsx）：客户分享页也用交付清单，分开放客户页就一定没有这一块。
// 默认收起（销售当着客户演示时不会一眼露出来），展开 / 收起记在这台电脑的浏览器里，所有方案一个样。
// 内容一律当纯文字显示（React 自己转义），换行照原样；字段名也从接口拿，网页文件里没有。
import { useState } from "react";
import { useNotes } from "./auth.js";

const KEY = "bbx-notes-open";
const readOpen = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

export default function InternalNotes({ l }) {
  const data = useNotes();
  const [open, setOpenState] = useState(readOpen);
  if (!data) return null;
  const setOpen = (v) => {
    setOpenState(v);
    try {
      localStorage.setItem(KEY, v ? "1" : "0");
    } catch {
      /* 无痕窗口等存不了：只是下次又是收起的 */
    }
  };
  const f = data.notes[String(l)] || {};
  const filled = data.fields.filter(([k]) => f[k]).length;
  return (
    <section data-ui="internal-notes" className={"flex shrink-0 flex-col overflow-hidden rounded-[10px] bg-white shadow-sm " + (open ? "max-h-[45%] max-[900px]:max-h-none" : "")}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-3 text-left">
        <b className="shrink-0 text-[15px] text-zinc-900">内部参考</b>
        <span className="min-w-0 flex-1 truncate text-xs text-zinc-500">仅内部可见 · 分享链接里没有</span>
        <span className={"shrink-0 text-xs " + (filled ? "text-zinc-500" : "text-zinc-400")}>{filled ? `已填 ${filled}/${data.fields.length}` : "未填"}</span>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={"shrink-0 text-zinc-400 transition-transform " + (open ? "rotate-180" : "")}>
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div className="min-h-0 overflow-auto border-t border-zinc-100 px-3.5 pb-3.5 pt-1">
          {filled ? (
            <dl className="m-0 grid gap-0">
              {data.fields.map(([k, name]) => (
                <div key={k} data-note={k} className="border-b border-zinc-100 py-2.5 last:border-0">
                  <dt className="text-xs font-medium text-zinc-500">{name}</dt>
                  <dd className={"m-0 mt-1 whitespace-pre-line break-words text-[13px] leading-relaxed " + (f[k] ? "text-zinc-800" : "text-zinc-400")}>{f[k] || "未填"}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="m-0 py-2.5 text-[13px] text-zinc-500">这一条还没填内部资料，管理员可以在后台「内部资料」里填。</p>
          )}
        </div>
      )}
    </section>
  );
}
