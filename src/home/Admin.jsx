// 后台管理（只有管理员账号能进，网址 ?tab=admin；数据都在服务器上，见 server/auth.mjs）：
//   账号（建、改角色、单独折扣、重置密码、停用、删除）/ 角色与折扣（能看哪几页、看不看价、打几折、能不能发分享链接）/
//   价格（原价，销售看到的 = 原价 × 折扣）/ 分享链接（谁发的、打开几次、作废）/ 设置（整站要不要登录、链接几天过期、数据备份）/ 操作记录。
// 2026-11-11 用户：销售分几档、每档折扣、链接过期、页面权限、价格这些都由后台 admin 账号调。
import { useEffect, useMemo, useState } from "react";
import { api } from "./auth.js";
import { siteUrl, apiUrl } from "../../app/base.ts";
import { PRODUCT_GROUPS } from "./model.js";

const PAGE_NAME = { schemes: "方案库", ai: "AI 找方案", products: "产品库", scenes: "场景库" };
const SECTIONS = [
  ["users", "账号"],
  ["roles", "角色与折扣"],
  ["prices", "价格"],
  ["shares", "分享链接"],
  ["settings", "设置"],
  ["audit", "操作记录"],
];
const card = "rounded-2xl bg-white p-5 shadow-sm";
const input = "h-9 rounded-lg bg-zinc-100 px-3 text-[13px] text-zinc-900 outline-none focus:ring-2 focus:ring-brand/40";
const btn = "h-9 shrink-0 cursor-pointer rounded-lg px-3.5 text-[13px] font-medium disabled:cursor-default disabled:opacity-40";
const primary = btn + " bg-zinc-900 text-white hover:bg-black";
const ghost = btn + " bg-white text-zinc-700 ring-1 ring-zinc-200 hover:text-zinc-900";
const th = "whitespace-nowrap border-b border-zinc-100 px-2.5 py-2 text-left text-xs font-medium text-zinc-500";
const td = "border-b border-zinc-100 px-2.5 py-2 align-middle text-[13px] text-zinc-700";
const when = (t) => (t ? new Date(t).toLocaleString("zh-CN", { hour12: false, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—");
const H = ({ children, note }) => (
  <div className="mb-3">
    <b className="text-[15px] text-zinc-900">{children}</b>
    {note && <p className="m-0 mt-1 text-xs leading-relaxed text-zinc-500">{note}</p>}
  </div>
);
function Switch({ on, onChange, label }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] text-zinc-700">
      <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className={"relative h-5 w-9 cursor-pointer rounded-full transition-colors " + (on ? "bg-brand" : "bg-zinc-300")}>
        <span className={"absolute top-0.5 size-4 rounded-full bg-[#fff] shadow transition-[left] " + (on ? "left-[18px]" : "left-0.5")} />
      </button>
      {label}
    </label>
  );
}
const copy = (t) => navigator.clipboard?.writeText(t).catch(() => {});

export default function Admin() {
  const [sec, setSec] = useState("users");
  const [d, setD] = useState(null);
  const [msg, setMsg] = useState(null); // { text, ok } 或 { secret: { label, value } }
  const load = () => api("admin/state").then(setD, (e) => setMsg({ text: e.message }));
  useEffect(() => void load(), []);
  // 改了东西：发给接口，成功后重新拿一遍；接口返回密码的（建账号、重置密码）弹出来给管理员复制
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
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-xl bg-zinc-200/70 p-1">
          {SECTIONS.map(([k, t]) => (
            <button key={k} type="button" onClick={() => (setSec(k), setMsg(null), load())} /* 每次切过来都重新拿一遍：别人刚发的分享链接、刚登录的时间都能看到 */ className={"cursor-pointer rounded-lg px-3.5 py-1.5 text-[13px] " + (sec === k ? "bg-white font-semibold text-zinc-900 shadow-sm" : "text-zinc-600 hover:text-zinc-900")}>
              {t}
            </button>
          ))}
        </div>
        <span className="text-xs text-zinc-500">数据都存在服务器上；这里改了马上生效</span>
      </div>
      {msg && (
        <div className={"flex flex-wrap items-center gap-3 rounded-xl px-4 py-3 text-[13px] " + (msg.secret ? "bg-amber-50 text-amber-800" : msg.ok ? "bg-brand-soft text-brand" : "bg-amber-50 text-amber-800")}>
          {msg.secret ? (
            <>
              <span>
                {msg.secret.label}：<b className="font-mono text-[15px] tracking-wide">{msg.secret.value}</b>（只显示这一次，复制发给本人；本人登录后可以在右上角改密码）
              </span>
              <button type="button" className={ghost} onClick={() => copy(msg.secret.value)}>
                复制
              </button>
            </>
          ) : (
            <span>{msg.text}</span>
          )}
          <button type="button" onClick={() => setMsg(null)} className="ms-auto cursor-pointer text-lg leading-none opacity-60 hover:opacity-100" aria-label="关闭提示">
            ×
          </button>
        </div>
      )}
      {!d ? (
        <div className={card}>正在读取……</div>
      ) : sec === "users" ? (
        <Users d={d} act={act} />
      ) : sec === "roles" ? (
        <Roles d={d} act={act} />
      ) : sec === "prices" ? (
        <Prices d={d} act={act} />
      ) : sec === "shares" ? (
        <Shares d={d} act={act} />
      ) : sec === "settings" ? (
        <Settings d={d} act={act} />
      ) : (
        <Audit />
      )}
    </div>
  );
}

