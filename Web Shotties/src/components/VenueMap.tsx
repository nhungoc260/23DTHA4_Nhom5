"use client";
import { useState } from "react";
import { legendColor, mapHeight, resolveSeatMap, type SeatMap } from "@/lib/seatMap";
import type { MapZone } from "@/lib/venueLayout";
import { BlockLabel, MapDefs, MapFoh, MapStage } from "./MapParts";

export type VenueMapZone = MapZone & { color: string; left: number; from: number; ticketTypeId: string | null };
const vnd = (n: number) => n.toLocaleString("vi-VN") + "đ";

/** Sơ đồ khu vực kiểu concert. Bấm vào một khu (trên hình hoặc ở chú thích) để nhảy tới loại vé của khu đó. */
export function VenueMap({ zones, seatMap }: { zones: VenueMapZone[]; seatMap?: SeatMap | null }) {
  const [active, setActive] = useState<string | null>(null);
  const map = resolveSeatMap(seatMap, zones), byName = new Map(zones.map((z) => [z.name, z]));
  const href = (z: VenueMapZone) => (z.ticketTypeId ? "#ve-" + z.ticketTypeId : "#tickets");
  const state = (z: VenueMapZone) => (z.left > 0 ? `còn ${z.left} vé` : "hết vé");
  const seen = new Set<string>();
  return <div>
    <div className="keep-dark map-surface"><svg viewBox={`0 0 1000 ${mapHeight(map)}`} className="block h-auto w-full select-none" role="group" aria-label="Sơ đồ khu vực quanh sân khấu">
      <MapDefs /><MapStage map={map} />
      {map.blocks.map((k, i) => {
        const z = byName.get(k.zone)!, first = !seen.has(z.id); seen.add(z.id);
        const sold = z.left <= 0, dim = active !== null && active !== z.id, pts = k.points.map((p) => p.join(",")).join(" ");
        return <a key={i} href={href(z)} tabIndex={first ? 0 : -1} aria-hidden={first ? undefined : true} aria-label={`${z.name}, ${vnd(z.from)}, ${state(z)}`}
          onMouseEnter={() => setActive(z.id)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(z.id)} onBlur={() => setActive(null)} className="vm-zone" style={{ opacity: dim ? 0.32 : 1 }}>
          <title>{`${z.name}${k.label.trim() ? ` (${k.label.trim()})` : ""}: ${vnd(z.from)}, ${state(z)}`}</title>
          <polygon points={pts} fill={sold ? "url(#vm-sold)" : k.color ?? z.color} stroke={active === z.id ? "#fff" : "rgba(255,255,255,.28)"} strokeWidth={active === z.id ? 5 : 2} strokeLinejoin="round" />
          {z.seated && <polygon points={pts} fill="url(#vm-sold)" opacity=".14" />}
          <BlockLabel block={k} color={z.color} sold={sold} />
        </a>;
      })}
      {map.foh && <MapFoh x={map.foh[0]} y={map.foh[1]} />}
    </svg></div>
    <ul className="mt-4 grid gap-2 sm:grid-cols-2" aria-label="Chú thích khu vực">
      {[...zones].sort((a, b) => b.from - a.from).map((z) => <li key={z.id}><a href={href(z)} onMouseEnter={() => setActive(z.id)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(z.id)} onBlur={() => setActive(null)}
        className={"flex items-center gap-3 rounded-lg border px-3 py-2 " + (active === z.id ? "border-white/60 bg-white/10" : "border-white/10")}>
        <span aria-hidden="true" className="h-8 w-3 shrink-0 rounded-sm" style={{ background: z.left > 0 ? legendColor(map, z.name, z.color) : "#4A4363" }} />
        <span className="min-w-0 flex-1"><b className="block truncate">{z.name}</b><span className="block text-xs text-muted">{z.seated ? "Khu ngồi" : "Khu đứng"}, {state(z)}</span></span>
        <b className="whitespace-nowrap text-sm">{vnd(z.from)}</b></a></li>)}
    </ul>
    <p className="mt-3 text-xs text-muted">Sơ đồ minh họa. Vị trí và tỷ lệ thực tế tại địa điểm có thể khác.</p>
  </div>;
}
