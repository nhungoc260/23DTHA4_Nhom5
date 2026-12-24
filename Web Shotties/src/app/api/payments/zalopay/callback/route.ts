import { NextResponse } from "next/server";
import { readCallback } from "@/lib/zalopay";
import { settle } from "@/lib/settle";
const reply = (return_code: number, return_message: string) => NextResponse.json({ return_code, return_message });
/** Callback của ZaloPay (POST JSON {data, mac, type}). return_code 1 là đã nhận, 2 là từ chối. */
export async function POST(req: Request) {
  const c = readCallback(await req.json().catch(() => null));
  if (!c) return reply(2, "invalid callback");
  const r = await settle({ ...c, success: true, failNote: "" });
  return r === "unknown" ? reply(2, "order not found") : reply(1, "success");
}
