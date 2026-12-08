/** Trang quay về sau đăng nhập: chỉ nhận đường dẫn nội bộ đơn giản, tránh bị lợi dụng để chuyển sang website khác. */
export const safeNext = (v: string | null | undefined) => (v && /^\/(?!\/)[A-Za-z0-9\-_/]*$/.test(v) ? v : "/");

const HOME: Record<string, string> = { ADMIN: "/admin", ORGANIZER: "/organizer", STAFF: "/staff" };
/** Đăng nhập xong đi đâu: đang cần quay lại một trang cụ thể thì về trang đó, nếu không thì vào trang làm việc theo vai trò. */
export function afterLogin(role: string, next: string | null | undefined) {
  const n = safeNext(next);
  return n !== "/" ? n : (HOME[role] ?? "/");
}
