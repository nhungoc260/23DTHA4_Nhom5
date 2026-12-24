import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { z } from "zod";
import { confirmPayment } from "@/lib/confirm";
import { emailBookingConfirmed } from "@/lib/bookingEmail";
// Webhook SePay (đối chiếu tài liệu developer.sepay.vn): header "Authorization: Apikey <khóa>", transferType in|out, id duy nhất để chống trùng, phản hồi {"success": true}.
const body = z.object({ id: z.number().int(), transferType: z.string(), transferAmount: z.number().int(), content: z.string().nullish(), code: z.string().nullish() });
const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export async function POST(req: Request) {
  const key = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!key || !same(req.headers.get("authorization") ?? "", `Apikey ${key}`)) return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ success: false, message: "Bad request" }, { status: 400 });
  const d = p.data; if (d.transferType !== "in") return NextResponse.json({ success: true, ignored: "tiền ra" });
  const text = `${d.code ?? ""} ${d.content ?? ""}`.toUpperCase(), code = text.match(/SHT[A-Z0-9]{8}/)?.[0] ?? text.replace(/[^A-Z0-9]/g, "").match(/SHT[A-Z0-9]{8}/)?.[0]; // ngân hàng có thể bỏ khoảng trắng
  if (!code) return NextResponse.json({ success: true, ignored: "không có mã đơn" });
  try { const result = await confirmPayment(code, `sepay-${d.id}`, d.transferAmount); if (result === "confirmed") await emailBookingConfirmed(code).catch(() => false); return NextResponse.json({ success: true, result }); }
  catch (e: any) { if (e?.code === "P2002") return NextResponse.json({ success: true, result: "duplicate" }); throw e; }
}
