/** Trang cần mở khi bấm vào một thông báo. Suy ra từ tiêu đề, nội dung và vai trò nên không cần thêm cột trong CSDL. */
export function notifyLink(n: { title: string; body: string }, role: string): string {
  const staff = role === "STAFF", admin = role === "ADMIN", organizer = role === "ORGANIZER";
  switch (n.title) {
    case "Thanh toán thành công":
    case "Thanh toán đã được xác nhận": return "/tickets";
    case "Đơn hàng được hoàn tiền":
    case "Sự kiện bị hủy": return "/account/orders";
    case "Phân công check-in":
    case "Thay đổi phân công": return "/staff/events";
    case "Sự kiện sắp diễn ra": return staff ? "/staff/events" : "/tickets";
    case "Hồ sơ nhà tổ chức": return organizer ? "/organizer" : "/become-organizer";
    case "Đổi tài khoản nhận tiền": return admin ? "/admin/settings" : "/account";
    case "Cập nhật sự kiện": return admin ? "/admin" : "/organizer";
    case "Duyệt địa điểm": return admin ? "/admin/venues" : "/organizer/venues";
    default: return admin ? "/admin" : organizer ? "/organizer" : staff ? "/staff" : "/account";
  }
}
