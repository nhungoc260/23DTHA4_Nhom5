import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { checkStructure, createTicketTypes, eventBody, looseFields, slugOf } from "@/lib/eventInput";
export async function GET() {
  const g = await requireRole("ORGANIZER"); if ("res" in g) return g.res;
  return NextResponse.json(await prisma.event.findMany({ where: { organizerId: g.user.id }, include: { ticketTypes: true, zones: true }, orderBy: { startsAt: "asc" } })); // chỉ sự kiện của chính mình
}
export async function POST(req: Request) {
  const g = await requireRole("ORGANIZER", "ADMIN"); if ("res" in g) return g.res;
  const p = eventBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  const d = p.data, bad = (m: string) => NextResponse.json({ error: m }, { status: 400 });
  if (new Date(d.startsAt) < new Date()) return bad("Ngày diễn ra đã qua");
  const err = await checkStructure(d); if (err) return bad(err);
  const admin = g.user.role === "ADMIN", status = !d.submit ? "DRAFT" : admin ? "APPROVED" : "PENDING_APPROVAL"; // Admin tạo thì không cần tự duyệt
  const ev = await prisma.$transaction(async (tx) => {
    const e = await tx.event.create({ data: { ...looseFields(d), slug: slugOf(d.title), startsAt: new Date(d.startsAt), venueId: d.venueId || null, status, organizerId: admin ? null : g.user.id, zones: { create: d.zones } } });
    await createTicketTypes(tx, e.id, d.ticketTypes);
    return e;
  });
  await audit(g.user.id, status === "DRAFT" ? "EVENT_DRAFT" : "EVENT_SUBMIT", "Event", ev.id, status);
  return NextResponse.json({ id: ev.id, status: ev.status });
}
