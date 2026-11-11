// 「AI 找方案」左边的对话记录：存在本机浏览器（localStorage.aiChats），刷新、关掉再开都还在；最多留最近 50 段。
// 每段 { id, title（第一句话）, at（最后说话的时间）, msgs }，最近说过话的排最上面
import { NODE } from "./model.js";

const KEY = "aiChats";
export const loadChats = () => {
  try {
    return JSON.parse(localStorage[KEY] || "[]");
  } catch {
    return [];
  }
};
export const saveChats = (list) => {
  try {
    localStorage[KEY] = JSON.stringify(list.slice(0, 50));
  } catch {}
};
// 打开旧对话前清一下：方案库改过之后，记录里的方案可能已经不在了，去掉免得卡片报错
export const cleanMsgs = (msgs) =>
  msgs.map((m) => {
    if (!m.result) return m;
    const result = m.result.filter((r) => NODE[r.l]);
    return result.length ? { ...m, result } : { ...m, result: undefined };
  });

// 今天的显示时分，别的天显示几月几日
const when = (t) => {
  const d = new Date(t), now = new Date();
  return d.toDateString() === now.toDateString() ? d.toTimeString().slice(0, 5) : `${d.getMonth() + 1}月${d.getDate()}日`;
};

export default function ChatHistory({ chats, current, onOpen, onNew, onRemove }) {
  return (
    <aside className="relative z-10 my-4 ml-4 mr-2 flex w-[316px] shrink-0 flex-col overflow-hidden rounded-2xl border border-zinc-200/70 bg-white/70 shadow-lg backdrop-blur-xl max-[900px]:hidden">
      <div className="flex h-12 shrink-0 items-center justify-between px-4">
        <span className="text-[15px] font-semibold text-zinc-900">对话记录</span>
        <button type="button" onClick={onNew} className="cursor-pointer rounded-md bg-zinc-100 px-2.5 py-1 text-[13px] text-zinc-700 hover:bg-zinc-200">+ 新对话</button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-2">
        {chats.map((c) => (
            <div
              key={c.id}
              onClick={() => onOpen(c)}
              className={"group flex cursor-pointer items-center gap-2 rounded-lg px-3 py-3 hover:bg-zinc-100 " + (c.id === current ? "bg-zinc-100" : "")}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-zinc-800">{c.title}</span>
                <span className="mt-1 block text-xs text-zinc-400">{when(c.at)}</span>
              </span>
              <button
                type="button"
                title="删除这段对话"
                onClick={(e) => (e.stopPropagation(), onRemove(c.id))}
                className="invisible shrink-0 cursor-pointer rounded px-1.5 text-base leading-6 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700 group-hover:visible"
              >
                ×
              </button>
            </div>
        ))}
      </div>
    </aside>
  );
}
