import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
// Cấp vai trò ORGANIZER hoặc STAFF cho một email (người đó đăng nhập Google bằng email này). Tạo tài khoản nếu chưa có.
export async function POST(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ email: z.string().email(), role: z.enum(["ORGANIZER", "STAFF", "CUSTOMER"]) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const email = p.data.email.toLowerCase();
  const u = await prisma.user.upsert({ where: { email }, update: { role: p.data.role }, create: { email, name: email, role: p.data.role } });
  await audit(g.user.id, "ROLE_SET", "User", u.id, p.data.role);
  return NextResponse.json({ ok: true });
}
