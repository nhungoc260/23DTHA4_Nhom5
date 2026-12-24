import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { confirmPayment } from "@/lib/confirm";
import { emailBookingConfirmed } from "@/lib/bookingEmail";
import { bookingCodeOf, verify, vnpayEnabled } from "@/lib/vnpay";
export const dynamic = "force-dynamic";
// Khách quay về từ VNPay. Chữ ký được kiểm tra ở server; xác nhận idempotent nên IPN và trang này có chạy cả hai cũng không tạo vé trùng.
export default async function VnpayReturn({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, (Array.isArray(v) ? v[0] : v) ?? ""]));
  if (!vnpayEnabled() || !verify(q)) return <main className="card mx-auto mt-12 max-w-md p-8 text-center"><h1 className="mb-4 text-4xl">Không xác thực được kết quả thanh toán</h1><p className="mt-2 text-sm opacity-80">Vui lòng kiểm tra mục Đơn hàng, hoặc liên hệ hỗ trợ kèm mã đơn.</p></main>;
  const code = bookingCodeOf(q.vnp_TxnRef ?? ""), ok = q.vnp_ResponseCode === "00" && q.vnp_TransactionStatus === "00";
  if (ok) {
    const b = await prisma.booking.findUnique({ where: { code } });
    if (b && Number(q.vnp_Amount) === b.totalVnd * 100) { try { if ((await confirmPayment(code, `vnpay-${q.vnp_TransactionNo}`, b.totalVnd)) === "confirmed") await emailBookingConfirmed(code).catch(() => false); } catch (e: any) { if (e?.code !== "P2002") throw e; } }
  }
  redirect(`/pay/${code}?vnpay=${ok ? "ok" : "failed"}`);
}
