// Dựng sơ đồ minh họa từ danh sách khu: sân khấu có đường catwalk, khu sàn phía trước, khán đài hai bên và phía sau.
// Database không lưu vị trí khu, nên vị trí được suy ra: khu giá cao hơn ở gần sân khấu hơn; khu ngồi được đặt thành khán đài.
export type MapZone = { id: string; name: string; price: number; seated: boolean };
export type MapShape = { zoneId: string; kind: "floor" | "stand"; points: [number, number][]; cx: number; cy: number; width: number; angle: number };
export type VenueLayout = { width: number; height: number; shapes: MapShape[]; foh: { x: number; y: number; w: number; h: number } };

export const MAP_WIDTH = 1000;
export const looksSeated = (name: string, hasSeatMap: boolean) => hasSeatMap || /khán đài|khan dai|ngồi|seated|seating/i.test(name);

type P = [number, number][];
const mirror = (p: P): P => p.map(([x, y]) => [MAP_WIDTH - x, y]);

export function buildVenueLayout(zones: MapZone[]): VenueLayout {
  const byPrice = [...zones].sort((a, b) => b.price - a.price || a.name.localeCompare(b.name, "vi"));
  let floor = byPrice.filter((z) => !z.seated), stands = byPrice.filter((z) => z.seated);
  if (floor.length === 0) { floor = stands; stands = []; } // chỉ có khu ngồi: xếp vào giữa sân

  const shapes: MapShape[] = [];
  const add = (z: MapZone, kind: MapShape["kind"], points: P, width: number, angle = 0) => {
    const cx = points.reduce((s, p) => s + p[0], 0) / points.length, cy = points.reduce((s, p) => s + p[1], 0) / points.length;
    shapes.push({ zoneId: z.id, kind, points, cx, cy, width, angle });
  };
  const pair = (z: MapZone, kind: MapShape["kind"], left: P, width: number, angle = 0) => { add(z, kind, left, width, angle); add(z, kind, mirror(left), width, -angle); };

  // Khu sàn: hạng 1 kẹp hai bên catwalk, hạng 3 là hai cánh ngoài, các hạng còn lại là từng hàng sau sân khấu phụ.
  let rowTop = 392;
  const row = (z: MapZone, h: number) => { add(z, "floor", [[268, rowTop], [732, rowTop], [712, rowTop + h], [288, rowTop + h]], 410); rowTop += h + 14; };
  floor.forEach((z, i) => {
    if (i === 0) pair(z, "floor", [[262, 128], [434, 128], [434, 372], [306, 372], [262, 322]], 170);
    else if (i === 2) pair(z, "floor", [[100, 128], [248, 128], [248, 296], [150, 296], [100, 240]], 138);
    else row(z, floor.length > 4 ? 70 : 96);
  });
  if (floor.length === 1) row(floor[0], 110); // một khu sàn duy nhất bao cả phía trước và phía sau

  const foh = { x: 438, y: rowTop + 2, w: 124, h: 36 };
  const base = Math.max(rowTop + 56, 540);

  const sides = (z: MapZone) => pair(z, "stand", [[34, 336], [122, 318], [262, base - 24], [190, base + 36]], 220, Math.round((Math.atan2(base - 342, 150) * 180) / Math.PI));
  let rearTop = base + 6;
  const rear = (z: MapZone) => { add(z, "stand", [[282, rearTop], [718, rearTop], [676, rearTop + 82], [324, rearTop + 82]], 350); rearTop += 96; };
  const outerFree = floor.length < 3;
  if (stands.length === 1) { sides(stands[0]); rear(stands[0]); }
  else if (stands.length === 2) { sides(stands[0]); rear(stands[1]); }
  else stands.forEach((z, i) => {
    if (i === 0) rear(z); else if (i === 1) sides(z);
    else if (i === 2 && outerFree) pair(z, "stand", [[48, 128], [188, 128], [188, 288], [48, 288]], 132);
    else rear(z);
  });

  const lowest = Math.max(foh.y + foh.h, ...shapes.flatMap((s) => s.points.map((p) => p[1])));
  return { width: MAP_WIDTH, height: Math.round(lowest + 20), shapes, foh };
}

/** Chọn chữ trắng hay đen theo độ sáng của màu nền khu. */
export function textOn(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex); if (!m) return "#fff";
  const [r, g, b] = [0, 2, 4].map((i) => { const c = parseInt(m[1].slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.22 ? "#140B28" : "#fff";
}

/** Ngắt tên khu thành tối đa 2 dòng, cắt bớt nếu vẫn quá dài. */
export function labelLines(name: string, maxChars: number): string[] {
  const lines: string[] = [""];
  for (const w of name.trim().split(/\s+/)) {
    const cur = lines[lines.length - 1];
    if (!cur) lines[lines.length - 1] = w;
    else if ((cur + " " + w).length <= maxChars) lines[lines.length - 1] = cur + " " + w;
    else lines.push(w);
  }
  const cut = (s: string) => (s.length > maxChars ? s.slice(0, maxChars - 1) + "…" : s);
  return lines.length <= 2 ? lines.map(cut) : [cut(lines[0]), cut(lines.slice(1).join(" "))];
}
