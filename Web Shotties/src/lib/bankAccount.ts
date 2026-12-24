import { prisma } from "./prisma";
import { ACCOUNT_PATTERN, BIN_PATTERN } from "./banks";
export type BankAccount = { bin: string; accountNo: string };
const KEY = "bankAccount"; // một dòng duy nhất, nên mã ngân hàng và số tài khoản luôn đổi cùng nhau
/** Tài khoản nhận chuyển khoản: bản Admin lưu trên web được ưu tiên; chưa lưu lần nào thì dùng BANK_BIN, BANK_ACCOUNT_NO trong biến môi trường. */
export async function getBankAccount(): Promise<BankAccount & { source: "web" | "env" }> {
  const row = await prisma.systemSetting.findUnique({ where: { key: KEY } });
  if (!row) return { bin: process.env.BANK_BIN || "", accountNo: process.env.BANK_ACCOUNT_NO || "", source: "env" };
  // Dữ liệu hỏng thì báo lỗi. KHÔNG âm thầm quay về tài khoản cũ trong biến môi trường (có thể là tài khoản đã bị khóa).
  const v = JSON.parse(row.value) as BankAccount;
  if (!BIN_PATTERN.test(v.bin) || !ACCOUNT_PATTERN.test(v.accountNo)) throw new Error("Cấu hình tài khoản nhận tiền trong database không hợp lệ");
  return { ...v, source: "web" };
}
export async function saveBankAccount(a: BankAccount) {
  const value = JSON.stringify({ bin: a.bin, accountNo: a.accountNo });
  await prisma.systemSetting.upsert({ where: { key: KEY }, update: { value }, create: { key: KEY, value } });
}
/** Đặt BANK_EDIT=off trên máy chủ để khóa việc đổi tài khoản từ trang web. */
export const bankEditAllowed = () => process.env.BANK_EDIT !== "off";
