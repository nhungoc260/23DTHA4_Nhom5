import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "fs";
import { legendColor, parseSeatMap, renameZoneInMap, seatMapSchema, BLOCK_FONTS, type SeatMap } from "@/lib/seatMap";
const block = { zone: "VIP", label: "", points: [[0, 0], [100, 0], [100, 80]] as [number, number][] };
const map = (...blocks: object[]) => ({ v: 1, stage: "t", led: true, foh: null, blocks }) as SeatMap;
describe("Sơ đồ: font, cỡ chữ, màu riêng của khối", () => {
  it("sơ đồ cũ không có tùy chỉnh vẫn đọc được và không bị thêm trường", () => { expect(parseSeatMap(map(block))).toEqual(map(block)); });
  it("lưu và đọc lại giữ đủ tùy chỉnh, đổi tên khu không làm mất", () => {
    const m = map({ ...block, font: "script", size: 42, color: "#FF8800" });
    expect(parseSeatMap(JSON.parse(JSON.stringify(m)))).toEqual(m);
    expect(renameZoneInMap(m, "VIP", "SVIP").blocks[0]).toMatchObject({ zone: "SVIP", font: "script", size: 42, color: "#FF8800" });
  });
  it.each([{ font: "Comic Sans" }, { size: 9 }, { size: 61 }, { size: 20.5 }, { color: "red" }, { color: "url(#x)" }, { color: "#fff;x" }])("từ chối giá trị không hợp lệ %o", (bad) => { expect(seatMapSchema.safeParse(map({ ...block, ...bad })).success).toBe(false); });
  it("màu chú thích theo màu riêng chỉ khi mọi khối của khu cùng màu", () => {
    expect(legendColor(map(block, block), "VIP", "#111111")).toBe("#111111");
    expect(legendColor(map({ ...block, color: "#222222" }, block), "VIP", "#111111")).toBe("#111111");
    expect(legendColor(map({ ...block, color: "#222222" }, { ...block, color: "#222222" }), "VIP", "#111111")).toBe("#222222");
  });
  it("mọi font trong CSS đều có tệp, gồm bộ chữ tiếng Việt", () => {
    const css = readFileSync("src/app/globals.css", "utf8");
    for (const fam of ["SH Anton", "SH Serif", "SH Script"]) {
      const files = [...css.matchAll(new RegExp(`font-family:"${fam}";[^}]*url\\("(/fonts/[^"]+)"\\)`, "g"))].map((m) => m[1]);
      expect(files.length).toBe(3); expect(files.some((f) => f.includes("vietnamese"))).toBe(true);
      for (const f of files) expect(existsSync("public" + f)).toBe(true);
    }
    expect(Object.keys(BLOCK_FONTS).length).toBe(5);
  });
});
