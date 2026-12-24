import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { confirmPayment } from "@/lib/confirm";
import { emailBookingConfirmed } from "@/lib/bookingEmail";
import { validDemoQrToken } from "@/lib/demoQr";
/** Trang điện thoại mở từ QR thanh toán thử. Không cần đăng nhập: quyền đến từ mã đã ký trong QR. Chỉ chạy ở chế độ demo. */
const input = z.object({ code: z.string().max(32), token: z.string().max(100), action: z.enum(["info", "success", "fail"]) });
const json = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function POST(req: Request) {
  if (process.env.PAYMENT_MODE !== "demo") return json({ error: "Chế độ demo đang tắt" }, 403);
  const p = input.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "Dữ liệu không hợp lệ" }, 400);
  const { code, token, action } = p.data;
  const b = await prisma.booking.findUnique({ where: { code }, include: { ticketType: { include: { event: true } } } });
  if (!b || !validDemoQrToken(token, b.code, b.expiresAt)) return json({ error: "Mã QR không hợp lệ" }, 404);
  const state = b.status === "CONFIRMED" ? "paid" : b.status === "PENDING" && b.expiresAt > new Date() && b.ticketType.event.status !== "CANCELLED" ? "payable" : "closed";
  const order = { code: b.code, event: b.ticketType.event.title, ticketType: b.ticketType.name, quantity: b.quantity, amountVnd: b.totalVnd, expiresAt: b.expiresAt };
  if (action === "info" || state === "paid") return json({ ...order, state }); // quét hoặc bấm lại sau khi đã trả: không ghi thêm giao dịch
  if (state === "closed") return json({ error: "Đơn không còn thanh toán được" }, 409);
  if (action === "fail") {
    await prisma.payment.updateMany({ where: { bookingId: b.id, status: "PENDING" }, data: { status: "FAILED", note: "Khách hủy thanh toán QR" } });
    return json({ ...order, state: "failed" });
  }
  // Mã giao dịch cố định theo đơn: hai lần bấm cùng lúc được coi là một giao dịch, không sinh ghi chú "giao dịch thừa".
  const result = await confirmPayment(b.code, "QR-" + b.code, b.totalVnd);
  if (result === "confirmed") await emailBookingConfirmed(b.code).catch(() => false);
  if (result !== "confirmed" && result !== "already") return json({ error: "Đơn không còn thanh toán được" }, 409);
  return json({ ...order, state: "paid" });
}
