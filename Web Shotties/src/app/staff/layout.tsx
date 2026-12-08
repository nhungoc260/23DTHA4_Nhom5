import type { Metadata, Viewport } from "next";
import { DashboardShell } from "@/components/DashboardShell";
import { getSession } from "@/lib/session";
import { StaffPwa } from "@/components/StaffPwa";
export const metadata: Metadata = { title: "SHOTTIES Check-in", manifest: "/manifest-staff.webmanifest", appleWebApp: { capable: true, title: "Check-in", statusBarStyle: "black" }, icons: { icon: "/icons/staff-192.png", apple: "/icons/staff-apple-180.png" } };
export const viewport: Viewport = { themeColor: "#0A0A12" };
export default async function L({ children }: { children: React.ReactNode }) {
  const admin = (await getSession())?.role === "ADMIN";
  return <DashboardShell title="Check-in" tone="cyan" groups={[
    { label: "Soát vé", items: [["/staff", "Quét vé"], ["/staff/events", "Sự kiện của tôi"], ["/staff/history", "Lịch sử"], ["/staff/reports", "Thống kê vé"]] },
    ...(admin ? [{ label: "Quản trị", items: [["/admin", "Về trang quản trị"] as [string, string]] }] : [])]}>
    <StaffPwa />{children}</DashboardShell>;
}
