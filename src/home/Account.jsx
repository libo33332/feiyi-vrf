// 右上角账号（深浅色按钮左边）：没登录是「登录」；登录了是名字，点开：后台管理（只有管理员）、修改密码、退出登录。
// 登录服务没连上（本机没开 npm run auth）时什么都不显示。
import { useEffect, useRef, useState } from "react";
import { api, loginHref, logout } from "./auth.js";

const field = "h-10 w-full rounded-lg bg-zinc-100 px-3 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-brand/40";

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 px-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label={title} className="w-full max-w-[400px] rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <b className="text-base text-zinc-900">{title}</b>
          <button type="button" onClick={onClose} aria-label="关闭" className="cursor-pointer text-xl leading-none text-zinc-400 hover:text-zinc-700">×</button>
        </div>
        {children}
      </div>
    </div>
  );
}

function PasswordForm({ onDone }) {
  const [f, setF] = useState({ old: "", password: "", again: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (f.password !== f.again) return setMsg("两次输的新密码不一样");
    if (f.password.length < 10) return setMsg("新密码至少 10 位");
    setBusy(true);
    try {
      await api("auth/password", { old: f.old, password: f.password });
      onDone();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setBusy(false);
    }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form onSubmit={submit} className="grid gap-3">
      <input type="password" autoComplete="current-password" placeholder="原密码" value={f.old} onChange={set("old")} className={field} required />
      <input type="password" autoComplete="new-password" placeholder="新密码（至少 10 位）" value={f.password} onChange={set("password")} className={field} required />
      <input type="password" autoComplete="new-password" placeholder="再输一次新密码" value={f.again} onChange={set("again")} className={field} required />
      <p className="m-0 min-h-5 text-[13px] text-red-600">{msg}</p>
      <button disabled={busy} className="h-10 cursor-pointer rounded-lg bg-zinc-900 text-sm font-semibold text-white hover:bg-black disabled:opacity-50">改密码</button>
      <p className="m-0 text-xs text-zinc-500">改好以后，别的电脑、手机上登录的都会退出。</p>
    </form>
  );
}

export default function Account({ me, onAdmin }) {
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState(false);
  const [done, setDone] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const off = (e) => !box.current?.contains(e.target) && setOpen(false);
    addEventListener("mousedown", off);
    return () => removeEventListener("mousedown", off);
  }, [open]);
  if (!me || me.status === "none") return null;
  const pill = "fixed right-16 top-4 z-30 flex h-9 cursor-pointer items-center gap-2 rounded-full bg-white px-3.5 text-[13px] font-medium text-zinc-700 shadow-md ring-1 ring-zinc-200 hover:text-brand";
  if (me.status === "anon")
    return (
      <a href={loginHref()} className={pill + " no-underline"}>
        登录
      </a>
    );
  const name = me.user.name || me.user.username;
  const item = "block w-full cursor-pointer rounded-lg px-3 py-2 text-left text-[13px] text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900";
  return (
    <div ref={box}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={pill + " pl-1.5"}>
        <span className="grid size-6 place-items-center rounded-full bg-brand text-xs text-[#fff]">{name.slice(0, 1)}</span>
        {name}
      </button>
      {open && (
        <div className="fixed right-16 top-15 z-40 w-52 rounded-xl bg-white p-1.5 shadow-xl ring-1 ring-zinc-200">
          <div className="px-3 pb-2 pt-1.5">
            <b className="block text-sm text-zinc-900">{name}</b>
            <span className="text-xs text-zinc-500">
              {me.user.username} · {me.role.name}
            </span>
          </div>
          <div className="my-1 h-px bg-zinc-100" />
          {me.perms.admin && (
            <button type="button" className={item} onClick={() => (setOpen(false), onAdmin())}>
              后台管理
            </button>
          )}
          <button type="button" className={item} onClick={() => (setOpen(false), setDone(false), setPw(true))}>
            修改密码
          </button>
          <button type="button" className={item} onClick={logout}>
            退出登录
          </button>
        </div>
      )}
      {pw && (
        <Modal title="修改密码" onClose={() => setPw(false)}>
          {done ? (
            <div className="grid gap-3">
              <p className="m-0 text-sm text-zinc-700">密码改好了。</p>
              <button type="button" onClick={() => setPw(false)} className="h-10 cursor-pointer rounded-lg bg-zinc-900 text-sm font-semibold text-white">
                好的
              </button>
            </div>
          ) : (
            <PasswordForm onDone={() => setDone(true)} />
          )}
        </Modal>
      )}
    </div>
  );
}
