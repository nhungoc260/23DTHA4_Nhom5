import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { eventRevenueByDay } from "@/lib/stats";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireRole("ORGANIZER"); if ("res" in g) return g.res;
  const id = (await params).id;
  const e = await prisma.event.findFirst({ where: { id, organizerId: g.user.id }, include: { ticketTypes: { include: { zone: true } } } }); // chỉ sự kiện của chính mình
  if (!e) return NextResponse.json({ error: "Không tìm thấy sự kiện" }, { status: 404 });
  const [checkedIn, tickets, refunded, days] = await Promise.all([prisma.ticket.count({ where: { eventId: id, status: "CHECKED_IN" } }), prisma.ticket.count({ where: { eventId: id, status: { in: ["VALID", "CHECKED_IN"] } } }), prisma.ticket.count({ where: { eventId: id, status: "REFUNDED" } }), eventRevenueByDay(id)]);
  const byType = e.ticketTypes.map((t) => ({ name: t.name, zone: t.zone?.name ?? null, priceVnd: t.priceVnd, sold: t.sold, total: t.total, revenueVnd: t.sold * t.priceVnd }));
  return NextResponse.json({ title: e.title, status: e.status, startsAt: e.startsAt, byType, days, tickets, checkedIn, refunded, sold: byType.reduce((s, t) => s + t.sold, 0), total: byType.reduce((s, t) => s + t.total, 0), revenueVnd: byType.reduce((s, t) => s + t.revenueVnd, 0) });
}
