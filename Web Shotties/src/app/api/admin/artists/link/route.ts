import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
export async function POST(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ eventId: z.string().uuid(), artistId: z.string().uuid() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  await prisma.eventArtist.upsert({ where: { eventId_artistId: p.data }, update: {}, create: p.data });
  await audit(g.user.id, "ARTIST_LINK", "Event", p.data.eventId, p.data.artistId);
  return NextResponse.json({ ok: true });
}
export async function DELETE(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ eventId: z.string().uuid(), artistId: z.string().uuid() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const n = await prisma.eventArtist.deleteMany({ where: p.data });
  if (n.count) await audit(g.user.id, "ARTIST_UNLINK", "Event", p.data.eventId, p.data.artistId);
  return NextResponse.json({ ok: true });
}
