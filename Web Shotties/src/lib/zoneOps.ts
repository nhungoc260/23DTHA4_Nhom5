// Thêm, sửa, xóa khu và lưu bố cục sơ đồ cho một sự kiện đã có, kể cả khi đang bán vé.
// Nguyên tắc: không đụng tới giá và loại vé đã có; chỉ xóa được khu chưa từng có đơn hàng nào.
// Thứ tự khóa: xem eventLock.ts.
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { lockEventStructure, revOf } from "./eventLock";
import { MAX_PER_ROW, MAX_ROWS, seatRowsData } from "./seats";
import { parseSeatMap, removeZoneFromMap, renameZoneInMap, type SeatMap } from "./seatMap";
import { looksSeated } from "./venueLayout";

export const MAX_ZONES = 12, MAX_TYPES = 12;
const name = z.string().trim().min(1, "Nhập tên khu").max(40, "Tên khu tối đa 40 ký tự");
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Màu không hợp lệ");
const count = z.number().int("Số lượng phải là số nguyên").min(1, "Số lượng phải từ 1").max(1_000_000);
export const newZoneBody = z.object({ name, color, priceVnd: z.number().int().min(0, "Giá không hợp lệ").max(1_000_000_000), total: count,
  seatRows: z.number().int().min(1).max(MAX_ROWS).nullish(), seatsPerRow: z.number().int().min(1).max(MAX_PER_ROW).nullish() });
export const editZoneBody = z.object({ name, color, capacity: count });

export class ZoneError extends Error { constructor(message: string, public status = 400) { super(message); } }
export type Actor = { id: string; role: string };
type Tx = Prisma.TransactionClient;

/** Sự kiện mà người này được xem. Organizer chỉ thấy sự kiện của mình. */
async function owned(db: Tx, eventId: string, actor: Actor) {
  const e = await db.event.findFirst({ where: { id: eventId, ...(actor.role === "ADMIN" ? {} : { organizerId: actor.id }) },
    include: { venue: true, zones: { orderBy: { name: "asc" } }, ticketTypes: true } });
  if (!e) throw new ZoneError("Không tìm thấy sự kiện", 404);
  return e;
}
const editable = (status: string, actor: Actor) => !(status === "CANCELLED" || status === "COMPLETED" || (status === "PENDING_APPROVAL" && actor.role !== "ADMIN"));

/** Chạy một thay đổi trong giao dịch đã khóa, sau khi kiểm tra quyền và trạng thái trên dữ liệu mới nhất. */
function change<T>(eventId: string, actor: Actor, run: (tx: Tx, e: Awaited<ReturnType<typeof owned>>) => Promise<T>) {
  return prisma.$transaction(async (tx) => {
    await owned(tx, eventId, actor);
    await lockEventStructure(tx, eventId);
    const e = await owned(tx, eventId, actor);
    if (!editable(e.status, actor)) throw new ZoneError("Sự kiện ở trạng thái này không thể chỉnh sửa", 409);
    return run(tx, e);
  });
}
function checkVenue(venue: { capacity: number } | null, sum: number) {
  if (venue && sum > venue.capacity) throw new ZoneError(`Tổng sức chứa các khu (${sum}) vượt sức chứa địa điểm (${venue.capacity})`);
}
const saveMap = (tx: Tx, id: string, map: SeatMap | null) => tx.event.update({ where: { id }, data: { seatMap: map && map.blocks.length ? map : Prisma.DbNull } });

export async function getZones(eventId: string, actor: Actor) {
  const e = await owned(prisma, eventId, actor);
  const used = await prisma.booking.groupBy({ by: ["ticketTypeId"], where: { ticketType: { eventId } }, _count: { _all: true } });
  const orders = new Map(used.map((u) => [u.ticketTypeId, u._count._all]));
  return {
    title: e.title, status: e.status, slug: e.slug, editable: editable(e.status, actor), venueCapacity: e.venue?.capacity ?? null, seatMap: parseSeatMap(e.seatMap), mapRev: revOf(e.seatMap ?? null),
    zones: e.zones.map((zone) => {
      const types = e.ticketTypes.filter((t) => t.zoneId === zone.id).sort((a, b) => a.priceVnd - b.priceVnd);
      return { id: zone.id, name: zone.name, color: zone.color, capacity: zone.capacity,
        seated: looksSeated(zone.name, types.some((t) => !!t.seatRows)), price: types[0]?.priceVnd ?? 0,
        tickets: types.reduce((s, t) => s + t.total, 0), sold: types.reduce((s, t) => s + t.sold, 0), orders: types.reduce((s, t) => s + (orders.get(t.id) ?? 0), 0),
        types: types.map((t) => ({ name: t.name, priceVnd: t.priceVnd, total: t.total })) };
    }),
    ticketTypeCount: e.ticketTypes.length,
  };
}

/** Lưu bố cục (chỉ là hình vẽ). null: quay về bố cục tự động. */
export function saveSeatMap(eventId: string, actor: Actor, map: SeatMap | null, base?: string) {
  return change(eventId, actor, async (tx, e) => {
    if (base && base !== revOf(e.seatMap ?? null)) throw new ZoneError("Sơ đồ vừa được người khác lưu. Hãy tải lại trang để không ghi đè", 409);
    const names = new Set(e.zones.map((x) => x.name));
    if (map?.blocks.some((b) => !names.has(b.zone))) throw new ZoneError("Sơ đồ có khối thuộc khu không còn tồn tại. Hãy tải lại trang", 409);
    await saveMap(tx, eventId, map);
  });
}

