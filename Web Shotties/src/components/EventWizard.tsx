"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Poster } from "@/components/Poster";
import { Skeleton } from "@/components/Skeleton";
import { ZoneMapEditor } from "@/components/ZoneMapEditor";
import { removeZoneFromMap, renameZones, type SeatMap } from "@/lib/seatMap";
import { looksSeated } from "@/lib/venueLayout";
import { Badge, Field, Icon, ICONS, Notice, PageHeader, StatusBadge } from "@/components/ui";
type Z = { k: string; name: string; color: string; capacity: string };
const newKey = () => "k" + Math.random().toString(36).slice(2, 10);
// k là khóa ổn định để khối trên sơ đồ vẫn đúng khu khi đổi tên
type T = { name: string; zi: number; price: string; total: string; seated?: boolean; rows?: string; perRow?: string };
const totalOf = (t: T) => t.seated ? int(t.rows ?? "") * int(t.perRow ?? "") : int(t.total);
const steps = ["Thông tin", "Thời gian và mở bán", "Nội dung", "Khu vực", "Loại vé", "Xem trước"];
const stepDesc = ["Tên, nơi diễn ra và hình ảnh giới thiệu sự kiện.", "Khi nào sự kiện diễn ra và khi nào mở bán vé.", "Mô tả để khán giả biết họ sẽ được trải nghiệm gì.", "Chia sân thành các khu (GA, VIP, Fanzone...) và đặt sức chứa cho từng khu.", "Mỗi loại vé gắn với một khu, có giá và số lượng.", "Kiểm tra lại lần cuối trước khi lưu."];
const when = (s: string) => (s ? new Date(s).toLocaleString("vi-VN") : "");
/** Ô tải ảnh: hiện ảnh đã có, bấm vào để chọn ảnh khác. Input file vẫn là input thật nên dùng được bằng bàn phím. */
function Upload({ label, hint, url, tall, onFile }: { label: string; hint: string; url: string; tall?: boolean; onFile: (f: File) => void }) {
  return <label className="group flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-white/20 bg-white/[.03] p-3 transition hover:border-neon/60 hover:bg-white/[.06] focus-within:border-neon">
    <span className={"flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white/5 text-muted " + (tall ? "h-28 w-20" : "h-20 w-32")}>{url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <Icon d={ICONS.image} className="h-7 w-7" />}</span>
    <span className="min-w-0 text-sm"><b className="block">{label}</b><span className="text-xs text-muted">{url ? "Đã có ảnh. Bấm để chọn ảnh khác." : hint}</span></span>
    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={label} onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} /></label>;
}
const int = (s: string) => /^\d+$/.test(s) ? +s : NaN;
const local = (iso?: string | null) => { if (!iso) return ""; const d = new Date(iso), p = (n: number) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const iso = (s: string) => (s ? new Date(s).toISOString() : null);
const blank = { title: "", city: "", startsAt: "", saleStartsAt: "", saleEndsAt: "", queueEnabled: false, posterUrl: "", bannerUrl: "", venueId: "", genreId: "", description: "", schedule: "", rules: "", refundPolicy: "" };
/** Tạo hoặc sửa sự kiện. Có eventId thì tải dữ liệu cũ; sự kiện đã có đơn thì khóa khu vực và loại vé. */
export function EventWizard({ eventId, afterPath, admin }: { eventId?: string; afterPath: string; admin?: boolean }) {
  const router = useRouter(); const [step, setStep] = useState(0); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [dirty, setDirty] = useState(false);
  const [f, setF] = useState(blank); const [orig, setOrig] = useState(""); const [venues, setVenues] = useState<any[]>([]); const [genres, setGenres] = useState<any[]>([]);
  const [zones, setZones] = useState<Z[]>([{ k: "k-ga", name: "GA", color: "#8B3DFF", capacity: "600" }]); const [types, setTypes] = useState<T[]>([{ name: "GA", zi: 0, price: "800000", total: "500" }]);
  const [meta, setMeta] = useState<{ status: string; locked: boolean; reject?: string } | null>(eventId ? null : { status: "NEW", locked: false });
  const [seatMap, setSeatMap] = useState<SeatMap | null>(null); const [mapChanged, setMapChanged] = useState(false); const [rev, setRev] = useState<string>(); // chỉ gửi sơ đồ khi nó thực sự bị ảnh hưởng
  const locked = !!meta?.locked, base = "/api/organizer/events";
  useEffect(() => { fetch("/api/genres").then((r) => r.json()).then(setGenres); fetch("/api/venues").then((r) => r.json()).then((l) => Array.isArray(l) && setVenues(l.filter((v) => v.status === "APPROVED"))); }, []);
  useEffect(() => { if (!eventId) return; fetch(`${base}/${eventId}`).then(async (r) => { const j = await r.json(); if (!r.ok) { setErr(j.error); return; }
    setF({ title: j.title, city: j.city, startsAt: local(j.startsAt), saleStartsAt: local(j.saleStartsAt), saleEndsAt: local(j.saleEndsAt), queueEnabled: j.queueEnabled, posterUrl: j.posterUrl ?? "", bannerUrl: j.bannerUrl ?? "", venueId: j.venueId ?? "", genreId: j.genreId ?? "", description: j.description ?? "", schedule: j.schedule ?? "", rules: j.rules ?? "", refundPolicy: j.refundPolicy ?? "" }); setOrig(local(j.startsAt));
    const loaded: Z[] = j.zones.map((z: any) => ({ k: newKey(), name: z.name, color: z.color, capacity: String(z.capacity) }));
    setZones(loaded); setSeatMap(j.seatMap ? renameZones(j.seatMap, new Map(loaded.map((z) => [z.name, z.k]))) : null); setTypes(j.ticketTypes.map((t: any) => ({ name: t.name, zi: Math.max(0, j.zones.findIndex((z: any) => z.name === t.zone)), price: String(t.priceVnd), total: String(t.total), seated: !!t.seatRows, rows: String(t.seatRows ?? ""), perRow: String(t.seatsPerRow ?? "") })));
    setRev(j.rev); setMeta({ status: j.status, locked: j.structureLocked, reject: j.rejectReason }); }); }, [eventId]);
  useEffect(() => { const h = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); }; addEventListener("beforeunload", h); return () => removeEventListener("beforeunload", h); }, [dirty]);
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setDirty(true); };
  const setZ = (i: number, p: Partial<Z>) => { setZones(zones.map((z, j) => j === i ? { ...z, ...p } : z)); setDirty(true); if (p.name !== undefined && seatMap) setMapChanged(true); };
  const setT = (i: number, p: Partial<T>) => { setTypes(types.map((t, j) => j === i ? { ...t, ...p } : t)); setDirty(true); };
  const rmZone = (i: number) => { if (seatMap) { setSeatMap(removeZoneFromMap(seatMap, zones[i].k)); setMapChanged(true); } setZones(zones.filter((_, j) => j !== i)); setTypes(types.map((t) => ({ ...t, zi: t.zi === i ? 0 : t.zi > i ? t.zi - 1 : t.zi }))); setDirty(true); };
  const venue = venues.find((v) => v.id === f.venueId);
  function check(s = step) {
    if (s === 0) return f.title.trim().length >= 3 && f.city.trim().length >= 2 ? "" : "Nhập tên sự kiện (từ 3 ký tự) và thành phố";
    if (s === 1) { if (!f.startsAt) return "Chọn ngày giờ diễn ra"; if (!locked && f.startsAt !== orig && new Date(f.startsAt) < new Date()) return "Ngày giờ diễn ra phải trong tương lai";
      if (f.saleStartsAt && new Date(f.saleStartsAt) >= new Date(f.startsAt)) return "Giờ mở bán phải trước giờ diễn ra"; if (f.saleStartsAt && f.saleEndsAt && new Date(f.saleEndsAt) <= new Date(f.saleStartsAt)) return "Giờ kết thúc bán phải sau giờ mở bán"; if (f.saleEndsAt && new Date(f.saleEndsAt) > new Date(f.startsAt)) return "Giờ kết thúc bán không được sau giờ diễn ra"; }
    if (s === 3 && !locked) { const n = zones.map((z) => z.name.trim()); if (n.some((x) => !x) || new Set(n).size !== n.length) return "Mỗi khu vực cần một tên khác nhau"; if (zones.some((z) => !(int(z.capacity) >= 1))) return "Sức chứa phải là số nguyên từ 1";
      if (venue && zones.reduce((a, z) => a + int(z.capacity), 0) > venue.capacity) return `Tổng sức chứa vượt sức chứa địa điểm (${venue.capacity})`; }
    if (s === 4 && !locked) { if (types.some((t) => t.seated && !(int(t.rows ?? "") >= 1 && int(t.rows ?? "") <= 26 && int(t.perRow ?? "") >= 1 && int(t.perRow ?? "") <= 40))) return "Sơ đồ ghế: số hàng từ 1 đến 26, số ghế mỗi hàng từ 1 đến 40"; if (types.some((t) => !t.name.trim() || !(int(t.price) >= 0) || !(totalOf(t) >= 1))) return "Mỗi loại vé cần tên, giá và số lượng là số nguyên hợp lệ";
      for (let i = 0; i < zones.length; i++) { const sum = types.filter((t) => t.zi === i).reduce((a, t) => a + totalOf(t), 0); if (sum > int(zones[i].capacity)) return `Tổng vé khu ${zones[i].name} (${sum}) vượt sức chứa (${zones[i].capacity})`; } }
    return "";
  }
  function next() { const v = check(); setErr(v); if (!v) setStep(step + 1); }
  async function upload(file: File, key: "posterUrl" | "bannerUrl") { setErr(""); const fd = new FormData(); fd.append("file", file); const r = await fetch("/api/upload", { method: "POST", body: fd }); const j = await r.json(); if (r.ok) set({ [key]: j.url }); else setErr(j.error); }
  async function submit(submitMode: boolean) {
    for (let s = 0; s < 5; s++) { const v = check(s); if (v) { setErr(v); setStep(s); return; } }
    setBusy(true); setErr("");
    const body = { rev, title: f.title, city: f.city, startsAt: iso(f.startsAt), saleStartsAt: iso(f.saleStartsAt), saleEndsAt: iso(f.saleEndsAt), queueEnabled: f.queueEnabled, posterUrl: f.posterUrl, bannerUrl: f.bannerUrl, venueId: f.venueId, genreId: f.genreId, description: f.description, schedule: f.schedule, rules: f.rules, refundPolicy: f.refundPolicy, submit: submitMode,
      ...(mapChanged ? { seatMap: seatMap ? renameZones({ ...seatMap, blocks: seatMap.blocks.filter((b) => zones.some((z) => z.k === b.zone)) }, new Map(zones.map((z) => [z.k, z.name.trim()]))) : null } : {}),
      zones: zones.map((z) => ({ name: z.name.trim(), color: z.color, capacity: int(z.capacity) })), ticketTypes: types.map((t) => ({ name: t.name.trim(), priceVnd: int(t.price), total: totalOf(t), zone: zones[t.zi].name.trim(), seatRows: t.seated ? int(t.rows ?? "") : null, seatsPerRow: t.seated ? int(t.perRow ?? "") : null })) };
    const r = await fetch(eventId ? `${base}/${eventId}` : base, { method: eventId ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false); if (r.ok) { setDirty(false); router.push(afterPath); } else setErr((await r.json()).error);
  }
  const sum = (i: number) => types.filter((t) => t.zi === i).reduce((a, t) => a + (totalOf(t) || 0), 0);
  const zoneTotal = zones.reduce((a, z) => a + (int(z.capacity) || 0), 0), ticketTotal = types.reduce((a, t) => a + (totalOf(t) || 0), 0), prices = types.map((t) => int(t.price)).filter((n) => n >= 0);
  const head = <PageHeader title={eventId ? "Sửa sự kiện" : "Tạo sự kiện"} desc={admin ? "Sự kiện do Admin tạo không cần duyệt." : "Điền đủ 6 bước, Admin sẽ duyệt trước khi sự kiện được mở bán."} actions={eventId && meta ? <StatusBadge status={meta.status} /> : undefined} />;
  if (!meta) return <main>{head}{err ? <Notice tone="error">{err}</Notice> : <div role="status" aria-label="Đang tải sự kiện" className="grid gap-3"><Skeleton className="h-12" /><Skeleton className="h-64" /></div>}</main>;
  const draftable = meta.status === "NEW" || meta.status === "DRAFT" || meta.status === "REJECTED";
  const box = "rounded-2xl border border-white/10 bg-white/[.03] p-3 md:p-4";
  return <main>{head}
    {meta.reject && <Notice tone="warn" className="mb-3"><b>Lý do bị từ chối:</b> {meta.reject}</Notice>}
    {locked && <Notice tone="info" role="status" className="mb-3">Sự kiện đã có đơn hàng nên không đổi được khu vực và loại vé. Bạn vẫn sửa được nội dung, giờ mở bán và hàng chờ.</Notice>}
    <ol aria-label="Các bước tạo sự kiện" className="mb-5 flex items-center gap-1 overflow-x-auto pb-1">{steps.map((s, i) => { const done = i < step, now = i === step;
      const dot = <span className={"flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold " + (done ? "bg-teal text-on-accent" : now ? "bg-gradient-to-br from-violet to-neon text-white shadow-glow" : "border border-white/20 text-muted")}>{done ? "✓" : i + 1}</span>;
      const text = <span className={"whitespace-nowrap text-sm " + (now ? "font-bold text-white" : done ? "hidden text-soft lg:inline" : "hidden text-muted lg:inline")}>{s}</span>;
      return <li key={s} aria-current={now ? "step" : undefined} className={"flex items-center gap-2 " + (now ? "" : "lg:flex-1")}>
        {done ? <button type="button" aria-label={`Bước ${i + 1}: ${s}`} onClick={() => { setErr(""); setStep(i); }} className="!min-h-0 !bg-none !p-0 !font-normal !shadow-none flex items-center gap-2">{dot}{text}</button> : <span className="flex items-center gap-2">{dot}{text}</span>}
        {i < steps.length - 1 && <span aria-hidden="true" className={"h-px w-4 shrink-0 lg:w-auto lg:flex-1 " + (done ? "bg-teal/60" : "bg-white/15")} />}</li>; })}</ol>
    <div className={"grid gap-5 xl:items-start " + (step < 5 && step !== 3 ? "xl:grid-cols-[1fr_290px]" : "")}>
      <div className="min-w-0">
        <div className="card p-5 md:p-7">
          <div className="mb-5 border-b border-white/10 pb-4"><p className="text-xs font-semibold text-neon">Bước {step + 1} / {steps.length}</p><h2 className="display text-3xl leading-tight">{steps[step]}</h2><p className="mt-0.5 text-sm text-muted">{stepDesc[step]}</p></div>
          <fieldset disabled={locked && (step === 3 || step === 4)} className="grid gap-4">
            {step === 0 && <>
              <div className="grid gap-4 sm:grid-cols-2"><Field label="Tên sự kiện" className="sm:col-span-2"><input className="w-full" value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="Ví dụ: Neon Nights 2027" /></Field>
                <Field label="Thành phố"><input className="w-full" value={f.city} onChange={(e) => set({ city: e.target.value })} placeholder="TP. Hồ Chí Minh" /></Field>
                <Field label="Thể loại"><select className="w-full" value={f.genreId} onChange={(e) => set({ genreId: e.target.value })}><option value="">Chưa chọn</option>{genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select></Field>
                <Field label="Địa điểm (đã được duyệt)" className="sm:col-span-2"><select disabled={locked} className="w-full" value={f.venueId} onChange={(e) => set({ venueId: e.target.value })}><option value="">Chưa chọn</option>{venues.map((v) => <option key={v.id} value={v.id}>{v.name} · {v.city} ({v.capacity} chỗ)</option>)}</select></Field></div>
              <a href="/organizer/venues" className="inline-flex items-center gap-1.5 justify-self-start text-sm text-azure underline"><Icon d={ICONS.plus} className="h-4 w-4" />Gửi duyệt địa điểm mới</a>
              <div className="grid gap-3 md:grid-cols-2"><Upload label="Poster (JPG, PNG, WebP, tối đa 3MB)" hint="Ảnh dọc, hiện ở thẻ sự kiện và vé." url={f.posterUrl} tall onFile={(x) => upload(x, "posterUrl")} />
                <Upload label="Banner ngang (tùy chọn)" hint="Ảnh ngang, hiện ở đầu trang sự kiện." url={f.bannerUrl} onFile={(x) => upload(x, "bannerUrl")} /></div></>}
            {step === 1 && <>
              <div className="grid gap-4 sm:grid-cols-2"><Field label="Ngày giờ diễn ra" className="sm:col-span-2"><input disabled={locked} type="datetime-local" className="w-full" value={f.startsAt} onChange={(e) => set({ startsAt: e.target.value })} /></Field>
                <Field label="Giờ mở bán" hint="Để trống: bán ngay khi được duyệt."><input type="datetime-local" className="w-full" value={f.saleStartsAt} onChange={(e) => set({ saleStartsAt: e.target.value })} /></Field>
                <Field label="Giờ kết thúc bán" hint="Để trống: bán đến khi sự kiện diễn ra."><input type="datetime-local" className="w-full" value={f.saleEndsAt} onChange={(e) => set({ saleEndsAt: e.target.value })} /></Field></div>
              <label className={"flex cursor-pointer items-start gap-4 " + box + (f.queueEnabled ? " !border-neon/50 !bg-violet/10" : "")}><span className="switch mt-0.5"><input type="checkbox" checked={f.queueEnabled} onChange={(e) => set({ queueEnabled: e.target.checked })} /><i /></span>
                <span className="text-sm"><b className="block">Bật hàng chờ ảo khi mở bán</b><span className="text-xs text-muted">Khách vào hàng chờ và được cho vào mua theo lượt, giúp tránh quá tải và đầu cơ khi nhiều người cùng mua.</span></span></label></>}
            {step === 2 && <>
              <Field label="Giới thiệu"><textarea rows={5} className="w-full" value={f.description} onChange={(e) => set({ description: e.target.value })} /></Field>
              <Field label="Lịch trình" hint="Mỗi dòng một mục, ví dụ 18:00 Mở cổng."><textarea rows={4} className="w-full font-mono text-sm" value={f.schedule} onChange={(e) => set({ schedule: e.target.value })} /></Field>
              <div className="grid gap-4 md:grid-cols-2"><Field label="Quy định tham dự"><textarea rows={4} className="w-full" value={f.rules} onChange={(e) => set({ rules: e.target.value })} /></Field>
                <Field label="Chính sách hoàn vé"><textarea rows={4} className="w-full" value={f.refundPolicy} onChange={(e) => set({ refundPolicy: e.target.value })} /></Field></div></>}
            {step === 3 && <>
              {zones.map((z, i) => <div key={i} className={"flex flex-wrap items-center gap-2 " + box}><input aria-label="Màu khu vực" type="color" value={z.color} onChange={(e) => setZ(i, { color: e.target.value })} className="!h-11 !w-11 shrink-0 cursor-pointer !p-1" />
                <input aria-label="Tên khu vực" placeholder="Tên khu" value={z.name} onChange={(e) => setZ(i, { name: e.target.value })} className="min-w-[8rem] flex-1" />
                <input aria-label="Sức chứa" placeholder="Sức chứa" inputMode="numeric" value={z.capacity} onChange={(e) => setZ(i, { capacity: e.target.value })} className="w-28 min-w-0" />
                <button type="button" aria-label="Xóa khu vực" disabled={zones.length === 1} onClick={() => rmZone(i)} className="btn-ghost btn-sm">✕</button></div>)}
              <button type="button" className="btn-ghost justify-self-start" onClick={() => zones.length < 12 && (setZones([...zones, { k: newKey(), name: "", color: "#2DA8FF", capacity: "" }]), setDirty(true))}>+ Thêm khu vực</button>
              {venue && <div className={box}><div className="flex items-baseline justify-between gap-2 text-sm"><span>Tổng sức chứa các khu</span><b className={zoneTotal > venue.capacity ? "text-tint-red" : "text-tint-teal"}>{zoneTotal.toLocaleString("vi-VN")} / {Number(venue.capacity).toLocaleString("vi-VN")}</b></div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className={"h-full rounded-full " + (zoneTotal > venue.capacity ? "bg-danger" : "bg-gradient-to-r from-teal to-cyan")} style={{ width: Math.min(100, (zoneTotal / venue.capacity) * 100) + "%" }} /></div></div>}</>}
            {step === 4 && <>
              {types.map((t, i) => <div key={i} className={box} style={{ borderLeft: `4px solid ${zones[t.zi]?.color ?? "#8B3DFF"}` }}>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1.3fr_1fr_1fr_1fr_auto]"><Field label="Tên vé" className="col-span-2 sm:col-span-1"><input aria-label="Tên vé" placeholder="Tên vé" value={t.name} onChange={(e) => setT(i, { name: e.target.value })} className="w-full min-w-0" /></Field>
                  <Field label="Khu vực"><select aria-label="Khu vực" value={t.zi} onChange={(e) => setT(i, { zi: +e.target.value })} className="w-full min-w-0">{zones.map((z, j) => <option key={j} value={j}>{z.name || "(chưa đặt tên)"}</option>)}</select></Field>
                  <Field label="Giá (VND)"><input aria-label="Giá (VND)" placeholder="Giá" inputMode="numeric" value={t.price} onChange={(e) => setT(i, { price: e.target.value })} className="w-full min-w-0" /></Field>
                  <Field label="Số lượng"><input aria-label="Số lượng" placeholder="Số lượng" inputMode="numeric" readOnly={t.seated} value={t.seated ? String(totalOf(t) || "") : t.total} onChange={(e) => setT(i, { total: e.target.value })} className="w-full min-w-0" /></Field>
                  <button type="button" aria-label="Xóa loại vé" disabled={types.length === 1} onClick={() => setTypes(types.filter((_, j) => j !== i))} className="btn-ghost btn-sm col-span-2 sm:col-span-1 sm:self-end">✕</button></div>
                <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-white/10 pt-3 text-sm"><label className="flex cursor-pointer items-center gap-2.5"><span className="switch !h-6 !w-10"><input type="checkbox" checked={!!t.seated} onChange={(e) => setT(i, { seated: e.target.checked })} /><i /></span>Khách chọn ghế theo sơ đồ</label>
                  {t.seated && <><input aria-label="Số hàng ghế" placeholder="Số hàng (1-26)" inputMode="numeric" value={t.rows ?? ""} onChange={(e) => setT(i, { rows: e.target.value })} className="w-36" /><span aria-hidden="true">×</span><input aria-label="Số ghế mỗi hàng" placeholder="Ghế/hàng (1-40)" inputMode="numeric" value={t.perRow ?? ""} onChange={(e) => setT(i, { perRow: e.target.value })} className="w-40" /></>}</div></div>)}
              <button type="button" className="btn-ghost justify-self-start" onClick={() => types.length < 12 && (setTypes([...types, { name: "", zi: 0, price: "", total: "" }]), setDirty(true))}>+ Thêm loại vé</button>
              <div className={"grid gap-2.5 " + box}><p className="text-xs font-semibold text-muted">Vé đã xếp so với sức chứa từng khu</p>{zones.map((z, i) => { const a = sum(i), c = int(z.capacity) || 0, over = a > c;
                return <div key={i}><div className="flex items-center justify-between gap-2 text-sm"><span className="flex min-w-0 items-center gap-2"><i aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: z.color }} /><span className="truncate">{z.name || "(chưa đặt tên)"}</span></span><b className={over ? "text-tint-red" : ""}>{a.toLocaleString("vi-VN")} / {c.toLocaleString("vi-VN")}</b></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10"><div className={"h-full rounded-full " + (over ? "bg-danger" : "")} style={{ width: Math.min(100, c ? (a / c) * 100 : 0) + "%", background: over ? undefined : z.color }} /></div></div>; })}</div></>}
          </fieldset>
          {step === 3 && <div className="mt-6 border-t border-white/10 pt-5"><h3 className="display mb-1 text-2xl">Sơ đồ khu vực</h3>
            <p className="mb-3 text-sm text-muted">Phần khách nhìn thấy ở trang sự kiện. Không bắt buộc chỉnh: để nguyên thì web tự xếp.</p>
            {locked && eventId && <Notice tone="info" className="mb-3">Cần thêm khu khi đã bán vé? Lưu thay đổi ở đây trước, rồi mở <a className="underline" href={`${admin ? "/admin" : "/organizer"}/events/${eventId}/map`}>trang Sơ đồ khu vực</a>.</Notice>}
            <ZoneMapEditor zones={zones.map((z, i) => { const mine = types.filter((t) => t.zi === i), p = mine.map((t) => int(t.price)).filter((n) => n >= 0); return { id: z.k, name: z.name, color: z.color, price: p.length ? Math.min(...p) : 0, seated: looksSeated(z.name, mine.some((t) => !!t.seated)) }; })}
              value={seatMap} onChange={(m) => { setSeatMap(m); setMapChanged(true); setDirty(true); }} /></div>}
          {step === 5 && <div className="grid gap-6 sm:grid-cols-[200px_1fr]"><div className="self-start overflow-hidden rounded-2xl border border-white/10"><Poster slug={f.title || "x"} title={f.title} posterUrl={f.posterUrl} /></div>
            <div className="min-w-0"><h2 className="display text-4xl leading-none">{f.title}</h2>
              <div className="mt-3 flex flex-wrap gap-2">{f.city && <Badge tone="violet" dot={false}>{f.city}</Badge>}{venue && <Badge tone="muted" dot={false}>{venue.name}</Badge>}{f.startsAt && <Badge tone="pink" dot={false}>{when(f.startsAt)}</Badge>}{f.queueEnabled && <Badge tone="gold">Có hàng chờ ảo</Badge>}</div>
              <p className="mt-2 text-sm text-muted">{f.saleStartsAt ? `Mở bán: ${when(f.saleStartsAt)}` : "Bán ngay khi được duyệt"}{f.saleEndsAt ? ` · Kết thúc bán: ${when(f.saleEndsAt)}` : ""}</p>
              {f.description && <p className="mt-3 whitespace-pre-line text-sm text-soft">{f.description}</p>}
              <ul className="mt-4 grid gap-2">{types.map((t, i) => <li key={i} className={"flex flex-wrap items-center justify-between gap-2 text-sm " + box}><span className="flex min-w-0 items-center gap-2"><i aria-hidden="true" className="h-3 w-3 shrink-0 rounded-full" style={{ background: zones[t.zi]?.color }} /><span><b>{zones[t.zi]?.name}</b> · {t.name}{t.seated ? ` (chọn ghế: ${t.rows} hàng × ${t.perRow} ghế)` : ""}</span></span><span className="text-tint-gold"><b>{(+t.price).toLocaleString("vi-VN")}đ</b> × {totalOf(t)} vé</span></li>)}</ul>
              <p className="mt-4 text-xs text-muted">{admin ? "Sự kiện do Admin tạo không cần duyệt, sau khi lưu bạn publish ở trang Quản trị." : "Sau khi gửi, Admin sẽ duyệt trước khi sự kiện được mở bán."}</p></div></div>}
        </div>
        {err && <Notice tone="error" className="mt-4">{err}</Notice>}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2"><button type="button" className="btn-ghost" disabled={step === 0} onClick={() => { setErr(""); setStep(step - 1); }}>Quay lại</button>
          {step < 5 ? <button type="button" onClick={next}>Tiếp tục</button> : <span className="flex flex-wrap gap-2">
            {draftable && <button type="button" className="btn-ghost" disabled={busy} onClick={() => submit(false)}>Lưu nháp</button>}
            {draftable ? <button type="button" className="btn-cta" disabled={busy} onClick={() => submit(true)}>{admin ? "Lưu và duyệt" : meta.status === "REJECTED" ? "Gửi duyệt lại" : "Gửi duyệt"}</button> : <button type="button" className="btn-cta" disabled={busy} onClick={() => submit(false)}>{busy ? "Đang lưu..." : "Lưu thay đổi"}</button>}</span>}</div>
      </div>
      {step < 5 && step !== 3 && <aside aria-label="Tóm tắt sự kiện" className="card card-glow hidden p-4 xl:sticky xl:top-24 xl:block">
        <p className="mb-3 text-xs font-semibold text-muted">Xem nhanh</p><div className="overflow-hidden rounded-2xl border border-white/10"><Poster slug={f.title || "x"} title={f.title} posterUrl={f.posterUrl} /></div>
        <p className="display mt-3 break-words text-2xl leading-tight">{f.title || "Chưa đặt tên"}</p><p className="mt-0.5 text-sm text-muted">{[f.city, f.startsAt && when(f.startsAt)].filter(Boolean).join(" · ") || "Chưa có thành phố và ngày giờ"}</p>
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">{([["Khu", zones.length], ["Loại vé", types.length], ["Tổng vé", ticketTotal.toLocaleString("vi-VN")]] as const).map(([k, v]) => <div key={k} className="rounded-xl bg-white/5 px-1 py-2"><dd className="display text-2xl leading-none text-lav">{v}</dd><dt className="mt-1 text-[11px] text-muted">{k}</dt></div>)}</dl>
        {prices.length > 0 && <p className="mt-3 text-sm text-muted">Giá từ <b className="text-tint-gold">{Math.min(...prices).toLocaleString("vi-VN")}đ</b></p>}
        {zoneTotal > 0 && <ul className="mt-3 flex flex-wrap gap-1.5">{zones.map((z, i) => <li key={i} className="badge text-xs"><i aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: z.color }} />{z.name || "?"}</li>)}</ul>}</aside>}
    </div></main>;
}
