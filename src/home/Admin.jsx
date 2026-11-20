// 后台管理（只有管理员账号能进，网址 ?tab=admin；数据都在服务器上，见 server/auth.mjs）。四页：
//   账号与角色：上面角色与折扣（一个角色一行：能看哪几页、看不看价、打几折、能不能发分享链接），下面账号（搜索、按角色 / 状态筛，
//     就地改姓名、角色、单独折扣，重置密码、停用、删除；「新建账号」弹窗建，初始密码在弹窗里显示）。点角色那一行的「N 个」直接筛出这个角色的人。
//   价格：一个型号一个价，产品库和方案库配置清单读同一个（详见 Prices 上面的注释）。改了没保存：底部一直浮着「保存 / 撤销」，
//     tab 上标「N 未保存」，切到别的页、回方案库再回来改动还在，关页面 / 刷新会先问。
//   分享与设置：上面设置（整站要不要登录、链接几天过期、登录保持几天、数据备份），下面分享链接（默认只看有效的，可搜、可筛）。
//   内部资料（2026-11-16，11-18 改成按记录）：方案的内部资料（评估节能空间、理想客户、原文备注 / 限制条件……，只给角色开了「能看内部资料」的账号看，客户分享链接里没有），
//     《方案库整理》表一行一条记录（编号固定，可搜、按绑没绑筛），点一行就地展开：绑 / 解绑首页方案、改各项内容，改了才出现「保存 / 撤销」。谁能看在「账号与角色」的角色表里开关。
//   操作记录：可搜。
// 排法和样式的规矩（2026-11-12 用户：账号多了会把角色顶下去；「不要让我找毛病，设计得合理一些」；「布局和样式很差」）：
//   - 会越来越多的列表（账号、分享链接、操作记录）放页面最下面，一次显示 50 条、底下「再显示」；条数固定、常调的（角色、设置）放上面，一行一项；
//   - 每张卡片一个头：左边标题 + 条数 + 一句说明，右边一排工具（带放大镜的搜索、下拉、分段筛选、主按钮），宽屏一行放下，窄了自动折行；
//   - 表格里就地改的（姓名、角色、折扣）平时看着像文字，鼠标移上去才显出框；行里的操作是轻量文字按钮；改了哪一行，哪一行才出现「保存 / 撤销」；
//   - 说明文字一律一句短话，能靠表头、状态列、按钮看懂的不再写（同一天用户：「文字太多了很花眼」「尽量都简写」）；
//   - 控件用 React Bits 现成的（同一天用户：可以用 reactbits 组件库现有的）：分段切换 RubberSegment（和首页顶栏同一个）、
//     下拉 GlideSelect、开关 SquishSwitch（后两个在 app/ui/reactbits/，原样不改；外观在这里传颜色、在 home.css 的 .bbx-glide 调，深浅色跟着主题变量走）。
// 2026-11-11 用户：销售分几档、每档折扣、链接过期、页面权限、价格这些都由后台 admin 账号调。
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { api, refreshPrices, refreshNotes } from "./auth.js";
import { Modal } from "./Account.jsx";
import RubberSegment from "./RubberSegment.jsx";
import GlideSelect from "../../app/ui/reactbits/GlideSelect/GlideSelect.tsx";
import SquishSwitch from "../../app/ui/reactbits/SquishSwitch/SquishSwitch.tsx";
import { siteUrl, apiUrl } from "../../app/base.ts";
import { PRODUCT_GROUPS, productIdOf, thumbOf, NODE, SCHEMES } from "./model.js";
import { priceUses } from "./cart.js";
import { writeXlsx } from "./xlsx.js";
import { LOOK, PLAIN, Icon } from "./InternalNotes.jsx"; // 抽屉里各项的图标、颜色和首页「内部参考」一样
import { describe } from "./device.js"; // 操作记录的「设备」：老记录只有 User-Agent 原文，这里再认
import { exportSheets } from "./notes-table.js"; // 表格只有一种：房工的《方案库整理》表（2026-11-18 用户：「统一一下，包括导入时候的模板和要求」）

