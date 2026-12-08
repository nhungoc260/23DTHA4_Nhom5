import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
const SIZE = 10;
export async function GET(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const page = Math.max(1, parseInt(new URL(req.url).searchParams.get("page") ?? "1") || 1);
  const [items, total] = await Promise.all([prisma.auditLog.findMany({ orderBy: { at: "desc" }, skip: (page - 1) * SIZE, take: SIZE }), prisma.auditLog.count()]);
  return NextResponse.json({ items, total, pages: Math.max(1, Math.ceil(total / SIZE)) });
}
