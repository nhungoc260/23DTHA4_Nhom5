import { NextResponse, type NextRequest } from "next/server";
import { getSession, setSession } from "@/lib/session";
import { audit } from "@/lib/guard";
import { appUrl } from "@/lib/gateway";
import { facebookEnabled, facebookProfile, openState, STATE_COOKIE } from "@/lib/facebook";
import { facebookLink, facebookSignIn } from "@/lib/facebookAccount";
import { afterLogin } from "@/lib/safeNext";
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams, saved = await openState(req.cookies.get(STATE_COOKIE)?.value);
  const go = (path: string) => { const r = NextResponse.redirect(appUrl() + path); r.cookies.set(STATE_COOKIE, "", { path: "/api/auth/facebook", maxAge: 0, secure: true, httpOnly: true }); return r; }; // state chỉ dùng một lần
  const fail = (why: string) => go(saved?.linkUserId ? `/account/profile?fb=${why}` : `/login?fb=${why}`);
  if (!facebookEnabled()) return fail("unavailable");
  if (!saved || !q.get("state") || q.get("state") !== saved.state) return fail("state");
  if (!q.get("code")) return fail("cancelled");
  let profile;
  try { profile = await facebookProfile(q.get("code")!); }
  catch (e) { console.error("Facebook login:", e instanceof Error ? e.message : "lỗi"); return fail("failed"); }
  if (saved.linkUserId) {
    if ((await getSession())?.userId !== saved.linkUserId) return fail("state"); // người đang đăng nhập phải đúng là người đã bấm liên kết
    const r = await facebookLink(saved.linkUserId, profile);
    if ("error" in r) return fail(r.error);
    await audit(saved.linkUserId, "FACEBOOK_LINK", "User", saved.linkUserId);
    return go("/account/profile?fb=linked");
  }
  const r = await facebookSignIn(profile);
  if ("error" in r) return fail(r.error);
  await setSession(r.user.id, r.user.role);
  return go(afterLogin(r.user.role, saved.next));
}