// ---------- 账号 ----------
function Users({ d, act }) {
  const [nu, setNu] = useState({ username: "", name: "", roleId: "default" });
  const create = async (e) => {
    e.preventDefault();
    if (await act("admin/user", { op: "create", ...nu }, `${nu.username} 的初始密码`)) setNu({ ...nu, username: "", name: "" });
  };
  return (
    <>
      <div className={card}>
        <H note="账号用字母、数字（登录时输入）；初始密码由系统生成，只显示一次。">新建账号</H>
        <form onSubmit={create} className="flex flex-wrap gap-2">
          <input className={input + " w-44"} placeholder="账号，例如 zhangsan" value={nu.username} onChange={(e) => setNu({ ...nu, username: e.target.value })} required />
          <input className={input + " w-36"} placeholder="姓名" value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} />
          <select className={input} value={nu.roleId} onChange={(e) => setNu({ ...nu, roleId: e.target.value })}>
            {d.roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <button className={primary}>新建</button>
        </form>
      </div>
      <div className={card + " overflow-x-auto"}>
        <H note="折扣：价格是原价的百分之几，85 就是 8.5 折；空着就用角色的折扣。停用、重置密码以后，这个人已经登录的地方马上退出。">全部账号（{d.users.length}）</H>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {["账号", "姓名", "角色", "单独折扣", "状态", "最近登录", ""].map((t) => (
                <th key={t} className={th}>
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.users.map((u) => (
              <UserRow key={`${u.id}:${u.name}:${u.pct}:${u.roleId}`} u={u} d={d} act={act} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
function UserRow({ u, d, act }) {
  const [name, setName] = useState(u.name);
  const [pct, setPct] = useState(u.pct ?? "");
  const role = d.roles.find((r) => r.id === u.roleId);
  const self = u.id === d.me;
  const up = (body, label) => act("admin/user", { op: "update", id: u.id, ...body }, label);
  return (
    <tr className={u.disabled ? "opacity-50" : ""}>
      <td className={td}>
        <b className="font-semibold text-zinc-900">{u.username}</b>
        {self && <span className="ms-1 text-xs text-zinc-500">（我）</span>}
      </td>
      <td className={td}>
        <input className={input + " w-28"} value={name} onChange={(e) => setName(e.target.value)} onBlur={() => name !== u.name && up({ name }, `已改 ${u.username} 的姓名`)} />
      </td>
      <td className={td}>
        <select className={input} value={u.roleId} onChange={(e) => up({ roleId: e.target.value }, `已把 ${u.username} 换到「${d.roles.find((r) => r.id === e.target.value)?.name}」`)}>
          {d.roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </td>
      <td className={td}>
        {role?.admin ? (
          <span className="text-xs text-zinc-500">原价</span>
        ) : (
          <span className="inline-flex items-center gap-1">
            <input className={input + " w-20"} inputMode="numeric" placeholder={`${role?.pct ?? 100}`} value={pct} onChange={(e) => setPct(e.target.value.replace(/\D/g, "").slice(0, 3))} onBlur={() => String(pct) !== String(u.pct ?? "") && up({ pct: pct === "" ? null : Number(pct) }, `已改 ${u.username} 的折扣`)} />
            <span className="text-xs text-zinc-500">%</span>
          </span>
        )}
      </td>
      <td className={td}>{u.disabled ? "已停用" : "正常"}</td>
      <td className={td + " whitespace-nowrap"}>{when(u.lastLoginAt)}</td>
      <td className={td + " whitespace-nowrap text-right"}>
        <span className="inline-flex gap-1.5">
          <button type="button" className={ghost} onClick={() => confirm(`给 ${u.username} 重新生成一个密码？旧密码马上失效。`) && act("admin/user", { op: "reset", id: u.id }, `${u.username} 的新密码`)}>
            重置密码
          </button>
          {!self && (
            <button type="button" className={ghost} onClick={() => act("admin/user", { op: u.disabled ? "enable" : "disable", id: u.id }, u.disabled ? `已启用 ${u.username}` : `已停用 ${u.username}`)}>
              {u.disabled ? "启用" : "停用"}
            </button>
          )}
          {!self && (
            <button type="button" className={ghost + " hover:text-red-600"} onClick={() => confirm(`删掉账号 ${u.username}？删了不能恢复（只想暂时不让用，点「停用」）。`) && act("admin/user", { op: "delete", id: u.id }, `已删除 ${u.username}`)}>
              删除
            </button>
          )}
        </span>
      </td>
    </tr>
  );
}

// ---------- 角色与折扣 ----------
function Roles({ d, act }) {
  const [adding, setAdding] = useState(false);
  return (
    <>
      <div className="flex items-center justify-between">
        <p className="m-0 text-xs leading-relaxed text-zinc-500">每个账号属于一个角色。角色决定能看哪几页、看不看价格、价格打几折、能不能发分享链接给客户。例如「销售一级 90%」「销售二级 85%」。</p>
        {!adding && (
          <button type="button" className={primary} onClick={() => setAdding(true)}>
            新建角色
          </button>
        )}
      </div>
      {adding && <RoleCard r={{ name: "", pages: Object.keys(PAGE_NAME), showPrice: true, canShare: false, pct: 100 }} d={d} act={act} onDone={() => setAdding(false)} />}
      {d.roles.map((r) => (
        <RoleCard key={JSON.stringify(r)} r={r} d={d} act={act} />
      ))}
    </>
  );
}
function RoleCard({ r, d, act, onDone }) {
  const [f, setF] = useState({ name: r.name, pages: r.pages, showPrice: r.showPrice, canShare: r.canShare, pct: r.pct });
  const isNew = !r.id;
  const n = d.users.filter((u) => u.roleId === r.id).length;
  const save = async () => {
    const ok = await act("admin/role", isNew ? { op: "create", ...f, pct: Number(f.pct) } : { op: "update", id: r.id, ...f, pct: Number(f.pct) }, isNew ? `已建角色「${f.name}」` : `已保存「${f.name}」`);
    if (ok && onDone) onDone();
  };
  const changed = JSON.stringify(f) !== JSON.stringify({ name: r.name, pages: r.pages, showPrice: r.showPrice, canShare: r.canShare, pct: r.pct });
  return (
    <div className={card + " grid gap-3"}>
      <div className="flex flex-wrap items-center gap-2">
        <input className={input + " w-48 text-sm font-semibold"} placeholder="角色名字，例如 销售一级" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        {!isNew && <span className="text-xs text-zinc-500">{n} 个账号</span>}
        {r.builtin && <span className="rounded bg-zinc-100 px-1.5 text-xs text-zinc-500">自带</span>}
        <span className="ms-auto inline-flex gap-1.5">
          {onDone && (
            <button type="button" className={ghost} onClick={onDone}>
              取消
            </button>
          )}
          {!isNew && !r.builtin && (
            <button type="button" className={ghost + " hover:text-red-600"} onClick={() => confirm(`删掉角色「${r.name}」？`) && act("admin/role", { op: "delete", id: r.id }, `已删角色「${r.name}」`)}>
              删除
            </button>
          )}
          <button type="button" className={primary} disabled={!isNew && !changed} onClick={save}>
            {isNew ? "建好" : "保存"}
          </button>
        </span>
      </div>
      {r.admin ? (
        <p className="m-0 text-[13px] text-zinc-600">所有页面、看原价、能发分享链接，还能进后台管理。</p>
      ) : (
        <div className="grid gap-3 text-[13px] text-zinc-700">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="w-20 text-zinc-500">能看的页面</span>
            {Object.entries(PAGE_NAME).map(([k, t]) => (
              <label key={k} className="inline-flex cursor-pointer items-center gap-1.5">
                <input type="checkbox" className="size-4 accent-[#1f65ff]" checked={f.pages.includes(k)} onChange={(e) => setF({ ...f, pages: e.target.checked ? [...f.pages, k] : f.pages.filter((x) => x !== k) })} />
                {t}
              </label>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="w-20 text-zinc-500">价格</span>
            <Switch on={f.showPrice} onChange={(v) => setF({ ...f, showPrice: v })} label={f.showPrice ? "能看价格" : "看不到价格"} />
            {f.showPrice && (
              <span className="inline-flex items-center gap-1.5">
                原价的
                <input className={input + " w-16"} inputMode="numeric" value={f.pct} onChange={(e) => setF({ ...f, pct: e.target.value.replace(/\D/g, "").slice(0, 3) })} />%
                <span className="text-xs text-zinc-500">{Number(f.pct) >= 100 ? "（原价）" : `（${+(Number(f.pct) / 10).toFixed(1)} 折）`}</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <span className="w-20 text-zinc-500">分享给客户</span>
            <Switch on={f.canShare} onChange={(v) => setF({ ...f, canShare: v })} label={f.canShare ? "能发分享链接" : "不能发"} />
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- 价格 ----------
function Prices({ d, act }) {
  const [edit, setEdit] = useState({});
  const [kw, setKw] = useState("");
  const rows = useMemo(() => {
    const list = PRODUCT_GROUPS.flatMap((g) => g.list.map((p) => ({ id: p.id, name: p.third ? p.name : p.id, kind: g.title })));
    for (const id of Object.keys(d.prices)) if (!list.some((x) => x.id === id)) list.push({ id, name: id, kind: "原文设备名" });
    return list;
  }, [d.prices]);
  const shown = rows.filter((x) => !kw || (x.id + x.name).toLowerCase().includes(kw.toLowerCase()));
  const n = Object.keys(edit).length;
  const save = async () => (await act("admin/prices", { set: Object.fromEntries(Object.entries(edit).map(([k, v]) => [k, v === "" ? null : Number(v)])) }, `已保存 ${n} 个价格`)) && setEdit({});
  return (
    <div className={card}>
      <div className="mb-3 flex flex-wrap items-start gap-3">
        <H note="这里填原价（元）。销售看到的价 = 原价 × 他的折扣；客户分享页、没登录的人看不到任何价格。价格只存在服务器上，网页文件里没有。标「模拟价」的是开发时随手估的占位数，要换成真实价。">价格</H>
        <span className="ms-auto inline-flex gap-2">
          <input className={input + " w-44"} placeholder="搜型号、名字" value={kw} onChange={(e) => setKw(e.target.value)} />
          <button type="button" className={primary} disabled={!n} onClick={save}>
            保存{n ? `（${n}）` : ""}
          </button>
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {["产品", "类别", "原价（元）", "状态"].map((t) => (
                <th key={t} className={th}>
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((x) => {
              const p = d.prices[x.id];
              const v = edit[x.id] ?? (p ? String(p.price) : "");
              return (
                <tr key={x.id}>
                  <td className={td}>
                    <b className="font-semibold text-zinc-900">{x.name}</b>
                  </td>
                  <td className={td + " text-xs text-zinc-500"}>{x.kind}</td>
                  <td className={td}>
                    <input className={input + " w-28 " + (x.id in edit ? "ring-2 ring-brand/40" : "")} inputMode="decimal" value={v} placeholder="没填" onChange={(e) => setEdit({ ...edit, [x.id]: e.target.value.replace(/[^\d.]/g, "") })} />
                  </td>
                  <td className={td + " text-xs"}>{!p ? <span className="text-zinc-400">没填 · 显示「暂无报价」</span> : p.mock ? <span className="text-amber-800">模拟价（未核）</span> : <span className="text-zinc-500">已填</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- 分享链接 ----------
function Shares({ d, act }) {
  const link = (c) => siteUrl(`?s=${c}`);
  const now = Date.now();
  return (
    <div className={card + " overflow-x-auto"}>
      <H note="方案页右边「配置清单」上的「分享给客户」生成。客户不用登录，只能看这一条方案和它的 3D，看不到价格。作废以后链接马上打不开。">分享链接（{d.shares.length}）</H>
      {!d.shares.length ? (
        <p className="m-0 text-[13px] text-zinc-500">还没有人发过分享链接。</p>
      ) : (
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {["方案", "谁发的", "发出时间", "到期", "打开次数", "状态", ""].map((t) => (
                <th key={t} className={th}>
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.shares.map((s) => {
              const dead = s.revoked ? "已作废" : s.exp && s.exp < now ? "已过期" : "";
              return (
                <tr key={s.code} className={dead ? "opacity-50" : ""}>
                  <td className={td}>
                    <b className="font-semibold text-zinc-900">{s.title || `方案 ${s.node}`}</b>
                  </td>
                  <td className={td}>{s.byName}</td>
                  <td className={td + " whitespace-nowrap"}>{when(s.at)}</td>
                  <td className={td + " whitespace-nowrap"}>{s.exp ? when(s.exp) : "不过期"}</td>
                  <td className={td}>{s.views}</td>
                  <td className={td}>{dead || "有效"}</td>
                  <td className={td + " whitespace-nowrap text-right"}>
                    {!dead && (
                      <span className="inline-flex gap-1.5">
                        <button type="button" className={ghost} onClick={() => copy(link(s.code))}>
                          复制链接
                        </button>
                        <button type="button" className={ghost + " hover:text-red-600"} onClick={() => confirm(`作废「${s.title}」这个分享链接？客户马上就打不开了。`) && act("admin/share", { op: "revoke", code: s.code }, "已作废")}>
                          作废
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

// ---------- 设置 ----------
function Settings({ d, act }) {
  const [f, setF] = useState(d.settings);
  const changed = JSON.stringify(f) !== JSON.stringify(d.settings);
  const row = "flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-zinc-100 py-3.5 last:border-0";
  return (
    <div className={card}>
      <H>设置</H>
      <div className={row}>
        <Switch on={f.requireLogin} onChange={(v) => setF({ ...f, requireLogin: v })} label={<b className="font-semibold text-zinc-900">整站要登录才能看</b>} />
        <p className="m-0 basis-full text-xs leading-relaxed text-zinc-500">打开：没登录的人打不开网站，会先跳到登录页（客户分享链接照常能看那一条）。关掉：谁都能看页面，但价格只有登录了、角色能看价的人看得到。</p>
      </div>
      <div className={row}>
        <b className="w-40 text-[13px] font-semibold text-zinc-900">分享链接有效天数</b>
        <input className={input + " w-20"} inputMode="numeric" value={f.shareDays} onChange={(e) => setF({ ...f, shareDays: e.target.value.replace(/\D/g, "").slice(0, 3) })} />
        <span className="text-xs text-zinc-500">天（0 = 不过期；只影响以后新发的链接）</span>
      </div>
      <div className={row}>
        <b className="w-40 text-[13px] font-semibold text-zinc-900">登录一次保持几天</b>
        <input className={input + " w-20"} inputMode="numeric" value={f.sessionDays} onChange={(e) => setF({ ...f, sessionDays: e.target.value.replace(/\D/g, "").slice(0, 2) })} />
        <span className="text-xs text-zinc-500">天（1～90，过了要重新登录）</span>
      </div>
      <div className="mt-3 flex justify-end">
        <button type="button" className={primary} disabled={!changed} onClick={() => act("admin/settings", { ...f, shareDays: Number(f.shareDays), sessionDays: Number(f.sessionDays) }, "设置已保存")}>
          保存
        </button>
      </div>
      <div className={row + " mt-2 border-t border-zinc-100"}>
        <b className="w-40 text-[13px] font-semibold text-zinc-900">数据备份</b>
        <span className="text-[13px] text-zinc-700" data-ui="backup-info">
          最近一次保存 {when(d.backup?.savedAt)}；服务器上自动备份 {d.backup?.count ?? 0} 份，最新一份 {when(d.backup?.latest)}
        </span>
        <a href={apiUrl("admin/backup")} download className={ghost + " ms-auto inline-flex items-center no-underline"}>
          下载一份备份
        </a>
        <p className="m-0 basis-full text-xs leading-relaxed text-zinc-500">
          账号、角色、价格、分享链接、设置都存在服务器上，重启、更新程序、重新上传网页都不会丢。服务器每天自动备份一份（留 30 天），每次更新程序前再留一份（留 10 份）。自动备份和数据在同一台服务器上，建议隔段时间点「下载一份备份」存到自己电脑；文件里有密码的加密结果，别外传。
        </p>
      </div>
    </div>
  );
}

// ---------- 操作记录 ----------
function Audit() {
  const [list, setList] = useState(null);
  useEffect(() => void api("admin/audit?n=300").then((j) => setList(j.list), () => setList([])), []);
  const what = (x) => [x.target, x.title, x.role && `角色 ${x.role}`, x.pct != null && x.act !== "改设置" && `折扣 ${x.pct}%`, x.ids && `${x.ids.length} 个：${x.ids.slice(0, 6).join("、")}${x.ids.length > 6 ? "……" : ""}`, x.username && `账号 ${x.username}`].filter(Boolean).join(" · ");
  return (
    <div className={card + " overflow-x-auto"}>
      <H note="最近 300 条：谁什么时候登录、建账号、改折扣、改价格、发分享链接。不记密码，也不记价格数字。">操作记录</H>
      {!list ? (
        <p className="m-0 text-[13px] text-zinc-500">正在读取……</p>
      ) : (
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {["时间", "谁", "做了什么", "对象", "IP"].map((t) => (
                <th key={t} className={th}>
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((x, i) => (
              <tr key={i}>
                <td className={td + " whitespace-nowrap"}>{when(x.t)}</td>
                <td className={td}>{x.who ?? "—"}</td>
                <td className={td}>{x.act}</td>
                <td className={td + " text-xs text-zinc-500"}>{what(x)}</td>
                <td className={td + " font-mono text-xs text-zinc-500"}>{x.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
