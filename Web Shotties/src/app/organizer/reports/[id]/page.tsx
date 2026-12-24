"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AreaChart, BarChart, Stat, vnd } from "@/components/Charts";
import { Skeleton } from "@/components/Skeleton";
export default function EventReport() {
  const { id } = useParams<{ id: string }>(); const [d, setD] = useState<any>(null); const [err, setErr] = useState("");
  useEffect(() => { fetch(`/api/organizer/events/${id}/stats`).then(async (r) => r.ok ? setD(await r.json()) : setErr((await r.json()).error)); }, [id]);
  if (err) return <main><p role="alert" className="text-pink">{err}. <a className="underline" href="/organizer/reports">Quay lại báo cáo</a></p></main>;
  if (!d) return <main><div role="status" aria-label="Đang tải" className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-20" /><Skeleton className="h-20" /></div></main>;
  return <main><a href="/organizer/reports" className="text-sm text-azure underline">Tất cả báo cáo</a>
    <div className="mt-2 flex flex-wrap items-end justify-between gap-2"><h1 className="text-4xl md:text-5xl">{d.title}</h1><span className="flex gap-3 text-sm"><a className="text-azure underline" href={`/api/organizer/events/${id}/attendees`}>Xuất người tham dự (CSV)</a></span></div>
    <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Stat tone="violet" label="Doanh thu vé" value={vnd(d.revenueVnd)} /><Stat tone="teal" label="Vé đã bán / tổng" value={`${d.sold}/${d.total}`} /><Stat tone="coral" label="Tỷ lệ bán vé" value={d.total ? Math.round((d.sold / d.total) * 100) + "%" : "0%"} />
      <Stat tone="cyan" label="Đã check-in" value={d.tickets ? `${d.checkedIn}/${d.tickets} (${Math.round((d.checkedIn / d.tickets) * 100)}%)` : "0/0"} /></div>
    {d.refunded > 0 && <p className="mt-2 text-sm opacity-70">Có {d.refunded} vé đã hoàn tiền, không tính vào số vé đã bán.</p>}
    <div className="mt-4 grid gap-3 lg:grid-cols-2"><AreaChart title="Doanh thu 14 ngày gần nhất" data={d.days} format={vnd} color="#48D6C6" /><BarChart horizontal title="Doanh thu theo loại vé" data={d.byType.map((t: any) => ({ label: t.name, value: t.revenueVnd }))} format={vnd} /></div>
    <h2 className="mb-3 mt-10 text-3xl">Theo loại vé</h2>
    <div className="card overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-white/10"><th className="p-3">Loại vé</th><th className="p-3">Khu vực</th><th className="p-3">Giá</th><th className="p-3">Bán / tổng</th><th className="p-3">Doanh thu</th></tr></thead>
      <tbody>{d.byType.map((t: any) => <tr key={t.name} className="border-b border-white/5"><td className="p-3">{t.name}</td><td className="p-3">{t.zone ?? "—"}</td><td className="whitespace-nowrap p-3">{vnd(t.priceVnd)}</td><td className="p-3">{t.sold}/{t.total}</td><td className="whitespace-nowrap p-3">{vnd(t.revenueVnd)}</td></tr>)}</tbody></table></div></main>;
}
