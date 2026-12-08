import { describe, expect, it } from "vitest";
import { afterLogin } from "@/lib/safeNext";

describe("trang vào sau khi đăng nhập", () => {
  it("không có yêu cầu quay lại thì vào trang theo vai trò", () => {
    for (const next of [null, undefined, "", "/"]) {
      expect(afterLogin("ADMIN", next)).toBe("/admin"); expect(afterLogin("ORGANIZER", next)).toBe("/organizer");
      expect(afterLogin("STAFF", next)).toBe("/staff"); expect(afterLogin("CUSTOMER", next)).toBe("/");
    }
  });
  it("đang cần quay lại trang cụ thể thì về đúng trang đó", () => {
    expect(afterLogin("CUSTOMER", "/events/neon-nights-hcm")).toBe("/events/neon-nights-hcm"); expect(afterLogin("ADMIN", "/staff")).toBe("/staff");
  });
  it("địa chỉ ra ngoài hoặc không hợp lệ bị bỏ qua", () => {
    for (const bad of ["https://evil.example", "//evil.example", "javascript:alert(1)", "/\\evil.example"]) { expect(afterLogin("CUSTOMER", bad)).toBe("/"); expect(afterLogin("ADMIN", bad)).toBe("/admin"); }
  });
});
