"use client";
import { useEffect, useState } from "react";
import { Skeleton } from "./Skeleton";
import { EmptyState } from "./ui";
import { Details, Dialog, rowProps } from "./Dialog";
export type Col = { key: string; label: string; fmt?: (v: any, row: any) => React.ReactNode };
/** Bảng dữ liệu có tìm kiếm và phân trang, lấy từ API trả về { items, pages }. */
export function DataTable({ url, cols, search, reload = 0, onRow }: { url: string; cols: Col[]; search?: string; reload?: number; onRow?: (row: any) => void }) {
  const [row, setRow] = useState<any>(null);
  const show = (c: Col, r: any) => c.fmt ? c.fmt(r[c.key], r) : String(r[c.key] ?? "—");
  const [page, setPage] = useState(1); const [q, setQ] = useState(""); const [d, setD] = useState<any>(null); const [err, setErr] = useState("");
  useEffect(() => { setPage(1); }, [url, q]);
  useEffect(() => { setD(null); setErr(""); fetch(`${url}${url.includes("?") ? "&" : "?"}page=${page}&q=${encodeURIComponent(q)}`).then(async (r) => r.ok ? setD(await r.json()) : setErr((await r.json()).error)); }, [url, page, q, reload]);
  return <div>{search && <div className="relative mb-4 max-w-md"><svg aria-hidden="true" viewBox="0 0 24 24" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input aria-label={search} placeholder={search} value={q} onChange={(e) => setQ(e.target.value)} className="w-full !pl-10" /></div>}
    {err && <p role="alert" className="text-pink">{err}</p>}{!d && !err && <div role="status" aria-label="Đang tải" className="grid gap-2"><Skeleton className="h-10" /><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-12" /></div>}
    {d && (d.items.length === 0 ? <EmptyState title="Không có dữ liệu" text={q ? "Không có kết quả khớp từ khóa. Hãy thử từ khóa khác." : "Dữ liệu sẽ hiện ở đây khi có."} /> : <div className="card overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-white/10">{cols.map((c) => <th key={c.key} className="whitespace-nowrap p-3">{c.label}</th>)}</tr></thead>
      <tbody>{d.items.map((r: any, i: number) => <tr key={i} {...rowProps(() => onRow ? onRow(r) : setRow(r))} className="cursor-pointer border-b border-white/5 transition-colors last:border-0 hover:bg-white/5">{cols.map((c) => <td key={c.key} className="p-3">{show(c, r)}</td>)}</tr>)}</tbody></table></div>)}
    {d && d.pages > 0 && <div className="mt-4 flex items-center justify-between gap-3 text-sm"><button disabled={page <= 1} onClick={() => setPage(page - 1)} className="btn-ghost btn-sm">Trước</button><span className="text-muted">Trang <b className="text-white">{page}</b>/{d.pages}</span><button disabled={page >= d.pages} onClick={() => setPage(page + 1)} className="btn-ghost btn-sm">Sau</button></div>}
    {row && <Dialog title="Chi tiết" onClose={() => setRow(null)}><Details rows={cols.filter((c) => c.label).map((c) => [c.label, show(c, row)])} /></Dialog>}</div>;
}
export const dt = (v: any) => v ? new Date(v).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "—";
export const money = (v: number) => v.toLocaleString("vi-VN") + "đ";
