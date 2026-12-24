"use client";
import { useEffect, useRef, useState } from "react";
import { dt, money } from "./DataTable";
import { Avatar, Badge, RoleBadge, StatusBadge } from "./ui";
import { Skeleton } from "./Skeleton";

const BOOKING: Record<string, string> = { PENDING: "Chờ thanh toán", CONFIRMED: "Đã xác nhận", EXPIRED: "Hết hạn", CANCELLED: "Đã hủy", REFUNDED: "Đã hoàn tiền" };
const APPLICATION: Record<string, string> = { PENDING: "Chờ duyệt", APPROVED: "Đã duyệt", REJECTED: "Từ chối", NEEDS_INFO: "Cần bổ sung" };
const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="grid grid-cols-[8.5rem_1fr] gap-2 py-1.5 text-sm"><dt className="text-muted">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>;
const Section = ({ title, children }: { title: string; children: React.ReactNode }) => <section className="mt-5 border-t border-white/10 pt-4"><h3 className="mb-2 text-base font-bold">{title}</h3>{children}</section>;

/** Cửa sổ xem thông tin một tài khoản (chỉ đọc). Dùng thẻ dialog nên phím Esc đóng được và con trỏ bàn phím ở lại trong cửa sổ. */
export function UserDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [u, setU] = useState<any>(null); const [err, setErr] = useState("");
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  useEffect(() => { let live = true; fetch("/api/admin/users/" + id).then(async (r) => { const j = await r.json(); if (live) { if (r.ok) setU(j); else setErr(j.error); } }).catch(() => live && setErr("Không tải được thông tin, vui lòng thử lại")); return () => { live = false; }; }, [id]);
  const logins = u ? [u.hasPassword && "Email và mật khẩu", u.facebookLinked && "Facebook"].filter(Boolean).join(", ") || "Google (chưa đặt mật khẩu)" : "";
  return <dialog ref={ref} aria-label="Thông tin người dùng" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}
    className="m-auto max-h-[90vh] w-[min(40rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-white/15 bg-navy p-0 text-white backdrop:bg-black/70">
    <div className="p-5">
      <div className="flex items-start justify-between gap-3"><h2 className="text-3xl">Thông tin người dùng</h2><button type="button" onClick={() => ref.current?.close()} className="btn-ghost btn-sm">Đóng</button></div>
      {err && <p role="alert" className="mt-4 text-pink">{err}</p>}
      {!u && !err && <div role="status" aria-label="Đang tải" className="mt-4 grid gap-2"><Skeleton className="h-16" /><Skeleton className="h-24" /></div>}
      {u && <>
        <div className="mt-4 flex items-center gap-4"><Avatar name={u.name || u.email} src={u.avatar} size={72} /><div className="min-w-0"><p className="break-words text-lg font-bold">{u.name || "—"}</p><p className="break-all text-sm text-muted">{u.email}</p>
          <div className="mt-1.5 flex flex-wrap gap-2"><RoleBadge role={u.role} />{u.locked ? <Badge tone="red">Đã khóa</Badge> : <Badge tone="green">Hoạt động</Badge>}</div></div></div>
        <dl className="mt-4"><Row k="Ngày tạo" v={dt(u.createdAt)} /><Row k="Cách đăng nhập" v={logins} />{u.emailUnverified && <Row k="Email" v="Chưa xác minh" />}</dl>
        <Section title="Đơn vé">
          <dl><Row k="Tổng số đơn" v={u.stats.orders} /><Row k="Đơn đã xác nhận" v={u.stats.paidOrders} /><Row k="Vé đang có" v={u.stats.tickets} /><Row k="Tiền đơn xác nhận" v={money(u.stats.paidVnd)} /></dl>
          {u.bookings.length === 0 ? <p className="text-sm text-muted">Chưa đặt đơn nào.</p> : <ul className="mt-2 grid gap-2" aria-label="Đơn gần đây">{u.bookings.map((b: any) => <li key={b.code} className="rounded-xl border border-white/10 bg-white/[.04] p-3 text-sm">
            <div className="flex flex-wrap justify-between gap-2"><b>{b.event}</b><span>{BOOKING[b.status] ?? b.status}</span></div>
            <p className="text-muted">{b.quantity} vé {b.ticketType} · {money(b.totalVnd)}</p><p className="text-xs text-muted"><span className="font-mono">{b.code}</span> · {dt(b.createdAt)}</p></li>)}</ul>}
          {u.stats.orders > u.bookings.length && <p className="mt-2 text-xs text-muted">Đang hiện {u.bookings.length} đơn mới nhất.</p>}
        </Section>
        {u.application && <Section title="Hồ sơ nhà tổ chức"><dl><Row k="Tên tổ chức" v={u.application.orgName} /><Row k="Người đại diện" v={u.application.representative} /><Row k="Số điện thoại" v={u.application.phone} /><Row k="Địa chỉ" v={u.application.address} />{u.application.taxCode && <Row k="Mã số thuế" v={u.application.taxCode} />}<Row k="Trạng thái hồ sơ" v={APPLICATION[u.application.status] ?? u.application.status} /></dl></Section>}
        {u.organizedTotal > 0 && <Section title={`Sự kiện đã tạo (${u.organizedTotal})`}><ul className="grid gap-1.5 text-sm">{u.organized.map((e: any) => <li key={e.id} className="flex flex-wrap items-center justify-between gap-2"><span>{e.title} <span className="text-muted">· {dt(e.startsAt)}</span></span><StatusBadge status={e.status} /></li>)}</ul></Section>}
        {u.role === "STAFF" && <Section title="Sự kiện được phân công">{u.assigned.length === 0 ? <p className="text-sm text-muted">Chưa được phân công.</p> : <ul className="grid gap-1.5 text-sm">{u.assigned.map((e: any) => <li key={e.id}>{e.title} <span className="text-muted">· {dt(e.startsAt)}</span></li>)}</ul>}</Section>}
      </>}
    </div>
  </dialog>;
}
