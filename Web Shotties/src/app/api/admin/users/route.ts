import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
const SIZE = 10;
export async function GET(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const u = new URL(req.url), q = u.searchParams.get("q")?.trim(), page = Math.max(1, parseInt(u.searchParams.get("page") ?? "1") || 1);
  const where = q ? { OR: [{ email: { contains: q, mode: "insensitive" as const } }, { name: { contains: q, mode: "insensitive" as const } }] } : {};
  const [items, total] = await Promise.all([prisma.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * SIZE, take: SIZE, select: { id: true, email: true, name: true, role: true, locked: true, avatar: { select: { data: true } } } }), prisma.user.count({ where })]);
  return NextResponse.json({ items: items.map((u) => ({ ...u, avatar: u.avatar?.data ?? null })), pages: Math.max(1, Math.ceil(total / SIZE)) });
}
