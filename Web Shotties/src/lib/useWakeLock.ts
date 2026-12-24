"use client";
import { useEffect } from "react";
/** Giữ màn hình sáng khi đang mở vé hoặc đang quét. Trình duyệt không hỗ trợ thì bỏ qua. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active) return; let lock: any, stopped = false;
    const request = async () => { if (document.visibilityState !== "visible") return;
      try { const l = await (navigator as any).wakeLock?.request("screen"); if (stopped) l?.release(); else lock = l; } catch {} };
    request(); document.addEventListener("visibilitychange", request); // khóa tự nhả khi chuyển ứng dụng, quay lại thì xin lại
    return () => { stopped = true; document.removeEventListener("visibilitychange", request); lock?.release().catch(() => {}); };
  }, [active]);
}
