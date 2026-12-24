import { Sidebar } from "@/components/Sidebar";
import { DashboardShell } from "@/components/DashboardShell";
import { getSession } from "@/lib/session";
import { afterLogin } from "@/lib/safeNext";
export default async function L({ children }: { children: React.ReactNode }) {
  const role = (await getSession())?.role;
  // Admin, Organizer, Staff xem tài khoản ngay trong khung quản lý (chỉ có menu trái)
  if (role && role !== "CUSTOMER") return <DashboardShell title="Tài khoản" tone="violet" groups={[
    { label: "Công việc", items: [[afterLogin(role, null), "Về trang làm việc"]] },
    { label: "Của tôi", items: [["/account/profile", "Hồ sơ"], ["/account/orders", "Đơn hàng"], ["/account/favorites", "Yêu thích"]] }]}>{children}</DashboardShell>;
  return <div className="grid grid-cols-1 gap-6 py-6 md:grid-cols-[230px_1fr]"><Sidebar title="Tài khoản" items={[["/account/orders", "Đơn hàng"], ["/tickets", "Vé của tôi"], ["/account/favorites", "Yêu thích"], ["/account/profile", "Hồ sơ"]]} /><div className="min-w-0">{children}</div></div>;
}
