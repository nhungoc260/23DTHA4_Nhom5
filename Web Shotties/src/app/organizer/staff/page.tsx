"use client";
import { useCallback, useEffect, useState } from "react";
export default function P() {
  const [d, setD] = useState<any>(null); const [evs, setEvs] = useState<any[]>([]); const [f, setF] = useState({ eventId: "", email: "" }); const [err, setErr] = useState("");
  const load = useCallback(async () => { const [a, b] = await Promise.all([fetch("/api/organizer/staff"), fetch("/api/organizer/events")]); if (a.ok) setD(await a.json()); else setErr((await a.json()).error); if (b.ok) setEvs(await b.json()); }, []);
  useEffect(() => { load(); }, [load]);
  async function call(method: string, body: object) { setErr(""); const r = await fetch("/api/organizer/staff", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); if (r.ok) load(); else setErr((await r.json()).error); }
  return <main><h1 className="mb-4 text-4xl">Nhân viên check-in</h1>{err && <p role="alert" className="text-pink">{err}</p>}
    {d && !d.allowed && <p className="card mt-3 p-4 text-sm">Admin chưa bật quyền phân công Staff cho nhà tổ chức. Liên hệ Admin để được phân công Staff cho sự kiện của bạn.</p>}
    {d?.allowed && <div className="card mt-3 flex flex-wrap gap-2 p-4"><select aria-label="Sự kiện" className="min-w-0 max-w-full flex-1 truncate" value={f.eventId} onChange={(e) => setF({ ...f, eventId: e.target.value })}><option value="">Chọn sự kiện</option>{evs.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select>
      <input aria-label="Email Staff" placeholder="Gmail của Staff (đã được Admin cấp vai trò)" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className="min-w-0 flex-1" /><button disabled={!f.eventId || !f.email} onClick={() => call("POST", f)}>Phân công</button></div>}
    {d?.items.map((x: any) => <div key={x.eventId + x.userId} className="card mt-2 flex flex-wrap items-center justify-between gap-2 p-3"><span><b>{x.email}</b> · {x.event}</span><button onClick={() => call("DELETE", { eventId: x.eventId, userId: x.userId })}>Thu hồi</button></div>)}</main>;
}
