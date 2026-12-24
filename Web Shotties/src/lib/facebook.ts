import { SignJWT, jwtVerify } from "jose";
import { appUrl, hmacHex } from "./gateway";
// Đăng nhập Facebook theo luồng mã ở máy chủ (developers.facebook.com, "Manually Build a Login Flow"). App Secret không bao giờ gửi xuống trình duyệt.
export const facebookEnabled = () => !!(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET);
const version = () => process.env.FACEBOOK_API_VERSION || "v27.0";
const graph = () => process.env.FACEBOOK_GRAPH_URL || "https://graph.facebook.com"; // chỉ đổi khi kiểm thử
const dialog = () => process.env.FACEBOOK_DIALOG_URL || `https://www.facebook.com/${version()}/dialog/oauth`;
export const redirectUri = () => `${appUrl()}/api/auth/facebook/callback`;
export const STATE_COOKIE = "shotties_fb_state";
const key = () => new TextEncoder().encode((process.env.SESSION_SECRET || "") + ":facebook-state"); // khóa riêng, cookie này không dùng làm phiên đăng nhập được
export type FbState = { state: string; next: string; linkUserId?: string };
export const sealState = (s: FbState) => new SignJWT({ ...s }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("10m").sign(key());
export async function openState(token?: string): Promise<FbState | null> {
  if (!token) return null;
  try { return (await jwtVerify(token, key())).payload as unknown as FbState; } catch { return null; }
}
export const dialogUrl = (state: string) => `${dialog()}?${new URLSearchParams({ client_id: process.env.FACEBOOK_APP_ID!, redirect_uri: redirectUri(), state, response_type: "code", scope: "public_profile,email" })}`;
async function get(path: string, params: Record<string, string>) {
  const r = await fetch(`${graph()}${path}?${new URLSearchParams(params)}`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`Facebook trả lỗi ${r.status}`); // không ghi URL vì có bí mật
  return r.json();
}
/** Đổi mã lấy token, kiểm token đúng là cấp cho app này, rồi đọc hồ sơ. Ném lỗi nếu bất kỳ bước nào không khớp. */
export async function facebookProfile(code: string): Promise<{ id: string; name: string; email: string | null }> {
  const id = process.env.FACEBOOK_APP_ID!, secret = process.env.FACEBOOK_APP_SECRET!;
  const token = (await get(`/${version()}/oauth/access_token`, { client_id: id, client_secret: secret, redirect_uri: redirectUri(), code })).access_token;
  if (typeof token !== "string") throw new Error("Không có access token");
  const info = (await get(`/debug_token`, { input_token: token, access_token: `${id}|${secret}` })).data;
  if (!info?.is_valid || String(info.app_id) !== id || !info.user_id) throw new Error("Token không hợp lệ");
  const me = await get(`/${version()}/me`, { fields: "id,name,email", access_token: token, appsecret_proof: hmacHex(secret, token) });
  if (String(me.id) !== String(info.user_id)) throw new Error("Hồ sơ không khớp token");
  return { id: String(me.id), name: String(me.name || "Khách Facebook").slice(0, 100), email: typeof me.email === "string" && me.email.includes("@") ? me.email.toLowerCase() : null };
}
