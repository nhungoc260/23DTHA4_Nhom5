import { z } from "zod";
import { prisma } from "./prisma";
import { Prisma } from "@prisma/client";
import { seatMapSchema } from "./seatMap";
import { MAX_PER_ROW, MAX_ROWS, seatRowsData } from "./seats";
const cloud = z.string().url().refine((u) => u.startsWith("https://res.cloudinary.com/") || u.startsWith("https://salt.tkbcdn.com/"), "Ảnh phải từ Cloudinary hoặc CDN Ticketbox");
const text = (n: number) => z.string().trim().max(n).optional().or(z.literal(""));
export const eventBody = z.object({
  rev: z.string().max(64).optional(), // phiên bản cấu trúc lúc mở trang sửa
  title: z.string().trim().min(3, "Tên sự kiện tối thiểu 3 ký tự").max(120), city: z.string().trim().min(2).max(60), startsAt: z.string().datetime({ offset: true }),
  posterUrl: cloud.optional().or(z.literal("")), bannerUrl: cloud.optional().or(z.literal("")), venueId: z.string().uuid().optional().or(z.literal("")), genreId: z.string().uuid().optional().or(z.literal("")),
  description: text(5000), schedule: text(2000), rules: text(3000), refundPolicy: text(3000),
  saleStartsAt: z.string().datetime({ offset: true }).nullish(), saleEndsAt: z.string().datetime({ offset: true }).nullish(), queueEnabled: z.boolean().default(false), submit: z.boolean().default(true),
  zones: z.array(z.object({ name: z.string().trim().min(1).max(40), color: z.string().regex(/^#[0-9a-fA-F]{6}$/), capacity: z.number().int().min(1) })).min(1).max(12),
  seatMap: seatMapSchema.nullable().optional(), // không gửi: giữ bố cục đang lưu; null: dùng bố cục tự động
  ticketTypes: z.array(z.object({ name: z.string().trim().min(1).max(60), priceVnd: z.number().int().min(0), total: z.number().int().min(1), zone: z.string(), seatRows: z.number().int().min(1).max(MAX_ROWS).nullish(), seatsPerRow: z.number().int().min(1).max(MAX_PER_ROW).nullish() })).min(1).max(12),
});
export type EventInput = z.infer<typeof eventBody>;
/** Kiểm tra cấu trúc: khu vực, vé, sức chứa, địa điểm, thể loại, giờ bán. Trả thông báo lỗi hoặc null. */
export async function checkStructure(d: EventInput): Promise<string | null> {
  if (new Set(d.zones.map((z) => z.name)).size !== d.zones.length) return "Tên khu vực bị trùng";
  for (const z of d.zones) { const sum = d.ticketTypes.filter((t) => t.zone === z.name).reduce((s, t) => s + t.total, 0); if (sum > z.capacity) return `Tổng vé khu ${z.name} (${sum}) vượt sức chứa (${z.capacity})`; }
  if (d.ticketTypes.some((t) => !d.zones.some((z) => z.name === t.zone))) return "Loại vé gắn với khu vực không tồn tại";
  for (const t of d.ticketTypes) { if (!t.seatRows !== !t.seatsPerRow) return `Vé ${t.name}: nhập đủ số hàng và số ghế mỗi hàng`; if (t.seatRows && t.seatRows * t.seatsPerRow! !== t.total) return `Vé ${t.name}: số lượng (${t.total}) phải bằng số hàng × số ghế mỗi hàng (${t.seatRows * t.seatsPerRow!})`; }
  if (d.venueId) { const v = await prisma.venue.findUnique({ where: { id: d.venueId } }); if (!v || v.status !== "APPROVED") return "Địa điểm chưa được duyệt"; if (d.zones.reduce((s, z) => s + z.capacity, 0) > v.capacity) return `Tổng sức chứa các khu vượt sức chứa địa điểm (${v.capacity})`; }
  if (d.genreId && !(await prisma.genre.findUnique({ where: { id: d.genreId } }))) return "Thể loại không tồn tại";
  if (d.saleStartsAt && d.saleEndsAt && new Date(d.saleEndsAt) <= new Date(d.saleStartsAt)) return "Giờ kết thúc bán phải sau giờ mở bán";
  if (d.saleStartsAt && new Date(d.saleStartsAt) >= new Date(d.startsAt)) return "Giờ mở bán phải trước giờ diễn ra";
  if (d.saleEndsAt && new Date(d.saleEndsAt) > new Date(d.startsAt)) return "Giờ kết thúc bán không được sau giờ diễn ra";
  return null;
}
const n = (s?: string | null) => s || null;
/** Các trường nội dung và vận hành (luôn sửa được khi sự kiện còn chỉnh sửa). */
export const looseFields = (d: EventInput) => ({ title: d.title, city: d.city, genreId: n(d.genreId), posterUrl: n(d.posterUrl), bannerUrl: n(d.bannerUrl), description: n(d.description), schedule: n(d.schedule), rules: n(d.rules), refundPolicy: n(d.refundPolicy),
  saleStartsAt: d.saleStartsAt ? new Date(d.saleStartsAt) : null, saleEndsAt: d.saleEndsAt ? new Date(d.saleEndsAt) : null, queueEnabled: d.queueEnabled,
  seatMap: d.seatMap === undefined ? undefined : d.seatMap && d.seatMap.blocks.length ? d.seatMap : Prisma.DbNull });
export const slugOf = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + crypto.randomUUID().slice(0, 4);
/** Tạo loại vé (và ghế nếu loại đó có sơ đồ) trong giao dịch tạo hoặc sửa sự kiện. */
export async function createTicketTypes(tx: Prisma.TransactionClient, eventId: string, types: EventInput["ticketTypes"]) {
  const zones = await tx.eventZone.findMany({ where: { eventId } });
  for (const t of types) {
    const tt = await tx.ticketType.create({ data: { eventId, name: t.name, priceVnd: t.priceVnd, total: t.total, zoneId: zones.find((z) => z.name === t.zone)!.id, seatRows: t.seatRows ?? null, seatsPerRow: t.seatsPerRow ?? null } });
    if (t.seatRows && t.seatsPerRow) await tx.seat.createMany({ data: seatRowsData(tt.id, t.seatRows, t.seatsPerRow) });
  }
}
