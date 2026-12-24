import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { ARTIST_ERROR, artistBody } from "@/lib/artistInput";
type Ctx = { params: Promise<{ id: string }> };
const missing = () => NextResponse.json({ error: "Không tìm thấy nghệ sĩ" }, { status: 404 });
export async function GET(_: Request, { params }: Ctx) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const a = await prisma.artist.findUnique({ where: { id: (await params).id }, include: { events: { include: { event: { select: { id: true, title: true, slug: true, status: true } } } } } });
  return a ? NextResponse.json({ ...a, events: a.events.map((x) => x.event) }) : missing();
}
export async function PUT(req: Request, { params }: Ctx) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = artistBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: ARTIST_ERROR }, { status: 400 });
  const id = (await params).id;
  // giữ nguyên slug để đường dẫn trang nghệ sĩ không bị hỏng khi đổi tên; imageUrl vắng mặt thì giữ ảnh cũ, chuỗi rỗng thì gỡ ảnh
  const { imageUrl, ...data } = p.data;
  const n = await prisma.artist.updateMany({ where: { id }, data: { ...data, ...(imageUrl === undefined ? {} : { imageUrl: imageUrl || null }) } });
  if (!n.count) return missing();
  await audit(g.user.id, "ARTIST_UPDATE", "Artist", id, data.name);
  return NextResponse.json({ ok: true });
}
export async function DELETE(_: Request, { params }: Ctx) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const id = (await params).id, a = await prisma.artist.findUnique({ where: { id } });
  if (!a) return missing();
  await prisma.$transaction([prisma.eventArtist.deleteMany({ where: { artistId: id } }), prisma.artist.delete({ where: { id } })]);
  await audit(g.user.id, "ARTIST_DELETE", "Artist", id, a.name);
  return NextResponse.json({ ok: true });
}
