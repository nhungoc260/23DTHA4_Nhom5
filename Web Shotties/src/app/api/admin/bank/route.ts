import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { verifyPassword } from "@/lib/password";
import { allow } from "@/lib/ratelimit";
import { sendEmail } from "@/lib/email";
import { bankEditAllowed, getBankAccount, saveBankAccount } from "@/lib/bankAccount";
import { ACCOUNT_PATTERN, BIN_PATTERN, bankName } from "@/lib/banks";
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
export async function GET() {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  return NextResponse.json({ ...(await getBankAccount()), editable: bankEditAllowed(), hasPassword: !!g.user.passwordHash }, { headers: { "Cache-Control": "no-store" } });
}
/** Đổi tài khoản nhận tiền. Đây là thao tác chuyển hướng tiền của khách: cần quyền Admin, nhập lại mật khẩu, và báo cho mọi Admin. */
export async function PUT(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  if (!bankEditAllowed()) return bad("Việc đổi tài khoản trên web đang bị khóa (BANK_EDIT=off)", 403);
  const p = z.object({ bin: z.string().trim().regex(BIN_PATTERN, "Mã BIN gồm 6 chữ số, bắt đầu bằng 9704"), accountNo: z.string().trim().regex(ACCOUNT_PATTERN, "Số tài khoản gồm 6 đến 19 chữ số hoặc chữ cái, viết liền"),
    password: z.string().min(1, "Hãy nhập mật khẩu của bạn").max(100), verified: z.literal(true, { message: "Hãy quét thử mã QR và xác nhận đúng người nhận" }) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return bad(p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ");
  if (!g.user.passwordHash) return bad("Tài khoản Admin này chưa có mật khẩu. Hãy tạo mật khẩu trong mục Hồ sơ trước");
  if (!(await allow("bank:" + g.user.id, 5, 3600))) return bad("Bạn thử quá nhiều lần, vui lòng đợi", 429); // chặn dò mật khẩu
  if (!(await verifyPassword(p.data.password, g.user.passwordHash))) { await audit(g.user.id, "BANK_UPDATE_DENIED", "SystemSetting", "bankAccount", "Sai mật khẩu"); return bad("Mật khẩu không đúng", 403); }
  const before = await getBankAccount().catch(() => null), after = { bin: p.data.bin, accountNo: p.data.accountNo };
  if (before?.bin === after.bin && before.accountNo === after.accountNo) return bad("Đây đang là tài khoản nhận tiền hiện tại");
  await saveBankAccount(after);
  const show = (a: { bin: string; accountNo: string } | null) => (a?.accountNo ? `${bankName(a.bin)} ${a.accountNo}` : "chưa rõ");
  const detail = `${show(before)} -> ${show(after)}`, text = `${g.user.email} vừa đổi tài khoản nhận tiền: ${detail}. Nếu bạn không biết việc này, hãy đổi lại ngay, khóa tài khoản đó và kiểm tra sao kê.`;
  await audit(g.user.id, "BANK_UPDATE", "SystemSetting", "bankAccount", detail);
  const admins = await prisma.user.findMany({ where: { role: "ADMIN", locked: false }, select: { id: true, email: true } });
  await prisma.notification.createMany({ data: admins.map((a) => ({ userId: a.id, title: "Đổi tài khoản nhận tiền", body: text })) });
  await Promise.all(admins.map((a) => sendEmail(a.email, "SHOTTIES: tài khoản nhận tiền vừa được đổi", text)));
  return NextResponse.json({ ok: true });
}
