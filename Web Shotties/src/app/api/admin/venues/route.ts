import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
export async function GET() {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  return NextResponse.json(await prisma.venue.findMany({ include: { createdBy: { select: { email: true } } }, orderBy: [{ status: "asc" }, { createdAt: "desc" }] }));
}
