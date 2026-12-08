import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/guard";
import { manualConfirm, refundPayment } from "@/lib/paymentsAdmin";
const msg = { invalid: "Giao dịch không ở trạng thái phù hợp", no_stock: "Đã hết vé hoặc ghế của đơn đã có người khác. Hãy hoàn tiền cho khách thay vì xác nhận", used: "Có vé đã check-in, không thể hoàn tiền" } as const;
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ action: z.enum(["confirm", "refund"]), reason: z.string().trim().min(3, "Cần ghi lý do").max(300) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  const id = (await params).id, r = p.data.action === "confirm" ? await manualConfirm(id, g.user.id, p.data.reason) : await refundPayment(id, g.user.id, p.data.reason);
  return r === "confirmed" || r === "refunded" ? NextResponse.json({ ok: true, result: r }) : NextResponse.json({ error: msg[r] }, { status: 409 });
}
