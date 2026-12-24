import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { pageOf, paged } from "@/lib/paginate";
export async function GET(req: Request) {
  const g = await requireRole("STAFF", "ADMIN"); if ("res" in g) return g.res;
  const { skip, take, size, q } = pageOf(req), where = { staffId: g.user.id, ...(q ? { scannedCode: { contains: q } } : {}) }; // chỉ lượt quét của chính mình
  const [rows, total] = await Promise.all([prisma.checkIn.findMany({ where, skip, take, orderBy: { at: "desc" }, include: { ticket: { select: { code: true, event: { select: { title: true } } } } } }), prisma.checkIn.count({ where })]);
  return paged(rows.map((c) => ({ at: c.at, code: c.ticket?.code ?? c.scannedCode, event: c.ticket?.event.title ?? "—", result: c.result })), total, size);
}
