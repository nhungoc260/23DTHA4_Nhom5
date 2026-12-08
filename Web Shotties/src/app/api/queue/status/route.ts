import { NextResponse } from "next/server";
import { requireRole } from "@/lib/guard";
import { queueStatus } from "@/lib/queue";
export async function GET(req: Request) {
  const g = await requireRole("CUSTOMER", "ORGANIZER", "STAFF", "ADMIN"); if ("res" in g) return g.res;
  const id = new URL(req.url).searchParams.get("eventId") ?? "";
  return NextResponse.json(await queueStatus(id, g.user.id));
}
