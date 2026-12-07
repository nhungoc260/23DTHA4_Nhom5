"use client";
import Link from "next/link";
import { useState } from "react";
export function NewsletterForm() {
  const [email, setEmail] = useState(""); const [consent, setConsent] = useState(false); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    try { const r = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, consent }) }); const j = await r.json();
      setMsg({ ok: r.ok, text: r.ok ? j.message : j.error }); if (r.ok) { setEmail(""); setConsent(false); } }
    catch { setMsg({ ok: false, text: "Không kết nối được, bạn thử lại sau." }); }
    setBusy(false);
  }
  return <form onSubmit={submit} className="w-full max-w-lg lg:ml-auto">
    <div className="flex flex-col gap-2 sm:flex-row"><input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email nhận tin" placeholder="email@cua-ban.com" autoComplete="email" className="min-w-0 flex-1" /><button type="submit" disabled={busy || !consent}>{busy ? "Đang gửi..." : "Đăng ký nhận tin"}</button></div>
    <label className="mt-3 flex items-start gap-2 text-left text-sm text-soft"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 min-h-0 w-4 shrink-0" /><span>Tôi đồng ý nhận email về sự kiện của SHOTTIES (<Link href="/privacy" className="text-azure underline">Chính sách bảo mật</Link>).</span></label>
    {msg && <p role={msg.ok ? "status" : "alert"} className={"mt-3 text-sm " + (msg.ok ? "text-azure" : "text-pink")}>{msg.text}</p>}</form>;
}
