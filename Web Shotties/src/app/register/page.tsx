"use client";
import Link from "next/link";
import { useState } from "react";
import { AuthShell } from "@/components/AuthShell";
export default function Register() {
  const [f, setF] = useState({ name: "", email: "", password: "" }); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [sent, setSent] = useState<{ devLink?: string } | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { const r = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) }); const j = await r.json(); if (!r.ok) setErr(j.error); else if (j.verify) setSent(j); else location.href = "/"; }
    catch { setErr("Không kết nối được, vui lòng thử lại"); }
    setBusy(false);
  }
  if (sent) return <AuthShell title="Kiểm tra email của bạn">
    <p role="status">Đã gửi liên kết xác minh đến <b className="break-all">{f.email}</b>.</p>
    <p className="mt-3 text-sm">Mở liên kết (hiệu lực 24 giờ) rồi nhập mật khẩu vừa đặt. <b>Tài khoản chỉ được tạo sau bước này.</b></p>
    <p className="mt-3 text-sm text-muted">Chưa thấy thư? Hãy xem mục Spam.</p>
    {sent.devLink && <p className="mt-3 text-sm">Môi trường dev chưa cấu hình email: <a href={sent.devLink} className="text-azure underline">mở liên kết xác minh</a></p>}
    <div className="mt-5"><button type="button" disabled={busy} onClick={() => setSent(null)} className="btn-ghost">Sửa email hoặc gửi lại</button></div>
    <p className="mt-4 text-sm"><Link href="/login" className="text-azure underline">Về trang đăng nhập</Link></p></AuthShell>;
  return <AuthShell title="Tạo tài khoản" subtitle="Một tài khoản để mua vé, lưu sự kiện và xem lại vé điện tử.">
    <form onSubmit={submit} className="grid gap-4">{(["name", "email", "password"] as const).map((k) => <label key={k} className="grid gap-1 text-sm font-medium">{{ name: "Họ tên", email: "Email", password: "Mật khẩu (từ 8 ký tự)" }[k]}
      <input type={k === "password" ? "password" : k === "email" ? "email" : "text"} required className="w-full" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} autoComplete={k === "password" ? "new-password" : k} /></label>)}
      {err && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm">{err}</p>}<button type="submit" disabled={busy} className="btn-cta w-full">{busy ? "Đang tạo..." : "Đăng ký"}</button></form>
    <p className="mt-4 text-sm">Đã có tài khoản? <Link href="/login" className="text-azure underline">Đăng nhập</Link></p></AuthShell>;
}
