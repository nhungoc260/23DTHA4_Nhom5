// Cần TEST_DATABASE_URL (đã chạy `prisma db push`). Không có thì bỏ qua.
import { afterAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
describe.skipIf(!url)("đăng ký nhận tin", () => {
  const email = `nl${Date.now()}@test.local`; let prisma: any;
  afterAll(async () => { await prisma?.newsletterSubscriber.deleteMany({ where: { email } }); await prisma?.$disconnect(); });
  it("đăng ký đồng thời chỉ tạo một dòng; hủy rồi đăng ký lại đổi liên kết", async () => {
    process.env.DATABASE_URL = url!;
    ({ prisma } = await import("@/lib/prisma")); const { subscribe, unsubscribe } = await import("@/lib/newsletter");
    const got = await Promise.all(Array.from({ length: 8 }, (_, i) => subscribe(i % 2 ? email.toUpperCase() : ` ${email} `)));
    const tokens = got.filter(Boolean) as string[]; expect(tokens).toHaveLength(1); expect(await prisma.newsletterSubscriber.count({ where: { email } })).toBe(1);
    expect(await unsubscribe("0".repeat(48))).toBe(false);
    expect(await unsubscribe(tokens[0])).toBe(true); expect(await unsubscribe(tokens[0])).toBe(true);
    const again = await subscribe(email); expect(again).toBeTruthy(); expect(again).not.toBe(tokens[0]);
    expect(await unsubscribe(tokens[0])).toBe(false);
    expect((await prisma.newsletterSubscriber.findUnique({ where: { email } })).unsubscribedAt).toBeNull();
  });
});
