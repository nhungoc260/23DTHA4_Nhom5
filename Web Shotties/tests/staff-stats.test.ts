// Cần PostgreSQL test (TEST_DATABASE_URL). Số liệu soát vé và phạm vi được xem.
import { beforeAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("thống kê vé cho nhân viên", () => {
  let prisma: any, staffStats: any, checkInTicket: any; const tag = "ss" + Date.now(); let mineId = "", otherId = ""; let staff: any, mate: any, idle: any;
  beforeAll(async () => {
    process.env.DATABASE_URL = url!; ({ prisma } = await import("@/lib/prisma")); ({ staffStats } = await import("@/lib/staffStats")); ({ checkInTicket } = await import("@/lib/checkin"));
    const user = (n: string, role: string) => prisma.user.create({ data: { email: `${tag}-${n}@test.local`, name: n, role } });
    staff = await user("s", "STAFF"); mate = await user("m", "STAFF"); idle = await user("i", "STAFF"); const owner = await user("o", "CUSTOMER");
    const make = async (slug: string, zones: [string, string[]][]) => {
      const e = await prisma.event.create({ data: { slug, title: slug, city: "HCM", startsAt: new Date(Date.now() + 864e5), status: "PUBLISHED" } });
      for (const [name, statuses] of zones) {
        const tt = await prisma.ticketType.create({ data: { eventId: e.id, name, priceVnd: 1000, total: 100 } });
        const b = await prisma.booking.create({ data: { code: slug + name, userId: owner.id, ticketTypeId: tt.id, quantity: statuses.length || 1, totalVnd: 1, expiresAt: new Date(), status: "CONFIRMED" } });
        for (const [i, status] of statuses.entries()) await prisma.ticket.create({ data: { code: `${slug}${name}${i}`.toUpperCase(), qrToken: crypto.randomUUID(), eventId: e.id, bookingId: b.id, status } });
      }
      return e.id;
    };
    mineId = await make(tag + "a", [["VIP", ["VALID", "VALID", "VALID", "CANCELLED"]], ["GA", ["VALID", "VALID", "REFUNDED"]], ["TRONG", []]]);
    otherId = await make(tag + "b", [["VIP", ["VALID", "VALID"]]]);
    for (const u of [staff, mate]) await prisma.staffAssignment.create({ data: { eventId: mineId, userId: u.id } });
    const code = (s: string) => (tag + s).toUpperCase();
    await checkInTicket(code("aVIP0"), staff); await checkInTicket(code("aVIP0"), staff); // một lần vào, một lần dùng lại
    await checkInTicket(code("aGA0"), mate);                                            // đồng đội quét
    await checkInTicket(code("aVIP3"), staff);                                          // vé đã hủy
    await checkInTicket(code("bVIP0"), staff); await checkInTicket("KHONGCO123", staff); // sai sự kiện, mã không tồn tại
  });
  it("tổng, đã vào, chưa vào, đã hủy đúng; chỉ gồm sự kiện được phân công", async () => {
    const d = await staffStats(staff);
    expect(d.events.map((e: any) => e.id)).toEqual([mineId]);
    expect(d.summary).toEqual({ total: 5, checkedIn: 2, remaining: 3, cancelled: 2, rejected: 2 });
    const zone = Object.fromEntries(d.zones.map((z: any) => [z.zone, [z.total, z.checkedIn, z.cancelled]]));
    expect(zone).toEqual({ VIP: [3, 1, 1], GA: [2, 1, 1], TRONG: [0, 0, 0] });
    expect(d.hours.reduce((n: number, h: any) => n + h.value, 0)).toBe(2);
  });
  it("lượt quét của tôi không tính lượt của đồng đội; lọc theo sự kiện thì bỏ lượt ngoài sự kiện đó", async () => {
    expect((await staffStats(staff)).myScans).toEqual({ OK: 1, ALREADY_USED: 1, CANCELLED: 1, WRONG_EVENT: 1, NOT_FOUND: 1 });
    expect((await staffStats(staff, mineId)).myScans).toEqual({ OK: 1, ALREADY_USED: 1, CANCELLED: 1 });
    expect((await staffStats(mate)).myScans).toEqual({ OK: 1 });
  });
  it("đổi eventId sang sự kiện không được phân công thì không thấy gì", async () => {
    const d = await staffStats(staff, otherId);
    expect(d.events).toEqual([]); expect(d.zones).toEqual([]); expect(d.summary.total).toBe(0); expect(d.options.map((o: any) => o.id)).toEqual([mineId]);
    expect((await staffStats(idle)).options).toEqual([]); expect((await staffStats(idle)).summary.total).toBe(0);
  });
  it("Admin xem được mọi sự kiện, kết quả không chứa tiền hay thông tin người mua", async () => {
    const d = await staffStats({ id: idle.id, role: "ADMIN" });
    expect(d.events.map((e: any) => e.id)).toEqual(expect.arrayContaining([mineId, otherId]));
    expect(JSON.stringify(d)).not.toMatch(/priceVnd|totalVnd|amount|revenue|email|userId/i);
  });
});
