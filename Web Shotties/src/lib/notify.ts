import { prisma } from "./prisma";
// Thông báo trong website. Chưa gửi email: không tuyên bố đã gửi email.
export const notify = (userId: string, title: string, body: string) => prisma.notification.create({ data: { userId, title, body } });
