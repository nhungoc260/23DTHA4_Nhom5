"use client";
import { useEffect, useRef } from "react";
// Nút do Google vẽ (Google Identity Services), giữ cách làm của dự án cũ. Trả ID token cho /api/auth/google.
export function GoogleButton({ onDone }: { onDone: (role: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!id) return;
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = () => {
      const g = (window as any).google?.accounts.id;
      g?.initialize({ client_id: id, ux_mode: "popup", callback: async (r: { credential: string }) => {
        const res = await fetch("/api/auth/google", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential: r.credential }) });
        if (res.ok) onDone((await res.json()).role);
      }});
      if (ref.current) g?.renderButton(ref.current, { theme: "filled_black", size: "large", text: "continue_with", locale: "vi" });
    };
    document.head.appendChild(s);
    return () => { s.remove(); };
  }, [onDone]);
  return <div ref={ref} className="flex min-h-11 w-full justify-center" />;
}
