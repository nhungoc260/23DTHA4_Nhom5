import { describe, expect, it } from "vitest";
import { writeFileSync } from "fs";
import { csv } from "@/lib/csv";
import { newBookingCode, vietQrImageUrl } from "@/lib/vietqr";
import { makeTicketPdf } from "@/lib/ticketPdf";
import { buildPaymentUrl } from "@/lib/vnpay";
describe("csv", () => {
  it("chặn công thức Excel và escape ngoặc kép", () => {
    const out = csv([["=HYPERLINK(1)", 'a"b', "+1", "ok"]]);
    expect(out).toContain(`"'=HYPERLINK(1)"`); expect(out).toContain('"a""b"'); expect(out).toContain(`"'+1"`);
  });
});
describe("vietqr", () => {
  it("URL có số tiền, nội dung, không có tên chủ tài khoản", () => {
    process.env.BANK_BIN = "970423"; process.env.BANK_ACCOUNT_NO = "123456";
    const u = vietQrImageUrl(1200000, "SHTABCD1234");
    expect(u).toContain("970423-123456"); expect(u).toContain("amount=1200000"); expect(u).toContain("addInfo=SHTABCD1234"); expect(u).not.toContain("accountName"); expect(u).toContain("-qr_only.png");
  });
  it("thiếu cấu hình ngân hàng thì báo lỗi", () => { delete process.env.BANK_BIN; expect(() => vietQrImageUrl(1, "x")).toThrow(); });
  it("mã đơn đúng định dạng và khác nhau", () => { const a = newBookingCode(), b = newBookingCode(); expect(a).toMatch(/^SHT[A-Z0-9]{8}$/); expect(a).not.toBe(b); });
});
describe("PDF vé", () => {
  it("tạo được PDF với tiếng Việt có dấu", async () => {
    const pdf = await makeTicketPdf({ event: "Đêm nhạc Neon — Ca sĩ Nguyễn Thị Hương & Lê Quốc Việt", startsAt: new Date("2026-12-19T12:00:00Z"), venue: "Nhà thi đấu Phú Thọ, Quận 11", ticketType: "VIP", zone: "Khu Fanzone", code: "TK1A2B3C4D5E", holder: "Trần Thị Mỹ Duyên", qrToken: "abc-token" });
    expect(Buffer.from(pdf.slice(0, 5)).toString()).toBe("%PDF-"); expect(pdf.length).toBeGreaterThan(5000);
    if (process.env.PDF_OUT) writeFileSync(process.env.PDF_OUT, pdf);
  });
});
import { sendEmail } from "@/lib/email";
describe("email", () => {
  it("chưa cấu hình SMTP thì trả false, không tuyên bố đã gửi", async () => {
    for (const k of ["SMTP_HOST", "SMTP_USER", "SMTP_PASS", "MAIL_FROM"]) delete process.env[k];
    expect(await sendEmail("a@b.com", "x", "y")).toBe(false);
  });
});
describe("biến môi trường để trống dùng giá trị mặc định", () => {
  it("VNPAY_URL và APP_URL trống vẫn tạo URL tuyệt đối", () => {
    process.env.VNPAY_URL = ""; process.env.APP_URL = ""; process.env.VNPAY_TMN_CODE = "T"; process.env.VNPAY_HASH_SECRET = "S";
    const u = buildPaymentUrl({ code: "SHTABCD1234", amountVnd: 1000, ip: "1.1.1.1", expiresAt: new Date(Date.now() + 6e5) });
    expect(u.startsWith("https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?")).toBe(true); expect(decodeURIComponent(u)).toContain("http://localhost:3000/payment/vnpay-return");
  });
});
