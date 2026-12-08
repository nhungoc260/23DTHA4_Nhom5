import { describe, expect, it } from "vitest";
import { buildVenueLayout, labelLines, looksSeated, textOn, type MapShape } from "@/lib/venueLayout";

const zones = (floor: number, seated: number) => [
  ...Array.from({ length: floor }, (_, i) => ({ id: "f" + i, name: "Sàn " + i, price: 5000 - i, seated: false })),
  ...Array.from({ length: seated }, (_, i) => ({ id: "s" + i, name: "Khán đài " + i, price: 3000 - i, seated: true }))];

/** Hai đa giác lồi có chồng lên nhau không (định lý trục tách). */
function overlap(a: MapShape, b: MapShape) {
  for (const p of [a.points, b.points]) for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length], ax: [number, number] = [y1 - y2, x2 - x1];
    const range = (q: [number, number][]) => { const v = q.map(([x, y]) => x * ax[0] + y * ax[1]); return [Math.min(...v), Math.max(...v)]; };
    const [a1, a2] = range(a.points), [b1, b2] = range(b.points);
    if (a2 <= b1 || b2 <= a1) return false;
  }
  return true;
}

describe("sơ đồ khu vực", () => {
  it("mọi tổ hợp 0-7 khu sàn và 0-6 khu ngồi: đủ khu, không chồng nhau, nằm trong khung", () => {
    for (let f = 0; f <= 7; f++) for (let s = 0; s <= 6; s++) {
      if (!f && !s) continue;
      const z = zones(f, s), m = buildVenueLayout(z);
      expect(new Set(m.shapes.map((x) => x.zoneId)), `${f}/${s}`).toEqual(new Set(z.map((x) => x.id)));
      for (const sh of m.shapes) for (const [x, y] of sh.points) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(m.width); expect(y).toBeGreaterThan(96); expect(y).toBeLessThanOrEqual(m.height); }
      for (let i = 0; i < m.shapes.length; i++) for (let j = i + 1; j < m.shapes.length; j++) expect(overlap(m.shapes[i], m.shapes[j]), `${f}/${s}: ${m.shapes[i].zoneId} đè ${m.shapes[j].zoneId}`).toBe(false);
    }
  });
  it("khu sàn giá cao nhất kẹp hai bên catwalk", () => {
    const m = buildVenueLayout([{ id: "re", name: "GA", price: 800, seated: false }, { id: "dat", name: "VIP", price: 1800, seated: false }]);
    expect(m.shapes.filter((s) => s.zoneId === "dat")).toHaveLength(2);
    expect(Math.min(...m.shapes.filter((s) => s.zoneId === "dat").map((s) => s.cy))).toBeLessThan(m.shapes.find((s) => s.zoneId === "re")!.cy);
  });
  it("nhận ra khu ngồi, nhưng không nhầm Standing thành khán đài", () => {
    expect(looksSeated("Khán đài A", false)).toBe(true); expect(looksSeated("CAT 1 Seated", false)).toBe(true); expect(looksSeated("Zone B", true)).toBe(true);
    expect(looksSeated("Standing", false)).toBe(false); expect(looksSeated("Fanzone", false)).toBe(false);
  });
  it("chữ đủ tương phản và tên dài được ngắt tối đa 2 dòng", () => {
    expect(textOn("#FFE066")).toBe("#140B28"); expect(textOn("#3B2A8F")).toBe("#fff");
    const l = labelLines("Khu vực đứng gần sân khấu bên trái", 12); expect(l).toHaveLength(2); for (const x of l) expect(x.length).toBeLessThanOrEqual(12);
  });
});
