import { z } from "zod";
import { prisma } from "./prisma";
export const venueBody = z.object({ name: z.string().trim().min(2).max(120), address: z.string().trim().min(3).max(200), city: z.string().trim().min(2).max(60), capacity: z.number().int().min(1).max(200000) });
export const VENUE_ERROR = "Nhập đủ tên, địa chỉ, thành phố và sức chứa hợp lệ";
/** Sức chứa nhỏ nhất được phép: sự kiện lớn nhất đang dùng địa điểm này đã chia bao nhiêu chỗ cho các khu. */
export async function venueUsage(venueId: string) {
  const events = await prisma.event.findMany({ where: { venueId }, select: { zones: { select: { capacity: true } } } });
  return { events: events.length, minCapacity: Math.max(0, ...events.map((e) => e.zones.reduce((s, z) => s + z.capacity, 0))) };
}
