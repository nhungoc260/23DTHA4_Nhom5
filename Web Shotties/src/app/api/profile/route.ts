import { facebookEnabled } from "@/lib/facebook";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
const ALL = ["CUSTOMER", "ORGANIZER", "STAFF", "ADMIN"];
export async function GET() {
  const g = await requireRole(...ALL); if ("res" in g) return g.res;
  const a = await prisma.userAvatar.findUnique({ where: { userId: g.user.id }, select: { data: true } }).catch(() => null);
  return NextResponse.json({ avatar: a?.data ?? null, name: g.user.name, email: g.user.email, role: g.user.role, hasPassword: !!g.user.passwordHash, facebookLinked: !!g.user.facebookId, facebookAvailable: facebookEnabled() });
}
export async function PATCH(req: Request) {
  const g = await requireRole(...ALL); if ("res" in g) return g.res;
  const p = z.object({ name: z.string().trim().min(2, "Tên quá ngắn").max(80) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  await prisma.user.update({ where: { id: g.user.id }, data: { name: p.data.name } }); return NextResponse.json({ ok: true });
}
