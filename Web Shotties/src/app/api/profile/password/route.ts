import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { hashPassword, verifyPassword } from "@/lib/password";
import { allow } from "@/lib/ratelimit";
export async function POST(req: Request) {
  const g = await requireRole("CUSTOMER", "ORGANIZER", "STAFF", "ADMIN"); if ("res" in g) return g.res;
  if (!(await allow("pw:" + g.user.id, 10, 3600))) return NextResponse.json({ error: "Bạn thử quá nhiều lần, vui lòng đợi" }, { status: 429 });
  const p = z.object({ current: z.string().optional(), password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(100) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  if (g.user.passwordHash && !(await verifyPassword(p.data.current ?? "", g.user.passwordHash))) return NextResponse.json({ error: "Mật khẩu hiện tại không đúng" }, { status: 400 });
  await prisma.user.update({ where: { id: g.user.id }, data: { passwordHash: await hashPassword(p.data.password) } }); return NextResponse.json({ ok: true });
}
