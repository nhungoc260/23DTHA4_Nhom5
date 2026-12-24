import { NextResponse } from "next/server";
import { expireOverdue } from "@/lib/booking";
// cron-job.org gọi định kỳ, kèm header x-cron-secret.
export async function POST(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("x-cron-secret") !== process.env.CRON_SECRET) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  return NextResponse.json({ expired: await expireOverdue() });
}
