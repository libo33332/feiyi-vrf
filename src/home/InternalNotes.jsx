// 方案详情右栏「交付清单」下面的「内部参考」（2026-11-16 用户：评估节能空间、理想客户、不适合安装、保底措施、保底追加投资
//   「不是展示给客户的」「内部的账号自己看允许看到」）。只给角色开了「能看内部资料」的账号（auth.js 的 useNotes）：
//   没登录、没权限时整块不出现，也不发请求；客户分享页（ShareView.jsx）不放这一块。3D 场景里也不放。
// 单独一张卡、不放进交付清单（Cart.jsx）：客户分享页也用交付清单，分开放客户页就一定没有这一块。
// 默认收起（销售当着客户演示时不会一眼露出来），展开 / 收起记在这台电脑的浏览器里，所有方案一个样。
// 内容一律当纯文字显示（React 自己转义），字段名也从接口拿，网页文件里没有。
// 样式（2026-11-16 15:35 用户看了第 1 条：「太丑……全是字，非常不好看，不容易抓住重点」「虽然是内部看的、也要注意样式」）：
//   每项一块（11-18 加了「原文备注/限制条件」，共六项），按字段键配图标和颜色（LOOK）；内容一个字不改，只改怎么摆：
//   - 评估节能空间：一行一行看，结尾是「百分数」或「 0」的行排成速查表（左边情况、右边数字徽标），别的行照原样放在表下面当提示；
//   - 理想客户：每条前面带对勾；不适合安装：每条一个红色小标签（带叉）；
//     「一条」按编号算（2026-11-17 用户：「这里就2条，你根据换行自动给我变成4条了」）：有行以编号开头（1、 2. （1） ① 这类）时，
//     每个编号起一条，后面没编号的行并进上一条，条内照原样换行、编号照原样留着；没有编号的照旧每行一条（items）。评估节能空间表下面的提示行同样处理；
//   - 原文备注/限制条件：每条一个小圆点，灰字；保底措施：一句醒目的提示；保底追加投资：普通一行；
//   - 没填的项只占一行淡色小字。头部五个小圆点表示哪几项填了（填了是那一项的颜色）。
//   字段键不认识（以后接口加了新字段）：照普通一行显示，灰色。
// 高度（2026-11-16 自查轮）：展开时先按内容高度来，最多占右栏 62%；交付清单（Cart.jsx）至少留 38%，两张卡加起来放不下时这一张先缩、里面滚动。
//   原来固定上限 45%：1540 × 900 下第 8 条五项只露出 319 / 476 px，要滚；现在第 8、12 条在 1540 × 900 下不用滚（内容少的方案这一张就按内容高，清单多占）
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

// 图标（16 × 16 线条，颜色跟文字走）
const ICON = {
  assess: <path d="M2.5 11a5.5 5.5 0 0 1 11 0M8 11l2.6-3.4M8 11h.01" />, // 仪表
  ideal: <><circle cx="8" cy="8" r="5.5" /><path d="M5.6 8.1l1.7 1.7 3.2-3.4" /></>, // 圆圈对勾
  unfit: <><circle cx="8" cy="8" r="5.5" /><path d="M4.1 11.9l7.8-7.8" /></>, // 禁止
  remark: <path d="M4 2.5h5.5L12.5 5.5v8H4zM9.5 2.5v3h3M6 8.5h4.5M6 11h3" />, // 便签
  fallback: <path d="M8 2l4.8 1.8v3.6c0 3-2.1 5.4-4.8 6.6-2.7-1.2-4.8-3.6-4.8-6.6V3.8zM6 8.2l1.4 1.4L10.2 7" />, // 盾牌
  fallbackCost: <><ellipse cx="8" cy="5" rx="4.5" ry="2" /><path d="M3.5 5v3c0 1.1 2 2 4.5 2s4.5-.9 4.5-2V5M3.5 8v3c0 1.1 2 2 4.5 2s4.5-.9 4.5-2V8" /></>, // 钱币
};
// 每一项的颜色（后台「内部资料」抽屉 Admin.jsx 也用这几个，两边一个样）：tone 图标和标题、soft 图标底色、dot 头部小圆点。深色模式首页只把白 / zinc 色阶反过来，这几种颜色要自己写 dark:
export const LOOK = {
  assess: { tone: "text-brand", soft: "bg-brand-soft", dot: "bg-brand" },
  ideal: { tone: "text-emerald-600 dark:text-emerald-400", soft: "bg-emerald-50 dark:bg-emerald-950/60", dot: "bg-emerald-500" },
  unfit: { tone: "text-rose-600 dark:text-rose-400", soft: "bg-rose-50 dark:bg-rose-950/60", dot: "bg-rose-500" },
  remark: { tone: "text-amber-700 dark:text-amber-400", soft: "bg-amber-50 dark:bg-amber-950/60", dot: "bg-amber-500" },
  fallback: { tone: "text-violet-600 dark:text-violet-400", soft: "bg-violet-50 dark:bg-violet-950/60", dot: "bg-violet-500" },
  fallbackCost: { tone: "text-zinc-600", soft: "bg-zinc-100", dot: "bg-zinc-500" },
};
export const PLAIN = { tone: "text-zinc-600", soft: "bg-zinc-100", dot: "bg-zinc-500" };

