// Sơ đồ khu vực do nhà tổ chức tự chỉnh: mỗi khu có một hoặc nhiều khối đa giác quanh sân khấu.
// Khối trỏ tới khu bằng TÊN khu, nên bố cục vẫn giữ được khi trang sửa sự kiện tạo lại khu cùng tên.
import { z } from "zod";
import { buildVenueLayout, type MapZone } from "./venueLayout";

export type Pt = [number, number];
export const CANVAS_W = 1000, CANVAS_H = 1200, MAX_BLOCKS = 80, MAX_POINTS = 40;

export const STAGES = {
  t: { label: "Chữ T có đường catwalk", textY: 68, textSize: 34, led: [[268, 34], [700, 34]] as Pt[],
    points: [[318, 18], [682, 18], [650, 96], [530, 96], [530, 292], [560, 312], [560, 342], [530, 362], [470, 362], [440, 342], [440, 312], [470, 292], [470, 96], [350, 96]] as Pt[] },
  x: { label: "Chữ X", textY: 129, textSize: 26, led: [[236, 28], [732, 28]] as Pt[],
    points: [[300, 20], [350, 20], [430, 84], [570, 84], [650, 20], [700, 20], [606, 120], [700, 220], [650, 220], [570, 156], [430, 156], [350, 220], [300, 220], [394, 120]] as Pt[] },
  wide: { label: "Sân khấu ngang", textY: 71, textSize: 36, led: [[168, 34], [800, 34]] as Pt[],
    points: [[220, 18], [780, 18], [750, 100], [250, 100]] as Pt[] },
} as const;
export type StageKind = keyof typeof STAGES;

/** Kiểu chữ chọn được cho từng khối. width: bề ngang trung bình một ký tự so với cỡ chữ; line: khoảng cách dòng. Các font đều có chữ tiếng Việt. */
export const BLOCK_FONTS = {
  poster: { label: "Áp phích (mặc định)", family: "var(--display)", weight: 800, width: 0.47, line: 1 },
  modern: { label: "Hiện đại", family: "var(--font-body)", weight: 700, width: 0.62, line: 1.15 },
  heavy: { label: "Đậm mạnh", family: "'SH Anton', sans-serif", weight: 400, width: 0.52, line: 1.25 },
  serif: { label: "Sang trọng", family: "'SH Serif', serif", weight: 700, width: 0.6, line: 1.15 },
  script: { label: "Viết tay", family: "'SH Script', cursive", weight: 400, width: 0.55, line: 1.4 },
} as const;
export type BlockFont = keyof typeof BLOCK_FONTS;
export const BLOCK_SIZES = [12, 16, 20, 24, 28, 32, 36, 42, 48, 56];
export const MIN_TEXT = 10, MAX_TEXT = 60;
const point = z.tuple([z.number().int().min(0).max(CANVAS_W), z.number().int().min(0).max(CANVAS_H)]);
export const seatMapSchema = z.object({
  v: z.literal(1),
  stage: z.enum(["t", "x", "wide"]),
  led: z.boolean(),
  foh: point.nullable(),
  blocks: z.array(z.object({ zone: z.string().min(1).max(40), label: z.string().max(30), points: z.array(point).min(3).max(MAX_POINTS),
    // tùy chỉnh riêng của khối; không có thì chữ tự canh và khối lấy màu của khu
    font: z.enum(Object.keys(BLOCK_FONTS) as [BlockFont, ...BlockFont[]]).optional(), size: z.number().int().min(MIN_TEXT).max(MAX_TEXT).optional(), color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional() })).max(MAX_BLOCKS),
});
export type SeatMap = z.infer<typeof seatMapSchema>;
export type Block = SeatMap["blocks"][number];
export const FOH_W = 124, FOH_H = 36;
/** Màu hiện ở chú thích: nếu mọi khối của khu được tô cùng một màu riêng thì dùng màu đó, nếu không thì màu của khu. */
export function legendColor(m: SeatMap, zone: string, fallback: string) {
  const colors = m.blocks.filter((b) => b.zone === zone).map((b) => b.color);
  return colors.length && colors.every((c) => c && c === colors[0]) ? colors[0]! : fallback;
}

