"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export type NavGroup = { label?: string; items: [string, string][] };
export type Tone = keyof typeof TONE;
/** Thanh điều hướng của từng khu vực. tone tạo sự khác biệt: tài khoản tím, nhà tổ chức ngọc, quản trị vàng. */
const TONE = {
  violet: { bar: "bg-neon", on: "bg-violet/25 text-white", dot: "bg-neon", head: "text-lav", panel: "border-violet/30" },
  teal: { bar: "bg-teal", on: "bg-teal/15 text-white", dot: "bg-teal", head: "text-tint-teal", panel: "border-teal/25" },
  cyan: { bar: "bg-cyan", on: "bg-cyan/15 text-white", dot: "bg-cyan", head: "text-tint-cyan", panel: "border-cyan/25" },
  gold: { bar: "bg-gold", on: "bg-gold/15 text-white", dot: "bg-gold", head: "text-tint-gold", panel: "border-gold/25" },
};
export function Sidebar({ title, items, groups, tone = "violet", bare = false }: { title: string; items?: [string, string][]; groups?: NavGroup[]; tone?: Tone; bare?: boolean }) {
  const path = usePathname(), t = TONE[tone], gs: NavGroup[] = groups ?? [{ items: items ?? [] }];
  const all = gs.flatMap((g) => g.items.map(([h]) => h));
  // trang con (vd. /admin/events/new) làm sáng mục cha dài nhất khớp, riêng mục gốc chỉ khớp đúng chính nó
  const best = all.filter((h) => path === h || path.startsWith(h + "/")).sort((a, b) => b.length - a.length)[0];
  const link = ([h, label]: [string, string]) => { const on = h === best;
    return <Link key={h} href={h} aria-current={on ? "page" : undefined} className={"relative flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3 py-2 text-sm transition " + (on ? "font-semibold " + t.on : "text-soft hover:bg-white/10 hover:text-white")}>
      {on && <span aria-hidden="true" className={"absolute inset-y-2 left-0 w-1 rounded-full " + t.bar} />}<span aria-hidden="true" className={"h-1.5 w-1.5 shrink-0 rounded-full " + (on ? t.dot : "bg-white/25")} />{label}</Link>; };
  // bare: nằm sẵn trong cột trái của khung quản lý, luôn xếp dọc; mặc định: thẻ riêng, trên điện thoại cuộn ngang
  return <nav aria-label={title} className={bare ? "flex flex-col gap-0.5" : "card flex gap-1 overflow-x-auto p-2 md:sticky md:top-24 md:flex-col md:gap-0.5 md:self-start md:p-3 " + t.panel}>
    <b className={"display px-3 pb-2 pt-1 text-2xl " + (bare ? "block " : "hidden md:block ") + t.head}>{title}</b>
    {gs.map((g, i) => <div key={i} className={bare ? "flex flex-col gap-0.5" : "flex gap-1 md:flex-col md:gap-0.5"}>
      {g.label && <span className={"px-3 pb-1 pt-3 text-xs font-semibold text-muted " + (bare ? "block" : "hidden md:block")}>{g.label}</span>}
      {g.items.map(link)}</div>)}</nav>;
}
