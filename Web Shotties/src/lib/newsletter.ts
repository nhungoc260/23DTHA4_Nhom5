import { randomBytes } from "crypto";
import { prisma } from "./prisma";
/** Đăng ký nhận tin. Trả token CHỈ khi vừa đăng ký mới hoặc đăng ký lại (để gửi thư kèm liên kết hủy); đã đăng ký rồi thì trả null. */
export async function subscribe(rawEmail: string): Promise<string | null> {
  const email = rawEmail.trim().toLowerCase(), token = randomBytes(24).toString("hex");
  const made = await prisma.newsletterSubscriber.createMany({ data: [{ email, token }], skipDuplicates: true }); // hai yêu cầu cùng lúc không gây lỗi trùng
  if (made.count) return token;
  const back = await prisma.newsletterSubscriber.updateMany({ where: { email, unsubscribedAt: { not: null } }, data: { unsubscribedAt: null, consentAt: new Date(), token } });
  return back.count ? token : null;
}
export async function unsubscribe(token: string) {
  const row = await prisma.newsletterSubscriber.findUnique({ where: { token } });
  if (!row) return false;
  if (!row.unsubscribedAt) await prisma.newsletterSubscriber.update({ where: { id: row.id }, data: { unsubscribedAt: new Date() } });
  return true;
}
/** Liên kết hủy dựng từ APP_URL, không lấy từ header Host của yêu cầu (tránh bị giả mạo). Chưa cấu hình thì trả null. */
export const unsubscribeLink = (token: string) => (process.env.APP_URL ? `${process.env.APP_URL.replace(/\/+$/, "")}/unsubscribe?token=${token}` : null);
