import { prisma } from "./prisma";
import { sendEmail } from "./email";
export async function emailBookingConfirmed(code: string) {
  const b = await prisma.booking.findUnique({ where: { code }, include: { user: true, ticketType: { include: { event: true } } } });
  if (!b) return false;
  return sendEmail(b.user.email, `Vé SHOTTIES: ${b.ticketType.event.title}`,
    `Xin chào ${b.user.name},\n\nĐơn ${b.code} đã thanh toán thành công (${b.quantity} vé ${b.ticketType.name}). Xem vé và mã QR tại mục "Vé của tôi" trên website.\n\nSHOTTIES`);
}