const PAGE_NAME = { schemes: "方案库", ai: "AI 找方案", products: "产品库", scenes: "场景库" };
// 「设置」里的「显示价格」关着时（2026-11-12 用户：要拿管理员账号给客户演示、价格不准，管理员也不能看到价格）不放「价格」这一页
const SECTIONS = [
  ["users", "账号与角色"],
  ["prices", "价格"],
  ["shares", "分享与设置"],
  ["notes", "内部资料"],
  ["audit", "操作记录"],
];
const STEP = 50; // 长列表一次显示几条
const card = "rounded-2xl bg-white p-5 shadow-sm";
// 工具条、表单里的输入框（灰底）；表格里就地改的（cell：平时透明，鼠标移上去显出框，点进去白底蓝圈）
const input = "h-9 rounded-lg bg-zinc-100 px-3 text-[13px] text-zinc-900 outline-none placeholder:text-zinc-400 focus:ring-2 focus:ring-brand/40";
const cell = "h-8 rounded-md bg-transparent px-2 text-[13px] text-zinc-900 outline-none ring-1 ring-inset ring-transparent placeholder:text-zinc-400 hover:ring-zinc-200 focus:bg-white focus:ring-2 focus:ring-brand/40";
const btn = "h-9 shrink-0 cursor-pointer rounded-lg px-3.5 text-[13px] font-medium disabled:cursor-default disabled:opacity-40";
const primary = btn + " bg-zinc-900 text-white hover:bg-black";
const ghost = btn + " bg-white text-zinc-700 ring-1 ring-zinc-200 hover:text-zinc-900";
// 表格行里的小按钮：文字样式，鼠标移上去才有底色
const act2 = "h-8 shrink-0 cursor-pointer rounded-md px-2.5 text-[13px] text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent";
const danger = act2 + " hover:text-red-600";
// 表头：灰底一条、圆角、字深一点加粗，和下面的行一眼分开（11-19 用户「父子级，表格标头不明显」）；后台所有表格共用
const th = "whitespace-nowrap bg-zinc-100 px-2.5 py-2.5 text-left text-xs font-semibold text-zinc-600 first:rounded-l-lg last:rounded-r-lg";
const td = "border-b border-zinc-100 px-2.5 py-2 align-middle text-[13px] text-zinc-700";
const when = (t) => (t ? new Date(t).toLocaleString("zh-CN", { hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—");
const has = (kw, ...xs) => !kw || xs.join(" ").toLowerCase().includes(kw.trim().toLowerCase());
const copy = (t) => navigator.clipboard?.writeText(t).catch(() => {});

// 卡片头：左边标题 + 条数 + 说明，右边工具
function Head({ title, count, note, children }) {
  return (
    <div className="mb-3 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="min-w-0 flex-[1_1_300px]">
        <b className="text-[15px] text-zinc-900">{title}</b>
        {count != null && <span className="ms-1.5 text-[13px] text-zinc-400">{count}</span>}
        {note && <p className="m-0 mt-1 text-xs leading-relaxed text-zinc-500">{note}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
// 下拉：React Bits 的 GlideSelect。options：[{ value, label, tag }]（tag 是菜单里右边的灰字，例如人数）；quiet：表格里就地改的那种
function Select({ quiet, className = "", value, onChange, options, ariaLabel, menuWidth = 180 }) {
  return (
    <GlideSelect
      className={"bbx-glide " + (quiet ? "quiet " : "") + className}
      value={value}
      onChange={(v) => onChange(v)}
      options={options}
      ariaLabel={ariaLabel}
      accentColor="var(--color-brand)"
      surfaceColor="var(--color-white)"
      highlightColor="var(--color-zinc-100)"
      textColor="var(--color-zinc-900)"
      menuWidth={menuWidth}
    />
  );
}
// 搜索框：前面放大镜，有字时后面一个 ×
function Search({ value, onChange, placeholder, className = "w-56" }) {
  return (
    <span className={"relative inline-flex " + className}>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-zinc-400" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="7" cy="7" r="4.5" />
        <path d="M10.5 10.5L14 14" />
      </svg>
      <input type="search" className={input + " w-full pl-8 pr-7 [&::-webkit-search-cancel-button]:hidden"} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      {value && (
        <button type="button" aria-label="清空" onClick={() => onChange("")} className="absolute right-1.5 top-1/2 grid size-6 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-zinc-400 hover:text-zinc-700">
          ×
        </button>
      )}
    </span>
  );
}
// 开关：React Bits 的 SquishSwitch，缩到 36×20、品牌蓝；label 是右边的字（点字也能切）
function Switch({ on, onChange, label = "", ariaLabel, dim }) {
  return (
    <SquishSwitch
      className={"text-[13px] " + (dim ? "text-zinc-400" : "text-zinc-700")}
      checked={on}
      onChange={onChange}
      label={label}
      ariaLabel={ariaLabel || label}
      width={36}
      height={20}
      radius={10}
      trackColor="var(--color-zinc-300)"
      trackOnColor="var(--color-brand)"
      thumbColor="#fff"
      thumbOnColor="#fff"
    />
  );
}
// 分段切换：React Bits 的 RubberSegment（首页顶栏同一个），白色滑块、灰底，和输入框一样高。items：[[值, 名字, 条数]]
function Seg({ value, onChange, items, ariaLabel, size = "md" }) {
  return (
    <RubberSegment
      items={items.map(([k, t, n]) => ({
        value: k,
        label: (
          <>
            {t}
            {n != null && n !== "" && <span className="ms-1 text-xs opacity-60">{n}</span>}
          </>
        ),
      }))}
      value={value}
      onChange={onChange}
      size={size}
      radius={8}
      inset={2}
      equalSlots={false}
      draggable={false}
      trackColor="var(--color-zinc-100)"
      thumbColor="var(--color-white)"
      textColor="var(--color-zinc-600)"
      activeTextColor="var(--color-zinc-900)"
      aria-label={ariaLabel}
    />
  );
}
// 状态小圆点：正常绿、其他灰
const Dot = ({ on, children }) => (
  <span className={"inline-flex items-center gap-1.5 whitespace-nowrap " + (on ? "text-zinc-700" : "text-zinc-400")}>
    <i className={"size-1.5 rounded-full " + (on ? "bg-emerald-500" : "bg-zinc-300")} />
    {children}
  </span>
);
// 长列表底下：再显示 50 条
function More({ total, shown, onMore }) {
  if (shown >= total) return null;
  return (
    <div className="mt-3 flex justify-center">
      <button type="button" className={ghost} onClick={onMore}>
        再显示 {Math.min(STEP, total - shown)} 条（还有 {total - shown} 条）
      </button>
    </div>
  );
}
const Empty = ({ children }) => <p className="m-0 py-8 text-center text-[13px] text-zinc-500">{children}</p>;
function Table({ cols, children }) {
  return (
    // 宽屏不加横向滚动：加了会把行里下拉的菜单切掉；窄屏才横向滚
    <div className="-mx-2.5 px-2.5 max-[1000px]:overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            {cols.map((t, i) => (
              <th key={i} className={th}>
                {t}
              </th>
            ))}
          </tr>
        </thead>
        {children}
      </table>
    </div>
  );
}

// 价格改了还没保存的：放在这里而不是组件里，切到别的页、回方案库再进后台，改动都还在（关页面 / 刷新会先问）
let priceDraft = {};

// 操作结果的提示：页面顶上居中弹出、盖在抽屉上面（2026-11-18 用户：「做弹窗的提示，而不是这种」——原来是页面里一条横幅，挤着下面的内容）。
//   成功的 2.5 秒自己消失，出错的 6 秒；重置密码给的新密码不自动消失（要复制），点 × 才关
function Toast({ msg, clear }) {
  useEffect(() => {
    if (msg.secret) return;
    const t = setTimeout(() => clear(null), msg.ok ? 2500 : 6000);
    return () => clearTimeout(t);
  }, [msg, clear]);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-5 z-[60] flex justify-center px-4">
      <div role={msg.ok ? "status" : "alert"} data-ui="toast" className="bbx-toast pointer-events-auto flex max-w-[min(620px,100%)] items-center gap-2.5 rounded-xl bg-zinc-900 py-2.5 pe-2 ps-3.5 text-[13px] leading-relaxed text-white shadow-xl">
        <span className={"grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold " + (msg.ok ? "bg-emerald-500 text-white" : "bg-amber-400 text-zinc-900")} aria-hidden="true">
          {msg.ok ? "✓" : "!"}
        </span>
        {msg.secret ? (
          <>
            <span className="min-w-0">
              {msg.secret.label}：<b className="font-mono text-[15px] tracking-wide">{msg.secret.value}</b>
              <span className="block text-xs text-white/60">只显示这一次，复制发给本人；本人登录后可以在右上角改密码</span>
            </span>
            <button type="button" className="h-8 shrink-0 cursor-pointer rounded-lg bg-white/15 px-3 text-[13px] font-medium hover:bg-white/25" onClick={() => copy(msg.secret.value)}>
              复制
            </button>
          </>
        ) : (
          <span className="min-w-0">{msg.text}</span>
        )}
        <button type="button" onClick={() => clear(null)} className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-base leading-none text-white/50 hover:bg-white/10 hover:text-white" aria-label="关闭提示">
          ×
        </button>
      </div>
    </div>
  );
}

export default function Admin() {
  const [sec, setSec] = useState("users");
  const [d, setD] = useState(null);
  const [msg, setMsgState] = useState(null); // { text, ok } 或 { secret: { label, value } }
  const [msgN, setMsgN] = useState(0); // 第几次提示：连着两次一样的提示（例如连点两次保存）也重新弹、重新计时
  const setMsg = useCallback((m) => (setMsgState(m), m && setMsgN((n) => n + 1)), []);
  const [roleF, setRoleF] = useState(""); // 账号列表按角色筛（点角色那一行的「N 个」）
  const [edit, setEditState] = useState(priceDraft);
  const setEdit = (v) => ((priceDraft = v), setEditState(v));
  const dirty = Object.keys(edit).length;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => (e.preventDefault(), (e.returnValue = ""));
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [dirty]);
  const load = () => api("admin/state").then(setD, (e) => setMsg({ text: e.message }));
  useEffect(() => void load(), []);
  // 改了东西：发给接口，成功后重新拿一遍；接口返回密码的（重置密码）弹出来给管理员复制
  const act = async (path, body, label) => {
    try {
      const j = await api(path, body);
      await load();
      setMsg(j.password ? { secret: { label, value: j.password } } : { ok: true, text: label });
      return j;
    } catch (e) {
      setMsg({ text: e.message });
      return null;
    }
  };
  // 价格总开关关着：不放「价格」页；正停在价格页时关掉，回到「账号与角色」
  const secs = SECTIONS.filter(([k]) => k !== "prices" || d?.settings?.showPrices);
  const cur = secs.some(([k]) => k === sec) ? sec : "users";
  const pickRole = (id) => (setRoleF(id), setTimeout(() => document.getElementById("bbx-users")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0));
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* 每次切过来都重新拿一遍：别人刚发的分享链接、刚登录的时间都能看到 */}
        <RubberSegment
          items={secs.map(([k, t]) => ({ value: k, label: k === "prices" && dirty > 0 ? <>{t}<span className="ms-1.5 text-xs font-semibold text-amber-600">{dirty} 未保存</span></> : t }))}
          value={cur}
          onChange={(k) => (setSec(k), setMsg(null), load())}
          size="md"
          radius={10}
          inset={3}
          equalSlots={false}
          draggable={false}
          trackColor="var(--color-zinc-200)"
          thumbColor="var(--color-white)"
          textColor="var(--color-zinc-600)"
          activeTextColor="var(--color-zinc-900)"
          aria-label="后台分区"
        />
      </div>
      {msg && <Toast key={msgN} msg={msg} clear={setMsg} />}
      {!d ? (
        <div className={card}>正在读取……</div>
      ) : cur === "users" ? (
        <>
          <Roles d={d} act={act} onPick={pickRole} />
          <Users d={d} act={act} reload={load} roleF={roleF} setRoleF={setRoleF} />
        </>
      ) : cur === "prices" ? (
        <Prices d={d} act={act} edit={edit} setEdit={setEdit} />
      ) : cur === "shares" ? (
        <>
          <Settings d={d} act={act} />
          <Shares d={d} act={act} />
        </>
      ) : cur === "notes" ? (
        <Notes d={d} act={act} />
      ) : (
        <Audit />
      )}
    </div>
  );
}

