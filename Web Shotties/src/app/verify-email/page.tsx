"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
export default function VerifyEmail() {
  const [token, setToken] = useState<string | null>(null); const [password, setPassword] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { setToken(new URLSearchParams(location.search).get("token") ?? ""); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { const r = await fetch("/api/auth/register/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) }); if (r.ok) { location.href = "/"; return; } setErr((await r.json()).error); }
    catch { setErr("Không kết nối được, vui lòng thử lại"); }
    setBusy(false);
  }
  return <main className="card mx-auto mt-12 max-w-sm p-8"><h1 className="mb-4 text-center text-4xl">Xác minh email</h1>
    {token === "" ? <p role="alert" className="text-pink">Liên kết không đầy đủ. Hãy mở đúng liên kết trong thư.</p>
      : <form onSubmit={submit} className="grid gap-3"><p className="text-sm">Nhập mật khẩu bạn đã đặt khi đăng ký để hoàn tất tạo tài khoản.</p>
        <label>Mật khẩu<input type="password" required className="mt-1 w-full" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
        {err && <p role="alert" className="text-sm text-pink">{err}</p>}<button type="submit" disabled={busy || !token}>{busy ? "Đang xác minh..." : "Hoàn tất đăng ký"}</button></form>}
    <p className="mt-3 flex justify-between text-sm"><Link href="/register" className="text-azure underline">Đăng ký lại</Link><Link href="/login" className="text-azure underline">Đăng nhập</Link></p></main>;
}
