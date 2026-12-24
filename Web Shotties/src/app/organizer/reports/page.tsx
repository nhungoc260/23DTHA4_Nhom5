"use client";
import { useEffect, useState } from "react";
import { AreaChart, Stat, vnd } from "@/components/Charts";
import { Skeleton } from "@/components/Skeleton";
import { EmptyState, PageHeader } from "@/components/ui";
export default function OrgReports() {
  const [d, setD] = useState<any>(null); const [err, setErr] = useState("");
  useEffect(() => { fetch("/api/organizer/stats").then(async (r) => r.ok ? setD(await r.json()) : setErr((await r.json()).error)); }, []);
  if (err) return <p role="alert" className="text-pink">{err}</p>;
  if (!d) return <div role="status" aria-label="Đang tải" className="grid gap-3 sm:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div>;
  const sum = (k: string) => d.rows.reduce((s: number, r: any) => s + r[k], 0), sold = sum("sold"), total = sum("total");
  return <main><PageHeader title="Báo cáo của tôi" desc="Doanh thu và lượng vé bán ra theo từng sự kiện." />
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Stat href="/organizer/orders" tone="violet" label="Doanh thu" value={vnd(sum("revenueVnd"))} /><Stat href="/organizer/attendees" tone="teal" label="Vé đã bán" value={sold} /><Stat tone="cyan" label="Vé còn lại" value={total - sold} />
      <Stat tone="coral" label="Tỷ lệ bán vé" value={total ? Math.round((sold / total) * 100) + "%" : "0%"} /></div>
    <div className="mt-4"><AreaChart title="Doanh thu 14 ngày gần nhất" data={d.days} format={vnd} color="#48D6C6" /></div>
    <h2 className="mb-3 mt-10 text-3xl">Theo sự kiện</h2>
    {d.rows.length === 0 ? <EmptyState title="Bạn chưa có sự kiện nào" /> :
      <div className="card overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-white/10"><th className="p-3">Sự kiện</th><th className="p-3">Bán / tổng</th><th className="p-3">Doanh thu</th><th className="p-3">Check-in</th><th className="p-3"></th></tr></thead>
        <tbody>{d.rows.map((r: any) => <tr key={r.id} className="border-b border-white/5"><td className="p-3"><a className="text-azure underline" href={`/organizer/reports/${r.id}`}>{r.title}</a></td><td className="p-3 whitespace-nowrap">{r.sold}/{r.total}</td><td className="p-3 whitespace-nowrap">{vnd(r.revenueVnd)}</td>
          <td className="p-3">{r.sold ? Math.round((r.checkedIn / r.sold) * 100) + "%" : "—"}</td><td className="p-3"><a className="text-azure underline" href={`/api/organizer/events/${r.id}/attendees`}>Xuất người tham dự</a></td></tr>)}</tbody></table></div>}</main>;
}
