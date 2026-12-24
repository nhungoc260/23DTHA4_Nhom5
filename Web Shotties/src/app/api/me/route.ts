import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
export async function GET() {
  const s = await getSession(); if (!s) return NextResponse.json(null);
  const u = await prisma.user.findUnique({ where: { id: s.userId }, select: { name: true, role: true, locked: true } });
  if (!u || u.locked) return NextResponse.json(null);
  // lỗi đọc ảnh không được làm người dùng trông như đã đăng xuất
  const a = await prisma.userAvatar.findUnique({ where: { userId: s.userId }, select: { data: true } }).catch(() => null);
  return NextResponse.json({ name: u.name, role: u.role, avatar: a?.data ?? null });
}