/** Đọc JSON từ database. Dữ liệu hỏng thì trả null để dùng bố cục tự động. */
export function parseSeatMap(raw: unknown): SeatMap | null {
  const p = seatMapSchema.safeParse(raw);
  return p.success ? p.data : null;
}
export const renameZoneInMap = (m: SeatMap, from: string, to: string): SeatMap => ({ ...m, blocks: m.blocks.map((b) => (b.zone === from ? { ...b, zone: to } : b)) });
export const removeZoneFromMap = (m: SeatMap, name: string): SeatMap => ({ ...m, blocks: m.blocks.filter((b) => b.zone !== name) });
/** Đổi tên nhiều khu cùng lúc (an toàn cả khi hai khu đổi tên cho nhau). */
export const renameZones = (m: SeatMap, names: Map<string, string>): SeatMap => ({ ...m, blocks: m.blocks.map((b) => ({ ...b, zone: names.get(b.zone) ?? b.zone })) });

/** Bố cục dùng để hiển thị: bản đã chỉnh nếu còn ít nhất một khối khớp khu, nếu không thì bố cục tự động. */
export function resolveSeatMap(saved: SeatMap | null | undefined, zones: MapZone[]): SeatMap {
  const names = new Set(zones.map((x) => x.name));
  const blocks = saved?.blocks.filter((b) => names.has(b.zone)) ?? [];
  return saved && blocks.length ? { ...saved, blocks } : autoMap(zones);
}
export function autoMap(zones: MapZone[]): SeatMap {
  // bố cục tự động chỉ đủ chỗ cho 7 khu đứng và 6 khu ngồi; nhiều hơn thì dùng mẫu nhiều khối
  const sit = zones.filter((x) => x.seated).length, stand = zones.length - sit;
  if ((stand || sit) > 7 || (stand > 0 && sit > 6)) return applyPreset("festival", zones);
  const l = buildVenueLayout(zones), byId = new Map(zones.map((x) => [x.id, x]));
  return { v: 1, stage: "t", led: true, foh: [l.foh.x, l.foh.y], blocks: l.shapes.map((s) => ({ zone: byId.get(s.zoneId)!.name, label: "", points: s.points.map(clampPt) })) };
}

export const clampPt = ([x, y]: Pt): Pt => [Math.round(Math.min(CANVAS_W, Math.max(0, x))), Math.round(Math.min(CANVAS_H, Math.max(0, y)))];
export const bbox = (p: Pt[]) => {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};
/** Di chuyển cả khối, không để vượt khung và không làm méo hình. */
export function movePoints(p: Pt[], dx: number, dy: number): Pt[] {
  const b = bbox(p), x = Math.min(CANVAS_W - b.x1, Math.max(-b.x0, dx)), y = Math.min(CANVAS_H - b.y1, Math.max(-b.y0, dy));
  return p.map(([a, c]) => [Math.round(a + x), Math.round(c + y)]);
}
const center = (p: Pt[]): Pt => { const b = bbox(p); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; };
/** Xoay quanh tâm khung bao. Nhận góc cộng dồn từ hình gốc để không bị sai số khi xoay nhiều lần. */
export function rotatePoints(p: Pt[], deg: number): Pt[] {
  const [cx, cy] = center(p), r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  return p.map(([x, y]) => clampPt([cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]));
}
export function scalePoints(p: Pt[], sx: number, sy: number): Pt[] {
  const [cx, cy] = center(p), b = bbox(p);
  // không cho thu nhỏ quá mức, khối dưới 24 đơn vị thì không còn bấm được
  const kx = (b.x1 - b.x0) * sx < 24 ? 1 : sx, ky = (b.y1 - b.y0) * sy < 24 ? 1 : sy;
  return p.map(([x, y]) => clampPt([cx + (x - cx) * kx, cy + (y - cy) * ky]));
}
/** Lật khối sang phía đối diện của sân khấu. */
export const mirrorPoints = (p: Pt[]): Pt[] => p.map(([x, y]) => [CANVAS_W - x, y] as Pt).reverse();

const arcPts = (cx: number, cy: number, r: number, from: number, to: number, n = 7): Pt[] =>
  Array.from({ length: n }, (_, i) => { const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as Pt; });

