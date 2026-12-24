import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { pageOf, paged } from "@/lib/paginate";
export async function GET(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const { skip, take, size, q } = pageOf(req), where = q ? { OR: [{ scannedCode: { contains: q } }, { staff: { email: { contains: q, mode: "insensitive" as const } } }] } : {};
  const [rows, total] = await Promise.all([prisma.checkIn.findMany({ where, skip, take, orderBy: { at: "desc" }, include: { staff: { select: { email: true } }, ticket: { select: { code: true, event: { select: { title: true } } } } } }), prisma.checkIn.count({ where })]);
  return paged(rows.map((c) => ({ at: c.at, code: c.ticket?.code ?? c.scannedCode, event: c.ticket?.event.title ?? "—", result: c.result, staff: c.staff.email })), total, size);
}
