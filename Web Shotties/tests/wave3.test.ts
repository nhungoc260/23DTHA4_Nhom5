import { describe, expect, it } from "vitest";
import { ticketGroup, ticketLabel } from "@/lib/ticketView";
import { createScanGate } from "@/lib/scanGate";
import { sendCheckIn } from "@/lib/checkinClient";
import { safeNext } from "@/lib/safeNext";

describe("phân nhóm vé", () => {
  const now = new Date("2026-12-19T20:00:00+07:00"), at = (h: number) => new Date(now.getTime() + h * 3600e3);
  it("vé chưa dùng của sự kiện sắp hoặc đang diễn ra ở tab sắp diễn ra", () => { for (const h of [48, 0, -11]) expect(ticketGroup("VALID", at(h), "PUBLISHED", now)).toBe("upcoming"); });
  it("đã check-in, đã qua 12 tiếng, hoặc sự kiện hoàn thành thì sang tab đã qua", () => {
    expect(ticketGroup("CHECKED_IN", at(1), "PUBLISHED", now)).toBe("past"); expect(ticketGroup("VALID", at(-13), "PUBLISHED", now)).toBe("past"); expect(ticketGroup("VALID", at(-1), "COMPLETED", now)).toBe("past"); });
  it("vé hủy, hoàn tiền, không hợp lệ ở tab đã hủy", () => { for (const s of ["CANCELLED", "REFUNDED", "INVALID"]) expect(ticketGroup(s, at(48), "PUBLISHED", now)).toBe("void"); });
  it("nhãn", () => { expect(ticketLabel("VALID", "upcoming")).toBe("Chưa sử dụng"); expect(ticketLabel("VALID", "past")).toBe("Sự kiện đã diễn ra"); expect(ticketLabel("REFUNDED", "void")).toBe("Đã hoàn tiền"); });
});
describe("chống gửi lặp khi quét", () => {
  it("mã còn trong khung hình không được gửi lại, dù đứng rất lâu", () => { const g = createScanGate(4000); expect(g.accept("A", 0)).toBe(true); for (let t = 250; t <= 60000; t += 250) expect(g.accept("A", t)).toBe(false); });
  it("mã khác được nhận ngay; mã cũ được nhận lại sau khi rời khung đủ lâu", () => { const g = createScanGate(4000); g.accept("A", 0); expect(g.accept("B", 500)).toBe(true); expect(g.accept("A", 1000)).toBe(true); expect(g.accept("A", 5001)).toBe(true); });
  it("thời gian chờ máy chủ không làm mã bị gửi lại", () => { const g = createScanGate(4000); g.accept("A", 0); g.touch(11000); expect(g.accept("A", 11250)).toBe(false); });
  it("gửi thất bại thì quét lại được", () => { const g = createScanGate(); g.accept("A", 0); g.forget(); expect(g.accept("A", 100)).toBe(true); });
});
describe("gửi check-in", () => {
  const fake = (status: number, body: string) => (async () => new Response(body, { status })) as unknown as typeof fetch;
  it("giữ nguyên kết quả của máy chủ", async () => { expect(await sendCheckIn("TK1", fake(200, '{"ok":true,"event":"E","code":"TK1"}'))).toEqual({ ok: true, event: "E", code: "TK1" }); });
  it("403 hiện lý do, không coi là chưa xác nhận", async () => { expect(await sendCheckIn("TK1", fake(403, '{"error":"Không đủ quyền"}'))).toEqual({ ok: false, reason: "Không đủ quyền" }); });
  it("mất mạng, lỗi 500 hoặc phản hồi hỏng đều là chưa xác nhận, không bao giờ ok", async () => {
    for (const f of [(async () => { throw new TypeError("offline"); }) as unknown as typeof fetch, fake(500, "<html>"), fake(200, "<html>")]) expect(await sendCheckIn("TK1", f)).toMatchObject({ ok: false, unconfirmed: true }); });
});
describe("trang quay về sau đăng nhập", () => {
  it("chỉ nhận đường dẫn nội bộ", () => { expect(safeNext("/staff")).toBe("/staff"); expect(safeNext("/tickets/TKAB12")).toBe("/tickets/TKAB12");
    for (const bad of [null, "", "https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "/a?x=//b", "/\t/evil.example"]) expect(safeNext(bad)).toBe("/"); });
});
