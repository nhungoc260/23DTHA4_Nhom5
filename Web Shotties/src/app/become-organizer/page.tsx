"use client";
import { useEffect, useState } from "react";
const label: Record<string, string> = { PENDING: "Đang chờ duyệt", APPROVED: "Đã được duyệt", REJECTED: "Bị từ chối", NEEDS_INFO: "Cần bổ sung thông tin" };
const fields: [string, string][] = [["orgName", "Tên tổ chức"], ["representative", "Người đại diện"], ["phone", "Số điện thoại"], ["address", "Địa chỉ"], ["taxCode", "Mã số doanh nghiệp (nếu có)"]];
export default function BecomeOrganizer() {
  const [app, setApp] = useState<any>(null); const [loaded, setLoaded] = useState(false); const [err, setErr] = useState("");
  const [doc, setDoc] = useState("");
  async function upload(file: File) { setErr(""); const fd = new FormData(); fd.append("file", file); const r = await fetch("/api/upload/document", { method: "POST", body: fd }); const j = await r.json(); if (r.ok) setDoc(j.url); else setErr(j.error); }
  const [f, setF] = useState<Record<string, string>>({ orgName: "", representative: "", phone: "", address: "", taxCode: "", description: "" });
  const load = () => fetch("/api/organizer-application").then(async (r) => { if (r.ok) { const j = await r.json(); setApp(j); if (j) setF({ ...f, ...Object.fromEntries(Object.entries(j).filter(([k]) => k in f).map(([k, v]) => [k, String(v ?? "")])) }); } else setErr((await r.json()).error); setLoaded(true); });
  useEffect(() => { load(); }, []);
  async function submit() { setErr(""); const r = await fetch("/api/organizer-application", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, documentUrl: doc || undefined }) }); if (r.ok) load(); else setErr((await r.json()).error); }
  const locked = app && (app.status === "PENDING" || app.status === "APPROVED");
  return <main className="mx-auto max-w-xl py-8"><h1 className="mb-4 text-4xl"><span className="text-grad">Trở thành nhà tổ chức</span></h1>
    {!loaded && !err && <p>Đang tải...</p>}
    {app && <p className="card mb-4 p-4">Trạng thái hồ sơ: <b>{label[app.status]}</b>{app.note && <span className="block text-sm text-pink">Ghi chú từ Admin: {app.note}</span>}{app.status === "APPROVED" && <span className="block text-sm">Hãy đăng xuất rồi đăng nhập lại để thấy mục Organizer.</span>}</p>}
    {loaded && !locked && <div className="card grid gap-3 p-4">
      {fields.map(([k, t]) => <label key={k}>{t}<input className="mt-1 w-full" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>)}
      <label>Giới thiệu tổ chức<textarea rows={4} className="mt-1 w-full" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
      <label>Giấy tờ xác minh (giấy phép kinh doanh hoặc giấy tờ đại diện; JPG, PNG, WebP hoặc PDF, tối đa 5MB)<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="mt-1 w-full" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label>
      {doc && <p className="text-sm text-azure">Đã tải giấy tờ lên.</p>}
      {err && <p role="alert" className="text-pink">{err}</p>}<button onClick={submit}>Gửi hồ sơ</button></div>}
    {err && locked && <p role="alert" className="text-pink">{err}</p>}</main>;
}
