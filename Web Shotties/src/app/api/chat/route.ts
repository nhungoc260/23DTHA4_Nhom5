import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { allow, clientIp } from "@/lib/ratelimit";
import { fallbackReply, plain } from "@/lib/chatFallback";
import { getEventDetails, getTicketTypes, searchEvents, type ChatEvent } from "@/lib/chatTools";
import { systemPrompt, tidy } from "@/lib/chatPrompt";
import { getSettings } from "@/lib/settings";
import { proposeHold, type HoldProposal } from "@/lib/holdProposal";
// Chatbot Groq (API tương thích OpenAI) với tool calling. Mọi công cụ chỉ đọc; proposeHold chỉ soạn đề xuất giữ vé, khách phải tự xác nhận trên giao diện.
const baseTools = [
  { type: "function", function: { name: "searchEvents", description: "Tìm sự kiện đang mở bán. Không truyền tham số nào thì trả các sự kiện sắp diễn ra. Không có kết quả khớp thì trả thêm otherUpcoming để gợi ý",
    parameters: { type: "object", properties: { keyword: { type: "string", description: "Tên show, nghệ sĩ, thể loại hoặc địa điểm" }, city: { type: "string" }, maxPriceVnd: { type: "integer", description: "Giá tối đa một vé, tính bằng đồng" }, month: { type: "integer", description: "Tháng diễn, 1 đến 12" } } } } },
  { type: "function", function: { name: "getEventDetails", description: "Xem mô tả, lịch diễn, quy định, chính sách hoàn vé, địa chỉ, nghệ sĩ và thời gian bán vé của một sự kiện theo slug",
    parameters: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] } } },
  { type: "function", function: { name: "getTicketTypes", description: "Xem loại vé, khu vực, giá và số vé còn của một sự kiện theo slug",
    parameters: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] } } },
];
const myTools = [
  { type: "function", function: { name: "proposeHold", description: "Soạn đề xuất giữ vé để người dùng tự xác nhận. Gọi khi người dùng muốn mua hoặc giữ vé và đã rõ sự kiện, loại vé, số lượng. Lấy ticketTypeId từ getTicketTypes.",
    parameters: { type: "object", properties: { ticketTypeId: { type: "string" }, quantity: { type: "integer", minimum: 1 } }, required: ["ticketTypeId", "quantity"] } } },
  { type: "function", function: { name: "getMyOrders", description: "Xem các đơn hàng gần đây của người dùng đang đăng nhập", parameters: { type: "object", properties: {} } } },
  { type: "function", function: { name: "getMyTickets", description: "Xem các vé của người dùng đang đăng nhập (không gồm mã QR)", parameters: { type: "object", properties: {} } } },
];
async function run(name: string, a: any, uid?: string) {
  if (name === "getMyOrders" && uid) return (await prisma.booking.findMany({ where: { userId: uid }, include: { ticketType: { include: { event: true } } }, orderBy: { createdAt: "desc" }, take: 5 })).map((b) => ({ code: b.code, event: b.ticketType.event.title, quantity: b.quantity, totalVnd: b.totalVnd, status: b.status }));
  if (name === "getMyTickets" && uid) return (await prisma.ticket.findMany({ where: { booking: { userId: uid } }, include: { event: true }, take: 10 })).map((t) => ({ code: t.code, event: t.event.title, status: t.status }));
  if (name === "searchEvents") return searchEvents(a);
  if (name === "getEventDetails") return getEventDetails(a.slug);
  if (name === "getTicketTypes") return getTicketTypes(a.slug);
  return { error: "tool không tồn tại" };
}
/** Thẻ bấm được cho những sự kiện mà câu trả lời thật sự nhắc tới (dữ liệu lấy từ tool, không lấy từ chữ AI viết). */
const cards = (reply: string, seen: Map<string, ChatEvent>) => { const t = plain(reply); return [...seen.values()].filter((e) => t.includes(plain(e.title))).slice(0, 3).map((e) => ({ slug: e.slug, title: e.title, city: e.city, date: e.date, priceFromVnd: e.priceFromVnd, soldOut: e.soldOut })); };
export async function POST(req: Request) {
  if (!(await allow("chat:" + clientIp(req), 30, 600))) return NextResponse.json({ error: "Bạn hỏi quá nhanh, vui lòng thử lại sau vài phút" }, { status: 429 }); // bảo vệ khóa LLM khỏi bị lạm dụng
  const p = z.object({ message: z.string().min(1).max(500), history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(1500) })).max(8).default([]) }).safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Tin nhắn không hợp lệ" }, { status: 400 });
  const uid = (await getSession())?.userId; const tools = uid ? [...baseTools, ...myTools] : baseTools; // công cụ tra cứu đơn và vé chỉ có khi đã đăng nhập, chỉ đọc
  const key = process.env.GROQ_API_KEY, model = process.env.GROQ_MODEL;
  if (!key || !model) { // fallback không LLM, ghi rõ trên giao diện
    const ev = await prisma.event.findMany({ where: { status: "PUBLISHED", startsAt: { gte: new Date() } }, orderBy: { startsAt: "asc" }, take: 100,
      select: { title: true, city: true, startsAt: true, artists: { select: { artist: { select: { name: true } } } }, ticketTypes: { select: { priceVnd: true } } } });
    return NextResponse.json({ mode: "fallback", reply: fallbackReply(p.data.message, ev.map((e) => ({ title: e.title, city: e.city, startsAt: e.startsAt, artists: e.artists.map((a) => a.artist.name), priceFrom: e.ticketTypes.length ? Math.min(...e.ticketTypes.map((t) => t.priceVnd)) : null }))) });
  }
  // Lịch sử hội thoại do trình duyệt gửi lên, chỉ để AI hiểu ngữ cảnh. Quyền hạn luôn lấy từ phiên đăng nhập, không lấy từ nội dung chat.
  const cfg = await getSettings(), seen = new Map<string, ChatEvent>();
  const msgs: any[] = [{ role: "system", content: systemPrompt({ loggedIn: !!uid, holdMinutes: cfg.holdMinutes, feePercent: cfg.serviceFeePercent }) }, ...p.data.history, { role: "user", content: p.data.message }];
  const allowed = new Set(tools.map((t) => t.function.name)), down = (busy = false) => NextResponse.json({ mode: "error", reply: busy ? "Nhiều bạn đang hỏi cùng lúc nên mình tạm thời quá tải 😅 Bạn đợi khoảng một phút rồi hỏi lại nhé." : "Úi, mình tạm thời mất kết nối 😥 Bạn thử lại sau chút, hoặc xem mục Sự kiện nhé." }, { status: 502 });
  try {
    for (let i = 0; i < 5; i++) {
      const r = await fetch(`${process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1"}/chat/completions`, { method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ model, messages: msgs, tools, temperature: 0.5 }), signal: AbortSignal.timeout(20000) });
      if (!r.ok) { console.error("Chatbot: máy chủ AI trả mã", r.status); return down(r.status === 429); }
      const m = (await r.json()).choices[0].message;
      msgs.push({ role: "assistant", content: m.content ?? null, ...(m.tool_calls?.length ? { tool_calls: m.tool_calls } : {}) }); // không gửi lại trường riêng của từng model (vd. reasoning)
      if (!m.tool_calls?.length) { const reply = tidy(m.content ?? "") || "Mình chưa hiểu ý bạn lắm 😅 Bạn nói rõ hơn một chút nhé."; return NextResponse.json({ mode: "groq", reply, events: cards(reply, seen) }); }
      let proposal: HoldProposal | undefined;
      for (const c of m.tool_calls) {
        const name = c.function.name; let args: any = null;
        try { args = JSON.parse(c.function.arguments || "{}"); } catch {}
        let out: unknown;
        if (!allowed.has(name)) out = { error: "Công cụ không khả dụng (có thể cần đăng nhập)" };
        else if (!args || typeof args !== "object") out = { error: "Tham số không hợp lệ" };
        else if (name === "proposeHold") { const h = await proposeHold(uid!, args.ticketTypeId, args.quantity); if ("proposal" in h) proposal = h.proposal; out = h; }
        else out = await run(name, args, uid);
        if (name === "searchEvents" && allowed.has(name)) for (const e of [...((out as any)?.matches ?? []), ...((out as any)?.otherUpcoming ?? [])] as ChatEvent[]) seen.set(e.slug, e);
        msgs.push({ role: "tool", tool_call_id: c.id, content: JSON.stringify(out) });
      }
      // Có đề xuất thì trả lời bằng câu cố định, không để AI tự diễn đạt (tránh nói nhầm là đã giữ vé).
      if (proposal) return NextResponse.json({ mode: "groq", reply: "Xong rồi nè 🎫 Mình đã soạn yêu cầu giữ vé bên dưới. Vé CHƯA được giữ đâu, bạn kiểm tra rồi bấm xác nhận nhé.", proposal });
    }
  } catch (e) { console.error("Chatbot lỗi", e); return down(); }
  return NextResponse.json({ mode: "groq", reply: "Câu này mình tìm hơi lâu mà chưa ra 😅 Bạn hỏi cụ thể hơn giúp mình nhé, ví dụ tên show hoặc thành phố." });
}
