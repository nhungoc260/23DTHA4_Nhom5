import { z } from "zod";
export const artistBody = z.object({ name: z.string().trim().min(2).max(80), genre: z.string().trim().min(2).max(40), bio: z.string().trim().max(1000).default(""), imageUrl: z.string().url().startsWith("https://res.cloudinary.com/").optional().or(z.literal("")) });
export const ARTIST_ERROR = "Tên và thể loại từ 2 ký tự, giới thiệu tối đa 1000 ký tự";
