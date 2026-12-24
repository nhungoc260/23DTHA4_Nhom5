import { bookingCodeOf } from "@/lib/gateway";
import { verifyOnepay } from "@/lib/onepay";
import { settle } from "@/lib/settle";
const text = (body: string, status = 200) => new Response(body, { status, headers: { "Content-Type": "text/plain" } });
/** IPN của OnePAY (GET). Đã nhận thì trả đúng chuỗi theo tài liệu OnePAY; chuỗi này chỉ xác nhận đã nhận, không phải trạng thái giao dịch. */
export async function GET(req: Request) {
  const q = Object.fromEntries(new URL(req.url).searchParams);
  if (!verifyOnepay(q)) return text("responsecode=0&desc=invalid-hash", 400);
  const r = await settle({ code: bookingCodeOf(q.vpc_MerchTxnRef ?? ""), amountVnd: Number(q.vpc_Amount) / 100, success: q.vpc_TxnResponseCode === "0", txId: `onepay-${q.vpc_TransactionNo}`, failNote: `OnePAY mã ${q.vpc_TxnResponseCode}` });
  return r === "unknown" ? text("responsecode=0&desc=order-not-found", 404) : text("responsecode=1&desc=confirm-success");
}
