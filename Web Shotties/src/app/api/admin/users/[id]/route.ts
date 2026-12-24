import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
/** Chi tiết một tài khoản cho Admin. Chỉ chọn đúng các trường cần xem: không bao giờ trả mật khẩu băm hay mã Facebook. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const id = (await params).id;
  const u = await prisma.user.findUnique({ where: { id }, select: { id: true, email: true, name: true, role: true, locked: true, createdAt: true, emailUnverified: true, passwordHash: true, facebookId: true,
    avatar: { select: { data: true } },
    application: { select: { orgName: true, representative: true, phone: true, address: true, taxCode: true, status: true } },
    assignments: { select: { event: { select: { id: true, title: true, startsAt: true } } }, orderBy: { event: { startsAt: "desc" } } },
    events: { select: { id: true, title: true, startsAt: true, status: true }, orderBy: { startsAt: "desc" }, take: 10 },
    _count: { select: { bookings: true, events: true } } } });
  if (!u) return NextResponse.json({ error: "Không tìm thấy tài khoản" }, { status: 404 });
  const [paid, tickets, bookings] = await Promise.all([
    prisma.booking.aggregate({ where: { userId: id, status: "CONFIRMED" }, _count: true, _sum: { totalVnd: true } }),
    prisma.ticket.count({ where: { booking: { userId: id }, status: { in: ["VALID", "CHECKED_IN"] } } }),
    prisma.booking.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" }, take: 5, select: { code: true, quantity: true, totalVnd: true, status: true, createdAt: true, ticketType: { select: { name: true, event: { select: { title: true } } } } } }),
  ]);
  const { passwordHash, facebookId, avatar, assignments, events, _count, ...info } = u;
  return NextResponse.json({ ...info, avatar: avatar?.data ?? null, hasPassword: !!passwordHash, facebookLinked: !!facebookId,
    stats: { orders: _count.bookings, paidOrders: paid._count, tickets, paidVnd: paid._sum.totalVnd ?? 0 },
    bookings: bookings.map(({ ticketType, ...b }) => ({ ...b, event: ticketType.event.title, ticketType: ticketType.name })),
    assigned: assignments.map((a) => a.event), organized: events, organizedTotal: _count.events });
}
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ locked: z.boolean() }).safeParse(await req.json().catch(() => null));
  const id = (await params).id; const t = await prisma.user.findUnique({ where: { id } });
  if (!p.success || !t) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  if (t.id === g.user.id || t.role === "ADMIN") return NextResponse.json({ error: "Không thể khóa tài khoản Admin" }, { status: 400 });
  await prisma.user.update({ where: { id }, data: { locked: p.data.locked } });
  await audit(g.user.id, p.data.locked ? "USER_LOCK" : "USER_UNLOCK", "User", id, t.email);
  return NextResponse.json({ ok: true });
}
