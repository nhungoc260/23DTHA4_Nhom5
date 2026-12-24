import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { requireRole } from "@/lib/guard";
import { allow } from "@/lib/ratelimit";
const OK = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
// Giấy tờ xác minh Organizer: chỉ tài khoản đã đăng nhập (đang nộp hồ sơ) được tải lên. Link Cloudinary khó đoán nhưng là link công khai.
export async function POST(req: Request) {
  const g = await requireRole("CUSTOMER", "ORGANIZER"); if ("res" in g) return g.res;
  if (!(await allow("upload:" + g.user.id, 20, 3600))) return NextResponse.json({ error: "Bạn tải tệp quá nhiều, vui lòng thử lại sau" }, { status: 429 });
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: key, CLOUDINARY_API_SECRET: secret } = process.env;
  if (!cloud || !key || !secret) return NextResponse.json({ error: "Chưa cấu hình tải tệp (Cloudinary)" }, { status: 503 });
  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File) || !OK.includes(file.type) || file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Chỉ nhận JPG, PNG, WebP hoặc PDF tối đa 5MB" }, { status: 400 });
  const ts = String(Math.floor(Date.now() / 1000)), folder = "shotties-docs";
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${ts}${secret}`).digest("hex");
  const fd = new FormData(); fd.append("file", file); fd.append("api_key", key); fd.append("timestamp", ts); fd.append("folder", folder); fd.append("signature", signature);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: fd });
  if (!r.ok) return NextResponse.json({ error: "Tải tệp thất bại, thử lại sau" }, { status: 502 });
  return NextResponse.json({ url: (await r.json()).secure_url });
}
