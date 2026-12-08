import { prisma } from "./prisma";
export const DEFAULTS = { holdMinutes: 10, serviceFeePercent: 0, organizerCanAssignStaff: 0 };
/** Cấu hình hệ thống lưu ở PostgreSQL; thiếu thì dùng mặc định. organizerCanAssignStaff: 0 tắt, 1 bật. */
export async function getSettings() {
  const m = Object.fromEntries((await prisma.systemSetting.findMany()).map((r) => [r.key, Number(r.value)]));
  const pick = (k: keyof typeof DEFAULTS) => (Number.isFinite(m[k]) ? m[k] : DEFAULTS[k]);
  return { holdMinutes: pick("holdMinutes"), serviceFeePercent: pick("serviceFeePercent"), organizerCanAssignStaff: pick("organizerCanAssignStaff") === 1 };
}
