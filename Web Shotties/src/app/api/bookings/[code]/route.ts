import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { vietQrImageUrl } from "@/lib/vietqr";
import { getBankAccount } from "@/lib/bankAccount";
import { demoQrPath } from "@/lib/demoQr";
import { vnpayEnabled } from "@/lib/vnpay";
import { momoEnabled } from "@/lib/momo";
import { zalopayEnabled } from "@/lib/zalopay";
import { onepayEnabled } from "@/lib/onepay";
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Bạn cần đăng nhập" }, { status: 401 });
  const b = await prisma.booking.findUnique({ where: { code: (await params).code }, include: { payment: true, ticketType: { include: { event: true } } } });
  if (!b || b.userId !== s.userId) return NextResponse.json({ error: "Không tìm thấy đơn" }, { status: 404 }); // chỉ chủ đơn xem được
  // Đơn còn thanh toán được? Chỉ khi đó mới trả mã QR và các cách thanh toán, để khách không chuyển tiền vào đơn đã đóng.
  const status = b.status === "PENDING" && b.expiresAt <= new Date() ? "EXPIRED" : b.status; // quá giờ nhưng tác vụ dọn chưa chạy
  const payable = status === "PENDING" && b.ticketType.event.status !== "CANCELLED";
  return NextResponse.json({ code: b.code, status, payable, paymentStatus: b.payment?.status, amountVnd: b.totalVnd, expiresAt: b.expiresAt,
    event: b.ticketType.event.title, eventSlug: b.ticketType.event.status === "PUBLISHED" ? b.ticketType.event.slug : null, ticketType: b.ticketType.name, quantity: b.quantity,
    ...(payable ? { qrUrl: vietQrImageUrl(b.totalVnd, b.code, await getBankAccount()), demo: process.env.PAYMENT_MODE === "demo", demoQr: process.env.PAYMENT_MODE === "demo" ? demoQrPath(b.code, b.expiresAt) : null, autoBank: !!process.env.PAYMENT_WEBHOOK_SECRET, vnpay: vnpayEnabled(), gateways: [momoEnabled() && "momo", zalopayEnabled() && "zalopay", onepayEnabled() && "onepay"].filter(Boolean) } : {}) }, // không trả số tài khoản hay tên chủ tài khoản dạng chữ
    { headers: { "Cache-Control": "no-store" } });
}
