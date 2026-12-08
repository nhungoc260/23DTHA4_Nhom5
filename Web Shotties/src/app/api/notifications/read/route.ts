import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
export async function POST() {
  const s = await getSession(); if (!s) return NextResponse.json({ error: "Bạn cần đăng nhập" }, { status: 401 });
  await prisma.notification.updateMany({ where: { userId: s.userId, readAt: null }, data: { readAt: new Date() } });
  return NextResponse.json({ ok: true });
}
