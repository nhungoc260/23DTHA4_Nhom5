// Cần PostgreSQL test (TEST_DATABASE_URL): hủy sự kiện và giờ bán.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("hủy sự kiện và giờ bán", () => {
  let prisma: any, createBooking: any, confirmPayment: any, cancelEvent: any, refundPayment: any, manualConfirm: any, checkInTicket: any;
  const tag = "e" + Date.now(); const users: string[] = [], events: string[] = []; let adminId = "";
  const user = async () => { const u = await prisma.user.create({ data: { email: `${tag}-${users.length}@test.local`, name: "T" } }); users.push(u.id); return u.id; };
  const event = async (o: object = {}) => { const e = await prisma.event.create({ data: { slug: tag + events.length, title: "Sự kiện " + events.length, city: "HCM", startsAt: new Date(Date.now() + 10 * 864e5), status: "PUBLISHED", ...o } }); events.push(e.id); return e.id; };
  const type = async (eventId: string) => (await prisma.ticketType.create({ data: { eventId, name: "GA", priceVnd: 100000, total: 10 } })).id;
  beforeAll(async () => {
    process.env.DATABASE_URL = url!; ({ prisma } = await import("@/lib/prisma")); ({ createBooking } = await import("@/lib/booking")); ({ confirmPayment } = await import("@/lib/confirm"));
    ({ cancelEvent } = await import("@/lib/eventOps")); ({ refundPayment, manualConfirm } = await import("@/lib/paymentsAdmin")); ({ checkInTicket } = await import("@/lib/checkin")); adminId = await user();
  });
  afterAll(async () => {
    await prisma.checkIn.deleteMany({ where: { staffId: adminId } }); await prisma.ticket.deleteMany({ where: { eventId: { in: events } } }); await prisma.notification.deleteMany({ where: { userId: { in: users } } }); await prisma.auditLog.deleteMany({ where: { actorId: adminId } });
    await prisma.payment.deleteMany({ where: { booking: { userId: { in: users } } } }); await prisma.booking.deleteMany({ where: { userId: { in: users } } }); await prisma.ticketType.deleteMany({ where: { eventId: { in: events } } }); await prisma.event.deleteMany({ where: { id: { in: events } } }); await prisma.user.deleteMany({ where: { id: { in: users } } }); await prisma.$disconnect();
  });
  it("hủy sự kiện: đơn chờ hết hạn và trả kho, vé hợp lệ thành CANCELLED, người mua được thông báo, không check-in được", async () => {
    const ev = await event(), tt = await type(ev), buyer = await user(), a = await createBooking(buyer, tt, 2); await confirmPayment(a.code, "C1" + tag, 200000);
    const b = await createBooking(await user(), tt, 1); const c = await createBooking(await user(), tt, 1); await confirmPayment(c.code, "C3" + tag, 50000); // c: sai số tiền -> cần kiểm tra
    expect(await cancelEvent(ev, adminId, "nghệ sĩ hủy show")).toBe("cancelled");
    const e = await prisma.event.findUnique({ where: { id: ev } }); expect(e.status).toBe("CANCELLED"); expect(e.cancelReason).toBe("nghệ sĩ hủy show");
    expect((await prisma.booking.findUnique({ where: { id: b.id } })).status).toBe("EXPIRED"); const r = await prisma.ticketType.findUnique({ where: { id: tt } }); expect(r.held).toBe(0); expect(r.sold).toBe(2);
    const t = await prisma.ticket.findFirst({ where: { bookingId: a.id } }); expect(t.status).toBe("CANCELLED"); expect((await checkInTicket(t.code, { id: adminId, role: "ADMIN" })).ok).toBe(false);
    expect(await prisma.notification.count({ where: { userId: buyer, title: "Sự kiện bị hủy" } })).toBe(1);
    expect(await manualConfirm((await prisma.payment.findUnique({ where: { bookingId: c.id } })).id, adminId, "thử")).toBe("invalid"); // sự kiện đã hủy: không xác nhận thủ công
    expect(await cancelEvent(ev, adminId, "lần hai")).toBe("invalid");
    const pay = await prisma.payment.findUnique({ where: { bookingId: a.id } }); expect(await refundPayment(pay.id, adminId, "sự kiện hủy")).toBe("refunded");
    expect((await prisma.ticket.findFirst({ where: { bookingId: a.id } })).status).toBe("REFUNDED"); expect((await prisma.ticketType.findUnique({ where: { id: tt } })).sold).toBe(0);
  });
  it("hết thời gian bán hoặc chưa đến giờ mở bán thì không đặt được vé", async () => {
    const ended = await event({ saleEndsAt: new Date(Date.now() - 1000) }), soon = await event({ saleStartsAt: new Date(Date.now() + 3600e3) });
    await expect(createBooking(await user(), await type(ended), 1)).rejects.toThrow("Đã hết thời gian bán vé"); await expect(createBooking(await user(), await type(soon), 1)).rejects.toThrow("Chưa đến giờ mở bán");
  });
  it("không hủy được sự kiện đã hoàn thành hoặc đã hủy", async () => { const done = await event({ status: "COMPLETED" }); expect(await cancelEvent(done, adminId, "x")).toBe("invalid"); });
});
