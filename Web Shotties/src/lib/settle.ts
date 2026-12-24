import { prisma } from "./prisma";
import { confirmPayment } from "./confirm";
import { emailBookingConfirmed } from "./bookingEmail";
/** Xử lý kết quả ĐÃ XÁC THỰC CHỮ KÝ từ một cổng. Trả "unknown" nếu không có đơn, "bad_amount" nếu giao dịch thành công nhưng sai số tiền (đã đưa vào mục cần kiểm tra). */
export async function settle(o: { code: string; amountVnd: number; success: boolean; txId: string; failNote: string }) {
  const b = await prisma.booking.findUnique({ where: { code: o.code }, include: { payment: true } });
  if (!b || !b.payment) return "unknown" as const;
  if (!o.success) { await prisma.payment.updateMany({ where: { bookingId: b.id, status: "PENDING" }, data: { status: "FAILED", note: o.failNote } }); return "failed" as const; }
  let result: string;
  try { result = await confirmPayment(o.code, o.txId, o.amountVnd); }
  catch (e: any) { if (e?.code !== "P2002") throw e; return "already" as const; } // mã giao dịch này đã được ghi cho đơn khác
  if (result === "confirmed") await emailBookingConfirmed(o.code).catch(() => false);
  return result as "confirmed" | "already" | "needs_review";
}
