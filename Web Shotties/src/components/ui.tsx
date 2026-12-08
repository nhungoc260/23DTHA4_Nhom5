import type { ReactNode } from "react";
import { initialOf } from "@/lib/avatar";
/** Thành phần giao diện dùng chung (không có logic nghiệp vụ). Dùng được ở cả server và client component. */
export type Tone = "violet" | "pink" | "coral" | "gold" | "teal" | "cyan" | "green" | "red" | "muted";
const BADGE: Record<Tone, string> = {
  violet: "border-violet/50 bg-violet/20 text-tint-violet", pink: "border-pink/40 bg-pink/15 text-tint-pink", coral: "border-coral/40 bg-coral/15 text-tint-coral",
  gold: "border-gold/40 bg-gold/15 text-tint-gold", teal: "border-teal/40 bg-teal/15 text-tint-teal", cyan: "border-cyan/40 bg-cyan/15 text-tint-cyan",
  green: "border-ok/40 bg-ok/15 text-tint-green", red: "border-danger/40 bg-danger/15 text-tint-red", muted: "border-white/15 bg-white/5 text-soft" };
const DOT: Record<Tone, string> = { violet: "bg-neon", pink: "bg-pink", coral: "bg-coral", gold: "bg-gold", teal: "bg-teal", cyan: "bg-cyan", green: "bg-ok", red: "bg-danger", muted: "bg-muted" };
export function Badge({ tone = "muted", dot = true, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) {
  return <span className={"badge font-medium " + BADGE[tone]}>{dot && <i aria-hidden="true" className={"h-1.5 w-1.5 rounded-full " + DOT[tone]} />}{children}</span>;
}
/** Trạng thái sự kiện: chữ lấy từ nghiệp vụ hiện có, màu chọn theo mức độ cần chú ý. */
export const EVENT_STATUS: Record<string, [string, Tone]> = {
  DRAFT: ["Bản nháp", "muted"], PENDING_APPROVAL: ["Chờ duyệt", "gold"], APPROVED: ["Đã duyệt", "cyan"], REJECTED: ["Bị từ chối", "red"],
  PUBLISHED: ["Đang mở bán", "teal"], CANCELLED: ["Đã hủy", "red"], COMPLETED: ["Hoàn thành", "violet"] };
export function StatusBadge({ status, labels }: { status: string; labels?: Record<string, string> }) {
  const [text, tone] = EVENT_STATUS[status] ?? [status, "muted" as Tone];
  return <Badge tone={tone}>{labels?.[status] ?? text}</Badge>;
}
export function PageHeader({ title, desc, actions }: { title: string; desc?: string; actions?: ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div className="min-w-0"><h1 className="text-4xl leading-none md:text-5xl">{title}</h1>{desc && <p className="mt-2 max-w-xl text-sm text-muted">{desc}</p>}</div>{actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}</div>;
}
export function EmptyState({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return <div className="card flex flex-col items-center px-6 py-12 text-center">
    <svg aria-hidden="true" viewBox="0 0 64 64" className="mb-4 h-14 w-14 text-azure/70" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 22a4 4 0 0 0 4-4h40a4 4 0 0 0 4 4v6a4 4 0 0 0 0 8v6a4 4 0 0 0-4 4H12a4 4 0 0 0-4-4v-6a4 4 0 0 0 0-8z" /><path d="M24 18v28" strokeDasharray="3 5" /></svg>
    <p className="display text-2xl">{title}</p>{text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}{action && <div className="mt-4">{action}</div>}</div>;
}
/** Thanh các bước đặt vé: người dùng luôn biết mình đang ở đâu. current là chỉ số bước đang làm; vượt quá số bước nghĩa là đã xong hết. */
export function Steps({ steps, current }: { steps: string[]; current: number }) {
  return <ol aria-label="Các bước đặt vé" className="mx-auto mb-6 flex max-w-xl items-center gap-2">
    {steps.map((s, i) => { const done = i < current, now = i === current;
      return <li key={s} aria-current={now ? "step" : undefined} className="flex flex-1 items-center gap-2 last:flex-none">
        <span className={"flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold " + (done ? "bg-teal text-on-accent" : now ? "bg-gradient-to-br from-violet to-neon text-white shadow-glow" : "border border-white/20 text-muted")}>{done ? "✓" : i + 1}</span>
        <span className={"text-sm " + (now ? "font-bold text-white" : done ? "text-soft" : "text-muted")}>{s}</span>
        {i < steps.length - 1 && <span aria-hidden="true" className={"h-px flex-1 " + (done ? "bg-teal/60" : "bg-white/15")} />}</li>; })}</ol>;
}

/* ---------- Biểu mẫu và khối nội dung dùng chung (hồ sơ, sự kiện, quản trị) ---------- */
const ICO: Record<string, string> = {
  ok: "M20 6 9 17l-5-5", error: "M12 8v5M12 16.5v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", warn: "M12 9v4M12 17v.01M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z", info: "M12 11v5M12 7.5v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" };
export type NoticeTone = "ok" | "error" | "warn" | "info";
const NOTICE: Record<NoticeTone, string> = {
  ok: "border-ok/40 bg-ok/10 !text-tint-green", error: "border-danger/40 bg-danger/10 !text-tint-red", warn: "border-gold/40 bg-gold/10 !text-tint-gold", info: "border-azure/25 bg-white/5 !text-soft" };
/** Thông báo trong trang: thành công, lỗi, cảnh báo, ghi chú. Lỗi có role=alert, thành công có role=status (đọc được bằng trình đọc màn hình). */
export function Notice({ tone = "info", children, className = "", role }: { tone?: NoticeTone; children: ReactNode; className?: string; role?: string }) {
  return <div role={role ?? (tone === "error" ? "alert" : tone === "ok" ? "status" : undefined)} className={"flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm " + NOTICE[tone] + " " + className}>
    <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={ICO[tone]} /></svg><div className="min-w-0">{children}</div></div>;
}
/** Một ô nhập: nhãn phía trên, gợi ý phía dưới. Bọc trong label nên bấm vào nhãn là focus vào ô. */
export function Field({ label, hint, children, className = "" }: { label: ReactNode; hint?: ReactNode; children: ReactNode; className?: string }) {
  return <label className={"grid content-start gap-1.5 text-sm " + className}><span className="font-medium text-soft">{label}</span>{children}{hint && <span className="text-xs text-muted">{hint}</span>}</label>;
}
const PANEL_TONE: Record<string, string> = { violet: "bg-violet/25 text-tint-violet", pink: "bg-pink/20 text-tint-pink", teal: "bg-teal/20 text-tint-teal", gold: "bg-gold/20 text-tint-gold", cyan: "bg-cyan/20 text-tint-cyan" };
/** Khối biểu mẫu có tiêu đề, mô tả và biểu tượng màu. */
export function Panel({ title, desc, icon, tone = "violet", actions, children, className = "" }: { title: string; desc?: string; icon?: ReactNode; tone?: keyof typeof PANEL_TONE; actions?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={"card p-5 md:p-6 " + className}>
    <header className="mb-4 flex items-start gap-3">{icon && <span aria-hidden="true" className={"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " + PANEL_TONE[tone]}>{icon}</span>}
      <div className="min-w-0 flex-1"><h2 className="display text-2xl leading-tight">{title}</h2>{desc && <p className="mt-0.5 text-sm text-muted">{desc}</p>}</div>{actions}</header>{children}</section>;
}
/** Biểu tượng nét mảnh, dùng chung cho Panel và nút. d là path 24x24. */
export function Icon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{d.split("|").map((x, i) => <path key={i} d={x} />)}</svg>;
}
export const ICONS = {
  user: "M20 21a8 8 0 0 0-16 0|M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z", lock: "M6 11h12v9H6z|M8 11V8a4 4 0 0 1 8 0v3", link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1|M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  plus: "M12 5v14M5 12h14", pin: "M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z|M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z", mic: "M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Z|M19 11a7 7 0 0 1-14 0M12 18v3",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4z|M14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z", image: "M4 5h16v14H4z|M4 16l4.5-4.5 4 4 3-3L20 17|M9 9.500v.01", search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z|m20 20-3.5-3.5", check: "M20 6 9 17l-5-5", x: "M18 6 6 18M6 6l12 12", gavel: "M14 13 6 21|M8 3l8 8M5 6l8 8|M16 4l4 4" } as const;
const ROLE: Record<string, [string, Tone]> = { ADMIN: ["Quản trị viên", "gold"], ORGANIZER: ["Nhà tổ chức", "teal"], STAFF: ["Nhân viên check-in", "cyan"], CUSTOMER: ["Khách hàng", "violet"] };
export const roleLabel = (r: string) => ROLE[r]?.[0] ?? r;
export function RoleBadge({ role }: { role: string }) { const [t, tone] = ROLE[role] ?? [role, "muted" as Tone]; return <Badge tone={tone}>{t}</Badge>; }
const AV: [string, string][] = [["#9A3FEA", "#C45BFF"], ["#FF69B4", "#9A3FEA"], ["#2FB8C9", "#4F5DFF"], ["#D61F9C", "#6B3CF6"], ["#65C9FF", "#9A3FEA"]];
/** Ảnh đại diện bằng chữ cái đầu; màu cố định theo tên để cùng một người luôn cùng một màu. */
export function Avatar({ name, size = 40, src }: { name: string; size?: number; src?: string | null }) {
  if (src) return <img src={src} alt="" aria-hidden="true" width={size} height={size} className="inline-block shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />;
  const ch = initialOf(name), [a, b] = AV[[...(name || "?")].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % AV.length];
  return <span aria-hidden="true" className="display inline-flex shrink-0 items-center justify-center rounded-full font-extrabold text-white" style={{ width: size, height: size, fontSize: size * 0.46, background: `linear-gradient(135deg,${a},${b})`, boxShadow: "inset 0 1px 0 rgba(255,255,255,.3)" }}>{ch}</span>;
}
