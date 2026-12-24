import { NextResponse } from "next/server";
import { VENUE_ERROR, venueBody } from "@/lib/venueInput";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
export async function GET() {
  const g = await requireRole("ORGANIZER", "ADMIN"); if ("res" in g) return g.res;
  const list = await prisma.venue.findMany({ where: { OR: [{ status: "APPROVED" }, { createdById: g.user.id }] }, orderBy: { name: "asc" } });
  return NextResponse.json(list.map((v) => ({ ...v, editable: g.user.role === "ORGANIZER" && v.createdById === g.user.id && v.status !== "APPROVED" })));
}
export async function POST(req: Request) {
  const g = await requireRole("ORGANIZER", "ADMIN"); if ("res" in g) return g.res;
  const p = venueBody.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: VENUE_ERROR }, { status: 400 });
  const v = await prisma.venue.create({ data: { ...p.data, createdById: g.user.id, status: g.user.role === "ADMIN" ? "APPROVED" : "PENDING" } }); // Organizer gửi thì chờ duyệt
  await audit(g.user.id, "VENUE_CREATE", "Venue", v.id);
  return NextResponse.json({ id: v.id, status: v.status });
}
