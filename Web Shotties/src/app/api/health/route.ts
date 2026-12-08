import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
/** Kiểm tra sau khi triển khai: ứng dụng chạy và kết nối được database. Không trả thông tin nhạy cảm. */
export async function GET() {
  try { await prisma.$queryRaw`SELECT 1`; return NextResponse.json({ ok: true, db: true }); }
  catch { return NextResponse.json({ ok: false, db: false }, { status: 503 }); }
}
