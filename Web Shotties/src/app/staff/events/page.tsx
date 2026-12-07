"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/Skeleton";
import { EmptyState, Notice, PageHeader } from "@/components/ui";
const TZ = "Asia/Ho_Chi_Minh";
export default function P() {
  const [d, setD] = useState<any[] | null>(null); const [err, setErr] = useState("");
  useEffect(() => { fetch("/api/staff/events").then(async (r) => r.ok ? setD(await r.json()) : setErr((await r.json()).error)); }, []);
  return <main><PageHeader title="Sự kiện được phân công" desc="Theo dõi số khán giả đã vào cổng ở từng sự kiện bạn phụ trách." />
    {err && <Notice tone="error">{err}</Notice>}
    {!d && !err && <div role="status" aria-label="Đang tải" className="grid gap-4 md:grid-cols-2"><Skeleton className="h-36" /><Skeleton className="h-36" /></div>}
    {d?.length === 0 && <EmptyState title="Chưa có sự kiện nào" text="Bạn chưa được phân công sự kiện nào. Khi nhà tổ chức phân công, sự kiện sẽ hiện ở đây." />}
    <div className="grid gap-4 md:grid-cols-2">{d?.map((e) => { const pct = e.total ? Math.round((e.checkedIn / e.total) * 100) : 0, s = new Date(e.startsAt);
      return <article key={e.id} className="card card-cool card-hover relative p-5">
        <div className="flex items-start gap-4"><div aria-hidden="true" className="flex w-14 shrink-0 flex-col items-center rounded-2xl border border-white/10 bg-white/5 py-2 leading-none"><span className="display text-3xl text-tint-teal">{s.toLocaleString("vi-VN", { timeZone: TZ, day: "2-digit" })}</span><span className="mt-1 text-[10px] font-semibold text-muted">Th{s.toLocaleString("vi-VN", { timeZone: TZ, month: "numeric" })}</span></div>
          <div className="min-w-0"><h2 className="display text-2xl leading-tight"><Link href={"/staff/reports?event=" + e.id} className="after:absolute after:inset-0 after:content-['']">{e.title}</Link></h2><p className="mt-1 text-sm text-muted">{e.venue ?? e.city} · {s.toLocaleString("vi-VN", { timeZone: TZ, hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" })}</p></div></div>
        <div className="mt-5 flex items-end justify-between gap-3"><p className="text-sm">Đã check-in <b className="display text-3xl text-grad">{e.checkedIn}</b> <span className="text-muted">/ {e.total} vé</span></p><b className="text-sm text-tint-teal">{pct}%</b></div>
        <div role="progressbar" aria-label="Tỷ lệ đã check-in" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-teal to-cyan" style={{ width: pct + "%" }} /></div>
        <p className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted"><span>Chưa vào: {e.total - e.checkedIn} vé</span><span className="font-semibold text-azure">Bấm để xem thống kê</span></p></article>; })}</div></main>;
}
