// Ảnh QR VietQR động (đã có sẵn số tiền + nội dung). Dịch vụ ảnh công khai img.vietqr.io: kiểm tra lại tài liệu hiện hành trước khi dùng thật.
export function vietQrImageUrl(amountVnd: number, content: string, account = { bin: process.env.BANK_BIN || "", accountNo: process.env.BANK_ACCOUNT_NO || "" }) {
  const { bin, accountNo: acc } = account;
  if (!bin || !acc) throw new Error("Thiếu BANK_BIN hoặc BANK_ACCOUNT_NO");
  const q = new URLSearchParams({ amount: String(amountVnd), addInfo: content });
  return `https://img.vietqr.io/image/${bin}-${acc}-qr_only.png?${q}`; // qr_only: ảnh chỉ có mã QR; không gửi accountName. App ngân hàng của khách vẫn tự hiện tên chủ tài khoản, website không chặn được.
}
export const newBookingCode = () => "SHT" + crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
