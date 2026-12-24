import { prisma } from "./prisma";
import { addNote, issueTickets, lockBooking, ownedSeats } from "./tickets";
/** Chốt thanh toán: dùng chung cho webhook ngân hàng, các cổng thanh toán và Demo Payment. Idempotent, kể cả khi nhiều thông báo đến cùng lúc. */
export async function confirmPayment(code: string, txId: string, amountVnd: number) {
  return prisma.$transaction(async (tx) => {
    const found = await tx.booking.findUnique({ where: { code }, select: { id: true } });
    if (!found) return "unknown";
    await lockBooking(tx, found.id); // phải khóa TRƯỚC khi đọc trạng thái, nếu không hai thông báo cùng thấy PENDING và phát vé hai lần
    const b = await tx.booking.findUniqueOrThrow({ where: { id: found.id }, include: { payment: true, ticketType: { include: { event: true } } } });
    if (!b.payment) return "unknown";
    const payment = b.payment;
    // Mỗi giao dịch không phát được vé được ghi một lần vào nhật ký (không bao giờ bị sửa), nên Admin luôn đủ mã để đối soát và hoàn tiền.
    const detail = `${code}: giao dịch ${txId}, số tiền ${amountVnd}`;
    const seen = async () => !!(await tx.auditLog.findFirst({ where: { entity: "Payment", entityId: payment.id, detail: { startsWith: `${code}: giao dịch ${txId},` } } }));
    const record = (action: string) => tx.auditLog.create({ data: { actorId: "system", action, entity: "Payment", entityId: payment.id, detail } });
    if (b.status === "CONFIRMED" || b.status === "REFUNDED") {
      // Khách trả thêm lần nữa (ví dụ vừa chuyển khoản vừa trả ví): không phát thêm vé, không đổi trạng thái, chỉ ghi lại để hoàn tiền.
      if (payment.providerTxId !== txId && !(await seen())) {
        await tx.payment.update({ where: { id: payment.id }, data: { note: addNote(payment.note, `Giao dịch thừa ${txId} (${amountVnd}đ), cần hoàn tiền`) } });
        await record("PAYMENT_DUPLICATE");
      }
      return "already";
    }
    const cancelled = b.ticketType.event.status === "CANCELLED", late = b.expiresAt < new Date() || b.status !== "PENDING";
    if (amountVnd !== b.totalVnd || late || cancelled) {
      if (await seen()) return "needs_review"; // thông báo gửi lại: giữ nguyên bản ghi hiện có
      const why = cancelled ? "Sự kiện đã hủy, cần hoàn tiền" : b.status === "CANCELLED" ? "Đến sau khi đơn đã hủy" : late ? "Đến sau khi hết hạn" : `Sai số tiền: nhận ${amountVnd}, cần ${b.totalVnd}`;
      const earlier = payment.status === "NEEDS_REVIEW" && payment.providerTxId ? `Trước đó còn giao dịch ${payment.providerTxId} (${payment.note ?? ""})` : null;
      await tx.payment.update({ where: { id: payment.id }, data: { status: "NEEDS_REVIEW", providerTxId: txId, note: addNote(why, earlier) } });
      await record("PAYMENT_NEEDS_REVIEW");
      return "needs_review";
    }
    // Đơn được trả đủ sau một lần trả không hợp lệ: giữ mã giao dịch cũ để hoàn lại khoản đó.
    const old = payment.status === "NEEDS_REVIEW" && payment.providerTxId && payment.providerTxId !== txId ? `Cần hoàn tiền giao dịch ${payment.providerTxId} (${payment.note ?? ""})` : null;
    await tx.payment.update({ where: { id: b.payment.id }, data: { status: "SUCCESS", providerTxId: txId, ...(old ? { note: old } : {}) } });
    await tx.booking.update({ where: { id: b.id }, data: { status: "CONFIRMED" } });
    await tx.ticketType.update({ where: { id: b.ticketTypeId }, data: { sold: { increment: b.quantity }, held: { decrement: b.quantity } } });
    await issueTickets(tx, b.id, b.ticketType.eventId, b.quantity, await ownedSeats(tx, b.id));
    await tx.notification.create({ data: { userId: b.userId, title: "Thanh toán thành công", body: `Đơn ${b.code}: ${b.quantity} vé đã sẵn sàng trong mục Vé của tôi.` } });
    return "confirmed";
  });
}