/** Thêm một khu mới kèm một loại vé cùng tên. Không đụng tới khu và vé đang có. */
export function addZone(eventId: string, actor: Actor, d: z.infer<typeof newZoneBody>) {
  return change(eventId, actor, async (tx, e) => {
    if (e.zones.length >= MAX_ZONES) throw new ZoneError(`Mỗi sự kiện tối đa ${MAX_ZONES} khu`);
    if (e.ticketTypes.length >= MAX_TYPES) throw new ZoneError(`Mỗi sự kiện tối đa ${MAX_TYPES} loại vé`);
    if (e.zones.some((x) => x.name.toLowerCase() === d.name.toLowerCase())) throw new ZoneError("Tên khu vực bị trùng");
    if (e.ticketTypes.some((t) => t.name.toLowerCase() === d.name.toLowerCase())) throw new ZoneError("Đã có loại vé tên này, hãy chọn tên khác");
    if (!d.seatRows !== !d.seatsPerRow) throw new ZoneError("Nhập đủ số hàng và số ghế mỗi hàng");
    if (d.seatRows && d.seatRows * d.seatsPerRow! !== d.total) throw new ZoneError(`Số lượng vé phải bằng số hàng × số ghế mỗi hàng (${d.seatRows * d.seatsPerRow!})`);
    checkVenue(e.venue, e.zones.reduce((s, x) => s + x.capacity, 0) + d.total);
    const zone = await tx.eventZone.create({ data: { eventId, name: d.name, color: d.color, capacity: d.total } });
    const tt = await tx.ticketType.create({ data: { eventId, name: d.name, priceVnd: d.priceVnd, total: d.total, zoneId: zone.id, seatRows: d.seatRows ?? null, seatsPerRow: d.seatsPerRow ?? null } });
    if (d.seatRows && d.seatsPerRow) await tx.seat.createMany({ data: seatRowsData(tt.id, d.seatRows, d.seatsPerRow) });
    return zone.id;
  });
}

/** Đổi tên, màu, sức chứa của khu. Bố cục sơ đồ được đổi tên theo. */
export function editZone(eventId: string, actor: Actor, zoneId: string, d: z.infer<typeof editZoneBody>) {
  return change(eventId, actor, async (tx, e) => {
    const zone = e.zones.find((x) => x.id === zoneId);
    if (!zone) throw new ZoneError("Không tìm thấy khu vực", 404);
    if (e.zones.some((x) => x.id !== zoneId && x.name.toLowerCase() === d.name.toLowerCase())) throw new ZoneError("Tên khu vực bị trùng");
    if (d.name !== zone.name && e.ticketTypes.some((t) => t.zoneId !== zoneId && t.name.toLowerCase() === d.name.toLowerCase())) throw new ZoneError("Đã có loại vé tên này ở khu khác, hãy chọn tên khác");
    const types = e.ticketTypes.filter((t) => t.zoneId === zoneId), tickets = types.reduce((s, t) => s + t.total, 0);
    if (d.capacity < tickets) throw new ZoneError(`Sức chứa không được nhỏ hơn số vé của khu (${tickets})`);
    if (d.capacity > zone.capacity) checkVenue(e.venue, e.zones.reduce((s, x) => s + (x.id === zoneId ? d.capacity : x.capacity), 0));
    await tx.eventZone.update({ where: { id: zoneId }, data: d });
    if (d.name !== zone.name) {
      // loại vé trùng tên khu và chưa có đơn nào thì đổi tên theo; vé đã bán giữ nguyên tên đã in
      if (types.length === 1 && types[0].name === zone.name && !(await tx.booking.count({ where: { ticketTypeId: types[0].id } })))
        await tx.ticketType.update({ where: { id: types[0].id }, data: { name: d.name } });
      const map = parseSeatMap(e.seatMap);
      if (map) await saveMap(tx, eventId, renameZoneInMap(removeZoneFromMap(map, d.name), zone.name, d.name)); // bỏ khối mồ côi trùng tên mới
    }
  });
}

/** Xóa khu cùng loại vé và ghế của nó. Chỉ được khi chưa có đơn hàng nào (kể cả đơn đã hủy hay hết hạn). */
export function deleteZone(eventId: string, actor: Actor, zoneId: string) {
  return change(eventId, actor, async (tx, e) => {
    const zone = e.zones.find((x) => x.id === zoneId);
    if (!zone) throw new ZoneError("Không tìm thấy khu vực", 404);
    const types = e.ticketTypes.filter((t) => t.zoneId === zoneId), ids = types.map((t) => t.id);
    if (await tx.booking.count({ where: { ticketTypeId: { in: ids } } })) throw new ZoneError("Khu này đã có đơn hàng nên không xóa được", 409);
    if (e.zones.length <= 1 || e.ticketTypes.length <= types.length) throw new ZoneError("Sự kiện cần ít nhất một khu và một loại vé", 409);
    await tx.seat.deleteMany({ where: { ticketTypeId: { in: ids } } });
    await tx.ticketType.deleteMany({ where: { id: { in: ids } } });
    await tx.eventZone.delete({ where: { id: zoneId } });
    const map = parseSeatMap(e.seatMap);
    if (map) await saveMap(tx, eventId, removeZoneFromMap(map, zone.name));
    return zone.name;
  });
}
