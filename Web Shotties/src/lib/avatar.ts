// Ảnh đại diện: trình duyệt cắt vuông và thu nhỏ trước khi gửi, máy chủ lưu thẳng vào database (không cần dịch vụ lưu ảnh ngoài).
export const AVATAR_MAX = 80_000; // ký tự của data URL, khoảng 58KB ảnh
export const AVATAR_SIZE = 256;
const MAGIC: Record<string, (b: Uint8Array) => boolean> = {
  jpeg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  webp: (b) => String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP",
};
/** Chỉ nhận data URL ảnh JPG, PNG, WebP đủ nhỏ và có phần đầu tệp đúng loại. */
export function validAvatar(data: unknown): data is string {
  if (typeof data !== "string" || data.length > AVATAR_MAX) return false;
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(data);
  if (!m) return false;
  const head = Uint8Array.from(atob(m[2].slice(0, 16)), (c) => c.charCodeAt(0));
  return head.length >= 12 && MAGIC[m[1]](head);
}
/** Chữ cái đại diện lấy từ tên gọi (từ cuối), bỏ qua số: "1470 _ Nguyễn Trần Như Ngọc" -> "N". */
export function initialOf(name: string) {
  const words = (name || "").split(/\s+/).filter((w) => /\p{L}/u.test(w));
  return (words.at(-1)?.match(/\p{L}/u)?.[0] ?? [...(name || "").trim()][0] ?? "?").toLocaleUpperCase("vi");
}
/** Báo cho thanh đầu trang tải lại tên và ảnh. */
export const ME_CHANGED = "shotties:me";
