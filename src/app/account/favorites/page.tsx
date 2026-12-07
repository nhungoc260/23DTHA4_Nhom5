"use client";
import { useCallback, useEffect, useState } from "react";
import { EmptyState, PageHeader } from "@/components/ui";
export default function Favorites() {
  const [d, setD] = useState<any[] | null>(null); const [err, setErr] = useState("");
  const load = useCallback(async () => { const r = await fetch("/api/favorites"); if (r.ok) setD(await r.json()); else setErr((await r.json()).error); }, []);
  useEffect(() => { load(); }, [load]);
  async function remove(id: string) { await fetch("/api/favorites", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ eventId: id }) }); load(); }
  if (err) return <p role="alert" className="card p-6 text-center">{err}</p>;
  return <main><PageHeader title="Sự kiện yêu thích" />{d?.length === 0 && <EmptyState title="Bạn chưa lưu sự kiện nào" text="Bấm “Lưu sự kiện” ở trang chi tiết để xem lại tại đây." action={<a href="/events" className="btn btn-cta">Khám phá sự kiện</a>} />}
    <div className="grid gap-3">{d?.map((e) => <div key={e.id} className="card flex flex-wrap items-center justify-between gap-3 p-4"><span className="min-w-0"><a href={"/events/" + e.slug} className="display block text-2xl leading-tight hover:text-lav">{e.title}</a><span className="text-sm text-muted">{e.city}</span></span><button onClick={() => remove(e.id)} className="btn-ghost btn-sm">Bỏ lưu</button></div>)}</div></main>;
}
