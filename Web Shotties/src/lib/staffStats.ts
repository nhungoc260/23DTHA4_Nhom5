import { prisma } from "./prisma";
/** Số liệu soát vé cho nhân viên: chỉ sự kiện được phân công (Admin xem tất cả). Không có doanh thu, không có thông tin người mua. */
export async function staffStats(user: { id: string; role: string }, eventId?: string | null) {
  const scope = { status: { in: ["PUBLISHED" as const, "COMPLETED" as const] }, ...(user.role === "STAFF" ? { assignments: { some: { userId: user.id } } } : {}) };
  const options = await prisma.event.findMany({ where: scope, select: { id: true, title: true, startsAt: true, ticketTypes: { select: { id: true, name: true, eventId: true } } }, orderBy: { startsAt: "asc" } });
  // eventId lạ (không được phân công) cho ra danh sách rỗng, không lộ số liệu
  const events = eventId ? options.filter((e) => e.id === eventId) : options;
  const ids = events.map((e) => e.id), mine = { staffId: user.id, ...(eventId ? { ticket: { eventId: { in: ids } } } : {}) };
  const [tickets, teamScans, myScans] = await Promise.all([
    prisma.ticket.findMany({ where: { eventId: { in: ids } }, select: { eventId: true, status: true, checkedInAt: true, booking: { select: { ticketTypeId: true } } } }),
    prisma.checkIn.groupBy({ by: ["result"], where: { ticket: { eventId: { in: ids } } }, _count: { _all: true } }),
    prisma.checkIn.groupBy({ by: ["result"], where: mine, _count: { _all: true } }),
  ]);
  const blank = () => ({ total: 0, checkedIn: 0, cancelled: 0 });
  const byEvent = new Map(events.map((e) => [e.id, blank()]));
  const byZone = new Map(events.flatMap((e) => e.ticketTypes.map((t): [string, ReturnType<typeof blank> & { eventId: string; event: string; zone: string }] => [t.id, { ...blank(), eventId: e.id, event: e.title, zone: t.name }])));
  const hours = new Map<string, number>();
  for (const t of tickets) {
    for (const row of [byEvent.get(t.eventId), byZone.get(t.booking.ticketTypeId)]) {
      if (!row) continue;
      if (t.status === "VALID" || t.status === "CHECKED_IN") { row.total++; if (t.status === "CHECKED_IN") row.checkedIn++; } else row.cancelled++;
    }
    if (t.status === "CHECKED_IN" && t.checkedInAt) { const k = new Date(Math.floor(t.checkedInAt.getTime() / 3600000) * 3600000).toISOString(); hours.set(k, (hours.get(k) ?? 0) + 1); }
  }
  const rows = events.map((e) => ({ id: e.id, title: e.title, startsAt: e.startsAt, ...byEvent.get(e.id)! }));
  const sum = (k: "total" | "checkedIn" | "cancelled") => rows.reduce((s, r) => s + r[k], 0);
  const count = (g: typeof myScans) => Object.fromEntries(g.map((x) => [x.result, x._count._all])) as Record<string, number>;
  const team = count(teamScans);
  return {
    options: options.map((e) => ({ id: e.id, title: e.title })),
    summary: { total: sum("total"), checkedIn: sum("checkedIn"), remaining: sum("total") - sum("checkedIn"), cancelled: sum("cancelled"), rejected: Object.entries(team).reduce((s, [k, v]) => s + (k === "OK" ? 0 : v), 0) },
    events: rows, zones: [...byZone.values()],
    // 12 khung giờ gần nhất có khách vào cổng, ghi theo giờ Việt Nam
    hours: [...hours].sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([at, value]) => ({ at, value })),
    myScans: count(myScans),
  };
}
export type StaffStats = Awaited<ReturnType<typeof staffStats>>;
