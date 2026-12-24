// Hai thông báo thanh toán (IPN và trang quay về, hoặc hai cổng) đến cùng lúc: chỉ được phát vé một lần. Cần TEST_DATABASE_URL.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("chốt thanh toán đồng thời", () => {
  const tag = "cr" + Date.now(); let prisma: any, createBooking: any, confirmPayment: any, eventId = "", userId = "";
  beforeAll(async () => {
    process.env.DATABASE_URL = url!;
    ({ prisma } = await import("@/lib/prisma")); ({ createBooking } = await import("@/lib/booking")); ({ confirmPayment } = await import("@/lib/confirm"));
    eventId = (await prisma.event.create({ data: { slug: tag, title: "Chot dong thoi", city: "HCM", startsAt: new Date(Date.now() + 864e5), status: "PUBLISHED" } })).id;
    userId = (await prisma.user.create({ data: { email: tag + "@test.local", name: "T" } })).id;
  });
  const clear = async () => { await prisma.auditLog.deleteMany({ where: { actorId: "system" } }); await prisma.ticket.deleteMany({ where: { eventId } }); await prisma.notification.deleteMany({ where: { userId } }); await prisma.payment.deleteMany({ where: { booking: { userId } } }); await prisma.booking.deleteMany({ where: { userId } }); };
  afterAll(async () => { if (!prisma) return; await clear(); await prisma.ticketType.deleteMany({ where: { eventId } }); await prisma.event.delete({ where: { id: eventId } }); await prisma.user.delete({ where: { id: userId } }); await prisma.$disconnect(); });
  const make = async () => { await clear(); const t = await prisma.ticketType.create({ data: { eventId, name: "R" + Math.random(), priceVnd: 1000, total: 10 } }); return { t, b: await createBooking(userId, t.id, 2) }; };
  const state = async (ttId: string, bId: string) => ({ tickets: await prisma.ticket.count({ where: { bookingId: bId } }), tt: await prisma.ticketType.findUnique({ where: { id: ttId }, select: { sold: true, held: true } }) });
  it("cùng một mã giao dịch gửi đồng thời", async () => {
    const { t, b } = await make();
    await Promise.allSettled(Array.from({ length: 6 }, () => confirmPayment(b.code, tag + "-same", b.totalVnd)));
    expect(await state(t.id, b.id)).toEqual({ tickets: 2, tt: { sold: 2, held: 0 } });
  });
  it("hai cổng khác nhau cùng báo: một lần phát vé, giao dịch thừa được ghi lại để hoàn tiền", async () => {
    const { t, b } = await make();
    await Promise.allSettled(["a", "b"].map((x) => confirmPayment(b.code, tag + "-two-" + x, b.totalVnd)));
    expect(await state(t.id, b.id)).toEqual({ tickets: 2, tt: { sold: 2, held: 0 } });
    expect(await prisma.auditLog.count({ where: { action: "PAYMENT_DUPLICATE" } })).toBe(1);
    const p = await prisma.payment.findUnique({ where: { bookingId: b.id } }); expect(p.status).toBe("SUCCESS"); expect(p.note).toContain("Giao dịch thừa");
  });
});
