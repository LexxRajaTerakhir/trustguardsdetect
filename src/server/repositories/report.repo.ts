import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const listSelect = {
  id: true,
  title: true,
  status: true,
  incidentDate: true,
  createdAt: true,
  evidenceName: true,
  category: { select: { id: true, name: true } },
} satisfies Prisma.ScamReportSelect;

export const reportRepo = {
  create: (data: Prisma.ScamReportUncheckedCreateInput) => prisma.scamReport.create({ data, select: listSelect }),

  countXpSince: (userId: string, since: Date) =>
    prisma.scamReport.count({ where: { userId, xpAwarded: { gt: 0 }, createdAt: { gte: since } } }),

  async listForUser(f: { userId: string; status?: string; q?: string; category?: string; page: number; pageSize: number }) {
    const where: Prisma.ScamReportWhereInput = {
      userId: f.userId,
      ...(f.status ? { status: f.status as never } : {}),
      ...(f.category ? { categoryId: f.category } : {}),
      ...(f.q ? { title: { contains: f.q } } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.scamReport.findMany({ where, select: listSelect, orderBy: { createdAt: "desc" }, skip: (f.page - 1) * f.pageSize, take: f.pageSize }),
      prisma.scamReport.count({ where }),
    ]);
    return { items, total };
  },

  findOwned: (id: string, userId: string) =>
    prisma.scamReport.findFirst({
      where: { id, userId },
      select: { ...listSelect, description: true, adminNote: true, reviewedAt: true, evidenceMime: true, evidenceSize: true, evidencePath: true },
    }),

  findById: (id: string) =>
    prisma.scamReport.findUnique({
      where: { id },
      include: { category: { select: { id: true, name: true } }, user: { select: { id: true, name: true, email: true } }, reviewer: { select: { name: true } } },
    }),

  async listAdmin(f: { status?: string; q?: string; category?: string; page: number; pageSize: number }) {
    const where: Prisma.ScamReportWhereInput = {
      ...(f.status ? { status: f.status as never } : {}),
      ...(f.category ? { categoryId: f.category } : {}),
      ...(f.q ? { OR: [{ title: { contains: f.q } }, { user: { email: { contains: f.q } } }, { user: { name: { contains: f.q } } }] } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.scamReport.findMany({
        where,
        select: { ...listSelect, user: { select: { id: true, name: true, email: true } } },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        skip: (f.page - 1) * f.pageSize,
        take: f.pageSize,
      }),
      prisma.scamReport.count({ where }),
    ]);
    return { items, total };
  },

  update: (id: string, data: Prisma.ScamReportUncheckedUpdateInput) => prisma.scamReport.update({ where: { id }, data }),
};

export const categoryRepo = {
  listActive: () => prisma.scamCategory.findMany({ where: { isActive: true }, select: { id: true, slug: true, name: true, description: true }, orderBy: { name: "asc" } }),
  listAdmin: () => prisma.scamCategory.findMany({ include: { _count: { select: { reports: true, scenarios: true } } }, orderBy: { name: "asc" } }),
  findById: (id: string) => prisma.scamCategory.findUnique({ where: { id }, include: { _count: { select: { reports: true, scenarios: true } } } }),
  create: (data: Prisma.ScamCategoryCreateInput) => prisma.scamCategory.create({ data }),
  update: (id: string, data: Prisma.ScamCategoryUpdateInput) => prisma.scamCategory.update({ where: { id }, data }),
  delete: (id: string) => prisma.scamCategory.delete({ where: { id } }),
  slugExists: async (slug: string) => (await prisma.scamCategory.count({ where: { slug } })) > 0,
};
