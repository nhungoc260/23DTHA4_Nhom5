import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { revenueByDay } from "@/lib/stats";
export async function GET() {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const [roles, events, sold, rev, orders, confirmed, pay, evs, days] = await Promise.all([
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }), prisma.event.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.ticketType.aggregate({ _sum: { sold: true } }), prisma.payment.aggregate({ where: { status: "SUCCESS" }, _sum: { amountVnd: true } }),
    prisma.booking.count(), prisma.booking.count({ where: { status: "CONFIRMED" } }), prisma.payment.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.event.findMany({ include: { ticketTypes: true } }), revenueByDay()]);
  const top = evs.map((e) => ({ label: e.title, value: e.ticketTypes.reduce((s, t) => s + t.sold, 0) })).sort((a, b) => b.value - a.value).slice(0, 5);
  const count = (a: { _count: { _all: number } }[], k: string, key: string) => (a as any[]).find((x) => x[key] === k)?._count._all ?? 0;
  return NextResponse.json({ users: roles.reduce((s, r) => s + r._count._all, 0), organizers: count(roles, "ORGANIZER", "role"), staff: count(roles, "STAFF", "role"),
    pending: count(events, "PENDING_APPROVAL", "status"), published: count(events, "PUBLISHED", "status"), eventsTotal: events.reduce((s, e) => s + e._count._all, 0),
    ticketsSold: sold._sum.sold ?? 0, revenueVnd: rev._sum.amountVnd ?? 0, orders, confirmed,
    paySuccess: count(pay, "SUCCESS", "status"), payFailed: count(pay, "FAILED", "status"), payReview: count(pay, "NEEDS_REVIEW", "status"), top, days });
}
