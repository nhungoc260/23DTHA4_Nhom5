import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { csv, csvResponse } from "@/lib/csv";
import { unsubscribeLink } from "@/lib/newsletter";
import { pageOf, paged } from "@/lib/paginate";
export async function GET(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const { skip, take, size, q, p } = pageOf(req);
  if (p.get("format") === "csv") { // chỉ xuất người còn đăng ký
    const rows = await prisma.newsletterSubscriber.findMany({ where: { unsubscribedAt: null }, orderBy: { consentAt: "asc" } });
    await audit(g.user.id, "NEWSLETTER_EXPORT", "NewsletterSubscriber", "*", `${rows.length} email`);
    return csvResponse("nguoi-nhan-tin.csv", csv([["Email", "Đồng ý lúc", "Liên kết hủy đăng ký"], ...rows.map((r) => [r.email, r.consentAt.toISOString(), unsubscribeLink(r.token) ?? "Chưa cấu hình APP_URL"])]));
  }
  const where = q ? { email: { contains: q.toLowerCase() } } : {};
  const [rows, total] = await Promise.all([prisma.newsletterSubscriber.findMany({ where, skip, take, orderBy: { consentAt: "desc" }, select: { email: true, consentAt: true, unsubscribedAt: true } }), prisma.newsletterSubscriber.count({ where })]);
  return paged(rows, total, size);
}
