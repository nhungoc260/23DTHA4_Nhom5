import { describe, expect, it } from "vitest";
import { AVATAR_MAX, initialOf, validAvatar } from "@/lib/avatar";
import { fallbackReply, matchEvents, plain } from "@/lib/chatFallback";

const url = (type: string, bytes: number[]) => `data:image/${type};base64,` + Buffer.from([...bytes, ...Array(20).fill(0)]).toString("base64");
describe("ảnh đại diện", () => {
  it("nhận JPG, PNG, WebP đúng phần đầu tệp", () => {
    expect(validAvatar(url("jpeg", [0xff, 0xd8, 0xff]))).toBe(true);
    expect(validAvatar(url("png", [0x89, 0x50, 0x4e, 0x47]))).toBe(true);
    expect(validAvatar(url("webp", [...Buffer.from("RIFF"), 0, 0, 0, 0, ...Buffer.from("WEBP")]))).toBe(true);
  });
  it("từ chối SVG, địa chỉ ngoài, sai loại, quá lớn, chuỗi chèn mã", () => {
    for (const bad of ["data:image/svg+xml;base64,PHN2Zz4=", "https://evil.example/a.png", "javascript:alert(1)", url("png", [0xff, 0xd8, 0xff]),
      url("jpeg", [0xff, 0xd8, 0xff]) + '"onerror="x', "data:image/jpeg;base64," + "/9j/" + "A".repeat(AVATAR_MAX), "", null, 5]) expect(validAvatar(bad)).toBe(false);
  });
  it("chữ cái đại diện lấy từ tên gọi, bỏ qua mã số", () => {
    expect(initialOf("1470 _ Nguyễn Trần Như Ngọc")).toBe("N"); expect(initialOf("đỗ ánh")).toBe("Á"); expect(initialOf("Khách Demo 2")).toBe("D"); expect(initialOf("123")).toBe("1"); expect(initialOf("")).toBe("?");
  });
});
const ev = (title: string, city: string, artists: string[] = []) => ({ title, city, artists, startsAt: new Date("2027-01-16T12:30:00Z"), priceFrom: 700000 });
const all = [ev("Neon Nights Live", "TP.HCM", ["Luna Wave"]), ev("Indie Waves Festival", "Hà Nội", ["Mưa Đầu Mùa"]), ev("EDM Skyline", "Đà Nẵng", ["DJ Bình Minh"])];
const titles = (q: string) => matchEvents(q, all).list.map((e) => e.title);
describe("chat khi chưa kết nối AI", () => {
  it("câu hỏi chung như trong ảnh người dùng gửi thì liệt kê sự kiện sắp diễn ra", () => {
    const r = fallbackReply("mình muốn tìm vé concert", all);
    for (const e of all) expect(r).toContain(e.title);
    expect(r).toContain("700.000đ"); expect(r).not.toMatch(/không tìm thấy/);
  });
  it("lọc theo thành phố (có dấu, không dấu, viết tắt)", () => {
    expect(titles("có show nào ở Sài Gòn không")).toEqual(["Neon Nights Live"]);
    expect(titles("concert ha noi")).toEqual(["Indie Waves Festival"]);
    expect(titles("vé ở Đà Nẵng")).toEqual(["EDM Skyline"]);
  });
  it("lọc theo tên sự kiện hoặc nghệ sĩ", () => {
    expect(titles("giá vé neon bao nhiêu")).toEqual(["Neon Nights Live"]);
    expect(titles("bao giờ DJ Bình Minh diễn")).toEqual(["EDM Skyline"]);
  });
  it("không có sự kiện", () => { expect(fallbackReply("hi", [])).toMatch(/chưa có sự kiện/); expect(plain("Đà  Nẵng!")).toBe("da nang"); });
});
