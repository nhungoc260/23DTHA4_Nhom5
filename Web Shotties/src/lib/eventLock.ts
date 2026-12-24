// Khóa khi đổi cấu trúc sự kiện. Thứ tự: Event trước, rồi TicketType.
// Hủy sự kiện cũng ghi Event trước rồi mới tới loại vé, nên hai bên không khóa chéo nhau.
// Giữ vé và chốt thanh toán không ghi Event (chỉ khóa ngoại, tương thích với FOR NO KEY UPDATE).
import { createHash } from "crypto";
import type { Prisma } from "@prisma/client";

export async function lockEventStructure(tx: Prisma.TransactionClient, eventId: string) {
  await tx.$queryRaw`SELECT id FROM "Event" WHERE id = ${eventId} FOR NO KEY UPDATE`;
  await tx.$queryRaw`SELECT id FROM "TicketType" WHERE "eventId" = ${eventId} ORDER BY id FOR UPDATE`;
}
export const revOf = (value: unknown) => createHash("sha256").update(JSON.stringify(value) ?? "").digest("hex").slice(0, 32);
type Structured = { seatMap: unknown; zones: { id: string; name: string; color: string; capacity: number }[]; ticketTypes: { id: string; name: string; priceVnd: number; total: number; zoneId: string | null; seatRows: number | null; seatsPerRow: number | null }[] };
/** Dấu phiên bản của khu, loại vé và sơ đồ. Không gồm số vé đã bán, nên bán vé không làm đổi phiên bản. */
export const structureRev = (e: Structured) => revOf([
  e.zones.map((z) => [z.id, z.name, z.color, z.capacity]).sort(),
  e.ticketTypes.map((t) => [t.id, t.name, t.priceVnd, t.total, t.zoneId, t.seatRows, t.seatsPerRow]).sort(),
  e.seatMap ?? null,
]);
