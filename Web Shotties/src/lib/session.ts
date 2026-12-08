import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
const key = () => new TextEncoder().encode(process.env.SESSION_SECRET || "");
export async function setSession(userId: string, role: string) {
  const token = await new SignJWT({ role }).setProtectedHeader({ alg: "HS256" })
    .setSubject(userId).setExpirationTime("7d").sign(key());
  (await cookies()).set("shotties_session", token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 604800 });
}
export async function getSession() {
  const t = (await cookies()).get("shotties_session")?.value;
  if (!t) return null;
  try { const { payload } = await jwtVerify(t, key()); return { userId: payload.sub!, role: String(payload.role) }; }
  catch { return null; }
}
