"use client";
import { useCallback, useEffect, useState } from "react";
export default function P() {
  const [list, setList] = useState<any[] | null>(null); const [err, setErr] = useState("");
  const load = useCallback(async () => { const r = await fetch("/api/admin/staff"); if (r.ok) setList(await r.json()); else setErr((await r.json()).error); }, []);
  useEffect(() => { load(); }, [load]);
  async function revoke(userId: string, eventId: string) { if (!confirm("Thu hồi phân công này?")) return; await fetch("/api/admin/staff", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId, eventId }) }); load(); }
  return <main><h1 className="mb-4 text-4xl">Nhân viên check-in</h1><p className="text-sm opacity-70">Cấp vai trò STAFF và phân công ở trang Duyệt và quản lý.</p>{err && <p role="alert" className="text-pink">{err}</p>}
    {list?.length === 0 && <p className="card mt-4 p-6 text-center">Chưa có Staff nào.</p>}
    {list?.map((u) => <div key={u.id} className="card mt-3 p-4"><b>{u.email}</b> {u.locked && <span className="badge border-pink text-pink">Đã khóa</span>}
      {u.events.length === 0 ? <p className="text-sm opacity-70">Chưa được phân công.</p> : u.events.map((e: any) => <div key={e.id} className="mt-2 flex items-center justify-between gap-2 text-sm"><span>{e.title}</span><button onClick={() => revoke(u.id, e.id)}>Thu hồi</button></div>)}</div>)}</main>;
}
