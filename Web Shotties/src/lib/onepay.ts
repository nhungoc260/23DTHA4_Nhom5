import { appUrl, attemptRef, hmacHex, sameHex, type PayOrder } from "./gateway";
// OnePAY (cổng nội địa/quốc tế, giao diện vpcpay). Tham số theo tài liệu tích hợp OnePAY 2021; cách giải mã khóa (hex) theo mã mẫu cộng đồng, tài liệu không nêu.
// Chỉ mới thử với cổng giả lập, CHƯA thử với tài khoản test của OnePAY. Hãy đối chiếu với bộ tài liệu OnePAY cấp cho đơn vị của bạn.
export const onepayEnabled = () => !!(process.env.ONEPAY_MERCHANT && process.env.ONEPAY_ACCESS_CODE && /^([0-9a-fA-F]{2})+$/.test(process.env.ONEPAY_HASH_KEY || ""));
const base = () => process.env.ONEPAY_URL || "https://mtf.onepay.vn/paygate/vpcpay.op"; // mặc định là môi trường thử
/** Chữ ký: các tham số vpc_ và user_ có giá trị, xếp theo tên, nối k=v bằng & (không urlencode), HMAC-SHA256 với khóa giải mã từ hex, viết hoa. */
export const signOnepay = (p: Record<string, string>) => hmacHex(Buffer.from(process.env.ONEPAY_HASH_KEY || "", "hex"),
  Object.keys(p).filter((k) => /^(vpc_|user_)/.test(k) && k !== "vpc_SecureHash" && k !== "vpc_SecureHashType" && p[k] !== "").sort().map((k) => `${k}=${p[k]}`).join("&")).toUpperCase();
/** Chữ ký không mã hóa các dấu & và =, nên (1) mọi giá trị mình ký không được do khách tùy ý đặt, xem safeIp; (2) chỉ coi là KẾT QUẢ khi có mã phản hồi, để địa chỉ trả tiền mình gửi đi không dùng lại làm kết quả được. */
const safeIp = (ip: string) => (/^[0-9a-fA-F.:]{3,45}$/.test(ip) ? ip : "127.0.0.1");
export const verifyOnepay = (q: Record<string, string>) => onepayEnabled() && !!q.vpc_TxnResponseCode && q.vpc_Merchant === process.env.ONEPAY_MERCHANT && sameHex(q.vpc_SecureHash, signOnepay(q));
export function onepayPayUrl(o: PayOrder) {
  const p: Record<string, string> = { vpc_Version: "2", vpc_Currency: "VND", vpc_Command: "pay", vpc_AccessCode: process.env.ONEPAY_ACCESS_CODE!, vpc_Merchant: process.env.ONEPAY_MERCHANT!, vpc_Locale: "vn",
    vpc_ReturnURL: `${appUrl()}/payment/onepay-return`, vpc_MerchTxnRef: attemptRef(o.code, o.now), vpc_OrderInfo: o.code, vpc_Amount: String(o.amountVnd * 100), vpc_TicketNo: safeIp(o.ip),
    AgainLink: `${appUrl()}/pay/${o.code}`, Title: "SHOTTIES" };
  return `${base()}?${new URLSearchParams({ ...p, vpc_SecureHash: signOnepay(p) })}`;
}
