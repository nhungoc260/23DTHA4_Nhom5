import type { ReactNode } from "react";
import { Logo } from "./Logo";
/** Khung chung cho đăng nhập, đăng ký, quên mật khẩu: bên trái là thương hiệu, bên phải là biểu mẫu. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return <main className="stage mx-auto mt-8 grid max-w-4xl overflow-hidden !rounded-[2rem] md:grid-cols-[1fr_1.05fr]">
    <aside aria-hidden="true" className="relative hidden flex-col justify-between overflow-hidden p-8 md:flex">
      <span className="beams" />
      <Logo size={96} />
      <div><p className="display text-5xl uppercase leading-[.95]">Feel the Beat.<br /><span className="text-grad">Own the Moment.</span></p>
        <p className="mt-3 max-w-xs text-sm text-soft">Vé điện tử có mã QR, giữ vé khi thanh toán và vào cổng chỉ với một lần quét.</p></div></aside>
    <section className="border-white/10 bg-ink/70 p-6 backdrop-blur md:border-l md:p-10">
      <div className="mb-5 md:hidden"><Logo size={56} /></div>
      <h1 className="text-5xl leading-none">{title}</h1>{subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
      <div className="mt-6">{children}</div></section></main>;
}