export const Icon = ({ k, className = "" }) => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {ICON[k] ?? <circle cx="8" cy="8" r="2" />}
  </svg>
);

const lines = (t) => t.split(/\n+/).map((x) => x.trim()).filter(Boolean);
// 行首编号：1、 2. 3） 10: （1） ① 这类；「1.5 m」这种小数不算（点后面跟数字）
const NUM = /^(?:\d{1,2}\s*(?:[、:：)）]|[.．](?!\d))|[（(]\d{1,2}[）)]|[①-⑳])/;
// 一组行 → 一条一条：有编号时按编号合条（编号前没有编号的行单独成条），没有编号时每行一条
function items(ls) {
  if (!ls.some((s) => NUM.test(s))) return ls;
  const out = [];
  for (const s of ls) if (NUM.test(s) || !out.length) out.push(s);
  else out[out.length - 1] += `\n${s}`;
  return out;
}
// 评估节能空间的一行：结尾是百分数（前面不是数字），或者单独一个 0（前面是空格 / 横杠这类分隔）→ [情况, 数]；
//   情况和数之间的分隔（空格、-、--、逗号、冒号）不显示，其余字一个不少；拆不出来返回 null，照原样显示
function rateRow(s) {
  const m = s.match(/^(.*?\D)\s*[-–—，,:：]*\s*(\d+(?:\.\d+)?%)$/) || s.match(/^(.*?\S)[\s\-–—，,:：]+(0)$/);
  if (!m) return null;
  const label = m[1].replace(/[\s\-–—，,:：]+$/, "");
  return label ? [label, m[2]] : null;
}

function Assess({ text }) {
  const all = lines(text).map((s) => [s, rateRow(s)]);
  const rows = all.filter(([, r]) => r), tips = items(all.filter(([, r]) => !r).map(([s]) => s));
  return (
    <div className="grid gap-1.5">
      {rows.length > 0 && (
        <ul className="m-0 grid list-none overflow-hidden rounded-lg bg-zinc-50 p-0">
          {rows.map(([s, [label, v]], i) => (
            <li key={i} className="flex items-center gap-2.5 border-b border-zinc-100 px-2.5 py-1 last:border-0">
              <span className="min-w-0 flex-1 break-words text-[12.5px] leading-snug text-zinc-700">{label}</span>
              <b className={"min-w-9 shrink-0 rounded-md px-1.5 py-px text-center font-mono text-[13px] font-semibold tabular-nums " + (v === "0" || v === "0%" ? "bg-zinc-200 text-zinc-500" : "bg-brand text-[#fff]")} title={s}>
                {v === "0" ? "0" : v}
              </b>
            </li>
          ))}
        </ul>
      )}
      {tips.map((s, i) => (
        <p key={i} className="m-0 flex gap-1.5 text-[12px] leading-snug text-zinc-500">
          <span aria-hidden="true" className="mt-[5px] size-1 shrink-0 rounded-full bg-zinc-400" />
          <span className="min-w-0 whitespace-pre-line break-words">{s}</span>
        </p>
      ))}
    </div>
  );
}

// 理想客户：每条前面一个小对勾；不适合安装：每条一个红色小标签（带叉），短句一行能放几个。一条几行的照原样换行（whitespace-pre-line）
function Items({ text, k, look }) {
  if (k === "unfit")
    return (
      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
        {items(lines(text)).map((s, i) => (
          <li key={i} className="inline-flex max-w-full items-start gap-1 rounded-md bg-rose-50 px-2 py-1 text-[12.5px] leading-snug text-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
            <svg viewBox="0 0 16 16" width="10" height="10" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="mt-[4px] shrink-0 opacity-70">
              <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
            </svg>
            <span className="min-w-0 whitespace-pre-line break-words">{s}</span>
          </li>
        ))}
      </ul>
    );
  return (
    <ul className="m-0 grid list-none gap-1 p-0">
      {items(lines(text)).map((s, i) => (
        <li key={i} className="flex gap-1.5 text-[13px] leading-snug text-zinc-800">
          <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={"mt-[3px] shrink-0 " + look.tone}>
            <path d="M3.5 8.4l3 3 6-6.4" />
          </svg>
          <span className="min-w-0 whitespace-pre-line break-words">{s}</span>
        </li>
      ))}
    </ul>
  );
}

