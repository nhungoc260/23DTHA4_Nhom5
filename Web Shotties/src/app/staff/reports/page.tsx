"use client";
import { useEffect, useState } from "react";
import { BarChart, Donut, Stat } from "@/components/Charts";
import { Skeleton } from "@/components/Skeleton";
import { EmptyState, Notice, PageHeader } from "@/components/ui";
import type { StaffStats } from "@/lib/staffStats";
const RESULT: [string, string, string][] = [["OK", "Hợp lệ", "#48D6C6"], ["ALREADY_USED", "Vé đã dùng", "#F2E56B"], ["WRONG_EVENT", "Sai sự kiện", "#B050F0"], ["NOT_FOUND", "Không tồn tại", "#FF7A90"], ["BLOCKED", "Vé hủy hoặc hoàn", "#65C9FF"]];
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0) + "%";
const vn = (at: string, o: Intl.DateTimeFormatOptions) => new Date(at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", ...o });
const hourLabel = (at: string) => `${vn(at, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })} ngày ${vn(at, { day: "2-digit", month: "2-digit" }).replace("-", "/")}`;

export default function StaffReports() {
  const [d, setD] = useState<StaffStats | null>(null); const [err, setErr] = useState(""); const [ev, setEv] = useState(""); const [tick, setTick] = useState(0); const [busy, setBusy] = useState(true); const [at, setAt] = useState("");
  useEffect(() => { const id = new URLSearchParams(window.location.search).get("event"); if (id) setEv(id); }, []);
  useEffect(() => {
    let live = true; setBusy(true);
    fetch("/api/staff/stats" + (ev ? `?eventId=${ev}` : "")).then(async (r) => { const j = await r.json(); if (!live) return; if (r.ok) { setD(j); setErr(""); setAt(new Date().toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })); } else setErr(j.error); })
      .catch(() => live && setErr("Không tải được số liệu. Kiểm tra mạng rồi bấm Cập nhật.")).finally(() => live && setBusy(false));
    return () => { live = false; };
  }, [ev, tick]);
  const s = d?.summary;
  const blocked = d ? ["CANCELLED", "REFUNDED", "INVALID"].reduce((n, k) => n + (d.myScans[k] ?? 0), 0) : 0;
  const many = (d?.events.length ?? 0) > 1;
  return <main><PageHeader title="Thống kê vé" desc="Số vé và lượt vào cổng ở các sự kiện bạn phụ trách." />
    <div className="flex flex-wrap items-end gap-3">
      <label className="grid w-full gap-1 text-sm text-muted sm:w-80">Sự kiện
        <select className="w-full min-w-0" value={ev} onChange={(e) => setEv(e.target.value)}><option value="">Tất cả sự kiện</option>{d?.options.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select></label>
      <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setTick(tick + 1)}>{busy ? "Đang tải…" : "Cập nhật"}</button>
      <a className="btn btn-ghost" href={"/api/staff/stats?format=csv" + (ev ? `&eventId=${ev}` : "")}>Tải CSV</a>
      {at && <span role="status" className="text-xs text-muted">Số liệu lúc {at}</span>}
    </div>
    {err && <div className="mt-4"><Notice tone="error">{err}</Notice></div>}
    {!d && !err && <div role="status" aria-label="Đang tải" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>}
    {d && d.options.length === 0 && <div className="mt-4"><EmptyState title="Chưa có sự kiện nào" text="Khi nhà tổ chức phân công bạn, số liệu vé sẽ hiện ở đây." /></div>}
    {d && s && d.options.length > 0 && <>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat tone="violet" label="Tổng vé" value={s.total} /><Stat tone="teal" label="Đã check-in" value={s.checkedIn} hint={`${pct(s.checkedIn, s.total)} tổng vé`} /><Stat tone="cyan" label="Chưa vào" value={s.remaining} />
        <Stat href="/staff/history" tone="gold" label="Lượt quét bị từ chối" value={s.rejected} hint="Của cả đội soát vé" /><Stat tone="coral" label="Vé hủy hoặc hoàn" value={s.cancelled} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <BarChart horizontal title="Khách vào cổng theo giờ" data={d.hours.map((h) => ({ label: hourLabel(h.at), value: h.value }))} />
        <Donut title="Lượt quét của tôi" centerLabel="lượt quét" parts={RESULT.map(([k, label, color]) => ({ label, color, value: k === "BLOCKED" ? blocked : d.myScans[k] ?? 0 }))} />
      </div>
      <h2 className="mb-3 mt-8 text-3xl">Theo khu vực</h2>
      {d.zones.length === 0 ? <EmptyState title="Sự kiện chưa có khu vực vé" /> :
        <div className="card overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b border-white/10">{[...(many ? ["Sự kiện"] : []), "Khu vực", "Tổng vé", "Đã vào", "Chưa vào", "Tỷ lệ vào"].map((h) => <th key={h} className="whitespace-nowrap p-3">{h}</th>)}</tr></thead>
          <tbody>{d.zones.map((z) => <tr key={z.eventId + z.zone} className="border-b border-white/5">{many && <td className="p-3">{z.event}</td>}<td className="whitespace-nowrap p-3 font-semibold">{z.zone}</td><td className="p-3">{z.total}</td><td className="p-3">{z.checkedIn}</td><td className="p-3">{z.total - z.checkedIn}</td>
            <td className="p-3"><span className="flex items-center gap-2"><span aria-hidden="true" className="h-2 w-24 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-gradient-to-r from-teal to-cyan" style={{ width: pct(z.checkedIn, z.total) }} /></span>{pct(z.checkedIn, z.total)}</span></td></tr>)}</tbody></table></div>}
    </>}</main>;
}
