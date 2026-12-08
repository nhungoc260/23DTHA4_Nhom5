import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildPaymentUrl, bookingCodeOf, sign, verify, vnTime } from "@/lib/vnpay";
process.env.VNPAY_TMN_CODE = "TESTCODE"; process.env.VNPAY_HASH_SECRET = "BIMAT123"; process.env.APP_URL = "https://shotties.test";
const parse = (u: string) => Object.fromEntries(new URL(u).searchParams);
describe("VNPay: chữ ký và URL", () => {
  it("URL thanh toán: số tiền nhân 100, ngày giờ GMT+7, chữ ký hợp lệ", () => {
    const now = new Date("2026-11-24T03:00:00Z"), u = buildPaymentUrl({ code: "SHTABCD1234", amountVnd: 1200000, ip: "1.2.3.4", expiresAt: new Date(now.getTime() + 600000), now }), q = parse(u);
    expect(u.startsWith("https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?")).toBe(true); expect(q.vnp_Amount).toBe("120000000"); expect(q.vnp_CreateDate).toBe("20261124100000"); expect(q.vnp_ExpireDate).toBe("20261124101000");
    expect(q.vnp_Version).toBe("2.1.0"); expect(q.vnp_Command).toBe("pay"); expect(q.vnp_CurrCode).toBe("VND"); expect(q.vnp_OrderInfo).toBe("Thanh toan don hang SHTABCD1234"); expect(q.vnp_ReturnUrl).toBe("https://shotties.test/payment/vnpay-return");
    expect(bookingCodeOf(q.vnp_TxnRef)).toBe("SHTABCD1234"); expect(verify(q)).toBe(true);
  });
  it("sửa số tiền hoặc chữ ký thì bị từ chối", () => {
    const q = parse(buildPaymentUrl({ code: "SHTABCD1234", amountVnd: 100000, ip: "1.1.1.1", expiresAt: new Date(Date.now() + 6e5) }));
    expect(verify({ ...q, vnp_Amount: "100" })).toBe(false); expect(verify({ ...q, vnp_SecureHash: "0".repeat(128) })).toBe(false); expect(verify({ ...q, vnp_SecureHash: "" })).toBe(false);
  });
  it("giờ Việt Nam đúng định dạng", () => { expect(vnTime(new Date("2026-12-31T20:00:00Z"))).toBe("20270101030000"); });
  it("khác khóa bí mật thì chữ ký khác", () => { const a = sign({ vnp_A: "1" }); process.env.VNPAY_HASH_SECRET = "KHAC"; expect(sign({ vnp_A: "1" })).not.toBe(a); process.env.VNPAY_HASH_SECRET = "BIMAT123"; });
});
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("VNPay IPN và trang quay về", () => {
  let prisma: any, createBooking: any, IPN: any; const tag = "v" + Date.now(); let eventId = ""; const users: string[] = [];
  const booking = async (qty = 1) => { const u = await prisma.user.create({ data: { email: `${tag}-${users.length}@test.local`, name: "T" } }); users.push(u.id); const tt = await prisma.ticketType.create({ data: { eventId, name: "G" + Math.random(), priceVnd: 100000, total: 10 } }); return createBooking(u.id, tt.id, qty); };
  const ipn = (p: Record<string, string>, hash = true) => IPN(new Request("http://x/api/payments/vnpay/ipn?" + new URLSearchParams({ ...p, ...(hash ? { vnp_SecureHash: sign(p) } : {}) })));
  const ev = (b: any, o: Record<string, string> = {}) => ({ vnp_TmnCode: "TESTCODE", vnp_Amount: String(b.totalVnd * 100), vnp_TxnRef: b.code + "ABC12", vnp_TransactionNo: "1" + Math.floor(Math.random() * 1e8), vnp_ResponseCode: "00", vnp_TransactionStatus: "00", vnp_BankCode: "NCB", vnp_PayDate: "20261124100500", ...o });
  const tickets = (b: any) => prisma.ticket.count({ where: { bookingId: b.id } });
  beforeAll(async () => { process.env.DATABASE_URL = url!; ({ prisma } = await import("@/lib/prisma")); ({ createBooking } = await import("@/lib/booking")); ({ GET: IPN } = await import("@/app/api/payments/vnpay/ipn/route"));
    eventId = (await prisma.event.create({ data: { slug: tag, title: "VNPay test", city: "HCM", startsAt: new Date(Date.now() + 864e5), status: "PUBLISHED" } })).id; });
  afterAll(async () => { await prisma.ticket.deleteMany({ where: { eventId } }); await prisma.notification.deleteMany({ where: { userId: { in: users } } }); await prisma.payment.deleteMany({ where: { booking: { userId: { in: users } } } }); await prisma.booking.deleteMany({ where: { userId: { in: users } } }); await prisma.ticketType.deleteMany({ where: { eventId } }); await prisma.event.delete({ where: { id: eventId } }); await prisma.user.deleteMany({ where: { id: { in: users } } }); await prisma.$disconnect(); });
  it("chữ ký sai -> 97, không phát hành vé", async () => { const b = await booking(); expect((await (await ipn(ev(b), false)).json()).RspCode).toBe("97"); expect((await (await ipn({ ...ev(b), vnp_SecureHash: "abc" }, false)).json()).RspCode).toBe("97"); expect(await tickets(b)).toBe(0); });
  it("không có đơn -> 01", async () => { expect((await (await ipn({ vnp_Amount: "100", vnp_TxnRef: "SHTKHONGCOXYZ", vnp_ResponseCode: "00", vnp_TransactionStatus: "00" })).json()).RspCode).toBe("01"); });
  it("sai số tiền -> 04, không phát hành vé", async () => { const b = await booking(); expect((await (await ipn(ev(b, { vnp_Amount: String(b.totalVnd * 100 - 100) }))).json()).RspCode).toBe("04"); expect(await tickets(b)).toBe(0); });
  it("thành công -> 00 và phát hành vé; gọi lại -> 02, không trùng vé", async () => { const b = await booking(2), e = ev(b); expect((await (await ipn(e)).json()).RspCode).toBe("00"); expect(await tickets(b)).toBe(2); expect((await (await ipn(e)).json()).RspCode).toBe("02"); expect(await tickets(b)).toBe(2); });
  it("giao dịch thất bại -> 00 nhưng không có vé, thanh toán FAILED", async () => { const b = await booking(); expect((await (await ipn(ev(b, { vnp_ResponseCode: "24", vnp_TransactionStatus: "02" }))).json()).RspCode).toBe("00"); expect(await tickets(b)).toBe(0); expect((await prisma.payment.findUnique({ where: { bookingId: b.id } })).status).toBe("FAILED"); });
  it("sau khi thất bại, thử lại và thành công vẫn phát hành vé", async () => { const b = await booking(); await ipn(ev(b, { vnp_ResponseCode: "24", vnp_TransactionStatus: "02" })); expect((await (await ipn(ev(b, { vnp_TxnRef: b.code + "XYZ99" }))).json()).RspCode).toBe("00"); expect(await tickets(b)).toBe(1); });
});
