import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { VENUE_ERROR, venueBody } from "@/lib/venueInput";
/** Nhà tổ chức sửa địa điểm do chính mình gửi khi chưa được duyệt; sửa xong quay về trạng thái chờ duyệt. Địa điểm đã duyệt chỉ admin sửa. */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireRole("ORGANIZER"); if ("res" in g) return g.res;
  const p = venueBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: VENUE_ERROR }, { status: 400 });
  const id = (await params).id;
  const n = await prisma.venue.updateMany({ where: { id, createdById: g.user.id, status: { in: ["PENDING", "REJECTED"] } }, data: { ...p.data, status: "PENDING" } });
  if (!n.count) return NextResponse.json({ error: "Chỉ sửa được địa điểm của bạn khi đang chờ duyệt hoặc bị từ chối" }, { status: 409 });
  await audit(g.user.id, "VENUE_UPDATE", "Venue", id, p.data.name);
  return NextResponse.json({ ok: true });
}
