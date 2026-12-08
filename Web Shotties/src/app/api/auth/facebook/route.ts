import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/session";
import { safeNext } from "@/lib/safeNext";
import { appUrl } from "@/lib/gateway";
import { dialogUrl, facebookEnabled, sealState, STATE_COOKIE } from "@/lib/facebook";
/** Bắt đầu đăng nhập (hoặc liên kết, ?link=1) bằng Facebook: tạo state ngẫu nhiên, lưu trong cookie đã ký, chuyển sang Facebook. */
export async function GET(req: NextRequest) {
  if (!facebookEnabled()) return NextResponse.redirect(`${appUrl()}/login?fb=unavailable`);
  const link = req.nextUrl.searchParams.get("link") === "1", s = link ? await getSession() : null;
  if (link && !s) return NextResponse.redirect(`${appUrl()}/login?next=/account/profile`);
  const state = crypto.randomUUID() + crypto.randomUUID();
  const res = NextResponse.redirect(dialogUrl(state));
  res.cookies.set(STATE_COOKIE, await sealState({ state, next: link ? "/account/profile" : safeNext(req.nextUrl.searchParams.get("next")), ...(s ? { linkUserId: s.userId } : {}) }), { httpOnly: true, secure: true, sameSite: "lax", path: "/api/auth/facebook", maxAge: 600 });
  return res;
}
