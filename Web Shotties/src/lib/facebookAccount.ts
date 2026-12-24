import { prisma } from "./prisma";
export type FbProfile = { id: string; name: string; email: string | null };
export type FbError = "locked" | "no_email" | "email_exists" | "taken" | "other_linked";
/** Đăng nhập bằng Facebook. KHÔNG tự gộp theo email: Facebook không cam kết email đã xác minh, nên trùng email thì yêu cầu đăng nhập cách cũ rồi tự liên kết. */
export async function facebookSignIn(p: FbProfile): Promise<{ user: { id: string; role: string } } | { error: FbError }> {
  const linked = await prisma.user.findUnique({ where: { facebookId: p.id } });
  if (linked) return linked.locked ? { error: "locked" } : { user: linked };
  if (!p.email) return { error: "no_email" };
  if (await prisma.user.findUnique({ where: { email: p.email } })) return { error: "email_exists" };
  try { return { user: await prisma.user.create({ data: { email: p.email, name: p.name, facebookId: p.id, emailUnverified: true, role: "CUSTOMER" } }) }; } // đăng nhập mạng xã hội chỉ tạo CUSTOMER
  catch (e: any) { if (e?.code === "P2002") return { error: "email_exists" }; throw e; }
}
/** Liên kết Facebook vào tài khoản đang đăng nhập. */
export async function facebookLink(userId: string, p: FbProfile): Promise<{ ok: true } | { error: FbError }> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.locked) return { error: "locked" };
  if (user.facebookId) return user.facebookId === p.id ? { ok: true } : { error: "other_linked" };
  try { await prisma.user.update({ where: { id: userId }, data: { facebookId: p.id } }); return { ok: true }; }
  catch (e: any) { if (e?.code === "P2002") return { error: "taken" }; throw e; }
}
