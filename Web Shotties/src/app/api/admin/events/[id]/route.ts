import { NextResponse } from "next/server";
import { z } from "zod";
import type { EventStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { notify } from "@/lib/notify";
import { cancelEvent } from "@/lib/eventOps";
const flow = { approve: ["PENDING_APPROVAL", "APPROVED"], reject: ["PENDING_APPROVAL", "REJECTED"], publish: ["APPROVED", "PUBLISHED"], unpublish: ["PUBLISHED", "APPROVED"], complete: ["PUBLISHED", "COMPLETED"] } as const;
const said = { approve: "đã được duyệt", reject: "bị từ chối", publish: "đã được mở bán", unpublish: "đã được ẩn khỏi trang bán vé", complete: "đã được đánh dấu hoàn thành", cancel: "đã bị hủy" } as const;
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ action: z.enum(["approve", "reject", "publish", "unpublish", "complete", "cancel"]), reason: z.string().trim().max(500).optional() }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const { action, reason } = p.data, id = (await params).id;
  if ((action === "reject" || action === "cancel") && !reason) return NextResponse.json({ error: "Cần ghi lý do" }, { status: 400 });
  let to: EventStatus;
  if (action === "cancel") { if ((await cancelEvent(id, g.user.id, reason!)) !== "cancelled") return NextResponse.json({ error: "Trạng thái hiện tại không cho phép thao tác này" }, { status: 409 }); to = "CANCELLED"; }
  else { const [from, t] = flow[action]; to = t; const n = await prisma.event.updateMany({ where: { id, status: from }, data: { status: to, ...(action === "reject" ? { rejectReason: reason } : {}) } });
    if (n.count === 0) return NextResponse.json({ error: "Trạng thái hiện tại không cho phép thao tác này" }, { status: 409 }); await audit(g.user.id, "EVENT_" + action.toUpperCase(), "Event", id, reason); }
  const ev = await prisma.event.findUnique({ where: { id }, select: { organizerId: true, title: true } });
  if (ev?.organizerId) await notify(ev.organizerId, "Cập nhật sự kiện", `Sự kiện ${ev.title} ${said[action]}${reason ? ": " + reason : ""}`);
  return NextResponse.json({ ok: true, status: to });
}
