import { audit } from "@/lib/guard";
import { deleteZone, editZone, editZoneBody } from "@/lib/zoneOps";
import { zoneRoute } from "@/lib/zoneRoute";
type Ctx = { params: Promise<{ id: string; zoneId: string }> };
export async function PATCH(req: Request, { params }: Ctx) {
  const { id, zoneId } = await params;
  return zoneRoute(req, editZoneBody, async (actor, d) => {
    await editZone(id, actor, zoneId, d);
    await audit(actor.id, "ZONE_EDIT", "Event", id, `${d.name}, sức chứa ${d.capacity}`);
    return { ok: true };
  });
}
export async function DELETE(_: Request, { params }: Ctx) {
  const { id, zoneId } = await params;
  return zoneRoute(null, null, async (actor) => {
    const removed = await deleteZone(id, actor, zoneId);
    await audit(actor.id, "ZONE_DELETE", "Event", id, removed);
    return { ok: true };
  });
}
