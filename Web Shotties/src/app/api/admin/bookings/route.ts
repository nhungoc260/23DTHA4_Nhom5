import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { pageOf, paged } from "@/lib/paginate";
export async function GET(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const { skip, take, size, q } = pageOf(req), where = q ? { OR: [{ code: { contains: q.toUpperCase() } }, { user: { email: { contains: q, mode: "insensitive" as const } } }] } : {};
  const [rows, total] = await Promise.all([prisma.booking.findMany({ where, skip, take, orderBy: { createdAt: "desc" }, include: { user: { select: { email: true } }, ticketType: { include: { event: { select: { title: true } } } }, payment: { select: { status: true } } } }), prisma.booking.count({ where })]);
  return paged(rows.map((b) => ({ code: b.code, email: b.user.email, event: b.ticketType.event.title, ticketType: b.ticketType.name, quantity: b.quantity, totalVnd: b.totalVnd, status: b.status, payment: b.payment?.status, createdAt: b.createdAt })), total, size);
}
