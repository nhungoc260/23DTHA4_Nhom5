"use client";
import { useEffect, useState } from "react";
export function FavoriteButton({ eventId }: { eventId: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => { fetch("/api/favorites").then((r) => r.ok ? r.json() : []).then((l: any[]) => setOn(l.some((x) => x.id === eventId))); }, [eventId]);
  async function toggle() { const r = await fetch("/api/favorites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventId }) }); if (r.status === 401) { location.href = "/login"; return; } if (r.ok) setOn((await r.json()).favorite); }
  return <button type="button" aria-pressed={on} onClick={toggle} className="btn-ghost text-sm">{on ? "♥ Đã lưu" : "♡ Lưu sự kiện"}</button>;
}
