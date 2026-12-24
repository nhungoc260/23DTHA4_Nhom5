import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Poster } from "@/components/Poster";
import { VenueMap } from "@/components/VenueMap";
import { looksSeated } from "@/lib/venueLayout";
import { parseSeatMap } from "@/lib/seatMap";
import { BuyButton } from "@/components/BuyButton";
import { SeatPicker } from "@/components/SeatPicker";
import { TermsCheckbox, TermsProvider } from "@/components/Terms";
import { FavoriteButton } from "@/components/FavoriteButton";
import { QueuePanel } from "@/components/QueuePanel";
import { saleState } from "@/components/EventCard";
import { Badge } from "@/components/ui";
export const dynamic = "force-dynamic";
const vnd = (n: number) => n.toLocaleString("vi-VN") + "đ";
const Ico = ({ d }: { d: string }) => <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const e = await prisma.event.findUnique({ where: { slug: (await params).slug }, include: { ticketTypes: true, venue: true, zones: { include: { ticketTypes: true } }, artists: { include: { artist: true } } } });
  if (!e || e.status !== "PUBLISHED") notFound(); // sự kiện chưa publish không được xem hay mua
  const zmap = new Map(e.zones.map((z) => [z.id, z]));
  const now = new Date(), onSale = (!e.saleStartsAt || e.saleStartsAt <= now) && (!e.saleEndsAt || e.saleEndsAt >= now);
  const mapZones = e.zones.map((z) => { const types = [...z.ticketTypes].sort((a, b) => a.priceVnd - b.priceVnd), left = types.reduce((s, t) => s + t.total - t.sold - t.held, 0);
    const price = types.length ? types[0].priceVnd : 0, open = types.find((t) => t.total - t.sold - t.held > 0) ?? types[0];
    return { id: z.id, name: z.name, color: z.color, left, price, from: price, seated: looksSeated(z.name, types.some((t) => !!t.seatRows)), ticketTypeId: open?.id ?? null }; }).filter((z) => z.ticketTypeId);
  const when = e.startsAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "full", timeStyle: "short" });
  const st = saleState(e), minPrice = e.ticketTypes.length ? Math.min(...e.ticketTypes.map((t) => t.priceVnd)) : null;
  return <main className="py-4 pb-24 lg:pb-8">
    <section className="stage px-5 py-8 md:px-10 md:py-12">
      <Poster slug={e.slug} title={e.title} posterUrl={e.bannerUrl ?? e.posterUrl} className="!absolute inset-0 -z-10 !aspect-auto !rounded-none opacity-35 blur-[2px] scale-110" showTitle={false} />
      <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0D0716] via-[#0D0716]/70 to-[#0D0716]/30" /><span aria-hidden="true" className="beams" />
      <div className="relative grid items-end gap-8 md:grid-cols-[260px_1fr]">
        <div className="mx-auto w-full max-w-[260px] rounded-2xl border border-white/20 shadow-glow md:-rotate-2"><Poster slug={e.slug} title={e.title} posterUrl={e.posterUrl} className="w-full" /></div>
        <div className="min-w-0 text-center md:text-left">
          <div className="flex flex-wrap justify-center gap-2 md:justify-start"><span className="rounded-full bg-ink/70 backdrop-blur"><Badge tone={st.tone}>{st.label}</Badge></span>{e.artists.map((x) => <span key={x.artistId} className="rounded-full bg-ink/70 backdrop-blur"><Badge tone="pink" dot={false}>{x.artist.name}, {x.artist.genre}</Badge></span>)}</div>
          <h1 className="mt-3 text-5xl leading-[.95] md:text-7xl">{e.title}</h1>
          <ul className="mt-5 grid gap-3 text-left sm:grid-cols-2">
            <li className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet/30 text-lav"><Ico d="M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" /></span><span><span className="block text-xs text-muted">Thời gian</span><span className="block font-semibold">{when}</span></span></li>
            <li className="flex items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pink/25 text-blush"><Ico d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" /></span><span><span className="block text-xs text-muted">Địa điểm</span><span className="block font-semibold">{e.venue ? `${e.venue.name}, ${e.venue.address}` : e.city}</span></span></li></ul>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start"><a href="#tickets" className="btn btn-cta">Chọn vé</a><FavoriteButton eventId={e.id} />{minPrice !== null && <span className="text-sm text-muted">Từ <b className="text-grad-gold text-xl">{vnd(minPrice)}</b></span>}</div>
        </div></div></section>
    {!onSale && <p role="status" className="card card-warm mt-4 p-3 text-center text-sm">{e.saleStartsAt && e.saleStartsAt > now ? `Mở bán lúc ${e.saleStartsAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "full", timeStyle: "short" })}` : "Đã hết thời gian bán vé"}</p>}
    <div className={"mt-10 grid grid-cols-1 items-start gap-8 " + (mapZones.length > 0 ? "lg:grid-cols-[1.15fr_1fr]" : "mx-auto max-w-3xl")}>
      {mapZones.length > 0 && <section className="min-w-0"><h2 className="mb-4 text-4xl">Sơ đồ khu vực</h2><div className="card p-3 md:p-5"><VenueMap zones={mapZones} seatMap={parseSeatMap(e.seatMap)} /></div></section>}
      <div className="min-w-0">
      {e.queueEnabled && <QueuePanel eventId={e.id} saleStartsAt={e.saleStartsAt?.toISOString() ?? null} />}
      <TermsProvider><h2 id="tickets" className="mb-4 scroll-mt-28 text-4xl">Chọn vé</h2><TermsCheckbox />
      <div className="grid grid-cols-1 gap-3">{e.ticketTypes.map((t) => {
        const left = t.total - t.sold - t.held, zone = t.zoneId ? zmap.get(t.zoneId) : undefined, low = left > 0 && left / t.total < 0.15;
        return <div key={t.id} id={"ve-" + t.id} style={zone ? { borderLeft: `4px solid ${zone.color}` } : undefined} className="card ticket-row flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div><h3 className="font-bold">{t.name} {zone && zone.name !== t.name && <span className="badge" style={{ borderColor: zone.color }}>{zone.name}</span>}</h3><p className="text-2xl font-bold text-grad">{vnd(t.priceVnd)}</p>
            <p className={"text-sm " + (left <= 0 ? "text-danger" : low ? "text-pink" : "text-muted")}>{left > 0 ? `Còn ${left} vé · tối đa ${t.maxPerUser} vé/tài khoản` : "Đã hết vé"}</p></div>
          {t.seatRows ? <SeatPicker ticketTypeId={t.id} name={t.name} disabled={left <= 0 || !onSale} /> : <BuyButton ticketTypeId={t.id} disabled={left <= 0 || !onSale} />}</div>;
      })}</div>
      </TermsProvider><p className="mt-4 text-xs text-muted">Vé được giữ trong thời gian giới hạn sau khi bạn bấm Mua vé.</p>
      </div></div>
    {(e.description || e.schedule) && <div className="mt-14 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      {e.description && <section><h2 className="mb-3 text-4xl">Giới thiệu</h2><p className="max-w-prose whitespace-pre-line text-soft">{e.description}</p></section>}
      {e.schedule && <section><h2 className="mb-3 text-4xl">Lịch trình</h2><ul className="card card-cool divide-y divide-white/10">{e.schedule.split("\n").filter(Boolean).map((l, i) => <li key={i} className="p-3 text-sm">{l}</li>)}</ul></section>}</div>}
    {(e.rules || e.refundPolicy) && <div className="mt-10 grid gap-4 md:grid-cols-2">
      {e.rules && <section className="card-flat p-5"><h2 className="mb-2 text-3xl">Quy định tham dự</h2><p className="whitespace-pre-line text-sm text-soft">{e.rules}</p></section>}
      {e.refundPolicy && <section className="card-flat p-5"><h2 className="mb-2 text-3xl">Chính sách hoàn vé</h2><p className="whitespace-pre-line text-sm text-soft">{e.refundPolicy}</p></section>}</div>}
    {minPrice !== null && <div className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between border-t border-white/10 bg-ink/85 p-3 backdrop-blur-xl lg:hidden"><span>Từ <b className="text-grad-gold">{vnd(minPrice)}</b></span><a href="#tickets" className="btn btn-cta">Chọn vé</a></div>}</main>;
}
