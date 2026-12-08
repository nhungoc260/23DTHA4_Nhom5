import Link from "next/link";
import type { ReactNode } from "react";
import { Notice } from "@/components/ui";
import { supportEmail } from "@/lib/support";
export type LegalSection = { id: string; title: string; body: ReactNode };
const TABS: [string, string][] = [["/terms", "Điều khoản sử dụng"], ["/privacy", "Chính sách bảo mật"], ["/refund-policy", "Chính sách hoàn vé"]];
/** Khung chung cho các trang pháp lý: tab chuyển trang, mục lục bên trái (cố định khi cuộn), từng mục có số thứ tự, khối liên hệ ở cuối. */
export function LegalPage({ current, title, intro, sections }: { current: string; title: string; intro: string; sections: LegalSection[] }) {
  const email = supportEmail();
  return <main className="mx-auto max-w-5xl py-8 md:py-10">
    <header className="stage mb-6 p-6 md:p-10"><span className="beams" aria-hidden="true" />
      <p className="text-xs font-semibold tracking-wide text-lav">Pháp lý</p>
      <h1 className="mt-2 text-5xl leading-none md:text-6xl"><span className="text-grad">{title}</span></h1>
      <p className="mt-3 max-w-xl text-sm text-soft md:text-base">{intro}</p></header>
    <nav aria-label="Các trang pháp lý" className="mb-6 flex gap-2 overflow-x-auto pb-1">{TABS.map(([href, label]) => <Link key={href} href={href} aria-current={href === current ? "page" : undefined}
      className={"whitespace-nowrap rounded-full border px-4 py-1.5 text-sm transition " + (href === current ? "border-transparent bg-gradient-to-br from-violet to-neon font-semibold text-white" : "border-white/15 bg-white/5 text-soft hover:border-neon/50 hover:text-white")}>{label}</Link>)}</nav>
    <Notice tone="warn" className="mb-6">Đây là bản mẫu mô tả cách hệ thống hoạt động. Chủ sở hữu website cần xem xét với tư vấn pháp lý và chỉnh sửa trước khi bán vé thật.</Notice>
    <div className="grid gap-6 md:grid-cols-[220px_1fr] md:items-start">
      <nav aria-label="Mục lục" className="card hidden p-3 md:sticky md:top-24 md:block"><p className="px-3 pb-2 pt-1 text-xs font-semibold text-muted">Nội dung</p>
        <ol className="grid gap-0.5">{sections.map((s, i) => <li key={s.id}><a href={"#" + s.id} className="flex gap-2.5 rounded-xl px-3 py-2 text-sm text-soft transition hover:bg-white/10 hover:text-white"><span className="w-4 shrink-0 font-mono text-xs text-neon">{i + 1}</span><span>{s.title}</span></a></li>)}</ol></nav>
      <div className="grid min-w-0 gap-4">
        {sections.map((s, i) => <section key={s.id} id={s.id} className="card scroll-mt-28 p-5 md:p-7">
          <h2 className="flex items-baseline gap-3 text-3xl leading-tight"><span aria-hidden="true" className="display text-4xl text-neon/70">{String(i + 1).padStart(2, "0")}</span>{s.title}</h2>
          <div className="mt-3 text-sm leading-relaxed text-soft md:text-[15px]">{s.body}</div></section>)}
        <aside className="card card-glow flex flex-wrap items-center justify-between gap-3 p-5 md:p-6"><div><p className="display text-2xl">Cần hỏi thêm?</p><p className="text-sm text-muted">Gửi câu hỏi hoặc yêu cầu của bạn tới bộ phận hỗ trợ.</p></div>
          {email ? <a className="btn btn-cta" href={"mailto:" + email}>{email}</a> : <Link className="btn btn-ghost" href="/contact">Xem trang Liên hệ</Link>}</aside>
      </div></div></main>;
}
