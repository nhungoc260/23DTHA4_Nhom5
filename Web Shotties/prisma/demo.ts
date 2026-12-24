// Dữ liệu để KIỂM THỬ: npm run db:demo (chạy sau db:push). Chạy lại an toàn, không tạo trùng.
// Mật khẩu KHÔNG nằm trong mã nguồn: lấy từ DEMO_PASSWORD, nếu trống thì tạo ngẫu nhiên và in ra một lần.
// Mỗi lần chạy, mật khẩu của các tài khoản @shotties.test được đặt lại. Mật khẩu đã có của ADMIN_EMAIL được giữ nguyên.
import { randomBytes } from "crypto";
import type { Role } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/password";
import { createBooking } from "../src/lib/booking";
import { confirmPayment } from "../src/lib/confirm";
import { checkInTicket } from "../src/lib/checkin";
import { seatRowsData } from "../src/lib/seats";
import { applyPreset } from "../src/lib/seatMap";
import { looksSeated } from "../src/lib/venueLayout";

const SLUGS = ["neon-nights-hcm", "indie-waves-hn", "edm-skyline-dn"];
const ARTISTS = [
  { slug: "demo-luna-wave", name: "Luna Wave", genre: "Pop", event: "neon-nights-hcm" },
  { slug: "demo-the-paper-kites-vn", name: "Mưa Đầu Mùa", genre: "Indie", event: "indie-waves-hn" },
  { slug: "demo-dj-skyline", name: "DJ Bình Minh", genre: "EDM", event: "edm-skyline-dn" },
  { slug: "demo-bien-xanh", name: "Biển Xanh Band", genre: "Rock", event: "demo-showcase-hcm" },
];

/** Concert mẫu hư cấu có nhiều khu, để xem sơ đồ khu vực đầy đủ. Đã có thì giữ nguyên. */
const SHOWCASE = { slug: "demo-showcase-hcm", title: "SHOTTIES Showcase", city: "TP.HCM" };
const SHOWCASE_ZONES: { name: string; color: string; price: number; total: number; rows?: number; perRow?: number }[] = [
  { name: "Ánh Sao", color: "#F4E04D", price: 3500000, total: 200 },
  { name: "Đồng Điệu", color: "#E5484D", price: 2500000, total: 400 },
  { name: "Giai Điệu", color: "#FF6FA5", price: 1800000, total: 300 },
  { name: "Hòa Nhịp", color: "#2FC8E0", price: 1200000, total: 800 },
  { name: "Khán đài Bình Minh", color: "#8E4EE0", price: 900000, total: 72, rows: 6, perRow: 12 },
  { name: "Khán đài Hoàng Hôn", color: "#3B6FE8", price: 700000, total: 500 },
];
async function showcase() {
  if (!(await prisma.event.findUnique({ where: { slug: SHOWCASE.slug } }))) await createShowcase();
  // Chưa ai chỉnh sơ đồ thì dùng mẫu nhiều khối; đã chỉnh thì giữ nguyên.
  const ev = await prisma.event.findUniqueOrThrow({ where: { slug: SHOWCASE.slug }, include: { zones: true } });
  const edited = await prisma.auditLog.count({ where: { entityId: ev.id, action: { in: ["SEATMAP_SAVE", "ZONE_ADD", "ZONE_EDIT", "ZONE_DELETE", "EVENT_EDIT"] } } });
  if (ev.seatMap === null && !edited) await prisma.event.update({ where: { id: ev.id }, data: { seatMap: applyPreset("festival",
    ev.zones.map((z) => { const s = SHOWCASE_ZONES.find((x) => x.name === z.name); return { id: z.id, name: z.name, price: s?.price ?? 0, seated: looksSeated(z.name, !!s?.rows) }; })) } });
}
async function createShowcase() {
  await prisma.event.create({ data: { ...SHOWCASE, startsAt: new Date("2027-01-16T19:30:00+07:00"), saleStartsAt: new Date("2026-11-01T00:00:00+07:00"), status: "PUBLISHED" } });
  const ev = await prisma.event.findUniqueOrThrow({ where: { slug: SHOWCASE.slug } });
  for (const z of SHOWCASE_ZONES) {
    const zone = await prisma.eventZone.create({ data: { eventId: ev.id, name: z.name, color: z.color, capacity: z.total } });
    const tt = await prisma.ticketType.create({ data: { eventId: ev.id, name: z.name, priceVnd: z.price, total: z.total, zoneId: zone.id, seatRows: z.rows ?? null, seatsPerRow: z.perRow ?? null } });
    if (z.rows && z.perRow) await prisma.seat.createMany({ data: seatRowsData(tt.id, z.rows, z.perRow) });
  }
}

async function account(email: string, name: string, role: Role, passwordHash: string) {
  return prisma.user.upsert({ where: { email }, update: { name, role, passwordHash, locked: false }, create: { email, name, role, passwordHash } });
}

/** Mua vé qua đúng hàm nghiệp vụ của web, nên tồn kho, ghế, vé và báo cáo khớp nhau. Trả về mã đơn mới, hoặc null nếu đã có. */
async function buy(userId: string, slug: string, typeName: string, qty: number) {
  const tt = await prisma.ticketType.findFirst({ where: { name: typeName, event: { slug } } });
  if (!tt) { console.log(`  Bỏ qua: không thấy loại vé ${typeName} của ${slug}`); return null; }
  if (await prisma.booking.findFirst({ where: { userId, ticketTypeId: tt.id, status: "CONFIRMED" } })) return null;
  const seats = tt.seatRows
    ? (await prisma.seat.findMany({ where: { ticketTypeId: tt.id, OR: [{ bookingId: null }, { booking: { status: { notIn: ["PENDING", "CONFIRMED"] } } }] }, orderBy: [{ row: "asc" }, { number: "asc" }], take: qty })).map((s) => s.label)
    : [];
  try {
    const b = await createBooking(userId, tt.id, qty, new Date(), seats);
    const result = await confirmPayment(b.code, `DEMO-${b.code}`, b.totalVnd);
    if (result !== "confirmed") throw new Error(`thanh toán thử trả về ${result}`);
    return b.code;
  } catch (e) { console.log(`  Không tạo được vé mẫu ${typeName}: ${(e as Error).message}`); return null; }
}

