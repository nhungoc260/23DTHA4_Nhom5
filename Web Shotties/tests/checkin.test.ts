// Cần PostgreSQL test (TEST_DATABASE_URL). Kiểm tra check-in đồng thời và phân công.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("check-in", () => {
  let prisma: any, checkInTicket: any; const tag = "c" + Date.now(); let eventId = "", otherEventId = "", staffId = "", ownerId = "";
  const ticket = async (ev: string) => (await prisma.ticket.create({ data: { code: "TK" + Math.random().toString(36).slice(2, 10).toUpperCase(), qrToken: crypto.randomUUID(), eventId: ev, bookingId: bookingId } })).id;
  let bookingId = "";
  beforeAll(async () => {
    process.env.DATABASE_URL = url!; ({ prisma } = await import("@/lib/prisma")); ({ checkInTicket } = await import("@/lib/checkin"));
    const mk = async (slug: string) => (await prisma.event.create({ data: { slug, title: slug, city: "HCM", startsAt: new Date(Date.now() + 864e5), status: "PUBLISHED" } })).id;
    eventId = await mk(tag + "a"); otherEventId = await mk(tag + "b");
    staffId = (await prisma.user.create({ data: { email: tag + "-s@test.local", name: "S", role: "STAFF" } })).id; ownerId = (await prisma.user.create({ data: { email: tag + "-o@test.local", name: "O" } })).id;
    await prisma.staffAssignment.create({ data: { eventId, userId: staffId } });
    const tt = await prisma.ticketType.create({ data: { eventId, name: "GA", priceVnd: 1, total: 10 } });
    bookingId = (await prisma.booking.create({ data: { code: tag, userId: ownerId, ticketTypeId: tt.id, quantity: 1, totalVnd: 1, expiresAt: new Date(), status: "CONFIRMED" } })).id;
  });
  afterAll(async () => {
    await prisma.checkIn.deleteMany({ where: { staffId } }); await prisma.ticket.deleteMany({ where: { bookingId } }); await prisma.booking.deleteMany({ where: { id: bookingId } });
    await prisma.staffAssignment.deleteMany({ where: { userId: staffId } }); await prisma.ticketType.deleteMany({ where: { eventId } });
    await prisma.event.deleteMany({ where: { id: { in: [eventId, otherEventId] } } }); await prisma.user.deleteMany({ where: { id: { in: [staffId, ownerId] } } }); await prisma.$disconnect();
  });
  it("5 thiết bị quét cùng một vé: chỉ một lần thành công", async () => {
    const id = await ticket(eventId); const t = await prisma.ticket.findUnique({ where: { id } });
    const r = await Promise.all(Array.from({ length: 5 }, () => checkInTicket(t.qrToken, { id: staffId, role: "STAFF" })));
    expect(r.filter((x: any) => x.ok).length).toBe(1);
  });
  it("vé đã dùng bị từ chối khi quét lại", async () => {
    const t = await prisma.ticket.findUnique({ where: { id: await ticket(eventId) } });
    expect((await checkInTicket(t.code, { id: staffId, role: "STAFF" })).ok).toBe(true); expect((await checkInTicket(t.code, { id: staffId, role: "STAFF" })).ok).toBe(false);
  });
  it("vé của sự kiện không được phân công bị từ chối, vé không tồn tại bị từ chối", async () => {
    const t = await prisma.ticket.findUnique({ where: { id: await ticket(otherEventId) } });
    expect((await checkInTicket(t.code, { id: staffId, role: "STAFF" })).ok).toBe(false); expect((await checkInTicket("TKKHONGCO", { id: staffId, role: "STAFF" })).ok).toBe(false);
  });
});
