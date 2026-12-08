import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const listSelect = {
  id: true,
  title: true,
  riskScore: true,
  riskLevel: true,
  textLength: true,
  indicatorCount: true,
  rawTextConsent: true,
  createdAt: true,
  indicators: { select: { name: true, category: true, severity: true }, take: 3, orderBy: { weight: "desc" } },
} satisfies Prisma.ScanHistorySelect;

export interface ScanListFilter {
  userId: string;
  q?: string;
  risk?: "LOW" | "MEDIUM" | "HIGH";
  from?: Date;
  to?: Date;
  sort: "newest" | "oldest" | "score_desc" | "score_asc";
  page: number;
  pageSize: number;
}

const ORDER: Record<ScanListFilter["sort"], Prisma.ScanHistoryOrderByWithRelationInput[]> = {
  newest: [{ createdAt: "desc" }],
  oldest: [{ createdAt: "asc" }],
  score_desc: [{ riskScore: "desc" }, { createdAt: "desc" }],
  score_asc: [{ riskScore: "asc" }, { createdAt: "desc" }],
};

export const scanRepo = {
  create: (data: Prisma.ScanHistoryUncheckedCreateInput) =>
    prisma.scanHistory.create({ data, include: { indicators: true } }),

  async list(f: ScanListFilter) {
    const where: Prisma.ScanHistoryWhereInput = {
      userId: f.userId,
      ...(f.risk ? { riskLevel: f.risk } : {}),
      ...((f.from || f.to) ? { createdAt: { ...(f.from ? { gte: f.from } : {}), ...(f.to ? { lte: f.to } : {}) } } : {}),
      ...(f.q ? { OR: [{ title: { contains: f.q } }, { indicators: { some: { name: { contains: f.q } } } }] } : {}),
    };
    const [items, total] = await Promise.all([
      prisma.scanHistory.findMany({ where, select: listSelect, orderBy: ORDER[f.sort], skip: (f.page - 1) * f.pageSize, take: f.pageSize }),
      prisma.scanHistory.count({ where }),
    ]);
    return { items, total };
  },

  findOwned: (id: string, userId: string) =>
    prisma.scanHistory.findFirst({ where: { id, userId }, include: { indicators: { orderBy: { weight: "desc" } } } }),

  async deleteOwned(id: string, userId: string) {
    const r = await prisma.scanHistory.deleteMany({ where: { id, userId } });
    return r.count > 0;
  },

  countXpSince: (userId: string, since: Date) =>
    prisma.scanHistory.count({ where: { userId, xpAwarded: { gt: 0 }, createdAt: { gte: since } } }),
};
