import { prisma } from "./prisma";
export type CheckInResult = { ok: true; event: string; code: string; seat?: string | null } | { ok: false; reason: string };
/** Check-in nguyên tử: updateMany có điều kiện status=VALID nên nhiều thiết bị quét cùng lúc chỉ một bên thành công. */
export async function checkInTicket(key: string, staff: { id: string; role: string }): Promise<CheckInResult> {
  key = key.trim();
  const log = (result: string, ticketId?: string) => prisma.checkIn.create({ data: { scannedCode: key.slice(0, 80), result, ticketId, staffId: staff.id } });
  const t = await prisma.ticket.findFirst({ where: { OR: [{ qrToken: key }, { code: key.toUpperCase() }] }, include: { event: true } });
  if (!t) { await log("NOT_FOUND"); return { ok: false, reason: "Vé không tồn tại" }; }
  if (staff.role === "STAFF" && !(await prisma.staffAssignment.findUnique({ where: { eventId_userId: { eventId: t.eventId, userId: staff.id } } }))) {
    await log("WRONG_EVENT", t.id); return { ok: false, reason: "Vé không thuộc sự kiện bạn được phân công" };
  }
  if (t.status === "CANCELLED" || t.status === "REFUNDED" || t.status === "INVALID") { await log(t.status, t.id); return { ok: false, reason: "Vé đã bị hủy hoặc hoàn tiền" }; }
  const n = await prisma.ticket.updateMany({ where: { id: t.id, status: "VALID" }, data: { status: "CHECKED_IN", checkedInAt: new Date() } });
  if (n.count === 0) { await log("ALREADY_USED", t.id); return { ok: false, reason: "Vé đã được sử dụng" }; }
  await log("OK", t.id);
  return { ok: true, event: t.event.title, code: t.code, seat: t.seatLabel };
}
