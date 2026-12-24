import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { notify } from "@/lib/notify";
import { getSettings } from "@/lib/settings";
export async function GET() {
  const g = await requireRole("ORGANIZER"); if ("res" in g) return g.res;
  const a = await prisma.staffAssignment.findMany({ where: { event: { organizerId: g.user.id } }, include: { event: { select: { title: true } }, user: { select: { email: true, name: true } } } });
  return NextResponse.json({ allowed: (await getSettings()).organizerCanAssignStaff, items: a.map((x) => ({ eventId: x.eventId, event: x.event.title, userId: x.userId, email: x.user.email, name: x.user.name })) });
}
async function owned(userId: string, eventId: string) { return prisma.event.findFirst({ where: { id: eventId, organizerId: userId } }); }
export async function POST(req: Request) {
  const g = await requireRole("ORGANIZER"); if ("res" in g) return g.res;
  if (!(await getSettings()).organizerCanAssignStaff) return NextResponse.json({ error: "Admin chưa cho phép Organizer phân công Staff" }, { status: 403 });
  const p = z.object({ eventId: z.string().uuid(), email: z.string().email() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const ev = await owned(g.user.id, p.data.eventId); if (!ev) return NextResponse.json({ error: "Không tìm thấy sự kiện" }, { status: 404 }); // chỉ sự kiện của mình
  const u = await prisma.user.findUnique({ where: { email: p.data.email.toLowerCase() } });
  if (!u || u.role !== "STAFF" || u.locked) return NextResponse.json({ error: "Email này chưa được Admin cấp vai trò Staff" }, { status: 400 });
  await prisma.staffAssignment.upsert({ where: { eventId_userId: { eventId: ev.id, userId: u.id } }, update: {}, create: { eventId: ev.id, userId: u.id } });
  await audit(g.user.id, "STAFF_ASSIGN", "Event", ev.id, u.email); await notify(u.id, "Phân công check-in", `Bạn được phân công check-in ${ev.title}.`);
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: Request) {
  const g = await requireRole("ORGANIZER"); if ("res" in g) return g.res;
  const p = z.object({ eventId: z.string().uuid(), userId: z.string().uuid() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  if (!(await owned(g.user.id, p.data.eventId))) return NextResponse.json({ error: "Không tìm thấy sự kiện" }, { status: 404 });
  const n = await prisma.staffAssignment.deleteMany({ where: p.data });
  if (n.count) { await audit(g.user.id, "STAFF_UNASSIGN", "Event", p.data.eventId, p.data.userId); await notify(p.data.userId, "Thay đổi phân công", "Một phân công check-in của bạn đã được thu hồi."); }
  return NextResponse.json({ ok: true });
}
