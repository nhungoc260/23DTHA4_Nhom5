// Các lỗi do lượt soát mã độc lập tìm ra. Cần TEST_DATABASE_URL.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
describe("chữ ký OnePAY không thể bị giả qua tham số do khách gửi", () => {
  it("nhét tham số vào địa chỉ IP rồi tách ra: bị từ chối", async () => {
    Object.assign(process.env, { ONEPAY_MERCHANT: "M", ONEPAY_ACCESS_CODE: "A", ONEPAY_HASH_KEY: "00112233445566778899AABBCCDDEEFF", APP_URL: "http://localhost:3000" });
    const { onepayPayUrl, verifyOnepay } = await import("@/lib/onepay");
    const q = Object.fromEntries(new URL(onepayPayUrl({ code: "SHT12345678", amountVnd: 500000, ip: "1.1.1.1&vpc_TransactionNo=999&vpc_TxnResponseCode=0", expiresAt: new Date() })).searchParams);
    expect(q.vpc_TicketNo).toBe("127.0.0.1");
    const [ip, ...extra] = "1.1.1.1&vpc_TransactionNo=999&vpc_TxnResponseCode=0".split("&");
    expect(verifyOnepay({ ...q, vpc_TicketNo: ip, ...Object.fromEntries(extra.map((x) => x.split("="))) })).toBe(false);
    expect(verifyOnepay(q)).toBe(false); // chính yêu cầu mình gửi đi không được coi là kết quả trả về
  });
});
describe.skipIf(!url)("đối soát tiền, hủy sự kiện, tài khoản", () => {
  const tag = "rf" + Date.now(); let prisma: any, lib: any; const users: string[] = []; const events: string[] = [];
  beforeAll(async () => {
    process.env.DATABASE_URL = url!; ({ prisma } = await import("@/lib/prisma"));
    lib = { ...(await import("@/lib/booking")), ...(await import("@/lib/confirm")), ...(await import("@/lib/paymentsAdmin")), ...(await import("@/lib/eventOps")), ...(await import("@/lib/verifiedEmail")) };
    for (let i = 0; i < 6; i++) users.push((await prisma.user.create({ data: { email: `${tag}-${i}@test.local`, name: "U" } })).id);
  });
  afterAll(async () => { await prisma?.$disconnect(); });
  async function setup() {
    await prisma.booking.updateMany({ where: { userId: { in: users }, status: "PENDING" }, data: { status: "CANCELLED" } });
    const ev = await prisma.event.create({ data: { slug: tag + Math.random(), title: "Soat", city: "HCM", startsAt: new Date(Date.now() + 864e5), status: "PUBLISHED" } }); events.push(ev.id);
    const tt = await prisma.ticketType.create({ data: { eventId: ev.id, name: "T", priceVnd: 1000, total: 20, maxPerUser: 20 } });
    return { ev, tt };
  }
  const pay = (bookingId: string) => prisma.payment.findUnique({ where: { bookingId } });
  const trail = async (paymentId: string) => (await prisma.auditLog.findMany({ where: { entityId: paymentId } })).map((a: any) => a.detail).join("\n") + "\n" + ((await prisma.payment.findUnique({ where: { id: paymentId } })).note ?? "");
  it("trả thiếu rồi trả đủ: mã giao dịch trả thiếu vẫn còn để hoàn tiền", async () => {
    const { tt } = await setup(); const b = await lib.createBooking(users[0], tt.id, 1);
    expect(await lib.confirmPayment(b.code, tag + "-short", 500)).toBe("needs_review");
    expect(await lib.confirmPayment(b.code, tag + "-full", 1000)).toBe("confirmed");
    const p = await pay(b.id); expect(p.status).toBe("SUCCESS"); expect(p.note).toContain(tag + "-short"); expect(await trail(p.id)).toContain(tag + "-short");
  });
  it("hoàn tiền không xóa ghi chú giao dịch thừa; thông báo cũ gửi lại không làm kẹt đơn đã hoàn", async () => {
    const { tt } = await setup(); const b = await lib.createBooking(users[0], tt.id, 1);
    await lib.confirmPayment(b.code, tag + "-A", 1000); await lib.confirmPayment(b.code, tag + "-B", 1000);
    const p = await pay(b.id); expect(await lib.refundPayment(p.id, users[1], "thử")).toBe("refunded");
    expect((await pay(b.id)).note).toContain(tag + "-B");
    for (const tx of ["-B", "-A", "-C"]) expect(await lib.confirmPayment(b.code, tag + tx, 1000)).toBe("already");
    const after = await pay(b.id); expect(after.status).toBe("REFUNDED"); expect(after.providerTxId).toBe(tag + "-A"); expect(after.note).toContain(tag + "-C");
    expect(await prisma.auditLog.count({ where: { entityId: p.id, action: "PAYMENT_DUPLICATE" } })).toBe(2); // B và C, mỗi giao dịch một lần
  });
  it("tiền về nhưng không xác nhận được: Admin đánh dấu đã hoàn tiền, kho trả đúng một lần", async () => {
    const { tt } = await setup(); const b = await lib.createBooking(users[0], tt.id, 2);
    await lib.confirmPayment(b.code, tag + "-wrong", 1); const p = await pay(b.id);
    expect(await lib.refundPayment(p.id, users[1], "trả lại")).toBe("refunded");
    expect((await prisma.ticketType.findUnique({ where: { id: tt.id } })).held).toBe(0);
    expect((await prisma.booking.findUnique({ where: { id: b.id } })).status).toBe("REFUNDED");
    expect(await lib.refundPayment(p.id, users[1], "lần hai")).toBe("invalid");
    expect((await prisma.ticketType.findUnique({ where: { id: tt.id } })).held).toBe(0);
  });
  it("hủy sự kiện đúng lúc tiền đang về hoặc đơn đang hết hạn: số vé không bị âm, đơn không mâu thuẫn", async () => {
    for (let i = 0; i < 12; i++) {
      const { ev, tt } = await setup();
      const bs: any[] = []; for (let u = 0; u < 5; u++) bs.push(await lib.createBooking(users[u], tt.id, 2));
      if (i % 3 === 2) await prisma.booking.updateMany({ where: { ticketTypeId: tt.id }, data: { expiresAt: new Date(Date.now() - 1000) } });
      const work = i % 3 === 2 ? [lib.expireOverdue(), lib.expireOverdue()] : bs.map((b, k) => lib.confirmPayment(b.code, `${tag}-c${i}-${k}`, b.totalVnd));
      const r = await Promise.allSettled([...work.slice(0, 2), lib.cancelEvent(ev.id, users[5], "thử"), ...work.slice(2)]);
      expect(r.filter((x) => x.status === "rejected").map((x: any) => String(x.reason.message).slice(0, 200))).toEqual([]);
      const t = await prisma.ticketType.findUnique({ where: { id: tt.id } }), all = await prisma.booking.findMany({ where: { ticketTypeId: tt.id }, include: { payment: true, tickets: true } });
      expect(t.held).toBe(0); expect(t.sold).toBe(all.filter((b: any) => b.status === "CONFIRMED").length * 2);
      for (const b of all) { if (b.payment.status === "SUCCESS") expect(b.status).toBe("CONFIRMED"); for (const k of b.tickets) expect(k.status).toBe("CANCELLED"); }
    }
  });
  it("chủ email chứng minh quyền sở hữu: Facebook do người khác tạo trước bị gỡ", async () => {
    const u = await prisma.user.create({ data: { email: tag + "-fb@test.local", name: "F", facebookId: tag, emailUnverified: true } });
    await lib.claimVerifiedEmail(u.id);
    expect(await prisma.user.findUnique({ where: { id: u.id } })).toMatchObject({ facebookId: null, emailUnverified: false });
    const v = await prisma.user.create({ data: { email: tag + "-ok@test.local", name: "L", facebookId: tag + "2" } }); // tự liên kết khi đã đăng nhập: giữ nguyên
    await lib.claimVerifiedEmail(v.id); expect((await prisma.user.findUnique({ where: { id: v.id } })).facebookId).toBe(tag + "2");
  });
});
