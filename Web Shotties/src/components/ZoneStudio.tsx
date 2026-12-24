"use client";
// Trang "Sơ đồ khu vực" của một sự kiện đã có: thêm, sửa, xóa khu (an toàn cả khi đang bán) và chỉnh bố cục.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Skeleton } from "./Skeleton";
import { Notice, PageHeader } from "./ui";
import { ZoneMapEditor } from "./ZoneMapEditor";
import { removeZoneFromMap, renameZoneInMap, type SeatMap } from "@/lib/seatMap";

type Zone = { id: string; name: string; color: string; capacity: number; seated: boolean; price: number; tickets: number; sold: number; orders: number; types: { name: string; priceVnd: number; total: number }[] };
type Data = { title: string; status: string; slug: string; editable: boolean; venueCapacity: number | null; seatMap: SeatMap | null; mapRev: string; zones: Zone[]; ticketTypeCount: number };
const vnd = (n: number) => n.toLocaleString("vi-VN") + "đ";
const int = (s: string) => (/^\d+$/.test(s) ? +s : NaN);
const blank = { name: "", color: "#2DA8FF", price: "", total: "", seated: false, rows: "", perRow: "" };
async function call(url: string, method: string, body?: object): Promise<string> {
  const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }).catch(() => null);
  if (!r) return "Mất kết nối, hãy thử lại";
  return r.ok ? "" : ((await r.json().catch(() => ({}))).error ?? "Không lưu được, hãy thử lại");
}

function ZoneRow({ zone, disabled, onSave, onDelete }: { zone: Zone; disabled: boolean; onSave: (v: { name: string; color: string; capacity: number }) => void; onDelete: () => void }) {
  const [name, setName] = useState(zone.name), [color, setColor] = useState(zone.color), [capacity, setCapacity] = useState(String(zone.capacity)), [confirm, setConfirm] = useState(false);
  const changed = name.trim() !== zone.name || color !== zone.color || capacity !== String(zone.capacity);
  return <li className="rounded-2xl border border-white/10 bg-white/[.03] p-3" style={{ borderLeft: `4px solid ${zone.color}` }}>
    <div className="flex flex-wrap items-end gap-2">
      <input type="color" aria-label={`Màu khu ${zone.name}`} value={color} disabled={disabled} onChange={(e) => setColor(e.target.value)} className="!h-11 !w-11 shrink-0 cursor-pointer !p-1" />
      <label className="grid min-w-[9rem] flex-1 gap-1 text-xs text-muted">Tên khu<input aria-label={`Tên khu ${zone.name}`} value={name} maxLength={40} disabled={disabled} onChange={(e) => setName(e.target.value)} className="w-full text-sm text-white" /></label>
      <label className="grid w-28 gap-1 text-xs text-muted">Sức chứa<input aria-label={`Sức chứa khu ${zone.name}`} value={capacity} inputMode="numeric" disabled={disabled} onChange={(e) => setCapacity(e.target.value)} className="w-full text-sm text-white" /></label>
      <button type="button" className="btn-sm" disabled={disabled || !changed || !name.trim() || !(int(capacity) >= 1)} onClick={() => onSave({ name: name.trim(), color, capacity: int(capacity) })}>Lưu khu</button>
      {confirm ? <span className="flex gap-2"><button type="button" className="btn-ghost btn-sm !text-tint-red" disabled={disabled} onClick={() => { setConfirm(false); onDelete(); }}>Xác nhận xóa</button><button type="button" className="btn-ghost btn-sm" onClick={() => setConfirm(false)}>Thôi</button></span>
        : <button type="button" className="btn-ghost btn-sm" disabled={disabled || zone.orders > 0} onClick={() => setConfirm(true)}>Xóa</button>}
    </div>
    <p className="mt-2 text-xs text-muted">{zone.types.map((t) => `${t.name}: ${vnd(t.priceVnd)}, ${t.total} vé`).join(" | ") || "Chưa có loại vé"}. Đã bán {zone.sold}.{zone.orders > 0 && " Khu đã có đơn hàng nên không xóa được."}</p>
  </li>;
}

