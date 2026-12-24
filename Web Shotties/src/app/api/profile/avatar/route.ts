import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { allow } from "@/lib/ratelimit";
import { validAvatar } from "@/lib/avatar";
const ALL = ["CUSTOMER", "ORGANIZER", "STAFF", "ADMIN"];
// Mỗi người chỉ đổi được ảnh của chính mình: id lấy từ phiên đăng nhập.
export async function POST(req: Request) {
  const g = await requireRole(...ALL); if ("res" in g) return g.res;
  if (!(await allow("avatar:" + g.user.id, 20, 3600))) return NextResponse.json({ error: "Bạn đổi ảnh quá nhiều, vui lòng thử lại sau" }, { status: 429 });
  const data = (await req.json().catch(() => null))?.data;
  if (!validAvatar(data)) return NextResponse.json({ error: "Ảnh không hợp lệ. Chỉ nhận JPG, PNG, WebP" }, { status: 400 });
  await prisma.userAvatar.upsert({ where: { userId: g.user.id }, create: { userId: g.user.id, data }, update: { data } });
  return NextResponse.json({ ok: true });
}
export async function DELETE() {
  const g = await requireRole(...ALL); if ("res" in g) return g.res;
  await prisma.userAvatar.deleteMany({ where: { userId: g.user.id } });
  return NextResponse.json({ ok: true });
}
