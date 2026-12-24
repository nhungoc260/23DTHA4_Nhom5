import { appUrl, attemptRef, GatewayError, gatewayFetch, hmacHex, sameHex, type PayOrder } from "./gateway";
// Ví MoMo, luồng captureWallet. Thứ tự trường ký lấy từ developers.momo.vn (One-Time Payments). Chỉ mới thử với cổng giả lập, CHƯA thử với sandbox MoMo.
export const momoEnabled = () => !!(process.env.MOMO_PARTNER_CODE && process.env.MOMO_ACCESS_KEY && process.env.MOMO_SECRET_KEY);
const endpoint = () => process.env.MOMO_ENDPOINT || "https://test-payment.momo.vn/v2/gateway/api/create"; // mặc định là môi trường thử
const CREATE = ["accessKey", "amount", "extraData", "ipnUrl", "orderId", "orderInfo", "partnerCode", "redirectUrl", "requestId", "requestType"];
const RESULT = ["accessKey", "amount", "extraData", "message", "orderId", "orderInfo", "orderType", "partnerCode", "payType", "requestId", "responseTime", "resultCode", "transId"];
const sign = (fields: string[], p: Record<string, unknown>) => hmacHex(process.env.MOMO_SECRET_KEY || "", fields.map((k) => `${k}=${k === "accessKey" ? process.env.MOMO_ACCESS_KEY : (p[k] ?? "")}`).join("&"));
/** Kiểm tra chữ ký của IPN hoặc dữ liệu trên địa chỉ quay về. */
export const verifyMomo = (p: Record<string, unknown>) => momoEnabled() && p.partnerCode === process.env.MOMO_PARTNER_CODE && sameHex(p.signature, sign(RESULT, p));
export async function momoPayUrl(o: PayOrder) {
  if (o.amountVnd < 1000 || o.amountVnd > 50_000_000) throw new GatewayError("MoMo chỉ nhận đơn từ 1.000đ đến 50.000.000đ");
  const orderId = attemptRef(o.code, o.now);
  const p: Record<string, string | number> = { partnerCode: process.env.MOMO_PARTNER_CODE!, requestId: orderId, amount: o.amountVnd, orderId, orderInfo: `Thanh toan don hang ${o.code}`,
    redirectUrl: `${appUrl()}/payment/momo-return`, ipnUrl: `${appUrl()}/api/payments/momo/ipn`, requestType: "captureWallet", extraData: "" };
  const r = await gatewayFetch(endpoint(), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...p, lang: "vi", signature: sign(CREATE, p) }) });
  if (r.resultCode !== 0 || typeof r.payUrl !== "string") throw new GatewayError(`MoMo từ chối tạo giao dịch (mã ${r.resultCode ?? "không rõ"})`);
  return r.payUrl;
}
