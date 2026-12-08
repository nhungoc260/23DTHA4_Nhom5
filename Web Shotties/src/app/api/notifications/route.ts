import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { notifyLink } from "@/lib/notifyLink";
export async function GET() {
  const s = await getSession(); if (!s) return NextResponse.json({ error: "Bạn cần đăng nhập" }, { status: 401 });
  const [items, unread] = await Promise.all([prisma.notification.findMany({ where: { userId: s.userId }, orderBy: { createdAt: "desc" }, take: 20 }), prisma.notification.count({ where: { userId: s.userId, readAt: null } })]);
  const role = (await prisma.user.findUnique({ where: { id: s.userId }, select: { role: true } }))?.role ?? "CUSTOMER";
  return NextResponse.json({ items: items.map((n) => ({ ...n, href: notifyLink(n, role) })), unread });
}
