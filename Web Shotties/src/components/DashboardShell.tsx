"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { NotificationBell } from "./NotificationBell";
import { Sidebar, type NavGroup, type Tone } from "./Sidebar";
import { Avatar } from "./ui";
import { ME_CHANGED } from "@/lib/avatar";
type Me = { name: string; role: string; avatar?: string | null } | null | undefined;
const ROLE: Record<string, string> = { CUSTOMER: "Khách hàng", ADMIN: "Quản trị viên", ORGANIZER: "Nhà tổ chức", STAFF: "Nhân viên" };
/** Khung trang làm việc của Admin, Organizer, Staff: mọi điều hướng nằm ở cột trái, không có thanh tab phía trên.
 *  data-shell báo cho globals.css ẩn thanh đầu trang, chân trang và nút chat dành cho khách. */
export function DashboardShell({ title, tone, groups, children }: { title: string; tone: Tone; groups: NavGroup[]; children: React.ReactNode }) {
  const [me, setMe] = useState<Me>(undefined); const [open, setOpen] = useState(false); const path = usePathname();
  useEffect(() => {
    const load = () => { fetch("/api/me").then((r) => r.json()).then(setMe).catch(() => setMe(null)); };
    load(); addEventListener(ME_CHANGED, load); return () => removeEventListener(ME_CHANGED, load);
  }, []);
  useEffect(() => { setOpen(false); }, [path]);
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); location.href = "/"; }
  return <div data-shell className="md:grid md:min-h-screen md:grid-cols-[236px_minmax(0,1fr)] lg:grid-cols-[256px_minmax(0,1fr)]">
    <aside aria-label="Menu quản lý" className="sticky top-0 z-30 flex max-h-screen flex-col border-b border-white/10 bg-navy md:h-screen md:border-b-0 md:border-r">
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 py-3">
        <Link href="/" aria-label="SHOTTIES - Trang chủ"><Logo size={42} /></Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {me && <NotificationBell align="left" />}
          <button type="button" aria-label="Mở menu" aria-expanded={open} onClick={() => setOpen(!open)} className="btn-ghost md:hidden">{open ? "✕" : "☰"}</button>
        </div>
      </div>
      <div onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }} className={(open ? "flex" : "hidden") + " min-h-0 flex-1 flex-col md:flex"}>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          <Sidebar title={title} tone={tone} bare groups={[{ items: [["/", "Trang chủ"]] }, ...groups]} />
        </div>
        <div className="shrink-0 border-t border-white/10 p-3">
          {me ? <>
            <Link href="/account/profile" aria-label={`Hồ sơ của ${me.name}`} className="flex items-center gap-2.5 rounded-xl p-2 transition hover:bg-white/10">
              <Avatar name={me.name} src={me.avatar} size={36} />
              <span className="min-w-0"><span className="block truncate text-sm font-bold">{me.name}</span><span className="block text-xs text-muted">{ROLE[me.role]}</span></span>
            </Link>
            <button type="button" onClick={logout} className="btn-ghost mt-2 w-full text-sm">Đăng xuất</button>
          </> : me === null && !path.startsWith("/staff") /* khu Check-in đã có lời nhắc đăng nhập riêng */ && <Link href={`/login?next=${path}`} className="btn btn-cta w-full text-sm">Đăng nhập</Link>}
        </div>
      </div>
    </aside>
    <div className="min-w-0 px-4 pb-16 pt-5 md:px-6 lg:px-8"><div className="mx-auto max-w-6xl">{children}</div></div>
  </div>;
}
