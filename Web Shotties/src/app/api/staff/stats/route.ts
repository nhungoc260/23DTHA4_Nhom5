import { NextResponse } from "next/server";
import { requireRole } from "@/lib/guard";
import { staffStats } from "@/lib/staffStats";
import { csv, csvResponse } from "@/lib/csv";
export async function GET(req: Request) {
  const g = await requireRole("STAFF", "ADMIN"); if ("res" in g) return g.res;
  const u = new URL(req.url), d = await staffStats(g.user, u.searchParams.get("eventId"));
  if (u.searchParams.get("format") !== "csv") return NextResponse.json(d);
  return csvResponse("thong-ke-soat-ve.csv", csv([["Sự kiện", "Khu vực", "Tổng vé", "Đã check-in", "Chưa vào", "Đã hủy hoặc hoàn"],
    ...d.zones.map((z) => [z.event, z.zone, z.total, z.checkedIn, z.total - z.checkedIn, z.cancelled])]));
}
