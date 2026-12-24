import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { buildPaymentUrl, vnpayEnabled } from "@/lib/vnpay";
export async function POST(req: Request) {
  const g = await requireRole("CUSTOMER", "ORGANIZER", "STAFF", "ADMIN"); if ("res" in g) return g.res;
  if (!vnpayEnabled()) return NextResponse.json({ error: "Cổng VNPay chưa được cấu hình" }, { status: 503 });
  const p = z.object({ code: z.string().min(5).max(20) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const b = await prisma.booking.findUnique({ where: { code: p.data.code }, include: { ticketType: { select: { event: { select: { status: true } } } } } });
  if (!b || b.userId !== g.user.id) return NextResponse.json({ error: "Không tìm thấy đơn" }, { status: 404 }); // chỉ chủ đơn
  if (b.status !== "PENDING" || b.expiresAt < new Date() || b.ticketType.event.status === "CANCELLED") return NextResponse.json({ error: "Đơn đã hết hạn hoặc đã xử lý" }, { status: 409 });
  return NextResponse.json({ url: buildPaymentUrl({ code: b.code, amountVnd: b.totalVnd, ip: req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "127.0.0.1", expiresAt: b.expiresAt }) });
}
