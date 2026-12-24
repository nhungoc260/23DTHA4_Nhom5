"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui";
/** Phần PWA của khu vực Check-in: đăng ký service worker, báo mất mạng, nhắc đăng nhập, hướng dẫn cài vào màn hình chính. */
export function StaffPwa() {
  const [online, setOnline] = useState(true); const [prompt, setPrompt] = useState<any>(null); const [ios, setIos] = useState(false); const [needLogin, setNeedLogin] = useState(false);
  useEffect(() => {
    navigator.serviceWorker?.register("/staff-sw.js", { scope: "/staff" }).catch(() => {});
    const net = () => setOnline(navigator.onLine), before = (e: Event) => { e.preventDefault(); setPrompt(e); }, installed = () => { setPrompt(null); setIos(false); };
    net(); window.addEventListener("online", net); window.addEventListener("offline", net); window.addEventListener("beforeinstallprompt", before); window.addEventListener("appinstalled", installed);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone === true;
    setIos(!standalone && /iphone|ipad|ipod/i.test(navigator.userAgent));
    fetch("/api/me").then((r) => r.json()).then((me) => setNeedLogin(!me)).catch(() => {});
    return () => { window.removeEventListener("online", net); window.removeEventListener("offline", net); window.removeEventListener("beforeinstallprompt", before); window.removeEventListener("appinstalled", installed); };
  }, []);
  async function install() { prompt.prompt(); await prompt.userChoice; setPrompt(null); }
  return <div className="mx-auto max-w-md empty:hidden md:max-w-none">
    {!online && <div role="alert" className="mb-3 flex items-center gap-2.5 rounded-2xl border border-gold/60 bg-gold/15 px-4 py-3 text-sm font-semibold !text-tint-gold"><span aria-hidden="true" className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-70" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-gold" /></span>Mất kết nối mạng: chưa thể check-in.</div>}
    {needLogin && <p className="card card-warm mb-3 flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">Bạn chưa đăng nhập. <Link href="/login?next=/staff" className="btn btn-cta btn-sm">Đăng nhập để check-in</Link></p>}
    {prompt && <button onClick={install} className="btn btn-ghost mb-3 w-full"><Icon d="M12 3v12M7 10l5 5 5-5|M5 21h14" className="h-4 w-4" />Cài app Check-in vào máy</button>}
    {ios && <details className="card card-flat mb-3 px-4 py-3 text-sm"><summary className="cursor-pointer font-medium text-azure">Cài app Check-in trên iPhone</summary><p className="mt-2 text-soft">Mở trang này bằng Safari, bấm nút Chia sẻ, chọn “Thêm vào MH chính”. Sau khi mở app lần đầu, bạn có thể phải đăng nhập lại và cho phép dùng camera.</p></details>}
  </div>;
}
