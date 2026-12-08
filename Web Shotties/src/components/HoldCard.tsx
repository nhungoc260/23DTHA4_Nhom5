"use client";
import { useState } from "react";
import type { HoldProposal } from "@/lib/holdProposal";
const vnd = (n: number) => n.toLocaleString("vi-VN") + "đ";
/** Thẻ xác nhận giữ vé trong chat. Khách tự tích đồng ý và bấm nút; gọi đúng API đặt vé như nút Mua vé. */
export function HoldCard({ p }: { p: HoldProposal }) {
  const [accepted, setAccepted] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function confirm() {
    setBusy(true); setErr("");
    try { const r = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ticketTypeId: p.ticketTypeId, quantity: p.quantity, acceptTerms: true }) });
      const j = await r.json(); if (r.ok) { location.href = "/pay/" + j.code; return; } setErr(j.error); }
    catch { setErr("Không kết nối được. Kiểm tra mục Đơn hàng trước khi thử lại."); }
    setBusy(false);
  }
  return <section aria-label="Xác nhận giữ vé" className="mt-2 rounded-lg border border-azure/60 p-3 text-sm">
    <b>{p.event}</b>
    <p>{p.quantity} vé {p.ticketType}{p.zone && p.zone !== p.ticketType ? ` · khu ${p.zone}` : ""} × {vnd(p.unitPriceVnd)}</p>
    {p.feeVnd > 0 && <p>Phí dịch vụ: {vnd(p.feeVnd)}</p>}
    <p>Tổng tiền: <b>{vnd(p.totalVnd)}</b></p>
    {p.queueEnabled && <p className="mt-1 text-xs">Sự kiện này có hàng chờ: bạn phải đến lượt tại <a href={"/events/" + p.slug} className="text-azure underline">trang sự kiện</a> trước khi giữ vé.</p>}
    <label className="mt-2 flex items-start gap-2 text-xs"><input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-4 min-h-0 w-4 shrink-0" /><span>Tôi đồng ý <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-azure underline">Điều khoản sử dụng</a> và <a href="/refund-policy" target="_blank" rel="noopener noreferrer" className="text-azure underline">Chính sách hoàn vé</a>.</span></label>
    <button onClick={confirm} disabled={!accepted || busy} className="mt-2 w-full">{busy ? "Đang giữ vé..." : "Xác nhận giữ vé"}</button>
    {err && <p role="alert" className="mt-2 text-pink">{err}</p>}</section>;
}
