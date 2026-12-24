import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/guard";
import { AppError, createBooking } from "@/lib/booking";
const body = z.object({ ticketTypeId: z.string().uuid(), quantity: z.number().int(), seats: z.array(z.string().regex(/^[A-Z][0-9]{1,2}$/)).max(20).optional(), acceptTerms: z.literal(true, { message: "Bạn cần đồng ý Điều khoản sử dụng và Chính sách hoàn vé" }) });
export async function POST(req: Request) {
  const g = await requireRole("CUSTOMER", "ORGANIZER", "STAFF", "ADMIN"); if ("res" in g) return g.res; // tài khoản bị khóa bị chặn
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues.find((i) => i.path[0] === "acceptTerms")?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  try { const b = await createBooking(g.user.id, p.data.ticketTypeId, p.data.quantity, new Date(), p.data.seats); return NextResponse.json({ code: b.code }); }
  catch (e) { if (e instanceof AppError) return NextResponse.json({ error: e.message }, { status: 400 }); throw e; }
}
