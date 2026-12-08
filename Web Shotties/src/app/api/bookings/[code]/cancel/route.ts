import { NextResponse } from "next/server";
import { requireRole } from "@/lib/guard";
import { allow } from "@/lib/ratelimit";
import { cancelBooking } from "@/lib/cancelBooking";
export async function POST(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const g = await requireRole("CUSTOMER", "ORGANIZER", "STAFF", "ADMIN"); if ("res" in g) return g.res;
  if (!(await allow("cancel:" + g.user.id, 20, 600))) return NextResponse.json({ error: "Bạn thử quá nhiều lần, vui lòng đợi vài phút" }, { status: 429 });
  const r = await cancelBooking((await params).code, g.user.id);
  if (r === "not_found") return NextResponse.json({ error: "Không tìm thấy đơn" }, { status: 404 });
  if (r === "not_pending") return NextResponse.json({ error: "Đơn đã được xử lý nên không hủy được" }, { status: 409 });
  if (r === "has_money") return NextResponse.json({ error: "Đơn đã nhận một giao dịch đang chờ kiểm tra nên không hủy được. Hãy liên hệ hỗ trợ kèm mã đơn" }, { status: 409 });
  return NextResponse.json({ ok: true });
}
