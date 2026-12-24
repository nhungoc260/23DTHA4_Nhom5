"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/Skeleton";
import { AreaChart, Stat, vnd } from "@/components/Charts";
import { EmptyState, PageHeader, StatusBadge } from "@/components/ui";
const label: Record<string, string> = { APPROVED: "Đã duyệt (chưa mở bán)", COMPLETED: "Đã hoàn thành" };
export default function Organizer() {
  const [list, setList] = useState<any[] | null>(null); const [err, setErr] = useState(""); const [stats, setStats] = useState<any>(null);
  useEffect(() => { fetch("/api/organizer/events").then(async (r) => r.ok ? setList(await r.json()) : setErr((await r.json()).error));
    fetch("/api/organizer/stats").then((r) => (r.ok ? r.json() : null)).then(setStats).catch(() => setStats(null)); }, []); // số liệu chỉ để xem, lỗi thì bỏ qua
  const rows: any[] = stats?.rows ?? [], byId = new Map(rows.map((r) => [r.id, r]));
  const sum = (k: string) => rows.reduce((s, r) => s + r[k], 0), sold = sum("sold"), total = sum("total");
  return <main><PageHeader title="Sự kiện của tôi" desc="Theo dõi doanh thu, lượng vé bán ra và trạng thái duyệt của từng sự kiện." actions={<Link href="/organizer/new" className="btn btn-cta btn-sm">+ Tạo sự kiện</Link>} />
    {err && <p role="alert" className="mb-3 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm">{err}</p>}
    {stats && rows.length > 0 && <><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Stat href="/organizer/reports" tone="violet" label="Doanh thu" value={vnd(sum("revenueVnd"))} /><Stat href="/organizer/attendees" tone="teal" label="Vé đã bán" value={sold.toLocaleString("vi-VN")} hint={`Còn ${(total - sold).toLocaleString("vi-VN")} vé`} />
      <Stat href="/organizer/reports" tone="coral" label="Tỷ lệ bán vé" value={total ? Math.round((sold / total) * 100) + "%" : "0%"} /><Stat onClick={() => document.getElementById("my-events")?.scrollIntoView({ behavior: "smooth" })} tone="cyan" label="Sự kiện đang mở bán" value={rows.filter((r) => r.status === "PUBLISHED").length} /></div>
      <div className="mt-3"><AreaChart title="Doanh thu 14 ngày gần nhất" data={stats.days} format={vnd} color="#48D6C6" /></div></>}
    <h2 id="my-events" className="mb-4 mt-10 scroll-mt-28 text-4xl">Danh sách sự kiện</h2>
    {!list && !err && <div className="grid gap-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>}{list?.length === 0 && <EmptyState title="Bạn chưa có sự kiện nào" text="Tạo sự kiện đầu tiên, sau khi admin duyệt bạn có thể mở bán vé." action={<Link href="/organizer/new" className="btn btn-cta">Tạo sự kiện</Link>} />}
    <div className="grid gap-3">{list?.map((e) => { const r = byId.get(e.id), pct = r && r.total ? Math.round((r.sold / r.total) * 100) : null;
      return <div key={e.id} className="card p-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className="min-w-0"><Link href={["PENDING_APPROVAL", "CANCELLED", "COMPLETED"].includes(e.status) ? `/organizer/reports/${e.id}` : `/organizer/events/${e.id}/edit`} title={["PENDING_APPROVAL", "CANCELLED", "COMPLETED"].includes(e.status) ? "Bấm để xem báo cáo" : "Bấm để sửa"} className="display block text-2xl font-bold leading-tight hover:text-azure hover:underline">{e.title}</Link><span className="text-sm text-muted">{e.city}</span></span><span className="flex flex-wrap items-center gap-3"><StatusBadge status={e.status} labels={label} />
        {!["PENDING_APPROVAL", "CANCELLED", "COMPLETED"].includes(e.status) && <Link href={`/organizer/events/${e.id}/map`} className="btn btn-ghost btn-sm">Sơ đồ khu vực</Link>}
        {!["PENDING_APPROVAL", "CANCELLED", "COMPLETED"].includes(e.status) && <Link href={`/organizer/events/${e.id}/edit`} className="btn btn-ghost btn-sm">Sửa</Link>}</span></div>
        {r && pct !== null && <div className="mt-3"><div className="mb-1 flex justify-between text-xs text-muted"><span>Đã bán {r.sold}/{r.total} vé</span><span>{vnd(r.revenueVnd)}</span></div><div role="progressbar" aria-label="Tỷ lệ bán vé" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-teal to-cyan" style={{ width: pct + "%" }} /></div></div>}
        {e.rejectReason && e.status === "REJECTED" && <p className="mt-2 text-sm text-pink">Lý do từ chối: {e.rejectReason}</p>}{e.cancelReason && e.status === "CANCELLED" && <p className="mt-2 text-sm text-pink">Lý do hủy: {e.cancelReason}</p>}</div>; })}</div></main>;
}
