import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { notify } from "@/lib/notify";
export async function GET() {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const s = await prisma.user.findMany({ where: { role: "STAFF" }, include: { assignments: { include: { event: { select: { id: true, title: true } } } } }, orderBy: { email: "asc" } });
  return NextResponse.json(s.map((u) => ({ id: u.id, email: u.email, name: u.name, locked: u.locked, events: u.assignments.map((a) => a.event) })));
}
export async function DELETE(req: Request) { // thu hồi phân công
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ userId: z.string().uuid(), eventId: z.string().uuid() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const n = await prisma.staffAssignment.deleteMany({ where: p.data });
  if (n.count) { await audit(g.user.id, "STAFF_UNASSIGN", "Event", p.data.eventId, p.data.userId); await notify(p.data.userId, "Thay đổi phân công", "Một phân công check-in của bạn đã được thu hồi."); }
  return NextResponse.json({ ok: true });
}
