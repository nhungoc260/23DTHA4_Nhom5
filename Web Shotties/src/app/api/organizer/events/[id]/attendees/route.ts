import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { csv, csvResponse } from "@/lib/csv";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireRole("ORGANIZER", "ADMIN"); if ("res" in g) return g.res;
  const e = await prisma.event.findUnique({ where: { id: (await params).id } });
  if (!e || (g.user.role === "ORGANIZER" && e.organizerId !== g.user.id)) return NextResponse.json({ error: "Không tìm thấy sự kiện" }, { status: 404 });
  const ts = await prisma.ticket.findMany({ where: { eventId: e.id }, include: { booking: { include: { user: true, ticketType: true } } }, orderBy: { code: "asc" } });
  return csvResponse("nguoi-tham-du.csv", csv([["Mã vé", "Loại vé", "Ghế", "Tên", "Email", "Trạng thái", "Check-in lúc"],
    ...ts.map((t) => [t.code, t.booking.ticketType.name, t.seatLabel ?? "", t.booking.user.name, t.booking.user.email, t.status, t.checkedInAt?.toISOString() ?? ""])]));
}
