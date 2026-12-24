import { prisma } from "./prisma";
// Hàng chờ ảo lưu ở PostgreSQL, không cần cron: số người được vào tăng dần theo thời gian kể từ giờ mở bán.
const BATCH = Number(process.env.QUEUE_BATCH || 20), INTERVAL = Number(process.env.QUEUE_INTERVAL_SEC || 30) * 1000, PASS = 15 * 60_000;
const capacity = (start: Date | null) => { if (!start) return BATCH; const el = Date.now() - start.getTime(); return el < 0 ? 0 : BATCH * (1 + Math.floor(el / INTERVAL)); };
export async function queueStatus(eventId: string, userId: string) {
  const [ev, e] = await Promise.all([prisma.event.findUnique({ where: { id: eventId } }), prisma.waitingEntry.findUnique({ where: { eventId_userId: { eventId, userId } } })]);
  if (!ev || !e) return { state: "none" as const };
  if (e.admittedAt) return e.admittedAt.getTime() + PASS > Date.now() ? { state: "admitted" as const, until: new Date(e.admittedAt.getTime() + PASS) } : { state: "expired" as const };
  const pos = await prisma.waitingEntry.count({ where: { eventId, joinedAt: { lt: e.joinedAt } } });
  if (pos < capacity(ev.saleStartsAt)) { const now = new Date(); await prisma.waitingEntry.update({ where: { id: e.id }, data: { admittedAt: now } }); return { state: "admitted" as const, until: new Date(now.getTime() + PASS) }; }
  return { state: "waiting" as const, position: pos + 1 };
}
export const hasPass = async (eventId: string, userId: string) => (await queueStatus(eventId, userId)).state === "admitted";
