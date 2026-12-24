"use client";
import { useState } from "react";
import { Dialog } from "./Dialog";
import { Field, Notice } from "./ui";
type V = { id: string; name: string; address: string; city: string; capacity: number };
const FIELDS: [keyof Omit<V, "id">, string][] = [["name", "Tên địa điểm"], ["address", "Địa chỉ"], ["city", "Thành phố"], ["capacity", "Sức chứa"]];
/** Cửa sổ sửa địa điểm, dùng cho admin (url /api/admin/venues, có nút xóa) và nhà tổ chức (url /api/venues). */
export function VenueEditor({ venue, url, note, canDelete, onClose, onChanged }: { venue: V; url: string; note?: string; canDelete?: boolean; onClose: () => void; onChanged: () => void }) {
  const [f, setF] = useState({ name: venue.name, address: venue.address, city: venue.city, capacity: String(venue.capacity) }); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function send(method: "PUT" | "DELETE") {
    setErr(""); setBusy(true);
    const r = await fetch(`${url}/${venue.id}`, { method, headers: { "Content-Type": "application/json" }, body: method === "PUT" ? JSON.stringify({ ...f, capacity: /^\d+$/.test(f.capacity) ? +f.capacity : 0 }) : undefined });
    setBusy(false); if (!r.ok) return setErr((await r.json()).error); onChanged(); onClose();
  }
  return <Dialog title="Sửa địa điểm" onClose={onClose}>
    <form className="grid gap-3.5" onSubmit={(e) => { e.preventDefault(); send("PUT"); }}>{note && <p className="text-sm text-muted">{note}</p>}
      {FIELDS.map(([k, t]) => <Field key={k} label={t}><input aria-label={"Sửa " + t.toLowerCase()} inputMode={k === "capacity" ? "numeric" : undefined} className="w-full" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}
      <a className="text-sm text-azure underline" target="_blank" rel="noopener noreferrer" href={"https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(`${f.name}, ${f.address}, ${f.city}`)}>Xem trên Google Maps</a>
      {err && <Notice tone="error">{err}</Notice>}
      <div className="flex flex-wrap items-center justify-between gap-3"><button type="submit" disabled={busy} className="btn-cta">Lưu thay đổi</button>
        {canDelete && <button type="button" disabled={busy} className="btn-danger btn-sm" onClick={() => { if (confirm(`Xóa địa điểm "${venue.name}"? Không khôi phục được.`)) send("DELETE"); }}>Xóa địa điểm</button>}</div></form></Dialog>;
}
