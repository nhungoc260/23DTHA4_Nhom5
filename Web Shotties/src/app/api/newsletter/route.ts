import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { subscribe, unsubscribeLink } from "@/lib/newsletter";
import { allow, clientIp } from "@/lib/ratelimit";
export async function POST(req: Request) {
  if (!(await allow("newsletter:" + clientIp(req), 5, 3600))) return NextResponse.json({ error: "Bạn thử quá nhiều lần, vui lòng đợi" }, { status: 429 });
  const p = z.object({ email: z.string().trim().email().max(200), consent: z.literal(true) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Hãy nhập email hợp lệ và đồng ý nhận tin" }, { status: 400 });
  const token = await subscribe(p.data.email), link = token && unsubscribeLink(token);
  if (link) await sendEmail(p.data.email, "SHOTTIES: bạn đã đăng ký nhận tin", `Email này vừa được đăng ký nhận tin sự kiện từ SHOTTIES.\nNếu không phải bạn, hoặc bạn muốn ngừng nhận tin, hãy mở liên kết sau:\n${link}`);
  return NextResponse.json({ ok: true, message: "Đã ghi nhận đăng ký nhận tin." }); // cùng một câu trả lời dù email đã có hay chưa, để không lộ ai đã đăng ký
}
