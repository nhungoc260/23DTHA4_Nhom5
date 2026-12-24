import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { pageOf, paged } from "@/lib/paginate";
export async function GET(req: Request) {
  const g = await requireRole("ORGANIZER"); if ("res" in g) return g.res;
  const { skip, take, size, q, p } = pageOf(req), eventId = p.get("eventId") || undefined;
  const where = { event: { organizerId: g.user.id, ...(eventId ? { id: eventId } : {}) }, ...(q ? { OR: [{ code: { contains: q.toUpperCase() } }, { booking: { user: { email: { contains: q, mode: "insensitive" as const } } } }, { booking: { user: { name: { contains: q, mode: "insensitive" as const } } } }] } : {}) };
  const [rows, total] = await Promise.all([prisma.ticket.findMany({ where, skip, take, orderBy: { code: "asc" }, include: { booking: { include: { user: { select: { name: true, email: true } }, ticketType: { select: { name: true } } } } } }), prisma.ticket.count({ where })]);
  return paged(rows.map((t) => ({ code: t.code, name: t.booking.user.name, email: t.booking.user.email, ticketType: t.booking.ticketType.name, seat: t.seatLabel, status: t.status, checkedInAt: t.checkedInAt })), total, size);
}