// ---------- 角色与折扣：一个角色一行（角色就几个，常要调，放上面） ----------
function Roles({ d, act, onPick }) {
  const [adding, setAdding] = useState(false);
  return (
    <div className={card}>
      <Head title="角色与折扣" count={d.roles.length} note="决定能看的页面、价格折扣和分享权限">
        {!adding && (
          <button type="button" className={primary} onClick={() => setAdding(true)}>
            ＋ 新建角色
          </button>
        )}
      </Head>
      <Table cols={["角色", "能看的页面", "价格", "分享给客户", "内部资料", "账号", ""]}>
        <tbody>
          {adding && <RoleRow r={{ name: "", pages: Object.keys(PAGE_NAME), showPrice: true, canShare: false, notes: false, pct: 100 }} d={d} act={act} onDone={() => setAdding(false)} />}
          {d.roles.map((r) => (
            <RoleRow key={JSON.stringify(r)} r={r} d={d} act={act} onPick={onPick} />
          ))}
        </tbody>
      </Table>
    </div>
  );
}
function RoleRow({ r, d, act, onDone, onPick }) {
  // notes：接口按实际算好给的（老库没有这一项的：「默认（原价）」当开、其余当关）
  const pick = (x) => ({ name: x.name, pages: x.pages, showPrice: x.showPrice, canShare: x.canShare, notes: !!x.notes, pct: x.pct });
  const [f, setF] = useState(pick(r));
  const isNew = !r.id;
  const n = d.users.filter((u) => u.roleId === r.id).length;
  const changed = JSON.stringify(f) !== JSON.stringify(pick(r));
  const save = async () => {
    const ok = await act("admin/role", isNew ? { op: "create", ...f, pct: Number(f.pct) } : { op: "update", id: r.id, ...f, pct: Number(f.pct) }, isNew ? `已建角色「${f.name}」` : `已保存「${f.name}」`);
    if (ok && onDone) onDone();
  };
  return (
    <tr data-ui="role-row" className={isNew ? "bg-brand-soft/50" : changed ? "bg-amber-50/60" : ""}>
      <td className={td}>
        <span className="inline-flex items-center gap-1.5">
          <input className={cell + " w-32 font-semibold"} placeholder="角色名字" title="点击改名字" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus={isNew} />
          {r.builtin && <span className="shrink-0 rounded bg-zinc-100 px-1.5 text-[11px] leading-5 text-zinc-500">自带</span>}
        </span>
      </td>
      {r.admin ? (
        <td colSpan={4} className={td + " text-zinc-500"}>
          全部页面 · 看原价 · 能发分享链接 · 看内部资料 · 能进后台管理
        </td>
      ) : (
        <>
          <td className={td}>
            <span className="inline-flex flex-wrap gap-x-3 gap-y-1">
              {Object.entries(PAGE_NAME).map(([k, t]) => (
                <label key={k} className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap">
                  <input type="checkbox" className="size-4 accent-[#1f65ff]" checked={f.pages.includes(k)} onChange={(e) => setF({ ...f, pages: e.target.checked ? [...f.pages, k] : f.pages.filter((x) => x !== k) })} />
                  {t}
                </label>
              ))}
            </span>
          </td>
          <td className={td + " whitespace-nowrap"}>
            <span className="inline-flex items-center gap-2">
              <Switch on={f.showPrice} onChange={(v) => setF({ ...f, showPrice: v })} ariaLabel="能看价格" />
              {f.showPrice ? (
                <span className="inline-flex items-center gap-1 text-zinc-600">
                  原价的
                  <input className={cell + " w-12 text-center"} inputMode="numeric" title="点击改折扣" value={f.pct} onChange={(e) => setF({ ...f, pct: e.target.value.replace(/\D/g, "").slice(0, 3) })} />%
                  <span className="text-xs text-zinc-400">{Number(f.pct) >= 100 ? "原价" : `${+(Number(f.pct) / 10).toFixed(1)} 折`}</span>
                </span>
              ) : (
                <span className="text-zinc-400">看不到价格</span>
              )}
            </span>
          </td>
          <td className={td + " whitespace-nowrap"}>
            <Switch on={f.canShare} onChange={(v) => setF({ ...f, canShare: v })} label={f.canShare ? "能发" : "不能发"} ariaLabel="能发分享链接" dim={!f.canShare} />
          </td>
          <td className={td + " whitespace-nowrap"}>
            <Switch on={f.notes} onChange={(v) => setF({ ...f, notes: v })} label={f.notes ? "能看" : "不能看"} ariaLabel="能看内部资料" dim={!f.notes} />
          </td>
        </>
      )}
      <td className={td + " whitespace-nowrap"}>
        {isNew ? (
          <span className="text-zinc-400">—</span>
        ) : (
          <button type="button" className="cursor-pointer text-brand hover:underline" onClick={() => onPick(r.id)} title="只看这个角色的账号">
            {n} 个
          </button>
        )}
      </td>
      <td className={td + " w-px whitespace-nowrap text-right"}>
        <span className="inline-flex items-center gap-1">
          {onDone && (
            <button type="button" className={act2} onClick={onDone}>
              取消
            </button>
          )}
          {changed && !isNew && (
            <button type="button" className={act2} onClick={() => setF(pick(r))}>
              撤销
            </button>
          )}
          {(isNew || changed) && (
            <button type="button" className={primary + " h-8 rounded-md px-3"} disabled={!f.name.trim()} onClick={save}>
              {isNew ? "建好" : "保存"}
            </button>
          )}
          {!isNew && !r.builtin && !changed && (
            <button type="button" className={danger} disabled={n > 0} title={n ? `还有 ${n} 个账号在用，先换角色` : ""} onClick={() => confirm(`删掉角色「${r.name}」？`) && act("admin/role", { op: "delete", id: r.id }, `已删角色「${r.name}」`)}>
              删除
            </button>
          )}
        </span>
      </td>
    </tr>
  );
}

