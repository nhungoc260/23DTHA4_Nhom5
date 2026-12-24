"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Dialog } from "./Dialog";
import { Avatar, Field, Notice, StatusBadge } from "./ui";
/** Cửa sổ sửa nghệ sĩ: đổi thông tin và ảnh, gỡ khỏi sự kiện, xóa. onChanged để trang cha tải lại danh sách. */
export function ArtistEditor({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const [a, setA] = useState<any>(null); const [f, setF] = useState({ name: "", genre: "", bio: "", imageUrl: "" });
  const [err, setErr] = useState(""); const [ok, setOk] = useState(""); const [busy, setBusy] = useState(false);
  const load = useCallback(async (fill: boolean) => {
    const r = await fetch("/api/admin/artists/" + id), j = await r.json(); if (!r.ok) return setErr(j.error);
    setA(j); if (fill) setF({ name: j.name, genre: j.genre, bio: j.bio, imageUrl: j.imageUrl ?? "" });
  }, [id]);
  useEffect(() => { load(true); }, [load]);
  async function send(url: string, method: string, data?: object) {
    setErr(""); setOk(""); setBusy(true);
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: data ? JSON.stringify(data) : undefined }); setBusy(false);
    if (!r.ok) { setErr((await r.json()).error); return false; } onChanged(); return true;
  }
  // ảnh cũ không nằm trên Cloudinary (dữ liệu mẫu) thì không gửi lại, để máy chủ giữ nguyên
  const payload = () => ({ name: f.name, genre: f.genre, bio: f.bio, ...(f.imageUrl === (a?.imageUrl ?? "") ? {} : { imageUrl: f.imageUrl }) });
  async function upload(file: File) {
    setErr(""); setOk(""); setBusy(true); const fd = new FormData(); fd.append("file", file);
    const r = await fetch("/api/upload", { method: "POST", body: fd }), j = await r.json(); setBusy(false);
    if (!r.ok) return setErr(j.error); setF((x) => ({ ...x, imageUrl: j.url })); setOk("Đã tải ảnh lên. Bấm Lưu thay đổi để áp dụng.");
  }
  return <Dialog title="Sửa nghệ sĩ" onClose={onClose}>
    {!a && !err && <p role="status" className="text-sm text-muted">Đang tải...</p>}
    {a && <form className="grid gap-3.5" onSubmit={async (e) => { e.preventDefault(); if (await send("/api/admin/artists/" + id, "PUT", payload())) { setOk("Đã lưu thay đổi"); load(true); } }}>
      <div className="flex flex-wrap items-center gap-3"><Avatar name={f.name} src={f.imageUrl || null} size={64} />
        <label className="btn btn-ghost btn-sm cursor-pointer focus-within:ring-2 focus-within:ring-neon">Đổi ảnh<input type="file" aria-label="Ảnh nghệ sĩ" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => { const x = e.target.files?.[0]; if (x) upload(x); e.target.value = ""; }} /></label>
        {f.imageUrl && <button type="button" className="btn-ghost btn-sm" onClick={() => setF({ ...f, imageUrl: "" })}>Gỡ ảnh</button>}</div>
      <Field label="Tên nghệ sĩ"><input aria-label="Sửa tên nghệ sĩ" className="w-full" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <Field label="Thể loại"><input aria-label="Sửa thể loại" className="w-full" value={f.genre} onChange={(e) => setF({ ...f, genre: e.target.value })} /></Field>
      <Field label="Giới thiệu" hint="Không bắt buộc."><textarea aria-label="Sửa giới thiệu" rows={4} className="w-full" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></Field>
      <section aria-label="Sự kiện đang gắn"><h3 className="mb-1.5 text-sm font-medium text-soft" style={{ fontFamily: "inherit", letterSpacing: 0 }}>Sự kiện đang gắn</h3>
        {a.events.length === 0 ? <p className="text-sm text-muted">Chưa gắn sự kiện nào.</p> : <ul className="grid gap-2">{a.events.map((ev: any) => <li key={ev.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm">
          <Link href={ev.status === "PUBLISHED" ? "/events/" + ev.slug : `/admin/events/${ev.id}/edit`} className="min-w-0 text-azure underline">{ev.title}</Link>
          <span className="flex items-center gap-2"><StatusBadge status={ev.status} /><button type="button" disabled={busy} className="btn-ghost btn-sm" aria-label={"Gỡ khỏi " + ev.title}
            onClick={async () => { if (confirm(`Gỡ nghệ sĩ khỏi sự kiện "${ev.title}"?`) && await send("/api/admin/artists/link", "DELETE", { eventId: ev.id, artistId: id })) load(false); }}>Gỡ</button></span></li>)}</ul>}</section>
      {err && <Notice tone="error">{err}</Notice>}{ok && <Notice tone="ok">{ok}</Notice>}
      <div className="flex flex-wrap items-center justify-between gap-3"><span className="flex flex-wrap items-center gap-3"><button type="submit" disabled={busy} className="btn-cta">Lưu thay đổi</button><Link href={"/artists/" + a.slug} className="text-sm text-azure underline">Xem trang công khai</Link></span>
        <button type="button" disabled={busy} className="btn-danger btn-sm" onClick={async () => { if (confirm(`Xóa nghệ sĩ "${a.name}"? Nghệ sĩ cũng bị gỡ khỏi mọi sự kiện. Không khôi phục được.`) && await send("/api/admin/artists/" + id, "DELETE")) onClose(); }}>Xóa nghệ sĩ</button></div></form>}
    {!a && err && <Notice tone="error">{err}</Notice>}
  </Dialog>;
}
