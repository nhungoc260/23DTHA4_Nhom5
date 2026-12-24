import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
const ALL = ["CUSTOMER", "ORGANIZER", "STAFF", "ADMIN"];
export async function GET() {
  const g = await requireRole(...ALL); if ("res" in g) return g.res;
  const f = await prisma.favorite.findMany({ where: { userId: g.user.id, event: { status: "PUBLISHED" } }, include: { event: true }, orderBy: { createdAt: "desc" } });
  return NextResponse.json(f.map((x) => ({ id: x.event.id, slug: x.event.slug, title: x.event.title, city: x.event.city, startsAt: x.event.startsAt })));
}
export async function POST(req: Request) { // bật/tắt yêu thích
  const g = await requireRole(...ALL); if ("res" in g) return g.res;
  const p = z.object({ eventId: z.string().uuid() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const key = { userId_eventId: { userId: g.user.id, eventId: p.data.eventId } };
  if (await prisma.favorite.findUnique({ where: key })) { await prisma.favorite.delete({ where: key }); return NextResponse.json({ favorite: false }); }
  const ev = await prisma.event.findUnique({ where: { id: p.data.eventId } });
  if (!ev || ev.status !== "PUBLISHED") return NextResponse.json({ error: "Không tìm thấy sự kiện" }, { status: 404 });
  await prisma.favorite.create({ data: { userId: g.user.id, eventId: ev.id } }); return NextResponse.json({ favorite: true });
}
