import { prisma } from "./prisma";
import { newBookingCode } from "./vietqr";
import { hasPass } from "./queue";
import { getSettings } from "./settings";
import { claimSeats, SeatTaken } from "./seats";
export class AppError extends Error {}

/** Trả vé của các booking hết hạn về kho. Gọi khi đặt vé và qua cron ngoài. */
export async function expireOverdue() {
  const due = await prisma.booking.findMany({ where: { status: "PENDING", expiresAt: { lt: new Date() } }, select: { id: true } });
  for (const { id } of due) await prisma.$transaction(async (tx) => {
    const b = await tx.booking.updateMany({ where: { id, status: "PENDING" }, data: { status: "EXPIRED" } });
    if (b.count === 0) return; // đã được xử lý nơi khác
    const bk = await tx.booking.findUniqueOrThrow({ where: { id } });
    await tx.ticketType.update({ where: { id: bk.ticketTypeId }, data: { held: { decrement: bk.quantity } } });
    await tx.payment.updateMany({ where: { bookingId: id, status: { in: ["PENDING", "FAILED"] } }, data: { status: "EXPIRED" } });
  });
  return due.length;
}

export async function createBooking(userId: string, ticketTypeId: string, qty: number, termsAt?: Date, seats: string[] = []) {
  await expireOverdue();
  const cfg = await getSettings(); // thời gian giữ vé và phí dịch vụ do Admin cấu hình
  // Kiểm tra hàng chờ TRƯỚC giao dịch: hasPass dùng kết nối riêng, gọi trong giao dịch có thể làm cạn pool khi nhiều người đặt cùng lúc.
  const pre = await prisma.ticketType.findUnique({ where: { id: ticketTypeId }, include: { event: true } });
  const queued = pre?.event.queueEnabled ? await hasPass(pre.eventId, userId) : null;
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`; // các yêu cầu của CÙNG một tài khoản chạy lần lượt, nên không lách được giới hạn bằng cách gửi đồng thời
    const tt = await tx.ticketType.findUnique({ where: { id: ticketTypeId }, include: { event: true } });
    if (!tt) throw new AppError("Loại vé không tồn tại hoặc đã được thay đổi, vui lòng tải lại trang");
    if (tt.event.status !== "PUBLISHED") throw new AppError("Sự kiện chưa mở bán");
    if (tt.event.saleStartsAt && tt.event.saleStartsAt > new Date()) throw new AppError("Chưa đến giờ mở bán");
    if (tt.event.saleEndsAt && tt.event.saleEndsAt < new Date()) throw new AppError("Đã hết thời gian bán vé");
    if (tt.event.queueEnabled && !queued) throw new AppError("Bạn cần vào hàng chờ và đến lượt trước khi mua vé");
    if ((await tx.booking.count({ where: { userId, status: "PENDING", ticketType: { eventId: tt.eventId } } })) >= 3) throw new AppError("Bạn đang giữ quá nhiều đơn chưa thanh toán");
    if (!Number.isInteger(qty) || qty < 1) throw new AppError("Số lượng không hợp lệ");
    const mine = await tx.booking.aggregate({ _sum: { quantity: true }, where: { userId, ticketTypeId, status: { in: ["PENDING", "CONFIRMED"] } } });
    if ((mine._sum.quantity ?? 0) + qty > tt.maxPerUser) throw new AppError(`Mỗi tài khoản mua tối đa ${tt.maxPerUser} vé loại này`);
    if (tt.seatRows) { if (seats.length !== qty || new Set(seats).size !== qty) throw new AppError(`Loại vé này chọn ghế theo sơ đồ. Hãy chọn đúng ${qty} ghế trên trang sự kiện`); }
    else if (seats.length) throw new AppError("Loại vé này không chọn ghế");
    // Cập nhật có điều kiện trong một câu lệnh: hai khách đặt đồng thời không thể vượt số vé còn.
    const n = await tx.$executeRaw`UPDATE "TicketType" SET held = held + ${qty} WHERE id = ${ticketTypeId} AND total - sold - held >= ${qty}`;
    if (n === 0) throw new AppError("Không đủ vé");
    const base = tt.priceVnd * qty, totalVnd = base + Math.round((base * cfg.serviceFeePercent) / 100);
    const booking = await tx.booking.create({ data: { code: newBookingCode(), userId, ticketTypeId, quantity: qty, totalVnd, termsAcceptedAt: termsAt,
      expiresAt: new Date(Date.now() + cfg.holdMinutes * 60_000), payment: { create: { amountVnd: totalVnd } } } });
    if (seats.length) await claimSeats(tx, ticketTypeId, seats, booking.id).catch((e) => { if (e instanceof SeatTaken) throw new AppError(e.message); throw e; }); // lỗi ghế thì cả giao dịch bị hủy
    return booking;
  });
}
