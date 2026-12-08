import { prisma } from "./prisma";
/** Gọi khi người dùng vừa CHỨNG MINH họ sở hữu email (Google đã xác minh, hoặc đặt lại mật khẩu qua thư).
 *  Tài khoản do đăng nhập Facebook tạo ra có email chưa được chứng minh: gỡ liên kết Facebook đó, vì người tạo có thể không phải chủ email. */
export async function claimVerifiedEmail(userId: string) {
  const r = await prisma.user.updateMany({ where: { id: userId, emailUnverified: true }, data: { emailUnverified: false, facebookId: null } });
  if (r.count) await prisma.auditLog.create({ data: { actorId: userId, action: "FACEBOOK_UNLINK_UNVERIFIED", entity: "User", entityId: userId } });
}
