import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { OCCUPYING } from "@/lib/seats";
/** Sơ đồ ghế công khai: chỉ trả ghế nào đã có người, không trả ai giữ hay đơn nào. Đơn quá hạn coi như ghế trống (lúc đặt, hệ thống trả đơn quá hạn trước). */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const t = await prisma.ticketType.findUnique({ where: { id: (await params).id }, include: { event: true } });
  if (!t || t.event.status !== "PUBLISHED" || !t.seatRows || !t.seatsPerRow) return NextResponse.json({ error: "Không có sơ đồ ghế" }, { status: 404 });
  const taken = await prisma.seat.findMany({ where: { ticketTypeId: t.id, booking: { OR: [{ status: "CONFIRMED" }, { status: { in: [...OCCUPYING] }, expiresAt: { gt: new Date() } }] } }, select: { label: true } });
  return NextResponse.json({ rows: t.seatRows, perRow: t.seatsPerRow, maxPerUser: t.maxPerUser, taken: taken.map((s) => s.label) }, { headers: { "Cache-Control": "no-store" } });
}
