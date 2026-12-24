import { NextResponse } from "next/server";
import { z } from "zod";
import { createHash } from "crypto";
import { allow, clientIp } from "@/lib/ratelimit";
import { setSession } from "@/lib/session";
import { finishRegistration } from "@/lib/emailVerify";
const body = z.object({ token: z.string().min(20).max(200), password: z.string().min(1).max(100) });
const MESSAGES = { invalid: "Liên kết không hợp lệ, đã dùng hoặc đã hết hạn. Hãy đăng ký lại", password: "Mật khẩu không đúng với lần đăng ký này", exists: "Email này đã có tài khoản. Hãy đăng nhập" };
// Chỉ nhận POST: trình quét liên kết của hộp thư mở trang bằng GET sẽ không kích hoạt được gì.
export async function POST(req: Request) {
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: MESSAGES.invalid }, { status: 400 });
  if (!(await allow("verify-ip:" + clientIp(req), 30, 3600)) || !(await allow("verify:" + createHash("sha256").update(p.data.token).digest("hex"), 8, 3600))) return NextResponse.json({ error: "Bạn thử quá nhiều lần, vui lòng đợi" }, { status: 429 });
  const r = await finishRegistration(p.data.token, p.data.password);
  if ("error" in r) return NextResponse.json({ error: MESSAGES[r.error] }, { status: r.error === "exists" ? 409 : 400 });
  await setSession(r.user.id, r.user.role);
  return NextResponse.json({ ok: true });
}
