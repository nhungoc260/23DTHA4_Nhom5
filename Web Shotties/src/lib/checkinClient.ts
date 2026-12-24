export type ScanOutcome = { ok: true; event: string; code: string; seat?: string | null } | { ok: false; reason: string; unconfirmed?: boolean };
const UNCONFIRMED = "Mất kết nối hoặc máy chủ lỗi. Chưa được cho vào. Khi có mạng hãy quét lại; nếu báo “đã sử dụng”, xem mục Lịch sử trước khi quyết định.";
/** Gửi một lượt check-in. Không bao giờ ném lỗi: không có câu trả lời chắc chắn từ máy chủ thì báo "chưa xác nhận". */
export async function sendCheckIn(code: string, send: typeof fetch = fetch, timeoutMs = 10000): Promise<ScanOutcome> {
  try {
    const r = await send("/api/staff/checkin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }), signal: AbortSignal.timeout(timeoutMs) });
    if (r.status >= 500) return { ok: false, unconfirmed: true, reason: UNCONFIRMED };
    const j = await r.json();
    return r.ok ? j : { ok: false, reason: j.error ?? "Không kiểm tra được vé" };
  } catch { return { ok: false, unconfirmed: true, reason: UNCONFIRMED }; }
}
