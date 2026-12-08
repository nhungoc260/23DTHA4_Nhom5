import { prisma } from "./prisma";
export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
/** Giới hạn tần suất lưu ở PostgreSQL (dùng được khi chạy nhiều instance). Trả false khi vượt giới hạn.
 *  Đếm bằng MỘT câu lệnh, nên nhiều yêu cầu đến cùng lúc không lọt qua được. */
export async function allow(key: string, max: number, windowSec: number) {
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" AS r ("key", "count", "windowStart") VALUES (${key}, 1, now() AT TIME ZONE 'utc')
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN r."windowStart" + make_interval(secs => ${windowSec}::int) < now() AT TIME ZONE 'utc' THEN 1 ELSE LEAST(r."count", ${max}::int) + 1 END,
      "windowStart" = CASE WHEN r."windowStart" + make_interval(secs => ${windowSec}::int) < now() AT TIME ZONE 'utc' THEN now() AT TIME ZONE 'utc' ELSE r."windowStart" END
    RETURNING "count"`;
  return Number(rows[0].count) <= max;
}
