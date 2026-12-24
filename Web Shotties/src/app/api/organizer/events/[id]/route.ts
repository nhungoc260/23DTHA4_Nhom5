import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { parseSeatMap } from "@/lib/seatMap";
import { lockEventStructure, structureRev } from "@/lib/eventLock";
import { checkStructure, createTicketTypes, eventBody, looseFields } from "@/lib/eventInput";
const load = (id: string, g: { user: { id: string; role: string } }) => prisma.event.findFirst({ where: { id, ...(g.user.role === "ORGANIZER" ? { organizerId: g.user.id } : {}) }, include: { zones: true, ticketTypes: true } }); // Organizer chỉ thấy sự kiện của mình
const locked = async (id: string) => (await prisma.booking.count({ where: { ticketType: { eventId: id } } })) > 0; // đã có đơn: không đổi cấu trúc vé, khu vực
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireRole("ORGANIZER", "ADMIN"); if ("res" in g) return g.res;
  const e = await load((await params).id, g); if (!e) return NextResponse.json({ error: "Không tìm thấy sự kiện" }, { status: 404 });
  const zn = new Map(e.zones.map((z) => [z.id, z.name]));
  return NextResponse.json({ ...e, seatMap: parseSeatMap(e.seatMap), zones: e.zones.map((z) => ({ name: z.name, color: z.color, capacity: z.capacity })), ticketTypes: e.ticketTypes.map((t) => ({ name: t.name, priceVnd: t.priceVnd, total: t.total, zone: zn.get(t.zoneId ?? "") ?? "", seatRows: t.seatRows, seatsPerRow: t.seatsPerRow })), structureLocked: await locked(e.id), rev: structureRev(e) });
}
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const g = await requireRole("ORGANIZER", "ADMIN"); if ("res" in g) return g.res;
  const id = (await params).id, e = await load(id, g), admin = g.user.role === "ADMIN", bad = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s });
  if (!e) return bad("Không tìm thấy sự kiện", 404);
  if (e.status === "CANCELLED" || e.status === "COMPLETED" || (e.status === "PENDING_APPROVAL" && !admin)) return bad("Sự kiện ở trạng thái này không thể chỉnh sửa", 409);
  const p = eventBody.safeParse(await req.json().catch(() => null)); if (!p.success) return bad(p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ");
  const d = p.data, lock = await locked(id), moved = new Date(d.startsAt).getTime() !== e.startsAt.getTime();
  if (!lock) { if (moved && new Date(d.startsAt) < new Date()) return bad("Ngày diễn ra đã qua"); } else if (d.saleStartsAt && new Date(d.saleStartsAt) >= e.startsAt) return bad("Giờ mở bán phải trước giờ diễn ra");
  const err = lock ? null : await checkStructure(d); if (err) return bad(err);
  if (lock && d.saleStartsAt && d.saleEndsAt && new Date(d.saleEndsAt) <= new Date(d.saleStartsAt)) return bad("Giờ kết thúc bán phải sau giờ mở bán");
  const stale = "Sự kiện vừa được thay đổi ở nơi khác (ví dụ trang Sơ đồ khu vực). Hãy tải lại trang rồi sửa tiếp";
  if (d.rev && d.rev !== structureRev(e)) return bad(stale, 409);
  const kept = new Set((lock ? e.zones : d.zones).map((z) => z.name)); // tên khu sẽ có sau khi lưu
  if (d.seatMap?.blocks.some((b) => !kept.has(b.zone))) return bad(stale, 409);
  const resubmit = d.submit && (e.status === "DRAFT" || e.status === "REJECTED"), status = resubmit ? (admin ? "APPROVED" : "PENDING_APPROVAL") : e.status;
  const zk = (z: { name: string; color: string; capacity: number }) => `${z.name}|${z.color}|${z.capacity}`, zname = new Map(e.zones.map((z) => [z.id, z.name])), tk = (n: string, z: string, pr: number, t: number, r?: number | null, c?: number | null) => `${n}|${z}|${pr}|${t}|${r ?? 0}x${c ?? 0}`;
  const same = !lock && JSON.stringify(e.zones.map(zk).sort()) === JSON.stringify(d.zones.map(zk).sort()) && JSON.stringify(e.ticketTypes.map((t) => tk(t.name, zname.get(t.zoneId ?? "") ?? "", t.priceVnd, t.total, t.seatRows, t.seatsPerRow)).sort()) === JSON.stringify(d.ticketTypes.map((t) => tk(t.name, t.zone, t.priceVnd, t.total, t.seatRows, t.seatsPerRow)).sort()); // cấu trúc không đổi: giữ nguyên mã loại vé
  class Booked extends Error {}
  class Stale extends Error {}
  const saved = await prisma.$transaction(async (tx) => {
    await lockEventStructure(tx, id); // khóa rồi đọc lại: khu hoặc trạng thái vừa đổi ở nơi khác thì không ghi đè
    const now = await tx.event.findUniqueOrThrow({ where: { id }, include: { zones: true, ticketTypes: true } });
    if (now.status !== e.status || structureRev(now) !== structureRev(e)) throw new Stale();
    if (!lock && !same) { // có đơn vừa tạo thì không được thay cấu trúc
      if ((await tx.booking.count({ where: { ticketType: { eventId: id } } })) > 0) throw new Booked();
    }
    await tx.event.update({ where: { id }, data: { ...looseFields(d), status, ...(resubmit ? { rejectReason: null } : {}), ...(lock ? {} : { startsAt: new Date(d.startsAt), venueId: d.venueId || null }) } });
    if (!lock && !same) { await tx.seat.deleteMany({ where: { ticketType: { eventId: id } } }); await tx.ticketType.deleteMany({ where: { eventId: id } }); await tx.eventZone.deleteMany({ where: { eventId: id } }); await tx.eventZone.createMany({ data: d.zones.map((z) => ({ ...z, eventId: id })) });
      await createTicketTypes(tx, id, d.ticketTypes); }
    return true;
  }).catch((err) => { if (err instanceof Booked) return false; if (err instanceof Stale) return null; throw err; });
  if (saved === null) return bad(stale, 409);
  if (!saved) return bad("Vừa có khách đặt vé nên không đổi được cấu trúc. Hãy tải lại trang", 409);
  await audit(g.user.id, "EVENT_EDIT", "Event", id, `${e.status} -> ${status}${lock ? " (cấu trúc bị khóa vì đã có đơn)" : ""}`);
  return NextResponse.json({ ok: true, status, structureLocked: lock });
}
