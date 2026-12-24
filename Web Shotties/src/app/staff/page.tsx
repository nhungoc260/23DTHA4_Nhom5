"use client";
import { useEffect, useRef, useState } from "react";
import { createScanGate } from "@/lib/scanGate";
import { sendCheckIn, type ScanOutcome } from "@/lib/checkinClient";
import { useWakeLock } from "@/lib/useWakeLock";
import { Badge, Icon, ICONS, Notice, PageHeader } from "@/components/ui";
type Recent = { ok: boolean; unconfirmed?: boolean; code: string; at: Date };
export default function Staff() {
  const [res, setRes] = useState<ScanOutcome | null>(null); const [code, setCode] = useState(""); const [scan, setScan] = useState(false); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false); const [recent, setRecent] = useState<Recent[]>([]);
  const video = useRef<HTMLVideoElement>(null); const canvas = useRef<HTMLCanvasElement>(null);
  useWakeLock(scan);
  async function submit(c: string) {
    setBusy(true); setRes(null);
    const out = await sendCheckIn(c); setRes(out); setBusy(false);
    setRecent((r) => [{ ok: out.ok, unconfirmed: !out.ok && !!out.unconfirmed, code: out.ok ? out.code : c, at: new Date() }, ...r].slice(0, 5));
    navigator.vibrate?.(out.ok ? 100 : [200, 100, 200]);
    return out;
  }
  useEffect(() => {
    if (!scan) return; let stop = false; let stream: MediaStream | undefined; const sleep = (ms: number) => new Promise((s) => setTimeout(s, ms)), gate = createScanGate();
    (async () => {
      try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }); } catch { setMsg("Chưa được cấp quyền camera hoặc trình duyệt không hỗ trợ. Hãy nhập mã vé."); setScan(false); return; }
      if (stop) { stream.getTracks().forEach((t) => t.stop()); return; } // đã bấm dừng trong lúc chờ cấp quyền
      try {
        video.current!.srcObject = stream; await video.current!.play();
        const BD = (window as any).BarcodeDetector, det = BD ? new BD({ formats: ["qr_code"] }) : null; // Safari trên iPhone chưa có BarcodeDetector: dùng jsQR giải mã từng khung hình
        const jsQR = det ? null : (await import("jsqr")).default; const ctx = canvas.current!.getContext("2d", { willReadFrequently: true })!;
        while (!stop) {
          let value: string | undefined; const v = video.current!;
          if (det) value = (await det.detect(v).catch(() => []))[0]?.rawValue;
          else if (v.videoWidth) { const w = Math.min(640, v.videoWidth), h = Math.round((w * v.videoHeight) / v.videoWidth); canvas.current!.width = w; canvas.current!.height = h; ctx.drawImage(v, 0, 0, w, h); value = jsQR!(ctx.getImageData(0, 0, w, h).data, w, h)?.data; }
          if (value && !stop && gate.accept(value)) {
            const out = await submit(value);
            if (!out.ok && out.unconfirmed) { await sleep(3000); gate.forget(); } else { await sleep(1500); gate.touch(); }
          }
          await sleep(250);
        }
      } catch { if (!stop) { setMsg("Không khởi động được máy quét. Kiểm tra mạng rồi thử lại, hoặc nhập mã vé."); setScan(false); } }
    })();
    return () => { stop = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, [scan]);
  const corner = "absolute h-9 w-9 transition-colors " + (scan ? "border-neon" : "border-white/25");
  const hhmm = (d: Date) => d.toLocaleTimeString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return <main className="mx-auto max-w-md pb-8">
    <PageHeader title="Check-in" desc="Đưa mã QR trên vé vào khung ngắm, hoặc nhập mã vé thủ công." actions={<Badge tone={scan ? "teal" : "muted"}>{scan ? "Camera đang bật" : "Camera đang tắt"}</Badge>} />
    <div className={"keep-dark text-white relative overflow-hidden rounded-[1.75rem] border bg-[#0A0614] transition-colors " + (scan ? "border-neon/60 shadow-glow" : "border-white/10")} style={{ aspectRatio: "4 / 3" }}>
      <video ref={video} muted playsInline className={scan ? "absolute inset-0 h-full w-full object-cover" : "hidden"} /><canvas ref={canvas} className="hidden" />
      {!scan && <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-muted" style={{ backgroundImage: "radial-gradient(70% 70% at 50% 40%, rgba(154,63,234,.22), transparent 70%)" }}><Icon d={ICONS.qr} className="h-14 w-14 text-azure/60" /><p className="text-sm">Bấm nút bên dưới để bật camera quét QR</p></div>}
      <div aria-hidden="true" className="pointer-events-none absolute inset-[14%]"><span className={corner + " left-0 top-0 rounded-tl-2xl border-l-4 border-t-4"} /><span className={corner + " right-0 top-0 rounded-tr-2xl border-r-4 border-t-4"} /><span className={corner + " bottom-0 left-0 rounded-bl-2xl border-b-4 border-l-4"} /><span className={corner + " bottom-0 right-0 rounded-br-2xl border-b-4 border-r-4"} /></div>
      {scan && <span aria-hidden="true" className="scanline" />}
      {res && <div role="status" onClick={() => setRes(null)} className={"absolute inset-0 z-10 flex cursor-pointer flex-col items-center justify-center overflow-y-auto p-4 text-center " + (res.ok ? "bg-gradient-to-br from-ok to-teal text-[#04231A]" : res.unconfirmed ? "bg-gradient-to-br from-gold to-[#D9C93F] text-[#221F00]" : "bg-gradient-to-br from-[#FF5A78] to-[#C2255C] text-white")}>
        <span aria-hidden="true" className={"mb-2 flex h-14 w-14 shrink-0 items-center justify-center rounded-full " + (res.ok ? "bg-[#04231A]/15" : "bg-black/15")}><Icon d={res.ok ? ICONS.check : res.unconfirmed ? "M12 8v5M12 16.5v.01" : ICONS.x} className="h-8 w-8" /></span>
        {res.ok ? <><p className="display text-4xl leading-none">Vé hợp lệ</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5 text-xs font-semibold"><span className="rounded-full bg-[#04231A]/15 px-3 py-1">{res.event}</span><span className="rounded-full bg-[#04231A]/15 px-3 py-1 font-mono">{res.code}</span>{res.seat && <span className="rounded-full bg-[#04231A]/15 px-3 py-1">Ghế {res.seat}</span>}</div></>
          : <><p className="display text-4xl leading-none">{res.unconfirmed ? "Chưa xác nhận" : "Từ chối"}</p><p className="mx-auto mt-2 max-w-xs text-sm font-medium">{res.reason}</p></>}
        <p className="mt-3 text-[11px] opacity-70">Chạm để đóng</p></div>}
    </div>
    <button onClick={() => { setMsg(""); setScan(!scan); }} className={"btn mt-3 w-full !min-h-[3.25rem] text-base " + (scan ? "btn-ghost" : "btn-cta")}><Icon d={scan ? ICONS.x : ICONS.qr} className="h-5 w-5" />{scan ? "Dừng quét" : "Quét QR bằng camera"}</button>
    {msg && <Notice tone="error" className="mt-3">{msg}</Notice>}
    <div aria-hidden="true" className="my-5 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-white/10" />hoặc nhập mã vé<span className="h-px flex-1 bg-white/10" /></div>
    <form onSubmit={(e) => { e.preventDefault(); if (code.trim() && !busy) submit(code.trim()); }} className="flex gap-2"><input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Nhập mã vé (TK...)" aria-label="Mã vé" autoCapitalize="characters" autoComplete="off" className="min-w-0 flex-1 !min-h-[3.25rem] font-mono text-base uppercase tracking-wider placeholder:font-sans placeholder:normal-case placeholder:tracking-normal" />
      <button type="submit" disabled={busy} className="!min-h-[3.25rem] px-5">Kiểm tra</button></form>
    {busy && <p className="mt-4 text-center text-sm text-muted">Đang kiểm tra...</p>}
    {recent.length > 0 && <section aria-label="Các lượt quét gần đây" className="card mt-6 overflow-hidden"><h2 className="border-b border-white/10 px-4 py-3 text-sm font-semibold text-muted" style={{ fontFamily: "inherit", letterSpacing: 0 }}>Vừa quét trong phiên này</h2>
      <ul className="divide-y divide-white/5">{recent.map((r, i) => <li key={i} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"><span className="flex min-w-0 items-center gap-2.5"><i aria-hidden="true" className={"h-2 w-2 shrink-0 rounded-full " + (r.ok ? "bg-ok" : r.unconfirmed ? "bg-gold" : "bg-danger")} /><span className="truncate font-mono">{r.code}</span></span>
        <span className="flex shrink-0 items-center gap-3 text-xs text-muted"><span className={r.ok ? "text-tint-green" : r.unconfirmed ? "text-tint-gold" : "text-tint-red"}>{r.ok ? "Cho vào" : r.unconfirmed ? "Chờ xác nhận" : "Không vào"}</span>{hhmm(r.at)}</span></li>)}</ul></section>}
  </main>;
}
