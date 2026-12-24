import { NextResponse } from "next/server";
import { z } from "zod";
import { unsubscribe } from "@/lib/newsletter";
// Chỉ hủy bằng POST: bộ quét thư tự mở liên kết (GET) sẽ không vô tình hủy đăng ký.
export async function POST(req: Request) {
  const p = z.object({ token: z.string().regex(/^[0-9a-f]{48}$/) }).safeParse(await req.json().catch(() => null));
  if (!p.success || !(await unsubscribe(p.data.token))) return NextResponse.json({ error: "Liên kết hủy đăng ký không hợp lệ hoặc đã cũ" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
