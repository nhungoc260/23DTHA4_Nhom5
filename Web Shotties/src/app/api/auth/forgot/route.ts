import { NextResponse } from "next/server";
import { createHash, randomBytes } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { sendEmail, emailConfigured } from "@/lib/email";
import { allow, clientIp } from "@/lib/ratelimit";
export async function POST(req: Request) {
  if (!(await allow("forgot:" + clientIp(req), 5, 3600))) return NextResponse.json({ error: "Bạn thử quá nhiều lần, vui lòng đợi" }, { status: 429 });
  const p = z.object({ email: z.string().trim().email() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Email không hợp lệ" }, { status: 400 });
  const u = await prisma.user.findUnique({ where: { email: p.data.email.toLowerCase() } }); let devLink: string | undefined;
  if (u && !u.locked) {
    const token = randomBytes(32).toString("hex");
    await prisma.passwordReset.create({ data: { userId: u.id, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + 30 * 60_000) } });
    const link = `${process.env.APP_URL || "http://localhost:3000"}/reset-password?token=${token}`;
    const sent = await sendEmail(u.email, "Đặt lại mật khẩu SHOTTIES", `Bấm vào liên kết để đặt lại mật khẩu (hiệu lực 30 phút):\n${link}\n\nNếu không phải bạn yêu cầu, hãy bỏ qua email này.`);
    if (!sent && !emailConfigured() && process.env.NODE_ENV !== "production") devLink = link; // chỉ ở môi trường dev khi chưa cấu hình email
  }
  return NextResponse.json({ ok: true, message: "Nếu email tồn tại, hướng dẫn đặt lại mật khẩu đã được gửi.", devLink }); // luôn cùng một phản hồi
}
