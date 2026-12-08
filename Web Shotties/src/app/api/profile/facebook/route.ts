import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
/** Hủy liên kết Facebook. Cần có mật khẩu trước, để tài khoản không mất đường đăng nhập. */
export async function DELETE() {
  const g = await requireRole("CUSTOMER", "ORGANIZER", "STAFF", "ADMIN"); if ("res" in g) return g.res;
  if (!g.user.passwordHash) return NextResponse.json({ error: "Hãy tạo mật khẩu trước khi hủy liên kết, để bạn không mất cách đăng nhập" }, { status: 400 });
  await prisma.user.update({ where: { id: g.user.id }, data: { facebookId: null } });
  await audit(g.user.id, "FACEBOOK_UNLINK", "User", g.user.id);
  return NextResponse.json({ ok: true });
}
