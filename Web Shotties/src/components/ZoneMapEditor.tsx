"use client";
// Trình chỉnh sơ đồ: kéo khối để di chuyển, kéo chấm tròn để đổi hình, nút để xoay, đổi cỡ, nhân đôi và đối xứng.
import { useRef, useState } from "react";
import { applyPreset, autoMap, bbox, clampPt, mapHeight, mirrorPoints, movePoints, newBlock, rotatePoints, scalePoints,
  BLOCK_FONTS, BLOCK_SIZES, CANVAS_H, FOH_H, FOH_W, MAX_BLOCKS, PRESET_LIST, SHAPES, STAGES, type Block, type BlockFont, type Pt, type SeatMap, type ShapeKind, type StageKind } from "@/lib/seatMap";
import { BlockLabel, MapDefs, MapFoh, MapStage } from "./MapParts";

/** id là khóa mà khối trỏ tới (block.zone), name là tên hiển thị. */
export type EditorZone = { id: string; name: string; color: string; price: number; seated: boolean };
type Drag = { kind: "block" | "vertex" | "foh"; i: number; v: number; from: Pt; base: SeatMap; before: SeatMap | null; height: number; moved: boolean };
const snap = (n: number) => Math.round(n / 4) * 4;
const small = "btn-ghost btn-sm";

