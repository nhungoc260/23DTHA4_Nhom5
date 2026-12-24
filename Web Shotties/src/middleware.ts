import { NextResponse, type NextRequest } from "next/server";
// Chống CSRF lớp bổ sung: yêu cầu ghi (POST, PUT, PATCH, DELETE) vào API từ trình duyệt phải cùng nguồn gốc (Origin trùng Host). Webhook và cron dùng khóa bí mật nên được miễn.
const EXEMPT = ["/api/payments/sepay", "/api/payments/webhook", "/api/payments/vnpay/ipn", "/api/payments/momo/ipn", "/api/payments/zalopay/callback", "/api/cron/"];
export function middleware(req: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method) || EXEMPT.some((p) => req.nextUrl.pathname.startsWith(p))) return NextResponse.next();
  const origin = req.headers.get("origin"); if (!origin) return NextResponse.next(); // không phải yêu cầu từ trang web của trình duyệt (cURL, máy chủ)
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try { if (new URL(origin).host === host) return NextResponse.next(); } catch {}
  return NextResponse.json({ error: "Yêu cầu từ nguồn không hợp lệ" }, { status: 403 });
}
export const config = { matcher: "/api/:path*" };
