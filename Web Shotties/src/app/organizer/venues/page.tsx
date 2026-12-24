"use client";
import { useCallback, useEffect, useState } from "react";
import { Dialog, Details } from "@/components/Dialog";
import { VenueEditor } from "@/components/VenueEditor";
const label: Record<string, string> = { PENDING: "Chờ duyệt", APPROVED: "Đã duyệt", REJECTED: "Bị từ chối" };
export default function Venues() {
  const [list, setList] = useState<any[]>([]); const [err, setErr] = useState(""); const [f, setF] = useState({ name: "", address: "", city: "", capacity: "" }); const [pick, setPick] = useState<any>(null);
  const load = useCallback(async () => { const r = await fetch("/api/venues"); const j = await r.json(); if (r.ok) setList(j); else setErr(j.error); }, []);
  useEffect(() => { load(); }, [load]);
  async function submit() {
    setErr(""); const r = await fetch("/api/venues", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, capacity: /^\d+$/.test(f.capacity) ? +f.capacity : 0 }) });
    if (r.ok) { setF({ name: "", address: "", city: "", capacity: "" }); load(); } else setErr((await r.json()).error);
  }
  return <main><h1 className="mb-4 text-4xl">Địa điểm</h1>
    <div className="card my-3 grid gap-2 p-4"><p className="text-sm opacity-80">Địa điểm mới cần Admin duyệt trước khi dùng cho sự kiện.</p>
      {(["name", "address", "city", "capacity"] as const).map((k) => <input key={k} aria-label={k} placeholder={{ name: "Tên địa điểm", address: "Địa chỉ", city: "Thành phố", capacity: "Sức chứa" }[k]} inputMode={k === "capacity" ? "numeric" : undefined} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />)}
      <button onClick={submit}>Gửi duyệt địa điểm</button></div>
    {err && <p role="alert" className="text-pink">{err}</p>}
    {list.map((v) => <button key={v.id} type="button" onClick={() => setPick(v)} className="card card-hover mt-2 !block w-full !rounded-2xl p-3 !text-left !font-normal !shadow-none"><b>{v.name}</b> · {v.city} · {v.capacity.toLocaleString("vi-VN")} chỗ · <span className="badge">{label[v.status]}</span><span className="block text-sm opacity-70">{v.address}</span><span className="block text-xs font-semibold text-azure">{v.editable ? "Bấm để sửa" : "Bấm để xem"}</span></button>)}
    {pick && (pick.editable ? <VenueEditor venue={pick} url="/api/venues" note="Sau khi sửa, địa điểm quay về trạng thái chờ duyệt." onClose={() => setPick(null)} onChanged={load} />
      : <Dialog title={pick.name} onClose={() => setPick(null)}><Details rows={[["Địa chỉ", pick.address], ["Thành phố", pick.city], ["Sức chứa", pick.capacity.toLocaleString("vi-VN") + " chỗ"], ["Trạng thái", label[pick.status]]]} />
        <p className="mt-3 text-sm text-muted">Địa điểm đã duyệt do quản trị viên chỉnh sửa. Nếu thông tin sai, hãy liên hệ quản trị viên.</p></Dialog>)}</main>;
}
