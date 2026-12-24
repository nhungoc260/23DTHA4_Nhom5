import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
const body = z.object({ orgName: z.string().min(2).max(120), representative: z.string().min(2).max(80), phone: z.string().regex(/^[0-9+\s().-]{8,20}$/, "Số điện thoại không hợp lệ"),
  address: z.string().min(5).max(200), taxCode: z.string().regex(/^\d{10,14}$/, "Mã số doanh nghiệp gồm 10 đến 14 chữ số").optional().or(z.literal("")), description: z.string().min(10).max(1000), documentUrl: z.string().url().startsWith("https://res.cloudinary.com/").optional() });
export async function GET() {
  const g = await requireRole("CUSTOMER", "ORGANIZER"); if ("res" in g) return g.res;
  return NextResponse.json(await prisma.organizerApplication.findUnique({ where: { userId: g.user.id } }));
}
export async function POST(req: Request) {
  const g = await requireRole("CUSTOMER"); if ("res" in g) return g.res;
  const p = body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  const cur = await prisma.organizerApplication.findUnique({ where: { userId: g.user.id } });
  if (cur && (cur.status === "PENDING" || cur.status === "APPROVED")) return NextResponse.json({ error: "Hồ sơ của bạn đang chờ duyệt hoặc đã được duyệt" }, { status: 409 });
  const data = { ...p.data, taxCode: p.data.taxCode || null, documentUrl: p.data.documentUrl ?? null, status: "PENDING" as const, note: null }; // gửi lại sau khi bị từ chối hoặc cần bổ sung
  const a = await prisma.organizerApplication.upsert({ where: { userId: g.user.id }, update: data, create: { ...data, userId: g.user.id } });
  await audit(g.user.id, "ORGANIZER_APPLY", "OrganizerApplication", a.id);
  return NextResponse.json({ status: a.status });
}