export const SHAPES = {
  rect: { label: "Chữ nhật", points: [[-80, -50], [80, -50], [80, 50], [-80, 50]] as Pt[] },
  trapezoid: { label: "Hình thang", points: [[-110, -42], [110, -42], [76, 42], [-76, 42]] as Pt[] },
  cut: { label: "Vát góc", points: [[-80, -80], [80, -80], [80, 80], [-28, 80], [-80, 28]] as Pt[] },
  strip: { label: "Dải chéo", points: [[-108, -90], [-72, -118], [108, 90], [72, 118]] as Pt[] },
  arc: { label: "Vòng cung", points: [...arcPts(0, -230, 200, 68, 112), ...arcPts(0, -230, 268, 112, 68)] as Pt[] },
} as const;
export type ShapeKind = keyof typeof SHAPES;
export const newBlock = (zone: string, shape: ShapeKind, cx: number, cy: number): Block => {
  const p = SHAPES[shape].points, b = bbox(p);
  return { zone, label: "", points: movePoints(p.map(([x, y]) => [x - (b.x0 + b.x1) / 2 + cx, y - (b.y0 + b.y1) / 2 + cy] as Pt), 0, 0) };
};

// ───────── Mẫu bố cục ─────────
// Một "ô" gồm hai cạnh a (phía trong) và b (phía ngoài) có cùng số điểm, nhờ vậy chia được thành nhiều dải khi có nhiều khu.
type Slot = { a: Pt[]; b: Pt[]; single?: boolean };
const quad = (tl: Pt, tr: Pt, br: Pt, bl: Pt, single = false): Slot => ({ a: [tl, tr], b: [bl, br], single });
const box = (x0: number, y0: number, x1: number, y1: number, single = false) => quad([x0, y0], [x1, y0], [x1, y1], [x0, y1], single);
const ring = (r0: number, r1: number, from: number, to: number): Slot => ({ a: arcPts(500, 260, r0, from, to), b: arcPts(500, 260, r1, from, to) });
const slant = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number): Slot => ({ a: [[x0, y0], [x1, y1]], b: [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny]] });

