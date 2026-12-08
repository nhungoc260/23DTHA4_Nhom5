"use client";
import { createContext, useContext, useState } from "react";
const Ctx = createContext({ accepted: true, set: (_: boolean) => {} });
export const useTerms = () => ({ accepted: useContext(Ctx).accepted });
/** Gói khu vực chọn vé: khách phải tích đồng ý điều khoản trước khi bấm Mua vé (backend cũng kiểm tra và lưu thời điểm đồng ý). */
export function TermsProvider({ children }: { children: React.ReactNode }) { const [accepted, set] = useState(false); return <Ctx.Provider value={{ accepted, set }}>{children}</Ctx.Provider>; }
export function TermsCheckbox() {
  const { accepted, set } = useContext(Ctx);
  return <label className="card mb-3 flex items-start gap-2 p-3 text-sm"><input type="checkbox" checked={accepted} onChange={(e) => set(e.target.checked)} className="mt-1" />
    <span>Tôi đã đọc và đồng ý <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-azure underline">Điều khoản sử dụng</a> và <a href="/refund-policy" target="_blank" rel="noopener noreferrer" className="text-azure underline">Chính sách hoàn vé</a>.</span></label>;
}
