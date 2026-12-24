import Link from "next/link";
import { Logo } from "./Logo";
const COLS: [string, [string, string][]][] = [
  ["Khám phá", [["/events", "Tất cả sự kiện"], ["/artists", "Nghệ sĩ"], ["/tickets", "Vé của tôi"], ["/account/favorites", "Sự kiện đã lưu"]]],
  ["Hỗ trợ", [["/faq", "Câu hỏi thường gặp"], ["/refund-policy", "Chính sách hoàn vé"], ["/contact", "Liên hệ"]]],
  ["SHOTTIES", [["/about", "Về SHOTTIES"], ["/become-organizer", "Trở thành nhà tổ chức"], ["/terms", "Điều khoản sử dụng"], ["/privacy", "Chính sách bảo mật"]]],
];
export function Footer() {
  return <footer className="site-footer border-t border-white/10 bg-gradient-to-b from-transparent to-[#09040F] pb-24 pt-12 md:pb-10">
    <div className="mx-auto grid max-w-7xl gap-10 px-4 md:grid-cols-[1.3fr_2fr]">
      <div><Logo size={84} /><p className="display mt-3 text-3xl leading-tight">Feel the Beat.<br /><span className="text-grad">Own the Moment.</span></p>
        <p className="mt-3 max-w-xs text-sm text-muted">Đặt vé concert, thanh toán bằng QR và nhận vé điện tử ngay trên điện thoại.</p></div>
      <nav aria-label="Chân trang" className="grid grid-cols-2 gap-8 sm:grid-cols-3">{COLS.map(([t, links]) => <div key={t}><h2 className="text-base font-bold tracking-normal text-white" style={{ fontFamily: "inherit" }}>{t}</h2>
        <ul className="mt-3 grid gap-2 text-sm">{links.map(([h, l]) => <li key={h}><Link href={h} className="text-muted transition hover:text-white">{l}</Link></li>)}</ul></div>)}</nav></div>
    <p className="mx-auto mt-10 max-w-7xl border-t border-white/10 px-4 pt-5 text-xs text-muted">© {new Date().getFullYear()} SHOTTIES. Mọi quyền được bảo lưu.</p></footer>;
}
