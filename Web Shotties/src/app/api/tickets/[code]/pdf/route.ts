import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { makeTicketPdf } from "@/lib/ticketPdf";
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const s = await getSession(); if (!s) return NextResponse.json({ error: "Bạn cần đăng nhập" }, { status: 401 });
  const t = await prisma.ticket.findUnique({ where: { code: (await params).code.toUpperCase() }, include: { event: { include: { venue: true } }, booking: { include: { user: true, ticketType: { include: { zone: true } } } } } });
  if (!t || t.booking.userId !== s.userId) return NextResponse.json({ error: "Không tìm thấy vé" }, { status: 404 }); // chỉ chủ vé tải được
  if (t.status !== "VALID" && t.status !== "CHECKED_IN") return NextResponse.json({ error: "Vé không còn hiệu lực" }, { status: 400 });
  const pdf = await makeTicketPdf({ event: t.event.title, startsAt: t.event.startsAt, venue: t.event.venue?.name, ticketType: t.booking.ticketType.name, zone: t.booking.ticketType.zone?.name, seat: t.seatLabel, code: t.code, holder: t.booking.user.name, qrToken: t.qrToken });
  return new Response(Buffer.from(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="ve-${t.code}.pdf"` } });
}
