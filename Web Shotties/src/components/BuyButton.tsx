"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useTerms } from "./Terms";
export function BuyButton({ ticketTypeId, disabled }: { ticketTypeId: string; disabled: boolean }) {
  const router = useRouter(); const { accepted } = useTerms(); const [qty, setQty] = useState(1); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function buy() {
    setBusy(true); setErr("");
    const r = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ticketTypeId, quantity: qty, acceptTerms: true }) });
    if (r.status === 401) return router.push("/login");
    const d = await r.json(); setBusy(false);
    if (r.ok) router.push("/pay/" + d.code); else setErr(d.error);
  }
  return <div className="flex items-center gap-2">
    <select aria-label="Số lượng" value={qty} onChange={(e) => setQty(+e.target.value)} className="!min-h-0 !w-[4.5rem] !py-2">{[1, 2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select>
    <button className="btn-cta" disabled={disabled || busy || !accepted} title={accepted ? undefined : "Hãy đồng ý điều khoản trước khi mua"} onClick={buy}>{disabled ? "Không thể mua" : busy ? "Đang giữ vé..." : "Mua vé"}</button>
    {err && <span role="alert" className="text-sm text-pink">{err}</span>}
  </div>;
}