type Preset = { label: string; hint: string; stage: StageKind; foh: Pt; floor: Slot[]; stands: Slot[] };
const PRESETS: Record<"arena" | "xcross" | "festival", Preset> = {
  arena: { label: "Sân vận động", hint: "Khu sàn ở giữa, hai tầng khán đài vòng cung.", stage: "t", foh: [438, 458],
    floor: [box(270, 120, 462, 226), box(270, 236, 430, 362), box(288, 374, 496, 446)],
    stands: [ring(290, 352, 168, 202), ring(290, 352, 130, 166), ring(290, 352, 92, 128), ring(362, 430, 158, 200), ring(362, 430, 124, 156), ring(362, 430, 92, 122)] },
  xcross: { label: "Sân khấu chữ X", hint: "Khán đài xếp thành dải chéo ở hai bên.", stage: "x", foh: [438, 510],
    floor: [box(110, 126, 286, 214), quad([372, 236], [496, 236], [496, 340], [436, 340]), quad([236, 230], [346, 230], [430, 372], [356, 412]), quad([372, 420], [628, 420], [640, 500], [360, 500], true)],
    stands: [slant(170, 262, 350, 535, -30, 20), slant(135, 285, 315, 558, -30, 20), slant(100, 308, 280, 581, -30, 20), box(16, 126, 100, 236), box(370, 560, 630, 614, true), box(370, 622, 630, 676, true)] },
  festival: { label: "Nhiều khối", hint: "Chia nhỏ thành nhiều khối đối xứng hai bên.", stage: "t", foh: [438, 446],
    floor: [box(322, 108, 462, 230), box(220, 108, 314, 230), quad([322, 238], [432, 238], [432, 362], [352, 362]), quad([216, 238], [312, 238], [342, 362], [216, 362]), quad([300, 374], [496, 374], [496, 436], [330, 436])],
    stands: [box(340, 490, 496, 546), box(340, 554, 496, 610), box(120, 108, 208, 252), box(24, 108, 112, 300), slant(204, 372, 322, 490, -32, 32), slant(164, 412, 282, 530, -32, 32)] },
};
export type PresetKind = "t" | keyof typeof PRESETS;
export const PRESET_LIST: { id: PresetKind; label: string; hint: string }[] = [
  { id: "t", label: "Chữ T cơ bản", hint: "Bố cục tự động theo giá vé và loại khu." },
  ...(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((id) => ({ id, label: PRESETS[id].label, hint: PRESETS[id].hint })),
];

const lerp = (p: Pt[], q: Pt[], t: number): Pt[] => p.map(([x, y], i) => [x + (q[i][0] - x) * t, y + (q[i][1] - y) * t]);
const band = (s: Slot, i: number, n: number): Slot => ({ ...s, a: lerp(s.a, s.b, i / n), b: lerp(s.a, s.b, i / n + (n > 1 ? 0.92 / n : 1)) });

/** Chia các ô cho các khu: ít khu hơn ô thì một khu nhận nhiều ô liền nhau; nhiều khu hơn thì cắt ô thành dải. */
function assign(zones: MapZone[], slots: Slot[]): [MapZone, Slot][] {
  if (!zones.length) return [];
  if (zones.length <= slots.length) return slots.map((s, i) => [zones[Math.floor((i * zones.length) / slots.length)], s]);
  const parts = slots.map(() => 1);
  for (let extra = zones.length - slots.length, i = slots.length - 1; extra > 0; extra--, i = (i - 1 + slots.length) % slots.length) parts[i]++;
  let k = 0;
  return slots.flatMap((s, i) => Array.from({ length: parts[i] }, (_, j) => [zones[k++], band(s, j, parts[i])] as [MapZone, Slot]));
}

/** Áp một mẫu bố cục cho danh sách khu hiện có. Khu giá cao hơn nằm gần sân khấu hơn. */
export function applyPreset(id: PresetKind, zones: MapZone[]): SeatMap {
  if (id === "t") return autoMap(zones);
  const p = PRESETS[id], sorted = [...zones].sort((a, b) => b.price - a.price || a.name.localeCompare(b.name, "vi"));
  const floor = sorted.filter((x) => !x.seated), stands = sorted.filter((x) => x.seated);
  const pairs = floor.length && stands.length ? [...assign(floor, p.floor), ...assign(stands, p.stands)] : assign(sorted, [...p.floor, ...p.stands]);
  const blocks = pairs.flatMap(([zone, s]) => {
    const pts = [...s.a, ...[...s.b].reverse()].map(clampPt), one = { zone: zone.name, label: "", points: pts };
    return s.single ? [one] : [one, { ...one, points: mirrorPoints(pts) }];
  });
  return { v: 1, stage: p.stage, led: true, foh: p.foh, blocks };
}

/** Chiều cao khung vừa đủ chứa mọi thứ. */
export function mapHeight(m: SeatMap) {
  return Math.round(Math.max(400, ...STAGES[m.stage].points.map((q) => q[1] + 20), m.foh ? m.foh[1] + FOH_H + 20 : 0, ...m.blocks.map((b) => bbox(b.points).y1 + 20)));
}

/** Chỗ đặt chữ trên một khối: trọng tâm, hướng của trục dài và kích thước dọc, ngang theo trục đó. */
export function labelBox(p: Pt[]) {
  let area = 0, cx = 0, cy = 0;
  for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length], f = x1 * y2 - x2 * y1; area += f; cx += (x1 + x2) * f; cy += (y1 + y2) * f; }
  if (Math.abs(area) < 1) [cx, cy] = center(p); else { cx /= 3 * area; cy /= 3 * area; }
  // trục dài: thử từng góc, lấy hướng cho hình chữ nhật bao nhỏ nhất (ưu tiên nằm ngang khi ngang bằng nhau)
  let best = { angle: 0, along: 0, across: 0, score: Infinity };
  for (let deg = -85; deg <= 90; deg += 5) {
    const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    const u = p.map(([x, y]) => x * c + y * s), v = p.map(([x, y]) => -x * s + y * c);
    const along = Math.max(...u) - Math.min(...u), across = Math.max(...v) - Math.min(...v);
    if (along < across) continue;
    const score = along * across * (1 + Math.abs(deg) / 2000);
    if (score < best.score) best = { angle: deg, along, across, score };
  }
  const b = bbox(p), w = b.x1 - b.x0, h = b.y1 - b.y0, size = Math.abs(area) / 2;
  const fill = size / Math.max(1, w * h); // dải chéo và vòng cung chỉ lấp một phần nhỏ khung bao
  // khối đặc, gần vuông hoặc rộng ngang: chữ nằm ngang cho dễ đọc
  if (w >= h * 0.65 && fill > 0.55) return { cx, cy, angle: 0, along: w, across: h };
  // bề dày thật của khối (không tính phần võng của vòng cung)
  return { cx, cy, angle: best.angle, along: best.along, across: Math.min(best.across, (size / Math.max(1, best.along)) * 1.15) };
}
