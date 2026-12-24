"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useWakeLock } from "@/lib/useWakeLock";
export default function TicketScreen() {
  const { code } = useParams<{ code: string }>();
  const [d, setD] = useState<any>(null); const [err, setErr] = useState<{ text: string; login: boolean } | null>(null); const [stale, setStale] = useState(false);
  const load = useCallback(async () => {
    try { const r = await fetch("/api/tickets/" + code, { cache: "no-store" });
      if (r.ok) { setD(await r.json()); setErr(null); setStale(false); }
      else if (r.status < 500) { setD(null); setErr({ text: (await r.json()).error, login: r.status === 401 }); }
      else setStale(true); }
    catch { setStale(true); } // mất mạng ở cổng: giữ nguyên mã QR đã tải
  }, [code]);
  useEffect(() => { load(); }, [load]);
  const live = d?.status === "VALID";
  useEffect(() => { if (!live) return; const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 5000); return () => clearInterval(t); }, [live, load]); // tự đổi trạng thái khi nhân viên quét xong
  useWakeLock(live);
  if (err) return <p role="alert" className="mt-10 text-center text-pink">{err.text}. <Link className="underline" href={err.login ? `/login?next=/tickets/${code}` : "/tickets"}>{err.login ? "Đăng nhập" : "Về Vé của tôi"}</Link></p>;
  if (!d) return <p className="mt-10 text-center">{stale ? "Không tải được vé. Hãy kiểm tra kết nối." : "Đang tải vé..."}{stale && <button onClick={load} className="ml-3">Thử lại</button>}</p>;
  const i = d.siblings.indexOf(d.code), prev = d.siblings[i - 1], next = d.siblings[i + 1];
  return <main className="mx-auto mt-4 max-w-md">
    <Link href="/tickets" className="text-sm text-azure underline">← Vé của tôi</Link>
    <article className="card mt-3 p-4 text-center">
      <h1 className="mb-4 text-4xl">{d.event}</h1>
      <p className="mt-1 text-sm opacity-80">{new Date(d.startsAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "full", timeStyle: "short" })}</p>
      <p className="text-sm opacity-80">{d.venue}{d.address ? " · " + d.address : ""}</p>
      {d.qr ? <img src={d.qr} alt={"QR vé " + d.code} className="mx-auto mt-4 aspect-square w-full max-w-[min(22rem,60vh)] rounded-xl bg-white p-2" />
        : <div className={"mx-auto mt-4 rounded-xl p-8 text-2xl font-bold " + (d.status === "CHECKED_IN" ? "bg-green-700" : "bg-white/10")}>{d.label}</div>}
      {d.seat && <p className="mt-3 text-3xl font-extrabold">Ghế {d.seat}</p>}
      <p className="mt-3 font-mono text-2xl font-bold tracking-widest">{d.code}</p>
      <p role="status" className={d.group === "upcoming" ? "text-azure" : "text-pink"}>{d.label}</p>
      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-sm">{[["Loại vé", d.ticketType], ["Khu vực", d.zone ?? "—"], ["Người mua", d.holder]].map(([k, v]) => <div key={k}><dt className="opacity-60">{k}</dt><dd className="break-words font-semibold">{v}</dd></div>)}</dl>
    </article>
    {d.siblings.length > 1 && <nav aria-label="Chuyển vé cùng sự kiện" className="mt-3 flex items-center justify-between text-sm">{prev ? <Link href={"/tickets/" + prev} replace className="badge px-4 py-2">← Vé trước</Link> : <span />}<span>Vé {i + 1}/{d.siblings.length}</span>{next ? <Link href={"/tickets/" + next} replace className="badge px-4 py-2">Vé sau →</Link> : <span />}</nav>}
    {stale && <p role="alert" className="mt-3 text-center text-sm text-pink">Đang mất kết nối: trạng thái vé có thể chưa cập nhật.</p>}
    {live && <p className="mt-3 text-center text-xs opacity-70">Tăng độ sáng màn hình khi đưa mã cho nhân viên. Không gửi ảnh mã QR cho người khác: ai quét trước sẽ dùng mất vé.</p>}
    {(d.status === "VALID" || d.status === "CHECKED_IN") && <p className="mt-3 text-center"><a href={`/api/tickets/${d.code}/pdf`} className="text-sm text-azure underline">Tải vé PDF</a></p>}
  </main>;
}
