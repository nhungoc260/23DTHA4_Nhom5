import { createHmac, timingSafeEqual } from "crypto";
/** Mã trong QR thanh toán thử: ký theo mã đơn và hạn giữ vé, nên chỉ dùng được cho đúng một đơn và hết hiệu lực cùng đơn. */
export const demoQrToken = (code: string, expiresAt: Date) =>
  createHmac("sha256", process.env.SESSION_SECRET || "").update(`demo-qr:${code}:${expiresAt.getTime()}`).digest("base64url");
export function validDemoQrToken(token: string, code: string, expiresAt: Date) {
  if (!process.env.SESSION_SECRET) return false; // không có khóa ký thì ai cũng tự tạo được mã
  const a = Buffer.from(token), b = Buffer.from(demoQrToken(code, expiresAt));
  return a.length === b.length && timingSafeEqual(a, b);
}
/** Mã đặt sau dấu # để trình duyệt không gửi lên máy chủ khi mở trang (không nằm trong nhật ký truy cập). */
export const demoQrPath = (code: string, expiresAt: Date) => `/pay-qr/${code}#${demoQrToken(code, expiresAt)}`;
