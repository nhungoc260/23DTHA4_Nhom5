"use client";
import { useEffect, useState } from "react";
import { FB_MESSAGES } from "@/lib/facebookMessages";
import { AVATAR_MAX, AVATAR_SIZE, ME_CHANGED } from "@/lib/avatar";
import { Skeleton } from "@/components/Skeleton";
import { Avatar, Badge, Field, Icon, ICONS, Notice, PageHeader, Panel, RoleBadge } from "@/components/ui";
/** Độ mạnh mật khẩu chỉ để gợi ý cho người dùng; quy tắc thật (từ 8 ký tự) do máy chủ kiểm tra. */
function strength(p: string): [number, string] {
  if (p.length < 8) return [1, "Cần ít nhất 8 ký tự"];
  const n = (p.length >= 12 ? 1 : 0) + (/[a-z]/.test(p) && /[A-Z]/.test(p) ? 1 : 0) + (/\d/.test(p) && /[^A-Za-z0-9]/.test(p) ? 1 : 0);
  return [n + 1, ["", "", "Dùng được", "Khá tốt", "Mạnh"][n + 1]];
}
/** Cắt vuông ở giữa, thu về 256px và nén JPEG ngay trên trình duyệt. */
async function squareAvatar(file: File) {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" }), side = Math.min(img.width, img.height);
  const c = document.createElement("canvas"); c.width = c.height = AVATAR_SIZE;
  const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE); g.imageSmoothingQuality = "high";
  g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
  let q = 0.88, out = c.toDataURL("image/jpeg", q);
  while (out.length > AVATAR_MAX && q > 0.4) out = c.toDataURL("image/jpeg", (q -= 0.12));
  return out;
}
const SEG = ["", "bg-danger", "bg-gold", "bg-cyan", "bg-ok"];
export default function Profile() {
  const [me, setMe] = useState<any>(null); const [name, setName] = useState(""); const [pw, setPw] = useState({ current: "", password: "" }); const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  const [uploading, setUploading] = useState(false);
  useEffect(() => { fetch("/api/profile").then(async (r) => { if (r.ok) { const j = await r.json(); setMe(j); setName(j.name); } else setErr((await r.json()).error); }); }, []);
  useEffect(() => { const k = new URLSearchParams(location.search).get("fb"); if (k === "linked") setMsg("Đã liên kết Facebook"); else if (k && FB_MESSAGES[k]) setErr(FB_MESSAGES[k]); }, []);
  async function unlink() { setMsg(""); setErr(""); const r = await fetch("/api/profile/facebook", { method: "DELETE" }); if (r.ok) { setMe({ ...me, facebookLinked: false }); setMsg("Đã hủy liên kết Facebook"); } else setErr((await r.json()).error); }
  async function call(url: string, method: string, body: object, ok: string) { setMsg(""); setErr(""); const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); if (r.ok) { setMsg(ok); if (url === "/api/profile/password") { setMe((m: any) => ({ ...m, hasPassword: true })); setPw({ current: "", password: "" }); } else { setMe((m: any) => ({ ...m, name: (body as any).name ?? m.name })); window.dispatchEvent(new Event(ME_CHANGED)); } } else setErr((await r.json()).error); }
  async function saveAvatar(data: string | null) {
    setMsg(""); setErr(""); setUploading(true);
    const r = await fetch("/api/profile/avatar", data ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ data }) } : { method: "DELETE" }).catch(() => null);
    if (r?.ok) { setMe((m: any) => ({ ...m, avatar: data })); setMsg(data ? "Đã đổi ảnh đại diện" : "Đã gỡ ảnh đại diện"); window.dispatchEvent(new Event(ME_CHANGED)); }
    else setErr((await r?.json().catch(() => null))?.error ?? "Không lưu được ảnh, thử lại sau");
    setUploading(false);
  }
  async function pickAvatar(file: File) {
    setMsg(""); setErr("");
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 10 * 1024 * 1024) { setErr("Chọn ảnh JPG, PNG hoặc WebP, tối đa 10MB"); return; }
    try { await saveAvatar(await squareAvatar(file)); } catch { setErr("Không đọc được ảnh này, hãy chọn ảnh khác"); setUploading(false); }
  }
  if (!me) return <main className="max-w-3xl"><PageHeader title="Hồ sơ" />{err ? <Notice tone="error">{err}. <a className="underline" href="/login">Đăng nhập</a></Notice> : <div role="status" aria-label="Đang tải" className="grid gap-4"><Skeleton className="h-32" /><Skeleton className="h-52" /></div>}</main>;
  const [lv, lvText] = strength(pw.password);
  return <main className="max-w-3xl">
    <PageHeader title="Hồ sơ" desc="Quản lý thông tin cá nhân, mật khẩu và các cách đăng nhập của bạn." />
    {msg && <Notice tone="ok" className="mb-4">{msg}</Notice>}{err && <Notice tone="error" className="mb-4">{err}</Notice>}
    <section className="stage card-glow mb-5 flex flex-wrap items-center gap-4 !rounded-3xl p-5 md:p-6"><span className="beams" aria-hidden="true" />
      <div className="grid justify-items-center gap-2"><Avatar name={me.name} src={me.avatar} size={88} />
        <div className="flex flex-wrap justify-center gap-2"><label className={"btn btn-ghost btn-sm cursor-pointer focus-within:ring-2 focus-within:ring-neon " + (uploading ? "pointer-events-none opacity-60" : "")}>{uploading ? "Đang tải..." : "Đổi ảnh"}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Chọn ảnh đại diện" disabled={uploading} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) pickAvatar(f); }} /></label>
          {me.avatar && <button type="button" className="btn-ghost btn-sm" disabled={uploading} onClick={() => saveAvatar(null)}>Gỡ ảnh</button>}</div></div>
      <div className="min-w-0 flex-1"><p className="display truncate text-3xl leading-none md:text-4xl">{me.name}</p><p className="mt-1.5 truncate text-sm text-soft">{me.email}</p>
        <div className="mt-3 flex flex-wrap gap-2"><RoleBadge role={me.role} /><Badge tone={me.hasPassword ? "green" : "gold"}>{me.hasPassword ? "Đã đặt mật khẩu" : "Chưa đặt mật khẩu"}</Badge>{me.facebookLinked && <Badge tone="cyan">Facebook</Badge>}</div></div></section>
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Thông tin cá nhân" desc="Tên hiển thị trên vé và đơn hàng." icon={<Icon d={ICONS.user} />}>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); call("/api/profile", "PATCH", { name }, "Đã lưu hồ sơ"); }}>
          <Field label="Email" hint="Email dùng để đăng nhập nên không đổi được."><input readOnly value={me.email} className="w-full opacity-70" /></Field>
          <Field label="Họ tên"><input className="w-full" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></Field>
          <button type="submit" className="justify-self-start">Lưu</button></form></Panel>
      <Panel title={me.hasPassword ? "Đổi mật khẩu" : "Tạo mật khẩu"} desc={me.hasPassword ? "Nên đổi định kỳ và không dùng lại mật khẩu ở nơi khác." : "Tạo mật khẩu để đăng nhập bằng email, không phụ thuộc Google hay Facebook."} tone="gold" icon={<Icon d={ICONS.lock} />}>
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); call("/api/profile/password", "POST", pw, "Đã cập nhật mật khẩu"); }}>
          {me.hasPassword && <Field label="Mật khẩu hiện tại"><input type="password" className="w-full" aria-label="Mật khẩu hiện tại" placeholder="Mật khẩu hiện tại" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" /></Field>}
          <div className="grid gap-2"><Field label="Mật khẩu mới"><input type="password" className="w-full" aria-label="Mật khẩu mới" placeholder="Mật khẩu mới (từ 8 ký tự)" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} autoComplete="new-password" /></Field>
            {pw.password && <div className="flex items-center gap-3" aria-live="polite"><div className="grid flex-1 grid-cols-4 gap-1" aria-hidden="true">{[1, 2, 3, 4].map((i) => <span key={i} className={"h-1.5 rounded-full " + (i <= lv ? SEG[lv] : "bg-white/10")} />)}</div><span className="w-32 text-right text-xs text-muted">{lvText}</span></div>}</div>
          <button type="submit" className="justify-self-start">Cập nhật mật khẩu</button></form></Panel>
      {(me.facebookAvailable || me.facebookLinked) && <Panel title="Tài khoản liên kết" desc="Đăng nhập nhanh hơn bằng tài khoản mạng xã hội." tone="cyan" icon={<Icon d={ICONS.link} />} className="lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[.03] p-4"><div className="flex min-w-0 items-center gap-3"><span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1877F2] text-2xl font-extrabold text-white">f</span>
          <div className="min-w-0"><b>Facebook</b><p className="text-sm text-muted">{me.facebookLinked ? "Đã liên kết. Bạn có thể đăng nhập bằng Facebook." : "Chưa liên kết."}</p></div></div>
          {me.facebookLinked ? <button onClick={unlink} className="btn-danger">Hủy liên kết</button> : <a href="/api/auth/facebook?link=1" className="btn btn-ghost">Liên kết tài khoản Facebook</a>}</div></Panel>}
    </div></main>;
}
