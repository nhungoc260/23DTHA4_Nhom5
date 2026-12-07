"use client";
import { useState } from "react";
export default function Unsubscribe() {
  const [msg, setMsg] = useState(""); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true); setMsg("");
    try { const r = await fetch("/api/newsletter/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: new URLSearchParams(location.search).get("token") ?? "" }) });
      if (r.ok) setDone(true); else setMsg((await r.json()).error); }
    catch { setMsg("Không kết nối được, bạn thử lại sau."); }
    setBusy(false);
  }
  return <main className="card mx-auto mt-12 max-w-md p-8 text-center"><h1 className="mb-4 text-4xl">Hủy đăng ký nhận tin</h1>
    {done ? <p role="status" className="mt-4 text-azure">Đã hủy. Bạn sẽ không còn trong danh sách nhận tin.</p> : <><p className="mt-3 text-sm opacity-80">Bấm nút bên dưới để ngừng nhận email về sự kiện.</p><button onClick={go} disabled={busy} className="mt-4">Xác nhận hủy đăng ký</button></>}
    {msg && <p role="alert" className="mt-3 text-sm text-pink">{msg}</p>}</main>;
}
