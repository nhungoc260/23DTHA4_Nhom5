import Link from "next/link";
import type { ReactNode } from "react";
import type { Tone } from "./ui";
export const vnd = (n: number) => n.toLocaleString("vi-VN") + "đ";
/** Bảng màu biểu đồ: tím thương hiệu đi cùng hồng, xanh điện, ngọc, vàng chanh, cyan để các nhóm dữ liệu dễ phân biệt. */
export const PALETTE = ["#B050F0", "#FF69B4", "#4F7DFF", "#48D6C6", "#F2E56B", "#65C9FF"];
const TONES: Record<string, { bar: string; text: string; glow: string }> = {
  violet: { bar: "from-violet to-neon", text: "text-tint-violet", glow: "rgba(154,63,234,.30)" }, pink: { bar: "from-pink to-blush", text: "text-tint-pink", glow: "rgba(255,105,180,.26)" },
  coral: { bar: "from-coral to-cyan", text: "text-tint-coral", glow: "rgba(124,155,255,.28)" }, gold: { bar: "from-gold to-teal", text: "text-tint-gold", glow: "rgba(242,229,107,.22)" },
  teal: { bar: "from-teal to-cyan", text: "text-tint-teal", glow: "rgba(72,214,198,.24)" }, cyan: { bar: "from-cyan to-violet", text: "text-tint-cyan", glow: "rgba(101,201,255,.24)" },
  green: { bar: "from-ok to-teal", text: "text-tint-green", glow: "rgba(95,211,154,.24)" }, red: { bar: "from-danger to-pink", text: "text-tint-red", glow: "rgba(255,122,144,.24)" }, muted: { bar: "from-muted to-azure", text: "text-white", glow: "rgba(185,176,201,.14)" } };
