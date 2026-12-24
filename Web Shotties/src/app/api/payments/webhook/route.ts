import { NextResponse } from "next/server";
import { z } from "zod";
import { confirmPayment } from "@/lib/confirm";
import { emailBookingConfirmed } from "@/lib/bookingEmail";
const body = z.object({ transactionId: z.string().min(1), amountVnd: z.number().int().positive(), content: z.string() });
export async function POST(req: Request) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-webhook-secret") !== secret) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const code = p.data.content.toUpperCase().match(/SHT[A-Z0-9]{8}/)?.[0];
  if (!code) return NextResponse.json({ ok: true, ignored: "no booking code" });
  try { const result = await confirmPayment(code, p.data.transactionId, p.data.amountVnd); if (result === "confirmed") await emailBookingConfirmed(code).catch(() => false); return NextResponse.json({ ok: true, result }); }
  catch (e: any) { if (e?.code === "P2002") return NextResponse.json({ ok: true, result: "duplicate" }); throw e; }
}
