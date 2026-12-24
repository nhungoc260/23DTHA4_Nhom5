import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { allow, clientIp } from "@/lib/ratelimit";
import { setSession } from "@/lib/session";
import { emailVerificationRequired, startRegistration } from "@/lib/emailVerify";
const body = z.object({ name: z.string().trim().min(2, "Tên quá ngắn").max(80), email: z.string().trim().email("Email không hợp lệ").max(120), password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(100) });
export async function POST(req: Request) {
  if (!(await allow("reg:" + clientIp(req), 10, 3600))) return NextResponse.json({ error: "Bạn thử quá nhiều lần, vui lòng đợi" }, { status: 429 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  const email = p.data.email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email } })) return NextResponse.json({ error: "Email đã được đăng ký" }, { status: 409 });
  const passwordHash = await hashPassword(p.data.password);
  if (emailVerificationRequired()) {
    // Mỗi địa chỉ mạng được yêu cầu 3 thư mỗi giờ cho một email, tổng mọi nơi tối đa 10: một người lạ không tự mình chặn được chủ email.
    if (!(await allow(`reg-mail:${email}:${clientIp(req)}`, 3, 3600)) || !(await allow("reg-mail:" + email, 10, 3600))) return NextResponse.json({ error: "Có quá nhiều yêu cầu cho email này. Hãy thử lại sau 1 giờ" }, { status: 429 });
    const r = await startRegistration({ email, name: p.data.name, passwordHash });
    if (!r.ok) return NextResponse.json({ error: "Chưa gửi được email xác minh. Vui lòng thử lại sau" }, { status: 503 });
    return NextResponse.json({ ok: true, verify: true, devLink: r.devLink }); // chưa tạo tài khoản, chưa đăng nhập
  }
  const u = await prisma.user.create({ data: { email, name: p.data.name, role: "CUSTOMER", passwordHash } });
  await setSession(u.id, u.role);
  return NextResponse.json({ ok: true });
}