export function ZoneMapEditor({ zones, value, onChange }: { zones: EditorZone[]; value: SeatMap | null; onChange: (m: SeatMap | null) => void }) {
  const svg = useRef<SVGSVGElement>(null), drag = useRef<Drag | null>(null);
  const [sel, setSel] = useState<number | null>(null); const [zoneId, setZoneId] = useState(""); const [history, setHistory] = useState<(SeatMap | null)[]>([]); const [frozen, setFrozen] = useState<number | null>(null);
  const asLayout = zones.map((z) => ({ id: z.id, name: z.id, price: z.price, seated: z.seated }));
  const map = value ?? autoMap(asLayout), byId = new Map(zones.map((z) => [z.id, z]));
  const current = sel !== null ? map.blocks[sel] : undefined;
  const activeZone = byId.get(zoneId) ?? (current && byId.get(current.zone)) ?? zones[0];
  const height = frozen ?? Math.min(CANVAS_H, Math.max(760, mapHeight(map) + 60));
  const missing = zones.filter((z) => !map.blocks.some((b) => b.zone === z.id));

  const remember = (before: SeatMap | null) => setHistory((h) => [...h.slice(-49), before]);
  const commit = (next: SeatMap | null) => { remember(value); onChange(next); };
  const setBlock = (i: number, b: Block) => commit({ ...map, blocks: map.blocks.map((x, j) => (j === i ? b : x)) });
  // kéo trong bảng màu bắn sự kiện liên tục: chỉ ghi một bước Hoàn tác cho mỗi lần chỉnh màu một khối
  const painting = useRef<{ i: number; map: SeatMap } | null>(null);
  const paint = (color: string) => { if (!current) return; const next = { ...map, blocks: map.blocks.map((x, j) => (j === sel ? { ...x, color } : x)) };
    if (painting.current?.i === sel && painting.current.map === value) onChange(next); else commit(next); painting.current = { i: sel!, map: next }; };
  const styleAll = () => current && commit({ ...map, blocks: map.blocks.map((x) => ({ ...x, font: current.font, size: current.size })) });
  const colorZone = () => current && commit({ ...map, blocks: map.blocks.map((x) => (x.zone === current.zone ? { ...x, color: current.color } : x)) });
  const edit = (f: (p: Pt[]) => Pt[]) => current && setBlock(sel!, { ...current, points: f(current.points) });
  const addBlock = (b: Block) => { if (map.blocks.length >= MAX_BLOCKS) return; commit({ ...map, blocks: [...map.blocks, b] }); setSel(map.blocks.length); };
  const remove = () => { if (sel === null) return; commit({ ...map, blocks: map.blocks.filter((_, j) => j !== sel) }); setSel(null); };
  const undo = () => { if (!history.length) return; onChange(history[history.length - 1]); setHistory(history.slice(0, -1)); setSel(null); };

  const at = (e: React.PointerEvent): Pt => {
    const m = svg.current!.getScreenCTM()!.inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return [p.x, p.y];
  };
  function start(e: React.PointerEvent, kind: Drag["kind"], i: number, v = 0) {
    if (e.button !== 0 || !zones.length) return;
    e.preventDefault(); e.stopPropagation();
    drag.current = { kind, i, v, from: at(e), base: map, before: value, height, moved: false };
    setFrozen(height);
    if (kind !== "foh") setSel(i);
    svg.current!.setPointerCapture(e.pointerId);
  }
  function move(e: React.PointerEvent) {
    const d = drag.current; if (!d) return;
    const p = at(e), dx = snap(p[0] - d.from[0]), dy = snap(p[1] - d.from[1]);
    if (!d.moved) { if (!dx && !dy) return; d.moved = true; remember(d.before); }
    if (d.kind === "foh") { const [x, y] = d.base.foh!; onChange({ ...d.base, foh: [Math.min(1000 - FOH_W, Math.max(0, x + dx)), Math.min(CANVAS_H - FOH_H, Math.max(0, y + dy))] }); return; }
    const b = d.base.blocks[d.i];
    const points = d.kind === "block" ? movePoints(b.points, dx, dy) : b.points.map((q, j) => (j === d.v ? clampPt([q[0] + dx, q[1] + dy]) : q));
    onChange({ ...d.base, blocks: d.base.blocks.map((x, j) => (j === d.i ? { ...b, points } : x)) });
  }
  const end = () => { drag.current = null; setFrozen(null); };
  function key(e: React.KeyboardEvent, i: number) {
    const step = e.shiftKey ? 20 : 4, d = ({ ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] } as Record<string, Pt>)[e.key];
    if (d) { e.preventDefault(); setSel(i); setBlock(i, { ...map.blocks[i], points: movePoints(map.blocks[i].points, d[0], d[1]) }); }
    else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); commit({ ...map, blocks: map.blocks.filter((_, j) => j !== i) }); setSel(null); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSel(i); }
  }
  /** Chỗ đặt khối mới: ngay dưới khối thấp nhất, hoặc giữa sân nếu hết chỗ. */
  const freeY = () => { const low = Math.max(380, ...map.blocks.map((b) => bbox(b.points).y1), map.foh ? map.foh[1] + FOH_H : 0); return low + 160 < CANVAS_H ? low + 70 : 600; };

  return <div className="grid gap-4">
    <div>
      <p className="mb-2 text-sm font-semibold">Chọn mẫu bố cục rồi chỉnh tiếp</p>
      <p className="mb-2 text-xs text-muted">Chọn mẫu mới sẽ đặt lại font, cỡ chữ và màu riêng của các khối.</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{PRESET_LIST.map((p) => <button key={p.id} type="button" disabled={!zones.length} onClick={() => { commit(applyPreset(p.id, asLayout)); setSel(null); }}
        className="btn-ghost !flex !h-auto !flex-col !items-start !gap-0.5 !px-3 !py-2 text-left"><b className="text-sm">{p.label}</b><span className="text-xs font-normal text-muted">{p.hint}</span></button>)}</div>
      <div className="mt-2 flex flex-wrap gap-2"><button type="button" className={small} disabled={!history.length} onClick={undo}>Hoàn tác</button>
        <button type="button" className={small} disabled={value === null} onClick={() => { commit(null); setSel(null); }}>Quay về bố cục tự động</button></div>
      <p className="mt-2 text-xs text-muted">{value === null ? "Đang dùng bố cục tự động. Kéo một khối hoặc chọn mẫu để bắt đầu tự chỉnh." : "Bố cục tự chỉnh. Nhấn Hoàn tác nếu đổi nhầm."}</p>
    </div>

    <div className="rounded-2xl border border-white/10 bg-black/30 p-2">
      <div className="keep-dark map-surface"><svg ref={svg} viewBox={`0 0 1000 ${height}`} className="mx-auto block h-auto w-full max-w-[760px] select-none" style={{ touchAction: "none" }} role="group" aria-label="Khung chỉnh sơ đồ"
        onPointerMove={move} onPointerUp={end} onPointerCancel={end} onPointerDown={() => setSel(null)}>
        <MapDefs />
        <pattern id="vm-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="rgba(255,255,255,.07)" /></pattern>
        <rect width="1000" height={height} fill="url(#vm-grid)" />
        <line x1="500" y1="0" x2="500" y2={height} stroke="rgba(255,255,255,.14)" strokeDasharray="6 8" />
        <MapStage map={map} />
        {map.blocks.map((b, i) => { const z = byId.get(b.zone); if (!z) return null;
          return <g key={i} data-block={i} role="button" tabIndex={0} aria-pressed={sel === i} aria-label={`Khối ${b.label || z.name}, khu ${z.name}. Phím mũi tên để di chuyển, Delete để xóa`}
            onPointerDown={(e) => start(e, "block", i)} onFocus={() => setSel(i)} onKeyDown={(e) => key(e, i)} style={{ cursor: "move", outline: "none" }}>
            <polygon points={b.points.map((p) => p.join(",")).join(" ")} fill={b.color ?? z.color} stroke={sel === i ? "#fff" : "rgba(255,255,255,.28)"} strokeWidth={sel === i ? 5 : 2} strokeLinejoin="round" />
            <BlockLabel block={{ ...b, zone: z.name }} color={z.color} />
          </g>; })}
        {map.foh && <g onPointerDown={(e) => start(e, "foh", -1)} style={{ cursor: "move" }}><MapFoh x={map.foh[0]} y={map.foh[1]} /></g>}
        {current && current.points.map((p, v) => <g key={v} data-handle={v} onPointerDown={(e) => start(e, "vertex", sel!, v)} style={{ cursor: "grab" }}>
          <circle cx={p[0]} cy={p[1]} r={current.points.length > 8 ? 12 : 22} fill="transparent" /><circle cx={p[0]} cy={p[1]} r={current.points.length > 8 ? 6 : 10} fill="#fff" stroke="#6D28D9" strokeWidth="3" /></g>)}
      </svg></div>
    </div>

    {missing.length > 0 && <p role="status" className="rounded-lg border border-gold/40 bg-gold/10 px-3 py-2 text-sm">Chưa có trên sơ đồ: <b>{missing.map((z) => z.name || "(chưa đặt tên)").join(", ")}</b>. Bấm một hình bên dưới để thêm khối, nếu không khu này chỉ hiện ở phần chú thích.</p>}

    {current ? <fieldset className="grid gap-3 rounded-2xl border border-neon/50 bg-white/[.04] p-3">
      <legend className="px-1 text-sm font-semibold">Khối đang chọn</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs text-muted">Thuộc khu<select value={current.zone} onChange={(e) => setBlock(sel!, { ...current, zone: e.target.value, color: undefined })} className="w-full text-sm text-white">{zones.map((z) => <option key={z.id} value={z.id}>{z.name || "(chưa đặt tên)"}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-muted">Chữ trên khối (để trống: dùng tên khu)<input value={current.label} maxLength={30} placeholder="Ví dụ: VIP 1" onChange={(e) => setBlock(sel!, { ...current, label: e.target.value })} className="w-full text-sm" /></label>
        <label className="grid gap-1 text-xs text-muted">Font chữ<select value={current.font ?? "poster"} onChange={(e) => setBlock(sel!, { ...current, font: e.target.value === "poster" ? undefined : (e.target.value as BlockFont) })} className="w-full text-sm text-white">{(Object.keys(BLOCK_FONTS) as BlockFont[]).map((k) => <option key={k} value={k}>{BLOCK_FONTS[k].label}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-muted">Cỡ chữ<select value={current.size ?? ""} onChange={(e) => setBlock(sel!, { ...current, size: e.target.value ? +e.target.value : undefined })} className="w-full text-sm text-white"><option value="">Tự động (vừa khối)</option>
          {[...new Set([...BLOCK_SIZES, ...(current.size ? [current.size] : [])])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>{n}</option>)}</select></label></div>
      <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="color" aria-label="Màu khối" value={current.color ?? byId.get(current.zone)?.color ?? "#9A3FEA"} onChange={(e) => paint(e.target.value)} className="!h-10 !w-10 shrink-0 cursor-pointer !p-1" />Màu khối</label>
        <button type="button" className={small} disabled={!current.color} onClick={() => setBlock(sel!, { ...current, color: undefined })}>Dùng lại màu của khu</button>
        <button type="button" className={small} onClick={colorZone}>Tô giống vậy cho cả khu này</button>
        <button type="button" className={small} onClick={styleAll}>Dùng font và cỡ chữ này cho mọi khối</button></div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={small} onClick={() => edit((p) => rotatePoints(p, -15))}>Xoay trái 15°</button><button type="button" className={small} onClick={() => edit((p) => rotatePoints(p, 15))}>Xoay phải 15°</button>
        <button type="button" className={small} onClick={() => edit((p) => scalePoints(p, 1.1, 1))}>Rộng hơn</button><button type="button" className={small} onClick={() => edit((p) => scalePoints(p, 1 / 1.1, 1))}>Hẹp hơn</button>
        <button type="button" className={small} onClick={() => edit((p) => scalePoints(p, 1, 1.1))}>Cao hơn</button><button type="button" className={small} onClick={() => edit((p) => scalePoints(p, 1, 1 / 1.1))}>Thấp hơn</button>
        <button type="button" className={small} onClick={() => edit(mirrorPoints)}>Lật sang bên kia</button>
        <button type="button" className={small} onClick={() => addBlock({ ...current, points: mirrorPoints(current.points) })}>Tạo khối đối xứng</button>
        <button type="button" className={small} onClick={() => addBlock({ ...current, points: movePoints(current.points, 24, 24) })}>Nhân đôi</button>
        <button type="button" className={small + " !text-tint-red"} onClick={remove}>Xóa khối</button></div>
      <p className="text-xs text-muted">Kéo chấm tròn trắng để đổi hình dạng. Phím mũi tên di chuyển từng chút, giữ Shift để đi nhanh hơn.</p>
    </fieldset> : <p className="text-sm text-muted">Bấm vào một khối trên sơ đồ để đổi font chữ, cỡ chữ, màu, khu, xoay, đổi cỡ hoặc xóa.</p>}

    <fieldset className="grid gap-3 rounded-2xl border border-white/10 bg-white/[.03] p-3">
      <legend className="px-1 text-sm font-semibold">Thêm khối</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Khu cho khối mới">{zones.map((z) => <button key={z.id} type="button" role="radio" aria-checked={activeZone?.id === z.id} onClick={() => { setZoneId(z.id); setSel(null); }}
        className={"btn-ghost btn-sm " + (activeZone?.id === z.id ? "!border-white !bg-white/15" : "")}><i aria-hidden="true" className="mr-2 inline-block h-3 w-3 rounded-sm" style={{ background: z.color }} />{z.name || "(chưa đặt tên)"}</button>)}</div>
      <div className="flex flex-wrap gap-2">{(Object.keys(SHAPES) as ShapeKind[]).map((s) => <button key={s} type="button" className={small} disabled={!activeZone || map.blocks.length >= MAX_BLOCKS} onClick={() => activeZone && addBlock(newBlock(activeZone.id, s, 500, freeY()))}>+ {SHAPES[s].label}</button>)}</div>
    </fieldset>

    <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm">
      <label className="flex items-center gap-2">Sân khấu<select value={map.stage} onChange={(e) => commit({ ...map, stage: e.target.value as StageKind })}>{(Object.keys(STAGES) as StageKind[]).map((k) => <option key={k} value={k}>{STAGES[k].label}</option>)}</select></label>
      <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={map.led} onChange={(e) => commit({ ...map, led: e.target.checked })} />Màn hình LED</label>
      <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={!!map.foh} onChange={(e) => commit({ ...map, foh: e.target.checked ? [438, Math.min(CANVAS_H - FOH_H, 458)] : null })} />Khu điều khiển FOH (kéo được)</label>
      <span className="text-xs text-muted">{map.blocks.length}/{MAX_BLOCKS} khối</span>
    </div>
  </div>;
}
