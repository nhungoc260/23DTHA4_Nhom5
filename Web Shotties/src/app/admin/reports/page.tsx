"use client";
import { useEffect, useState } from "react";
import { AreaChart, BarChart, Donut, Stat, vnd } from "@/components/Charts";
import { Skeleton } from "@/components/Skeleton";
import { PageHeader } from "@/components/ui";
export default function Reports() {
  const [d, setD] = useState<any>(null); const [err, setErr] = useState("");
  useEffect(() => { fetch("/api/admin/stats").then(async (r) => r.ok ? setD(await r.json()) : setErr((await r.json()).error)); }, []);
  if (err) return <p role="alert" className="text-pink">{err}</p>;
  if (!d) return <div role="status" aria-label="Đang tải" className="grid gap-3 sm:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-20" />)}</div>;
  return <main><PageHeader title="Báo cáo tổng quan" desc="Số liệu toàn hệ thống, lấy trực tiếp từ dữ liệu đặt vé và thanh toán." actions={<a href="/api/admin/reports/export" className="btn btn-ghost btn-sm">Xuất CSV</a>} />
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <Stat href="/admin/payments" tone="violet" label="Tổng doanh thu" value={vnd(d.revenueVnd)} /><Stat href="/admin/tickets" tone="cyan" label="Vé đã bán" value={d.ticketsSold} /><Stat href="/admin/bookings" tone="coral" label="Đơn hàng (thành công / tổng)" value={`${d.confirmed}/${d.orders}`} />
      <Stat href="/admin/users" tone="pink" label="Người dùng" value={d.users} /><Stat href="/admin/organizers" tone="pink" label="Organizer" value={d.organizers} /><Stat href="/admin/staff" tone="pink" label="Staff" value={d.staff} />
      <Stat href="/admin#events" tone="gold" label="Sự kiện chờ duyệt" value={d.pending} /><Stat href="/admin#events" tone="violet" label="Sự kiện đang mở bán" value={d.published} /><Stat href="/admin#events" tone="violet" label="Tổng sự kiện" value={d.eventsTotal} />
      <Stat href="/admin/payments?status=SUCCESS" tone="teal" label="Giao dịch thành công" value={d.paySuccess} /><Stat href="/admin/payments?status=FAILED" tone="red" label="Giao dịch thất bại" value={d.payFailed} /><Stat href="/admin/payments?status=NEEDS_REVIEW" tone="gold" label="Giao dịch cần kiểm tra" value={d.payReview} /></div>
    <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3"><div className="lg:col-span-2"><AreaChart title="Doanh thu 14 ngày gần nhất" data={d.days} format={vnd} /></div>
      <Donut title="Giao dịch" centerLabel="giao dịch" parts={[{ label: "Thành công", value: d.paySuccess, color: "#48D6C6" }, { label: "Thất bại", value: d.payFailed, color: "#FF7A90" }, { label: "Cần kiểm tra", value: d.payReview, color: "#F2E56B" }]} /></div>
    <div className="mt-3"><BarChart horizontal title="Sự kiện bán chạy (số vé)" data={d.top} /></div></main>;
}
