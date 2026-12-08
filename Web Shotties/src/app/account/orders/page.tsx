"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/Skeleton";
import { Badge, EmptyState, PageHeader, type Tone } from "@/components/ui";
const label: Record<string, string> = { PENDING: "Chờ thanh toán", CONFIRMED: "Đã thanh toán", EXPIRED: "Hết hạn", CANCELLED: "Đã hủy", REFUNDED: "Đã hoàn tiền" };
const tone: Record<string, Tone> = { PENDING: "gold", CONFIRMED: "teal", EXPIRED: "muted", CANCELLED: "red", REFUNDED: "cyan" };
export default function Orders() {
  const [d, setD] = useState<any[] | null>(null); const [err, setErr] = useState("");
  useEffect(() => { fetch("/api/orders").then(async (r) => r.ok ? setD(await r.json()) : setErr((await r.json()).error)); }, []);
  if (err) return <p role="alert" className="card p-6 text-center">{err}. <a className="underline" href="/login">Đăng nhập</a></p>;
  return <main><PageHeader title="Đơn hàng của tôi" />{!d && <div className="grid gap-3"><Skeleton className="h-20" /><Skeleton className="h-20" /></div>}
    {d?.length === 0 && <EmptyState title="Bạn chưa có đơn hàng nào" text="Đơn hàng sẽ hiện ở đây sau khi bạn đặt vé." />}
    <div className="grid gap-3">{d?.map((o) => { const paying = o.status === "PENDING" && new Date(o.expiresAt) > new Date();
      const to = paying ? "/pay/" + o.code : o.status === "CONFIRMED" ? "/tickets" : o.eventSlug ? "/events/" + o.eventSlug : null;
      const name = <b className="display text-2xl">{o.event}</b>;
      return <div key={o.code} className={"card flex flex-wrap items-center justify-between gap-3 p-4 " + (to ? "card-hover relative" : "")}><div className="min-w-0">{to ? <Link href={to} className="after:absolute after:inset-0 after:content-['']">{name}</Link> : name}<p className="text-sm text-muted">{o.quantity} vé {o.ticketType} · <span className="text-white">{o.totalVnd.toLocaleString("vi-VN")}đ</span></p><p className="font-mono text-xs text-muted">{o.code}</p></div>
        <div className="flex items-center gap-3"><Badge tone={tone[o.status] ?? "muted"}>{label[o.status] ?? o.status}</Badge>{to && <span className={paying ? "btn btn-cta btn-sm" : "text-sm font-semibold text-azure"}>{paying ? "Thanh toán" : o.status === "CONFIRMED" ? "Xem vé" : "Xem sự kiện"}</span>}</div></div>; })}</div></main>;
}
