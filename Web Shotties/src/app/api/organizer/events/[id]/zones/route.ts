import { z } from "zod";
import { audit } from "@/lib/guard";
import { seatMapSchema } from "@/lib/seatMap";
import { addZone, getZones, newZoneBody, saveSeatMap } from "@/lib/zoneOps";
import { zoneRoute } from "@/lib/zoneRoute";
type Ctx = { params: Promise<{ id: string }> };
export async function GET(_: Request, { params }: Ctx) {
  const { id } = await params;
  return zoneRoute(null, null, (actor) => getZones(id, actor));
}
export async function POST(req: Request, { params }: Ctx) {
  const { id } = await params;
  return zoneRoute(req, newZoneBody, async (actor, d) => {
    const zoneId = await addZone(id, actor, d);
    await audit(actor.id, "ZONE_ADD", "Event", id, `${d.name}: ${d.total} vé, giá ${d.priceVnd}`);
    return { ok: true, zoneId };
  });
}
/** Lưu bố cục sơ đồ. */
export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params;
  return zoneRoute(req, z.object({ seatMap: seatMapSchema.nullable(), base: z.string().max(64).optional() }), async (actor, d) => {
    await saveSeatMap(id, actor, d.seatMap, d.base);
    await audit(actor.id, "SEATMAP_SAVE", "Event", id, d.seatMap ? `${d.seatMap.blocks.length} khối` : "bố cục tự động");
    return { ok: true };
  });
}
