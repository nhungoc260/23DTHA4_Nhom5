// Trả lời khi chưa kết nối AI: tìm sự kiện theo tên, thành phố, nghệ sĩ trong câu hỏi.
// Không khớp gì cụ thể thì liệt kê các sự kiện sắp diễn ra, không trả lời "không tìm thấy" cho câu hỏi chung.
export type FallbackEvent = { title: string; city: string; startsAt: Date; artists: string[]; priceFrom: number | null };
export const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
export const CITY_GROUPS = [["ho chi minh", "hcm", "tphcm", "tp hcm", "sai gon", "saigon"], ["ha noi", "hanoi"], ["da nang", "danang"]];
// từ quá chung, xuất hiện trong nhiều câu hỏi nên không dùng để khớp
export const COMMON = new Set(["minh", "muon", "tim", "ve", "concert", "su", "kien", "show", "dem", "nhac", "live", "o", "tai", "co", "khong", "gia", "bao", "nhieu", "mua", "xem", "cho", "toi", "nao", "gi", "festival", "night", "nights", "the", "dien"]);
const has = (hay: string, needle: string) => (" " + hay + " ").includes(" " + needle + " ");

export function matchEvents(message: string, events: FallbackEvent[]): { matched: boolean; list: FallbackEvent[] } {
  const q = plain(message), words = new Set(q.split(" ").filter((w) => w.length >= 2 && !COMMON.has(w)));
  const asked = CITY_GROUPS.find((g) => g.some((c) => has(q, c)));
  const inCity = asked ? events.filter((e) => asked.some((c) => has(plain(e.city), c))) : events;
  if (asked) for (const c of asked) if (has(q, c)) c.split(" ").forEach((w) => words.delete(w));
  const named = inCity.filter((e) => [e.title, ...e.artists].some((s) => plain(s).split(" ").some((w) => words.has(w))));
  if (named.length) return { matched: true, list: named };
  if (asked) return { matched: inCity.length > 0, list: inCity.length ? inCity : events };
  return { matched: false, list: events };
}
export function fallbackReply(message: string, events: FallbackEvent[]) {
  if (!events.length) return "Hiện chưa có sự kiện nào đang mở bán.";
  const { matched, list } = matchEvents(message, events);
  const line = (e: FallbackEvent) => `• ${e.title} (${e.city}, ${e.startsAt.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })})${e.priceFrom !== null ? `, từ ${e.priceFrom.toLocaleString("vi-VN")}đ` : ""}`;
  return `${matched ? "Sự kiện phù hợp:" : "Các sự kiện sắp diễn ra:"}\n${list.slice(0, 5).map(line).join("\n")}\nBạn mở mục Sự kiện để xem chi tiết và chọn vé.`;
}
