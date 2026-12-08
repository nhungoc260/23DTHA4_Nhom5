"use client";
import { useEffect, useState } from "react";
import { safeNext } from "@/lib/safeNext";
/** Chỉ hiện khi máy chủ đã cấu hình Facebook. Là đường dẫn thường: cả luồng đăng nhập chạy ở máy chủ. */
export function FacebookButton() {
  const [href, setHref] = useState("");
  useEffect(() => { fetch("/api/auth/providers").then((r) => r.json()).then((j) => { if (j.facebook) setHref("/api/auth/facebook?next=" + encodeURIComponent(safeNext(new URLSearchParams(location.search).get("next")))); }).catch(() => {}); }, []);
  if (!href) return null;
  return <a href={href} className="mt-3 flex min-h-10 items-center justify-center rounded-lg bg-[#1877f2] px-4 py-2 font-semibold text-white">Đăng nhập bằng Facebook</a>;
}
