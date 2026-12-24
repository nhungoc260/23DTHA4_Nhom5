import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
// Prisma bản "client engine" + adapter pg: không cần tải engine nhị phân, chạy tốt trên Vercel và Neon.
const g = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = g.prisma ?? new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: Number(process.env.DB_POOL_MAX) || 5 }) });
if (process.env.NODE_ENV !== "production") g.prisma = prisma;
