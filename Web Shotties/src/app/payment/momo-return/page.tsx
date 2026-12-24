import { redirect } from "next/navigation";
import { bookingCodeOf } from "@/lib/gateway";
import { verifyMomo } from "@/lib/momo";
import { settle } from "@/lib/settle";
import { BadReturn } from "@/components/BadReturn";
export const dynamic = "force-dynamic";
// Khách quay về từ MoMo. Chỉ xử lý khi chữ ký đúng; xác nhận idempotent nên IPN và trang này chạy cả hai cũng không tạo vé trùng.
export default async function Return({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, (Array.isArray(v) ? v[0] : v) ?? ""]));
  if (!verifyMomo(q)) return <BadReturn />;
  const code = bookingCodeOf(q.orderId ?? ""), ok = q.resultCode === "0";
  if ((await settle({ code, amountVnd: Number(q.amount), success: ok, txId: `momo-${q.transId}`, failNote: `MoMo mã ${q.resultCode}` })) === "unknown") return <BadReturn />;
  redirect(`/pay/${code}?gw=momo${ok ? "" : "&failed=1"}`);
}
