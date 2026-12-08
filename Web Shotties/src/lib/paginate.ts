import { NextResponse } from "next/server";
export const pageOf = (req: Request, size = 10) => {
  const u = new URL(req.url), page = Math.max(1, parseInt(u.searchParams.get("page") ?? "1") || 1);
  return { skip: (page - 1) * size, take: size, size, q: u.searchParams.get("q")?.trim() || undefined, p: u.searchParams };
};
export const paged = (items: unknown[], total: number, size: number) => NextResponse.json({ items, pages: Math.max(1, Math.ceil(total / size)) });
