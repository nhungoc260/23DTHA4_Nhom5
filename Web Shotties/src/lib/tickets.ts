import type { Prisma } from "@prisma/client";
const newTicketCode = () => "TK" + crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase();
/** Khóa dòng đơn hàng đến hết giao dịch: mọi việc đổi trạng thái đơn (chốt tiền, xác nhận thủ công) chạy lần lượt. */
export const lockBooking = (tx: Prisma.TransactionClient, bookingId: string) => tx.$queryRaw`SELECT id FROM "Booking" WHERE id = ${bookingId} FOR UPDATE`;
/** Ghế đơn còn đang sở hữu, theo thứ tự hàng rồi số. Khóa dòng để người khác không lấy ghế giữa chừng. */
export async function ownedSeats(tx: Prisma.TransactionClient, bookingId: string) {
  return tx.$queryRaw<{ label: string }[]>`SELECT label FROM "Seat" WHERE "bookingId" = ${bookingId} ORDER BY "row", "number" FOR UPDATE`;
}
export async function issueTickets(tx: Prisma.TransactionClient, bookingId: string, eventId: string, quantity: number, seats: { label: string }[]) {
  await tx.ticket.createMany({ data: Array.from({ length: quantity }, (_, i) => ({
    code: newTicketCode(), qrToken: crypto.randomUUID() + crypto.randomUUID(), bookingId, eventId, seatLabel: seats[i]?.label ?? null })) });
}
/** Ghi chú giao dịch chỉ được nối thêm, không ghi đè. */
export const addNote = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(" · ");
