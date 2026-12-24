import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { notify } from "@/lib/notify";
const to = { approve: "APPROVED", reject: "REJECTED", needs_info: "NEEDS_INFO" } as const;
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ action: z.enum(["approve", "reject", "needs_info"]), note: z.string().max(500).optional() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  if (p.data.action !== "approve" && !p.data.note?.trim()) return NextResponse.json({ error: "Cần ghi lý do hoặc nội dung cần bổ sung" }, { status: 400 });
  const id = (await params).id, status = to[p.data.action];
  const a = await prisma.$transaction(async (tx) => {
    const n = await tx.organizerApplication.updateMany({ where: { id, status: "PENDING" }, data: { status, note: p.data.note ?? null } });
    if (n.count === 0) return null;
    const app = await tx.organizerApplication.findUniqueOrThrow({ where: { id } });
    if (status === "APPROVED") await tx.user.updateMany({ where: { id: app.userId, role: "CUSTOMER" }, data: { role: "ORGANIZER" } }); // chỉ nâng Customer, không đụng Admin/Staff
    return app;
  });
  if (!a) return NextResponse.json({ error: "Hồ sơ không ở trạng thái chờ duyệt" }, { status: 409 });
  await audit(g.user.id, "ORGANIZER_" + status, "OrganizerApplication", id, p.data.note);
  await notify(a.userId, "Hồ sơ nhà tổ chức", status === "APPROVED" ? "Hồ sơ đã được duyệt. Bạn có thể tạo sự kiện ở mục Organizer." : `Hồ sơ ${status === "REJECTED" ? "bị từ chối" : "cần bổ sung"}: ${p.data.note}`);
  return NextResponse.json({ ok: true });
}
