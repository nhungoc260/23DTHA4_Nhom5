"use client";
import { useCallback, useEffect, useState } from "react";
import { ArtistEditor } from "@/components/ArtistEditor";
import { Avatar, Badge, EmptyState, Field, Icon, ICONS, Notice, PageHeader, Panel } from "@/components/ui";
export default function AdminArtists() {
  const [artists, setArtists] = useState<any[] | null>(null); const [events, setEvents] = useState<any[]>([]); const [err, setErr] = useState(""); const [ok, setOk] = useState("");
  const [f, setF] = useState({ name: "", genre: "", bio: "" }); const [l, setL] = useState({ eventId: "", artistId: "" }); const [q, setQ] = useState(""); const [edit, setEdit] = useState<string | null>(null);
  const load = useCallback(async () => {
    const [a, e] = await Promise.all([fetch("/api/admin/artists"), fetch("/api/admin/events")]);
    if (a.ok) setArtists(await a.json()); else setErr((await a.json()).error); if (e.ok) setEvents(await e.json());
  }, []);
  useEffect(() => { load(); }, [load]);
  async function post(url: string, data: object, done: () => void) { setErr(""); setOk(""); const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }); if (r.ok) { setOk("Đã lưu"); done(); load(); } else setErr((await r.json()).error); }
  const shown = (artists ?? []).filter((a) => !q.trim() || (a.name + " " + (a.genre ?? "")).toLowerCase().includes(q.trim().toLowerCase()));
  return <main><PageHeader title="Nghệ sĩ" desc="Nhập nghệ sĩ thật và gắn vào sự kiện. Bấm vào một nghệ sĩ để sửa. Khán giả thấy họ ở trang Nghệ sĩ và trang sự kiện." />
    {err && <Notice tone="error" className="mb-4">{err}</Notice>}{ok && <Notice tone="ok" className="mb-4">{ok}</Notice>}
    <div className="grid gap-5 xl:grid-cols-[380px_1fr] xl:items-start">
      <div className="grid gap-5">
        <Panel title="Thêm nghệ sĩ" tone="pink" icon={<Icon d={ICONS.mic} />}>
          <div className="grid gap-3.5"><Field label="Tên nghệ sĩ"><input aria-label="Tên nghệ sĩ" placeholder="Tên nghệ sĩ" className="w-full" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Thể loại"><input aria-label="Thể loại" placeholder="Thể loại (Pop, Rock, EDM...)" className="w-full" value={f.genre} onChange={(e) => setF({ ...f, genre: e.target.value })} /></Field>
            <Field label="Giới thiệu" hint="Không bắt buộc."><textarea aria-label="Giới thiệu" rows={3} placeholder="Giới thiệu (không bắt buộc)" className="w-full" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></Field>
            <button onClick={() => post("/api/admin/artists", f, () => setF({ name: "", genre: "", bio: "" }))} className="btn-cta justify-self-start">Thêm nghệ sĩ</button></div></Panel>
        <Panel title="Gắn nghệ sĩ vào sự kiện" tone="gold" icon={<Icon d={ICONS.link} />}>
          <div className="grid gap-3.5"><Field label="Sự kiện"><select aria-label="Sự kiện" className="w-full" value={l.eventId} onChange={(e) => setL({ ...l, eventId: e.target.value })}><option value="">Chọn sự kiện</option>{events.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select></Field>
            <Field label="Nghệ sĩ"><select aria-label="Nghệ sĩ" className="w-full" value={l.artistId} onChange={(e) => setL({ ...l, artistId: e.target.value })}><option value="">Chọn nghệ sĩ</option>{(artists ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
            <button disabled={!l.eventId || !l.artistId} onClick={() => post("/api/admin/artists/link", l, () => {})} className="justify-self-start">Gắn</button></div></Panel></div>
      <section aria-label="Danh sách nghệ sĩ">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="display text-2xl">Danh sách nghệ sĩ {artists && <span className="text-muted">({artists.length})</span>}</h2>
          {!!artists?.length && <div className="relative w-full sm:w-64"><Icon d={ICONS.search} className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input aria-label="Lọc nghệ sĩ" placeholder="Lọc theo tên, thể loại" value={q} onChange={(e) => setQ(e.target.value)} className="w-full !pl-10" /></div>}</div>
        {artists?.length === 0 && <EmptyState title="Chưa có nghệ sĩ nào" text="Thêm nghệ sĩ đầu tiên ở khung bên cạnh." />}
        {!!artists?.length && shown.length === 0 && <p className="card p-6 text-center text-sm text-muted">Không có nghệ sĩ khớp từ khóa.</p>}
        <div className="grid gap-3 sm:grid-cols-2">{shown.map((a) => <button key={a.id} type="button" onClick={() => setEdit(a.id)} aria-label={"Sửa nghệ sĩ " + a.name} className="card card-hover !flex !items-start !justify-start gap-3.5 !rounded-2xl p-4 !text-left !font-normal !shadow-none"><Avatar name={a.name} src={a.imageUrl} size={48} />
          <span className="block min-w-0 flex-1"><span className="display block truncate text-2xl leading-tight">{a.name}</span>{a.genre && <Badge tone="pink" dot={false}>{a.genre}</Badge>}{a.bio && <span className="mt-2 line-clamp-3 text-sm text-muted">{a.bio}</span>}<span className="mt-2 block text-xs font-semibold text-azure">Bấm để sửa</span></span></button>)}</div></section>
    </div>
    {edit && <ArtistEditor id={edit} onClose={() => setEdit(null)} onChanged={load} />}</main>;
}
