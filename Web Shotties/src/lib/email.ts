import nodemailer from "nodemailer";
export const emailConfigured = () => !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.MAIL_FROM);
/** Gửi email qua SMTP nếu đã cấu hình. Trả true CHỈ khi gửi thành công; chưa cấu hình hoặc lỗi thì trả false (website vẫn hoạt động). */
export async function sendEmail(to: string, subject: string, text: string): Promise<boolean> {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !MAIL_FROM) return false;
  try {
    const t = nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT ?? 587), secure: Number(SMTP_PORT) === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
    await t.sendMail({ from: MAIL_FROM, to, subject, text }); return true;
  } catch (e) { console.error("Gửi email thất bại", e); return false; }
}
