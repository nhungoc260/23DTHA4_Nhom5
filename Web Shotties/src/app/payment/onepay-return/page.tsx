import { redirect } from "next/navigation";
import { bookingCodeOf } from "@/lib/gateway";
import { verifyOnepay } from "@/lib/onepay";
import { settle } from "@/lib/settle";
import { BadReturn } from "@/components/BadReturn";
export const dynamic = "force-dynamic";
// Khách quay về từ OnePAY. Chỉ xử lý khi chữ ký đúng; xác nhận idempotent nên IPN và trang này chạy cả hai cũng không tạo vé trùng.
export default async function Return({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, (Array.isArray(v) ? v[0] : v) ?? ""]));
  if (!verifyOnepay(q)) return <BadReturn />;
  const code = bookingCodeOf(q.vpc_MerchTxnRef ?? ""), ok = q.vpc_TxnResponseCode === "0";
  if ((await settle({ code, amountVnd: Number(q.vpc_Amount) / 100, success: ok, txId: `onepay-${q.vpc_TransactionNo}`, failNote: `OnePAY mã ${q.vpc_TxnResponseCode}` })) === "unknown") return <BadReturn />;
  redirect(`/pay/${code}?gw=onepay${ok ? "" : "&failed=1"}`);
}
