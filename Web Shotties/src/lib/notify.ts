import { prisma } from "./prisma";
export const notify = (userId: string, title: string, body: string) => prisma.notification.create({ data: { userId, title, body } });
