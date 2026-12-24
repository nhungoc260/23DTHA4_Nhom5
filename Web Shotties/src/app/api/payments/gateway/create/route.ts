import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { allow } from "@/lib/ratelimit";
import { GatewayError, type PayOrder } from "@/lib/gateway";
import { momoEnabled, momoPayUrl } from "@/lib/momo";
import { zalopayEnabled, zalopayPayUrl } from "@/lib/zalopay";
import { onepayEnabled, onepayPayUrl } from "@/lib/onepay";
const GATEWAYS = { momo: [momoEnabled, momoPayUrl], zalopay: [zalopayEnabled, zalopayPayUrl], onepay: [onepayEnabled, async (o: PayOrder) => onepayPayUrl(o)] } as const;
export async function POST(req: Request) {
  const g = await requireRole("CUSTOMER", "ORGANIZER", "STAFF", "ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ code: z.string().min(5).max(20), gateway: z.enum(["momo", "zalopay", "onepay"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const [enabled, payUrl] = GATEWAYS[p.data.gateway];
  if (!enabled()) return NextResponse.json({ error: "Cổng thanh toán này chưa được cấu hình" }, { status: 503 });
  const b = await prisma.booking.findUnique({ where: { code: p.data.code }, include: { ticketType: { select: { event: { select: { status: true } } } } } });
  if (!b || b.userId !== g.user.id) return NextResponse.json({ error: "Không tìm thấy đơn" }, { status: 404 }); // chỉ chủ đơn
  if (b.status !== "PENDING" || b.expiresAt < new Date() || b.ticketType.event.status === "CANCELLED") return NextResponse.json({ error: "Đơn đã hết hạn hoặc đã xử lý" }, { status: 409 });
  if (!(await allow("gateway:" + g.user.id, 20, 600))) return NextResponse.json({ error: "Bạn thử quá nhiều lần, vui lòng đợi vài phút" }, { status: 429 });
  try { return NextResponse.json({ url: await payUrl({ code: b.code, amountVnd: b.totalVnd, ip: req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "127.0.0.1", expiresAt: b.expiresAt }) }); }
  catch (e) { if (e instanceof GatewayError) return NextResponse.json({ error: e.message }, { status: 502 }); throw e; }
}
