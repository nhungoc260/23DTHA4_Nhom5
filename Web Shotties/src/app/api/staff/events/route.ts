import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
export async function GET() {
  const g = await requireRole("STAFF", "ADMIN"); if ("res" in g) return g.res;
  const evs = await prisma.event.findMany({ where: { status: "PUBLISHED", ...(g.user.role === "STAFF" ? { assignments: { some: { userId: g.user.id } } } : {}) }, select: { id: true, title: true, city: true, startsAt: true, venue: { select: { name: true } } }, orderBy: { startsAt: "asc" } });
  const [tot, used] = await Promise.all([prisma.ticket.groupBy({ by: ["eventId"], where: { eventId: { in: evs.map((e) => e.id) }, status: { in: ["VALID", "CHECKED_IN"] } }, _count: { _all: true } }), prisma.ticket.groupBy({ by: ["eventId"], where: { eventId: { in: evs.map((e) => e.id) }, status: "CHECKED_IN" }, _count: { _all: true } })]);
  return NextResponse.json(evs.map((e) => ({ ...e, venue: e.venue?.name ?? null, total: tot.find((x) => x.eventId === e.id)?._count._all ?? 0, checkedIn: used.find((x) => x.eventId === e.id)?._count._all ?? 0 })));
}
