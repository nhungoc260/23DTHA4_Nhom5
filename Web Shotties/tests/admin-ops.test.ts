// Cần PostgreSQL test (TEST_DATABASE_URL). Kiểm tra xác nhận thủ công, hoàn tiền, cài đặt và nhắc sự kiện.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("vận hành Admin", () => {
  let prisma: any, createBooking: any, confirmPayment: any, expireOverdue: any, manualConfirm: any, refundPayment: any, checkInTicket: any, remind: any;
  const tag = "a" + Date.now(); let eventId = "", adminId = ""; const users: string[] = [], eventIds: string[] = [];
  const user = async (role = "CUSTOMER") => { const u = await prisma.user.create({ data: { email: `${tag}-${users.length}@test.local`, name: "T", role } }); users.push(u.id); return u.id; };
  const type = async (total: number, price = 100000) => (await prisma.ticketType.create({ data: { eventId, name: "G" + Math.random(), priceVnd: price, total } })).id;
  const row = (id: string) => prisma.ticketType.findUnique({ where: { id } });
  const pay = (bookingId: string) => prisma.payment.findUnique({ where: { bookingId } });
  beforeAll(async () => {
    process.env.DATABASE_URL = url!; process.env.CRON_SECRET = "s3";
    ({ prisma } = await import("@/lib/prisma")); ({ createBooking, expireOverdue } = await import("@/lib/booking")); ({ confirmPayment } = await import("@/lib/confirm"));
    ({ manualConfirm, refundPayment } = await import("@/lib/paymentsAdmin")); ({ checkInTicket } = await import("@/lib/checkin")); ({ POST: remind } = await import("@/app/api/cron/remind/route"));
    eventId = (await prisma.event.create({ data: { slug: tag, title: "Admin test", city: "HCM", startsAt: new Date(Date.now() + 10 * 864e5), status: "PUBLISHED" } })).id; eventIds.push(eventId); adminId = await user("ADMIN");
  });
  afterAll(async () => {
    await prisma.systemSetting.deleteMany({}); await prisma.checkIn.deleteMany({ where: { staffId: adminId } }); await prisma.ticket.deleteMany({ where: { eventId: { in: eventIds } } });
    await prisma.notification.deleteMany({ where: { userId: { in: users } } }); await prisma.auditLog.deleteMany({ where: { actorId: adminId } }); await prisma.staffAssignment.deleteMany({ where: { eventId: { in: eventIds } } });
    await prisma.payment.deleteMany({ where: { booking: { userId: { in: users } } } }); await prisma.booking.deleteMany({ where: { userId: { in: users } } });
    await prisma.ticketType.deleteMany({ where: { eventId: { in: eventIds } } }); await prisma.event.deleteMany({ where: { id: { in: eventIds } } }); await prisma.user.deleteMany({ where: { id: { in: users } } }); await prisma.$disconnect();
  });
  it("xác nhận thủ công giao dịch sai số tiền: phát hành vé, chuyển giữ -> bán, ghi nhật ký", async () => {
    const tt = await type(10); const b = await createBooking(await user(), tt, 2);
    expect(await confirmPayment(b.code, "M1" + tag, 50000)).toBe("needs_review");
    const p = await pay(b.id); expect(await manualConfirm(p.id, adminId, "đã đối chiếu sao kê")).toBe("confirmed");
    expect(await prisma.ticket.count({ where: { bookingId: b.id } })).toBe(2); const r = await row(tt); expect(r.sold).toBe(2); expect(r.held).toBe(0);
    expect(await prisma.auditLog.count({ where: { actorId: adminId, action: "PAYMENT_MANUAL_CONFIRM", entityId: p.id } })).toBe(1);
    expect(await manualConfirm(p.id, adminId, "lần hai")).toBe("invalid");
  });
  it("đơn đã hết hạn nhưng tiền đến muộn: xác nhận được nếu còn vé", async () => {
    const tt = await type(3); const b = await createBooking(await user(), tt, 1);
    await prisma.booking.update({ where: { id: b.id }, data: { expiresAt: new Date(Date.now() - 1000) } }); await expireOverdue();
    expect(await confirmPayment(b.code, "M2" + tag, 100000)).toBe("needs_review");
    expect(await manualConfirm((await pay(b.id)).id, adminId, "khách chuyển muộn")).toBe("confirmed"); const r = await row(tt); expect(r.sold).toBe(1); expect(r.held).toBe(0);
  });
  it("đơn hết hạn, vé đã bán hết cho người khác: không xác nhận, không phát hành vé", async () => {
    const tt = await type(2); const a = await createBooking(await user(), tt, 2);
    await prisma.booking.update({ where: { id: a.id }, data: { expiresAt: new Date(Date.now() - 1000) } }); await expireOverdue();
    await createBooking(await user(), tt, 2); // người khác giữ hết 2 vé
    expect(await confirmPayment(a.code, "M3" + tag, 200000)).toBe("needs_review");
    expect(await manualConfirm((await pay(a.id)).id, adminId, "thử")).toBe("no_stock"); expect(await prisma.ticket.count({ where: { bookingId: a.id } })).toBe(0);
  });
  it("hoàn tiền: vé REFUNDED, trả tồn kho, không check-in được, không hoàn hai lần", async () => {
    const tt = await type(5); const b = await createBooking(await user(), tt, 2); await confirmPayment(b.code, "R1" + tag, 200000); const p = await pay(b.id);
    expect(await refundPayment(p.id, adminId, "khách yêu cầu")).toBe("refunded");
    expect((await prisma.booking.findUnique({ where: { id: b.id } })).status).toBe("REFUNDED"); expect((await row(tt)).sold).toBe(0);
    const t = await prisma.ticket.findFirst({ where: { bookingId: b.id } }); expect(t.status).toBe("REFUNDED");
    expect((await checkInTicket(t.code, { id: adminId, role: "ADMIN" })).ok).toBe(false); expect(await refundPayment(p.id, adminId, "lần hai")).toBe("invalid");
  });
  it("không hoàn tiền khi đã có vé check-in", async () => {
    const tt = await type(5); const b = await createBooking(await user(), tt, 2); await confirmPayment(b.code, "R2" + tag, 200000);
    const t = await prisma.ticket.findFirst({ where: { bookingId: b.id } }); expect((await checkInTicket(t.code, { id: adminId, role: "ADMIN" })).ok).toBe(true);
    expect(await refundPayment((await pay(b.id)).id, adminId, "thử")).toBe("used");
    expect((await prisma.booking.findUnique({ where: { id: b.id } })).status).toBe("CONFIRMED"); expect(await prisma.ticket.count({ where: { bookingId: b.id, status: "REFUNDED" } })).toBe(0);
  });
  it("cài đặt: phí dịch vụ và thời gian giữ vé áp dụng cho đơn mới", async () => {
    await prisma.systemSetting.createMany({ data: [{ key: "holdMinutes", value: "5" }, { key: "serviceFeePercent", value: "10" }] });
    const b = await createBooking(await user(), await type(5, 100000), 2); expect(b.totalVnd).toBe(220000);
    const mins = (b.expiresAt.getTime() - Date.now()) / 60000; expect(mins).toBeGreaterThan(4); expect(mins).toBeLessThan(5.1);
    await prisma.systemSetting.deleteMany({});
  });
  it("nhắc sự kiện: chỉ một lần, gửi cho người giữ vé và Staff, cần secret", async () => {
    const ev = await prisma.event.create({ data: { slug: tag + "r", title: "Sắp diễn ra", city: "HCM", startsAt: new Date(Date.now() + 2 * 3600e3), status: "PUBLISHED" } }); eventIds.push(ev.id);
    const tt = (await prisma.ticketType.create({ data: { eventId: ev.id, name: "GA", priceVnd: 1, total: 5 } })).id; const buyer = await user(), staff = await user("STAFF");
    const b = await prisma.booking.create({ data: { code: "SHT" + tag.slice(-5), userId: buyer, ticketTypeId: tt, quantity: 2, totalVnd: 2, expiresAt: new Date(), status: "CONFIRMED" } });
    await prisma.ticket.createMany({ data: [0, 1].map((i) => ({ code: `TKR${i}${tag.slice(-6)}`, qrToken: crypto.randomUUID(), bookingId: b.id, eventId: ev.id })) }); await prisma.staffAssignment.create({ data: { eventId: ev.id, userId: staff } });
    const call = (s?: string) => remind(new Request("http://x/api/cron/remind", { method: "POST", headers: s ? { "x-cron-secret": s } : {} }));
    expect((await call()).status).toBe(401); expect((await call("sai")).status).toBe(401);
    const r1 = await (await call("s3")).json(); expect(r1.notified).toBeGreaterThanOrEqual(2);
    expect(await prisma.notification.count({ where: { userId: buyer, title: "Sự kiện sắp diễn ra" } })).toBe(1); expect(await prisma.notification.count({ where: { userId: staff, title: "Sự kiện sắp diễn ra" } })).toBe(1);
    const r2 = await (await call("s3")).json(); expect(r2.notified).toBe(0);
  });
});
