import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const activityRepo = {
  create: (data: Prisma.AdminActivityLogUncheckedCreateInput) => prisma.adminActivityLog.create({ data }),

  async list(f: { action?: string; q?: string; page: number; pageSize: number }) {
    const where: Prisma.AdminActivityLogWhereInput = {
      ...(f.action ? { action: f.action } : {}),
      ...(f.q ? { OR: [{ admin: { name: { contains: f.q } } }, { admin: { email: { contains: f.q } } }, { targetType: { contains: f.q } }] } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.adminActivityLog.findMany({
        where,
        select: { id: true, action: true, targetType: true, targetId: true, details: true, ipAddress: true, createdAt: true, admin: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "desc" },
        skip: (f.page - 1) * f.pageSize,
        take: f.pageSize,
      }),
      prisma.adminActivityLog.count({ where }),
    ]);
    return { items, total };
  },

  distinctActions: async () => (await prisma.adminActivityLog.findMany({ distinct: ["action"], select: { action: true }, orderBy: { action: "asc" } })).map((r) => r.action),

  recent: (take: number) =>
    prisma.adminActivityLog.findMany({
      select: { id: true, action: true, targetType: true, createdAt: true, admin: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take,
    }),
};
