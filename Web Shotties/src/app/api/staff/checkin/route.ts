import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/guard";
import { checkInTicket } from "@/lib/checkin";
export async function POST(req: Request) {
  const g = await requireRole("STAFF", "ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ code: z.string().min(3).max(200) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Mã không hợp lệ" }, { status: 400 });
  return NextResponse.json(await checkInTicket(p.data.code, g.user));
}
