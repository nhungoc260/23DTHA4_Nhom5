import { prisma } from "./prisma";
/** Hủy sự kiện: đơn đang giữ chỗ hết hạn và trả kho, vé hợp lệ chuyển CANCELLED, thông báo người giữ vé. Tiền đã thu xử lý bằng chức năng hoàn tiền ở trang Thanh toán. */
export async function cancelEvent(eventId: string, actorId: string, reason: string) {
  return prisma.$transaction(async (tx) => {
    const n = await tx.event.updateMany({ where: { id: eventId, status: { in: ["PENDING_APPROVAL", "APPROVED", "PUBLISHED"] } }, data: { status: "CANCELLED", cancelReason: reason } });
    if (n.count === 0) return "invalid" as const;
    const ev = await tx.event.findUniqueOrThrow({ where: { id: eventId } });
    // Khóa TẤT CẢ đơn đang giữ chỗ trước khi đụng tới loại vé (cùng thứ tự với chốt thanh toán: đơn trước, loại vé sau).
    // Đơn vừa được thanh toán hoặc vừa hết hạn trong lúc chờ khóa sẽ tự rời danh sách, nên không bị trả kho hai lần.
    const pending = await tx.$queryRaw<{ id: string }[]>`SELECT b.id FROM "Booking" b WHERE b.status = 'PENDING' AND b."ticketTypeId" IN (SELECT id FROM "TicketType" WHERE "eventId" = ${eventId}) ORDER BY b.id FOR UPDATE OF b`;
    for (const b of await tx.booking.findMany({ where: { id: { in: pending.map((x) => x.id) } }, orderBy: { ticketTypeId: "asc" } })) {
      await tx.booking.update({ where: { id: b.id }, data: { status: "EXPIRED" } }); await tx.ticketType.update({ where: { id: b.ticketTypeId }, data: { held: { decrement: b.quantity } } });
      await tx.payment.updateMany({ where: { bookingId: b.id, status: { in: ["PENDING", "FAILED"] } }, data: { status: "EXPIRED" } });
    }
    await tx.ticket.updateMany({ where: { eventId, status: "VALID" }, data: { status: "CANCELLED" } });
    const holders = await tx.booking.findMany({ where: { status: "CONFIRMED", ticketType: { eventId } }, select: { userId: true }, distinct: ["userId"] });
    await tx.notification.createMany({ data: holders.map((h) => ({ userId: h.userId, title: "Sự kiện bị hủy", body: `${ev.title} đã bị hủy. Vé của bạn không còn hiệu lực. Vui lòng liên hệ hỗ trợ kèm mã đơn để được xử lý hoàn tiền. Lý do: ${reason}` })) });
    await tx.auditLog.create({ data: { actorId, action: "EVENT_CANCEL", entity: "Event", entityId: eventId, detail: reason } });
    return "cancelled" as const;
  });
}
