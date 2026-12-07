"use client";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/Skeleton";
import { Details, Dialog, rowProps } from "@/components/Dialog";
const when = (v: string) => new Date(v).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
export default function Audit() {
  const [page, setPage] = useState(1); const [d, setD] = useState<any>(null); const [err, setErr] = useState(""); const [row, setRow] = useState<any>(null);
  useEffect(() => { setD(null); fetch("/api/admin/audit-logs?page=" + page).then(async (r) => r.ok ? setD(await r.json()) : setErr((await r.json()).error)); }, [page]);
  return <main><h1 className="mb-4 text-4xl">Nhật ký hoạt động</h1>
    {err && <p role="alert" className="mt-3 text-pink">{err}</p>}
    {!d && !err && <Skeleton className="mt-4 h-40" />}
    {d && (d.items.length === 0 ? <p className="card mt-4 p-6 text-center">Chưa có hoạt động nào.</p> :
      <div className="card mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-white/10"><th className="p-3">Thời gian</th><th className="p-3">Hành động</th><th className="p-3">Đối tượng</th><th className="p-3">Chi tiết</th></tr></thead>
        <tbody>{d.items.map((x: any) => <tr key={x.id} {...rowProps(() => setRow(x))} className="cursor-pointer border-b border-white/5 hover:bg-white/5"><td className="p-3 whitespace-nowrap">{new Date(x.at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</td><td className="p-3">{x.action}</td><td className="p-3">{x.entity}</td><td className="p-3">{x.detail ?? "—"}</td></tr>)}</tbody></table></div>)}
    {d && <div className="mt-4 flex items-center justify-between"><button disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</button><span>Trang {page}/{d.pages}</span><button disabled={page >= d.pages} onClick={() => setPage(page + 1)}>Sau</button></div>}
    {row && <Dialog title="Chi tiết hoạt động" onClose={() => setRow(null)}><Details rows={[["Thời gian", when(row.at)], ["Hành động", row.action], ["Đối tượng", row.entity], ["Chi tiết", row.detail ?? "—"]]} /></Dialog>}</main>;
}
