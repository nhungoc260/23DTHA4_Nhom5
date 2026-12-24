import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { ticketGroup, ticketLabel } from "@/lib/ticketView";
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const s = await getSession(); if (!s) return NextResponse.json({ error: "Bạn cần đăng nhập" }, { status: 401 });
  const t = await prisma.ticket.findUnique({ where: { code: (await params).code.toUpperCase() }, include: { event: { include: { venue: true } }, booking: { include: { user: true, ticketType: { include: { zone: true } } } } } });
  if (!t || t.booking.userId !== s.userId) return NextResponse.json({ error: "Không tìm thấy vé" }, { status: 404 }); // chỉ chủ vé xem được
  const group = ticketGroup(t.status, t.event.startsAt, t.event.status);
  // Các vé còn dùng được của cùng sự kiện, để chuyển qua lại khi đi theo nhóm
  const siblings = await prisma.ticket.findMany({ where: { eventId: t.eventId, booking: { userId: s.userId }, OR: [{ status: "VALID" }, { id: t.id }] }, select: { code: true }, orderBy: { code: "asc" } });
  return NextResponse.json({ code: t.code, status: t.status, group, label: ticketLabel(t.status, group), event: t.event.title, startsAt: t.event.startsAt, venue: t.event.venue?.name ?? t.event.city, address: t.event.venue?.address ?? null,
    ticketType: t.booking.ticketType.name, zone: t.booking.ticketType.zone?.name ?? null, seat: t.seatLabel, holder: t.booking.user.name, siblings: siblings.map((x) => x.code),
    qr: t.status === "VALID" ? await QRCode.toDataURL(t.qrToken, { margin: 2, width: 720, errorCorrectionLevel: "M" }) : null }, { headers: { "Cache-Control": "private, no-store" } });
}
