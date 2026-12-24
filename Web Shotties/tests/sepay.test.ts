// Webhook SePay: cần PostgreSQL test (TEST_DATABASE_URL).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("webhook SePay", () => {
  let prisma: any, createBooking: any, POST: any; const tag = "p" + Date.now(); let eventId = ""; const users: string[] = []; let n = 100000 + (Date.now() % 800000);
  const KEY = "khoa-bi-mat-test"; const call = (b: object, auth: string | null = `Apikey ${KEY}`) => POST(new Request("http://x/api/payments/sepay", { method: "POST", headers: { "Content-Type": "application/json", ...(auth ? { Authorization: auth } : {}) }, body: JSON.stringify(b) }));
  const booking = async (qty = 1) => { const u = await prisma.user.create({ data: { email: `${tag}-${users.length}@test.local`, name: "T" } }); users.push(u.id); const tt = await prisma.ticketType.create({ data: { eventId, name: "G" + Math.random(), priceVnd: 100000, total: 10 } }); return createBooking(u.id, tt.id, qty); };
  const evt = (b: any, o: object = {}) => ({ id: ++n, gateway: "TPBank", transactionDate: "2026-11-23 10:00:00", accountNumber: "123", code: null, content: `${b.code} thanh toan ve`, transferType: "in", transferAmount: b.totalVnd, accumulated: 1, subAccount: null, referenceCode: "FT" + n, description: "", ...o });
  beforeAll(async () => {
    process.env.DATABASE_URL = url!; process.env.PAYMENT_WEBHOOK_SECRET = KEY; ({ prisma } = await import("@/lib/prisma")); ({ createBooking } = await import("@/lib/booking")); ({ POST } = await import("@/app/api/payments/sepay/route"));
    eventId = (await prisma.event.create({ data: { slug: tag, title: "SePay test", city: "HCM", startsAt: new Date(Date.now() + 864e5), status: "PUBLISHED" } })).id;
  });
  afterAll(async () => {
    await prisma.ticket.deleteMany({ where: { eventId } }); await prisma.notification.deleteMany({ where: { userId: { in: users } } }); await prisma.payment.deleteMany({ where: { booking: { userId: { in: users } } } });
    await prisma.booking.deleteMany({ where: { userId: { in: users } } }); await prisma.ticketType.deleteMany({ where: { eventId } }); await prisma.event.delete({ where: { id: eventId } }); await prisma.user.deleteMany({ where: { id: { in: users } } }); await prisma.$disconnect();
  });
  const tickets = (b: any) => prisma.ticket.count({ where: { bookingId: b.id } });
  it("sai hoặc thiếu khóa API -> 401, không phát hành vé", async () => { const b = await booking(); expect((await call(evt(b), "Apikey sai")).status).toBe(401); expect((await call(evt(b), null)).status).toBe(401); expect(await tickets(b)).toBe(0); });
  it("tiền ra (out) bị bỏ qua", async () => { const b = await booking(); const r = await call(evt(b, { transferType: "out" })); expect((await r.json()).ignored).toBeTruthy(); expect(await tickets(b)).toBe(0); });
  it("tiền vào đúng mã đơn và số tiền -> phát hành vé, phản hồi success", async () => { const b = await booking(2); const r = await call(evt(b)); const j = await r.json(); expect(j.success).toBe(true); expect(j.result).toBe("confirmed"); expect(await tickets(b)).toBe(2); });
  it("SePay gọi lại cùng id -> không tạo vé trùng", async () => { const b = await booking(); const e = evt(b); await call(e); const j = await (await call(e)).json(); expect(j.success).toBe(true); expect(await tickets(b)).toBe(1); });
  it("mã đơn nằm ở trường code, viết thường hoặc bị tách khoảng trắng vẫn khớp", async () => {
    const b1 = await booking(); expect((await (await call(evt(b1, { content: "chuyen khoan", code: b1.code }))).json()).result).toBe("confirmed");
    const b2 = await booking(); expect((await (await call(evt(b2, { content: `ck ${b2.code.slice(0, 5)} ${b2.code.slice(5).toLowerCase()}` }))).json()).result).toBe("confirmed");
  });
  it("sai số tiền -> cần kiểm tra, không có vé", async () => { const b = await booking(); const j = await (await call(evt(b, { transferAmount: b.totalVnd - 1 }))).json(); expect(j.result).toBe("needs_review"); expect(await tickets(b)).toBe(0); });
  it("nội dung không có mã đơn -> bỏ qua, vẫn success", async () => { const j = await (await call({ id: ++n, transferType: "in", transferAmount: 5, content: "tien an trua", code: null })).json(); expect(j.success).toBe(true); expect(j.ignored).toBeTruthy(); });
});
