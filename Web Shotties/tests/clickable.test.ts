// v47: đường dẫn của thông báo, và quyền + ràng buộc của các API sửa/xóa mới (cần PostgreSQL test cho phần API).
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { notifyLink } from "@/lib/notifyLink";
const who = { id: "" };
vi.mock("@/lib/session", () => ({ getSession: async () => (who.id ? { userId: who.id } : null) }));
describe("thông báo mở đúng trang", () => {
  const to = (title: string, role: string) => notifyLink({ title, body: "" }, role);
  it("theo loại và vai trò", () => {
    expect(to("Thanh toán thành công", "CUSTOMER")).toBe("/tickets");
    expect(to("Đơn hàng được hoàn tiền", "CUSTOMER")).toBe("/account/orders");
    expect(to("Sự kiện sắp diễn ra", "STAFF")).toBe("/staff/events");
    expect(to("Sự kiện sắp diễn ra", "CUSTOMER")).toBe("/tickets");
    expect(to("Hồ sơ nhà tổ chức", "ORGANIZER")).toBe("/organizer");
    expect(to("Duyệt địa điểm", "ORGANIZER")).toBe("/organizer/venues");
    expect(to("Tiêu đề lạ", "ADMIN")).toBe("/admin");
    expect(to("Tiêu đề lạ", "CUSTOMER")).toBe("/account");
  });
});
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("sửa, gỡ, xóa nghệ sĩ và địa điểm", () => {
  let prisma: any, artist: any, link: any, adminVenue: any, ownVenue: any; const tag = "cl" + Date.now(); const ids: Record<string, string> = {}; let eventId = "", venueId = "", artistId = "";
  const req = (body?: object) => new Request("http://x/api", { method: "PUT", body: body ? JSON.stringify(body) : undefined });
  const p = (id: string) => ({ params: Promise.resolve({ id }) });
  const venue = { name: "Địa điểm A", address: "1 Đường A", city: "HCM", capacity: 500 };
  beforeAll(async () => {
    process.env.DATABASE_URL = url!; ({ prisma } = await import("@/lib/prisma")); artist = await import("@/app/api/admin/artists/[id]/route"); link = await import("@/app/api/admin/artists/link/route"); adminVenue = await import("@/app/api/admin/venues/[id]/route"); ownVenue = await import("@/app/api/venues/[id]/route");
    for (const [k, role] of [["admin", "ADMIN"], ["org", "ORGANIZER"], ["other", "ORGANIZER"], ["cus", "CUSTOMER"]]) ids[k] = (await prisma.user.create({ data: { email: `${tag}-${k}@test.local`, name: k, role } })).id;
    venueId = (await prisma.venue.create({ data: { ...venue, status: "PENDING", createdById: ids.org } })).id;
    eventId = (await prisma.event.create({ data: { slug: tag, title: "SK", city: "HCM", startsAt: new Date(Date.now() + 864e5), venueId, zones: { create: { name: "A", color: "#9A3FEA", capacity: 300 } } } })).id;
    artistId = (await prisma.artist.create({ data: { slug: tag, name: "Cũ", genre: "Pop", bio: "Giới thiệu cũ đủ dài", imageUrl: "https://example.com/a.jpg", events: { create: { eventId } } } })).id;
  });
  afterAll(async () => { await prisma.eventArtist.deleteMany({ where: { eventId } }); await prisma.artist.deleteMany({ where: { slug: tag } }); await prisma.eventZone.deleteMany({ where: { eventId } }); await prisma.event.delete({ where: { id: eventId } }); await prisma.venue.deleteMany({ where: { createdById: { in: Object.values(ids) } } }); await prisma.notification.deleteMany({ where: { userId: { in: Object.values(ids) } } }); await prisma.auditLog.deleteMany({ where: { actorId: { in: Object.values(ids) } } }); await prisma.user.deleteMany({ where: { id: { in: Object.values(ids) } } }); });
  it("người không phải admin bị chặn ở mọi API sửa/xóa", async () => {
    for (const k of ["", "cus", "org"]) {
      who.id = k ? ids[k] : ""; const want = k ? 403 : 401;
      for (const call of [artist.GET(req(), p(artistId)), artist.PUT(req({}), p(artistId)), artist.DELETE(req(), p(artistId)), link.DELETE(req({ eventId, artistId })), adminVenue.PUT(req(venue), p(venueId)), adminVenue.DELETE(req(), p(venueId))]) expect((await call).status).toBe(want);
    }
    expect(await prisma.eventArtist.count({ where: { eventId } })).toBe(1);
  });
  it("sửa nghệ sĩ: giữ slug và ảnh cũ nếu không gửi ảnh; chặn dữ liệu sai", async () => {
    who.id = ids.admin;
    expect((await artist.PUT(req({ name: "M", genre: "Pop", bio: "Giới thiệu mới đủ dài" }), p(artistId))).status).toBe(400);
    expect((await artist.PUT(req({ name: "Mới", genre: "Rock", bio: "Giới thiệu mới đủ dài", imageUrl: "javascript:alert(1)" }), p(artistId))).status).toBe(400);
    expect((await artist.PUT(req({ name: "Mới", genre: "Rock", bio: "Giới thiệu mới đủ dài" }), p(artistId))).status).toBe(200);
    expect(await prisma.artist.findUnique({ where: { id: artistId } })).toMatchObject({ name: "Mới", slug: tag, imageUrl: "https://example.com/a.jpg" });
    await artist.PUT(req({ name: "Mới", genre: "Rock", bio: "Giới thiệu mới đủ dài", imageUrl: "" }), p(artistId));
    expect((await prisma.artist.findUnique({ where: { id: artistId } })).imageUrl).toBeNull();
  });
  it("nhà tổ chức chỉ sửa được địa điểm của mình khi chưa duyệt; sửa xong chờ duyệt lại", async () => {
    who.id = ids.other; expect((await ownVenue.PUT(req(venue), p(venueId))).status).toBe(409);
    await prisma.venue.update({ where: { id: venueId }, data: { status: "REJECTED" } });
    who.id = ids.org; expect((await ownVenue.PUT(req({ ...venue, name: "Địa điểm B" }), p(venueId))).status).toBe(200);
    expect(await prisma.venue.findUnique({ where: { id: venueId } })).toMatchObject({ name: "Địa điểm B", status: "PENDING" });
    await prisma.venue.update({ where: { id: venueId }, data: { status: "APPROVED" } }); expect((await ownVenue.PUT(req(venue), p(venueId))).status).toBe(409);
  });
  it("admin: không hạ sức chứa dưới số chỗ đã chia, không xóa địa điểm đang dùng", async () => {
    who.id = ids.admin;
    expect((await adminVenue.PUT(req({ ...venue, capacity: 299 }), p(venueId))).status).toBe(409);
    expect((await adminVenue.PUT(req({ ...venue, capacity: 300 }), p(venueId))).status).toBe(200);
    expect((await adminVenue.DELETE(req(), p(venueId))).status).toBe(409);
  });
  it("gỡ và xóa nghệ sĩ không động tới sự kiện", async () => {
    who.id = ids.admin;
    expect((await link.DELETE(req({ eventId, artistId }))).status).toBe(200); expect(await prisma.eventArtist.count({ where: { eventId } })).toBe(0);
    await prisma.eventArtist.create({ data: { eventId, artistId } });
    expect((await artist.DELETE(req(), p(artistId))).status).toBe(200); expect((await artist.DELETE(req(), p(artistId))).status).toBe(404);
    expect(await prisma.event.count({ where: { id: eventId } })).toBe(1);
  });
});
