"use client";
import { useEffect, useState } from "react";
import { BankSettings } from "@/components/BankSettings";
export default function P() {
  const [f, setF] = useState({ holdMinutes: "10", serviceFeePercent: "0", staff: false }); const [msg, setMsg] = useState(""); const [err, setErr] = useState(""); const [mail, setMail] = useState<{ on: boolean; smtp: boolean; url: boolean } | null>(null);
  useEffect(() => { fetch("/api/admin/settings").then(async (r) => { if (r.ok) { const j = await r.json(); setF({ holdMinutes: String(j.holdMinutes), serviceFeePercent: String(j.serviceFeePercent), staff: !!j.organizerCanAssignStaff }); setMail({ on: j.emailVerification, smtp: j.emailConfigured, url: j.appUrlSet }); } else setErr((await r.json()).error); }); }, []);
  async function save() { setMsg(""); setErr(""); const r = await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ holdMinutes: +f.holdMinutes, serviceFeePercent: +f.serviceFeePercent, organizerCanAssignStaff: f.staff }) }); if (r.ok) setMsg("Đã lưu. Áp dụng cho các đơn đặt mới."); else setErr((await r.json()).error); }
  return <main className="max-w-md"><h1 className="mb-4 text-4xl">Cài đặt hệ thống</h1>{msg && <p role="status" className="text-azure">{msg}</p>}{err && <p role="alert" className="text-pink">{err}</p>}
    <div className="card mt-3 grid gap-3 p-4"><label>Thời gian giữ vé (phút, 1 đến 60)<input inputMode="numeric" className="mt-1 w-full" value={f.holdMinutes} onChange={(e) => setF({ ...f, holdMinutes: e.target.value })} /></label>
      <label>Phí dịch vụ (% trên tiền vé, 0 đến 20)<input inputMode="numeric" className="mt-1 w-full" value={f.serviceFeePercent} onChange={(e) => setF({ ...f, serviceFeePercent: e.target.value })} /></label><label className="flex items-center gap-2"><input type="checkbox" checked={f.staff} onChange={(e) => setF({ ...f, staff: e.target.checked })} />Cho phép Organizer phân công Staff vào sự kiện của mình</label><button onClick={save}>Lưu</button></div>
    {mail && <section className="card mt-4 p-4 text-sm"><h2 className="text-2xl">Xác minh email khi đăng ký: <span className={mail.on && mail.smtp && mail.url ? "text-azure" : "text-pink"}>{!mail.on ? "Đang tắt" : mail.smtp && mail.url ? "Đang bật" : "Bật nhưng thiếu cấu hình"}</span></h2>
      <p className="mt-2">{mail.on ? (!mail.smtp ? "Đang bắt buộc xác minh nhưng chưa cấu hình SMTP: khách trên web thật sẽ không đăng ký được." : !mail.url ? "Thiếu APP_URL trên máy chủ nên không tạo được liên kết: khách trên web thật sẽ không đăng ký được." : "Tài khoản mới chỉ được tạo sau khi mở liên kết gửi qua email.")
        : mail.smtp ? "Đã tắt bằng EMAIL_VERIFY=off. Ai cũng đăng ký được bằng email của người khác." : "Chưa cấu hình gửi email (SMTP), nên ai cũng đăng ký được bằng email của người khác. Cấu hình SMTP và APP_URL trên máy chủ để bật."}</p></section>}
    <BankSettings /></main>;
}
