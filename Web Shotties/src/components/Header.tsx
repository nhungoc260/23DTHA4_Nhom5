"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "./ThemeToggle";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./Logo";
import { NotificationBell } from "./NotificationBell";
import { Avatar } from "./ui";
import { ME_CHANGED } from "@/lib/avatar";
type Me = { name: string; role: string; avatar?: string | null } | null;
type Item = [string, string];
const ROLE: Record<string, string> = { CUSTOMER: "Khách hàng", ADMIN: "Quản trị viên", ORGANIZER: "Nhà tổ chức", STAFF: "Nhân viên" };
// Thanh tab chỉ giữ trang chính và trang làm việc của vai trò; trang cá nhân nằm trong menu tài khoản
const BASE: Item[] = [["/", "Trang chủ"], ["/events", "Sự kiện"], ["/artists", "Nghệ sĩ"]];
const WORK: Record<string, Item[]> = { // Admin, Organizer, Staff đang xem trang khách: một tab để quay về trang làm việc
  CUSTOMER: [["/tickets", "Vé của tôi"]], ORGANIZER: [["/organizer", "Trang quản lý"]],
  STAFF: [["/staff", "Trang check-in"]], ADMIN: [["/admin", "Trang quản trị"]],
};
const accountLinks = (role: string): Item[] => [["/account/profile", "Hồ sơ cá nhân"], ["/account/orders", "Đơn hàng và tài khoản"], ["/tickets", "Vé của tôi"],
  ...(role === "CUSTOMER" ? [["/become-organizer", "Trở thành Organizer"] as Item] : [])];

export function Header() {
  const [me, setMe] = useState<Me>(null); const [open, setOpen] = useState(false); const [menu, setMenu] = useState(false); const path = usePathname();
  const box = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const load = () => { fetch("/api/me").then((r) => r.json()).then(setMe).catch(() => setMe(null)); };
    load(); addEventListener(ME_CHANGED, load); return () => removeEventListener(ME_CHANGED, load);
  }, []);
  useEffect(() => { setOpen(false); setMenu(false); }, [path]);
  useEffect(() => { // bấm ra ngoài hoặc nhấn Esc thì đóng menu tài khoản
    if (!menu) return;
    const out = (e: Event) => { if (!box.current?.contains(e.target as Node)) setMenu(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenu(false); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [menu]);
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); location.href = "/"; }
  const links: Item[] = [...BASE, ...(me ? WORK[me.role] ?? [] : [])];
  const mine = me ? accountLinks(me.role).filter(([h]) => !links.some(([x]) => x === h)) : []; // không lặp mục đã có trên thanh tab
  const active = (h: string) => (h === "/" ? path === "/" : path === h || path.startsWith(h + "/"));
  const tab = ([h, t]: Item) => <Link key={h} href={h} onClick={() => setOpen(false)} aria-current={active(h) ? "page" : undefined}
    className={"whitespace-nowrap rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition lg:rounded-full lg:px-4 lg:py-2 " + (active(h) ? "bg-gradient-to-br from-[#8E35F5] to-[#B04DF5] text-white shadow-[inset_0_1px_0_rgba(255,255,255,.25)]" : "text-soft hover:bg-white/10 hover:text-white")}>{t}</Link>;
  const row = ([h, t]: Item) => <Link key={h} href={h} onClick={() => { setOpen(false); setMenu(false); }} className="block rounded-xl px-3 py-2.5 text-sm text-soft hover:bg-white/10 hover:text-white">{t}</Link>;

  return <header className="sticky top-0 z-30 border-b border-white/10 bg-ink/80 backdrop-blur-xl">
    <div className="mx-auto max-w-7xl px-4">
      {/* một hàng: logo bên trái, tab chính giữa, tài khoản bên phải */}
      <div className="flex h-[4.5rem] items-center justify-between gap-3 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Link href="/" aria-label="SHOTTIES - Trang chủ" className="shrink-0 justify-self-start"><Logo size={46} /></Link>
        <nav aria-label="Chính" className="hidden items-center gap-1 rounded-full border border-white/10 bg-white/[.04] p-1 lg:flex">{links.map(tab)}</nav>
        <div className="flex items-center justify-end gap-2">
          <ThemeToggle />
          {me ? <>
            <NotificationBell />
            <div className="relative hidden lg:block" ref={box}>
              <button ref={trigger} type="button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label={`Tài khoản của ${me.name}`}
                className="btn-ghost flex h-11 items-center gap-2 !rounded-full !py-1 !pl-1.5 !pr-3 text-sm font-semibold">
                <Avatar name={me.name} src={me.avatar} size={32} /><span className="max-w-[7rem] truncate">{me.name.split(" ").pop()}</span>
                <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" className={"transition-transform " + (menu ? "rotate-180" : "")}><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              {menu && <div className="absolute right-0 z-40 mt-2 w-64 rounded-2xl border border-white/15 bg-surface p-2 shadow-2xl">
                <div className="flex items-center gap-3 border-b border-white/10 px-2 pb-3 pt-1">
                  <Avatar name={me.name} src={me.avatar} size={40} />
                  <div className="min-w-0"><p className="truncate text-sm font-bold text-white">{me.name}</p><p className="text-xs text-muted">{ROLE[me.role]}</p></div>
                </div>
                <div className="py-1">{mine.map(row)}</div>
                <button type="button" onClick={logout} className="btn-ghost w-full text-sm">Đăng xuất</button>
              </div>}
            </div>
          </> : <><Link href="/register" className="hidden px-3 text-sm text-soft hover:text-white sm:inline">Đăng ký</Link><Link href="/login" className="btn btn-cta btn-sm">Đăng nhập</Link></>}
          <button type="button" aria-label="Mở menu" aria-expanded={open} onClick={() => setOpen(!open)} className="btn-ghost lg:hidden">{open ? "✕" : "☰"}</button>
        </div>
      </div>
      {/* điện thoại và màn hình hẹp: mọi mục nằm trong một menu */}
      {open && <div className="max-h-[calc(100vh-4.5rem)] overflow-y-auto border-t border-white/10 py-2 lg:hidden">
        <nav aria-label="Chính" className="flex flex-col gap-1">{links.map(tab)}</nav>
        {me ? <div className="mt-2 border-t border-white/10 pt-2">
          <div className="flex items-center gap-3 px-3 py-1"><Avatar name={me.name} src={me.avatar} size={36} /><div className="min-w-0"><p className="truncate text-sm font-bold">{me.name}</p><p className="text-xs text-muted">{ROLE[me.role]}</p></div></div>
          {mine.map(row)}
          <button type="button" onClick={logout} className="btn-ghost mt-1 w-full text-sm">Đăng xuất</button>
        </div> : <div className="mt-1 sm:hidden">{row(["/register", "Đăng ký"])}</div>}
      </div>}
    </div></header>;
}
