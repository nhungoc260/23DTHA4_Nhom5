"use client";
import { useEffect, useRef, type ReactNode } from "react";
/** Hộp thoại dùng chung (thẻ <dialog> gốc: nhấn Esc hoặc bấm ra ngoài để đóng). */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}
    className="card !bg-surface m-auto max-h-[88vh] w-[min(36rem,94vw)] overflow-y-auto p-0 text-white backdrop:bg-black/70">
    <div className="p-5 md:p-6"><header className="mb-4 flex items-start justify-between gap-3"><h2 className="display text-3xl leading-tight">{title}</h2>
      <button type="button" onClick={onClose} className="btn-ghost btn-sm">Đóng</button></header>{children}</div></dialog>;
}
/** Danh sách "nhãn: giá trị" cho cửa sổ chi tiết của một dòng trong bảng. */
export function Details({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="grid gap-2.5 text-sm">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-3 border-b border-white/5 pb-2 last:border-0"><dt className="text-muted">{k}</dt><dd className="min-w-0 [overflow-wrap:anywhere]">{v}</dd></div>)}</dl>;
}
/** Thuộc tính cho một dòng bảng bấm được (chuột và bàn phím). Bấm vào nút hay liên kết nằm trong dòng thì không mở chi tiết. */
export const rowProps = (open: () => void) => ({
  tabIndex: 0, title: "Bấm để xem chi tiết",
  onClick: (e: React.MouseEvent) => { if (!(e.target as HTMLElement).closest("a,button,input,select,label")) open(); },
  onKeyDown: (e: React.KeyboardEvent) => { if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) { e.preventDefault(); open(); } },
});
