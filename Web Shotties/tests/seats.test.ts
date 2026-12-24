// Sơ đồ ghế: một ghế không bao giờ bán hai lần. Cần TEST_DATABASE_URL.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("sơ đồ ghế", () => {
  const tag = "st" + Date.now(); let prisma: any, lib: any, eventId = ""; const users: string[] = [];
  beforeAll(async () => {
    process.env.DATABASE_URL = url!;
    ({ prisma } = await import("@/lib/prisma"));
    lib = { ...(await import("@/lib/booking")), ...(await import("@/lib/confirm")), ...(await import("@/lib/paymentsAdmin")), ...(await import("@/lib/seats")), ...(await import("@/lib/eventInput")) };
    eventId = (await prisma.event.create({ data: { slug: tag, title: "So do ghe", city: "HCM", startsAt: new Date(Date.now() + 864e5), status: "PUBLISHED" } })).id;
    for (let i = 0; i < 10; i++) users.push((await prisma.user.create({ data: { email: `${tag}-${i}@test.local`, name: "U" + i } })).id);
  });
  const where = () => ({ booking: { userId: { in: users } } });
  async function clear() { await prisma.ticket.deleteMany({ where: { eventId } }); await prisma.seat.deleteMany({ where: { ticketType: { eventId } } }); await prisma.payment.deleteMany({ where: where() }); await prisma.notification.deleteMany({ where: { userId: { in: users } } }); await prisma.booking.deleteMany({ where: { userId: { in: users } } }); await prisma.ticketType.deleteMany({ where: { eventId } }); }
  afterAll(async () => { if (!prisma) return; await clear(); await prisma.auditLog.deleteMany({ where: { actorId: users[0] } }); await prisma.event.delete({ where: { id: eventId } }); await prisma.user.deleteMany({ where: { id: { in: users } } }); await prisma.$disconnect(); });
  async function seated(rows = 2, perRow = 5) {
    await clear(); const t = await prisma.ticketType.create({ data: { eventId, name: "G" + Math.random(), priceVnd: 1000, total: rows * perRow, seatRows: rows, seatsPerRow: perRow } });
    await prisma.seat.createMany({ data: lib.seatRowsData(t.id, rows, perRow) }); return t.id;
  }
  const book = (u: number, t: string, seats: string[]) => lib.createBooking(users[u], t, seats.length, undefined, seats);
  const held = async (t: string) => (await prisma.ticketType.findUnique({ where: { id: t } })).held;
  const expire = async (id: string) => { await prisma.booking.update({ where: { id }, data: { expiresAt: new Date(Date.now() - 1000) } }); await lib.expireOverdue(); };

  it("10 khách giành cùng một ghế cùng lúc: đúng một người được", async () => {
    const t = await seated(); const r = await Promise.allSettled(users.map((_, i) => book(i, t, ["A1"])));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1); expect(await held(t)).toBe(1);
    expect(await prisma.booking.count({ where: { ticketTypeId: t } })).toBe(1); // đơn thua bị hủy cả giao dịch
  });
  it("các nhóm ghế chồng nhau, chọn ngược thứ tự: không treo, không ghế nào thuộc hai đơn", async () => {
    const t = await seated(1, 6); const wants = [["A1", "A2"], ["A2", "A1"], ["A2", "A3"], ["A4", "A3"], ["A5", "A6"], ["A6", "A4"]];
    const r = await Promise.allSettled(wants.map((w, i) => book(i, t, w)));
    const got = r.flatMap((x, i) => (x.status === "fulfilled" ? wants[i] : []));
    expect(new Set(got).size).toBe(got.length); expect(await held(t)).toBe(got.length);
    for (const x of r) if (x.status === "rejected") expect(String(x.reason.message)).toMatch(/vừa có người chọn|Không đủ vé/);
  });
  it("từ chối khi thiếu ghế, trùng ghế, ghế không tồn tại; loại không sơ đồ từ chối ghế", async () => {
    const t = await seated();
    await expect(lib.createBooking(users[0], t, 2)).rejects.toThrow(/chọn đúng 2 ghế/);
    await expect(book(0, t, ["A1", "A1"])).rejects.toThrow(/chọn đúng/);
    await expect(book(0, t, ["Z9"])).rejects.toThrow(/Ghế Z9/);
    expect(await held(t)).toBe(0);
    const plain = (await prisma.ticketType.create({ data: { eventId, name: "P" + Math.random(), priceVnd: 1000, total: 5 } })).id;
    await expect(book(0, plain, ["A1"])).rejects.toThrow(/không chọn ghế/);
  });
  it("thanh toán xong: vé mang đúng số ghế và ghế vẫn bị chiếm", async () => {
    const t = await seated(); const b = await book(0, t, ["B2", "A3"]);
    expect(await lib.confirmPayment(b.code, tag + "-1", b.totalVnd)).toBe("confirmed");
    expect((await prisma.ticket.findMany({ where: { bookingId: b.id } })).map((x: any) => x.seatLabel).sort()).toEqual(["A3", "B2"]);
    await expect(book(1, t, ["A3"])).rejects.toThrow(/A3/);
  });
  it("đơn hết hạn hoặc hoàn tiền thì ghế bán lại được", async () => {
    const t = await seated(); const b = await book(0, t, ["A1"]); await expire(b.id);
    const b2 = await book(1, t, ["A1"]); await lib.confirmPayment(b2.code, tag + "-2", b2.totalVnd);
    const p = await prisma.payment.findUnique({ where: { bookingId: b2.id } });
    expect(await lib.refundPayment(p.id, users[0], "thử")).toBe("refunded");
    await expect(book(2, t, ["A1"])).resolves.toBeTruthy();
  });
  it("tiền đến muộn: Admin xác nhận được nếu ghế còn nguyên, không được nếu người khác đã lấy ghế", async () => {
    const t = await seated(); const late = await book(0, t, ["A1", "A2"]); await expire(late.id);
    expect(await lib.confirmPayment(late.code, tag + "-3", late.totalVnd)).toBe("needs_review");
    const other = await book(1, t, ["A2"]); const pay = await prisma.payment.findUnique({ where: { bookingId: late.id } });
    expect(await lib.manualConfirm(pay.id, users[0], "thử")).toBe("no_stock");
    expect(await prisma.ticket.count({ where: { bookingId: late.id } })).toBe(0);
    await expire(other.id); // người lấy ghế bỏ đơn: ghế A2 đã đổi chủ nên đơn cũ vẫn không tự lấy lại
    expect(await lib.manualConfirm(pay.id, users[0], "thử")).toBe("no_stock");
    const late2 = await book(2, t, ["B1"]); await expire(late2.id); await lib.confirmPayment(late2.code, tag + "-4", late2.totalVnd);
    const pay2 = await prisma.payment.findUnique({ where: { bookingId: late2.id } });
    expect(await lib.manualConfirm(pay2.id, users[0], "thử")).toBe("confirmed");
    expect((await prisma.ticket.findFirst({ where: { bookingId: late2.id } })).seatLabel).toBe("B1");
  });
  it("Admin xác nhận đơn cũ cùng lúc khách khác chọn đúng ghế đó: chỉ một bên được", async () => {
    for (let i = 0; i < 8; i++) {
      const t = await seated(); const late = await book(0, t, ["A1"]); await expire(late.id); await lib.confirmPayment(late.code, `${tag}-race${i}`, late.totalVnd);
      const pay = await prisma.payment.findUnique({ where: { bookingId: late.id } });
      const [m, n] = await Promise.allSettled([lib.manualConfirm(pay.id, users[0], "thử"), book(1, t, ["A1"])]);
      const adminWon = m.status === "fulfilled" && m.value === "confirmed";
      expect(m.status).toBe("fulfilled"); expect(adminWon !== (n.status === "fulfilled")).toBe(true);
    }
  });
  it("kiểm tra cấu trúc: số lượng phải bằng hàng × ghế", async () => {
    const base = { zones: [{ name: "K", color: "#000000", capacity: 100 }], startsAt: new Date(Date.now() + 864e5).toISOString() };
    const t = (o: object) => lib.checkStructure({ ...base, ticketTypes: [{ name: "G", priceVnd: 1, total: 10, zone: "K", ...o }] });
    expect(await t({ seatRows: 2, seatsPerRow: 5 })).toBeNull();
    expect(await t({ seatRows: 2, seatsPerRow: 4 })).toMatch(/số hàng × số ghế/);
    expect(await t({ seatRows: 2 })).toMatch(/nhập đủ/);
  });
});
