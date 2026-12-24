import { appUrl, attemptRef, bookingCodeOf, GatewayError, gatewayFetch, hmacHex, sameHex, type PayOrder } from "./gateway";
// ZaloPay Gateway. Công thức mac theo docs.zalopay.vn: tạo đơn ký bằng key1, callback kiểm bằng key2. Chỉ mới thử với cổng giả lập, CHƯA thử với sandbox ZaloPay.
export const zalopayEnabled = () => !!(process.env.ZALOPAY_APP_ID && process.env.ZALOPAY_KEY1 && process.env.ZALOPAY_KEY2);
const endpoint = () => process.env.ZALOPAY_ENDPOINT || "https://sb-openapi.zalopay.vn/v2/create"; // mặc định là môi trường thử
const yymmdd = (d: Date) => new Date(d.getTime() + 7 * 3600e3).toISOString().slice(2, 10).replace(/-/g, ""); // ngày theo giờ Việt Nam
export async function zalopayPayUrl(o: PayOrder) {
  const now = o.now ?? new Date();
  const p: Record<string, string> = {
    app_id: process.env.ZALOPAY_APP_ID!, app_trans_id: `${yymmdd(now)}_${attemptRef(o.code, now)}`, app_user: "shotties", amount: String(o.amountVnd), app_time: String(now.getTime()),
    embed_data: JSON.stringify({ redirecturl: `${appUrl()}/pay/${o.code}?gw=zalopay` }), item: "[]", description: `SHOTTIES - Thanh toan don hang ${o.code}`, bank_code: "",
    callback_url: `${appUrl()}/api/payments/zalopay/callback`,
    expire_duration_seconds: String(Math.max(300, Math.floor((o.expiresAt.getTime() - now.getTime()) / 1000))) }; // ZaloPay yêu cầu tối thiểu 300 giây; tiền đến sau hạn giữ vé sẽ vào mục cần kiểm tra
  p.mac = hmacHex(process.env.ZALOPAY_KEY1!, [p.app_id, p.app_trans_id, p.app_user, p.amount, p.app_time, p.embed_data, p.item].join("|"));
  const r = await gatewayFetch(endpoint(), { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(p).toString() });
  if (r.return_code !== 1 || typeof r.order_url !== "string") throw new GatewayError(`ZaloPay từ chối tạo giao dịch (mã ${r.return_code ?? "không rõ"})`);
  return r.order_url;
}
/** Đọc callback đã được ZaloPay ký. Trả null nếu chữ ký hoặc nội dung không hợp lệ. ZaloPay chỉ gửi callback khi đã trừ tiền thành công. */
export function readCallback(body: unknown) {
  const b = body as { data?: unknown; mac?: unknown; type?: unknown } | null;
  if (!zalopayEnabled() || typeof b?.data !== "string" || (b.type !== undefined && Number(b.type) !== 1) || !sameHex(b.mac, hmacHex(process.env.ZALOPAY_KEY2!, b.data))) return null;
  try {
    const d = JSON.parse(b.data), ref = String(d.app_trans_id).split("_")[1] ?? "";
    const txId = /"zp_trans_id"\s*:\s*"?(\d+)/.exec(b.data)?.[1]; // lấy dạng chuỗi để số dài không bị làm tròn
    if (String(d.app_id) !== process.env.ZALOPAY_APP_ID || !txId) return null;
    return { code: bookingCodeOf(ref), amountVnd: Number(d.amount), txId: `zalopay-${txId}` };
  } catch { return null; }
}