export function ZoneStudio({ eventId, backPath }: { eventId: string; backPath: string }) {
  const base = `/api/organizer/events/${eventId}/zones`;
  const [data, setData] = useState<Data | null>(null), [map, setMap] = useState<SeatMap | null>(null), [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [done, setDone] = useState(""), [add, setAdd] = useState(blank), [version, setVersion] = useState(0);
  const load = useCallback(async () => {
    const r = await fetch(base).catch(() => null), j = r ? await r.json().catch(() => null) : null;
    if (!r?.ok || !j) { setError(j?.error ?? "Không tải được dữ liệu"); return null; }
    setData(j); return j as Data;
  }, [base]);
  useEffect(() => { load().then((j) => j && setMap(j.seatMap)); }, [load]);
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); }; addEventListener("beforeunload", h); return () => removeEventListener("beforeunload", h); }, [dirty]);

  /** Chạy một thao tác khu. Đang có bố cục chưa lưu thì giữ bản đang sửa và đổi theo, nếu không thì lấy bản trên máy chủ. */
  async function zoneAction(run: () => Promise<string>, ok: string, local?: (m: SeatMap) => SeatMap) {
    setBusy(true); setError(""); setDone("");
    const err = await run();
    if (err) setError(err);
    else {
      const fresh = await load();
      if (dirty) setMap((m) => (m && local ? local(m) : m));
      else if (fresh) setMap(fresh.seatMap);
      setVersion((v) => v + 1); setDone(ok);
    }
    setBusy(false); return !err;
  }
  async function saveMap() {
    setBusy(true); setError(""); setDone("");
    const names = new Set(data!.zones.map((z) => z.name));
    const err = await call(base, "PUT", { base: data!.mapRev, seatMap: map ? { ...map, blocks: map.blocks.filter((b) => names.has(b.zone)) } : null });
    if (err) setError(err); else { await load(); setDirty(false); setDone("Đã lưu sơ đồ. Khách sẽ thấy bố cục mới ở trang sự kiện."); }
    setBusy(false);
  }
  const total = add.seated ? int(add.rows) * int(add.perRow) : int(add.total);
  const canAdd = !!add.name.trim() && int(add.price) >= 0 && total >= 1 && (!add.seated || (int(add.rows) <= 26 && int(add.perRow) <= 40));
  async function submitAdd(e: React.FormEvent) {
    e.preventDefault(); if (!canAdd) return;
    const ok = await zoneAction(() => call(base, "POST", { name: add.name.trim(), color: add.color, priceVnd: int(add.price), total, seatRows: add.seated ? int(add.rows) : null, seatsPerRow: add.seated ? int(add.perRow) : null }),
      `Đã thêm khu ${add.name.trim()}. Hãy đặt khối cho khu này trên sơ đồ bên dưới rồi lưu sơ đồ.`);
    if (ok) setAdd(blank);
  }

  if (!data) return <main><PageHeader title="Sơ đồ khu vực" />{error ? <Notice tone="error">{error}</Notice> : <div role="status" aria-label="Đang tải sơ đồ" className="grid gap-3"><Skeleton className="h-24" /><Skeleton className="h-72" /></div>}</main>;
  const off = busy || !data.editable, full = data.zones.length >= 12 || data.ticketTypeCount >= 12;
  return <main>
    <PageHeader title="Sơ đồ khu vực" desc={data.title} actions={<span className="flex flex-wrap gap-2"><Link href={backPath} className="btn btn-ghost btn-sm">Quay lại</Link>{data.status === "PUBLISHED" && <Link href={`/events/${data.slug}`} target="_blank" className="btn btn-ghost btn-sm">Xem trang khách</Link>}</span>} />
    {!data.editable && <Notice tone="info" className="mb-3">Sự kiện ở trạng thái này không thể chỉnh sửa.</Notice>}
    {error && <Notice tone="error" className="mb-3">{error}</Notice>}
    {done && <Notice tone="info" role="status" className="mb-3">{done}</Notice>}

    <section className="card p-4 md:p-5"><h2 className="display mb-1 text-3xl">Khu vực và vé</h2>
      <p className="mb-3 text-sm text-muted">Đổi tên, màu, sức chứa rồi bấm Lưu khu. Giá vé đã có đổi ở trang Sửa sự kiện khi sự kiện chưa có đơn.{data.venueCapacity !== null && ` Sức chứa địa điểm: ${data.venueCapacity.toLocaleString("vi-VN")}.`}</p>
      <ul className="grid gap-2">{data.zones.map((z) => <ZoneRow key={`${z.id}-${version}`} zone={z} disabled={off}
        onSave={(v) => zoneAction(() => call(`${base}/${z.id}`, "PATCH", v), `Đã lưu khu ${v.name}.`, (m) => renameZoneInMap(m, z.name, v.name))}
        onDelete={() => zoneAction(() => call(`${base}/${z.id}`, "DELETE"), `Đã xóa khu ${z.name}.`, (m) => removeZoneFromMap(m, z.name))} />)}</ul>
      <form onSubmit={submitAdd} className="mt-4 grid gap-3 rounded-2xl border border-dashed border-white/25 p-3" aria-label="Thêm khu mới">
        <p className="text-sm font-semibold">Thêm khu mới</p>
        {full ? <p className="text-sm text-muted">Đã đạt tối đa 12 khu hoặc 12 loại vé.</p> : <>
          <div className="flex flex-wrap items-end gap-2">
            <input type="color" aria-label="Màu khu mới" value={add.color} onChange={(e) => setAdd({ ...add, color: e.target.value })} className="!h-11 !w-11 shrink-0 cursor-pointer !p-1" />
            <label className="grid min-w-[9rem] flex-1 gap-1 text-xs text-muted">Tên khu mới<input value={add.name} maxLength={40} placeholder="Ví dụ: Khán đài C" onChange={(e) => setAdd({ ...add, name: e.target.value })} className="w-full text-sm text-white" /></label>
            <label className="grid w-36 gap-1 text-xs text-muted">Giá vé (VND)<input value={add.price} inputMode="numeric" onChange={(e) => setAdd({ ...add, price: e.target.value })} className="w-full text-sm text-white" /></label>
            <label className="grid w-28 gap-1 text-xs text-muted">Số vé<input value={add.seated ? String(total || "") : add.total} readOnly={add.seated} inputMode="numeric" onChange={(e) => setAdd({ ...add, total: e.target.value })} className="w-full text-sm text-white" /></label></div>
          <div className="flex flex-wrap items-center gap-3 text-sm"><label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={add.seated} onChange={(e) => setAdd({ ...add, seated: e.target.checked })} />Khách chọn ghế</label>
            {add.seated && <><input aria-label="Số hàng ghế" placeholder="Số hàng (1-26)" value={add.rows} inputMode="numeric" onChange={(e) => setAdd({ ...add, rows: e.target.value })} className="w-36" /><span aria-hidden="true">×</span><input aria-label="Số ghế mỗi hàng" placeholder="Ghế/hàng (1-40)" value={add.perRow} inputMode="numeric" onChange={(e) => setAdd({ ...add, perRow: e.target.value })} className="w-40" /></>}
            <button type="submit" className="btn-sm ml-auto" disabled={off || !canAdd}>Thêm khu</button></div>
          {data.status === "PUBLISHED" && <p className="text-xs text-muted">Sự kiện đang mở bán: khu mới bán được ngay sau khi thêm.</p>}</>}
      </form></section>

    <section className="card mt-5 p-4 md:p-5"><h2 className="display mb-3 text-3xl">Bố cục sơ đồ</h2>
      {/* key đổi sau mỗi thao tác khu: lịch sử Hoàn tác cũ còn dùng tên khu cũ nên phải bỏ */}
      <ZoneMapEditor key={version} zones={data.zones.map((z) => ({ id: z.name, name: z.name, color: z.color, price: z.price, seated: z.seated }))} value={map} onChange={(m) => { setMap(m); setDirty(true); setDone(""); }} />
      <div className="sticky bottom-0 mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-white/10 bg-surface py-3">
        <span className="mr-auto text-sm text-muted">{dirty ? "Có thay đổi chưa lưu." : "Chưa có thay đổi."}</span>
        <button type="button" className="btn-cta" disabled={off || !dirty} onClick={saveMap}>{busy ? "Đang lưu..." : "Lưu sơ đồ"}</button></div></section>
  </main>;
}
