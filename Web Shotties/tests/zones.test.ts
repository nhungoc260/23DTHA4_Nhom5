// Sơ đồ khu vực tự chỉnh và thao tác khu trên sự kiện đã có.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { applyPreset, autoMap, bbox, labelBox, mapHeight, mirrorPoints, movePoints, parseSeatMap, PRESET_LIST, renameZones, resolveSeatMap, rotatePoints, scalePoints, seatMapSchema, STAGES, FOH_H, FOH_W, type Pt } from "@/lib/seatMap";

const mk = (floor: number, seated: number) => [
  ...Array.from({ length: floor }, (_, i) => ({ id: "f" + i, name: "Sàn " + i, price: 5000 - i, seated: false })),
  ...Array.from({ length: seated }, (_, i) => ({ id: "s" + i, name: "Khán đài " + i, price: 3000 - i, seated: true }))];
const inside = ([x, y]: Pt, p: Pt[]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };

describe("mẫu sơ đồ", () => {
  it("mọi mẫu, mọi tổ hợp tới 12 khu: đủ khu, đúng định dạng, không đè nhau, không đè sân khấu hay FOH", () => {
    const bad: string[] = [];
    for (const { id } of PRESET_LIST) for (let f = 0; f <= 12; f++) for (let s = 0; f + s <= 12; s++) {
      if (!f && !s) continue;
      const z = mk(f, s), m = applyPreset(id, z), tag = `${id} ${f}/${s}`;
      if (!seatMapSchema.safeParse(m).success) bad.push(tag + " sai định dạng");
      if (new Set(m.blocks.map((b) => b.zone)).size !== z.length) bad.push(tag + " thiếu khu");
      // lấy mẫu điểm trên lưới: một điểm không được thuộc hai hình
      const polys = [...m.blocks.map((b) => b.points), STAGES[m.stage].points as unknown as Pt[]];
      if (m.foh) polys.push([[m.foh[0], m.foh[1]], [m.foh[0] + FOH_W, m.foh[1]], [m.foh[0] + FOH_W, m.foh[1] + FOH_H], [m.foh[0], m.foh[1] + FOH_H]]);
      const hits = new Map<string, number>(), h = mapHeight(m);
      for (const p of polys) { const b = bbox(p); for (let x = b.x0 + 1.5; x < b.x1; x += 3) for (let y = b.y0 + 1.5; y < b.y1; y += 3) {
        const gx = Math.round(x / 3), gy = Math.round(y / 3); if (inside([gx * 3 + 0.31, gy * 3 + 0.47], p)) hits.set(gx + "," + gy, (hits.get(gx + "," + gy) ?? 0) + 1); } if (b.y1 > h) bad.push(tag + " tràn khung"); }
      const over = [...hits].filter(([, n]) => n > 1);
      if (over.length > 2) bad.push(`${tag} đè nhau ${over.length} điểm quanh ${over[0][0].split(",").map((v) => +v * 3)}`);
    }
    expect([...new Map(bad.map((x) => [x.split(" ")[0] + x.split("điểm")[1], x])).values()].slice(0, 20)).toEqual([]);
  }, 60000);
  it("khu giá cao nằm gần sân khấu, khu ngồi ra khán đài, khối đối xứng", () => {
    const m = applyPreset("arena", [{ id: "a", name: "VIP", price: 9, seated: false }, { id: "b", name: "GA", price: 5, seated: false }, { id: "c", name: "Khán đài", price: 1, seated: true }]);
    const top = (n: string) => Math.min(...m.blocks.filter((b) => b.zone === n).map((b) => bbox(b.points).y0));
    expect(top("VIP")).toBeLessThanOrEqual(top("GA"));
    const first = m.blocks[0]; expect(m.blocks[1].points).toEqual(mirrorPoints(first.points));
  });
});

