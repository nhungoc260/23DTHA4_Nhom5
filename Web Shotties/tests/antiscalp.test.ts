// Chống đầu cơ: một tài khoản bắn nhiều yêu cầu cùng lúc không được vượt giới hạn. Cần TEST_DATABASE_URL.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("giới hạn mua khi gửi đồng thời", () => {
  const tag = "as" + Date.now(); let prisma: any, createBooking: any, eventId = "", userId = "";
  const type = async (maxPerUser: number) => (await prisma.ticketType.create({ data: { eventId, name: "T" + Math.random(), priceVnd: 1000, total: 100, maxPerUser } })).id;
  const burst = async (ids: string[]) => (await Promise.allSettled(ids.map((id) => createBooking(userId, id, 1)))).filter((r) => r.status === "fulfilled").length;
  beforeAll(async () => {
    process.env.DATABASE_URL = url!;
    ({ prisma } = await import("@/lib/prisma")); ({ createBooking } = await import("@/lib/booking"));
    eventId = (await prisma.event.create({ data: { slug: tag, title: "Chong dau co", city: "HCM", startsAt: new Date(Date.now() + 864e5), status: "PUBLISHED" } })).id;
    userId = (await prisma.user.create({ data: { email: tag + "@test.local", name: "T" } })).id;
  });
  const clear = async () => { await prisma.payment.deleteMany({ where: { booking: { userId } } }); await prisma.booking.deleteMany({ where: { userId } }); };
  afterAll(async () => { if (!prisma) return; await clear(); await prisma.ticketType.deleteMany({ where: { eventId } }); await prisma.event.delete({ where: { id: eventId } }); await prisma.user.delete({ where: { id: userId } }); await prisma.$disconnect(); });
  it("không vượt số vé tối đa mỗi tài khoản", async () => { await clear(); const id = await type(2); expect(await burst(Array(8).fill(id))).toBeLessThanOrEqual(2); });
  it("không quá 3 đơn chờ thanh toán mỗi sự kiện", async () => { await clear(); const ids = []; for (let i = 0; i < 8; i++) ids.push(await type(4)); expect(await burst(ids)).toBe(3); });
});
