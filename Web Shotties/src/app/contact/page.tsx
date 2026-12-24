import { supportEmail, supportPhone } from "@/lib/support";
export const dynamic = "force-dynamic";
export default function Contact() {
  const email = supportEmail(), phone = supportPhone();
  const row = "card card-hover flex items-center justify-between gap-3 p-4";
  return <main className="mx-auto max-w-xl py-10"><h1 className="mb-6 text-4xl"><span className="text-grad">Liên hệ hỗ trợ</span></h1>
    <div className="grid gap-3">
      {phone && <a className={row} href={"tel:" + phone.replace(/[^0-9+]/g, "")}><span>Điện thoại: <b>{phone}</b></span><span className="text-sm text-azure">Bấm để gọi</span></a>}
      {email && <a className={row} href={"mailto:" + email}><span className="min-w-0 [overflow-wrap:anywhere]">Email: <b>{email}</b></span><span className="shrink-0 text-sm text-azure">Gửi thư</span></a>}
      <p className="text-sm opacity-70">Khi liên hệ về đơn hàng, vui lòng gửi kèm mã đơn (dạng SHT...). Bạn cũng có thể hỏi Trợ lý SHOTTIES AI ở góc phải màn hình.</p></div></main>;
}
