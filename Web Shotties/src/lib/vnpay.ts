import { createHmac, timingSafeEqual } from "crypto";
// Cổng VNPay (vnp_Version 2.1.0): chữ ký HMAC-SHA512 trên các tham số vnp_* đã sắp xếp theo tên, dạng urlencode(k)=urlencode(v) nối bằng &, số tiền nhân 100.
// Đối chiếu với nhiều nguồn tài liệu thống nhất; CHƯA đối chiếu với vector chữ ký chính thức, hãy thử với tài khoản sandbox của VNPay trước khi dùng.
const enc = (v: string) => encodeURIComponent(v).replace(/%20/g, "+").replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
export const vnpayEnabled = () => !!(process.env.VNPAY_TMN_CODE && process.env.VNPAY_HASH_SECRET);
const baseUrl = () => process.env.VNPAY_URL || "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html"; // production: đặt VNPAY_URL theo thông tin VNPay cấp
const signData = (p: Record<string, string>) => Object.keys(p).sort().map((k) => `${enc(k)}=${enc(p[k])}`).join("&");
export const sign = (p: Record<string, string>) => createHmac("sha512", process.env.VNPAY_HASH_SECRET || "").update(signData(p), "utf8").digest("hex");
export const vnTime = (d: Date) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(0, 19).replace(/[-T:]/g, ""); // yyyyMMddHHmmss giờ Việt Nam
export const bookingCodeOf = (txnRef: string) => txnRef.slice(0, 11); // SHT + 8 ký tự; phần sau là mã lần thử để mỗi lần thanh toán có vnp_TxnRef riêng
export function buildPaymentUrl(o: { code: string; amountVnd: number; ip: string; expiresAt: Date; now?: Date }) {
  const now = o.now ?? new Date();
  const p: Record<string, string> = { vnp_Version: "2.1.0", vnp_Command: "pay", vnp_TmnCode: process.env.VNPAY_TMN_CODE || "", vnp_Amount: String(o.amountVnd * 100), vnp_CurrCode: "VND",
    vnp_TxnRef: o.code + now.getTime().toString(36).toUpperCase(), vnp_OrderInfo: `Thanh toan don hang ${o.code}`, vnp_OrderType: "other", vnp_Locale: "vn",
    vnp_ReturnUrl: `${process.env.APP_URL || "http://localhost:3000"}/payment/vnpay-return`, vnp_IpAddr: o.ip, vnp_CreateDate: vnTime(now), vnp_ExpireDate: vnTime(o.expiresAt) };
  return `${baseUrl()}?${signData(p)}&vnp_SecureHash=${sign(p)}`;
}
/** Kiểm tra chữ ký của dữ liệu VNPay gửi về (Return URL hoặc IPN). */
export function verify(query: Record<string, string>) {
  const given = query.vnp_SecureHash; if (!given) return false;
  const p: Record<string, string> = {}; for (const [k, v] of Object.entries(query)) if (k.startsWith("vnp_") && k !== "vnp_SecureHash" && k !== "vnp_SecureHashType" && v !== "") p[k] = v;
  const want = sign(p); return given.length === want.length && timingSafeEqual(Buffer.from(given.toLowerCase()), Buffer.from(want));
}
