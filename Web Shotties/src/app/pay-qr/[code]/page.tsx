"use client";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
const vnd = (n: number) => n.toLocaleString("vi-VN") + "đ";
/** Trang mở trên điện thoại sau khi quét QR thanh toán. Dùng giao diện của SHOTTIES, không giả ngân hàng hay ví nào. Không có tiền được chuyển. */
export default function QrPay() {
  const { code } = useParams<{ code: string }>();
  const [d, setD] = useState<any>(null); const [err, setErr] = useState(""); const [busy, setBusy] = useState("");
  const send = useCallback(async (action: "info" | "success" | "fail") => {
    setBusy(action); setErr("");
    try {
      const r = await fetch("/api/payments/demo-qr", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, token: location.hash.slice(1), action }) });
      const j = await r.json(); if (r.ok) setD(j); else setErr(j.error);
    } catch { setErr("Không kết nối được, vui lòng thử lại"); }
    setBusy("");
  }, [code]);
  useEffect(() => { send("info"); }, [send]);
  // data-shell: ẩn thanh đầu trang, chân trang và khung chat để màn hình điện thoại chỉ còn việc thanh toán
  return <div data-shell className="mx-auto min-h-screen w-full max-w-md px-4 py-5">
    <main className="card p-5 text-center">
      {!d && !err && <p role="status">Đang tải đơn hàng...</p>}
      {d && <>
        <p className="text-sm text-muted">SHOTTIES</p>
        <h1 className="mt-1 text-3xl">{d.state === "paid" ? "Thanh toán thành công" : d.state === "closed" ? "Đơn không còn thanh toán được" : "Xác nhận đơn vé"}</h1>
        <p className="text-grad-gold mt-3 text-4xl font-extrabold">{vnd(d.amountVnd)}</p>
        <p className="mt-3 font-semibold">{d.event}</p><p className="text-sm text-muted">{d.quantity} vé {d.ticketType}</p>
        <p className="mt-2 inline-block rounded-lg bg-white/10 px-3 py-1 font-mono text-sm">{d.code}</p>
        {d.state === "paid" && <p role="status" className="mt-4 text-sm">Vé đã được phát. Quay lại màn hình bạn dùng để đặt vé, trang sẽ tự cập nhật.</p>}
        {d.state === "closed" && <p role="alert" className="mt-4 text-sm text-pink">Đơn đã hết hạn hoặc đã đóng. Hãy đặt lại đơn mới.</p>}
        {(d.state === "payable" || d.state === "failed") && <div className="mt-5 grid gap-3">
          {d.state === "failed" && <p role="alert" className="text-sm text-pink">Bạn đã hủy thanh toán, chưa phát vé. Bạn có thể xác nhận lại.</p>}
          <button type="button" disabled={!!busy} onClick={() => send("success")} className="btn-cta w-full">{busy === "success" ? "Đang xác nhận..." : "Xác nhận thanh toán"}</button>
          <button type="button" disabled={!!busy} onClick={() => send("fail")} className="btn-ghost w-full">Hủy thanh toán</button>
          <p className="text-xs text-muted">Không cần chuyển khoản, tài khoản của bạn không bị trừ tiền.</p></div>}
      </>}
      {err && <p role="alert" className="mt-3 text-sm text-pink">{err}</p>}
    </main></div>;
}
