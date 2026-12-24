// Hủy giữ vé (kể cả khi tiền về cùng lúc) và đăng ký có xác minh email. Cần TEST_DATABASE_URL.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("v27", () => {
  const tag = "v27" + Date.now(); let m: any = {}, eventId = "", userId = "", otherId = "";
  beforeAll(async () => {
    process.env.DATABASE_URL = url!;
    Object.assign(m, await import("@/lib/prisma"), await import("@/lib/booking"), await import("@/lib/confirm"), await import("@/lib/cancelBooking"), await import("@/lib/paymentsAdmin"), await import("@/lib/emailVerify"), await import("@/lib/password"), await import("@/lib/seats"), await import("@/lib/ratelimit"));
    eventId = (await m.prisma.event.create({ data: { slug: tag, title: "v27", city: "HCM", startsAt: new Date(Date.now() + 864e5), status: "PUBLISHED" } })).id;
    userId = (await m.prisma.user.create({ data: { email: tag + "@test.local", name: "T" } })).id;
    otherId = (await m.prisma.user.create({ data: { email: tag + "-o@test.local", name: "O" } })).id;
  });
  const clear = async () => { const p = m.prisma; await p.seat.deleteMany({ where: { ticketType: { eventId } } }); await p.ticket.deleteMany({ where: { eventId } }); await p.notification.deleteMany({ where: { userId } }); await p.payment.deleteMany({ where: { booking: { userId } } }); await p.booking.deleteMany({ where: { userId } }); };
  afterAll(async () => { if (!m.prisma) return; await clear(); await m.prisma.ticketType.deleteMany({ where: { eventId } }); await m.prisma.event.delete({ where: { id: eventId } }); await m.prisma.user.deleteMany({ where: { email: { startsWith: tag } } }); await m.prisma.pendingRegistration.deleteMany({ where: { email: { startsWith: tag } } }); await m.prisma.$disconnect(); });
  const make = async () => { await clear(); const t = await m.prisma.ticketType.create({ data: { eventId, name: "R" + Math.random(), priceVnd: 1000, total: 10 } }); return { t, b: await m.createBooking(userId, t.id, 2) }; };
  const state = async (ttId: string, bId: string) => ({ status: (await m.prisma.booking.findUnique({ where: { id: bId } })).status, tickets: await m.prisma.ticket.count({ where: { bookingId: bId } }), ...(await m.prisma.ticketType.findUnique({ where: { id: ttId }, select: { sold: true, held: true } })) });
  const pay = (bId: string) => m.prisma.payment.findUnique({ where: { bookingId: bId } });

  it("người khác không hủy được; chủ đơn bấm nhiều lần cùng lúc chỉ trả vé một lần", async () => {
    const { t, b } = await make();
    expect(await m.cancelBooking(b.code, otherId)).toBe("not_found");
    const r = await Promise.all(Array.from({ length: 6 }, () => m.cancelBooking(b.code, userId)));
    expect(r.filter((x) => x === "cancelled")).toHaveLength(1);
    expect(await state(t.id, b.id)).toEqual({ status: "CANCELLED", tickets: 0, sold: 0, held: 0 });
    expect((await pay(b.id)).status).toBe("EXPIRED");
  });
  it("tiền về sau khi hủy: không phát vé, chờ hoàn tiền, không xác nhận thủ công được", async () => {
    const { t, b } = await make(); await m.cancelBooking(b.code, userId);
    expect(await m.confirmPayment(b.code, tag + "-late", b.totalVnd)).toBe("needs_review");
    const p = await pay(b.id);
    expect(await m.manualConfirm(p.id, "a", "thử")).toBe("invalid");
    expect(await m.refundPayment(p.id, "a", "thử")).toBe("refunded");
    expect(await state(t.id, b.id)).toEqual({ status: "REFUNDED", tickets: 0, sold: 0, held: 0 });
  });
  it("đã nhận tiền sai số tiền thì không hủy được, Admin vẫn xác nhận được", async () => {
    const { t, b } = await make();
    expect(await m.confirmPayment(b.code, tag + "-short", b.totalVnd - 1)).toBe("needs_review");
    expect(await m.cancelBooking(b.code, userId)).toBe("has_money");
    expect(await state(t.id, b.id)).toEqual({ status: "PENDING", tickets: 0, sold: 0, held: 2 });
    expect(await m.manualConfirm((await pay(b.id)).id, "a", "khách đã bù")).toBe("confirmed");
  });
  it("giới hạn tần suất giữ đúng khi yêu cầu đến cùng lúc, và mở lại khi hết khung giờ", async () => {
    const key = tag + "-rl";
    const r = await Promise.all(Array.from({ length: 30 }, () => m.allow(key, 3, 60)));
    expect(r.filter(Boolean)).toHaveLength(3);
    expect(await m.allow(key, 3, 60)).toBe(false);
    await m.prisma.rateLimit.update({ where: { key }, data: { windowStart: new Date(Date.now() - 61_000) } });
    expect(await m.allow(key, 3, 60)).toBe(true);
    await m.prisma.rateLimit.delete({ where: { key } });
  });
  it("hủy và tiền về cùng lúc (lặp 25 lần): luôn nhất quán", async () => {
    const seen = new Set<string>();
    for (let i = 0; i < 25; i++) {
      const { t, b } = await make();
      const a = () => m.cancelBooking(b.code, userId), c = () => m.confirmPayment(b.code, `${tag}-race-${i}`, b.totalVnd);
      const [x, y] = i % 2 ? await Promise.all([a(), c()]) : (await Promise.all([c(), a()])).reverse();
      const s = await state(t.id, b.id); seen.add(s.status);
      if (x === "cancelled") { expect(y).toBe("needs_review"); expect(s).toEqual({ status: "CANCELLED", tickets: 0, sold: 0, held: 0 }); expect((await pay(b.id)).status).toBe("NEEDS_REVIEW"); }
      else { expect(y).toBe("confirmed"); expect(s).toEqual({ status: "CONFIRMED", tickets: 2, sold: 2, held: 0 }); }
    }
  }, 60_000);
  it("hủy đơn có ghế thì người khác chọn lại được đúng ghế đó", async () => {
    await clear();
    const t = await m.prisma.ticketType.create({ data: { eventId, name: "G" + Math.random(), priceVnd: 1000, total: 4, seatRows: 1, seatsPerRow: 4 } });
    await m.prisma.seat.createMany({ data: m.seatRowsData(t.id, 1, 4) });
    const b = await m.createBooking(userId, t.id, 2, undefined, ["A1", "A2"]);
    await expect(m.createBooking(otherId, t.id, 1, undefined, ["A1"])).rejects.toThrow();
    await m.cancelBooking(b.code, userId);
    const b2 = await m.createBooking(otherId, t.id, 1, undefined, ["A1"]); expect(b2.quantity).toBe(1);
    await m.cancelBooking(b2.code, otherId); await m.prisma.seat.deleteMany({ where: { ticketTypeId: t.id } }); await m.prisma.payment.deleteMany({ where: { bookingId: b2.id } }); await m.prisma.booking.delete({ where: { id: b2.id } });
  });

  const register = async (email: string, password: string) => { const r = await m.startRegistration({ email, name: "Mới", passwordHash: await m.hashPassword(password) }); return new URL(r.devLink).searchParams.get("token")!; };
  const count = (email: string) => m.prisma.user.count({ where: { email } });
  it("chưa xác minh thì chưa có tài khoản; sai mật khẩu không kích hoạt; liên kết dùng một lần", async () => {
    const email = tag + "-a@test.local", token = await register(email, "matkhau-dung");
    expect(await count(email)).toBe(0);
    expect(await m.isAwaitingVerification(email, "matkhau-dung")).toBe(true);
    expect(await m.isAwaitingVerification(email, "doan-bua")).toBe(false);
    expect(await m.finishRegistration(token, "doan-bua")).toEqual({ error: "password" });
    expect(await count(email)).toBe(0);
    const r = await Promise.all(Array.from({ length: 5 }, () => m.finishRegistration(token, "matkhau-dung")));
    expect(r.filter((x: any) => x.user)).toHaveLength(1);
    expect(await count(email)).toBe(1);
    expect(await m.finishRegistration(token, "matkhau-dung")).toEqual({ error: "invalid" });
  });
  it("hai người đăng ký cùng email: mỗi liên kết đi với mật khẩu riêng, kích hoạt một thì liên kết kia bị hủy", async () => {
    const email = tag + "-b@test.local", attacker = await register(email, "mk-ke-gian1"), owner = await register(email, "mk-chu-that1");
    expect(await m.finishRegistration(attacker, "mk-chu-that1")).toEqual({ error: "password" });
    expect((await m.finishRegistration(owner, "mk-chu-that1")).user).toBeTruthy();
    expect(await m.finishRegistration(attacker, "mk-ke-gian1")).toEqual({ error: "invalid" });
  });
  it("hết hạn hoặc email đã có tài khoản thì không tạo và không đổi tài khoản", async () => {
    const e1 = tag + "-c@test.local", t1 = await register(e1, "matkhau123");
    await m.prisma.pendingRegistration.updateMany({ where: { email: e1 }, data: { expiresAt: new Date(Date.now() - 1000) } });
    expect(await m.finishRegistration(t1, "matkhau123")).toEqual({ error: "invalid" });
    const e2 = tag + "-d@test.local", t2 = await register(e2, "matkhau123");
    await m.prisma.user.create({ data: { email: e2, name: "Có sẵn" } });
    expect(await m.finishRegistration(t2, "matkhau123")).toEqual({ error: "exists" });
    expect((await m.prisma.user.findUnique({ where: { email: e2 } })).passwordHash).toBeNull();
  });
  it("khi nào bắt buộc xác minh", () => {
    const keys = ["EMAIL_VERIFY", "SMTP_HOST", "SMTP_USER", "SMTP_PASS", "MAIL_FROM"], old = keys.map((k) => process.env[k]);
    try {
      keys.forEach((k) => delete process.env[k]); expect(m.emailVerificationRequired()).toBe(false);
      process.env.EMAIL_VERIFY = "on"; expect(m.emailVerificationRequired()).toBe(true);
      delete process.env.EMAIL_VERIFY; keys.slice(1).forEach((k) => (process.env[k] = "x")); expect(m.emailVerificationRequired()).toBe(true);
      process.env.EMAIL_VERIFY = "off"; expect(m.emailVerificationRequired()).toBe(false);
    } finally { keys.forEach((k, i) => (old[i] === undefined ? delete process.env[k] : (process.env[k] = old[i]))); }
  });
});
