import { createHmac, timingSafeEqual } from "crypto";
/** Phần dùng chung cho các cổng thanh toán. Mã đơn SHT + 8 ký tự; phần sau là mã lần thử vì cổng yêu cầu mỗi lần gửi một mã riêng. */
export const attemptRef = (code: string, now = new Date()) => code + now.getTime().toString(36).toUpperCase();
export const bookingCodeOf = (ref: string) => ref.slice(0, 11);
export const hmacHex = (key: string | Buffer, data: string) => createHmac("sha256", key).update(data, "utf8").digest("hex");
export function sameHex(a: unknown, b: string) {
  if (typeof a !== "string") return false;
  const x = Buffer.from(a.toLowerCase()), y = Buffer.from(b.toLowerCase());
  return x.length === y.length && timingSafeEqual(x, y);
}
export const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
export class GatewayError extends Error {}
export async function gatewayFetch(url: string, init: RequestInit) {
  try { const r = await fetch(url, { ...init, signal: AbortSignal.timeout(15000), cache: "no-store" }); return (await r.json()) as Record<string, any>; }
  catch { throw new GatewayError("Không kết nối được cổng thanh toán. Hãy thử lại hoặc chọn cách khác"); }
}
export type PayOrder = { code: string; amountVnd: number; ip: string; expiresAt: Date; now?: Date };
