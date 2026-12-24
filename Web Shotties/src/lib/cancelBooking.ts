import { prisma } from "./prisma";
import { lockBooking } from "./tickets";
/** Khách tự hủy đơn đang giữ vé (chưa thanh toán). Chỉ chủ đơn, chỉ đơn PENDING.
 *  Ghế tự trống vì đơn không còn ở trạng thái chiếm chỗ. Tiền đến sau khi hủy được đưa vào mục cần kiểm tra (confirmPayment). */
export async function cancelBooking(code: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const found = await tx.booking.findUnique({ where: { code }, select: { id: true, userId: true } });
    if (!found || found.userId !== userId) return "not_found" as const;
    await lockBooking(tx, found.id); // chạy lần lượt với chốt tiền, hết hạn và hủy sự kiện, nên vé giữ chỉ được trả đúng một lần
    const b = await tx.booking.findUniqueOrThrow({ where: { id: found.id } });
    if (b.status !== "PENDING") return "not_pending" as const;
    // Tiền đã về nhưng cần kiểm tra (ví dụ chuyển sai số tiền): không cho hủy, để Admin còn xác nhận được đơn và giữ chỗ cho khách.
    if (await tx.payment.findFirst({ where: { bookingId: b.id, status: "NEEDS_REVIEW" }, select: { id: true } })) return "has_money" as const;
    await tx.booking.update({ where: { id: b.id }, data: { status: "CANCELLED" } });
    await tx.ticketType.update({ where: { id: b.ticketTypeId }, data: { held: { decrement: b.quantity } } });
    await tx.payment.updateMany({ where: { bookingId: b.id, status: { in: ["PENDING", "FAILED"] } }, data: { status: "EXPIRED", note: "Khách hủy giữ vé" } });
    return "cancelled" as const;
  });
}