/** Thẻ số liệu. tone chọn màu nhấn theo ý nghĩa: tím tổng quan, hồng người dùng, xanh điện đơn hàng, ngọc thanh toán, vàng cảnh báo. */
export function Stat({ label, value, tone = "violet", hint, icon, big, href, onClick }: { label: string; value: string | number; tone?: Tone; hint?: string; icon?: ReactNode; big?: boolean; href?: string; onClick?: () => void }) {
  const t = TONES[tone];
  const style = { backgroundImage: `radial-gradient(120% 100% at 100% 0%, ${t.glow}, transparent 62%)` }, base = "card relative h-full overflow-hidden p-4 md:p-5";
  const body = <>
    <div className="flex items-start justify-between gap-2"><p className="text-sm text-muted">{label}</p>{icon && <span aria-hidden="true" className={t.text}>{icon}</span>}</div>
    <p className={"mt-2 font-extrabold leading-none " + t.text + (big ? " display text-5xl md:text-6xl" : " text-2xl md:text-3xl")}>{value}</p>
    {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}<span aria-hidden="true" className={"absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r " + t.bar} /></>;
  // có href hoặc onClick thì cả thẻ bấm được; không có thì chỉ hiển thị số
  if (href) return <Link href={href} className={base + " card-hover block"} style={style}>{body}</Link>;
  if (onClick) return <button type="button" onClick={onClick} className={base + " card-hover !block w-full !rounded-[1.25rem] !text-left !font-normal !shadow-none"} style={style}>{body}</button>;
  return <div className={base} style={style}>{body}</div>;
}
const EmptyChart = ({ title }: { title: string }) => <div className="card p-6 text-center text-sm text-muted"><b className="block text-white">{title}</b><p className="mt-1">Chưa có dữ liệu</p></div>;
type Point = { label: string; value: number };
/** Cột đứng, mỗi cột một màu trong bảng màu; có nhãn giá trị trên cột cao nhất và tooltip khi rê chuột. */
export function BarChart({ title, data, format = (n: number) => n.toLocaleString("vi-VN"), horizontal }: { title: string; data: Point[]; format?: (n: number) => string; horizontal?: boolean }) {
  if (!data.length || data.every((d) => !d.value)) return <EmptyChart title={title} />;
  const max = Math.max(...data.map((d) => d.value));
  if (horizontal) return <figure className="card p-4 md:p-5"><figcaption className="mb-4 font-semibold">{title}</figcaption>
    <ul className="grid gap-3">{data.map((d, i) => <li key={d.label} title={`${d.label}: ${format(d.value)}`}><div className="mb-1 flex items-baseline justify-between gap-3 text-sm"><span className="min-w-0 truncate">{d.label}</span><b className="shrink-0">{format(d.value)}</b></div>
      <div className="h-2 overflow-hidden rounded-full bg-white/10" style={{ backgroundColor: "rgb(var(--c-white) / .1)" }}><div className="h-full rounded-full" style={{ width: Math.max(3, (d.value / max) * 100) + "%", background: PALETTE[i % PALETTE.length] }} /></div></li>)}</ul></figure>;
  return <figure className="card p-4 md:p-5"><figcaption className="mb-4 font-semibold">{title}</figcaption>
    <div className="relative"><div aria-hidden="true" className="absolute inset-x-0 top-0 flex h-40 flex-col justify-between">{[0, 1, 2].map((i) => <span key={i} className="border-t border-dashed border-white/10" />)}</div>
      <div role="list" className="relative flex h-40 items-end gap-1.5">{data.map((d, i) => <div role="listitem" key={d.label} aria-label={`${d.label}: ${format(d.value)}`} title={`${d.label}: ${format(d.value)}`} className="group flex h-full flex-1 flex-col items-center justify-end">
        {d.value === max && <span className="mb-1 whitespace-nowrap text-[10px] font-bold text-white">{format(d.value)}</span>}
        <div className="w-full max-w-[3rem] rounded-t-md transition-[filter] group-hover:brightness-125" style={{ height: Math.max(2, (d.value / max) * 100) + "%", background: `linear-gradient(180deg, ${PALETTE[i % PALETTE.length]}, ${PALETTE[i % PALETTE.length]}66)` }} /></div>)}</div></div>
    <div className="mt-2 flex gap-1.5 text-[10px] text-muted">{data.map((d) => <span key={d.label} className="flex-1 truncate text-center">{d.label}</span>)}</div></figure>;
}
/** Biểu đồ vùng cho chuỗi theo ngày (doanh thu 14 ngày). SVG thuần, co giãn theo khung. */
export function AreaChart({ title, data, format = (n: number) => n.toLocaleString("vi-VN"), color = "#B050F0", sub }: { title: string; data: Point[]; format?: (n: number) => string; color?: string; sub?: string }) {
  if (!data.length || data.every((d) => !d.value)) return <EmptyChart title={title} />;
  const W = 600, H = 190, P = 12, max = Math.max(...data.map((d) => d.value)), total = data.reduce((s, d) => s + d.value, 0);
  const x = (i: number) => P + (data.length === 1 ? (W - 2 * P) / 2 : (i / (data.length - 1)) * (W - 2 * P)), y = (v: number) => H - P - (v / max) * (H - 2 * P - 8);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`).join(" "), area = `${line} L${x(data.length - 1).toFixed(1)} ${H - P} L${x(0).toFixed(1)} ${H - P} Z`, gid = "ag" + color.slice(1);
  const step = Math.ceil(data.length / 6);
  return <figure className="card p-4 md:p-5"><div className="mb-3 flex flex-wrap items-baseline justify-between gap-2"><figcaption className="font-semibold">{title}</figcaption><span className="text-sm text-muted">{sub ?? "Tổng"} <b className="text-white">{format(total)}</b></span></div>
    <svg role="img" aria-label={`${title}, cao nhất ${format(max)}`} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible">
      <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".5" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      {[0, 1, 2, 3].map((i) => <line key={i} x1={P} x2={W - P} y1={P + 8 + (i * (H - 2 * P - 8)) / 3} y2={P + 8 + (i * (H - 2 * P - 8)) / 3} stroke="rgb(var(--c-white) / .1)" strokeDasharray="4 6" />)}
      <path d={area} fill={`url(#${gid})`} /><path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {data.map((d, i) => <circle key={d.label} cx={x(i)} cy={y(d.value)} r={d.value === max ? 5 : 3} fill={d.value === max ? "rgb(var(--c-white))" : color} stroke={color} strokeWidth="2"><title>{`${d.label}: ${format(d.value)}`}</title></circle>)}</svg>
    <div className="mt-1 flex justify-between text-[10px] text-muted">{data.map((d, i) => (i % step === 0 || i === data.length - 1) && <span key={d.label}>{d.label}</span>)}</div></figure>;
}
/** Biểu đồ tròn dạng vòng kèm chú thích. Phần có giá trị 0 vẫn có mặt trong chú thích. */
export function Donut({ title, parts, centerLabel }: { title: string; parts: { label: string; value: number; color?: string }[]; centerLabel?: string }) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  if (!total) return <EmptyChart title={title} />;
  const R = 52, C = 2 * Math.PI * R; let acc = 0;
  return <figure className="card p-4 md:p-5"><figcaption className="mb-4 font-semibold">{title}</figcaption>
    <div className="flex flex-wrap items-center gap-5"><div className="relative h-36 w-36 shrink-0"><svg role="img" aria-label={title} viewBox="0 0 140 140" className="h-full w-full -rotate-90"><circle cx="70" cy="70" r={R} fill="none" stroke="rgb(var(--c-white) / .09)" strokeWidth="16" />
      {parts.map((p, i) => { const len = (p.value / total) * C, off = -acc; acc += len; return p.value > 0 && <circle key={p.label} cx="70" cy="70" r={R} fill="none" stroke={p.color ?? PALETTE[i % PALETTE.length]} strokeWidth="16" strokeDasharray={`${Math.max(0, len - 2)} ${C}`} strokeDashoffset={off}><title>{`${p.label}: ${p.value}`}</title></circle>; })}</svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center"><b className="text-2xl leading-none">{total.toLocaleString("vi-VN")}</b>{centerLabel && <span className="mt-1 text-[11px] text-muted">{centerLabel}</span>}</div></div>
      <ul className="grid min-w-[10rem] flex-1 gap-2 text-sm">{parts.map((p, i) => <li key={p.label} className="flex items-center justify-between gap-3"><span className="flex items-center gap-2"><i aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: p.color ?? PALETTE[i % PALETTE.length] }} />{p.label}</span><b>{p.value.toLocaleString("vi-VN")}</b></li>)}</ul></div></figure>;
}
