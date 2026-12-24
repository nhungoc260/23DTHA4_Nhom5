"use client";
import { useCallback, useEffect, useState } from "react";
import { Skeleton } from "@/components/Skeleton";
import { VenueEditor } from "@/components/VenueEditor";
import { Badge, EmptyState, Icon, ICONS, Notice, PageHeader, type Tone } from "@/components/ui";
const label: Record<string, string> = { PENDING: "Chờ duyệt", APPROVED: "Đã duyệt", REJECTED: "Bị từ chối" };
const tone: Record<string, Tone> = { PENDING: "gold", APPROVED: "teal", REJECTED: "red" };
const TABS = [["PENDING", "Chờ duyệt"], ["APPROVED", "Đã duyệt"], ["REJECTED", "Bị từ chối"], ["ALL", "Tất cả"]] as const;
type Tab = (typeof TABS)[number][0];
export default function Venues() {
  const [list, setList] = useState<any[] | null>(null); const [err, setErr] = useState(""); const [tab, setTab] = useState<Tab | null>(null); const [edit, setEdit] = useState<any>(null);
  const load = useCallback(async () => { const r = await fetch("/api/admin/venues"); if (r.ok) setList(await r.json()); else setErr((await r.json()).error); }, []);
  useEffect(() => { load(); }, [load]);
  async function act(id: string, action: string) {
    setErr(""); const r = await fetch("/api/admin/venues/" + id, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    if (r.ok) load(); else setErr((await r.json()).error);
  }
  const count = (k: Tab) => k === "ALL" ? list?.length ?? 0 : list?.filter((v) => v.status === k).length ?? 0;
  // lần đầu: mở thẳng tab có việc cần làm (chờ duyệt), không có thì xem tất cả
  const cur: Tab = tab ?? (list && count("PENDING") === 0 ? "ALL" : "PENDING");
  const shown = (list ?? []).filter((v) => cur === "ALL" || v.status === cur);
  return <main><PageHeader title="Địa điểm" desc="Duyệt địa điểm do nhà tổ chức gửi. Chỉ địa điểm đã duyệt mới chọn được khi tạo sự kiện." />
    {err && <Notice tone="error" className="mb-4">{err}</Notice>}
    {!list && !err && <div role="status" aria-label="Đang tải" className="grid gap-3"><Skeleton className="h-10" /><Skeleton className="h-24" /><Skeleton className="h-24" /></div>}
    {list && <>
      <div role="tablist" aria-label="Lọc địa điểm" className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-white/5 p-1">{TABS.map(([k, name]) => <button key={k} role="tab" aria-selected={cur === k} onClick={() => setTab(k)}
        className={"flex-1 whitespace-nowrap !px-3 text-sm " + (cur === k ? "" : "!bg-none !shadow-none text-muted")}>{name} <span className="opacity-80">({count(k)})</span></button>)}</div>
      {shown.length === 0 ? <EmptyState title={list.length === 0 ? "Chưa có địa điểm nào" : "Không có địa điểm trong mục này"} text={list.length === 0 ? "Địa điểm nhà tổ chức gửi lên sẽ hiện ở đây để bạn duyệt." : undefined} /> :
        <div className="grid gap-3">{shown.map((v) => <article key={v.id} className={"card card-hover relative flex flex-wrap items-center gap-4 p-4 md:p-5 " + (v.status === "PENDING" ? "card-warm" : "")}>
          <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gold/15 text-tint-gold"><Icon d={ICONS.pin} className="h-6 w-6" /></span>
          <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="display text-2xl leading-tight"><button type="button" onClick={() => setEdit(v)} aria-label={"Sửa địa điểm " + v.name} className="!min-h-0 !bg-none !bg-transparent !p-0 text-left text-white !shadow-none after:absolute after:inset-0 after:content-['']" style={{ font: "inherit", transform: "none", filter: "none" }}>{v.name}</button></h2><Badge tone={tone[v.status] ?? "muted"}>{label[v.status] ?? v.status}</Badge></div>
            <p className="mt-0.5 text-sm text-soft">{v.city} · sức chứa <b>{Number(v.capacity).toLocaleString("vi-VN")}</b> chỗ</p>
            <p className="text-sm text-muted">{v.address} · gửi bởi {v.createdBy.email}</p></div>
          {v.status === "PENDING" && <div className="relative z-10 flex gap-2"><button onClick={() => act(v.id, "approve")} className="btn-ok btn-sm">Duyệt</button><button onClick={() => act(v.id, "reject")} className="btn-danger btn-sm">Từ chối</button></div>}
        </article>)}</div>}</>}
    {edit && <VenueEditor venue={edit} url="/api/admin/venues" canDelete onClose={() => setEdit(null)} onChanged={load} />}</main>;
}
