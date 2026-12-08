import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const ruleRepo = {
  listActive: () => prisma.detectionRule.findMany({ where: { isActive: true }, orderBy: [{ category: "asc" }, { name: "asc" }] }),

  findActiveByIds: (ids: string[]) => prisma.detectionRule.findMany({ where: { id: { in: ids }, isActive: true } }),

  findById: (id: string) => prisma.detectionRule.findUnique({ where: { id } }),

  async listAdmin(f: { q?: string; category?: string; active?: boolean }) {
    const where: Prisma.DetectionRuleWhereInput = {
      ...(f.category ? { category: f.category as never } : {}),
      ...(f.active !== undefined ? { isActive: f.active } : {}),
      ...(f.q ? { OR: [{ name: { contains: f.q } }, { explanation: { contains: f.q } }] } : {}),
    };
    return prisma.detectionRule.findMany({ where, orderBy: [{ category: "asc" }, { name: "asc" }] });
  },

  create: (data: Prisma.DetectionRuleCreateInput) => prisma.detectionRule.create({ data }),
  update: (id: string, data: Prisma.DetectionRuleUpdateInput) => prisma.detectionRule.update({ where: { id }, data }),
  delete: (id: string) => prisma.detectionRule.delete({ where: { id } }),
};
