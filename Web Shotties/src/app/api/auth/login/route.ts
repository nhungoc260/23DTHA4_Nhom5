import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { allow, clientIp } from "@/lib/ratelimit";
import { setSession } from "@/lib/session";
import { isAwaitingVerification } from "@/lib/emailVerify";
export async function POST(req: Request) {
  const p = z.object({ email: z.string().trim().email().max(120), password: z.string().min(1).max(100) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Email hoặc mật khẩu không đúng" }, { status: 400 });
  const email = p.data.email.toLowerCase();
  if (!(await allow("login-ip:" + clientIp(req), 30, 600)) || !(await allow("login:" + email, 5, 600))) return NextResponse.json({ error: "Thử quá nhiều lần, vui lòng đợi 10 phút" }, { status: 429 });
  const u = await prisma.user.findUnique({ where: { email } });
  if (!u && (await isAwaitingVerification(email, p.data.password).catch((e) => { console.error("Không đọc được PendingRegistration (đã chạy npm run db:push chưa?)", e); return false; }))) return NextResponse.json({ error: "Email chưa được xác minh. Hãy mở liên kết trong thư đã gửi cho bạn (xem cả mục Spam), hoặc đăng ký lại để nhận liên kết mới" }, { status: 403 });
  if (!u?.passwordHash || !(await verifyPassword(p.data.password, u.passwordHash))) return NextResponse.json({ error: "Email hoặc mật khẩu không đúng" }, { status: 401 });
  if (u.locked) return NextResponse.json({ error: "Tài khoản đã bị khóa" }, { status: 403 });
  await setSession(u.id, u.role);
  return NextResponse.json({ ok: true, role: u.role });
}
