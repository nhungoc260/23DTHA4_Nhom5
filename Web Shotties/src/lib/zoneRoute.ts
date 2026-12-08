import { NextResponse } from "next/server";
import type { z } from "zod";
import { requireRole } from "./guard";
import { ZoneError, type Actor } from "./zoneOps";

/** Khung chung cho API khu vực: kiểm tra vai trò, dữ liệu gửi lên và đổi lỗi nghiệp vụ thành phản hồi. */
export async function zoneRoute<S extends z.ZodTypeAny>(req: Request | null, schema: S | null, run: (actor: Actor, body: z.infer<S>) => Promise<object>) {
  const g = await requireRole("ORGANIZER", "ADMIN"); if ("res" in g) return g.res;
  let body: unknown;
  if (schema) {
    const p = schema.safeParse(await req!.json().catch(() => null));
    if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
    body = p.data;
  }
  try { return NextResponse.json(await run(g.user, body as z.infer<S>)); }
  catch (e) { if (e instanceof ZoneError) return NextResponse.json({ error: e.message }, { status: e.status }); throw e; }
}
