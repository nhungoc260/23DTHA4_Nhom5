import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { ARTIST_ERROR, artistBody } from "@/lib/artistInput";
export async function GET() {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  return NextResponse.json(await prisma.artist.findMany({ orderBy: { name: "asc" } }));
}
export async function POST(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = artistBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: ARTIST_ERROR }, { status: 400 });
  const slug = p.data.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + crypto.randomUUID().slice(0, 4);
  const a = await prisma.artist.create({ data: { ...p.data, imageUrl: p.data.imageUrl || null, slug } });
  await audit(g.user.id, "ARTIST_CREATE", "Artist", a.id);
  return NextResponse.json({ id: a.id });
}
