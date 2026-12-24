import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { ticketGroup, ticketLabel } from "@/lib/ticketView";
export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "Bạn cần đăng nhập" }, { status: 401 });
  const ts = await prisma.ticket.findMany({ where: { booking: { userId: s.userId } }, include: { event: { include: { venue: true } }, booking: { include: { ticketType: true } } }, orderBy: [{ event: { startsAt: "asc" } }, { code: "asc" }] });
  return NextResponse.json(await Promise.all(ts.map(async (t) => { const group = ticketGroup(t.status, t.event.startsAt, t.event.status);
    return { code: t.code, status: t.status, group, label: ticketLabel(t.status, group), event: t.event.title, startsAt: t.event.startsAt, venue: t.event.venue?.name ?? t.event.city, ticketType: t.booking.ticketType.name, seat: t.seatLabel,
      qr: t.status === "VALID" ? await QRCode.toDataURL(t.qrToken, { margin: 1, width: 280 }) : null }; }))); // QR chỉ chứa token ngẫu nhiên, chỉ trả cho vé còn dùng được
}
