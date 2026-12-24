import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { pageOf, paged } from "@/lib/paginate";
const ST = ["PENDING", "SUCCESS", "FAILED", "NEEDS_REVIEW", "EXPIRED", "REFUNDED"];
export async function GET(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const { skip, take, size, q, p } = pageOf(req), st = p.get("status") ?? "";
  const where = { ...(ST.includes(st) ? { status: st as any } : {}), ...(q ? { OR: [{ booking: { code: { contains: q.toUpperCase() } } }, { providerTxId: { contains: q } }] } : {}) };
  const [rows, total] = await Promise.all([prisma.payment.findMany({ where, skip, take, orderBy: { updatedAt: "desc" }, include: { booking: { select: { code: true, status: true } } } }), prisma.payment.count({ where })]);
  return paged(rows.map((x) => ({ id: x.id, code: x.booking.code, bookingStatus: x.booking.status, amountVnd: x.amountVnd, status: x.status, providerTxId: x.providerTxId, note: x.note, updatedAt: x.updatedAt })), total, size);
}
