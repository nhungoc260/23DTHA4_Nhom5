"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { useTerms } from "./Terms";
import { rowName, seatLabel } from "@/lib/seats";
type Map = { rows: number; perRow: number; maxPerUser: number; taken: string[] };
/** Chọn ghế cho loại vé có sơ đồ. Giữ vé đi qua POST /api/bookings; máy chủ quyết định ghế còn hay không. */
export function SeatPicker({ ticketTypeId, name, disabled }: { ticketTypeId: string; name: string; disabled: boolean }) {
  const router = useRouter(); const { accepted } = useTerms();
  const [open, setOpen] = useState(false); const [map, setMap] = useState<Map | null>(null); const [picked, setPicked] = useState<string[]>([]); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { const r = await fetch(`/api/ticket-types/${ticketTypeId}/seats`, { cache: "no-store" }); const j = await r.json(); if (!r.ok) return setErr(j.error); setMap(j); setPicked((p) => p.filter((s) => !j.taken.includes(s))); }
    catch { setErr("Không tải được sơ đồ ghế, hãy kiểm tra kết nối"); }
  }, [ticketTypeId]);
  useEffect(() => { if (!open) return; load(); const t = setInterval(() => document.visibilityState === "visible" && load(), 10000); return () => clearInterval(t); }, [open, load]);
  function toggle(s: string) {
    setErr("");
    if (picked.includes(s)) return setPicked(picked.filter((x) => x !== s));
    if (map && picked.length >= map.maxPerUser) return setErr(`Mỗi tài khoản mua tối đa ${map.maxPerUser} vé loại này`);
    setPicked([...picked, s]);
  }
  async function buy() {
    setBusy(true); setErr("");
    const r = await fetch("/api/bookings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ticketTypeId, quantity: picked.length, seats: picked, acceptTerms: true }) });
    if (r.status === 401) return router.push("/login");
    const d = await r.json();
    if (r.ok) return router.push("/pay/" + d.code);
    setBusy(false); setErr(d.error); load();
  }
  if (!open) return <button className="btn-cta" disabled={disabled} onClick={() => setOpen(true)}>{disabled ? "Không thể mua" : "Chọn ghế"}</button>;
  return <section aria-label={"Sơ đồ ghế " + name} className="w-full min-w-0 basis-full">
    {!map ? <p className="text-sm">{err || "Đang tải sơ đồ ghế..."}</p> : <>
      <div className="overflow-x-auto pb-2"><div className="mx-auto w-max">
        <div className="display mb-3 rounded-b-3xl bg-[#CFC7EF] px-8 py-1 text-center text-base text-[#1B1233]">SÂN KHẤU</div>
        {Array.from({ length: map.rows }, (_, row) => <div key={row} className="mb-1 flex items-center justify-center gap-1"><span aria-hidden className="w-5 text-xs opacity-60">{rowName(row)}</span>
          {Array.from({ length: map.perRow }, (_, i) => { const s = seatLabel(row, i + 1), taken = map.taken.includes(s), on = picked.includes(s);
            return <button key={s} type="button" disabled={taken || busy} aria-pressed={on} aria-label={`Ghế ${s}${taken ? " đã có người" : ""}`} title={s} onClick={() => toggle(s)}
              className={"h-9 !min-h-0 w-9 shrink-0 !rounded-md !bg-none !p-0 text-xs !shadow-none " + (taken ? "!bg-white/10 line-through" : on ? "!bg-pink !text-on-accent ring-2 ring-white" : "border border-azure/70 !bg-navy")}>{i + 1}</button>; })}</div>)}
      </div></div>
      <p className="text-xs opacity-70 sm:hidden">Vuốt ngang trên sơ đồ để xem thêm ghế.</p>
      <p className="text-xs opacity-70">Viền xanh: còn trống · Hồng: bạn đang chọn · Gạch ngang: đã có người</p>
      <p className="mt-2 text-sm" role="status">{picked.length ? `Đã chọn: ${picked.join(", ")}` : "Chưa chọn ghế nào"}</p>
      <div className="mt-2 flex flex-wrap items-center gap-3"><button className="btn-cta" disabled={!picked.length || busy || !accepted} title={accepted ? undefined : "Hãy đồng ý điều khoản trước khi mua"} onClick={buy}>{busy ? "Đang giữ vé..." : `Mua ${picked.length || ""} vé đã chọn`}</button>
        <button type="button" className="border border-white/20 !bg-none" onClick={() => { setOpen(false); setPicked([]); setErr(""); }}>Đóng sơ đồ</button></div>
      {!accepted && picked.length > 0 && <p className="mt-1 text-xs text-pink">Hãy tích đồng ý điều khoản ở phía trên để mua.</p>}
      {err && <p role="alert" className="mt-2 text-sm text-pink">{err}</p>}</>}
  </section>;
}
