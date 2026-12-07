"use client";
import { useEffect, useState } from "react";
export default function Reset() {
  const [token, setToken] = useState(""); const [password, setPassword] = useState(""); const [err, setErr] = useState(""); const [done, setDone] = useState(false);
  useEffect(() => { setToken(new URLSearchParams(location.search).get("token") ?? ""); }, []);
  async function submit(e: React.FormEvent) { e.preventDefault(); setErr(""); const r = await fetch("/api/auth/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) }); if (r.ok) setDone(true); else setErr((await r.json()).error); }
  return <main className="card mx-auto mt-12 max-w-sm p-8"><h1 className="mb-4 text-center text-4xl">Đặt lại mật khẩu</h1>
    {done ? <p role="status">Đã đổi mật khẩu. <a className="text-azure underline" href="/login">Đăng nhập</a></p> :
      <form onSubmit={submit} className="grid gap-3"><label>Mật khẩu mới (từ 8 ký tự)<input type="password" required className="mt-1 w-full" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></label>
        {err && <p role="alert" className="text-sm text-pink">{err}</p>}<button type="submit" disabled={!token}>Đổi mật khẩu</button></form>}</main>;
}
