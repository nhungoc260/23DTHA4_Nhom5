"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState, PageHeader } from "@/components/ui";
import { Skeleton } from "@/components/Skeleton";
const TABS = [["upcoming", "Sắp diễn ra"], ["past", "Đã dùng / đã qua"], ["void", "Đã hủy / hoàn"]] as const;
type Tab = (typeof TABS)[number][0];
const when = (d: string) => new Date(d).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "medium", timeStyle: "short" });
export default function Tickets() {
  const [t, setT] = useState<any[] | null>(null); const [err, setErr] = useState(""); const [tab, setTab] = useState<Tab>("upcoming");
  useEffect(() => { fetch("/api/tickets").then(async (r) => { if (!r.ok) return setErr((await r.json()).error);
      const list: any[] = await r.json(), saved = TABS.find(([k]) => "#" + k === location.hash)?.[0];
      setTab(saved ?? TABS.find(([k]) => list.some((x) => x.group === k))?.[0] ?? "upcoming"); setT(list); }).catch(() => setErr("Không tải được vé, hãy kiểm tra kết nối")); }, []);
  const pick = (k: Tab) => { setTab(k); history.replaceState(history.state, "", "#" + k); }; // quay lại từ màn hình vé vẫn đúng tab
  if (err) return <p role="alert" className="card mx-auto mt-10 max-w-lg p-6 text-center">{err}. <a className="underline" href="/login">Đăng nhập</a></p>;
  if (!t) return <main role="status" aria-label="Đang tải vé" className="mt-8 grid gap-4 md:grid-cols-2"><Skeleton className="h-44" /><Skeleton className="h-44" /></main>;
  if (!t.length) return <main className="mt-8"><EmptyState title="Bạn chưa có vé nào" text="Vé điện tử sẽ xuất hiện ở đây ngay sau khi thanh toán thành công." action={<Link href="/events" className="btn btn-cta">Khám phá sự kiện</Link>} /></main>;
  const shown = t.filter((x) => x.group === tab); if (tab !== "upcoming") shown.reverse(); // tab cũ: mới nhất lên trước
  return <main className="py-6"><PageHeader title="Vé của tôi" desc="Mở vé và đưa mã QR cho nhân viên quét tại cổng." />
    <div role="tablist" aria-label="Nhóm vé" className="mb-6 grid grid-cols-3 gap-1 rounded-2xl border border-white/10 bg-white/5 p-1">{TABS.map(([k, name]) => <button key={k} role="tab" id={"tab-" + k} aria-selected={tab === k} aria-controls="ticket-panel" onClick={() => pick(k)}
      className={"!px-2 text-sm leading-tight " + (tab === k ? "" : "!bg-none !shadow-none text-muted")}>{name} ({t.filter((x) => x.group === k).length})</button>)}</div>
    <div role="tabpanel" id="ticket-panel" aria-labelledby={"tab-" + tab}>
      {shown.length === 0 ? <EmptyState title="Không có vé trong mục này" /> :
        <div className="grid gap-5 md:grid-cols-2">{shown.map((x) => { const up = x.group === "upcoming"; return <article key={x.code} className={"card flex overflow-hidden " + (up ? "card-glow" : "opacity-85")}>
          <Link href={"/tickets/" + x.code} className="min-w-0 flex-1 p-5">
            <p className={"text-xs font-bold " + (up ? "text-teal" : "text-pink")}>{x.label}</p>
            <h2 className="display mt-1 text-3xl leading-tight">{x.event}</h2>
            <p className="mt-1 text-sm text-soft">{x.ticketType}{x.seat ? ` · Ghế ${x.seat}` : ""}</p>
            <p className="text-sm text-muted">{when(x.startsAt)}</p><p className="text-sm text-muted">{x.venue}</p>
            <p className="mt-3 font-mono text-xs text-muted">{x.code}</p></Link>
          <div className="relative flex w-36 shrink-0 flex-col items-center justify-center gap-2 border-l-2 border-dashed border-white/20 p-3">
            {x.qr && up ? <img src={x.qr} alt={"QR vé " + x.code} className="w-full rounded-lg bg-white p-1" /> : <span aria-hidden="true" className="display text-5xl text-white/25">♪</span>}
            <Link href={"/tickets/" + x.code} className="text-center text-xs font-bold text-azure underline">{up ? "Mở vé để vào cổng" : "Xem chi tiết"}</Link>
            {(x.status === "VALID" || x.status === "CHECKED_IN") && <a className="text-center text-xs text-azure underline" href={`/api/tickets/${x.code}/pdf`}>Tải vé PDF</a>}</div></article>; })}</div>}
    </div></main>;
}
