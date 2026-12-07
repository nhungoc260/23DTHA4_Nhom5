import { DashboardShell } from "@/components/DashboardShell";
export default function L({ children }: { children: React.ReactNode }) {
  return <DashboardShell title="Quản trị viên" tone="gold" groups={[
    { label: "Tổng quan", items: [["/admin", "Tổng quan và duyệt"], ["/admin/reports", "Báo cáo"]] },
    { label: "Bán hàng", items: [["/admin/bookings", "Đơn hàng"], ["/admin/payments", "Thanh toán"], ["/admin/tickets", "Vé"], ["/staff", "Quét vé check-in"], ["/admin/checkins", "Lịch sử check-in"]] },
    { label: "Nội dung", items: [["/admin/artists", "Nghệ sĩ"], ["/admin/venues", "Địa điểm"], ["/admin/organizers", "Nhà tổ chức"], ["/admin/newsletter", "Nhận tin"]] },
    { label: "Hệ thống", items: [["/admin/users", "Người dùng"], ["/admin/staff", "Nhân viên"], ["/admin/settings", "Cài đặt"], ["/admin/audit-logs", "Nhật ký hoạt động"]] }]}>{children}</DashboardShell>;
}
