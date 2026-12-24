import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
export async function GET() {
  const g = await requireRole("CUSTOMER", "ORGANIZER", "STAFF", "ADMIN"); if ("res" in g) return g.res;
  const b = await prisma.booking.findMany({ where: { userId: g.user.id }, include: { ticketType: { include: { event: true } }, payment: true }, orderBy: { createdAt: "desc" }, take: 50 }); // chỉ đơn của chính mình
  return NextResponse.json(b.map((x) => ({ code: x.code, status: x.status, paymentStatus: x.payment?.status, event: x.ticketType.event.title, eventSlug: x.ticketType.event.status === "PUBLISHED" ? x.ticketType.event.slug : null, ticketType: x.ticketType.name, quantity: x.quantity, totalVnd: x.totalVnd, expiresAt: x.expiresAt, createdAt: x.createdAt })));
}