async function main() {
  const given = process.env.DEMO_PASSWORD?.trim();
  if (given && given.length < 10) throw new Error("DEMO_PASSWORD cần ít nhất 10 ký tự (web đang công khai trên mạng).");
  const password = given || `Demo-${randomBytes(9).toString("base64url")}`;
  const hash = await hashPassword(password);

  const organizer = await account("organizer@shotties.test", "Nhà tổ chức Demo", "ORGANIZER", hash);
  const staff = await account("staff@shotties.test", "Nhân viên soát vé Demo", "STAFF", hash);
  const customer = await account("khach@shotties.test", "Khách Demo", "CUSTOMER", hash);
  const customer2 = await account("khach2@shotties.test", "Khách Demo 2", "CUSTOMER", hash);

  const adminEmail = (process.env.ADMIN_EMAIL?.trim() || "admin@shotties.test").toLowerCase();
  const old = await prisma.user.findUnique({ where: { email: adminEmail } });
  const keepAdminPassword = !!old?.passwordHash && adminEmail !== "admin@shotties.test";
  await prisma.user.upsert({ where: { email: adminEmail }, update: { role: "ADMIN", locked: false, ...(keepAdminPassword ? {} : { passwordHash: hash }) }, create: { email: adminEmail, name: "Admin", role: "ADMIN", passwordHash: hash } });

  // Đã dùng Admin bằng email thật thì khóa tài khoản Admin mẫu còn sót từ lần chạy trước.
  if (adminEmail !== "admin@shotties.test") await prisma.user.updateMany({ where: { email: "admin@shotties.test" }, data: { locked: true } });

  await prisma.organizerApplication.upsert({ where: { userId: organizer.id }, update: {}, create: { userId: organizer.id, orgName: "SHOTTIES Demo", representative: "Nhà tổ chức Demo", phone: "0900000000", address: "Địa chỉ mẫu", description: "Hồ sơ mẫu để kiểm thử", status: "APPROVED" } });

  await showcase();
  const events = await prisma.event.findMany({ where: { slug: { in: [...SLUGS, SHOWCASE.slug] } } });
  if (events.length < SLUGS.length + 1) throw new Error("Chưa có đủ sự kiện mẫu. Chạy npm run db:seed trước.");
  for (const e of events) {
    await prisma.event.update({ where: { id: e.id }, data: { organizerId: e.organizerId ?? organizer.id, description: e.description ?? `${e.title} là sự kiện mẫu dùng để kiểm thử, không phải chương trình có thật.` } });
    await prisma.staffAssignment.upsert({ where: { eventId_userId: { eventId: e.id, userId: staff.id } }, update: {}, create: { eventId: e.id, userId: staff.id } });
  }
  const GENRES: Record<string, string> = { "neon-nights-hcm": "Pop", "indie-waves-hn": "Indie", "edm-skyline-dn": "EDM", "demo-showcase-hcm": "Music Festival" };
  for (const e of events) if (!e.genreId) { const g = await prisma.genre.findUnique({ where: { name: GENRES[e.slug] } }); if (g) await prisma.event.update({ where: { id: e.id }, data: { genreId: g.id } }); }
  for (const a of ARTISTS) {
    const artist = await prisma.artist.upsert({ where: { slug: a.slug }, update: {}, create: { slug: a.slug, name: a.name, genre: a.genre, bio: "Nghệ sĩ hư cấu dùng để kiểm thử." } });
    const eventId = events.find((e) => e.slug === a.event)!.id;
    await prisma.eventArtist.upsert({ where: { eventId_artistId: { eventId, artistId: artist.id } }, update: {}, create: { eventId, artistId: artist.id } });
  }

  await buy(customer.id, "indie-waves-hn", "Standing", 2);
  await buy(customer.id, "edm-skyline-dn", "Khán đài", 2);
  const used = await buy(customer2.id, "edm-skyline-dn", "GA", 2);
  if (used) { // một vé đã soát để báo cáo có số liệu check-in
    const t = await prisma.ticket.findFirst({ where: { booking: { code: used } } });
    if (t) await checkInTicket(t.code, { id: staff.id, role: "STAFF" });
  }

  const mine = await prisma.ticket.findMany({ where: { booking: { userId: customer.id }, status: "VALID" }, include: { event: true }, orderBy: { code: "asc" } });
  console.log("\n===== TÀI KHOẢN KIỂM THỬ =====");
  console.log(`Admin      ${adminEmail}   ${keepAdminPassword ? "(giữ mật khẩu bạn đã đặt)" : password}`);
  for (const email of ["organizer@shotties.test", "staff@shotties.test", "khach@shotties.test", "khach2@shotties.test"]) console.log(`${email.padEnd(28)}${password}`);
  console.log("\nMã vé còn dùng được của khach@shotties.test (nhập ở trang soát vé):");
  for (const t of mine) console.log(`  ${t.code}  ${t.event.title}${t.seatLabel ? "  ghế " + t.seatLabel : ""}`);
  console.log("\nHãy lưu mật khẩu ở nơi riêng. KHÔNG chụp phần này gửi cho người khác.");
}
main().catch((e) => { console.error("LỖI:", (e as Error).message); process.exitCode = 1; }).finally(() => prisma.$disconnect());
