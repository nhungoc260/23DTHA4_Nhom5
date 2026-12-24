export function vietQrImageUrl(amountVnd: number, content: string, account = { bin: process.env.BANK_BIN || "", accountNo: process.env.BANK_ACCOUNT_NO || "" }) {
  const { bin, accountNo: acc } = account;
  if (!bin || !acc) throw new Error("Thiếu BANK_BIN hoặc BANK_ACCOUNT_NO");
  const q = new URLSearchParams({ amount: String(amountVnd), addInfo: content });
  return `https://img.vietqr.io/image/${bin}-${acc}-qr_only.png?${q}`;
}
export const newBookingCode = () => "SHT" + crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();
