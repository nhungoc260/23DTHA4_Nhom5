// Các mảnh vẽ SVG dùng chung cho sơ đồ khách xem và trình chỉnh sơ đồ.
import { labelBox, BLOCK_FONTS, STAGES, FOH_W, FOH_H, type Block, type SeatMap } from "@/lib/seatMap";
import { labelLines, textOn } from "@/lib/venueLayout";

export function MapStage({ map }: { map: SeatMap }) {
  const s = STAGES[map.stage];
  return <g aria-hidden="true" pointerEvents="none">
    <polygon points={s.points.map((p) => p.join(",")).join(" ")} fill="url(#vm-stage)" />
    <text x="500" y={s.textY} textAnchor="middle" fontSize={s.textSize} letterSpacing={map.stage === "x" ? 1 : 3} fill="#1B1233" className="display">SÂN KHẤU</text>
    {map.led && s.led.map(([x, y]) => <g key={x}><rect x={x} y={y} width="32" height="46" rx="3" fill="#2C2447" stroke="#6E62A0" /><text x={x + 16} y={y + 28} textAnchor="middle" fontSize="15" fill="#C9C1E8" className="display">LED</text></g>)}
  </g>;
}
export function MapDefs() {
  return <defs>
    <linearGradient id="vm-stage" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E9E4FF" /><stop offset="1" stopColor="#8F83BE" /></linearGradient>
    <pattern id="vm-sold" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#3A334F" /><rect width="6" height="14" fill="#2A243D" /></pattern>
  </defs>;
}
export function MapFoh({ x, y }: { x: number; y: number }) {
  return <g aria-hidden="true"><rect x={x} y={y} width={FOH_W} height={FOH_H} rx="4" fill="#2C2447" stroke="#6E62A0" /><text x={x + FOH_W / 2} y={y + 25} textAnchor="middle" fontSize="22" fill="#C9C1E8" className="display">FOH</text></g>;
}
/** Chữ trên khối: mặc định tự chọn cỡ cho vừa khối; nếu người tổ chức chọn cỡ thì giữ đúng cỡ đó. */
export function BlockLabel({ block, color, sold }: { block: Block; color: string; sold?: boolean }) {
  const text = block.label.trim() || block.zone, b = labelBox(block.points), font = BLOCK_FONTS[block.font ?? "poster"];
  let size = 30, lines: string[] = [];
  if (block.size) {
    size = block.size;
    const longest = Math.max(...text.split(/\s+/).map((w) => w.length));
    lines = labelLines(text, Math.max(longest, Math.floor((b.along - 10) / (size * font.width))));
    if (lines.some((l) => l.endsWith("…"))) lines = labelLines(text, Math.ceil(text.length / 2) + longest); // không cắt chữ, chia thành hai dòng
  } else {
    for (; size >= 15; size -= 2) {
      const max = Math.max(3, Math.floor((b.along - 10) / (size * font.width)));
      lines = labelLines(text, max);
      if (!lines.some((l) => l.endsWith("…")) && lines.length * size * font.line <= b.across - 4) break;
    }
    if (size < 15) { size = 15; lines = labelLines(text, Math.max(3, Math.floor((b.along - 6) / (15 * font.width)))); if (lines.length * size * font.line > b.across) lines = lines.slice(0, 1); }
  }
  const fill = sold ? "#B9B2D0" : textOn(block.color ?? color), gap = size * font.line;
  return <g transform={b.angle ? `rotate(${b.angle} ${b.cx} ${b.cy})` : undefined} fill={fill} textAnchor="middle" pointerEvents="none" aria-hidden="true">
    {lines.map((l, n) => <text key={n} x={b.cx} y={b.cy + (n - (lines.length - 1) / 2) * gap + size * 0.34} fontSize={size} className="display" style={{ fontFamily: font.family, fontWeight: font.weight }}>{l}</text>)}
  </g>;
}
