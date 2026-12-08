import type { Prisma } from "@prisma/client";
export const MAX_ROWS = 26, MAX_PER_ROW = 40;
export const rowName = (row: number) => String.fromCharCode(65 + row);
export const seatLabel = (row: number, number: number) => rowName(row) + number;
/** Trạng thái đơn đang chiếm ghế. Đơn ở trạng thái khác (hết hạn, hủy, hoàn tiền) không còn giữ ghế. */
export const OCCUPYING = ["PENDING", "CONFIRMED"] as const;
export class SeatTaken extends Error { constructor(public labels: string[]) { super(`Ghế ${labels.join(", ")} vừa có người chọn. Vui lòng chọn ghế khác`); } }
export const seatRowsData = (ticketTypeId: string, rows: number, perRow: number) =>
  Array.from({ length: rows * perRow }, (_, i) => ({ ticketTypeId, row: Math.floor(i / perRow), number: (i % perRow) + 1, label: seatLabel(Math.floor(i / perRow), (i % perRow) + 1) }));
/** Gán ghế cho đơn vừa tạo, trong cùng giao dịch. Khóa dòng ghế rồi mới đọc trạng thái đơn đang giữ, nên hai người không thể lấy cùng một ghế. */
export async function claimSeats(tx: Prisma.TransactionClient, ticketTypeId: string, labels: string[], bookingId: string) {
  const found: string[] = [];
  for (const label of [...labels].sort()) {
    const r = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "Seat" WHERE "ticketTypeId" = ${ticketTypeId} AND label = ${label} FOR UPDATE`;
    if (r[0]) found.push(r[0].id);
  }
  if (found.length !== labels.length) throw new SeatTaken(labels);
  const busy = await tx.seat.findMany({ where: { id: { in: found }, booking: { status: { in: [...OCCUPYING] } } }, select: { label: true } });
  if (busy.length) throw new SeatTaken(busy.map((s) => s.label));
  await tx.seat.updateMany({ where: { id: { in: found } }, data: { bookingId } });
}
