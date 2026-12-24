import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { revenueByDay } from "@/lib/stats";
export async function GET() {
  const g = await requireRole("ORGANIZER"); if ("res" in g) return g.res;
  const evs = await prisma.event.findMany({ where: { organizerId: g.user.id }, include: { ticketTypes: true } }); // chỉ sự kiện của chính mình
  const ci = await prisma.ticket.groupBy({ by: ["eventId"], where: { eventId: { in: evs.map((e) => e.id) }, status: "CHECKED_IN" }, _count: { _all: true } });
  const rows = evs.map((e) => ({ id: e.id, title: e.title, status: e.status, total: e.ticketTypes.reduce((s, t) => s + t.total, 0), sold: e.ticketTypes.reduce((s, t) => s + t.sold, 0),
    revenueVnd: e.ticketTypes.reduce((s, t) => s + t.sold * t.priceVnd, 0), checkedIn: ci.find((c) => c.eventId === e.id)?._count._all ?? 0 }));
  return NextResponse.json({ rows, days: await revenueByDay(g.user.id) });
}
