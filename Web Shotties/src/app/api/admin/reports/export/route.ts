import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { csv, csvResponse } from "@/lib/csv";
export async function GET() {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const evs = await prisma.event.findMany({ include: { ticketTypes: true, organizer: { select: { email: true } } }, orderBy: { startsAt: "asc" } });
  return csvResponse("bao-cao-su-kien.csv", csv([["Sự kiện", "Thành phố", "Trạng thái", "Organizer", "Vé bán", "Tổng vé", "Doanh thu (VND)"],
    ...evs.map((e) => [e.title, e.city, e.status, e.organizer?.email ?? "Admin", e.ticketTypes.reduce((s, t) => s + t.sold, 0), e.ticketTypes.reduce((s, t) => s + t.total, 0), e.ticketTypes.reduce((s, t) => s + t.sold * t.priceVnd, 0)])]));
}
