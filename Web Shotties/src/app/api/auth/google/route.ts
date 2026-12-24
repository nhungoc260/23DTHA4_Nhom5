import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setSession } from "@/lib/session";
import { claimVerifiedEmail } from "@/lib/verifiedEmail";
// Chuyển từ dự án cũ (GoogleIdTokenVerifier.java): Google kiểm tra chữ ký/hạn, mình kiểm aud, iss, email_verified.
const body = z.object({ credential: z.string().min(20) });
export async function POST(req: Request) {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return NextResponse.json({ error: "Đăng nhập Google chưa được cấu hình" }, { status: 503 });
  const r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(parsed.data.credential));
  if (!r.ok) return NextResponse.json({ error: "Token Google không hợp lệ" }, { status: 401 });
  const c = await r.json();
  const okIss = c.iss === "accounts.google.com" || c.iss === "https://accounts.google.com";
  if (c.aud !== clientId || !okIss || String(c.email_verified) !== "true" || !c.email)
    return NextResponse.json({ error: "Token Google không hợp lệ" }, { status: 401 });
  // Đăng nhập mạng xã hội chỉ tạo/đăng nhập CUSTOMER. Không tự nâng quyền.
  const user = await prisma.user.upsert({
    where: { email: String(c.email).toLowerCase() },
    update: {}, create: { email: String(c.email).toLowerCase(), name: c.name ?? c.email, role: "CUSTOMER" },
  });
  if (user.locked) return NextResponse.json({ error: "Tài khoản đã bị khóa" }, { status: 403 });
  await claimVerifiedEmail(user.id);
  await setSession(user.id, user.role);
  return NextResponse.json({ ok: true, role: user.role });
}
