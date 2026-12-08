import { DashboardShell } from "@/components/DashboardShell";
export default function L({ children }: { children: React.ReactNode }) {
  return <DashboardShell title="Nhà tổ chức" tone="teal" groups={[
    { label: "Sự kiện", items: [["/organizer", "Sự kiện của tôi"], ["/organizer/new", "Tạo sự kiện"], ["/organizer/venues", "Địa điểm"]] },
    { label: "Vận hành", items: [["/organizer/orders", "Đơn hàng"], ["/organizer/attendees", "Người tham dự"], ["/organizer/staff", "Nhân viên"]] },
    { label: "Phân tích", items: [["/organizer/reports", "Báo cáo"]] }]}>{children}</DashboardShell>;
}
