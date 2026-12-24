"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { HoldCard } from "./HoldCard";
import type { HoldProposal } from "@/lib/holdProposal";
type Card = { slug: string; title: string; city: string; date: string; priceFromVnd: number | null; soldOut: boolean };
type M = { from: "me" | "bot"; text: string; proposal?: HoldProposal; events?: Card[] };
const HELLO = "Hé lô! Mình là Shotties 🎶 Bạn đang muốn đi show nào? Cứ hỏi tự nhiên: tìm concert, xem giá vé, số vé còn, hay nhờ mình soạn yêu cầu giữ vé nhé.";
const IDEAS = ["Sắp tới có show gì hay?", "Ở Hà Nội có concert nào?", "Vé dưới 700k có không?", "Mua vé như thế nào?"];
// chỉ biến thành liên kết các đường dẫn nội bộ đã biết
const LINK = /(\/(?:events(?:\/[a-z0-9-]+)?|tickets|faq|refund-policy|terms|login)(?![\w/-]))/g;
const rich = (s: string) => s.split(LINK).map((part, i) => (i % 2 ? <Link key={i} href={part} className="text-azure underline">{part}</Link> : <Fragment key={i}>{part}</Fragment>));

export function ChatWidget() {
  const [open, setOpen] = useState(false); const [text, setText] = useState(""); const [busy, setBusy] = useState(false); const [mode, setMode] = useState("");
  const [msgs, setMsgs] = useState<M[]>([{ from: "bot", text: HELLO }]);
  const path = usePathname(), list = useRef<HTMLDivElement>(null);
  useEffect(() => { // tin mới: câu hỏi và đang gõ thì cuộn xuống đáy; câu trả lời thì cuộn tới đầu câu để đọc từ trên xuống
    const box = list.current; if (!open || !box) return;
    const last = box.querySelector<HTMLElement>("[data-msg]:last-of-type");
    box.scrollTop = !busy && last && msgs.at(-1)?.from === "bot" && msgs.length > 1 ? last.offsetTop - 8 : box.scrollHeight;
  }, [msgs, busy, open]);
  async function send(preset?: string) {
    const t = (preset ?? text).trim(); if (!t || busy) return;
    if (!preset) setText("");
    setMsgs((m) => [...m, { from: "me", text: t }]); setBusy(true);
    try { const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: t, history: msgs.slice(-6).map((m) => ({ role: m.from === "me" ? "user" : "assistant", content: (m.proposal ? `${m.text} (Đề xuất: ${m.proposal.quantity} vé ${m.proposal.ticketType}, ${m.proposal.event})` : m.text).slice(0, 1500) })) }) });
      const j = await r.json(); setMode(j.mode ?? ""); setMsgs((m) => [...m, { from: "bot", text: j.reply ?? j.error ?? "Có lỗi xảy ra", proposal: j.proposal, events: j.events }]);
    } catch { setMsgs((m) => [...m, { from: "bot", text: "Không kết nối được, bạn thử lại sau." }]); }
    setBusy(false);
  }
  // không che máy quét, mã QR của vé và các nút trong khu quản trị, nhà tổ chức
  if (path.startsWith("/staff") || path.startsWith("/tickets/") || /^\/(admin|organizer)(\/|$)/.test(path)) return null;
  return <div className="chat-root fixed bottom-20 right-4 z-30 lg:bottom-6">
    {open && <div role="dialog" aria-label="Trợ lý SHOTTIES AI" onKeyDown={(e) => e.key === "Escape" && setOpen(false)} className="card mb-3 flex h-[min(36rem,calc(100dvh-11rem))] w-[min(24rem,calc(100vw-2rem))] flex-col !bg-surface p-3 shadow-2xl">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5"><span aria-hidden="true" className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet to-pink text-lg">🎧</span>
          <span className="leading-tight"><b className="block">Trợ lý SHOTTIES AI</b><span className="text-xs text-muted">Shotties giúp bạn tìm show và chọn vé</span></span></div>
        <button type="button" aria-label="Đóng chat" onClick={() => setOpen(false)} className="btn-ghost flex h-9 w-9 shrink-0 items-center justify-center !rounded-full !p-0">✕</button></div>
      {mode === "fallback" && <p className="mt-2 text-xs text-pink">Chưa kết nối AI: đang dùng tìm kiếm cơ bản.</p>}
      <div ref={list} aria-live="polite" className="relative my-2 flex-1 space-y-2 overflow-y-auto pr-1">
        {msgs.map((m, i) => <div key={i} data-msg="">
          <p className={"w-fit max-w-[88%] whitespace-pre-line break-words rounded-2xl px-3 py-2 text-sm leading-relaxed " + (m.from === "me" ? "ml-auto rounded-br-md bg-violet/50" : "rounded-bl-md bg-white/10")}>{m.from === "bot" ? rich(m.text) : m.text}</p>
          {!!m.events?.length && <ul aria-label="Sự kiện được nhắc tới" className="mt-1.5 grid max-w-[88%] gap-1.5">{m.events.map((e) => <li key={e.slug}><Link href={"/events/" + e.slug} onClick={() => setOpen(false)} className="block rounded-xl border border-white/15 bg-white/5 px-3 py-2 transition hover:border-neon hover:bg-white/10">
            <b className="block text-sm">{e.title}</b><span className="block text-xs text-muted">{e.city} · {e.date}</span>
            <span className="mt-1 flex justify-between gap-2 text-xs"><span className="font-semibold text-tint-teal">{e.soldOut ? "Hết vé" : e.priceFromVnd !== null ? `Từ ${e.priceFromVnd.toLocaleString("vi-VN")}đ` : "Chưa có giá"}</span><span className="text-azure">Xem sự kiện</span></span></Link></li>)}</ul>}
          {m.proposal && <HoldCard p={m.proposal} />}</div>)}
        {msgs.length === 1 && <div className="flex flex-wrap gap-1.5 pt-1">{IDEAS.map((q) => <button key={q} type="button" onClick={() => send(q)} className="btn-ghost !min-h-0 !rounded-full !px-3 !py-1.5 text-xs">{q}</button>)}</div>}
        {busy && <p role="status" className="flex w-fit items-center gap-1 rounded-2xl rounded-bl-md bg-white/10 px-3 py-3"><span className="sr-only">Đang trả lời...</span>{[0, 150, 300].map((d) => <i key={d} aria-hidden="true" className="h-2 w-2 animate-bounce rounded-full bg-white/70 motion-reduce:animate-none" style={{ animationDelay: d + "ms" }} />)}</p>}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2"><input value={text} onChange={(e) => setText(e.target.value)} aria-label="Tin nhắn" placeholder="Hỏi về show, giá vé..." maxLength={500} className="min-w-0 flex-1" /><button type="submit" disabled={busy || !text.trim()}>Gửi</button></form></div>}
    <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="btn-cta ml-auto block !rounded-full px-5 py-3">💬 Chat</button></div>;
}
