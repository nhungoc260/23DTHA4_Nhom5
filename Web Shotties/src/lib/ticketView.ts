/** Phân nhóm vé cho các tab ở "Vé của tôi". Sự kiện chưa có giờ kết thúc nên coi là đã qua sau giờ bắt đầu 12 tiếng (khách đến muộn vẫn thấy vé ở tab Sắp diễn ra). */
export type TicketGroup = "upcoming" | "past" | "void";
export const PAST_AFTER_MS = 12 * 3600e3;
export function ticketGroup(status: string, startsAt: Date, eventStatus: string, now = new Date()): TicketGroup {
  if (status !== "VALID" && status !== "CHECKED_IN") return "void";
  if (status === "CHECKED_IN" || eventStatus === "COMPLETED" || startsAt.getTime() + PAST_AFTER_MS < now.getTime()) return "past";
  return "upcoming";
}
export function ticketLabel(status: string, group: TicketGroup) {
  if (status === "CHECKED_IN") return "Đã check-in";
  if (status === "CANCELLED") return "Đã hủy";
  if (status === "REFUNDED") return "Đã hoàn tiền";
  if (status !== "VALID") return "Không còn hiệu lực";
  return group === "past" ? "Sự kiện đã diễn ra" : "Chưa sử dụng";
}
