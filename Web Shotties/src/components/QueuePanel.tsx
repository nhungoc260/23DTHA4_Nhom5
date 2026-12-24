"use client";
import { useCallback, useEffect, useRef, useState } from "react";
const SK = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
export function QueuePanel({ eventId, saleStartsAt }: { eventId: string; saleStartsAt: string | null }) {
  const [st, setSt] = useState<any>(null); const [err, setErr] = useState(""); const [token, setToken] = useState(""); const box = useRef<HTMLDivElement>(null);
  const load = useCallback(async () => { const r = await fetch("/api/queue/status?eventId=" + eventId); setSt(r.status === 401 ? { state: "anon" } : await r.json()); }, [eventId]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (st?.state !== "waiting") return; const t = setInterval(load, 3000); return () => clearInterval(t); }, [st?.state, load]);
  useEffect(() => {
    if (!SK || !box.current) return; const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js"; s.async = true;
    s.onload = () => (window as any).turnstile?.render(box.current, { sitekey: SK, callback: setToken }); document.head.appendChild(s); return () => { s.remove(); };
  }, [st?.state]);
  async function join() { setErr(""); const r = await fetch("/api/queue/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventId, token }) }); const j = await r.json(); if (r.ok) setSt(j); else setErr(j.error); }
  const s = st?.state; const start = saleStartsAt ? new Date(saleStartsAt) : null;
  return <div className="card mt-6 p-4" aria-live="polite"><b>Hàng chờ ảo</b>
    {!st && <p className="text-sm opacity-70">Đang kiểm tra...</p>}
    {s === "anon" && <p className="text-sm">Hãy <a href="/login" className="text-azure underline">đăng nhập</a> để vào hàng chờ.</p>}
    {(s === "none" || s === "expired") && <div className="mt-2">{s === "expired" && <p className="text-sm text-pink">Lượt mua của bạn đã hết hạn, hãy vào lại hàng chờ.</p>}
      {SK && <div ref={box} className="my-2" />}<button onClick={join} disabled={!!SK && !token}>Vào hàng chờ</button></div>}
    {s === "waiting" && <p className="mt-2">{start && start > new Date() ? `Phòng chờ mở bán lúc ${start.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}. ` : ""}Bạn đang ở vị trí <b className="text-grad">#{st.position}</b>. Trang tự cập nhật.</p>}
    {s === "admitted" && <p className="mt-2 text-azure">Đến lượt bạn! Chọn vé bên dưới trước {new Date(st.until).toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}.</p>}
    {err && <p role="alert" className="mt-2 text-pink">{err}</p>}</div>;
}
