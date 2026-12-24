import { prisma } from "./prisma";
import { CITY_GROUPS, COMMON, plain } from "./chatFallback";
/** Công cụ đọc dữ liệu cho chatbot. Chỉ trả về thông tin công khai của sự kiện đang mở bán. */
export const vnDate = (d: Date) => d.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", weekday: "long", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const monthOf = (d: Date) => Number(d.toLocaleString("en-US", { timeZone: "Asia/Ho_Chi_Minh", month: "numeric" }));
export type ChatEvent = { slug: string; title: string; city: string; venue: string | null; date: string; artists: string[]; genre: string | null; priceFromVnd: number | null; soldOut: boolean };
export type SearchArgs = { keyword?: unknown; city?: unknown; maxPriceVnd?: unknown; month?: unknown };
const has = (hay: string, needle: string) => (" " + hay + " ").includes(" " + needle + " ");

/** Tìm theo tên, nghệ sĩ, thể loại, địa điểm (không phân biệt dấu), thành phố, giá và tháng.
 *  Không có kết quả thì trả kèm các sự kiện khác sắp diễn ra để trợ lý gợi ý bằng dữ liệu thật. */
export async function searchEvents(a: SearchArgs = {}) {
  const rows = await prisma.event.findMany({ where: { status: "PUBLISHED", startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" }, take: 100,
    select: { slug: true, title: true, city: true, startsAt: true, venue: { select: { name: true } }, genre: { select: { name: true } }, artists: { select: { artist: { select: { name: true, genre: true } } } }, ticketTypes: { select: { priceVnd: true, total: true, sold: true, held: true } } } });
  const all = rows.map((e) => {
    const open = e.ticketTypes.filter((t) => t.total - t.sold - t.held > 0), prices = (open.length ? open : e.ticketTypes).map((t) => t.priceVnd);
    const ev: ChatEvent = { slug: e.slug, title: e.title, city: e.city, venue: e.venue?.name ?? null, date: vnDate(e.startsAt), artists: e.artists.map((x) => x.artist.name), genre: e.genre?.name ?? null, priceFromVnd: prices.length ? Math.min(...prices) : null, soldOut: e.ticketTypes.length > 0 && !open.length };
    return { ev, month: monthOf(e.startsAt), hay: plain([ev.title, ev.venue ?? "", ev.genre ?? "", ...ev.artists, ...e.artists.map((x) => x.artist.genre)].join(" ")) };
  });
  const city = plain(typeof a.city === "string" ? a.city : ""), group = city ? CITY_GROUPS.find((g) => g.some((c) => has(city, c))) ?? [city] : null;
  const phrase = plain(typeof a.keyword === "string" ? a.keyword : ""), words = phrase.split(" ").filter((w) => w.length >= 2 && !COMMON.has(w));
  const max = Number(a.maxPriceVnd) > 0 ? Number(a.maxPriceVnd) : null, month = Number.isInteger(Number(a.month)) && Number(a.month) >= 1 && Number(a.month) <= 12 ? Number(a.month) : null;
  const matches = all.filter(({ ev, hay, month: m }) => (!group || group.some((c) => has(plain(ev.city), c))) && (!max || (ev.priceFromVnd !== null && ev.priceFromVnd <= max)) && (!month || m === month)
    && (!words.length || has(hay, phrase) || words.every((w) => has(hay, w)))).map((x) => x.ev).slice(0, 8);
  return matches.length ? { matches } : { matches, otherUpcoming: all.map((x) => x.ev).slice(0, 5) };
}

const cut = (s: string | null, n = 700) => (s && s.length > n ? s.slice(0, n) + "…" : s);
/** Mô tả, lịch diễn, quy định, chính sách hoàn vé, địa chỉ và thời gian bán vé của một sự kiện. Trường null nghĩa là ban tổ chức chưa công bố. */
export async function getEventDetails(slug: unknown) {
  const e = await prisma.event.findFirst({ where: { slug: String(slug), status: "PUBLISHED" }, include: { venue: true, artists: { include: { artist: true } } } });
  if (!e) return { error: "Không tìm thấy sự kiện đang mở bán với slug này. Hãy gọi searchEvents để lấy đúng slug" };
  return { slug: e.slug, title: e.title, city: e.city, date: vnDate(e.startsAt), venue: e.venue ? { name: e.venue.name, address: e.venue.address } : null,
    artists: e.artists.map((x) => ({ name: x.artist.name, genre: x.artist.genre })), description: cut(e.description), schedule: cut(e.schedule), rules: cut(e.rules), refundPolicy: cut(e.refundPolicy),
    saleStarts: e.saleStartsAt ? vnDate(e.saleStartsAt) : null, saleEnds: e.saleEndsAt ? vnDate(e.saleEndsAt) : null };
}

export async function getTicketTypes(slug: unknown) {
  const t = await prisma.ticketType.findMany({ where: { event: { slug: String(slug), status: "PUBLISHED" } }, orderBy: { priceVnd: "asc" }, include: { zone: true } });
  return t.map((x) => ({ ticketTypeId: x.id, name: x.name, zone: x.zone?.name ?? null, priceVnd: x.priceVnd, remaining: x.total - x.sold - x.held, maxPerUser: x.maxPerUser, ...(x.seatRows ? { chooseSeatOnEventPage: true } : {}) }));
}
