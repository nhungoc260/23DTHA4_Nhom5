import { bookingCodeOf } from "@/lib/gateway";
import { verifyMomo } from "@/lib/momo";
import { settle } from "@/lib/settle";
/** IPN của MoMo (POST JSON). Đúng chữ ký và đã xử lý thì trả 204 theo tài liệu MoMo. */
export async function POST(req: Request) {
  const p = await req.json().catch(() => null);
  if (!p || typeof p !== "object" || !verifyMomo(p)) return new Response("invalid signature", { status: 400 });
  const code = bookingCodeOf(String(p.orderId)), success = Number(p.resultCode) === 0;
  if ((await settle({ code, amountVnd: Number(p.amount), success, txId: `momo-${p.transId}`, failNote: `MoMo mã ${p.resultCode}` })) === "unknown") return new Response("order not found", { status: 404 });
  return new Response(null, { status: 204 });
}