describe("hình học của trình chỉnh", () => {
  const sq: Pt[] = [[100, 100], [200, 100], [200, 160], [100, 160]];
  it("di chuyển không vượt khung và không méo", () => {
    const p = movePoints(sq, -500, 5000); const b = bbox(p);
    expect(b.x0).toBe(0); expect(b.y1).toBe(1200); expect(b.x1 - b.x0).toBe(100); expect(b.y1 - b.y0).toBe(60);
  });
  it("xoay 90 độ đổi chiều rộng với chiều cao; thu nhỏ có giới hạn", () => {
    const b = bbox(rotatePoints(sq, 90)); expect(b.x1 - b.x0).toBe(60); expect(b.y1 - b.y0).toBe(100);
    let p = sq; for (let i = 0; i < 60; i++) p = scalePoints(p, 1 / 1.1, 1 / 1.1); const s = bbox(p);
    expect(s.x1 - s.x0).toBeGreaterThanOrEqual(23); expect(s.y1 - s.y0).toBeGreaterThanOrEqual(23);
  });
  it("chữ xoay theo khối dải dài và chéo, nằm ngang với khối rộng", () => {
    expect(labelBox(sq).angle).toBe(0);
    expect(Math.abs(labelBox([[0, 0], [30, -20], [230, 280], [200, 300]]).angle)).toBeGreaterThan(40);
    // dải chéo 45 độ có khung bao vuông nhưng chữ vẫn phải chạy theo dải
    const d = labelBox([[204, 372], [322, 490], [290, 522], [172, 404]]); expect(d.angle).toBe(45); expect(d.across).toBeLessThan(60);
  });
  it("đổi tên hai khu cho nhau không bị gộp; dữ liệu hỏng hoặc khu lạ thì dùng bố cục tự động", () => {
    const z = mk(2, 0), m = autoMap(z), sw = renameZones(m, new Map([["Sàn 0", "Sàn 1"], ["Sàn 1", "Sàn 0"]]));
    expect(sw.blocks.map((b) => b.zone)).toEqual(m.blocks.map((b) => (b.zone === "Sàn 0" ? "Sàn 1" : "Sàn 0")));
    expect(parseSeatMap({ v: 1, blocks: "x" })).toBeNull(); expect(parseSeatMap(null)).toBeNull();
    expect(parseSeatMap({ ...m, blocks: [{ zone: "a", label: "", points: [[0, 0], [1, 1], [5000, 2]] }] })).toBeNull();
    expect(resolveSeatMap({ ...m, blocks: m.blocks.map((b) => ({ ...b, zone: "khu đã xóa" })) }, z)).toEqual(autoMap(z));
  });
});

