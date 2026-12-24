import { prisma } from "./prisma";
import { addNote, issueTickets, lockBooking, ownedSeats } from "./tickets";
/** Admin xác nhận thủ công giao dịch NEEDS_REVIEW (đã kiểm tra sao kê). Nếu đơn đã hết hạn thì phải còn vé thật sự. */
export async function manualConfirm(paymentId: string, actorId: string, reason: string) {
  return run(paymentId, actorId, reason).catch((e) => { if (e instanceof SeatsLost) return "no_stock" as const; throw e; });
}
class SeatsLost extends Error {}
async function run(paymentId: string, actorId: string, reason: string) {
  return prisma.$transaction(async (tx) => {
    const ref = await tx.payment.findUnique({ where: { id: paymentId }, select: { bookingId: true } });
    if (!ref) return "invalid" as const;
    await lockBooking(tx, ref.bookingId);
    const p = await tx.payment.findUnique({ where: { id: paymentId }, include: { booking: { include: { ticketType: { include: { event: true } } } } } });
    if (!p || p.status !== "NEEDS_REVIEW" || p.booking.ticketType.event.status === "CANCELLED") return "invalid" as const;
    const b = p.booking;
    if (b.status !== "PENDING" && b.status !== "EXPIRED") return "invalid" as const;
    const seated = !!b.ticketType.seatRows;
    if (b.status === "PENDING") await tx.ticketType.update({ where: { id: b.ticketTypeId }, data: { held: { decrement: b.quantity }, sold: { increment: b.quantity } } });
    else { const n = await tx.$executeRaw`UPDATE "TicketType" SET sold = sold + ${b.quantity} WHERE id = ${b.ticketTypeId} AND total - sold - held >= ${b.quantity}`; if (n === 0) return "no_stock" as const; }
    const seats = seated ? await ownedSeats(tx, b.id) : [];
    if (seated && seats.length !== b.quantity) throw new SeatsLost();
    await tx.booking.update({ where: { id: b.id }, data: { status: "CONFIRMED" } });
    await tx.payment.update({ where: { id: p.id }, data: { status: "SUCCESS", note: addNote(p.note, `Xác nhận thủ công: ${reason}`) } });
    await issueTickets(tx, b.id, b.ticketType.eventId, b.quantity, seats);
    await tx.notification.create({ data: { userId: b.userId, title: "Thanh toán đã được xác nhận", body: `Đơn ${b.code} đã được xác nhận, vé có trong mục Vé của tôi.` } });
    await tx.auditLog.create({ data: { actorId, action: "PAYMENT_MANUAL_CONFIRM", entity: "Payment", entityId: p.id, detail: reason } });
    return "confirmed" as const;
  });
}
class Used extends Error {}
/** Đánh dấu hoàn tiền: vé chuyển REFUNDED, trả lại tồn kho. Hệ thống KHÔNG tự chuyển tiền; Admin tự hoàn tiền ngoài hệ thống. */
export async function refundPayment(paymentId: string, actorId: string, reason: string) {
  try {
    return await prisma.$transaction(async (tx) => {
      const ref = await tx.payment.findUnique({ where: { id: paymentId }, select: { bookingId: true } });
      if (!ref) return "invalid" as const;
      await lockBooking(tx, ref.bookingId);
      const p = await tx.payment.findUnique({ where: { id: paymentId }, include: { booking: true } });
      if (!p) return "invalid" as const;
      const done = async () => {
        await tx.booking.update({ where: { id: p.bookingId }, data: { status: "REFUNDED" } });
        await tx.payment.update({ where: { id: p.id }, data: { status: "REFUNDED", note: addNote(p.note, `Hoàn tiền: ${reason}`) } });
        await tx.notification.create({ data: { userId: p.booking.userId, title: "Đơn hàng được hoàn tiền", body: `Đơn ${p.booking.code} đã được hoàn tiền. Lý do: ${reason}` } });
        await tx.auditLog.create({ data: { actorId, action: "PAYMENT_REFUND", entity: "Payment", entityId: p.id, detail: reason } });
        return "refunded" as const;
      };
      if (p.status === "NEEDS_REVIEW" && p.booking.status !== "CONFIRMED" && p.booking.status !== "REFUNDED") {
        if (p.booking.status === "PENDING") await tx.ticketType.update({ where: { id: p.booking.ticketTypeId }, data: { held: { decrement: p.booking.quantity } } });
        return done();
      }
      if (p.status !== "SUCCESS" || p.booking.status !== "CONFIRMED") return "invalid" as const;
      const u = await tx.ticket.updateMany({ where: { bookingId: p.bookingId, status: { in: ["VALID", "CANCELLED"] } }, data: { status: "REFUNDED" } });
      if (u.count !== p.booking.quantity) throw new Used();
      await tx.ticketType.update({ where: { id: p.booking.ticketTypeId }, data: { sold: { decrement: p.booking.quantity } } });
      return done();
    });
  } catch (e) { if (e instanceof Used) return "used" as const; throw e; }
}
