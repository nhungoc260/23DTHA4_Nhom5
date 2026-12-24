import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { pageOf, paged } from "@/lib/paginate";
export async function GET(req: Request) {
  const g = await requireRole("ORGANIZER"); if ("res" in g) return g.res;
  const { skip, take, size, q, p } = pageOf(req), eventId = p.get("eventId") || undefined;
  const where = { ticketType: { event: { organizerId: g.user.id, ...(eventId ? { id: eventId } : {}) } }, ...(q ? { OR: [{ code: { contains: q.toUpperCase() } }, { user: { email: { contains: q, mode: "insensitive" as const } } }, { user: { name: { contains: q, mode: "insensitive" as const } } }] } : {}) };
  const [rows, total] = await Promise.all([prisma.booking.findMany({ where, skip, take, orderBy: { createdAt: "desc" }, include: { user: { select: { name: true, email: true } }, ticketType: { include: { event: { select: { title: true } } } } } }), prisma.booking.count({ where })]);
  return paged(rows.map((b) => ({ code: b.code, customer: b.user.name, email: b.user.email, event: b.ticketType.event.title, ticketType: b.ticketType.name, quantity: b.quantity, totalVnd: b.totalVnd, status: b.status, createdAt: b.createdAt })), total, size);
}
