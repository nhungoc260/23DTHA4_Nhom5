import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { NewsletterForm } from "./NewsletterForm";
import { posterColors } from "./Poster";
const WHY: [string, string, string][] = [
  ["Thanh toán bằng QR", "Quét mã bằng ứng dụng ngân hàng, nội dung chuyển khoản là mã đơn của bạn.", "card-glow"],
  ["Giữ vé khi thanh toán", "Vé được giữ riêng cho bạn trong thời gian đếm ngược trên trang thanh toán.", "card-warm"],
  ["Vé điện tử", "Vé có mã QR trong mục Vé của tôi, tải được bản PDF.", "card-cool"],
  ["Mỗi vé vào cửa một lần", "Nhân viên quét mã tại cổng, vé đã dùng sẽ bị từ chối ở lần quét sau.", "card-glow"],
];
// Màu nhấn xoay vòng cho thể loại: mỗi thể loại một màu để khu vực này không đơn sắc.
const ACCENT = [
  "from-violet/40 border-violet/40 text-lav", "from-pink/30 border-pink/35 text-tint-pink", "from-coral/30 border-coral/35 text-tint-coral",
  "from-teal/25 border-teal/35 text-tint-teal", "from-gold/25 border-gold/35 text-tint-gold", "from-cyan/25 border-cyan/35 text-tint-cyan",
];
const RING = ["#B050F0", "#FF69B4", "#4F7DFF", "#48D6C6", "#F2E56B", "#65C9FF"];
const H = ({ children, id }: { children: React.ReactNode; id?: string }) => <h2 id={id} className="mb-6 text-4xl md:text-5xl">{children}</h2>;
/** Các mục dưới danh sách sự kiện. Số liệu lấy từ database; không có nghệ sĩ nào đủ điều kiện thì ẩn mục, không dựng dữ liệu giả. */
export async function HomeSections() {
  const live = { status: "PUBLISHED" as const, startsAt: { gte: new Date() } };
  const [genres, artists] = await Promise.all([
    prisma.genre.findMany({ include: { _count: { select: { events: { where: live } } } }, orderBy: { name: "asc" } }),
    prisma.artist.findMany({ where: { events: { some: { event: live } } }, include: { _count: { select: { events: { where: { event: live } } } } } })]);
  genres.sort((a, b) => b._count.events - a._count.events); // thể loại đang có sự kiện lên trước
  const featured = artists.sort((a, b) => b._count.events - a._count.events || a.name.localeCompare(b.name, "vi")).slice(0, 6); // nổi bật = nhiều sự kiện sắp diễn ra nhất
  return <>
    {featured.length > 0 && <section aria-label="Nghệ sĩ nổi bật" className="mt-16"><div className="mb-6 flex flex-wrap items-end justify-between gap-2"><h2 className="text-4xl md:text-5xl">Nghệ sĩ nổi bật</h2><Link href="/artists" className="text-sm text-azure underline">Xem tất cả nghệ sĩ</Link></div>
      <div className="grid grid-cols-3 gap-x-4 gap-y-8 lg:grid-cols-6">{featured.map((a, i) => { const c = RING[i % RING.length]; return <Link key={a.id} href={"/events?artist=" + a.id} className="group block text-center">
        <span className="mx-auto block aspect-square w-full max-w-[9.5rem] rounded-full p-[3px] transition duration-300 group-hover:scale-105" style={{ background: `conic-gradient(${c}, ${c}33, ${c})` }}>
          {a.imageUrl ? <img src={a.imageUrl} alt="" loading="lazy" className="h-full w-full rounded-full border-4 border-ink object-cover" /> : <span aria-hidden="true" style={{ background: `linear-gradient(150deg, ${posterColors(a.slug).a}, ${posterColors(a.slug).b})` }} className="display flex h-full w-full items-center justify-center rounded-full border-4 border-ink text-5xl">{a.name.charAt(0).toUpperCase()}</span>}</span>
        <b className="mt-3 block break-words text-sm">{a.name}</b><span className="block text-xs text-muted">{a.genre}, {a._count.events} sự kiện</span></Link>; })}</div></section>}
    {genres.length > 0 && <section aria-label="Khám phá theo thể loại" className="mt-16"><H>Khám phá theo thể loại</H>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{genres.map((g, i) => { const a = ACCENT[i % ACCENT.length]; return <Link key={g.id} href={"/events?genre=" + g.id} className={"group relative flex min-h-[7rem] flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br to-transparent p-4 transition duration-300 hover:-translate-y-1 " + a}>
        <b className="display text-2xl leading-tight text-white">{g.name}</b><span className="text-sm">{g._count.events > 0 ? `${g._count.events} sự kiện` : "Chưa có sự kiện"}</span></Link>; })}</div></section>}
    <section aria-label="Vì sao chọn SHOTTIES" className="mt-16"><H>Vì sao chọn SHOTTIES</H>
      <div className="grid gap-4 lg:grid-cols-3">{WHY.map(([t, d, tone], i) => <div key={t} className={"card p-6 " + tone + (i === 0 || i === 3 ? " lg:col-span-2" : "")}><h3 className={"display leading-tight " + (i === 0 || i === 3 ? "text-4xl" : "text-3xl")}>{t}</h3><p className="mt-2 max-w-md text-sm text-soft">{d}</p></div>)}</div></section>
    <section aria-label="Đăng ký nhận tin" className="stage mt-16 grid items-center gap-6 p-6 md:p-10 lg:grid-cols-2"><span aria-hidden="true" className="beams" /><div><h2 className="text-4xl md:text-6xl">Đừng bỏ lỡ đêm diễn</h2><p className="mt-3 max-w-md text-sm text-soft">Để lại email để nhận tin về sự kiện mới. Bạn có thể hủy đăng ký bất cứ lúc nào.</p></div><NewsletterForm /></section>
  </>;
}
