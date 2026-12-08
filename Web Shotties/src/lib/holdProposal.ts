import { prisma } from "./prisma";
import { getSettings } from "./settings";
export type HoldProposal = { ticketTypeId: string; slug: string; event: string; ticketType: string; zone: string | null; quantity: number; unitPriceVnd: number; feeVnd: number; totalVnd: number; queueEnabled: boolean };
/** Công cụ proposeHold của chatbot. CHỈ ĐỌC: soạn đề xuất để khách tự xác nhận. Việc giữ vé thật đi qua POST /api/bookings, nơi kiểm tra lại mọi điều kiện. */
export async function proposeHold(userId: string, ticketTypeId: unknown, quantity: unknown): Promise<{ proposal: HoldProposal } | { error: string }> {
  const qty = Number(quantity);
  if (typeof ticketTypeId !== "string" || !Number.isInteger(qty) || qty < 1) return { error: "Thiếu loại vé hoặc số lượng không hợp lệ" };
  const t = await prisma.ticketType.findUnique({ where: { id: ticketTypeId }, include: { event: true, zone: true } });
  if (!t || t.event.status !== "PUBLISHED" || t.event.startsAt < new Date()) return { error: "Loại vé không tồn tại hoặc sự kiện không còn mở bán. Hãy gọi getTicketTypes để lấy đúng ticketTypeId" };
  if (t.seatRows) return { error: `Loại vé này chọn ghế theo sơ đồ, không giữ qua chat được. Hãy mời khách mở trang /events/${t.event.slug}, bấm "Chọn ghế"` };
  const now = new Date();
  if (t.event.saleStartsAt && t.event.saleStartsAt > now) return { error: "Sự kiện chưa đến giờ mở bán" };
  if (t.event.saleEndsAt && t.event.saleEndsAt < now) return { error: "Sự kiện đã hết thời gian bán vé" };
  const mine = await prisma.booking.aggregate({ _sum: { quantity: true }, where: { userId, ticketTypeId, status: { in: ["PENDING", "CONFIRMED"] } } });
  const allowed = t.maxPerUser - (mine._sum.quantity ?? 0);
  if (qty > allowed) return { error: allowed > 0 ? `Tài khoản này chỉ còn mua được ${allowed} vé loại này` : "Tài khoản này đã đạt giới hạn mua loại vé này" };
  const left = t.total - t.sold - t.held;
  if (qty > left) return { error: left > 0 ? `Chỉ còn ${left} vé` : "Loại vé này đã hết" };
  const base = t.priceVnd * qty, feeVnd = Math.round((base * (await getSettings()).serviceFeePercent) / 100);
  return { proposal: { ticketTypeId: t.id, slug: t.event.slug, event: t.event.title, ticketType: t.name, zone: t.zone?.name ?? null, quantity: qty, unitPriceVnd: t.priceVnd, feeVnd, totalVnd: base + feeVnd, queueEnabled: t.event.queueEnabled } };
}
