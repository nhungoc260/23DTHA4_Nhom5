import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { notify } from "@/lib/notify";
export async function POST(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ email: z.string().email(), eventId: z.string().uuid() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const u = await prisma.user.findUnique({ where: { email: p.data.email.toLowerCase() } });
  if (!u || u.role !== "STAFF") return NextResponse.json({ error: "Email này chưa được cấp vai trò STAFF" }, { status: 400 });
  await prisma.staffAssignment.upsert({ where: { eventId_userId: { eventId: p.data.eventId, userId: u.id } }, update: {}, create: { eventId: p.data.eventId, userId: u.id } });
  await audit(g.user.id, "STAFF_ASSIGN", "Event", p.data.eventId, u.email);
  await notify(u.id, "Phân công check-in", "Bạn được phân công vào một sự kiện mới. Xem tại mục Check-in.");
  return NextResponse.json({ ok: true });
}