const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("thao tác khu trên sự kiện đã có", () => {
  const tag = "zn" + Date.now(); let prisma: any, ops: any, lib: any, eventId = ""; let org: any, other: any, buyer = "";
  const admin = { id: "admin", role: "ADMIN" };
  beforeAll(async () => {
    process.env.DATABASE_URL = url!;
    ({ prisma } = await import("@/lib/prisma"));
    ops = await import("@/lib/zoneOps"); lib = await import("@/lib/booking");
    const user = async (n: string, role: string) => ({ id: (await prisma.user.create({ data: { email: `${tag}-${n}@test.local`, name: n, role } })).id, role });
    org = await user("org", "ORGANIZER"); other = await user("other", "ORGANIZER"); buyer = (await user("buyer", "CUSTOMER")).id;
    eventId = (await prisma.event.create({ data: { slug: tag, title: "Khu vuc", city: "HCM", startsAt: new Date(Date.now() + 864e5), status: "PUBLISHED", organizerId: org.id } })).id;
  });
  afterAll(async () => {
    if (!prisma) return;
    await wipe({ userId: buyer }); await prisma.seat.deleteMany({ where: { ticketType: { eventId } } }); await prisma.ticketType.deleteMany({ where: { eventId } }); await prisma.eventZone.deleteMany({ where: { eventId } });
    await prisma.event.delete({ where: { id: eventId } }); await prisma.user.deleteMany({ where: { email: { startsWith: tag } } }); await prisma.$disconnect();
  });
  const wipe = async (where: object) => { await prisma.payment.deleteMany({ where: { booking: where } }); await prisma.booking.deleteMany({ where }); };
  const zones = () => ops.getZones(eventId, org);
  const zone = async (n: string) => (await zones()).zones.find((z: any) => z.name === n);
  const input = (name: string, extra: object = {}) => ({ name, color: "#112233", priceVnd: 100000, total: 20, ...extra });

  it("thêm khu thường và khu có ghế; tên trùng và số ghế lệch bị từ chối", async () => {
    await ops.addZone(eventId, org, input("GA")); await ops.addZone(eventId, org, input("Khán đài", { total: 12, seatRows: 3, seatsPerRow: 4 }));
    expect((await zones()).zones.map((z: any) => z.name).sort()).toEqual(["GA", "Khán đài"]);
    expect(await prisma.seat.count({ where: { ticketType: { eventId } } })).toBe(12);
    await expect(ops.addZone(eventId, org, input("ga"))).rejects.toThrow(/trùng/);
    await expect(ops.addZone(eventId, org, input("B", { total: 10, seatRows: 3, seatsPerRow: 4 }))).rejects.toThrow(/số hàng/);
  });
  it("phiên bản sơ đồ cũ không ghi đè bản mới; tên trùng loại vé bị từ chối", async () => {
    const before = (await zones()).mapRev, m = autoMap([{ id: "1", name: "GA", price: 2, seated: false }]);
    await ops.saveSeatMap(eventId, org, m, before);
    await expect(ops.saveSeatMap(eventId, org, null, before)).rejects.toMatchObject({ status: 409 });
    const extra = await prisma.ticketType.create({ data: { eventId, name: "Early Bird", priceVnd: 1, total: 1 } });
    await expect(ops.addZone(eventId, org, input("early bird"))).rejects.toThrow(/loại vé/);
    await prisma.ticketType.delete({ where: { id: extra.id } });
    await ops.saveSeatMap(eventId, org, null);
  });
  it("sửa khu cùng lúc với hủy sự kiện: không deadlock", async () => {
    const { cancelEvent } = await import("@/lib/eventOps");
    const ga = await zone("GA"), tt = await prisma.ticketType.findFirst({ where: { eventId, name: "GA" } });
    for (let i = 0; i < 15; i++) {
      await prisma.event.update({ where: { id: eventId }, data: { status: "PUBLISHED" } });
      await lib.createBooking(buyer, tt.id, 1);
      const r = await Promise.allSettled([cancelEvent(eventId, buyer, "thu nghiem"), ops.editZone(eventId, org, ga.id, { name: "GA", color: "#112233", capacity: 20 + i })]);
      for (const x of r) if (x.status === "rejected") expect(x.reason).toBeInstanceOf(ops.ZoneError); // chỉ được từ chối đúng nghiệp vụ
      expect(r[0].status).toBe("fulfilled");
      await wipe({ userId: buyer, ticketTypeId: tt.id });
      expect((await prisma.ticketType.findUnique({ where: { id: tt.id } })).held).toBe(0);
    }
    await prisma.auditLog.deleteMany({ where: { actorId: buyer } }); await prisma.notification.deleteMany({ where: { userId: buyer } });
    await prisma.event.update({ where: { id: eventId }, data: { status: "PUBLISHED" } });
  });
  it("người khác không xem, không sửa được", async () => {
    await expect(ops.getZones(eventId, other)).rejects.toMatchObject({ status: 404 });
    await expect(ops.addZone(eventId, other, input("X"))).rejects.toMatchObject({ status: 404 });
    await expect(ops.saveSeatMap(eventId, other, null)).rejects.toMatchObject({ status: 404 });
    expect((await ops.getZones(eventId, admin)).zones).toHaveLength(2);
  });
  it("lưu sơ đồ; đổi tên khu thì khối đổi theo; khối trỏ khu lạ bị từ chối", async () => {
    const m = applyPreset("festival", [{ id: "1", name: "GA", price: 2, seated: false }, { id: "2", name: "Khán đài", price: 1, seated: true }]);
    await ops.saveSeatMap(eventId, org, m);
    const ga = await zone("GA"); await ops.editZone(eventId, org, ga.id, { name: "Fanzone", color: "#ff0000", capacity: 30 });
    const after = await zones(); expect(after.seatMap.blocks.some((b: any) => b.zone === "GA")).toBe(false); expect(after.seatMap.blocks.filter((b: any) => b.zone === "Fanzone").length).toBe(m.blocks.filter((b) => b.zone === "GA").length);
    expect(after.zones.find((z: any) => z.name === "Fanzone").types[0].name).toBe("Fanzone");
    await expect(ops.saveSeatMap(eventId, org, m)).rejects.toThrow(/không còn tồn tại/);
    await expect(ops.editZone(eventId, org, ga.id, { name: "Fanzone", color: "#ff0000", capacity: 5 })).rejects.toThrow(/nhỏ hơn số vé/);
  });
  it("khu đã có đơn: thêm khu khác vẫn được, đổi tên giữ nguyên tên vé, không xóa được; khu chưa có đơn thì xóa được", async () => {
    const tt = await prisma.ticketType.findFirst({ where: { eventId, name: "Fanzone" } });
    await lib.createBooking(buyer, tt.id, 2);
    await ops.addZone(eventId, org, input("VIP", { priceVnd: 500000 }));
    const fz = await zone("Fanzone"); await ops.editZone(eventId, org, fz.id, { name: "Fan Zone", color: "#00ff00", capacity: 40 });
    expect((await prisma.ticketType.findUnique({ where: { id: tt.id } })).name).toBe("Fanzone");
    expect((await prisma.ticketType.findUnique({ where: { id: tt.id } })).held).toBe(2);
    await expect(ops.deleteZone(eventId, org, fz.id)).rejects.toMatchObject({ status: 409 });
    const seated = await zone("Khán đài"); await ops.deleteZone(eventId, org, seated.id);
    expect(await prisma.seat.count({ where: { ticketType: { eventId } } })).toBe(0);
    expect((await zones()).seatMap.blocks.some((b: any) => b.zone === "Khán đài")).toBe(false);
  });
  it("giữ vé cùng lúc với xóa khu: hoặc đơn được tạo và khu còn, hoặc khu bị xóa và đơn bị từ chối", async () => {
    for (let i = 0; i < 6; i++) {
      await ops.addZone(eventId, org, input("Tam" + i));
      const z = await zone("Tam" + i), tt = await prisma.ticketType.findFirst({ where: { eventId, name: "Tam" + i } });
      const [b, d] = await Promise.allSettled([lib.createBooking(buyer, tt.id, 1), ops.deleteZone(eventId, org, z.id)]);
      expect([b.status, d.status].filter((s) => s === "fulfilled")).toHaveLength(1);
      expect(!!(await zone("Tam" + i))).toBe(b.status === "fulfilled");
      await wipe({ userId: buyer, ticketTypeId: tt.id });
      if (b.status === "fulfilled") await ops.deleteZone(eventId, org, z.id);
    }
  });
  it("giữ lại ít nhất một khu; sự kiện đã hủy không sửa được", async () => {
    await wipe({ userId: buyer });
    await ops.deleteZone(eventId, org, (await zone("VIP")).id);
    await expect(ops.deleteZone(eventId, org, (await zone("Fan Zone")).id)).rejects.toThrow(/ít nhất một khu/);
    await prisma.event.update({ where: { id: eventId }, data: { status: "CANCELLED" } });
    await expect(ops.addZone(eventId, org, input("Moi"))).rejects.toMatchObject({ status: 409 });
  });
});
