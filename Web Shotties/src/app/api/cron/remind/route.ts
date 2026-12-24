import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
// Nhắc sự kiện diễn ra trong 24 giờ tới. Gọi định kỳ (cron-job.org) kèm header x-cron-secret. Mỗi sự kiện chỉ nhắc một lần.
export async function POST(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("x-cron-secret") !== process.env.CRON_SECRET) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const now = new Date(), evs = await prisma.event.findMany({ where: { status: "PUBLISHED", reminderSentAt: null, startsAt: { gt: now, lte: new Date(now.getTime() + 864e5) } }, select: { id: true, title: true } });
  let notified = 0;
  for (const ev of evs) {
    if (!(await prisma.event.updateMany({ where: { id: ev.id, reminderSentAt: null }, data: { reminderSentAt: now } })).count) continue; // giành quyền gửi: tránh gửi trùng
    const holders = await prisma.ticket.findMany({ where: { eventId: ev.id, status: "VALID" }, select: { booking: { select: { userId: true } } } });
    const staff = await prisma.staffAssignment.findMany({ where: { eventId: ev.id }, select: { userId: true } });
    const rows = [...new Set(holders.map((h) => h.booking.userId))].map((userId) => ({ userId, title: "Sự kiện sắp diễn ra", body: `${ev.title} diễn ra trong vòng 24 giờ tới. Hãy chuẩn bị vé QR của bạn.` }))
      .concat(staff.map((s) => ({ userId: s.userId, title: "Sự kiện sắp diễn ra", body: `Bạn được phân công check-in ${ev.title}, sự kiện diễn ra trong vòng 24 giờ tới.` })));
    await prisma.notification.createMany({ data: rows }); notified += rows.length;
  }
  return NextResponse.json({ events: evs.length, notified });
}
