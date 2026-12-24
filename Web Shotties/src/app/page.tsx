import Link from "next/link";
import type { CSSProperties } from "react";
import { prisma } from "@/lib/prisma";
import { Poster } from "@/components/Poster";
import { EventCard, EventTile, saleState } from "@/components/EventCard";
import { HomeSections } from "@/components/HomeSections";
import { Badge, EmptyState } from "@/components/ui";
export const dynamic = "force-dynamic";
const delay = (s: string) => ({ "--d": s }) as CSSProperties;
export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string; city?: string }> }) {
  const { q, city } = await searchParams;
  const where: any = { status: "PUBLISHED", startsAt: { gte: new Date() } };
  if (q) where.title = { contains: q, mode: "insensitive" };
  if (city) where.city = city;
  const [events, cities] = await Promise.all([
    prisma.event.findMany({ where, include: { ticketTypes: true }, orderBy: { startsAt: "asc" } }),
    prisma.event.findMany({ where: { status: "PUBLISHED" }, distinct: ["city"], select: { city: true } })]);
  const filtered = !!(q || city);
  const next = !filtered ? (events.find((e) => saleState(e).label !== "Hết vé") ?? events[0]) : undefined; // sự kiện sắp diễn còn vé làm điểm nhấn; hết vé thì nhường sự kiện khác
  const rest = next ? events.filter((e) => e.id !== next.id) : events;
  const bento = !filtered && rest.length >= 3 ? rest.slice(0, 5) : []; // khu nổi bật: một ô lớn và tối đa bốn ô nhỏ, cùng thứ tự theo ngày diễn
  const list = filtered ? events : rest.slice(bento.length);
  const perCity = new Map<string, number>(); for (const e of events) perCity.set(e.city, (perCity.get(e.city) ?? 0) + 1);
  const nextState = next ? saleState(next) : null;
  return <main>
    <section className="stage mt-5 px-5 py-10 md:px-10 md:py-14">
      <span aria-hidden="true" className="beams" />
      {next && <><Poster slug={next.slug} title={next.title} posterUrl={next.bannerUrl ?? next.posterUrl} className="!absolute inset-0 -z-10 !aspect-auto !rounded-none opacity-30 blur-[2px] scale-110" showTitle={false} />
        <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0D0716] via-[#0D0716]/80 to-[#0D0716]/20" /></>}
      <div className={"grid items-center gap-10 " + (next ? "lg:grid-cols-[1.2fr_.8fr]" : "text-center")}>
        <div>
          <h1 className="rise text-6xl uppercase leading-[.9] sm:text-7xl xl:text-8xl">Feel the Beat.<br /><span className="text-grad">Own the Moment.</span></h1>
          <p className={"rise mt-6 max-w-lg text-lg text-soft " + (next ? "" : "mx-auto")} style={delay(".1s")}>Đặt vé concert, thanh toán bằng QR và nhận vé điện tử ngay trên điện thoại.</p>
          <form action="/#events" className={"rise mt-8 flex max-w-2xl flex-col gap-2 rounded-3xl border border-white/15 bg-ink/60 p-2 backdrop-blur-md sm:flex-row sm:items-center sm:rounded-full " + (next ? "" : "mx-auto")} style={delay(".2s")}>
            <input name="q" defaultValue={q} aria-label="Tìm sự kiện" placeholder="Tìm concert, nghệ sĩ..." className="min-w-0 flex-1 !border-0 !bg-transparent !shadow-none sm:!pl-5" />
            <select name="city" defaultValue={city ?? ""} aria-label="Thành phố" className="!border-0 !bg-white/5 sm:!w-44"><option value="">Mọi thành phố</option>{cities.map((c) => <option key={c.city}>{c.city}</option>)}</select>
            <button type="submit" className="btn-cta sm:!rounded-full sm:!px-7">Tìm kiếm</button></form>
          {perCity.size > 0 && !filtered && <ul aria-label="Thành phố có sự kiện" className="rise mt-5 flex flex-wrap gap-2" style={delay(".3s")}>{[...perCity].map(([c, n]) => <li key={c}><Link href={"/?city=" + encodeURIComponent(c) + "#events"} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-sm transition hover:border-neon/60 hover:bg-white/10">{c}<b className="rounded-full bg-violet/40 px-2 text-xs">{n}</b></Link></li>)}</ul>}
        </div>
        {next && nextState && <Link href={"/events/" + next.slug} aria-label={"Sự kiện gần nhất: " + next.title} className="rise group relative mx-auto block w-full max-w-sm rotate-2 transition duration-500 hover:rotate-0" style={delay(".25s")}>
          <div className="overflow-hidden rounded-3xl border border-white/20 shadow-glow">
            <Poster slug={next.slug} title={next.title} posterUrl={next.posterUrl ?? next.bannerUrl} className="!aspect-[4/5] !rounded-none transition duration-700 group-hover:scale-105" showTitle={false} />
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0B0618] via-[#0B0618]/30 to-transparent" />
            <span className="absolute left-4 top-4 rounded-full bg-ink/80 backdrop-blur"><Badge tone={nextState.tone}>{nextState.label}</Badge></span>
            <span className="absolute inset-x-0 bottom-0 block p-5"><span className="text-xs font-semibold text-lav">Sự kiện gần nhất</span>
              <b className="display mt-1 block text-4xl leading-none">{next.title}</b>
              <span className="mt-2 block text-sm text-soft">{next.startsAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "long", timeStyle: "short" })}, {next.city}</span>
              <span className="btn btn-cta mt-4 w-full">Xem vé</span></span></div></Link>}
      </div></section>
    {bento.length > 0 && <section aria-label="Sự kiện nổi bật" className="mt-14"><div className="mb-5 flex flex-wrap items-end justify-between gap-2"><h2 className="text-4xl md:text-5xl">Đêm diễn sắp tới</h2><Link href="/events" className="text-sm text-azure underline">Xem tất cả sự kiện</Link></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:[grid-auto-rows:minmax(15rem,1fr)]">{bento.map((e, i) => <EventTile key={e.id} e={e} large={i === 0} />)}</div></section>}
    {(filtered || list.length > 0 || events.length === 0) && <section aria-label="Danh sách sự kiện" className="mt-14"><div className="mb-5 flex flex-wrap items-end justify-between gap-2"><h2 id="events" className="scroll-mt-28 text-4xl md:text-5xl">{filtered ? "Kết quả tìm kiếm" : "Sự kiện sắp diễn ra"}</h2>
      {filtered && <p className="text-sm text-muted">{events.length} sự kiện{city ? ` tại ${city}` : ""} · <Link href="/" className="text-azure underline">Xóa bộ lọc</Link></p>}</div>
      {events.length === 0 ? <EmptyState title="Không có sự kiện phù hợp" text="Thử từ khóa khác hoặc chọn thành phố khác." action={<Link href="/" className="btn btn-ghost">Xóa bộ lọc</Link>} />
        : <div className={"grid gap-5 sm:grid-cols-2 " + (list.length % 4 === 0 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>{list.map((e) => <EventCard key={e.id} e={e} />)}</div>}</section>}
    <HomeSections />
  </main>;
}
