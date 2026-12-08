import { NextResponse, type NextRequest } from "next/server";
const EXEMPT = ["/api/payments/sepay", "/api/payments/webhook", "/api/payments/vnpay/ipn", "/api/payments/momo/ipn", "/api/payments/zalopay/callback", "/api/cron/"];
export function middleware(req: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method) || EXEMPT.some((p) => req.nextUrl.pathname.startsWith(p))) return NextResponse.next();
  const origin = req.headers.get("origin"); if (!origin) return NextResponse.next();
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try { if (new URL(origin).host === host) return NextResponse.next(); } catch {}
  return NextResponse.json({ error: "Yêu cầu từ nguồn không hợp lệ" }, { status: 403 });
}
export const config = { matcher: "/api/:path*" };
