// Cần PostgreSQL riêng cho test: đặt TEST_DATABASE_URL (đã chạy `prisma db push`). Không có biến này thì bỏ qua.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("nghiệp vụ quan trọng", () => {
  let prisma: any, createBooking: any, confirmPayment: any, expireOverdue: any;
  const tag = "t" + Date.now(); let eventId = ""; const users: string[] = [];
  const user = async () => { const u = await prisma.user.create({ data: { email: `${tag}-${users.length}@test.local`, name: "Test" } }); users.push(u.id); return u.id; };
  const type = async (total: number) => (await prisma.ticketType.create({ data: { eventId, name: "GA" + Math.random(), priceVnd: 100000, total } })).id;
  beforeAll(async () => {
    process.env.DATABASE_URL = url!;
    ({ prisma } = await import("@/lib/prisma")); ({ createBooking, expireOverdue } = await import("@/lib/booking")); ({ confirmPayment } = await import("@/lib/confirm"));
    eventId = (await prisma.event.create({ data: { slug: tag, title: "Test", city: "HCM", startsAt: new Date(Date.now() + 864e5), status: "PUBLISHED" } })).id;
  });
  afterAll(async () => {
    await prisma.ticket.deleteMany({ where: { eventId } }); await prisma.notification.deleteMany({ where: { userId: { in: users } } });
    await prisma.payment.deleteMany({ where: { booking: { userId: { in: users } } } }); await prisma.booking.deleteMany({ where: { userId: { in: users } } });
    await prisma.ticketType.deleteMany({ where: { eventId } }); await prisma.event.delete({ where: { id: eventId } }); await prisma.user.deleteMany({ where: { id: { in: users } } }); await prisma.$disconnect();
  });
  it("20 người đặt đồng thời, chỉ còn 5 vé: không oversell", async () => {
    const tt = await type(5); const ids: string[] = []; for (let i = 0; i < 20; i++) ids.push(await user());
    const r = await Promise.allSettled(ids.map((id) => createBooking(id, tt, 1)));
    expect(r.filter((x) => x.status === "fulfilled").length).toBe(5);
    const row = await prisma.ticketType.findUnique({ where: { id: tt } }); expect(row.held).toBe(5); expect(row.sold).toBe(0);
  });
  it("webhook gọi lặp không tạo vé trùng", async () => {
    const tt = await type(10); const b = await createBooking(await user(), tt, 2);
    expect(await confirmPayment(b.code, "TX-" + tag, 200000)).toBe("confirmed"); expect(await confirmPayment(b.code, "TX-" + tag, 200000)).toBe("already");
    expect(await prisma.ticket.count({ where: { bookingId: b.id } })).toBe(2);
    const row = await prisma.ticketType.findUnique({ where: { id: tt } }); expect(row.sold).toBe(2); expect(row.held).toBe(0);
  });
  it("sai số tiền: cần kiểm tra thủ công, không phát hành vé", async () => {
    const b = await createBooking(await user(), await type(10), 1);
    expect(await confirmPayment(b.code, "TX2-" + tag, 50000)).toBe("needs_review");
    expect(await prisma.ticket.count({ where: { bookingId: b.id } })).toBe(0);
    expect((await prisma.payment.findUnique({ where: { bookingId: b.id } })).status).toBe("NEEDS_REVIEW");
  });
  it("booking hết hạn trả lại tồn kho, tiền đến muộn không phát hành vé", async () => {
    const tt = await type(3); const b = await createBooking(await user(), tt, 2);
    await prisma.booking.update({ where: { id: b.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await expireOverdue();
    expect((await prisma.booking.findUnique({ where: { id: b.id } })).status).toBe("EXPIRED"); expect((await prisma.ticketType.findUnique({ where: { id: tt } })).held).toBe(0);
    expect(await confirmPayment(b.code, "TX3-" + tag, 200000)).toBe("needs_review"); expect(await prisma.ticket.count({ where: { bookingId: b.id } })).toBe(0);
  });
});
