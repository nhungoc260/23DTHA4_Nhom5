import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { queueStatus } from "@/lib/queue";
export async function POST(req: Request) {
  const g = await requireRole("CUSTOMER", "ORGANIZER", "STAFF", "ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ eventId: z.string().uuid(), token: z.string().optional() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  if (process.env.TURNSTILE_SECRET) { // CAPTCHA miễn phí (Cloudflare Turnstile) chống bot vào hàng chờ
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET, response: p.data.token ?? "" }) });
    if (!(await r.json()).success) return NextResponse.json({ error: "Xác minh CAPTCHA thất bại" }, { status: 400 });
  }
  const ev = await prisma.event.findUnique({ where: { id: p.data.eventId } });
  if (!ev || ev.status !== "PUBLISHED" || !ev.queueEnabled) return NextResponse.json({ error: "Sự kiện không có hàng chờ" }, { status: 400 });
  const st = await queueStatus(ev.id, g.user.id);
  if (st.state === "expired") await prisma.waitingEntry.delete({ where: { eventId_userId: { eventId: ev.id, userId: g.user.id } } }); // hết lượt: xếp lại cuối hàng
  if (st.state === "none" || st.state === "expired") await prisma.waitingEntry.create({ data: { eventId: ev.id, userId: g.user.id } });
  return NextResponse.json(await queueStatus(ev.id, g.user.id));
}
