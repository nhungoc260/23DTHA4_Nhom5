import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { confirmPayment } from "@/lib/confirm";
import { emailBookingConfirmed } from "@/lib/bookingEmail";
export async function POST(req: Request) {
  if (process.env.PAYMENT_MODE !== "demo") return NextResponse.json({ error: "Chế độ demo đang tắt" }, { status: 403 });
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Bạn cần đăng nhập" }, { status: 401 });
  const p = z.object({ code: z.string(), outcome: z.enum(["success", "fail"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const b = await prisma.booking.findUnique({ where: { code: p.data.code } });
  if (!b || b.userId !== s.userId) return NextResponse.json({ error: "Không tìm thấy đơn" }, { status: 404 });
  if (p.data.outcome === "fail") {
    await prisma.payment.updateMany({ where: { bookingId: b.id, status: "PENDING" }, data: { status: "FAILED", note: "Demo: thất bại" } });
    return NextResponse.json({ result: "failed" });
  }
  const result = await confirmPayment(b.code, "DEMO-" + crypto.randomUUID(), b.totalVnd);
  if (result === "confirmed") await emailBookingConfirmed(b.code).catch(() => false);
  return NextResponse.json({ result });
}
