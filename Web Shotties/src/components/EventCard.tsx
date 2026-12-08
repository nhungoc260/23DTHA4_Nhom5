import Link from "next/link";
import { Poster } from "./Poster";
import { Badge, type Tone } from "./ui";
export type CardEvent = { slug: string; title: string; city: string; startsAt: Date; posterUrl: string | null; ticketTypes: { priceVnd: number; total: number; sold: number; held: number }[] };
const vnd = (n: number) => n.toLocaleString("vi-VN") + "đ";
const part = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", ...o });
export function saleState(e: Pick<CardEvent, "ticketTypes">): { label: string; hot: boolean; tone: Tone } {
  const left = e.ticketTypes.reduce((s, t) => s + t.total - t.sold - t.held, 0), total = e.ticketTypes.reduce((s, t) => s + t.total, 0);
  return left <= 0 ? { label: "Hết vé", hot: true, tone: "red" } : left / total < 0.15 ? { label: "Sắp hết vé", hot: true, tone: "pink" } : { label: "Đang mở bán", hot: false, tone: "teal" };
}
const minPrice = (e: CardEvent) => (e.ticketTypes.length > 0 ? Math.min(...e.ticketTypes.map((t) => t.priceVnd)) : null);
/** Thẻ sự kiện hình cuống vé: poster ở trên, đường xé, ngày diễn và giá ở dưới. */
export function EventCard({ e }: { e: CardEvent }) {
  const s = saleState(e), price = minPrice(e);
  return <Link href={"/events/" + e.slug} className="group card card-hover flex flex-col">
    <div className="relative p-2.5 pb-4">
      <div className="overflow-hidden rounded-xl"><Poster slug={e.slug} title={e.title} posterUrl={e.posterUrl} className="!aspect-[4/5] transition duration-500 group-hover:scale-[1.04]" showTitle={false} /></div>
      <span className="absolute left-5 top-5"><span className="rounded-full bg-ink/80 backdrop-blur"><Badge tone={s.tone}>{s.label}</Badge></span></span></div>
    <div className="stub flex flex-1 gap-4 p-4">
      <div className="w-14 shrink-0 text-center"><b className="display block text-4xl leading-none text-lav">{part(e.startsAt, { day: "2-digit" })}</b><span className="mt-1 block text-xs text-muted">Thg {part(e.startsAt, { month: "numeric" })}/{part(e.startsAt, { year: "numeric" }).slice(-2)}</span></div>
      <div className="flex min-w-0 flex-1 flex-col border-l border-white/10 pl-4">
        <h3 className="display text-2xl leading-tight">{e.title}</h3>
        <p className="text-sm text-muted">{e.city}, {part(e.startsAt, { hour: "2-digit", minute: "2-digit" })}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          {price !== null ? <p className="text-sm text-muted">Từ <b className="text-grad block text-lg leading-tight">{vnd(price)}</b></p> : <span />}
          <span aria-hidden="true" className="rounded-full border border-azure/40 px-3 py-1 text-xs font-bold text-azure transition group-hover:border-transparent group-hover:bg-azure group-hover:text-ink">Xem chi tiết</span></div></div></div></Link>;
}
/** Ô sự kiện kiểu áp phích cho khu vực nổi bật: poster phủ kín, thông tin nằm trên lớp tối ở đáy. */
export function EventTile({ e, large }: { e: CardEvent; large?: boolean }) {
  const s = saleState(e), price = minPrice(e);
  return <Link href={"/events/" + e.slug} className={"keep-dark text-white group relative block overflow-hidden rounded-3xl border border-white/10 shadow-lift transition duration-300 hover:border-neon/60 " + (large ? "min-h-[24rem] sm:col-span-2 lg:row-span-2 lg:min-h-0" : "min-h-[13rem]")}>
    <Poster slug={e.slug} title={e.title} posterUrl={e.posterUrl} className="!absolute inset-0 !aspect-auto !rounded-none transition duration-700 group-hover:scale-105" showTitle={false} />
    <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0B0618] via-[#0B0618]/45 to-transparent" />
    <span className="absolute left-4 top-4"><span className="rounded-full bg-ink/80 backdrop-blur"><Badge tone={s.tone}>{s.label}</Badge></span></span>
    <span className="absolute inset-x-0 bottom-0 block p-4 md:p-5">
      <span className="block text-xs font-semibold text-lav">{part(e.startsAt, { weekday: "long", day: "2-digit", month: "2-digit" })}, {part(e.startsAt, { hour: "2-digit", minute: "2-digit" })}</span>
      <b className={"display mt-1 block leading-none " + (large ? "text-4xl md:text-6xl" : "text-2xl md:text-3xl")}>{e.title}</b>
      <span className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm"><span className="text-soft">{e.city}</span>{price !== null && <span className="text-soft">Từ <b className="text-cyan">{vnd(price)}</b></span>}</span></span></Link>;
}
