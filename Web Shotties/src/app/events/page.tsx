import Link from "next/link";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { EventCard } from "@/components/EventCard";
import { EmptyState, PageHeader } from "@/components/ui";
export const dynamic = "force-dynamic";
const num = (s?: string) => (s && /^\d+$/.test(s) ? +s : undefined);
const day = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(s + "T00:00:00+07:00") : undefined);
export default async function Events({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams, SIZE = Number(process.env.EVENTS_PAGE_SIZE || 9), page = Math.max(1, parseInt(sp.page ?? "1") || 1);
  const min = num(sp.min), max = num(sp.max), from = day(sp.from), to = day(sp.to), now = new Date();
  const where: Prisma.EventWhereInput = { status: "PUBLISHED", startsAt: { gte: from && from > now ? from : now, ...(to ? { lt: new Date(to.getTime() + 864e5) } : {}) },
    ...(sp.q ? { title: { contains: sp.q, mode: "insensitive" } } : {}), ...(sp.city ? { city: sp.city } : {}),
    ...(min !== undefined || max !== undefined ? { ticketTypes: { some: { priceVnd: { ...(min !== undefined ? { gte: min } : {}), ...(max !== undefined ? { lte: max } : {}) } } } } : {}),
    ...(sp.genre && /^[0-9a-f-]{36}$/.test(sp.genre) ? { genreId: sp.genre } : {}),
    ...(sp.artist && /^[0-9a-f-]{36}$/.test(sp.artist) ? { artists: { some: { artistId: sp.artist } } } : {}) };
  const [all, cities, artists, genres] = await Promise.all([prisma.event.findMany({ where, include: { ticketTypes: true }, orderBy: { startsAt: "asc" } }),
    prisma.event.findMany({ where: { status: "PUBLISHED" }, distinct: ["city"], select: { city: true } }), prisma.artist.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }), prisma.genre.findMany({ orderBy: { name: "asc" } })]);
  if (sp.sort === "popular") all.sort((a, b) => b.ticketTypes.reduce((s, t) => s + t.sold, 0) - a.ticketTypes.reduce((s, t) => s + t.sold, 0));
  const pages = Math.max(1, Math.ceil(all.length / SIZE)), events = all.slice((page - 1) * SIZE, page * SIZE);
  const link = (p: number) => { const q = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== "page") as [string, string][]); q.set("page", String(p)); return "/events?" + q; };
  const adv = !!(sp.genre || sp.artist || sp.from || sp.to || sp.min || sp.max);
  const labelOf: Record<string, string | undefined> = { q: sp.q ? `“${sp.q}”` : undefined, city: sp.city, genre: genres.find((g) => g.id === sp.genre)?.name, artist: artists.find((a) => a.id === sp.artist)?.name,
    from: sp.from ? "Từ " + sp.from : undefined, to: sp.to ? "Đến " + sp.to : undefined, min: sp.min ? "Giá từ " + Number(sp.min).toLocaleString("vi-VN") + "đ" : undefined, max: sp.max ? "Giá đến " + Number(sp.max).toLocaleString("vi-VN") + "đ" : undefined, sort: sp.sort === "popular" ? "Bán chạy" : undefined };
  const chips = Object.entries(labelOf).filter(([, v]) => v) as [string, string][];
  const without = (k: string) => { const q = new URLSearchParams(Object.entries(sp).filter(([key, v]) => v && key !== k && key !== "page") as [string, string][]).toString(); return "/events" + (q ? "?" + q : ""); };
  return <main className="py-8"><PageHeader title="Khám phá sự kiện" desc={`${all.length} sự kiện sắp diễn ra${chips.length ? " khớp bộ lọc" : ""}.`} />
    <form className="card card-glow mb-4 p-3 md:p-4"><div className="grid gap-2 md:grid-cols-[1.6fr_1fr_1fr_auto]"><input name="q" defaultValue={sp.q} aria-label="Tìm kiếm" placeholder="Tìm sự kiện..." />
      <select name="city" defaultValue={sp.city ?? ""} aria-label="Thành phố"><option value="">Mọi thành phố</option>{cities.map((c) => <option key={c.city}>{c.city}</option>)}</select>
      <select name="sort" defaultValue={sp.sort ?? ""} aria-label="Sắp xếp"><option value="">Sắp diễn ra trước</option><option value="popular">Bán chạy</option></select>
      <button type="submit" className="btn-cta">Lọc</button></div>
      <details open={adv} className="group mt-3"><summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full border border-white/15 px-3.5 py-1.5 text-sm text-soft transition hover:bg-white/10 [&::-webkit-details-marker]:hidden">Bộ lọc nâng cao<span aria-hidden="true" className="transition group-open:rotate-180">▾</span></summary>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <select name="genre" defaultValue={sp.genre ?? ""} aria-label="Thể loại"><option value="">Mọi thể loại</option>{genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}</select>
          <select name="artist" defaultValue={sp.artist ?? ""} aria-label="Nghệ sĩ"><option value="">Mọi nghệ sĩ</option>{artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select>
          <span className="hidden lg:block" />
          <label className="text-sm text-muted">Từ ngày<input type="date" name="from" defaultValue={sp.from} className="mt-1 w-full" /></label><label className="text-sm text-muted">Đến ngày<input type="date" name="to" defaultValue={sp.to} className="mt-1 w-full" /></label><span className="hidden lg:block" />
          <input name="min" defaultValue={sp.min} inputMode="numeric" aria-label="Giá từ" placeholder="Giá từ (VND)" /><input name="max" defaultValue={sp.max} inputMode="numeric" aria-label="Giá đến" placeholder="Giá đến (VND)" /></div></details></form>
    {chips.length > 0 && <ul aria-label="Bộ lọc đang dùng" className="mb-6 flex flex-wrap items-center gap-2">{chips.map(([k, v]) => <li key={k}><Link href={without(k)} aria-label={"Bỏ lọc " + v} className="inline-flex items-center gap-2 rounded-full border border-neon/40 bg-violet/20 px-3 py-1 text-sm transition hover:bg-violet/40">{v}<span aria-hidden="true">✕</span></Link></li>)}<li><Link href="/events" className="px-2 text-sm text-azure underline">Xóa tất cả</Link></li></ul>}
    {events.length === 0 ? <EmptyState title="Không có sự kiện phù hợp" text="Thử nới rộng khoảng ngày hoặc bỏ bớt bộ lọc." action={<Link href="/events" className="btn btn-ghost">Xóa bộ lọc</Link>} /> :
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{events.map((e) => <EventCard key={e.id} e={e} />)}</div>}
    {pages > 1 && <nav aria-label="Phân trang" className="mt-8 flex items-center justify-between gap-3">{page > 1 ? <Link href={link(page - 1)} className="btn btn-ghost btn-sm">Trước</Link> : <span />}<span className="text-sm text-muted">Trang <b className="text-white">{page}</b>/{pages}</span>{page < pages ? <Link href={link(page + 1)} className="btn btn-ghost btn-sm">Sau</Link> : <span />}</nav>}</main>;
}
