"use client";
import { useEffect, useState } from "react";
import { ACCOUNT_PATTERN, BANKS, BIN_PATTERN, bankName } from "@/lib/banks";
import { vietQrImageUrl } from "@/lib/vietqr";
type Current = { bin: string; accountNo: string; source: "web" | "env"; editable: boolean; hasPassword: boolean };
export function BankSettings() {
  const [cur, setCur] = useState<Current | null>(null); const [editing, setEditing] = useState(false);
  const [choice, setChoice] = useState("970423"); const [otherBin, setOtherBin] = useState(""); const [acc, setAcc] = useState(""); const [password, setPassword] = useState("");
  const [preview, setPreview] = useState(""); const [verified, setVerified] = useState(false); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  const load = () => fetch("/api/admin/bank", { cache: "no-store" }).then(async (r) => { const j = await r.json(); if (r.ok) setCur(j); else setErr(j.error); }).catch(() => setErr("Không tải được cấu hình tài khoản"));
  useEffect(() => { load(); }, []);
  const bin = choice === "other" ? otherBin.trim() : choice, accountNo = acc.replace(/\s/g, "");
  const reset = () => { setPreview(""); setVerified(false); setMsg(""); setErr(""); }; // sửa thông tin thì phải quét thử lại
  function close() { setEditing(false); setAcc(""); setPassword(""); reset(); }
  function showQr() { reset(); if (!BIN_PATTERN.test(bin)) return setErr("Mã BIN gồm 6 chữ số, bắt đầu bằng 9704"); if (!ACCOUNT_PATTERN.test(accountNo)) return setErr("Số tài khoản gồm 6 đến 19 chữ số hoặc chữ cái"); setPreview(vietQrImageUrl(10000, "THU QR", { bin, accountNo })); }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr(""); setMsg("");
    try {
      const r = await fetch("/api/admin/bank", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bin, accountNo, password, verified }) }); const j = await r.json();
      if (r.ok) { close(); setMsg("Đã đổi tài khoản nhận tiền. Mã QR của khách dùng tài khoản mới ngay."); await load(); } else { setErr(j.error); setPassword(""); }
    } catch { setErr("Không kết nối được máy chủ"); }
    setBusy(false);
  }
  return <section aria-label="Tài khoản nhận tiền" className="card mt-4 grid gap-3 p-4"><h2 className="text-lg font-bold">Tài khoản nhận tiền (QR chuyển khoản)</h2>
    {msg && <p role="status" className="text-azure">{msg}</p>}
    {cur && <><p>Đang dùng: <b>{cur.accountNo ? `${bankName(cur.bin)} · ${cur.accountNo}` : "Chưa cấu hình"}</b><span className="block text-sm opacity-70">{cur.source === "web" ? "Đã lưu từ trang Admin" : "Lấy từ biến môi trường của máy chủ"}</span></p>
      {!cur.editable ? <p className="text-sm">Việc đổi tài khoản trên web đang bị khóa (BANK_EDIT=off).</p>
      : !cur.hasPassword ? <p className="text-sm">Để đổi tài khoản, hãy tạo mật khẩu trong <a className="text-azure underline" href="/account/profile">Hồ sơ</a> trước.</p>
      : !editing ? <button onClick={() => { setEditing(true); reset(); }}>Đổi tài khoản</button>
      : <form onSubmit={save} className="grid gap-3">
        <label>Ngân hàng<select className="mt-1 w-full" value={choice} onChange={(e) => { setChoice(e.target.value); reset(); }}>{BANKS.map(([b, n]) => <option key={b} value={b}>{n}</option>)}<option value="other">Ngân hàng khác (nhập mã BIN)</option></select></label>
        {choice === "other" && <label>Mã BIN<input className="mt-1 w-full" inputMode="numeric" maxLength={6} value={otherBin} onChange={(e) => { setOtherBin(e.target.value); reset(); }} /></label>}
        <label>Số tài khoản mới<input className="mt-1 w-full" autoComplete="off" value={acc} onChange={(e) => { setAcc(e.target.value); reset(); }} /></label>
        <button type="button" onClick={showQr}>Tạo mã QR thử</button>
        {preview && <><div className="mx-auto rounded-lg bg-white p-2"><img src={preview} alt="Mã QR thử của tài khoản mới" width={220} height={220} /></div>
          <p className="text-sm">Quét bằng app ngân hàng và đọc <b>tên người nhận</b>. Không cần chuyển tiền. Nếu mã không hiện hoặc sai tên thì đừng lưu.</p>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 h-4 min-h-0 w-4" checked={verified} onChange={(e) => setVerified(e.target.checked)} />Tôi đã quét thử và thấy đúng tên người nhận</label>
          <label>Mật khẩu của bạn<input className="mt-1 w-full" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          <button type="submit" disabled={!verified || !password || busy}>{busy ? "Đang lưu..." : "Lưu tài khoản mới"}</button></>}
        <button type="button" className="border border-white/20 !bg-none" onClick={close}>Hủy</button>
      </form>}
      <p className="text-sm opacity-70">Nếu bạn dùng SePay để tự xác nhận chuyển khoản, hãy liên kết tài khoản mới với SePay. Tiền khách đã chuyển vào tài khoản cũ không tự chuyển sang.</p></>}
    {err && <p role="alert" className="text-pink">{err}</p>}
  </section>;
}
