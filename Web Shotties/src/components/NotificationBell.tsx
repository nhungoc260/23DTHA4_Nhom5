"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
export function NotificationBell({ align = "right" }: { align?: "left" | "right" }) {
  const [d, setD] = useState<{ items: any[]; unread: number }>({ items: [], unread: 0 }); const [open, setOpen] = useState(false);
  const load = () => fetch("/api/notifications").then((r) => r.ok ? r.json() : null).then((j) => j && setD(j));
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { // bấm ra ngoài hoặc nhấn Esc thì đóng
    if (!open) return;
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }, esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  async function toggle() { const o = !open; setOpen(o); if (o) { await load(); if (d.unread) { await fetch("/api/notifications/read", { method: "POST" }); setD((x) => ({ ...x, unread: 0 })); } } }
  return <div className="relative" ref={box}><button type="button" className="btn-ghost relative flex h-11 w-11 items-center justify-center !rounded-full !p-0" onClick={toggle} aria-label={`Thông báo, ${d.unread} chưa đọc`} aria-expanded={open}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 9a6 6 0 0 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15 18 9M10 20a2.2 2.2 0 0 0 4 0" /></svg>{d.unread > 0 && <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-pink px-1 text-center text-[11px] font-bold leading-5 text-on-accent">{d.unread}</span>}</button>
    {open && <div className={(align === "left" ? "left-1/2 -translate-x-1/2 md:left-0 md:translate-x-0 " : "right-0 ") + "!absolute z-40 !bg-surface card max-h-80 w-72 overflow-y-auto p-2"}>{d.items.length === 0 ? <p className="p-3 text-sm opacity-70">Chưa có thông báo.</p> :
      d.items.map((n) => <Link key={n.id} href={n.href} onClick={() => setOpen(false)} className="block rounded-lg border-b border-white/10 p-2 text-sm transition-colors last:border-0 hover:bg-white/10"><b>{n.title}</b><p className="opacity-80">{n.body}</p><span className="mt-0.5 block text-xs text-azure">{new Date(n.createdAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })} · Xem chi tiết</span></Link>)}</div>}</div>;
}
