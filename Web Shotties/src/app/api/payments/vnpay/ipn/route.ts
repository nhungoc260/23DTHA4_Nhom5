import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { confirmPayment } from "@/lib/confirm";
import { emailBookingConfirmed } from "@/lib/bookingEmail";
import { bookingCodeOf, verify, vnpayEnabled } from "@/lib/vnpay";
const r = (RspCode: string, Message: string) => NextResponse.json({ RspCode, Message });
/** IPN server-to-server của VNPay (GET). Kiểm tra theo thứ tự: chữ ký, đơn tồn tại, số tiền, trạng thái đơn. */
export async function GET(req: Request) {
  const q = Object.fromEntries(new URL(req.url).searchParams);
  if (!vnpayEnabled() || !verify(q)) return r("97", "Invalid signature");
  const code = bookingCodeOf(q.vnp_TxnRef ?? ""), b = await prisma.booking.findUnique({ where: { code }, include: { payment: true } });
  if (!b || !b.payment) return r("01", "Order not found");
  if (Number(q.vnp_Amount) !== b.totalVnd * 100) return r("04", "Invalid amount");
  if (b.status === "CONFIRMED") { if (q.vnp_ResponseCode === "00" && q.vnp_TransactionStatus === "00") await confirmPayment(code, `vnpay-${q.vnp_TransactionNo}`, b.totalVnd); return r("02", "Order already confirmed"); }
  if (q.vnp_ResponseCode !== "00" || q.vnp_TransactionStatus !== "00") { await prisma.payment.updateMany({ where: { bookingId: b.id, status: "PENDING" }, data: { status: "FAILED", note: `VNPay mã ${q.vnp_ResponseCode}` } }); return r("00", "Confirm Success"); }
  try { if ((await confirmPayment(code, `vnpay-${q.vnp_TransactionNo}`, b.totalVnd)) === "confirmed") await emailBookingConfirmed(code).catch(() => false); }
  catch (e: any) { if (e?.code !== "P2002") throw e; }
  return r("00", "Confirm Success");
}
