import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { pageOf, paged } from "@/lib/paginate";
export async function GET(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const { skip, take, size, q } = pageOf(req), where = q ? { OR: [{ code: { contains: q.toUpperCase() } }, { booking: { user: { email: { contains: q, mode: "insensitive" as const } } } }] } : {};
  const [rows, total] = await Promise.all([prisma.ticket.findMany({ where, skip, take, orderBy: { code: "asc" }, include: { event: { select: { title: true } }, booking: { include: { user: { select: { email: true } }, ticketType: { select: { name: true } } } } } }), prisma.ticket.count({ where })]);
  return paged(rows.map((t) => ({ code: t.code, event: t.event.title, ticketType: t.booking.ticketType.name, seat: t.seatLabel, email: t.booking.user.email, status: t.status, checkedInAt: t.checkedInAt })), total, size);
}
