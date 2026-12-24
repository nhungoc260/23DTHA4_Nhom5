import { prisma } from "./prisma";
type Row = { day: Date; v: bigint };
/** Doanh thu 14 ngày gần nhất theo giờ Việt Nam. Có organizerId thì chỉ tính sự kiện của Organizer đó. */
export async function revenueByDay(organizerId?: string) {
  const rows = organizerId
    ? await prisma.$queryRaw<Row[]>`SELECT (p."updatedAt" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day, SUM(p."amountVnd")::bigint AS v FROM "Payment" p JOIN "Booking" b ON b.id = p."bookingId" JOIN "TicketType" t ON t.id = b."ticketTypeId" JOIN "Event" e ON e.id = t."eventId" WHERE p.status = 'SUCCESS' AND e."organizerId" = ${organizerId} AND p."updatedAt" > now() - interval '14 days' GROUP BY day ORDER BY day`
    : await prisma.$queryRaw<Row[]>`SELECT (p."updatedAt" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day, SUM(p."amountVnd")::bigint AS v FROM "Payment" p WHERE p.status = 'SUCCESS' AND p."updatedAt" > now() - interval '14 days' GROUP BY day ORDER BY day`;
  return rows.map((r) => ({ label: r.day.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", timeZone: "UTC" }), value: Number(r.v) }));
}
/** Doanh thu 14 ngày gần nhất của MỘT sự kiện (giờ Việt Nam). */
export async function eventRevenueByDay(eventId: string) {
  const rows = await prisma.$queryRaw<{ day: Date; v: bigint }[]>`SELECT (p."updatedAt" AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS day, SUM(p."amountVnd")::bigint AS v FROM "Payment" p JOIN "Booking" b ON b.id = p."bookingId" JOIN "TicketType" t ON t.id = b."ticketTypeId" WHERE p.status = 'SUCCESS' AND t."eventId" = ${eventId} AND p."updatedAt" > now() - interval '14 days' GROUP BY day ORDER BY day`;
  return rows.map((r) => ({ label: r.day.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", timeZone: "UTC" }), value: Number(r.v) }));
}
