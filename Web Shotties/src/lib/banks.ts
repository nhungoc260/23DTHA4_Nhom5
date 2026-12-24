// Mã BIN theo danh sách của Ngân hàng Nhà nước (cấp đến 31/12/2023). Ngân hàng khác: Admin tự nhập mã BIN.
export const BANKS: [string, string][] = [
  ["970423", "TPBank"], ["970436", "Vietcombank"], ["970415", "VietinBank"], ["970418", "BIDV"], ["970405", "Agribank"], ["970407", "Techcombank"], ["970422", "MB"], ["970416", "ACB"],
  ["970432", "VPBank"], ["970403", "Sacombank"], ["970441", "VIB"], ["970443", "SHB"], ["970437", "HDBank"], ["970448", "OCB"], ["970426", "MSB"], ["970440", "SeABank"], ["970431", "Eximbank"], ["970449", "LienVietPostBank (LPBank)"],
];
export const bankName = (bin: string) => BANKS.find((b) => b[0] === bin)?.[1] ?? `Ngân hàng mã ${bin}`;
export const BIN_PATTERN = /^9704\d{2}$/, ACCOUNT_PATTERN = /^[0-9A-Za-z]{6,19}$/;
