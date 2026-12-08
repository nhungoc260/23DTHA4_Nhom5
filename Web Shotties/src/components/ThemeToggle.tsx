"use client";
import { useEffect, useState } from "react";
import { THEME_KEY } from "@/lib/theme";
const SUN = "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4", MOON = "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z";
/** Nút đổi giao diện sáng/tối, nhớ lựa chọn trên trình duyệt này. */
export function ThemeToggle() {
  const [light, setLight] = useState(false);
  useEffect(() => { const sync = () => setLight(document.documentElement.dataset.theme === "light"); sync(); window.addEventListener("theme-change", sync); return () => window.removeEventListener("theme-change", sync); }, []);
  function flip() {
    const to = !light, el = document.documentElement;
    if (to) el.dataset.theme = "light"; else delete el.dataset.theme;
    try { localStorage.setItem(THEME_KEY, to ? "light" : "dark"); } catch { /* trình duyệt chặn lưu: vẫn đổi được trong lượt xem này */ }
    window.dispatchEvent(new Event("theme-change"));
  }
  const text = light ? "Chuyển sang giao diện tối" : "Chuyển sang giao diện sáng";
  return <button type="button" onClick={flip} aria-label={text} title={text} className="btn-ghost flex h-11 w-11 shrink-0 items-center justify-center !rounded-full !p-0"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={light ? MOON : SUN} /></svg></button>;
}
