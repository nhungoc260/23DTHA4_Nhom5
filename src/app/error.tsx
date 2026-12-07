"use client";
import { useEffect } from "react";
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return <main className="card mx-auto mt-16 max-w-md p-8 text-center"><h1 className="mb-4 text-4xl">Đã xảy ra lỗi</h1>
    <p className="mt-2 text-sm opacity-80">Trang này gặp sự cố ngoài dự kiến. Nếu bạn vừa thanh toán, hãy xem Đơn hàng của tôi trước khi trả tiền lần nữa.</p>
    {error.digest && <p className="mt-2 text-xs opacity-60">Mã lỗi: {error.digest}</p>}
    <div className="mt-4 flex flex-wrap items-center justify-center gap-4"><button type="button" onClick={reset}>Thử lại</button><a href="/account/orders" className="text-azure underline">Đơn hàng của tôi</a><a href="/" className="text-azure underline">Về trang chủ</a></div></main>;
}
