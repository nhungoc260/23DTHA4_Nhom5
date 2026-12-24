"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AreaChart, BarChart, Donut, Stat, vnd } from "@/components/Charts";
import { EmptyState, EVENT_STATUS, PageHeader, StatusBadge } from "@/components/ui";
import { Skeleton } from "@/components/Skeleton";
export default function Admin() {
  const [list, setList] = useState<any[] | null>(null); const [err, setErr] = useState(""); const [ok, setOk] = useState(""); const [stats, setStats] = useState<any>(null); const [filter, setFilter] = useState("ALL");
  const [rf, setRf] = useState({ email: "", role: "ORGANIZER" }); const [af, setAf] = useState({ email: "", eventId: "" });
  const load = useCallback(async () => {
    const r = await fetch("/api/admin/events"); if (r.ok) setList(await r.json()); else { setErr((await r.json()).error); setList([]); }
    fetch("/api/admin/stats").then((s) => (s.ok ? s.json() : null)).then(setStats).catch(() => setStats(null)); // số liệu tổng quan chỉ để xem, lỗi thì bỏ qua
  }, []);
  useEffect(() => { load(); }, [load]);
  async function post(url: string, data: object) { setErr(""); setOk(""); const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }); const j = await r.json(); if (r.ok) { setOk("Đã thực hiện"); load(); } else setErr(j.error); }
  function act(id: string, action: string, title: string) {
    let reason: string | undefined;
    if (action === "reject" || action === "cancel") { reason = prompt(action === "reject" ? "Lý do từ chối?" : `Lý do hủy "${title}"? Khách đã mua sẽ được thông báo.`) ?? ""; if (!reason) return; }
    else if (!confirm(`Thực hiện "${action}" với sự kiện "${title}"?`)) return;
    post(`/api/admin/events/${id}`, { action, reason });
  }
  const btn = (e: any, a: string, t: string, cls = "") => <button key={a} onClick={() => act(e.id, a, e.title)} className={"btn-sm " + cls}>{t}</button>;
  const all = list ?? [], shown = filter === "ALL" ? all : all.filter((e) => e.status === filter);
  const statuses = Object.keys(EVENT_STATUS).filter((s) => all.some((e) => e.status === s));
  const d = stats;
  const showEvents = (s: string) => { setFilter(s); document.getElementById("events")?.scrollIntoView({ behavior: "smooth" }); };
  return <main>
    <PageHeader title="Tổng quan quản trị" desc="Theo dõi doanh thu, duyệt sự kiện và xử lý các việc cần chú ý." actions={<><Link href="/admin/reports" className="btn btn-ghost btn-sm">Báo cáo chi tiết</Link><Link href="/admin/events/new" className="btn btn-cta btn-sm">+ Tạo sự kiện</Link></>} />
    {err && <p role="alert" className="mb-3 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm">{err}</p>}{ok && <p role="status" className="mb-3 rounded-lg border border-ok/40 bg-ok/10 px-3 py-2 text-sm text-tint-green">{ok}</p>}
    {d && (d.pending > 0 || d.payReview > 0) && <div className="mb-4 grid gap-3 md:grid-cols-2">
      {d.pending > 0 && <div className="card flex flex-wrap items-center justify-between gap-3 border-gold/40 p-4" style={{ backgroundImage: "linear-gradient(90deg,rgba(242,229,107,.14),transparent)" }}><p><b className="text-gold">{d.pending} sự kiện</b> đang chờ duyệt.</p><button type="button" onClick={() => { setFilter("PENDING_APPROVAL"); document.getElementById("events")?.scrollIntoView({ behavior: "smooth" }); }} className="btn-sm">Xem và duyệt</button></div>}
      {d.payReview > 0 && <div className="card flex flex-wrap items-center justify-between gap-3 border-coral/40 p-4" style={{ backgroundImage: "linear-gradient(90deg,rgba(124,155,255,.18),transparent)" }}><p><b className="text-coral">{d.payReview} giao dịch</b> cần kiểm tra thủ công.</p><Link href="/admin/payments" className="btn btn-sm">Mở thanh toán</Link></div>}</div>}
    {!d ? <div role="status" aria-label="Đang tải số liệu" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"><Skeleton className="h-28 lg:col-span-2" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div> : <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2"><Stat href="/admin/reports" big tone="violet" label="Tổng doanh thu" value={vnd(d.revenueVnd)} hint="Từ các giao dịch thành công" /></div>
        <Stat href="/admin/tickets" tone="cyan" label="Vé đã bán" value={d.ticketsSold.toLocaleString("vi-VN")} /><Stat href="/admin/users" tone="pink" label="Người dùng" value={d.users.toLocaleString("vi-VN")} hint={`${d.organizers} organizer, ${d.staff} staff`} />
        <Stat href="/admin/bookings" tone="coral" label="Đơn hàng thành công" value={`${d.confirmed}/${d.orders}`} /><Stat href="/admin/payments" tone="teal" label="Giao dịch thành công" value={d.paySuccess} hint={`${d.payFailed} thất bại`} />
        <Stat onClick={() => showEvents(d.published ? "PUBLISHED" : "ALL")} tone="violet" label="Sự kiện đang mở bán" value={d.published} hint={`Tổng ${d.eventsTotal} sự kiện`} /><Stat onClick={() => showEvents(d.pending ? "PENDING_APPROVAL" : "ALL")} tone="gold" label="Chờ duyệt" value={d.pending} /></div>
      <div className="mt-4 grid gap-3 lg:grid-cols-3"><div className="lg:col-span-2"><AreaChart title="Doanh thu 14 ngày gần nhất" data={d.days} format={vnd} color="#B050F0" /></div>
        <Donut title="Giao dịch" centerLabel="giao dịch" parts={[{ label: "Thành công", value: d.paySuccess, color: "#48D6C6" }, { label: "Thất bại", value: d.payFailed, color: "#FF7A90" }, { label: "Cần kiểm tra", value: d.payReview, color: "#F2E56B" }]} /></div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2"><BarChart horizontal title="Sự kiện bán chạy (số vé)" data={d.top} />
        <Donut title="Sự kiện" centerLabel="sự kiện" parts={[{ label: "Đang mở bán", value: d.published, color: "#48D6C6" }, { label: "Chờ duyệt", value: d.pending, color: "#F2E56B" }, { label: "Khác", value: Math.max(0, d.eventsTotal - d.published - d.pending), color: "#B050F0" }]} /></div></>}
    <section aria-label="Quản lý sự kiện" className="mt-10"><h2 id="events" className="scroll-mt-28 text-4xl">Quản lý sự kiện</h2>
      {statuses.length > 0 && <div role="group" aria-label="Lọc theo trạng thái" className="mt-4 flex flex-wrap gap-2">{["ALL", ...statuses].map((s) => <button key={s} type="button" aria-pressed={filter === s} onClick={() => setFilter(s)} className={"btn-sm " + (filter === s ? "" : "btn-ghost")}>{s === "ALL" ? "Tất cả" : EVENT_STATUS[s][0]} ({s === "ALL" ? all.length : all.filter((e) => e.status === s).length})</button>)}</div>}
      <div className="mt-4 grid gap-3">{list === null && <Skeleton className="h-20" />}{list !== null && shown.length === 0 && <EmptyState title="Chưa có sự kiện" text={filter === "ALL" ? "Sự kiện do admin hoặc organizer tạo sẽ hiện ở đây." : "Không có sự kiện nào ở trạng thái này."} />}
        {shown.map((e) => <div key={e.id} className="card p-4"><div className="flex flex-wrap items-center justify-between gap-2"><span className="min-w-0">{["CANCELLED", "COMPLETED"].includes(e.status) ? <b className="display block text-2xl leading-tight">{e.title}</b> : <Link href={`/admin/events/${e.id}/edit`} title="Bấm để sửa" className="display block text-2xl font-bold leading-tight hover:text-azure hover:underline">{e.title}</Link>}<span className="text-sm text-muted">{e.organizer?.email ?? "Admin"}</span></span><StatusBadge status={e.status} /></div>
          <div className="mt-3 flex flex-wrap items-center gap-2">{e.status === "PENDING_APPROVAL" && <>{btn(e, "approve", "Duyệt", "btn-ok")}{btn(e, "reject", "Từ chối", "btn-danger")}</>}{e.status === "APPROVED" && btn(e, "publish", "Publish")}
            {e.status === "PUBLISHED" && <>{btn(e, "unpublish", "Ẩn", "btn-ghost")}{btn(e, "complete", "Hoàn thành", "btn-ghost")}</>}{["PENDING_APPROVAL", "APPROVED", "PUBLISHED"].includes(e.status) && btn(e, "cancel", "Hủy sự kiện", "btn-danger")}
            {!["CANCELLED", "COMPLETED"].includes(e.status) && <span className="ml-auto flex gap-4"><Link href={`/admin/events/${e.id}/map`} className="text-sm text-azure underline">Sơ đồ khu vực</Link><Link href={`/admin/events/${e.id}/edit`} className="text-sm text-azure underline">Sửa</Link></span>}</div>
          {e.rejectReason && e.status === "REJECTED" && <p className="mt-2 text-xs text-pink">Lý do từ chối: {e.rejectReason}</p>}{e.cancelReason && e.status === "CANCELLED" && <p className="mt-2 text-xs text-pink">Lý do hủy: {e.cancelReason}. Hoàn tiền cho khách ở mục Thanh toán.</p>}</div>)}</div></section>
    <div className="mt-10 grid gap-4 lg:grid-cols-2">
      <section className="card card-warm p-5"><h2 className="text-3xl">Cấp vai trò</h2><p className="mt-1 text-sm text-muted">Gán vai trò cho tài khoản theo email.</p>
        <div className="mt-4 flex flex-wrap gap-2"><input aria-label="Email" placeholder="Gmail" value={rf.email} onChange={(e) => setRf({ ...rf, email: e.target.value })} className="min-w-0 flex-1" />
          <select aria-label="Vai trò" value={rf.role} onChange={(e) => setRf({ ...rf, role: e.target.value })}><option>ORGANIZER</option><option>STAFF</option><option>CUSTOMER</option></select><button onClick={() => post("/api/admin/role", rf)}>Cấp</button></div></section>
      <section className="card card-cool p-5"><h2 className="text-3xl">Phân công Staff</h2><p className="mt-1 text-sm text-muted">Chọn sự kiện mà nhân viên được phép check-in.</p>
        <div className="mt-4 flex flex-wrap gap-2"><input aria-label="Email Staff" placeholder="Gmail Staff" value={af.email} onChange={(e) => setAf({ ...af, email: e.target.value })} className="min-w-0 flex-1" />
          <select aria-label="Sự kiện" className="w-full min-w-0 max-w-full truncate" value={af.eventId} onChange={(e) => setAf({ ...af, eventId: e.target.value })}><option value="">Chọn sự kiện</option>{all.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select><button onClick={() => post("/api/admin/assign", af)}>Gán</button></div></section></div>
  </main>;
}
