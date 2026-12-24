import { createHash, randomBytes } from "crypto";
import { prisma } from "./prisma";
import { sendEmail, emailConfigured } from "./email";
import { verifyPassword } from "./password";

export const VERIFY_HOURS = 24;
/** EMAIL_VERIFY: "on" luôn bắt buộc, "off" tắt. Để trống: bắt buộc khi đã cấu hình gửi email (SMTP), vì chưa gửi được thư thì không ai xác minh được. */
export function emailVerificationRequired() {
  const v = process.env.EMAIL_VERIFY?.trim().toLowerCase();
  if (v === "on") return true;
  if (v === "off") return false;
  return emailConfigured();
}
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

/** Lưu yêu cầu đăng ký và gửi liên kết. Mỗi lần đăng ký có liên kết và mật khẩu riêng, nên người sau không ghi đè được yêu cầu của người trước. */
export async function startRegistration(d: { email: string; name: string; passwordHash: string }): Promise<{ ok: true; devLink?: string } | { ok: false }> {
  const production = process.env.NODE_ENV === "production";
  if (production && !process.env.APP_URL) { console.error("Thiếu APP_URL nên không tạo được liên kết xác minh email"); return { ok: false }; }
  await prisma.pendingRegistration.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  const token = randomBytes(32).toString("hex");
  const row = await prisma.pendingRegistration.create({ data: { ...d, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + VERIFY_HOURS * 3_600_000) } });
  const link = `${process.env.APP_URL || "http://localhost:3000"}/verify-email?token=${token}`;
  // Không đưa họ tên do người đăng ký nhập vào thư: thư gửi đến địa chỉ chưa xác minh, tránh bị dùng để phát tán nội dung.
  const sent = await sendEmail(d.email, "Xác minh email đăng ký SHOTTIES", `Để hoàn tất đăng ký, mở liên kết sau rồi nhập mật khẩu bạn vừa đặt (hiệu lực ${VERIFY_HOURS} giờ):\n${link}\n\nNếu bạn không đăng ký SHOTTIES, hãy bỏ qua thư này. Tài khoản chỉ được tạo khi nhập đúng mật khẩu.`);
  if (sent) return { ok: true };
  if (!production && !emailConfigured()) return { ok: true, devLink: link }; // chỉ ở môi trường dev khi CHƯA cấu hình email (gửi lỗi thì không lộ liên kết)
  await prisma.pendingRegistration.delete({ where: { id: row.id } });
  return { ok: false };
}

export type VerifyResult = { user: { id: string; role: string } } | { error: "invalid" | "password" | "exists" };
/** Hoàn tất đăng ký: cần CẢ liên kết trong thư (chứng minh sở hữu email) LẪN mật khẩu (chứng minh chính là người đã đăng ký). */
export async function finishRegistration(token: string, password: string): Promise<VerifyResult> {
  const row = await prisma.pendingRegistration.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!row || row.expiresAt < new Date()) return { error: "invalid" };
  if (!(await verifyPassword(password, row.passwordHash))) return { error: "password" };
  try {
    return await prisma.$transaction(async (tx) => {
      const used = await tx.pendingRegistration.deleteMany({ where: { id: row.id } }); // dùng một lần
      if (used.count === 0) return { error: "invalid" as const };
      if (await tx.user.findUnique({ where: { email: row.email } })) return { error: "exists" as const };
      const user = await tx.user.create({ data: { email: row.email, name: row.name, passwordHash: row.passwordHash, role: "CUSTOMER" } });
      await tx.pendingRegistration.deleteMany({ where: { email: row.email } }); // hủy các liên kết khác của cùng email
      return { user: { id: user.id, role: user.role } };
    });
  } catch (e: any) { if (e?.code === "P2002") return { error: "exists" }; throw e; }
}

/** Người này vừa đăng ký nhưng chưa xác minh? Chỉ trả true khi mật khẩu khớp, nên người lạ không dò được email nào đang chờ. */
export async function isAwaitingVerification(email: string, password: string) {
  const rows = await prisma.pendingRegistration.findMany({ where: { email, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" }, take: 3 });
  for (const r of rows) if (await verifyPassword(password, r.passwordHash)) return true;
  return false;
}
