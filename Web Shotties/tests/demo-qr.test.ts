import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoQrPath, demoQrToken, validDemoQrToken } from "@/lib/demoQr";
process.env.SESSION_SECRET = process.env.SESSION_SECRET || "khoa-phien-chi-dung-cho-kiem-thu";
describe("QR thanh toán thử: mã ký", () => {
  const at = new Date("2026-12-01T03:00:00Z");
  it("chỉ đúng cho đúng đơn và đúng hạn giữ vé", () => {
    const t = demoQrToken("SHTAAAA1111", at);
    expect(validDemoQrToken(t, "SHTAAAA1111", at)).toBe(true);
    expect(validDemoQrToken(t, "SHTBBBB2222", at)).toBe(false);
    expect(validDemoQrToken(t, "SHTAAAA1111", new Date(at.getTime() + 1000))).toBe(false);
    expect(validDemoQrToken("", "SHTAAAA1111", at)).toBe(false);
    expect(demoQrPath("SHTAAAA1111", at)).toBe(`/pay-qr/SHTAAAA1111#${t}`);
  });
  it("không có khóa ký thì từ chối", () => { const k = process.env.SESSION_SECRET, t = demoQrToken("SHTAAAA1111", at); process.env.SESSION_SECRET = ""; expect(validDemoQrToken(t, "SHTAAAA1111", at)).toBe(false); expect(validDemoQrToken(demoQrToken("SHTAAAA1111", at), "SHTAAAA1111", at)).toBe(false); process.env.SESSION_SECRET = k; });
});
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("QR thanh toán thử: API", () => {
  let prisma: any, createBooking: any, POST: any; const tag = "q" + Date.now(); let eventId = ""; const users: string[] = []; const before = process.env.PAYMENT_MODE;
  const booking = async (qty = 1) => { const u = await prisma.user.create({ data: { email: `${tag}-${users.length}@test.local`, name: "T" } }); users.push(u.id); const tt = await prisma.ticketType.create({ data: { eventId, name: "G" + Math.random(), priceVnd: 100000, total: 10 } }); return createBooking(u.id, tt.id, qty); };
  const call = async (b: any, action: string, token = demoQrToken(b.code, b.expiresAt)) => { const r = await POST(new Request("http://x/api/payments/demo-qr", { method: "POST", body: JSON.stringify({ code: b.code, token, action }) })); return { status: r.status, body: await r.json() }; };
  const tickets = (b: any) => prisma.ticket.count({ where: { bookingId: b.id } });
  const payment = (b: any) => prisma.payment.findUnique({ where: { bookingId: b.id } });
  beforeAll(async () => { process.env.DATABASE_URL = url!; process.env.PAYMENT_MODE = "demo"; ({ prisma } = await import("@/lib/prisma")); ({ createBooking } = await import("@/lib/booking")); ({ POST } = await import("@/app/api/payments/demo-qr/route"));
    eventId = (await prisma.event.create({ data: { slug: tag, title: "QR thử", city: "HCM", startsAt: new Date(Date.now() + 864e5), status: "PUBLISHED" } })).id; });
  afterAll(async () => { process.env.PAYMENT_MODE = before; await prisma.ticket.deleteMany({ where: { eventId } }); await prisma.notification.deleteMany({ where: { userId: { in: users } } }); await prisma.payment.deleteMany({ where: { booking: { userId: { in: users } } } }); await prisma.booking.deleteMany({ where: { userId: { in: users } } }); await prisma.ticketType.deleteMany({ where: { eventId } }); await prisma.event.delete({ where: { id: eventId } }); await prisma.user.deleteMany({ where: { id: { in: users } } }); await prisma.$disconnect(); });
  it("chỉ quét (xem đơn) thì chưa có vé", async () => { const b = await booking(2); const r = await call(b, "info"); expect(r.body).toMatchObject({ state: "payable", amountVnd: b.totalVnd, quantity: 2 }); expect(await tickets(b)).toBe(0); });
  it("mã sai hoặc mã của đơn khác -> 404, không có vé", async () => { const a = await booking(), b = await booking(); expect((await call(b, "success", "abc")).status).toBe(404); expect((await call(b, "success", demoQrToken(a.code, a.expiresAt))).status).toBe(404); expect(await tickets(b)).toBe(0); });
  it("xác nhận hai lần cùng lúc và bấm lại: đúng số vé, không có ghi chú giao dịch thừa", async () => {
    const b = await booking(2); const rs = await Promise.all([call(b, "success"), call(b, "success")]); rs.push(await call(b, "success"));
    expect(rs.map((r) => r.body.state)).toEqual(["paid", "paid", "paid"]); expect(await tickets(b)).toBe(2);
    expect(await payment(b)).toMatchObject({ status: "SUCCESS", providerTxId: "QR-" + b.code, note: null });
  });
  it("giả lập thất bại không phát vé, xác nhận lại vẫn được", async () => { const b = await booking(); expect((await call(b, "fail")).body.state).toBe("failed"); expect(await tickets(b)).toBe(0); expect((await payment(b)).status).toBe("FAILED"); expect((await call(b, "success")).body.state).toBe("paid"); expect(await tickets(b)).toBe(1); });
  it("đơn quá hạn giữ vé -> 409, không có vé, không tạo việc cần đối soát", async () => { const b = await booking(); const at = new Date(Date.now() - 1000); await prisma.booking.update({ where: { id: b.id }, data: { expiresAt: at } }); const old = { ...b, expiresAt: at }; expect((await call(old, "info")).body.state).toBe("closed"); expect((await call(old, "success")).status).toBe(409); expect(await tickets(b)).toBe(0); expect((await payment(b)).status).toBe("PENDING"); });
  it("tắt chế độ demo -> 403, mã đúng cũng không phát vé", async () => { const b = await booking(); process.env.PAYMENT_MODE = ""; expect((await call(b, "success")).status).toBe(403); process.env.PAYMENT_MODE = "demo"; expect(await tickets(b)).toBe(0); });
});