function Body({ k, text, look }) {
  if (k === "assess") return <Assess text={text} />;
  if (k === "ideal" || k === "unfit") return <Items text={text} k={k} look={look} />;
  if (k === "remark")
    return (
      <ul className="m-0 grid list-none gap-1 p-0">
        {items(lines(text)).map((s, i) => (
          <li key={i} className="flex gap-1.5 text-[12.5px] leading-snug text-zinc-700">
            <span aria-hidden="true" className="mt-[6px] size-1 shrink-0 rounded-full bg-amber-500" />
            <span className="min-w-0 whitespace-pre-line break-words">{s}</span>
          </li>
        ))}
      </ul>
    );
  if (k === "fallback")
    return (
      <p className="m-0 whitespace-pre-line break-words rounded-lg border-l-[3px] border-violet-500 bg-violet-50 px-2.5 py-2 text-[13px] font-medium leading-snug text-violet-900 dark:bg-violet-950/50 dark:text-violet-200">
        {text}
      </p>
    );
  return <p className="m-0 whitespace-pre-line break-words text-[13px] leading-snug text-zinc-800">{text}</p>;
}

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
  const has = (k) => !!f[k]?.trim();
  const filled = data.fields.filter(([k]) => has(k)).length;
  return (
    <section data-ui="internal-notes" className={"flex flex-col overflow-hidden rounded-[10px] bg-white shadow-sm " + (open ? "min-h-[120px] shrink max-h-[62%] max-[900px]:max-h-none" : "shrink-0")}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-3 text-left">
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-zinc-500">
          <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
          <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
        </svg>
        <b className="shrink-0 text-[15px] text-zinc-900">内部参考</b>
        <span className="min-w-0 flex-1 truncate text-xs text-zinc-500">仅内部可见 · 分享链接里没有</span>
        {/* 各项填了哪几项：填了是那一项的颜色，没填是空心灰圈 */}
        <span className="flex shrink-0 items-center gap-1" role="img" aria-label={filled ? `已填 ${filled}/${data.fields.length}` : "未填"} title={data.fields.map(([k, name]) => `${has(k) ? "●" : "○"} ${name}`).join("\n")}>
          {data.fields.map(([k]) => (
            <i key={k} className={"block size-[7px] rounded-full " + (has(k) ? (LOOK[k] ?? PLAIN).dot : "border border-zinc-300")} />
          ))}
        </span>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={"shrink-0 text-zinc-400 transition-transform " + (open ? "rotate-180" : "")}>
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div className="min-h-0 overflow-auto border-t border-zinc-100 px-3.5 pb-2 pt-2">
          {filled ? (
            <div className="grid">
              {data.fields.map(([k, name]) => {
                const look = LOOK[k] ?? PLAIN;
                if (!has(k))
                  return (
                    <p key={k} data-note={k} className="m-0 flex items-center gap-2 border-t border-zinc-100 py-1.5 text-xs text-zinc-400 first:border-0">
                      <span className="grid size-5 shrink-0 place-items-center rounded-md bg-zinc-100"><Icon k={k} className="opacity-60" /></span>
                      <span className="min-w-0 truncate">{name}</span>
                      <span className="ml-auto shrink-0">未填</span>
                    </p>
                  );
                return (
                  <div key={k} data-note={k} className="border-t border-zinc-100 py-2 first:border-0 first:pt-0.5">
                    <div className={"mb-1 flex items-center gap-2 text-[12.5px] font-semibold " + look.tone}>
                      <span className={"grid size-5 shrink-0 place-items-center rounded-md " + look.soft}>
                        <Icon k={k} />
                      </span>
                      <span className="min-w-0">{name}</span>
                    </div>
                    <div className="pl-7">
                      <Body k={k} text={f[k]} look={look} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="m-0 py-1 text-[13px] text-zinc-500">这一条还没填内部资料，管理员可以在后台「内部资料」里填。</p>
          )}
        </div>
      )}
    </section>
  );
}
