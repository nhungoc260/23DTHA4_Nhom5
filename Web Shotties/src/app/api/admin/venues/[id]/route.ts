import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { notify } from "@/lib/notify";
import { VENUE_ERROR, venueBody, venueUsage } from "@/lib/venueInput";
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ action: z.enum(["approve", "reject"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const id = (await params).id, to = p.data.action === "approve" ? "APPROVED" : "REJECTED";
  const n = await prisma.venue.updateMany({ where: { id, status: "PENDING" }, data: { status: to } });
  if (n.count === 0) return NextResponse.json({ error: "Địa điểm không ở trạng thái chờ duyệt" }, { status: 409 });
  const v = await prisma.venue.findUniqueOrThrow({ where: { id } });
  await audit(g.user.id, "VENUE_" + p.data.action.toUpperCase(), "Venue", id);
  await notify(v.createdById, "Duyệt địa điểm", `Địa điểm ${v.name} ${to === "APPROVED" ? "đã được duyệt" : "bị từ chối"}.`);
  return NextResponse.json({ ok: true });
}
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = venueBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: VENUE_ERROR }, { status: 400 });
  const id = (await params).id, use = await venueUsage(id);
  if (p.data.capacity < use.minCapacity) return NextResponse.json({ error: `Sức chứa không được nhỏ hơn ${use.minCapacity} (số chỗ đã chia cho các khu của một sự kiện)` }, { status: 409 });
  const n = await prisma.venue.updateMany({ where: { id }, data: p.data });
  if (!n.count) return NextResponse.json({ error: "Không tìm thấy địa điểm" }, { status: 404 });
  await audit(g.user.id, "VENUE_UPDATE", "Venue", id, p.data.name);
  return NextResponse.json({ ok: true });
}
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const id = (await params).id;
  if ((await venueUsage(id)).events) return NextResponse.json({ error: "Địa điểm đang được sự kiện sử dụng nên không xóa được. Bạn vẫn sửa được thông tin." }, { status: 409 });
  const n = await prisma.venue.deleteMany({ where: { id } });
  if (!n.count) return NextResponse.json({ error: "Không tìm thấy địa điểm" }, { status: 404 });
  await audit(g.user.id, "VENUE_DELETE", "Venue", id);
  return NextResponse.json({ ok: true });
}
