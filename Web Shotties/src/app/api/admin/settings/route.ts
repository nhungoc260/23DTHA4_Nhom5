import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { audit, requireRole } from "@/lib/guard";
import { getSettings } from "@/lib/settings";
import { emailVerificationRequired } from "@/lib/emailVerify";
import { emailConfigured } from "@/lib/email";
export async function GET() { const g = await requireRole("ADMIN"); if ("res" in g) return g.res; return NextResponse.json({ ...(await getSettings()), emailVerification: emailVerificationRequired(), emailConfigured: emailConfigured(), appUrlSet: !!process.env.APP_URL }); }
export async function PUT(req: Request) {
  const g = await requireRole("ADMIN"); if ("res" in g) return g.res;
  const p = z.object({ holdMinutes: z.number().int().min(1).max(60), serviceFeePercent: z.number().int().min(0).max(20), organizerCanAssignStaff: z.boolean().default(false) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Thời gian giữ vé 1 đến 60 phút, phí dịch vụ 0 đến 20 phần trăm" }, { status: 400 });
  const before = await getSettings(), values = { holdMinutes: p.data.holdMinutes, serviceFeePercent: p.data.serviceFeePercent, organizerCanAssignStaff: p.data.organizerCanAssignStaff ? 1 : 0 };
  for (const [key, v] of Object.entries(values)) await prisma.systemSetting.upsert({ where: { key }, update: { value: String(v) }, create: { key, value: String(v) } });
  await audit(g.user.id, "SETTINGS_UPDATE", "SystemSetting", "global", JSON.stringify({ before, after: p.data }));
  return NextResponse.json({ ok: true });
}
