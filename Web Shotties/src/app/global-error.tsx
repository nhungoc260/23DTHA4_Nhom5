"use client";
// Dùng khi lỗi nằm ở khung chung (layout), lúc đó không có CSS của web nên tự định kiểu.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return <html lang="vi"><body style={{ background: "#0A0A12", color: "#e8e8f2", fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "4rem 1rem" }}>
    <h1>Đã xảy ra lỗi</h1><p>SHOTTIES đang gặp sự cố. Vui lòng thử lại.</p>
    <p><button type="button" onClick={reset} style={{ padding: ".6rem 1.2rem", marginRight: "1rem" }}>Thử lại</button><a href="/" style={{ color: "#2DA8FF" }}>Về trang chủ</a></p>
  </body></html>;
}
