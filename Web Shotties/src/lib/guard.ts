import { NextResponse } from "next/server";
import { prisma } from "./prisma";
import { getSession } from "./session";
/** Kiểm tra quyền ở backend. Đọc lại role từ DB mỗi lần, nên đổi quyền hoặc khóa tài khoản có hiệu lực ngay. */
export async function requireRole(...roles: string[]) {
  const s = await getSession();
  if (!s) return { res: NextResponse.json({ error: "Bạn cần đăng nhập" }, { status: 401 }) };
  const user = await prisma.user.findUnique({ where: { id: s.userId } });
  if (!user || user.locked || !roles.includes(user.role)) return { res: NextResponse.json({ error: "Không đủ quyền" }, { status: 403 }) };
  return { user };
}
export const audit = (actorId: string, action: string, entity: string, entityId: string, detail?: string) =>
  prisma.auditLog.create({ data: { actorId, action, entity, entityId, detail } });
