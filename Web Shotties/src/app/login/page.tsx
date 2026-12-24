"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { GoogleButton } from "@/components/GoogleButton";
import { afterLogin } from "@/lib/safeNext";
import { FacebookButton } from "@/components/FacebookButton";
import { FB_MESSAGES } from "@/lib/facebookMessages";
import { AuthShell } from "@/components/AuthShell";
const goNext = (role: string) => { location.href = afterLogin(role, new URLSearchParams(location.search).get("next")); };
export default function Login() {
  const [f, setF] = useState({ email: "", password: "" }); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { const k = new URLSearchParams(location.search).get("fb"); if (k && FB_MESSAGES[k]) setErr(FB_MESSAGES[k]); }, []);
  async function submit(e: React.FormEvent) { e.preventDefault(); setBusy(true); setErr(""); const r = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }); setBusy(false); if (r.ok) goNext((await r.json()).role); else setErr((await r.json()).error); }
  return <AuthShell title="Đăng nhập" subtitle="Chào mừng bạn quay lại SHOTTIES.">
    <form onSubmit={submit} className="grid gap-4"><label className="grid gap-1 text-sm font-medium">Email<input type="email" required className="w-full" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} autoComplete="email" /></label>
      <label className="grid gap-1 text-sm font-medium">Mật khẩu<input type="password" required className="w-full" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" /></label>
      {err && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm">{err}</p>}<button type="submit" disabled={busy} className="btn-cta w-full">{busy ? "Đang đăng nhập..." : "Đăng nhập"}</button></form>
    <p className="mt-4 flex justify-between text-sm"><Link href="/forgot-password" className="text-azure underline">Quên mật khẩu?</Link><Link href="/register" className="text-azure underline">Tạo tài khoản</Link></p>
    <p className="my-5 flex items-center gap-3 text-xs text-muted before:h-px before:flex-1 before:bg-white/15 after:h-px after:flex-1 after:bg-white/15">hoặc</p><div className="grid gap-2"><GoogleButton onDone={goNext} /><FacebookButton /></div></AuthShell>;
}
