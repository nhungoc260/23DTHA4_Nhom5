"use client";
import { useCallback, useEffect, useState } from "react";
import { UserDetail } from "@/components/UserDetail";
const label: Record<string, string> = { PENDING: "Chờ duyệt", APPROVED: "Đã duyệt", REJECTED: "Từ chối", NEEDS_INFO: "Cần bổ sung" };
export default function Orgs() {
  const [list, setList] = useState<any[]>([]); const [err, setErr] = useState(""); const [view, setView] = useState<string | null>(null);
  const load = useCallback(async () => { const r = await fetch("/api/admin/organizer-applications"); if (r.ok) setList(await r.json()); else setErr((await r.json()).error); }, []);
  useEffect(() => { load(); }, [load]);
  async function act(id: string, action: string) {
    let note: string | undefined; if (action !== "approve") { note = prompt(action === "reject" ? "Lý do từ chối?" : "Cần bổ sung gì?") ?? ""; if (!note) return; }
    const r = await fetch("/api/admin/organizer-applications/" + id, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, note }) });
    if (r.ok) load(); else setErr((await r.json()).error);
  }
  return <main><h1 className="mb-4 text-4xl">Hồ sơ nhà tổ chức</h1>{err && <p role="alert" className="text-pink">{err}</p>}
    {list.length === 0 && <p className="card mt-4 p-6 text-center">Chưa có hồ sơ nào.</p>}
    {list.map((a) => <div key={a.id} className="card mt-3 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><button type="button" onClick={() => setView(a.userId)} title="Xem tài khoản gửi hồ sơ" className="!bg-none !bg-transparent !p-0 !shadow-none !min-h-0 text-left font-bold text-white hover:text-azure hover:underline">{a.orgName}</button><span className="badge">{label[a.status]}</span></div>
      <p className="text-sm opacity-80">{a.representative} · <a className="text-azure underline" href={"mailto:" + a.user.email}>{a.user.email}</a> · <a className="text-azure underline" href={"tel:" + a.phone}>{a.phone}</a>{a.taxCode ? " · MST " + a.taxCode : ""}</p><p className="text-sm opacity-80">{a.address}</p><p className="mt-1 text-sm">{a.description}</p>{a.documentUrl ? <a href={a.documentUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm text-azure underline">Xem giấy tờ xác minh</a> : <p className="mt-1 text-sm opacity-60">Chưa đính kèm giấy tờ</p>}
      {a.status === "PENDING" && <div className="mt-3 flex flex-wrap gap-2"><button onClick={() => act(a.id, "approve")}>Duyệt</button><button onClick={() => act(a.id, "needs_info")}>Yêu cầu bổ sung</button><button onClick={() => act(a.id, "reject")} className="bg-pink">Từ chối</button></div>}</div>)}
    {view && <UserDetail id={view} onClose={() => setView(null)} />}</main>;
}
