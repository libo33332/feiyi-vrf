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

// 密码框：右边一个小眼睛，点了显示输入的内容、再点藏起来（11-19 用户「加上可以看到填写密码的功能」）
function PwInput({ label, ...p }) {
  const [show, setShow] = useState(false);
  return (
    <span className="relative block">
      <input {...p} type={show ? "text" : "password"} placeholder={label} aria-label={label} className={field + " pr-11"} required spellCheck={false} autoCapitalize="off" />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? `隐藏${label}` : `显示${label}`} aria-pressed={show} title={show ? "隐藏密码" : "显示密码"} className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center rounded-r-lg text-zinc-400 hover:text-zinc-700">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {show && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </span>
  );
}

// min：新密码最少几位，接口 auth/me 给的（server/auth.mjs 的 PW_MIN，11-19 起 8 位）；老接口没给就按 8
function PasswordForm({ onDone, min = 8 }) {
  const [f, setF] = useState({ old: "", password: "", again: "" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (f.password !== f.again) return setMsg("两次输的新密码不一样");
    if (f.password.length < min) return setMsg(`新密码至少 ${min} 位`);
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
      <PwInput label="原密码" autoComplete="current-password" value={f.old} onChange={set("old")} />
      <PwInput label={`新密码（至少 ${min} 位）`} autoComplete="new-password" value={f.password} onChange={set("password")} />
      <PwInput label="再输一次新密码" autoComplete="new-password" value={f.again} onChange={set("again")} />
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
            {/* 钉钉扫码的账号只写「钉钉扫码登录」，不带角色（11-20 用户「只保留 钉钉扫码登录」）；账号密码登录的照旧「账号 · 角色」 */}
            <span className="text-xs text-zinc-500">
              {me.user.dt ? "钉钉扫码登录" : `${me.user.username} · ${me.role.name}`}
            </span>
          </div>
          <div className="my-1 h-px bg-zinc-100" />
          {me.perms.admin && (
            <button type="button" className={item} onClick={() => (setOpen(false), onAdmin())}>
              后台管理
            </button>
          )}
          {/* 钉钉扫码建的账号没有密码（11-19），不给改密码 */}
          {me.user.hasPw !== false && (
            <button type="button" className={item} onClick={() => (setOpen(false), setDone(false), setPw(true))}>
              修改密码
            </button>
          )}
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
            <PasswordForm min={me.pwMin} onDone={() => setDone(true)} />
          )}
        </Modal>
      )}
    </div>
  );
}
