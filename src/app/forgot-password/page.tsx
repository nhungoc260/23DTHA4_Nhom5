"use client";
import { useState } from "react";
import { AuthShell } from "@/components/AuthShell";
export default function Forgot() {
  const [email, setEmail] = useState(""); const [res, setRes] = useState<any>(null); const [err, setErr] = useState("");
  async function submit(e: React.FormEvent) { e.preventDefault(); setErr(""); const r = await fetch("/api/auth/forgot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }); const j = await r.json(); if (r.ok) setRes(j); else setErr(j.error); }
  return <AuthShell title="Quên mật khẩu" subtitle="Nhập email đã đăng ký, chúng tôi sẽ gửi hướng dẫn đặt lại mật khẩu.">
    {res ? <div role="status" className="grid gap-2"><p>{res.message}</p>{res.devLink && <p className="text-sm text-pink">Chế độ dev (chưa cấu hình email): <a className="underline" href={res.devLink}>mở liên kết đặt lại</a></p>}</div> :
      <form onSubmit={submit} className="grid gap-4"><label className="grid gap-1 text-sm font-medium">Email<input type="email" required className="w-full" value={email} onChange={(e) => setEmail(e.target.value)} /></label>{err && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm">{err}</p>}<button type="submit" className="btn-cta w-full">Gửi hướng dẫn</button></form>}</AuthShell>;
}
