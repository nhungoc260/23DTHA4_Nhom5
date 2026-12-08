import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const COLORS = ["#8B3DFF", "#2DA8FF", "#FF3D9A"];
const events = [
  { slug: "neon-nights-hcm", title: "Neon Nights Live", city: "TP.HCM", startsAt: "2026-12-19T19:00:00+07:00", types: [["GA", 800000, 500], ["VIP", 1800000, 100]] },
  { slug: "indie-waves-hn", title: "Indie Waves Festival", city: "Hà Nội", startsAt: "2027-02-06T17:00:00+07:00", types: [["Standing", 650000, 800], ["Fanzone", 1200000, 150]] },
  { slug: "edm-skyline-dn", title: "EDM Skyline", city: "Đà Nẵng", startsAt: "2027-04-17T20:00:00+07:00", types: [["GA", 900000, 600], ["Platinum", 2500000, 60]] },
] as const;
async function main() {
  for (const name of ["Pop", "Rock", "EDM", "Hip-hop", "Indie", "R&B", "Acoustic", "Music Festival"]) await prisma.genre.upsert({ where: { name }, update: {}, create: { name } });
  if (process.env.ADMIN_EMAIL) await prisma.user.upsert({ where: { email: process.env.ADMIN_EMAIL.toLowerCase() }, update: { role: "ADMIN" }, create: { email: process.env.ADMIN_EMAIL.toLowerCase(), name: "Admin", role: "ADMIN" } });
  for (const e of events) {
    const ev = await prisma.event.upsert({ where: { slug: e.slug }, update: {}, create: { slug: e.slug, title: e.title, city: e.city, startsAt: new Date(e.startsAt), status: "PUBLISHED", saleStartsAt: new Date("2026-11-01T00:00:00+07:00"), queueEnabled: e.slug === "neon-nights-hcm" } });
    for (const [i, [name, priceVnd, total]] of e.types.entries()) {
      const zone = await prisma.eventZone.upsert({ where: { eventId_name: { eventId: ev.id, name } }, update: {}, create: { eventId: ev.id, name, color: COLORS[i % 3], capacity: total } });
      if (!(await prisma.ticketType.findFirst({ where: { eventId: ev.id, name } }))) await prisma.ticketType.create({ data: { eventId: ev.id, name, priceVnd, total, zoneId: zone.id } });
    }
  }
}
/** Một loại vé chọn ghế để thử sơ đồ ghế (6 hàng × 12 ghế). */
async function seatedDemo() {
  const ev = await prisma.event.findUnique({ where: { slug: "edm-skyline-dn" } });
  if (!ev || (await prisma.ticketType.findFirst({ where: { eventId: ev.id, name: "Khán đài" } }))) return;
  const zone = await prisma.eventZone.upsert({ where: { eventId_name: { eventId: ev.id, name: "Khán đài" } }, update: {}, create: { eventId: ev.id, name: "Khán đài", color: "#FF3D9A", capacity: 72 } });
  await prisma.ticketType.create({ data: { eventId: ev.id, name: "Khán đài", priceVnd: 1200000, total: 72, zoneId: zone.id, seatRows: 6, seatsPerRow: 12, seats: { createMany: { data: Array.from({ length: 72 }, (_, i) => ({ row: Math.floor(i / 12), number: (i % 12) + 1, label: String.fromCharCode(65 + Math.floor(i / 12)) + ((i % 12) + 1) })) } } } });
}
main().then(seatedDemo).finally(() => prisma.$disconnect());