// ---------- 账号：会越来越多，放最下面 ----------
// 新建账号：弹窗里填，建好以后初始密码就在弹窗里显示、复制
function NewUser({ d, reload, onClose }) {
  const [f, setF] = useState({ username: "", name: "", roleId: "default" });
  const [err, setErr] = useState("");
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const j = await api("admin/user", { op: "create", ...f });
      setDone({ username: f.username, password: j.password });
      reload();
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };
  const field = "h-10 w-full rounded-lg bg-zinc-100 px-3 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:ring-2 focus:ring-brand/40";
  return (
    <Modal title={done ? "账号已建好" : "新建账号"} onClose={onClose}>
      {done ? (
        <div className="grid gap-3 text-[13px] text-zinc-600">
          <p className="m-0">
            <b className="text-zinc-900">{done.username}</b> 的初始密码只显示这一次，复制发给本人：
          </p>
          <div className="flex gap-2">
            <input readOnly value={done.password} onFocus={(e) => e.target.select()} className={field + " font-mono tracking-wide"} />
            <button type="button" className={primary + " h-10"} onClick={() => copy(done.password)}>
              复制
            </button>
          </div>
          <div className="mt-1 flex justify-end gap-2">
            <button type="button" className={ghost} onClick={() => (setDone(null), setF({ ...f, username: "", name: "" }))}>
              再建一个
            </button>
            <button type="button" className={primary} onClick={onClose}>
              完成
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="grid gap-3 text-[13px]">
          <label className="grid gap-1.5">
            <span className="text-zinc-600">账号</span>
            <input className={field} placeholder="字母或数字，如 zhangsan" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} required autoFocus />
          </label>
          <label className="grid gap-1.5">
            <span className="text-zinc-600">姓名</span>
            <input className={field} placeholder="如 张三" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          </label>
          <div className="grid gap-1.5">
            <span className="text-zinc-600">角色</span>
            <Select className="w-full" value={f.roleId} onChange={(v) => setF({ ...f, roleId: v })} options={d.roles.map((r) => ({ value: r.id, label: r.name }))} ariaLabel="角色" menuWidth={352} />
          </div>
          {err && <p className="m-0 text-red-600">{err}</p>}
          <div className="mt-1 flex justify-end gap-2">
            <button type="button" className={ghost} onClick={onClose}>
              取消
            </button>
            <button className={primary} disabled={busy || !f.username.trim()}>
              新建
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
function Users({ d, act, reload, roleF, setRoleF }) {
  const [creating, setCreating] = useState(false);
  const [kw, setKw] = useState("");
  const [st, setSt] = useState("all");
  const [lim, setLim] = useState(STEP);
  const okState = (u) => st === "all" || (st === "off") === !!u.disabled;
  const list = d.users.filter((u) => (!roleF || u.roleId === roleF) && okState(u) && has(kw, u.username, u.name));
  const filtered = roleF || st !== "all" || kw.trim();
  const reset = (f) => (f(), setLim(STEP));
  const off = d.users.filter((u) => u.disabled).length;
  return (
    <div id="bbx-users" className={card + " scroll-mt-4"}>
      <Head title="账号" count={d.users.length} note="停用或重置密码后立即下线">
        <Search value={kw} onChange={(v) => reset(() => setKw(v))} placeholder="搜账号、姓名" className="w-48" />
        <Select className="w-40" value={roleF} onChange={(v) => reset(() => setRoleF(v))} ariaLabel="按角色筛" options={[{ value: "", label: "全部角色", tag: String(d.users.length) }, ...d.roles.map((r) => ({ value: r.id, label: r.name, tag: String(d.users.filter((u) => u.roleId === r.id).length) }))]} />
        <Seg value={st} onChange={(v) => reset(() => setSt(v))} ariaLabel="按状态筛" items={[["all", "全部", d.users.length], ["on", "正常", d.users.length - off], ["off", "已停用", off]]} />
        <button type="button" className={primary} onClick={() => setCreating(true)}>
          ＋ 新建账号
        </button>
      </Head>
      {creating && <NewUser d={d} reload={reload} onClose={() => setCreating(false)} />}
      {filtered && (
        <div className="mb-1 flex items-center gap-2 text-xs text-zinc-500">
          筛出 {list.length} 个
          <button type="button" className="cursor-pointer text-brand hover:underline" onClick={() => reset(() => (setKw(""), setRoleF(""), setSt("all")))}>
            清除筛选
          </button>
        </div>
      )}
      {!list.length ? (
        <Empty>没有符合的账号</Empty>
      ) : (
        <Table cols={["账号", "姓名", "角色", "单独折扣", "状态", "最近登录", ""]}>
          <tbody>
            {list.slice(0, lim).map((u) => (
              <UserRow key={`${u.id}:${u.name}:${u.pct}:${u.roleId}:${u.disabled}`} u={u} d={d} act={act} />
            ))}
          </tbody>
        </Table>
      )}
      <More total={list.length} shown={lim} onMore={() => setLim(lim + STEP)} />
    </div>
  );
}
function UserRow({ u, d, act }) {
  const [name, setName] = useState(u.name);
  const [pct, setPct] = useState(u.pct ?? "");
  const role = d.roles.find((r) => r.id === u.roleId);
  const self = u.id === d.me;
  const up = (body, label) => act("admin/user", { op: "update", id: u.id, ...body }, label);
  return (
    <tr data-ui="user-row">
      <td className={td + " whitespace-nowrap"}>
        <b className={"font-semibold " + (u.disabled ? "text-zinc-400" : "text-zinc-900")}>{u.username}</b>
        {self && <span className="ms-1 text-xs text-zinc-400">（我）</span>}
        {/* 钉钉扫码自动建的账号（11-19）：标一下，昵称放悬停 */}
        {u.dt && (
          <span title={`钉钉扫码建的账号${u.dt.nick ? `，钉钉昵称「${u.dt.nick}」` : ""}${u.hasPw ? "；也设了密码" : "；没有密码"}`} className="ms-1.5 rounded bg-sky-50 px-1.5 py-0.5 text-[11px] font-medium text-sky-700">
            钉钉
          </span>
        )}
      </td>
      <td className={td}>
        <input className={cell + " w-28"} title="点击改姓名" placeholder="没填" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => name !== u.name && up({ name }, `已改 ${u.username} 的姓名`)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
      </td>
      <td className={td}>
        <Select quiet className="w-36" value={u.roleId} onChange={(v) => v !== u.roleId && up({ roleId: v }, `已把 ${u.username} 换到「${d.roles.find((r) => r.id === v)?.name}」`)} ariaLabel={`${u.username} 的角色`} options={d.roles.filter((r) => !u.dt || !r.admin).map((r) => ({ value: r.id, label: r.name }))} />
      </td>
      <td className={td + " whitespace-nowrap"}>
        {role?.admin ? (
          <span className="px-2 text-zinc-400">原价</span>
        ) : (
          <span className="inline-flex items-center gap-0.5 text-zinc-500">
            <input className={cell + " w-12 text-center"} inputMode="numeric" title={`单独折扣，空着跟角色（${role?.pct ?? 100}%）`} placeholder={`${role?.pct ?? 100}`} value={pct} onChange={(e) => setPct(e.target.value.replace(/\D/g, "").slice(0, 3))} onBlur={() => String(pct) !== String(u.pct ?? "") && up({ pct: pct === "" ? null : Number(pct) }, `已改 ${u.username} 的折扣`)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />%
            {pct === "" && <span className="ms-1 text-xs text-zinc-400">跟角色</span>}
          </span>
        )}
      </td>
      <td className={td}>
        <Dot on={!u.disabled}>{u.disabled ? "已停用" : "正常"}</Dot>
      </td>
      <td className={td + " whitespace-nowrap text-zinc-500"}>{when(u.lastLoginAt)}</td>
      <td className={td + " w-px whitespace-nowrap text-right"}>
        <span className="inline-flex items-center gap-1">
          <button type="button" className={act2} onClick={() => confirm(u.hasPw === false ? `给 ${u.username} 生成一个密码？之后这个账号也能用账号密码登录。` : `给 ${u.username} 重新生成一个密码？旧密码马上失效。`) && act("admin/user", { op: "reset", id: u.id }, `${u.username} 的新密码`)}>
            {u.hasPw === false ? "设密码" : "重置密码"}
          </button>
          {!self && (
            <button type="button" className={act2} onClick={() => act("admin/user", { op: u.disabled ? "enable" : "disable", id: u.id }, u.disabled ? `已启用 ${u.username}` : `已停用 ${u.username}`)}>
              {u.disabled ? "启用" : "停用"}
            </button>
          )}
          {!self && (
            <button type="button" className={danger} onClick={() => confirm(`删掉账号 ${u.username}？删了不能恢复（只想暂时不让用，点「停用」）。`) && act("admin/user", { op: "delete", id: u.id }, `已删除 ${u.username}`)}>
              删除
            </button>
          )}
        </span>
      </td>
    </tr>
  );
}

// ---------- 价格 ----------
// 一行一个价格，和前台一一对上（2026-11-12 用户：后台改了，产品库和方案库索引里都要一致）：
//   ① 产品库的每个型号：产品库卡片、产品详情页、方案库配置清单都读这一个价（配置清单里方案原文写法不同的，例如「变频柜」「回水温度+变送器」，已经对到产品库型号上）；
//   ② 方案库里另有的设备：产品库里没有这个型号，只在配置清单里按原文名字显示；
//   ③ 服务器上有价、但前台哪儿都不显示的（旧写法，例如「比例调节阀」配置清单按「电动阀」的价算）：单独列在最后，清空保存就删掉。
// 列表有五六十行，保存按钮浮在底部（改了才出现），改到下面不用再滚回顶上保存。
function Prices({ d, act, edit, setEdit }) {
  const [kw, setKw] = useState("");
  const [onlyEmpty, setOnlyEmpty] = useState(false);
  const groups = useMemo(() => {
    const uses = priceUses();
    const raws = (id, name) => [...(uses[id]?.raws || [])].filter((r) => r !== id && r !== name);
    const lib = new Set(PRODUCT_GROUPS.flatMap((g) => g.list.map((p) => p.id)));
    const out = PRODUCT_GROUPS.map((g) => ({
      title: g.title,
      note: "产品库、方案库共用",
      rows: g.list.map((p) => {
        const name = p.third ? p.name : p.id;
        return { id: p.id, name, img: p.img, lib: true, n: uses[p.id]?.schemes.size || 0, raws: raws(p.id, name) };
      }),
    }));
    out.push({
      title: "方案库里另有的设备",
      note: "只在方案库清单显示",
      rows: Object.entries(uses)
        .filter(([id]) => !lib.has(id))
        .map(([id, u]) => ({ id, name: u.name, img: u.img, n: u.schemes.size, raws: raws(id, u.name) })),
    });
    const used = new Set([...lib, ...Object.keys(uses)]);
    out.push({
      title: "前台没用到的价格",
      note: "前台不显示，清空保存即删除",
      rows: Object.keys(d.prices)
        .filter((id) => !used.has(id))
        .map((id) => {
          const to = productIdOf(id);
          const p = PRODUCT_GROUPS.flatMap((g) => g.list).find((x) => x.id === to);
          return { id, name: id, img: thumbOf(to), orphan: p && used.has(to) ? `交付清单里按「${p.third ? p.name : p.id}」的价算` : "没有方案用到" };
        }),
    });
    return out;
  }, [d.prices]);
  const hit = (x) => has(kw, x.id, x.name, ...(x.raws || [])) && (!onlyEmpty || (!x.orphan && !d.prices[x.id]));
  const empty = groups.flatMap((g) => g.rows).filter((x) => !x.orphan && !d.prices[x.id]).length;
  const n = Object.keys(edit).length;
  const orig = (id) => (d.prices[id] ? String(d.prices[id].price) : "");
  // 改回和原来一样的数，就不算改过
  const change = (id, v) => {
    const { [id]: _, ...rest } = edit; // eslint-disable-line no-unused-vars
    setEdit(v === orig(id) ? rest : { ...edit, [id]: v });
  };
  const save = async () => {
    if (await act("admin/prices", { set: Object.fromEntries(Object.entries(edit).map(([k, v]) => [k, v === "" ? null : Number(v)])) }, `已保存 ${n} 个价格`)) {
      setEdit({});
      refreshPrices(); // 同一页面切回产品库、方案库就是新价，不用刷新
    }
  };
  const where = (x) => (x.orphan ? <span className="text-amber-800">{x.orphan}</span> : [x.lib && "产品库", x.n && `方案库 ${x.n} 条`].filter(Boolean).join(" · ") || "—");
  const shown = groups.map((g) => ({ ...g, rows: g.rows.filter(hit) })).filter((g) => g.rows.length);
  return (
    <div className={card}>
      <Head title="价格" note="填原价，各账号看到的是原价 × 折扣">
        <Search value={kw} onChange={setKw} placeholder="搜型号、名字" className="w-60" />
        <Seg value={onlyEmpty ? "empty" : "all"} onChange={(v) => setOnlyEmpty(v === "empty")} ariaLabel="只看没填价的" items={[["all", "全部"], ["empty", "没填价的", empty]]} />
      </Head>
      {!shown.length ? (
        <Empty>{onlyEmpty && !kw ? "前台用到的都填了价" : "没有符合的产品"}</Empty>
      ) : (
        <Table cols={["产品", "前台在哪显示", "原价（元）", "状态"]}>
          {shown.map((g) => (
            <tbody key={g.title} data-ui="price-group">
              <tr>
                <td colSpan={4} className="px-2.5 pb-1.5 pt-5 text-[13px]">
                  <b className="text-zinc-900">{g.title}</b>
                  <span className="ms-1.5 text-zinc-400">{g.rows.length}</span>
                  <span className="ms-3 text-xs text-zinc-500">{g.note}</span>
                </td>
              </tr>
              {g.rows.map((x) => {
                const p = d.prices[x.id];
                const v = edit[x.id] ?? orig(x.id);
                return (
                  <tr key={x.id} data-ui="price-row" className={x.id in edit ? "bg-amber-50/60" : x.orphan ? "opacity-60" : ""}>
                    <td className={td}>
                      <span className="inline-flex items-center gap-3">
                        {/* 缩略图和配置清单同一套（assets/products/）；产品库里没有的设备留个灰框 */}
                        <span className="block size-10 shrink-0 overflow-hidden rounded-lg bg-zinc-100">{x.img && <img src={x.img} alt="" loading="lazy" className="block size-full object-cover" />}</span>
                        <span className="grid">
                          <b className="font-semibold text-zinc-900">{x.name}</b>
                          {x.raws?.length > 0 && <small className="text-xs text-zinc-400">原文：{x.raws.join("、")}</small>}
                        </span>
                      </span>
                    </td>
                    <td className={td + " text-xs text-zinc-500"}>{where(x)}</td>
                    <td className={td}>
                      <input className={input + " h-8 w-28 " + (x.id in edit ? "ring-2 ring-amber-400/60" : "")} inputMode="decimal" value={v} placeholder="没填" onChange={(e) => change(x.id, e.target.value.replace(/[^\d.]/g, ""))} />
                    </td>
                    <td className={td + " text-xs"}>
                      {x.id in edit ? <span className="text-amber-800">未保存</span> : !p ? <span className="text-zinc-400">没填</span> : p.mock ? <span className="text-amber-800" title="开发时估的占位数，要换成真实价">模拟价</span> : <span className="text-zinc-500">已填</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          ))}
        </Table>
      )}
      {n > 0 && (
        <div data-ui="price-save-bar" className="sticky bottom-4 z-30 mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-zinc-900 px-4 py-3 text-[13px] text-white shadow-lg">
          <span>{n} 个价格未保存</span>
          <span className="ms-auto inline-flex gap-2">
            <button type="button" className={btn + " bg-white/15 text-white hover:bg-white/25"} onClick={() => setEdit({})}>
              撤销
            </button>
            <button type="button" className={btn + " bg-white text-zinc-900 hover:bg-zinc-100"} onClick={save}>
              保存（{n}）
            </button>
          </span>
        </div>
      )}
    </div>
  );
}

// ---------- 设置（几项固定的，放上面） ----------
function Settings({ d, act }) {
  const [f, setF] = useState(d.settings);
  const changed = JSON.stringify(f) !== JSON.stringify(d.settings);
  const row = "grid grid-cols-[160px_1fr] items-center gap-x-4 gap-y-1 border-b border-zinc-100 py-3 last:border-0 max-[700px]:grid-cols-1";
  const label = "text-[13px] font-semibold text-zinc-900";
  const hint = "m-0 text-xs leading-relaxed text-zinc-500";
  return (
    <div className={card}>
      <Head title="设置">
        {/* 和角色一样：改了才出现「保存 / 撤销」 */}
        {changed && (
          <>
            <button type="button" className={ghost} onClick={() => setF(d.settings)}>
              撤销
            </button>
            <button type="button" className={primary} onClick={async () => (await act("admin/settings", { ...f, shareDays: Number(f.shareDays), sessionDays: Number(f.sessionDays) }, f.showPrices !== d.settings.showPrices ? (f.showPrices ? "已打开价格显示" : "已关闭价格显示，所有账号都看不到价格") : "设置已保存")) && refreshPrices()}>
              保存
            </button>
          </>
        )}
      </Head>
      {/* 价格总开关：放第一行（2026-11-12 用户：控制所有账号的价格显示） */}
      <div className={row}>
        <span className={label}>显示价格</span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Switch on={!!f.showPrices} onChange={(v) => setF({ ...f, showPrices: v })} label={f.showPrices ? "打开" : "关掉"} ariaLabel="显示价格" />
          <span className={hint}>{f.showPrices ? "按角色看价" : "所有账号都不显示价格，包括管理员"}</span>
        </span>
      </div>
      <div className={row}>
        <span className={label}>必须登录</span>
        {/* 11-19 起一直开着、不能关（用户：「这个地址竟然不需要登陆就能访问！」）：服务器那边也不认关 */}
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-[13px] font-medium text-zinc-700">一直开着</span>
          <span className={hint}>没登录先跳登录页；客户分享链接照常不用登录</span>
        </span>
      </div>
      <div className={row}>
        <span className={label}>分享链接有效期</span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 text-[13px] text-zinc-600">
            <input className={input + " w-20"} inputMode="numeric" value={f.shareDays} onChange={(e) => setF({ ...f, shareDays: e.target.value.replace(/\D/g, "").slice(0, 3) })} />天
          </span>
          <span className={hint}>0 为不过期</span>
        </span>
      </div>
      <div className={row}>
        <span className={label}>登录保持</span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 text-[13px] text-zinc-600">
            <input className={input + " w-20"} inputMode="numeric" value={f.sessionDays} onChange={(e) => setF({ ...f, sessionDays: e.target.value.replace(/\D/g, "").slice(0, 2) })} />天
          </span>
          <span className={hint}>1～90</span>
        </span>
      </div>
      {/* 钉钉扫码登录（11-19 用户「默认客户角色权限，没有管理员权限」）：第一次扫码自动建账号，用这里选的角色；管理员角色不在选项里 */}
      <div className={row} data-ui="dingtalk-setting">
        <span className={label}>钉钉扫码登录</span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {d.dingtalk?.on ? (
            <>
              <span className="text-[13px] text-zinc-600">新账号用</span>
              <Select className="w-40" value={f.dtRole || d.dingtalk.roleId || ""} onChange={(v) => setF({ ...f, dtRole: v })} ariaLabel="钉钉扫码新账号的角色" options={[...(d.dingtalk.roleId || f.dtRole ? [] : [{ value: "", label: "还没选" }]), ...d.roles.filter((r) => !r.admin).map((r) => ({ value: r.id, label: r.name }))]} />
              <span className={hint}>
                只给公司钉钉组织里的人用，第一次扫码自动建账号，不会给管理员；
                {d.dingtalk.corp ? `只认组织 ${d.dingtalk.corp}` : d.dingtalk.corps?.length ? `已登录的人来自组织 ${d.dingtalk.corps.join("、")}（应该只有公司一个）` : "还没人扫码登录过"}
              </span>
            </>
          ) : (
            <span className={hint}>还没开通：要在服务器上配好钉钉应用的编号和密钥（回调地址 {d.dingtalk?.redirect || "—"}）</span>
          )}
        </span>
      </div>
      <div className={row}>
        <span className={label}>数据备份</span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {/* 原来那段长说明（每天自动备份留 30 天、更新前留 10 份、备份和数据在同一台服务器）收进按钮的提示里 */}
          <span className="text-[13px] text-zinc-700" data-ui="backup-info">
            自动备份 {d.backup?.count ?? 0} 份，最新 {when(d.backup?.latest)}
          </span>
          <a href={apiUrl("admin/backup")} download title="服务器每天自动备份（留 30 天）。建议定期下载存到自己电脑；文件含密码加密结果，勿外传" className={ghost + " inline-flex h-8 items-center rounded-md px-3 no-underline"}>
            下载备份
          </a>
        </span>
      </div>
    </div>
  );
}

// ---------- 分享链接：越发越多，放最下面；默认只看有效的 ----------
function Shares({ d, act }) {
  const [st, setSt] = useState("live");
  const [kw, setKw] = useState("");
  const [lim, setLim] = useState(STEP);
  const link = (c) => siteUrl(`?s=${c}`);
  const now = Date.now();
  const stateOf = (s) => (s.revoked ? "revoked" : s.exp && s.exp < now ? "expired" : "live");
  const count = (k) => d.shares.filter((s) => stateOf(s) === k).length;
  const list = d.shares.filter((s) => (st === "all" || stateOf(s) === st) && has(kw, s.title, s.byName, `方案 ${s.node}`));
  const reset = (f) => (f(), setLim(STEP));
  return (
    <div className={card}>
      <Head title="分享链接" count={d.shares.length} note="客户免登录，只看这一条方案，无价格">
        {d.shares.length > 0 && (
          <>
            <Search value={kw} onChange={(v) => reset(() => setKw(v))} placeholder="搜方案名、谁发的" className="w-48" />
            <Seg value={st} onChange={(v) => reset(() => setSt(v))} ariaLabel="按状态筛" items={[["live", "有效", count("live")], ["expired", "已过期", count("expired")], ["revoked", "已作废", count("revoked")], ["all", "全部", d.shares.length]]} />
          </>
        )}
      </Head>
      {!d.shares.length ? (
        <Empty>还没有分享链接</Empty>
      ) : !list.length ? (
        <Empty>没有符合的链接</Empty>
      ) : (
        <Table cols={["方案", "谁发的", "发出时间", "到期", "打开次数", "状态", ""]}>
          <tbody>
            {list.slice(0, lim).map((s) => {
              const dead = { revoked: "已作废", expired: "已过期" }[stateOf(s)] || "";
              return (
                <tr key={s.code} data-ui="share-row">
                  <td className={td}>
                    <b className={"font-semibold " + (dead ? "text-zinc-400" : "text-zinc-900")}>{s.title || `方案 ${s.node}`}</b>
                  </td>
                  <td className={td}>{s.byName}</td>
                  <td className={td + " whitespace-nowrap text-zinc-500"}>{when(s.at)}</td>
                  <td className={td + " whitespace-nowrap text-zinc-500"}>{s.exp ? when(s.exp) : "不过期"}</td>
                  <td className={td}>{s.views}</td>
                  <td className={td}>
                    <Dot on={!dead}>{dead || "有效"}</Dot>
                  </td>
                  <td className={td + " w-px whitespace-nowrap text-right"}>
                    {!dead && (
                      <span className="inline-flex items-center gap-1">
                        <button type="button" className={act2} onClick={() => copy(link(s.code))}>
                          复制链接
                        </button>
                        <button type="button" className={danger} onClick={() => confirm(`作废「${s.title}」这个分享链接？客户马上就打不开了。`) && act("admin/share", { op: "revoke", code: s.code }, "已作废")}>
                          作废
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}
      <More total={list.length} shown={lim} onMore={() => setLim(lim + STEP)} />
    </div>
  );
}

// ---------- 内部资料：一条记录一行（编号 N001… 固定不变），点一行从右边拉出抽屉改；可以照原表导出 Excel ----------
// 2026-11-18 用户：「给每条记录赋一个 id……给确定的方案绑定上唯一的 id」；「加上导出，导入覆盖的功能」；「这太乱了，不如右侧打开抽屉进行修改」；卡片头那句说明删掉。
//   首页方案绑到记录上，「内部参考」才显示那条的内容；一个方案只绑一条，一条可以给好几个方案用（例如「所有水泵场景」那条）。
//   导出的表格规矩在 notes-table.js，读写 Excel 在 xlsx.js。后台导入同日试做后用户说「现在还闭环不了，先去掉，先由我上传」：表给主理人，用 tools/notes-import.mjs 更新。
const OUTSIDE = ["单项节能率", "能耗基准", "占系统能耗", "系统整体节能率", "节能原理"]; // 对外的：3D「节能效益」里给客户看（2026-11-16 用户定的分法），不在这里改
const norm = (t) => String(t ?? "").replace(/\r\n?/g, "\n").replace(/[ \t]+$/gm, "").trim(); // 和接口保存时的规整一样
const one = (t) => String(t ?? "").replace(/\s*\n\s*/g, " "); // 表里的多行说法在列表里压成一行
// 表里的两页（2026-11-20 用户「节能和非节能得体现筛选功能」）：「节能方案明细」71 条、「其他非节能通用性需求方案」19 条。按工作表名叫短名字；认不出的照原名
const kindOf = (sheet) => (/非节能/.test(sheet || "") ? "非节能需求" : /节能/.test(sheet || "") ? "节能方案" : sheet || "");
// 首页方案（data/index-tree.json 的方案）：号、名称、位置
const SCHEME_LIST = Object.values(NODE)
  .filter((n) => n.k === "scheme")
  .map((n) => ({ l: String(n.l), t: n.t, crumbs: SCHEMES[n.l]?.crumbs || [], invest: SCHEMES[n.l]?.invest || "", path: [...(SCHEMES[n.l]?.crumbs || []).slice(1)].join(" › ") + (SCHEMES[n.l]?.invest ? ` · ${SCHEMES[n.l].invest}` : "") }))
  .sort((a, b) => a.l - b.l);
const SCHEME_OF = Object.fromEntries(SCHEME_LIST.map((s) => [s.l, s]));
const SCHEME_SET = new Set(SCHEME_LIST.map((s) => s.l));

// 右边拉出的抽屉：点灰底或按 Esc 关（onClose 自己决定要不要先问）。
// 样式（2026-11-18 用户看了第一版：「这块我觉得很丑」）：头部白底（编号小牌 + 名称、简述、几个灰色小标签），中间浅灰底、内容一块块白卡片，底部白底操作条
function Drawer({ label, head, onClose, foot, children }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-modal="true" aria-label={label} className="bbx-drawer flex h-full w-[min(640px,100vw)] flex-col bg-zinc-50 shadow-2xl">
        <header className="flex items-start gap-3 bg-white px-6 pb-4 pt-5 shadow-[0_1px_0_var(--color-zinc-200)]">
          <div className="min-w-0 flex-1">{head}</div>
          <button type="button" onClick={onClose} aria-label="关闭" className="-mr-2 -mt-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-xl leading-none text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700">
            ×
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {foot && <footer className="flex flex-wrap items-center justify-end gap-2 bg-white px-6 py-3 shadow-[0_-1px_0_var(--color-zinc-200)]">{foot}</footer>}
      </aside>
    </div>
  );
}
// 抽屉里的一段：小标题一行（右边可以放计数、按钮），下面内容
const Sec = ({ title, extra, children }) => (
  <section className="mb-6 last:mb-0">
    <div className="mb-2 flex min-h-6 items-center gap-2 px-0.5">
      <b className="text-xs font-semibold text-zinc-500">{title}</b>
      {extra}
    </div>
    {children}
  </section>
);
// 跟着内容长高的输入框：空的只占一行，写多少行高多少（不出现框里的滚动条，整个抽屉滚）
function AutoText(p) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const t = ref.current;
    if (!t) return;
    t.style.height = "auto";
    t.style.height = `${t.scrollHeight}px`;
  }, [p.value]);
  return <textarea ref={ref} rows={1} {...p} />;
}

// 绑首页方案：搜号 / 名称 / 位置，点一个就绑；原文件行号开头对得上的排前面、标出来（只是提示，绑不绑管理员定）
function BindPicker({ rec, bind, recs, onPick }) {
  const [q, setQ] = useState("");
  const start = rec.line.match(/^\d+/)?.[0];
  const list = SCHEME_LIST.filter((s) => bind[s.l]?.id !== rec.id && has(q, s.l, s.t, s.path)).sort((a, b) => (b.l === start) - (a.l === start));
  return (
    <div className="grid gap-2 rounded-xl bg-white p-2.5 ring-1 ring-zinc-200/80">
      <Search value={q} onChange={setQ} placeholder="搜首页方案号、名称、位置" className="w-full" />
      <div className="max-h-64 overflow-y-auto">
        {!list.length ? (
          <p className="m-0 px-2 py-3 text-xs text-zinc-400">没有符合的首页方案</p>
        ) : (
          list.map((s) => {
            const other = bind[s.l]?.id && recs[bind[s.l].id];
            return (
              <button key={s.l} type="button" data-bind-node={s.l} onClick={() => onPick(s, other)} className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-zinc-100">
                <span className="w-10 shrink-0 text-center font-mono text-xs text-zinc-500">{s.l}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] text-zinc-900">{s.t}</span>
                  <span className="block truncate text-xs text-zinc-400">{s.path}</span>
                </span>
                {s.l === start && <span className="shrink-0 rounded-md bg-emerald-50 px-1.5 text-[11px] leading-5 text-emerald-700">行号对得上</span>}
                {other && <span className="shrink-0 text-[11px] leading-5 text-amber-700">现在绑 {other.id}</span>}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

// 改一条：抽屉里上面是绑定的首页方案，下面各项内容（一项一张白卡片，图标、颜色和首页「内部参考」一样），底部保存
function NoteEditor({ r, fields, max, bind, recs, firstSheet, act, onClose }) {
  const [f, setF] = useState(() => ({ ...r.f }));
  const [picking, setPicking] = useState(false);
  const dirty = fields.filter(([k]) => norm(f[k]) !== (r.f[k] ?? "")).map(([k]) => k);
  const changed = dirty.length > 0;
  useEffect(() => {
    if (!changed) return;
    const warn = (e) => (e.preventDefault(), (e.returnValue = ""));
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, [changed]);
  const name = one(r.name || r.brief);
  const close = () => (!changed || confirm(`「${name}」改了还没保存，放弃这些改动？`)) && onClose();
  const save = async () => {
    const set = Object.fromEntries(fields.map(([k]) => [k, norm(f[k])]));
    if (await act("admin/notes", { id: r.id, set }, `已保存 ${r.id}「${name}」`)) (setF(set), refreshNotes());
  };
  const bindTo = async (s, other) => {
    if (other && !confirm(`首页方案 ${s.l}「${s.t}」现在绑的是 ${other.id}「${one(other.name || other.brief)}」，改绑到 ${r.id}？`)) return;
    if (await act("admin/note-bind", { node: Number(s.l), id: r.id, title: s.t }, `首页方案 ${s.l}「${s.t}」已绑 ${r.id}`)) (refreshNotes(), setPicking(false));
  };
  const unbind = async (l) => (await act("admin/note-bind", { node: Number(l), id: null, title: SCHEME_OF[l]?.t }, `首页方案 ${l} 已解绑`)) && refreshNotes();
  const chips = [r.seq && `序号 ${r.seq}`, r.invest, one(r.scene), r.line && `原文件行号 ${r.line}`, r.sheet && r.sheet !== firstSheet && r.sheet].filter(Boolean);
  const filled = fields.filter(([k]) => norm(f[k])).length;
  const link = "cursor-pointer text-xs font-medium";
  return (
    <Drawer
      label={`${r.id} ${name}`}
      onClose={close}
      head={
        <>
          <div className="flex items-center gap-2">
            <span className="shrink-0 rounded-md bg-zinc-100 px-1.5 font-mono text-xs font-medium leading-5 text-zinc-600">{r.id}</span>
            <b className="min-w-0 text-[17px] leading-snug text-zinc-900">{name}</b>
          </div>
          {r.name && r.brief && <p className="m-0 mt-1.5 text-[13px] leading-relaxed text-zinc-600">{one(r.brief)}</p>}
          {chips.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {chips.map((c) => (
                <span key={c} className="max-w-full rounded-md bg-zinc-100 px-2 text-[11px] leading-5 text-zinc-500">
                  {c}
                </span>
              ))}
            </div>
          )}
        </>
      }
      foot={
        <>
          <span className="me-auto text-xs text-zinc-400">
            {changed ? <span className="text-amber-700">改了 {dirty.length} 项，还没保存</span> : r.at ? `最后修改 ${when(r.at)} ${r.byName ?? ""}` : r.seed ? `表格导入（${r.seed}）` : ""}
          </span>
          {changed && (
            <button type="button" className={ghost} onClick={() => setF({ ...r.f })}>
              撤销
            </button>
          )}
          <button type="button" className={primary} disabled={!changed} onClick={save}>
            保存
          </button>
        </>
      }
    >
      <Sec
        title="绑定的首页方案"
        extra={
          <>
            {r.nodes.length > 0 && <span className="text-xs text-zinc-400">{r.nodes.length} 个</span>}
            {picking ? (
              <button type="button" className={link + " ms-auto text-zinc-500 hover:text-zinc-900"} onClick={() => setPicking(false)}>
                取消
              </button>
            ) : (
              r.nodes.length > 0 && (
                <button type="button" className={link + " ms-auto text-brand hover:underline"} onClick={() => setPicking(true)}>
                  ＋ 再绑一个
                </button>
              )
            )}
          </>
        }
      >
        {r.nodes.length > 0 && (
          <div className="divide-y divide-zinc-100 overflow-hidden rounded-xl bg-white ring-1 ring-zinc-200/80">
            {r.nodes.map((n) => (
              <div key={n} data-bound-node={n} className="flex items-center gap-3 px-3.5 py-2.5">
                <span className="shrink-0 rounded-md bg-brand-soft px-1.5 font-mono text-xs font-semibold leading-5 text-brand">{n}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-zinc-900">{SCHEME_OF[n]?.t ?? "（目录里已经没有）"}</span>
                  <span className="block truncate text-xs text-zinc-400">{SCHEME_OF[n]?.path}</span>
                </span>
                <button type="button" className="h-7 shrink-0 cursor-pointer rounded-md px-2 text-xs text-zinc-400 hover:bg-zinc-100 hover:text-red-600" onClick={() => unbind(n)}>
                  解绑
                </button>
              </div>
            ))}
          </div>
        )}
        {!r.nodes.length && !picking && (
          <button type="button" onClick={() => setPicking(true)} className="w-full cursor-pointer rounded-xl border border-dashed border-zinc-300 px-4 py-3 text-left text-[13px] text-zinc-500 hover:border-brand hover:bg-white">
            还没绑，首页「内部参考」里看不到这一条。<span className="font-medium text-brand">＋ 绑定首页方案</span>
          </button>
        )}
        {picking && (
          <div className={r.nodes.length ? "mt-2" : ""}>
            <BindPicker rec={r} bind={bind} recs={recs} onPick={bindTo} />
          </div>
        )}
      </Sec>
      <Sec title="内部资料" extra={<span className="text-xs text-zinc-400">已填 {filled} / {fields.length}</span>}>
        <div className="grid gap-2.5">
          {fields.map(([k, t]) => {
            const v = f[k] ?? "";
            const L = LOOK[k] ?? PLAIN;
            return (
              <label key={k} className="group block cursor-text rounded-xl bg-white px-3.5 pb-2.5 pt-3 ring-1 ring-zinc-200/80 focus-within:ring-2 focus-within:ring-brand/40">
                <span className="mb-1 flex items-center gap-2">
                  <span className={"grid size-6 shrink-0 place-items-center rounded-md " + L.soft + " " + L.tone}>
                    <Icon k={k} />
                  </span>
                  <span className="text-[13px] font-semibold text-zinc-800">{t}</span>
                  {dirty.includes(k) && <span className="rounded-md bg-amber-50 px-1.5 text-[11px] leading-5 text-amber-800">已改</span>}
                  <span className={"ms-auto text-[11px] tabular-nums " + (v.length > max * 0.9 ? "text-amber-600" : "text-zinc-400 opacity-0 group-focus-within:opacity-100")}>
                    {v.length}/{max}
                  </span>
                </span>
                <AutoText data-note-field={k} maxLength={max} value={v} placeholder="未填" onChange={(e) => setF({ ...f, [k]: e.target.value })} className="block w-full resize-none overflow-hidden bg-transparent ps-8 text-[13px] leading-relaxed text-zinc-900 outline-none placeholder:text-zinc-400" />
              </label>
            );
          })}
        </div>
        <p className="m-0 mt-2.5 px-0.5 text-[11px] leading-relaxed text-zinc-400">只有开了「能看内部资料」的内部账号能看到；清空一项就是删掉这一项。</p>
      </Sec>
    </Drawer>
  );
}

function Notes({ d, act }) {
  const fields = d.noteFields || [];
  const max = d.noteMax || 2000;
  const bind = d.noteBind || {};
  const [kw, setKw] = useState("");
  const [st, setSt] = useState("all");
  const [kind, setKind] = useState("all"); // 节能方案 / 非节能需求（按表里哪一页）
  const [lim, setLim] = useState(STEP);
  const [open, setOpen] = useState(null); // 抽屉里正在改的那一条的编号
  const recs = useMemo(() => Object.fromEntries((d.noteRecs || []).map((r) => [r.id, r])), [d]);
  const rows = useMemo(() => {
    const nodes = {};
    for (const [n, b] of Object.entries(bind)) if (b.id) (nodes[b.id] ||= []).push(n);
    return (d.noteRecs || []).map((r) => ({ ...r, f: r.f || {}, nodes: (nodes[r.id] || []).sort((a, b) => a - b), n: fields.filter(([k]) => r.f?.[k]).length }));
  }, [d, bind, fields]);
  const cur = open && rows.find((r) => r.id === open);
  const exportXlsx = () => {
    // 照《方案库整理》表的样子导出（noteLayout：工作表、列名、列序、列宽），文件名也照它：方案库整理-年月日.xlsx
    const u8 = writeXlsx(exportSheets({ recs: d.noteRecs || [], bind, fields, layout: d.noteLayout, schemes: SCHEME_LIST }));
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([u8], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })), download: `方案库整理-${new Date().toLocaleDateString("sv").replace(/-/g, "")}.xlsx` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const bound = rows.filter((r) => r.nodes.length).length;
  const gone = rows.filter((r) => r.gone).length;
  const schemesBound = SCHEME_LIST.filter((s) => bind[s.l]?.id && recs[bind[s.l].id]).length;
  const firstSheet = d.noteLayout?.[0]?.name;
  const kindOfRec = (r) => kindOf(r.sheet || firstSheet);
  const kinds = [...new Set((d.noteLayout || []).map((l) => kindOf(l.name)).filter(Boolean))];
  const shown = rows.filter((r) => (kind === "all" || kindOfRec(r) === kind) && (st === "all" || (st === "bound" ? r.nodes.length : st === "gone" ? r.gone : !r.nodes.length)) && has(kw, r.id, r.seq, r.name, r.brief, r.scene, r.line, r.invest, ...Object.values(r.cols || {}), ...r.nodes, ...r.nodes.map((n) => SCHEME_OF[n]?.t), ...Object.values(r.f)));
  const tag = "shrink-0 rounded px-1.5 text-[11px] font-medium leading-5";
  return (
    <div className={card}>
      <Head title="内部资料" count={`${rows.length} 条 · 首页方案已绑 ${schemesBound} / ${SCHEME_LIST.length}`}>
        <Search value={kw} onChange={(v) => (setKw(v), setLim(STEP))} placeholder="搜编号、名称、场景、方案号、内容" className="w-64" />
        {kinds.length > 1 && <Seg value={kind} onChange={(v) => (setKind(v), setLim(STEP))} items={[["all", "全部", rows.length], ...kinds.map((k) => [k, k, rows.filter((r) => kindOfRec(r) === k).length])]} ariaLabel="按节能 / 非节能筛" />}
        <Seg value={st} onChange={(v) => (setSt(v), setLim(STEP))} items={[["all", "全部", rows.length], ["bound", "已绑定", bound], ["free", "没绑定", rows.length - bound], ...(gone ? [["gone", "新表里没有了", gone]] : [])]} ariaLabel="按绑没绑筛" />
        <button type="button" className={ghost} onClick={exportXlsx} title="照《方案库整理》表导出全部内部资料和绑定">
          导出 Excel
        </button>
      </Head>
      {/* 哪些对外、哪些仅内部（2026-11-16 用户：「设计好对内和对外展示的这些字段的区别」） */}
      <div className="mb-3 grid gap-1.5 rounded-xl bg-zinc-100 px-3.5 py-2.5 text-xs leading-relaxed text-zinc-600">
        <p className="m-0 flex items-start gap-2">
          <span className={tag + " bg-white text-zinc-600"}>对外</span>
          <span>{OUTSIDE.join(" · ")}<span className="text-zinc-400">（3D「节能效益」里，客户分享链接也能看）</span></span>
        </p>
        <p className="m-0 flex items-start gap-2">
          <span className={tag + " bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-800/15"}>仅内部</span>
          <span>{fields.map(([, t]) => t).join(" · ")}<span className="text-zinc-400">（在这里改）</span></span>
        </p>
      </div>
      {!shown.length ? (
        <Empty>没有符合的记录</Empty>
      ) : (
        <Table cols={["编号", "方案（表里的名称 / 简述）", "应用场景", "绑定的首页方案", "已填", "最后修改"]}>
          <tbody>
            {shown.slice(0, lim).map((r) => (
              <tr key={r.id} data-ui="note-row" data-note={r.id} onClick={() => setOpen(r.id)} className={"cursor-pointer align-top " + (open === r.id ? "bg-brand-soft/50" : "hover:bg-zinc-50")}>
                {/* 每格分两层（11-19 用户「父子级……需要优化」）：上面一行是这一格的主要内容（深色），下面一行是补充（小字、浅灰） */}
                <td className={td + " w-px whitespace-nowrap"}>
                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600">{r.id}</span>
                </td>
                <td className={td}>
                  <span className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[14px] font-semibold text-zinc-900">{one(r.name) || <span className="font-normal text-zinc-400">（没写名称）</span>}</span>
                    {/* 编号就是「N + 序号」（11-20 统一）：对得上就不再重复显示序号，对不上（表里序号重排过）才标出来 */}
                    {r.seq && "N" + String(r.seq).padStart(3, "0") !== r.id && <span className="text-xs text-amber-600" title="表里的序号和编号对不上：序号重排过">序号 {r.seq}</span>}
                    {r.sheet && r.sheet !== firstSheet && <span className={tag + " bg-zinc-100 text-zinc-600"} title={r.sheet}>{kindOf(r.sheet)}</span>}
                    {r.gone && <span className={tag + " bg-amber-50 text-amber-800"}>新表里没有了（{r.gone}）</span>}
                  </span>
                  <span className="mt-1 block text-xs leading-relaxed text-zinc-400">{one(r.brief)}</span>
                </td>
                <td className={td}>
                  <span className="block text-zinc-700">{one(r.scene) || "—"}</span>
                  <span className="mt-1 block text-xs text-zinc-400">{[r.invest, r.line && `原文件行号 ${r.line}`].filter(Boolean).join(" · ")}</span>
                </td>
                <td className={td}>
                  {r.nodes.length ? (
                    r.nodes.map((n) => (
                      <span key={n} className="flex items-baseline gap-1.5 leading-relaxed text-zinc-700" title={SCHEME_OF[n]?.path}>
                        <span className="shrink-0 rounded bg-brand-soft px-1 font-mono text-[11px] text-brand">{n}</span>
                        {SCHEME_OF[n]?.t ?? <span className="text-zinc-400">（目录里已经没有）</span>}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-zinc-400">没绑定</span>
                  )}
                </td>
                <td className={td + " whitespace-nowrap"}>
                  <Dot on={r.n > 0}>{r.n ? `${r.n}/${fields.length}` : "未填"}</Dot>
                </td>
                <td className={td + " whitespace-nowrap"}>
                  {r.at ? (
                    <>
                      <span className="block text-zinc-700">{when(r.at)}</span>
                      <span className="mt-1 block text-xs text-zinc-400">{r.byName ?? "—"}</span>
                    </>
                  ) : r.seed ? (
                    <>
                      <span className="block text-zinc-700">表格导入</span>
                      <span className="mt-1 block text-xs text-zinc-400">{r.seed}</span>
                    </>
                  ) : (
                    <span className="text-zinc-400">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <More total={shown.length} shown={lim} onMore={() => setLim(lim + STEP)} />
      {cur && <NoteEditor key={cur.id + (cur.at ?? "")} r={cur} fields={fields} max={max} bind={bind} recs={recs} firstSheet={d.noteLayout?.[0]?.name} act={act} onClose={() => setOpen(null)} />}
    </div>
  );
}

// ---------- 操作记录 ----------
function Audit() {
  const [list, setList] = useState(null);
  const [kw, setKw] = useState("");
  const [lim, setLim] = useState(STEP);
  useEffect(() => void api("admin/audit?n=300").then((j) => setList(j.list), () => setList([])), []);
  // 内部资料：11-18 起「改内部资料」记的是记录编号（id），之前记的是方案号（node）；「绑定 / 解绑」记方案号和编号
  const notesOf = (x) =>
    x.act === "导入内部资料"
      ? x.add != null
        ? `表 ${x.v}：新增 ${x.add}、更新 ${x.upd}、后台改过没盖 ${x.kept}、新表里没有了 ${x.gone}、删掉 ${x.drop}；表里带来的绑定 ${x.bind} 个`
        : `表 ${x.v}，新补 ${x.n} 条`
      : /绑定内部资料|解绑内部资料/.test(x.act)
        ? `首页方案 ${x.node}${x.id ? (x.act === "绑定内部资料" ? ` → ${x.id}` : `（原来 ${x.id}）`) : ""}`
        : x.fields && (x.id ? `记录 ${x.id}` : `方案 ${x.node}`);
  const what = (x) => [notesOf(x), x.target, x.title, x.fields && `改了 ${x.fields.join("、")}`, x.role && `角色 ${x.role}`, x.pct != null && x.act !== "改设置" && `折扣 ${x.pct}%`, x.ids && `${x.ids.length} 个：${x.ids.slice(0, 6).join("、")}${x.ids.length > 6 ? "……" : ""}`, x.username && `账号 ${x.username}`, x.nick && `钉钉昵称 ${x.nick}`, x.why].filter(Boolean).join(" · ");
  // 设备（11-19 用户「操作记录的 ip 不如直接检测设备的型号」）：新记录网页认好了（dev），老记录只有 User-Agent（ua）就现认；都没有的是系统自己做的（导入内部资料、自动建管理员）
  const devOf = (x) => x.dev || (x.ua ? describe(x.ua) : "");
  const shown = (list || []).filter((x) => has(kw, x.who, x.act, what(x), devOf(x), x.ip));
  return (
    <div className={card}>
      <Head title="操作记录" count={list?.length} note="最近 300 条，不记密码、价格和内部资料的内容">
        {list?.length > 0 && <Search value={kw} onChange={(v) => (setKw(v), setLim(STEP))} placeholder="搜人、操作、对象、设备" className="w-60" />}
      </Head>
      {!list ? (
        <Empty>正在读取……</Empty>
      ) : !shown.length ? (
        <Empty>{list.length ? "没有符合的记录" : "还没有记录"}</Empty>
      ) : (
        <Table cols={["时间", "谁", "做了什么", "对象", "设备"]}>
          <tbody>
            {shown.slice(0, lim).map((x, i) => (
              <tr key={i}>
                <td className={td + " whitespace-nowrap text-zinc-500"}>{when(x.t)}</td>
                <td className={td}>{x.who ?? "—"}</td>
                <td className={td}>{x.act}</td>
                <td className={td + " text-xs text-zinc-500"}>{what(x)}</td>
                <td className={td + " whitespace-nowrap text-xs text-zinc-500"} title={x.ip ? `IP ${x.ip}` : undefined}>
                  {devOf(x) || <span className="text-zinc-400">{x.ip ? "没记设备（旧记录）" : "系统"}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <More total={shown.length} shown={lim} onMore={() => setLim(lim + STEP)} />
    </div>
  );
}
