import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { claimVerifiedEmail } from "@/lib/verifiedEmail";
import { allow, clientIp } from "@/lib/ratelimit";
export async function POST(req: Request) {
  if (!(await allow("reset:" + clientIp(req), 10, 3600))) return NextResponse.json({ error: "Bạn thử quá nhiều lần, vui lòng đợi" }, { status: 429 });
  const p = z.object({ token: z.string().min(20).max(200), password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(100) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  const hash = createHash("sha256").update(p.data.token).digest("hex"), passwordHash = await hashPassword(p.data.password);
  const ok = await prisma.$transaction(async (tx) => {
    const used = await tx.passwordReset.updateMany({ where: { tokenHash: hash, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } }); // dùng một lần
    if (used.count === 0) return false;
    const r = await tx.passwordReset.findUniqueOrThrow({ where: { tokenHash: hash } });
    await tx.user.update({ where: { id: r.userId }, data: { passwordHash } }); return r.userId;
  });
  if (ok) await claimVerifiedEmail(ok);
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Liên kết không hợp lệ hoặc đã hết hạn" }, { status: 400 });
}
