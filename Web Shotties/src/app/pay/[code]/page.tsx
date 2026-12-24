"use client";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import { Steps } from "@/components/ui";
import { Skeleton } from "@/components/Skeleton";
const GATEWAY_NAMES: Record<string, string> = { momo: "Ví MoMo", zalopay: "ZaloPay", onepay: "OnePAY (thẻ, ngân hàng)" };
const STEPS = ["Chọn vé", "Thanh toán", "Nhận vé"];
const vnd = (n: number) => n.toLocaleString("vi-VN") + "đ";
const CLOSED: Record<string, [string, string]> = {
  EXPIRED: ["Đơn đã hết hạn giữ vé", "Vé đã được trả lại để người khác mua. Bạn có thể đặt lại nếu còn vé."],
  CANCELLED: ["Đơn đã bị hủy", "Đơn này không còn giữ vé."],
  REFUNDED: ["Đơn đã được hoàn tiền", "Vé của đơn này không còn hiệu lực."],
};
/** Đơn không còn thanh toán được: không hiện mã QR hay nút thanh toán. */
function ClosedOrder({ d }: { d: any }) {
  const [title, text] = CLOSED[d.status] ?? ["Đơn không còn thanh toán được", "Sự kiện có thể đã bị hủy."];
  return <main className="card card-warm mx-auto mt-8 max-w-lg p-6 text-center"><h1 className="text-4xl">{title}</h1>
    <p className="mt-3 inline-block rounded-lg bg-white/10 px-3 py-1 font-mono">{d.code}</p><p className="text-sm opacity-80">{d.event} · {d.quantity} vé {d.ticketType} · {vnd(d.amountVnd)}</p>
    <p className="mt-3">{text}</p>
    <p role="alert" className="mt-3 font-bold text-pink">Đừng chuyển tiền cho đơn này.</p>
    {d.paymentStatus === "NEEDS_REVIEW" ? <p className="mt-2 text-sm">Hệ thống đã nhận một giao dịch cần kiểm tra. Hãy liên hệ hỗ trợ kèm mã đơn.</p>
      : d.status !== "REFUNDED" && <p className="mt-2 text-sm">Nếu bạn đã chuyển tiền, hãy liên hệ hỗ trợ kèm mã đơn.</p>}
    <p className="mt-4 flex flex-wrap justify-center gap-4"><a href={d.eventSlug ? "/events/" + d.eventSlug : "/events"} className="text-azure underline">{d.eventSlug ? "Quay lại sự kiện để đặt lại" : "Xem sự kiện khác"}</a><a href="/account/orders" className="text-azure underline">Đơn hàng của tôi</a><a href="/contact" className="text-azure underline">Liên hệ</a></p></main>;
}
/** QR thanh toán thử: quét bằng camera điện thoại sẽ mở trang xác nhận của SHOTTIES. Màn hình máy tính không có nút tự báo thành công. */
function DemoQr({ path, amount }: { path: string; amount: number }) {
  const [img, setImg] = useState("");
  useEffect(() => { QRCode.toDataURL(location.origin + path, { width: 512, margin: 2 }).then(setImg).catch(() => setImg("")); }, [path]);
  const local = typeof window !== "undefined" && ["localhost", "127.0.0.1"].includes(location.hostname);
  return <>
    <h2 className="text-3xl">Quét mã để thanh toán</h2>
    {img ? <img src={img} alt="Mã QR thanh toán" className="mx-auto mt-4 w-full max-w-[16rem] rounded-2xl bg-white p-2 shadow-glow" /> : <Skeleton className="mx-auto mt-4 h-64 w-64" />}
    <p className="text-grad-gold mt-3 text-3xl font-extrabold">{vnd(amount)}</p>
    {local && <p className="mt-2 text-xs text-pink">Bạn đang mở web trên localhost nên điện thoại không vào được. Hãy dùng địa chỉ web đã triển khai.</p>}
    <a href={path} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-azure underline md:hidden">Đang dùng điện thoại này? Mở trang thanh toán</a>
    <div role="status" className="mt-4 flex items-center justify-center gap-3 rounded-xl border border-teal/40 bg-teal/10 p-3 text-left">
      <span aria-hidden="true" className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-teal border-t-transparent motion-reduce:animate-none" />
      <span className="text-sm"><b className="block">Đang chờ thanh toán</b><span className="text-muted">Trang sẽ tự chuyển khi thanh toán xong.</span></span></div>
  </>;
}
/** Nút hủy giữ vé, bấm hai bước để tránh hủy nhầm. */
function CancelHold({ code, onDone }: { code: string; onDone: () => void }) {
  const [ask, setAsk] = useState(false); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function cancel() {
    setBusy(true); setErr("");
    try { const r = await fetch(`/api/bookings/${code}/cancel`, { method: "POST" }); if (!r.ok) setErr((await r.json()).error); onDone(); }
    catch { setErr("Không kết nối được, vui lòng thử lại"); }
    setBusy(false);
  }
  return <div className="mt-6 border-t border-white/10 pt-4">
    {!ask ? <button type="button" onClick={() => setAsk(true)} className="btn-ghost btn-sm">Hủy giữ vé</button>
      : <div role="group" aria-label="Xác nhận hủy giữ vé"><p className="text-sm">Hủy đơn này? Vé và ghế đang giữ sẽ được trả lại. <b>Nếu bạn đã chuyển tiền thì đừng hủy.</b></p>
        <div className="mt-2 flex gap-2"><button type="button" disabled={busy} onClick={cancel} className="btn-danger btn-sm">{busy ? "Đang hủy..." : "Đồng ý hủy"}</button><button type="button" disabled={busy} onClick={() => setAsk(false)} className="btn-ghost btn-sm">Không hủy</button></div></div>}
    {err && <p role="alert" className="mt-2 text-sm text-pink">{err}</p>}</div>;
}
export default function Pay() {
  const { code } = useParams<{ code: string }>();
  const [d, setD] = useState<any>(null); const [err, setErr] = useState(""); const [left, setLeft] = useState(0);
  const load = useCallback(async () => {
    const r = await fetch("/api/bookings/" + code); const j = await r.json();
    if (r.ok) setD(j); else setErr(j.error);
  }, [code]);
  useEffect(() => { load(); const t = setInterval(load, 3000); return () => clearInterval(t); }, [load]); // tự cập nhật khi webhook xác nhận
  useEffect(() => { if (!d) return; const tick = () => setLeft(Math.max(0, Math.floor((new Date(d.expiresAt).getTime() - Date.now()) / 1000))); tick(); const t = setInterval(tick, 1000); return () => clearInterval(t); }, [d]);
  async function payVnpay() { const r = await fetch("/api/payments/vnpay/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) }); const j = await r.json(); if (r.ok) location.href = j.url; else setErr(j.error); }
  const [going, setGoing] = useState(""); const [payErr, setPayErr] = useState("");
  async function payWith(gateway: string) {
    setGoing(gateway); setPayErr("");
    try { const r = await fetch("/api/payments/gateway/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, gateway }) }); const j = await r.json(); if (r.ok) { location.href = j.url; return; } setPayErr(j.error); }
    catch { setPayErr("Không kết nối được, vui lòng thử lại"); }
    setGoing(""); // lỗi của một cổng không che mã QR và các cách thanh toán khác
  }
  if (err) return <p role="alert" className="card mx-auto mt-10 max-w-lg p-6 text-center">{err}</p>;
  if (!d) return <main role="status" aria-label="Đang tải đơn hàng" className="mx-auto mt-8 grid max-w-4xl gap-4 md:grid-cols-2"><Skeleton className="h-80" /><Skeleton className="h-80" /></main>;
  if (d.status === "CONFIRMED") return <main className="mx-auto max-w-xl py-8"><Steps steps={STEPS} current={3} />
    <div className="card card-cool p-8 text-center"><span aria-hidden="true" className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-teal text-3xl text-on-accent">✓</span>
      <h1 className="mt-4 text-5xl">Thanh toán thành công</h1><p className="mt-2 text-soft">{d.event}</p><p className="text-sm text-muted">{d.quantity} vé {d.ticketType}, {vnd(d.amountVnd)}</p>
      <p className="mt-3 inline-block rounded-lg bg-white/10 px-3 py-1 font-mono text-sm">{d.code}</p>
      <div className="mt-6"><a href="/tickets" className="btn btn-cta">Xem vé và tải PDF</a></div></div></main>;
  if (!d.payable) return <ClosedOrder d={d} />;
  const urgent = left > 0 && left < 120;
  return <main className="mx-auto max-w-4xl py-8"><Steps steps={STEPS} current={1} />
    <div className="grid items-start gap-5 md:grid-cols-[.9fr_1.1fr]">
    <section className="card card-glow p-6 text-center">
      {/* chỉ hiện QR ngân hàng thật khi web nhận được báo tiền về; nếu không, khách chuyển tiền xong sẽ không có vé */}
      {/* chế độ demo luôn dùng QR thử, kể cả khi đã đặt khóa webhook, để không ai chuyển tiền thật vào đơn demo */}
      {d.demo ? <DemoQr path={d.demoQr} amount={d.amountVnd} /> : d.autoBank ? <>
        <h2 className="text-3xl">Quét mã để thanh toán</h2>
        <img src={d.qrUrl} alt="Mã QR chuyển khoản" className="mx-auto mt-4 w-full max-w-[16rem] rounded-2xl bg-white p-3 shadow-glow" />
        <p className="mt-4 text-sm text-muted">Nội dung chuyển khoản là mã đơn, hãy giữ nguyên khi chuyển.</p>
        <p className="mt-2 text-xs text-muted">Đang dùng điện thoại? Chụp màn hình mã QR, rồi chọn ảnh đó trong chức năng quét QR của app ngân hàng.</p>
        {d.paymentStatus !== "NEEDS_REVIEW" && <div role="status" className="mt-4 flex items-center justify-center gap-3 rounded-xl border border-teal/40 bg-teal/10 p-3 text-left">
          <span aria-hidden="true" className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-teal border-t-transparent motion-reduce:animate-none" />
          <span className="text-sm"><b className="block">Đang chờ ngân hàng báo tiền về</b><span className="text-muted">Vé chỉ được phát khi nhận đủ tiền. Trang tự cập nhật, bạn không cần bấm gì.</span></span></div>}
      </> : <>
        <h2 className="text-3xl">Chuyển khoản QR chưa bật</h2>
        <p className="mt-4 text-sm">Hệ thống chưa tự xác nhận được chuyển khoản, nên bạn đừng chuyển tiền.</p>
        <p className="mt-2 text-sm text-muted">{d.vnpay || d.gateways?.length ? "Bạn chọn cổng thanh toán ở khung Đơn hàng." : <>Vui lòng <a href="/contact" className="text-azure underline">liên hệ hỗ trợ</a>.</>}</p>
      </>}
    </section>
    <section className="card p-6">
      <div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-3xl">Đơn hàng</h1>
        <span role="timer" aria-label="Thời gian giữ vé còn lại" className={"rounded-full px-3 py-1 text-sm font-bold " + (urgent ? "bg-pink/25 text-tint-pink" : "bg-teal/20 text-tint-teal")}>Giữ vé còn {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span></div>
      <dl className="mt-4 grid gap-2 text-sm"><div className="flex justify-between gap-3"><dt className="text-muted">Sự kiện</dt><dd className="text-right font-semibold">{d.event}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-muted">Loại vé</dt><dd className="text-right">{d.quantity} vé {d.ticketType}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-muted">Mã vé đặt</dt><dd className="font-mono">{d.code}</dd></div>
        <div className="mt-1 flex items-baseline justify-between gap-3 border-t border-dashed border-white/20 pt-3"><dt className="text-muted">Số tiền</dt><dd className="text-grad-gold text-3xl font-extrabold">{vnd(d.amountVnd)}</dd></div></dl>
      {d.paymentStatus === "NEEDS_REVIEW" && <p className="mt-3 text-pink">Giao dịch cần kiểm tra thủ công. Liên hệ hỗ trợ kèm mã đơn.</p>}
      {typeof window !== "undefined" && new URLSearchParams(location.search).get("vnpay") === "failed" && <p role="alert" className="mt-3 text-sm text-pink">Thanh toán VNPay chưa thành công. Bạn có thể thử lại hoặc quét mã QR chuyển khoản.</p>}
      {d.vnpay && <button onClick={payVnpay} className="btn-cta mt-4 w-full">Thanh toán qua VNPay (thẻ, ngân hàng, QR VNPay)</button>}
      {d.gateways?.length > 0 && <div className="mt-3 grid gap-2">{d.gateways.map((g: string) => <button key={g} disabled={!!going} onClick={() => payWith(g)} className="w-full">{going === g ? "Đang chuyển sang cổng..." : `Thanh toán qua ${GATEWAY_NAMES[g]}`}</button>)}</div>}
      {payErr && <p role="alert" className="mt-2 text-sm text-pink">{payErr}</p>}
      {typeof window !== "undefined" && new URLSearchParams(location.search).get("failed") && <p role="alert" className="mt-3 text-sm text-pink">Thanh toán qua cổng chưa thành công. Bạn có thể thử lại hoặc quét mã QR chuyển khoản.</p>}
      {typeof window !== "undefined" && new URLSearchParams(location.search).get("gw") && !new URLSearchParams(location.search).get("failed") && <p role="status" className="mt-3 text-sm text-soft">Đang chờ cổng thanh toán xác nhận. Trang sẽ tự cập nhật; nếu bạn đã bị trừ tiền thì đừng thanh toán lại.</p>}
      {d.paymentStatus !== "NEEDS_REVIEW" && <CancelHold code={d.code} onDone={load} />}
    </section></div></main>;
}
