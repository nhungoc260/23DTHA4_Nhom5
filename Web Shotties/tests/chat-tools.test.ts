// Cần PostgreSQL test (TEST_DATABASE_URL). Công cụ tìm kiếm của chatbot.
import { beforeAll, describe, expect, it } from "vitest";
import { systemPrompt, tidy } from "@/lib/chatPrompt";
describe("câu lệnh và định dạng câu trả lời", () => {
  it("bỏ ký hiệu markdown, giữ nội dung", () => {
    expect(tidy("## Gợi ý\n**Neon Nights** diễn ở HCM\n- vé GA\n* vé VIP\n\n\n\nGiá 1-2 triệu")).toBe("Gợi ý\nNeon Nights diễn ở HCM\n• vé GA\n• vé VIP\n\nGiá 1-2 triệu");
  });
  it("có giọng thân thiện, ngày hiện tại, thời gian giữ vé và các giới hạn an toàn", () => {
    const s = systemPrompt({ loggedIn: false, holdMinutes: 7, feePercent: 0, now: new Date("2026-11-30T06:00:00Z") });
    for (const need of ["vui vẻ", "30/11/2026", "7 phút", "otherUpcoming", "chỉ lấy từ kết quả tool", "không được nói là đã giữ vé", "CHƯA đăng nhập"]) expect(s).toContain(need);
  });
});
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("công cụ của chatbot", () => {
  let prisma: any, tools: any; const tag = "ct" + Date.now(), A = tag + "-a", B = tag + "-b";
  const find = async (q: object) => (await tools.searchEvents(q)).matches.map((e: any) => e.slug).filter((s: string) => s.startsWith(tag));
  beforeAll(async () => {
    process.env.DATABASE_URL = url!; ({ prisma } = await import("@/lib/prisma")); tools = await import("@/lib/chatTools");
    const year = new Date().getFullYear() + 1;
    const mk = async (slug: string, title: string, city: string, month: number, artist: string, tickets: [number, number][], status = "PUBLISHED") => {
      const a = await prisma.artist.create({ data: { slug: slug + "-x", name: artist, genre: "Rap", bio: "b" } });
      await prisma.event.create({ data: { slug, title, city, startsAt: new Date(Date.UTC(year, month - 1, 15, 12)), status, artists: { create: { artistId: a.id } },
        ticketTypes: { create: tickets.map(([priceVnd, sold], i) => ({ name: "T" + i, priceVnd, total: 10, sold })) } } });
    };
    await mk(A, `${tag} Alpha Fest`, "TP.HCM", 3, "Quokka Zed", [[300000, 10], [900000, 0]]);
    await mk(B, `${tag} Beta Show`, "Hà Nội", 4, "Wombat Ky", [[500000, 0]]);
    await mk(tag + "-draft", `${tag} Nháp`, "Hà Nội", 4, "Axolotl Mo", [[100000, 0]], "DRAFT");
  });
  it("tìm được theo tên nghệ sĩ, không phân biệt dấu và hoa thường", async () => {
    expect(await find({ keyword: "quokka zed" })).toEqual([A]); expect(await find({ keyword: "concert Wombat" })).toEqual([B]);
  });
  it("lọc theo thành phố viết tắt, tháng và giá của vé còn bán", async () => {
    expect(await find({ keyword: tag, city: "Sài Gòn" })).toEqual([A]); expect(await find({ keyword: tag, city: "hanoi" })).toEqual([B]);
    expect(await find({ keyword: tag, month: 4 })).toEqual([B]);
    expect(await find({ keyword: tag, maxPriceVnd: 600000 })).toEqual([B]); // vé 300k của Alpha đã hết
  });
  it("không có kết quả thì trả sự kiện khác để gợi ý; sự kiện nháp không bao giờ lộ", async () => {
    const r = await tools.searchEvents({ keyword: "BTS khong ton tai" });
    expect(r.matches).toEqual([]); expect(r.otherUpcoming.length).toBeGreaterThan(0);
    const dump = JSON.stringify([r, await tools.searchEvents({ keyword: "Axolotl" }), await tools.getTicketTypes(tag + "-draft"), await tools.getEventDetails(tag + "-draft")]);
    expect(dump).not.toContain(`${tag} Nháp`); expect(await tools.getTicketTypes(tag + "-draft")).toEqual([]);
  });
  it("chi tiết sự kiện: thông tin chưa công bố là null, không có dữ liệu nội bộ", async () => {
    const d = await tools.getEventDetails(A);
    expect(d.refundPolicy).toBeNull(); expect(d.artists[0].name).toBe("Quokka Zed"); expect(JSON.stringify(d)).not.toMatch(/organizerId|createdById|rejectReason/);
  });
});
